import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { filaGpu, texturasDe } from './gpu.ts'

function modelo(n: number) {
  const g = new THREE.Group()
  const tex = Array.from({ length: n }, () => new THREE.Texture())
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: tex[0], normalMap: tex[1] ?? null })))
  g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: tex[0] })))
  return { g, tex }
}

describe('gpu: preparo no celular', () => {
  it('texturasDe junta as texturas dos materiais sem repetir', () => {
    const { g, tex } = modelo(2)
    expect(texturasDe(g)).toEqual(tex)
  })

  it('um modelo por vez: ajusta, sobe cada textura e compila antes de liberar o próximo', async () => {
    const log: string[] = []
    const renderer = {
      initTexture: (t: THREE.Texture) => log.push('tex ' + t.id),
      compileAsync: async (o: THREE.Object3D) => { log.push('compila ' + o.name) },
    } as unknown as THREE.WebGLRenderer
    const fila = filaGpu(renderer, new THREE.PerspectiveCamera(), new THREE.Scene(), o => log.push('ajusta ' + o.name))
    const a = modelo(2), b = modelo(1)
    a.g.name = 'a'; b.g.name = 'b'
    await Promise.all([fila(a.g), fila(b.g)])
    expect(log).toEqual([`ajusta a`, `tex ${a.tex[0].id}`, `tex ${a.tex[1].id}`, 'compila a', 'ajusta b', `tex ${b.tex[0].id}`, 'compila b'])
  })

  it('falha no preparo não trava a fila', async () => {
    const renderer = { initTexture() { throw new Error('x') }, compileAsync: async () => {} } as unknown as THREE.WebGLRenderer
    const fila = filaGpu(renderer, new THREE.PerspectiveCamera(), new THREE.Scene(), () => {})
    await fila(modelo(1).g)
    await expect(fila(new THREE.Group())).resolves.toBeUndefined()
  })
})
