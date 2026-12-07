import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { xianMapa } from '../content/xian-mapa.ts'
import { buildingSolids } from '../core/entrada.ts'
import { isBlocked, type Box } from '../core/map.ts'
import { lojaXian, paifang, quiosque, telhadoChines, torreTambor } from './china.ts'
import { montarHorizonte } from './horizonte.ts'

describe('arquitetura chinesa de Xi\'an (greybox)', () => {
  it('constroi telhado chinês, Torre do Tambor, paifang, casa-loja e quiosque com geometria válida', () => {
    const telhado = telhadoChines(10, 6, 2.2)
    const tbTelhado = new THREE.Box3().setFromObject(telhado)
    expect(tbTelhado.max.x - tbTelhado.min.x).toBeGreaterThan(10)
    expect(tbTelhado.max.y).toBeGreaterThan(2.2)

    const boxTorre = xianMapa.boxes.find(b => b.kind === 'torre-tambor')!
    const gTorre = new THREE.Group()
    torreTambor(boxTorre, gTorre)
    const bbTorre = new THREE.Box3().setFromObject(gTorre)
    expect(gTorre.children.length).toBeGreaterThanOrEqual(4) // instâncias + 2 telhados + lanternas
    expect(bbTorre.max.y).toBeGreaterThan(12) // base de tijolo + pavilhão duplo + 2 telhados

    const boxPaifang = xianMapa.boxes.find(b => b.kind === 'paifang')!
    const gPaifang = new THREE.Group()
    paifang(boxPaifang, gPaifang)
    const bbPaifang = new THREE.Box3().setFromObject(gPaifang)
    expect(gPaifang.children.length).toBeGreaterThanOrEqual(8)
    expect(bbPaifang.max.y).toBeGreaterThan(6)

    const boxLoja = xianMapa.boxes.find(b => b.kind === 'loja-xian')!
    const gLoja = new THREE.Group()
    lojaXian(boxLoja, gLoja)
    expect(gLoja.children.length).toBeGreaterThanOrEqual(3) // fachada instanciada + 2 lanternas

    const boxQuiosque = xianMapa.boxes.find(b => b.kind === 'quiosque')!
    const gQuiosque = new THREE.Group()
    quiosque(boxQuiosque, gQuiosque)
    const bbQuiosque = new THREE.Box3().setFromObject(gQuiosque)
    expect(gQuiosque.children.length).toBeGreaterThanOrEqual(4)
    expect(bbQuiosque.max.y).toBeGreaterThan(boxQuiosque.h!)
  })

  it('paifang bloqueia apenas os dois pilares laterais e libera passagem pelo vão central', () => {
    const arco = xianMapa.boxes.find(b => b.kind === 'paifang')!
    const solidos = buildingSolids(arco)
    expect(solidos).toHaveLength(2)
    // Centro do arco é completamente caminhável
    expect(isBlocked(xianMapa, { x: arco.x, z: arco.z })).toBe(false)
    expect(isBlocked(xianMapa, { x: arco.x - 1.2, z: arco.z })).toBe(false)
    expect(isBlocked(xianMapa, { x: arco.x + 1.2, z: arco.z })).toBe(false)
    // Pilares laterais bloqueiam colisão
    for (const s of solidos) {
      expect(isBlocked(xianMapa, { x: s.x, z: s.z })).toBe(true)
    }

    // Também funciona orientado no eixo Z (d > w)
    const arcoZ: Box = { x: 0, z: 0, w: 0.9, d: 7, h: 5.5, color: '#a92c24', kind: 'paifang' }
    const solZ = buildingSolids(arcoZ)
    expect(solZ).toHaveLength(2)
    expect(solZ[0].x).toBe(0)
    expect(Math.abs(solZ[0].z)).toBeGreaterThan(2)
  })

  it('horizonte de Xi\'an (estilo china) omite casario europeu e torre do Schlossberg', () => {
    const rua = new THREE.Group()
    const h = montarHorizonte(xianMapa, rua, false)
    expect(h.casas).toBe(0)
    expect(rua.getObjectByName('casario-de-fundo')).toBeUndefined()
    expect(rua.getObjectByName('telhados-ao-longe')).toBeUndefined()
    expect(rua.getObjectByName('schlossbergturm')).toBeUndefined()
    expect(rua.getObjectByName('morros-ao-longe')).toBeDefined()
    expect(rua.getObjectByName('campo')).toBeDefined()
  })
})
