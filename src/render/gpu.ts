// Celular: cada modelo que chega sobe para a GPU num quadro só dele, com o shader já compilado,
// em vez de vários de uma vez no primeiro quadro em que aparecem (as travadas de 0,5–1 s, 07/12).
// Não muda a imagem: mesmas texturas, mesmos materiais; só o momento do custo.
import * as THREE from 'three'

/** Celular ou tablet: toque como entrada principal ou tela pequena. */
export function ehCelular(): boolean {
  if (typeof window === 'undefined') return false
  const toque = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
  return toque || Math.min(window.innerWidth, window.innerHeight) < 700
}

const quadro = () => new Promise<void>(r => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => r()) : setTimeout(r, 16)))

/** Texturas usadas pelos materiais de um objeto, sem repetir. */
export function texturasDe(o: THREE.Object3D): THREE.Texture[] {
  const vistas = new Set<THREE.Texture>()
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as unknown as Record<string, unknown>[]) {
      for (const v of Object.values(mt)) if (v && (v as THREE.Texture).isTexture) vistas.add(v as THREE.Texture)
    }
  })
  return [...vistas]
}

/**
 * Fila que prepara um modelo por vez: `ajustar` (os mesmos ajustes de material que o jogo faz depois),
 * uma textura por quadro e o shader compilado em paralelo (`compileAsync`) antes de o modelo entrar na cena.
 */
export function filaGpu(renderer: THREE.WebGLRenderer, camera: THREE.Camera, cena: THREE.Scene, ajustar: (o: THREE.Object3D) => void) {
  let anterior: Promise<void> = Promise.resolve()
  return (o: THREE.Object3D): Promise<void> => {
    const vez = anterior.then(async () => {
      ajustar(o)
      for (const t of texturasDe(o)) { await quadro(); renderer.initTexture(t) }
      await quadro()
      await renderer.compileAsync(o, camera, cena)
    }).catch(err => { console.warn('gpu: preparo', err) })
    anterior = vez
    return vez
  }
}
