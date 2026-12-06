import type { View } from './scene.ts'
import type { Vec } from '../core/types.ts'

export function bindStreetPointer(canvas: HTMLCanvasElement, view: View, enabled: () => boolean, onGround: (p: Vec) => void) {
  let gesture: { id: number; x: number; y: number; dragged: boolean } | null = null
  canvas.addEventListener('pointerdown', e => {
    if (!enabled() || gesture || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false }
  })
  canvas.addEventListener('pointermove', e => {
    if (!gesture || gesture.id !== e.pointerId || !enabled()) return
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y
    if (!gesture.dragged && Math.hypot(dx, dy) < 6) return
    gesture.dragged = true
    gesture.x = e.clientX; gesture.y = e.clientY
    view.orbit(dx, dy)
  })
  canvas.addEventListener('pointerup', e => {
    if (gesture?.id !== e.pointerId) return
    if (!gesture.dragged && enabled()) {
      const p = view.pick(e.clientX, e.clientY)
      if (p) onGround(p)
    }
    gesture = null
  })
  canvas.addEventListener('lostpointercapture', e => { if (gesture?.id === e.pointerId) gesture = null })
}
