// Mapa reaproveitável: desenha qualquer MapData ou o interior ativo, girado igual à câmera (o que está em cima na tela
// está em cima no mapa). O minimapa acompanha o herói e prende na borda o que está longe; o mapa
// grande mostra a cidade inteira com os nomes. Tocar em qualquer um manda o herói andar até lá.
import type { Game } from '../core/game.ts'
import { setNpcFocus, setTarget } from '../core/game.ts'
import { marcasDoMapa, type Marca, type Onde } from '../core/painel.ts'
import { activeInterior, interiorBounds, interiorNpcPosition } from '../core/interiores.ts'
import type { Vec } from '../core/types.ts'
import { cantosRua, geometriaRua } from '../core/ruas.ts'

/** Raio (m) que o minimapa mostra em volta do herói. */
export const RAIO_MINIMAPA = 46

export interface MapaExtra {
  /** para onde o herói olha (unitário) */
  rumo: Vec
  /** bicicleta estacionada, se houver */
  bicicleta: Vec | null
  pontosEncomenda: readonly Vec[]
  pontosDescoberta?: readonly Vec[]
  destinosDescoberta?: readonly Vec[]
  /** posição viva dos moradores (view.moradores()) */
  onde?: Onde
  /** destaque pedido pelo Guia (#612): anel duplo azul/ouro, preso na borda do minimapa se estiver longe */
  destaque?: DestaqueMapa | null
}

export interface DestaqueMapa { at: Vec; rotulo?: string }

/** Cores do destaque do Guia (as mesmas do anel 3D em src/render/scene.ts). */
export const COR_DESTAQUE = { azul: '#2f6fd6', ouro: '#f0be28' } as const

/** Marca de destaque do mapa: a do Guia (extra) ou uma `tipo: 'destaque'` vinda do núcleo, se ele passar a dar. */
export function destaqueDoMapa(extra: Pick<MapaExtra, 'destaque'>, marcas: readonly { at: Vec; tipo: string; nome?: string }[] = []): DestaqueMapa | null {
  if (extra.destaque) return extra.destaque
  const m = marcas.find(x => x.tipo === 'destaque')
  return m ? { at: m.at, rotulo: m.nome || undefined } : null
}

/** Desenha o anel duplo pulsante (função isolada para teste com contexto falso). */
export function desenharDestaque(
  ctx: Pick<CanvasRenderingContext2D, 'beginPath' | 'arc' | 'stroke' | 'fill' | 'fillText' | 'strokeText'> & { strokeStyle: unknown; fillStyle: unknown; lineWidth: number; font: string; textAlign: CanvasTextAlign },
  x: number, y: number, k: number, t: number, opts: { fora: boolean; rotulo?: string; mini: boolean },
) {
  const pulso = 1 + 0.22 * Math.sin(t * 5)
  const r = (opts.fora ? 5 : 8) * k
  ctx.lineWidth = 3 * k
  ctx.strokeStyle = COR_DESTAQUE.ouro
  ctx.beginPath(); ctx.arc(x, y, r * 1.7 * pulso, 0, Math.PI * 2); ctx.stroke()
  ctx.strokeStyle = COR_DESTAQUE.azul
  ctx.beginPath(); ctx.arc(x, y, r * pulso, 0, Math.PI * 2); ctx.stroke()
  ctx.fillStyle = COR_DESTAQUE.azul
  ctx.beginPath(); ctx.arc(x, y, 2.6 * k, 0, Math.PI * 2); ctx.fill()
  if (!opts.mini && opts.rotulo) {
    ctx.font = `700 ${Math.round(13 * k)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4 * k
    ctx.strokeStyle = 'rgba(251,245,234,.95)'; ctx.strokeText(opts.rotulo, x, y - r * 2 - 4 * k)
    ctx.fillStyle = COR_DESTAQUE.azul; ctx.fillText(opts.rotulo, x, y - r * 2 - 4 * k)
  }
}

export interface Transformacao { f: Vec; escala: number; cx: number; cy: number }

export const paraTela = (t: Transformacao, p: Vec) => ({
  x: t.cx + (-p.x * t.f.z + p.z * t.f.x) * t.escala,
  y: t.cy + (-p.x * t.f.x - p.z * t.f.z) * t.escala,
})
export const paraMundo = (t: Transformacao, x: number, y: number): Vec => {
  const a = (x - t.cx) / t.escala, b = (y - t.cy) / t.escala
  return { x: -a * t.f.z - b * t.f.x, z: a * t.f.x - b * t.f.z }
}

/** Minimapa: herói no centro, `raio` metros até a borda. */
export function transformacaoMini(f: Vec, heroi: Vec, lado: number, raio = RAIO_MINIMAPA): Transformacao {
  const escala = lado / (2 * raio)
  const t = { f, escala, cx: 0, cy: 0 }
  const q = paraTela(t, heroi)
  return { f, escala, cx: lado / 2 - q.x, cy: lado / 2 - q.y }
}

/** Mapa grande: a cidade inteira cabe em W×H com margem. */
export function transformacaoInteira(f: Vec, b: Game['map']['bounds'], W: number, H: number, margem = 0.94): Transformacao {
  const t0 = { f, escala: 1, cx: 0, cy: 0 }
  const cs = [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.minX, z: b.maxZ }, { x: b.maxX, z: b.maxZ }].map(c => paraTela(t0, c))
  const minX = Math.min(...cs.map(c => c.x)), maxX = Math.max(...cs.map(c => c.x))
  const minY = Math.min(...cs.map(c => c.y)), maxY = Math.max(...cs.map(c => c.y))
  const escala = Math.min(W / (maxX - minX), H / (maxY - minY)) * margem
  return { f, escala, cx: W / 2 - (minX + maxX) / 2 * escala, cy: H / 2 - (minY + maxY) / 2 * escala }
}

/** Marca fora do círculo fica presa na borda, na direção certa. */
export function prenderNaBorda(x: number, y: number, c: number, raio: number) {
  const dx = x - c, dy = y - c, d = Math.hypot(dx, dy)
  return d <= raio ? { x, y, fora: false } : { x: c + dx / d * raio, y: c + dy / d * raio, fora: true }
}

const TINTA = '#2b2420'

/** Ângulo de texto ao longo de (dx, dy) na tela, virado para nunca ficar de cabeça para baixo (−90°..90°). */
export function anguloLegivel(dx: number, dy: number) {
  let a = Math.atan2(dy, dx)
  if (a > Math.PI / 2) a -= Math.PI
  else if (a < -Math.PI / 2) a += Math.PI
  return a
}

function desenhar(ctx: CanvasRenderingContext2D, g: Game, t: Transformacao, W: number, H: number, extra: MapaExtra, opts: { mini: boolean; k: number }) {
  const { map: m, state: s } = g
  const { mini, k } = opts
  const P = (p: Vec) => { const q = paraTela(t, p); return [q.x, q.y] as const }
  const poligono = (pts: Vec[]) => { ctx.beginPath(); pts.forEach((c, i) => { const [x, y] = P(c); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }); ctx.closePath() }
  const ret = (x: number, z: number, w: number, d: number) => poligono([{ x: x - w / 2, z: z - d / 2 }, { x: x + w / 2, z: z - d / 2 }, { x: x + w / 2, z: z + d / 2 }, { x: x - w / 2, z: z + d / 2 }])

  ctx.save()
  ctx.clearRect(0, 0, W, H)
  if (mini) { ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); ctx.clip() }
  ctx.fillStyle = '#d9c9a8'; ctx.fillRect(0, 0, W, H)
  const b = m.bounds
  ctx.fillStyle = m.ground
  poligono([{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.maxX, z: b.maxZ }, { x: b.minX, z: b.maxZ }]); ctx.fill()
  if (m.street) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ret(m.street.x, m.street.z, m.street.w, m.street.d); ctx.fill() }
  // ruas nomeadas: a faixa gira com a câmera; o nome só no mapa grande, ao longo da rua e nunca de cabeça para baixo
  for (const r of m.ruas ?? []) {
    ctx.fillStyle = 'rgba(120,110,98,.55)'; ctx.strokeStyle = 'rgba(251,245,234,.7)'; ctx.lineWidth = 1 * k
    poligono(cantosRua(r)); ctx.fill(); ctx.stroke()
  }

  ctx.fillStyle = '#7fb2cf'
  for (const c of m.canais ?? []) { ret(c.x, c.z, c.w, c.d); ctx.fill() }
  ctx.strokeStyle = '#4f8fb8'; ctx.lineWidth = 2.2 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  for (const path of [m.water, m.branchOk, m.branchWrong]) {
    if (!path.length) continue
    ctx.beginPath(); path.forEach((c, i) => { const [x, y] = P(c); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) }); ctx.stroke()
  }

  ctx.lineWidth = 1 * k
  for (const o of m.boxes) {
    ctx.fillStyle = o.kind === 'barraca' ? 'rgba(184,67,47,.55)' : (o.roof ?? o.color)
    ctx.strokeStyle = 'rgba(43,36,32,.45)'
    ret(o.x, o.z, o.w, o.d); ctx.fill(); ctx.stroke()
  }
  for (const p of m.props) {
    if (p.kind !== 'arvore' && p.kind !== 'fonte') continue
    const [x, y] = P(p)
    ctx.fillStyle = p.kind === 'arvore' ? 'rgba(74,122,74,.8)' : '#9fd0e6'
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.6 * k, (p.r ?? 1.4) * t.escala * 0.8), 0, Math.PI * 2); ctx.fill()
  }

  if (!mini) {
    ctx.font = `italic ${Math.round(12 * k)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3 * k
    // nome de rua nomeada sai só ao longo da faixa: rótulo solto do mesmo lugar (mesmo nome antes do '·', ex.
    // '化觉巷 · viela da Mesquita' para a rua '化觉巷 · Huajuexiang') não é desenhado de novo
    const chave = (s: string) => s.split('·')[0].trim().toLocaleLowerCase()
    const nomesRuas = new Set((m.ruas ?? []).map(r => chave(r.nome)))
    for (const l of m.labels) {
      if (nomesRuas.has(chave(l.text))) continue
      const [x, y] = P(l.at)
      ctx.strokeStyle = 'rgba(251,245,234,.85)'; ctx.strokeText(l.text, x, y)
      ctx.fillStyle = TINTA; ctx.fillText(l.text, x, y)
    }
    ctx.font = `600 ${Math.round(11 * k)}px Georgia, serif`; ctx.textBaseline = 'middle'
    for (const r of m.ruas ?? []) {
      const [x, y] = P(geometriaRua(r).centro), [ax, ay] = P(r.de), [bx, by] = P(r.ate)
      ctx.save(); ctx.translate(x, y); ctx.rotate(anguloLegivel(bx - ax, by - ay))
      ctx.strokeStyle = 'rgba(251,245,234,.85)'; ctx.strokeText(r.nome, 0, 0)
      ctx.fillStyle = TINTA; ctx.fillText(r.nome, 0, 0)
      ctx.restore()
    }
    ctx.textBaseline = 'alphabetic'
  }

  const c = W / 2, borda = W / 2 - 9 * k
  const lugar = (p: Vec) => { const [x, y] = P(p); return mini ? prenderNaBorda(x, y, c, borda) : { x, y, fora: false } }
  const bola = (x: number, y: number, r: number, cor: string, contorno = '#fbf5ea') => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill()
    ctx.lineWidth = 1.6 * k; ctx.strokeStyle = contorno; ctx.stroke()
  }
  // portas de estabelecimentos abertos na rua
  for (const it of m.interiors ?? []) { const q = lugar(it.portal.at); if (!q.fora) bola(q.x, q.y, 3.2 * k, '#b8432f') }
  // pontos de exploração da cidade (estojo do acordeão…)
  for (const sp of g.city.spots ?? []) { const q = lugar(sp.at); if (!q.fora) bola(q.x, q.y, 4.2 * k, '#d98a24') }
  const orderPoints = extra.pontosEncomenda
  for (const pt of orderPoints) { const q = lugar(pt); if (!q.fora) bola(q.x, q.y, 3.4 * k, '#5d478b') }
  for (const pt of extra.pontosDescoberta ?? []) {
    const q = lugar(pt)
    if (q.fora) continue
    const r = 4.8 * k
    ctx.fillStyle = '#1f7a6e'
    ctx.strokeStyle = '#fff8e6'
    ctx.lineWidth = 1.6 * k
    ctx.beginPath()
    ctx.moveTo(q.x, q.y - r)
    ctx.lineTo(q.x + r, q.y)
    ctx.lineTo(q.x, q.y + r)
    ctx.lineTo(q.x - r, q.y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  for (const pt of extra.destinosDescoberta ?? []) {
    const q = lugar(pt)
    ctx.fillStyle = '#1f9d6c'
    ctx.strokeStyle = '#ffd447'
    ctx.lineWidth = 2.2 * k
    ctx.beginPath()
    ctx.arc(q.x, q.y, 5.4 * k, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  const pulso = 1 + 0.18 * Math.sin(s.t * 4)
  const desenharMarca = (mc: Marca) => {
    const q = lugar(mc.at)
    if (q.fora && (mc.tipo === 'morador' || mc.tipo === 'estacao')) return
    const r = (q.fora ? 3.4 : 4.6) * k
    if (mc.tipo === 'estacao') {
      ctx.fillStyle = TINTA; ctx.font = `${Math.round(12 * k)}px system-ui, sans-serif`; ctx.textAlign = 'center'
      ctx.fillText('🚉', q.x, q.y + 4 * k)
    } else if (mc.tipo === 'objetivo' || mc.tipo === 'destaque') {
      ctx.strokeStyle = mc.cor; ctx.lineWidth = (mc.tipo === 'destaque' ? 3 : 2.4) * k
      ctx.beginPath(); ctx.arc(q.x, q.y, (mc.tipo === 'destaque' ? 8.5 : 7) * k * pulso, 0, Math.PI * 2); ctx.stroke()
      if (mc.tipo === 'destaque' && !mini && mc.nome) {
        ctx.font = `600 ${Math.round(11 * k)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3 * k
        ctx.strokeStyle = 'rgba(251,245,234,.9)'; ctx.strokeText(mc.nome, q.x, q.y - 12 * k)
        ctx.fillStyle = TINTA; ctx.fillText(mc.nome, q.x, q.y - 12 * k)
      }
    } else if (mc.tipo === 'novo') {
      bola(q.x, q.y, r * 1.15, '#fbf5ea', TINTA)
      ctx.fillStyle = TINTA; ctx.font = `bold ${Math.round(9 * k)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('?', q.x, q.y + 0.5 * k); ctx.textBaseline = 'alphabetic'
    } else {
      if (mc.tipo === 'aberto') { ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 2.2 * k; ctx.beginPath(); ctx.arc(q.x, q.y, (r + 3 * k) * pulso, 0, Math.PI * 2); ctx.stroke() }
      bola(q.x, q.y, r, mc.cor)
      if (!mini && mc.nome) {
        ctx.font = `600 ${Math.round(11 * k)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3 * k
        ctx.strokeStyle = 'rgba(251,245,234,.9)'; ctx.strokeText(mc.nome, q.x, q.y - 9 * k)
        ctx.fillStyle = TINTA; ctx.fillText(mc.nome, q.x, q.y - 9 * k)
      }
    }
  }
  const ordem: Marca['tipo'][] = ['estacao', 'morador', 'novo', 'aberto', 'objetivo', 'destaque']
  const marcas = marcasDoMapa(g, extra.onde)
  for (const tipo of ordem) for (const mc of marcas) if (mc.tipo === tipo) desenharMarca(mc)
  const dq = destaqueDoMapa(extra, marcas)
  if (dq) {
    const q = lugar(dq.at)
    desenharDestaque(ctx, q.x, q.y, k, s.t, { fora: q.fora, rotulo: dq.rotulo, mini })
  }

  if (extra.bicicleta) {
    const q = lugar(extra.bicicleta)
    ctx.strokeStyle = TINTA; ctx.lineWidth = 1.5 * k; ctx.fillStyle = '#fbf5ea'
    for (const dx of [-3.2, 3.2]) { ctx.beginPath(); ctx.arc(q.x + dx * k, q.y, 2.6 * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
    ctx.beginPath(); ctx.moveTo(q.x - 3.2 * k, q.y); ctx.lineTo(q.x, q.y - 3.6 * k); ctx.lineTo(q.x + 3.2 * k, q.y); ctx.stroke()
  }

  // herói: seta apontando para onde ele olha
  const [hx, hy] = P(s.player)
  const ang = Math.atan2(-extra.rumo.x * t.f.z + extra.rumo.z * t.f.x, extra.rumo.x * t.f.x + extra.rumo.z * t.f.z)
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(Number.isFinite(ang) ? ang : 0)
  ctx.beginPath(); ctx.moveTo(0, -7.5 * k); ctx.lineTo(5 * k, 5.5 * k); ctx.lineTo(0, 2.6 * k); ctx.lineTo(-5 * k, 5.5 * k); ctx.closePath()
  ctx.fillStyle = '#3d6fb0'; ctx.fill(); ctx.lineWidth = 1.8 * k; ctx.strokeStyle = '#ffffff'; ctx.stroke()
  ctx.restore()

  if (mini) {
    // norte na borda (o lado sul da praça fica em +z)
    const n = paraTela({ f: t.f, escala: 1, cx: 0, cy: 0 }, { x: 0, z: -1 })
    const nx = c + n.x * (W / 2 - 11 * k), ny = c + n.y * (W / 2 - 11 * k)
    ctx.fillStyle = 'rgba(251,245,234,.92)'; ctx.beginPath(); ctx.arc(nx, ny, 8 * k, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#b8432f'; ctx.font = `bold ${Math.round(10 * k)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('N', nx, ny + 0.5 * k); ctx.textBaseline = 'alphabetic'
  }
  ctx.restore()
}

type Interior = NonNullable<ReturnType<typeof activeInterior>>

/** Dentro de um estabelecimento: a planta do cômodo inteira, com móveis, porta de saída e quem trabalha ali. */
function desenharInterior(ctx: CanvasRenderingContext2D, g: Game, inside: Interior, t: Transformacao, W: number, k: number) {
  const P = (p: Vec) => { const q = paraTela(t, p); return [q.x, q.y] as const }
  const ret = (x: number, z: number, w: number, d: number) => {
    ctx.beginPath()
    ;[{ x: x - w / 2, z: z - d / 2 }, { x: x + w / 2, z: z - d / 2 }, { x: x + w / 2, z: z + d / 2 }, { x: x - w / 2, z: z + d / 2 }]
      .forEach((c, i) => { const [a, b] = P(c); if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b) })
    ctx.closePath()
  }
  const bola = (p: Vec, r: number, cor: string) => {
    const [x, y] = P(p)
    ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill()
    ctx.lineWidth = 1.6 * k; ctx.strokeStyle = '#fbf5ea'; ctx.stroke()
  }
  ctx.save()
  ctx.clearRect(0, 0, W, W)
  ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); ctx.clip()
  ctx.fillStyle = '#d9c9a8'; ctx.fillRect(0, 0, W, W)
  const b = interiorBounds(inside)
  ctx.fillStyle = inside.theme.floorColor; ctx.strokeStyle = inside.theme.trimColor ?? '#5c4936'; ctx.lineWidth = 3 * k
  ret((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, b.maxZ - b.minZ); ctx.fill(); ctx.stroke()
  for (const fx of inside.fixtures) {
    if (fx.solid === false) continue
    ctx.fillStyle = fx.color ?? inside.theme.woodColor
    ret(fx.x, fx.z, fx.w, fx.d); ctx.fill()
  }
  bola(inside.exit.at, 5.2, '#2f7d49')
  for (const fx of inside.fixtures) if (fx.interaction) bola({ x: fx.x, z: fx.z }, 4, fx.interaction.kind === 'order' ? '#5d478b' : '#d98a24')
  for (const npc of inside.npcs) bola(interiorNpcPosition(npc, g.state.hugWork).pos, 4.6, npc.color || '#7a4e7e')
  bola(g.state.player, 4.6, '#3d6fb0')
  ctx.restore()
}

export function createMinimap(
  canvas: HTMLCanvasElement,
  getGame: () => Game | null,
  forward: () => Vec,
  orderPoints: readonly Vec[] = [],
  extra: (g: Game) => Pick<MapaExtra, 'rumo' | 'bicicleta' | 'onde' | 'pontosDescoberta' | 'destinosDescoberta' | 'destaque'> = () => ({ rumo: forward(), bicicleta: null }),
) {
  const ctx = canvas.getContext('2d')!
  let t: Transformacao = { f: forward(), escala: 1, cx: 0, cy: 0 }
  let espaco: ReturnType<typeof activeInterior> = null

  canvas.addEventListener('pointerdown', e => {
    const g = getGame()
    if (!g || activeInterior(g) !== espaco) return
    e.stopPropagation()
    const r = canvas.getBoundingClientRect()
    const x = (e.clientX - r.left) * (canvas.width / r.width), y = (e.clientY - r.top) * (canvas.height / r.height)
    setNpcFocus(g, null)
    setTarget(g, paraMundo(t, x, y))
  })

  return function draw(g: Game) {
    const W = canvas.width
    espaco = activeInterior(g)
    if (espaco) {
      t = transformacaoInteira(forward(), interiorBounds(espaco), W, W, 0.66)
      desenharInterior(ctx, g, espaco, t, W, W / 120)
      return
    }
    t = transformacaoMini(forward(), g.state.player, W)
    desenhar(ctx, g, t, W, W, { ...extra(g), pontosEncomenda: orderPoints }, { mini: true, k: W / 120 })
  }
}

/** Mapa grande: desenha a cidade inteira no canvas e devolve a conversão de toque para o mundo. */
export function desenharMapaGrande(canvas: HTMLCanvasElement, g: Game, f: Vec, extra: MapaExtra): (clientX: number, clientY: number) => Vec {
  const r = canvas.getBoundingClientRect()
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1)
  const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr))
  if (canvas.width !== W) canvas.width = W
  if (canvas.height !== H) canvas.height = H
  const t = transformacaoInteira(f, g.map.bounds, W, H)
  desenhar(canvas.getContext('2d')!, g, t, W, H, extra, { mini: false, k: dpr })
  return (cx, cy) => paraMundo(t, (cx - r.left) * (W / r.width), (cy - r.top) * (H / r.height))
}
