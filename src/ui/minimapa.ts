// Minimapa reaproveitável: desenha qualquer MapData, girado igual à câmera (o que está em cima na tela
// está em cima no minimapa). Tocar nele manda o herói andar até lá.
import type { Game } from '../core/game.ts'
import { objectivePos, setNpcFocus, walkTo, setTarget } from '../core/game.ts'
import type { Vec } from '../core/types.ts'

export function createMinimap(
  canvas: HTMLCanvasElement,
  getGame: () => Game | null,
  forward: () => Vec,
  isBlocked = () => false,
  orderPoints: readonly Vec[] = [],
) {
  const ctx = canvas.getContext('2d')!
  let scale = 1, cx = 0, cy = 0
  let f = forward()
  const toScreen = (p: Vec) => ({ x: -p.x * f.z + p.z * f.x, y: -p.x * f.x - p.z * f.z })
  const toWorld = (x: number, y: number) => ({ x: -x * f.z - y * f.x, z: x * f.x - y * f.z })

  canvas.addEventListener('pointerdown', e => {
    const g = getGame()
    if (!g || isBlocked()) return
    e.stopPropagation()
    const r = canvas.getBoundingClientRect()
    const x = (e.clientX - r.left) * (canvas.width / r.width), y = (e.clientY - r.top) * (canvas.height / r.height)
    setNpcFocus(g, null)
    const p = toWorld((x - cx) / scale, (y - cy) / scale)
    if (g.state.phase === 'explorar') walkTo(g, p)
    else setTarget(g, p)
  })

  return function draw(g: Game) {
    f = forward()
    const { map: m, state: s } = g
    const W = canvas.width, H = canvas.height
    const b = m.bounds
    const corners = [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.minX, z: b.maxZ }, { x: b.maxX, z: b.maxZ }].map(toScreen)
    const minX = Math.min(...corners.map(c => c.x)), maxX = Math.max(...corners.map(c => c.x))
    const minY = Math.min(...corners.map(c => c.y)), maxY = Math.max(...corners.map(c => c.y))
    scale = Math.min(W / (maxX - minX), H / (maxY - minY)) * 0.96
    cx = W / 2 - (minX + maxX) / 2 * scale; cy = H / 2 - (minY + maxY) / 2 * scale
    const P = (p: Vec) => { const q = toScreen(p); return [cx + q.x * scale, cy + q.y * scale] as const }

    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = m.ground
    ctx.beginPath()
    for (const [i, c] of [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }].entries()) { const [x, y] = P(c); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }
    ctx.closePath(); ctx.fill()

    for (const o of m.boxes) {
      ctx.fillStyle = o.kind === 'barraca' ? 'rgba(0,0,0,.25)' : o.color
      ctx.beginPath()
      const pts = [{ x: o.x - o.w / 2, z: o.z - o.d / 2 }, { x: o.x + o.w / 2, z: o.z - o.d / 2 }, { x: o.x + o.w / 2, z: o.z + o.d / 2 }, { x: o.x - o.w / 2, z: o.z + o.d / 2 }]
      pts.forEach((c, i) => { const [x, y] = P(c); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
      ctx.closePath(); ctx.fill()
    }
    ctx.strokeStyle = '#3f86b8'; ctx.lineWidth = 2
    for (const path of [m.water, m.branchOk, m.branchWrong]) {
      ctx.beginPath(); path.forEach((c, i) => { const [x, y] = P(c); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }); ctx.stroke()
    }
    const dot = (p: Vec, color: string, r = 3) => { const [x, y] = P(p); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill() }
    for (const n of g.city.npcs) {
      dot(n.at, n.color, s.activeNpcFocus === n.id ? 4 : 3.2)
    }
    if (g.city.lostItem) dot(s.lena, '#e0a020', s.activeNpcFocus === 'lena' ? 4 : 3.2)
    for (const sp of g.city.spots ?? []) {
      const [x, y] = P(sp.at)
      ctx.fillStyle = '#d98a24'
      ctx.strokeStyle = '#fff8e6'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(x, y, s.activeNpcFocus === sp.id ? 4.8 : 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    for (const pt of orderPoints) dot(pt, '#5d478b', 3.4)
    for (const st of m.stations ?? []) { const [x, y] = P(st.at); ctx.fillStyle = '#222'; ctx.font = '11px system-ui'; ctx.fillText('🚉', x - 6, y + 4) }
    const op = objectivePos(g)
    if (op && (g.city.tuning[s.level].marker || s.activeNpcFocus)) { const [x, y] = P(op); ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.stroke() }
    dot(s.player, '#ffffff', 4.5); dot(s.player, '#3d6fb0', 3.2)
  }
}
