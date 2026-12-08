// Testes criptográficos do verificador Cloudflare Access (server/access.ts), 100% offline com chaves efêmeras.
import { createHmac, generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { analisarServiceTokens, criarVerificadorAccess, hashIdentidadeAccess, type Jwk } from './access.ts'

const TEAM = 'equipe-teste.cloudflareaccess.com'
const ISS = `https://${TEAM}`
const AUD = 'aud-tag-teste-principal'
const EMAIL = 'pessoa-teste@exemplo.invalid'
const SERVICE_ID = 'svc-app-teste-001.access'
const T0 = Date.UTC(2026, 11, 8, 12, 0, 0)

function parRsa(kid: string) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const jwk = { ...(publicKey.export({ format: 'jwk' }) as Jwk), kid, use: 'sig', alg: 'RS256' }
  return { kid, publicKey, privateKey, jwk }
}

function parEc(kid: string) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const jwk = { ...(publicKey.export({ format: 'jwk' }) as Jwk), kid, use: 'sig', alg: 'ES256' }
  return { kid, publicKey, privateKey, jwk }
}

function b64u(o: unknown): string {
  return Buffer.from(JSON.stringify(o), 'utf8').toString('base64url')
}

function assinarRsa(header: Record<string, unknown>, payload: Record<string, unknown>, priv: KeyObject): string {
  const corpo = `${b64u(header)}.${b64u(payload)}`
  const sig = sign('sha256', Buffer.from(corpo, 'ascii'), priv).toString('base64url')
  return `${corpo}.${sig}`
}

function assinarEs256(header: Record<string, unknown>, payload: Record<string, unknown>, priv: KeyObject): string {
  const corpo = `${b64u(header)}.${b64u(payload)}`
  const sig = sign('sha256', Buffer.from(corpo, 'ascii'), { key: priv, dsaEncoding: 'ieee-p1363' }).toString('base64url')
  return `${corpo}.${sig}`
}

function claimsPadrao(extra: Record<string, unknown> = {}): Record<string, unknown> {
  const agoraS = Math.floor(T0 / 1000)
  return {
    iss: ISS,
    aud: [AUD],
    email: EMAIL,
    sub: 'sub-usuario-teste-1',
    iat: agoraS - 10,
    nbf: agoraS - 10,
    exp: agoraS + 3600,
    ...extra,
  }
}

describe('verificador Cloudflare Access (server/access.ts)', () => {
  it('aceita JWT RS256 válido, normaliza e-mail em lowercase e devolve apenas o hash', async () => {
    const k1 = parRsa('kid-rsa-1')
    const ver = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [k1.jwk] }),
      agora: () => T0,
    })
    expect(ver.ativo()).toBe(true)

    const jwt = assinarRsa({ alg: 'RS256', typ: 'JWT', kid: k1.kid }, claimsPadrao({ email: '  Pessoa-Teste@Exemplo.INVALID  ' }), k1.privateKey)
    const id = await ver.verificarRequisicao({ headers: { 'cf-access-jwt-assertion': jwt } })
    expect(id).toEqual({
      hashIdentidade: hashIdentidadeAccess(EMAIL),
      viaServiceToken: false,
    })
    expect(id!.hashIdentidade).toMatch(/^[0-9a-f]{64}$/)
    expect(id!.hashIdentidade).not.toContain('pessoa-teste')
  })

  it('aceita JWT ES256 válido (IEEE P1363), aud como string ou lista e usuário identificado por sub', async () => {
    const kEc = parEc('kid-ec-1')
    const ver = criarVerificadorAccess({
      teamDomain: `https://${TEAM}/`,
      aud: `aud-legado, ${AUD}`,
      buscarChaves: async () => ({ keys: [kEc.jwk] }),
      agora: () => T0,
    })
    const payload = claimsPadrao({ aud: 'aud-legado', sub: 'sub-sem-email-42' })
    delete payload.email
    const jwt = assinarEs256({ alg: 'ES256', typ: 'JWT', kid: kEc.kid }, payload, kEc.privateKey)
    const id = await ver.verificarToken(jwt)
    expect(id).toEqual({
      hashIdentidade: hashIdentidadeAccess('sub-sem-email-42'),
      viaServiceToken: false,
    })
  })

  it('rejeita expirado, nbf no futuro, aud inválido, iss inválido, alg=none, HS256 e assinatura adulterada', async () => {
    const k1 = parRsa('kid-rsa-sec')
    const agoraS = Math.floor(T0 / 1000)
    const ver = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [k1.jwk] }),
      agora: () => T0,
      toleranciaSegundos: 30,
    })

    // Expirado além da tolerância
    const expirado = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao({ exp: agoraS - 31 }), k1.privateKey)
    expect(await ver.verificarToken(expirado)).toBeNull()

    // Dentro da pequena tolerância de relógio ainda passa
    const quaseExpirado = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao({ exp: agoraS - 10 }), k1.privateKey)
    expect(await ver.verificarToken(quaseExpirado)).not.toBeNull()

    // nbf no futuro além da tolerância
    const futuro = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao({ nbf: agoraS + 31 }), k1.privateKey)
    expect(await ver.verificarToken(futuro)).toBeNull()

    // aud inválido
    const audRuim = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao({ aud: ['outro-aud'] }), k1.privateKey)
    expect(await ver.verificarToken(audRuim)).toBeNull()

    // iss inválido
    const issRuim = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao({ iss: 'https://outro.cloudflareaccess.com' }), k1.privateKey)
    expect(await ver.verificarToken(issRuim)).toBeNull()

    // alg: none (com e sem assinatura falsa)
    const algNoneSemSig = `${b64u({ alg: 'none', typ: 'JWT' })}.${b64u(claimsPadrao())}.`
    const algNoneComSig = `${b64u({ alg: 'none', typ: 'JWT', kid: k1.kid })}.${b64u(claimsPadrao())}.AAAA`
    expect(await ver.verificarToken(algNoneSemSig)).toBeNull()
    expect(await ver.verificarToken(algNoneComSig)).toBeNull()

    // Ataque de confusão de algoritmo HS256 assinado com a chave pública
    const corpoHs = `${b64u({ alg: 'HS256', typ: 'JWT', kid: k1.kid })}.${b64u(claimsPadrao())}`
    const sigHs = createHmac('sha256', k1.publicKey.export({ format: 'pem', type: 'spki' })).update(corpoHs).digest('base64url')
    expect(await ver.verificarToken(`${corpoHs}.${sigHs}`)).toBeNull()

    // Assinatura adulterada e payload adulterado
    const valido = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao(), k1.privateKey)
    const [h, p, s] = valido.split('.')
    const adulteradoPayload = `${h}.${b64u(claimsPadrao({ email: 'invasor@exemplo.invalid' }))}.${s}`
    const sigMutada = (s[0] === 'A' ? 'B' : 'A') + s.slice(1)
    expect(await ver.verificarToken(adulteradoPayload)).toBeNull()
    expect(await ver.verificarToken(`${h}.${p}.${sigMutada}`)).toBeNull()

    // Cabeçalho duplicado ambíguo é rejeitado
    expect(await ver.verificarRequisicao({ headers: { 'cf-access-jwt-assertion': [valido, valido] } })).toBeNull()
  })

  it('mapeia Service Token listado para o mesmo hash do usuário e rejeita Service Token não listado', async () => {
    const k1 = parRsa('kid-svc')
    const ver = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      serviceTokens: `${SERVICE_ID}=${EMAIL.toUpperCase()}, svc-colon.access:${EMAIL}`,
      buscarChaves: async () => ({ keys: [k1.jwk] }),
      agora: () => T0,
    })

    const jwtUsuario = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao(), k1.privateKey)
    const payloadSvc = claimsPadrao({ common_name: SERVICE_ID, sub: '' })
    delete payloadSvc.email
    const jwtSvc = assinarRsa({ alg: 'RS256', kid: k1.kid }, payloadSvc, k1.privateKey)

    const payloadColon = claimsPadrao({ common_name: 'svc-colon.access', sub: '' })
    delete payloadColon.email
    const jwtColon = assinarRsa({ alg: 'RS256', kid: k1.kid }, payloadColon, k1.privateKey)

    // Não listado deve ser rejeitado mesmo que traga `sub` preenchido
    const payloadNaoListado = claimsPadrao({ common_name: 'svc-desconhecido.access', sub: 'nao-deve-aceitar' })
    delete payloadNaoListado.email
    const jwtNaoListado = assinarRsa({ alg: 'RS256', kid: k1.kid }, payloadNaoListado, k1.privateKey)

    const idUser = await ver.verificarToken(jwtUsuario)
    const idSvc = await ver.verificarToken(jwtSvc)
    const idColon = await ver.verificarToken(jwtColon)
    const idDesconhecido = await ver.verificarToken(jwtNaoListado)

    expect(idUser).toEqual({ hashIdentidade: hashIdentidadeAccess(EMAIL), viaServiceToken: false })
    expect(idSvc).toEqual({ hashIdentidade: idUser!.hashIdentidade, viaServiceToken: true })
    expect(idColon).toEqual({ hashIdentidade: idUser!.hashIdentidade, viaServiceToken: true })
    expect(idDesconhecido).toBeNull()
    expect(analisarServiceTokens('a=B@C.COM, d:e@f.com, invalido')).toEqual(new Map([['a', 'b@c.com'], ['d', 'e@f.com']]))
  })

  it('recarrega JWKS na rotação de kid e limita recargas repetidas para kids desconhecidos', async () => {
    const k1 = parRsa('kid-v1')
    const k2 = parRsa('kid-v2')
    let tempo = T0
    let chamadas = 0
    let chavesAtuais: Jwk[] = [k1.jwk]

    const ver = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => {
        chamadas++
        return { keys: chavesAtuais }
      },
      agora: () => tempo,
      cacheTtlMs: 300_000,
      minRecargaMs: 15_000,
    })

    const jwt1 = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao(), k1.privateKey)
    expect(await ver.verificarToken(jwt1)).not.toBeNull()
    expect(await ver.verificarToken(jwt1)).not.toBeNull()
    expect(chamadas).toBe(1) // cache usado

    // Rotação de chave: aparece kid-v2
    chavesAtuais = [k1.jwk, k2.jwk]
    const jwt2 = assinarRsa({ alg: 'RS256', kid: k2.kid }, claimsPadrao(), k2.privateKey)
    expect(await ver.verificarToken(jwt2)).toEqual({
      hashIdentidade: hashIdentidadeAccess(EMAIL),
      viaServiceToken: false,
    })
    expect(chamadas).toBe(2)

    // Rajada de kids inexistentes dentro de minRecargaMs não martela o endpoint de certs
    const jwtFake = assinarRsa({ alg: 'RS256', kid: 'kid-inexistente' }, claimsPadrao(), k2.privateKey)
    tempo += 1_000
    expect(await ver.verificarToken(jwtFake)).toBeNull()
    expect(await ver.verificarToken(jwtFake)).toBeNull()
    expect(chamadas).toBe(2)

    // Após minRecargaMs, volta a permitir atualização controlada
    tempo += 20_000
    expect(await ver.verificarToken(jwtFake)).toBeNull()
    expect(chamadas).toBe(3)
  })

  it('não estende a confiança do JWKS além do TTL durante indisponibilidade', async () => {
    const k = parRsa('kid-disponivel')
    let tempo = T0
    let online = true
    let chamadas = 0
    const ver = criarVerificadorAccess({
      teamDomain: TEAM, aud: AUD, agora: () => tempo, cacheTtlMs: 1000,
      minRecargaMs: 100,
      buscarChaves: async () => {
        chamadas++
        if (!online) throw new Error('rede indisponível')
        return { keys: [k.jwk] }
      },
    })
    const jwt = assinarRsa({ alg: 'RS256', kid: k.kid }, claimsPadrao(), k.privateKey)
    expect(await ver.verificarToken(jwt)).not.toBeNull()
    online = false
    tempo += 500
    expect(await ver.verificarToken(jwt)).not.toBeNull()
    tempo += 600
    expect(await ver.verificarToken(jwt)).toBeNull()
    expect(await ver.verificarToken(jwt)).toBeNull()
    expect(chamadas).toBe(2)
    online = true
    tempo += 101
    expect(await ver.verificarToken(jwt)).not.toBeNull()
  })

  it('fica inativo e ignora qualquer Cf-Access-Jwt-Assertion quando teamDomain ou aud estão ausentes', async () => {
    const k1 = parRsa('kid-inativo')
    let chamadas = 0
    const buscar = async () => { chamadas++; return { keys: [k1.jwk] } }
    const jwt = assinarRsa({ alg: 'RS256', kid: k1.kid }, claimsPadrao(), k1.privateKey)

    const semDominio = criarVerificadorAccess({ aud: AUD, buscarChaves: buscar })
    const semAud = criarVerificadorAccess({ teamDomain: TEAM, buscarChaves: buscar })
    expect(semDominio.ativo()).toBe(false)
    expect(semAud.ativo()).toBe(false)
    expect(await semDominio.verificarRequisicao({ headers: { 'cf-access-jwt-assertion': jwt } })).toBeNull()
    expect(await semAud.verificarRequisicao({ headers: { 'cf-access-jwt-assertion': jwt } })).toBeNull()
    expect(chamadas).toBe(0)
  })
})
