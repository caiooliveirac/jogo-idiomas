import { describe, expect, it } from 'vitest'
import { triangulosGlb } from './triangulos.mjs'
// @ts-expect-error script .mjs sem tipos
import { inspecionarGeometriaGlbBuffer } from '../assets-mobile.mjs'

function glb(json: object): Buffer {
  let txt = JSON.stringify(json)
  while (txt.length % 4) txt += ' '
  const corpo = Buffer.from(txt, 'utf8'), cab = Buffer.alloc(20)
  cab.write('glTF', 0, 'ascii'); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(20 + corpo.length, 8)
  cab.writeUInt32LE(corpo.length, 12); cab.write('JSON', 16, 'ascii')
  return Buffer.concat([cab, corpo])
}

describe('triangulosGlb (orçamento por marco do motor visual)', () => {
  it('soma primitivas indexadas e não indexadas e conta cada nó que usa a malha', () => {
    const b = glb({
      accessors: [{ count: 36 }, { count: 24 }, { count: 9 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0 }] }, { primitives: [{ attributes: { POSITION: 2 } }] }],
      nodes: [{ mesh: 0 }, { mesh: 0 }, { mesh: 1 }],
    })
    expect(triangulosGlb(b)).toBe(2 * 12 + 3)
  })
  it('strip/fan contam n-2 e linhas/pontos não contam', () => {
    const b = glb({ accessors: [{ count: 10 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, mode: 5 }, { attributes: { POSITION: 0 }, mode: 1 }] }] })
    expect(triangulosGlb(b)).toBe(8)
  })
  it('recusa arquivo que não é GLB', () => {
    expect(() => triangulosGlb(Buffer.from('not a glb file at all'))).toThrow(/GLB/)
  })
})

it('a medição do perfil mobile não conta malhas órfãs fora da cena padrão', () => {
  const json = {
    asset: { version: '2.0' },
    accessors: [{ count: 9 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [] }, { nodes: [0] }],
    scene: 0,
  }
  expect(inspecionarGeometriaGlbBuffer(glb(json)).triangulos).toBe(0)
  expect(inspecionarGeometriaGlbBuffer(glb({ ...json, scene: 1 })).triangulos).toBe(3)
})
