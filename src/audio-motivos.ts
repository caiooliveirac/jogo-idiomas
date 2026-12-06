// Síntese local de acordeão em Web Audio para os dois motivos de Théo (Strasbourg)
// e progressão temporal independente para a pista visual (funciona 100% no mudo, sem rede).
import { muted as audioMuted, onAudioMute, onAudioStop, stopVoice } from './audio.ts'

export type MotifId = 'valsa' | 'alegre'

export interface MotifStep {
  bar: number
  beat: number
  freq: number
  bassFreq?: number
  duration: number
  height: number
  symbol: string
}

export interface MotifDef {
  id: MotifId
  titleFr: string
  labelPt: string
  meter: string
  bpm: number
  bars: number
  moodPt: string
  patternText: string
  steps: MotifStep[]
  totalDuration: number
}

export interface MotifPlaybackState {
  motifId: MotifId | null
  playing: boolean
  stepIndex: number
  bar: number
  beat: number
  totalSteps: number
  muted: boolean
}

export type MotifListener = (state: MotifPlaybackState) => void

export interface AudioParamLike {
  value: number
  setValueAtTime(value: number, startTime: number): unknown
  linearRampToValueAtTime(value: number, endTime: number): unknown
  exponentialRampToValueAtTime?(value: number, endTime: number): unknown
  cancelScheduledValues?(cancelTime: number): unknown
}

export interface AudioNodeLike {
  connect(destination: AudioNodeLike): unknown
  disconnect?(): void
}

export interface OscillatorNodeLike extends AudioNodeLike {
  type: OscillatorType
  frequency: AudioParamLike
  detune?: AudioParamLike
  start(when?: number): void
  stop(when?: number): void
}

export interface GainNodeLike extends AudioNodeLike {
  gain: AudioParamLike
}

export interface BiquadFilterNodeLike extends AudioNodeLike {
  type: BiquadFilterType
  frequency: AudioParamLike
  Q?: AudioParamLike
}

export interface AudioContextLike {
  readonly currentTime: number
  readonly state?: AudioContextState | string
  readonly destination: AudioNodeLike
  resume?(): Promise<void> | void
  createOscillator(): OscillatorNodeLike
  createGain(): GainNodeLike
  createBiquadFilter?(): BiquadFilterNodeLike
}

export interface PlayMotifOptions {
  onUpdate?: MotifListener
  audioContextFactory?: () => AudioContextLike | null
}

function sumDuration(steps: readonly MotifStep[]): number {
  return Math.round(steps.reduce((acc, s) => acc + s.duration, 0) * 100) / 100
}

// Valsa acolhedora em Lá menor (3/4, 108 BPM, 3 compassos, 4,80 s):
// arcos ligados em terços com pulso ternário 1-2-3 e acompanhamento oom-pah-pah.
const VALSA_STEPS: MotifStep[] = [
  { bar: 1, beat: 1, freq: 329.63, bassFreq: 110.0, duration: 0.55, height: 0.28, symbol: '♩' },
  { bar: 1, beat: 2, freq: 440.0, bassFreq: 220.0, duration: 0.55, height: 0.54, symbol: '♪' },
  { bar: 1, beat: 3, freq: 523.25, bassFreq: 220.0, duration: 0.55, height: 0.78, symbol: '♪' },
  { bar: 2, beat: 1, freq: 587.33, bassFreq: 146.83, duration: 0.55, height: 0.94, symbol: '♩' },
  { bar: 2, beat: 2, freq: 523.25, bassFreq: 174.61, duration: 0.55, height: 0.78, symbol: '♪' },
  { bar: 2, beat: 3, freq: 493.88, bassFreq: 164.81, duration: 0.55, height: 0.66, symbol: '♪' },
  { bar: 3, beat: 1, freq: 440.0, bassFreq: 110.0, duration: 0.55, height: 0.54, symbol: '♩' },
  { bar: 3, beat: 2, freq: 329.63, bassFreq: 220.0, duration: 0.55, height: 0.28, symbol: '♪' },
  { bar: 3, beat: 3, freq: 440.0, bassFreq: 110.0, duration: 0.4, height: 0.54, symbol: '♩' },
]

// Dança viva em Sol maior (2/4, 144 BPM, 3 compassos, 3,00 s):
// frases saltitantes e staccato em colcheias binárias (1-e-2-e) com arremate brilhante.
const ALEGRE_STEPS: MotifStep[] = [
  { bar: 1, beat: 1, freq: 392.0, bassFreq: 98.0, duration: 0.22, height: 0.32, symbol: '♫' },
  { bar: 1, beat: 1, freq: 493.88, duration: 0.22, height: 0.56, symbol: '♪' },
  { bar: 1, beat: 2, freq: 587.33, bassFreq: 196.0, duration: 0.22, height: 0.76, symbol: '♬' },
  { bar: 1, beat: 2, freq: 493.88, duration: 0.22, height: 0.56, symbol: '♪' },
  { bar: 2, beat: 1, freq: 659.25, bassFreq: 130.81, duration: 0.22, height: 0.86, symbol: '♫' },
  { bar: 2, beat: 1, freq: 783.99, duration: 0.22, height: 1.0, symbol: '♬' },
  { bar: 2, beat: 2, freq: 739.99, bassFreq: 146.83, duration: 0.22, height: 0.92, symbol: '♪' },
  { bar: 2, beat: 2, freq: 587.33, duration: 0.22, height: 0.76, symbol: '♫' },
  { bar: 3, beat: 1, freq: 659.25, bassFreq: 98.0, duration: 0.22, height: 0.86, symbol: '♬' },
  { bar: 3, beat: 1, freq: 587.33, duration: 0.22, height: 0.76, symbol: '♪' },
  { bar: 3, beat: 2, freq: 493.88, bassFreq: 146.83, duration: 0.22, height: 0.56, symbol: '♫' },
  { bar: 3, beat: 2, freq: 783.99, bassFreq: 196.0, duration: 0.58, height: 1.0, symbol: '♬' },
]

export const MOTIFS: Record<MotifId, MotifDef> = {
  valsa: {
    id: 'valsa',
    titleFr: 'Valse du Quai de l’Ill',
    labelPt: 'Valsa tranquila',
    meter: '3/4',
    bpm: 108,
    bars: 3,
    moodPt: 'Calma, ligada e acolhedora em balanço ternário',
    patternText: '1-2-3 · arco suave em 3/4',
    steps: VALSA_STEPS,
    totalDuration: sumDuration(VALSA_STEPS),
  },
  alegre: {
    id: 'alegre',
    titleFr: 'Danse des Ponts Couverts',
    labelPt: 'Tema animado',
    meter: '2/4',
    bpm: 144,
    bars: 3,
    moodPt: 'Viva, saltitante e luminosa em pulso binário',
    patternText: '1-e-2-e · saltos vivos em 2/4',
    steps: ALEGRE_STEPS,
    totalDuration: sumDuration(ALEGRE_STEPS),
  },
}

export function getMotif(id: string): MotifDef | undefined {
  if (id === 'valsa' || id === 'alegre') return MOTIFS[id]
  return undefined
}

const listeners = new Set<MotifListener>()

let sharedAudioContext: AudioContextLike | null = null
let activeContext: AudioContextLike | null = null
let activeMasterGain: GainNodeLike | null = null
let activeMelodyTarget: AudioNodeLike | null = null
let activeBassTarget: AudioNodeLike | null = null
let activeOscillators: OscillatorNodeLike[] = []
let activeGains: GainNodeLike[] = []
let activeNodes: AudioNodeLike[] = []
let activeTimer: ReturnType<typeof setTimeout> | null = null
let activeOnUpdate: MotifListener | null = null
let sessionToken = 0
let audioSilenced = false

let state: MotifPlaybackState = {
  motifId: null,
  playing: false,
  stepIndex: -1,
  bar: 0,
  beat: 0,
  totalSteps: 0,
  muted: audioMuted,
}

function snapshotState(): MotifPlaybackState {
  return { ...state }
}

function emitState(extraListener?: MotifListener | null): void {
  const snap = snapshotState()
  if (extraListener && !listeners.has(extraListener)) extraListener(snap)
  for (const listener of listeners) listener(snap)
}

function clearTimer(): void {
  if (activeTimer !== null) {
    clearTimeout(activeTimer)
    activeTimer = null
  }
}

function disconnectAllAudio(): void {
  const now = activeContext?.currentTime ?? 0

  for (const gainNode of activeGains) {
    try { gainNode.gain.cancelScheduledValues?.(now) } catch { /* noop */ }
    try { gainNode.gain.setValueAtTime(0, now) } catch {
      try { gainNode.gain.value = 0 } catch { /* noop */ }
    }
    try { gainNode.disconnect?.() } catch { /* noop */ }
  }

  for (const osc of activeOscillators) {
    try { osc.stop() } catch { /* oscilador já encerrado */ }
    try { osc.disconnect?.() } catch { /* noop */ }
  }

  for (const node of activeNodes) {
    try { node.disconnect?.() } catch { /* noop */ }
  }

  activeOscillators = []
  activeGains = []
  activeNodes = []
  activeMasterGain = null
  activeMelodyTarget = null
  activeBassTarget = null
}

function resolveDefaultAudioContext(): AudioContextLike | null {
  if (sharedAudioContext) return sharedAudioContext
  const g = globalThis as {
    AudioContext?: new () => AudioContextLike
    webkitAudioContext?: new () => AudioContextLike
  }
  const Ctor = g.AudioContext ?? g.webkitAudioContext
  if (typeof Ctor !== 'function') return null
  try {
    sharedAudioContext = new Ctor()
    return sharedAudioContext
  } catch {
    return null
  }
}

function setupSessionGraph(ctx: AudioContextLike, motif: MotifDef): void {
  const master = ctx.createGain()
  const now = ctx.currentTime
  master.gain.setValueAtTime(0.28, now)
  master.connect(ctx.destination)
  activeMasterGain = master
  activeGains.push(master)
  activeNodes.push(master)

  if (typeof ctx.createBiquadFilter === 'function') {
    const melodyFilter = ctx.createBiquadFilter()
    melodyFilter.type = 'lowpass'
    melodyFilter.frequency.setValueAtTime(motif.id === 'valsa' ? 1350 : 2150, now)
    melodyFilter.Q?.setValueAtTime(motif.id === 'valsa' ? 1.1 : 1.4, now)
    melodyFilter.connect(master)
    activeMelodyTarget = melodyFilter
    activeNodes.push(melodyFilter)

    const bassFilter = ctx.createBiquadFilter()
    bassFilter.type = 'lowpass'
    bassFilter.frequency.setValueAtTime(540, now)
    bassFilter.Q?.setValueAtTime(0.8, now)
    bassFilter.connect(master)
    activeBassTarget = bassFilter
    activeNodes.push(bassFilter)
  } else {
    activeMelodyTarget = master
    activeBassTarget = master
  }
}

function triggerStepAudio(ctx: AudioContextLike, motif: MotifDef, step: MotifStep, isLast: boolean): void {
  if (!activeMelodyTarget || !activeBassTarget || !activeMasterGain) return
  const now = ctx.currentTime
  const isValsa = motif.id === 'valsa'

  // Duas palhetas levemente desafinadas (efeito musette característico de acordeão).
  const reedPrimary = ctx.createOscillator()
  reedPrimary.type = 'sawtooth'
  reedPrimary.frequency.setValueAtTime(step.freq, now)

  const reedDetuned = ctx.createOscillator()
  reedDetuned.type = 'triangle'
  reedDetuned.frequency.setValueAtTime(step.freq * 1.004, now)
  reedDetuned.detune?.setValueAtTime(7, now)

  const melodyGain = ctx.createGain()
  const gate = isValsa
    ? Math.max(0.08, step.duration * 0.9)
    : Math.max(0.07, step.duration * (isLast ? 0.65 : 0.56))
  const attack = isValsa ? 0.045 : 0.014
  const decay = isValsa ? 0.08 : 0.045
  const peak = isValsa ? 0.24 : 0.27
  const sustain = isValsa ? 0.18 : 0.14
  const release = isValsa ? 0.08 : 0.045
  const holdEnd = Math.max(attack + decay, gate - release)

  melodyGain.gain.setValueAtTime(0.0001, now)
  melodyGain.gain.linearRampToValueAtTime(peak, now + attack)
  melodyGain.gain.linearRampToValueAtTime(sustain, now + attack + decay)
  melodyGain.gain.setValueAtTime(sustain, now + holdEnd)
  melodyGain.gain.linearRampToValueAtTime(0.0001, now + gate)

  reedPrimary.connect(melodyGain)
  reedDetuned.connect(melodyGain)
  melodyGain.connect(activeMelodyTarget)

  reedPrimary.start(now)
  reedDetuned.start(now)
  reedPrimary.stop(now + gate + 0.02)
  reedDetuned.stop(now + gate + 0.02)

  activeOscillators.push(reedPrimary, reedDetuned)
  activeGains.push(melodyGain)

  if (typeof step.bassFreq === 'number' && step.bassFreq > 0) {
    const bassOsc = ctx.createOscillator()
    bassOsc.type = 'triangle'
    bassOsc.frequency.setValueAtTime(step.bassFreq, now)

    const bassGain = ctx.createGain()
    const bassGate = Math.max(
      0.06,
      step.duration * (isValsa ? (step.beat === 1 ? 0.78 : 0.48) : 0.45),
    )
    const bassPeak = step.beat === 1 ? 0.22 : 0.14
    const bassAttack = 0.02

    bassGain.gain.setValueAtTime(0.0001, now)
    bassGain.gain.linearRampToValueAtTime(bassPeak, now + bassAttack)
    bassGain.gain.linearRampToValueAtTime(0.0001, now + bassGate)

    bassOsc.connect(bassGain)
    bassGain.connect(activeBassTarget)

    bassOsc.start(now)
    bassOsc.stop(now + bassGate + 0.02)

    activeOscillators.push(bassOsc)
    activeGains.push(bassGain)
  }
}

export function silenceMotifAudio(): void {
  audioSilenced = true
  disconnectAllAudio()
  const changed = !state.muted
  state = { ...state, muted: true }
  if (state.playing || changed) emitState(activeOnUpdate)
}

export function stopMotif(): void {
  const wasPlaying = state.playing || state.motifId !== null
  const prevOnUpdate = activeOnUpdate
  sessionToken++
  clearTimer()
  disconnectAllAudio()
  activeContext = null
  activeOnUpdate = null
  audioSilenced = audioMuted
  state = {
    motifId: null,
    playing: false,
    stepIndex: -1,
    bar: 0,
    beat: 0,
    totalSteps: 0,
    muted: audioMuted,
  }
  if (wasPlaying) emitState(prevOnUpdate)
}

export function playMotif(id: MotifId, opts?: PlayMotifOptions): boolean {
  const motif = getMotif(id)
  if (!motif || motif.steps.length === 0) return false

  // Encerra qualquer motivo anterior e eventual fala em fila sem cancelar a nova reprodução.
  stopMotif()
  stopVoice()

  const token = ++sessionToken
  const mutedNow = audioMuted
  audioSilenced = mutedNow
  activeOnUpdate = opts?.onUpdate ?? null

  if (!mutedNow) {
    let ctx: AudioContextLike | null = null
    try {
      ctx = opts?.audioContextFactory ? opts.audioContextFactory() : resolveDefaultAudioContext()
    } catch {
      ctx = null
    }
    if (ctx) {
      activeContext = ctx
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          void Promise.resolve(ctx.resume()).catch(() => {})
        } catch { /* noop */ }
      }
      try {
        setupSessionGraph(ctx, motif)
      } catch {
        disconnectAllAudio()
        activeContext = null
      }
    }
  }

  const runStep = (index: number): void => {
    if (token !== sessionToken) return

    if (index >= motif.steps.length) {
      const finishedOnUpdate = activeOnUpdate
      clearTimer()
      disconnectAllAudio()
      activeContext = null
      activeOnUpdate = null
      state = {
        motifId: null,
        playing: false,
        stepIndex: -1,
        bar: 0,
        beat: 0,
        totalSteps: 0,
        muted: audioMuted,
      }
      emitState(finishedOnUpdate)
      return
    }

    const step = motif.steps[index]
    const isLast = index === motif.steps.length - 1
    state = {
      motifId: motif.id,
      playing: true,
      stepIndex: index,
      bar: step.bar,
      beat: step.beat,
      totalSteps: motif.steps.length,
      muted: audioSilenced || audioMuted,
    }

    if (!audioSilenced && !audioMuted && activeContext) {
      try {
        triggerStepAudio(activeContext, motif, step, isLast)
      } catch {
        disconnectAllAudio()
      }
    }

    emitState(activeOnUpdate)

    if (token !== sessionToken) return
    const delayMs = Math.max(10, Math.round(step.duration * 1000))
    activeTimer = setTimeout(() => {
      activeTimer = null
      runStep(index + 1)
    }, delayMs)
  }

  runStep(0)
  return true
}

export function isMotifPlaying(): boolean {
  return state.playing
}

export function currentMotifState(): MotifPlaybackState {
  return snapshotState()
}

export function onMotifChange(listener: MotifListener): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

// Integração automática com os controles globais de mudo e parada de src/audio.ts.
onAudioMute(isMuted => {
  if (isMuted) {
    silenceMotifAudio()
  } else if (!state.playing) {
    audioSilenced = false
    if (state.muted) {
      state = { ...state, muted: false }
      emitState(null)
    }
  }
})

onAudioStop(() => {
  stopMotif()
})
