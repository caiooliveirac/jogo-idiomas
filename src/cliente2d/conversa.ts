// Camada de conversa do cliente 2D: conecta o 2D ao motor existente (`src/core/conversa/`),
// à pauta autoral da mala (`PAUTA_MALA`), ao endpoint real do servidor (`POST /jogo/api/conversa/turno`)
// com fallback automático para o motor local (`processarTurno` + `local.ts`), ao avanço real
// de cenas no `Game` (`fecharCenaPelaConversa`) e à continuação pós-mala (Howth / DART).
// Sem DOM e sem import de `three` ou `src/render/`.
import { MALA } from '../content/dublin-arco-mala.ts'
import { PAUTA_MALA } from '../content/dublin-pauta-mala.ts'
import { PERCURSO_EN } from '../content/conversa/dublin.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { beatsDaPauta, cenaPendente, estadoBeatDaPauta, fecharCenaPelaConversa } from '../core/conversa/cena.ts'
import { enredoDoMorador } from '../core/conversa/enredo.ts'
import { juntarErros } from '../core/conversa/erros.ts'
import { aplicarMemoria, registrar } from '../core/conversa/motor.ts'
import { aplicarErros, aplicarEvidencias, aplicarRecapitulacaoAula, aplicarVenda, revisarHoje } from '../core/conversa/ponte.ts'
import type { Fala, Ficha, Lembranca, PautaAula, PedidoTurno, ResultadoTurno } from '../core/conversa/tipos.ts'
import { entradaDeSugestao, processarTurno, relacao } from '../core/conversa/turno.ts'
import { has } from '../core/game.ts'
import { agoraJogo } from '../core/tempo.ts'
import {
  estadoCenaMala,
  MALA_VERDE_OBJETO,
  marcarMalaResolvidaNoDiario2D,
  montarPautaMala2D,
  registrarNotaEnsino2D,
  registrarTelemetriaTurno2D,
  salvarSessao2D,
  type EstadoCenaMala2D,
  type Sessao2D,
  type TelemetriaSessao2D,
} from './sessao.ts'

export { montarPautaMala2D, montarPautaMala2D as montarPautaMala }

/** Rota real do servidor em `server/app.ts` (atrás do nginx em `/jogo/api/`). */
export const ENDPOINT_CONVERSA_2D = '/jogo/api/conversa/turno'
/** Rota de criação/recuperação de cookie de sessão em `server/app.ts`. */
export const ENDPOINT_CONTA_2D = '/jogo/api/conta'
export const TIMEOUT_CONVERSA_MS = 8000

export interface Sugestao2D extends Fala {
  registro?: string
}

export type MotivoFallback2D = 'offline' | 'erro-rede' | 'timeout' | 'erro-http' | 'resposta-invalida'

export interface OpcoesEnvio2D {
  fetch?: typeof fetch
  /** Sobrescreve o endpoint da API (padrão: `/jogo/api/conversa/turno`). */
  endpoint?: string
  /** Sobrescreve o endpoint de sessão de conta para retry 401 (padrão: `/jogo/api/conta`). */
  contaEndpoint?: string
  /** Timeout da chamada HTTP em ms (padrão: 8000). */
  timeoutMs?: number
  /** Força execução direta no motor local sem tentar rede. */
  offline?: boolean
  /** Relógio real em ms (para testes determinísticos). */
  agora?: number
  /** Hora do mundo (0..23.99; padrão: 10.25, logo após o trem das 10:15 de Belfast). */
  hora?: number
  canal?: 'escrita' | 'fala'
  camadas?: { rom: boolean; pt: boolean }
  /** Sugestões exibidas antes do envio (usado pelo motor para honestidade pedagógica). */
  sugestoesMostradas?: Fala[]
  /** Id de turno explícito (para testes de idempotência). */
  turnoId?: string
}

export interface CenaAvancada2D {
  node: string
  terminou: boolean
  escolhaPt: string
  beatAtual: string
  beatResolvido: boolean
}

export interface ResultadoEnvio2D {
  resultado: ResultadoTurno
  origem: 'api' | 'local'
  usouFallbackLocal: boolean
  motivoFallback?: MotivoFallback2D
  cenaAvancada: CenaAvancada2D | null
  estadoMala: EstadoCenaMala2D
  posMalaAtivo: boolean
  sugestoes: Sugestao2D[]
  telemetria: TelemetriaSessao2D
}

const ITENS_EN = curriculoEn.itens
const HORA_PADRAO_DUBLIN = 10.25

function gerarIdTurno(sessao: Sessao2D, npcId: string, agora: number): string {
  sessao.sequenciaTurno++
  const limpo = npcId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'npc'
  const seq = String(sessao.sequenciaTurno).padStart(3, '0')
  const sufixo = Math.abs(agora).toString(36).slice(-6)
  return `t2d-${limpo}-${seq}-${sufixo}`
}

function derivarEndpointConta(endpoint: string, explicito?: string): string {
  if (explicito) return explicito
  if (endpoint.includes('/conversa')) {
    return `${endpoint.slice(0, endpoint.indexOf('/conversa'))}/conta`
  }
  return ENDPOINT_CONTA_2D
}

function semRedeNavegador(opts: OpcoesEnvio2D): boolean {
  if (opts.offline) return true
  if (opts.fetch) return false
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function extrairResultadoHttp(raw: unknown): ResultadoTurno | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const candidato = (o.resultado && typeof o.resultado === 'object' ? o.resultado : o) as Partial<ResultadoTurno>
  if (
    !candidato
    || typeof candidato.turno !== 'string'
    || !candidato.resposta
    || !Array.isArray(candidato.resposta.fala)
    || !candidato.metricas
    || typeof candidato.metricas.origem !== 'string'
  ) {
    return null
  }
  return {
    turno: candidato.turno,
    resposta: {
      fala: candidato.resposta.fala,
      sentido: candidato.resposta.sentido ?? '',
      entendeu: candidato.resposta.entendeu ?? true,
      reformulacao: Array.isArray(candidato.resposta.reformulacao) ? candidato.resposta.reformulacao : [],
      ensino: Array.isArray(candidato.resposta.ensino) ? candidato.resposta.ensino : [],
      correcao: Array.isArray(candidato.resposta.correcao) ? candidato.resposta.correcao : [],
      sugestoes: Array.isArray(candidato.resposta.sugestoes) ? candidato.resposta.sugestoes : [],
      lembrar: Array.isArray(candidato.resposta.lembrar) ? candidato.resposta.lembrar : [],
      mencionadas: Array.isArray(candidato.resposta.mencionadas) ? candidato.resposta.mencionadas : [],
      cumpridas: Array.isArray(candidato.resposta.cumpridas) ? candidato.resposta.cumpridas : [],
      apelido: candidato.resposta.apelido ?? '',
      improvisos: Array.isArray(candidato.resposta.improvisos) ? candidato.resposta.improvisos : [],
      assunto: candidato.resposta.assunto ?? '',
      acao: candidato.resposta.acao ?? 'nenhuma',
      item: candidato.resposta.item ?? '',
      ...(Array.isArray(candidato.resposta.resolveu) ? { resolveu: candidato.resposta.resolveu } : {}),
    },
    evidencias: Array.isArray(candidato.evidencias) ? candidato.evidencias : [],
    venda: candidato.venda ?? null,
    metricas: {
      modelo: candidato.metricas.modelo ?? 'api',
      latenciaMs: Number.isFinite(candidato.metricas.latenciaMs) ? candidato.metricas.latenciaMs : 0,
      entrada: Number.isFinite(candidato.metricas.entrada) ? candidato.metricas.entrada : 0,
      saida: Number.isFinite(candidato.metricas.saida) ? candidato.metricas.saida : 0,
      cacheLeitura: Number.isFinite(candidato.metricas.cacheLeitura) ? candidato.metricas.cacheLeitura : 0,
      cacheEscrita: Number.isFinite(candidato.metricas.cacheEscrita) ? candidato.metricas.cacheEscrita : 0,
      custoUsd: Number.isFinite(candidato.metricas.custoUsd) ? candidato.metricas.custoUsd : 0,
      origem: candidato.metricas.origem === 'api' ? 'api' : 'local',
    },
    erros: {
      novos: Array.isArray(candidato.erros?.novos) ? candidato.erros.novos : [],
      acertou: Array.isArray(candidato.erros?.acertou) ? candidato.erros.acertou : [],
    },
    repetido: Boolean(candidato.repetido),
    ...(candidato.tarefa ? { tarefa: candidato.tarefa } : {}),
    ...(candidato.aula ? { aula: candidato.aula } : {}),
  }
}

async function fetchComTimeout(
  f: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ ok: true; resp: Response; corpo: string } | { ok: false; motivo: 'timeout' | 'erro-rede' }> {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null
  let timer: ReturnType<typeof setTimeout> | undefined
  let expirou = false
  // O timeout cobre também o corpo HTTP: headers sem JSON completo não podem prender a UI.
  const promessaFetch = Promise.resolve().then(async () => {
    const resp = await f(url, { ...init, ...(ctl ? { signal: ctl.signal } : {}) })
    return { resp, corpo: resp.ok ? await resp.text() : '' }
  })
  if (!(timeoutMs > 0)) {
    try {
      return { ok: true, ...await promessaFetch }
    } catch {
      return { ok: false, motivo: 'erro-rede' }
    }
  }
  const promessaTimeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      expirou = true
      ctl?.abort()
      reject(new Error('timeout'))
    }, timeoutMs)
  })
  try {
    const resposta = await Promise.race([promessaFetch, promessaTimeout])
    return { ok: true, ...resposta }
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    return { ok: false, motivo: expirou || /timeout|abort/i.test(msg) ? 'timeout' : 'erro-rede' }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function tentarTurnoServidor(
  ped: PedidoTurno,
  opts: OpcoesEnvio2D,
): Promise<{ resultado: ResultadoTurno } | { motivo: MotivoFallback2D }> {
  if (semRedeNavegador(opts)) return { motivo: 'offline' }
  const f = opts.fetch ?? (typeof fetch !== 'undefined' ? fetch : null)
  if (!f) return { motivo: 'offline' }
  const endpoint = opts.endpoint ?? ENDPOINT_CONVERSA_2D
  const contaEndpoint = derivarEndpointConta(endpoint, opts.contaEndpoint)
  const timeoutMs = opts.timeoutMs ?? TIMEOUT_CONVERSA_MS

  const enviar = () => fetchComTimeout(
    f,
    endpoint,
    {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(ped),
    },
    timeoutMs,
  )

  let tentativa = await enviar()
  if (!tentativa.ok) return { motivo: tentativa.motivo }

  // Em produção (`server/app.ts`), o primeiro POST sem cookie devolve 401: cria sessão anônima em `/conta` e tenta de novo.
  if (tentativa.resp.status === 401) {
    const sess = await fetchComTimeout(
      f,
      contaEndpoint,
      {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ aparelho: 'cliente2d' }),
      },
      timeoutMs,
    )
    if (!sess.ok || !sess.resp.ok) return { motivo: 'erro-http' }
    tentativa = await enviar()
    if (!tentativa.ok) return { motivo: tentativa.motivo }
  }

  if (!tentativa.resp.ok) return { motivo: 'erro-http' }
  let dado: unknown
  try {
    dado = JSON.parse(tentativa.corpo)
  } catch {
    return { motivo: 'resposta-invalida' }
  }
  const resultado = extrairResultadoHttp(dado)
  if (!resultado) return { motivo: 'resposta-invalida' }
  return { resultado }
}

function montarEnredo2D(sessao: Sessao2D, npcId: string): string {
  const est = estadoCenaMala(sessao)
  const partes: string[] = ['O jogador é turista em Dublin aprendendo inglês; ensine registros e gramática em ensino.']
  // O servidor recebe o contexto textual mesmo quando a cidade ainda não registra PautaAula.
  // Priorize fatos/objetivos do MVP antes do resumo longo, respeitando o limite do endpoint.
  if (est.resolvida) {
    const desfecho = est.devolvida
      ? 'Mala verde já devolvida em mãos ao Eoin.'
      : 'Mala verde já registrada nos Achados e Perdidos com Ciarán.'
    partes.push(`${desfecho} Continue naturalmente sem encerrar: ${PAUTA_MALA.depois.assunto}`)
  } else {
    if (est.inspecionada) partes.push(`Etiqueta lida na plataforma 2: ${MALA_VERDE_OBJETO.etiqueta}.`)
    if (npcId === 'ciaran') {
      partes.push(`Modelos de registro: ${PAUTA_MALA.registros[0].frase} / ${PAUTA_MALA.registros[1].frase}. ${PAUTA_MALA.tentativa.regra}`)
    }
  }
  const base = enredoDoMorador(sessao.game, npcId, 210)
  if (base) partes.push(base)
  return partes.join(' ').slice(0, 400)
}

function montarMissao2D(sessao: Sessao2D, npcId: string): string {
  const est = estadoCenaMala(sessao)
  if (est.resolvida) return PAUTA_MALA.depois.assunto.slice(0, 160)
  const pend = cenaPendente(sessao.game, npcId)
  if (pend) return `${pend.node}: ${PAUTA_MALA.funcao}`.slice(0, 160)
  return PAUTA_MALA.funcao.slice(0, 160)
}

function espelharTurnoApiNaPartida(
  sessao: Sessao2D,
  ficha: Ficha,
  entrada: string,
  resultado: ResultadoTurno,
  agora: number,
  tJogo: number,
): void {
  if (resultado.repetido) return
  const p = sessao.partida
  const m = relacao(p, ficha.cidade, ficha.id)
  const abrir = !entrada.trim()
  if (abrir) {
    m.visitas++
    m.ultimaVisita = agora
  }
  registrar(p.registro, resultado.evidencias)
  if (resultado.erros?.novos?.length) {
    juntarErros(p.registro, { v: 1, evidencias: [], segundos: {}, dispensadas: [], erros: resultado.erros.novos })
  }
  if (resultado.erros?.acertou?.length && p.registro.erros?.length) {
    for (const ac of resultado.erros.acertou) {
      const alvo = p.registro.erros.find(e => e.chave === ac.chave && e.lang === ac.lang)
      if (alvo) {
        alvo.acertos = Math.max(alvo.acertos, ac.acertos)
        alvo.intervalo = Math.max(alvo.intervalo, ac.intervalo)
        alvo.proxima = Math.max(alvo.proxima, ac.proxima)
      }
    }
  }
  aplicarMemoria(m, resultado.resposta, { t: agora, tJogo })
  if (!abrir) m.recentes.push({ quem: 'jogador', texto: entrada })
  m.recentes.push({ quem: 'npc', texto: resultado.resposta.fala.map(f => f.orig).join(' ') })
  m.recentes.splice(0, Math.max(0, m.recentes.length - 12))
  m.ultimasFalas = [
    ...resultado.resposta.fala,
    ...resultado.resposta.reformulacao,
    ...resultado.resposta.ensino.map(({ orig, rom, pt }) => ({ orig, rom, pt })),
  ]
  m.ultimoTurno = agora
  p.turnos[resultado.turno] = { t: agora, resultado, cidade: ficha.cidade, npc: ficha.id }
}

function registrarLembrancaMundoMala(
  sessao: Sessao2D,
  rota: 'devolver-eoin' | 'achados-perdidos' | null,
  agora: number,
  tJogo: number,
): void {
  const detalhe = rota === 'devolver-eoin'
    ? ' A mala verde foi devolvida em mãos ao Eoin Duffy.'
    : rota === 'achados-perdidos'
      ? ' A mala verde foi registrada nos Achados e Perdidos de Connolly.'
      : ''
  const texto = `${PAUTA_MALA.lembrancaMundo.texto}${detalhe}`
  for (const npcId of ['ciaran', 'eoin']) {
    const m = relacao(sessao.partida, 'dublin', npcId)
    const ja = m.lembrancas.some(l => l.texto.includes('mala verde de etiqueta E. D.'))
    if (ja) continue
    const proxId = `m${m.lembrancas.reduce((max, x) => Math.max(max, Number(x.id.slice(1)) || 0), 0) + 1}`
    const nova: Lembranca = {
      id: proxId,
      tipo: PAUTA_MALA.lembrancaMundo.tipo,
      texto,
      importancia: PAUTA_MALA.lembrancaMundo.importancia,
      privada: PAUTA_MALA.lembrancaMundo.privada,
      t: agora,
      tJogo,
      mencionadaEm: 0,
    }
    m.lembrancas.push(nova)
  }
}

/**
 * Sugestões iniciais clicáveis para o jogador iniciante (não impedem digitação livre).
 * Adaptam-se ao morador, ao passo real da cena da mala e à continuação pós-mala.
 */
export function sugestoesIniciais2D(sessao: Sessao2D, npcId: string): Sugestao2D[] {
  const est = estadoCenaMala(sessao)
  const pend = cenaPendente(sessao.game, npcId)

  if (npcId === 'ciaran') {
    if (est.resolvida) {
      return [
        { orig: 'Thanks, Ciarán! Which platform goes to Howth?', rom: '', pt: 'Obrigado, Ciarán! Qual plataforma vai para Howth?', registro: 'pós-mala · DART' },
        { orig: 'What time is the next train to Howth?', rom: '', pt: 'Que horas é o próximo trem para Howth?', registro: 'horário' },
        { orig: 'Eoin was very happy! I will mind my bag.', rom: '', pt: 'O Eoin ficou muito feliz! Vou cuidar da minha mala.', registro: 'continuação' },
      ]
    }
    if (pend?.node === 'ciaran_achados') {
      return [
        { orig: 'My name is Caio. Thank you!', rom: '', pt: 'Meu nome é Caio. Obrigado(a)!', registro: 'protocolo' },
        { orig: 'My name is Caio. I’m staying near Temple Bar. Thanks!', rom: '', pt: 'Meu nome é Caio. Estou perto de Temple Bar. Obrigado(a)!', registro: 'completo' },
        { orig: 'Can the owner collect the bag here?', rom: '', pt: 'O dono pode retirar a mala aqui?', registro: 'pergunta' },
      ]
    }
    if (pend?.node === 'ciaran_etiqueta') {
      return [
        { orig: 'I can find the owner.', rom: '', pt: 'Eu posso achar o dono.', registro: 'Rota A · investigar' },
        { orig: 'Lost and Found, please.', rom: '', pt: 'Achados e Perdidos, por favor.', registro: 'Rota B · registrar' },
        { orig: 'I found a green bag. The train was from Belfast at 10:15.', rom: '', pt: 'Encontrei uma mala verde. O trem era de Belfast às 10:15.', registro: 'prática · passado' },
      ]
    }
    if (pend?.node === 'ciaran_busca') {
      return [
        { orig: 'Lost and Found, please.', rom: '', pt: 'Vamos registrar nos Achados e Perdidos, por favor.', registro: 'trocar para Rota B' },
        { orig: 'Where is the bridge? I’ll ask around.', rom: '', pt: 'Onde fica a ponte? Vou perguntar por aí.', registro: 'seguir buscando' },
        { orig: 'Any news from the owner?', rom: '', pt: 'Alguma notícia do dono?', registro: 'pergunta' },
      ]
    }
    return [
      { orig: 'Can I help with the bag?', rom: '', pt: 'Posso ajudar com a mala?', registro: PAUTA_MALA.registros[0].quando },
      { orig: 'Could I help you find the owner?', rom: '', pt: 'Eu poderia ajudar a achar o dono?', registro: PAUTA_MALA.registros[1].quando },
      { orig: 'No bother, I can give you a hand with the suitcase.', rom: '', pt: 'Sem problema, posso dar uma mão com a mala.', registro: PAUTA_MALA.registros[2].quando },
    ]
  }

  if (npcId === 'eoin') {
    if (est.resolvida) {
      if (est.achados) {
        return [
          { orig: 'You’re welcome! Was everything in the bag?', rom: '', pt: 'De nada! Estava tudo na mala?', registro: 'pós-mala · Rota B' },
          { orig: 'Which platform goes to Howth by DART?', rom: '', pt: 'Qual plataforma vai para Howth de DART?', registro: 'passeio' },
          { orig: 'What do you study at Trinity?', rom: '', pt: 'O que você estuda no Trinity?', registro: 'conversa livre' },
        ]
      }
      return [
        { orig: 'No bother! I am glad you got your green bag back.', rom: '', pt: 'Imagina! Que bom que você recuperou a mala verde.', registro: 'pós-mala · Rota A' },
        { orig: 'Are you going to Howth on the DART?', rom: '', pt: 'Você vai a Howth no DART?', registro: 'passeio' },
        { orig: 'Tell me about Merrion Square!', rom: '', pt: 'Me conte sobre Merrion Square!', registro: 'conversa livre' },
      ]
    }
    if (est.pistaDono || est.investigando) {
      return [
        { orig: 'It’s a green bag, E. D., from the 10:15 train from Belfast.', rom: '', pt: 'É uma mala verde, E. D., do trem das 10:15 de Belfast.', registro: 'devolver mala' },
        { orig: 'I found a green bag on platform two. Is this your luggage tag?', rom: '', pt: 'Encontrei uma mala verde na plataforma dois. Esta é a sua etiqueta?', registro: 'confirmar dono' },
        { orig: 'There was a receipt from Moore Street inside.', rom: '', pt: 'Tinha um recibo da Moore Street dentro.', registro: 'detalhe' },
      ]
    }
    return [
      { orig: 'I can help. I’ll ask at the station.', rom: '', pt: 'Eu posso ajudar. Vou perguntar na estação.', registro: 'oferecer ajuda' },
      { orig: 'Did you leave a green bag on platform two?', rom: '', pt: 'Você deixou uma mala verde na plataforma dois?', registro: 'pergunta' },
      { orig: 'What time was your train from Belfast?', rom: '', pt: 'Que horas era o seu trem de Belfast?', registro: 'horário' },
    ]
  }

  if ((npcId === 'maeve' || npcId === 'aoife' || npcId === 'siobhan') && est.investigando && !est.pistaDono && !est.resolvida) {
    return [
      { orig: 'I found a green bag. Do you know E. D.?', rom: '', pt: 'Encontrei uma mala verde. Você conhece E. D.?', registro: 'pista do dono' },
      { orig: 'Whose bag is it? The train was from Belfast at 10:15.', rom: '', pt: 'De quem é a mala? O trem era de Belfast às 10:15.', registro: 'investigar' },
      { orig: 'There is a receipt from Moore Street.', rom: '', pt: 'Tem um recibo da Moore Street.', registro: 'recibo' },
    ]
  }

  // Demais moradores (ou Maeve/Aoife fora da busca da mala): sugestões derivadas da própria ficha.
  const ficha = sessao.fichas[npcId]
  const out: Sugestao2D[] = []
  if (ficha) {
    for (const op of ficha.oportunidades ?? []) {
      for (const alt of op.alternativas ?? []) {
        if (out.length < 2) out.push({ orig: alt.orig, rom: alt.rom, pt: alt.pt, registro: op.situacao })
      }
    }
    for (const obj of ficha.objetos ?? []) {
      if (out.length < 3) out.push({ orig: `What is ${obj.orig}?`, rom: '', pt: `O que é ${obj.pt}?`, registro: 'objeto' })
    }
  }
  if (!out.length) {
    out.push(
      { orig: 'Hello! How are you?', rom: '', pt: 'Olá! Como você está?' },
      { orig: 'Can you help me, please?', rom: '', pt: 'Você pode me ajudar, por favor?' },
    )
  }
  return out.slice(0, 3)
}

function textoIdentificaMalaParaEoin(texto: string): boolean {
  const t = texto.toLowerCase()
  if (/\bred\b|\b4:15\b|\bcork\b|\bgalway\b/.test(t)) return false
  const mencionaMalaVerde = /\bgreen\s+(?:bag|suitcase)\b/.test(t) || (/\bgreen\b/.test(t) && /\b(?:bag|suitcase|luggage)\b/.test(t))
  const mencionaDetalhe = /\bbelfast\b|\b10:15\b|\be\.?\s*d\.?\b|\btag\b|\bplatform\b|\bconnolly\b|\breceipt\b|\bmoore\s+street\b|\bowner\b/.test(t)
  return mencionaMalaVerde && mencionaDetalhe
}

function tentarAvancarCenaMala(
  sessao: Sessao2D,
  npcId: string,
  texto: string,
  canal: 'escrita' | 'fala',
  resultado: ResultadoTurno,
  porSugestao: boolean,
  somenteNos?: readonly string[],
): CenaAvancada2D | null {
  const limpo = texto.trim()
  if (!limpo) return null
  const g = sessao.game
  const s = g.state

  // Anti-travamento na Rota A: se o jogador já decidiu procurar o dono e descreve diretamente
  // a mala verde (com detalhe da etiqueta/trem) ao próprio Eoin, confirma a pista do dono
  // antes de disparar o nó oficial `eoin_devolver`.
  if (
    npcId === 'eoin'
    && has(s, MALA.investigar)
    && !has(s, MALA.pista)
    && !has(s, MALA.achados)
    && !has(s, MALA.devolvida)
    && textoIdentificaMalaParaEoin(limpo)
  ) {
    s.flags.push(MALA.pista)
    s.memoryRevision++
  }

  const pend = cenaPendente(g, npcId, somenteNos?.length ? { somenteNos } : undefined)
  if (!pend) return null

  const objetivos = new Set<string>(resultado.resposta.resolveu ?? [])
  const lower = limpo.toLowerCase()

  if (pend.node === 'ciaran_mala') {
    if (/\b(?:can|could)\s+i\s+(?:help|give\s+you\s+a\s+hand)\b|\bhelp\s+with\b|\bgive\s+you\s+a\s+hand\b/.test(lower)) {
      objetivos.add('en.can.pedir-ajuda')
    }
  } else if (pend.node === 'ciaran_achados') {
    const respondeuHorario = /\b10:15\b/.test(lower) && !/\b(?:name|i'?m|call\s+me|staying|thanks|thank\s+you)\b/.test(lower)
    if (!respondeuHorario && (resultado.resposta.sentido === 'disse o nome' || /\b(?:my\s+name\s+is|i'?m\s+[a-z]{2,}|staying\s+near)\b/i.test(limpo))) {
      objetivos.add('en.can.apresentar-se')
    }
  } else if (pend.node === 'maeve_mala' || pend.node === 'aoife_mala' || pend.node === 'siobhan_mala') {
    const respondeuErrado = /\b(?:red\s+bag|was\s+it\s+red|4:15|your\s+bag)\b/.test(lower)
    if (!respondeuErrado && /\b(?:e\.?\s*d\.?|eoin|green\s+(?:bag|suitcase)|moore\s+street|belfast|luggage\s+tag|receipt)\b/.test(lower)) {
      for (const obj of pend.objetivos) objetivos.add(obj)
    }
  } else if (pend.node === 'eoin_devolver') {
    const respondeuErrado = /\b(?:red\s+bag|4:15|cork)\b/.test(lower)
    if (!respondeuErrado && (/\bgreen\s+(?:bag|suitcase)\b/.test(lower) || (/\bgreen\b/.test(lower) && /\b(?:belfast|10:15)\b/.test(lower)))) {
      objetivos.add('en.can.descrever-objetos')
    }
  } else if (pend.node === 'ciaran_eco') {
    if (resultado.resposta.sentido === 'agradeceu' || /\b(?:thanks|thank\s+you|cheers|happy)\b/.test(lower)) {
      objetivos.add('en.can.agradecer')
    }
  } else if (pend.node === 'eoin_retirou') {
    if (/\b(?:welcome|no\s+bother|no\s+problem|glad|happy)\b/.test(lower)) {
      objetivos.add('en.can.agradecer')
    }
  }

  let textoParaCena = limpo
  let assistida = porSugestao

  // Desambiguação explícita para nós com 2 escolhas válidas (`ciaran_etiqueta`) ou `ciaran_busca`
  // quando o jogador escreve em inglês livre com a intenção clara sem repetir vírgula/"please".
  let cena = fecharCenaPelaConversa(g, npcId, {
    texto: textoParaCena,
    entrada: canal,
    objetivosResolvidos: [...objetivos],
    itemVendido: resultado.venda?.item,
    trocaFeita: Boolean(resultado.venda),
    assistida,
    ...(somenteNos?.length ? { somenteNos } : {}),
  })

  if (!cena && pend.node === 'ciaran_etiqueta') {
    const querAchados = /\blost\s*(?:and|&)\s*found\b|\bregister\b/.test(lower)
    const querProcurar = /\bfind\s+(?:the\s+)?owner\b|\blook\s+for\s+(?:the\s+)?owner\b|\bask\s+around\b/.test(lower)
    if (querAchados && !querProcurar) {
      textoParaCena = 'Lost and Found, please.'
      assistida = true
    } else if (querProcurar && !querAchados) {
      textoParaCena = 'I can find the owner.'
      assistida = true
    }
    if (textoParaCena !== limpo) {
      cena = fecharCenaPelaConversa(g, npcId, {
        texto: textoParaCena,
        entrada: canal,
        assistida,
        ...(somenteNos?.length ? { somenteNos } : {}),
      })
    }
  } else if (!cena && pend.node === 'ciaran_busca') {
    if (/\blost\s*(?:and|&)\s*found\b|\bregister\b/.test(lower)) {
      cena = fecharCenaPelaConversa(g, npcId, {
        texto: 'Lost and Found, please.',
        entrada: canal,
        assistida: true,
      })
    }
  }

  if (!cena) return null
  return {
    node: cena.node,
    terminou: cena.terminou,
    escolhaPt: cena.choice.pt,
    beatAtual: cena.beatAtual,
    beatResolvido: cena.beatResolvido,
  }
}

function notasAulaPadraoParaCena(
  npcId: string,
  est: EstadoCenaMala2D,
  cenaAvancada: CenaAvancada2D | null,
): (Fala & { nota: string })[] {
  const reg0 = PAUTA_MALA.registros[0]
  const reg1 = PAUTA_MALA.registros[1]
  const reg2 = PAUTA_MALA.registros[2]
  if (est.resolvida) {
    return [
      {
        orig: PAUTA_MALA.depois.pergunta,
        rom: '',
        pt: 'Qual plataforma? Que horas é o seu trem?',
        nota: 'Depois de resolver a mala, use estas perguntas no balcão para planejar o DART até Howth.',
      },
      {
        orig: PAUTA_MALA.tentativa.reformulacao,
        rom: '',
        pt: 'Encontrei uma mala verde. O trem era de Belfast.',
        nota: PAUTA_MALA.tentativa.regra,
      },
    ]
  }
  if (cenaAvancada?.node === 'ciaran_mala' || est.aberta) {
    const v = PAUTA_MALA.variacoes[0]
    return [
      {
        orig: PAUTA_MALA.tentativa.exemplo,
        rom: '',
        pt: 'Encontrei uma mala verde na plataforma dois.',
        nota: PAUTA_MALA.tentativa.regra,
      },
      {
        orig: `A ${v.cor} bag from ${v.origem} at ${v.horario}, platform ${v.plataforma}.`,
        rom: '',
        pt: `Uma mala vermelha de ${v.origem} às ${v.horario}, plataforma ${v.plataforma}.`,
        nota: 'Treino de variação: troque cor, origem, horário e plataforma mantendo a estrutura.',
      },
    ]
  }
  if (npcId === 'eoin') {
    return [
      {
        orig: PAUTA_MALA.tentativa.reformulacao,
        rom: '',
        pt: 'Encontrei uma mala verde. O trem era de Belfast.',
        nota: PAUTA_MALA.tentativa.regra,
      },
    ]
  }
  return [
    { orig: reg0.frase, rom: '', pt: 'Posso ajudar com a mala?', nota: `Registro direto: ${reg0.quando}` },
    { orig: reg1.frase, rom: '', pt: 'Eu poderia ajudar a achar o dono?', nota: `Registro educado (could): ${reg1.quando}` },
    { orig: reg2.frase, rom: '', pt: 'Sem problema, posso dar uma mão com a mala.', nota: `Registro local de Dublin: ${reg2.quando}` },
  ]
}

/**
 * Enriquecimento pedagógico EXCLUSIVO do modo local (sem API): garante que o jogador
 * continue vivendo a aula da mala ("a conversa é a aula") e a continuação pós-mala
 * mesmo sem rede, sem alterar evidências nem métricas produzidas por `processarTurno`.
 */
function enriquecerRespostaLocal2D(
  sessao: Sessao2D,
  npcId: string,
  entrada: string,
  resultado: ResultadoTurno,
  cenaAvancada: CenaAvancada2D | null,
  estAntes: EstadoCenaMala2D,
  estDepois: EstadoCenaMala2D,
): void {
  const r = resultado.resposta
  const abrir = !entrada.trim()
  const nivel = sessao.nivel
  const desfechoAgora = !estAntes.resolvida && estDepois.resolvida

  if (!r.ensino.length && (npcId === 'ciaran' || npcId === 'eoin' || npcId === 'maeve' || npcId === 'aoife')) {
    r.ensino = notasAulaPadraoParaCena(npcId, estDepois, cenaAvancada)
  }

  if (abrir && npcId === 'ciaran') {
    if (estDepois.resolvida) {
      r.fala = [
        { orig: PAUTA_MALA.depois.recapitulacao, rom: '', pt: 'Ótimo, então. Você já sabe descrever uma mala, ler a etiqueta e procurar o dono. Cuide da sua própria mala!' },
        { orig: `Fancy a trip to Howth on the DART? ${PAUTA_MALA.depois.pergunta}`, rom: '', pt: 'Topa um passeio a Howth no DART? Qual plataforma? Que horas é o seu trem?' },
      ]
      r.assunto = 'viagem a Howth pelo DART'
      r.acao = 'nenhuma'
    } else if (!estDepois.aberta) {
      r.fala = [
        { orig: 'Hello! Welcome to Connolly Station.', rom: '', pt: 'Olá! Bem-vindo(a) à estação Connolly.' },
        { orig: 'Look, someone left a green bag on platform two. Can you help?', rom: '', pt: 'Olha, alguém deixou uma mala verde na plataforma dois. Pode ajudar?' },
      ]
      r.assunto = 'mala esquecida'
      r.acao = 'nenhuma'
    }
  } else if (abrir && npcId === 'eoin') {
    if (estDepois.achados) {
      r.fala = [
        { orig: 'I got my bag at Lost and Found! Ciarán told me you brought it in. Thanks a million!', rom: '', pt: 'Peguei a minha mala nos Achados e Perdidos! O Ciarán me contou que você levou. Muitíssimo obrigado!' },
      ]
      r.assunto = 'agradecimento pós-mala'
      r.acao = 'nenhuma'
    } else if (estDepois.devolvida) {
      r.fala = [
        { orig: 'Hi again! Thanks a million for bringing back my green bag. Are you heading to Howth on the DART?', rom: '', pt: 'Oi de novo! Muitíssimo obrigado por devolver a minha mala verde. Você vai a Howth no DART?' },
      ]
      r.assunto = 'conversa pós-mala com Eoin'
      r.acao = 'nenhuma'
    } else if (estDepois.pistaDono || estDepois.investigando) {
      r.fala = [
        { orig: 'You found a bag at Connolly? What colour is it, and which train was it from?', rom: '', pt: 'Você achou uma mala em Connolly? De que cor ela é, e de qual trem veio?' },
      ]
      r.assunto = 'confirmar a mala perdida'
      r.acao = 'nenhuma'
    }
  } else if (cenaAvancada) {
    const dialogo = sessao.game.city.dialog[nivel]
    const prox = dialogo[cenaAvancada.beatAtual]
    if (cenaAvancada.node === 'ciaran_mala' && prox) {
      r.fala = [
        { orig: 'Grand! Read the tag with me: green bag, E. D., 10:15 train from Belfast, receipt from Moore Street.', rom: '', pt: 'Ótimo! Leia a etiqueta comigo: mala verde, E. D., trem das 10:15 de Belfast, recibo da Moore Street.' },
        { orig: 'Find the owner, or Lost and Found?', rom: '', pt: 'Achar o dono, ou Achados e Perdidos?' },
      ]
      r.assunto = 'etiqueta da mala'
      r.acao = 'nenhuma'
    } else if (cenaAvancada.node === 'ciaran_etiqueta' && estDepois.investigando) {
      r.fala = [
        { orig: 'Grand! Take the tag details and ask Maeve at Trinity or Aoife at the pub.', rom: '', pt: 'Ótimo! Leve os dados da etiqueta e pergunte à Maeve no Trinity ou à Aoife no pub.' },
      ]
      r.assunto = 'procurar o dono'
      r.acao = 'nenhuma'
    } else if (cenaAvancada.node === 'ciaran_etiqueta' && cenaAvancada.beatAtual === 'ciaran_achados') {
      r.fala = [
        { orig: 'No bother. Lost and Found is behind the ticket office. Your name, please?', rom: '', pt: 'Sem problema. Os Achados e Perdidos ficam atrás da bilheteria. Seu nome, por favor?' },
      ]
      r.assunto = 'achados e perdidos'
      r.acao = 'nenhuma'
    } else if (cenaAvancada.node === 'ciaran_achados' && desfechoAgora) {
      r.fala = [
        { orig: 'Thanks a million! Here is your Lost and Found receipt. The owner can collect the bag here.', rom: '', pt: 'Muitíssimo obrigado! Aqui está o seu protocolo. O dono pode retirar a mala aqui.' },
        { orig: `${PAUTA_MALA.depois.recapitulacao} ${PAUTA_MALA.depois.pergunta}`, rom: '', pt: 'Ótimo! Você já sabe lidar com uma mala perdida. Qual plataforma? Que horas é o seu trem para Howth?' },
      ]
      r.assunto = 'mala registrada · DART para Howth'
      r.acao = 'nenhuma'
    } else if (cenaAvancada.node === 'maeve_mala' || cenaAvancada.node === 'aoife_mala' || cenaAvancada.node === 'siobhan_mala') {
      r.fala = [
        { orig: 'E. D.? That’s Eoin Duffy! He takes the 10:15 train from Belfast and works near Merrion Square.', rom: '', pt: 'E. D.? É o Eoin Duffy! Ele pega o trem das 10:15 de Belfast e trabalha perto de Merrion Square.' },
      ]
      r.assunto = 'pista do dono Eoin'
      r.acao = 'nenhuma'
    } else if (cenaAvancada.node === 'eoin_devolver' && desfechoAgora) {
      r.fala = [
        { orig: 'My green bag! Thanks a million! Here is a thank-you note for you.', rom: '', pt: 'Minha mala verde! Muitíssimo obrigado! Tome um bilhete de agradecimento para você.' },
        { orig: 'Are you taking the DART to Howth later, or visiting Trinity?', rom: '', pt: 'Você vai pegar o DART para Howth mais tarde, ou visitar o Trinity?' },
      ]
      r.assunto = 'mala devolvida · planos em Dublin'
      r.acao = 'nenhuma'
    }
  } else if (estAntes.resolvida && r.acao !== 'despedir') {
    // Continuação pós-mala em modo local: mantém memória da mala e puxa o assunto seguinte.
    r.acao = 'nenhuma'
    if (r.sentido === 'algo que o modo local não entende' || !r.entendeu) {
      r.entendeu = true
      if (npcId === 'ciaran') {
        r.fala = [
          { orig: 'Grand, so! The DART to Howth goes from platform five. What time is your train?', rom: '', pt: 'Ótimo, então! O DART para Howth sai da plataforma cinco. Que horas é o seu trem?' },
        ]
        r.assunto = 'viagem a Howth pelo DART'
      } else if (npcId === 'eoin') {
        r.fala = [
          { orig: 'Thanks again for helping with my green bag! Howth by DART is lovely — check the timetable at Connolly.', rom: '', pt: 'Obrigado de novo por ajudar com a minha mala verde! Howth de DART é lindo — confira o quadro de horários em Connolly.' },
        ]
        r.assunto = 'conversa pós-mala com Eoin'
      }
    }
  }

  r.sugestoes = sugestoesIniciais2D(sessao, npcId).map(({ orig, rom, pt }) => ({ orig, rom, pt }))
}

function capturarNotasDoTurno(sessao: Sessao2D, npcId: string, resultado: ResultadoTurno, agora: number): void {
  const r = resultado.resposta
  for (const e of r.ensino) {
    registrarNotaEnsino2D(sessao, {
      tipo: 'ensino',
      orig: e.orig,
      rom: e.rom,
      pt: e.pt,
      nota: e.nota,
      npc: npcId,
      t: agora,
    })
  }
  for (const ref of r.reformulacao) {
    registrarNotaEnsino2D(sessao, {
      tipo: 'reformulacao',
      orig: ref.orig,
      rom: ref.rom,
      pt: ref.pt,
      nota: 'Forma mais natural sugerida na conversa.',
      npc: npcId,
      t: agora,
    })
  }
  for (const cor of r.correcao) {
    registrarNotaEnsino2D(sessao, {
      tipo: 'correcao',
      orig: cor.natural.orig,
      rom: cor.natural.rom,
      pt: cor.natural.pt,
      nota: cor.porque || `Você disse "${cor.disse}".`,
      npc: npcId,
      t: agora,
    })
  }
}

function registrarHistorico(
  sessao: Sessao2D,
  npcId: string,
  entrada: string,
  resultado: ResultadoTurno,
  agora: number,
): void {
  const lista = (sessao.historicoPorNpc[npcId] ??= [])
  if (entrada.trim()) {
    lista.push({
      quem: 'jogador',
      npc: npcId,
      texto: entrada.trim(),
      falas: [{ orig: entrada.trim(), rom: '', pt: '' }],
      t: agora,
    })
  }
  lista.push({
    quem: 'npc',
    npc: npcId,
    texto: resultado.resposta.fala.map(f => f.orig).join(' '),
    falas: resultado.resposta.fala,
    t: agora,
    origem: resultado.metricas.origem,
    custoUsd: resultado.metricas.custoUsd,
  })
  if (lista.length > 30) lista.splice(0, lista.length - 30)
}

/** Abre a conversa com um morador (entrada vazia → saudação/abertura no motor). */
export function abrirConversa2D(
  sessao: Sessao2D,
  npcId: string,
  opts: OpcoesEnvio2D = {},
): Promise<ResultadoEnvio2D> {
  return enviarFala2D(sessao, npcId, '', opts)
}

/**
 * Envia uma fala do jogador (ou `''` para abrir conversa) a um morador de Dublin:
 * 1) Tenta `POST /jogo/api/conversa/turno` (ou `opts.endpoint`) com `fetch` injetável;
 * 2) Em erro de rede, timeout ou resposta indisponível, executa `processarTurno` no motor local;
 * 3) Aplica evidências, erros, venda e avanço de cena (`fecharCenaPelaConversa`) no `Game` real;
 * 4) Garante fechamento da mala (Rota A com Eoin ou Rota B com Ciarán), recapitulação no Caderno,
 *    memória de mundo (`PAUTA_MALA.lembrancaMundo`) e continuação pós-mala sem resetar flags;
 * 5) Acumula telemetria (`turnos`, API vs local, `custoUsdTotal` e `custoUsdPorCena`) e salva no storage.
 */
export async function enviarFala2D(
  sessao: Sessao2D,
  npcId: string,
  texto: string,
  opts: OpcoesEnvio2D = {},
): Promise<ResultadoEnvio2D> {
  const ficha = sessao.fichas[npcId]
  if (!ficha) throw new Error(`Morador desconhecido em Dublin 2D: ${npcId}`)

  const agora = opts.agora ?? Date.now()
  const hora = opts.hora ?? HORA_PADRAO_DUBLIN
  const canal = opts.canal ?? 'escrita'
  const tJogo = agoraJogo(sessao.game.state)
  const estAntes = estadoCenaMala(sessao)
  const pauta: PautaAula = sessao.pauta
  const aulaCiaranAtiva = npcId === 'ciaran' && !has(sessao.game.state, 'ciaran:mala')
  const estadoBeat = aulaCiaranAtiva
    ? estadoBeatDaPauta(sessao.game, 'ciaran', pauta, sessao.beatPauta)
    : null
  if (estadoBeat) sessao.beatPauta = estadoBeat

  const npcDef = sessao.game.city.npcs.find(n => n.id === npcId)
  const turnoId = opts.turnoId ?? gerarIdTurno(sessao, npcId, agora)
  const sugestoesMostradas = opts.sugestoesMostradas ?? []

  const pedido: PedidoTurno = {
    turno: turnoId,
    cidade: 'dublin',
    npc: npcId,
    entrada: texto.slice(0, 300),
    nivel: sessao.nivel,
    hora,
    tJogo,
    dinheiro: sessao.game.state.hero.money,
    missao: montarMissao2D(sessao, npcId),
    revisar: revisarHoje(sessao.game, 'en', agora),
    camadas: opts.camadas ?? { rom: false, pt: sessao.nivel === 'A1' },
    sugestoesMostradas,
    canal,
    enredo: montarEnredo2D(sessao, npcId),
    assuntos: npcDef?.curriculo?.filter(id => id.includes('.can.')) ?? [],
    ...(estadoBeat ? {
      pautaId: estadoBeat.pautaId,
      beatAtual: estadoBeat.beatAtual,
      beatResolvido: estadoBeat.beatResolvido,
    } : {}),
  }

  let resultado: ResultadoTurno
  let usouFallbackLocal = false
  let motivoFallback: MotivoFallback2D | undefined
  let veioDaHttp = false

  const tentativaApi = await tentarTurnoServidor(pedido, opts)
  if ('resultado' in tentativaApi) {
    resultado = tentativaApi.resultado
    veioDaHttp = true
  } else {
    usouFallbackLocal = true
    motivoFallback = tentativaApi.motivo
    resultado = await processarTurno(sessao.partida, pedido, {
      fichas: sessao.fichas,
      percurso: PERCURSO_EN,
      itens: ITENS_EN,
      agora,
      modelo: async () => null,
      pautas: [pauta],
    })
  }

  if (veioDaHttp) {
    espelharTurnoApiNaPartida(sessao, ficha, texto, resultado, agora, tJogo)
  }

  // Aplica evidências, venda e erros no `Game` real usando exatamente as pontes do motor.
  aplicarEvidencias(sessao.game, resultado.evidencias, ITENS_EN, agora)
  aplicarVenda(sessao.game, resultado, ficha.nome)
  aplicarErros(sessao.game, resultado, agora)

  // Avança a cena da mala no `Game` real sem duplicar regras do diálogo.
  const porSugestao = Boolean(texto.trim()) && entradaDeSugestao('en', texto, sugestoesMostradas)
  const somenteNos = aulaCiaranAtiva ? beatsDaPauta(sessao.game, pauta) : undefined
  const cenaAvancada = tentarAvancarCenaMala(sessao, npcId, texto, canal, resultado, porSugestao, somenteNos)
  if (cenaAvancada && aulaCiaranAtiva) {
    sessao.beatPauta = {
      pautaId: pauta.id,
      beatAtual: cenaAvancada.beatAtual,
      beatResolvido: cenaAvancada.beatResolvido,
    }
  }

  const estDepois = estadoCenaMala(sessao)

  // Fechamento da cena da mala: salva itens-chave no Caderno e registra lembrança pública no mundo.
  if (!estAntes.resolvida && estDepois.resolvida) {
    sessao.aulaConcluida = true
    marcarMalaResolvidaNoDiario2D(sessao)
    registrarLembrancaMundoMala(sessao, estDepois.rota, agora, tJogo)
    if (pauta.itensCaderno?.length) {
      aplicarRecapitulacaoAula(sessao.game, pauta.itensCaderno, {
        lang: 'en',
        npc: npcId,
        pautaId: pauta.id,
        agora,
      })
    }
  } else if (resultado.aula?.itensCaderno?.length) {
    aplicarRecapitulacaoAula(sessao.game, resultado.aula.itensCaderno, {
      lang: 'en',
      npc: npcId,
      pautaId: resultado.aula.pautaId ?? pauta.id,
      agora,
    })
  }

  // Liberação explícita da conversa pós-mala: qualquer turno após `mala:resolvida` conta como continuação
  // sem jamais resetar flags da mala.
  const posMalaAtivo = estAntes.resolvida
  if (posMalaAtivo && texto.trim()) {
    sessao.conversaPosMala.realizada = true
    sessao.conversaPosMala.turnos++
    if (!sessao.conversaPosMala.npcs.includes(npcId)) {
      sessao.conversaPosMala.npcs.push(npcId)
    }
    sessao.conversaPosMala.ultimoAssunto = resultado.resposta.assunto || PAUTA_MALA.depois.assunto
  }

  // No modo local (sem API), garante notas didáticas e continuação natural com `PAUTA_MALA`.
  if (resultado.metricas.origem === 'local') {
    enriquecerRespostaLocal2D(sessao, npcId, texto, resultado, cenaAvancada, estAntes, estDepois)
  }

  capturarNotasDoTurno(sessao, npcId, resultado, agora)
  registrarHistorico(sessao, npcId, texto, resultado, agora)

  if (!resultado.repetido) {
    const cenaId = resultado.aula?.pautaId ?? (posMalaAtivo ? 'pos-mala' : pauta.id)
    registrarTelemetriaTurno2D(sessao, {
      cena: cenaId,
      origem: resultado.metricas.origem,
      custoUsd: resultado.metricas.custoUsd,
      posMala: posMalaAtivo,
    })
  }

  salvarSessao2D(sessao, agora)

  const estadoAtualizado = estadoCenaMala(sessao)
  const alvoDaMala = !estadoAtualizado.resolvida && (
    npcId === 'ciaran' || (estadoAtualizado.investigando && ['eoin', 'aoife', 'maeve'].includes(npcId))
  )
  const sugestoes = alvoDaMala || !resultado.resposta.sugestoes.length
    ? sugestoesIniciais2D(sessao, npcId)
    : resultado.resposta.sugestoes.map(s => ({ ...s }))

  return {
    resultado,
    origem: resultado.metricas.origem,
    usouFallbackLocal,
    ...(motivoFallback ? { motivoFallback } : {}),
    cenaAvancada,
    estadoMala: estadoAtualizado,
    posMalaAtivo,
    sugestoes,
    telemetria: {
      ...sessao.telemetria,
      custoUsdPorCena: { ...sessao.telemetria.custoUsdPorCena },
      porCena: { ...sessao.telemetria.porCena },
    },
  }
}
