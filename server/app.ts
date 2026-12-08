// API da conversa livre (servidor do magalu, atrás do nginx em /jogo/api/).
// A conta é identificada pela sessão (cookie HttpOnly). Antes de cada resposta o servidor carrega a ficha
// publicada, a partida da conta e monta o contexto curto; o aparelho só manda o turno.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { juntarPartidas, normalizarPartida, processarTurno } from '../src/core/conversa/turno.ts'
import type { Ficha, Percurso } from '../src/core/conversa/tipos.ts'
import type { ItemCurriculo } from '../src/core/curriculo.ts'
import { LEVELS, type Level } from '../src/core/types.ts'
import { mergeVocab, normalizeVocabStore } from '../src/core/vocab.ts'
import { livroDaConta, type Armazem, type Conta } from './armazem.ts'
import { caderno } from '../src/core/conversa/caderno.ts'
import { nivelAutonomo, registrar } from '../src/core/conversa/motor.ts'
import type { CanalEvidencia, Evidencia, ModoEvidencia, OrigemEvidencia } from '../src/core/conversa/tipos.ts'
import type { Partida } from '../src/core/conversa/turno.ts'
import { langDe, livroVazio, ORIGENS, paginaDoHistorico, registrarNoLivro, resumoPeriodo, tentativaDe, tentativasNovas } from '../src/core/conversa/livro.ts'
import type { ModeloComSinal } from './modelo.ts'
import { AUDIO_MIMES_ACEITOS, type ServicoStt } from './stt.ts'
import type { ResultadoTts, ServicoTts } from './tts.ts'
import {
  CATALOGO_VOZES_PADRAO,
  registrarEscutaTurnoCompat,
  temEscutaNativaNoCore,
  type CatalogoVozes,
  type PedidoTurnoVoz,
  type TurnoGuardadoServidor,
} from './voz-compat.ts'

export interface Mundo { fichas: Record<string, Record<string, Ficha>>; percursos: Record<string, Percurso>; itens: Record<string, readonly ItemCurriculo[]> }

export interface DepsApp {
  armazem: Armazem
  modelo: ModeloComSinal
  mundo: Mundo
  agora(): number
  info: Record<string, unknown>
  /** Serviço TTS (ElevenLabs v4 Turbo). Ausente = endpoints de voz respondem 503 limpo. */
  tts?: ServicoTts
  /** Serviço STT opcional (ElevenLabs Scribe). Ausente = /conversa/transcrever responde 503 limpo. */
  stt?: ServicoStt
  /** Catálogo de vozes por cidade/NPC (padrão: `server/vozes-catalogo.ts` quando presente). */
  catalogoVozes?: CatalogoVozes
  /** Teto de turnos por conta por minuto. */
  turnosPorMinuto?: number
  cookieSeguro?: boolean
  /** Só em serviço de teste/comparação: aceita o cabeçalho x-agora (ms) como relógio do turno. */
  relogioTeste?: boolean
}

const COOKIE = 'jogo_sessao'
const MAX_CORPO = 64 * 1024
/** Conta e vínculo trazem a partida feita sem rede (relações, conversas); evidências vêm em lotes pequenos. */
const MAX_CORPO_CONTA = 768 * 1024
const MAX_CORPO_EVIDENCIAS = 256 * 1024
/** Limite de upload de áudio binário para STT (`/conversa/transcrever`). */
export const MAX_CORPO_AUDIO = 512 * 1024
/** Evidências cruas por idioma que o aparelho espelha (o índice vai inteiro; o detalhe ele pede por item). */
const JANELA_DO_APARELHO = 300
const TURNO_RE = /^[\w-]{8,64}$/
const CHAVE_SECRETA_RE = /key|secret|token|chave|senha|auth/i

class ErroHttp extends Error {
  readonly status: number
  constructor(status: number, msg: string) {
    super(msg)
    this.status = status
  }
}

class ErroAbortado extends Error {
  constructor() {
    super('requisição abortada pelo cliente')
    this.name = 'AbortError'
  }
}

function cookie(req: IncomingMessage): string {
  const c = req.headers.cookie ?? ''
  return c.split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) ?? ''
}

async function lerBytes(req: IncomingMessage, max: number, signal?: AbortSignal): Promise<Buffer> {
  const cl = Number(req.headers['content-length'])
  if (Number.isFinite(cl) && cl > max) throw new ErroHttp(413, 'corpo grande demais')
  let n = 0
  const partes: Buffer[] = []
  for await (const p of req) {
    if (signal?.aborted) throw new ErroAbortado()
    const buf = Buffer.isBuffer(p) ? p : Buffer.from(p)
    n += buf.length
    if (n > max) throw new ErroHttp(413, 'corpo grande demais')
    partes.push(buf)
  }
  if (signal?.aborted) throw new ErroAbortado()
  return Buffer.concat(partes)
}

async function corpo(req: IncomingMessage, max = MAX_CORPO): Promise<unknown> {
  const buf = await lerBytes(req, max)
  const txt = buf.toString('utf8')
  if (!txt) return {}
  try {
    return JSON.parse(txt)
  } catch {
    throw new ErroHttp(400, 'json inválido')
  }
}

function json(res: ServerResponse, status: number, dado: unknown, extra: Record<string, string> = {}) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra })
  res.end(JSON.stringify(dado))
}

function responderAudio(req: IncomingMessage, res: ServerResponse, out: ResultadoTts) {
  if (res.writableEnded || res.destroyed) return
  const headersBase: Record<string, string> = {
    'content-type': out.contentType || 'audio/mpeg',
    'cache-control': 'no-store',
    'x-accel-buffering': 'no',
    'accept-ranges': 'bytes',
    'x-tts-ttfb-ms': String(Math.max(0, Math.round(out.ttfbMs))),
    'x-tts-total-ms': String(Math.max(0, Math.round(out.totalMs))),
    'x-tts-cache': out.cache,
    'x-tts-voice-id': out.voiceId,
    'x-tts-model': out.modelo,
  }
  const range = req.headers.range
  if (typeof range === 'string') {
    const m = range.match(/^bytes=(\d+)-(\d*)$/)
    if (m) {
      const len = out.audio.length
      const ini = Number(m[1])
      const fim = m[2] ? Math.min(len - 1, Number(m[2])) : len - 1
      if (ini < len && ini <= fim) {
        const fatia = out.audio.subarray(ini, fim + 1)
        res.writeHead(206, { ...headersBase, 'content-range': `bytes ${ini}-${fim}/${len}`, 'content-length': String(fatia.length) })
        res.end(fatia)
        return
      }
      res.writeHead(416, { ...headersBase, 'content-range': `bytes */${len}` })
      res.end()
      return
    }
  }
  res.writeHead(200, { ...headersBase, 'content-length': String(out.audio.length) })
  res.end(out.audio)
}

/** Liga o fechamento/aborto da conexão HTTP do cliente a um AbortController (sem disparar no EOF normal do body POST). */
function criarSinalRequisicao(req: IncomingMessage, res: ServerResponse) {
  const ac = new AbortController()
  const abortar = () => { if (!ac.signal.aborted) ac.abort() }
  const aoFecharReq = () => { if (!req.complete) abortar() }
  const aoFecharRes = () => { if (!res.writableEnded) abortar() }
  req.on('aborted', abortar)
  req.on('close', aoFecharReq)
  res.on('close', aoFecharRes)
  return {
    ac,
    limpar() {
      req.off('aborted', abortar)
      req.off('close', aoFecharReq)
      res.off('close', aoFecharRes)
    },
  }
}

function sanitizarSaude(info: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(info)) {
    if (CHAVE_SECRETA_RE.test(k)) continue
    out[k] = v
  }
  return out
}

const texto = (x: unknown, max: number) => (typeof x === 'string' ? x : '').slice(0, max)
const num = (x: unknown, min: number, max: number, padrao: number) => { const n = Number(x); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : padrao }

/** Valida o pedido do aparelho (tamanhos, tipos). Nada daqui entra no prompt sem passar por este filtro. */
export function lerPedido(o: Record<string, unknown>): PedidoTurnoVoz | string {
  const turno = texto(o.turno, 64)
  if (!TURNO_RE.test(turno)) return 'turno inválido'
  const nivel = (LEVELS as readonly string[]).includes(o.nivel as string) ? o.nivel as Level : 'A1'
  const camadas = (o.camadas ?? {}) as Record<string, unknown>
  const sug = Array.isArray(o.sugestoesMostradas) ? o.sugestoesMostradas.slice(0, 3) : []
  let interrompeu: PedidoTurnoVoz['interrompeu']
  if (o.interrompeu && typeof o.interrompeu === 'object') {
    const it = o.interrompeu as Record<string, unknown>
    const itTurno = texto(it.turno, 64)
    if (TURNO_RE.test(itTurno)) {
      const trechoOuvido = texto(it.trechoOuvido, 300).trim()
      interrompeu = {
        turno: itTurno,
        falasOuvidas: Math.floor(num(it.falasOuvidas, 0, 20, 0)),
        ...(trechoOuvido ? { trechoOuvido } : {}),
      }
    }
  }
  return {
    turno, cidade: texto(o.cidade, 20), npc: texto(o.npc, 20), entrada: texto(o.entrada, 300), nivel,
    hora: num(o.hora, 0, 23.99, 12), tJogo: num(o.tJogo, 0, 9e15, 0), dinheiro: num(o.dinheiro, 0, 1e7, 0),
    missao: texto(o.missao, 160), revisar: (Array.isArray(o.revisar) ? o.revisar : []).slice(0, 4).map(x => texto(x, 30)).filter(Boolean),
    camadas: { rom: camadas.rom !== false, pt: camadas.pt !== false },
    sugestoesMostradas: sug.map(s => ({ orig: texto((s as Record<string, unknown>)?.orig, 120), rom: texto((s as Record<string, unknown>)?.rom, 160), pt: texto((s as Record<string, unknown>)?.pt, 160) })),
    ...(o.canal === 'fala' ? { canal: 'fala' as const } : {}),
    ...(o.modoVoz === true ? { modoVoz: true } : {}),
    ...(interrompeu ? { interrompeu } : {}),
  }
}

const ITEM_VALIDO = /^(?:[a-z]{2,3}\.(?:can|gram|voc|esc|pron|hab|lex)\.\S{1,90}|[vxm]:[a-z]{2,3}:.{1,90})$/u
const CANAIS: readonly CanalEvidencia[] = ['leitura', 'escuta', 'fala', 'escrita', 'escolha']

/**
 * Evidências que o aparelho manda (prática do Caderno, cena de missão, revisão, turno feito sem rede): tipos e
 * tamanhos conferidos, relógio nunca no futuro, e nível coerente com o modo (ajuda nunca vira recuperação).
 * Sem `tentativa` não entra: é ela que impede a mesma ação de contar duas vezes.
 */
export function lerEvidencias(raw: unknown, agora: number): Evidencia[] {
  const out: Evidencia[] = []
  for (const x of (Array.isArray(raw) ? raw : []).slice(0, 400)) {
    const o = (x ?? {}) as Record<string, unknown>
    const item = texto(o.item, 100), tentativa = texto(o.tentativa, 100)
    if (!ITEM_VALIDO.test(item) || !/^[\w:#.@-]{6,100}$/.test(tentativa)) continue
    const modo: ModoEvidencia = o.modo === 'autonoma' || o.modo === 'assistida' ? o.modo : 'exposicao'
    const iniciativa = o.iniciativa === 'jogador' ? 'jogador' as const : 'npc' as const
    const t = num(o.t, 1_500_000_000_000, agora + 600_000, agora)
    const canal = CANAIS.find(c => c === o.canal), origem = ORIGENS.find(g => g === o.origem)
    out.push({
      item, tentativa, id: texto(o.id, 120) || `${tentativa}#${out.length}`, t, iniciativa, modo,
      nivel: modo === 'autonoma' ? (o.nivel === 'reutilizado' ? 'reutilizado' : 'recuperado') : modo === 'assistida' ? 'entendido' : o.nivel === 'entendido' ? 'entendido' : 'visto',
      apoios: (Array.isArray(o.apoios) ? o.apoios : []).slice(0, 8).map(a => texto(a, 24)).filter(Boolean),
      onde: texto(o.onde, 120), npc: texto(o.npc, 40), trecho: texto(o.trecho, 300), conversa: texto(o.conversa, 60),
      origem: origem ?? 'conversa' as OrigemEvidencia, canal: canal ?? (iniciativa === 'jogador' ? 'escrita' : 'leitura'),
      ...(typeof o.lang === 'string' && /^[a-z]{2,3}$/.test(o.lang) ? { lang: o.lang } : {}),
      ...(typeof o.objetivo === 'string' && ITEM_VALIDO.test(o.objetivo) ? { objetivo: o.objetivo } : {}),
      ...(typeof o.resolveu === 'boolean' ? { resolveu: o.resolveu } : {}),
      ...(o.acao ? { acao: texto(o.acao, 30) } : {}), ...(o.pista ? { pista: texto(o.pista, 200) } : {}),
      ...(o.natural ? { natural: texto(o.natural, 300) } : {}), ...(o.rotulo ? { rotulo: texto(o.rotulo, 80) } : {}), ...(o.pt ? { pt: texto(o.pt, 120) } : {}),
    })
  }
  return out
}

/**
 * Aplica evidências à conta, uma vez por tentativa: reenvio, dois aparelhos ao mesmo tempo e reinício do
 * servidor não contam de novo (a lista de tentativas vistas mora no livro, gravado junto com a conta).
 * "Reutilizado" é conferido contra a conta, não contra o que o aparelho sabia quando estava sem rede.
 */
export function aceitarEvidencias(c: Conta, evs: readonly Evidencia[]): { aceitas: string[]; repetidas: string[] } {
  const aceitas = new Set<string>(), repetidas = new Set<string>()
  for (const lang of new Set(evs.map(langDe))) {
    const livro = livroDaConta(c, lang)
    const doIdioma = evs.filter(e => langDe(e) === lang)
    const novas = tentativasNovas(livro, doIdioma)
    const grupos = new Map<string, Evidencia[]>()
    for (const e of doIdioma) {
      const k = tentativaDe(e)
      if (!novas.has(k)) { repetidas.add(k); continue }
      aceitas.add(k)
      grupos.set(k, [...(grupos.get(k) ?? []), e])
    }
    for (const grupo of [...grupos.values()].sort((a, b) => a[0].t - b[0].t)) {
      for (const e of grupo) if (e.modo === 'autonoma') e.nivel = nivelAutonomo(c.partida.registro, lang, e.item, e.npc, e.onde)
      registrar(c.partida.registro, registrarNoLivro(livro, grupo))
    }
  }
  return { aceitas: [...aceitas], repetidas: [...repetidas] }
}

/** Partida como o aparelho a espelha: índice inteiro, só a ponta da janela de evidências e nenhum turno guardado. */
export function partidaDoAparelho(p: Partida): Partida {
  const resta = new Map<string, number>()
  const evidencias = [...p.registro.evidencias].reverse().filter(e => {
    const n = resta.get(langDe(e)) ?? JANELA_DO_APARELHO
    resta.set(langDe(e), n - 1)
    return n > 0
  }).reverse()
  return { ...p, turnos: {}, registro: { ...p.registro, evidencias } }
}

export function criarApp(d: DepsApp) {
  const ritmo = new Map<string, number[]>()
  const ritmoStt = new Map<string, number[]>()
  /** Mapa secundário em memória para `(cidade, npc)` de turnos recentes (além do metadado gravado em `p.turnos`). */
  const metaTurnos = new Map<string, { cidade: string; npc: string }>()
  const limite = d.turnosPorMinuto ?? 30
  const catalogo = d.catalogoVozes ?? CATALOGO_VOZES_PADRAO
  const setCookie = (token: string) => `${COOKIE}=${token}; Path=/jogo/; HttpOnly; SameSite=Lax; Max-Age=${400 * 86400}${d.cookieSeguro === false ? '' : '; Secure'}`

  function guardarMetaTurno(contaId: string, turno: string, cidade: string, npc: string) {
    const k = `${contaId}:${turno}`
    metaTurnos.delete(k)
    metaTurnos.set(k, { cidade, npc })
    if (metaTurnos.size > 1000) {
      const primeiro = metaTurnos.keys().next().value as string | undefined
      if (primeiro) metaTurnos.delete(primeiro)
    }
  }

  function donoDoTurno(contaId: string, turno: string, salvo: TurnoGuardadoServidor): { cidade: string; npc: string } | null {
    if (salvo.cidade && salvo.npc) return { cidade: salvo.cidade, npc: salvo.npc }
    const emMem = metaTurnos.get(`${contaId}:${turno}`)
    if (emMem) return emMem
    const npcEv = salvo.resultado.evidencias.find(e => e.npc)?.npc
    if (npcEv) {
      for (const [cidade, fichas] of Object.entries(d.mundo.fichas)) {
        if (fichas[npcEv]) return { cidade, npc: npcEv }
      }
    }
    return null
  }

  async function sessaoOuNova(req: IncomingMessage, nomeAparelho: string) {
    const s = await d.armazem.sessao(cookie(req))
    if (s) return { sessao: s, novoCookie: null as string | null }
    const c = await d.armazem.criarConta()
    const { token, sessao } = await d.armazem.criarSessao(c.id, nomeAparelho)
    return { sessao, novoCookie: setCookie(token) }
  }

  /** O que o aparelho trouxe ao se ligar à conta: partida feita sem rede, vocabulário e tentativas na fila. */
  function juntar(c: Conta, b: Record<string, unknown>) {
    if (b.partida) juntarPartidas(c.partida, normalizarPartida(b.partida), novas => { for (const lang of new Set(novas.map(langDe))) registrarNoLivro(livroDaConta(c, lang), novas) })
    if (b.vocab) c.vocab = mergeVocab(c.vocab, normalizeVocabStore(b.vocab))
    return aceitarEvidencias(c, lerEvidencias(b.evidencias, d.agora()).filter(idiomaDoJogo))
  }
  /** Só idiomas que o jogo tem (currículo publicado): o aparelho não cria livro de idioma inventado. */
  const idiomaDoJogo = (e: Evidencia) => Boolean(d.mundo.itens[langDe(e)])

  return async function (req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', 'http://x')
    const rota = url.pathname.replace(/^\/jogo\/api/, '')
    const { ac, limpar } = criarSinalRequisicao(req, res)
    try {
      if (req.method === 'GET' && rota === '/saude') {
        return json(res, 200, {
          ok: true,
          ...sanitizarSaude(d.info),
          ttsConfigurado: Boolean(d.tts),
          ttsModelo: d.tts?.modelo ?? catalogo.MODELO_TTS_CONVERSA,
          sttConfigurado: Boolean(d.stt),
        })
      }

      // Catálogo de vozes por cidade: leitura pública sem vazar segredos.
      if (req.method === 'GET' && rota === '/conversa/vozes') {
        const cidade = texto(url.searchParams.get('cidade'), 20).trim().toLowerCase()
        if (!/^[a-z0-9_-]{1,20}$/.test(cidade)) return json(res, 400, { ok: false, erro: 'cidade inválida' })
        return json(res, 200, {
          ok: true,
          modelo: d.tts?.modelo ?? catalogo.MODELO_TTS_CONVERSA,
          ttsDisponivel: Boolean(d.tts),
          cidade,
          vozes: catalogo.vozesDaCidade(cidade),
        })
      }

      // Conta: cria na primeira visita (cookie); o aparelho manda o save local para não perder progresso.
      if (req.method === 'POST' && rota === '/conta') {
        const b = await corpo(req, MAX_CORPO_CONTA) as Record<string, unknown>
        const { sessao, novoCookie } = await sessaoOuNova(req, texto(b.aparelho, 40) || 'aparelho')
        let sinc = { aceitas: [] as string[], repetidas: [] as string[] }
        const conta = await d.armazem.alterar(sessao.conta, c => {
          sinc = juntar(c, b)
          const ap = c.aparelhos.find(a => a.id === sessao.aparelho)
          if (ap) ap.visto = d.agora()
          return c
        })
        return json(res, 200, { conta: conta.id, aparelho: sessao.aparelho, aparelhos: conta.aparelhos.length, partida: partidaDoAparelho(conta.partida), vocab: conta.vocab, ...sinc }, novoCookie ? { 'set-cookie': novoCookie } : {})
      }

      const sessao = await d.armazem.sessao(cookie(req))
      if (rota === '/conta/vincular' && req.method === 'POST') {
        const b = await corpo(req, MAX_CORPO_CONTA) as Record<string, unknown>
        const conta = await d.armazem.usarCodigo(texto(b.codigo, 12), d.agora())
        if (!conta) return json(res, 404, { erro: 'código inválido ou vencido' })
        const { token } = await d.armazem.criarSessao(conta, texto(b.aparelho, 40) || 'aparelho')
        let sinc = { aceitas: [] as string[], repetidas: [] as string[] }
        const c = await d.armazem.alterar(conta, c => { sinc = juntar(c, b); return c })
        return json(res, 200, { conta, aparelhos: c.aparelhos.length, partida: partidaDoAparelho(c.partida), vocab: c.vocab, ...sinc }, { 'set-cookie': setCookie(token) })
      }
      if (!sessao) return json(res, 401, { erro: 'sem sessão' })

      if (req.method === 'POST' && rota === '/conta/codigo') return json(res, 200, { codigo: await d.armazem.criarCodigo(sessao.conta, d.agora()), validoMin: 10 })
      if (req.method === 'GET' && rota === '/conta/partida') {
        const c = await d.armazem.ler(sessao.conta)
        return json(res, 200, { conta: sessao.conta, partida: c ? partidaDoAparelho(c.partida) : undefined, vocab: c?.vocab })
      }
      // Meu progresso (Caderno): o aparelho manda as tentativas que fez (prática, cena, revisão, turno sem rede)…
      if (req.method === 'POST' && rota === '/conta/progresso/evidencias') {
        const b = await corpo(req, MAX_CORPO_EVIDENCIAS) as Record<string, unknown>
        const evs = lerEvidencias(b.evidencias, d.agora()).filter(idiomaDoJogo)
        const r = await d.armazem.alterar(sessao.conta, c => aceitarEvidencias(c, evs))
        return json(res, 200, { ok: true, ...r })
      }
      // …e lê o que a conta sabe do idioma: índice inteiro (compacto), o que mudou em 7 e 30 dias e as habilidades.
      if (req.method === 'GET' && rota.startsWith('/conta/progresso')) {
        const c = await d.armazem.ler(sessao.conta)
        if (!c) return json(res, 404, { erro: 'conta sumiu' })
        const lang = texto(url.searchParams.get('lang'), 4)
        if (!/^[a-z]{2,3}$/.test(lang)) return json(res, 400, { erro: 'idioma inválido' })
        const livro = c.livros[lang] ?? livroVazio(lang)
        const indice = c.partida.registro.indice?.[lang] ?? {}
        if (rota === '/conta/progresso') {
          return json(res, 200, {
            conta: sessao.conta, lang, indice, hab: livro.hab, tentativas: livro.tentativas, evidencias: livro.evidencias,
            resumo: { 7: resumoPeriodo(livro, d.agora(), 7), 30: resumoPeriodo(livro, d.agora(), 30) },
            erros: (c.partida.registro.erros ?? []).filter(e => e.lang === lang), segundos: c.partida.registro.segundos[lang] ?? 0,
          })
        }
        // Ficha de um item: marcos com o trecho que os prova e exemplos (continuam aqui depois que a janela anda).
        if (rota === '/conta/progresso/item') {
          const id = texto(url.searchParams.get('id'), 140)
          return json(res, 200, { lang, id, indice: indice[id] ?? null, detalhe: livro.itens[id] ?? null })
        }
        if (rota === '/conta/progresso/historico') {
          const antes = Number(url.searchParams.get('antes')), origem = ORIGENS.find(o => o === url.searchParams.get('origem'))
          return json(res, 200, { lang, ...paginaDoHistorico(livro, {
            limite: num(url.searchParams.get('limite') ?? undefined, 1, 60, 20), ...(Number.isFinite(antes) && antes > 0 ? { antes } : {}),
            ...(origem ? { origem } : {}), ...(url.searchParams.get('item') ? { item: texto(url.searchParams.get('item'), 140) } : {}),
          }) })
        }
      }
      // Registro da partida contra o currículo: itens, fontes, evidência, lacunas, viagem e prova; resumos persistidos.
      if (req.method === 'GET' && rota === '/conta/caderno') {
        const c = await d.armazem.ler(sessao.conta)
        const lang = texto(url.searchParams.get('lang'), 4) || 'ja'
        if (!c) return json(res, 404, { erro: 'conta sumiu' })
        return json(res, 200, {
          conta: sessao.conta, aparelhos: c.aparelhos.map(a => a.nome),
          caderno: caderno(c.partida.registro, d.mundo.itens[lang] ?? [], lang, d.mundo.percursos[lang]),
          relacoes: c.partida.relacoes, conversas: c.partida.conversas.slice(-20),
        })
      }
      if (req.method === 'PUT' && rota === '/conta/vocab') {
        const b = await corpo(req) as Record<string, unknown>
        const vocab = await d.armazem.alterar(sessao.conta, c => (c.vocab = mergeVocab(c.vocab, normalizeVocabStore(b.vocab))))
        return json(res, 200, { vocab })
      }

      if (req.method === 'POST' && rota === '/conversa/turno') {
        const b = await corpo(req) as Record<string, unknown>
        const ped = lerPedido(b)
        if (typeof ped === 'string') return json(res, 400, { erro: ped })
        const fichas = d.mundo.fichas[ped.cidade]
        if (!fichas?.[ped.npc]) return json(res, 404, { erro: 'morador sem conversa livre' })
        const lang = fichas[ped.npc].lang
        const xa = Number(req.headers['x-agora'])
        const agora = d.relogioTeste && Number.isFinite(xa) && xa > 0 ? xa : d.agora()
        const janela = (ritmo.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limite) return json(res, 429, { erro: 'devagar' })
        ritmo.set(sessao.conta, [...janela, agora])

        const modeloComSinal: ModeloComSinal = (c, opts) => {
          const sig = c.signal ?? opts?.signal ?? ac.signal
          return d.modelo({ ...c, signal: sig }, { signal: sig })
        }

        const resultado = await d.armazem.alterar(sessao.conta, async c => {
          if (ac.signal.aborted) throw new ErroAbortado()
          const adiarEscutaFallback = Boolean(ped.modoVoz && !temEscutaNativaNoCore())
          const evLenAntes = adiarEscutaFallback ? c.partida.registro.evidencias.length : 0
          const indiceAntes = adiarEscutaFallback ? structuredClone(c.partida.registro.indice ?? {}) : undefined

          const r = await processarTurno(c.partida, ped, { fichas, percurso: d.mundo.percursos[lang], itens: d.mundo.itens[lang], agora, modelo: modeloComSinal })
          if (ac.signal.aborted) throw new ErroAbortado()

          const salvo = c.partida.turnos[ped.turno] as TurnoGuardadoServidor | undefined
          if (salvo) {
            salvo.cidade = ped.cidade
            salvo.npc = ped.npc
          }

          if (!r.repetido) {
            if (adiarEscutaFallback) {
              // Em modo voz (antes de t1), exposições `visto` das falas novas do NPC só entram após `/conversa/escuta`.
              const confirmadas = r.evidencias.filter(e => !(e.iniciativa === 'npc' && e.nivel === 'visto'))
              c.partida.registro.evidencias.length = evLenAntes
              c.partida.registro.indice = indiceAntes
              registrar(c.partida.registro, confirmadas)
              r.evidencias = confirmadas
              if (salvo) salvo.resultado.evidencias = confirmadas
              const conv = [...c.partida.conversas].reverse().find(cv => cv.npc === ped.npc && cv.cidade === ped.cidade)
              if (conv) {
                const itensConfirmados = new Set(confirmadas.map(e => e.item))
                conv.revisar = conv.revisar.filter(id => itensConfirmados.has(id) || c.partida.registro.evidencias.some(e => e.item === id))
              }
              registrarNoLivro(livroDaConta(c, lang), confirmadas)
            } else {
              // O turno já entrou no índice (motor); aqui entra no livro da conta. Turno repetido não entra de novo.
              registrarNoLivro(livroDaConta(c, lang), r.evidencias)
            }
          }
          return r
        })

        guardarMetaTurno(sessao.conta, ped.turno, ped.cidade, ped.npc)
        const vozNpc = catalogo.vozDoNpc(ped.cidade, ped.npc)
        if (ped.modoVoz && d.tts && vozNpc && resultado.resposta.fala[0]?.orig) {
          d.tts.preAquecer?.({
            texto: resultado.resposta.fala[0].orig,
            voiceId: vozNpc.voiceId,
            languageCode: catalogo.languageCodeParaTts(lang),
            chavePrefetch: `${sessao.conta}:${ped.turno}:0`,
          })
        }

        return json(res, 200, {
          ok: true,
          resultado,
          voz: {
            disponivel: Boolean(d.tts && vozNpc),
            voiceId: vozNpc?.voiceId ?? null,
            modelo: d.tts?.modelo ?? catalogo.MODELO_TTS_CONVERSA,
            falas: resultado.resposta.fala.length,
          },
        })
      }

      // Áudio TTS da fala validada `fala[i].orig` do turno guardado na conta (nunca aceita texto arbitrário do navegador).
      if (req.method === 'GET' && rota === '/conversa/voz') {
        const turno = texto(url.searchParams.get('turno'), 64)
        const iRaw = url.searchParams.get('i')
        if (!TURNO_RE.test(turno)) return json(res, 400, { ok: false, erro: 'turno inválido' })
        if (iRaw === null || !/^\d{1,3}$/.test(iRaw)) return json(res, 400, { ok: false, erro: 'índice inválido' })
        const indice = Number(iRaw)

        const conta = await d.armazem.ler(sessao.conta)
        const salvo = conta?.partida.turnos[turno] as TurnoGuardadoServidor | undefined
        const fala = salvo?.resultado.resposta.fala[indice]
        if (!salvo || !fala?.orig) return json(res, 404, { erro: 'fala não encontrada' })

        const dono = donoDoTurno(sessao.conta, turno, salvo)
        if (!dono) return json(res, 404, { erro: 'fala não encontrada' })
        const vozNpc = catalogo.vozDoNpc(dono.cidade, dono.npc)
        if (!d.tts || !vozNpc) return json(res, 503, { ok: false, erro: 'tts-indisponivel' })

        const lang = d.mundo.fichas[dono.cidade]?.[dono.npc]?.lang ?? vozNpc.lang
        try {
          const out = await d.tts.sintetizar({
            texto: fala.orig,
            voiceId: vozNpc.voiceId,
            languageCode: catalogo.languageCodeParaTts(lang),
            chavePrefetch: indice === 0 ? `${sessao.conta}:${turno}:0` : undefined,
            signal: ac.signal,
          })
          if (ac.signal.aborted) return
          return responderAudio(req, res, out)
        } catch {
          if (ac.signal.aborted) return
          return json(res, 503, { ok: false, erro: 'tts-indisponivel' })
        }
      }

      // Amostra oficial do catálogo (SOMENTE `registro.fraseTeste`), cache persistente em `DADOS/voz-amostras/`.
      if (req.method === 'GET' && rota === '/conversa/voz/amostra') {
        const cidade = texto(url.searchParams.get('cidade'), 20).trim().toLowerCase()
        const npc = texto(url.searchParams.get('npc'), 20).trim().toLowerCase()
        const candRaw = url.searchParams.get('candidata')
        if (!/^[a-z0-9_-]{1,20}$/.test(cidade) || !/^[a-z0-9_-]{1,20}$/.test(npc)) {
          return json(res, 400, { ok: false, erro: 'parâmetros inválidos' })
        }
        if (candRaw !== null && candRaw !== '' && !/^\d{1,2}$/.test(candRaw)) {
          return json(res, 400, { ok: false, erro: 'candidata inválida' })
        }
        const idx = candRaw ? Number(candRaw) : 0
        const registro = catalogo.vozDoNpc(cidade, npc)
        const candidata = registro ? catalogo.candidataDoNpc(cidade, npc, idx) : null
        if (!registro || !registro.fraseTeste || !candidata) return json(res, 404, { erro: 'amostra não encontrada' })
        if (!d.tts) return json(res, 503, { ok: false, erro: 'tts-indisponivel' })

        try {
          const out = await d.tts.sintetizar({
            texto: registro.fraseTeste,
            voiceId: candidata.voiceId,
            languageCode: catalogo.languageCodeParaTts(registro.lang),
            amostra: true,
            chaveAmostra: `${cidade}-${npc}-${idx}`,
            signal: ac.signal,
          })
          if (ac.signal.aborted) return
          return responderAudio(req, res, out)
        } catch {
          if (ac.signal.aborted) return
          return json(res, 503, { ok: false, erro: 'tts-indisponivel' })
        }
      }

      // Registro honesto de escuta: grava apenas os índices efetivamente ouvidos (nunca o trecho cortado).
      if (req.method === 'POST' && rota === '/conversa/escuta') {
        const b = await corpo(req) as Record<string, unknown>
        const turno = texto(b.turno, 64)
        const cidade = texto(b.cidade, 20)
        const npc = texto(b.npc, 20)
        if (!TURNO_RE.test(turno)) return json(res, 400, { erro: 'turno inválido' })
        if (!Array.isArray(b.indicesOuvidos)) return json(res, 400, { erro: 'indicesOuvidos inválido' })
        const indicesOuvidos = [...new Set(
          b.indicesOuvidos
            .slice(0, 20)
            .map(n => Number(n))
            .filter(n => Number.isInteger(n) && n >= 0 && n < 20),
        )].sort((a, b2) => a - b2)
        const fichas = d.mundo.fichas[cidade]
        if (!fichas?.[npc]) return json(res, 404, { erro: 'morador sem conversa livre' })
        const lang = fichas[npc].lang
        const cortada = b.cortada === true
        const trechoOuvido = texto(b.trechoOuvido, 300).trim()
        const xa = Number(req.headers['x-agora'])
        const agora = d.relogioTeste && Number.isFinite(xa) && xa > 0 ? xa : d.agora()

        const resEscuta = await d.armazem.alterar(sessao.conta, c => {
          const salvo = c.partida.turnos[turno] as TurnoGuardadoServidor | undefined
          if (!salvo) return null
          const dono = donoDoTurno(sessao.conta, turno, salvo)
          if (dono && (dono.cidade !== cidade || dono.npc !== npc)) return null
          const r = registrarEscutaTurnoCompat(
            c.partida,
            { turno, cidade, npc, indicesOuvidos, ...(cortada ? { cortada } : {}), ...(trechoOuvido ? { trechoOuvido } : {}) },
            { fichas, percurso: d.mundo.percursos[lang], itens: d.mundo.itens[lang], agora },
          )
          if (!r.repetido && r.evidencias.length) registrarNoLivro(livroDaConta(c, lang), r.evidencias)
          return r
        })
        if (!resEscuta) return json(res, 404, { erro: 'turno não encontrado' })
        return json(res, 200, { ok: true, evidencias: resEscuta.evidencias, repetido: resEscuta.repetido })
      }

      // STT opcional no servidor (ElevenLabs Scribe): aceita áudio binário até 512 KiB; 503 limpo quando desligado.
      if (req.method === 'POST' && rota === '/conversa/transcrever') {
        const mimeBase = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
        if (!AUDIO_MIMES_ACEITOS.has(mimeBase)) {
          return json(res, 415, { ok: false, erro: 'formato-nao-suportado' })
        }
        const audio = await lerBytes(req, MAX_CORPO_AUDIO, ac.signal)
        if (audio.length === 0) return json(res, 400, { ok: false, erro: 'audio-vazio' })
        if (!d.stt) return json(res, 503, { ok: false, erro: 'stt-indisponivel' })

        const agora = d.agora()
        const janela = (ritmoStt.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limite * 2) return json(res, 429, { ok: false, erro: 'devagar' })
        ritmoStt.set(sessao.conta, [...janela, agora])

        const lang = texto(url.searchParams.get('lang'), 8).trim()
        const hint = texto(url.searchParams.get('hint'), 64).trim()
        try {
          const r = await d.stt.transcrever({
            audio,
            contentType: mimeBase,
            lang: lang || undefined,
            hint: hint || undefined,
            signal: ac.signal,
          })
          if (ac.signal.aborted) return
          return json(res, 200, { ok: true, texto: r.texto, latenciaMs: r.latenciaMs, idioma: r.idioma, origem: 'servidor' })
        } catch {
          if (ac.signal.aborted) return
          return json(res, 503, { ok: false, erro: 'stt-indisponivel' })
        }
      }

      return json(res, 404, { erro: 'rota desconhecida' })
    } catch (e) {
      if (e instanceof ErroAbortado || ac.signal.aborted) return
      if (e instanceof ErroHttp) return json(res, e.status, { ok: false, erro: e.message })
      return json(res, 500, { erro: String(e).slice(0, 200) })
    } finally {
      limpar()
    }
  }
}
