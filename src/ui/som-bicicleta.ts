// Sons da bicicleta sintetizados na hora (Web Audio, sem arquivo nem API): pneu rodando na pedra,
// catraca cantando na roda livre, chiado do freio e a campainha "trrrim". Respeita o mudo do jogo.
import { muted } from '../audio.ts'

let ctx: AudioContext | null = null
let pneu: { gain: GainNode; filtro: BiquadFilterNode } | null = null
let proximoClique = 0

function abrir(): AudioContext | null {
  if (ctx) return ctx
  const AC = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext
  if (!AC) return null
  ctx = new AC()
  // ruído contínuo filtrado = pneu na calçada de pedra; o volume segue a velocidade
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true
  const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 400
  const gain = ctx.createGain(); gain.gain.value = 0
  src.connect(filtro).connect(gain).connect(ctx.destination); src.start()
  pneu = { gain, filtro }
  return ctx
}

function clique(t: number, vol: number) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = 'square'; o.frequency.value = 2600 + Math.random() * 400
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.015)
}

/** Campainha holandesa: dois toques metálicos (parciais inarmônicos) com decaimento. */
export function campainha() {
  if (muted) return
  const c = abrir(); if (!c) return
  void c.resume()
  for (const [atraso, base] of [[0, 2100], [0.16, 2100]] as const) {
    for (const [mult, vol] of [[1, 0.18], [1.52, 0.1], [2.7, 0.05]] as const) {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + atraso
      o.type = 'sine'; o.frequency.value = base * mult
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1)
    }
  }
}

/** A cada quadro, com a física da bicicleta (src/core/pedal.ts). */
export function somBicicleta(e: { v: number; pedalando: number } | null, frear: number) {
  if (!ctx) { if (!e || muted) return; abrir() }
  if (!ctx || !pneu) return
  const t = ctx.currentTime
  const v = e && !muted ? e.v : 0
  pneu.gain.gain.setTargetAtTime(Math.min(0.06, v * 0.012), t, 0.1)
  pneu.filtro.frequency.setTargetAtTime(300 + v * 120, t, 0.1)
  // roda livre: ~24 cliques por volta da roda (r = 0,35 m) quando não está pedalando
  if (e && !muted && e.v > 0.4 && e.pedalando < 0.3) {
    const porSeg = (e.v / (2 * Math.PI * 0.35)) * 24
    proximoClique = Math.max(proximoClique, t)
    while (proximoClique < t + 0.1) { clique(proximoClique, 0.025); proximoClique += 1 / porSeg }
  }
  // freio forte em velocidade: chiado curto
  if (e && !muted && frear > 0.6 && e.v > 2.5 && Math.random() < 0.08) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sawtooth'; o.frequency.value = 1700 + Math.random() * 300
    g.gain.setValueAtTime(0.02, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.3)
  }
}
