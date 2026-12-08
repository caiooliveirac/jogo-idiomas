// A conta no aparelho (07/12): espelho da partida, fila de envio e livro local do aprendizado.
// Tudo que o jogador faz com o idioma (turno, cena, prática do Caderno, revisão) entra aqui primeiro, aparece
// na tela na hora e segue para a conta quando houver rede: ao registrar, ao voltar a conexão, ao abrir o jogo e
// ao sair da página. Não depende de abrir morador nenhum. O estado dito ao jogador é o estado real:
// "salvo neste aparelho" (ainda sem conta) · "aguardando sincronização" (há fila) · "sincronizado".
import { juntarEpisodios, langDe, livroVazio, normalizarLivro, registrarNoLivro, resumoPeriodo, tentativaDe, type Amostras, type DetalheItem, type Episodio, type Habilidade, type Livro, type Marco, type NomeMarco, type ResumoPeriodo } from '../core/conversa/livro.ts'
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
import { normalizarPartida, type Partida } from '../core/conversa/turno.ts'
import { mergeVocab, normalizeVocabStore, type VocabStore } from '../core/vocab.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { ehChaveDadoLocal, gravarDadoLocal, type PonteDadosLocais } from './dados-locais.ts'

const CHAVE_PARTIDA = 'jogo-idiomas:conversa' as const
const CHAVE_FILA = 'jogo-idiomas:fila' as const
const CHAVE_CONTA = 'jogo-idiomas:conta' as const
const CHAVE_AJUDAS = 'jogo-idiomas:ajudas' as const
const CHAVE_FILA_AJUDAS = 'jogo-idiomas:fila-ajudas' as const
const chaveLivro = (lang: string) => `jogo-idiomas:livro:${lang}`
/** Tempo máximo de espera do servidor (#657): sem internet, a conta segue no aparelho sem travar. */
export const TIMEOUT_CONTA_MS = 5000
/**
 * Teto de cada pedido, em bytes. O nginx do jogo aceita 64 KB por corpo em /jogo/api (deploy/nginx.conf) e o
 * `keepalive` de saída da página também: tudo que o aparelho manda (fila, relações, vocabulário) vai em fatias.
 */
const TETO_PEDIDO = 44_000
const TETO_FILA = 4000
const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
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

export type EstadoSinc = 'aparelho' | 'aguardando' | 'sincronizado'
export const ESTADO_ROTULO: Record<EstadoSinc, string> = { aparelho: 'salvo neste aparelho', aguardando: 'aguardando sincronização', sincronizado: 'sincronizado' }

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
  // Short-circuit offline só com o fetch do navegador: testes que injetam `d.fetch` seguem como antes.
  const semRede = d.semRede ?? (() => !d.fetch && typeof navigator !== 'undefined' && navigator.onLine === false)
  const fetchBase = d.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  const f: typeof fetch = (url, init) => {
    if (semRede()) return Promise.reject(new Error('sem rede'))
    if (!(timeoutMs > 0) || typeof AbortController === 'undefined') return fetchBase(url, init)
    const ctl = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const limite = new Promise<never>((_, rej) => { timer = setTimeout(() => { ctl.abort(); rej(new Error('tempo esgotado')) }, timeoutMs) })
    return Promise.race([fetchBase(url, { ...init, signal: ctl.signal }), limite]).finally(() => clearTimeout(timer))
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
  const meta = ler(CHAVE_CONTA, { id: '', sincronizadoEm: 0, legadoEnviado: false, partidaSuja: false, vocab: '' })
  const livros = new Map<string, Livro>()
  const paineis = new Map<string, PainelConta>()
  const detalhes = new Map<string, DetalheItem | null>()
  let vocabSujo = false
  let ligando: Promise<boolean> | null = null
  let enviando: Promise<boolean> | null = null
  let relogio: ReturnType<typeof setTimeout> | null = null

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

  function aplicar(evs: readonly Evidencia[], o: { motor: boolean; fila: boolean }) {
    if (!evs.length) return
    if (o.motor) registrarNoMotor(partida.registro, evs)
    for (const lang of new Set(evs.map(langDe))) { registrarNoLivro(livro(lang), evs); gravar(chaveLivro(lang), livro(lang)) }
    for (const e of evs) detalhes.delete(`${langDe(e)}|${e.item}`)
    if (o.fila) {
      fila.push(...evs)
      if (fila.length > TETO_FILA) fila = fila.slice(-TETO_FILA)
      salvarFila()
      agendar()
    }
    salvar()
    mudou()
  }

  const tirarDaFila = (tentativas: Iterable<string>) => { const fora = new Set(tentativas); fila = fila.filter(e => !fora.has(tentativaDe(e))); salvarFila() }
  /** Primeiras tentativas da fila, inteiras (uma tentativa nunca viaja pela metade), até o teto do pedido. */
  function lote(): Evidencia[] {
    const out: Evidencia[] = []
    const dentro = new Set<string>()
    let peso = 0
    for (const e of fila) {
      const k = tentativaDe(e)
      if (!dentro.has(k) && out.length && peso > TETO_PEDIDO * 0.7) break
      dentro.add(k)
      out.push(e)
      peso += bytes(e) + 1
    }
    return out
  }
  /** O vocabulário mudou desde a última vez que subiu? (quantas entradas, última revisão e contadores) */
  function assinaturaDoVocab(): string {
    const es = Object.values(d.vocabLocal().entries)
    return `${es.length}:${es.reduce((m, e) => Math.max(m, e.ultimo), 0)}:${es.reduce((n, e) => n + e.reconhecimentos + e.recuperacoes + e.erros + e.encontros.length, 0)}`
  }
  const pedir = (rota: string, corpo?: unknown, metodo = 'POST', extra: RequestInit = {}) =>
    f(API + rota, { method: metodo, credentials: 'same-origin', ...(corpo !== undefined ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) } : {}), ...extra }).catch(() => null)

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
    if (!meta.legadoEnviado) for (const grupo of fatiar(reg.evidencias.filter(e => !e.tentativa).slice(-1500))) out.push(semEvidencias({ registro: { v: 1, evidencias: grupo, segundos: {}, dispensadas: [] } }))
    return out
  }
  function adotar(b: { partida?: unknown; vocab?: unknown; ajudas?: unknown }) {
    if (b.ajudas) {
      ajudas = normalizarMemoriaAjudas(b.ajudas)
      if (filaAjudas.eventos.length) registrarEventosAjuda(ajudas, filaAjudas.eventos)
      if (filaAjudas.turnosElegiveis.length) registrarTurnosElegiveisCore(ajudas, filaAjudas.turnosElegiveis)
      salvarAjudas()
    }
    if (!b.partida) return mudou()
    partida = normalizarPartida(b.partida)
    // O que ainda está na fila continua valendo na tela até a conta confirmar.
    registrarNoMotor(partida.registro, fila)
    salvar()
    d.aoVocabDaConta(mergeVocab(d.vocabLocal(), normalizeVocabStore(b.vocab)))
    meta.vocab = assinaturaDoVocab()
    if (!fila.length && !temFilaAjudas()) meta.sincronizadoEm = agora()
    gravar(CHAVE_CONTA, meta)
    paineis.clear(); detalhes.clear()
    mudou()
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
  /** Manda à conta a fila de tentativas: `rede` se a conexão caiu no meio, `sessao` se a conta pede nova ligação. */
  async function subirFila(): Promise<'ok' | 'rede' | 'sessao'> {
    for (let voltas = 0; fila.length && voltas < 400; voltas++) {
      const enviadas = lote()
      const r = await pedir('/conta/progresso/evidencias', { evidencias: enviadas })
      if (r?.status === 401) return 'sessao'
      if (!r?.ok) return 'rede'
      await r.json().catch(() => null)
      tirarDaFila(enviadas.map(tentativaDe))
    }
    return 'ok'
  }
  /** Manda o vocabulário (revisão espaçada), se mudou desde a última vez. `enviou` = houve pedido. */
  async function subirVocab(): Promise<{ ok: boolean; enviou: boolean }> {
    const assinatura = assinaturaDoVocab()
    if (assinatura === meta.vocab && !vocabSujo) return { ok: true, enviou: false }
    const v = d.vocabLocal()
    const fatias = fatiar(Object.entries(v.entries))
    for (const grupo of fatias) {
      const r = await pedir('/conta/vocab', { vocab: { v: v.v, entries: Object.fromEntries(grupo) } }, 'PUT')
      if (!r?.ok) return { ok: false, enviou: true }
    }
    meta.vocab = assinatura
    vocabSujo = false
    gravar(CHAVE_CONTA, meta)
    return { ok: true, enviou: fatias.length > 0 }
  }
  /** Sobe o que o aparelho tem e a conta não. `subiu` diz se algo foi enviado (então o espelho precisa ser relido). */
  async function subirTudo(): Promise<{ ok: boolean; subiu: boolean }> {
    let subiu = false
    if (meta.partidaSuja || !meta.legadoEnviado) {
      const temAlgo = Object.keys(partida.relacoes).length > 0 || partida.conversas.length > 0 || partida.registro.evidencias.some(e => !e.tentativa)
      if (temAlgo) for (const fatia of fatiasDaPartida()) {
        const r = await pedir('/conta', { aparelho: d.aparelho ?? 'aparelho', partida: fatia })
        if (!r?.ok) return { ok: false, subiu }
        subiu = true
      }
      meta.partidaSuja = false
      meta.legadoEnviado = true
      gravar(CHAVE_CONTA, meta)
    }
    const v = await subirVocab()
    subiu ||= v.enviou
    if (!v.ok) return { ok: false, subiu }
    if (fila.length) { subiu = true; if ((await subirFila()) !== 'ok') return { ok: false, subiu } }
    if (temFilaAjudas()) { subiu = true; if ((await subirFilaAjudas()) !== 'ok') return { ok: false, subiu } }
    return { ok: true, subiu }
  }

  /**
   * Liga o aparelho à conta (cria na primeira vez): sobe o que foi feito sem rede e adota o espelho da conta.
   * Nada do aparelho é trocado pelo espelho antes de ter subido.
   */
  function conectar(): Promise<boolean> {
    if (!ligando && semRede()) return Promise.resolve(false)
    ligando ??= (async () => {
      const r = await pedir('/conta', { aparelho: d.aparelho ?? 'aparelho' })
      if (!r?.ok) return false
      const b = await r.json() as { conta: string; partida: unknown; vocab: unknown }
      meta.id = b.conta
      gravar(CHAVE_CONTA, meta)
      const s = await subirTudo()
      if (!s.ok) { mudou(); return true }
      if (!s.subiu) { adotar(b); return true }
      const g = await pedir('/conta/partida', undefined, 'GET')
      if (g?.ok) adotar(await g.json())
      else mudou()
      return true
    })().finally(() => { ligando = null })
    return ligando
  }

  /** Esvazia a fila na conta. Sem rede, devolve false e a fila fica para a próxima chance. */
  function sincronizar(): Promise<boolean> {
    enviando ??= (async () => {
      if (!meta.id) { if (!(await conectar())) return false }
      else {
        const f = await subirFila()
        if (f === 'rede') return false
        // Sessão perdida (cookie expirou): religar sobe o que falta e relê o espelho.
        if (f === 'sessao') { if (!(await conectar())) return false }
        else {
          const fa = await subirFilaAjudas()
          if (fa === 'rede') return false
          if (fa === 'sessao') { if (!(await conectar())) return false }
          else if (!(await subirVocab()).ok) return false
        }
      }
      if (!fila.length && !temFilaAjudas()) { meta.sincronizadoEm = agora(); gravar(CHAVE_CONTA, meta) }
      mudou()
      return !fila.length && !temFilaAjudas()
    })().finally(() => { enviando = null })
    return enviando
  }
  function agendar() {
    if (relogio) clearTimeout(relogio)
    relogio = setTimeout(() => { relogio = null; void sincronizar() }, 1200)
  }

  return {
    partida: () => partida,
    salvar,
    livro,
    conectar,
    sincronizar,
    contaId: () => meta.id,
    sincronizadoEm: () => meta.sincronizadoEm,
    /** Estado real: sem conta ainda = só neste aparelho; com fila = aguardando; fila vazia = sincronizado. */
    estado: (): EstadoSinc => (!meta.id ? 'aparelho' : fila.length || temFilaAjudas() || vocabSujo || meta.partidaSuja ? 'aguardando' : 'sincronizado'),
    /** Tentativas e eventos de ajuda ainda na fila (para a tela dizer quantos esperam). */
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
    /** Houve turno de conversa sem rede: a memória do morador mudou só aqui e sobe na próxima ligação. */
    partidaMudouSemRede() { meta.partidaSuja = true; gravar(CHAVE_CONTA, meta) },
    temPartidaParaSubir: () => meta.partidaSuja,
    /** Ao sair da página: as filas partem num pedido que sobrevive ao fechamento. */
    despachar() {
      if (!meta.id || semRede()) return
      if (fila.length) void pedir('/conta/progresso/evidencias', { evidencias: lote() }, 'POST', { keepalive: true })
      if (temFilaAjudas()) void pedir('/conta/ajudas', loteAjudasParaEnvio(), 'POST', { keepalive: true })
    },
    /** Busca na conta o índice, o que mudou em 7 e 30 dias e as habilidades deste idioma. */
    async carregarProgresso(lang: string): Promise<boolean> {
      if (!(await sincronizar())) return false
      const r = await pedir(`/conta/progresso?lang=${encodeURIComponent(lang)}`, undefined, 'GET')
      if (!r?.ok) return false
      const b = await r.json() as { indice: Record<string, never>; resumo: Record<7 | 30, ResumoPeriodo>; hab: Record<Habilidade, Amostras>; tentativas: number; erros: ErroRegistrado[] }
      ;(partida.registro.indice ??= {})[lang] = b.indice
      partida.registro.erros = [...(partida.registro.erros ?? []).filter(e => e.lang !== lang), ...b.erros]
      paineis.set(lang, { resumo: b.resumo, hab: b.hab, tentativas: b.tentativas, origem: 'conta', em: agora() })
      salvar()
      mudou()
      return true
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
      if (!meta.id) return local
      const r = await pedir(`/conta/progresso/item?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(id)}`, undefined, 'GET')
      if (!r?.ok) return local
      const b = await r.json() as { detalhe: DetalheItem | null }
      detalhes.set(k, b.detalhe)
      return juntarDetalhe(b.detalhe, local)
    },
    detalheLocal: (lang: string, id: string) => juntarDetalhe(detalhes.get(`${lang}|${id}`) ?? null, livro(lang).itens[id] ?? null),
    /** Traz da conta mais uma página do histórico (anterior a `antes`) para o livro do aparelho. */
    async carregarHistorico(lang: string, antes?: number): Promise<{ vieram: number; proximo: number | null }> {
      if (!meta.id) return { vieram: 0, proximo: null }
      const r = await pedir(`/conta/progresso/historico?lang=${encodeURIComponent(lang)}&limite=40${antes ? `&antes=${antes}` : ''}`, undefined, 'GET')
      if (!r?.ok) return { vieram: 0, proximo: null }
      const b = await r.json() as { episodios: Episodio[]; proximo: number | null }
      juntarEpisodios(livro(lang), b.episodios, 1200)
      gravar(chaveLivro(lang), livro(lang))
      return { vieram: b.episodios.length, proximo: b.proximo }
    },
    /** Ligar outro aparelho: este mostra um código; o outro digita. */
    async codigo(): Promise<string | null> {
      if (!(await conectar())) return null
      const r = await pedir('/conta/codigo')
      return r?.ok ? ((await r.json()) as { codigo: string }).codigo : null
    },
    async vincular(codigo: string): Promise<boolean> {
      // Não deixe uma fila da sessão anterior seguir em trânsito durante a troca do cookie.
      await ligando
      await enviando
      const r = await pedir('/conta/vincular', { codigo, aparelho: d.aparelho ?? 'aparelho' })
      if (!r?.ok) return false
      const b = await r.json() as { conta: string; partida: unknown; vocab: unknown; ajudas?: unknown }
      const contaAnterior = meta.id
      meta.id = b.conta
      // O que este aparelho tinha (memória dos moradores, vocabulário e a ponta do registro) junta-se à conta ligada.
      meta.partidaSuja = true
      meta.vocab = ''
      const naFila = new Set(fila.map(tentativaDe))
      fila = [...partida.registro.evidencias.filter(e => e.tentativa && !naFila.has(e.tentativa)), ...fila]
      salvarFila()
      // Isolamento estrito de ajudas ao trocar de conta: dados da conta anterior nunca vazam para a nova;
      // se este aparelho ainda era offline (sem conta), envia suas ajudas locais para a conta vinculada.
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
      gravar(CHAVE_CONTA, meta)
      await subirTudo()
      // O livro deste aparelho era da conta anterior: o que importava dele acabou de subir.
      for (const lang of livros.keys()) { livros.set(lang, livroVazio(lang)); gravar(chaveLivro(lang), livroVazio(lang)) }
      const g = await pedir('/conta/partida', undefined, 'GET')
      const dadosConta = g?.ok ? await g.json() as { partida?: unknown; vocab?: unknown; ajudas?: unknown } : b
      if (!dadosConta.ajudas && b.ajudas) dadosConta.ajudas = b.ajudas
      adotar(dadosConta)
      return true
    },
    /**
     * Ao abrir o jogo: quem já tem conta (ou deixou algo na fila) sincroniza na hora, sem abrir morador. Quem
     * nunca fez nada com o idioma ainda não ganha conta: ela nasce na primeira tentativa ou ao abrir o Caderno.
     */
    aoAbrir() { if (meta.id || fila.length || temFilaAjudas() || meta.partidaSuja) void conectar() },
    /** Liga os gatilhos do navegador: voltar a rede, esconder ou fechar a página. */
    ligar(janela: Pick<Window, 'addEventListener'>, doc: Pick<Document, 'addEventListener' | 'visibilityState'>) {
      janela.addEventListener('online', () => { void sincronizar() })
      janela.addEventListener('pagehide', () => this.despachar())
      doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'hidden') this.despachar(); else void sincronizar() })
    },
  }
}
