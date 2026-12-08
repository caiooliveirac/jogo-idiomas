// API da conversa livre (servidor do magalu, atrás do nginx em /jogo/api/).
// A conta é identificada pela sessão (cookie HttpOnly). Antes de cada resposta o servidor carrega a ficha
// publicada, a partida da conta e monta o contexto curto; o aparelho só manda o turno.
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  executarAssistenteLocal, IDIOMAS_ORIGEM_MANUAIS,
  type ContextoCenaAssistente, type FuncaoAssistente, type IdiomaOrigem, type PedidoAssistente, type TomResposta,
} from '../src/core/conversa/assistente.ts'
import {
  estatisticasAjudas, FUNCOES_AJUDA, juntarMemoriasAjudas, memoriaAjudasVazia,
  normalizarMemoriaAjudas, registrarEventosAjuda, registrarTurnosElegiveis,
  type EventoAjuda, type FiltroAjudas, type MemoriaAjudas, type TurnoElegivel,
} from '../src/core/conversa/memoria-ajudas.ts'
import { juntarPartidas, normalizarPartida, processarTurno, type Modelo } from '../src/core/conversa/turno.ts'
import type { AjudasDoTurno, Fala, Ficha, Percurso, PedidoTurno } from '../src/core/conversa/tipos.ts'
import type { ItemCurriculo } from '../src/core/curriculo.ts'
import { LEVELS, type Level } from '../src/core/types.ts'
import { mergeVocab, normalizeVocabStore } from '../src/core/vocab.ts'
import { livroDaConta, type Armazem, type Conta, type Sessao } from './armazem.ts'
import type { IdentidadeAccess, VerificadorAccess } from './access.ts'
import { mesclarSaves, normalizarSaveConta } from './save-conta.ts'
import { caderno } from '../src/core/conversa/caderno.ts'
import { APOIO_POR_FUNCAO_AJUDA, nivelAutonomo, registrar } from '../src/core/conversa/motor.ts'
import type { CanalEvidencia, Evidencia, ModoEvidencia, OrigemEvidencia } from '../src/core/conversa/tipos.ts'
import type { Partida } from '../src/core/conversa/turno.ts'
import { langDe, livroVazio, ORIGENS, paginaDoHistorico, registrarNoLivro, resumoPeriodo, tentativaDe, tentativasNovas } from '../src/core/conversa/livro.ts'
import type { AssistenteModelo } from './modelo.ts'
import type { Voz } from './voz.ts'
import { vozDoMorador } from './vozes.ts'

export interface Mundo { fichas: Record<string, Record<string, Ficha>>; percursos: Record<string, Percurso>; itens: Record<string, readonly ItemCurriculo[]> }

export interface DepsApp {
  armazem: Armazem
  modelo: Modelo
  mundo: Mundo
  agora(): number
  info: Record<string, unknown>
  /** Teto de turnos por conta por minuto. */
  turnosPorMinuto?: number
  cookieSeguro?: boolean
  /** Só em serviço de teste/comparação: aceita o cabeçalho x-agora (ms) como relógio do turno. */
  relogioTeste?: boolean
  /** Voz dos moradores (ElevenLabs, server/voz.ts). Sem ela a conversa segue em texto. */
  voz?: Voz
  /** Teto de falas pedidas por conta por minuto. */
  falasPorMinuto?: number
  /** Verificador criptográfico do Cloudflare Access (server/access.ts). Opcional; inativo sem env. */
  access?: VerificadorAccess
  /** Modelo do assistente (tradutor + 6 ajudas + naturalidade). Sem ele ou em falha cai para executarAssistenteLocal. */
  assistenteModelo?: AssistenteModelo
  /** Teto de chamadas ao assistente por conta por minuto. */
  assistentePorMinuto?: number
}

const COOKIE = 'jogo_sessao'
const MAX_CORPO = 64 * 1024
/** Conta e vínculo trazem a partida feita sem rede (relações, conversas, save); evidências vêm em lotes pequenos. */
const MAX_CORPO_CONTA = 512 * 1024
const MAX_CORPO_SAVE = 512 * 1024
const MAX_CORPO_EVIDENCIAS = 256 * 1024
/** Evidências cruas por idioma que o aparelho espelha (o índice vai inteiro; o detalhe ele pede por item). */
const JANELA_DO_APARELHO = 300

class ErroHttp extends Error {
  status: number
  constructor(status: number, msg: string) {
    super(msg)
    this.status = status
  }
}

function cookie(req: IncomingMessage): string {
  const c = req.headers.cookie ?? ''
  return c.split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) ?? ''
}

async function corpo(req: IncomingMessage, max = MAX_CORPO): Promise<Record<string, unknown>> {
  let n = 0
  const partes: Buffer[] = []
  for await (const p of req) { n += (p as Buffer).length; if (n > max) throw new ErroHttp(413, 'corpo grande demais'); partes.push(p as Buffer) }
  const txt = Buffer.concat(partes).toString('utf8')
  if (!txt) return {}
  let parsed: unknown
  try { parsed = JSON.parse(txt) } catch { throw new ErroHttp(400, 'json inválido') }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new ErroHttp(400, 'corpo inválido')
  return parsed as Record<string, unknown>
}

function json(res: ServerResponse, status: number, dado: unknown, extra: Record<string, string> = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra })
  res.end(JSON.stringify(dado))
}

const texto = (x: unknown, max: number) => (typeof x === 'string' ? x : '').slice(0, max)
const num = (x: unknown, min: number, max: number, padrao: number) => { const n = Number(x); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : padrao }

/** Valida o pedido do aparelho (tamanhos, tipos). Nada daqui entra no prompt sem passar por este filtro. */
export function lerPedido(o: Record<string, unknown>): PedidoTurno | string {
  const turno = texto(o.turno, 64)
  if (!/^[\w-]{8,64}$/.test(turno)) return 'turno inválido'
  const nivel = (LEVELS as readonly string[]).includes(o.nivel as string) ? o.nivel as Level : 'A1'
  const camadas = (o.camadas ?? {}) as Record<string, unknown>
  const sug = Array.isArray(o.sugestoesMostradas) ? o.sugestoesMostradas.slice(0, 3) : []
  let ajudasDoTurno: AjudasDoTurno | undefined
  if (o.ajudasDoTurno && typeof o.ajudasDoTurno === 'object' && !Array.isArray(o.ajudasDoTurno)) {
    const rawAj = o.ajudasDoTurno as Record<string, unknown>
    const exposicoes = (Array.isArray(rawAj.exposicoes) ? rawAj.exposicoes : []).slice(0, 16).map(x => {
      const e = (x ?? {}) as Record<string, unknown>
      const rawFuncao = texto(e.funcao, 30)
      const funcao = rawFuncao === 'simplificar' ? 'traduzir' : rawFuncao
      const txt = texto(e.texto, 240).trim()
      if (!funcao || !txt) return null
      if (!Object.prototype.hasOwnProperty.call(APOIO_POR_FUNCAO_AJUDA, funcao) && !(FUNCOES_AJUDA as readonly string[]).includes(funcao)) return null
      return { funcao, texto: txt }
    }).filter((x): x is { funcao: string; texto: string } => x !== null)
    const intencoesConsultadas = (Array.isArray(rawAj.intencoesConsultadas) ? rawAj.intencoesConsultadas : [])
      .slice(0, 8)
      .map(x => texto(x, 30))
      .filter(f => (FUNCOES_AJUDA as readonly string[]).includes(f))
    if (exposicoes.length || intencoesConsultadas.length) {
      ajudasDoTurno = {
        exposicoes,
        ...(intencoesConsultadas.length ? { intencoesConsultadas } : {}),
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
    ...(texto(o.enredo, 400) ? { enredo: texto(o.enredo, 400) } : {}),
    assuntos: (Array.isArray(o.assuntos) ? o.assuntos : []).slice(0, 8).map(x => texto(x, 100)).filter(id => /^[a-z]{2,3}\.can\.[a-z0-9-]+$/.test(id)),
    ...(o.voz === true ? { voz: true } : {}),
    ...(ajudasDoTurno ? { ajudasDoTurno } : {}),
  }
}

const MAX_TEXTO_VOZ_ASSISTENTE = 220

export const TIPOS_ASSISTENTE_API = [
  'traduzir', 'simplificar', 'entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar', 'naturalidade',
] as const
export type TipoAssistenteApi = (typeof TIPOS_ASSISTENTE_API)[number]

export interface EntradaPedidoAssistente {
  tipo: TipoAssistenteApi
  acao: FuncaoAssistente
  cidade: string
  npc: string
  nivel: Level
  rascunho: string
  simplificar: boolean
  idiomaOrigem: IdiomaOrigem
  selInicio?: number
  selFim?: number
  ultimaFala?: Fala
  traducaoAnterior?: Fala
  falaEnsaio?: Fala
  transcricao?: string
  microfoneDisponivel?: boolean
  historico?: { quem: 'jogador' | 'npc'; texto: string }[]
  intencao?: string
  tom?: TomResposta
  situacao?: string
  periodo?: 'manha' | 'tarde' | 'noite'
}

const ALIAS_TOM: Record<string, TomResposta> = {
  casual: 'casual', 'mais-casual': 'casual', 'mais-informal': 'casual',
  educado: 'educado', 'mais-educado': 'educado',
  direto: 'direto', 'mais-direto': 'direto', 'mais-curto': 'direto',
}

function lerFalaOpcional(x: unknown): Fala | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined
  const u = x as Record<string, unknown>
  const orig = texto(u.orig, 240)
  return orig ? { orig, rom: texto(u.rom, 260), pt: texto(u.pt, 260) } : undefined
}

/** Valida o pedido de `/conversa/assistente` (aceita tanto `tipo`/campos HTTP quanto `acao`/campos de `PedidoAssistente`). */
export function lerPedidoAssistente(o: Record<string, unknown>): EntradaPedidoAssistente | string {
  const brutoTipo = o.tipo ?? o.acao
  const tipo = TIPOS_ASSISTENTE_API.find(t => t === brutoTipo) as TipoAssistenteApi | undefined
  if (!tipo) return 'tipo de assistente inválido'
  const acao: FuncaoAssistente = tipo === 'simplificar' ? 'traduzir' : tipo
  const simplificar = tipo === 'simplificar' || o.simplificar === true
  const cidade = texto(o.cidade, 20), npc = texto(o.npc, 20)
  if (!cidade || !npc) return 'cidade e morador obrigatórios'
  if (o.nivel !== undefined && !(LEVELS as readonly string[]).includes(o.nivel as string)) return 'nível inválido'
  const nivel = (LEVELS as readonly string[]).includes(o.nivel as string) ? (o.nivel as Level) : 'A1'
  const rascunho = acao === 'traduzir'
    ? (texto(o.texto, 400) || texto(o.rascunho, 400))
    : acao === 'naturalidade'
      ? (texto(o.frase, 400) || texto(o.rascunho, 400) || texto(o.texto, 400))
      : (texto(o.rascunho, 400) || texto(o.texto, 400) || texto(o.frase, 400))
  if ((acao === 'traduzir' || acao === 'naturalidade') && !rascunho.trim()) return 'rascunho obrigatório'
  const origRaw = texto(o.idiomaOrigem ?? o.origemIdioma, 8)
  const idiomaOrigem: IdiomaOrigem | '' = !origRaw || origRaw === 'auto'
    ? 'auto'
    : ((IDIOMAS_ORIGEM_MANUAIS as readonly string[]).includes(origRaw) ? (origRaw as IdiomaOrigem) : '')
  if (!idiomaOrigem) return 'idioma de origem inválido'
  let selInicio: number | undefined
  let selFim: number | undefined
  if (o.selecao && typeof o.selecao === 'object' && !Array.isArray(o.selecao)) {
    const s = o.selecao as Record<string, unknown>
    const ini = Math.floor(num(s.inicio, 0, rascunho.length, 0))
    const fim = Math.floor(num(s.fim, ini, rascunho.length, ini))
    if (fim > ini) { selInicio = ini; selFim = fim }
  } else if (o.selInicio !== undefined && o.selFim !== undefined) {
    const ini = Math.floor(num(o.selInicio, 0, rascunho.length, 0))
    const fim = Math.floor(num(o.selFim, ini, rascunho.length, ini))
    if (fim > ini) { selInicio = ini; selFim = fim }
  }
  const ultimaFala = lerFalaOpcional(o.ultimaFalaNpc ?? o.ultimaFala)
  const traducaoAnterior = lerFalaOpcional(o.traducaoAnterior)
  const falaEnsaio = lerFalaOpcional(o.fala)
  const transcricao = typeof o.transcricao === 'string' ? o.transcricao.slice(0, 400) : undefined
  const microfoneDisponivel = typeof o.microfoneDisponivel === 'boolean' ? o.microfoneDisponivel : undefined
  const histRaw = Array.isArray(o.historicoRecente) ? o.historicoRecente : (Array.isArray(o.historico) ? o.historico : undefined)
  const historico = histRaw
    ? histRaw.slice(-8).map(h => {
        const x = (h ?? {}) as Record<string, unknown>
        const quem = x.quem === 'jogador' || x.quem === 'npc' ? x.quem : null
        const t = texto(x.texto, 240)
        return quem && t ? { quem, texto: t } : null
      }).filter((x): x is { quem: 'jogador' | 'npc'; texto: string } => x !== null)
    : undefined
  const tomRaw = o.tomDesejado ?? o.tom
  const tom = typeof tomRaw === 'string' ? ALIAS_TOM[tomRaw] : undefined
  const intencao = texto(o.intencaoPt, 240) || texto(o.intencao, 240)
  const situacao = texto(o.situacao, 160) || texto(o.cena, 160)
  const periodo = o.periodo === 'manha' || o.periodo === 'tarde' || o.periodo === 'noite' ? o.periodo : undefined
  return {
    tipo, acao, cidade, npc, nivel, rascunho, simplificar, idiomaOrigem,
    ...(selInicio !== undefined && selFim !== undefined ? { selInicio, selFim } : {}),
    ...(ultimaFala ? { ultimaFala } : {}),
    ...(traducaoAnterior ? { traducaoAnterior } : {}),
    ...(falaEnsaio ? { falaEnsaio } : {}),
    ...(transcricao !== undefined ? { transcricao } : {}),
    ...(microfoneDisponivel !== undefined ? { microfoneDisponivel } : {}),
    ...(historico?.length ? { historico } : {}),
    ...(intencao ? { intencao } : {}),
    ...(tom ? { tom } : {}),
    ...(situacao ? { situacao } : {}),
    ...(periodo ? { periodo } : {}),
  }
}

/** Monta o `PedidoAssistente` oficial (t1) usando exclusivamente a memória real da conta autenticada. */
function montarPedidoAssistenteConta(
  ped: EntradaPedidoAssistente,
  ficha: Ficha,
  c: Conta | null,
  mundo: Mundo,
  agora: number,
): PedidoAssistente {
  const rel = c?.partida.relacoes[`${ped.cidade}:${ped.npc}`]
  const ultimaFalaNpc = ped.ultimaFala ?? (rel?.ultimasFalas.length ? rel.ultimasFalas[rel.ultimasFalas.length - 1] : undefined)
  const historicoRecente = ped.historico?.length ? ped.historico : (rel?.recentes.length ? rel.recentes.slice(-6) : undefined)
  const itens = mundo.itens[ficha.lang] ?? []
  const contexto: ContextoCenaAssistente = {
    ficha,
    npcId: ficha.id,
    npcNome: ficha.nome,
    cidade: ped.cidade,
    ...(ultimaFalaNpc ? { ultimaFalaNpc } : {}),
    ...(historicoRecente?.length ? { historicoRecente } : {}),
    ...(ped.periodo ? { periodo: ped.periodo } : {}),
    ...(ped.situacao ? { situacao: ped.situacao } : {}),
    itens,
  }
  switch (ped.acao) {
    case 'traduzir':
      return {
        acao: 'traduzir',
        texto: ped.rascunho,
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        idiomaOrigem: ped.idiomaOrigem,
        simplificar: ped.simplificar,
        ...(ped.tom ? { tom: ped.tom } : {}),
        ...(ped.traducaoAnterior ? { traducaoAnterior: ped.traducaoAnterior } : {}),
        contexto,
      }
    case 'entender':
      return {
        acao: 'entender',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        ultimaFalaNpc: ultimaFalaNpc ?? { orig: ped.rascunho, rom: '', pt: '' },
        contexto,
      }
    case 'ideias':
      return {
        acao: 'ideias',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        ...(ultimaFalaNpc ? { ultimaFalaNpc } : {}),
        contexto,
      }
    case 'falta_palavra':
      return {
        acao: 'falta_palavra',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        rascunho: ped.rascunho,
        ...(ped.selInicio !== undefined && ped.selFim !== undefined ? { selInicio: ped.selInicio, selFim: ped.selFim } : {}),
        contexto,
      }
    case 'comeco':
      return {
        acao: 'comeco',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        intencaoPt: ped.intencao ?? ped.rascunho,
        ...(ped.rascunho ? { rascunho: ped.rascunho } : {}),
        contexto,
      }
    case 'parecido': {
      const nomesNpc: Record<string, string> = {}
      for (const cidFichas of Object.values(mundo.fichas)) {
        for (const [idNpc, fNpc] of Object.entries(cidFichas)) nomesNpc[idNpc] = fNpc.nome
      }
      return {
        acao: 'parecido',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        ...(ped.intencao ? { intencaoPt: ped.intencao } : {}),
        ...(ped.rascunho ? { rascunho: ped.rascunho } : {}),
        fontes: {
          registro: c?.partida.registro ?? null,
          livro: c?.livros[ficha.lang] ?? null,
          vocab: c?.vocab ?? null,
          relacoes: c?.partida.relacoes ?? null,
          itens,
          lang: ficha.lang,
          nomesNpc,
          agora,
        },
        contexto,
      }
    }
    case 'naturalidade':
      return {
        acao: 'naturalidade',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        frase: ped.rascunho,
        ...(ped.tom ? { tomDesejado: ped.tom } : {}),
        contexto,
      }
    case 'ensaiar':
      return {
        acao: 'ensaiar',
        langAlvo: ficha.lang,
        nivel: ped.nivel,
        fala: ped.falaEnsaio ?? { orig: ped.rascunho, rom: '', pt: '' },
        ...(ped.transcricao !== undefined ? { transcricao: ped.transcricao } : {}),
        ...(ped.microfoneDisponivel !== undefined ? { microfoneDisponivel: ped.microfoneDisponivel } : {}),
        contexto,
      }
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

function normalizarEventoParaConta(raw: unknown, agora: number, idiomaOk: (lang: string) => boolean): EventoAjuda | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const t = Number(r.t)
  const ajustado = Number.isFinite(t) && t > agora + 600_000 ? { ...r, t: agora + 600_000 } : r
  const tmp = memoriaAjudasVazia()
  const [ev] = registrarEventosAjuda(tmp, [ajustado as unknown as EventoAjuda])
  return ev && idiomaOk(ev.lang) ? ev : null
}

function normalizarTurnoParaConta(raw: unknown, agora: number, idiomaOk: (lang: string) => boolean): TurnoElegivel | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const t = Number(r.t)
  const ajustado = Number.isFinite(t) && t > agora + 600_000 ? { ...r, t: agora + 600_000 } : r
  const tmp = memoriaAjudasVazia()
  const [tr] = registrarTurnosElegiveis(tmp, [ajustado as unknown as TurnoElegivel])
  return tr && idiomaOk(tr.lang) ? tr : null
}

/** Valida, sanitiza e aplica um lote de eventos/turnos de ajuda de forma idempotente em `destino`. */
function aplicarLoteAjudasNaConta(
  destino: MemoriaAjudas,
  raw: unknown,
  agora: number,
  idiomaOk: (lang: string) => boolean,
) {
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>
  const eventosValidos = (Array.isArray(o.eventos) ? o.eventos.slice(0, 400) : [])
    .map(x => normalizarEventoParaConta(x, agora, idiomaOk))
    .filter((x): x is EventoAjuda => x !== null)
  const turnosValidos = (Array.isArray(o.turnosElegiveis) ? o.turnosElegiveis.slice(0, 400) : [])
    .map(x => normalizarTurnoParaConta(x, agora, idiomaOk))
    .filter((x): x is TurnoElegivel => x !== null)

  const inseridosEv = registrarEventosAjuda(destino, eventosValidos)
  const novosEvIds = new Set(inseridosEv.map(e => e.id))
  const aceitosEventos: string[] = []
  const repetidosEventos: string[] = []
  const contadosEv = new Set<string>()
  for (const e of eventosValidos) {
    if (novosEvIds.has(e.id) && !contadosEv.has(e.id)) {
      aceitosEventos.push(e.id)
      contadosEv.add(e.id)
    } else {
      repetidosEventos.push(e.id)
    }
  }

  const inseridosT = registrarTurnosElegiveis(destino, turnosValidos)
  const novosTIds = new Set(inseridosT.map(t => t.turno))
  const aceitosTurnos: string[] = []
  const repetidosTurnos: string[] = []
  const contadosT = new Set<string>()
  for (const t of turnosValidos) {
    if (novosTIds.has(t.turno) && !contadosT.has(t.turno)) {
      aceitosTurnos.push(t.turno)
      contadosT.add(t.turno)
    } else {
      repetidosTurnos.push(t.turno)
    }
  }

  if (Array.isArray(o.vistos) && o.vistos.length) {
    const parcial = normalizarMemoriaAjudas({ v: 1, eventos: [], turnosElegiveis: [], vistos: o.vistos.slice(0, 800) })
    juntarMemoriasAjudas(destino, parcial)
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

function filtrarMemoriaAjudas(mem: MemoriaAjudas, filtro: FiltroAjudas): MemoriaAjudas {
  const casa = (x: { lang: string; nivel: Level }) =>
    (!filtro.lang || x.lang === filtro.lang) && (!filtro.nivel || x.nivel === filtro.nivel)
  const eventos = mem.eventos.filter(casa)
  const turnosElegiveis = mem.turnosElegiveis.filter(casa)
  return { v: 1, eventos, turnosElegiveis, vistos: eventos.map(e => e.id) }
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

function listaAparelhos(c: Conta): { nome: string; visto: number }[] {
  return [...c.aparelhos]
    .sort((a, b) => b.visto - a.visto)
    .slice(0, 20)
    .map(a => ({ nome: a.nome, visto: a.visto }))
}

function ultimoAparelhoDe(c: Conta): string | null {
  if (c.save?.aparelho) return c.save.aparelho
  return listaAparelhos(c)[0]?.nome ?? null
}

export function criarApp(d: DepsApp) {
  let vinculosRecentes: number[] = []
  const ritmo = new Map<string, number[]>()
  const limite = d.turnosPorMinuto ?? 30
  const ritmoVoz = new Map<string, number[]>()
  const limiteVoz = d.falasPorMinuto ?? 90
  const ritmoAssistente = new Map<string, number[]>()
  const limiteAssistente = d.assistentePorMinuto ?? 60
  const setCookie = (token: string) => `${COOKIE}=${token}; Path=/jogo/; HttpOnly; SameSite=Lax; Max-Age=${400 * 86400}${d.cookieSeguro === false ? '' : '; Secure'}`

  const verificarIdentidade = async (req: IncomingMessage): Promise<IdentidadeAccess | null> => {
    if (!d.access?.ativo()) return null
    const identidade = await d.access.verificarRequisicao(req)
    if (!identidade && req.headers['cf-access-jwt-assertion'] !== undefined)
      throw new ErroHttp(401, 'identidade indisponível')
    return identidade
  }

  // O ID esperado é uma guarda de consistência, nunca uma credencial.
  const conferirConta = (req: IncomingMessage, conta: string) => {
    const esperada = req.headers['x-jogo-conta']
    if (esperada !== undefined && esperada !== conta) throw new ErroHttp(409, 'conta diferente neste aparelho')
  }

  const contaTemIdentidade = async (contaId: string, identidade: IdentidadeAccess | null): Promise<boolean> =>
    Boolean(identidade) || Boolean(await d.armazem.identidadeDaConta(contaId))

  async function resolverComIdentidade(
    identidade: IdentidadeAccess,
    sessaoCookie: Sessao | null,
    nomeAparelho: string,
  ): Promise<{ sessao: Sessao; novoCookie: string | null }> {
    const contaId = await d.armazem.resolverContaPorIdentidade(identidade.hashIdentidade, sessaoCookie?.conta)
    if (sessaoCookie && sessaoCookie.conta === contaId) return { sessao: sessaoCookie, novoCookie: null }
    const nome = nomeAparelho || (identidade.viaServiceToken ? 'app' : 'aparelho')
    const { token, sessao } = await d.armazem.criarSessao(contaId, nome)
    return { sessao, novoCookie: setCookie(token) }
  }

  async function sessaoOuNova(
    nomeAparelho: string,
    identidade: IdentidadeAccess | null,
    sessaoCookie: Sessao | null,
  ): Promise<{ sessao: Sessao; novoCookie: string | null }> {
    if (identidade) return resolverComIdentidade(identidade, sessaoCookie, nomeAparelho)
    if (sessaoCookie) return { sessao: sessaoCookie, novoCookie: null }
    const c = await d.armazem.criarConta()
    const { token, sessao } = await d.armazem.criarSessao(c.id, nomeAparelho || 'aparelho')
    return { sessao, novoCookie: setCookie(token) }
  }

  /** O que o aparelho trouxe ao se ligar à conta: partida feita sem rede, vocabulário, save e tentativas na fila. */
  function juntar(c: Conta, b: Record<string, unknown>, nomeAparelho: string, agora: number) {
    if (b.partida) juntarPartidas(c.partida, normalizarPartida(b.partida), novas => { for (const lang of new Set(novas.map(langDe))) registrarNoLivro(livroDaConta(c, lang), novas) })
    if (b.vocab) c.vocab = mergeVocab(c.vocab, normalizeVocabStore(b.vocab))
    if (b.save !== undefined) {
      const saveNorm = normalizarSaveConta(b.save)
      if (saveNorm) {
        c.save = mesclarSaves(c.save, saveNorm, agora, nomeAparelho)
        c.vocab = mergeVocab(c.vocab, c.save.memoria.vocab)
        c.save.memoria.vocab = structuredClone(c.vocab)
      }
    }
    if (b.ajudas) aplicarLoteAjudasNaConta(c.ajudas, b.ajudas, agora, lang => Boolean(d.mundo.itens[lang]))
    return aceitarEvidencias(c, lerEvidencias(b.evidencias, agora).filter(idiomaDoJogo))
  }
  /** Só idiomas que o jogo tem (currículo publicado): o aparelho não cria livro de idioma inventado. */
  const idiomaDoJogo = (e: Evidencia) => Boolean(d.mundo.itens[langDe(e)])

  return async function (req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', 'http://x')
    const rota = url.pathname.replace(/^\/jogo\/api/, '')
    try {
      if (req.method === 'GET' && rota === '/saude') return json(res, 200, { ok: true, ...d.info, voz: d.voz ? { ligada: d.voz.ligada(), modelo: d.voz.estado().modelo } : { ligada: false } })

      // Conta: cria ou recupera via identidade Access / cookie; o aparelho manda o save local para não perder progresso.
      if (req.method === 'POST' && rota === '/conta') {
        const b = await corpo(req, MAX_CORPO_CONTA)
        const nomeAparelho = texto(b.aparelho, 40).trim()
        const [identidade, sessaoCookie] = await Promise.all([verificarIdentidade(req), d.armazem.sessao(cookie(req))])
        if (!identidade && !sessaoCookie && req.headers['x-jogo-conta'] !== undefined) return json(res, 401, { erro: 'sem sessão' })
        const { sessao, novoCookie } = await sessaoOuNova(nomeAparelho || 'aparelho', identidade, sessaoCookie)
        conferirConta(req, sessao.conta)
        let sinc = { aceitas: [] as string[], repetidas: [] as string[] }
        const conta = await d.armazem.alterar(sessao.conta, c => {
          const agora = d.agora()
          const ap = c.aparelhos.find(a => a.id === sessao.aparelho)
          if (ap) {
            ap.visto = agora
            if (nomeAparelho && ap.nome === 'aparelho') ap.nome = nomeAparelho
          }
          sinc = juntar(c, b, nomeAparelho || ap?.nome || 'aparelho', agora)
          return c
        })
        const identidadeAtiva = await contaTemIdentidade(conta.id, identidade)
        return json(res, 200, {
          conta: conta.id,
          aparelho: sessao.aparelho,
          aparelhos: conta.aparelhos.length,
          aparelhosLista: listaAparelhos(conta),
          ultimoAparelho: ultimoAparelhoDe(conta),
          identidadeAtiva,
          atualizadoEm: conta.save?.atualizadoEm ?? 0,
          save: conta.save ?? null,
          partida: partidaDoAparelho(conta.partida),
          vocab: conta.vocab,
          ajudas: conta.ajudas,
          ...sinc,
        }, novoCookie ? { 'set-cookie': novoCookie } : {})
      }

      if (rota === '/conta/vincular' && req.method === 'POST') {
        const b = await corpo(req, MAX_CORPO_CONTA)
        // Teto global no serviço privado, inclusive quando o aparelho não tem sessão.
        const agora = d.agora()
        vinculosRecentes = vinculosRecentes.filter(t => agora - t < 60_000)
        if (vinculosRecentes.length >= 60) return json(res, 429, { erro: 'devagar' })
        vinculosRecentes.push(agora)
        const identidade = await verificarIdentidade(req)
        const conta = await d.armazem.usarCodigo(texto(b.codigo, 12), agora, identidade?.hashIdentidade)
        if (!conta) return json(res, 404, { erro: 'código inválido ou vencido' })
        const nomeAparelho = texto(b.aparelho, 40).trim() || 'aparelho'
        const { token, sessao: novaSessao } = await d.armazem.criarSessao(conta, nomeAparelho)
        let sinc = { aceitas: [] as string[], repetidas: [] as string[] }
        const c = await d.armazem.alterar(conta, c => {
          const agora = d.agora()
          const ap = c.aparelhos.find(a => a.id === novaSessao.aparelho)
          if (ap) ap.visto = agora
          sinc = juntar(c, b, nomeAparelho, agora)
          return c
        })
        const identidadeAtiva = await contaTemIdentidade(conta, identidade)
        return json(res, 200, {
          conta,
          aparelho: novaSessao.aparelho,
          aparelhos: c.aparelhos.length,
          aparelhosLista: listaAparelhos(c),
          ultimoAparelho: ultimoAparelhoDe(c),
          identidadeAtiva,
          atualizadoEm: c.save?.atualizadoEm ?? 0,
          save: c.save ?? null,
          partida: partidaDoAparelho(c.partida),
          vocab: c.vocab,
          ajudas: c.ajudas,
          ...sinc,
        }, { 'set-cookie': setCookie(token) })
      }

      const [identidade, sessaoCookie] = await Promise.all([verificarIdentidade(req), d.armazem.sessao(cookie(req))])
      if (!identidade && !sessaoCookie) return json(res, 401, { erro: 'sem sessão' })

      if (req.method === 'PUT' && rota === '/conta/save') {
        const b = await corpo(req, MAX_CORPO_SAVE)
        const recebido = normalizarSaveConta(b.save)
        if (!recebido) return json(res, 400, { erro: 'save inválido' })
        const nomeAparelho = texto(b.aparelho, 40).trim()
        const { sessao, novoCookie } = identidade
          ? await resolverComIdentidade(identidade, sessaoCookie, nomeAparelho || recebido.aparelho || '')
          : { sessao: sessaoCookie!, novoCookie: null }
        conferirConta(req, sessao.conta)
        const conta = await d.armazem.alterar(sessao.conta, c => {
          const agora = d.agora()
          const ap = c.aparelhos.find(a => a.id === sessao.aparelho)
          if (ap) {
            ap.visto = agora
            if (nomeAparelho) ap.nome = nomeAparelho
          }
          const origem = nomeAparelho || ap?.nome || recebido.aparelho || 'aparelho'
          c.save = mesclarSaves(c.save, recebido, agora, origem)
          c.vocab = mergeVocab(c.vocab, c.save.memoria.vocab)
          c.save.memoria.vocab = structuredClone(c.vocab)
          return c
        })
        const identidadeAtiva = await contaTemIdentidade(conta.id, identidade)
        return json(res, 200, {
          conta: conta.id,
          save: conta.save!,
          aparelhos: conta.aparelhos.length,
          aparelhosLista: listaAparelhos(conta),
          ultimoAparelho: ultimoAparelhoDe(conta),
          identidadeAtiva,
          atualizadoEm: conta.save!.atualizadoEm,
        }, novoCookie ? { 'set-cookie': novoCookie } : {})
      }

      const autenticar = async () => {
        const { sessao, novoCookie } = identidade
          ? await resolverComIdentidade(identidade, sessaoCookie, '')
          : { sessao: sessaoCookie!, novoCookie: null }
        conferirConta(req, sessao.conta)
        const extraCookie: Record<string, string> = novoCookie ? { 'set-cookie': novoCookie } : {}
        return { sessao, extraCookie }
      }

      if (req.method === 'POST' && rota === '/conta/codigo') {
        const { sessao, extraCookie } = await autenticar()
        return json(res, 200, { codigo: await d.armazem.criarCodigo(sessao.conta, d.agora()), validoMin: 10 }, extraCookie)
      }
      if (req.method === 'GET' && rota === '/conta/partida') {
        const { sessao, extraCookie } = await autenticar()
        const c = await d.armazem.ler(sessao.conta)
        const identidadeAtiva = await contaTemIdentidade(sessao.conta, identidade)
        return json(res, 200, {
          conta: sessao.conta,
          aparelhos: c ? c.aparelhos.length : 0,
          aparelhosLista: c ? listaAparelhos(c) : [],
          ultimoAparelho: c ? ultimoAparelhoDe(c) : null,
          identidadeAtiva,
          atualizadoEm: c?.save?.atualizadoEm ?? 0,
          save: c?.save ?? null,
          partida: c ? partidaDoAparelho(c.partida) : undefined,
          vocab: c?.vocab,
          ajudas: c?.ajudas,
        }, extraCookie)
      }
      // Memória persistente das ajudas e do tradutor: envio idempotente em lotes e consulta isolada à conta.
      if (req.method === 'POST' && rota === '/conta/ajudas') {
        const { sessao, extraCookie } = await autenticar()
        const b = await corpo(req, MAX_CORPO_EVIDENCIAS) as Record<string, unknown>
        const r = await d.armazem.alterar(sessao.conta, c =>
          aplicarLoteAjudasNaConta(c.ajudas, b, d.agora(), lang => Boolean(d.mundo.itens[lang])),
        )
        return json(res, 200, { ok: true, ...r }, extraCookie)
      }
      if (req.method === 'GET' && rota === '/conta/ajudas') {
        const { sessao, extraCookie } = await autenticar()
        const c = await d.armazem.ler(sessao.conta)
        if (!c) return json(res, 404, { erro: 'conta sumiu' })
        const langParam = url.searchParams.get('lang')
        const nivelParam = url.searchParams.get('nivel')
        const filtro: FiltroAjudas = {}
        if (langParam !== null && langParam !== '') {
          const lang = texto(langParam, 4)
          if (!/^[a-z]{2,3}$/.test(lang)) return json(res, 400, { erro: 'idioma inválido' })
          filtro.lang = lang
        }
        if (nivelParam !== null && nivelParam !== '') {
          if (!(LEVELS as readonly string[]).includes(nivelParam)) return json(res, 400, { erro: 'nível inválido' })
          filtro.nivel = nivelParam as Level
        }
        const memoria = (filtro.lang || filtro.nivel) ? filtrarMemoriaAjudas(c.ajudas, filtro) : c.ajudas
        return json(res, 200, { conta: sessao.conta, filtro, memoria, estatisticas: estatisticasAjudas(c.ajudas, filtro, c.partida.registro) }, extraCookie)
      }
      // Meu progresso (Caderno): o aparelho manda as tentativas que fez (prática, cena, revisão, turno sem rede)…
      if (req.method === 'POST' && rota === '/conta/progresso/evidencias') {
        const { sessao, extraCookie } = await autenticar()
        const b = await corpo(req, MAX_CORPO_EVIDENCIAS)
        const evs = lerEvidencias(b.evidencias, d.agora()).filter(idiomaDoJogo)
        const r = await d.armazem.alterar(sessao.conta, c => aceitarEvidencias(c, evs))
        return json(res, 200, { ok: true, ...r }, extraCookie)
      }
      // …e lê o que a conta sabe do idioma: índice inteiro (compacto), o que mudou em 7 e 30 dias e as habilidades.
      if (req.method === 'GET' && rota.startsWith('/conta/progresso')) {
        const { sessao, extraCookie } = await autenticar()
        const c = await d.armazem.ler(sessao.conta)
        if (!c) return json(res, 404, { erro: 'conta sumiu' }, extraCookie)
        const lang = texto(url.searchParams.get('lang'), 4)
        if (!/^[a-z]{2,3}$/.test(lang)) return json(res, 400, { erro: 'idioma inválido' }, extraCookie)
        const livro = c.livros[lang] ?? livroVazio(lang)
        const indice = c.partida.registro.indice?.[lang] ?? {}
        if (rota === '/conta/progresso') {
          return json(res, 200, {
            conta: sessao.conta, lang, indice, hab: livro.hab, tentativas: livro.tentativas, evidencias: livro.evidencias,
            resumo: { 7: resumoPeriodo(livro, d.agora(), 7), 30: resumoPeriodo(livro, d.agora(), 30) },
            erros: (c.partida.registro.erros ?? []).filter(e => e.lang === lang), segundos: c.partida.registro.segundos[lang] ?? 0,
          }, extraCookie)
        }
        // Ficha de um item: marcos com o trecho que os prova e exemplos (continuam aqui depois que a janela anda).
        if (rota === '/conta/progresso/item') {
          const id = texto(url.searchParams.get('id'), 140)
          return json(res, 200, { lang, id, indice: indice[id] ?? null, detalhe: livro.itens[id] ?? null }, extraCookie)
        }
        if (rota === '/conta/progresso/historico') {
          const antes = Number(url.searchParams.get('antes')), origem = ORIGENS.find(o => o === url.searchParams.get('origem'))
          return json(res, 200, { lang, ...paginaDoHistorico(livro, {
            limite: num(url.searchParams.get('limite') ?? undefined, 1, 60, 20), ...(Number.isFinite(antes) && antes > 0 ? { antes } : {}),
            ...(origem ? { origem } : {}), ...(url.searchParams.get('item') ? { item: texto(url.searchParams.get('item'), 140) } : {}),
          }) }, extraCookie)
        }
      }
      // Registro da partida contra o currículo: itens, fontes, evidência, lacunas, viagem e prova; resumos persistidos.
      if (req.method === 'GET' && rota === '/conta/caderno') {
        const { sessao, extraCookie } = await autenticar()
        const c = await d.armazem.ler(sessao.conta)
        const lang = texto(url.searchParams.get('lang'), 4) || 'ja'
        if (!c) return json(res, 404, { erro: 'conta sumiu' }, extraCookie)
        return json(res, 200, {
          conta: sessao.conta, aparelhos: c.aparelhos.map(a => a.nome),
          caderno: caderno(c.partida.registro, d.mundo.itens[lang] ?? [], lang, d.mundo.percursos[lang]),
          relacoes: c.partida.relacoes, conversas: c.partida.conversas.slice(-20),
        }, extraCookie)
      }
      if (req.method === 'PUT' && rota === '/conta/vocab') {
        const { sessao, extraCookie } = await autenticar()
        const b = await corpo(req)
        const vocab = await d.armazem.alterar(sessao.conta, c => {
          c.vocab = mergeVocab(c.vocab, normalizeVocabStore(b.vocab))
          if (c.save) c.save.memoria.vocab = structuredClone(c.vocab)
          return c.vocab
        })
        return json(res, 200, { vocab }, extraCookie)
      }

      if (req.method === 'POST' && rota === '/conversa/turno') {
        const { sessao, extraCookie } = await autenticar()
        const b = await corpo(req)
        const ped = lerPedido(b)
        if (typeof ped === 'string') return json(res, 400, { erro: ped }, extraCookie)
        const fichas = d.mundo.fichas[ped.cidade]
        if (!fichas?.[ped.npc]) return json(res, 404, { erro: 'morador sem conversa livre' }, extraCookie)
        const lang = fichas[ped.npc].lang
        const xa = Number(req.headers['x-agora'])
        const agora = d.relogioTeste && Number.isFinite(xa) && xa > 0 ? xa : d.agora()
        const janela = (ritmo.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limite) return json(res, 429, { erro: 'devagar' }, extraCookie)
        ritmo.set(sessao.conta, [...janela, agora])
        const resultado = await d.armazem.alterar(sessao.conta, async c => {
          const r = await processarTurno(c.partida, ped, { fichas, percurso: d.mundo.percursos[lang], itens: d.mundo.itens[lang], agora, modelo: d.modelo })
          // O turno já entrou no índice (motor); aqui entra no livro da conta. Turno repetido não entra de novo.
          if (!r.repetido) registrarNoLivro(livroDaConta(c, lang), r.evidencias)
          return r
        })
        // Som ligado no aparelho: o áudio das falas começa a ser gerado já, enquanto a resposta viaja.
        if (ped.voz && d.voz?.ligada() && !resultado.repetido) {
          for (const fala of resultado.resposta.fala) void d.voz.falar({ voz: vozDoMorador(ped.cidade, ped.npc, lang), lang, texto: fala.orig }).catch(() => undefined)
        }
        return json(res, 200, { ok: true, resultado }, extraCookie)
      }

      // Assistente da conversa livre (tradutor + 6 ajudas + naturalidade): nunca avança o turno nem altera relações.
      if (req.method === 'POST' && rota === '/conversa/assistente') {
        const { sessao, extraCookie } = await autenticar()
        const b = await corpo(req) as Record<string, unknown>
        const ped = lerPedidoAssistente(b)
        if (typeof ped === 'string') return json(res, 400, { erro: ped })
        const ficha = d.mundo.fichas[ped.cidade]?.[ped.npc]
        if (!ficha) return json(res, 404, { erro: 'morador sem conversa livre' })
        const agora = d.agora()
        const janela = (ritmoAssistente.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limiteAssistente) return json(res, 429, { erro: 'devagar' })
        ritmoAssistente.set(sessao.conta, [...janela, agora])
        const c = await d.armazem.ler(sessao.conta)
        const pedido = montarPedidoAssistenteConta(ped, ficha, c, d.mundo, agora)
        const t0 = Date.now()
        const doModelo = pedido.acao !== 'ensaiar' && d.assistenteModelo
          ? await d.assistenteModelo(pedido).catch(() => null)
          : null
        if (doModelo && doModelo.r.acao === pedido.acao) {
          const r = doModelo.r
          if (pedido.acao !== 'parecido') return json(res, 200, { ok: true, resultado: r, metricas: doModelo.m })
          // A identificação e os metadados da lembrança vêm exclusivamente da conta autenticada.
          const base = executarAssistenteLocal(pedido)
          if (base.acao === 'parecido' && r.acao === 'parecido') {
            const real = base.memorias.find(m => m.refId === r.melhor?.refId)
            if (r.encontrou && real) {
              const melhor = { ...real, adaptacao: r.melhor!.adaptacao }
              return json(res, 200, { ok: true, resultado: { ...base, origem: r.origem, melhor, memorias: [melhor, ...base.memorias.filter(m => m.refId !== real.refId)] }, metricas: doModelo.m })
            }
            if (!r.encontrou && !base.encontrou) return json(res, 200, { ok: true, resultado: { ...base, origem: r.origem, aprenderNova: r.aprenderNova }, metricas: doModelo.m })
          }
        }
        const resultado = executarAssistenteLocal(pedido)
        return json(res, 200, {
          ok: true,
          resultado,
          metricas: { modelo: 'local', latenciaMs: Date.now() - t0, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'local' as const },
        })
      }

      // Voz TTS para falas curtas do assistente (tradutor, ensaio ou ajuda no idioma do morador, até 220 caracteres).
      if (req.method === 'POST' && rota === '/conversa/assistente/voz') {
        const { sessao, extraCookie } = await autenticar()
        const b = await corpo(req) as Record<string, unknown>
        const rawTexto = typeof b.texto === 'string' ? b.texto.trim() : ''
        if (!rawTexto) return json(res, 400, { erro: 'texto vazio' })
        if (rawTexto.length > MAX_TEXTO_VOZ_ASSISTENTE) return json(res, 400, { erro: 'texto grande demais' })
        if (b.finalidade !== undefined && !['tradutor', 'ensaio', 'ajuda'].includes(String(b.finalidade))) {
          return json(res, 400, { erro: 'finalidade inválida' })
        }
        const cidade = texto(b.cidade, 20), npc = texto(b.npc, 20), langPed = texto(b.lang, 4)
        let lang = ''
        let voz = ''
        if (cidade || npc) {
          const ficha = d.mundo.fichas[cidade]?.[npc]
          if (!ficha) return json(res, 404, { erro: 'morador sem conversa livre' })
          lang = ficha.lang
          voz = vozDoMorador(cidade, npc, ficha.lang)
        } else if (langPed && d.mundo.itens[langPed]) {
          lang = langPed
          voz = vozDoMorador('', '', langPed)
        } else {
          return json(res, 400, { erro: 'morador ou idioma obrigatório' })
        }
        if (!d.voz?.ligada()) return json(res, 503, { erro: 'voz-desligada' })
        const agora = d.agora()
        const janela = (ritmoVoz.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limiteVoz) return json(res, 429, { erro: 'devagar' })
        ritmoVoz.set(sessao.conta, [...janela, agora])
        const r = await d.voz.falar({ voz, lang, texto: rawTexto })
        if ('erro' in r) return r.erro === 'vazio' ? (res.writeHead(204, { 'cache-control': 'no-store' }), void res.end()) : json(res, 503, { erro: `voz-${r.erro}` })
        res.writeHead(200, {
          'content-type': 'audio/mpeg', 'content-length': String(r.audio.length), 'cache-control': 'private, max-age=604800',
          'x-voz-origem': r.origem, 'x-voz-ms': String(r.ms), 'x-voz-modelo': r.modelo,
        })
        return void res.end(r.audio)
      }

      // Voz do morador: só a fala de um turno que esta conta tem (a legenda que o motor validou), nunca texto
      // mandado pelo aparelho. Áudio em cache não custa nada; sem chave, sem crédito ou no teto, segue o texto.
      if (req.method === 'GET' && rota === '/conversa/voz') {
        const { sessao, extraCookie } = await autenticar()
        const cidade = texto(url.searchParams.get('cidade'), 20), npc = texto(url.searchParams.get('npc'), 20)
        const ficha = d.mundo.fichas[cidade]?.[npc]
        if (!ficha) return json(res, 404, { erro: 'morador sem conversa livre' }, extraCookie)
        if (!d.voz?.ligada()) return json(res, 503, { erro: 'voz-desligada' }, extraCookie)
        const agora = d.agora()
        const janela = (ritmoVoz.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limiteVoz) return json(res, 429, { erro: 'devagar' }, extraCookie)
        ritmoVoz.set(sessao.conta, [...janela, agora])
        const c = await d.armazem.ler(sessao.conta)
        const fala = c?.partida.turnos[texto(url.searchParams.get('turno'), 64)]?.resultado.resposta.fala[num(url.searchParams.get('i') ?? undefined, 0, 9, 0)]
        if (!fala) return json(res, 404, { erro: 'fala desconhecida' }, extraCookie)
        const r = await d.voz.falar({ voz: vozDoMorador(cidade, npc, ficha.lang), lang: ficha.lang, texto: fala.orig })
        if ('erro' in r) return r.erro === 'vazio' ? (res.writeHead(204, { 'cache-control': 'no-store', ...extraCookie }), void res.end()) : json(res, 503, { erro: `voz-${r.erro}` }, extraCookie)
        res.writeHead(200, {
          'content-type': 'audio/mpeg', 'content-length': String(r.audio.length), 'cache-control': 'private, max-age=604800',
          'x-voz-origem': r.origem, 'x-voz-ms': String(r.ms), 'x-voz-modelo': r.modelo, ...extraCookie,
        })
        return void res.end(r.audio)
      }
      return json(res, 404, { erro: 'rota desconhecida' })
    } catch (e) {
      if (e instanceof ErroHttp) return json(res, e.status, { erro: e.message })
      return json(res, 500, { erro: 'serviço indisponível' })
    }
  }
}
