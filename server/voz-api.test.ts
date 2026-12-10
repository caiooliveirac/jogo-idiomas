// Testes do backend de voz (issue #677 / t3): Opus 5.5 effort low (sem thinking:disabled),
// TTS ElevenLabs eleven_v4_turbo exclusivo sobre fala[].orig, cache LRU/disco,
// escuta honesta no livroDaConta, STT opcional (200/413/503), amostras Lena/Frau Hug e AbortSignal.
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { ESQUEMA_RESPOSTA } from '../src/core/conversa/prompt.ts'
import type { RespostaNpc } from '../src/core/conversa/tipos.ts'
import { montarContexto, partidaVazia } from '../src/core/conversa/turno.ts'
import { lerPedido, MAX_CORPO_AUDIO } from './app.ts'
import { criarModelo, resolverPensamento, type ModeloComSinal } from './modelo.ts'
import { criarServicoStt, resolverLanguageCodeStt, type ServicoStt } from './stt.ts'
import { charsTtsNoLog, criarServicoTts } from './tts.ts'
import { MUNDO, subir } from './teste-api.ts'
import { CATALOGO_VOZES_PADRAO, MODELO_TTS_CONVERSA, precosDoModeloCompat } from './voz-compat.ts'

const pastasTmp: string[] = []
afterEach(() => {
  for (const p of pastasTmp.splice(0)) rmSync(p, { recursive: true, force: true })
})
const novaPasta = (prefixo: string) => {
  const p = mkdtempSync(join(tmpdir(), prefixo))
  pastasTmp.push(p)
  return p
}

function respostaMock(fala: { orig: string; rom?: string; pt?: string }[], extra: Partial<RespostaNpc> = {}): RespostaNpc {
  return {
    fala: fala.map(f => ({ orig: f.orig, rom: f.rom ?? '', pt: f.pt ?? '' })),
    sentido: 'ANALISE_INTERNA_NAO_FALADA',
    entendeu: true,
    reformulacao: [{ orig: 'REFORMULACAO_NAO_FALADA', rom: '', pt: 'não sintetizar' }],
    ensino: [{ orig: 'ENSINO_NAO_FALADO', rom: '', pt: 'não sintetizar', nota: 'NOTA_NAO_FALADA' }],
    correcao: [{
      disse: 'ERRO_NAO_FALADO',
      natural: { orig: 'CORRECAO_NAO_FALADA', rom: '', pt: '' },
      porque: 'PORQUE_NAO_FALADO',
      tipo: 'gramatica',
    }],
    sugestoes: [{ orig: 'SUGESTAO_NAO_FALADA', rom: '', pt: '' }],
    lembrar: [],
    mencionadas: [],
    cumpridas: [],
    apelido: '',
    improvisos: [],
    assunto: 'padaria',
    acao: 'nenhuma',
    item: '',
    ...extra,
  }
}

function modeloFixo(r: RespostaNpc): ModeloComSinal {
  return async () => ({
    r,
    m: { modelo: 'claude-opus-5-5', latenciaMs: 42, entrada: 100, saida: 50, cacheLeitura: 80, cacheEscrita: 0, custoUsd: 0.002, origem: 'api' },
  })
}

function respostaStreamMp3(bytes: Buffer, delayAntesPrimeiroChunkMs = 0, delayEntreChunksMs = 0): Response {
  const meio = Math.max(1, Math.floor(bytes.length / 2))
  const c1 = bytes.subarray(0, meio)
  const c2 = bytes.subarray(meio)
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (delayAntesPrimeiroChunkMs > 0) await new Promise(r => setTimeout(r, delayAntesPrimeiroChunkMs))
      controller.enqueue(new Uint8Array(c1))
      if (c2.length > 0) {
        if (delayEntreChunksMs > 0) await new Promise(r => setTimeout(r, delayEntreChunksMs))
        controller.enqueue(new Uint8Array(c2))
      }
      controller.close()
    },
  })
  return new Response(stream, { status: 200, headers: { 'content-type': 'audio/mpeg' } })
}

const turnoHug = (id: string, entrada = '', extra: Record<string, unknown> = {}) => ({
  turno: id,
  cidade: 'freiburg',
  npc: 'hug',
  entrada,
  nivel: 'A1',
  hora: 9,
  tJogo: 1,
  dinheiro: 500,
  ...extra,
})

describe('Opus 5.5 effort low e AbortSignal em server/modelo.ts', () => {
  it('resolve pensamento=omitir automaticamente para claude-opus* e envia output_config effort=low + json_schema', async () => {
    expect(resolverPensamento({ modelo: 'claude-opus-5-5', raciocinio: false })).toBe('omitir')
    expect(resolverPensamento({ modelo: 'claude-opus-5-5', raciocinio: true })).toBe('omitir')
    expect(resolverPensamento({ modelo: 'claude-opus-5-5', raciocinio: false, pensamento: 'adaptive' })).toBe('adaptive')
    expect(resolverPensamento({ modelo: 'claude-haiku-5-5', raciocinio: false })).toBe('disabled')
    expect(resolverPensamento({ modelo: 'claude-haiku-5-5', raciocinio: true })).toBe('adaptive')

    let paramsCapturados: Record<string, unknown> | null = null
    let optsCapturados: { signal?: AbortSignal } | undefined
    const mockClient = {
      messages: {
        create: async (params: Record<string, unknown>, opts?: { signal?: AbortSignal }) => {
          paramsCapturados = params
          optsCapturados = opts
          return {
            model: 'claude-opus-5-5',
            stop_reason: 'end_turn',
            content: [{ type: 'text', text: JSON.stringify(respostaMock([{ orig: 'Guten Tag! Eine Brezel?' }])) }],
            usage: { input_tokens: 120, output_tokens: 45, cache_creation_input_tokens: 0, cache_read_input_tokens: 800 },
          }
        },
      },
    }

    let gastoTotal = 0
    const logs: Record<string, unknown>[] = []
    const modelo = criarModelo({
      modelo: 'claude-opus-5-5',
      raciocinio: false,
      esforco: 'low',
      maxTokens: 1200,
      precos: precosDoModeloCompat('claude-opus-5-5'),
      registrar: l => logs.push(l),
      podeGastar: () => true,
      gastou: u => { gastoTotal += u },
    }, mockClient as never)

    const ficha = FICHAS.freiburg.hug
    const ped = lerPedido(turnoHug('t-opus-0001', 'Hallo'))
    expect(typeof ped).not.toBe('string')
    const contexto = montarContexto(partidaVazia(), ficha, ped as never, {
      fichas: FICHAS.freiburg,
      percurso: MUNDO.percursos.de,
      itens: CURRICULOS.de.itens,
      agora: Date.now(),
    })

    const ac = new AbortController()
    const res = await modelo({ ficha, historico: [], contexto, entrada: 'Hallo', signal: ac.signal })
    expect(res).not.toBeNull()
    expect(paramsCapturados).not.toBeNull()
    expect(paramsCapturados!.model).toBe('claude-opus-5-5')
    // Regra #285: Opus 5.5 recusa `thinking: { type: 'disabled' }` -> campo `thinking` deve estar ausente.
    expect('thinking' in paramsCapturados!).toBe(false)
    expect(paramsCapturados!.output_config).toEqual({
      effort: 'low',
      format: { type: 'json_schema', schema: ESQUEMA_RESPOSTA },
    })
    expect(optsCapturados?.signal).toBe(ac.signal)
    expect(gastoTotal).toBeGreaterThan(0)
    expect(logs[0]).toMatchObject({ npc: 'hug', modelo: 'claude-opus-5-5', ok: true })
  })

  it('cancela imediatamente a chamada ao Opus quando o AbortSignal dispara', async () => {
    let signalRecebido: AbortSignal | undefined
    const mockClient = {
      messages: {
        create: (_params: unknown, opts?: { signal?: AbortSignal }) => new Promise((_resolve, reject) => {
          signalRecebido = opts?.signal
          opts?.signal?.addEventListener('abort', () => {
            const err = new Error('aborted')
            err.name = 'AbortError'
            reject(err)
          })
        }),
      },
    }
    const logs: Record<string, unknown>[] = []
    const modelo = criarModelo({
      modelo: 'claude-opus-5-5',
      raciocinio: false,
      esforco: 'low',
      maxTokens: 1200,
      precos: precosDoModeloCompat('claude-opus-5-5'),
      registrar: l => logs.push(l),
      podeGastar: () => true,
      gastou: () => undefined,
    }, mockClient as never)

    const ficha = FICHAS.freiburg.hug
    const ped = lerPedido(turnoHug('t-opus-abort1', 'Hallo'))
    const contexto = montarContexto(partidaVazia(), ficha, ped as never, {
      fichas: FICHAS.freiburg,
      percurso: MUNDO.percursos.de,
      itens: CURRICULOS.de.itens,
      agora: Date.now(),
    })

    const ac = new AbortController()
    const prom = modelo({ ficha, historico: [], contexto, entrada: 'Hallo', signal: ac.signal })
    ac.abort()
    const out = await prom
    expect(out).toBeNull()
    expect(signalRecebido?.aborted).toBe(true)
    expect(logs[0]).toMatchObject({ npc: 'hug', erro: 'abortado' })
  })
})

describe('GET /saude nunca vaza chaves e expõe metadados de voz', () => {
  it('omite qualquer chave secreta e reporta modelo, esforco, pensamento, tts e stt', async () => {
    const tts = criarServicoTts({ apiKey: 'sk-eleven-segredo-999', fetchImpl: async () => respostaStreamMp3(Buffer.from('ID3fake')) })
    const stt = criarServicoStt({ apiKey: 'sk-eleven-segredo-999', fetchImpl: async () => new Response(JSON.stringify({ text: 'ok' })) })
    const srv = await subir({
      tts,
      stt,
      info: {
        modelo: 'claude-opus-5-5',
        esforco: 'medium',
        esforcoAssistente: 'low',
        tetoUsdDia: 10,
        tetoAssistenteUsdDia: 3,
        pensamento: 'omitir',
        regras: 'teste',
        apiConfigurada: true,
        // Tentativa proposital de vazamento: precisa ser removida por sanitizarSaude.
        ANTHROPIC_API_KEY: 'sk-ant-VAZAMENTO',
        ELEVENLABS_API_KEY: 'sk-eleven-VAZAMENTO',
        secretToken: 'nao-pode-sair',
      },
    })
    const ap = srv()
    const r = await ap('GET', '/saude')
    expect(r.status).toBe(200)
    expect(r.corpo).toMatchObject({
      ok: true,
      modelo: 'claude-opus-5-5',
      esforco: 'medium',
      esforcoAssistente: 'low',
      tetoUsdDia: 10,
      tetoAssistenteUsdDia: 3,
      pensamento: 'omitir',
      apiConfigurada: true,
      ttsConfigurado: true,
      ttsModelo: MODELO_TTS_CONVERSA,
      sttConfigurado: true,
    })
    const bruto = JSON.stringify(r.corpo)
    expect(bruto).not.toContain('sk-ant')
    expect(bruto).not.toContain('sk-eleven')
    expect(bruto).not.toContain('nao-pode-sair')
    expect(bruto).not.toContain('ANTHROPIC_API_KEY')
    expect(bruto).not.toContain('ELEVENLABS_API_KEY')
  })
})

describe('GET /conversa/voz: fidelidade a fala[].orig, isolamento, prefetch e cache', () => {
  it('sintetiza EXCLUSIVAMENTE fala[i].orig validada, ignora forja de texto/NPC, bloqueia outra conta e devolve headers X-TTS-*', async () => {
    const chamadas: { url: string; body: Record<string, unknown>; apiKey: string | null }[] = []
    const tts = criarServicoTts({
      apiKey: 'chave-servidor-tts',
      formato: 'mp3_44100_64',
      fetchImpl: async (input, init) => {
        const headers = new Headers(init?.headers)
        chamadas.push({
          url: String(input),
          body: JSON.parse(String(init?.body)) as Record<string, unknown>,
          apiKey: headers.get('xi-api-key'),
        })
        return respostaStreamMp3(Buffer.from('ID3-MP3-HUG-AUDIO'), 2, 2)
      },
    })

    const rMock = respostaMock([
      { orig: 'Guten Tag! Eine Brezel, bitte?', pt: 'Bom dia! Um brezel?' },
      { orig: 'Noch etwas dazu?', pt: 'Mais alguma coisa?' },
    ])
    const srv = await subir(modeloFixo(rMock), { tts })
    const jogadorA = srv()
    const jogadorB = srv()
    await jogadorA('POST', '/conta', { aparelho: 'iphone' })
    await jogadorB('POST', '/conta', { aparelho: 'outro' })

    const tResp = await jogadorA('POST', '/conversa/turno', turnoHug('t-voz-0001', 'Hallo'))
    expect(tResp.status).toBe(200)
    expect(tResp.corpo.voz).toEqual({
      disponivel: true,
      voiceId: '2u6kiLUHZQyWv9FSjahn',
      modelo: 'eleven_v4_turbo',
      falas: 2,
    })

    // Tentativa de injetar texto e forjar outro NPC pela query string: o servidor DEVE ignorar ambos.
    const audio0 = await jogadorA.raw('GET', '/conversa/voz?turno=t-voz-0001&i=0&texto=FORJADO&npc=nico&cidade=kyoto')
    expect(audio0.status).toBe(200)
    expect(audio0.headers.get('content-type')).toBe('audio/mpeg')
    expect(audio0.headers.get('cache-control')).toBe('no-store')
    expect(audio0.headers.get('x-accel-buffering')).toBe('no')
    expect(audio0.headers.get('x-tts-cache')).toBe('miss')
    expect(audio0.headers.get('x-tts-voice-id')).toBe('2u6kiLUHZQyWv9FSjahn')
    expect(audio0.headers.get('x-tts-model')).toBe('eleven_v4_turbo')
    expect(Number(audio0.headers.get('x-tts-ttfb-ms'))).toBeGreaterThanOrEqual(0)
    expect(Number(audio0.headers.get('x-tts-total-ms'))).toBeGreaterThanOrEqual(Number(audio0.headers.get('x-tts-ttfb-ms')))
    expect(Buffer.from(await audio0.arrayBuffer()).toString()).toBe('ID3-MP3-HUG-AUDIO')

    expect(chamadas).toHaveLength(1)
    expect(chamadas[0].url).toBe('https://api.elevenlabs.io/v1/text-to-speech/2u6kiLUHZQyWv9FSjahn/stream?output_format=mp3_44100_64')
    expect(chamadas[0].apiKey).toBe('chave-servidor-tts')
    expect(chamadas[0].body).toEqual({
      text: 'Guten Tag! Eine Brezel, bitte?',
      model_id: 'eleven_v4_turbo',
      language_code: 'de',
    })
    // Nunca pode sintetizar analise/sentido/correcao/ensino/reformulacao/texto forjado.
    const textoEnviado = String(chamadas[0].body.text)
    expect(textoEnviado).not.toContain('FORJADO')
    expect(textoEnviado).not.toContain('ANALISE_INTERNA')
    expect(textoEnviado).not.toContain('CORRECAO_NAO_FALADA')
    expect(textoEnviado).not.toContain('ENSINO_NAO_FALADO')

    // Suporte a Range (Safari iOS <audio>) reaproveita cache hit.
    const parcial = await jogadorA.raw('GET', '/conversa/voz?turno=t-voz-0001&i=0', { headers: { range: 'bytes=0-2' } })
    expect(parcial.status).toBe(206)
    expect(parcial.headers.get('content-range')).toBe('bytes 0-2/17')
    expect(parcial.headers.get('x-tts-cache')).toBe('hit')
    expect(parcial.headers.get('x-tts-ttfb-ms')).toBe('0')
    expect(Buffer.from(await parcial.arrayBuffer()).toString()).toBe('ID3')
    expect(chamadas).toHaveLength(1)

    // Outro usuário não acessa o turno de jogadorA (404).
    const intruso = await jogadorB.raw('GET', '/conversa/voz?turno=t-voz-0001&i=0')
    expect(intruso.status).toBe(404)

    // Sem sessão: 401; índice inválido: 400; índice fora do limite: 404.
    const anon = srv()
    expect((await anon.raw('GET', '/conversa/voz?turno=t-voz-0001&i=0')).status).toBe(401)
    expect((await jogadorA.raw('GET', '/conversa/voz?turno=t-voz-0001&i=-1')).status).toBe(400)
    expect((await jogadorA.raw('GET', '/conversa/voz?turno=t-voz-0001&i=abc')).status).toBe(400)
    expect((await jogadorA.raw('GET', '/conversa/voz?turno=t-voz-0001&i=5')).status).toBe(404)
    expect((await jogadorA.raw('GET', '/conversa/voz?turno=t-inexistente&i=0')).status).toBe(404)
  })

  it('inicia síntese apenas no GET cancelável e devolve hit na repetição', async () => {
    let resolverStream!: () => void
    let chamadasUpstream = 0
    const tts = criarServicoTts({
      apiKey: 'chave-prefetch',
      fetchImpl: async () => {
        chamadasUpstream++
        await new Promise<void>(r => { resolverStream = r })
        return respostaStreamMp3(Buffer.from('ID3-PREFETCH-BALAO-0'))
      },
    })

    const srv = await subir(modeloFixo(respostaMock([{ orig: 'Hallo! Willkommen!' }])), { tts })
    const ap = srv()
    await ap('POST', '/conta', { aparelho: 'iphone' })

    const ped = lerPedido(turnoHug('t-pref-0001', 'Hallo', {
      modoVoz: true,
      interrompeu: { turno: 't-pref-0000', falasOuvidas: 1, trechoOuvido: 'Guten Tag' },
    }))
    expect(ped).toMatchObject({
      modoVoz: true,
      interrompeu: { turno: 't-pref-0000', falasOuvidas: 1, trechoOuvido: 'Guten Tag' },
    })

    const t = await ap('POST', '/conversa/turno', turnoHug('t-pref-0001', 'Hallo', {
      modoVoz: true,
      interrompeu: { turno: 't-pref-0000', falasOuvidas: 1, trechoOuvido: 'Guten Tag' },
    }))
    expect(t.status).toBe(200)
    // Sem geração órfã quando o jogador fecha antes de baixar o áudio.
    expect(chamadasUpstream).toBe(0)

    const pAudio1 = ap.raw('GET', '/conversa/voz?turno=t-pref-0001&i=0')
    await expect.poll(() => chamadasUpstream).toBe(1)
    resolverStream()
    const audio1 = await pAudio1
    expect(audio1.status).toBe(200)
    expect(audio1.headers.get('x-tts-cache')).toBe('miss')
    expect(Buffer.from(await audio1.arrayBuffer()).toString()).toBe('ID3-PREFETCH-BALAO-0')
    expect(chamadasUpstream).toBe(1)

    // Repetição do mesmo balão: cache hit instantâneo (TTFB 0 ms, zero chamadas extras).
    const audio2 = await ap.raw('GET', '/conversa/voz?turno=t-pref-0001&i=0')
    expect(audio2.status).toBe(200)
    expect(audio2.headers.get('x-tts-cache')).toBe('hit')
    expect(audio2.headers.get('x-tts-ttfb-ms')).toBe('0')
    expect(audio2.headers.get('x-tts-total-ms')).toBe('0')
    expect(chamadasUpstream).toBe(1)
  })

  it('compartilha síntese em voo; só cancela o upstream quando sai o último leitor', async () => {
    let sinais: AbortSignal[] = []
    let fluxos: ReadableStreamDefaultController<Uint8Array>[] = []
    let cancelados = 0
    const tts = criarServicoTts({
      apiKey: 'simulada',
      fetchImpl: async (_url, init) => {
        sinais.push(init!.signal!)
        return new Response(new ReadableStream<Uint8Array>({
          start(c) { fluxos.push(c) },
          cancel() { cancelados++ },
        }))
      },
    })
    const ped = { texto: 'Hallo!', voiceId: 'simulada' }
    const a = new AbortController(), b = new AbortController()
    const p1 = tts.sintetizar({ ...ped, signal: a.signal }).catch(e => e)
    const p2 = tts.sintetizar({ ...ped, signal: b.signal })
    await expect.poll(() => sinais.length).toBe(1)
    a.abort()
    expect(await p1).toMatchObject({ codigo: 'abortado' })
    expect(sinais[0].aborted).toBe(false)
    fluxos[0].enqueue(Buffer.from('audio-simulado'))
    fluxos[0].close()
    expect((await p2).audio.toString()).toBe('audio-simulado')
    const c = new AbortController(), d = new AbortController()
    const p3 = tts.sintetizar({ ...ped, texto: 'Guten Tag!', signal: c.signal }).catch(e => e)
    const p4 = tts.sintetizar({ ...ped, texto: 'Guten Tag!', signal: d.signal }).catch(e => e)
    await expect.poll(() => sinais.length).toBe(2)
    c.abort(); d.abort()
    expect(await p3).toMatchObject({ codigo: 'abortado' })
    expect(await p4).toMatchObject({ codigo: 'abortado' })
    await expect.poll(() => cancelados).toBe(1)
    expect(sinais[1].aborted).toBe(true)
    // Voo cancelado não contamina a geração seguinte.
    const p5 = tts.sintetizar({ ...ped, texto: 'Guten Tag!' })
    await expect.poll(() => sinais.length).toBe(3)
    fluxos[2].enqueue(Buffer.from('novo-audio'))
    fluxos[2].close()
    expect((await p5).audio.toString()).toBe('novo-audio')
  })

  it('reserva o teto de caracteres também para sínteses simultâneas', async () => {
    let fluxo: ReadableStreamDefaultController<Uint8Array> | undefined
    let chamadas = 0
    const tts = criarServicoTts({
      apiKey: 'simulada', maxCharsDia: 10,
      fetchImpl: async () => {
        chamadas++
        return new Response(new ReadableStream<Uint8Array>({ start(c) { fluxo = c } }))
      },
    })
    const ped = { texto: 'Hallo!', voiceId: 'simulada' }
    const primeira = tts.sintetizar(ped)
    await expect.poll(() => chamadas).toBe(1)
    await expect(tts.sintetizar({ ...ped, texto: 'Danke!' })).rejects.toMatchObject({ codigo: 'teto-diario' })
    fluxo!.enqueue(Buffer.from('audio-simulado')); fluxo!.close()
    await primeira
    await expect(tts.sintetizar({ ...ped, texto: 'Danke!' })).rejects.toMatchObject({ codigo: 'teto-diario' })
    expect(chamadas).toBe(1)
  })

  it('devolve 503 limpo quando TTS não está configurado ou atinge o teto diário de caracteres', async () => {
    // 1. Sem TTS configurado
    const srvSem = await subir(modeloFixo(respostaMock([{ orig: 'Guten Tag!' }])))
    const apSem = srvSem()
    await apSem('POST', '/conta', {})
    const t1 = await apSem('POST', '/conversa/turno', turnoHug('t-semtts-01', ''))
    expect(t1.corpo.voz.disponivel).toBe(false)
    const r503 = await apSem('GET', '/conversa/voz?turno=t-semtts-01&i=0')
    expect(r503.status).toBe(503)
    expect(r503.corpo).toEqual({ ok: false, erro: 'tts-indisponivel' })

    // 2. Teto diário atingido (verificando também leitura do log em disco)
    const logDir = novaPasta('jogo-tts-log-')
    writeFileSync(join(logDir, '2026-12-07.jsonl'), JSON.stringify({ tipo: 'tts', ok: true, chars: 95 }) + '\n')
    expect(charsTtsNoLog(logDir, '2026-12-07')).toBe(95)

    const ttsTeto = criarServicoTts({
      apiKey: 'chave-teto',
      maxCharsDia: 100,
      charsIniciaisHoje: charsTtsNoLog(logDir, '2026-12-07'),
      agora: () => Date.UTC(2026, 11, 7, 12),
      fetchImpl: async () => respostaStreamMp3(Buffer.from('nao-chamado')),
    })
    const srvTeto = await subir(modeloFixo(respostaMock([{ orig: 'Guten Tag! Eine Brezel?' }])), { tts: ttsTeto })
    const apTeto = srvTeto()
    await apTeto('POST', '/conta', {})
    await apTeto('POST', '/conversa/turno', turnoHug('t-tetotts-01', ''))
    const rTeto = await apTeto('GET', '/conversa/voz?turno=t-tetotts-01&i=0')
    expect(rTeto.status).toBe(503)
    expect(rTeto.corpo).toEqual({ ok: false, erro: 'tts-indisponivel' })
  })
})

describe('POST /conversa/escuta: registro honesto apenas dos índices ouvidos', () => {
  it('grava no livroDaConta somente o balão ouvido e nunca o balão cortado', async () => {
    const rMock = respostaMock([
      { orig: 'Guten Tag! Eine Brezel, bitte.', pt: 'Bom dia! Um brezel.' },
      { orig: 'Möchten Sie auch einen Kaffee ohne Milch?', pt: 'Quer também um café sem leite?' },
    ])
    const srv = await subir(modeloFixo(rMock))
    const ap = srv()
    const contaResp = await ap('POST', '/conta', { aparelho: 'iphone' })
    const contaId = contaResp.corpo.conta as string

    const turno = await ap('POST', '/conversa/turno', turnoHug('t-escuta-001', '', { modoVoz: true }))
    expect(turno.status).toBe(200)

    // Antes de confirmar a escuta, nenhum item das falas novas do NPC deve ter entrado no livro.
    const contaAntes = (await srv.armazem.ler(contaId))!
    expect(contaAntes.livros.de?.itens['de.lex.Brezel']).toBeUndefined()
    expect(contaAntes.livros.de?.itens['de.lex.Kaffee']).toBeUndefined()
    expect(contaAntes.livros.de?.itens['de.lex.Milch']).toBeUndefined()

    // Jogador ouviu só o balão 0 e interrompeu o balão 1 ("Langsamer, bitte").
    const escuta = await ap('POST', '/conversa/escuta', {
      turno: 't-escuta-001',
      cidade: 'freiburg',
      npc: 'hug',
      indicesOuvidos: [0],
      cortada: true,
      trechoOuvido: 'Guten Tag! Eine Brezel, bitte.',
    })
    expect(escuta.status).toBe(200)
    expect(escuta.corpo.ok).toBe(true)
    expect(escuta.corpo.repetido).toBe(false)
    const itensOuvidos = (escuta.corpo.evidencias as { item: string; canal: string }[]).map(e => e.item)
    expect(itensOuvidos).toContain('de.lex.Brezel')
    expect(itensOuvidos).not.toContain('de.lex.Kaffee')
    expect(itensOuvidos).not.toContain('de.lex.Milch')
    expect(escuta.corpo.evidencias[0].canal).toBe('escuta')

    // Conferência direta no livroDaConta persistido: só Brezel entrou; Kaffee e Milch (cortados) nunca entraram.
    const contaDepois = (await srv.armazem.ler(contaId))!
    expect(contaDepois.livros.de.itens['de.lex.Brezel']).toBeDefined()
    expect(contaDepois.livros.de.itens['de.lex.Kaffee']).toBeUndefined()
    expect(contaDepois.livros.de.itens['de.lex.Milch']).toBeUndefined()

    // Idempotência: reenviar o mesmo pedido devolve repetido=true sem duplicar evidências.
    const escutaRep = await ap('POST', '/conversa/escuta', {
      turno: 't-escuta-001',
      cidade: 'freiburg',
      npc: 'hug',
      indicesOuvidos: [0],
      cortada: true,
    })
    expect(escutaRep.status).toBe(200)
    expect(escutaRep.corpo.repetido).toBe(true)
    expect(escutaRep.corpo.evidencias).toEqual([])

    // Corte antes de concluir qualquer balão (indicesOuvidos: []): não grava nada no livroDaConta.
    await ap('POST', '/conversa/turno', turnoHug('t-escuta-002', '', { modoVoz: true }))
    const escutaZero = await ap('POST', '/conversa/escuta', {
      turno: 't-escuta-002',
      cidade: 'freiburg',
      npc: 'hug',
      indicesOuvidos: [],
      cortada: true,
    })
    expect(escutaZero.status).toBe(200)
    expect(escutaZero.corpo.evidencias).toEqual([])
    const contaZero = (await srv.armazem.ler(contaId))!
    expect(contaZero.livros.de.itens['de.lex.Kaffee']).toBeUndefined()
    expect(contaZero.livros.de.itens['de.lex.Milch']).toBeUndefined()
  })
})

describe('AbortSignal ao fechar conexão HTTP durante Opus, TTS ou STT', () => {
  it('aborta chamada ao Opus e não grava o turno quando o cliente fecha a conexão', async () => {
    let entrouNoModelo!: () => void
    const modeloEntrou = new Promise<void>(r => { entrouNoModelo = r })
    let abortouModelo!: () => void
    const modeloAbortado = new Promise<void>(r => { abortouModelo = r })
    let signalVisto: AbortSignal | undefined

    const modeloLento: ModeloComSinal = async (c) => {
      signalVisto = c.signal
      entrouNoModelo()
      await new Promise<void>(resolve => {
        if (c.signal?.aborted) { abortouModelo(); resolve(); return }
        c.signal?.addEventListener('abort', () => { abortouModelo(); resolve() }, { once: true })
      })
      return null
    }

    const srv = await subir(modeloLento)
    const ap = srv()
    const contaId = (await ap('POST', '/conta', { aparelho: 'iphone' })).corpo.conta as string

    const ac = new AbortController()
    const reqProm = ap.raw('POST', '/conversa/turno', {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(turnoHug('t-abort-opus1', 'Hallo')),
      signal: ac.signal,
    }).catch(e => e)

    await modeloEntrou
    ac.abort()
    await Promise.all([reqProm, modeloAbortado])

    expect(signalVisto?.aborted).toBe(true)
    const conta = (await srv.armazem.ler(contaId))!
    expect(conta.partida.turnos['t-abort-opus1']).toBeUndefined()
  })

  it('aborta síntese upstream do TTS quando o cliente fecha GET /conversa/voz', async () => {
    let entrouNoTts!: () => void
    const ttsEntrou = new Promise<void>(r => { entrouNoTts = r })
    let abortouTts!: () => void
    const ttsAbortado = new Promise<void>(r => { abortouTts = r })
    let signalUpstream: AbortSignal | undefined

    const tts = criarServicoTts({
      apiKey: 'chave-abort-tts',
      fetchImpl: (_input, init) => new Promise((_resolve, reject) => {
        signalUpstream = init?.signal ?? undefined
        entrouNoTts()
        init?.signal?.addEventListener('abort', () => {
          abortouTts()
          const err = new Error('aborted')
          err.name = 'AbortError'
          reject(err)
        }, { once: true })
      }),
    })

    const srv = await subir(modeloFixo(respostaMock([{ orig: 'Guten Tag!' }])), { tts })
    const ap = srv()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turnoHug('t-abort-tts01', ''))

    const ac = new AbortController()
    const reqProm = ap.raw('GET', '/conversa/voz?turno=t-abort-tts01&i=0', { signal: ac.signal }).catch(e => e)
    await ttsEntrou
    ac.abort()
    await Promise.all([reqProm, ttsAbortado])

    expect(signalUpstream?.aborted).toBe(true)
  })

  it('aborta STT upstream quando o cliente fecha POST /conversa/transcrever', async () => {
    let entrouNoStt!: () => void
    const sttEntrou = new Promise<void>(r => { entrouNoStt = r })
    let abortouStt!: () => void
    const sttAbortado = new Promise<void>(r => { abortouStt = r })
    let signalStt: AbortSignal | undefined

    const stt: ServicoStt = {
      modelo: 'scribe_v1',
      transcrever: (ped) => new Promise((_resolve, reject) => {
        signalStt = ped.signal
        entrouNoStt()
        ped.signal?.addEventListener('abort', () => {
          abortouStt()
          const err = new Error('aborted')
          err.name = 'AbortError'
          reject(err)
        }, { once: true })
      }),
    }

    const srv = await subir({ stt })
    const ap = srv()
    await ap('POST', '/conta', {})

    const ac = new AbortController()
    const reqProm = ap.raw('POST', '/conversa/transcrever?lang=de', {
      headers: { 'content-type': 'audio/mp4' },
      body: new Uint8Array([1, 2, 3, 4]),
      signal: ac.signal,
    }).catch(e => e)
    await sttEntrou
    ac.abort()
    await Promise.all([reqProm, sttAbortado])

    expect(signalStt?.aborted).toBe(true)
  })
})

describe('POST /conversa/transcrever: 200 com mock STT, 413 acima do limite, 503 sem chave', () => {
  it('envia FormData ao Scribe, suporta code-switching (omitir/hint), rejeita >512KiB com 413 e devolve 503 sem STT', async () => {
    expect(resolverLanguageCodeStt('de')).toBeUndefined()
    expect(resolverLanguageCodeStt('de', 'auto')).toBeUndefined()
    expect(resolverLanguageCodeStt('de', 'de')).toBe('de')
    expect(resolverLanguageCodeStt('arz', '1')).toBe('ar')

    const chamadasStt: { url: string; modelId: unknown; langCode: unknown; apiKey: string | null; fileSize: number }[] = []
    const stt = criarServicoStt({
      apiKey: 'chave-servidor-stt',
      fetchImpl: async (input, init) => {
        const headers = new Headers(init?.headers)
        const form = init?.body as FormData
        const file = form.get('file') as Blob
        chamadasStt.push({
          url: String(input),
          modelId: form.get('model_id'),
          langCode: form.get('language_code'),
          apiKey: headers.get('xi-api-key'),
          fileSize: file.size,
        })
        return new Response(JSON.stringify({ text: 'Langsamer, bitte', language_code: 'de' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      },
    })

    const srv = await subir({ stt })
    const ap = srv()
    await ap('POST', '/conta', { aparelho: 'iphone' })

    // 1. Sem hint: omite language_code (permite code-switching com português).
    const r1 = await ap.raw('POST', '/conversa/transcrever?lang=de', {
      headers: { 'content-type': 'audio/mp4; codecs=mp4a.40.2' },
      body: new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04]),
    })
    expect(r1.status).toBe(200)
    const j1 = await r1.json() as Record<string, unknown>
    expect(j1).toMatchObject({ ok: true, texto: 'Langsamer, bitte', idioma: 'de', origem: 'servidor' })
    expect(typeof j1.latenciaMs).toBe('number')
    expect(chamadasStt[0]).toEqual({
      url: 'https://api.elevenlabs.io/v1/speech-to-text',
      modelId: 'scribe_v1',
      langCode: null,
      apiKey: 'chave-servidor-stt',
      fileSize: 5,
    })

    // 2. Com hint explícito: envia language_code.
    const r2 = await ap.raw('POST', '/conversa/transcrever?lang=de&hint=de', {
      headers: { 'content-type': 'audio/webm' },
      body: new Uint8Array([10, 20, 30]),
    })
    expect(r2.status).toBe(200)
    expect(chamadasStt[1].langCode).toBe('de')

    // 3. Acima do limite de 512 KiB -> 413.
    const grande = new Uint8Array(MAX_CORPO_AUDIO + 1)
    const r413 = await ap.raw('POST', '/conversa/transcrever?lang=de', {
      headers: { 'content-type': 'audio/wav' },
      body: grande,
    })
    expect(r413.status).toBe(413)

    // 4. Formato não suportado -> 415.
    const r415 = await ap.raw('POST', '/conversa/transcrever?lang=de', {
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    expect(r415.status).toBe(415)

    // 5. Sem STT configurado -> 503 limpo.
    const srvSemStt = await subir()
    const apSem = srvSemStt()
    await apSem('POST', '/conta', {})
    const r503 = await apSem.raw('POST', '/conversa/transcrever?lang=de', {
      headers: { 'content-type': 'audio/ogg' },
      body: new Uint8Array([1, 2, 3]),
    })
    expect(r503.status).toBe(503)
    expect(await r503.json()).toEqual({ ok: false, erro: 'stt-indisponivel' })
  })
})

describe('GET /conversa/vozes e GET /conversa/voz/amostra (Lena e Frau Hug)', () => {
  it('lista vozes publicamente e sintetiza amostras oficiais com cache persistente em DADOS/voz-amostras/', async () => {
    const dirAmostras = novaPasta('jogo-voz-amostras-')
    const chamadas: { url: string; texto: string }[] = []
    const criarTts = () => criarServicoTts({
      apiKey: 'chave-amostras',
      dirAmostras,
      fetchImpl: async (input, init) => {
        const b = JSON.parse(String(init?.body)) as { text: string }
        chamadas.push({ url: String(input), texto: b.text })
        return respostaStreamMp3(Buffer.from(`MP3:${b.text.slice(0, 12)}`))
      },
    })

    const srv1 = await subir({ tts: criarTts() })
    const anon = srv1()
    // /conversa/vozes é leitura pública (sem cookie).
    const lista = await anon('GET', '/conversa/vozes?cidade=freiburg')
    expect(lista.status).toBe(200)
    expect(lista.corpo).toMatchObject({
      ok: true,
      modelo: 'eleven_v4_turbo',
      ttsDisponivel: true,
      cidade: 'freiburg',
    })
    const npcs = (lista.corpo.vozes as { npc: string }[]).map(v => v.npc)
    expect(npcs).toEqual(expect.arrayContaining(['lena', 'hug']))

    // /conversa/voz/amostra exige sessão.
    expect((await anon.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=lena&candidata=0')).status).toBe(401)

    const ap = srv1()
    await ap('POST', '/conta', { aparelho: 'iphone' })

    const regLena = CATALOGO_VOZES_PADRAO.vozDoNpc('freiburg', 'lena')!
    const regHug = CATALOGO_VOZES_PADRAO.vozDoNpc('freiburg', 'hug')!

    const amLena = await ap.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=lena&candidata=0&texto=FORJADO')
    expect(amLena.status).toBe(200)
    expect(amLena.headers.get('content-type')).toBe('audio/mpeg')
    expect(amLena.headers.get('x-accel-buffering')).toBe('no')
    expect(amLena.headers.get('x-tts-voice-id')).toBe(regLena.voiceId)
    expect(amLena.headers.get('x-tts-model')).toBe('eleven_v4_turbo')
    expect(amLena.headers.get('x-tts-cache')).toBe('miss')

    const amHug = await ap.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=hug&candidata=0')
    expect(amHug.status).toBe(200)
    expect(amHug.headers.get('x-tts-voice-id')).toBe(regHug.voiceId)
    expect(amHug.headers.get('x-tts-cache')).toBe('miss')

    expect(chamadas.map(c => c.texto)).toEqual([regLena.fraseTeste, regHug.fraseTeste])

    // Aguarda gravação assíncrona em disco e confere que os arquivos foram salvos em dirAmostras (FORA de public/voz/).
    await new Promise(r => setTimeout(r, 30))
    const arquivos = readdirSync(dirAmostras).filter(f => f.endsWith('.mp3'))
    expect(arquivos.length).toBe(2)

    // Nova instância do serviço TTS (memória vazia) lê o cache persistente em disco sem chamar a ElevenLabs!
    const srv2 = await subir({ tts: criarTts() })
    const ap2 = srv2()
    await ap2('POST', '/conta', {})
    const amHugDisco = await ap2.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=hug&candidata=0')
    expect(amHugDisco.status).toBe(200)
    expect(amHugDisco.headers.get('x-tts-cache')).toBe('hit')
    expect(amHugDisco.headers.get('x-tts-ttfb-ms')).toBe('0')
    expect(chamadas).toHaveLength(2) // nenhuma chamada nova à ElevenLabs

    // Candidata inexistente -> 404; candidata omitida usa padrão 0; sem TTS -> 503.
    expect((await ap2.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=lena&candidata=9')).status).toBe(404)
    const amPadrao = await ap2.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=hug')
    expect(amPadrao.status).toBe(200)
    expect(amPadrao.headers.get('x-tts-cache')).toBe('hit')

    const srvSem = await subir()
    const apSem = srvSem()
    await apSem('POST', '/conta', {})
    const am503 = await apSem.raw('GET', '/conversa/voz/amostra?cidade=freiburg&npc=lena')
    expect(am503.status).toBe(503)
    expect(await am503.json()).toEqual({ ok: false, erro: 'tts-indisponivel' })
  })

  it('mapeia árabe egípcio (Cairo, arz) para language_code="ar" e sintetiza balão i=1 corretamente', async () => {
    const enviados: Record<string, unknown>[] = []
    const tts = criarServicoTts({
      apiKey: 'chave-cairo',
      fetchImpl: async (_url, init) => {
        enviados.push(JSON.parse(String(init?.body)) as Record<string, unknown>)
        return respostaStreamMp3(Buffer.from('ID3-CAIRO'))
      },
    })
    const srv = await subir(modeloFixo(respostaMock([
      { orig: 'أهلاً يا باشا!' },
      { orig: 'تشرب شاي؟' },
    ])), { tts })
    const ap = srv()
    await ap('POST', '/conta', {})
    const t = await ap('POST', '/conversa/turno', {
      turno: 't-cairo-voz1',
      cidade: 'cairo',
      npc: 'sayyid',
      entrada: '',
      nivel: 'A1',
      hora: 10,
      tJogo: 1,
      dinheiro: 500,
    })
    expect(t.status).toBe(200)
    const a1 = await ap.raw('GET', '/conversa/voz?turno=t-cairo-voz1&i=1')
    expect(a1.status).toBe(200)
    expect(enviados[0]).toEqual({
      text: 'تشرب شاي؟',
      model_id: 'eleven_v4_turbo',
      language_code: 'ar',
    })
  })
})
