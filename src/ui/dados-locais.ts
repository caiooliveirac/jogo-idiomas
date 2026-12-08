// Inventário único dos dados locais do jogo (#657) e espelho opcional no armazenamento nativo do app Apple.
// Na web não há ponte: tudo continua só no localStorage, sem custo extra. No app, cada gravação agenda um
// snapshot das chaves oficiais (e dos livros por idioma) para `webkit.messageHandlers.jogoDadosLocais`
// (o Swift grava em Application Support) e, na abertura, `hidratarDadosLocais` devolve ao localStorage o que
// o WebKit tiver perdido.

/** Chaves fixas oficiais de dados locais. Chave nova de progresso entra aqui (e no teste). */
export const CHAVES_DADOS_LOCAIS = Object.freeze([
  'freiburg-memoria-v1',
  'jogo-idiomas:conversa',
  'jogo-idiomas:camadas',
  'jogo-idiomas:carimbosVistos',
  'jogo-idiomas:estiloAndar',
  'jogo-idiomas:conversa-continua',
  'jogo-idiomas:fila',
  'jogo-idiomas:conta',
  'jogo-idiomas:ajudas',
  'jogo-idiomas:fila-ajudas',
] as const)

/** Prefixo das chaves dinâmicas do livro local do Caderno por idioma (`jogo-idiomas:livro:<lang>`). */
export const PREFIXO_LIVRO_LOCAL = 'jogo-idiomas:livro:' as const
const IDIOMAS_LIVRO_PADRAO = ['de', 'fr', 'ja', 'zh', 'arz', 'ar'] as const
const CHAVE_LIVRO_RE = /^jogo-idiomas:livro:[a-z]{2,3}$/

export type ChaveDadoLocal = (typeof CHAVES_DADOS_LOCAIS)[number] | `${typeof PREFIXO_LIVRO_LOCAL}${string}`

/** Formato versionado trocado com o app nativo. */
export interface SnapshotDadosLocais {
  v: 1
  atualizadoEm: number
  chaves: Record<string, string>
}

/** Quando o localStorage foi escrito pela última vez pelo jogo (ms). Metadado, não progresso. */
export const CHAVE_MARCA_LOCAL = 'jogo-idiomas:dadosLocais:marca'

type Leitura = Pick<Storage, 'getItem'>
type Escrita = Pick<Storage, 'getItem' | 'setItem'>
export interface PonteDadosLocais { postMessage(msg: SnapshotDadosLocais): void }

const CATALOGO: ReadonlySet<string> = new Set(CHAVES_DADOS_LOCAIS)
export const ehChaveDadoLocal = (k: string): k is ChaveDadoLocal => CATALOGO.has(k) || CHAVE_LIVRO_RE.test(k)

function json(v: string): unknown {
  try { return JSON.parse(v) } catch { return undefined }
}

const objeto = (o: unknown): o is Record<string, unknown> => !!o && typeof o === 'object' && !Array.isArray(o)
const contador = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0

/** Validação da estrutura realmente consumida por cada dono da chave (inclusive memória legada sem v). */
export function valorValido(chave: string, valor: unknown): valor is string {
  if (typeof valor !== 'string' || !valor.trim()) return false
  if (chave === 'jogo-idiomas:estiloAndar') return /^\d+$/.test(valor) && contador(Number(valor))
  if (chave === 'jogo-idiomas:conversa-continua') return valor === '0' || valor === '1'
  const o = json(valor)
  if (chave === 'jogo-idiomas:fila') return Array.isArray(o) && o.every(objeto)
  if (!objeto(o)) return false
  if (CHAVE_LIVRO_RE.test(chave)) {
    return o.v === 1 && o.lang === chave.slice(PREFIXO_LIVRO_LOCAL.length)
      && objeto(o.itens) && objeto(o.dias)
      && Array.isArray(o.episodios) && Array.isArray(o.vistos)
      && objeto(o.hab) && contador(o.evidencias) && contador(o.tentativas)
  }
  switch (chave) {
    case 'freiburg-memoria-v1':
      return (o.v === undefined || (contador(o.v) && o.v >= 1 && o.v <= 3))
        // A migração histórica também aceita saves parciais com herói/progresso, sem visitas ou lex.
        && (contador(o.visitas) || typeof o.lenaAmiga === 'boolean'
          || ['lex', 'hero', 'profile', 'vocab', 'progresso', 'world', 'diary', 'orders', 'discoveries', 'interiors'].some(k => objeto(o[k])))
        && (o.visitas === undefined || contador(o.visitas))
        && (o.lenaAmiga === undefined || typeof o.lenaAmiga === 'boolean')
        && ['lex', 'hero', 'profile', 'vocab', 'progresso', 'world', 'diary', 'orders', 'discoveries', 'interiors']
          .every(k => o[k] === undefined || objeto(o[k]))
    case 'jogo-idiomas:conversa':
      return o.v === 1 && objeto(o.registro) && objeto(o.relacoes) && Array.isArray(o.conversas) && objeto(o.turnos)
    case 'jogo-idiomas:camadas':
      return ['orig', 'rom', 'pt'].every(k => typeof o[k] === 'boolean')
    case 'jogo-idiomas:carimbosVistos':
      return Object.keys(o).length > 0 && Object.values(o).every(contador)
    case 'jogo-idiomas:conta':
      return typeof o.id === 'string' && contador(o.sincronizadoEm)
        && typeof o.legadoEnviado === 'boolean' && typeof o.partidaSuja === 'boolean'
        && typeof o.vocab === 'string'
    case 'jogo-idiomas:ajudas':
      return o.v === 1 && Array.isArray(o.eventos) && o.eventos.every(objeto)
        && Array.isArray(o.turnosElegiveis) && o.turnosElegiveis.every(objeto)
        && (o.vistos === undefined || (Array.isArray(o.vistos) && o.vistos.every(x => typeof x === 'string')))
    case 'jogo-idiomas:fila-ajudas':
      return Array.isArray(o.eventos) && o.eventos.every(objeto)
        && Array.isArray(o.turnosElegiveis) && o.turnosElegiveis.every(objeto)
    default: return false
  }
}

/** Peso de progresso do save principal (visitas, palavras, cidades): o snapshot nunca troca um save maior. */
export function pesoMemoria(valor: string): number {
  const o = json(valor) as Record<string, unknown> | undefined
  if (!o || typeof o !== 'object') return -1
  const n = (x: unknown) => (x && typeof x === 'object' ? Object.keys(x).length : 0)
  const vocab = o.vocab && typeof o.vocab === 'object'
    ? Object.values(o.vocab as Record<string, unknown>).reduce<number>((s, porLang) => s + n(porLang), 0) : 0
  return (Number(o.visitas) || 0) * 1000 + n(o.lex) + vocab + n(o.progresso) * 10
}

function marcaLocal(storage: Leitura): number {
  try { const n = Number(storage.getItem(CHAVE_MARCA_LOCAL)); return contador(n) ? n : 0 } catch { return 0 }
}

/** Confere o formato do snapshot vindo do Swift; malformado vira `null`. */
export function normalizarSnapshot(s: unknown): SnapshotDadosLocais | null {
  if (!s || typeof s !== 'object') return null
  const o = s as Record<string, unknown>
  if (o.v !== 1 || !objeto(o.chaves) || !contador(o.atualizadoEm)) return null
  const chaves: Record<string, string> = {}
  for (const [k, v] of Object.entries(o.chaves as Record<string, unknown>)) if (ehChaveDadoLocal(k) && valorValido(k, v)) chaves[k] = v
  return { v: 1, atualizadoEm: o.atualizadoEm, chaves }
}

export interface ResultadoHidratacao { restauradas: string[]; mantidas: string[] }

/**
 * Antes de o jogo ler qualquer chave: restaura do snapshot nativo as chaves do catálogo que faltam ou estão
 * inválidas no localStorage, e as que o snapshot tem mais novas (marca) sem perder progresso. Nunca escreve
 * vazio nem inválido por cima de nada; chave fora do catálogo é ignorada.
 */
export function hidratarDadosLocais(storage: Escrita, snapshotInicial: unknown): ResultadoHidratacao {
  const res: ResultadoHidratacao = { restauradas: [], mantidas: [] }
  const snap = normalizarSnapshot(snapshotInicial)
  if (!snap) return res
  const marca = marcaLocal(storage)
  const chaves = [...CHAVES_DADOS_LOCAIS, ...Object.keys(snap.chaves).filter(k => CHAVE_LIVRO_RE.test(k)).sort()]
  for (const chave of chaves) {
    const nativo = snap.chaves[chave]
    if (nativo === undefined) continue
    let local: string | null
    try { local = storage.getItem(chave) } catch { return res }
    let restaurar = !valorValido(chave, local)
    if (!restaurar && local !== nativo && snap.atualizadoEm > marca) {
      restaurar = chave === 'freiburg-memoria-v1' ? pesoMemoria(nativo) >= pesoMemoria(local as string) : true
    }
    if (!restaurar || local === nativo) { res.mantidas.push(chave); continue }
    try { storage.setItem(chave, nativo); res.restauradas.push(chave) } catch { return res }
  }
  if (res.restauradas.length || res.mantidas.length) {
    try { storage.setItem(CHAVE_MARCA_LOCAL, String(Math.max(marca, snap.atualizadoEm))) } catch { /* ok */ }
  }
  return res
}

function chavesParaSnapshot(storage: Leitura): string[] {
  const out = new Set<string>([
    ...CHAVES_DADOS_LOCAIS,
    ...IDIOMAS_LIVRO_PADRAO.map(l => `${PREFIXO_LIVRO_LOCAL}${l}`),
  ])
  try {
    const s = storage as Partial<Storage>
    if (typeof s.length === 'number' && typeof s.key === 'function') {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i)
        if (k && ehChaveDadoLocal(k)) out.add(k)
      }
    }
  } catch { /* sem enumeração */ }
  return [...out]
}

/** Snapshot das chaves do catálogo presentes e válidas no localStorage. */
export function montarSnapshot(storage: Leitura, agora = marcaLocal(storage)): SnapshotDadosLocais {
  const chaves: Record<string, string> = {}
  for (const chave of chavesParaSnapshot(storage)) {
    try {
      const v = storage.getItem(chave)
      if (valorValido(chave, v)) chaves[chave] = v
    } catch { /* sem armazenamento */ }
  }
  return { v: 1, atualizadoEm: agora, chaves }
}

/** Ponte do WKWebView, se houver (`webkit.messageHandlers.jogoDadosLocais`); na web, `null`. */
export function ponteNativa(alvo: unknown = typeof globalThis !== 'undefined' ? globalThis : undefined): PonteDadosLocais | null {
  try {
    const h = (alvo as { webkit?: { messageHandlers?: { jogoDadosLocais?: PonteDadosLocais } } } | undefined)?.webkit?.messageHandlers?.jogoDadosLocais
    return h && typeof h.postMessage === 'function' ? h : null
  } catch { return null }
}

/** Manda o snapshot completo ao app nativo. Sem ponte (web) ou com erro, falha em silêncio e devolve false. */
export function espelharDadosLocais(storage: Leitura, bridge: PonteDadosLocais | null = ponteNativa()): boolean {
  if (!bridge) return false
  try {
    const snap = montarSnapshot(storage)
    if (!Object.keys(snap.chaves).length) return false
    bridge.postMessage(snap)
    return true
  } catch { return false }
}

const ESPERA_ESPELHO_MS = 800
let agendado: ReturnType<typeof setTimeout> | null = null
let pendente: Leitura | null = null

/** Agrupa gravações seguidas num só envio (o save é chamado muitas vezes por minuto). Sem ponte, nada. */
export function agendarEspelho(storage: Leitura, bridge: PonteDadosLocais | null = ponteNativa()): void {
  if (!bridge) return
  pendente = storage
  if (agendado) return
  agendado = setTimeout(() => {
    agendado = null
    const s = pendente; pendente = null
    if (s) espelharDadosLocais(s, bridge)
  }, ESPERA_ESPELHO_MS)
}

/** Envia já o que estiver agendado (antes de suspender/fechar). */
export function descarregarEspelho(storage: Leitura, bridge: PonteDadosLocais | null = ponteNativa()): boolean {
  if (agendado) { clearTimeout(agendado); agendado = null }
  pendente = null
  return espelharDadosLocais(storage, bridge)
}

/**
 * Escrita única das chaves do catálogo: grava, marca a hora local e agenda o espelho nativo.
 * Devolve false se o armazenamento recusar (cheio, modo privado); o jogo segue jogável.
 */
export function gravarDadoLocal(storage: Escrita, chave: ChaveDadoLocal, valor: string, bridge: PonteDadosLocais | null = ponteNativa()): boolean {
  if (!valorValido(chave, valor)) return false
  // A marca reflete a gravação, não o envio atrasado. Falha do valor não avança a marca.
  try { storage.setItem(chave, valor) } catch { return false }
  try { storage.setItem(CHAVE_MARCA_LOCAL, String(Math.max(Date.now(), marcaLocal(storage) + 1))) } catch { /* ok */ }
  agendarEspelho(storage, bridge)
  return true
}

/** Bot não resolve sequer o accessor do armazenamento real (incluindo preferências). */
export function armazenamentoDaSessao(bot: boolean, real: () => Escrita): Escrita | null {
  if (bot) return null
  try { return real() } catch { return null }
}
