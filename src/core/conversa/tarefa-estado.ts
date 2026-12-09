// Estado persistível, máquina das 5 fases (para UI/ponte/servidor) e validador de instâncias de tarefa comunicativa.
// Núcleo puro: zero DOM, zero rede, zero hardcoding de cidade. Compatível com o formato de dados de Strasbourg (#913)
// e com qualquer outra cidade/nível (A1/A2/B1) que declare `city.tarefas`.
import type { ItemCurriculo } from '../curriculo.ts'
import type { ListaAlvo } from '../lista-alvo.ts'
import type { Reward, RpgCatalog, RpgEvent } from '../rpg.ts'
import { LEVELS, type CityContent, type Level } from '../types.ts'
import { contemFrase } from './adaptacao.ts'
import { normalizar } from './escrita.ts'
import { acharItens } from './motor.ts'
import {
  ehEncerramentoVoluntario,
  falaDeItem,
  selecionarAparteTarefa,
  validarExtensoesTarefa,
  type AparteProfessorItem,
  type ElementoVariacaoTarefa,
  type EtapaAparteTarefa,
  type EtapaFazerTarefa,
  type FechamentoEtapaTarefa,
} from './tarefa.ts'
import type { Fala, Ficha, PedidoTarefaTurno } from './tipos.ts'
export type {
  AparteProfessorItem,
  ElementoVariacaoTarefa,
  EtapaAparteTarefa,
  EtapaFazerTarefa,
  FechamentoEtapaTarefa,
} from './tarefa.ts'

export type FaseTarefa = 'gancho' | 'mentor' | 'fazer' | 'fechamento' | 'reencontro' | 'concluida'
export type SubetapaTarefa = 'variacao' | 'conversa_pos_problema'
export type TipoVariacaoTarefa = 'cor' | 'quantidade' | 'horario' | 'item' | 'outro'
export type RotaId = 'completa' | 'curta' | 'minima'
export type QualidadeTarefa = 'sozinho' | 'comAjuda' | 'semNotar'
export type PapelExpressao = 'completa' | 'curta' | 'minima' | 'preco' | 'troco' | 'extra'

export const FASES_TAREFA: readonly FaseTarefa[] = ['gancho', 'mentor', 'fazer', 'fechamento', 'reencontro', 'concluida']
export const SUBETAPAS_TAREFA: readonly SubetapaTarefa[] = ['variacao', 'conversa_pos_problema']
export const TIPOS_VARIACAO_TAREFA: readonly TipoVariacaoTarefa[] = ['cor', 'quantidade', 'horario', 'item', 'outro']
export const ROTAS_TAREFA: readonly RotaId[] = ['completa', 'curta', 'minima']
export const QUALIDADES_TAREFA: readonly QualidadeTarefa[] = ['sozinho', 'comAjuda', 'semNotar']

/** Aparte do professor (Canal 2, compatível com #819): texto didático sem teto de palavras. */
export type AparteProfessor = Fala & { nota: string }

/** Mudança pedida pelo morador dentro da Fase 3 (`fazer`), após o primeiro acerto (cor/quantidade/horário ou elemento livre). */
export interface VariacaoTarefa {
  elemento: ElementoVariacaoTarefa
  tipo?: TipoVariacaoTarefa
  situacao: string
  descricaoPt: string
  fala: Fala
  aceita: (string | Fala)[]
  respostasValidas: Fala[]
  escolhasGuiadas?: Fala[]
  respostaLocal?: Fala
  reformula?: Fala
  curriculo?: string[]
  momento?: 'apos_pedido' | 'apos_obstaculo'
  ensino?: AparteProfessor[]
}

/** Continuação no personagem na Fase 4 (`fechamento`), antes de encerrar e exibir o resumo no Caderno. */
export interface ConversaPosProblemaTarefa {
  assunto: string
  situacaoPt?: string
  fala: Fala
  abertura: Fala
  expressoesEsperadas: (string | Fala)[]
  expressoesAlvo?: string[]
  escolhasGuiadas?: Fala[]
  respostaEncerramento: Fala
  recapitulacao: Fala
  minimoTurnos?: number
  curriculo?: string[]
  ensino?: AparteProfessor[]
}

export interface ExpressaoEnsinadaTarefa {
  papel: PapelExpressao
  itens: string[]
  fala: Fala
}

export interface FechamentoRotaTarefa {
  disse: string
  nativo: Fala
  tambem: Fala
}

export interface RotaTarefa {
  id: RotaId
  fala: Fala
  apontar?: boolean
  qualidade: QualidadeTarefa
  fechamento: FechamentoRotaTarefa
}

export interface PremioTarefa {
  qualidade: QualidadeTarefa
  texto: string
  fala?: Fala
  item?: string
  trocoCentavos?: number
  xp?: number
  reward?: Reward
  comenta?: string
}

export interface ReencontroTarefa {
  npc: string
  situacao: string
  fala: Fala
  expressao: string
}

export interface PedidoCompraTarefa {
  linhas: { item: string; qtd: number; precoCentavos: number }[]
  totalCentavos: number
  pagoCentavos: number
  trocoCertoCentavos: number
  trocoErradoCentavos?: number
}

export interface InstanciaTarefa {
  id: string
  moldeId: string
  unidadeId?: string
  cidade: string
  lang: string
  nivel: Level
  lugar?: string
  ganchoNpc: string
  mentorNpc: string
  obstaculoNpc: string
  can: string[]
  objetivoObservavel: string
  pedido?: PedidoCompraTarefa
  gancho: { npc: string; situacao: string; fala: Fala }
  expressoes: ExpressaoEnsinadaTarefa[]
  rotas: Partial<Record<RotaId, RotaTarefa>>
  alternativasValidas: Fala[]
  fazer?: { npc: string; fala: Fala }
  /** Variação opcional dentro da Fase 3 (`fazer`) (T-20: troca cor, quantidade, horário ou elemento livre). */
  variacao?: VariacaoTarefa
  /** Continuação opcional no personagem na Fase 4 (`fechamento`) depois de resolver o obstáculo (T-20). */
  conversaPosProblema?: ConversaPosProblemaTarefa
  /** Aparte do professor opcional (Canal 2, compatível com `RespostaNpc.ensino` da #819). */
  aparte?: AparteProfessorItem[]
  premios: Partial<Record<QualidadeTarefa, PremioTarefa>>
  reencontro: ReencontroTarefa[]
  vocabLocal?: string[]
}

export interface ExpressaoFechamento {
  termo: string
  pt: string
  rom?: string
  itemId?: string
  origem?: 'variacao' | 'pos-problema'
  usada?: boolean
}

export interface FechamentoTarefaRegistrado {
  voceDisse: string
  nativoDiria: Fala
  tambemDaParaDizer: Fala
  expressoesUsadas: ExpressaoFechamento[]
  expressoesFaltantes: ExpressaoFechamento[]
  gravadoNoCaderno: boolean
  /** Recapitulação no personagem entregue após a conversa pós-problema, quando configurada. */
  recapitulacaoNpc?: Fala
}

export interface ReencontroPendente {
  tarefaId: string
  cidade: string
  lang: string
  npc: string
  situacao: string
  fala: Fala
  expressao: string
  /** Quantas missões restantes ainda permitem este reencontro (começa em 3). */
  missoesRestantes: number
  cumprido?: boolean
  cumpridoEm?: number
}

export interface EstadoTarefaSalvo {
  id: string
  cidade: string
  lang: string
  fase: FaseTarefa
  iniciadaEm: number
  atualizadaEm: number
  mentorVisto?: boolean
  ensaiou?: boolean
  rotaUsada?: RotaId
  qualidade?: QualidadeTarefa
  etapaFazer?: EtapaFazerTarefa
  subetapa?: SubetapaTarefa
  fechamentoEtapa?: FechamentoEtapaTarefa
  turnosPosProblema?: number
  apontou?: boolean
  usouAjuda?: boolean
  variacaoConcluida?: boolean
  variacaoAssistida?: boolean
  variacaoAutonoma?: boolean
  variacaoFalaJogador?: string
  conversaPosProblemaConcluida?: boolean
  conversaPosProblemaFalaJogador?: string
  falasJogador?: string[]
  fechamento?: FechamentoTarefaRegistrado
  concluidaEm?: number
  premioAplicado?: boolean
}

export interface ProgressoTarefas {
  v: 1
  porId: Record<string, EstadoTarefaSalvo>
  reencontros: ReencontroPendente[]
  missoesConcluidas: number
}

/** Contexto opcional de tarefa enviado em `PedidoTurno.tarefa` e sanitizado por `server/app.ts` (unificado com `PedidoTarefaTurno`). */
export type TarefaTurno = PedidoTarefaTurno

export interface ConclusaoTarefa {
  tarefaId: string
  lang: string
  cidade?: string
  npcObstaculo: string
  npcObstaculoNome?: string
  rota: RotaId
  qualidade: QualidadeTarefa
  canal?: 'escrita' | 'fala'
  assistida?: boolean
  apontou?: boolean
  variacaoConcluida?: boolean
  variacaoAutonoma?: boolean
  variacaoFalaJogador?: string
  conversaPosProblemaConcluida?: boolean
  conversaPosProblemaFalaJogador?: string
  can?: string[]
  premio: PremioTarefa
  fechamento: Omit<FechamentoTarefaRegistrado, 'gravadoNoCaderno'>
  expressoesExtras?: ExpressaoFechamento[]
  reencontros?: readonly ReencontroTarefa[]
}

export interface ResultadoConclusaoTarefa {
  aplicada: boolean
  eventos: RpgEvent[]
  evidenciasRegistradas: number
  termosSalvos: string[]
  autonoma: boolean
}

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const isObj = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, max = 300): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const ts = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(v)) : 0)

function lerFala(raw: unknown): Fala | null {
  if (typeof raw === 'string') {
    const orig = raw.trim().slice(0, 260)
    return orig ? { orig, rom: '', pt: '' } : null
  }
  if (!isObj(raw)) return null
  const orig = str(raw.orig ?? raw.texto ?? raw.frase ?? raw.de, 260)
  if (!orig) return null
  return { orig, rom: str(raw.rom, 260), pt: str(raw.pt, 260) }
}

function normalizarQualidade(raw: unknown): QualidadeTarefa | undefined {
  if (raw === 'sozinho') return 'sozinho'
  if (raw === 'comAjuda' || raw === 'com-ajuda' || raw === 'com_ajuda') return 'comAjuda'
  if (raw === 'semNotar' || raw === 'sem-notar' || raw === 'sem_notar') return 'semNotar'
  return undefined
}

function normalizarRotaId(raw: unknown): RotaId | undefined {
  return raw === 'completa' || raw === 'curta' || raw === 'minima' ? raw : undefined
}

function normalizarFase(raw: unknown): FaseTarefa {
  return (FASES_TAREFA as readonly string[]).includes(raw as string) ? (raw as FaseTarefa) : 'gancho'
}

function normalizarSubetapa(raw: unknown): SubetapaTarefa | undefined {
  if (raw === 'variacao') return 'variacao'
  if (raw === 'conversa_pos_problema' || raw === 'conversa-pos-problema') return 'conversa_pos_problema'
  return undefined
}

function normalizarTipoVariacao(raw: unknown): TipoVariacaoTarefa | undefined {
  if (raw === 'cor' || raw === 'quantidade' || raw === 'horario' || raw === 'item' || raw === 'outro') return raw
  return undefined
}

/** Lê apartes do professor sem truncar a nota didática (Canal 2, compatível com #819). */
function lerApartes(raw: unknown): AparteProfessor[] | undefined {
  const lista = Array.isArray(raw) ? raw : isObj(raw) ? [raw] : typeof raw === 'string' && raw.trim() ? [{ nota: raw.trim() }] : []
  if (!lista.length) return undefined
  const out: AparteProfessor[] = []
  for (const item of lista) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ orig: '', rom: '', pt: '', nota: item.trim() })
      continue
    }
    if (!isObj(item)) continue
    const orig = typeof item.orig === 'string' ? item.orig.trim() : typeof item.frase === 'string' ? item.frase.trim() : ''
    const rom = typeof item.rom === 'string' ? item.rom.trim() : ''
    const pt = typeof item.pt === 'string' ? item.pt.trim() : ''
    const nota = typeof item.nota === 'string'
      ? item.nota.trim()
      : typeof item.texto === 'string'
        ? item.texto.trim()
        : typeof item.explicacao === 'string'
          ? item.explicacao.trim()
          : ''
    if (!orig && !nota) continue
    out.push({ orig, rom, pt, nota })
  }
  return out.length ? out : undefined
}

export function progressoTarefasVazio(): ProgressoTarefas {
  return { v: 1, porId: {}, reencontros: [], missoesConcluidas: 0 }
}

export function temProgressoTarefas(p: ProgressoTarefas | undefined | null): boolean {
  if (!p) return false
  return Object.keys(p.porId).length > 0 || p.reencontros.length > 0 || p.missoesConcluidas > 0
}

function normalizarExpressoesFechamento(raw: unknown): ExpressaoFechamento[] {
  if (!Array.isArray(raw)) return []
  const out: ExpressaoFechamento[] = []
  const vistos = new Set<string>()
  for (const item of raw.slice(0, 20)) {
    if (!isObj(item)) continue
    const termo = str(item.termo ?? item.orig, 200)
    if (!termo) continue
    const chave = termo.toLowerCase()
    if (vistos.has(chave)) continue
    vistos.add(chave)
    const pt = str(item.pt, 200)
    const rom = str(item.rom, 200)
    const itemId = str(item.itemId, 80)
    out.push({ termo, pt, ...(rom ? { rom } : {}), ...(itemId ? { itemId } : {}) })
  }
  return out
}

function normalizarFechamentoSalvo(raw: unknown): FechamentoTarefaRegistrado | undefined {
  if (!isObj(raw)) return undefined
  const voceDisse = str(raw.voceDisse, 260)
  const nativoDiria = lerFala(raw.nativoDiria)
  const tambemDaParaDizer = lerFala(raw.tambemDaParaDizer)
  if (!voceDisse || !nativoDiria || !tambemDaParaDizer) return undefined
  const recapitulacaoNpc = lerFala(raw.recapitulacaoNpc) ?? undefined
  return {
    voceDisse,
    nativoDiria,
    tambemDaParaDizer,
    expressoesUsadas: normalizarExpressoesFechamento(raw.expressoesUsadas),
    expressoesFaltantes: normalizarExpressoesFechamento(raw.expressoesFaltantes),
    gravadoNoCaderno: Boolean(raw.gravadoNoCaderno),
    ...(recapitulacaoNpc ? { recapitulacaoNpc } : {}),
  }
}

export function normalizarProgressoTarefas(raw: unknown): ProgressoTarefas {
  if (!isObj(raw)) return progressoTarefasVazio()
  const porId: Record<string, EstadoTarefaSalvo> = {}
  if (isObj(raw.porId)) {
    for (const [k, v] of Object.entries(raw.porId)) {
      if (!k || PROTOTYPE_KEYS.has(k) || !isObj(v)) continue
      const id = str(v.id || k, 80)
      if (!id || PROTOTYPE_KEYS.has(id)) continue
      const rotaUsada = normalizarRotaId(v.rotaUsada)
      const qualidade = normalizarQualidade(v.qualidade)
      const etapaFazer: EtapaFazerTarefa | undefined =
        v.etapaFazer === 'pedido' || v.etapaFazer === 'variacao' || v.etapaFazer === 'troco' || v.etapaFazer === 'concluida'
          ? v.etapaFazer : undefined
      const subetapa = normalizarSubetapa(v.subetapa)
      const fechamentoEtapa: FechamentoEtapaTarefa | undefined =
        v.fechamentoEtapa === 'conversa' || v.fechamentoEtapa === 'resumo'
          ? v.fechamentoEtapa : undefined
      const turnosPosProblema = typeof v.turnosPosProblema === 'number' && Number.isFinite(v.turnosPosProblema) && v.turnosPosProblema >= 0
        ? Math.min(100, Math.trunc(v.turnosPosProblema)) : undefined
      const variacaoFalaJogador = str(v.variacaoFalaJogador, 260)
      const conversaPosProblemaFalaJogador = str(v.conversaPosProblemaFalaJogador, 260)
      const falasJogador = Array.isArray(v.falasJogador)
        ? v.falasJogador.map(x => str(x, 260)).filter(Boolean).slice(-12)
        : undefined
      const fechamento = normalizarFechamentoSalvo(v.fechamento)
      const concluidaEm = ts(v.concluidaEm)
      porId[id] = {
        id,
        cidade: str(v.cidade, 40).toLowerCase(),
        lang: str(v.lang, 12).toLowerCase(),
        fase: normalizarFase(v.fase),
        iniciadaEm: ts(v.iniciadaEm),
        atualizadaEm: ts(v.atualizadaEm),
        ...(v.mentorVisto ? { mentorVisto: true } : {}),
        ...(v.ensaiou ? { ensaiou: true } : {}),
        ...(rotaUsada ? { rotaUsada } : {}),
        ...(qualidade ? { qualidade } : {}),
        ...(etapaFazer ? { etapaFazer } : {}),
        ...(subetapa ? { subetapa } : {}),
        ...(fechamentoEtapa ? { fechamentoEtapa } : {}),
        ...(turnosPosProblema !== undefined ? { turnosPosProblema } : {}),
        ...(v.apontou ? { apontou: true } : {}),
        ...(v.usouAjuda ? { usouAjuda: true } : {}),
        ...(v.variacaoConcluida ? { variacaoConcluida: true } : {}),
        ...(v.variacaoAssistida ? { variacaoAssistida: true } : {}),
        ...(typeof v.variacaoAutonoma === 'boolean' ? { variacaoAutonoma: v.variacaoAutonoma } : {}),
        ...(variacaoFalaJogador ? { variacaoFalaJogador } : {}),
        ...(v.conversaPosProblemaConcluida ? { conversaPosProblemaConcluida: true } : {}),
        ...(conversaPosProblemaFalaJogador ? { conversaPosProblemaFalaJogador } : {}),
        ...(falasJogador?.length ? { falasJogador } : {}),
        ...(fechamento ? { fechamento } : {}),
        ...(concluidaEm > 0 ? { concluidaEm } : {}),
        ...(v.premioAplicado ? { premioAplicado: true } : {}),
      }
    }
  }
  const reencontros: ReencontroPendente[] = []
  const chavesRe = new Set<string>()
  if (Array.isArray(raw.reencontros)) {
    for (const r of raw.reencontros.slice(0, 60)) {
      if (!isObj(r)) continue
      const tarefaId = str(r.tarefaId, 80)
      const npc = str(r.npc, 40)
      const fala = lerFala(r.fala)
      if (!tarefaId || !npc || !fala) continue
      const chave = `${tarefaId}:${npc}`
      if (chavesRe.has(chave)) continue
      chavesRe.add(chave)
      const rest = typeof r.missoesRestantes === 'number' && Number.isFinite(r.missoesRestantes)
        ? Math.max(0, Math.min(10, Math.trunc(r.missoesRestantes))) : 3
      const cumpridoEm = ts(r.cumpridoEm)
      reencontros.push({
        tarefaId,
        cidade: str(r.cidade, 40).toLowerCase(),
        lang: str(r.lang, 12).toLowerCase(),
        npc,
        situacao: str(r.situacao, 260),
        fala,
        expressao: str(r.expressao, 80),
        missoesRestantes: rest,
        ...(r.cumprido ? { cumprido: true } : {}),
        ...(cumpridoEm > 0 ? { cumpridoEm } : {}),
      })
    }
  }
  const missoesConcluidas = typeof raw.missoesConcluidas === 'number' && Number.isFinite(raw.missoesConcluidas) && raw.missoesConcluidas >= 0
    ? Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(raw.missoesConcluidas)) : 0
  return { v: 1, porId, reencontros, missoesConcluidas }
}

const ORDEM_FASE: Record<FaseTarefa, number> = { gancho: 0, mentor: 1, fazer: 2, fechamento: 3, reencontro: 4, concluida: 5 }

export function mesclarProgressoTarefas(a?: ProgressoTarefas, b?: ProgressoTarefas): ProgressoTarefas {
  const pa = normalizarProgressoTarefas(a)
  const pb = normalizarProgressoTarefas(b)
  const porId: Record<string, EstadoTarefaSalvo> = {}
  for (const id of new Set([...Object.keys(pa.porId), ...Object.keys(pb.porId)])) {
    const ea = pa.porId[id]
    const eb = pb.porId[id]
    if (!ea) { porId[id] = structuredClone(eb); continue }
    if (!eb) { porId[id] = structuredClone(ea); continue }
    const vencedor = ORDEM_FASE[eb.fase] > ORDEM_FASE[ea.fase]
      ? eb
      : ORDEM_FASE[ea.fase] > ORDEM_FASE[eb.fase]
        ? ea
        : eb.atualizadaEm >= ea.atualizadaEm ? eb : ea
    const outro = vencedor === eb ? ea : eb
    porId[id] = {
      ...structuredClone(outro),
      ...structuredClone(vencedor),
      iniciadaEm: ea.iniciadaEm && eb.iniciadaEm ? Math.min(ea.iniciadaEm, eb.iniciadaEm) : Math.max(ea.iniciadaEm, eb.iniciadaEm),
      atualizadaEm: Math.max(ea.atualizadaEm, eb.atualizadaEm),
      ...(ea.mentorVisto || eb.mentorVisto ? { mentorVisto: true } : {}),
      ...(ea.ensaiou || eb.ensaiou ? { ensaiou: true } : {}),
      ...(ea.variacaoConcluida || eb.variacaoConcluida ? { variacaoConcluida: true } : {}),
      ...(ea.variacaoAssistida || eb.variacaoAssistida ? { variacaoAssistida: true } : {}),
      ...(ea.conversaPosProblemaConcluida || eb.conversaPosProblemaConcluida ? { conversaPosProblemaConcluida: true } : {}),
      ...(ea.premioAplicado || eb.premioAplicado ? { premioAplicado: true } : {}),
      ...(vencedor.fechamento ?? outro.fechamento ? { fechamento: structuredClone(vencedor.fechamento ?? outro.fechamento) } : {}),
    }
  }
  const mapaRe = new Map<string, ReencontroPendente>()
  for (const r of [...pa.reencontros, ...pb.reencontros]) {
    const chave = `${r.tarefaId}:${r.npc}`
    const prev = mapaRe.get(chave)
    if (!prev) { mapaRe.set(chave, structuredClone(r)); continue }
    const cumprido = Boolean(prev.cumprido || r.cumprido)
    mapaRe.set(chave, {
      ...prev,
      ...r,
      missoesRestantes: Math.min(prev.missoesRestantes, r.missoesRestantes),
      ...(cumprido ? { cumprido: true, cumpridoEm: Math.max(prev.cumpridoEm ?? 0, r.cumpridoEm ?? 0) || undefined } : {}),
    })
  }
  return {
    v: 1,
    porId,
    reencontros: [...mapaRe.values()],
    missoesConcluidas: Math.max(pa.missoesConcluidas, pb.missoesConcluidas),
  }
}

/** Normaliza qualquer instância de cidade (`strasbourg-tarefas.ts` ou molde futuro de `t1`/`t2`) para forma única. */
export function normalizarInstanciaTarefa(raw: unknown, defaults: { cidade?: string; lang?: string } = {}): InstanciaTarefa | null {
  if (!isObj(raw)) return null
  const molde = isObj(raw.molde) ? raw.molde : {}
  const id = str(raw.id, 80)
  if (!id) return null
  const nivelBruto = str(raw.nivel ?? molde.nivel, 4).toUpperCase()
  const nivel = (LEVELS as readonly string[]).includes(nivelBruto) ? nivelBruto as Level : 'A1'
  const cidade = str(raw.cidade ?? defaults.cidade, 40).toLowerCase()
  const lang = str(raw.lang ?? defaults.lang, 12).toLowerCase()
  const ganchoObj = isObj(raw.gancho) ? raw.gancho : {}
  const mentorObj = isObj(raw.mentorEnsina) ? raw.mentorEnsina : {}
  const fazerObj = isObj(raw.fazer) ? raw.fazer : {}

  const ganchoNpc = str(raw.ganchoNpc ?? ganchoObj.npc, 40)
  const mentorNpc = str(raw.mentorNpc ?? raw.mentor ?? mentorObj.npc, 40)
  const obstaculoNpc = str(raw.obstaculoNpc ?? raw.obstaculo ?? fazerObj.npc, 40)

  const rawCan = raw.can ?? molde.can
  const can = Array.isArray(rawCan)
    ? rawCan.map(x => str(x, 80)).filter(Boolean)
    : typeof rawCan === 'string' && rawCan.trim()
      ? [rawCan.trim()]
      : []

  const objetivoObservavel = str(raw.objetivoObservavel ?? molde.objetivoObservavel, 300)
  const ganchoFala = lerFala(ganchoObj.fala) ?? { orig: '', rom: '', pt: '' }
  const ganchoSituacao = str(ganchoObj.situacao ?? ganchoObj.resumoPt ?? raw.situacao ?? raw.obstaculoTexto ?? molde.obstaculo, 360)

  const rawExpressoes = Array.isArray(mentorObj.expressoes)
    ? mentorObj.expressoes
    : Array.isArray(raw.expressoes)
      ? raw.expressoes
      : Array.isArray(molde.expressoes)
        ? molde.expressoes
        : []
  const expressoes: ExpressaoEnsinadaTarefa[] = []
  for (const e of rawExpressoes) {
    if (!isObj(e)) continue
    const fala = lerFala(e.fala ?? e)
    if (!fala) continue
    const papelBruto = str(e.papel, 24)
    const papel: PapelExpressao =
      papelBruto === 'completa' || papelBruto === 'pedido-completa' ? 'completa'
      : papelBruto === 'curta' || papelBruto === 'pedido-curta' ? 'curta'
      : papelBruto === 'minima' || papelBruto === 'pedido-minima' ? 'minima'
      : papelBruto === 'preco' ? 'preco'
      : papelBruto === 'troco' ? 'troco'
      : 'extra'
    const itens = Array.isArray(e.itens)
      ? e.itens.map(x => str(x, 80)).filter(Boolean)
      : Array.isArray(e.curriculo)
        ? e.curriculo.map(x => str(x, 80)).filter(Boolean)
        : typeof e.item === 'string' && e.item.trim()
          ? [e.item.trim()]
          : []
    expressoes.push({ papel, itens, fala })
  }

  const rawRotas = isObj(raw.rotas) ? raw.rotas : isObj(molde.rotas) ? molde.rotas : {}
  const rawFechGlobal = isObj(raw.fechamento) ? raw.fechamento : {}
  const rawFechPorRota = isObj(rawFechGlobal.porRota) ? rawFechGlobal.porRota : {}
  const rotas: Partial<Record<RotaId, RotaTarefa>> = {}
  for (const rid of ROTAS_TAREFA) {
    const r = rawRotas[rid]
    if (!isObj(r)) continue
    const fala = lerFala(r.fala ?? r.exemplo ?? r.frase)
    if (!fala) continue
    const fechObj = isObj(r.fechamento) ? r.fechamento : (isObj(rawFechPorRota[rid]) ? rawFechPorRota[rid] as Record<string, unknown> : rawFechGlobal)
    const nativo = lerFala(fechObj.nativo ?? fechObj.nativoDiria)
    const tambem = lerFala(fechObj.tambem ?? fechObj.tambemDaParaDizer ?? fechObj.tambemPodeDizer)
    const padraoQual: QualidadeTarefa = rid === 'completa' ? 'sozinho' : rid === 'curta' ? 'comAjuda' : 'semNotar'
    rotas[rid] = {
      id: rid,
      fala,
      ...(r.apontar === true ? { apontar: true } : {}),
      qualidade: normalizarQualidade(r.qualidade) ?? padraoQual,
      fechamento: {
        disse: str(fechObj.disse, 260) || fala.orig,
        nativo: nativo ?? fala,
        tambem: tambem ?? fala,
      },
    }
  }

  const rawAlts = Array.isArray(raw.alternativasValidas)
    ? raw.alternativasValidas
    : Array.isArray(molde.alternativasValidas)
      ? molde.alternativasValidas
      : []
  const alternativasValidas = rawAlts.map(lerFala).filter((x): x is Fala => x !== null)

  const rawPremios = isObj(raw.premios) ? raw.premios : isObj(molde.premios) ? molde.premios : {}
  const premios: Partial<Record<QualidadeTarefa, PremioTarefa>> = {}
  for (const [k, v] of Object.entries(rawPremios)) {
    const q = normalizarQualidade(k)
    if (!q || !isObj(v)) continue
    const fala = lerFala(v.fala) ?? undefined
    const reward = isObj(v.reward) ? v.reward as Reward : undefined
    const item = str(v.item ?? reward?.item, 60) || undefined
    const comenta = str(v.comenta ?? v.comentaNpc, 40) || undefined
    const trocoCentavos = typeof v.trocoCentavos === 'number' && Number.isFinite(v.trocoCentavos) ? Math.round(v.trocoCentavos) : undefined
    const xp = typeof v.xp === 'number' && Number.isFinite(v.xp) ? Math.round(v.xp) : undefined
    premios[q] = {
      qualidade: q,
      texto: str(v.texto ?? v.descricaoPt, 300),
      ...(fala ? { fala } : {}),
      ...(item ? { item } : {}),
      ...(trocoCentavos !== undefined ? { trocoCentavos } : {}),
      ...(xp !== undefined ? { xp } : {}),
      ...(reward ? { reward } : {}),
      ...(comenta ? { comenta } : {}),
    }
  }

  const rawReencontro = Array.isArray(raw.reencontro)
    ? raw.reencontro
    : Array.isArray(raw.reencontros)
      ? raw.reencontros
      : []
  const reencontro: ReencontroTarefa[] = []
  for (const r of rawReencontro) {
    if (!isObj(r)) continue
    const npc = str(r.npc, 40)
    const fala = lerFala(r.fala)
    if (!npc || !fala) continue
    const expressao = str(r.expressao ?? (Array.isArray(r.curriculo) ? r.curriculo[0] : undefined) ?? (Array.isArray(r.expressoes) ? r.expressoes[0] : ''), 80)
    reencontro.push({ npc, situacao: str(r.situacao, 300), fala, expressao })
  }

  let pedido: PedidoCompraTarefa | undefined
  if (isObj(raw.pedido) && Array.isArray(raw.pedido.linhas)) {
    const linhas = raw.pedido.linhas
      .filter(isObj)
      .map(l => ({
        item: str(l.item, 60),
        qtd: Number(l.qtd) || 0,
        precoCentavos: Number(l.precoCentavos) || 0,
      }))
      .filter(l => l.item && l.qtd > 0)
    if (linhas.length) {
      pedido = {
        linhas,
        totalCentavos: Number(raw.pedido.totalCentavos) || 0,
        pagoCentavos: Number(raw.pedido.pagoCentavos) || 0,
        trocoCertoCentavos: Number(raw.pedido.trocoCertoCentavos) || 0,
        ...(typeof raw.pedido.trocoErradoCentavos === 'number' ? { trocoErradoCentavos: raw.pedido.trocoErradoCentavos } : {}),
      }
    }
  } else if (isObj(raw.pedido) && Array.isArray(raw.pedido.itens)) {
    const linhas = raw.pedido.itens
      .filter(isObj)
      .map(l => ({
        item: str(l.nome ?? l.item, 60),
        qtd: Number(l.quantidade ?? l.qtd) || 0,
        precoCentavos: Number(l.precoCentavos) || 0,
      }))
      .filter(l => l.item && l.qtd > 0)
    const pago = Number(ganchoObj.orcamentoCentavos) || 0
    const total = Number(ganchoObj.custoEsperadoCentavos) || linhas.reduce((s, l) => s + l.qtd * l.precoCentavos, 0)
    const certo = Number(ganchoObj.trocoCertoCentavos) || Math.max(0, pago - total)
    if (linhas.length && pago > 0) {
      pedido = {
        linhas,
        totalCentavos: total,
        pagoCentavos: pago,
        trocoCertoCentavos: certo,
        ...(typeof ganchoObj.trocoErradoCentavos === 'number' && ganchoObj.trocoErradoCentavos !== certo
          ? { trocoErradoCentavos: ganchoObj.trocoErradoCentavos }
          : {}),
      }
    }
  }

  const falasObstObj = isObj(raw.falasObstaculo) ? raw.falasObstaculo : {}
  const fazerFala = lerFala(fazerObj.fala ?? falasObstObj.entregaTrocoErrado)
  const rawVocabLocal = Array.isArray(raw.vocabLocal) ? raw.vocabLocal : Array.isArray(raw.objetosLocais) ? raw.objetosLocais : undefined
  const vocabLocal = rawVocabLocal ? rawVocabLocal.map(x => str(x, 60)).filter(Boolean) : undefined

  let variacao: VariacaoTarefa | undefined
  const rawVar = isObj(raw.variacao) ? raw.variacao : isObj(fazerObj.variacao) ? fazerObj.variacao : null
  if (rawVar) {
    const falaVar = lerFala(rawVar.fala ?? rawVar.prompt ?? rawVar.pedido)
    const descricaoPt = str(rawVar.descricaoPt ?? rawVar.situacao ?? rawVar.mudanca ?? rawVar.descricao ?? rawVar.resumoPt, 260)
    const situacao = str(rawVar.situacao ?? rawVar.descricaoPt ?? rawVar.mudanca ?? rawVar.descricao ?? rawVar.resumoPt, 300)
    const rawRespostas = Array.isArray(rawVar.respostasValidas)
      ? rawVar.respostasValidas
      : Array.isArray(rawVar.aceita)
        ? rawVar.aceita
        : Array.isArray(rawVar.alternativas)
          ? rawVar.alternativas
          : Array.isArray(rawVar.respostas)
            ? rawVar.respostas
            : []
    const respostasValidas = rawRespostas.map(lerFala).filter((x): x is Fala => x !== null)
    const aceita: (string | Fala)[] = Array.isArray(rawVar.aceita)
      ? rawVar.aceita
          .map(x => (typeof x === 'string' ? str(x, 260) : lerFala(x)))
          .filter((x): x is string | Fala => Boolean(x))
      : [...respostasValidas]
    const rawEscolhas = Array.isArray(rawVar.escolhasGuiadas)
      ? rawVar.escolhasGuiadas
      : Array.isArray(rawVar.escolhas)
        ? rawVar.escolhas
        : Array.isArray(rawVar.ajudas)
          ? rawVar.ajudas
          : []
    const escolhasGuiadas = rawEscolhas.map(lerFala).filter((x): x is Fala => x !== null)
    const respostaLocal = lerFala(rawVar.respostaLocal) ?? undefined
    const reformula = lerFala(rawVar.reformula) ?? undefined
    const curriculo = Array.isArray(rawVar.curriculo) ? rawVar.curriculo.map(x => str(x, 80)).filter(Boolean) : undefined
    const ensinoVar = lerApartes(rawVar.ensino ?? rawVar.aparte)
    const tipo = normalizarTipoVariacao(rawVar.tipo ?? rawVar.eixo ?? rawVar.elemento)
    const elemento = str(rawVar.elemento ?? rawVar.tipo ?? rawVar.eixo, 80) || 'variacao'
    const formatoUiSemMomento = rawVar.momento === undefined
      && rawVar.elemento === undefined
      && rawVar.aceita === undefined
      && (rawVar.respostasValidas !== undefined || rawVar.descricaoPt !== undefined || isObj(fazerObj.variacao))
    const momento: VariacaoTarefa['momento'] =
      rawVar.momento === 'apos_pedido' || rawVar.momento === 'apos_obstaculo'
        ? rawVar.momento
        : formatoUiSemMomento
          ? 'apos_pedido'
          : undefined
    if (falaVar || descricaoPt || respostasValidas.length || aceita.length) {
      variacao = {
        elemento,
        ...(tipo ? { tipo } : {}),
        situacao,
        descricaoPt,
        fala: falaVar ?? { orig: '', rom: '', pt: '' },
        aceita,
        respostasValidas,
        ...(escolhasGuiadas.length ? { escolhasGuiadas } : {}),
        ...(respostaLocal ? { respostaLocal } : {}),
        ...(reformula ? { reformula } : {}),
        ...(curriculo?.length ? { curriculo } : {}),
        ...(momento ? { momento } : {}),
        ...(ensinoVar?.length ? { ensino: ensinoVar } : {}),
      }
    }
  }

  let conversaPosProblema: ConversaPosProblemaTarefa | undefined
  const rawPos = isObj(raw.conversaPosProblema) ? raw.conversaPosProblema : isObj(raw.posProblema) ? raw.posProblema : null
  if (rawPos) {
    const falaPos = lerFala(rawPos.fala ?? rawPos.abertura ?? rawPos.pergunta)
    const abertura = lerFala(rawPos.abertura ?? rawPos.fala ?? rawPos.pergunta)
    const respostaEncerramento = lerFala(rawPos.respostaEncerramento ?? rawPos.recapitulacao ?? rawPos.encerramento ?? rawPos.despedida ?? rawPos.respostaLocal)
    const recapitulacao = lerFala(rawPos.recapitulacao ?? rawPos.respostaEncerramento ?? rawPos.encerramento ?? rawPos.despedida ?? rawPos.respostaLocal)
    const assunto = str(rawPos.assunto ?? rawPos.situacaoPt ?? rawPos.situacao ?? rawPos.contexto ?? rawPos.descricaoPt, 200)
    const situacaoPt = str(rawPos.situacaoPt ?? rawPos.situacao ?? rawPos.assunto ?? rawPos.contexto ?? rawPos.descricaoPt, 260)
    const rawEsperadas = Array.isArray(rawPos.expressoesEsperadas)
      ? rawPos.expressoesEsperadas
      : Array.isArray(rawPos.expressoesAlvo)
        ? rawPos.expressoesAlvo
        : Array.isArray(rawPos.expressoes)
          ? rawPos.expressoes
          : []
    const expressoesEsperadas = rawEsperadas
      .map(x => (typeof x === 'string' ? str(x, 260) : lerFala(x)))
      .filter((x): x is string | Fala => Boolean(x))
    const rawAlvos = Array.isArray(rawPos.expressoesAlvo)
      ? rawPos.expressoesAlvo
      : Array.isArray(rawPos.expressoes)
        ? rawPos.expressoes
        : Array.isArray(rawPos.expressoesEsperadas)
          ? rawPos.expressoesEsperadas
          : []
    const expressoesAlvo = rawAlvos
      .map(x => str(typeof x === 'string' ? x : isObj(x) ? (x.orig ?? x.texto) : '', 160))
      .filter(Boolean)
    const rawEscolhasPos = Array.isArray(rawPos.escolhasGuiadas)
      ? rawPos.escolhasGuiadas
      : Array.isArray(rawPos.escolhas)
        ? rawPos.escolhas
        : Array.isArray(rawPos.sugestoes)
          ? rawPos.sugestoes
          : []
    const escolhasGuiadas = rawEscolhasPos.map(lerFala).filter((x): x is Fala => x !== null)
    const minimoTurnos = typeof rawPos.minimoTurnos === 'number' && Number.isFinite(rawPos.minimoTurnos) && rawPos.minimoTurnos >= 1
      ? Math.trunc(rawPos.minimoTurnos)
      : 1
    const curriculo = Array.isArray(rawPos.curriculo) ? rawPos.curriculo.map(x => str(x, 80)).filter(Boolean) : undefined
    const ensinoPos = lerApartes(rawPos.ensino ?? rawPos.aparte)
    if (abertura || recapitulacao) {
      const ab = abertura ?? falaPos ?? { orig: '', rom: '', pt: '' }
      const rec = recapitulacao ?? respostaEncerramento ?? ab
      conversaPosProblema = {
        assunto,
        ...(situacaoPt ? { situacaoPt } : {}),
        fala: falaPos ?? ab,
        abertura: ab,
        expressoesEsperadas,
        ...(expressoesAlvo.length ? { expressoesAlvo } : {}),
        ...(escolhasGuiadas.length ? { escolhasGuiadas } : {}),
        respostaEncerramento: respostaEncerramento ?? rec,
        recapitulacao: rec,
        minimoTurnos,
        ...(curriculo?.length ? { curriculo } : {}),
        ...(ensinoPos?.length ? { ensino: ensinoPos } : {}),
      }
    }
  }

  let aparte: AparteProfessorItem[] | undefined
  if (Array.isArray(raw.aparte)) {
    const itens: AparteProfessorItem[] = []
    for (const item of raw.aparte.slice(0, 12)) {
      if (!isObj(item)) continue
      const fala = lerFala(item)
      const nota = str(item.nota, 1200)
      if (!fala || !nota) continue
      const etapa: EtapaAparteTarefa | undefined =
        item.etapa === 'pedido' || item.etapa === 'troco' || item.etapa === 'variacao' || item.etapa === 'fechamento' || item.etapa === 'reencontro'
          ? item.etapa : undefined
      itens.push({ ...fala, nota, ...(etapa ? { etapa } : {}) })
    }
    if (itens.length) aparte = itens
  }

  return {
    id,
    moldeId: str(raw.moldeId ?? molde.id, 80) || id,
    ...(str(raw.unidadeId, 40) ? { unidadeId: str(raw.unidadeId, 40) } : {}),
    cidade,
    lang,
    nivel,
    ...(str(raw.lugar, 120) ? { lugar: str(raw.lugar, 120) } : {}),
    ganchoNpc,
    mentorNpc,
    obstaculoNpc,
    can,
    objetivoObservavel,
    ...(pedido ? { pedido } : {}),
    gancho: { npc: ganchoNpc, situacao: ganchoSituacao, fala: ganchoFala },
    expressoes,
    rotas,
    alternativasValidas,
    ...(fazerFala ? { fazer: { npc: obstaculoNpc, fala: fazerFala } } : {}),
    ...(variacao ? { variacao } : {}),
    ...(conversaPosProblema ? { conversaPosProblema } : {}),
    ...(aparte ? { aparte } : {}),
    premios,
    reencontro,
    ...(vocabLocal?.length ? { vocabLocal } : {}),
  }
}

export function tarefasDaCidade(city: CityContent | null | undefined): InstanciaTarefa[] {
  if (!city) return []
  const bruto = (city as CityContent & { tarefas?: readonly unknown[] }).tarefas
  if (!Array.isArray(bruto)) return []
  return bruto
    .map(raw => normalizarInstanciaTarefa(raw, { cidade: city.id, lang: city.lang }))
    .filter((t): t is InstanciaTarefa => t !== null)
}

export function tarefaPorId(city: CityContent | null | undefined, id: string): InstanciaTarefa | null {
  return tarefasDaCidade(city).find(t => t.id === id) ?? null
}

/** Papel relevante de um NPC em alguma tarefa da cidade. */
export function tarefaParaNpc(
  instancias: readonly InstanciaTarefa[],
  progresso: ProgressoTarefas | undefined,
  npcId: string,
): { instancia: InstanciaTarefa; papel: 'gancho' | 'mentor' | 'obstaculo' | 'comenta'; estado?: EstadoTarefaSalvo } | null {
  // Prioridade: tarefa em curso no papel do NPC > comentário pós-semNotar > tarefa ainda não iniciada.
  for (const t of instancias) {
    const e = progresso?.porId[t.id]
    if (e && (e.fase === 'fazer' || e.fase === 'fechamento') && t.obstaculoNpc === npcId) {
      return { instancia: t, papel: 'obstaculo', estado: e }
    }
    if (e && (e.fase === 'mentor' || e.fase === 'fazer') && t.mentorNpc === npcId) {
      return { instancia: t, papel: 'mentor', estado: e }
    }
    if (e && e.premioAplicado && e.qualidade === 'semNotar' && t.premios.semNotar?.comenta === npcId) {
      return { instancia: t, papel: 'comenta', estado: e }
    }
  }
  for (const t of instancias) {
    const e = progresso?.porId[t.id]
    if (e?.premioAplicado) continue
    if (t.ganchoNpc === npcId) return { instancia: t, papel: 'gancho', estado: e }
    if (t.mentorNpc === npcId) return { instancia: t, papel: 'mentor', estado: e }
    if (t.obstaculoNpc === npcId) return { instancia: t, papel: 'obstaculo', estado: e }
  }
  return null
}

/** Reencontro pendente (Fase 5) para este morador dentro da janela das próximas 3 missões. */
export function reencontroPendenteParaNpc(
  progresso: ProgressoTarefas | undefined,
  cidade: string,
  npcId: string,
): ReencontroPendente | null {
  if (!progresso?.reencontros.length) return null
  const c = cidade.trim().toLowerCase()
  return progresso.reencontros.find(r => !r.cumprido && r.missoesRestantes > 0 && r.npc === npcId && (!r.cidade || r.cidade === c)) ?? null
}

export function iniciarTarefa(progresso: ProgressoTarefas, instancia: InstanciaTarefa, agora: number): EstadoTarefaSalvo {
  const atual = progresso.porId[instancia.id]
  if (atual && atual.fase !== 'gancho') return atual
  const estado: EstadoTarefaSalvo = {
    id: instancia.id,
    cidade: instancia.cidade,
    lang: instancia.lang,
    fase: 'mentor',
    etapaFazer: 'pedido',
    iniciadaEm: atual?.iniciadaEm || agora,
    atualizadaEm: agora,
  }
  progresso.porId[instancia.id] = estado
  return estado
}

export function registrarMentorVisto(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  agora: number,
  opts: { ensaiou?: boolean; avancar?: boolean } = {},
): EstadoTarefaSalvo {
  const atual = progresso.porId[instancia.id] ?? iniciarTarefa(progresso, instancia, agora)
  atual.mentorVisto = true
  if (opts.ensaiou) atual.ensaiou = true
  if (opts.avancar && (atual.fase === 'gancho' || atual.fase === 'mentor')) {
    atual.fase = 'fazer'
    atual.etapaFazer ??= 'pedido'
  }
  atual.atualizadaEm = agora
  return atual
}

export function marcarApontarTarefa(
  progresso: ProgressoTarefas,
  instancia: InstanciaTarefa,
  apontou: boolean,
  agora: number,
): EstadoTarefaSalvo {
  const atual = progresso.porId[instancia.id] ?? {
    id: instancia.id,
    cidade: instancia.cidade,
    lang: instancia.lang,
    fase: 'fazer' as FaseTarefa,
    etapaFazer: 'pedido' as const,
    iniciadaEm: agora,
    atualizadaEm: agora,
  }
  if (atual.fase === 'gancho' || atual.fase === 'mentor') atual.fase = 'fazer'
  atual.etapaFazer ??= 'pedido'
  atual.apontou = apontou
  atual.atualizadaEm = agora
  progresso.porId[instancia.id] = atual
  return atual
}

export function marcarReencontroCumprido(
  progresso: ProgressoTarefas,
  tarefaId: string,
  npc: string,
  agora: number,
): boolean {
  const alvo = progresso.reencontros.find(r => r.tarefaId === tarefaId && r.npc === npc && !r.cumprido)
  if (!alvo) return false
  alvo.cumprido = true
  alvo.cumpridoEm = agora
  const todosFeitos = progresso.reencontros.filter(r => r.tarefaId === tarefaId).every(r => r.cumprido)
  const estado = progresso.porId[tarefaId]
  if (todosFeitos && estado && estado.fase === 'reencontro') {
    estado.fase = 'concluida'
    estado.atualizadaEm = agora
  }
  return true
}

const tokensSimples = (lang: string, s: string): string[] =>
  normalizar(lang, s).split(/[^a-z0-9\u00c0-\u024f\u0600-\u06ff\u3040-\u30ff\u4e00-\u9fff]+/i).filter(Boolean)

function fraseCombina(lang: string, entrada: string, alvo: string): boolean {
  if (!entrada.trim() || !alvo.trim()) return false
  if (contemFrase(lang, entrada, alvo) || contemFrase(lang, alvo, entrada)) return true
  const a = new Set(tokensSimples(lang, entrada))
  const b = tokensSimples(lang, alvo).filter(w => w.length > 1)
  if (!b.length) return false
  const hits = b.filter(w => a.has(w)).length
  return hits >= Math.max(2, Math.ceil(b.length * 0.7))
}

function pareceAceitarTroco(lang: string, entrada: string): boolean {
  const n = normalizar(lang, entrada)
  return /\b(merci|danke|ok|okay|gut|bien|parfait|super|tschuss|tschüss|au revoir|tchau|obrigado|obrigada|valeu|alles klar|c est bon|d accord)\b/.test(n)
}

function pareceReclamarTroco(instancia: InstanciaTarefa, entrada: string, itensReconhecidos: readonly string[]): boolean {
  const lang = instancia.lang
  if (instancia.alternativasValidas.some(a => fraseCombina(lang, entrada, a.orig))) return true
  const exprsTroco = instancia.expressoes.filter(e => e.papel === 'troco')
  if (exprsTroco.some(e => fraseCombina(lang, entrada, e.fala.orig))) return true
  const n = normalizar(lang, entrada)
  // Formas naturais de conferência de troco (alemão, francês, inglês, português ou número do troco certo)
  if (/\b(stimmt nicht|nicht richtig|falsch|pas juste|pas bon|pas ca|erreur|wechselgeld|monnaie|change|wrong|troco|errado|falta)\b/.test(n)) {
    return true
  }
  if (instancia.pedido) {
    const euros = (instancia.pedido.trocoCertoCentavos / 100).toFixed(2).replace('.', ',')
    const eurosPt = (instancia.pedido.trocoCertoCentavos / 100).toFixed(2)
    if (entrada.includes(euros) || entrada.includes(eurosPt)) return true
  }
  const canPreco = instancia.can.find(id => id.endsWith('.preco'))
  if (canPreco && itensReconhecidos.includes(canPreco) && /\b(nicht|pas|no|non|nao|não|nein)\b/.test(n)) {
    return true
  }
  return false
}

function detectarRotaPedido(
  instancia: InstanciaTarefa,
  entrada: string,
  opts: { apontou?: boolean; assistida?: boolean; itensReconhecidos?: readonly string[]; resolveu?: readonly string[] },
): RotaId | null {
  const lang = instancia.lang
  const rComp = instancia.rotas.completa
  const rCurta = instancia.rotas.curta
  const rMin = instancia.rotas.minima

  if (opts.apontou) {
    if (rMin && fraseCombina(lang, entrada, rMin.fala.orig)) return 'minima'
    if (entrada.trim().length > 0) return 'minima'
  }
  if (rComp && fraseCombina(lang, entrada, rComp.fala.orig)) return 'completa'

  const n = normalizar(lang, entrada)
  const itensPedido = instancia.pedido?.linhas.map(l => normalizar(lang, l.item)).filter(Boolean) ?? []
  const itensCitados = itensPedido.filter(item => n.includes(item) || n.includes(item.slice(0, Math.max(4, item.length - 1))))

  if (itensPedido.length >= 2 && itensCitados.length >= itensPedido.length) {
    return opts.assistida ? 'curta' : 'completa'
  }
  if (rCurta && fraseCombina(lang, entrada, rCurta.fala.orig)) return 'curta'
  if (itensCitados.length >= 1) return 'curta'
  if (rMin && fraseCombina(lang, entrada, rMin.fala.orig)) return 'minima'
  if (opts.resolveu?.some(id => instancia.can.includes(id))) {
    return opts.assistida ? 'curta' : 'completa'
  }
  if (opts.itensReconhecidos?.some(id => instancia.can.includes(id))) {
    return opts.assistida ? 'curta' : 'curta'
  }
  return null
}

/** Constrói o fechamento "você disse / um nativo diria / também dá para dizer" + expressões usadas e faltantes. */
export function montarFechamentoTarefa(
  instancia: InstanciaTarefa,
  opts: { rota: RotaId; falasJogador: readonly string[]; itensUsados?: readonly string[] },
): FechamentoTarefaRegistrado {
  const rota = instancia.rotas[opts.rota] ?? instancia.rotas.completa ?? instancia.rotas.curta ?? instancia.rotas.minima
  const falas = opts.falasJogador.map(x => x.trim()).filter(Boolean)
  const voceDisse = falas.length ? falas.join(' · ') : (rota?.fechamento.disse ?? rota?.fala.orig ?? '')
  const nativoDiria = rota?.fechamento.nativo ?? instancia.rotas.completa?.fala ?? { orig: voceDisse, rom: '', pt: '' }
  const tambemDaParaDizer = rota?.fechamento.tambem ?? instancia.rotas.curta?.fala ?? nativoDiria

  const textoJunto = falas.join(' ')
  const usadas: ExpressaoFechamento[] = []
  const faltantes: ExpressaoFechamento[] = []
  const chavesVistas = new Set<string>()
  const itensSet = new Set(opts.itensUsados ?? [])

  for (const exp of instancia.expressoes) {
    const chave = normalizar(instancia.lang, exp.fala.orig) || exp.fala.orig.toLowerCase()
    if (chavesVistas.has(chave)) continue
    chavesVistas.add(chave)
    const usou = falas.some(f => fraseCombina(instancia.lang, f, exp.fala.orig))
      || (exp.papel === opts.rota && textoJunto.length > 0 && fraseCombina(instancia.lang, textoJunto, exp.fala.orig))
      || (exp.papel === 'troco' && falas.some(f => instancia.alternativasValidas.some(a => fraseCombina(instancia.lang, f, a.orig)) && fraseCombina(instancia.lang, f, exp.fala.orig)))
      || (exp.itens.length > 0 && exp.itens.every(id => itensSet.has(id)) && fraseCombina(instancia.lang, textoJunto, exp.fala.orig))
    const item: ExpressaoFechamento = {
      termo: exp.fala.orig,
      pt: exp.fala.pt,
      ...(exp.fala.rom ? { rom: exp.fala.rom } : {}),
      ...(exp.itens[0] ? { itemId: exp.itens[0] } : {}),
    }
    if (usou) usadas.push(item)
    else faltantes.push(item)
  }

  // Se o jogador usou uma alternativa válida de reclamação de troco que não estava nas expressões do mentor, inclua em usadas.
  for (const alt of instancia.alternativasValidas) {
    const chave = normalizar(instancia.lang, alt.orig) || alt.orig.toLowerCase()
    if (chavesVistas.has(chave)) continue
    if (falas.some(f => fraseCombina(instancia.lang, f, alt.orig))) {
      chavesVistas.add(chave)
      usadas.push({ termo: alt.orig, pt: alt.pt, ...(alt.rom ? { rom: alt.rom } : {}) })
    }
  }

  // Garante que pelo menos a fala da rota concluída entre em `expressoesUsadas` se o jogador concluiu por apontar/mínima.
  if (!usadas.length && rota) {
    usadas.push({ termo: voceDisse || rota.fala.orig, pt: rota.fala.pt, ...(rota.fala.rom ? { rom: rota.fala.rom } : {}) })
  }

  const recapFala = instancia.conversaPosProblema?.respostaEncerramento?.orig
    ? instancia.conversaPosProblema.respostaEncerramento
    : instancia.conversaPosProblema?.recapitulacao?.orig
      ? instancia.conversaPosProblema.recapitulacao
      : undefined

  return {
    voceDisse,
    nativoDiria,
    tambemDaParaDizer,
    expressoesUsadas: usadas,
    expressoesFaltantes: faltantes,
    gravadoNoCaderno: false,
    ...(recapFala ? { recapitulacaoNpc: { ...recapFala } } : {}),
  }
}

export interface ResultadoAvaliacaoFazer {
  status: 'aguardando' | 'variacao' | 'troco' | 'conversa_pos_problema' | 'concluida'
  subetapa?: SubetapaTarefa
  rota?: RotaId
  qualidade?: QualidadeTarefa
  falaNpc?: Fala
  dica?: string
  escolhas?: Fala[]
  escolhasGuiadas?: Fala[]
  assistido?: boolean
  /** Aparte do professor (Canal 2, compatível com `RespostaNpc.ensino` da #819). */
  ensino?: AparteProfessor[]
  /** Alias canônico (`ResultadoTarefaTurno.aparte`) apontando para os mesmos itens do Canal 2. */
  aparte?: AparteProfessor[]
  conclusao?: ConclusaoTarefa
}

const HESITACAO_FAZER_RE = /^(?:\?+|\.{2,}|hmm+|uh+|eh+|nao entendi|não entendi|ajuda|socorro|como|o que|oque)$/i

function escolhasDaVariacao(v: VariacaoTarefa): Fala[] {
  if (v.escolhasGuiadas?.length) return v.escolhasGuiadas.slice(0, 3)
  if (v.respostasValidas.length) return v.respostasValidas.slice(0, 3)
  return v.aceita.map(falaDeItem).filter(f => f.orig).slice(0, 3)
}

function escolhasDaPosProblema(pos: ConversaPosProblemaTarefa): Fala[] {
  if (pos.escolhasGuiadas?.length) return pos.escolhasGuiadas.slice(0, 3)
  return pos.expressoesEsperadas.map(falaDeItem).filter(f => f.orig).slice(0, 3)
}

function apartesParaEtapa(instancia: InstanciaTarefa, etapa: EtapaAparteTarefa): AparteProfessor[] {
  const out: AparteProfessor[] = []
  const vistos = new Set<string>()
  const add = (item: AparteProfessor) => {
    if (out.length >= 3) return
    const orig = item.orig.trim()
    const nota = item.nota.trim()
    if (!orig && !nota) return
    const chave = `${normalizar(instancia.lang, orig)}|${nota.slice(0, 48)}`
    if (vistos.has(chave)) return
    vistos.add(chave)
    out.push({ orig, rom: item.rom?.trim() ?? '', pt: item.pt?.trim() ?? '', nota })
  }
  if (etapa === 'variacao') {
    for (const item of instancia.variacao?.ensino ?? []) add(item)
  } else if (etapa === 'fechamento') {
    for (const item of instancia.conversaPosProblema?.ensino ?? []) add(item)
  }
  if (instancia.aparte?.length) {
    for (const item of instancia.aparte) if (item.etapa === etapa) add(item)
    for (const item of instancia.aparte) if (!item.etapa) add(item)
  }
  if (out.length === 0) {
    for (const item of selecionarAparteTarefa(instancia, etapa)) add(item)
  }
  return out.slice(0, 3)
}

function combinaVariacaoEstado(instancia: InstanciaTarefa, entrada: string, apontou: boolean): boolean {
  const v = instancia.variacao
  if (!v || !entrada.trim() || HESITACAO_FAZER_RE.test(entrada.trim())) return false
  const opcoes = [
    ...v.aceita.map(falaDeItem),
    ...v.respostasValidas,
    ...(v.escolhasGuiadas ?? []),
  ].filter(f => f.orig)
  if (opcoes.some(f => fraseCombina(instancia.lang, entrada, f.orig) || (f.rom && fraseCombina(instancia.lang, entrada, f.rom)))) {
    return true
  }
  if (apontou && normalizar(instancia.lang, entrada)) {
    return opcoes.some(f => contemFrase(instancia.lang, f.orig, entrada) || (f.rom && contemFrase(instancia.lang, f.rom, entrada)))
  }
  return false
}

function montarExpressoesExtras(
  instancia: InstanciaTarefa,
  falasJogador: readonly string[],
  variacaoFala?: string,
  posProblemaFala?: string,
): ExpressaoFechamento[] {
  const out: ExpressaoFechamento[] = []
  const vistos = new Set<string>()
  const adicionar = (fala: Fala, origem: 'variacao' | 'pos-problema', usada: boolean) => {
    const chave = normalizar(instancia.lang, fala.orig) || fala.orig.toLowerCase()
    if (!chave || vistos.has(chave)) return
    vistos.add(chave)
    out.push({
      termo: fala.orig,
      pt: fala.pt,
      ...(fala.rom ? { rom: fala.rom } : {}),
      origem,
      usada,
    })
  }
  if (instancia.variacao) {
    const falaVar = variacaoFala ?? ''
    for (const resp of instancia.variacao.respostasValidas.slice(0, 3)) {
      const usada = Boolean(falaVar && fraseCombina(instancia.lang, falaVar, resp.orig))
        || falasJogador.some(f => fraseCombina(instancia.lang, f, resp.orig))
      adicionar(resp, 'variacao', usada)
    }
  }
  if (instancia.conversaPosProblema) {
    const falaPos = posProblemaFala ?? ''
    for (const alvo of instancia.conversaPosProblema.expressoesAlvo ?? []) {
      const exprRef = instancia.expressoes.find(e => fraseCombina(instancia.lang, e.fala.orig, alvo))
      const usada = Boolean(falaPos && fraseCombina(instancia.lang, falaPos, alvo))
        || falasJogador.some(f => fraseCombina(instancia.lang, f, alvo))
      adicionar(exprRef?.fala ?? { orig: alvo, rom: '', pt: '' }, 'pos-problema', usada)
    }
    for (const esc of instancia.conversaPosProblema.escolhasGuiadas ?? []) {
      const usada = Boolean(falaPos && fraseCombina(instancia.lang, falaPos, esc.orig))
        || falasJogador.some(f => fraseCombina(instancia.lang, f, esc.orig))
      adicionar(esc, 'pos-problema', usada)
    }
  }
  return out
}

function construirConclusaoTarefa(
  instancia: InstanciaTarefa,
  estado: EstadoTarefaSalvo,
  opts: {
    rota: RotaId
    qualidade: QualidadeTarefa
    falasJogador: readonly string[]
    itensReconhecidos?: readonly string[]
    assistida?: boolean
    apontou?: boolean
    canal?: 'escrita' | 'fala'
    npcNome?: string
    conversaPosProblemaConcluida?: boolean
    conversaPosProblemaFalaJogador?: string
  },
): ConclusaoTarefa {
  const premio: PremioTarefa = instancia.premios[opts.qualidade]
    ?? instancia.premios.comAjuda
    ?? instancia.premios.sozinho
    ?? { qualidade: opts.qualidade, texto: 'Tarefa concluída.' }
  const fech = montarFechamentoTarefa(instancia, {
    rota: opts.rota,
    falasJogador: opts.falasJogador,
    itensUsados: opts.itensReconhecidos,
  })
  const extras = montarExpressoesExtras(
    instancia,
    opts.falasJogador,
    estado.variacaoFalaJogador,
    opts.conversaPosProblemaFalaJogador ?? estado.conversaPosProblemaFalaJogador,
  )
  const assistidaFinal = Boolean(
    opts.assistida
    || estado.usouAjuda
    || estado.variacaoAssistida
    || estado.variacaoAutonoma === false
    || opts.rota === 'curta'
    || opts.qualidade !== 'sozinho',
  )
  return {
    tarefaId: instancia.id,
    lang: instancia.lang,
    cidade: instancia.cidade,
    npcObstaculo: instancia.obstaculoNpc,
    npcObstaculoNome: opts.npcNome,
    rota: opts.rota,
    qualidade: opts.qualidade,
    canal: opts.canal ?? 'escrita',
    assistida: assistidaFinal,
    apontou: Boolean(opts.apontou) || opts.rota === 'minima',
    ...(estado.variacaoConcluida ? { variacaoConcluida: true } : {}),
    ...(typeof estado.variacaoAutonoma === 'boolean' ? { variacaoAutonoma: estado.variacaoAutonoma } : {}),
    ...(estado.variacaoFalaJogador ? { variacaoFalaJogador: estado.variacaoFalaJogador } : {}),
    ...(opts.conversaPosProblemaConcluida || estado.conversaPosProblemaConcluida ? { conversaPosProblemaConcluida: true } : {}),
    ...(opts.conversaPosProblemaFalaJogador || estado.conversaPosProblemaFalaJogador
      ? { conversaPosProblemaFalaJogador: opts.conversaPosProblemaFalaJogador ?? estado.conversaPosProblemaFalaJogador } : {}),
    can: instancia.can,
    premio,
    fechamento: {
      voceDisse: fech.voceDisse,
      nativoDiria: fech.nativoDiria,
      tambemDaParaDizer: fech.tambemDaParaDizer,
      expressoesUsadas: fech.expressoesUsadas,
      expressoesFaltantes: fech.expressoesFaltantes,
      ...(fech.recapitulacaoNpc ? { recapitulacaoNpc: fech.recapitulacaoNpc } : {}),
    },
    ...(extras.length ? { expressoesExtras: extras } : {}),
    reencontros: instancia.reencontro,
  }
}

/** Avalia um turno da Fase 3 (Fazer de verdade) e da continuação pós-problema no fechamento — funciona em modo local e com API. */
export function avaliarTurnoFazer(
  instancia: InstanciaTarefa,
  estado: EstadoTarefaSalvo,
  turno: {
    entrada: string
    itensReconhecidos?: readonly string[]
    assistida?: boolean
    apontou?: boolean
    usouEscolha?: boolean
    usouEscolhaVariacao?: boolean
    resolveu?: readonly string[]
    aceitarTroco?: boolean
    encerrarFechamento?: boolean
    canal?: 'escrita' | 'fala'
    npcNome?: string
  },
): ResultadoAvaliacaoFazer {
  if (estado.premioAplicado) return { status: 'aguardando' }
  const etapa = estado.etapaFazer ?? 'pedido'
  const apontou = Boolean(turno.apontou || estado.apontou)
  const usouEscolha = Boolean(turno.usouEscolha || turno.usouEscolhaVariacao)
  const assistida = Boolean(turno.assistida || usouEscolha || estado.usouAjuda)
  const falasAntes = [...(estado.falasJogador ?? [])]
  if (turno.entrada.trim()) falasAntes.push(turno.entrada.trim())

  const temTrocoErrado = Boolean(
    instancia.pedido
    && typeof instancia.pedido.trocoErradoCentavos === 'number'
    && instancia.pedido.trocoErradoCentavos < instancia.pedido.trocoCertoCentavos,
  )

  const concluirOuPosProblema = (
    rota: RotaId,
    qualidade: QualidadeTarefa,
    falaPreferida?: Fala,
    etapaAparte: EtapaAparteTarefa = 'fechamento',
  ): ResultadoAvaliacaoFazer => {
    estado.rotaUsada = rota
    estado.qualidade = qualidade
    estado.apontou = apontou || rota === 'minima'
    estado.usouAjuda = assistida || estado.usouAjuda
    estado.falasJogador = falasAntes
    estado.etapaFazer = 'concluida'
    if (instancia.conversaPosProblema && !estado.conversaPosProblemaConcluida && estado.fechamentoEtapa !== 'resumo') {
      const pos = instancia.conversaPosProblema
      estado.fase = 'fechamento'
      estado.subetapa = 'conversa_pos_problema'
      estado.fechamentoEtapa = 'conversa'
      estado.turnosPosProblema = 0
      const escolhasPos = escolhasDaPosProblema(pos)
      const apartePos = apartesParaEtapa(instancia, 'fechamento')
      return {
        status: 'conversa_pos_problema',
        subetapa: 'conversa_pos_problema',
        rota,
        qualidade,
        falaNpc: pos.abertura.orig ? pos.abertura : pos.fala,
        dica: pos.situacaoPt || `Continue a conversa (${pos.assunto}) usando as expressões recém-aprendidas — ou encerre quando quiser.`,
        ...(escolhasPos.length ? { escolhas: escolhasPos, escolhasGuiadas: escolhasPos } : {}),
        assistido: Boolean(assistida || estado.usouAjuda || estado.variacaoAssistida || estado.variacaoAutonoma === false || qualidade !== 'sozinho'),
        ...(apartePos.length ? { ensino: apartePos, aparte: apartePos } : {}),
      }
    }
    const conclusao = construirConclusaoTarefa(instancia, estado, {
      rota,
      qualidade,
      falasJogador: falasAntes,
      itensReconhecidos: turno.itensReconhecidos,
      assistida,
      apontou,
      canal: turno.canal,
      npcNome: turno.npcNome,
    })
    const aparte = apartesParaEtapa(instancia, etapaAparte)
    return {
      status: 'concluida',
      rota,
      qualidade,
      falaNpc: falaPreferida ?? conclusao.premio.fala,
      assistido: conclusao.assistida,
      ...(aparte.length ? { ensino: aparte, aparte } : {}),
      conclusao,
    }
  }

  // Subetapa pós-problema no fechamento: delega para `avaliarConversaPosProblema` (fonte única, sem duplicação).
  if (
    estado.fase === 'fechamento'
    && (estado.fechamentoEtapa === 'conversa' || estado.subetapa === 'conversa_pos_problema')
    && instancia.conversaPosProblema
  ) {
    return avaliarConversaPosProblema(instancia, estado, {
      entrada: turno.entrada,
      pular: turno.encerrarFechamento,
      assistida: Boolean(turno.assistida || usouEscolha),
      itensReconhecidos: turno.itensReconhecidos,
      canal: turno.canal,
      npcNome: turno.npcNome,
    })
  }

  if (etapa === 'pedido') {
    const rota = detectarRotaPedido(instancia, turno.entrada, {
      apontou,
      assistida,
      itensReconhecidos: turno.itensReconhecidos,
      resolveu: turno.resolveu,
    })
    if (!rota) {
      return {
        status: 'aguardando',
        dica: `Sem pressa! Você pode usar a frase completa, a curta, ou tocar em "👆 Apontar" e dizer só "${instancia.rotas.minima?.fala.orig ?? ''}".`,
      }
    }
    estado.rotaUsada = rota
    estado.apontou = apontou || rota === 'minima'
    estado.usouAjuda = assistida
    estado.falasJogador = falasAntes
    if (instancia.variacao && !estado.variacaoConcluida && (!temTrocoErrado || instancia.variacao.momento === 'apos_pedido')) {
      const v = instancia.variacao
      estado.etapaFazer = 'variacao'
      estado.subetapa = 'variacao'
      const escolhasVar = escolhasDaVariacao(v)
      const aparteVar = apartesParaEtapa(instancia, 'variacao')
      return {
        status: 'variacao',
        subetapa: 'variacao',
        rota,
        falaNpc: v.fala,
        dica: v.descricaoPt || `Variação (${v.elemento}): ${v.situacao}`,
        ...(escolhasVar.length ? { escolhas: escolhasVar, escolhasGuiadas: escolhasVar } : {}),
        ...(aparteVar.length ? { ensino: aparteVar, aparte: aparteVar } : {}),
      }
    }
    if (temTrocoErrado) {
      estado.etapaFazer = 'troco'
      estado.subetapa = undefined
      // Na rota mínima, se o jogador apontou e disse só uma palavra, ainda dá chance de conferir o troco ou aceitar e sair.
      return {
        status: 'troco',
        rota,
        falaNpc: instancia.fazer?.fala,
        dica: 'Confira o troco! Se notar que falta dinheiro, reclame — ou aceite o troco para seguir.',
      }
    }
    const qualidade: QualidadeTarefa = rota === 'completa' && !assistida && !apontou
      ? 'sozinho'
      : rota === 'minima'
        ? 'semNotar'
        : 'comAjuda'
    return concluirOuPosProblema(rota, qualidade)
  }

  if (etapa === 'variacao') {
    const rota = estado.rotaUsada ?? (apontou ? 'minima' : 'curta')
    const v = instancia.variacao
    if (!v) {
      estado.variacaoConcluida = true
      estado.subetapa = undefined
      if (temTrocoErrado) {
        estado.etapaFazer = 'troco'
        return {
          status: 'troco',
          rota,
          falaNpc: instancia.fazer?.fala,
          dica: 'Confira o troco! Se notar que falta dinheiro, reclame — ou aceite o troco para seguir.',
        }
      }
      const qualidade: QualidadeTarefa = rota === 'completa' && !assistida && !apontou ? 'sozinho' : 'comAjuda'
      return concluirOuPosProblema(rota, qualidade)
    }

    const escolhasVar = escolhasDaVariacao(v)
    const aparteVar = apartesParaEtapa(instancia, 'variacao')
    const resolveuVariacao = Boolean(turno.usouEscolhaVariacao)
      || combinaVariacaoEstado(instancia, turno.entrada, apontou)
    if (!resolveuVariacao) {
      return {
        status: 'variacao',
        subetapa: 'variacao',
        rota,
        falaNpc: v.reformula ?? v.fala,
        dica: v.descricaoPt
          ? `Sem pressa! ${v.descricaoPt} Responda no campo da conversa ou escolha uma ajuda guiada.`
          : `Sem pressa! Responda à mudança (${v.elemento}) ou escolha uma das opções sugeridas.`,
        ...(escolhasVar.length ? { escolhas: escolhasVar, escolhasGuiadas: escolhasVar } : {}),
        assistido: true,
        ...(aparteVar.length ? { ensino: aparteVar, aparte: aparteVar } : {}),
      }
    }

    const usouApoioVariacao = Boolean(turno.assistida || usouEscolha || turno.apontou)
    const variacaoAutonoma = !usouApoioVariacao
    if (usouApoioVariacao) {
      estado.usouAjuda = true
      estado.variacaoAssistida = true
    }
    estado.variacaoConcluida = true
    estado.variacaoAutonoma = variacaoAutonoma
    estado.variacaoFalaJogador = turno.entrada.trim()
    estado.subetapa = undefined
    estado.falasJogador = falasAntes

    if (temTrocoErrado && v.momento === 'apos_pedido') {
      estado.etapaFazer = 'troco'
      return {
        status: 'troco',
        rota,
        falaNpc: instancia.fazer?.fala,
        dica: 'Confira o troco! Se notar que falta dinheiro, reclame — ou aceite o troco para seguir.',
        assistido: usouApoioVariacao,
        ...(aparteVar.length ? { ensino: aparteVar, aparte: aparteVar } : {}),
      }
    }
    const assistidaFinal = Boolean(assistida || estado.usouAjuda || estado.variacaoAssistida || usouApoioVariacao)
    const qualidade: QualidadeTarefa = rota === 'completa' && !assistidaFinal && !apontou
      ? 'sozinho'
      : rota === 'minima' && !temTrocoErrado
        ? 'semNotar'
        : 'comAjuda'
    return concluirOuPosProblema(rota, qualidade, v.respostaLocal)
  }

  // Etapa 'troco'
  const rota = estado.rotaUsada ?? (apontou ? 'minima' : 'curta')
  estado.falasJogador = falasAntes
  if (turno.aceitarTroco) {
    return concluirOuPosProblema(rota, 'semNotar')
  }
  if (pareceReclamarTroco(instancia, turno.entrada, turno.itensReconhecidos ?? [])) {
    if (instancia.variacao && !estado.variacaoConcluida) {
      const v = instancia.variacao
      estado.etapaFazer = 'variacao'
      estado.subetapa = 'variacao'
      estado.usouAjuda = assistida
      const escolhasVar = escolhasDaVariacao(v)
      const aparteVar = apartesParaEtapa(instancia, 'variacao')
      return {
        status: 'variacao',
        subetapa: 'variacao',
        rota,
        falaNpc: v.fala,
        dica: v.descricaoPt || `Variação (${v.elemento}): ${v.situacao}`,
        ...(escolhasVar.length ? { escolhas: escolhasVar, escolhasGuiadas: escolhasVar } : {}),
        ...(aparteVar.length ? { ensino: aparteVar, aparte: aparteVar } : {}),
      }
    }
    const assistidaFinal = Boolean(assistida || estado.usouAjuda || estado.variacaoAssistida || estado.variacaoAutonoma === false)
    const qualidade: QualidadeTarefa = rota === 'completa' && !assistidaFinal && !apontou
      ? 'sozinho'
      : 'comAjuda'
    return concluirOuPosProblema(rota, qualidade)
  }
  if (pareceAceitarTroco(instancia.lang, turno.entrada)) {
    return concluirOuPosProblema(rota, 'semNotar')
  }
  return {
    status: 'aguardando',
    dica: `Quer reclamar do troco (ex.: "${instancia.alternativasValidas[0]?.orig ?? ''}") ou aceitar o troco e sair?`,
  }
}

/** Avalia a resposta (ou conclusão explícita) da conversa depois do problema na Fase 4 (`fechamento`). */
export function avaliarConversaPosProblema(
  instancia: InstanciaTarefa,
  estado: EstadoTarefaSalvo,
  turno: {
    entrada: string
    pular?: boolean
    assistida?: boolean
    itensReconhecidos?: readonly string[]
    canal?: 'escrita' | 'fala'
    npcNome?: string
  },
): ResultadoAvaliacaoFazer {
  if (estado.premioAplicado) return { status: 'aguardando' }
  const pos = instancia.conversaPosProblema
  const entradaLimpa = turno.entrada.trim()
  const rota = estado.rotaUsada ?? (estado.apontou ? 'minima' : 'curta')
  const assistidaBase = Boolean(estado.usouAjuda || estado.variacaoAssistida || estado.variacaoAutonoma === false)
  const qualidade = estado.qualidade ?? (rota === 'completa' && !assistidaBase && !estado.apontou ? 'sozinho' : 'comAjuda')
  const escolhasPos = pos ? escolhasDaPosProblema(pos) : []
  const apartePos = apartesParaEtapa(instancia, 'fechamento')
  const minTurnos = Math.max(1, pos?.minimoTurnos ?? 1)

  const concluir = (): ResultadoAvaliacaoFazer => {
    const falasAntes = [...(estado.falasJogador ?? [])]
    if (entradaLimpa) falasAntes.push(entradaLimpa)
    estado.falasJogador = falasAntes
    estado.conversaPosProblemaConcluida = true
    if (entradaLimpa) estado.conversaPosProblemaFalaJogador = entradaLimpa
    estado.fechamentoEtapa = 'resumo'
    estado.subetapa = undefined
    const conclusao = construirConclusaoTarefa(instancia, estado, {
      rota,
      qualidade,
      falasJogador: falasAntes,
      itensReconhecidos: turno.itensReconhecidos,
      assistida: assistidaBase,
      apontou: Boolean(estado.apontou),
      canal: turno.canal,
      npcNome: turno.npcNome,
      conversaPosProblemaConcluida: true,
      conversaPosProblemaFalaJogador: entradaLimpa || undefined,
    })
    const falaEnc = pos?.recapitulacao?.orig
      ? pos.recapitulacao
      : pos?.respostaEncerramento?.orig
        ? pos.respostaEncerramento
        : conclusao.premio.fala
    return {
      status: 'concluida',
      rota,
      qualidade,
      falaNpc: falaEnc,
      assistido: conclusao.assistida,
      ...(apartePos.length ? { ensino: apartePos, aparte: apartePos } : {}),
      conclusao,
    }
  }

  if (turno.pular || (entradaLimpa && ehEncerramentoVoluntario(instancia.lang, entradaLimpa))) {
    return concluir()
  }

  if (!entradaLimpa || HESITACAO_FAZER_RE.test(entradaLimpa)) {
    return {
      status: 'conversa_pos_problema',
      subetapa: 'conversa_pos_problema',
      rota,
      qualidade,
      falaNpc: pos?.abertura?.orig ? pos.abertura : pos?.fala,
      dica: pos?.assunto
        ? `Sem pressa! Você pode responder sobre "${pos.assunto}" com uma das opções sugeridas ou encerrar a conversa.`
        : (pos?.situacaoPt ?? 'Responda no campo da conversa ou clique em concluir para ver o resumo.'),
      ...(escolhasPos.length ? { escolhas: escolhasPos, escolhasGuiadas: escolhasPos } : {}),
      assistido: true,
      ...(apartePos.length ? { ensino: apartePos, aparte: apartePos } : {}),
    }
  }

  estado.turnosPosProblema = (estado.turnosPosProblema ?? 0) + 1
  if (estado.turnosPosProblema >= minTurnos) {
    return concluir()
  }

  const falasAntes = [...(estado.falasJogador ?? []), entradaLimpa]
  estado.falasJogador = falasAntes
  estado.conversaPosProblemaFalaJogador = entradaLimpa
  return {
    status: 'conversa_pos_problema',
    subetapa: 'conversa_pos_problema',
    rota,
    qualidade,
    falaNpc: pos?.abertura?.orig ? pos.abertura : pos?.fala,
    dica: `Ótimo! Continue mais um turno sobre "${pos?.assunto || 'a conversa'}" ou encerre quando quiser.`,
    ...(escolhasPos.length ? { escolhas: escolhasPos, escolhasGuiadas: escolhasPos } : {}),
    assistido: Boolean(turno.assistida),
    ...(apartePos.length ? { ensino: apartePos, aparte: apartePos } : {}),
  }
}

/** Sanitiza `PedidoTurno.tarefa` no servidor (`server/app.ts`) sem hardcoding de cidade. */
export function sanitizarTarefaTurno(raw: unknown): TarefaTurno | undefined {
  if (!isObj(raw)) return undefined
  const id = str(raw.id, 80)
  const faseBruta = str(raw.fase, 20)
  const fasesValidas = ['gancho', 'mentor', 'fazer', 'fechamento', 'reencontro'] as const
  if (!id || !/^[a-z0-9][a-z0-9:_-]{0,79}$/i.test(id)) return undefined
  if (!(fasesValidas as readonly string[]).includes(faseBruta)) return undefined
  const fase = faseBruta as TarefaTurno['fase']
  const subetapa = normalizarSubetapa(raw.subetapa)
  const papelBruto = str(raw.papel, 20)
  const papel = papelBruto === 'gancho' || papelBruto === 'mentor' || papelBruto === 'obstaculo' || papelBruto === 'reencontro'
    ? papelBruto : undefined
  const rota = normalizarRotaId(raw.rota)
  const etapaFazer: EtapaFazerTarefa | undefined =
    raw.etapaFazer === 'pedido' || raw.etapaFazer === 'troco' || raw.etapaFazer === 'variacao' || raw.etapaFazer === 'concluida'
      ? raw.etapaFazer : undefined
  const fechamentoEtapa: FechamentoEtapaTarefa | undefined =
    raw.fechamentoEtapa === 'conversa' || raw.fechamentoEtapa === 'resumo'
      ? raw.fechamentoEtapa : undefined
  const objetivo = str(raw.objetivo, 240)
  const expressoes = Array.isArray(raw.expressoes)
    ? raw.expressoes.slice(0, 10).map(x => str(x, 140)).filter(Boolean)
    : undefined
  let variacao: TarefaTurno['variacao']
  if (isObj(raw.variacao)) {
    const elemento = str(raw.variacao.elemento, 60)
    const tipo = normalizarTipoVariacao(raw.variacao.tipo)
    const situacao = str(raw.variacao.situacao, 240)
    const descricaoPt = str(raw.variacao.descricaoPt, 240)
    const fala = lerFala(raw.variacao.fala) ?? undefined
    const aceita = Array.isArray(raw.variacao.aceita)
      ? raw.variacao.aceita.slice(0, 6).map(x => str(typeof x === 'string' ? x : isObj(x) ? x.orig : '', 140)).filter(Boolean)
      : undefined
    if ((elemento && situacao) || tipo || descricaoPt || fala) {
      variacao = {
        ...(elemento ? { elemento } : {}),
        ...(tipo ? { tipo } : {}),
        ...(situacao ? { situacao } : {}),
        ...(descricaoPt ? { descricaoPt } : {}),
        ...(fala ? { fala } : {}),
        ...(aceita?.length ? { aceita } : {}),
      }
    }
  }
  let conversaPosProblema: TarefaTurno['conversaPosProblema']
  if (isObj(raw.conversaPosProblema)) {
    const assunto = str(raw.conversaPosProblema.assunto, 160)
    const situacaoPt = str(raw.conversaPosProblema.situacaoPt, 240)
    const fala = lerFala(raw.conversaPosProblema.fala) ?? undefined
    const abertura = lerFala(raw.conversaPosProblema.abertura) ?? undefined
    const expressoesEsperadas = Array.isArray(raw.conversaPosProblema.expressoesEsperadas)
      ? raw.conversaPosProblema.expressoesEsperadas.slice(0, 6).map(x => str(typeof x === 'string' ? x : isObj(x) ? x.orig : '', 140)).filter(Boolean)
      : undefined
    const expressoesAlvo = Array.isArray(raw.conversaPosProblema.expressoesAlvo)
      ? raw.conversaPosProblema.expressoesAlvo.slice(0, 10).map(x => str(x, 140)).filter(Boolean)
      : undefined
    const minimoTurnos = typeof raw.conversaPosProblema.minimoTurnos === 'number' && Number.isInteger(raw.conversaPosProblema.minimoTurnos) && raw.conversaPosProblema.minimoTurnos >= 1
      ? Math.min(10, raw.conversaPosProblema.minimoTurnos) : undefined
    if (assunto || situacaoPt || fala || abertura || expressoesEsperadas?.length || expressoesAlvo?.length) {
      conversaPosProblema = {
        ...(assunto ? { assunto } : {}),
        ...(situacaoPt ? { situacaoPt } : {}),
        ...(fala ? { fala } : {}),
        ...(abertura ? { abertura } : {}),
        ...(expressoesEsperadas?.length ? { expressoesEsperadas } : {}),
        ...(expressoesAlvo?.length ? { expressoesAlvo } : {}),
        ...(minimoTurnos !== undefined ? { minimoTurnos } : {}),
      }
    }
  }
  let reencontro: TarefaTurno['reencontro']
  if (isObj(raw.reencontro)) {
    const tarefaId = str(raw.reencontro.tarefaId, 80)
    const npc = str(raw.reencontro.npc, 40)
    if (tarefaId && npc && /^[a-z0-9][a-z0-9:_-]{0,79}$/i.test(tarefaId) && /^[a-z0-9_-]{1,40}$/i.test(npc)) {
      const situacao = str(raw.reencontro.situacao, 240)
      const expressao = str(raw.reencontro.expressao, 80)
      const fala = lerFala(raw.reencontro.fala) ?? undefined
      reencontro = {
        tarefaId,
        npc,
        ...(situacao ? { situacao } : {}),
        ...(expressao ? { expressao } : {}),
        ...(fala ? { fala } : {}),
      }
    }
  }
  return {
    id,
    fase,
    ...(subetapa ? { subetapa } : {}),
    ...(papel ? { papel } : {}),
    ...(rota ? { rota } : {}),
    ...(etapaFazer ? { etapaFazer } : {}),
    ...(fechamentoEtapa ? { fechamentoEtapa } : {}),
    ...(raw.apontou === true ? { apontou: true } : {}),
    ...(raw.encerrarFechamento === true ? { encerrarFechamento: true } : {}),
    ...(objetivo ? { objetivo } : {}),
    ...(expressoes?.length ? { expressoes } : {}),
    ...(variacao ? { variacao } : {}),
    ...(conversaPosProblema ? { conversaPosProblema } : {}),
    ...(reencontro ? { reencontro } : {}),
  }
}

// ── Validador de instâncias de tarefa (usado por scripts/validar-entrega.mjs e testes) ──

const CLITICOS_POR_LANG: Record<string, ReadonlySet<string>> = {
  fr: new Set(['c', 'd', 'j', 'l', 'm', 'n', 'qu', 's', 't']),
  it: new Set(['c', 'd', 'l', 'm', 'n', 's', 't', 'un']),
}

const normPecasLista = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9ß]+/u).filter(Boolean)

function indiceListaAlvo(alvos: ListaAlvo): Set<string> {
  const out = new Set<string>()
  for (const p of alvos.palavras) {
    for (const forma of [p.l, p.a, ...(p.alt ?? []), ...(p.f ?? [])]) {
      if (!forma) continue
      for (const w of normPecasLista(forma)) out.add(w)
    }
  }
  return out
}

function tokensLocaisDaInstancia(
  inst: InstanciaTarefa,
  rpg?: RpgCatalog,
  curriculo?: { itens: readonly ItemCurriculo[] } | null,
): Set<string> {
  const out = new Set<string>()
  const adicionar = (texto: string) => {
    for (const w of normPecasLista(texto)) {
      out.add(w)
      // Plurais regulares simples para objetos locais do pedido/prêmio (ex.: croissant → croissants, brezel → brezeln)
      out.add(`${w}s`)
      out.add(`${w}n`)
      out.add(`${w}en`)
    }
  }
  for (const l of inst.pedido?.linhas ?? []) {
    adicionar(l.item)
    const it = rpg?.items.find(x => x.id === l.item)
    if (it?.name) adicionar(it.name)
  }
  for (const p of Object.values(inst.premios)) {
    if (!p?.item) continue
    adicionar(p.item)
    const it = rpg?.items.find(x => x.id === p.item)
    if (it?.name) adicionar(it.name)
  }
  for (const w of inst.vocabLocal ?? []) adicionar(w)
  // Chunks fixos e formas dos objetivos can-do explicitamente declarados em `inst.can` no currículo da cidade (ex.: "Das stimmt nicht").
  if (curriculo && inst.can.length) {
    const canSet = new Set(inst.can)
    for (const item of curriculo.itens) {
      if (item.obsoleto || !canSet.has(item.id)) continue
      for (const forma of item.formas ?? []) {
        for (const w of normPecasLista(forma)) out.add(w)
      }
    }
  }
  return out
}

export interface ContextoValidacaoTarefa {
  city: CityContent
  fichas?: Record<string, Ficha>
  curriculo?: { itens: readonly ItemCurriculo[] } | null
  listaAlvo?: ListaAlvo | null
  rpg?: RpgCatalog
}

/**
 * Valida uma instância de tarefa comunicativa de qualquer cidade.
 * Devolve lista de erros (vazia = válida). Falha em: sem 3 rotas, sem reencontro,
 * expressões fora da lista-alvo, menos de 6 ou mais de 10 expressões, NPC/item/currículo inválido.
 */
export function validarInstanciaTarefa(raw: unknown, ctx: ContextoValidacaoTarefa): string[] {
  const erros: string[] = []
  const er = (m: string) => erros.push(m)
  const inst = normalizarInstanciaTarefa(raw, { cidade: ctx.city.id, lang: ctx.city.lang })
  if (!inst) return ['instância de tarefa inválida ou sem id']

  const rawObj = isObj(raw) ? raw : {}
  const rawNivel = str(rawObj.nivel, 10).toUpperCase()
  if (rawNivel && !(LEVELS as readonly string[]).includes(rawNivel)) er(`nível inválido: ${rawNivel}`)
  if (!inst.objetivoObservavel) er('objetivoObservavel ausente')
  if (!inst.gancho.situacao) er('gancho.situacao ausente')
  if (!inst.gancho.fala.orig) er('gancho.fala.orig ausente')

  // NPCs válidos na cidade (fichas ou npcs da cidade)
  const npcsCidade = new Set(ctx.city.npcs.map(n => n.id))
  const temNpc = (id: string) => Boolean(id && (ctx.fichas?.[id] || npcsCidade.has(id)))
  if (!temNpc(inst.ganchoNpc)) er(`ganchoNpc inválido ou ausente: ${inst.ganchoNpc || '(vazio)'}`)
  if (!temNpc(inst.mentorNpc)) er(`mentorNpc inválido ou ausente: ${inst.mentorNpc || '(vazio)'}`)
  if (!temNpc(inst.obstaculoNpc)) er(`obstaculoNpc inválido ou ausente: ${inst.obstaculoNpc || '(vazio)'}`)

  // Expressões ensinadas pelo mentor: 6–10 e cobrindo as 3 rotas
  if (inst.expressoes.length < 6 || inst.expressoes.length > 10) {
    er(`mentor deve ensinar 6–10 expressões (tem ${inst.expressoes.length})`)
  }
  for (const papel of ROTAS_TAREFA) {
    if (!inst.expressoes.some(e => e.papel === papel)) er(`falta expressão do mentor para rota ${papel}`)
  }

  // 3 rotas obrigatórias: completa, curta e mínima (com apontar)
  for (const rid of ROTAS_TAREFA) {
    const rota = inst.rotas[rid]
    if (!rota || !rota.fala.orig) {
      er(`rota obrigatória ausente: ${rid}`)
      continue
    }
    if (!rota.fala.pt) er(`rota ${rid} sem tradução pt`)
    if (!rota.fechamento.nativo.orig || !rota.fechamento.tambem.orig) {
      er(`rota ${rid} sem fechamento completo (nativo / também)`)
    } else if (rota.fechamento.nativo.orig === rota.fechamento.tambem.orig) {
      er(`rota ${rid}: fechamento nativo e também são idênticos`)
    }
  }
  if (inst.rotas.minima && !inst.rotas.minima.apontar) {
    er('rota mínima deve declarar apontar: true')
  }

  // Prêmios por qualidade (3 níveis distintos)
  for (const q of QUALIDADES_TAREFA) {
    const p = inst.premios[q]
    if (!p || !p.texto) er(`prêmio ausente para qualidade ${q}`)
    if (p?.item && ctx.rpg && !ctx.rpg.items.some(i => i.id === p.item)) {
      er(`item de prêmio inexistente no catálogo RPG: ${p.item}`)
    }
    if (p?.comenta && !temNpc(p.comenta)) {
      er(`prêmio ${q} comenta com NPC inválido: ${p.comenta}`)
    }
  }
  if (QUALIDADES_TAREFA.every(q => Boolean(inst.premios[q]))) {
    const ass = QUALIDADES_TAREFA.map(q => {
      const p = inst.premios[q]!
      return `${p.item ?? ''}|${p.trocoCentavos ?? ''}|${p.xp ?? ''}|${p.comenta ?? ''}|${p.reward ? JSON.stringify(p.reward) : ''}`
    })
    if (new Set(ass).size < 2) er('prêmios por qualidade não diferenciam a rota')
  }

  // Pedido / matemática do troco (quando presente)
  if (inst.pedido) {
    const soma = inst.pedido.linhas.reduce((s, l) => s + l.qtd * l.precoCentavos, 0)
    if (soma !== inst.pedido.totalCentavos) er(`total do pedido ${soma} ≠ ${inst.pedido.totalCentavos}`)
    if (inst.pedido.pagoCentavos - soma !== inst.pedido.trocoCertoCentavos) er('troco certo não fecha a conta')
    if (typeof inst.pedido.trocoErradoCentavos === 'number' && inst.pedido.trocoErradoCentavos >= inst.pedido.trocoCertoCentavos) {
      er('troco errado deve ser menor que o troco certo')
    }
  }

  // Reencontro obrigatório (Fase 5)
  if (!inst.reencontro.length) {
    er('reencontro ausente (Fase 5 obrigatória)')
  } else {
    const npcsRe = new Set<string>()
    for (const r of inst.reencontro) {
      if (!temNpc(r.npc)) er(`reencontro com NPC inválido: ${r.npc}`)
      if (npcsRe.has(r.npc)) er(`reencontro repete NPC: ${r.npc}`)
      npcsRe.add(r.npc)
      if (!r.situacao) er(`reencontro ${r.npc} sem situacao`)
      if (!r.fala.orig) er(`reencontro ${r.npc} sem fala`)
    }
  }

  // Currículo (quando a cidade tem currículo)
  if (ctx.curriculo) {
    const ids = new Set(ctx.curriculo.itens.map(i => i.id))
    if (!inst.can.length) er('can ausente (norte pedagógico obrigatório)')
    for (const cid of inst.can) {
      if (!ids.has(cid)) er(`can inexistente no currículo: ${cid}`)
    }
    for (const e of inst.expressoes) {
      for (const iid of e.itens) {
        if (!ids.has(iid)) er(`item de currículo inexistente em expressão (${e.papel}): ${iid}`)
        else if (!acharItens(inst.lang, ctx.curriculo.itens, e.fala.orig).includes(iid)) {
          er(`expressão "${e.fala.orig}" não casa o item ${iid}`)
        }
      }
    }
    for (const r of inst.reencontro) {
      if (r.expressao) {
        if (!ids.has(r.expressao)) er(`item de reencontro inexistente no currículo: ${r.expressao}`)
        else if (!acharItens(inst.lang, ctx.curriculo.itens, r.fala.orig).includes(r.expressao)) {
          er(`reencontro de ${r.npc} ("${r.fala.orig}") não devolve ${r.expressao}`)
        }
      }
    }
  }

  // Lista-alvo do idioma/nível (só para idiomas de alfabeto latino com lista-alvo carregada)
  if (ctx.listaAlvo) {
    const idx = indiceListaAlvo(ctx.listaAlvo)
    const cliticos = CLITICOS_POR_LANG[inst.lang] ?? new Set<string>()
    const locais = tokensLocaisDaInstancia(inst, ctx.rpg, ctx.curriculo)
    const checarFrase = (onde: string, frase: string) => {
      const fora = normPecasLista(frase).filter(w => !/^\d+$/.test(w) && !idx.has(w) && !cliticos.has(w) && !locais.has(w))
      if (fora.length) er(`${onde} fora da lista-alvo (${inst.lang}-${inst.nivel.toLowerCase()}): ${fora.join(', ')}`)
    }
    for (const e of inst.expressoes) checarFrase(`expressao:${e.papel}`, e.fala.orig)
    for (const rid of ROTAS_TAREFA) {
      const rota = inst.rotas[rid]
      if (!rota) continue
      checarFrase(`rota:${rid}`, rota.fala.orig)
      checarFrase(`rota:${rid}.nativo`, rota.fechamento.nativo.orig)
      checarFrase(`rota:${rid}.tambem`, rota.fechamento.tambem.orig)
    }
    for (const alt of inst.alternativasValidas) checarFrase('alternativa', alt.orig)
    for (const r of inst.reencontro) checarFrase(`reencontro:${r.npc}`, r.fala.orig)
    if (inst.variacao) {
      for (const resp of inst.variacao.respostasValidas) checarFrase('variacao.resposta', resp.orig)
      for (const esc of inst.variacao.escolhasGuiadas ?? []) checarFrase('variacao.escolha', esc.orig)
    }
    if (inst.conversaPosProblema) {
      for (const esc of inst.conversaPosProblema.escolhasGuiadas ?? []) checarFrase('conversaPosProblema.escolha', esc.orig)
    }
  }

  // Extensões opcionais (T-20): usa exatamente o mesmo validador compartilhado de `tarefa.ts` (sem duplicar regras divergentes).
  const idsCurriculo = ctx.curriculo ? new Set(ctx.curriculo.itens.filter(i => !i.obsoleto).map(i => i.id)) : null
  const rawVariacao = rawObj.variacao !== undefined
    ? rawObj.variacao
    : (isObj(rawObj.fazer) ? rawObj.fazer.variacao : undefined)
  const rawPosProblema = rawObj.conversaPosProblema !== undefined ? rawObj.conversaPosProblema : rawObj.posProblema
  for (const erro of validarExtensoesTarefa({
    variacao: rawVariacao,
    conversaPosProblema: rawPosProblema,
    aparte: rawObj.aparte,
  }, { idsCurriculo, aceitarAliasesUi: true })) {
    er(erro)
  }

  return erros
}
