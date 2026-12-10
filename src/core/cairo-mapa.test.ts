// Lotes cairo-area-8416 (#479), cairo-area-12832 (#841) e cairo-area-15000 (#896): o Cairo cresce para leste
// (Suq al-Sagha / Khan el-Khalili) e para o norte (al-Gamaliyya / Harat al-Khurunfish / Largo de Bab al-Futuh /
// Suq al-Laymun / Shari' Bab al-Nasr), sem mexer no traçado antigo da Shari' al-Muizz. Geometria, escala humana
// e conectividade, sem navegador.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { cairoInteriors } from '../content/cairo-interiores.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { casario, casasComuns } from './casario.ts'
import { buildingSolids } from './entrada.ts'
import { escala, wallHeight } from './escala.ts'
import { dist, isBlocked, walkingRoute, type Box } from './map.ts'
import { medir } from './metas.ts'
import type { Vec } from './types.ts'

const m = cairoMapa
const ANTIGOS = 15
const FIM_8416 = 72
const FIM_12832 = 113
const loteLeste = m.boxes.slice(ANTIGOS, FIM_8416)
const loteNorte = m.boxes.slice(FIM_8416, FIM_12832)
const loteBabAlNasr = m.boxes.slice(FIM_12832)
const novos = m.boxes.slice(ANTIGOS)
const normal = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] } as const

/** As 15 caixas originais da al-Muizz, como foram entregues na #309 (x, z, w, d, kind, frente). */
const LOTE_309: [number, number, number, number, string, string | null][] = [
  [-8.5, 23, 7, 8, 'cairo', '+x'], [-8.5, 14, 7, 8, 'cairo', '+x'], [-8.5, 4, 7, 8, 'cairo', '+x'],
  [-8.5, -4, 7, 7.5, 'cairo', '+x'], [-14, -20, 18, 22, 'mesquita', null], [-8.5, -36, 7, 8, 'cairo', '+x'],
  [-8.5, -46, 7, 9, 'cairo', '+x'], [8.5, 23, 7, 8, 'cairo', '-x'], [8.5, 13, 7, 9, 'cairo', '-x'],
  [8.5, 3, 7, 9, 'cairo', '-x'], [8.5, -8, 7, 10, 'cairo', '-x'], [8.5, -21, 7, 12, 'cairo', '-x'],
  [8.5, -33, 7, 8, 'cairo', '-x'], [8, -44, 6, 6.5, 'mesquita', null], [0, -52, 10, 0.9, 'arco', null],
]

/** As 57 caixas do lote cairo-area-8416 (#479, índices 15..71), como foram entregues. */
const LOTE_8416: [number, number, number, number, string, string | null][] = [
  [15.25, -33, 6.5, 8, 'cairo', '+x'], [15.25, -25, 6.5, 8, 'cairo', '+x'], [15.25, -17, 6.5, 8, 'cairo', '+x'],
  [15.25, -9, 6.5, 8, 'cairo', '+x'], [15.25, -1, 6.5, 8, 'cairo', '+x'], [15.25, 7, 6.5, 8, 'cairo', '+x'],
  [15.25, 15, 6.5, 8, 'cairo', '+x'], [15.25, 23, 6.5, 8, 'cairo', '+x'], [28.75, -33.5, 6.5, 7, 'cairo', '-x'],
  [28.75, -26.5, 6.5, 7, 'cairo', '-x'], [28.75, -19.5, 6.5, 7, 'cairo', '-x'], [28.75, -7, 6.5, 6, 'cairo', '-x'],
  [28.75, -1, 6.5, 6, 'cairo', '-x'], [28.75, 5, 6.5, 6, 'cairo', '-x'], [28.75, 17.25, 6.5, 6.5, 'cairo', '-x'],
  [28.75, 23.75, 6.5, 6.5, 'cairo', '-x'], [35.25, -33.5, 6.5, 7, 'cairo', '+x'], [35.25, -26.5, 6.5, 7, 'cairo', '+x'],
  [35.25, -19.5, 6.5, 7, 'cairo', '+x'], [35.25, -7, 6.5, 6, 'cairo', '+x'], [35.25, -1, 6.5, 6, 'cairo', '+x'],
  [35.25, 5, 6.5, 6, 'cairo', '+x'], [35.25, 17.25, 6.5, 6.5, 'cairo', '+x'], [35.25, 23.75, 6.5, 6.5, 'cairo', '+x'],
  [48.75, -33.5, 6.5, 7, 'cairo', '-x'], [48.75, -26.5, 6.5, 7, 'cairo', '-x'], [48.75, -19.5, 6.5, 7, 'cairo', '-x'],
  [48.75, -7, 6.5, 6, 'cairo', '-x'], [48.75, -1, 6.5, 6, 'cairo', '-x'], [48.75, 5, 6.5, 6, 'cairo', '-x'],
  [48.75, 17.25, 6.5, 6.5, 'cairo', '-x'], [48.75, 23.75, 6.5, 6.5, 'cairo', '-x'], [55.25, -33.5, 6.5, 7, 'cairo', '+x'],
  [55.25, -26.5, 6.5, 7, 'cairo', '+x'], [55.25, -19.5, 6.5, 7, 'cairo', '+x'], [55.25, -7, 6.5, 6, 'cairo', '+x'],
  [55.25, -1, 6.5, 6, 'cairo', '+x'], [55.25, 5, 6.5, 6, 'cairo', '+x'], [55.25, 17.25, 6.5, 6.5, 'cairo', '+x'],
  [55.25, 23.75, 6.5, 6.5, 'cairo', '+x'], [68.75, -33, 6.5, 8, 'cairo', '-x'], [68.75, -25, 6.5, 8, 'cairo', '-x'],
  [68.75, -17, 6.5, 8, 'cairo', '-x'], [68.75, -9, 6.5, 8, 'cairo', '-x'], [68.75, -1, 6.5, 8, 'cairo', '-x'],
  [68.75, 7, 6.5, 8, 'cairo', '-x'], [68.75, 15, 6.5, 8, 'cairo', '-x'], [68.75, 23, 6.5, 8, 'cairo', '-x'],
  [22.321, -56, 7.643, 8, 'cairo', '+z'], [29.964, -56, 7.643, 8, 'cairo', '+z'], [37.607, -56, 7.643, 8, 'cairo', '+z'],
  [45.25, -56, 7.643, 8, 'cairo', '+z'], [52.893, -56, 7.643, 8, 'cairo', '+z'], [60.536, -56, 7.643, 8, 'cairo', '+z'],
  [68.179, -56, 7.643, 8, 'cairo', '+z'], [22, 29.5, 7, 0.9, 'arco', null], [42, 29.5, 7, 0.9, 'arco', null],
]

/** As 41 caixas do lote cairo-area-12832 (#841, índices 72..112), como foram entregues. */
const LOTE_12832: [number, number, number, number, string, string | null][] = [
  [22.321, -63.5, 7.643, 7, 'cairo', '-z'], [29.964, -63.5, 7.643, 7, 'cairo', '-z'], [37.607, -63.5, 7.643, 7, 'cairo', '-z'],
  [45.25, -63.5, 7.643, 7, 'cairo', '-z'], [52.893, -63.5, 7.643, 7, 'cairo', '-z'], [60.536, -63.5, 7.643, 7, 'cairo', '-z'],
  [68.179, -63.5, 7.643, 7, 'cairo', '-z'], [-8, -63.5, 6, 7, 'cairo', '+x'], [-14, -63.5, 6, 7, 'cairo', '-x'],
  [-8, -84.5, 6, 7, 'cairo', '+x'], [-8, -77.5, 6, 7, 'cairo', '+x'], [-14, -84.5, 6, 7, 'cairo', '-x'],
  [-14, -77.5, 6, 7, 'cairo', '-x'], [8.375, -84.5, 6.75, 7, 'cairo', '-x'], [8.375, -77.5, 6.75, 7, 'cairo', '-x'],
  [15.125, -84.5, 6.75, 7, 'cairo', '+x'], [15.125, -77.5, 6.75, 7, 'cairo', '+x'], [28.75, -84.5, 6.5, 7, 'cairo', '-x'],
  [28.75, -77.5, 6.5, 7, 'cairo', '-x'], [35.25, -84.5, 6.5, 7, 'cairo', '+x'], [35.25, -77.5, 6.5, 7, 'cairo', '+x'],
  [48.75, -84.5, 6.5, 7, 'cairo', '-x'], [48.75, -77.5, 6.5, 7, 'cairo', '-x'], [55.25, -84.5, 6.5, 7, 'cairo', '+x'],
  [55.25, -77.5, 6.5, 7, 'cairo', '+x'], [68.75, -84.5, 6.5, 7, 'cairo', '-x'], [68.75, -77.5, 6.5, 7, 'cairo', '-x'],
  [-20.75, -100.5, 6.5, 7, 'cairo', '+z'], [-14.25, -100.5, 6.5, 7, 'cairo', '+z'], [-8, -100.5, 6, 7, 'cairo', '+x'],
  [8.375, -100.5, 6.75, 7, 'cairo', '-x'], [15.516, -100.5, 7.531, 7, 'cairo', '+z'], [23.047, -100.5, 7.531, 7, 'cairo', '+z'],
  [30.578, -100.5, 7.531, 7, 'cairo', '+z'], [38.109, -100.5, 7.531, 7, 'cairo', '+z'], [45.641, -100.5, 7.531, 7, 'cairo', '+z'],
  [53.172, -100.5, 7.531, 7, 'cairo', '+z'], [60.703, -100.5, 7.531, 7, 'cairo', '+z'], [68.234, -100.5, 7.531, 7, 'cairo', '+z'],
  [0, -95.5, 10, 0.9, 'arco', null], [22, -90, 7, 0.9, 'arco', null],
]

describe("Cairo · Shari' al-Muizz: área caminhável (meta final 15000)", () => {
  it('bateu a meta final de 15000 m² e parou; os outros eixos ficam como estavam', () => {
    const md = medir(m, cairo, Object.keys(FICHAS.cairo ?? {}).length)
    expect(md.area).toBeGreaterThanOrEqual(15000)
    expect(md.area).toBeLessThan(15600)
    expect(m.bounds).toEqual({ minX: -24, maxX: 72, minZ: -126, maxZ: 32 })
    // base atual da main: céu, luz e chão próprios do Cairo (#493, ambiente = 3); este lote não toca ambiente
    expect(md.ambiente).toBe(3)
    expect(md.ruas).toBeGreaterThanOrEqual(1) // #575: شارع المعز · Shari' al-Muizz (lotes seguintes sobem mais)
    // arte do motor visual do Cairo (#412 / #780): kit de 6 casas egípcias enche 130 fachadas comuns (106 antigas + 24 novas)
    expect(md.fachadas).toBe(casario(m).length)
    expect(md.fachadas).toBe(130)
    expect(md.kit).toBe(6)
    expect(md.marcos).toBe(3)
    expect(md.enfeites).toBe(0)
    expect(md.interiores).toBe(1)
    // 10 moradores com corpo (#628), 10/10 fichas autorais de conversa livre (#868) e missões ≥ 2 (#934)
    expect(md.npcs).toBe(10)
    expect(md.conversa).toBe(10)
    expect(md.missoes).toBeGreaterThanOrEqual(2)
    expect(m.estilo).toBe('egito')
    expect(m.kitCasas).toEqual(['cairo-casa1', 'cairo-casa2', 'cairo-casa3', 'cairo-casa4', 'cairo-casa5', 'cairo-casa6'])
    expect(m.water).toBeUndefined()
    expect(m.multidao).toBe(multidaoCairo)
  })

  it('os lotes anteriores (#309, #479 e #841) continuam idênticos e o lote 15000 só vem depois de z −104', () => {
    const r = (n: number) => Math.round(n * 1000) / 1000
    const linha = (b: Box) => [r(b.x), r(b.z), r(b.w), r(b.d), b.kind, b.frente ?? null]
    expect(m.boxes.slice(0, ANTIGOS).map(linha)).toEqual(LOTE_309)
    expect(loteLeste.map(linha)).toEqual(LOTE_8416)
    expect(loteNorte.map(linha)).toEqual(LOTE_12832)
    expect(loteBabAlNasr.length).toBeGreaterThan(0)
    // todo o lote 12832 fica ao norte de z −60 e todo o lote 15000 fica ao norte da antiga borda z −104
    for (const b of loteNorte) expect(b.z + b.d / 2, JSON.stringify(b)).toBeLessThanOrEqual(-60)
    for (const b of loteBabAlNasr) expect(b.z + b.d / 2, JSON.stringify(b)).toBeLessThanOrEqual(-104)
    expect(m.street).toEqual({ x: 0, z: -14, w: 10, d: 88 })
    expect(m.anchors).toEqual({ start: { x: 0, z: 24 }, lookAt: { x: -3.4, z: 7.4 } })
    expect(m.stations).toEqual([{ id: 'cairo', at: { x: 0, z: 28 }, label: 'محطة مصر' }])
    expect(m.interiors).toBe(cairoInteriors)
    expect(m.props.slice(0, 10)).toEqual([
      { x: -4.3, z: 10.5, kind: 'banco' },
      { x: 4.3, z: -2, kind: 'banco' },
      { x: 28, z: -44.5, kind: 'banco' },
      { x: 40, z: -44.5, kind: 'arvore', r: 0.6 },
      { x: 52, z: -44.5, kind: 'banco' },
      { x: 64, z: -44.5, kind: 'arvore', r: 0.6 },
      { x: -11, z: -92.5, kind: 'banco' },
      { x: 12, z: -92.5, kind: 'arvore', r: 0.6 },
      { x: 32, z: -92.5, kind: 'banco' },
      { x: 52, z: -92.5, kind: 'arvore', r: 0.6 },
    ])
    expect(m.labels.slice(0, 13).map(l => l.text)).toEqual([
      "شارع المعز · Shari' al-Muizz", 'قهوة · ahwa do ʿAmm Sayyid', 'مجموعة قلاوون · Complexo de Qalawun',
      'سبيل كتخدا · Sabil-Kuttab de Katkhuda', 'محطة مصر · estação',
      'سوق الصاغة · Suq al-Sagha', 'حارة الدرب الأصفر · Harat al-Darb al-Asfar',
      'خان الخليلي · Khan el-Khalili', 'ساحة الخان · Largo do Khan',
      'حارة الخرنفش · Harat al-Khurunfish', 'حارة الجمالية · Harat al-Gamaliyya',
      'سوق النحاسين · Suq al-Nahhasin', 'ساحة باب الفتوح · Largo de Bab al-Futuh',
    ])
    // a multidão antiga segue em pontos caminháveis e alcançáveis da estação
    for (const p of multidaoCairo.pontos) {
      expect(isBlocked(m, p.at), p.id).toBe(false)
      const rota = walkingRoute(m, m.anchors.start, p.at)
      expect(dist(rota[rota.length - 1], p.at), p.id).toBeLessThan(0.25)
    }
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
    for (const p of m.props) {
      expect(p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ, JSON.stringify(p)).toBe(true)
      for (const npc of cairo.npcs) expect(dist(p, npc.at), `${JSON.stringify(p)} × ${npc.id}`).toBeGreaterThan(3)
    }
  })

  it('costas com costas atrás da fileira leste antiga, do fecho do Khan e do fecho de Bab al-Futuh; Katkhuda fica solto', () => {
    const antigasLeste = m.boxes.slice(0, ANTIGOS).filter(b => b.kind === 'cairo' && b.x - b.w / 2 === 5)
    expect(antigasLeste.length).toBe(6)
    for (const a of antigasLeste) {
      const fundo = a.x + a.w / 2 // = 12
      for (const t of [0.1, 0.5, 0.9]) {
        const z = a.z - a.d / 2 + a.d * t
        const atras = loteLeste.find(b => b.kind === 'cairo' && Math.abs(b.x - b.w / 2 - fundo) < 1e-6 && Math.abs(z - b.z) < b.d / 2 + 1e-6)
        expect(atras, `atrás de ${JSON.stringify(a)} z=${z}`).toBeDefined()
        expect(atras!.frente).toBe('+x') // a casa nova olha para o outro lado (Suq al-Sagha)
      }
    }
    // fecho norte do Largo do Khan (z −60, x 18.5..72): fileira costas-com-costas em loteNorte com frente '-z'
    const fechoKhan = loteLeste.filter(b => b.kind === 'cairo' && Math.abs(b.z - b.d / 2 + 60) < 1e-6)
    expect(fechoKhan.length).toBe(7)
    for (const a of fechoKhan) {
      for (const t of [0.1, 0.5, 0.9]) {
        const x = a.x - a.w / 2 + a.w * t
        const atras = loteNorte.find(b => b.kind === 'cairo' && Math.abs(b.z + b.d / 2 + 60) < 1e-6 && Math.abs(x - b.x) < b.w / 2 + 1e-6)
        expect(atras, `atrás do fecho do Khan ${JSON.stringify(a)} x=${x}`).toBeDefined()
        expect(atras!.frente).toBe('-z')
      }
    }
    // fecho norte do Largo de Bab al-Futuh (z −104, frentes '+z' em x −24..−11 e 11.75..72): fileira costas-com-costas em loteBabAlNasr com frente '-z'
    const fechoFutuh = loteNorte.filter(b => b.kind === 'cairo' && b.frente === '+z' && Math.abs(b.z - b.d / 2 + 104) < 1e-6)
    expect(fechoFutuh.length).toBe(10)
    for (const a of fechoFutuh) {
      for (const t of [0.1, 0.5, 0.9]) {
        const x = a.x - a.w / 2 + a.w * t
        const atras = loteBabAlNasr.find(b => b.kind === 'cairo' && Math.abs(b.z + b.d / 2 + 104) < 1e-6 && Math.abs(x - b.x) < b.w / 2 + 1e-6)
        expect(atras, `atrás do fecho de Bab al-Futuh ${JSON.stringify(a)} x=${x}`).toBeDefined()
        expect(atras!.frente).toBe('-z')
      }
    }
    // o sabil-kuttab de Katkhuda não ganha nada colado: continua solto no norte
    const katkhuda = m.boxes[13]
    for (const b of novos) {
      const toca = Math.abs(b.x - katkhuda.x) < (b.w + katkhuda.w) / 2 + 0.5 && Math.abs(b.z - katkhuda.z) < (b.d + katkhuda.d) / 2 + 0.5
      expect(toca, JSON.stringify(b)).toBe(false)
    }
  })

  it('toda casa nova é cairo, com frente explícita e chão caminhável diante de toda a fachada', () => {
    const casas = novos.filter(b => b.kind === 'cairo')
    expect(casas.length).toBeGreaterThan(40)
    for (const b of casas) {
      expect(b.frente, JSON.stringify(b)).toBeDefined()
      expect(b.name).toBeUndefined()
      expect(b.modelo).toBeUndefined()
      expect(b.roof).toBeUndefined()
      expect([2, 3]).toContain(b.floors)
      const [nx, nz] = normal[b.frente!]
      const fundo = nx ? b.w : b.d, fachada = nx ? b.d : b.w
      expect(fachada, JSON.stringify(b)).toBeGreaterThanOrEqual(5.5)
      expect(fachada, JSON.stringify(b)).toBeLessThanOrEqual(8.01)
      expect(fundo, JSON.stringify(b)).toBeGreaterThanOrEqual(6)
      expect(fundo, JSON.stringify(b)).toBeLessThanOrEqual(8.01)
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const s = -fachada / 2 + fachada * t
        const p = { x: b.x + nx * (fundo / 2 + 1.2) + (nx ? 0 : s), z: b.z + nz * (fundo / 2 + 1.2) + (nz ? 0 : s) }
        expect(isBlocked(m, p), `diante de ${JSON.stringify(b)} t=${t}`).toBe(false)
      }
    }
  })

  it('escala humana: parede de 2–3 pavimentos contra o herói de 1,74 m', () => {
    for (const b of novos.filter(b => b.kind === 'cairo')) {
      const altura = wallHeight(b)
      expect(altura, JSON.stringify(b)).toBeGreaterThanOrEqual(6)
      expect(altura, JSON.stringify(b)).toBeLessThanOrEqual(9.6)
      const razao = altura / escala.adulto.altura
      expect(razao, JSON.stringify(b)).toBeGreaterThanOrEqual(3.4)
      expect(razao, JSON.stringify(b)).toBeLessThanOrEqual(5.6)
    }
  })

  /** Largura livre (contra colisão) ao cruzar a via no ponto `em`, varrendo no eixo indicado. */
  function larguraLivre(em: Vec, eixo: 'x' | 'z') {
    let a = 0, b = 0
    const p = (s: number) => eixo === 'x' ? { x: em.x + s, z: em.z } : { x: em.x, z: em.z + s }
    expect(isBlocked(m, em), JSON.stringify(em)).toBe(false)
    while (!isBlocked(m, p(a - 0.05)) && a > -30) a -= 0.05
    while (!isBlocked(m, p(b + 0.05)) && b < 30) b += 0.05
    return b - a + 2 * escala.adulto.raioColisao
  }

  it('ruas N-S com 6–8,5 m entre paredes, travessas L-O com ≥ 4,5 m e largos amplos (leste e norte)', () => {
    for (const z of [-30, -20, 0, 5, 20]) {
      for (const [nome, x] of [['Suq al-Sagha', 22], ['Darb al-Asfar', 42], ['Khan el-Khalili', 62]] as [string, number][]) {
        const l = larguraLivre({ x, z }, 'x')
        expect(l, `${nome} z=${z}`).toBeGreaterThanOrEqual(6)
        expect(l, `${nome} z=${z}`).toBeLessThanOrEqual(8.55)
      }
    }
    for (const x of [30, 50]) {
      expect(larguraLivre({ x, z: -13 }, 'z'), `travessa norte x=${x}`).toBeGreaterThanOrEqual(4.5)
      expect(larguraLivre({ x, z: 11 }, 'z'), `travessa sul x=${x}`).toBeGreaterThanOrEqual(4.5)
    }
    // faixa sul (z 27–32): medida sobre as fileiras (x de prédio), não sobre a boca das ruas
    for (const x of [10, 15, 30, 50, 68]) {
      const l = larguraLivre({ x, z: 29.5 }, 'z')
      expect(l, `faixa sul x=${x}`).toBeGreaterThanOrEqual(4.5)
      expect(l, `faixa sul x=${x}`).toBeLessThanOrEqual(5.55)
    }
    // largo do Khan: fundo entre o fecho norte (z −52) e a testa das fileiras (z −37)
    for (const x of [30, 50, 68]) expect(larguraLivre({ x, z: -44.5 }, 'z'), `largo do Khan x=${x}`).toBeGreaterThanOrEqual(9.5)
    // lote norte: ruas N-S de al-Gamaliyya / Suq al-Nahhasin e Harat al-Khurunfish (7 m)
    for (const z of [-85, -77]) {
      for (const [nome, x] of [
        ['Harat al-Khurunfish', -20.5], ['Suq al-Nahhasin', 22], ['al-Gamaliyya N-S', 42], ['Khan norte', 62],
      ] as [string, number][]) {
        const l = larguraLivre({ x, z }, 'x')
        expect(l, `${nome} z=${z}`).toBeGreaterThanOrEqual(6)
        expect(l, `${nome} z=${z}`).toBeLessThanOrEqual(8.55)
      }
    }
    // Harat al-Gamaliyya (via L-O, z −74…−67): 7 m livres medidos sobre as fileiras (x de prédio)
    for (const x of [-12, 32, 52, 68]) {
      const l = larguraLivre({ x, z: -70.5 }, 'z')
      expect(l, `Harat al-Gamaliyya x=${x}`).toBeGreaterThanOrEqual(6)
      expect(l, `Harat al-Gamaliyya x=${x}`).toBeLessThanOrEqual(8.55)
    }
    // Largo de Bab al-Futuh (z −97…−88): 9 m livres entre o miolo norte e o fecho norte (sobre x de prédio sem prop)
    for (const x of [-15, 15, 35, 55, 68]) {
      const l = larguraLivre({ x, z: -92.5 }, 'z')
      expect(l, `Largo Bab al-Futuh x=${x}`).toBeGreaterThanOrEqual(8.5)
      expect(l, `Largo Bab al-Futuh x=${x}`).toBeLessThanOrEqual(9.55)
    }
    // lote 15000: Suq al-Laymun (oeste) e Shari' Bab al-Nasr (leste), via L-O de 8 m livres (z −119…−111)
    for (const x of [-22, -14, 18, 32, 48, 64]) {
      const l = larguraLivre({ x, z: -115 }, 'z')
      expect(l, `Suq al-Laymun / Bab al-Nasr x=${x}`).toBeGreaterThanOrEqual(7.5)
      expect(l, `Suq al-Laymun / Bab al-Nasr x=${x}`).toBeLessThanOrEqual(8.55)
    }
  })

  it('passa-se por baixo de cada arco novo com folga (2 no leste + 2 no norte + 2 em Bab al-Nasr; só pilares colidem)', () => {
    const arcosLeste = loteLeste.filter(b => b.kind === 'arco')
    const arcosNorte = loteNorte.filter(b => b.kind === 'arco')
    const arcosBabAlNasr = loteBabAlNasr.filter(b => b.kind === 'arco')
    expect(arcosLeste.length).toBe(2)
    expect(arcosNorte.length).toBe(2)
    expect(arcosBabAlNasr.length).toBe(2)
    for (const a of [...arcosLeste, ...arcosNorte, ...arcosBabAlNasr]) {
      expect(a.modelo).toBeUndefined()
      expect(a.name).toBeUndefined()
      const pilares = buildingSolids(a)
      expect(pilares).toHaveLength(2)
      expect(isBlocked(m, { x: a.x, z: a.z })).toBe(false)
      expect(larguraLivre({ x: a.x, z: a.z }, a.w >= a.d ? 'x' : 'z')).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('do ponto de partida se chega a pé a cada rua, travessa, largo novo e ponto antigo', () => {
    const destinos: Record<string, Vec> = {
      'Suq al-Sagha sul': { x: 22, z: 20 },
      'Suq al-Sagha norte': { x: 22, z: -30 },
      'Darb al-Asfar': { x: 42, z: 0 },
      'Khan el-Khalili': { x: 62, z: 0 },
      'travessa norte': { x: 30, z: -13 },
      'travessa sul': { x: 50, z: 11 },
      'largo do Khan': { x: 45, z: -44.5 },
      'faixa sul leste': { x: 60, z: 29.5 },
      'passagem norte atrás de Katkhuda': { x: 15, z: -50 },
      'borda leste': { x: 64, z: -30 },
      'arco da al-Muizz': { x: 0, z: -54 },
      'Qalawun': { x: -4.4, z: -20 },
      'ahwa': { x: -4.4, z: 4 },
      'Katkhuda': { x: 4.4, z: -44 },
      'estação': { x: 0, z: 28 },
      // lote norte (12832)
      'al-Muizz norte (miolo)': { x: 0, z: -81 },
      'além do arco Bab al-Futuh': { x: 0, z: -102 },
      'Harat al-Khurunfish sul': { x: -20.5, z: -63.5 },
      'Harat al-Khurunfish norte': { x: -20.5, z: -81 },
      'Harat al-Gamaliyya oeste': { x: -12, z: -70.5 },
      'Harat al-Gamaliyya centro': { x: 32, z: -70.5 },
      'Harat al-Gamaliyya leste': { x: 64, z: -70.5 },
      'Suq al-Nahhasin': { x: 22, z: -81 },
      'al-Gamaliyya N-S': { x: 42, z: -81 },
      'Khan norte': { x: 62, z: -81 },
      'Largo de Bab al-Futuh oeste': { x: -20.5, z: -92.5 },
      'Largo de Bab al-Futuh centro': { x: 42, z: -92.5 },
      'Largo de Bab al-Futuh leste': { x: 64, z: -92.5 },
      'passagem Largo do Khan → Harat al-Gamaliyya': { x: 12, z: -63.5 },
      // lote extremo norte (15000)
      'al-Muizz cruzamento Bab al-Nasr': { x: 0, z: -115 },
      'al-Muizz extremo norte': { x: 0, z: -124 },
      'arco Suq al-Laymun': { x: -8, z: -115 },
      'Suq al-Laymun oeste': { x: -22, z: -115 },
      'Suq al-Laymun centro': { x: -14, z: -115 },
      "arco Shari' Bab al-Nasr": { x: 8.375, z: -115 },
      "Shari' Bab al-Nasr oeste": { x: 18, z: -115 },
      "Shari' Bab al-Nasr centro": { x: 48, z: -115 },
      "Shari' Bab al-Nasr leste": { x: 66, z: -115 },
    }
    for (const [nome, p] of Object.entries(destinos)) {
      expect(isBlocked(m, p), nome).toBe(false)
      const rota = walkingRoute(m, m.anchors.start, p)
      expect(dist(rota[rota.length - 1], p), nome).toBeLessThan(1e-6)
    }
  })

  it('o eixo da al-Muizz segue desimpedido de ponta a ponta (inclusive sob o arco)', () => {
    for (let z = m.bounds.maxZ - 1; z >= m.bounds.minZ + 1; z -= 0.25) expect(isBlocked(m, { x: 0, z }), `z=${z}`).toBe(false)
  })

  it('rótulos novos bilíngues em pontos caminháveis', () => {
    for (const l of m.labels.slice(5)) {
      expect(l.text, l.text).toMatch(/[؀-ۿ].* · .*[A-Za-z]/)
      expect(isBlocked(m, l.at), l.text).toBe(false)
    }
  })

  it('casario: sem kit retorna vazio; com o kit do Cairo o mapa real produz 130 vagas válidas (106 antigas + 24 novas)', () => {
    expect(casario({ ...m, kitCasas: undefined })).toEqual([])
    const comuns = casasComuns(m)
    for (const b of novos.filter(b => b.kind === 'cairo')) expect(comuns, JSON.stringify(b)).toContain(b)
    const vagas = casario(m)
    expect(vagas).toHaveLength(130)
    const novasComuns = new Set(novos.filter(b => b.kind === 'cairo'))
    expect(loteNorte.filter(b => b.kind === 'cairo')).toHaveLength(39)
    expect(loteBabAlNasr.filter(b => b.kind === 'cairo')).toHaveLength(24)
    for (const v of vagas.filter(v => novasComuns.has(v.box))) {
      expect(v.frente).toBe(v.box.frente)
      expect(v.modelo.startsWith('cairo-casa')).toBe(true)
      expect(v.largura).toBeGreaterThanOrEqual(5.5)
      expect(v.largura).toBeLessThanOrEqual(8.01)
    }
    // cada casa nova comum recebe pelo menos uma vaga que cobre a fachada inteira
    for (const b of novasComuns) {
      const minhas = vagas.filter(v => v.box === b)
      expect(minhas.length, JSON.stringify(b)).toBeGreaterThan(0)
      const ao = b.frente === '+z' || b.frente === '-z' ? b.w : b.d
      expect(minhas.reduce((s, v) => s + v.largura, 0)).toBeCloseTo(ao, 6)
    }
  })

  it('os 13 .glb do Cairo existem, têm cabeçalho GLB válido e sha256 registrado em CREDITOS.md (Motor visual)', () => {
    const marcos = m.boxes.filter(b => b.modelo).map(b => `${b.modelo!.nome}.glb`)
    const kit = (m.kitCasas ?? []).map(k => `${k}.glb`)
    const moveisAhwa = cairoInteriors.flatMap(i => i.fixtures.filter(f => f.modelo).map(f => `${f.modelo!}.glb`))
    const todos = [...marcos, ...kit, ...moveisAhwa, 'interior/ahwa_bandeja.glb']
    expect(marcos).toHaveLength(3)
    expect(kit).toHaveLength(6)
    expect(moveisAhwa).toHaveLength(3)
    expect(new Set(todos).size).toBe(13)

    const creditos = readFileSync(new URL('../../public/modelos/CREDITOS.md', import.meta.url), 'utf8')
    const secaoEstacoes = creditos.indexOf('## Estações de trem')
    expect(secaoEstacoes).toBeGreaterThan(0)
    const tabelaMotorVisual = creditos.slice(0, secaoEstacoes)

    for (const rel of todos) {
      const buf = readFileSync(new URL(`../../public/modelos/${rel}`, import.meta.url))
      expect(buf.length, rel).toBeGreaterThan(12)
      expect(buf.toString('ascii', 0, 4), `${rel} magic glTF`).toBe('glTF')
      expect(buf.readUInt32LE(4), `${rel} versão GLB`).toBe(2)
      expect(buf.readUInt32LE(8), `${rel} tamanho no cabeçalho`).toBe(buf.length)
      const sha = createHash('sha256').update(buf).digest('hex')
      const linha = tabelaMotorVisual.split('\n').find(l => l.startsWith(`| ${rel} |`))
      expect(linha, `${rel} na tabela de Motor visual de CREDITOS.md`).toBeDefined()
      expect(linha, `${rel} sha256 em CREDITOS.md`).toContain(sha)
    }
  })
})
