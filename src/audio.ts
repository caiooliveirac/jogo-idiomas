// Voz pré-gravada (T-07). Só toca o que está no manifesto; sem arquivo, a fala segue em texto.
import type { Line } from './core/types.ts'
import { clipId } from './core/clip.ts'

const BASE = import.meta.env.BASE_URL + 'voz/'

let known: Set<string> | null = null
let queue: Line[] = []
let rate = 1
let current: HTMLAudioElement | null = null
export let muted = false

export async function loadVoices() {
  try {
    const r = await fetch(BASE + 'manifest.json', { cache: 'no-cache' })
    if (!r.ok) throw new Error(String(r.status))
    const m = await r.json() as { clips: { id: string }[] }
    known = new Set(m.clips.map(c => c.id))
  } catch { known = new Set() }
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
  a.onended = next
  a.onerror = next
  a.play().catch(next)
}

export function speak(lines: Line[], r = 1) {
  stop()
  rate = r
  queue = [...lines]
  next()
}

export function stop() {
  queue = []
  if (current) { current.onended = null; current.pause(); current = null }
}

export function isSpeaking() { return !!current || queue.length > 0 }
export function setMuted(v: boolean) { muted = v; if (v) stop() }
