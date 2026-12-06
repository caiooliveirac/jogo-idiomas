// Voz pré-gravada (T-07). Só toca o que está no manifesto; sem arquivo, a fala segue em texto.
import type { Line } from './core/types.ts'
import { clipId } from './core/clip.ts'

const BASE = import.meta.env.BASE_URL + 'voz/'

let known: Set<string> | null = null
let queue: Line[] = []
let rate = 1
let current: HTMLAudioElement | null = null
export let muted = false

type AudioMuteListener = (muted: boolean) => void
type AudioStopListener = () => void
const muteListeners = new Set<AudioMuteListener>()
const stopListeners = new Set<AudioStopListener>()

export function onAudioMute(listener: AudioMuteListener): () => void {
  muteListeners.add(listener)
  return () => { muteListeners.delete(listener) }
}

export function onAudioStop(listener: AudioStopListener): () => void {
  stopListeners.add(listener)
  return () => { stopListeners.delete(listener) }
}

export async function loadVoices() {
  try {
    const r = await fetch(BASE + 'manifest.json', { cache: 'no-cache' })
    if (!r.ok) throw new Error(String(r.status))
    const m = await r.json() as { clips: { id: string; bytes?: number; sha256?: string }[] }
    // Só considera disponíveis os clipes que já têm mp3 gerado (bytes/sha256 no manifesto).
    known = new Set(m.clips.filter(c => (c.bytes ?? 0) > 0 && Boolean(c.sha256)).map(c => c.id))
  } catch { known = new Set() }
}

/** Confere se a fala tem áudio pré-gravado disponível no manifesto. */
export const availableVoiceIds = (): ReadonlySet<string> => known ?? new Set()

export function hasAudio(line: Pick<Line, 'who' | 'de'>): boolean {
  return Boolean(known?.has(clipId(line)))
}

/** Toca uma única fala se houver áudio pré-gravado disponível; devolve false se não houver. */
export function playLine(line: Line, r = 1): boolean {
  if (!hasAudio(line)) return false
  speak([line], r)
  return true
}

function next() {
  current = null
  const l = queue.shift()
  if (!l || muted) return
  const id = clipId(l)
  if (!known?.has(id)) return next()
  const a = new Audio(BASE + id + '.mp3')
  a.playbackRate = rate
  ;(a as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true
  current = a
  const advance = () => { if (current === a) next() }
  a.onended = advance
  a.onerror = advance
  a.play().catch(advance)
}

export function speak(lines: Line[], r = 1) {
  stop()
  rate = r
  queue = [...lines]
  next()
}

export function stopVoice() {
  queue = []
  if (current) { current.onended = null; current.onerror = null; current.pause(); current = null }
}

export function stop() {
  stopVoice()
  for (const listener of stopListeners) listener()
}

export function isSpeaking() { return !!current || queue.length > 0 }
export function setMuted(v: boolean) {
  muted = v
  if (v) stopVoice()
  for (const listener of muteListeners) listener(v)
}

/** Interrompe áudio antes de persistir ao sair/ocultar a página. Testável sem DOM. */
export function bindAudioLifecycle(page: EventTarget, visibility: EventTarget & { readonly visibilityState: string }, persist: () => void) {
  const halt = () => { stop(); persist() }
  const hide = () => { if (visibility.visibilityState === 'hidden') halt() }
  page.addEventListener('pagehide', halt)
  visibility.addEventListener('visibilitychange', hide)
  return () => {
    page.removeEventListener('pagehide', halt)
    visibility.removeEventListener('visibilitychange', hide)
  }
}
