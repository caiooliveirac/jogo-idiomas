// #761: HTTP de verdade em loopback (criarApp + armazém em memória + transporte/conta/sessão da UI).
// Nenhum navegador, dispositivo, serviço pago ou credencial: Opus, STT, bytes, PCM e WebAudio são SIMULAÇÕES.
// Relógio híbrido: espera local real para HTTP/provedores/decode; quadros e duração do áudio avançam virtualmente.
import { setTimeout as esperar } from 'node:timers/promises'
import { writeFileSync } from 'node:fs'
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { criarModelo } from './modelo.ts'
import { criarServicoStt } from './stt.ts'
import { criarServicoTts } from './tts.ts'
import { MUNDO, subir } from './teste-api.ts'
import { livroDaConta } from './armazem.ts'
import { vozDoNpc, vozesDaCidade, MODELO_TTS_CONVERSA } from './vozes-catalogo.ts'
import { PRECO_OPUS_55 } from '../src/core/conversa/resposta.ts'
import type { PedidoTurno, RespostaNpc, ResultadoTurno } from '../src/core/conversa/tipos.ts'
import { emptyVocabStore } from '../src/core/vocab.ts'
import { criarConta } from '../src/ui/conta.ts'
import { criarEnvioVoz, criarTransporteTurno, renderBalaoHtml, respostaVoz, rotaConversaDaUrl } from '../src/ui/conversa-livre.ts'
import { criarAdaptadoresNavegador, criarVozSessao, PERFIS, RESTRICOES_MIC, type AmbienteNavegador, type Relogio, type RespostaVoz } from '../src/ui/voz-sessao.ts'
import { criarTelemetria, normalizarVozes, renderPainelTesteHtml, type PerfilAudio } from '../src/ui/voz-metricas.ts'

const ABERTURA = ['Hallo!']
const TRES = ['Mein rotes Boot ist sehr schnell!', 'Eine Brezel von Oma ist lecker!', 'Der Kaffee von Nico riecht gut!']
const DEVAGAR = ['Ja, gern. Ich spreche langsam.']
const CORTADOS = ['de.lex.Boot', 'de.lex.Brezel', 'de.lex.Kaffee']
const vozLena = vozDoNpc('freiburg', 'lena')!
const camadas = { orig: true, rom: false, pt: true }
const resposta = (falas: string[]): RespostaNpc => ({
  fala: falas.map(orig => ({ orig, rom: '', pt: 'Legenda de teste' })),
  sentido: 'não sintetizar análise', entendeu: true, reformulacao: [], ensino: [],
  correcao: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [],
  apelido: '', improvisos: [], assunto: 'livre', acao: 'nenhuma', item: '',
})
const pedido = (entrada: string, falado: boolean, turno: string): PedidoTurno => ({
  turno, cidade: 'freiburg', npc: 'lena', entrada, nivel: 'A1', hora: 11, tJogo: 0,
  dinheiro: 100, missao: '', revisar: [], camadas: { rom: false, pt: true },
  sugestoesMostradas: [], ...(falado ? { canal: 'fala' as const } : {}),
})
const aguardar = async (pred: () => unknown) => { await expect.poll(pred, { timeout: 2500, interval: 5 }).toBeTruthy() }

function relogioSimulado() {
  let avanco = 0
  const t0 = performance.now()
  const rel: Relogio = {
    agora: () => performance.now() - t0 + avanco,
    definir: (f, ms) => setTimeout(f, ms),
    limpar: id => clearTimeout(id as ReturnType<typeof setTimeout>),
  }
  return { rel, avancar: (ms: number) => { avanco += ms } }
}

/** Implementa só as bordas nativas do WebAudio. O adaptador, processamento PCM/VAD e stop são os de produção. */
function aparelhoDeAudio(clock: ReturnType<typeof relogioSimulado>) {
  const tracks = [0, 1].map(() => ({ parada: false, stop() { this.parada = true } }))
  const estado = { pcm: null as ((ev: { inputBuffer: { getChannelData(): Float32Array } }) => void) | null,
    contextos: [] as Contexto[], atual: null as Fonte | null, tocadas: [] as string[], cortes: 0, mic: [] as MediaStreamConstraints[] }
  let conceder: (() => void) | undefined
  let adiarPermissao = false
  const no = () => ({ connect() {}, disconnect() {}, gain: { value: 1 } })
  class Fonte {
    buffer: { duration: number; texto?: string } | null = null
    onended: (() => void) | null = null
    connect() {}
    disconnect() {}
    start() {
      if (!this.buffer?.texto) return // amostra de silêncio do desbloqueio
      estado.atual = this
      estado.tocadas.push(this.buffer.texto)
    }
    stop() {
      if (estado.atual !== this) return
      estado.cortes++
      estado.atual = null
      this.onended?.()
    }
  }
  class Contexto {
    state = 'suspended'
    sampleRate = 16000
    outputLatency = 0.018 // SIMULAÇÃO: não medida em hardware
    get currentTime() { return clock.rel.agora() / 1000 }
    constructor() { estado.contextos.push(this) }
    async resume() { this.state = 'running' }
    async close() { this.state = 'closed' }
    createGain() { return no() }
    destination = no()
    createAnalyser() { return { ...no(), fftSize: 512, getFloatTimeDomainData: (b: Float32Array) => b.fill(estado.atual ? 0.2 : 0) } }
    createBuffer() { return { duration: 1 / 16000 } }
    createBufferSource() { return new Fonte() }
    createMediaStreamSource() { return no() }
    createScriptProcessor() {
      return { ...no(), set onaudioprocess(f: typeof estado.pcm) { estado.pcm = f } }
    }
    async decodeAudioData(b: ArrayBuffer) {
      await esperar(12) // atraso artificial de decode; bytes são texto UTF-8, NÃO MP3 decodificado
      return { duration: 3, texto: new TextDecoder().decode(b) }
    }
  }
  const ambiente = {
    AudioContext: Contexto,
    mediaDevices: { async getUserMedia(c: MediaStreamConstraints) {
      estado.mic.push(c)
      if (adiarPermissao) await new Promise<void>(r => { conceder = r })
      return { getTracks: () => tracks }
    } },
  } as unknown as AmbienteNavegador
  const ad = criarAdaptadoresNavegador(ambiente, clock.rel)
  // PCM sintético de 1 kHz, quadros de 20 ms. A referência far-end é 0,2 RMS.
  const quadros = (ms: number, amp: number) => {
    const pcm = Float32Array.from({ length: 320 }, (_, i) => amp * Math.sin(2 * Math.PI * i / 16))
    for (let t = 0; t < ms; t += 20) {
      clock.avancar(20)
      estado.pcm?.({ inputBuffer: { getChannelData: () => pcm } })
    }
  }
  return { ...ad, estado, tracks, quadros,
    terminar() {
      const f = estado.atual
      expect(f).not.toBeNull()
      estado.atual = null
      clock.avancar(3000)
      f?.onended?.()
    },
    adiarPermissao() { adiarPermissao = true },
    concederPermissao() { conceder?.() },
  }
}

const relatorios: unknown[] = []
afterAll(() => {
  // Evidência opt-in: o check normal não escreve no repositório.
  if (process.env.VOZ_E2E_RELATORIO) writeFileSync(process.env.VOZ_E2E_RELATORIO, JSON.stringify(relatorios, null, 2) + '\n')
})
const sessoes: { encerrar(): void }[] = []
afterEach(() => { for (const s of sessoes.splice(0)) s.encerrar() })

async function montar(perfil: PerfilAudio = 'alto-falante') {
  const clock = relogioSimulado()
  const audio = aparelhoDeAudio(clock)
  const respostas = [ABERTURA, TRES, DEVAGAR]
  const frasesStt = ['Hallo, Lena!', 'Langsamer, bitte']
  const controle = { falharTts: false, falharOpus: false, segurarTts: '', segurarOpus: false, segurarStt: false }
  const opus: { body: Record<string, unknown>; sinal?: AbortSignal }[] = []
  const tts: { texto: string; voiceId: string; modelo: string; idioma: string; sinal?: AbortSignal; iniciouStream?: boolean; cancelouStream?: boolean }[] = []
  const stt: { wavBytes: number; idioma: FormDataEntryValue | null; sinal?: AbortSignal }[] = []
  const logs: Record<string, unknown>[] = []
  const bloquear = (signal?: AbortSignal) => new Promise<never>((_, reject) => {
    const abortar = () => reject(new DOMException('cancelado no provedor simulado', 'AbortError'))
    if (signal?.aborted) abortar()
    else signal?.addEventListener('abort', abortar, { once: true })
  })
  const modelo = criarModelo({
    modelo: 'claude-opus-5-5', raciocinio: false, esforco: 'low', maxTokens: 1200, precos: PRECO_OPUS_55,
    registrar: l => logs.push(l), podeGastar: () => true, gastou: () => {},
  }, { messages: { create: async (body: Record<string, unknown>, o?: { signal?: AbortSignal }) => {
    opus.push({ body, sinal: o?.signal })
    if (controle.segurarOpus) await bloquear(o?.signal)
    await esperar(17, undefined, { signal: o?.signal })
    if (controle.falharOpus) throw new Error('Opus simulado indisponível')
    return { model: body.model, stop_reason: 'end_turn',
      content: [{ type: 'text', text: JSON.stringify(resposta(respostas.shift() ?? DEVAGAR)) }],
      usage: { input_tokens: 100, output_tokens: 25, cache_read_input_tokens: 200, cache_creation_input_tokens: 0 } }
  } } } as never)
  const servicoTts = criarServicoTts({
    apiKey: 'simulacao-sem-credencial', registrar: l => logs.push(l),
    fetchImpl: async (url, init) => {
      const b = JSON.parse(String(init?.body))
      const id = String(url).match(/text-to-speech\/([^/]+)\/stream/)![1]
      const call: typeof tts[number] = { texto: b.text, voiceId: id, modelo: b.model_id, idioma: b.language_code, sinal: init?.signal ?? undefined }
      tts.push(call)
      if (controle.falharTts) return new Response(null, { status: 503 })
      await esperar(9, undefined, { signal: call.sinal })
      const bytes = new TextEncoder().encode(call.texto)
      const meio = Math.floor(bytes.length / 2)
      return new Response(new ReadableStream<Uint8Array>({
        start(c) {
          c.enqueue(bytes.slice(0, meio))
          call.iniciouStream = true
          if (controle.segurarTts === call.texto) return // stream realmente em voo, sem segundo chunk
          void esperar(13).then(() => {
            if (!call.sinal?.aborted) { c.enqueue(bytes.slice(meio)); c.close() }
          })
        },
        cancel() { call.cancelouStream = true },
      }), { headers: { 'content-type': 'audio/mpeg' } })
    },
  })
  const servicoStt = criarServicoStt({
    apiKey: 'simulacao-sem-credencial', registrar: l => logs.push(l),
    fetchImpl: async (_url, init) => {
      const f = init?.body as FormData
      const wav = f.get('file') as Blob
      const bytes = await wav.arrayBuffer()
      expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('RIFF')
      expect(new DataView(bytes).getUint32(24, true)).toBe(16000)
      stt.push({ wavBytes: wav.size, idioma: f.get('language_code'), sinal: init?.signal ?? undefined })
      if (controle.segurarStt) await bloquear(init?.signal ?? undefined)
      await esperar(11, undefined, { signal: init?.signal ?? undefined })
      return Response.json({ text: frasesStt.shift() ?? 'Hallo!', language_code: 'de' })
    },
  })
  const srv = await subir({ modelo, tts: servicoTts, stt: servicoStt,
    info: { modelo: 'claude-opus-5-5', esforco: 'low', pensamento: 'omitir', apiConfigurada: true } })
  const ap = srv()
  const chamadas: { rota: string; metodo: string; sinal?: AbortSignal; corpo?: PedidoTurno; status?: number; headers?: Headers }[] = []
  const f: typeof fetch = async (url, init) => {
    const rota = String(url).replace('/jogo/api', '')
    const metodo = init?.method ?? 'GET'
    const c: typeof chamadas[number] = { rota, metodo, sinal: init?.signal ?? undefined,
      ...(rota === '/conversa/turno' ? { corpo: JSON.parse(String(init?.body)) } : {}) }
    chamadas.push(c)
    const r = await ap.raw(metodo, rota, init)
    c.status = r.status; c.headers = r.headers
    return r
  }
  const local = new Map<string, string>()
  const conta = criarConta({ fetch: f, armazenamento: { getItem: k => local.get(k) ?? null, setItem: (k, v) => { local.set(k, v) } },
    vocabLocal: emptyVocabStore, aoVocabDaConta: () => {}, aparelho: 'e2e-simulado' })
  expect(await conta.conectar()).toBe(true)
  const transporte = criarTransporteTurno({ conta, fichas: MUNDO.fichas.freiburg, percurso: MUNDO.percursos.de, itens: MUNDO.itens.de }, f)
  const abertura = async () => {
    const x = await transporte({ ...pedido('', false, 'e2e-abertura-01'), modoVoz: true })
    return respostaVoz(x.resultado, x.voz)
  }
  const metricas = criarTelemetria()
  const mostradas: RespostaVoz<ResultadoTurno>[] = []
  const cortes: { turno: string; i: number; ouvidos: number[] }[] = []
  let n = 1
  const sessao = criarVozSessao<ResultadoTurno>({
    ...audio, relogio: clock.rel, fetch: f, perfil, cidade: () => 'freiburg', npc: () => 'lena', lang: () => 'de',
    novoTurno: () => `e2e-turno-${++n}`,
    enviarTurno: criarEnvioVoz(pedido, transporte),
    aoResposta: r => mostradas.push(r), aoMetrica: m => metricas.registrar(m),
    aoCorte: (turno, i, ouvidos) => cortes.push({ turno, i, ouvidos }),
    aoEscuta: evs => conta.espelhar(evs),
  })
  sessoes.push(sessao)
  const lerConta = async () => (await srv.armazem.ler(conta.contaId()))!
  return { audio, controle, chamadas, opus, tts, stt, logs, conta, ap, sessao, abertura, metricas, mostradas, cortes, lerConta,
    envios: () => chamadas.filter(c => c.rota === '/conversa/turno'),
    acabar: async () => { audio.terminar(); await aguardar(() => sessao.estado() === 'ouvindo') },
  }
}

describe('voz E2E #761 — HTTP local, provedores e hardware SIMULADOS', () => {
  it.each(['alto-falante', 'fone'] as const)('%s: abertura, turnos 2 e 3, pausa e Langsamer, bitte sobre o balão 0', async perfil => {
    const x = await montar(perfil)
    const ab = await x.abertura()
    expect(ab.falas).toEqual(ABERTURA)
    const inicio = x.sessao.iniciar(ab)
    expect(x.audio.estado.mic).toEqual([RESTRICOES_MIC])
    await aguardar(() => x.audio.estado.atual && x.metricas.ultimo()?.fimFalaParaInicioReproducaoMs !== undefined)
    expect(x.audio.estado.tocadas).toEqual(ABERTURA)
    await x.acabar()
    expect(await inicio).toBe(true)
    // Frase com hesitação de 900 ms: uma única transcrição e um único turno.
    x.audio.quadros(400, 0.8)
    x.audio.quadros(900, 0)
    expect(x.stt).toHaveLength(0)
    x.audio.quadros(300, 0.8)
    x.controle.segurarTts = TRES[1]
    x.audio.quadros(1560, 0)
    await aguardar(() => x.audio.estado.atual && x.tts.find(t => t.texto === TRES[1])?.iniciouStream)
    await aguardar(() => x.metricas.ultimo()?.fimFalaParaInicioReproducaoMs !== undefined)
    expect(x.envios()).toHaveLength(2)
    expect(x.stt).toHaveLength(1)
    expect(x.stt[0].idioma).toBeNull() // code-switching: não força português
    expect(x.mostradas[0].falas).toEqual(TRES)
    expect(x.audio.estado.tocadas).toEqual([...ABERTURA, TRES[0]])
    const voo = x.tts.find(t => t.texto === TRES[1])!
    // Eco abaixo da margem far-end (fone tem fuga menor); nenhum auto-corte.
    x.audio.quadros(300, perfil === 'alto-falante' ? 0.15 : 0.04)
    expect(x.audio.estado.cortes).toBe(0)
    // Jogador por cima ("Langsamer, bitte"): PCM mais forte que a margem.
    x.audio.quadros(280, 0.9)
    expect(x.audio.estado.cortes).toBe(1)
    expect(x.audio.estado.atual).toBeNull()
    expect(x.cortes).toEqual([{ turno: 'e2e-turno-2', i: 0, ouvidos: [] }])
    await aguardar(() => voo.sinal?.aborted && voo.cancelouStream)
    const pedidoPrefetch = x.chamadas.find(c => c.rota === '/conversa/voz?turno=e2e-turno-2&i=1')!
    expect(pedidoPrefetch.sinal?.aborted).toBe(true)
    expect(x.chamadas.some(c => c.rota === '/conversa/voz?turno=e2e-turno-2&i=2')).toBe(false)
    // Espera de escuta vazia também deve persistir como corte.
    await aguardar(() => x.lerConta().then(c => c.partida.turnos['e2e-turno-2']?.escutaCortada))
    x.audio.quadros(1560, 0)
    await aguardar(() => x.audio.estado.atual && x.mostradas.length === 2)
    await aguardar(() => x.metricas.ultimo()?.fimFalaParaInicioReproducaoMs !== undefined)
    expect(x.envios()).toHaveLength(3)
    expect(x.envios()[2].corpo).toMatchObject({ entrada: 'Langsamer, bitte', modoVoz: true, canal: 'fala', interrompeu: { turno: 'e2e-turno-2', falasOuvidas: 0 } })
    expect(x.opus).toHaveLength(3)
    expect(JSON.stringify(x.opus[2].body.messages)).toContain('interrompeu')
    expect(JSON.stringify(x.opus[2].body.messages)).not.toContain(TRES[1])
    expect(JSON.stringify(x.opus[2].body.messages)).not.toContain(TRES[2])
    expect(x.mostradas[1].falas).toEqual(DEVAGAR)
    await x.acabar()
    await aguardar(() => x.chamadas.filter(c => c.rota === '/conversa/escuta' && c.status === 200).length === 3)

    const c = await x.lerConta()
    expect(Object.keys(c.partida.turnos)).toHaveLength(3)
    expect(c.partida.turnos['e2e-turno-2']).toMatchObject({ escutaCortada: true, escutasRegistradas: [] })
    const livro = livroDaConta(c, 'de')
    const caderno = await x.ap('GET', '/conta/caderno?lang=de')
    expect(caderno.status).toBe(200)
    const ids = caderno.corpo.caderno.itens.map((i: { id: string }) => i.id)
    for (const id of CORTADOS) {
      expect(livro.itens[id]).toBeUndefined()
      expect(ids).not.toContain(id)
      expect(x.conta.partida().registro.indice?.de?.[id]).toBeUndefined()
    }
    expect(c.partida.registro.evidencias.some(e => e.canal === 'escuta' && e.trecho === 'Hallo!')).toBe(true)
    expect(x.conta.partida().registro.evidencias.some(e => e.canal === 'escuta' && e.trecho === 'Hallo!')).toBe(true)
    for (const call of x.opus) {
      expect(call.body).toMatchObject({ model: 'claude-opus-5-5', output_config: { effort: 'low', format: { type: 'json_schema' } } })
      expect(call.body).not.toHaveProperty('thinking')
    }
    expect(x.tts.map(t => t.texto)).toEqual([...ABERTURA, ...TRES.slice(0, 2), ...DEVAGAR])
    for (const voice of x.tts) expect(voice).toMatchObject({ voiceId: vozLena.voiceId, modelo: MODELO_TTS_CONVERSA, idioma: 'de' })
    const h = x.chamadas.find(c => c.rota === '/conversa/voz?turno=e2e-abertura-01&i=0')!.headers!
    for (const k of ['X-TTS-TTFB-Ms', 'X-TTS-Total-Ms', 'X-TTS-Cache', 'X-TTS-Voice-Id', 'X-TTS-Model', 'X-Accel-Buffering']) expect(h.has(k)).toBe(true)
    expect(h.get('X-Accel-Buffering')).toBe('no')
    const ms = x.metricas.lista()
    expect(ms).toHaveLength(3)
    expect(ms[0].ancora).toBe('toque')
    expect(ms[1].inicioInterrupcaoParaCorteMs).toBeGreaterThanOrEqual(PERFIS[perfil].confirmarMs)
    expect(ms[1].inicioInterrupcaoParaCorteMs).toBeLessThan(PERFIS[perfil].confirmarMs + 60)
    expect(ms[1].indicesOuvidos).toEqual([])
    expect(ms[2].interrompeuAnterior).toBe(true)
    for (const m of ms) {
      expect(m.fimFalaParaInicioReproducaoMs!).toBeGreaterThan(m.fimFalaParaBytesMs!)
      expect(m.decodeEStartMs!).toBeGreaterThan(12)
      expect(m.ttsTotalMs!).toBeGreaterThanOrEqual(m.ttsTtfbMs!)
    }
    for (const m of ms.slice(1)) {
      expect(m.deteccaoFimFalaMs!).toBeGreaterThanOrEqual(1500)
      expect(m.transcricaoMs!).toBeGreaterThan(0)
      expect(m.opusMs!).toBeGreaterThan(0)
    }
    relatorios.push({ ambiente: 'SIMULAÇÃO: HTTP local; provedores, PCM, decode, start e duração sintéticos', perfil, metricas: ms, turnos: x.envios().length, stt: x.stt.length, abortouStream: voo.cancelouStream, itensCortadosAusentes: CORTADOS })
    x.sessao.encerrar()
    expect(x.audio.tracks.every(t => t.parada)).toBe(true)
    expect(x.audio.estado.contextos.every(c => c.state === 'closed')).toBe(true)
  })

  it('balão 0 concluído, corte na espera do 1: confirma prefixo e envia falasOuvidas=1, não lista', async () => {
    const x = await montar()
    const ab = await x.abertura()
    void x.sessao.iniciar(ab)
    await aguardar(() => x.audio.estado.atual)
    await x.acabar()
    x.controle.segurarTts = TRES[1]
    x.audio.quadros(400, 0.8); x.audio.quadros(1560, 0)
    await aguardar(() => x.audio.estado.atual && x.tts.find(t => t.texto === TRES[1])?.iniciouStream)
    x.audio.terminar()
    await aguardar(() => x.chamadas.filter(c => c.rota === '/conversa/escuta' && c.status === 200).length === 2)
    x.audio.quadros(400, 0.9)
    expect(x.cortes.at(-1)).toEqual({ turno: 'e2e-turno-2', i: 1, ouvidos: [0] })
    x.audio.quadros(1560, 0)
    await aguardar(() => x.mostradas.length === 2)
    expect(x.envios()[2].corpo?.interrompeu).toMatchObject({ turno: 'e2e-turno-2', falasOuvidas: 1 })
    const c = await x.lerConta()
    expect(c.partida.turnos['e2e-turno-2']).toMatchObject({ escutasRegistradas: [0], escutaCortada: true })
    const livro = livroDaConta(c, 'de')
    expect(livro.itens['de.lex.Boot']).toBeDefined()
    expect(livro.itens['de.lex.Brezel']).toBeUndefined()
    expect(livro.itens['de.lex.Kaffee']).toBeUndefined()
  })

  it.each(['Opus', 'STT', 'TTS'] as const)('fechar a conversa cancela %s em voo no cliente e no servidor', async servico => {
    const x = await montar()
    if (servico === 'Opus') x.controle.segurarOpus = true
    if (servico === 'STT') x.controle.segurarStt = true
    if (servico === 'TTS') x.controle.segurarTts = ABERTURA[0]
    if (servico === 'TTS') void x.sessao.iniciar(await x.abertura())
    else {
      await x.sessao.iniciar()
      x.audio.quadros(400, 0.8)
      x.audio.quadros(1560, 0)
    }
    const upstream = () => servico === 'Opus' ? x.opus[0] : servico === 'STT' ? x.stt[0] : x.tts.find(t => t.iniciouStream)
    await aguardar(upstream)
    x.sessao.encerrar()
    await aguardar(() => upstream()?.sinal?.aborted)
    expect(x.audio.tracks.every(t => t.parada)).toBe(true)
    expect(x.audio.estado.contextos.every(c => c.state === 'closed')).toBe(true)
    const rota = servico === 'Opus' ? '/conversa/turno' : servico === 'STT' ? '/conversa/transcrever' : '/conversa/voz?'
    expect(x.chamadas.find(c => c.rota.startsWith(rota))?.sinal?.aborted).toBe(true)
    if (servico === 'Opus') {
      await aguardar(() => x.logs.some(l => l.erro === 'abortado'))
      expect(Object.keys((await x.lerConta()).partida.turnos)).toEqual([])
    }
    if (servico === 'TTS') await aguardar(() => x.tts[0].cancelouStream)
    expect(x.mostradas).toEqual([])
    expect(x.sessao.estado()).toBe('parado')
  })

  it('permissão de microfone resolvida depois do fechamento não recria contexto nem deixa tracks vivas', async () => {
    const x = await montar()
    x.audio.adiarPermissao()
    const iniciar = x.sessao.iniciar()
    x.sessao.encerrar()
    x.audio.concederPermissao()
    expect(await iniciar).toBe(false)
    expect(x.audio.tracks.every(t => t.parada)).toBe(true)
    expect(x.audio.estado.contextos).toHaveLength(1)
    expect(x.audio.estado.contextos[0].state).toBe('closed')
  })

  it('503 TTS e falha real do adaptador Opus: legenda e turno digitado continuam jogáveis', async () => {
    const x = await montar()
    x.controle.falharTts = true
    const ab = await x.abertura()
    await x.sessao.iniciar(ab)
    expect(x.metricas.ultimo()).toMatchObject({ origemAudio: 'texto', indicesOuvidos: [] })
    expect(x.chamadas.find(c => c.rota.includes('/conversa/voz?'))?.status).toBe(503)
    x.controle.falharOpus = true
    await x.sessao.enviarTexto('Hallo!')
    expect(x.mostradas[0].dados.metricas.origem).toBe('local')
    expect(x.mostradas[0].falas.length).toBeGreaterThan(0)
    expect(renderBalaoHtml(x.mostradas[0].dados.resposta.fala[0], camadas, 'de', 0)).toContain('class="cl-orig"')
    expect(x.metricas.ultimo()).toMatchObject({ origemAudio: 'texto', origemModelo: 'local', origemStt: 'texto' })
    expect(x.sessao.estado()).toBe('ouvindo')
    expect(x.envios()).toHaveLength(2)
    expect(x.audio.estado.tocadas).toEqual([])
    const conta = await x.lerConta()
    expect(conta.partida.registro.evidencias.filter(e => e.canal === 'escuta')).toEqual([])
  })

  it('catálogo real → painel e amostras oficiais de Lena, Frau Hug e Cairo; rota direta', async () => {
    const x = await montar()
    const fr = await x.ap('GET', '/conversa/vozes?cidade=freiburg')
    const ca = await x.ap('GET', '/conversa/vozes?cidade=cairo')
    expect(fr.status).toBe(200)
    expect(ca.status).toBe(200)
    const vs = [...normalizarVozes(fr.corpo), ...normalizarVozes(ca.corpo)]
    expect(vs.find(v => v.npc === 'hug')).toMatchObject({ nome: 'Frau Hug', roteirizado: '/jogo/voz/hug-zjgggl.mp3', candidatas: [expect.objectContaining({ nome: expect.stringContaining('Bärbel'), escolhida: true }), expect.any(Object), expect.any(Object)] })
    expect(vs.find(v => v.npc === 'lena')?.candidatas.length).toBeGreaterThan(1)
    expect(vs.filter(v => v.cidade === 'cairo')).toHaveLength(vozesDaCidade('cairo').length)
    expect(vs.filter(v => v.cidade === 'cairo').every(v => v.status === 'pendente_sotaque_local')).toBe(true)
    const html = renderPainelTesteHtml({ cidade: 'freiburg', npcAtual: 'lena', moradores: [], vozes: vs, turnos: [], perfil: 'alto-falante', pausaMs: 1500 })
    expect(html).toContain('data-vt-cidade="cairo"')
    const cairo = vozesDaCidade('cairo')[0]
    for (const [cidade, npc, i] of [['freiburg', 'lena', 1], ['freiburg', 'hug', 0], ['cairo', cairo.npc, 0]] as const) {
      const r = await x.ap.raw('GET', `/conversa/voz/amostra?cidade=${cidade}&npc=${npc}&candidata=${i}`)
      expect(r.status).toBe(200)
      const reg = vozDoNpc(cidade, npc)!
      expect(await r.text()).toBe(reg.fraseTeste)
      expect(x.tts.at(-1)).toMatchObject({ texto: reg.fraseTeste, voiceId: reg.candidatas[i].voiceId, idioma: reg.languageCodeTts })
    }
    for (const npc of ['lena', 'hug']) expect(rotaConversaDaUrl(new URLSearchParams(`cidade=freiburg&nivel=A1&conversa=${npc}&voz=1&teste=1`), MUNDO.fichas.freiburg)).toEqual({ npc, nivel: 'A1', voz: true, teste: true })
  })
})

