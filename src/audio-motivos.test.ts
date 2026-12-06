import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bindAudioLifecycle, isSpeaking, loadVoices, setMuted, speak, stop as stopAudio } from './audio.ts'
import { clipId } from './core/clip.ts'
import {
  MOTIFS,
  currentMotifState,
  getMotif,
  isMotifPlaying,
  onMotifChange,
  playMotif,
  silenceMotifAudio,
  stopMotif,
  type AudioContextLike,
  type AudioNodeLike,
  type AudioParamLike,
  type BiquadFilterNodeLike,
  type GainNodeLike,
  type MotifId,
  type MotifPlaybackState,
  type OscillatorNodeLike,
} from './audio-motivos.ts'

interface MockOscillator extends OscillatorNodeLike {
  startedAt: number[]
  stoppedAt: Array<number | undefined>
  disconnected: boolean
  connections: AudioNodeLike[]
}

interface MockGain extends GainNodeLike {
  disconnected: boolean
  setValues: Array<{ value: number; time: number }>
  ramps: Array<{ value: number; time: number }>
  canceledAt: number[]
  connections: AudioNodeLike[]
}

interface MockFilter extends BiquadFilterNodeLike {
  disconnected: boolean
  connections: AudioNodeLike[]
}

interface MockAudioContext extends AudioContextLike {
  state: AudioContextState
  resumeCount: number
  oscillators: MockOscillator[]
  gains: MockGain[]
  filters: MockFilter[]
}

function createMockParam(
  initial = 0,
  tracker?: {
    setValues: Array<{ value: number; time: number }>
    ramps: Array<{ value: number; time: number }>
    canceledAt: number[]
  },
): AudioParamLike {
  return {
    value: initial,
    setValueAtTime(value: number, startTime: number) {
      this.value = value
      tracker?.setValues.push({ value, time: startTime })
      return this
    },
    linearRampToValueAtTime(value: number, endTime: number) {
      this.value = value
      tracker?.ramps.push({ value, time: endTime })
      return this
    },
    exponentialRampToValueAtTime(value: number, endTime: number) {
      this.value = value
      tracker?.ramps.push({ value, time: endTime })
      return this
    },
    cancelScheduledValues(cancelTime: number) {
      tracker?.canceledAt.push(cancelTime)
      return this
    },
  }
}

function createMockAudioContext(initialState: AudioContextState = 'running'): MockAudioContext {
  const destination: AudioNodeLike = {
    connect() { return this },
    disconnect() {},
  }
  const oscillators: MockOscillator[] = []
  const gains: MockGain[] = []
  const filters: MockFilter[] = []

  const ctx: MockAudioContext = {
    currentTime: 0,
    state: initialState,
    destination,
    resumeCount: 0,
    oscillators,
    gains,
    filters,
    resume() {
      ctx.resumeCount++
      ctx.state = 'running'
      return Promise.resolve()
    },
    createOscillator() {
      const osc: MockOscillator = {
        type: 'sine',
        frequency: createMockParam(440),
        detune: createMockParam(0),
        startedAt: [],
        stoppedAt: [],
        disconnected: false,
        connections: [],
        connect(dest) {
          this.connections.push(dest)
          return dest
        },
        disconnect() {
          this.disconnected = true
        },
        start(when = 0) {
          this.startedAt.push(when)
        },
        stop(when) {
          this.stoppedAt.push(when)
        },
      }
      oscillators.push(osc)
      return osc
    },
    createGain() {
      const tracker = { setValues: [], ramps: [], canceledAt: [] }
      const gainNode: MockGain = {
        gain: createMockParam(1, tracker),
        disconnected: false,
        setValues: tracker.setValues,
        ramps: tracker.ramps,
        canceledAt: tracker.canceledAt,
        connections: [],
        connect(dest) {
          this.connections.push(dest)
          return dest
        },
        disconnect() {
          this.disconnected = true
        },
      }
      gains.push(gainNode)
      return gainNode
    },
    createBiquadFilter() {
      const filter: MockFilter = {
        type: 'lowpass',
        frequency: createMockParam(1000),
        Q: createMockParam(1),
        disconnected: false,
        connections: [],
        connect(dest) {
          this.connections.push(dest)
          return dest
        },
        disconnect() {
          this.disconnected = true
        },
      }
      filters.push(filter)
      return filter
    },
  }

  return ctx
}

describe('audio-motivos: motivos musicais locais e pista visual', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stopMotif()
    setMuted(false)
  })

  afterEach(() => {
    stopMotif()
    setMuted(false)
    vi.useRealTimers()
  })

  it('define dois motivos originais, breves e objetivamente distintos (valsa vs alegre)', () => {
    const valsa = MOTIFS.valsa
    const alegre = MOTIFS.alegre

    expect(getMotif('valsa')).toBe(valsa)
    expect(getMotif('alegre')).toBe(alegre)
    expect(getMotif('desconhecido')).toBeUndefined()

    expect(valsa.titleFr).toBe('Valse du Quai de l’Ill')
    expect(valsa.labelPt).toBe('Valsa tranquila')
    expect(valsa.meter).toBe('3/4')
    expect(valsa.bars).toBeGreaterThanOrEqual(2)
    expect(valsa.bars).toBeLessThanOrEqual(3)
    expect(valsa.bpm).toBeGreaterThanOrEqual(96)
    expect(valsa.bpm).toBeLessThanOrEqual(108)

    expect(alegre.titleFr).toBe('Danse des Ponts Couverts')
    expect(alegre.labelPt).toBe('Tema animado')
    expect(alegre.meter).toBe('2/4')
    expect(alegre.bars).toBeGreaterThanOrEqual(2)
    expect(alegre.bars).toBeLessThanOrEqual(3)
    expect(alegre.bpm).toBeGreaterThanOrEqual(138)
    expect(alegre.bpm).toBeLessThanOrEqual(152)

    // Andamento significativamente mais rápido em alegre.
    expect(alegre.bpm - valsa.bpm).toBeGreaterThanOrEqual(30)

    // Durações breves entre 2,5 s e 5,5 s e coerentes com a soma dos passos.
    for (const motif of [valsa, alegre]) {
      const summed = motif.steps.reduce((acc, s) => acc + s.duration, 0)
      expect(motif.totalDuration).toBeCloseTo(summed, 2)
      expect(motif.totalDuration).toBeGreaterThanOrEqual(2.5)
      expect(motif.totalDuration).toBeLessThanOrEqual(5.5)
      expect(motif.moodPt.length).toBeGreaterThan(5)
      expect(motif.patternText.length).toBeGreaterThan(5)
      expect(motif.steps.length).toBeGreaterThanOrEqual(6)
      for (const step of motif.steps) {
        expect(step.bar).toBeGreaterThanOrEqual(1)
        expect(step.bar).toBeLessThanOrEqual(motif.bars)
        expect(step.beat).toBeGreaterThanOrEqual(1)
        expect(step.freq).toBeGreaterThan(100)
        expect(step.duration).toBeGreaterThan(0)
        expect(step.height).toBeGreaterThan(0)
        expect(step.height).toBeLessThanOrEqual(1)
        expect(step.symbol.length).toBeGreaterThan(0)
      }
    }

    // Sequências de frequências e contornos visuais claramente distintos.
    const valsaFreqs = valsa.steps.map(s => s.freq)
    const alegreFreqs = alegre.steps.map(s => s.freq)
    expect(valsaFreqs).not.toEqual(alegreFreqs)

    const valsaHeights = valsa.steps.map(s => s.height)
    const alegreHeights = alegre.steps.map(s => s.height)
    expect(valsaHeights).not.toEqual(alegreHeights)

    const valsaSymbols = valsa.steps.map(s => s.symbol).join('')
    const alegreSymbols = alegre.steps.map(s => s.symbol).join('')
    expect(valsaSymbols).not.toBe(alegreSymbols)

    // Valsa tem pulso ternário 1-2-3 e alegre tem pulso binário 1-2.
    expect(new Set(valsa.steps.map(s => s.beat))).toEqual(new Set([1, 2, 3]))
    expect(new Set(alegre.steps.map(s => s.beat))).toEqual(new Set([1, 2]))
  })

  it('não toca automaticamente e só sintetiza áudio após playMotif, chamando resume() se suspenso', () => {
    expect(isMotifPlaying()).toBe(false)
    expect(currentMotifState()).toMatchObject({
      motifId: null,
      playing: false,
      stepIndex: -1,
      bar: 0,
      beat: 0,
      totalSteps: 0,
    })

    const ctx = createMockAudioContext('suspended')
    const factory = vi.fn(() => ctx)
    const updates: MotifPlaybackState[] = []
    const globalUpdates: MotifPlaybackState[] = []
    const unsub = onMotifChange(s => globalUpdates.push(s))

    expect(factory).not.toHaveBeenCalled()

    const started = playMotif('valsa', {
      onUpdate: s => updates.push(s),
      audioContextFactory: factory,
    })

    expect(started).toBe(true)
    expect(factory).toHaveBeenCalledTimes(1)
    expect(ctx.resumeCount).toBe(1)
    expect(ctx.state).toBe('running')
    expect(isMotifPlaying()).toBe(true)
    expect(ctx.oscillators.length).toBeGreaterThanOrEqual(2)
    expect(ctx.gains.length).toBeGreaterThanOrEqual(2)
    expect(ctx.filters.length).toBeGreaterThanOrEqual(1)
    expect(ctx.filters.every(f => f.type === 'lowpass')).toBe(true)

    // Avança até o encerramento completo de todos os passos da valsa.
    vi.advanceTimersByTime(Math.ceil(MOTIFS.valsa.totalDuration * 1000) + 200)

    unsub()

    expect(isMotifPlaying()).toBe(false)
    expect(currentMotifState().playing).toBe(false)
    expect(currentMotifState().motifId).toBeNull()

    // Deve ter emitido todos os 9 passos + estado final inativo.
    const playingUpdates = updates.filter(u => u.playing)
    expect(playingUpdates).toHaveLength(MOTIFS.valsa.steps.length)
    expect(playingUpdates.map(u => u.stepIndex)).toEqual(MOTIFS.valsa.steps.map((_, i) => i))
    expect(playingUpdates.map(u => [u.bar, u.beat])).toEqual(MOTIFS.valsa.steps.map(s => [s.bar, s.beat]))
    expect(updates.at(-1)).toMatchObject({ motifId: null, playing: false, stepIndex: -1 })
    expect(globalUpdates).toEqual(updates)

    // Cada passo disparou osciladores de melodia (+ baixo quando presente) com envelope ADSR.
    const expectedOscs = MOTIFS.valsa.steps.reduce((acc, s) => acc + (s.bassFreq ? 3 : 2), 0)
    expect(ctx.oscillators).toHaveLength(expectedOscs)
    expect(ctx.oscillators.every(o => o.startedAt.length === 1)).toBe(true)
    expect(ctx.gains.some(g => g.ramps.length >= 2)).toBe(true)
  })

  it('no modo mudo não cria nem dispara áudio, mas percorre toda a pista visual sem erro', () => {
    setMuted(true)
    const factory = vi.fn(() => createMockAudioContext('running'))

    for (const motifId of ['valsa', 'alegre'] as const) {
      const updates: MotifPlaybackState[] = []
      const ok = playMotif(motifId, {
        onUpdate: s => updates.push(s),
        audioContextFactory: factory,
      })
      expect(ok).toBe(true)
      expect(factory).not.toHaveBeenCalled()

      vi.advanceTimersByTime(Math.ceil(MOTIFS[motifId].totalDuration * 1000) + 200)

      const playingSteps = updates.filter(u => u.playing)
      expect(playingSteps).toHaveLength(MOTIFS[motifId].steps.length)
      expect(playingSteps.every(u => u.muted)).toBe(true)
      expect(playingSteps.map(u => [u.stepIndex, u.bar, u.beat])).toEqual(
        MOTIFS[motifId].steps.map((s, idx) => [idx, s.bar, s.beat]),
      )
      expect(updates.at(-1)).toMatchObject({ playing: false, motifId: null, muted: true })
    }
  })

  it('funciona sem AudioContext disponível, mantendo progressão visual completa sem lançar erro', () => {
    const updates: MotifPlaybackState[] = []
    const ok = playMotif('alegre', {
      onUpdate: s => updates.push(s),
      audioContextFactory: () => null,
    })

    expect(ok).toBe(true)
    vi.advanceTimersByTime(Math.ceil(MOTIFS.alegre.totalDuration * 1000) + 200)
    expect(updates.filter(u => u.playing)).toHaveLength(MOTIFS.alegre.steps.length)
    expect(updates.at(-1)?.playing).toBe(false)
  })

  it('mutar no meio da reprodução silencia imediatamente os osciladores e mantém a pista visual', () => {
    const ctx = createMockAudioContext('running')
    const updates: MotifPlaybackState[] = []

    playMotif('valsa', {
      onUpdate: s => updates.push(s),
      audioContextFactory: () => ctx,
    })

    // Avança para o passo 2 (bar 1, beat 3).
    vi.advanceTimersByTime(1150)
    const oscCountBeforeMute = ctx.oscillators.length
    expect(oscCountBeforeMute).toBeGreaterThanOrEqual(6)
    expect(isMotifPlaying()).toBe(true)

    // Muta no meio da reprodução.
    setMuted(true)

    // Todos os osciladores criados até aqui receberam stop() imediato e disconnect().
    for (const osc of ctx.oscillators) {
      expect(osc.stoppedAt).toContain(undefined)
      expect(osc.disconnected).toBe(true)
    }
    for (const gain of ctx.gains) {
      expect(gain.disconnected).toBe(true)
    }
    expect(currentMotifState().playing).toBe(true)
    expect(currentMotifState().muted).toBe(true)

    // Avança até o final: nenhum novo oscilador deve ser criado, mas todos os passos visuais concluem.
    vi.advanceTimersByTime(Math.ceil(MOTIFS.valsa.totalDuration * 1000) + 500)
    expect(ctx.oscillators.length).toBe(oscCountBeforeMute)

    const seenSteps = new Set(updates.filter(u => u.playing).map(u => u.stepIndex))
    expect(seenSteps.size).toBe(MOTIFS.valsa.steps.length)
    expect(updates.at(-1)).toMatchObject({ playing: false, motifId: null })
  })

  it('silenceMotifAudio direto silencia áudio sem interromper a pista visual', () => {
    const ctx = createMockAudioContext('running')
    playMotif('alegre', { audioContextFactory: () => ctx })

    vi.advanceTimersByTime(250)
    const countBefore = ctx.oscillators.length
    expect(countBefore).toBeGreaterThan(0)

    silenceMotifAudio()
    expect(currentMotifState().playing).toBe(true)
    expect(currentMotifState().muted).toBe(true)
    expect(ctx.oscillators.every(o => o.stoppedAt.includes(undefined) && o.disconnected)).toBe(true)

    vi.advanceTimersByTime(4000)
    expect(ctx.oscillators.length).toBe(countBefore)
    expect(isMotifPlaying()).toBe(false)
  })

  it('stopMotif (saída da cena) para osciladores imediatamente, cancela timers e volta para ocioso', () => {
    const ctx = createMockAudioContext('running')
    const updates: MotifPlaybackState[] = []

    playMotif('valsa', {
      onUpdate: s => updates.push(s),
      audioContextFactory: () => ctx,
    })

    // Avança um passo e sai da cena.
    vi.advanceTimersByTime(600)
    const oscsAtStop = ctx.oscillators.length
    expect(oscsAtStop).toBeGreaterThan(0)
    expect(isMotifPlaying()).toBe(true)

    stopMotif()

    expect(isMotifPlaying()).toBe(false)
    expect(currentMotifState()).toMatchObject({
      motifId: null,
      playing: false,
      stepIndex: -1,
      bar: 0,
      beat: 0,
      totalSteps: 0,
    })
    expect(ctx.oscillators.every(o => o.stoppedAt.includes(undefined) && o.disconnected)).toBe(true)
    expect(ctx.gains.every(g => g.disconnected)).toBe(true)

    const countAfterStop = updates.length
    // Avançar timers falsos não dispara mais callbacks nem cria mais áudio.
    vi.advanceTimersByTime(20_000)
    expect(updates.length).toBe(countAfterStop)
    expect(ctx.oscillators.length).toBe(oscsAtStop)
  })

  it('stop() global de src/audio.ts também encerra motivo ativo imediatamente', () => {
    const ctx = createMockAudioContext('running')
    playMotif('alegre', { audioContextFactory: () => ctx })
    expect(isMotifPlaying()).toBe(true)

    stopAudio()

    expect(isMotifPlaying()).toBe(false)
    expect(ctx.oscillators.every(o => o.stoppedAt.includes(undefined) && o.disconnected)).toBe(true)
  })

  it('playMotif para eventual voz em fila ativa sem cancelar o próprio motivo', async () => {
    const line = { who: 'roux' as const, de: 'Bonsoir !', pt: 'Boa noite!' }
    const id = clipId(line)
    const pauseSpy = vi.fn()
    const playSpy = vi.fn(() => Promise.resolve())

    class FakeAudio {
      playbackRate = 1
      preservesPitch = true
      onended: (() => void) | null = null
      onerror: (() => void) | null = null
      play = playSpy
      pause = pauseSpy
    }

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ clips: [{ id, bytes: 1024, sha256: 'abc123' }] }),
    })))
    vi.stubGlobal('Audio', FakeAudio)

    try {
      await loadVoices()
      speak([line, { who: 'roux', de: 'Une valse ?', pt: 'Uma valsa?' }])
      expect(isSpeaking()).toBe(true)
      expect(playSpy).toHaveBeenCalledTimes(1)

      const ctx = createMockAudioContext('running')
      const ok = playMotif('valsa', { audioContextFactory: () => ctx })

      expect(ok).toBe(true)
      expect(pauseSpy).toHaveBeenCalledTimes(1)
      expect(isSpeaking()).toBe(false)
      expect(isMotifPlaying()).toBe(true)
      expect(currentMotifState().motifId).toBe('valsa')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('funciona com AudioContext mínimo sem createBiquadFilter e recupera áudio após desmutar', () => {
    setMuted(true)
    const mutedFactory = vi.fn(() => createMockAudioContext('running'))
    playMotif('valsa', { audioContextFactory: mutedFactory })
    expect(mutedFactory).not.toHaveBeenCalled()
    stopMotif()

    // Desmuta e toca novamente usando contexto mínimo (sem filtro opcional).
    setMuted(false)
    expect(currentMotifState().muted).toBe(false)
    const fullCtx = createMockAudioContext('running')
    const minimalCtx: AudioContextLike = {
      currentTime: fullCtx.currentTime,
      state: fullCtx.state,
      destination: fullCtx.destination,
      resume: fullCtx.resume,
      createOscillator: fullCtx.createOscillator,
      createGain: fullCtx.createGain,
    }

    const ok = playMotif('alegre', { audioContextFactory: () => minimalCtx })
    expect(ok).toBe(true)
    expect(fullCtx.oscillators.length).toBeGreaterThanOrEqual(2)
    expect(currentMotifState().muted).toBe(false)
  })

  it('trocar de motivo no meio da execução não deixa áudio nem timers duplicados', () => {
    const ctxValsa = createMockAudioContext('running')
    const ctxAlegre = createMockAudioContext('running')
    const valsaUpdates: MotifPlaybackState[] = []
    const alegreUpdates: MotifPlaybackState[] = []
    const globalUpdates: MotifPlaybackState[] = []
    const unsub = onMotifChange(s => globalUpdates.push(s))

    playMotif('valsa', {
      onUpdate: s => valsaUpdates.push(s),
      audioContextFactory: () => ctxValsa,
    })

    // Avança 2 passos da valsa.
    vi.advanceTimersByTime(1150)
    const valsaOscsBeforeSwitch = ctxValsa.oscillators.length
    expect(valsaOscsBeforeSwitch).toBeGreaterThan(0)

    // Troca para alegre no meio da valsa.
    playMotif('alegre', {
      onUpdate: s => alegreUpdates.push(s),
      audioContextFactory: () => ctxAlegre,
    })

    // Todo áudio da valsa foi parado e desconectado imediatamente.
    expect(ctxValsa.oscillators.every(o => o.stoppedAt.includes(undefined) && o.disconnected)).toBe(true)
    const valsaUpdatesAtSwitch = valsaUpdates.length
    expect(valsaUpdates.at(-1)).toMatchObject({ playing: false, motifId: null })
    expect(currentMotifState()).toMatchObject({ playing: true, motifId: 'alegre', stepIndex: 0 })

    // Avança muito além da duração somada dos dois motivos.
    vi.advanceTimersByTime(15_000)
    unsub()

    // Nenhum timer fantasma da valsa voltou a disparar.
    expect(valsaUpdates.length).toBe(valsaUpdatesAtSwitch)
    expect(ctxValsa.oscillators.length).toBe(valsaOscsBeforeSwitch)

    // Alegre executou exatamente seus 12 passos, sem duplicação.
    const alegrePlaying = alegreUpdates.filter(u => u.playing)
    expect(alegrePlaying).toHaveLength(MOTIFS.alegre.steps.length)
    expect(alegrePlaying.every(u => u.motifId === 'alegre')).toBe(true)
    expect(alegrePlaying.map(u => u.stepIndex)).toEqual(MOTIFS.alegre.steps.map((_, i) => i))
    expect(alegreUpdates.at(-1)).toMatchObject({ playing: false, motifId: null })

    // No canal global, após o início de alegre, nenhum evento voltou a referenciar valsa.
    const firstAlegreIdx = globalUpdates.findIndex(u => u.motifId === 'alegre')
    expect(firstAlegreIdx).toBeGreaterThan(0)
    expect(globalUpdates.slice(firstAlegreIdx).some(u => u.motifId === 'valsa')).toBe(false)
  })

  it('rejeita id inválido sem lançar erro nem alterar estado', () => {
    const ok = playMotif('invalido' as MotifId)
    expect(ok).toBe(false)
    expect(isMotifPlaying()).toBe(false)
  })
})

describe('Auditoria #65 — saídas reais de página', () => {
  it('pagehide e visibilitychange hidden interrompem áudio e timers antes do save', () => {
    vi.useFakeTimers()
    setMuted(false)
    const page = new EventTarget()
    const visibility = Object.assign(new EventTarget(), { visibilityState: 'visible' })
    const persist = vi.fn(() => {
      expect(isMotifPlaying()).toBe(false)
      expect(vi.getTimerCount()).toBe(0)
    })
    const unbind = bindAudioLifecycle(page, visibility, persist)
    try {
      for (const event of ['pagehide', 'visibilitychange']) {
        const ctx = createMockAudioContext('running')
        playMotif('valsa', { audioContextFactory: () => ctx })
        visibility.dispatchEvent(new Event('visibilitychange'))
        expect(isMotifPlaying()).toBe(true)
        if (event === 'pagehide') page.dispatchEvent(new Event(event))
        else {
          visibility.visibilityState = 'hidden'
          visibility.dispatchEvent(new Event(event))
        }
        expect(ctx.oscillators.every(o => o.disconnected && o.stoppedAt.includes(undefined))).toBe(true)
        expect(vi.getTimerCount()).toBe(0)
        expect(isMotifPlaying()).toBe(false)
      }
      expect(persist).toHaveBeenCalledTimes(2)
    } finally {
      unbind()
      stopMotif()
      vi.useRealTimers()
    }
  })

  it('parar de dentro do callback de atualização não agenda timer residual', () => {
    vi.useFakeTimers()
    try {
      playMotif('alegre', { audioContextFactory: () => null, onUpdate: s => { if (s.playing) stopMotif() } })
      expect(isMotifPlaying()).toBe(false)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      stopMotif()
      vi.useRealTimers()
    }
  })
})
