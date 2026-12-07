// Lotes kyoto-area-6880 (leste e sul) e kyoto-area-11332 (oeste): Kyoto cresce com quarteirões de machiyas do kit,
// sem mexer no traçado antigo nem no lote anterior.
import { describe, expect, it } from 'vitest'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { chayaInterior } from '../content/interiores.ts'
import { kyoto } from '../content/kyoto.ts'
import { casario, casasComuns } from './casario.ts'
import { escala } from './escala.ts'
import { isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import type { Vec } from './types.ts'

const m = kyotoMapa
const ANTIGAS = 6
const LOTE_6880 = 35
const novas = m.boxes.slice(ANTIGAS)
const oeste = m.boxes.slice(ANTIGAS + LOTE_6880)
const LOTE_6880_CAIXAS = [
  [30,-6,6,12,'+x'],
  [44,-18.5,8,11,'-x'],
  [44,-7.5,8,11,'-x'],
  [44,3.5,8,11,'-x'],
  [44,14.5,8,11,'-x'],
  [44,25.5,8,11,'-x'],
  [44,36.5,8,11,'-x'],
  [44,47.5,8,11,'-x'],
  [44,58.5,8,11,'-x'],
  [-24.5,30,11,6,'-z'],
  [-13.5,30,11,6,'-z'],
  [3.5,30,11,6,'-z'],
  [14.5,30,11,6,'-z'],
  [25.5,30,11,6,'-z'],
  [-24.5,36,11,6,'+z'],
  [-13.5,36,11,6,'+z'],
  [3.5,36,11,6,'+z'],
  [14.5,36,11,6,'+z'],
  [25.5,36,11,6,'+z'],
  [-24.5,49,11,6,'-z'],
  [-13.5,49,11,6,'-z'],
  [3.5,49,11,6,'-z'],
  [14.5,49,11,6,'-z'],
  [25.5,49,11,6,'-z'],
  [-24.5,55,11,6,'+z'],
  [-13.5,55,11,6,'+z'],
  [3.5,55,11,6,'+z'],
  [14.5,55,11,6,'+z'],
  [25.5,55,11,6,'+z'],
  [-24.1667,67,11.6667,6,'-z'],
  [-12.5,67,11.6667,6,'-z'],
  [-0.8333,67,11.6667,6,'-z'],
  [10.8333,67,11.6667,6,'-z'],
  [22.5,67,11.6667,6,'-z'],
  [34.1667,67,11.6667,6,'-z'],
]
const R = escala.adulto.raioColisao
const normal = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] } as const

function chega(p: Vec, nome: string) {
  expect(isBlocked(m, p), nome).toBe(false)
  const rota = walkingRoute(m, m.anchors.start, p)
  const fim = rota[rota.length - 1]
  expect(Math.hypot(fim.x - p.x, fim.z - p.z), nome).toBeLessThan(1e-6)
}

/** Distância entre paredes ao cruzar a via em `em`, varrendo no eixo indicado (centro livre + raio do herói). */
function larguraLivre(em: Vec, eixo: 'x' | 'z') {
  let a = 0, b = 0
  const p = (s: number) => eixo === 'x' ? { x: em.x + s, z: em.z } : { x: em.x, z: em.z + s }
  expect(isBlocked(m, em), JSON.stringify(em)).toBe(false)
  while (!isBlocked(m, p(a - 0.05)) && a > -20) a -= 0.05
  while (!isBlocked(m, p(b + 0.05)) && b < 20) b += 0.05
  return b - a + 2 * R
}

describe('Kyoto · rua do templo: área caminhável (lotes 6880 e 11332)', () => {
  it('bateu o lote e parou; os outros eixos ficam como estavam', () => {
    const md = medir(m, kyoto)
    expect(md.area).toBeGreaterThanOrEqual(11332)
    expect(md.area).toBeLessThan(15000)
    expect(m.bounds).toEqual({ minX: -73, maxX: 48, minZ: -24, maxZ: 70 })
    expect(md.marcos).toBe(3)
    expect(md.kit).toBe(6)
    expect(md.ruas).toBe(0)
    expect(md.ambiente).toBe(3)
    expect(md.interiores).toBe(1)
    expect(md.npcs).toBeGreaterThanOrEqual(9)
    expect(md.missoes).toBe(0)
    expect(m.estilo).toBe('japao')
    expect(m.water).toEqual([])
  })

  it('o traçado antigo continua idêntico e na mesma ordem', () => {
    expect(m.boxes[0]).toMatchObject({ x: 0, z: -14, w: 13, d: 13, h: 30, kind: 'templo', modelo: { nome: 'kyoto-yasaka-no-to' } })
    expect(m.boxes[1]).toMatchObject({ x: 0, z: -2, w: 6, d: 0.6, kind: 'torii' })
    expect(m.boxes[2]).toMatchObject({ x: -18, z: 10, w: 10, d: 7, entry: 'north', kind: 'machiya', modelo: { nome: 'kyoto-oficina-haruto' } })
    expect(m.boxes[3]).toMatchObject({ x: 14, z: 12, w: 10, d: 6, entry: 'north', kind: 'machiya', modelo: { nome: 'kyoto-chaya-tanaka' } })
    expect(m.boxes[4]).toMatchObject({ x: 24, z: -6, w: 6, d: 12, kind: 'casa', frente: '-x' })
    expect(m.boxes[5]).toMatchObject({ x: -26, z: -8, w: 6, d: 12, kind: 'casa', frente: '+x' })
    expect(m.props.slice(0, 3)).toEqual([
      { x: -9, z: -5, kind: 'arvore', r: 0.8 },
      { x: 9, z: -5, kind: 'arvore', r: 0.8 },
      { x: -4, z: -6, kind: 'banco' },
    ])
    expect(m.anchors).toEqual({ start: { x: -24, z: 2 }, hug: { x: 14, z: 6 }, lena: { x: 0, z: 4 }, lenaWait: { x: 0, z: 4 }, decoys: [], clumps: [] })
    expect(m.stations).toEqual([{ id: 'kyoto', at: { x: -27, z: 2 }, label: '京都駅' }])
    expect(m.labels.slice(0, 4).map(l => l.text)).toEqual(['お寺 · templo', 'はるとの こうぼう · oficina do Haruto', 'たなかの おちゃや · casa de chá', '京都駅 · estação'])
    expect(m.interiors).toEqual([chayaInterior])
    expect(m.ruas).toBeUndefined()
    expect(m.ambiente?.ceu).toBeTruthy()
    expect(m.ambiente?.luz).toBeTruthy()
    expect(m.ambiente?.chao).toBe('chao_kyoto.jpg')
    expect(m.enfeites).toBeUndefined()
  })

  it('nenhuma caixa invade outra, e tudo cabe nos limites', () => {
    const b = m.bounds
    m.boxes.forEach((p, i) => {
      expect(p.x - p.w / 2, JSON.stringify(p)).toBeGreaterThanOrEqual(b.minX)
      expect(p.x + p.w / 2, JSON.stringify(p)).toBeLessThanOrEqual(b.maxX)
      expect(p.z - p.d / 2, JSON.stringify(p)).toBeGreaterThanOrEqual(b.minZ)
      expect(p.z + p.d / 2, JSON.stringify(p)).toBeLessThanOrEqual(b.maxZ)
      for (const q of m.boxes.slice(i + 1)) {
        const sobrepoe = Math.abs(p.x - q.x) < (p.w + q.w) / 2 - 1e-6 && Math.abs(p.z - q.z) < (p.d + q.d) / 2 - 1e-6
        expect(sobrepoe, `${JSON.stringify(p)} × ${JSON.stringify(q)}`).toBe(false)
      }
    })
    // o lote não traz props novos (nada a bloquear passagem)
    expect(m.props).toHaveLength(3)
  })

  it('quarteirões novos: machiya comum do kit, frente explícita, porta livre ao longo de toda a fachada', () => {
    expect(novas.length).toBeGreaterThan(0)
    for (const b of novas) {
      expect(b).toMatchObject({ kind: 'casa', floors: 2 })
      expect(b.name).toBeUndefined()
      expect(b.modelo).toBeUndefined()
      expect(b.parteDe).toBeUndefined()
      expect(b.kit).toBeUndefined()
      expect(b.frente, JSON.stringify(b)).toBeDefined()
      const [nx, nz] = normal[b.frente!]
      const fachada = nx ? b.d : b.w, fundo = nx ? b.w : b.d
      expect(fachada, JSON.stringify(b)).toBeGreaterThanOrEqual(5.4)
      expect(fundo).toBeGreaterThanOrEqual(6)
      expect(fundo).toBeLessThanOrEqual(8)
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const ao = -fachada / 2 + fachada * t
        const diante = { x: b.x + nx * (fundo / 2 + 1.2) + (nx ? 0 : ao), z: b.z + nz * (fundo / 2 + 1.2) + (nz ? 0 : ao) }
        expect(isBlocked(m, diante), `diante de ${JSON.stringify(b)} t=${t}`).toBe(false)
      }
    }
    const comuns = casasComuns(m)
    expect(comuns).toEqual([m.boxes[4], m.boxes[5], ...novas])
    const vagas = casario(m)
    expect(new Set(vagas.map(v => v.box))).toEqual(new Set(comuns))
    for (const v of vagas) {
      expect(m.kitCasas).toContain(v.modelo)
      expect(v.frente).toBe(v.box.frente)
      expect(v.largura, JSON.stringify(v.box)).toBeGreaterThanOrEqual(5.4)
      expect(v.largura).toBeLessThanOrEqual(6.2)
    }
    // vizinhos numa mesma fileira (mesma caixa ou caixas encostadas com a mesma frente, inclusive na emenda entre
    // lotes) nunca repetem o modelo
    for (const [i, a] of vagas.entries()) for (const b of vagas.slice(i + 1)) {
      if (a.frente !== b.frente) continue
      const alinhadas = a.frente.endsWith('z') ? Math.abs(a.z - b.z) < 1e-6 : Math.abs(a.x - b.x) < 1e-6
      const lado = Math.abs(a.x - b.x) + Math.abs(a.z - b.z)
      if (alinhadas && lado <= (a.largura + b.largura) / 2 + 1e-6) expect(b.modelo, `${a.x},${a.z} | ${b.x},${b.z}`).not.toBe(a.modelo)
    }
  })

  it('o lote 6880 continua idêntico e na mesma ordem; o lote 11332 só vem depois, todo a oeste de x −29', () => {
    const lote6880 = m.boxes.slice(ANTIGAS, ANTIGAS + LOTE_6880)
    const r = (v: number) => Math.round(v * 1e4) / 1e4
    // [x, z, w, d, frente] das 35 caixas do lote 6880, como entraram na main (PR #399)
    expect(lote6880.map(b => [r(b.x), b.z, r(b.w), b.d, b.frente])).toEqual(LOTE_6880_CAIXAS)
    for (const b of lote6880) expect(b).toMatchObject({ kind: 'casa', floors: 2 })
    expect(oeste.length).toBeGreaterThan(0)
    for (const b of oeste) expect(b.x + b.w / 2, JSON.stringify(b)).toBeLessThanOrEqual(-29)
    // estação e ponto de partida continuam livres
    expect(isBlocked(m, m.stations![0].at)).toBe(false)
    expect(isBlocked(m, m.anchors.start)).toBe(false)
  })

  it('costas com costas: a fileira nova cobre o fundo da casa oeste antiga e olha para a rua do meio', () => {
    const casaOeste = m.boxes[5]
    const par = oeste.find(b => Math.abs(b.x + b.w / 2 - (casaOeste.x - casaOeste.w / 2)) < 1e-6 && b.z === casaOeste.z)
    expect(par).toMatchObject({ x: -32, z: -8, w: 6, d: 12, frente: '-x' })
  })

  it('lote 11332: ruas do oeste com 6–9 m entre paredes', () => {
    for (const z of [-20, -8, 10]) {
      const l = larguraLivre({ x: -61.5, z }, 'x')
      expect(l, `西の通り z=${z}`).toBeGreaterThanOrEqual(6)
      expect(l, `西の通り z=${z}`).toBeLessThanOrEqual(9.05)
    }
    for (const z of [30, 50]) {
      const l = larguraLivre({ x: -61.5, z }, 'x')
      expect(l, `西の通り z=${z}`).toBeGreaterThanOrEqual(6)
      expect(l, `西の通り z=${z}`).toBeLessThanOrEqual(9.05)
    }
    const meio = larguraLivre({ x: -38.5, z: -8 }, 'x')
    expect(meio, '中の通り').toBeGreaterThanOrEqual(6)
    expect(meio, '中の通り').toBeLessThanOrEqual(9.05)
    for (const x of [-50, -40, -32]) {
      const s = larguraLivre({ x, z: 42.5 }, 'z')
      expect(s, `南の通り x=${x}`).toBeGreaterThanOrEqual(6)
      expect(s, `南の通り x=${x}`).toBeLessThanOrEqual(9.05)
      const t = larguraLivre({ x, z: 61 }, 'z')
      expect(t, `裏通り x=${x}`).toBeGreaterThanOrEqual(5.9)
      expect(t, `裏通り x=${x}`).toBeLessThanOrEqual(9.05)
    }
    const passagem = larguraLivre({ x: -50, z: 24 }, 'z')
    expect(passagem, 'passagem z 21–27').toBeGreaterThanOrEqual(5.9)
    expect(passagem, 'passagem z 21–27').toBeLessThanOrEqual(9.05)
  })

  it('costas com costas: a fileira nova encosta na casa leste antiga, sem expor o fundo do .glb na rua nova', () => {
    const leste = m.boxes[4]
    const par = novas.find(b => Math.abs(b.x - b.w / 2 - (leste.x + leste.w / 2)) < 1e-6 && b.z === leste.z)
    expect(par).toMatchObject({ x: 30, z: -6, w: 6, d: 12, frente: '+x' })
  })

  it('ruas novas com 6–9 m entre paredes e travessa com ≥ 4,5 m', () => {
    for (const z of [-6, 36, 50]) {
      const l = larguraLivre({ x: 36.5, z }, 'x')
      expect(l, `東の通り z=${z}`).toBeGreaterThanOrEqual(6)
      expect(l, `東の通り z=${z}`).toBeLessThanOrEqual(9.05)
    }
    for (const x of [-20, 3, 25]) {
      const l = larguraLivre({ x, z: 42.5 }, 'z')
      expect(l, `南の通り x=${x}`).toBeGreaterThanOrEqual(6)
      expect(l, `南の通り x=${x}`).toBeLessThanOrEqual(9.05)
      const t = larguraLivre({ x, z: 61 }, 'z')
      expect(t, `裏通り x=${x}`).toBeGreaterThanOrEqual(5.9) // 6 m nominais; a varredura anda de 5 em 5 cm
      expect(t, `裏通り x=${x}`).toBeLessThanOrEqual(9.05)
    }
    for (const z of [33, 52]) expect(larguraLivre({ x: -5, z }, 'x'), `小路 z=${z}`).toBeGreaterThanOrEqual(4.5)
  })

  it('do ponto de partida se chega a pé aos moradores, às portas antigas e a cada rua nova', () => {
    for (const n of kyoto.npcs) chega(n.at, n.id)
    expect(kyoto.npcs.map(n => n.id)).toEqual(expect.arrayContaining(['fumiko', 'haruto', 'kazuo', 'kenji', 'mei', 'sakura', 'sato', 'tanaka', 'yuki']))
    chega({ x: -18, z: 5.6 }, 'porta da oficina do Haruto')
    chega(chayaInterior.portal.returnAt, 'portal da casa de chá da Tanaka')
    // pátio do templo pelo torii
    expect(isBlocked(m, { x: 0, z: -2 })).toBe(false)
    chega({ x: 0, z: -5.5 }, 'pátio do templo')
    const destinos: Record<string, Vec> = {
      '東の通り norte': { x: 36.5, z: -22 },
      '東の通り sul': { x: 35.5, z: 62 },
      'largo sul (diante da 1ª fileira)': { x: 3.5, z: 25.5 },
      '南の通り oeste': { x: -29, z: 42.5 },
      '南の通り leste': { x: 30, z: 42.5 },
      '小路': { x: -5, z: 52 },
      '裏通り oeste': { x: -29, z: 61 },
      '裏通り leste': { x: 38, z: 61 },
      '中の通り': { x: -38.5, z: -8 },
      '西の通り norte': { x: -61.5, z: -22 },
      '西の通り sul': { x: -61.5, z: 62 },
      'passagem z 21–27': { x: -50, z: 24 },
      '南の通り (oeste)': { x: -50, z: 42.5 },
      '裏通り (oeste)': { x: -50, z: 61 },
      'canto noroeste': { x: -63.5, z: -23 },
      'canto sudoeste': { x: -63.5, z: 62.5 },
    }
    for (const [nome, p] of Object.entries(destinos)) chega(p, nome)
  })
})
