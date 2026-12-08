// Memória persistente, idempotente e auditável do tradutor e das ajudas na conversa livre (sem DOM, sem rede).
// Separa abertura de painel, falhas, consulta de intenção, exposição à forma, produção assistida e recuperação
// independente posterior, além de gerar prática relacionada sob demanda com outro interlocutor/cenário para o Caderno.
import type { ItemCurriculo } from '../curriculo.ts'
import { LEVELS, type CityContent, type Level } from '../types.ts'
import { idVariante } from './adaptacao.ts'
import { ehLatino, fracaoNativa, nomeIdioma, parecePortuguesBr } from './escrita.ts'
import { situacoesPara, type Situacao } from './fontes.ts'
import { langDoItem } from './livro.ts'
import { acharItens, type RegistroAprendizado } from './motor.ts'
import type { Evidencia, Fala, Ficha } from './tipos.ts'

export const FUNCOES_AJUDA = [
  'traduzir',
  'entender',
  'ideias',
  'falta_palavra',
  'comeco',
  'parecido',
  'ensaiar',
  'naturalidade',
] as const
export type FuncaoAjuda = (typeof FUNCOES_AJUDA)[number]

export const SUBACOES_AJUDA = [
  'abrir_painel',
  'traduzir_auto',
  'traduzir_manual',
  'corrigir_origem',
  'simplificar',
  'explicar_intencao',
  'escolher_ideia',
  'ideia_autoral',
  'inserir_palavra',
  'comeco_continuar',
  'comeco_pista_extra',
  'comeco_frase_inteira',
  'parecido_adaptar',
  'parecido_aprender_nova',
  'ensaio_ouvir_normal',
  'ensaio_ouvir_devagar',
  'ensaio_ocultar_texto',
  'ensaio_gravar',
  'ensaio_repetir',
  'naturalidade_checar',
  'naturalidade_ajustar_tom',
] as const
export type SubacaoAjuda = (typeof SUBACOES_AJUDA)[number]

export const CLASSES_EVENTO_AJUDA = [
  'abertura_painel',
  'falha',
  'consulta_intencao',
  'exposicao_forma',
  'uso_efetivo',
] as const
export type ClasseEventoAjuda = (typeof CLASSES_EVENTO_AJUDA)[number]

export const DESFECHOS_AJUDA = [
  'consultou',
  'inseriu',
  'editou',
  'enviou',
  'descartou',
  'falhou',
] as const
export type DesfechoAjuda = (typeof DESFECHOS_AJUDA)[number]

/** Funções que só tratam de intenção/situação em português (nunca entregam forma no idioma-alvo). */
export const FUNCOES_CONSULTA_INTENCAO: ReadonlySet<FuncaoAjuda> = new Set(['entender', 'ideias'])
/** Funções que expõem forma linguística no idioma-alvo (produção resultante é assistida, nunca recuperação). */
export const FUNCOES_EXPOSICAO_FORMA: ReadonlySet<FuncaoAjuda> = new Set([
  'traduzir', 'falta_palavra', 'comeco', 'parecido', 'ensaiar', 'naturalidade',
])

const SET_FUNCOES: ReadonlySet<string> = new Set(FUNCOES_AJUDA)
const SET_SUBACOES: ReadonlySet<string> = new Set(SUBACOES_AJUDA)
const SET_CLASSES: ReadonlySet<string> = new Set(CLASSES_EVENTO_AJUDA)
const SET_DESFECHOS: ReadonlySet<string> = new Set(DESFECHOS_AJUDA)
const SET_NIVEIS: ReadonlySet<string> = new Set(LEVELS)

export interface EventoAjuda {
  id: string
  t: number
  lang: string
  nivel: Level
  conversa: string
  turno: string
  npc: string
  cidade: string
  cena?: string
  missao?: string
  falaMotivadora: string
  trechoOuIntencao: string
  pistaRevelada?: string
  funcao: FuncaoAjuda
  subacao: SubacaoAjuda
  classe: ClasseEventoAjuda
  desfecho: DesfechoAjuda
  itens?: string[]
  ensaioSeq?: number
}

export interface TurnoElegivel {
  turno: string
  t: number
  lang: string
  nivel: Level
  conversa: string
  npc: string
  cidade: string
}

export interface MemoriaAjudas {
  v: 1
  eventos: EventoAjuda[]
  turnosElegiveis: TurnoElegivel[]
  vistos: string[]
}

export const TETO_EVENTOS_AJUDA = 4000
export const TETO_TURNOS_ELEGIVEIS = 4000
export const TETO_VISTOS_AJUDA = 8000

const PRIORIDADE_DESFECHO: Record<DesfechoAjuda, number> = {
  falhou: 0,
  consultou: 1,
  inseriu: 2,
  editou: 3,
  descartou: 4,
  enviou: 5,
}

const PRIORIDADE_CLASSE: Record<ClasseEventoAjuda, number> = {
  falha: 0,
  abertura_painel: 1,
  consulta_intencao: 2,
  exposicao_forma: 3,
  uso_efetivo: 4,
}

// ───────────────────────── Classificação pedagógica ─────────────────────────

export const ehFalhaAjuda = (ev: Pick<EventoAjuda, 'classe' | 'desfecho'>): boolean =>
  ev.classe === 'falha' || ev.desfecho === 'falhou'

export const ehAberturaPainel = (ev: Pick<EventoAjuda, 'classe' | 'subacao' | 'desfecho'>): boolean =>
  !ehFalhaAjuda(ev) && (ev.classe === 'abertura_painel' || ev.subacao === 'abrir_painel')

export const ehUsoEfetivo = (ev: Pick<EventoAjuda, 'classe' | 'subacao' | 'desfecho'>): boolean =>
  !ehFalhaAjuda(ev) && !ehAberturaPainel(ev)

export const ehConsultaIntencao = (ev: Pick<EventoAjuda, 'classe' | 'subacao' | 'desfecho' | 'funcao'>): boolean =>
  ehUsoEfetivo(ev) && (ev.classe === 'consulta_intencao' || (ev.classe === 'uso_efetivo' && FUNCOES_CONSULTA_INTENCAO.has(ev.funcao)))

export const ehExposicaoForma = (ev: Pick<EventoAjuda, 'classe' | 'subacao' | 'desfecho' | 'funcao'>): boolean =>
  ehUsoEfetivo(ev) && (ev.classe === 'exposicao_forma' || (ev.classe === 'uso_efetivo' && FUNCOES_EXPOSICAO_FORMA.has(ev.funcao)))

export const ehProducaoAssistida = (ev: Pick<EventoAjuda, 'classe' | 'subacao' | 'desfecho' | 'funcao'>): boolean =>
  ehExposicaoForma(ev) && ev.desfecho === 'enviou'

// ───────────────────────── Persistência e Idempotência ─────────────────────────

export const memoriaAjudasVazia = (): MemoriaAjudas => ({
  v: 1,
  eventos: [],
  turnosElegiveis: [],
  vistos: [],
})

const cortar = (s: unknown, max: number): string => (typeof s === 'string' ? s.trim().slice(0, max) : '')

function sanitizarItens(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out = [...new Set(raw.map(x => cortar(x, 100)).filter(Boolean))].slice(0, 16)
  return out.length ? out : undefined
}

function normalizarEvento(raw: unknown): EventoAjuda | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const id = cortar(o.id, 100)
  const lang = cortar(o.lang, 12)
  const t = Number(o.t)
  if (!id || !lang || !Number.isFinite(t) || t < 0) return null
  if (typeof o.funcao !== 'string' || !SET_FUNCOES.has(o.funcao)) return null
  if (typeof o.subacao !== 'string' || !SET_SUBACOES.has(o.subacao)) return null
  if (typeof o.classe !== 'string' || !SET_CLASSES.has(o.classe)) return null
  if (typeof o.desfecho !== 'string' || !SET_DESFECHOS.has(o.desfecho)) return null
  const nivel: Level = typeof o.nivel === 'string' && SET_NIVEIS.has(o.nivel) ? (o.nivel as Level) : 'A1'
  const cena = cortar(o.cena, 80)
  const missao = cortar(o.missao, 80)
  const pistaRevelada = cortar(o.pistaRevelada, 240)
  const itens = sanitizarItens(o.itens)
  const seq = Number(o.ensaioSeq)
  const ensaioSeq = Number.isInteger(seq) && seq > 0 ? seq : undefined
  return {
    id,
    t,
    lang,
    nivel,
    conversa: cortar(o.conversa, 80),
    turno: cortar(o.turno, 80),
    npc: cortar(o.npc, 40),
    cidade: cortar(o.cidade, 40),
    ...(cena ? { cena } : {}),
    ...(missao ? { missao } : {}),
    falaMotivadora: cortar(o.falaMotivadora, 240),
    trechoOuIntencao: cortar(o.trechoOuIntencao, 240),
    ...(pistaRevelada ? { pistaRevelada } : {}),
    funcao: o.funcao as FuncaoAjuda,
    subacao: o.subacao as SubacaoAjuda,
    classe: o.classe as ClasseEventoAjuda,
    desfecho: o.desfecho as DesfechoAjuda,
    ...(itens ? { itens } : {}),
    ...(ensaioSeq !== undefined ? { ensaioSeq } : {}),
  }
}

function normalizarTurnoElegivel(raw: unknown): TurnoElegivel | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const turno = cortar(o.turno, 80)
  const lang = cortar(o.lang, 12)
  const t = Number(o.t)
  if (!turno || !lang || !Number.isFinite(t) || t < 0) return null
  const nivel: Level = typeof o.nivel === 'string' && SET_NIVEIS.has(o.nivel) ? (o.nivel as Level) : 'A1'
  return {
    turno,
    t,
    lang,
    nivel,
    conversa: cortar(o.conversa, 80),
    npc: cortar(o.npc, 40),
    cidade: cortar(o.cidade, 40),
  }
}

/** Mescla determinística para mesmo `id` de evento: nunca regride desfecho e nunca duplica contagem. */
function mesclarEventoExistente(atual: EventoAjuda, recebido: EventoAjuda): boolean {
  let mudou = false
  const prioridade = PRIORIDADE_DESFECHO[recebido.desfecho] - PRIORIDADE_DESFECHO[atual.desfecho]
  if (prioridade > 0) {
    atual.desfecho = recebido.desfecho
    mudou = true
  }
  if (
    PRIORIDADE_CLASSE[recebido.classe] > PRIORIDADE_CLASSE[atual.classe]
    && !ehFalhaAjuda(atual)
    && !ehAberturaPainel(atual)
    && !ehFalhaAjuda(recebido)
    && !ehAberturaPainel(recebido)
  ) {
    atual.classe = recebido.classe
    mudou = true
  }
  if (recebido.pistaRevelada && (!atual.pistaRevelada || prioridade > 0 || (prioridade === 0 && recebido.pistaRevelada.length > atual.pistaRevelada.length))) {
    atual.pistaRevelada = recebido.pistaRevelada
    mudou = true
  }
  if (recebido.cena && !atual.cena) { atual.cena = recebido.cena; mudou = true }
  if (recebido.missao && !atual.missao) { atual.missao = recebido.missao; mudou = true }
  if (recebido.itens?.length) {
    const combinados = atual.funcao === 'falta_palavra' && prioridade !== 0
      ? prioridade > 0 ? recebido.itens : (atual.itens ?? [])
      : [...new Set([...(atual.itens ?? []), ...recebido.itens])].slice(0, 16)
    if (combinados.join('|') !== (atual.itens ?? []).join('|')) {
      atual.itens = combinados
      mudou = true
    }
  }
  return mudou
}

export function normalizarMemoriaAjudas(raw: unknown): MemoriaAjudas {
  const o = raw as Partial<MemoriaAjudas> | null
  if (!o || typeof o !== 'object' || o.v !== 1) return memoriaAjudasVazia()
  const mem = memoriaAjudasVazia()
  if (Array.isArray(o.vistos)) {
    const seen = new Set<string>()
    for (const v of o.vistos) {
      const id = cortar(v, 100)
      if (id && !seen.has(id)) { seen.add(id); mem.vistos.push(id) }
    }
  }
  if (Array.isArray(o.eventos)) {
    // Eventos já presentes na persistência podem constar em `vistos`; reconstruímos a lista sem perder nada.
    const porId = new Map<string, EventoAjuda>()
    for (const item of o.eventos) {
      const ev = normalizarEvento(item)
      if (!ev) continue
      const ja = porId.get(ev.id)
      if (ja) mesclarEventoExistente(ja, ev)
      else { porId.set(ev.id, ev); mem.eventos.push(ev) }
    }
    mem.eventos.sort((a, b) => a.t - b.t || a.id.localeCompare(b.id))
    if (mem.eventos.length > TETO_EVENTOS_AJUDA) mem.eventos.splice(0, mem.eventos.length - TETO_EVENTOS_AJUDA)
    const vistosSet = new Set(mem.vistos)
    for (const ev of mem.eventos) {
      if (!vistosSet.has(ev.id)) { vistosSet.add(ev.id); mem.vistos.push(ev.id) }
    }
  }
  if (mem.vistos.length > TETO_VISTOS_AJUDA) mem.vistos.splice(0, mem.vistos.length - TETO_VISTOS_AJUDA)
  if (Array.isArray(o.turnosElegiveis)) registrarTurnosElegiveis(mem, o.turnosElegiveis as TurnoElegivel[])
  return mem
}

/**
 * Registra eventos de ajuda com idempotência por `id`:
 * - rerender, retry e sync repetida com mesmo `id` nunca duplicam contagem;
 * - novo ensaio deliberado com `id` novo conta normalmente;
 * - mesmo `id` com progressão determinística de desfecho (ex.: consultou → enviou) atualiza o registro no lugar.
 * Devolve somente os eventos novos inseridos.
 */
export function registrarEventosAjuda(mem: MemoriaAjudas, evs: readonly EventoAjuda[]): EventoAjuda[] {
  const vistos = new Set(mem.vistos)
  const porId = new Map<string, EventoAjuda>()
  for (const e of mem.eventos) {
    porId.set(e.id, e)
    if (!vistos.has(e.id)) { vistos.add(e.id); mem.vistos.push(e.id) }
  }
  const aceitos: EventoAjuda[] = []
  for (const bruto of evs) {
    const ev = normalizarEvento(bruto)
    if (!ev) continue
    const existente = porId.get(ev.id)
    if (existente) {
      mesclarEventoExistente(existente, ev)
      continue
    }
    if (vistos.has(ev.id)) continue
    porId.set(ev.id, ev)
    vistos.add(ev.id)
    mem.vistos.push(ev.id)
    mem.eventos.push(ev)
    aceitos.push(ev)
  }
  if (aceitos.length) {
    mem.eventos.sort((a, b) => a.t - b.t || a.id.localeCompare(b.id))
    if (mem.eventos.length > TETO_EVENTOS_AJUDA) mem.eventos.splice(0, mem.eventos.length - TETO_EVENTOS_AJUDA)
    if (mem.vistos.length > TETO_VISTOS_AJUDA) mem.vistos.splice(0, mem.vistos.length - TETO_VISTOS_AJUDA)
  }
  return aceitos
}

/**
 * Atualiza de forma explícita, determinística e idempotente o desfecho final de um uso já registrado,
 * sem criar novo evento nem duplicar contagem. Nunca regride `enviou` para `consultou`/`inseriu`/`descartou`.
 */
export function atualizarDesfechoAjuda(
  mem: MemoriaAjudas,
  id: string,
  desfecho: DesfechoAjuda,
  extra?: { pistaRevelada?: string; itens?: readonly string[]; classe?: ClasseEventoAjuda },
): EventoAjuda | null {
  if (!SET_DESFECHOS.has(desfecho)) return null
  const ev = mem.eventos.find(e => e.id === id)
  if (!ev) return null
  const classeAlvo = extra?.classe && SET_CLASSES.has(extra.classe) ? extra.classe : ev.classe
  const pista = extra?.pistaRevelada ? cortar(extra.pistaRevelada, 240) : ev.pistaRevelada
  const itens = extra?.itens ? sanitizarItens(extra.itens) : undefined
  mesclarEventoExistente(ev, { ...ev, desfecho, classe: classeAlvo, ...(pista ? { pistaRevelada: pista } : {}), ...(itens ? { itens } : {}) })
  return ev
}

/** Registra turnos elegíveis (deduplicados por `turno`). Devolve apenas os novos inseridos. */
export function registrarTurnosElegiveis(mem: MemoriaAjudas, turnos: readonly TurnoElegivel[]): TurnoElegivel[] {
  const vistos = new Set(mem.turnosElegiveis.map(x => x.turno))
  const aceitos: TurnoElegivel[] = []
  for (const bruto of turnos) {
    const t = normalizarTurnoElegivel(bruto)
    if (!t || vistos.has(t.turno)) continue
    vistos.add(t.turno)
    mem.turnosElegiveis.push(t)
    aceitos.push(t)
  }
  if (aceitos.length) {
    mem.turnosElegiveis.sort((a, b) => a.t - b.t || a.turno.localeCompare(b.turno))
    if (mem.turnosElegiveis.length > TETO_TURNOS_ELEGIVEIS) {
      mem.turnosElegiveis.splice(0, mem.turnosElegiveis.length - TETO_TURNOS_ELEGIVEIS)
    }
  }
  return aceitos
}

/** Merge idempotente para sincronização offline / multiaparelho. */
export function juntarMemoriasAjudas(destino: MemoriaAjudas, origem: MemoriaAjudas): MemoriaAjudas {
  registrarEventosAjuda(destino, origem.eventos)
  const vistos = new Set(destino.vistos)
  for (const v of origem.vistos) {
    const id = cortar(v, 100)
    if (id && !vistos.has(id)) { vistos.add(id); destino.vistos.push(id) }
  }
  if (destino.vistos.length > TETO_VISTOS_AJUDA) destino.vistos.splice(0, destino.vistos.length - TETO_VISTOS_AJUDA)
  registrarTurnosElegiveis(destino, origem.turnosElegiveis)
  return destino
}

// ───────────────────────── Recuperação posterior e Estatísticas ─────────────────────────

export interface FiltroAjudas {
  lang?: string
  nivel?: Level | ''
}

export interface RecuperacaoPosterior {
  recuperou: boolean
  /** Itens de `evento.itens` que foram produzidos de forma autônoma depois do evento. */
  itens: string[]
  primeiraEm: number | null
  ultimaEm: number | null
  npc?: string
  onde?: string
  trecho?: string
  nivel?: 'recuperado' | 'reutilizado'
  total: number
}

export interface EstatisticaFuncaoAjuda {
  funcao: FuncaoAjuda
  usos: number
  turnosDistintos: number
  percentualSobreElegiveis: number
  consultasIntencao: number
  exposicoesForma: number
  producoesAssistidas: number
  recuperacoesPosteriores: number
  desfechos: Record<DesfechoAjuda, number>
}

export interface EstatisticasAjudas {
  filtro: { lang: string; nivel: Level | '' }
  usosEfetivos: number
  aberturasPainel: number
  falhas: number
  turnosElegiveis: number
  turnosAssistidos: number
  percentualTurnosAssistidos: number
  consultasIntencao: number
  exposicoesForma: number
  producoesAssistidas: number
  recuperacoesIndependentesPosteriores: number
  itensRecuperadosPosteriores: string[]
  porFuncao: Record<FuncaoAjuda, EstatisticaFuncaoAjuda>
  porSubacao: Partial<Record<SubacaoAjuda, number>>
  porDesfecho: Record<DesfechoAjuda, number>
  idiomas: string[]
  niveis: Level[]
}

export type TipoPedagogicoOcorrencia =
  | 'abertura_painel'
  | 'falha'
  | 'consulta_intencao'
  | 'exposicao_forma'
  | 'producao_assistida'

export interface OcorrenciaAjuda {
  evento: EventoAjuda
  tipoPedagogico: TipoPedagogicoOcorrencia
  recuperacao: RecuperacaoPosterior
}

export interface FiltroOcorrenciasAjuda extends FiltroAjudas {
  funcao?: FuncaoAjuda
  subacao?: SubacaoAjuda
  desfecho?: DesfechoAjuda
  npc?: string
  cidade?: string
  incluirNaoEfetivos?: boolean
  somentePendentesRecuperacao?: boolean
  antes?: number
  offset?: number
  limite?: number
}

export interface PaginaOcorrenciasAjuda {
  ocorrencias: OcorrenciaAjuda[]
  total: number
  proximoAntes: number | null
  proximoOffset: number | null
}

const pct = (parte: number, total: number): number => (total > 0 ? Math.round((parte / total) * 1000) / 10 : 0)

const desfechosVazios = (): Record<DesfechoAjuda, number> => ({
  consultou: 0,
  inseriu: 0,
  editou: 0,
  enviou: 0,
  descartou: 0,
  falhou: 0,
})

function indexarAutonomas(registro?: RegistroAprendizado): Map<string, Evidencia[]> {
  const mapa = new Map<string, Evidencia[]>()
  if (!registro?.evidencias?.length) return mapa
  for (const e of registro.evidencias) {
    if (e.modo !== 'autonoma') continue
    const lista = mapa.get(e.item)
    if (lista) lista.push(e)
    else mapa.set(e.item, [e])
  }
  for (const lista of mapa.values()) lista.sort((a, b) => a.t - b.t)
  return mapa
}

function recuperacaoComIndice(
  ev: EventoAjuda,
  registro: RegistroAprendizado | undefined,
  autonomas: Map<string, Evidencia[]>,
): RecuperacaoPosterior {
  const vazio: RecuperacaoPosterior = { recuperou: false, itens: [], primeiraEm: null, ultimaEm: null, total: 0 }
  if (!registro || !ehUsoEfetivo(ev) || !ev.itens?.length) return vazio
  const itens: string[] = []
  let primeiraEm: number | null = null
  let ultimaEm: number | null = null
  let primeiraEv: Evidencia | null = null
  let nivelIndice: 'recuperado' | 'reutilizado' | undefined
  let total = 0

  for (const id of ev.itens) {
    const lista = autonomas.get(id) ?? []
    const posteriores = lista.filter(e => e.t > ev.t && (!e.tentativa || !ev.turno || e.tentativa !== ev.turno))
    if (posteriores.length) {
      itens.push(id)
      total += posteriores.length
      const p = posteriores[0]
      const u = posteriores.at(-1)!
      if (primeiraEm === null || p.t < primeiraEm) { primeiraEm = p.t; primeiraEv = p }
      if (ultimaEm === null || u.t > ultimaEm) ultimaEm = u.t
      continue
    }
    // Se a evidência saiu da janela recente, confere o índice permanente da conta (`tr` = última recuperação autônoma).
    const lang = ev.lang || langDoItem(id)
    const ind = registro.indice?.[lang]?.[id] ?? registro.indice?.[langDoItem(id)]?.[id]
    if (ind && ind.n[2] + ind.n[3] > 0 && typeof ind.tr === 'number' && ind.tr > ev.t) {
      itens.push(id)
      total += 1
      if (primeiraEm === null || ind.tr < primeiraEm) {
        primeiraEm = ind.tr
        nivelIndice = ind.n[3] > 0 ? 'reutilizado' : 'recuperado'
      }
      if (ultimaEm === null || ind.tr > ultimaEm) ultimaEm = ind.tr
    }
  }

  if (!itens.length) return vazio
  return {
    recuperou: true,
    itens,
    primeiraEm,
    ultimaEm,
    total,
    ...(primeiraEv
      ? {
          npc: primeiraEv.npc,
          onde: primeiraEv.onde,
          trecho: primeiraEv.trecho,
          nivel: primeiraEv.nivel === 'reutilizado' ? 'reutilizado' : 'recuperado',
        }
      : nivelIndice ? { nivel: nivelIndice } : {}),
  }
}

/** Confere se os itens expostos num evento de ajuda tiveram recuperação independente posterior no registro. */
export function recuperacaoPosteriorDe(ev: EventoAjuda, registro?: RegistroAprendizado): RecuperacaoPosterior {
  return recuperacaoComIndice(ev, registro, indexarAutonomas(registro))
}

function tipoPedagogicoDe(ev: EventoAjuda): TipoPedagogicoOcorrencia {
  if (ehFalhaAjuda(ev)) return 'falha'
  if (ehAberturaPainel(ev)) return 'abertura_painel'
  if (ehConsultaIntencao(ev)) return 'consulta_intencao'
  if (ehProducaoAssistida(ev)) return 'producao_assistida'
  return 'exposicao_forma'
}

function casaFiltro(item: { lang: string; nivel: Level }, filtro: FiltroAjudas): boolean {
  if (filtro.lang && item.lang !== filtro.lang) return false
  if (filtro.nivel && item.nivel !== filtro.nivel) return false
  return true
}

/**
 * Estatísticas completas de uso do tradutor e das ajudas para o recorte `(lang, nivel)`:
 * - exclui aberturas de painel e falhas dos usos efetivos (reportados separadamente);
 * - duas ajudas no mesmo turno somam +1 em cada função e exatamente +1 em `turnosAssistidos`;
 * - separa consulta de intenção, exposição à forma, produção assistida e recuperação independente posterior.
 */
export function estatisticasAjudas(
  mem: MemoriaAjudas,
  filtro: FiltroAjudas = {},
  registro?: RegistroAprendizado,
): EstatisticasAjudas {
  const idiomasSet = new Set<string>()
  const niveisSet = new Set<Level>()
  for (const e of mem.eventos) { idiomasSet.add(e.lang); niveisSet.add(e.nivel) }
  for (const t of mem.turnosElegiveis) { idiomasSet.add(t.lang); niveisSet.add(t.nivel) }

  const elegiveisFiltrados = mem.turnosElegiveis.filter(t => casaFiltro(t, filtro))
  const elegiveisSet = new Set(elegiveisFiltrados.map(t => t.turno))
  const turnosElegiveis = elegiveisSet.size

  const porFuncao = {} as Record<FuncaoAjuda, EstatisticaFuncaoAjuda>
  const turnosPorFuncaoTodos = {} as Record<FuncaoAjuda, Set<string>>
  const turnosPorFuncaoElegiveis = {} as Record<FuncaoAjuda, Set<string>>
  for (const f of FUNCOES_AJUDA) {
    porFuncao[f] = {
      funcao: f,
      usos: 0,
      turnosDistintos: 0,
      percentualSobreElegiveis: 0,
      consultasIntencao: 0,
      exposicoesForma: 0,
      producoesAssistidas: 0,
      recuperacoesPosteriores: 0,
      desfechos: desfechosVazios(),
    }
    turnosPorFuncaoTodos[f] = new Set()
    turnosPorFuncaoElegiveis[f] = new Set()
  }

  const porSubacao: Partial<Record<SubacaoAjuda, number>> = {}
  const porDesfecho = desfechosVazios()
  const turnosAssistidosTodos = new Set<string>()
  const turnosAssistidosElegiveis = new Set<string>()
  const itensRecuperadosSet = new Set<string>()
  const autonomas = indexarAutonomas(registro)

  let usosEfetivos = 0
  let aberturasPainel = 0
  let falhas = 0
  let consultasIntencao = 0
  let exposicoesForma = 0
  let producoesAssistidas = 0
  let recuperacoesIndependentesPosteriores = 0

  for (const ev of mem.eventos) {
    if (!casaFiltro(ev, filtro)) continue
    if (ehFalhaAjuda(ev)) { falhas++; continue }
    if (ehAberturaPainel(ev)) { aberturasPainel++; continue }

    usosEfetivos++
    const fn = porFuncao[ev.funcao]
    fn.usos++
    fn.desfechos[ev.desfecho]++
    porDesfecho[ev.desfecho]++
    porSubacao[ev.subacao] = (porSubacao[ev.subacao] ?? 0) + 1

    if (ev.turno) {
      turnosAssistidosTodos.add(ev.turno)
      turnosPorFuncaoTodos[ev.funcao].add(ev.turno)
      if (elegiveisSet.has(ev.turno)) {
        turnosAssistidosElegiveis.add(ev.turno)
        turnosPorFuncaoElegiveis[ev.funcao].add(ev.turno)
      }
    }

    if (ehConsultaIntencao(ev)) {
      consultasIntencao++
      fn.consultasIntencao++
    } else if (ehExposicaoForma(ev)) {
      exposicoesForma++
      fn.exposicoesForma++
      if (ev.desfecho === 'enviou') {
        producoesAssistidas++
        fn.producoesAssistidas++
      }
      const rec = recuperacaoComIndice(ev, registro, autonomas)
      if (rec.recuperou) {
        recuperacoesIndependentesPosteriores++
        fn.recuperacoesPosteriores++
        for (const id of rec.itens) itensRecuperadosSet.add(id)
      }
    }
  }

  const turnosAssistidos = turnosAssistidosElegiveis.size
  for (const f of FUNCOES_AJUDA) {
    const distintos = turnosPorFuncaoElegiveis[f].size
    porFuncao[f].turnosDistintos = distintos
    porFuncao[f].percentualSobreElegiveis = pct(distintos, turnosElegiveis)
  }

  return {
    filtro: { lang: filtro.lang ?? '', nivel: filtro.nivel ?? '' },
    usosEfetivos,
    aberturasPainel,
    falhas,
    turnosElegiveis,
    turnosAssistidos,
    percentualTurnosAssistidos: pct(turnosAssistidos, turnosElegiveis),
    consultasIntencao,
    exposicoesForma,
    producoesAssistidas,
    recuperacoesIndependentesPosteriores,
    itensRecuperadosPosteriores: [...itensRecuperadosSet],
    porFuncao,
    porSubacao,
    porDesfecho,
    idiomas: [...idiomasSet].sort(),
    niveis: LEVELS.filter(n => niveisSet.has(n)),
  }
}

/** Lista paginável e filtrável de ocorrências (da mais recente à mais antiga), com status de recuperação posterior. */
export function listarOcorrenciasAjuda(
  mem: MemoriaAjudas,
  filtro: FiltroOcorrenciasAjuda = {},
  registro?: RegistroAprendizado,
): PaginaOcorrenciasAjuda {
  const autonomas = indexarAutonomas(registro)
  const ordenados = [...mem.eventos].sort((a, b) => b.t - a.t || b.id.localeCompare(a.id))
  const filtradas: OcorrenciaAjuda[] = []

  for (const ev of ordenados) {
    if (!casaFiltro(ev, filtro)) continue
    if (!filtro.incluirNaoEfetivos && !ehUsoEfetivo(ev)) continue
    if (filtro.funcao && ev.funcao !== filtro.funcao) continue
    if (filtro.subacao && ev.subacao !== filtro.subacao) continue
    if (filtro.desfecho && ev.desfecho !== filtro.desfecho) continue
    if (filtro.npc && ev.npc !== filtro.npc) continue
    if (filtro.cidade && ev.cidade !== filtro.cidade) continue
    const recuperacao = recuperacaoComIndice(ev, registro, autonomas)
    if (filtro.somentePendentesRecuperacao && (!ehExposicaoForma(ev) || recuperacao.recuperou)) continue
    filtradas.push({ evento: ev, tipoPedagogico: tipoPedagogicoDe(ev), recuperacao })
  }

  const total = filtradas.length
  const limite = Math.min(100, Math.max(1, filtro.limite ?? 20))
  const base = filtro.antes !== undefined ? filtradas.filter(o => o.evento.t < filtro.antes!) : filtradas
  const offset = filtro.antes !== undefined ? 0 : Math.max(0, filtro.offset ?? 0)
  const ocorrencias = base.slice(offset, offset + limite)
  const temMais = offset + ocorrencias.length < base.length

  return {
    ocorrencias,
    total,
    proximoAntes: temMais && ocorrencias.length ? ocorrencias.at(-1)!.evento.t : null,
    proximoOffset: temMais ? offset + ocorrencias.length : null,
  }
}

// ───────────────────────── Prática relacionada sob demanda ─────────────────────────

export interface OpcoesPraticaAjuda {
  itens?: readonly ItemCurriculo[]
  city?: CityContent
  fichas?: Record<string, Ficha>
  nivel?: Level
  nomeIdioma?: string
  evitarNpcs?: readonly string[]
  evitarCenas?: readonly string[]
}

/** Separa "拍照 · pāizhào" ou "我们一起… · Wǒmen yìqǐ… · Vamos juntos" em { orig, rom, pt }. */
function extrairFalaDePista(lang: string, pista: string, ptPadrao: string): Fala | null {
  const limpo = pista.split(' / ')[0].trim()
  if (!limpo) return null
  const partes = limpo.split(/\s*·\s*/).map(s => s.trim()).filter(Boolean)
  if (partes.length === 1) return { orig: partes[0], rom: '', pt: ptPadrao }
  if (ehLatino(lang)) return { orig: partes[0], rom: '', pt: partes[1] ?? ptPadrao }
  return { orig: partes[0], rom: partes[1] ?? '', pt: partes[2] ?? ptPadrao }
}

function mesmaCena(sit: Situacao, evitarCenas: ReadonlySet<string>): boolean {
  if (sit.tipo !== 'cena' || !evitarCenas.size) return false
  if (evitarCenas.has(sit.id)) return true
  const barra = sit.id.indexOf('/')
  const no = barra >= 0 ? sit.id.slice(barra + 1) : sit.id
  return evitarCenas.has(no)
}

/** Extrai descrição em português da intenção sem vazar a forma-alvo no enunciado do exercício. */
function descricaoIntencao(ev: EventoAjuda, alvoItem?: ItemCurriculo): string {
  const trecho = ev.trechoOuIntencao.trim()
  if (trecho) {
    // Se houver mistura com lacuna "[tirar fotos]", aproveita a intenção em português dentro dos colchetes.
    const colchete = trecho.match(/\[([^\]]+)\]/)
    if (colchete?.[1]?.trim()) return colchete[1].trim()
    const nat = fracaoNativa(ev.lang, trecho)
    if (nat < 0.3 && (parecePortuguesBr(trecho, ev.lang) || !ehLatino(ev.lang))) return trecho
  }
  if (alvoItem?.pt) return alvoItem.pt
  if (alvoItem?.titulo) return alvoItem.titulo
  return ''
}

function escolherOutroInterlocutor(
  ev: EventoAjuda,
  evitarNpcs: ReadonlySet<string>,
  opts: OpcoesPraticaAjuda,
): { id: string; nome: string; cidade: string; deixa: Fala | null; quem?: string } | null {
  const fichas = Object.values(opts.fichas ?? {}).filter(f => f.lang === ev.lang && !evitarNpcs.has(f.id))
  const ficha = fichas.find(f => f.cidade === ev.cidade) ?? fichas[0]
  if (ficha) {
    const deixa = ficha.local.pergunta[0] ?? ficha.local.saudacao[0] ?? ficha.local.retorno[0] ?? null
    return { id: ficha.id, nome: ficha.nome, cidade: ficha.cidade, deixa }
  }
  const city = opts.city
  if (city) {
    const npcCity = city.npcs.find(n => !evitarNpcs.has(n.id))
    if (npcCity) {
      return { id: npcCity.id, nome: city.speakers[npcCity.id] ?? npcCity.id, cidade: city.id, deixa: null, quem: npcCity.id }
    }
    const falante = Object.keys(city.speakers).find(k => !evitarNpcs.has(k) && !['player', 'jogador', 'narrador'].includes(k))
    if (falante) {
      return { id: falante, nome: city.speakers[falante] ?? falante, cidade: city.id, deixa: null, quem: falante }
    }
  }
  return null
}

/**
 * Gera uma `Situacao` de prática relacionada a uma ocorrência de ajuda, pronta para `avaliarPratica` e o Caderno:
 * 1. Reutiliza `situacoesPara` (fontes.ts) evitando rigorosamente `ev.npc` e `ev.cena`;
 * 2. Quando não houver cena/oportunidade cadastrada com outro interlocutor/cenário, sintetiza uma `Situacao`
 *    sob demanda usando outro morador da cidade/idioma ou cenário alternativo.
 */
export function gerarPraticaDeOcorrencia(ev: EventoAjuda, opts: OpcoesPraticaAjuda = {}): Situacao {
  const nome = opts.nomeIdioma ?? nomeIdioma(ev.lang)
  const nivel = opts.nivel ?? ev.nivel
  const itens = opts.itens ?? []
  const evitarNpcs = new Set([ev.npc, ...(opts.evitarNpcs ?? [])].filter((s): s is string => Boolean(s)))
  const evitarCenas = new Set([ev.cena, ...(opts.evitarCenas ?? [])].filter((s): s is string => Boolean(s)))

  // 1. Descobre itens curriculares da ocorrência (declarados ou detectados na pista/trecho).
  const idsCandidatos = [...(ev.itens ?? [])]
  if (!idsCandidatos.length && itens.length) {
    const texto = [ev.pistaRevelada, ev.trechoOuIntencao].filter(Boolean).join(' ')
    if (texto) idsCandidatos.push(...acharItens(ev.lang, itens, texto))
  }
  const itensEncontrados = idsCandidatos
    .map(id => itens.find(i => i.id === id))
    .filter((i): i is ItemCurriculo => Boolean(i))
    .sort((a, b) => Number(Boolean(b.formas?.length)) - Number(Boolean(a.formas?.length)))

  const pistaFala = ev.pistaRevelada ? extrairFalaDePista(ev.lang, ev.pistaRevelada, descricaoIntencao(ev, itensEncontrados[0])) : null
  const pistaTruncada = Boolean(pistaFala && /[…]$|\.{3}$/.test(pistaFala.orig))
  const pistaCompleta = pistaFala && !pistaTruncada ? pistaFala : null

  // 2. Tenta reutilizar cenas/oportunidades reais cadastradas via `situacoesPara`, evitando `ev.npc` e `ev.cena`.
  for (const alvoItem of itensEncontrados) {
    const sits = situacoesPara(alvoItem, {
      lang: ev.lang,
      city: opts.city,
      nivel,
      fichas: opts.fichas,
      evitar: [...evitarNpcs],
      nomeIdioma: nome,
    })
    const valida = sits.find(s => s.tipo !== 'traducao' && (!s.npc || !evitarNpcs.has(s.npc)) && !mesmaCena(s, evitarCenas))
    if (valida) {
      const aceitas = [...valida.aceitas]
      if (pistaCompleta && !aceitas.some(a => a.orig === pistaCompleta.orig)) aceitas.push(pistaCompleta)
      return { ...valida, aceitas }
    }
  }

  // 3. Sem cena cadastrada elegível: sintetiza uma `Situacao` sob demanda com outro interlocutor ou cenário alternativo.
  const alvoItem = itensEncontrados[0]
  const sentido = descricaoIntencao(ev, alvoItem)
  const aceitas: Fala[] = []
  const adicionarAceita = (f: Fala) => {
    const orig = f.orig.trim()
    if (!orig || aceitas.some(a => a.orig === orig)) return
    aceitas.push({ orig, rom: f.rom.trim(), pt: f.pt.trim() })
  }
  if (pistaCompleta) adicionarAceita(pistaCompleta)
  if (alvoItem?.formas?.length) {
    for (let i = 0; i < alvoItem.formas.length; i++) {
      adicionarAceita({ orig: alvoItem.formas[i], rom: alvoItem.romanizacao?.[i] ?? alvoItem.romanizacao?.[0] ?? '', pt: alvoItem.pt ?? alvoItem.titulo })
    }
  }
  if (!aceitas.length && pistaFala) {
    const origLimpo = pistaFala.orig.replace(/[…]+|\.{3}$/g, '').trim()
    const romLimpo = pistaFala.rom.replace(/[…]+|\.{3}$/g, '').trim()
    if (origLimpo) adicionarAceita({ orig: origLimpo, rom: romLimpo, pt: pistaFala.pt })
  }
  // Para itens fora do currículo com romanização (ex.: mandarim pinyin / japonês romaji), aceita também a forma romanizada.
  const primeiraAceita = aceitas[0]
  if (!alvoItem && primeiraAceita?.rom && primeiraAceita.rom !== primeiraAceita.orig) {
    adicionarAceita({ orig: primeiraAceita.rom, rom: primeiraAceita.rom, pt: primeiraAceita.pt })
  }
  if (!aceitas.length) {
    const fallback = (ev.trechoOuIntencao || ev.falaMotivadora || '…').trim()
    adicionarAceita({ orig: fallback, rom: '', pt: sentido || fallback })
  }

  const alvo = alvoItem?.id ?? ev.itens?.[0] ?? idVariante(ev.lang, aceitas[0].orig)
  const objetivo = alvoItem?.id.includes('.can.')
    ? alvoItem.id
    : alvoItem?.serve?.find(id => id.includes('.can.')) ?? ev.itens?.find(id => id.includes('.can.'))
  const outro = escolherOutroInterlocutor(ev, evitarNpcs, opts)

  const pedido = outro
    ? sentido
      ? `Em outra conversa, com ${outro.nome}: diga em ${nome} como expressar "${sentido}", sem consultar a ajuda.`
      : `Em outra conversa, com ${outro.nome}: retome a expressão que você trabalhou antes em ${nome}, sem consultar a ajuda.`
    : sentido
      ? `Em outro cenário em ${nome}: diga "${sentido}" com as suas palavras, sem consultar a ajuda.`
      : `Em outro cenário em ${nome}: retome a expressão que você trabalhou antes, sem consultar a ajuda.`

  return {
    id: `ajuda:${ev.id}`,
    tipo: outro?.deixa ? 'oportunidade' : 'traducao',
    cidade: outro?.cidade ?? opts.city?.id ?? ev.cidade,
    npc: outro?.id ?? '',
    deixa: outro?.deixa ?? null,
    pedido,
    ...(objetivo ? { objetivo } : {}),
    alvo,
    ...(outro?.quem ? { quem: outro.quem } : {}),
    aceitas,
  }
}
