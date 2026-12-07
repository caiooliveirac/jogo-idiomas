import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildingSolids } from '../core/entrada.ts'
import { escala, wallHeight } from '../core/escala.ts'
import { isBlocked, type Box, type MapData } from '../core/map.ts'
import { ABLAQ_CLARO, ABLAQ_ESCURO, arcoCairo, BRONZE, casaCairo, MADEIRA, MADEIRA_ESCURA, mesquita, TIRAZ } from './egito.ts'
import { montarHorizonte } from './horizonte.ts'

const casa: Box = { x: 0, z: 10, w: 8, d: 8, floors: 3, color: '#d8b98a', kind: 'cairo', entry: 'south', name: 'بيت · casa' }
const templo: Box = { x: 12, z: -2, w: 12, d: 10, h: 8, color: '#e6d3ae', kind: 'mesquita', entry: 'west', name: 'مسجد · mesquita' }
const arco: Box = { x: 0, z: -8, w: 7, d: 1, h: 6.5, color: '#d8b98a', kind: 'arco', name: 'باب · porta' }

function mapa(boxes: Box[]): MapData {
  return {
    estilo: 'egito',
    bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
    ground: '#d9c29a',
    boxes, props: [], water: [], branchOk: [], branchWrong: [],
    anchors: { start: { x: 0, z: 0 }, hug: { x: 0, z: 0 }, lena: { x: 0, z: 0 }, lenaWait: { x: 0, z: 0 }, decoys: [], clumps: [] },
    labels: [],
  }
}

function caixa(o: THREE.Object3D) { return new THREE.Box3().setFromObject(o) }

describe('arquitetura do Cairo (greybox, render/egito.ts)', () => {
  it('casa do Cairo: uma só chamada instanciada, platibanda acima do telhado plano, muxarabi saliente na rua', () => {
    const g = new THREE.Group()
    const mesh = casaCairo(casa, g)
    expect(g.children).toHaveLength(1)
    expect(mesh).toBeInstanceOf(THREE.InstancedMesh)
    expect(mesh.count).toBeGreaterThan(40)
    const bb = caixa(g), topo = wallHeight(casa)
    // platibanda: passa do telhado plano, mas pouco (nada de cumeeira de duas águas)
    expect(bb.max.y).toBeGreaterThan(topo + 0.5)
    expect(bb.max.y).toBeLessThan(topo + 1.2)
    // muxarabi sai da fachada da rua (+z para entrada 'south') e fica acima do térreo
    expect(bb.max.z).toBeGreaterThan(casa.z + casa.d / 2 + 0.4)
    const cor = new THREE.Color(), pos = new THREE.Vector3(), m = new THREE.Matrix4()
    let madeiraNoAlto = 0
    for (let i = 0; i < mesh.count; i++) {
      mesh.getColorAt(i, cor); mesh.getMatrixAt(i, m); pos.setFromMatrixPosition(m)
      if (cor.getHexString() === '6b4a2e' && pos.y > escala.predio.terreo) madeiraNoAlto++
    }
    expect(madeiraNoAlto).toBeGreaterThan(10)
  })

  it('mesquita: cúpula sobre o telhado e minarete esbelto que é o ponto mais alto', () => {
    const g = new THREE.Group()
    mesquita(templo, g)
    const minarete = g.getObjectByName('minarete')!
    expect(minarete).toBeTruthy()
    const bm = caixa(minarete), topo = wallHeight(templo)
    expect(bm.max.y).toBeGreaterThan(topo * 2)
    expect(bm.max.x - bm.min.x).toBeLessThan(3) // esbelto
    // dentro da pegada do prédio
    expect(bm.min.x).toBeGreaterThanOrEqual(templo.x - templo.w / 2 - 0.01)
    expect(bm.max.z).toBeLessThanOrEqual(templo.z + templo.d / 2 + 0.01)
    expect(caixa(g).max.y).toBeCloseTo(bm.max.y, 5)
    let malhas = 0
    g.traverse(o => { if ((o as THREE.Mesh).isMesh) malhas++ })
    expect(malhas).toBeLessThanOrEqual(10)
  })

  it('mesquita: faixas mamelucas (ablaq alternado e tiraz) na fachada da rua, abrindo o vão da porta', () => {
    const g = new THREE.Group()
    const corpo = mesquita({ ...templo, entry: 'south', x: 0, z: 0 }, g) as THREE.InstancedMesh
    const cor = new THREE.Color(), pos = new THREE.Vector3(), m = new THREE.Matrix4()
    const fiadas: { y: number; c: string }[] = []
    let tiraz = 0, naPorta = 0
    for (let i = 0; i < corpo.count; i++) {
      corpo.getColorAt(i, cor); corpo.getMatrixAt(i, m); pos.setFromMatrixPosition(m)
      const hex = '#' + cor.getHexString()
      if (hex === ABLAQ_CLARO || hex === ABLAQ_ESCURO) {
        fiadas.push({ y: pos.y, c: hex })
        expect(pos.z).toBeGreaterThan(templo.d / 2) // na face da rua (+z)
        if (Math.abs(pos.x) < escala.porta.largura / 2 && pos.y < escala.porta.altura) naPorta++
      }
      if (hex === TIRAZ) tiraz++
    }
    expect(fiadas.length).toBeGreaterThan(10)
    expect(naPorta).toBe(0)
    expect(tiraz).toBeGreaterThan(0)
    // fiadas alternam clara/escura de baixo para cima
    const porAltura = [...new Map(fiadas.map(f => [f.y.toFixed(2), f.c])).entries()].sort((a, b) => +a[0] - +b[0]).map(e => e[1])
    for (let i = 1; i < porAltura.length; i++) expect(porAltura[i]).not.toBe(porAltura[i - 1])
  })

  it('marco mameluco pequeno vira sabil-kuttab: sem cúpula nem minarete, grade de bronze e loggia de madeira no alto', () => {
    const sabil: Box = { x: 0, z: 0, w: 6, d: 5, h: 7, color: '#e6d3ae', kind: 'mesquita', entry: 'south', name: 'سبيل · sabil' }
    const g = new THREE.Group()
    const corpo = mesquita(sabil, g) as THREE.InstancedMesh
    expect(g.children).toHaveLength(1)
    expect(corpo.name).toBe('sabil-kuttab')
    expect(g.getObjectByName('minarete')).toBeUndefined()
    const cor = new THREE.Color(), pos = new THREE.Vector3(), m = new THREE.Matrix4()
    let bronze = 0, loggia = 0
    for (let i = 0; i < corpo.count; i++) {
      corpo.getColorAt(i, cor); corpo.getMatrixAt(i, m); pos.setFromMatrixPosition(m)
      if ('#' + cor.getHexString() === BRONZE && pos.y < escala.porta.altura) bronze++
      if ('#' + cor.getHexString() === MADEIRA_ESCURA && pos.y > wallHeight(sabil)) loggia++
    }
    expect(bronze).toBeGreaterThan(6)
    expect(loggia).toBeGreaterThan(3)
    // telhado plano + loggia: nada sobe como cumeeira ou cúpula
    expect(caixa(g).max.y).toBeLessThan(wallHeight(sabil) + 3.5)
  })

  it('arco: pilares desenhados batem com a colisão e o arco pontudo deixa a passagem livre', () => {
    const g = new THREE.Group()
    const pilares = arcoCairo(arco, g)
    const solidos = buildingSolids(arco)
    expect(pilares).toHaveLength(2)
    expect(solidos).toHaveLength(2)
    for (const [i, p] of pilares.entries()) {
      const b = caixa(p), s = solidos[i]
      expect((b.min.x + b.max.x) / 2).toBeCloseTo(s.x, 5)
      expect(b.max.x - b.min.x).toBeCloseTo(s.w, 5)
    }
    const painel = g.getObjectByName('arco-pontudo')!
    const bp = caixa(painel)
    expect(bp.min.y).toBeGreaterThan(escala.porta.altura) // nada cai na cabeça de quem passa
    expect(bp.max.x - bp.min.x).toBeCloseTo(arco.w, 3)
    // o vão sob a ponta do arco é vazio: nenhum vértice do painel no meio abaixo da flecha
    const pos = (painel as THREE.Mesh).geometry.attributes.position
    let noVao = 0
    for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 0.5 && pos.getY(i) < 1) noVao++
    expect(noVao).toBe(0)
  })

  it('colisão: passa-se sob o arco, os pilares bloqueiam; casa do Cairo com entrada jogável', () => {
    const m = mapa([casa, arco])
    expect(isBlocked(m, { x: 0, z: arco.z })).toBe(false)
    expect(isBlocked(m, { x: 3.05, z: arco.z })).toBe(true)
    expect(isBlocked(m, { x: -3.05, z: arco.z })).toBe(true)
    // porta da casa ('south' = lado +z): vestíbulo livre, paredes ao lado e miolo bloqueados
    const fachada = casa.z + casa.d / 2
    expect(isBlocked(m, { x: 0, z: fachada + 0.6 })).toBe(false)
    expect(isBlocked(m, { x: 0, z: fachada - 1 })).toBe(false)
    expect(isBlocked(m, { x: 2.5, z: fachada - 1 })).toBe(true)
    expect(isBlocked(m, { x: 0, z: casa.z })).toBe(true)
  })

  it('casaCairo: muxarabi e fachada seguem b.frente (+x, -x, +z, -z), mesmo quando streetSide apontaria para outro lado', () => {
    // x > 0 e w < d: streetSide diria 'west' (−x); a frente explícita deve vencer em todas as quatro direções
    const base: Box = { x: 10, z: 0, w: 6, d: 9, floors: 2, color: '#d9c29a', kind: 'cairo' }
    const normal = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] } as const
    const madeira = new THREE.Color(MADEIRA).getHexString()
    for (const frente of ['+x', '-x', '+z', '-z'] as const) {
      const b: Box = { ...base, frente }
      const g = new THREE.Group()
      const mesh = casaCairo(b, g)
      const [nx, nz] = normal[frente]
      const fundo = nx ? b.w : b.d
      const face = nx ? b.x + nx * fundo / 2 : b.z + nz * fundo / 2
      const cor = new THREE.Color(), pos = new THREE.Vector3(), m = new THREE.Matrix4()
      let muxarabi = 0
      for (let i = 0; i < mesh.count; i++) {
        mesh.getColorAt(i, cor); mesh.getMatrixAt(i, m); pos.setFromMatrixPosition(m)
        if (cor.getHexString() !== madeira || pos.y <= escala.predio.terreo) continue
        muxarabi++
        // toda treliça de madeira sai da face da frente (nunca da parede traseira)
        const fora = nx ? (pos.x - b.x) * nx : (pos.z - b.z) * nz
        expect(fora, `${frente} peça ${i}`).toBeGreaterThan(fundo / 2 - 0.01)
      }
      expect(muxarabi, frente).toBeGreaterThan(5)
      // a caixa salienta além da face da frente (o muxarabi projeta ~0.6 m)
      const bb = caixa(g)
      const saliencia = nx ? (nx > 0 ? bb.max.x - face : face - bb.min.x) : (nz > 0 ? bb.max.z - face : face - bb.min.z)
      expect(saliencia, frente).toBeGreaterThan(0.4)
    }
  })

  it('horizonte do Cairo sem casario europeu de fundo', () => {
    const rua = new THREE.Group()
    montarHorizonte(mapa([casa, arco]), rua, false)
    expect(rua.getObjectByName('casario-de-fundo')).toBeUndefined()
  })
})
