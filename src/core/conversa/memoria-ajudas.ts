// Memória persistente e estatísticas do tradutor e das seis ajudas da conversa livre (sem DOM, sem rede).
// Idempotente por id de evento e id de turno elegível: rerender, retry e sincronização offline nunca duplicam.
// Distingue abertura do painel de uso efetivo, falhas de usos concluídos e consulta de intenção de exposição à forma.
import { LEVELS, type Level } from '../types.ts'

export const FUNCOES_AJUDA = [
  'painel',
  'traduzir',
  'simplificar',
  'entender',
  'ideias',
  'falta_palavra',
  'comeco',
  'parecido',
  'ensaiar',
  'naturalidade',
] as const
export type FuncaoAjuda = (typeof FUNCOES_AJUDA)[number]

export const DESFECHOS_AJUDA = ['consultou', 'inseriu', 'editou', 'enviou', 'descartou'] as const
export type DesfechoAjuda = (typeof DESFECHOS_AJUDA)[number]

export const STATUS_AJUDA = ['concluido', 'falha', 'abertura'] as const
export type StatusAjuda = (typeof STATUS_AJUDA)[number]

export const NATUREZAS_AJUDA = ['painel', 'intencao', 'forma_linguistica'] as const
export type NaturezaAjuda = (typeof NATUREZAS_AJUDA)[number]

export interface EventoAjuda {
  /** Id único estável para idempotência (rerender, retry, sync offline não duplicam). */
  id: string
  /** Momento real (ms). */
  t: number
  /** Idioma-alvo no momento do uso (ex.: 'zh', 'de', 'ja', 'fr', 'arz', 'en'). */
  lang: string
  /** Nível do jogador nesse idioma no momento do uso. */
  nivel: Level
  /** Função principal acionada. */
  funcao: FuncaoAjuda
  /** Subação específica (ex.: 'traduzir_auto', 'traduzir_manual', 'comeco_pista', 'ensaiar_gravar'). */
  subacao?: string
  /** Distingue abertura do painel de uso efetivo concluído e de falha. */
  status: StatusAjuda
  /** Distingue painel, consulta de intenção (entender/ideias) e exposição à forma linguística. */
  natureza: NaturezaAjuda
  /** Desfecho do uso (apenas consultou, inseriu, editou, enviou ou descartou). */
  desfecho: DesfechoAjuda
  /** Identificadores da conversa e do turno. */
  conversa: string
  turno: string
  /** Contexto do mundo. */
  cidade: string
  npc: string
  cena?: string
  missao?: string
  /** Fala do NPC que motivou a ajuda. */
  falaMotivadora?: string
  /** Trecho do rascunho ou intenção trabalhada. */
  trechoOuIntencao?: string
  /** Pista ou forma linguística revelada (quando houve exposição). */
  pistaRevelada?: string
  /** Passo alcançado em 'comeco' (1 = abertura, 2 = outra pista, 3 = frase inteira). */
  passo?: 1 | 2 | 3
  /** Origem real da lembrança usada em 'parecido', quando houver. */
  lembrancaFonte?: string
  /** Detalhe curto de falha quando status === 'falha'. */
  erro?: string
}

export interface TurnoElegivel {
  /** Id único do turno (idempotente). */
  turno: string
  conversa: string
  t: number
  lang: string
  nivel: Level
  cidade: string
  npc: string
  cena?: string
  missao?: string
  /** Se o jogador enviou resposta neste turno (false = abandonou antes de enviar). */
  enviado?: boolean
}

export interface MemoriaAjudas {
  v: 1
  eventos: EventoAjuda[]
  turnosElegiveis: TurnoElegivel[]
}

export interface LoteAjudas {
  eventos: EventoAjuda[]
  turnosElegiveis: TurnoElegivel[]
}

export interface ResultadoLoteAjudas {
  aceitos: number
  repetidos: number
  aceitosEventos: string[]
  repetidosEventos: string[]
  aceitosTurnos: string[]
  repetidosTurnos: string[]
}

/** Resumo das ajudas efetivamente usadas antes de enviar um turno (enviado no PedidoTurno). */
export interface AjudaNoTurno {
  funcao: FuncaoAjuda
  subacao?: string
  /** Forma linguística que ficou visível/foi inserida nesta ajuda. */
  pista?: string
  /** true quando expôs forma linguística no idioma-alvo (não conta como domínio autônomo). */
  exposicaoLinguistica: boolean
  desfecho?: DesfechoAjuda
}

export interface FiltroAjudas {
  lang?: string
  nivel?: Level
  npc?: string
  cidade?: string
}

export interface EstatisticaFuncao {
  usosEfetivos: number
  falhas: number
  aberturas: number
  turnosDistintos: number
  percentualTurnos: number
  porSubacao: Record<string, number>
  porDesfecho: Record<DesfechoAjuda, number>
}

export interface ResumoRecorteAjudas {
  usosEfetivos: number
  turnosElegiveis: number
  turnosAssistidos: number
  percentualTurnosAssistidos: number
}

export interface EstatisticasAjudas {
  filtro: FiltroAjudas
  totalEventos: number
  aberturasPainel: number
  usosEfetivos: number
  falhas: number
  consultasIntencao: number
  exposicoesForma: number
  turnosElegiveis: number
  /** Turnos distintos com ao menos 1 uso efetivo (duas ajudas no mesmo turno = 1 turno assistido). */
  turnosAssistidos: number
  percentualTurnosAssistidos: number
  turnosComExposicaoForma: number
  turnosApenasIntencao: number
  porFuncao: Record<FuncaoAjuda, EstatisticaFuncao>
  porSubacao: Record<string, number>
  porIdioma: Record<string, ResumoRecorteAjudas>
  porIdiomaNivel: Record<string, ResumoRecorteAjudas & { lang: string; nivel: Level }>
}

const TETO_EVENTOS = 4000
const TETO_TURNOS = 4000
const ID_RE = /^[\w:#.@-]{4,100}$/
const LANG_RE = /^[a-z]{2,3}$/

const str = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
const round1 = (n: number) => Math.round(n * 10) / 10
const pct = (parte: number, total: number) => (total > 0 ? round1((parte / total) * 100) : 0)

export const naturezaPadrao = (funcao: FuncaoAjuda): NaturezaAjuda =>
  funcao === 'painel' ? 'painel' : funcao === 'entender' || funcao === 'ideias' ? 'intencao' : 'forma_linguistica'

export const exposicaoDeFuncao = (funcao: FuncaoAjuda): boolean => naturezaPadrao(funcao) === 'forma_linguistica'

export const memoriaAjudasVazia = (): MemoriaAjudas => ({ v: 1, eventos: [], turnosElegiveis: [] })
export const loteAjudasVazio = (): LoteAjudas => ({ eventos: [], turnosElegiveis: [] })

function tempoSeguro(x: unknown, agora?: number): number {
  const n = Number(x)
  if (!Number.isFinite(n)) return agora ?? 0
  if (agora !== undefined) return Math.min(agora + 600_000, Math.max(1_500_000_000_000, Math.floor(n)))
  return Math.max(0, Math.floor(n))
}

export function sanitizarEventoAjuda(raw: unknown, agora?: number): EventoAjuda | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const id = str(o.id, 100)
  const lang = str(o.lang, 4)
  if (!ID_RE.test(id) || !LANG_RE.test(lang)) return null
  const funcao = FUNCOES_AJUDA.find(f => f === o.funcao)
  if (!funcao) return null
  const nivel = (LEVELS as readonly string[]).includes(o.nivel as string) ? (o.nivel as Level) : 'A1'
  const statusPadrao: StatusAjuda = funcao === 'painel' ? 'abertura' : 'concluido'
  const status = STATUS_AJUDA.find(s => s === o.status) ?? statusPadrao
  const natureza = NATUREZAS_AJUDA.find(n => n === o.natureza) ?? naturezaPadrao(funcao)
  const desfecho = DESFECHOS_AJUDA.find(d => d === o.desfecho) ?? 'consultou'
  const passoNum = Number(o.passo)
  const passo = passoNum === 1 || passoNum === 2 || passoNum === 3 ? passoNum : undefined
  const subacao = str(o.subacao, 60)
  const cena = str(o.cena, 140)
  const missao = str(o.missao, 160)
  const falaMotivadora = str(o.falaMotivadora, 240)
  const trechoOuIntencao = str(o.trechoOuIntencao, 240)
  const pistaRevelada = str(o.pistaRevelada, 240)
  const lembrancaFonte = str(o.lembrancaFonte, 160)
  const erro = str(o.erro, 120)
  return {
    id,
    t: tempoSeguro(o.t, agora),
    lang,
    nivel,
    funcao,
    status: funcao === 'painel' && status !== 'falha' ? 'abertura' : status,
    natureza: funcao === 'painel' ? 'painel' : natureza,
    desfecho,
    conversa: str(o.conversa, 80),
    turno: str(o.turno, 80),
    cidade: str(o.cidade, 30),
    npc: str(o.npc, 40),
    ...(subacao ? { subacao } : {}),
    ...(cena ? { cena } : {}),
    ...(missao ? { missao } : {}),
    ...(falaMotivadora ? { falaMotivadora } : {}),
    ...(trechoOuIntencao ? { trechoOuIntencao } : {}),
    ...(pistaRevelada ? { pistaRevelada } : {}),
    ...(passo ? { passo } : {}),
    ...(lembrancaFonte ? { lembrancaFonte } : {}),
    ...(erro ? { erro } : {}),
  }
}

export function sanitizarTurnoElegivel(raw: unknown, agora?: number): TurnoElegivel | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const turno = str(o.turno, 100)
  const lang = str(o.lang, 4)
  if (!ID_RE.test(turno) || !LANG_RE.test(lang)) return null
  const nivel = (LEVELS as readonly string[]).includes(o.nivel as string) ? (o.nivel as Level) : 'A1'
  const cena = str(o.cena, 140)
  const missao = str(o.missao, 160)
  return {
    turno,
    conversa: str(o.conversa, 80),
    t: tempoSeguro(o.t, agora),
    lang,
    nivel,
    cidade: str(o.cidade, 30),
    npc: str(o.npc, 40),
    ...(cena ? { cena } : {}),
    ...(missao ? { missao } : {}),
    ...(typeof o.enviado === 'boolean' ? { enviado: o.enviado } : {}),
  }
}

/** Valida e sanitiza um lote `{ eventos, turnosElegiveis }` vindo do aparelho. */
export function lerLoteAjudas(raw: unknown, agora?: number): LoteAjudas {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return loteAjudasVazio()
  const o = raw as Record<string, unknown>
  const eventos: EventoAjuda[] = []
  const turnosElegiveis: TurnoElegivel[] = []
  for (const x of (Array.isArray(o.eventos) ? o.eventos : []).slice(0, 400)) {
    const ev = sanitizarEventoAjuda(x, agora)
    if (ev) eventos.push(ev)
  }
  for (const x of (Array.isArray(o.turnosElegiveis) ? o.turnosElegiveis : []).slice(0, 400)) {
    const t = sanitizarTurnoElegivel(x, agora)
    if (t) turnosElegiveis.push(t)
  }
  return { eventos, turnosElegiveis }
}

/** Normaliza uma `MemoriaAjudas` persistida (retrocompatível com contas antigas sem o campo). */
export function normalizarMemoriaAjudas(raw: unknown): MemoriaAjudas {
  const base = memoriaAjudasVazia()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base
  const o = raw as Partial<MemoriaAjudas>
  if (o.v !== 1 && !Array.isArray(o.eventos) && !Array.isArray(o.turnosElegiveis)) return base
  const lote: LoteAjudas = {
    eventos: (Array.isArray(o.eventos) ? o.eventos : []).map(x => sanitizarEventoAjuda(x)).filter((x): x is EventoAjuda => x !== null),
    turnosElegiveis: (Array.isArray(o.turnosElegiveis) ? o.turnosElegiveis : []).map(x => sanitizarTurnoElegivel(x)).filter((x): x is TurnoElegivel => x !== null),
  }
  aplicarLoteAjudas(base, lote)
  return base
}

/** Aplica um lote de forma estritamente idempotente: mesmo `id` de evento ou `turno` não conta de novo. */
export function aplicarLoteAjudas(mem: MemoriaAjudas, lote: LoteAjudas): ResultadoLoteAjudas {
  const vistosEv = new Set(mem.eventos.map(e => e.id))
  const vistosTurno = new Set(mem.turnosElegiveis.map(t => t.turno))
  const aceitosEventos: string[] = []
  const repetidosEventos: string[] = []
  const aceitosTurnos: string[] = []
  const repetidosTurnos: string[] = []

  for (const ev of lote.eventos) {
    if (vistosEv.has(ev.id)) { repetidosEventos.push(ev.id); continue }
    vistosEv.add(ev.id)
    mem.eventos.push(ev)
    aceitosEventos.push(ev.id)
  }
  for (const t of lote.turnosElegiveis) {
    if (vistosTurno.has(t.turno)) { repetidosTurnos.push(t.turno); continue }
    vistosTurno.add(t.turno)
    mem.turnosElegiveis.push(t)
    aceitosTurnos.push(t.turno)
  }
  if (aceitosEventos.length) {
    mem.eventos.sort((a, b) => a.t - b.t || a.id.localeCompare(b.id))
    if (mem.eventos.length > TETO_EVENTOS) mem.eventos.splice(0, mem.eventos.length - TETO_EVENTOS)
  }
  if (aceitosTurnos.length) {
    mem.turnosElegiveis.sort((a, b) => a.t - b.t || a.turno.localeCompare(b.turno))
    if (mem.turnosElegiveis.length > TETO_TURNOS) mem.turnosElegiveis.splice(0, mem.turnosElegiveis.length - TETO_TURNOS)
  }
  return {
    aceitos: aceitosEventos.length + aceitosTurnos.length,
    repetidos: repetidosEventos.length + repetidosTurnos.length,
    aceitosEventos,
    repetidosEventos,
    aceitosTurnos,
    repetidosTurnos,
  }
}

export function juntarMemoriaAjudas(destino: MemoriaAjudas, origem: MemoriaAjudas): ResultadoLoteAjudas {
  return aplicarLoteAjudas(destino, { eventos: origem.eventos, turnosElegiveis: origem.turnosElegiveis })
}

const casaFiltro = (item: { lang: string; nivel: Level; npc: string; cidade: string }, f: FiltroAjudas): boolean => {
  if (f.lang && item.lang !== f.lang) return false
  if (f.nivel && item.nivel !== f.nivel) return false
  if (f.npc && item.npc !== f.npc) return false
  if (f.cidade && item.cidade !== f.cidade) return false
  return true
}

export function filtrarMemoriaAjudas(mem: MemoriaAjudas, filtro: FiltroAjudas = {}): MemoriaAjudas {
  return {
    v: 1,
    eventos: mem.eventos.filter(e => casaFiltro(e, filtro)),
    turnosElegiveis: mem.turnosElegiveis.filter(t => casaFiltro(t, filtro)),
  }
}

const desfechosVazios = (): Record<DesfechoAjuda, number> => ({ consultou: 0, inseriu: 0, editou: 0, enviou: 0, descartou: 0 })
const funcaoVazia = (): EstatisticaFuncao => ({ usosEfetivos: 0, falhas: 0, aberturas: 0, turnosDistintos: 0, percentualTurnos: 0, porSubacao: {}, porDesfecho: desfechosVazios() })

/**
 * Estatísticas por recorte (idioma, nível, morador, cidade).
 * - Abertura do painel não entra em usos efetivos nem em turnos assistidos.
 * - Falhas contam separado de usos concluídos.
 * - Consulta de intenção (entender, ideias) separa-se de exposição à forma linguística.
 * - Duas ajudas no mesmo turno contam em cada função e como UM único turno assistido no total.
 */
export function estatisticasAjudas(mem: MemoriaAjudas, filtro: FiltroAjudas = {}): EstatisticasAjudas {
  const rec = filtrarMemoriaAjudas(mem, filtro)
  const turnosElegiveisSet = new Set(rec.turnosElegiveis.map(t => t.turno))
  const totalTurnosElegiveis = turnosElegiveisSet.size

  const porFuncao = Object.fromEntries(FUNCOES_AJUDA.map(f => [f, funcaoVazia()])) as Record<FuncaoAjuda, EstatisticaFuncao>
  const turnosPorFuncao = Object.fromEntries(FUNCOES_AJUDA.map(f => [f, new Set<string>()])) as Record<FuncaoAjuda, Set<string>>
  const porSubacao: Record<string, number> = {}
  const turnosAssistidosSet = new Set<string>()
  const turnosFormaSet = new Set<string>()

  let aberturasPainel = 0
  let usosEfetivos = 0
  let falhas = 0
  let consultasIntencao = 0
  let exposicoesForma = 0

  const porLang = new Map<string, { usos: number; elegiveis: Set<string>; assistidos: Set<string> }>()
  const porLangNivel = new Map<string, { lang: string; nivel: Level; usos: number; elegiveis: Set<string>; assistidos: Set<string> }>()
  const grupoLang = (lang: string) => {
    let g = porLang.get(lang)
    if (!g) { g = { usos: 0, elegiveis: new Set(), assistidos: new Set() }; porLang.set(lang, g) }
    return g
  }
  const grupoLangNivel = (lang: string, nivel: Level) => {
    const k = `${lang}:${nivel}`
    let g = porLangNivel.get(k)
    if (!g) { g = { lang, nivel, usos: 0, elegiveis: new Set(), assistidos: new Set() }; porLangNivel.set(k, g) }
    return g
  }

  for (const t of rec.turnosElegiveis) {
    grupoLang(t.lang).elegiveis.add(t.turno)
    grupoLangNivel(t.lang, t.nivel).elegiveis.add(t.turno)
  }

  for (const ev of rec.eventos) {
    const fn = porFuncao[ev.funcao]
    if (ev.status === 'falha') {
      falhas++
      fn.falhas++
      continue
    }
    if (ev.status === 'abertura' || ev.funcao === 'painel') {
      aberturasPainel++
      fn.aberturas++
      if (ev.subacao) fn.porSubacao[ev.subacao] = (fn.porSubacao[ev.subacao] ?? 0) + 1
      continue
    }
    usosEfetivos++
    fn.usosEfetivos++
    fn.porDesfecho[ev.desfecho] = (fn.porDesfecho[ev.desfecho] ?? 0) + 1
    if (ev.subacao) {
      fn.porSubacao[ev.subacao] = (fn.porSubacao[ev.subacao] ?? 0) + 1
      porSubacao[ev.subacao] = (porSubacao[ev.subacao] ?? 0) + 1
    }
    if (ev.natureza === 'intencao') consultasIntencao++
    else if (ev.natureza === 'forma_linguistica') exposicoesForma++

    const gl = grupoLang(ev.lang)
    const gln = grupoLangNivel(ev.lang, ev.nivel)
    gl.usos++
    gln.usos++

    if (ev.turno) {
      turnosPorFuncao[ev.funcao].add(ev.turno)
      turnosAssistidosSet.add(ev.turno)
      gl.assistidos.add(ev.turno)
      gln.assistidos.add(ev.turno)
      if (ev.natureza === 'forma_linguistica') turnosFormaSet.add(ev.turno)
    }
  }

  for (const f of FUNCOES_AJUDA) {
    const n = turnosPorFuncao[f].size
    porFuncao[f].turnosDistintos = n
    porFuncao[f].percentualTurnos = pct(n, totalTurnosElegiveis)
  }

  let turnosApenasIntencao = 0
  for (const t of turnosAssistidosSet) if (!turnosFormaSet.has(t)) turnosApenasIntencao++

  const porIdioma: EstatisticasAjudas['porIdioma'] = {}
  for (const [lang, g] of porLang) {
    porIdioma[lang] = {
      usosEfetivos: g.usos,
      turnosElegiveis: g.elegiveis.size,
      turnosAssistidos: g.assistidos.size,
      percentualTurnosAssistidos: pct(g.assistidos.size, g.elegiveis.size),
    }
  }
  const porIdiomaNivel: EstatisticasAjudas['porIdiomaNivel'] = {}
  for (const [k, g] of porLangNivel) {
    porIdiomaNivel[k] = {
      lang: g.lang,
      nivel: g.nivel,
      usosEfetivos: g.usos,
      turnosElegiveis: g.elegiveis.size,
      turnosAssistidos: g.assistidos.size,
      percentualTurnosAssistidos: pct(g.assistidos.size, g.elegiveis.size),
    }
  }

  return {
    filtro,
    totalEventos: rec.eventos.length,
    aberturasPainel,
    usosEfetivos,
    falhas,
    consultasIntencao,
    exposicoesForma,
    turnosElegiveis: totalTurnosElegiveis,
    turnosAssistidos: turnosAssistidosSet.size,
    percentualTurnosAssistidos: pct(turnosAssistidosSet.size, totalTurnosElegiveis),
    turnosComExposicaoForma: turnosFormaSet.size,
    turnosApenasIntencao,
    porFuncao,
    porSubacao,
    porIdioma,
    porIdiomaNivel,
  }
}
