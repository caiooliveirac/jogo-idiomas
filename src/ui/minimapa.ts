// Minimapa reaproveitável: desenha qualquer MapData ou interior ativo, girado igual à câmera
// (o que está em cima na tela está em cima no minimapa). Tocar nele manda o herói andar até lá.
import type { Game } from '../core/game.ts'
import { objectivePos, setTarget } from '../core/game.ts'
import { activeInterior, interiorBounds, interiorNpcPosition } from '../core/interiores.ts'
import type { Vec } from '../core/types.ts'

export function createMinimap(
  canvas: HTMLCanvasElement,
  getGame: () => Game | null,
  forward: () => Vec,
  orderPoints: readonly Vec[] = [],
) {
  const ctx = canvas.getContext('2d')!
  let scale = 1, cx = 0, cy = 0
  let f = forward()
  let drawnSpace: ReturnType<typeof activeInterior> = null
  const toScreen = (p: Vec) => ({ x: -p.x * f.z + p.z * f.x, y: -p.x * f.x - p.z * f.z })
  const toWorld = (x: number, y: number) => ({ x: -x * f.z - y * f.x, z: x * f.x - y * f.z })

  canvas.addEventListener('pointerdown', e => {
    const g = getGame()
    if (!g || activeInterior(g) !== drawnSpace) return
    e.stopPropagation()
    const r = canvas.getBoundingClientRect()
    const x = (e.clientX - r.left) * (canvas.width / r.width), y = (e.clientY - r.top) * (canvas.height / r.height)
    setTarget(g, toWorld((x - cx) / scale, (y - cy) / scale))
  })

  return function draw(g: Game) {
    f = forward()
    const { map: m, state: s } = g
    const W = canvas.width, H = canvas.height
    const inside = activeInterior(g)
    drawnSpace = inside
    const b = inside ? interiorBounds(inside) : m.bounds
    const corners = [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.minX, z: b.maxZ }, { x: b.maxX, z: b.maxZ }].map(toScreen)
    const minX = Math.min(...corners.map(c => c.x)), maxX = Math.max(...corners.map(c => c.x))
    const minY = Math.min(...corners.map(c => c.y)), maxY = Math.max(...corners.map(c => c.y))
    scale = Math.min(W / (maxX - minX), H / (maxY - minY)) * (inside ? 0.84 : 0.96)
    cx = W / 2 - (minX + maxX) / 2 * scale; cy = H / 2 - (minY + maxY) / 2 * scale
    const P = (p: Vec) => { const q = toScreen(p); return [cx + q.x * scale, cy + q.y * scale] as const }
    const dot = (p: Vec, color: string, r = 3) => { const [x, y] = P(p); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill() }
    const ringedDot = (p: Vec, fill: string, stroke: string, r = 4.2) => {
      const [x, y] = P(p)
      ctx.fillStyle = fill
      ctx.strokeStyle = stroke
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }

    ctx.clearRect(0, 0, W, H)

    if (inside) {
      ctx.fillStyle = inside.theme.floorColor
      ctx.strokeStyle = inside.theme.trimColor ?? '#5c4936'
      ctx.lineWidth = 4
      ctx.beginPath()
      for (const [i, c] of [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }].entries()) {
        const [x, y] = P(c)
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      for (const fx of inside.fixtures) {
        if (fx.solid === false) continue
        ctx.fillStyle = fx.color ?? inside.theme.woodColor
        ctx.beginPath()
        const pts = [
          { x: fx.x - fx.w / 2, z: fx.z - fx.d / 2 },
          { x: fx.x + fx.w / 2, z: fx.z - fx.d / 2 },
          { x: fx.x + fx.w / 2, z: fx.z + fx.d / 2 },
          { x: fx.x - fx.w / 2, z: fx.z + fx.d / 2 },
        ]
        pts.forEach((c, i) => { const [x, y] = P(c); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
        ctx.closePath()
        ctx.fill()
      }

      // Porta de saída destacada
      ringedDot(inside.exit.at, '#2f7d49', '#fff8e6', 5.2)
      // Fixtures interativas (encomenda vs inspeção)
      for (const fx of inside.fixtures) {
        if (!fx.interaction) continue
        ringedDot({ x: fx.x, z: fx.z }, fx.interaction.kind === 'order' ? '#5d478b' : '#d98a24', '#fff8e6', 4.0)
      }
      // NPCs internos na posição viva de rotina
      for (const npc of inside.npcs) {
        ringedDot(interiorNpcPosition(npc, s.hugWork).pos, npc.color || '#7a4e7e', '#fff8e6', 4.6)
      }
      dot(s.player, '#ffffff', 5.0); dot(s.player, '#3d6fb0', 3.5)
      return
    }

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
    if (s.hero.skills.includes('orientacao') || s.flags.includes('devolvido')) { dot({ x: m.anchors.hug.x, z: m.anchors.hug.z + 1 }, '#7a4e7e'); dot(s.lena, '#e0a020') }
    for (const sp of g.city.spots ?? []) {
      ringedDot(sp.at, '#d98a24', '#fff8e6', 4.2)
    }
    // Marcadores discretos para portais de estabelecimentos abertos na rua
    for (const interior of m.interiors ?? []) {
      ringedDot(interior.portal.at, '#b8432f', '#fff8e6', 3.2)
    }
    for (const pt of orderPoints) dot(pt, '#5d478b', 3.4)
    for (const st of m.stations ?? []) { const [x, y] = P(st.at); ctx.fillStyle = '#222'; ctx.font = '11px system-ui'; ctx.fillText('🚉', x - 6, y + 4) }
    const op = objectivePos(g)
    if (op && g.city.tuning[s.level].marker) { const [x, y] = P(op); ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.stroke() }
    dot(s.player, '#ffffff', 4.5); dot(s.player, '#3d6fb0', 3.2)
  }
}
