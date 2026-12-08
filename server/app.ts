// API da conversa livre (servidor do magalu, atrás do nginx em /jogo/api/).
// A conta é identificada pela sessão (cookie HttpOnly). Antes de cada resposta o servidor carrega a ficha
// publicada, a partida da conta e monta o contexto curto; o aparelho só manda o turno.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { juntarPartidas, normalizarPartida, processarTurno, type Modelo } from '../src/core/conversa/turno.ts'
import type { Ficha, Percurso, PedidoTurno } from '../src/core/conversa/tipos.ts'
import type { ItemCurriculo } from '../src/core/curriculo.ts'
import { LEVELS, type Level } from '../src/core/types.ts'
import { mergeVocab, normalizeVocabStore } from '../src/core/vocab.ts'
import { livroDaConta, type Armazem, type Conta } from './armazem.ts'
import { caderno } from '../src/core/conversa/caderno.ts'
import { nivelAutonomo, registrar } from '../src/core/conversa/motor.ts'
import type { CanalEvidencia, Evidencia, ModoEvidencia, OrigemEvidencia } from '../src/core/conversa/tipos.ts'
import type { Partida } from '../src/core/conversa/turno.ts'
import { langDe, livroVazio, ORIGENS, paginaDoHistorico, registrarNoLivro, resumoPeriodo, tentativaDe, tentativasNovas } from '../src/core/conversa/livro.ts'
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
}

const COOKIE = 'jogo_sessao'
const MAX_CORPO = 64 * 1024
/** Conta e vínculo trazem a partida feita sem rede (relações, conversas); evidências vêm em lotes pequenos. */
const MAX_CORPO_CONTA = 768 * 1024
const MAX_CORPO_EVIDENCIAS = 256 * 1024
/** Evidências cruas por idioma que o aparelho espelha (o índice vai inteiro; o detalhe ele pede por item). */
const JANELA_DO_APARELHO = 300

function cookie(req: IncomingMessage): string {
  const c = req.headers.cookie ?? ''
  return c.split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) ?? ''
}

async function corpo(req: IncomingMessage, max = MAX_CORPO): Promise<unknown> {
  let n = 0
  const partes: Buffer[] = []
  for await (const p of req) { n += (p as Buffer).length; if (n > max) throw new Error('corpo grande demais'); partes.push(p as Buffer) }
  const txt = Buffer.concat(partes).toString('utf8')
  return txt ? JSON.parse(txt) : {}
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
  const limite = d.turnosPorMinuto ?? 30
  const ritmoVoz = new Map<string, number[]>()
  const limiteVoz = d.falasPorMinuto ?? 90
  const setCookie = (token: string) => `${COOKIE}=${token}; Path=/jogo/; HttpOnly; SameSite=Lax; Max-Age=${400 * 86400}${d.cookieSeguro === false ? '' : '; Secure'}`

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
    try {
      if (req.method === 'GET' && rota === '/saude') return json(res, 200, { ok: true, ...d.info, voz: d.voz ? { ligada: d.voz.ligada(), modelo: d.voz.estado().modelo } : { ligada: false } })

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
        return json(res, 200, { ok: true, resultado })
      }

      // Voz do morador: só a fala de um turno que esta conta tem (a legenda que o motor validou), nunca texto
      // mandado pelo aparelho. Áudio em cache não custa nada; sem chave, sem crédito ou no teto, segue o texto.
      if (req.method === 'GET' && rota === '/conversa/voz') {
        const cidade = texto(url.searchParams.get('cidade'), 20), npc = texto(url.searchParams.get('npc'), 20)
        const ficha = d.mundo.fichas[cidade]?.[npc]
        if (!ficha) return json(res, 404, { erro: 'morador sem conversa livre' })
        if (!d.voz?.ligada()) return json(res, 503, { erro: 'voz-desligada' })
        const agora = d.agora()
        const janela = (ritmoVoz.get(sessao.conta) ?? []).filter(t => agora - t < 60_000)
        if (janela.length >= limiteVoz) return json(res, 429, { erro: 'devagar' })
        ritmoVoz.set(sessao.conta, [...janela, agora])
        const c = await d.armazem.ler(sessao.conta)
        const fala = c?.partida.turnos[texto(url.searchParams.get('turno'), 64)]?.resultado.resposta.fala[num(url.searchParams.get('i') ?? undefined, 0, 9, 0)]
        if (!fala) return json(res, 404, { erro: 'fala desconhecida' })
        const r = await d.voz.falar({ voz: vozDoMorador(cidade, npc, ficha.lang), lang: ficha.lang, texto: fala.orig })
        if ('erro' in r) return r.erro === 'vazio' ? (res.writeHead(204, { 'cache-control': 'no-store' }), void res.end()) : json(res, 503, { erro: `voz-${r.erro}` })
        res.writeHead(200, {
          'content-type': 'audio/mpeg', 'content-length': String(r.audio.length), 'cache-control': 'private, max-age=604800',
          'x-voz-origem': r.origem, 'x-voz-ms': String(r.ms), 'x-voz-modelo': r.modelo,
        })
        return void res.end(r.audio)
      }
      return json(res, 404, { erro: 'rota desconhecida' })
    } catch (e) {
      return json(res, 500, { erro: String(e).slice(0, 200) })
    }
  }
}
