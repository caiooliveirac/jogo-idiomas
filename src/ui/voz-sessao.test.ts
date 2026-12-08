// Conversa contínua por voz (#678) sem navegador: áudio, microfone, fetch, relógio e reconhecedor são simulados.
// Os números aqui são de SIMULAÇÃO (relógio fictício); a medição real é a do painel ⏱️ Teste no iPhone.
import { describe, expect, it } from 'vitest'
import {
  AnelPcm, codificarWav, criarAdaptadoresNavegador, criarVozSessao, DetectorVoz, LIMITE_WAV_BYTES, PERFIS, RESTRICOES_MIC, rmsBandaVoz,
  type AdaptadorAudio, type AdaptadorMicrofone, type ClipeAudio, type QuadroMic, type Relogio, type RespostaVoz, type OpcoesEnvio, type EstadoVoz,
} from './voz-sessao.ts'
import type { MetricaTurnoVoz } from './voz-metricas.ts'
import type { ReconhecedorVoz } from './voz-entrada.ts'

const tick = () => new Promise<void>(r => setImmediate(r))
const flush = async (n = 12) => { for (let i = 0; i < n; i++) await tick() }

function relogioFalso() {
  let t = 1000
  const timers: { em: number; fn: () => void }[] = []
  const rel: Relogio = {
    agora: () => t,
    definir: (fn, ms) => { const x = { em: t + ms, fn }; timers.push(x); return x },
    limpar: id => { const i = timers.indexOf(id as never); if (i >= 0) timers.splice(i, 1) },
  }
  const avancar = (ms: number) => {
    t += ms
    for (const x of [...timers].sort((a, b) => a.em - b.em)) if (x.em <= t) { timers.splice(timers.indexOf(x), 1); x.fn() }
  }
  return { rel, avancar, agora: () => t }
}

/** Áudio falso: `duracaoMs` vem nos 4 primeiros bytes; o início real chega `atrasoInicio` ms depois do tocar(). */
function audioFalso(rel: Relogio) {
  const s = {
    desbloqueios: 0, fechado: false, atrasoInicio: 30, atrasoDecode: 0, nivelNpc: 0.2,
    atual: null as null | { clipe: ClipeAudio; fim: (v: 'fim' | 'parado') => void; parado: boolean },
    tocados: [] as number[], parados: 0,
  }
  const audio: AdaptadorAudio = {
    desbloquear: () => { s.desbloqueios++ },
    decodificar: async b => ({ duracaoMs: new DataView(b).getUint32(0) }),
    tocar(clipe) {
      let fim: (v: 'fim' | 'parado') => void = () => {}
      const pFim = new Promise<'fim' | 'parado'>(r => { fim = r })
      const x = { clipe, fim, parado: false }
      s.atual = x
      s.tocados.push(clipe.duracaoMs)
      const t0 = rel.agora()
      return {
        inicio: Promise.resolve(t0 + s.atrasoInicio),
        fim: pFim,
        parar() { if (x.parado) return; x.parado = true; s.parados++; if (s.atual === x) s.atual = null; fim('parado') },
        decorridoMs: () => rel.agora() - t0,
      }
    },
    npcRms: () => (s.atual ? s.nivelNpc : 0),
    fechar: () => { s.fechado = true },
  }
  const terminar = () => { const x = s.atual; s.atual = null; x?.fim('fim') }
  return { audio, s, terminar }
}

function micFalso() {
  const s = { aberto: false, fechado: false, aoQuadro: null as null | ((q: QuadroMic) => void) }
  const microfone: AdaptadorMicrofone = {
    abrir: async f => { s.aberto = true; s.aoQuadro = f },
    fechar: () => { s.fechado = true; s.aoQuadro = null },
  }
  return { microfone, s }
}

const bytesAudio = (dur: number) => { const b = new ArrayBuffer(16); new DataView(b).setUint32(0, dur); return b }

interface Montagem {
  stt?: 'ok' | '503'
  tts?: 'ok' | '503'
  textoStt?: () => string
  respostas?: (entrada: string, o: OpcoesEnvio) => string[]
  reconhecedor?: () => ReconhecedorVoz
  perfil?: 'alto-falante' | 'fone'
  atrasoTurno?: number
}

function montar(o: Montagem = {}) {
  const r = relogioFalso()
  const a = audioFalso(r.rel)
  const m = micFalso()
  const chamadas: { url: string; body?: unknown; sinal?: AbortSignal }[] = []
  const escutas: { turno: string; indicesOuvidos: number[]; cortada?: boolean; trechoOuvido?: string }[] = []
  const envios: { entrada: string; o: OpcoesEnvio; resolver: (v: RespostaVoz<string> | null) => void }[] = []
  const respostasMostradas: RespostaVoz<string>[] = []
  const metricas = new Map<string, MetricaTurnoVoz>()
  const estados: EstadoVoz[] = []
  const cortes: { turno: string; indice: number; ouvidos: number[] }[] = []
  const transcricoes: string[] = []
  let nTurno = 0
  const fetchFalso = (async (url: string, init?: RequestInit) => {
    chamadas.push({ url, body: init?.body, sinal: init?.signal ?? undefined })
    if (init?.signal?.aborted) throw new DOMException('abortado', 'AbortError')
    if (url.endsWith('/saude')) return Response.json({ ok: true, sttConfigurado: o.stt !== '503', ttsConfigurado: o.tts !== '503' })
    if (url.includes('/conversa/transcrever')) {
      if (o.stt === '503') return new Response('', { status: 503 })
      r.avancar(120) // transcrição simulada: 120 ms
      return Response.json({ ok: true, texto: o.textoStt?.() ?? 'Hallo', latenciaMs: 110, origem: 'servidor' })
    }
    if (url.includes('/conversa/voz?')) {
      if (o.tts === '503') return new Response('', { status: 503 })
      r.avancar(90) // TTS: bytes completos 90 ms depois
      return new Response(bytesAudio(1000), { headers: { 'X-TTS-TTFB-Ms': '60', 'X-TTS-Total-Ms': '85', 'X-TTS-Cache': 'miss', 'X-TTS-Voice-Id': 'voz-lena', 'X-TTS-Model': 'v4-turbo' } })
    }
    if (url.endsWith('/conversa/escuta')) { escutas.push(JSON.parse(String(init?.body))); return Response.json({ ok: true, evidencias: [] }) }
    return new Response('', { status: 404 })
  }) as typeof fetch
  const sessao = criarVozSessao<string>({
    audio: a.audio, microfone: m.microfone, fetch: fetchFalso, relogio: r.rel,
    cidade: () => 'freiburg', npc: () => 'lena', lang: () => 'de', perfil: o.perfil,
    novoTurno: () => `t${++nTurno}`,
    reconhecedor: o.reconhecedor ?? null,
    enviarTurno: (entrada, op) => new Promise(res => {
      envios.push({ entrada, o: op, resolver: res })
      op.sinal.addEventListener('abort', () => res(null))
      if (o.atrasoTurno !== undefined) {
        r.avancar(o.atrasoTurno)
        res({ turno: op.turno, falas: o.respostas?.(entrada, op) ?? ['Ja, gern.'], voz: { disponivel: true, voiceId: 'voz-lena', modelo: 'v4-turbo' }, origemModelo: 'opus', latenciaServidorMs: o.atrasoTurno - 20, dados: entrada })
      }
    }),
    aoResposta: x => respostasMostradas.push(x),
    aoEstado: e => estados.push(e),
    aoCorte: (turno, indice, ouvidos) => cortes.push({ turno, indice, ouvidos }),
    aoMetrica: x => metricas.set(x.turnoId, x),
    aoTranscricao: t => transcricoes.push(t),
  })
  /** emite quadros de 20 ms com energia `rms` (já na banda de voz) durante `dur` ms */
  const quadros = (dur: number, rms: number) => {
    for (let t = 0; t < dur; t += 20) { r.avancar(20); m.s.aoQuadro?.({ t: r.agora(), pcm: new Float32Array(320).fill(rms), taxa: 16000, rmsVoz: rms }) }
  }
  return { r, a, m, sessao, chamadas, escutas, envios, respostasMostradas, metricas, estados, cortes, transcricoes, quadros }
}

const abertura = (falas = ['Hallo! Ich bin Lena.']): RespostaVoz<string> => ({ turno: 't0', falas, voz: { disponivel: true }, origemModelo: 'opus', dados: 'abertura' })

describe('voz contínua: 1 toque, 1ª resposta e turnos seguintes', () => {
  it('desbloqueia áudio e abre microfone no toque; turnos 1, 2 e 3 com métricas completas', async () => {
    const x = montar({ atrasoTurno: 400 })
    const p = x.sessao.iniciar(abertura())
    // ainda no gesto (antes de qualquer await): áudio destravado e microfone pedido
    expect(x.a.s.desbloqueios).toBe(1)
    expect(x.m.s.aberto).toBe(true)
    await flush()
    // abertura tocando (turno 1, medida a partir do toque)
    expect(x.estados).toContain('falando')
    x.a.terminar(); await flush()
    expect(await p).toBe(true)
    expect(x.escutas).toEqual([{ turno: 't0', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0] }])
    const m1 = x.metricas.get('t0')!
    expect(m1).toMatchObject({ turnoNumero: 1, ancora: 'toque', origemAudio: 'tts', ttsTtfbMs: 60, ttsTotalMs: 85, ttsCache: 'miss', voiceId: 'voz-lena', modeloTts: 'v4-turbo' })
    expect(m1.fimFalaParaInicioReproducaoMs).toBe(90 + 30)

    for (const [n, fala] of [[2, 'Ich heiße Caio.'], [3, 'Woher kommst du?']] as const) {
      x.quadros(200, 0.003) // silêncio de fundo
      x.quadros(600, 0.1) // fala do jogador
      x.quadros(1500, 0.003) // pausa de aprendiz completa
      await flush()
      x.a.terminar(); await flush()
      const id = `t${n - 1}`
      const m = x.metricas.get(id)!
      expect(m, fala).toBeDefined()
      expect(m.turnoNumero).toBe(n)
      expect(m.ancora).toBe('fim-fala')
      expect(m.origemStt).toBe('servidor')
      expect(m.origemAudio).toBe('tts')
      expect(m.deteccaoFimFalaMs).toBeGreaterThanOrEqual(1500)
      expect(m.transcricaoMs).toBe(120)
      expect(m.opusMs).toBe(400)
      expect(m.opusServidorMs).toBe(380)
      expect(m.fimFalaParaBytesMs).toBeGreaterThan(0)
      expect(m.fimFalaParaInicioReproducaoMs).toBe(m.fimFalaParaBytesMs! + 30)
    }
    expect(x.envios.map(e => e.o.canal)).toEqual(['fala', 'fala'])
    expect(x.estados[x.estados.length - 1]).toBe('ouvindo')
  })
})

describe('interrupção: "Langsamer, bitte" por cima da Lena', () => {
  it('corta o áudio na hora, limpa a fila, aborta o que está em voo, responde UMA vez e não conta o cortado como ouvido', async () => {
    const x = montar({ textoStt: () => 'Langsamer, bitte', atrasoTurno: 300 })
    const tres = ['Freiburg hat viele Bächle.', 'Die Bächle sind kleine Kanäle.', 'Wer reinfällt, heiratet hier!']
    void x.sessao.iniciar(abertura(tres))
    await flush()
    expect(x.a.s.atual).not.toBeNull()
    expect(x.a.s.tocados).toEqual([1000])
    // prefetch do balão 1 já em voo enquanto o 0 toca
    const pedidosVoz = x.chamadas.filter(c => c.url.includes('/conversa/voz?'))
    expect(pedidosVoz.map(c => c.url)).toEqual(['/jogo/api/conversa/voz?turno=t0&i=0', '/jogo/api/conversa/voz?turno=t0&i=1'])

    // eco da própria Lena no alto-falante (abaixo da margem) não interrompe
    x.quadros(300, 0.2 * 0.5)
    expect(x.a.s.parados).toBe(0)
    // jogador fala por cima no meio do balão 0
    const antes = x.r.agora()
    x.quadros(260, 0.35)
    expect(x.a.s.parados).toBe(1) // corte imediato
    expect(x.a.s.atual).toBeNull()
    expect(x.cortes).toEqual([{ turno: 't0', indice: 0, ouvidos: [] }])
    expect(x.estados[x.estados.length - 1]).toBe('interrompido')
    const mCortado = x.metricas.get('t0')!
    expect(mCortado.baloesCortados).toBe(3)
    expect(mCortado.parteCortadaRegistradaComoOuvida).toBe(false)
    expect(mCortado.inicioInterrupcaoParaCorteMs).toBeGreaterThanOrEqual(PERFIS['alto-falante'].confirmarMs)
    expect(mCortado.inicioInterrupcaoParaCorteMs).toBeLessThanOrEqual(260)
    expect(antes).toBeLessThan(x.r.agora())

    // termina de falar e pausa → um único turno com a interrupção anotada
    x.quadros(400, 0.3)
    x.quadros(1500, 0.002)
    await flush()
    expect(x.envios).toHaveLength(1)
    expect(x.envios[0].entrada).toBe('Langsamer, bitte')
    // só contexto para o modelo: o trecho aproximado tocado do balão cortado (não vira evidência)
    expect(x.envios[0].o.interrompeu).toEqual({ turno: 't0', falasOuvidas: 0, trechoOuvido: 'Freiburg hat' })
    expect(x.respostasMostradas).toHaveLength(1)
    // nenhum balão da Lena foi ouvido inteiro: a escuta não recebe nada do turno cortado
    expect(x.escutas.filter(e => e.turno === 't0')).toEqual([expect.objectContaining({ indicesOuvidos: [], cortada: true })])
    // os bytes dos balões 1 e 2 nunca tocaram
    expect(x.a.s.tocados).toEqual([1000, 1000])
    x.a.terminar(); await flush()
    expect(x.metricas.get('t1')!.interrompeuAnterior).toBe(true)
  })

  it('corte no balão 1: só o balão 0 (terminado) vai para a escuta, com cortada=true', async () => {
    const x = montar({ atrasoTurno: 200 })
    void x.sessao.iniciar(abertura(['Eins.', 'Zwei drei vier.', 'Fünf.']))
    await flush()
    x.a.terminar(); await flush()
    expect(x.a.s.tocados).toHaveLength(2)
    x.r.avancar(500)
    x.quadros(260, 0.4)
    await flush()
    expect(x.cortes).toEqual([{ turno: 't0', indice: 1, ouvidos: [0] }])
    expect(x.escutas).toHaveLength(2)
    expect(x.escutas[0]).toMatchObject({ turno: 't0', indicesOuvidos: [0] })
    expect(x.escutas[1]).toMatchObject({ turno: 't0', indicesOuvidos: [0], cortada: true })
    expect(x.escutas[1].indicesOuvidos).not.toContain(1)
    expect(x.metricas.get('t0')!.baloesCortados).toBe(2)
  })

  it('fala por cima enquanto o modelo pensa: aborta o turno em voo e descarta resposta atrasada', async () => {
    const x = montar()
    void x.sessao.iniciar(); await flush()
    x.quadros(500, 0.2); x.quadros(1500, 0.002); await flush()
    expect(x.envios).toHaveLength(1)
    const sinal1 = x.envios[0].o.sinal
    x.quadros(260, 0.3) // jogador emenda outra frase antes da resposta
    expect(sinal1.aborted).toBe(true)
    // resposta atrasada da geração antiga chega mesmo assim: ignorada
    x.envios[0].resolver({ turno: 't1', falas: ['Alt'], voz: { disponivel: true }, origemModelo: 'opus', dados: 'velha' })
    await flush()
    expect(x.respostasMostradas).toHaveLength(0)
    x.quadros(300, 0.3); x.quadros(1500, 0.002); await flush()
    expect(x.envios).toHaveLength(2)
    expect(x.envios[1].o.interrompeu).toEqual({ turno: 't1', falasOuvidas: 0 })
    x.envios[1].resolver({ turno: 't2', falas: ['Neu'], voz: { disponivel: true }, origemModelo: 'opus', dados: 'nova' })
    await flush()
    expect(x.respostasMostradas.map(r => r.dados)).toEqual(['nova'])
  })
})

describe('guarda anti-eco: alto-falante × fone', () => {
  const npc = 0.2
  const alimentar = (d: DetectorVoz, dur: number, rms: number, nivelNpc: number, t0 = 0) => {
    const evs = []
    for (let t = t0; t < t0 + dur; t += 20) { const e = d.processar(t, rms, nivelNpc); if (e) evs.push(e) }
    return evs
  }
  it('alto-falante: eco proporcional à saída do NPC não dispara; voz real acima da margem dispara', () => {
    const d = new DetectorVoz(PERFIS['alto-falante'], 1500)
    expect(alimentar(d, 2000, npc * 0.6, npc)).toEqual([])
    expect(alimentar(d, 2000, npc * 0.75, npc, 2000)).toEqual([])
    const ev = alimentar(d, 300, npc * 1.5, npc, 4000)
    expect(ev[0]).toMatchObject({ tipo: 'inicio', t0: 4000 })
    expect(ev[0].tipo === 'inicio' && ev[0].t - ev[0].t0).toBeGreaterThanOrEqual(180)
  })
  it('cauda: logo depois que a personagem para, o eco residual ainda não dispara', () => {
    const d = new DetectorVoz(PERFIS['alto-falante'], 1500)
    alimentar(d, 500, 0.1, npc)
    expect(alimentar(d, 160, 0.1, 0, 500)).toEqual([])
  })
  it('fone: margem leve e confirmação mais curta', () => {
    const f = new DetectorVoz(PERFIS.fone, 1500)
    const a = new DetectorVoz(PERFIS['alto-falante'], 1500)
    const ef = alimentar(f, 300, npc * 0.5, npc)
    const ea = alimentar(a, 300, npc * 0.5, npc)
    expect(ef[0]).toMatchObject({ tipo: 'inicio' })
    expect(ea).toEqual([])
    expect(PERFIS.fone.confirmarMs).toBeLessThan(PERFIS['alto-falante'].confirmarMs)
  })
  it('estalo curto (< confirmação) não interrompe', () => {
    const d = new DetectorVoz(PERFIS['alto-falante'], 1500)
    alimentar(d, 100, 0.5, 0)
    expect(alimentar(d, 400, 0.001, 0, 100)).toEqual([])
  })
  it('na sessão, perfil alto-falante com eco de 0,6× não corta a Lena', async () => {
    const x = montar()
    void x.sessao.iniciar(abertura()); await flush()
    x.quadros(1200, 0.2 * 0.6)
    expect(x.a.s.parados).toBe(0)
    expect(x.cortes).toEqual([])
  })
})

describe('pausas de quem está aprendendo', () => {
  it('silêncio de 900 ms no meio não envia; 1500 ms de silêncio envia um único turno', async () => {
    const x = montar({ textoStt: () => 'Ich möchte … eine Brezel' })
    void x.sessao.iniciar(); await flush()
    x.quadros(500, 0.15)
    x.quadros(900, 0.002) // hesitação
    await flush()
    expect(x.envios).toHaveLength(0)
    expect(x.chamadas.some(c => c.url.includes('/transcrever'))).toBe(false)
    x.quadros(600, 0.15)
    x.quadros(1500, 0.002)
    await flush()
    expect(x.envios).toHaveLength(1)
    expect(x.chamadas.filter(c => c.url.includes('/transcrever'))).toHaveLength(1)
    // gravação inclui o pré-roll e as duas partes da frase num WAV só
    const wav = x.chamadas.find(c => c.url.includes('/transcrever'))!.body as ArrayBuffer
    expect(wav.byteLength).toBeLessThan(LIMITE_WAV_BYTES)
    expect(new DataView(wav).getUint32(24, true)).toBe(16000)
  })
  it('a pausa é configurável (1,0 s / 1,5 s / 2,0 s)', () => {
    const d = new DetectorVoz(PERFIS.fone, 2000)
    const ev: unknown[] = []
    for (let t = 0; t < 400; t += 20) d.processar(t, 0.2, 0)
    for (let t = 400; t < 2300; t += 20) { const e = d.processar(t, 0.001, 0); if (e) ev.push(e) }
    expect(ev).toEqual([])
    d.pausaMs = 1000
    const e = d.processar(2400, 0.001, 0)
    expect(e).toMatchObject({ tipo: 'fim' })
  })
})

describe('métricas: bytes recebidos ≠ início da reprodução', () => {
  it('atraso entre bytes e start() real aparece separado, com os tempos intermediários', async () => {
    const x = montar({ atrasoTurno: 700 })
    x.a.s.atrasoInicio = 85
    void x.sessao.iniciar(); await flush()
    x.quadros(600, 0.2)
    x.quadros(1500, 0.002)
    await flush()
    const m = x.metricas.get('t1')!
    expect(m.deteccaoFimFalaMs).toBe(1500)
    expect(m.transcricaoMs).toBe(120)
    expect(m.opusMs).toBe(700)
    expect(m.ttsTtfbMs).toBe(60)
    expect(m.ttsTotalMs).toBe(85)
    expect(m.fimFalaParaBytesMs).toBe(1500 + 120 + 700 + 90)
    expect(m.decodeEStartMs).toBe(85)
    expect(m.fimFalaParaInicioReproducaoMs).toBe(m.fimFalaParaBytesMs! + 85)
    expect(m.fimFalaParaInicioReproducaoMs).not.toBe(m.fimFalaParaBytesMs)
  })
})

describe('encerramento limpo', () => {
  it('fechar/pagehide: para trilhas do microfone, fecha o AudioContext e aborta o que está em voo', async () => {
    const amb = ambienteNavegadorFalso()
    const r = relogioFalso()
    const { audio, microfone } = criarAdaptadoresNavegador(amb.ambiente, r.rel)
    const envios: OpcoesEnvio[] = []
    const sessao = criarVozSessao({
      audio, microfone, relogio: r.rel, fetch: (async () => Response.json({ ok: true, sttConfigurado: true })) as typeof fetch,
      cidade: () => 'freiburg', npc: () => 'hug', lang: () => 'de',
      enviarTurno: (_e, o) => { envios.push(o); return new Promise<RespostaVoz | null>(() => {}) },
      aoResposta: () => {},
    })
    const p = sessao.iniciar()
    // tudo dentro do gesto
    expect(amb.s.getUserMedia).toEqual([RESTRICOES_MIC])
    expect(amb.s.contextos).toHaveLength(1)
    expect(amb.s.contextos[0].resumido).toBe(1)
    expect(amb.s.contextos[0].silencioTocado).toBe(1)
    await p
    void sessao.enviarTexto('Guten Tag')
    await flush()
    expect(envios).toHaveLength(1)
    sessao.encerrar()
    expect(amb.s.trilhas.every(t => t.parada)).toBe(true)
    expect(amb.s.contextos[0].fechado).toBe(true)
    expect(envios[0].sinal.aborted).toBe(true)
    expect(sessao.estado()).toBe('parado')
    expect(sessao.ativa()).toBe(false)
  })
  it('encerrar na sessão simulada: microfone e áudio fechados, resposta pendente nunca é desenhada', async () => {
    const x = montar()
    void x.sessao.iniciar(); await flush()
    x.quadros(500, 0.2); x.quadros(1500, 0.002); await flush()
    expect(x.envios).toHaveLength(1)
    x.sessao.encerrar()
    expect(x.m.s.fechado).toBe(true)
    expect(x.a.s.fechado).toBe(true)
    expect(x.envios[0].o.sinal.aborted).toBe(true)
    x.envios[0].resolver({ turno: 't1', falas: ['x'], voz: { disponivel: true }, origemModelo: 'opus', dados: 'tarde' })
    await flush()
    expect(x.respostasMostradas).toEqual([])
  })
})

describe('fallback gracioso', () => {
  it('TTS 503: a resposta aparece (texto/legenda) e a conversa segue ouvindo', async () => {
    const x = montar({ tts: '503', atrasoTurno: 100 })
    void x.sessao.iniciar(); await flush()
    x.quadros(500, 0.2); x.quadros(1500, 0.002); await flush()
    expect(x.respostasMostradas).toHaveLength(1)
    const m = x.metricas.get('t1')!
    expect(m.origemAudio).toBe('texto')
    expect(x.a.s.tocados).toEqual([])
    expect(x.escutas).toEqual([expect.objectContaining({ indicesOuvidos: [], cortada: true })]) // só texto: nada foi ouvido
    expect(x.estados[x.estados.length - 1]).toBe('ouvindo')
    // próximo turno funciona normalmente
    x.quadros(500, 0.2); x.quadros(1500, 0.002); await flush()
    expect(x.respostasMostradas).toHaveLength(2)
  })
  it('STT do servidor 503: pede para repetir e passa ao reconhecimento do navegador, agregando pausas', async () => {
    const recs: ReconhecedorVoz[] = []
    const fab = () => {
      const r: ReconhecedorVoz = { lang: '', interimResults: true, onresult: null, onerror: null, onend: null, start() {}, stop() { r.onend?.() } }
      recs.push(r)
      return r
    }
    const x = montar({ stt: '503', reconhecedor: fab, atrasoTurno: 100 })
    void x.sessao.iniciar(); await flush()
    expect(x.sessao.sttServidor()).toBe(false) // /saude disse que não há STT
    x.quadros(400, 0.2)
    expect(recs).toHaveLength(1)
    expect(recs[0].lang).toBe('de-DE')
    expect(recs[0].continuous).toBe(true)
    recs[0].onresult?.({ results: [[{ transcript: 'Langsamer' }]] })
    x.quadros(900, 0.002) // hesitação
    x.quadros(300, 0.2)
    recs[0].onresult?.({ results: [[{ transcript: 'Langsamer' }], [{ transcript: 'bitte' }]] })
    x.quadros(1500, 0.002)
    await flush()
    expect(x.envios.map(e => e.entrada)).toEqual(['Langsamer bitte'])
    expect(x.metricas.get('t1')!.origemStt).toBe('navegador')
    expect(x.transcricoes).toEqual(['Langsamer bitte'])
  })
  it('STT que cai no meio (503 inesperado): não inventa texto nem manda turno; o próximo vai pelo navegador', async () => {
    const opts: Montagem = { stt: 'ok', atrasoTurno: 50 }
    const recs: ReconhecedorVoz[] = []
    opts.reconhecedor = () => { const r: ReconhecedorVoz = { lang: '', interimResults: true, onresult: null, onerror: null, onend: null, start() {}, stop() { r.onend?.() } }; recs.push(r); return r }
    const x = montar(opts)
    void x.sessao.iniciar(); await flush()
    expect(x.sessao.sttServidor()).toBe(true)
    opts.stt = '503'
    x.quadros(400, 0.2); x.quadros(1500, 0.002); await flush()
    expect(x.envios).toHaveLength(0)
    expect(x.sessao.sttServidor()).toBe(false)
    expect(x.estados[x.estados.length - 1]).toBe('ouvindo')
    x.quadros(400, 0.2)
    recs[0].onresult?.({ results: [[{ transcript: 'Noch einmal' }]] })
    x.quadros(1500, 0.002); await flush()
    expect(x.envios.map(e => e.entrada)).toEqual(['Noch einmal'])
  })
})

describe('sinal: banda de voz, pré-roll e WAV', () => {
  const seno = (f: number, taxa: number, n: number, amp = 0.5) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * f * i / taxa))
  it('banda 300–3400 Hz: zumbido de 50 Hz quase some, 1 kHz passa', () => {
    const r50 = rmsBandaVoz(seno(50, 16000, 4800), 16000)
    const r1k = rmsBandaVoz(seno(1000, 16000, 4800), 16000)
    expect(r1k).toBeGreaterThan(0.2)
    expect(r50).toBeLessThan(r1k / 5)
  })
  it('pré-roll: o anel guarda os últimos ~800 ms em ordem', () => {
    const a = new AnelPcm(5)
    a.empurrar(Float32Array.from([1, 2, 3]))
    expect(Array.from(a.copia())).toEqual([1, 2, 3])
    a.empurrar(Float32Array.from([4, 5, 6, 7]))
    expect(Array.from(a.copia())).toEqual([3, 4, 5, 6, 7])
    a.empurrar(Float32Array.from([8, 9, 10, 11, 12, 13]))
    expect(Array.from(a.copia())).toEqual([9, 10, 11, 12, 13])
  })
  it('a 1ª sílaba entra na gravação (pré-roll antes da confirmação)', async () => {
    const x = montar()
    void x.sessao.iniciar(); await flush()
    x.quadros(400, 0.001)
    x.quadros(300, 0.2)
    x.quadros(1500, 0.001)
    await flush()
    const wav = x.chamadas.find(c => c.url.includes('/transcrever'))!.body as ArrayBuffer
    const pcm = new Int16Array(wav, 44)
    // 800 ms de pré-roll + o resto: as primeiras amostras de voz (0,2) estão lá
    const comVoz = Array.from(pcm).filter(v => Math.abs(v / 0x7fff - 0.2) < 0.01).length
    expect(comVoz).toBeGreaterThanOrEqual(300 * 16) // 300 ms × 16 amostras/ms, nada perdido
  })
  it('WAV compacto: 16 kHz; frase longa cai para 8 kHz; sempre abaixo do limite', () => {
    const curta = codificarWav(new Float32Array(48000 * 3), 48000)
    expect(curta.taxa).toBe(16000)
    expect(curta.wav.byteLength).toBe(44 + 16000 * 3 * 2)
    const longa = codificarWav(new Float32Array(48000 * 20), 48000)
    expect(longa.taxa).toBe(8000)
    expect(longa.wav.byteLength).toBeLessThan(LIMITE_WAV_BYTES)
    const enorme = codificarWav(new Float32Array(48000 * 60), 48000)
    expect(enorme.wav.byteLength).toBeLessThanOrEqual(LIMITE_WAV_BYTES)
  })
})

// ── AudioContext e mediaDevices falsos (só o que o adaptador usa) ──
function ambienteNavegadorFalso() {
  const s = {
    getUserMedia: [] as MediaStreamConstraints[],
    trilhas: [] as { parada: boolean }[],
    contextos: [] as { resumido: number; fechado: boolean; silencioTocado: number }[],
  }
  const no = () => ({ connect() {}, disconnect() {}, gain: { value: 1 }, fftSize: 512, getFloatTimeDomainData() {}, onaudioprocess: null })
  class CtxFalso {
    state = 'suspended'
    sampleRate = 48000
    currentTime = 0
    destination = no()
    reg = { resumido: 0, fechado: false, silencioTocado: 0 }
    constructor() { s.contextos.push(this.reg) }
    resume() { this.reg.resumido++; this.state = 'running'; return Promise.resolve() }
    close() { this.reg.fechado = true; this.state = 'closed'; return Promise.resolve() }
    createGain() { return no() }
    createAnalyser() { return no() }
    createBuffer() { return {} }
    createBufferSource() { const reg = this.reg; return { ...no(), buffer: null, onended: null, start() { reg.silencioTocado++ }, stop() {} } }
    createMediaStreamSource() { return no() }
    createScriptProcessor() { return no() }
  }
  const ambiente = {
    AudioContext: CtxFalso as unknown as new () => AudioContext,
    mediaDevices: {
      getUserMedia: (c?: MediaStreamConstraints) => {
        s.getUserMedia.push(c!)
        const t = { parada: false, stop() { t.parada = true } }
        s.trilhas.push(t)
        return Promise.resolve({ getTracks: () => [t] } as unknown as MediaStream)
      },
    },
  }
  return { ambiente, s }
}
