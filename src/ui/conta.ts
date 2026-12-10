// A conta no aparelho (07/12): espelho da partida, save completo, fila de envio e livro local do aprendizado.
// Tudo que o jogador faz com o idioma (turno, cena, prática do Caderno, revisão) e o save completo do jogo
// (memória + preferências) entram aqui primeiro, aparecem na tela na hora e sincronizam nos dois sentidos com a
// conta quando houver rede: ao abrir, em intervalo fixo, ao voltar para a aba/app, ao voltar a conexão e ao sair.
// Não depende de abrir morador nenhum. O estado dito ao jogador é o estado real:
// "salvo neste aparelho" (ainda sem conta) · "aguardando sincronização" (há pendência) · "sincronizado".
import { juntarEpisodios, langDe, normalizarLivro, registrarNoLivro, resumoPeriodo, tentativaDe, type Amostras, type DetalheItem, type Episodio, type Habilidade, type Livro, type Marco, type NomeMarco, type ResumoPeriodo } from '../core/conversa/livro.ts'
import {
  atualizarDesfechoAjuda as atualizarDesfechoAjudaCore,
  estatisticasAjudas as calcularEstatisticasAjudas,
  juntarMemoriasAjudas,
  memoriaAjudasVazia,
  normalizarMemoriaAjudas,
  registrarEventosAjuda,
  registrarTurnosElegiveis as registrarTurnosElegiveisCore,
  type ClasseEventoAjuda,
  type DesfechoAjuda,
  type EstatisticasAjudas,
  type EventoAjuda,
  type FiltroAjudas,
  type MemoriaAjudas,
  type TurnoElegivel,
} from '../core/conversa/memoria-ajudas.ts'
import { registrar as registrarNoMotor } from '../core/conversa/motor.ts'
import type { ErroRegistrado, Evidencia } from '../core/conversa/tipos.ts'
import { juntarPartidas, normalizarPartida, type Partida } from '../core/conversa/turno.ts'
import { discoveryRewardFlags, restoreDiscoveries, type DiscoveryDef } from '../core/descobertas.ts'
import { orderRewardFlags, restoreOrders, type OrderDef } from '../core/encomendas.ts'
import type { Game } from '../core/game.ts'
import { emptyLangProfile, sanitizeTheoFlags, type SavedState } from '../core/pedagogia.ts'
import { expandClueAliases } from '../core/storylets.ts'
import { agoraJogo, ESCALA_TEMPO } from '../core/tempo.ts'
import { LEVELS } from '../core/types.ts'
import { mergeVocab, normalizeVocabStore, vocabToLex, type VocabStore } from '../core/vocab.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { ehChaveDadoLocal, gravarDadoLocal, type PonteDadosLocais } from './dados-locais.ts'

const CHAVE_PARTIDA = 'jogo-idiomas:conversa' as const
const CHAVE_FILA = 'jogo-idiomas:fila' as const
const CHAVE_CONTA = 'jogo-idiomas:conta' as const
const CHAVE_AJUDAS = 'jogo-idiomas:ajudas' as const
const CHAVE_FILA_AJUDAS = 'jogo-idiomas:fila-ajudas' as const
/** Teto das filas locais (tentativas e ajudas). */
const TETO_FILA = 4000
const chaveLivro = (lang: string) => `jogo-idiomas:livro:${lang}`
/** Tempo máximo de espera do servidor (#657): sem internet, a conta segue no aparelho sem travar. */
export const TIMEOUT_CONTA_MS = 5000
/** Debounce curto para agrupar alterações frequentes de save antes de subir `PUT /conta/save`. */
export const DEBOUNCE_SAVE_MS = 2500
/** Intervalo periódico padrão para baixar novidades de outros aparelhos enquanto visível e online. */
export const INTERVALO_PULL_PADRAO_MS = 60_000
/**
 * Teto de cada pedido em fatias, em bytes. Evidências, relações e vocabulário vão em fatias menores que 64 KB.
 */
const TETO_PEDIDO = 44_000
/** Margem segura abaixo do teto de 64 KB imposto pelo navegador em `fetch(..., { keepalive: true })`. */
const TETO_KEEPALIVE = 56_000

const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
const inteiroNaoNegativo = (x: unknown): number | null =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : null
const uniao = (a: readonly string[] = [], b: readonly string[] = []): string[] => [...new Set([...a, ...b])]

/** Parte uma lista em fatias que cabem no teto (um item maior que o teto vai sozinho). */
function fatiar<T>(itens: readonly T[], teto = TETO_PEDIDO): T[][] {
  const out: T[][] = []
  let atual: T[] = [], peso = 0
  for (const it of itens) {
    const b = bytes(it) + 1
    if (atual.length && peso + b > teto) { out.push(atual); atual = []; peso = 0 }
    atual.push(it); peso += b
  }
  if (atual.length) out.push(atual)
  return out
}

export { normalizarSaveConta, type SaveConta, type PreferenciasConta } from '../core/save-conta.ts'
import { instanteDaEdicao, normalizarSaveConta, mesclarSaveConta as mesclarNucleo, type SaveConta } from '../core/save-conta.ts'

export interface InfoSaveConta {
  /** `true` quando o save recebido da conta traz diferenças em relação ao estado local. */
  mudou: boolean
  /** Nome do aparelho de origem que gerou o save, quando informado pela conta. */
  origem?: string
}

/** Diz se um `SaveConta` está virgem (sem progresso nem preferências gravadas). */
export function ehSaveVazio(s: SaveConta): boolean {
  const m = s.memoria
  if (
    m.visitas > 0
    || m.lenaAmiga
    || m.hero !== undefined
    || m.level !== undefined
    || Object.keys(m.lex).length > 0
    || Object.keys(m.profile).length > 0
    || Object.keys(m.vocab.entries).length > 0
    || m.interesses.length > 0
    || Object.keys(m.progresso).length > 0
    || (m.world && Object.keys(m.world).length > 0)
    || (m.diary && m.diary.entries.length > 0)
    || (m.orders && Object.keys(m.orders).length > 0)
    || (m.discoveries && Object.keys(m.discoveries).length > 0)
    || (m.interiors && Object.keys(m.interiors).length > 0)
    || m.posicao !== undefined
    || m.relogio !== undefined
    || (m.ultimaSessao !== undefined && m.ultimaSessao > 0)
  ) return false
  const p = s.preferencias
  return p.camadas === undefined
    && p.estiloAndar === undefined
    && p.conversaContinua === undefined
    && (!p.carimbosVistos || Object.keys(p.carimbosVistos).length === 0)
}

export function mesclarSaveConta(local: SaveConta | null | undefined, remoto: SaveConta): SaveConta {
  if (!local || ehSaveVazio(local)) return mesclarNucleo(null, remoto)
  if (ehSaveVazio(remoto)) return structuredClone(local)
  return mesclarNucleo(local, remoto)
}

/** Aplica o snapshot já mesclado somente em ponto seguro. Não muda condições,
 * dinheiro ou recompensas de uma escolha/atividade que o jogador ainda está resolvendo. */
export function aplicarSaveNoJogo(
  g: Game,
  mem: SavedState,
  opts: { emConversa?: boolean; orders?: readonly OrderDef[]; discoveries?: readonly DiscoveryDef[] } = {},
): { adiado: boolean } {
  const s = g.state
  if (opts.emConversa || s.phase === 'dialogo' || s.node !== null || s.phase === 'regata') return { adiado: true }
  const cityKey = g.city.id.trim().toLowerCase()
  const lang = g.city.lang.trim().toLowerCase()
  s.vocab = mergeVocab(s.vocab, normalizeVocabStore(mem.vocab))
  s.lex = vocabToLex(s.vocab, lang)
  s.profile = structuredClone(mem.profile)
  s.profile[lang] ??= emptyLangProfile()
  if (mem.hero) s.hero = { ...structuredClone(mem.hero), city: g.city.id }
  if (mem.orders) s.orders = opts.orders ? restoreOrders(mem.orders, opts.orders) : structuredClone(mem.orders)
  if (mem.discoveries) s.discoveries = opts.discoveries ? restoreDiscoveries(mem.discoveries, opts.discoveries) : structuredClone(mem.discoveries)
  if (mem.diary) s.diary = structuredClone(mem.diary)

  const prog = mem.progresso[cityKey]
  const worldCity = mem.world?.[cityKey]
  const novasFlags = new Set(sanitizeTheoFlags([...(prog?.flags ?? []), ...(worldCity?.flags ?? [])]))
  for (const [otherId, p] of Object.entries(mem.progresso)) {
    if (otherId !== cityKey) for (const f of p.flags) if (f.startsWith('pista:')) novasFlags.add(f)
  }
  for (const [otherId, w] of Object.entries(mem.world ?? {})) {
    if (otherId !== cityKey) for (const f of w.flags) if (f.startsWith('pista:')) novasFlags.add(f)
  }
  for (const e of s.diary.entries) if ((e.city === g.city.id || e.targetCity === g.city.id) && e.id.startsWith('pista:')) novasFlags.add(e.id)
  if (opts.orders) for (const f of orderRewardFlags(opts.orders, s.orders, g.city.id)) novasFlags.add(f)
  if (opts.discoveries) for (const f of discoveryRewardFlags(opts.discoveries, s.discoveries, g.city.id)) novasFlags.add(f)
  for (const f of novasFlags) if (!s.flags.includes(f)) s.flags.push(f)
  expandClueAliases(g.city, s.flags)
  if (prog?.boat === 'devolvido' || s.flags.includes('devolvido')) s.boat = 'devolvido'
  if (prog) {
    s.evidence = structuredClone(prog.evidence)
    for (const [cid, termos] of Object.entries(prog.savedByChallenge)) s.savedByChallenge[cid] = uniao(s.savedByChallenge[cid], termos)
  }
  for (const mapa of [prog?.challengeAssists, worldCity?.challengeAssists]) {
    for (const [cid, assist] of Object.entries(mapa ?? {}))
      s.challengeAssists[cid] = [...new Set([...(s.challengeAssists[cid] ?? []), ...assist])]
  }
  if (worldCity) {
    s.completedStorylets = uniao(s.completedStorylets, worldCity.completedStorylets)
    s.attemptedNodes = uniao(s.attemptedNodes, worldCity.attemptedNodes)
    s.npcMemory = { ...s.npcMemory, ...structuredClone(worldCity.npcMemory) }
  }
  const intCidade = mem.interiors?.[cityKey]
  if (intCidade) s.interiorHistory = {
    visited: uniao(s.interiorHistory.visited, intCidade.visited),
    inspected: uniao(s.interiorHistory.inspected, intCidade.inspected),
  }
  if (mem.level && LEVELS.includes(mem.level)) s.level = mem.level
  if (typeof mem.relogio === 'number' && Number.isFinite(mem.relogio) && mem.relogio > 0 && mem.relogio !== agoraJogo(s)) {
    s.jogoBase = mem.relogio - Math.round(s.t * 1000 * ESCALA_TEMPO)
  }
  return { adiado: false }
}

function canonico(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`
  const o = v as Record<string, unknown>
  const chaves = Object.keys(o).filter(k => o[k] !== undefined).sort()
  return `{${chaves.map(k => `${JSON.stringify(k)}:${canonico(o[k])}`).join(',')}}`
}

function hashCurto(s: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}:${s.length}`
}

function assinaturaSaveConteudo(s: SaveConta): string {
  const { vocab: _v, lex: _l, ultimaSessao: _u, ...resto } = s.memoria
  return hashCurto(canonico({ m: resto, p: s.preferencias }))
}

function assinaturaSaveCompleta(s: SaveConta): string {
  const { ultimaSessao: _u, ...resto } = s.memoria
  return hashCurto(canonico({ m: resto, p: s.preferencias }))
}

export type EstadoSinc = 'aparelho' | 'aguardando' | 'sincronizado'
export const ESTADO_ROTULO: Record<EstadoSinc, string> = { aparelho: 'salvo neste aparelho', aguardando: 'aguardando sincronização', sincronizado: 'sincronizado' }

export type MotivoFalhaConta = 'sessao' | 'rede' | 'servidor'
export interface FalhaConta {
  motivo: MotivoFalhaConta
  detalhe: string
}

/** Detecta redirect HTTP ou resposta opaca (`redirect: 'manual'`, ex.: Cloudflare Access / login no Safari móvel). */
export function ehRedirectResposta(r: { type?: string; status?: number } | null | undefined): boolean {
  if (!r) return false
  return r.type === 'opaqueredirect' || (typeof r.status === 'number' && r.status >= 300 && r.status < 400)
}

/** Classifica falhas HTTP/redirect sem confundir sessão expirada, erro de servidor e falta de rede. */
export function classificarFalhaHttp(r: { type?: string; status?: number; ok?: boolean } | null | undefined): FalhaConta {
  if (!r) return { motivo: 'rede', detalhe: 'erro-transporte' }
  if (ehRedirectResposta(r)) {
    return { motivo: 'sessao', detalhe: r.type === 'opaqueredirect' ? 'redirect-sessao' : `http-${r.status}` }
  }
  const status = typeof r.status === 'number' ? r.status : 0
  if (status === 401 || status === 403 || status === 409) {
    return { motivo: 'sessao', detalhe: `http-${status}` }
  }
  if (status === 429 || status >= 500 || status === 400 || status === 404 || (status >= 400 && status < 500)) {
    return { motivo: 'servidor', detalhe: `http-${status}` }
  }
  return { motivo: 'rede', detalhe: status ? `http-${status}` : 'resposta-invalida' }
}

export interface PainelConta {
  resumo: Record<7 | 30, ResumoPeriodo>
  hab: Record<Habilidade, Amostras>
  tentativas: number
  /** De onde vêm os números: da conta (todos os aparelhos) ou só deste aparelho. */
  origem: 'conta' | 'aparelho'
  em: number
}

export interface DepsConta {
  vocabLocal(): VocabStore
  aoVocabDaConta(v: VocabStore): void
  /** Captura o save completo deste aparelho (memória + preferências). Opcional para chamadores legados. */
  saveLocal?(): SaveConta
  /** Chamado quando um save mesclado chega da conta (pull periódico, foco, abertura ou retorno do push). */
  aoSaveDaConta?(save: SaveConta, info: InfoSaveConta): void
  /** Intervalo de pull periódico (ms) enquanto visível e online; 0 desliga. Padrão `60_000` ms. */
  intervaloPullMs?: number
  /** Debounce (ms) do `saveMudou()` antes de subir `PUT /conta/save`. Padrão `2500` ms. */
  debounceSaveMs?: number
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'>
  fetch?: typeof fetch
  /** Base da API (padrão: a do ambiente, `/jogo/api` na web; o app Apple pode injetar outra). */
  apiBase?: string
  /** Espera máxima de cada chamada ao servidor; estourou, segue local. Padrão `TIMEOUT_CONTA_MS`. */
  timeoutMs?: number
  /** Diz se o aparelho está sem rede (padrão: `navigator.onLine === false`, só com o fetch do navegador). */
  semRede?(): boolean
  /** Ponte de espelho nativo (teste); padrão: a do WKWebView, se houver. */
  ponteDados?: PonteDadosLocais | null
  agora?: () => number
  aparelho?: string
  /** Algo mudou (registro, sincronia): a tela aberta se redesenha. */
  aoMudar?: () => void
}

interface MetaConta {
  id: string
  sincronizadoEm: number
  legadoEnviado: boolean
  partidaSuja: boolean
  vocab: string
  aparelhos: number
  ultimoAparelho: string | null
  identidadeAtiva: boolean
  saveAssinatura: string
  saveSujo: boolean
  saveAtualizadoEm: number
  saveEditadoEm: number
}

interface RespostaConta {
  conta?: string
  aparelhos?: number
  aparelhosLista?: { nome: string; visto: number }[]
  ultimoAparelho?: string | null
  identidadeAtiva?: boolean
  atualizadoEm?: number
  save?: unknown
  partida?: unknown
  vocab?: unknown
  ajudas?: unknown
}

export type Conta = ReturnType<typeof criarConta>

interface LoteAjudas {
  eventos: EventoAjuda[]
  turnosElegiveis: TurnoElegivel[]
}
const loteAjudasVazio = (): LoteAjudas => ({ eventos: [], turnosElegiveis: [] })
function lerLoteAjudasLocal(raw: unknown): LoteAjudas {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return loteAjudasVazio()
  const o = raw as Record<string, unknown>
  const tmp = normalizarMemoriaAjudas({ v: 1, eventos: o.eventos, turnosElegiveis: o.turnosElegiveis, vistos: [] })
  return { eventos: tmp.eventos, turnosElegiveis: tmp.turnosElegiveis }
}

/** Junta o detalhe da conta com o do aparelho (que pode ter tentativas ainda na fila). */
export function juntarDetalhe(conta: DetalheItem | null, local: DetalheItem | null): DetalheItem | null {
  if (!conta || !local) return conta ?? local
  const marcos: DetalheItem['marcos'] = { ...local.marcos }
  for (const [nome, m] of Object.entries(conta.marcos) as [NomeMarco, Marco][]) {
    const l = marcos[nome]
    if (!l || (nome === 'lembrou7' ? (m.dias ?? 0) >= (l.dias ?? 0) : m.t <= l.t)) marcos[nome] = m
  }
  const ids = new Set(conta.exemplos.map(e => e.ev))
  const exemplos = [...conta.exemplos, ...local.exemplos.filter(e => !ids.has(e.ev))].sort((a, b) => a.t - b.t)
  return { u: Math.max(conta.u, local.u), marcos, exemplos }
}

export function criarConta(d: DepsConta) {
  // Em modo privado/sem armazenamento o jogo segue jogável nesta sessão.
  const st = d.armazenamento ?? (() => {
    try { return localStorage } catch { return { getItem: () => null, setItem: () => {} } }
  })()
  const API = (d.apiBase ?? lerAmbienteApp().apiBase).replace(/\/+$/, '')
  const timeoutMs = d.timeoutMs ?? TIMEOUT_CONTA_MS
  const intervaloPullMs = d.intervaloPullMs ?? INTERVALO_PULL_PADRAO_MS
  const debounceSaveMs = d.debounceSaveMs ?? DEBOUNCE_SAVE_MS
  const nomeAparelho = (d.aparelho ?? 'aparelho').trim().slice(0, 40) || 'aparelho'
  // Short-circuit offline só com o fetch do navegador: testes que injetam `d.fetch` seguem como antes.
  const semRede = d.semRede ?? (() => !d.fetch && typeof navigator !== 'undefined' && navigator.onLine === false)
  const fetchBase = d.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  // O prazo cobre o JSON inteiro, não só a chegada dos headers.
  const receber = async (url: string, init: RequestInit) => {
    const r = await fetchBase(url, init)
    const ehRedirect = ehRedirectResposta(r)
    const dados = !ehRedirect && typeof r.json === 'function' ? await r.json().catch(() => null) : null
    return { status: r.status, ok: Boolean(r.ok && !ehRedirect), type: r.type, json: async () => dados }
  }
  const f = (url: string, init: RequestInit) => {
    if (semRede()) return Promise.reject(new Error('sem rede'))
    if (!(timeoutMs > 0) || typeof AbortController === 'undefined') return receber(url, init)
    const ctl = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let estourou = false
    const limite = new Promise<never>((_, rej) => { timer = setTimeout(() => { estourou = true; ctl.abort(); rej(new Error('tempo esgotado')) }, timeoutMs) })
    return Promise.race([
      receber(url, { ...init, signal: ctl.signal }).catch(err => {
        if (estourou) throw new Error('tempo esgotado')
        throw err
      }),
      limite,
    ]).finally(() => clearTimeout(timer))
  }
  const agora = d.agora ?? Date.now
  const ponte = d.ponteDados
  const ler = <T>(k: string, padrao: T): T => { try { const s = st.getItem(k); return s ? JSON.parse(s) as T : padrao } catch { return padrao } }
  const gravar = (k: string, v: unknown) => {
    if (!ehChaveDadoLocal(k)) return false
    const raw = JSON.stringify(v)
    return ponte === undefined ? gravarDadoLocal(st, k, raw) : gravarDadoLocal(st, k, raw, ponte)
  }

  let partida: Partida = normalizarPartida(ler<unknown>(CHAVE_PARTIDA, null))
  let fila: Evidencia[] = ler<Evidencia[]>(CHAVE_FILA, [])
  let ajudas: MemoriaAjudas = normalizarMemoriaAjudas(ler<unknown>(CHAVE_AJUDAS, null))
  let filaAjudas: LoteAjudas = lerLoteAjudasLocal(ler<unknown>(CHAVE_FILA_AJUDAS, null))
  const metaSalva = ler<Partial<MetaConta>>(CHAVE_CONTA, {})
  const meta: MetaConta = {
    id: typeof metaSalva.id === 'string' ? metaSalva.id : '',
    sincronizadoEm: inteiroNaoNegativo(metaSalva.sincronizadoEm) ?? 0,
    legadoEnviado: Boolean(metaSalva.legadoEnviado),
    partidaSuja: Boolean(metaSalva.partidaSuja),
    vocab: typeof metaSalva.vocab === 'string' ? metaSalva.vocab : '',
    aparelhos: inteiroNaoNegativo(metaSalva.aparelhos) ?? 0,
    ultimoAparelho: typeof metaSalva.ultimoAparelho === 'string' ? metaSalva.ultimoAparelho : null,
    identidadeAtiva: Boolean(metaSalva.identidadeAtiva),
    saveAssinatura: typeof metaSalva.saveAssinatura === 'string' ? metaSalva.saveAssinatura : '',
    saveSujo: Boolean(metaSalva.saveSujo),
    saveAtualizadoEm: inteiroNaoNegativo(metaSalva.saveAtualizadoEm) ?? 0,
    saveEditadoEm: inteiroNaoNegativo(metaSalva.saveEditadoEm) ?? 0,
  }
  const livros = new Map<string, Livro>()
  const paineis = new Map<string, PainelConta>()
  const detalhes = new Map<string, DetalheItem | null>()
  let vocabSujo = false
  let versaoSaveLocal = 0
  let adotandoSave = false
  let versaoPartida = 0
  let turnosLocaisEmCurso = 0
  let operacao: Promise<boolean> | null = null
  let falhaSinc = false
  let conflitoConta = false
  let saveGrande = false
  let ultimaFalhaReg: FalhaConta | null = null
  const registrarFalha = (motivo: MotivoFalhaConta, detalhe: string) => { ultimaFalhaReg = { motivo, detalhe } }
  const limparFalha = () => { ultimaFalhaReg = null }
  let assinaturaLocalObservada = d.saveLocal ? assinaturaSaveConteudo(normalizarSaveConta(d.saveLocal()) ?? d.saveLocal()) : ''
  // Uma queda entre a gravação da memória e a marca de pendência também é detectada ao reabrir.
  if (meta.saveAssinatura && assinaturaLocalObservada !== meta.saveAssinatura) meta.saveSujo = true
  let relogio: ReturnType<typeof setTimeout> | null = null
  let relogioSave: ReturnType<typeof setTimeout> | null = null
  let limparListeners: (() => void) | null = null

  const livro = (lang: string): Livro => {
    let l = livros.get(lang)
    if (!l) { l = normalizarLivro(ler<unknown>(chaveLivro(lang), null), lang); livros.set(lang, l) }
    return l
  }
  function salvar() {
    if (gravar(CHAVE_PARTIDA, partida)) return
    // Armazenamento cheio: o índice e as relações ficam; a ponta da janela e os turnos guardados saem.
    gravar(CHAVE_PARTIDA, { ...partida, turnos: {}, registro: { ...partida.registro, evidencias: partida.registro.evidencias.slice(-100) } })
  }
  const salvarFila = () => { gravar(CHAVE_FILA, fila) }
  function salvarAjudas() {
    if (gravar(CHAVE_AJUDAS, ajudas)) return
    gravar(CHAVE_AJUDAS, {
      v: 1,
      eventos: ajudas.eventos.slice(-300),
      turnosElegiveis: ajudas.turnosElegiveis.slice(-300),
      vistos: ajudas.vistos.slice(-600),
    })
  }
  const salvarFilaAjudas = () => { gravar(CHAVE_FILA_AJUDAS, filaAjudas) }
  const temFilaAjudas = () => filaAjudas.eventos.length > 0 || filaAjudas.turnosElegiveis.length > 0
  function enfileirarEventoAjuda(ev: EventoAjuda) {
    const copia: EventoAjuda = { ...ev, ...(ev.itens ? { itens: [...ev.itens] } : {}) }
    const idx = filaAjudas.eventos.findIndex(e => e.id === ev.id)
    if (idx >= 0) filaAjudas.eventos[idx] = copia
    else filaAjudas.eventos.push(copia)
    if (filaAjudas.eventos.length > TETO_FILA) filaAjudas.eventos = filaAjudas.eventos.slice(-TETO_FILA)
  }
  const mudou = () => d.aoMudar?.()

  function atualizarMetaResposta(b: RespostaConta) {
    if (typeof b.conta === 'string' && b.conta) meta.id = b.conta
    const ap = inteiroNaoNegativo(b.aparelhos)
    if (ap !== null) meta.aparelhos = ap
    if (b.ultimoAparelho === null || typeof b.ultimoAparelho === 'string') meta.ultimoAparelho = b.ultimoAparelho
    if (typeof b.identidadeAtiva === 'boolean') meta.identidadeAtiva = b.identidadeAtiva
    const at = inteiroNaoNegativo(b.atualizadoEm)
    if (at !== null && at > meta.saveAtualizadoEm) meta.saveAtualizadoEm = at
  }

  function aplicar(evs: readonly Evidencia[], o: { motor: boolean; fila: boolean }) {
    if (!evs.length) return
    if (o.motor) registrarNoMotor(partida.registro, evs)
    for (const lang of new Set(evs.map(langDe))) { registrarNoLivro(livro(lang), evs); gravar(chaveLivro(lang), livro(lang)) }
    for (const e of evs) detalhes.delete(`${langDe(e)}|${e.item}`)
    if (o.fila) {
      fila.push(...evs)
      // Não descartar tentativas ainda não confirmadas pela conta só porque ficou muito tempo offline.
      salvarFila()
      agendar()
    }
    salvar()
    mudou()
  }

  const tirarDaFila = (tentativas: Iterable<string>) => { const fora = new Set(tentativas); fila = fila.filter(e => !fora.has(tentativaDe(e))); salvarFila() }
  /** Primeiras tentativas da fila, inteiras (uma tentativa nunca viaja pela metade), até o teto do pedido. */
  function lote(): Evidencia[] {
    const grupos = new Map<string, Evidencia[]>()
    for (const e of fila) {
      const k = tentativaDe(e)
      const grupo = grupos.get(k) ?? []
      grupo.push(e)
      grupos.set(k, grupo)
    }
    const out: Evidencia[] = []
    let peso = 32 // envelope JSON
    for (const grupo of grupos.values()) {
      const tamanho = bytes(grupo)
      if (out.length && (out.length + grupo.length > 400 || peso + tamanho > TETO_PEDIDO)) break
      if (grupo.length > 400 || peso + tamanho > 256 * 1024) break
      out.push(...grupo)
      peso += tamanho
    }
    return out
  }
  function assinaturaDoVocab(): string {
    return hashCurto(canonico(d.vocabLocal()))
  }
  function saveLocal(): SaveConta | null {
    const s = d.saveLocal ? normalizarSaveConta(d.saveLocal()) : null
    return s && meta.saveEditadoEm ? { ...s, alteradoEm: meta.saveEditadoEm } : s
  }
  /** O vocabulário vai em pedidos separados; não se replica no upload do snapshot. */
  function prepararSaveParaEnvio(s: SaveConta): SaveConta {
    return { ...s, memoria: { ...s.memoria, vocab: { v: s.memoria.vocab.v, entries: {} } } }
  }
  async function pedir(rota: string, corpo?: unknown, metodo = 'POST', extra: RequestInit = {}, descoberta = false) {
    const headers: Record<string, string> = {}
    if (corpo !== undefined) headers['content-type'] = 'application/json'
    if (!descoberta && meta.id) headers['x-jogo-conta'] = meta.id
    try {
      const r = await f(API + rota, {
        method: metodo, credentials: 'same-origin', redirect: 'manual',
        headers, ...(corpo !== undefined ? { body: JSON.stringify(corpo) } : {}), ...extra,
      })
      if (r.status === 409) { conflitoConta = true; falhaSinc = true }
      if (!r.ok) {
        const c = classificarFalhaHttp(r)
        registrarFalha(c.motivo, c.detalhe)
      } else {
        limparFalha()
      }
      return r
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? '')
      const detalhe = semRede() || msg === 'sem rede'
        ? 'sem-rede'
        : msg === 'tempo esgotado'
          ? 'timeout'
          : 'erro-transporte'
      registrarFalha('rede', detalhe)
      return null
    }
  }

  const semEvidencias = (extra: Partial<Partida>): Partida => ({ v: 1, registro: { v: 1, evidencias: [], segundos: {}, dispensadas: [] }, relacoes: {}, conversas: [], turnos: {}, ...extra })
  /**
   * O que este aparelho fez sem rede e a conta ainda não tem, em fatias: relações (memória dos moradores),
   * conversas e, só na primeira ligação depois desta versão, o registro antigo (evidências sem identidade).
   * As evidências novas não passam por aqui: vão pela fila, que a conta aplica uma vez só.
   */
  function fatiasDaPartida(): Partida[] {
    const out: Partida[] = []
    for (const grupo of fatiar(Object.entries(partida.relacoes))) out.push(semEvidencias({ relacoes: Object.fromEntries(grupo) }))
    for (const grupo of fatiar(partida.conversas)) out.push(semEvidencias({ conversas: grupo }))
    const reg = partida.registro
    out.push(semEvidencias({ registro: { v: 1, evidencias: [], segundos: reg.segundos, dispensadas: reg.dispensadas, ...(reg.licaoFoco ? { licaoFoco: reg.licaoFoco } : {}), erros: (reg.erros ?? []).slice(-60) } }))
    if (!meta.legadoEnviado) for (const grupo of fatiar(reg.evidencias.filter(e => !e.tentativa))) out.push(semEvidencias({ registro: { v: 1, evidencias: grupo, segundos: {}, dispensadas: [] } }))
    return out
  }

  function adotarSave(rawSave: unknown, ultimoAparelho?: string | null) {
    const save = normalizarSaveConta(rawSave)
    if (!save) return
    const local = saveLocal()
    // Alteração ocorrida durante o pedido não pode ser substituída por seu próprio ACK antigo.
    const recebido = meta.saveSujo && local ? mesclarNucleo(save, local, true) : save
    const houveMudanca = !local || assinaturaSaveCompleta(recebido) !== assinaturaSaveCompleta(local)
    const origem = save.aparelho ?? ultimoAparelho ?? undefined
    if (!meta.saveSujo) meta.saveEditadoEm = instanteDaEdicao(save)
    adotandoSave = true
    try { d.aoSaveDaConta?.(recebido, { mudou: houveMudanca, ...(origem ? { origem } : {}) }) }
    finally { adotandoSave = false }
    const aplicado = saveLocal()
    if (aplicado) {
      assinaturaLocalObservada = assinaturaSaveConteudo(aplicado)
      if (!meta.saveSujo) meta.saveAssinatura = assinaturaLocalObservada
    }
  }

  const tudoEmDia = () => !falhaSinc && !turnosLocaisEmCurso && !fila.length && !temFilaAjudas() && !vocabSujo &&
    assinaturaDoVocab() === meta.vocab && !meta.partidaSuja && !meta.saveSujo

  function adotar(b: RespostaConta) {
    if (!b.conta || b.conta !== meta.id) return false
    atualizarMetaResposta(b)
    let algo = false
    if (b.partida && !turnosLocaisEmCurso) {
      const espelho = normalizarPartida(b.partida)
      if (meta.partidaSuja) juntarPartidas(espelho, partida)
      // Mantém a referência do motor para um turno local que estiver em andamento.
      Object.assign(partida, espelho)
      registrarNoMotor(partida.registro, fila)
      salvar()
      algo = true
    }
    const vocabRemoto = b.vocab ?? normalizarSaveConta(b.save)?.memoria.vocab
    if (vocabRemoto) {
      const tinhaVocabPendente = vocabSujo || assinaturaDoVocab() !== meta.vocab
      d.aoVocabDaConta(mergeVocab(d.vocabLocal(), normalizeVocabStore(vocabRemoto)))
      // Uma revisão feita enquanto o GET/PUT estava em voo continua pendente.
      if (!tinhaVocabPendente) meta.vocab = assinaturaDoVocab()
      algo = true
    }
    if (b.ajudas) {
      ajudas = normalizarMemoriaAjudas(b.ajudas)
      if (filaAjudas.eventos.length) registrarEventosAjuda(ajudas, filaAjudas.eventos)
      if (filaAjudas.turnosElegiveis.length) registrarTurnosElegiveisCore(ajudas, filaAjudas.turnosElegiveis)
      salvarAjudas()
      algo = true
    }
    if (b.save) { adotarSave(b.save, b.ultimoAparelho); algo = true }
    gravar(CHAVE_CONTA, meta)
    if (algo) { paineis.clear(); detalhes.clear() }
    mudou()
    return true
  }

  /** Manda à conta a fila de tentativas: `rede` se a conexão caiu no meio, `sessao` se a conta pede nova ligação. */
  async function subirFila(): Promise<'ok' | 'rede' | 'sessao'> {
    for (let voltas = 0; fila.length && voltas < 400; voltas++) {
      const enviadas = lote()
      if (!enviadas.length) return 'rede'
      const r = await pedir('/conta/progresso/evidencias', { evidencias: enviadas })
      if (r?.status === 401) return 'sessao'
      if (!r?.ok) return 'rede'
      const ack = await r.json().catch(() => null) as { aceitas?: string[]; repetidas?: string[] } | null
      if (!ack || !Array.isArray(ack.aceitas) || !Array.isArray(ack.repetidas)) { registrarFalha('servidor', 'resposta-invalida'); return 'rede' }
      const enviadasIds = new Set(enviadas.map(tentativaDe))
      const confirmadas = new Set([...ack.aceitas, ...ack.repetidas].filter(id => enviadasIds.has(id)))
      if (!confirmadas.size) { registrarFalha('servidor', 'resposta-invalida'); return 'rede' }
      tirarDaFila(confirmadas)
    }
    return fila.length ? 'rede' : 'ok'
  }
  /** Primeiros itens da fila de ajudas que cabem no teto de um pedido (para sincronia e keepalive). */
  function loteAjudasParaEnvio(): LoteAjudas {
    const teto = TETO_PEDIDO * 0.7
    const eventos: EventoAjuda[] = []
    const turnosElegiveis: TurnoElegivel[] = []
    let peso = 0
    for (const e of filaAjudas.eventos) {
      const b = bytes(e) + 1
      if ((eventos.length || turnosElegiveis.length) && peso + b > teto) break
      eventos.push({ ...e, ...(e.itens ? { itens: [...e.itens] } : {}) }); peso += b
    }
    for (const t of filaAjudas.turnosElegiveis) {
      const b = bytes(t) + 1
      if ((eventos.length || turnosElegiveis.length) && peso + b > teto) break
      turnosElegiveis.push({ ...t }); peso += b
    }
    return { eventos, turnosElegiveis }
  }
  function tirarAjudasDaFila(loteEnviado: LoteAjudas) {
    const enviadosEv = new Map(loteEnviado.eventos.map(e => [e.id, JSON.stringify(e)]))
    const idsTurnos = new Set(loteEnviado.turnosElegiveis.map(t => t.turno))
    filaAjudas = {
      eventos: filaAjudas.eventos.filter(e => {
        const enviadoJson = enviadosEv.get(e.id)
        return enviadoJson === undefined || enviadoJson !== JSON.stringify(e)
      }),
      turnosElegiveis: filaAjudas.turnosElegiveis.filter(t => !idsTurnos.has(t.turno)),
    }
    salvarFilaAjudas()
  }
  /** Manda à conta a fila de ajudas em fatias idempotentes. */
  async function subirFilaAjudas(): Promise<'ok' | 'rede' | 'sessao'> {
    for (let voltas = 0; temFilaAjudas() && voltas < 400; voltas++) {
      const enviado = loteAjudasParaEnvio()
      const r = await pedir('/conta/ajudas', enviado)
      if (r?.status === 401) return 'sessao'
      if (!r?.ok) return 'rede'
      await r.json().catch(() => null)
      tirarAjudasDaFila(enviado)
    }
    return 'ok'
  }
  /** Manda o vocabulário (revisão espaçada), se mudou desde a última vez. `enviou` = houve pedido. */
  async function subirVocab(): Promise<{ ok: boolean; enviou: boolean; sessao?: boolean }> {
    const assinatura = assinaturaDoVocab()
    if (assinatura === meta.vocab && !vocabSujo) return { ok: true, enviou: false }
    const v = structuredClone(d.vocabLocal())
    const fatias = fatiar(Object.entries(v.entries))
    for (const grupo of fatias) {
      const r = await pedir('/conta/vocab', { vocab: { v: v.v, entries: Object.fromEntries(grupo) } }, 'PUT')
      if (r?.status === 401) return { ok: false, enviou: true, sessao: true }
      if (!r?.ok) return { ok: false, enviou: true }
    }
    meta.vocab = assinatura
    vocabSujo = assinaturaDoVocab() !== assinatura
    gravar(CHAVE_CONTA, meta)
    return { ok: true, enviou: fatias.length > 0 }
  }
  /** Sobe o save inteiro do aparelho via `PUT /conta/save` (sem duplicar `vocab`) e adota o save mesclado. */
  async function subirSave(opts: { forcar?: boolean } = {}): Promise<{ ok: boolean; enviou: boolean; sessao?: boolean; resposta?: RespostaConta }> {
    if (!d.saveLocal) return { ok: true, enviou: false }
    const bruto = saveLocal()
    if (!bruto) return { ok: true, enviou: false }
    const vazio = ehSaveVazio(bruto)
    const assinatura = assinaturaSaveConteudo(bruto)
    // Aparelho virgem (sem alterações locais) não sobe estado vazio por cima do save da conta.
    if (vazio && !meta.saveSujo) return { ok: true, enviou: false }
    if (!opts.forcar && !meta.saveSujo && meta.saveAssinatura && assinatura === meta.saveAssinatura) {
      return { ok: true, enviou: false }
    }
    const vEnvio = versaoSaveLocal
    const v = await subirVocab()
    if (!v.ok) return { ok: false, enviou: v.enviou, sessao: v.sessao }
    const corpo = { aparelho: nomeAparelho, save: prepararSaveParaEnvio(bruto) }
    saveGrande = bytes(corpo) > 512 * 1024
    if (saveGrande) { registrarFalha('servidor', 'save-grande'); return { ok: false, enviou: false } }
    const r = await pedir('/conta/save', corpo, 'PUT')
    if (r?.status === 401) return { ok: false, enviou: true, sessao: true }
    if (!r?.ok) return { ok: false, enviou: true }
    const b = await r.json().catch(() => null) as RespostaConta | null
    if (!b || b.conta !== meta.id || !normalizarSaveConta(b.save)) { registrarFalha('servidor', 'resposta-invalida'); return { ok: false, enviou: true } }
    if (versaoSaveLocal === vEnvio) {
      meta.saveSujo = false
      meta.saveAssinatura = assinatura
    } else {
      agendarSave()
    }
    adotar(b)
    return { ok: true, enviou: true, resposta: b }
  }
  /** Sobe o que o aparelho tem e a conta não. `subiu` diz se algo foi enviado (então o espelho precisa ser relido). */
  async function subirTudo(opts: { forcarSave?: boolean } = {}): Promise<{ ok: boolean; subiu: boolean; sessao?: boolean }> {
    let subiu = false
    if (turnosLocaisEmCurso) return { ok: false, subiu }
    if (meta.partidaSuja || !meta.legadoEnviado) {
      const versaoEnvio = versaoPartida
      const reg = partida.registro
      const temAlgo = Object.keys(partida.relacoes).length > 0 || partida.conversas.length > 0 || reg.evidencias.some(e => !e.tentativa) ||
        Object.keys(reg.segundos).length > 0 || reg.dispensadas.length > 0 || !!reg.licaoFoco || !!reg.erros?.length
      if (temAlgo) for (const fatia of fatiasDaPartida()) {
        const r = await pedir('/conta', { aparelho: nomeAparelho, partida: fatia })
        if (r?.status === 401) return { ok: false, subiu, sessao: true }
        if (!r?.ok) return { ok: false, subiu }
        subiu = true
      }
      if (versaoPartida === versaoEnvio) meta.partidaSuja = false
      meta.legadoEnviado = true
      gravar(CHAVE_CONTA, meta)
    }
    const v = await subirVocab()
    subiu ||= v.enviou
    if (!v.ok) return { ok: false, subiu, sessao: v.sessao }
    if (fila.length) {
      subiu = true
      const rf = await subirFila()
      if (rf !== 'ok') return { ok: false, subiu, sessao: rf === 'sessao' }
    }
    if (temFilaAjudas()) {
      subiu = true
      const ra = await subirFilaAjudas()
      if (ra !== 'ok') return { ok: false, subiu, sessao: ra === 'sessao' }
    }
    const sv = await subirSave({ forcar: opts.forcarSave })
    subiu ||= sv.enviou
    if (!sv.ok) return { ok: false, subiu, sessao: sv.sessao }
    return { ok: true, subiu }
  }

  /** Consulta `GET /conta/partida` para baixar novidades feitas em outros aparelhos e aplicá-las. */
  async function puxar(): Promise<'ok' | 'rede' | 'sessao'> {
    const g = await pedir('/conta/partida', undefined, 'GET')
    if (g?.status === 401) return 'sessao'
    if (!g?.ok) return 'rede'
    const b = await g.json().catch(() => null) as RespostaConta | null
    if (!b || !adotar(b)) { registrarFalha('servidor', 'resposta-invalida'); return 'rede' }
    return 'ok'
  }

  /**
   * Liga o aparelho à conta (cria ou recupera via identidade Access / cookie): sobe o que foi feito sem rede e
   * adota o espelho da conta. Nada do aparelho é trocado pelo espelho antes de ter subido.
   */
  async function ligarConta(): Promise<boolean> {
    const r = await pedir('/conta', { aparelho: nomeAparelho }, 'POST', {}, true)
    if (!r?.ok) return false
    const b = await r.json().catch(() => null) as RespostaConta | null
    if (!b || typeof b.conta !== 'string' || !b.conta) { registrarFalha('servidor', 'resposta-invalida'); return false }
    if (meta.id && meta.id !== b.conta) {
      // A conta do navegador mudou: não transferir silenciosamente dados privados para outra identidade.
      // A única exceção é recuperação do fluxo anônimo sem Access, historicamente suportado.
      if (meta.identidadeAtiva || b.identidadeAtiva) { conflitoConta = true; registrarFalha('sessao', 'conflito-conta'); return false }
      meta.partidaSuja = true
      meta.legadoEnviado = false
      meta.vocab = ''
      meta.saveAssinatura = ''
      const local = saveLocal()
      meta.saveSujo = !!local && !ehSaveVazio(local)
    }
    atualizarMetaResposta(b)
    conflitoConta = false
    gravar(CHAVE_CONTA, meta)
    const s = await subirTudo()
    if (!s.ok) return false
    return !s.subiu ? adotar(b) : (await puxar()) === 'ok'
  }

  function executar(fn: () => Promise<boolean>): Promise<boolean> {
    if (operacao) return operacao
    if (semRede()) { registrarFalha('rede', 'sem-rede'); return Promise.resolve(false) }
    operacao = (async () => {
      let ok = false
      try { ok = await fn() }
      catch { if (!ultimaFalhaReg) registrarFalha('rede', 'erro-transporte') }
      falhaSinc = !ok
      if (ok) limparFalha()
      if (ok && tudoEmDia()) {
        meta.sincronizadoEm = agora()
        gravar(CHAVE_CONTA, meta)
      }
      mudou()
      return ok
    })().finally(() => { operacao = null })
    return operacao
  }

  function conectar(): Promise<boolean> {
    return executar(ligarConta)
  }

  function sincronizar(): Promise<boolean> {
    if (operacao) return operacao
    if (relogio) { clearTimeout(relogio); relogio = null }
    if (relogioSave) { clearTimeout(relogioSave); relogioSave = null }
    return executar(async () => {
      if (!meta.id || conflitoConta) return ligarConta()
      const s = await subirTudo()
      if (!s.ok) return s.sessao ? ligarConta() : false
      const pr = await puxar()
      return pr === 'sessao' ? ligarConta() : pr === 'ok'
    }).then(ok => ok && tudoEmDia())
  }
  function agendar() {
    if (relogio) clearTimeout(relogio)
    relogio = setTimeout(() => { relogio = null; void sincronizar() }, 1200)
  }
  function agendarSave() {
    if (relogioSave) clearTimeout(relogioSave)
    relogioSave = setTimeout(() => { relogioSave = null; void sincronizar() }, debounceSaveMs)
  }

  async function carregarProgressoDaConta(lang: string): Promise<boolean> {
    const idConta = meta.id
    const r = await pedir(`/conta/progresso?lang=${encodeURIComponent(lang)}`, undefined, 'GET')
    if (!r?.ok) return false
    const b = await r.json() as { indice: Record<string, never>; resumo: Record<7 | 30, ResumoPeriodo>; hab: Record<Habilidade, Amostras>; tentativas: number; erros: ErroRegistrado[] }
    if (meta.id !== idConta) return false
    ;(partida.registro.indice ??= {})[lang] = b.indice
    partida.registro.erros = [...(partida.registro.erros ?? []).filter(e => e.lang !== lang), ...b.erros]
    paineis.set(lang, { resumo: b.resumo, hab: b.hab, tentativas: b.tentativas, origem: 'conta', em: agora() })
    salvar()
    mudou()
    return true
  }

  async function carregarHistorico(lang: string, antes?: number): Promise<{ vieram: number; proximo: number | null }> {
    const idConta = meta.id
    if (!idConta) return { vieram: 0, proximo: null }
    const r = await pedir(`/conta/progresso/historico?lang=${encodeURIComponent(lang)}&limite=40${antes ? `&antes=${antes}` : ''}`, undefined, 'GET')
    if (!r?.ok) return { vieram: 0, proximo: null }
    const b = await r.json() as { episodios: Episodio[]; proximo: number | null }
    if (meta.id !== idConta) return { vieram: 0, proximo: null }
    juntarEpisodios(livro(lang), b.episodios, 1200)
    gravar(chaveLivro(lang), livro(lang))
    return { vieram: b.episodios.length, proximo: b.proximo }
  }

  function despachar() {
    if (!meta.id || semRede() || operacao || conflitoConta) return
    let restante = TETO_KEEPALIVE
    if (fila.length) {
      const corpoFila = { evidencias: lote() }
      const pesoFila = bytes(corpoFila)
      if (corpoFila.evidencias.length && pesoFila <= restante) {
        restante -= pesoFila
        void pedir('/conta/progresso/evidencias', corpoFila, 'POST', { keepalive: true })
      }
    }
    if (temFilaAjudas()) {
      const corpoAjudas = loteAjudasParaEnvio()
      const pesoAjudas = bytes(corpoAjudas)
      if (pesoAjudas <= restante) {
        restante -= pesoAjudas
        void pedir('/conta/ajudas', corpoAjudas, 'POST', { keepalive: true })
      }
    }
    if (meta.saveSujo && d.saveLocal && !vocabSujo && assinaturaDoVocab() === meta.vocab) {
      const bruto = saveLocal()
      if (bruto && !ehSaveVazio(bruto)) {
        const corpoSave = { aparelho: nomeAparelho, save: prepararSaveParaEnvio(bruto) }
        if (bytes(corpoSave) <= restante) {
          void pedir('/conta/save', corpoSave, 'PUT', { keepalive: true })
        }
      }
    }
  }

  function desligar() {
    limparListeners?.()
    limparListeners = null
    if (relogio) { clearTimeout(relogio); relogio = null }
    if (relogioSave) { clearTimeout(relogioSave); relogioSave = null }
  }

  return {
    partida: () => partida,
    salvar,
    livro,
    conectar,
    sincronizar,
    contaId: () => meta.id,
    sincronizadoEm: () => meta.sincronizadoEm,
    aparelho: () => nomeAparelho,
    aparelhos: () => meta.aparelhos || (meta.id ? 1 : 0),
    ultimoAparelho: () => meta.ultimoAparelho,
    identidadeAtiva: () => meta.identidadeAtiva,
    /** Estado real: sem conta ainda = só neste aparelho; com fila/save/vocab/partida pendente = aguardando; tudo em dia = sincronizado. */
    estado: (): EstadoSinc => (!meta.id ? 'aparelho' : tudoEmDia() ? 'sincronizado' : 'aguardando'),
    /** Tentativas ainda na fila (para a tela dizer quantas esperam). */
    pendentes: () => new Set(fila.map(tentativaDe)).size + filaAjudas.eventos.length + filaAjudas.turnosElegiveis.length,
    /** Registra uso do tradutor ou de uma ajuda: aplica localmente na hora e enfileira de forma idempotente. */
    registrarAjuda(ev: EventoAjuda | readonly EventoAjuda[]) {
      const brutos = Array.isArray(ev) ? ev : [ev]
      if (!brutos.length) return
      const antes = new Map(ajudas.eventos.map(e => [e.id, JSON.stringify(e)]))
      const inseridos = registrarEventosAjuda(ajudas, brutos)
      const mudados: EventoAjuda[] = []
      const ja = new Set<string>()
      for (const novo of inseridos) { mudados.push(novo); ja.add(novo.id) }
      for (const atual of ajudas.eventos) {
        if (ja.has(atual.id)) continue
        const prev = antes.get(atual.id)
        if (prev !== undefined && prev !== JSON.stringify(atual)) { mudados.push(atual); ja.add(atual.id) }
      }
      if (!mudados.length) return
      for (const e of mudados) enfileirarEventoAjuda(e)
      salvarAjudas()
      salvarFilaAjudas()
      agendar()
      mudou()
    },
    /** Atualiza o desfecho final de um evento de ajuda já registrado e enfileira a progressão de forma idempotente. */
    atualizarDesfechoAjuda(
      id: string,
      desfecho: DesfechoAjuda,
      extra?: { pistaRevelada?: string; itens?: readonly string[]; classe?: ClasseEventoAjuda },
    ) {
      const prev = ajudas.eventos.find(e => e.id === id)
      if (!prev) return null
      const antes = JSON.stringify(prev)
      const atualizado = atualizarDesfechoAjudaCore(ajudas, id, desfecho, extra)
      if (!atualizado || JSON.stringify(atualizado) === antes) return atualizado
      enfileirarEventoAjuda(atualizado)
      salvarAjudas()
      salvarFilaAjudas()
      agendar()
      mudou()
      return atualizado
    },
    /** Registra turnos elegíveis (base de cálculo de percentuais de uso das ajudas) com idempotência. */
    registrarTurnosElegiveis(turnos: TurnoElegivel | readonly TurnoElegivel[]) {
      const brutos = Array.isArray(turnos) ? turnos : [turnos]
      if (!brutos.length) return
      const aceitos = registrarTurnosElegiveisCore(ajudas, brutos)
      if (!aceitos.length) return
      const jaNaFila = new Set(filaAjudas.turnosElegiveis.map(t => t.turno))
      for (const t of aceitos) if (!jaNaFila.has(t.turno)) { filaAjudas.turnosElegiveis.push({ ...t }); jaNaFila.add(t.turno) }
      if (filaAjudas.turnosElegiveis.length > TETO_FILA) filaAjudas.turnosElegiveis = filaAjudas.turnosElegiveis.slice(-TETO_FILA)
      salvarAjudas()
      salvarFilaAjudas()
      agendar()
      mudou()
    },
    /** Memória de ajudas espelhada neste aparelho (inclui o que ainda aguarda sincronização). */
    memoriaAjudas: (): MemoriaAjudas => ajudas,
    /** Estatísticas calculadas sobre a memória de ajudas deste aparelho/conta para o recorte pedido. */
    estatisticasAjudas: (filtro?: FiltroAjudas): EstatisticasAjudas => calcularEstatisticasAjudas(ajudas, filtro, partida.registro),
    /** Sincroniza a fila pendente e atualiza a memória de ajudas a partir da conta autenticada. */
    async carregarAjudas(filtro?: FiltroAjudas): Promise<boolean> {
      if (!(await sincronizar())) return false
      const qs = new URLSearchParams()
      if (filtro?.lang) qs.set('lang', filtro.lang)
      if (filtro?.nivel) qs.set('nivel', filtro.nivel)
      const sufixo = qs.toString() ? `?${qs.toString()}` : ''
      const idConta = meta.id
      const r = await pedir(`/conta/ajudas${sufixo}`, undefined, 'GET')
      if (!r?.ok) return false
      const b = await r.json() as { conta?: string; memoria?: unknown }
      if (meta.id !== idConta || (b.conta && b.conta !== idConta)) return false
      if (b.memoria) {
        const daConta = normalizarMemoriaAjudas(b.memoria)
        if (filtro?.lang || filtro?.nivel) {
          juntarMemoriasAjudas(ajudas, daConta)
        } else {
          ajudas = daConta
          if (filaAjudas.eventos.length) registrarEventosAjuda(ajudas, filaAjudas.eventos)
          if (filaAjudas.turnosElegiveis.length) registrarTurnosElegiveisCore(ajudas, filaAjudas.turnosElegiveis)
        }
        salvarAjudas()
        mudou()
      }
      return true
    },
    /** Prática do Caderno, cena de missão, revisão: entra no aparelho e na fila. */
    registrar: (evs: readonly Evidencia[]) => aplicar(evs, { motor: true, fila: true }),
    /** Turno feito sem rede: o motor já guardou na partida; aqui vai para o livro e para a fila. */
    enfileirar: (evs: readonly Evidencia[]) => aplicar(evs, { motor: false, fila: true }),
    /** Turno respondido pela conta: ela já tem; o aparelho só atualiza o espelho. */
    espelhar: (evs: readonly Evidencia[]) => aplicar(evs, { motor: true, fila: false }),
    /** A revisão espaçada mudou no aparelho (prática): vai junto na próxima sincronização. */
    vocabMudou() { vocabSujo = true; agendar() },
    /** O save do jogo (memória ou preferências) mudou no aparelho: marca pendência e agenda `PUT /conta/save`. */
    saveMudou() {
      if (adotandoSave) return
      const local = d.saveLocal ? normalizarSaveConta(d.saveLocal()) : null
      if (!local) return
      const assinatura = assinaturaSaveConteudo(local)
      if (assinatura === assinaturaLocalObservada) return
      assinaturaLocalObservada = assinatura
      versaoSaveLocal++
      meta.saveSujo = true
      meta.saveEditadoEm = instanteDaEdicao(local) || agora()
      gravar(CHAVE_CONTA, meta)
      agendarSave()
      mudou()
    },
    /** Aplicação diferida de um snapshot remoto, sem transformá-la em edição local. */
    saveAplicado() {
      const local = saveLocal()
      if (!local) return
      assinaturaLocalObservada = assinaturaSaveConteudo(local)
      if (!meta.saveSujo) meta.saveAssinatura = assinaturaLocalObservada
      gravar(CHAVE_CONTA, meta)
    },
    erroSinc: () => conflitoConta ? 'Conta diferente: progresso mantido neste aparelho. Confira o acesso ou use o código da conta certa.' :
      saveGrande ? 'Save grande demais para envio. O progresso continua neste aparelho.' : null,
    /** Diagnóstico da última falha de comunicação/sessão (`sessao` | `rede` | `servidor`) ou `null` quando em dia. */
    ultimaFalha: (): FalhaConta | null => (
      conflitoConta
        ? { motivo: 'sessao', detalhe: ultimaFalhaReg?.motivo === 'sessao' ? ultimaFalhaReg.detalhe : 'conflito-conta' }
        : ultimaFalhaReg ? { ...ultimaFalhaReg } : null
    ),
    /** Houve turno de conversa sem rede: a memória do morador mudou só aqui e sobe na próxima ligação. */
    partidaMudouSemRede() { versaoPartida++; meta.partidaSuja = true; gravar(CHAVE_CONTA, meta) },
    inicioTurnoLocal() { turnosLocaisEmCurso++; versaoPartida++; meta.partidaSuja = true; gravar(CHAVE_CONTA, meta) },
    fimTurnoLocal() { turnosLocaisEmCurso = Math.max(0, turnosLocaisEmCurso - 1); versaoPartida++; meta.partidaSuja = true; gravar(CHAVE_CONTA, meta); agendar() },
    temPartidaParaSubir: () => meta.partidaSuja,
    /** Ao sair da página: fila e save pendente partem via `keepalive` quando cabem no teto do navegador. */
    despachar,
    /** Busca na conta o índice, o que mudou em 7 e 30 dias e as habilidades deste idioma. */
    async carregarProgresso(lang: string): Promise<boolean> {
      if (!(await sincronizar())) return false
      return carregarProgressoDaConta(lang)
    },
    /** Números do resumo e das habilidades: os da conta, se já vieram; senão, os deste aparelho. */
    painel(lang: string): PainelConta {
      const daConta = paineis.get(lang)
      if (daConta && !fila.length) return daConta
      const l = livro(lang)
      const local: PainelConta = { resumo: { 7: resumoPeriodo(l, agora(), 7), 30: resumoPeriodo(l, agora(), 30) }, hab: l.hab, tentativas: l.tentativas, origem: 'aparelho', em: agora() }
      // Com fila, os números da conta ainda não têm o que acabou de acontecer aqui: mostram-se os do aparelho
      // quando ele sabe mais (conta nova neste aparelho) e os da conta quando ela sabe mais.
      return daConta && daConta.tentativas > l.tentativas ? daConta : local
    },
    /** Ficha de um item: o detalhe da conta (marcos antigos, outros aparelhos) junto com o do aparelho. */
    async detalhe(lang: string, id: string): Promise<DetalheItem | null> {
      const k = `${lang}|${id}`
      const local = livro(lang).itens[id] ?? null
      if (detalhes.has(k)) return juntarDetalhe(detalhes.get(k) ?? null, local)
      const idConta = meta.id
      if (!idConta) return local
      const r = await pedir(`/conta/progresso/item?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(id)}`, undefined, 'GET')
      if (!r?.ok) return local
      const b = await r.json() as { detalhe: DetalheItem | null }
      if (meta.id !== idConta) return local
      detalhes.set(k, b.detalhe)
      return juntarDetalhe(b.detalhe, local)
    },
    detalheLocal: (lang: string, id: string) => juntarDetalhe(detalhes.get(`${lang}|${id}`) ?? null, livro(lang).itens[id] ?? null),
    /** Traz da conta mais uma página do histórico (anterior a `antes`) para o livro do aparelho. */
    carregarHistorico,
    /** Ligar outro aparelho: este mostra um código; o outro digita. */
    async codigo(): Promise<string | null> {
      if (!(await conectar())) return null
      const r = await pedir('/conta/codigo')
      return r?.ok ? ((await r.json()) as { codigo: string }).codigo : null
    },
    async vincular(codigo: string): Promise<boolean> {
      while (operacao) await operacao
      if (semRede()) { registrarFalha('rede', 'sem-rede'); return false }
      let vinculou = false
      await executar(async () => {
        const r = await pedir('/conta/vincular', { codigo, aparelho: nomeAparelho }, 'POST', {}, true)
        if (!r?.ok) return false
        const b = await r.json().catch(() => null) as RespostaConta | null
        if (!b || typeof b.conta !== 'string' || !b.conta) return false
        const idiomas = new Set<string>(livros.keys())
        for (const lang of Object.keys(partida.registro.indice ?? {})) idiomas.add(lang)
        const contaAnterior = meta.id
        atualizarMetaResposta(b)
        // Isolamento estrito de ajudas ao trocar de conta; aparelho ainda sem conta envia as ajudas locais.
        if (contaAnterior && contaAnterior !== b.conta) {
          ajudas = memoriaAjudasVazia()
          filaAjudas = loteAjudasVazio()
          salvarAjudas()
          salvarFilaAjudas()
        } else if (!contaAnterior && (ajudas.eventos.length || ajudas.turnosElegiveis.length)) {
          const idsEv = new Set(filaAjudas.eventos.map(e => e.id))
          const idsT = new Set(filaAjudas.turnosElegiveis.map(t => t.turno))
          for (const e of ajudas.eventos) if (!idsEv.has(e.id)) { filaAjudas.eventos.push(e); idsEv.add(e.id) }
          for (const t of ajudas.turnosElegiveis) if (!idsT.has(t.turno)) { filaAjudas.turnosElegiveis.push(t); idsT.add(t.turno) }
          salvarFilaAjudas()
        }
        vinculou = true
        conflitoConta = false
        // Tudo que este aparelho tinha (relações, vocabulário, save e evidências) sobe para mesclar na conta ligada.
        meta.partidaSuja = true
        meta.legadoEnviado = false
        meta.vocab = ''
        if (d.saveLocal) {
          const local = normalizarSaveConta(d.saveLocal())
          if (local && !ehSaveVazio(local)) {
            meta.saveSujo = true
            meta.saveAssinatura = ''
          }
        }
        const naFila = new Set(fila.map(tentativaDe))
        fila = [...partida.registro.evidencias.filter(e => e.tentativa && !naFila.has(e.tentativa)), ...fila]
        salvarFila()
        gravar(CHAVE_CONTA, meta)
        const s = await subirTudo({ forcarSave: meta.saveSujo })
        if (!s.ok) {
          // Sem apagar livros/evidências locais quando parte do envio falhou: o que falta sobe na próxima sincronização.
          mudou()
          return false
        }
        if ((await puxar()) !== 'ok') return false
        for (const lang of Object.keys(partida.registro.indice ?? {})) idiomas.add(lang)
        for (const lang of idiomas) {
          await carregarProgressoDaConta(lang)
          await carregarHistorico(lang)
        }
        return true
      })
      return vinculou
    },
    /**
     * Ao abrir o jogo: tenta ligar/recuperar a conta sempre que estiver online (mesmo sem `meta.id` local),
     * para navegadores e apps autenticados pelo Cloudflare Access retomarem a mesma conta sem código.
     * Offline ou 503: falha em silêncio e o jogo segue local.
     */
    aoAbrir() {
      if (!semRede()) void conectar()
    },
    /** Liga os gatilhos do navegador/app: rede, foco, visibilidade, `jogo:app-ativo`, pull periódico e saída. */
    ligar(
      janela: Pick<Window, 'addEventListener'> & Partial<Pick<Window, 'removeEventListener'>>,
      doc: Pick<Document, 'addEventListener' | 'visibilityState'> & Partial<Pick<Document, 'removeEventListener'>>,
    ) {
      limparListeners?.()
      const aoOnline = () => { void sincronizar() }
      const aoFoco = () => { if (doc.visibilityState !== 'hidden') void sincronizar() }
      const aoAppAtivo = () => { void sincronizar() }
      const aoSair = () => { despachar() }
      const aoVisibilidade = () => { if (doc.visibilityState === 'hidden') despachar(); else void sincronizar() }
      janela.addEventListener('online', aoOnline)
      janela.addEventListener('focus', aoFoco)
      janela.addEventListener('jogo:app-ativo', aoAppAtivo)
      janela.addEventListener('pagehide', aoSair)
      doc.addEventListener('visibilitychange', aoVisibilidade)
      const timerPull = intervaloPullMs > 0
        ? setInterval(() => {
            if (doc.visibilityState === 'hidden' || semRede()) return
            void sincronizar()
          }, intervaloPullMs)
        : null
      limparListeners = () => {
        janela.removeEventListener?.('online', aoOnline)
        janela.removeEventListener?.('focus', aoFoco)
        janela.removeEventListener?.('jogo:app-ativo', aoAppAtivo)
        janela.removeEventListener?.('pagehide', aoSair)
        doc.removeEventListener?.('visibilitychange', aoVisibilidade)
        if (timerPull) clearInterval(timerPull)
      }
    },
    /** Remove listeners e limpa timers ativos (debounce de fila/save e pull periódico). */
    desligar,
  }
}
