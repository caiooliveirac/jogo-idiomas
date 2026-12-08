// Verificador criptográfico de identidade do Cloudflare Access (Cf-Access-Jwt-Assertion).
// Usa exclusivamente node:crypto (zero dependência npm nova). Valida RS256/RS384/RS512 e ES256/ES384/ES512
// contra o JWKS do time, rejeita alg=none/HMAC e nunca grava nem loga e-mail, sub ou JWT em claro.
import { createHash, createPublicKey, verify, type JsonWebKeyInput, type KeyObject } from 'node:crypto'
import type { IncomingMessage } from 'node:http'

export type Jwk = JsonWebKeyInput['key']

export interface IdentidadeAccess {
  /** sha256('access:v1:' + identidadeCanonica), único identificador persistido pelo servidor. */
  hashIdentidade: string
  /** True quando a identidade veio de um Service Token mapeado em ACCESS_SERVICE_TOKENS. */
  viaServiceToken: boolean
}

export interface VerificadorAccess {
  /** False quando ACCESS_TEAM_DOMAIN ou ACCESS_AUD estão ausentes: cabeçalhos Access são ignorados. */
  ativo(): boolean
  verificarToken(jwt: string): Promise<IdentidadeAccess | null>
  verificarRequisicao(req: Pick<IncomingMessage, 'headers'>): Promise<IdentidadeAccess | null>
}

export type RespostaJwks = { keys?: readonly Jwk[] } | readonly Jwk[]

export interface OpcoesAccess {
  teamDomain?: string
  aud?: string | readonly string[]
  certsUrl?: string
  serviceTokens?: string | Readonly<Record<string, string>>
  /** Injeção para testes sem rede; padrão faz fetch com timeout em `certsUrl`. */
  buscarChaves?: (url: string) => Promise<RespostaJwks>
  agora?: () => number
  cacheTtlMs?: number
  minRecargaMs?: number
  toleranciaSegundos?: number
  timeoutMs?: number
}

interface AlgSpec {
  hash: 'sha256' | 'sha384' | 'sha512'
  kty: 'RSA' | 'EC'
  crv?: 'P-256' | 'P-384' | 'P-521'
}

const ALGS_SUPORTADOS: Readonly<Record<string, AlgSpec>> = Object.freeze({
  RS256: { hash: 'sha256', kty: 'RSA' },
  RS384: { hash: 'sha384', kty: 'RSA' },
  RS512: { hash: 'sha512', kty: 'RSA' },
  ES256: { hash: 'sha256', kty: 'EC', crv: 'P-256' },
  ES384: { hash: 'sha384', kty: 'EC', crv: 'P-384' },
  ES512: { hash: 'sha512', kty: 'EC', crv: 'P-521' },
})

const MAX_JWT_CHARS = 16 * 1024
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/
const DOMINIO_RE = /^[a-z0-9.-]+$/
const CACHE_TTL_PADRAO_MS = 5 * 60_000
const MIN_RECARGA_PADRAO_MS = 15_000
const TOLERANCIA_PADRAO_S = 60
const TIMEOUT_PADRAO_MS = 5_000

interface ChaveCache {
  kid?: string
  kty: string
  crv?: string
  alg?: string
  key: KeyObject
}

/** Hash determinístico v1 da identidade canônica (nunca persiste e-mail, sub ou JWT em claro). */
export function hashIdentidadeAccess(identidadeCanonica: string): string {
  return createHash('sha256').update(`access:v1:${identidadeCanonica}`).digest('hex')
}

function normalizarDominio(raw?: string): string {
  if (typeof raw !== 'string') return ''
  const limpo = raw.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase()
  if (!limpo || !DOMINIO_RE.test(limpo) || limpo.startsWith('.') || limpo.endsWith('.') || limpo.includes('..')) return ''
  return limpo
}

function analisarAuds(raw?: string | readonly string[]): Set<string> {
  const itens = typeof raw === 'string' ? raw.split(',') : Array.isArray(raw) ? raw : []
  const out = new Set<string>()
  for (const item of itens) {
    if (typeof item !== 'string') continue
    const t = item.trim()
    if (t) out.add(t)
  }
  return out
}

function normalizarIdentidadeCanonica(raw: string): string {
  const t = raw.trim()
  return t.includes('@') ? t.toLowerCase() : t
}

/**
 * Analisa `ACCESS_SERVICE_TOKENS` nos formatos `<client-id>=<identidade>` ou `<client-id>:<identidade>`,
 * separados por vírgula (ou mapa objeto). Identidades com `@` viram lowercase para bater com o e-mail do Access.
 */
export function analisarServiceTokens(raw?: string | Readonly<Record<string, string>>): Map<string, string> {
  const out = new Map<string, string>()
  if (!raw) return out
  if (typeof raw === 'string') {
    for (const parte of raw.split(',')) {
      const item = parte.trim()
      if (!item) continue
      const eq = item.indexOf('=')
      const sep = eq >= 0 ? eq : item.indexOf(':')
      if (sep <= 0) continue
      const clientId = item.slice(0, sep).trim()
      const identidade = normalizarIdentidadeCanonica(item.slice(sep + 1))
      if (clientId && identidade) out.set(clientId, identidade)
    }
    return out
  }
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== 'string') continue
    const clientId = k.trim()
    const identidade = normalizarIdentidadeCanonica(v)
    if (clientId && identidade) out.set(clientId, identidade)
  }
  return out
}

function decodificarParteJson(parte: string): Record<string, unknown> | null {
  if (!parte || !BASE64URL_RE.test(parte)) return null
  try {
    const parsed: unknown = JSON.parse(Buffer.from(parte, 'base64url').toString('utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

function converterJwk(raw: unknown): ChaveCache | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const jwk = raw as Jwk & { use?: unknown; alg?: unknown; kid?: unknown }
  if (typeof jwk.use === 'string' && jwk.use !== 'sig') return null
  if (jwk.kty !== 'RSA' && jwk.kty !== 'EC') return null
  if (jwk.key_ops !== undefined && (!Array.isArray(jwk.key_ops) || !jwk.key_ops.includes('verify'))) return null
  // Copia apenas os campos públicos antes de importar (ignora qualquer campo privado/extra).
  const publica: Jwk = jwk.kty === 'RSA'
    ? { kty: 'RSA', n: jwk.n, e: jwk.e }
    : { kty: 'EC', crv: jwk.crv, x: jwk.x, y: jwk.y }
  try {
    const key = createPublicKey({ key: publica, format: 'jwk' })
    return {
      kid: typeof jwk.kid === 'string' && jwk.kid.trim() ? jwk.kid.trim() : undefined,
      kty: jwk.kty,
      crv: typeof jwk.crv === 'string' ? jwk.crv : undefined,
      alg: typeof jwk.alg === 'string' ? jwk.alg : undefined,
      key,
    }
  } catch {
    return null
  }
}

function extrairListaJwks(raw: RespostaJwks): ChaveCache[] {
  const lista = Array.isArray(raw) ? raw : Array.isArray(raw?.keys) ? raw.keys : []
  const out: ChaveCache[] = []
  for (const item of lista) {
    const c = converterJwk(item)
    if (c) out.push(c)
  }
  return out
}

function chaveCombina(chave: ChaveCache, spec: AlgSpec, alg: string, kid?: string): boolean {
  if (kid !== undefined && chave.kid !== kid) return false
  if (chave.kty !== spec.kty) return false
  if (spec.crv && chave.crv !== spec.crv) return false
  if (chave.alg && chave.alg !== alg) return false
  return true
}

function verificarAssinatura(spec: AlgSpec, dados: Buffer, chave: KeyObject, assinatura: Buffer): boolean {
  try {
    if (spec.kty === 'EC') return verify(spec.hash, dados, { key: chave, dsaEncoding: 'ieee-p1363' }, assinatura)
    return verify(spec.hash, dados, chave, assinatura)
  } catch {
    return false
  }
}

function audValida(aud: unknown, permitidas: ReadonlySet<string>): boolean {
  if (typeof aud === 'string') return permitidas.has(aud)
  if (Array.isArray(aud)) return aud.some(a => typeof a === 'string' && permitidas.has(a))
  return false
}

function extrairHeaderJwt(req: Pick<IncomingMessage, 'headers'>): string {
  const raw = req.headers['cf-access-jwt-assertion']
  if (typeof raw === 'string') return raw.trim()
  // Cabeçalho duplicado é ambíguo e rejeitado.
  if (Array.isArray(raw) && raw.length === 1 && typeof raw[0] === 'string') return raw[0].trim()
  return ''
}

export function criarVerificadorAccess(opts: OpcoesAccess = {}): VerificadorAccess {
  const teamDomain = normalizarDominio(opts.teamDomain)
  const auds = analisarAuds(opts.aud)
  if (!teamDomain || auds.size === 0) {
    return {
      ativo: () => false,
      verificarToken: async () => null,
      verificarRequisicao: async () => null,
    }
  }

  const expectedIss = `https://${teamDomain}`
  const certsUrl = (opts.certsUrl?.trim() || `${expectedIss}/cdn-cgi/access/certs`)
  // A configuração não pode delegar a confiança dos certificados a transporte sem TLS.
  const certsSeguros = (() => {
    try {
      const u = new URL(certsUrl)
      return u.protocol === 'https:' && !u.username && !u.password && !u.hash
    } catch { return false }
  })()
  const serviceTokens = analisarServiceTokens(opts.serviceTokens)
  const agora = opts.agora ?? Date.now
  const cacheTtlMs = opts.cacheTtlMs ?? CACHE_TTL_PADRAO_MS
  const minRecargaMs = opts.minRecargaMs ?? MIN_RECARGA_PADRAO_MS
  const toleranciaS = opts.toleranciaSegundos ?? TOLERANCIA_PADRAO_S
  const timeoutMs = opts.timeoutMs ?? TIMEOUT_PADRAO_MS

  const buscarChaves = opts.buscarChaves ?? (async (url: string): Promise<RespostaJwks> => {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), timeoutMs)
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, signal: ctl.signal, redirect: 'error' })
      if (!r.ok) throw new Error(`jwks http ${r.status}`)
      return await r.json() as RespostaJwks
    } finally {
      clearTimeout(timer)
    }
  })

  let cache: ChaveCache[] = []
  let obtidoEm = -Infinity
  let ultimaRecargaForcada = -Infinity
  let ultimaFalha = -Infinity
  let emAndamento: Promise<ChaveCache[]> | null = null

  async function carregarChaves(forcar: boolean): Promise<ChaveCache[]> {
    const t = agora()
    const vigente = () => agora() - obtidoEm < cacheTtlMs ? cache : []
    if (!forcar && vigente().length > 0) return vigente()
    if (emAndamento) return emAndamento
    if (!certsSeguros || t - ultimaFalha < minRecargaMs) return vigente()
    if (forcar && t - ultimaRecargaForcada < minRecargaMs) return vigente()
    if (forcar) ultimaRecargaForcada = t
    emAndamento = (async () => {
      try {
        const novas = extrairListaJwks(await Promise.resolve().then(() => buscarChaves(certsUrl)))
        // Uma resposta válida vazia também substitui o conjunto anterior.
        cache = novas
        obtidoEm = agora()
        ultimaFalha = novas.length ? -Infinity : agora()
        return cache
      } catch {
        ultimaFalha = agora()
        return vigente()
      } finally {
        emAndamento = null
      }
    })()
    return emAndamento
  }

  async function obterCandidatas(spec: AlgSpec, alg: string, kid?: string): Promise<ChaveCache[]> {
    let chaves = await carregarChaves(false)
    let candidatas = chaves.filter(c => chaveCombina(c, spec, alg, kid))
    if (candidatas.length === 0 && kid !== undefined) {
      chaves = await carregarChaves(true)
      candidatas = chaves.filter(c => chaveCombina(c, spec, alg, kid))
    }
    return candidatas
  }

  async function verificarToken(jwt: string): Promise<IdentidadeAccess | null> {
    if (typeof jwt !== 'string' || !jwt || jwt.length > MAX_JWT_CHARS) return null
    const partes = jwt.split('.')
    if (partes.length !== 3) return null
    const [hdrB64, payB64, sigB64] = partes
    if (!sigB64 || !BASE64URL_RE.test(sigB64)) return null

    const header = decodificarParteJson(hdrB64)
    const payload = decodificarParteJson(payB64)
    if (!header || !payload || header.crit !== undefined || header.b64 === false) return null
    if (payload.type !== undefined && payload.type !== 'app') return null

    const alg = typeof header.alg === 'string' ? header.alg : ''
    const spec = Object.prototype.hasOwnProperty.call(ALGS_SUPORTADOS, alg) ? ALGS_SUPORTADOS[alg] : undefined
    if (!spec) return null

    // Conferência de claims antes da busca de chaves evita chamadas desnecessárias em tokens obviamente inválidos.
    if (typeof payload.iss !== 'string' || payload.iss !== expectedIss) return null
    if (!audValida(payload.aud, auds)) return null

    const agoraS = agora() / 1000
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) return null
    if (payload.exp + toleranciaS <= agoraS) return null
    if (payload.nbf !== undefined) {
      if (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf)) return null
      if (payload.nbf - toleranciaS > agoraS) return null
    }
    if (payload.iat !== undefined && (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat))) return null

    // Mapeia identidade antes da assinatura apenas em memória; só retorna após verificação criptográfica.
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
    const commonName = typeof payload.common_name === 'string' ? payload.common_name.trim() : ''
    const sub = typeof payload.sub === 'string' ? payload.sub.trim() : ''

    let identidadeCanonica = ''
    let viaServiceToken = false
    if (commonName) {
      const mapeada = serviceTokens.get(commonName)
      if (!mapeada) return null
      identidadeCanonica = mapeada
      viaServiceToken = true
    } else if (email) {
      identidadeCanonica = email
    } else if (sub) {
      identidadeCanonica = sub
    } else {
      return null
    }

    const kid = typeof header.kid === 'string' && header.kid.trim() ? header.kid.trim() : undefined
    const candidatas = await obterCandidatas(spec, alg, kid)
    if (candidatas.length === 0) return null

    const dados = Buffer.from(`${hdrB64}.${payB64}`, 'ascii')
    const assinatura = Buffer.from(sigB64, 'base64url')
    if (assinatura.length === 0) return null

    const valida = candidatas.some(c => verificarAssinatura(spec, dados, c.key, assinatura))
    if (!valida || payload.exp + toleranciaS <= agora() / 1000) return null

    return { hashIdentidade: hashIdentidadeAccess(identidadeCanonica), viaServiceToken }
  }

  return {
    ativo: () => true,
    verificarToken,
    verificarRequisicao: async req => {
      const token = extrairHeaderJwt(req)
      return token ? verificarToken(token) : null
    },
  }
}
