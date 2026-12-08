// Marcação de recursos compartilhados (singletons de módulo e GLTFs em cache) e descarte seguro de árvores Three.js.
import * as THREE from 'three'

const compartilhados = new WeakSet<object>()

/** Marca geometria, material ou textura como compartilhado para não ser descartado ao trocar de cidade. */
export function marcarCompartilhado<T extends object>(recurso: T): T {
  compartilhados.add(recurso)
  return recurso
}

/** Remove a marca de recurso compartilhado (usado ao evictar um modelo do cache). */
export function desmarcarCompartilhado(recurso: object): void {
  compartilhados.delete(recurso)
}

/** Informa se o recurso pertence a um singleton de módulo ou ao cache ativo de modelos. */
export function ehCompartilhado(recurso: object | null | undefined): boolean {
  return Boolean(recurso && compartilhados.has(recurso))
}

/** Lista todas as texturas referenciadas por um material Three.js. */
export function texturasDoMaterial(mat: THREE.Material): THREE.Texture[] {
  const out: THREE.Texture[] = []
  for (const val of Object.values(mat as unknown as Record<string, unknown>)) {
    if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
      out.push(val as THREE.Texture)
    }
  }
  return out
}

/** Marca todas as geometrias, materiais e texturas de uma árvore (ex.: cena de um GLTF no cache). */
export function marcarArvoreCompartilhada(raiz: THREE.Object3D): void {
  raiz.traverse(obj => {
    const geo = (obj as THREE.Mesh).geometry
    if (geo) marcarCompartilhado(geo)
    const rawMat = (obj as { material?: THREE.Material | THREE.Material[] }).material
    if (!rawMat) return
    for (const m of Array.isArray(rawMat) ? rawMat : [rawMat]) {
      if (!m) continue
      marcarCompartilhado(m)
      for (const t of texturasDoMaterial(m)) marcarCompartilhado(t)
    }
  })
}

/** Libera apenas os esqueletos clonados de SkinnedMeshes (ex.: clones via SkeletonUtils.clone). */
export function descartarEsqueletos(raiz: THREE.Object3D): number {
  const vistas = new Set<THREE.Skeleton>()
  raiz.traverse(obj => {
    const mesh = obj as THREE.SkinnedMesh
    if (mesh.isSkinnedMesh && mesh.skeleton) vistas.add(mesh.skeleton)
  })
  for (const sk of vistas) sk.dispose?.()
  return vistas.size
}

export interface ResumoDescarte {
  geometrias: number
  materiais: number
  texturas: number
  instancias: number
  esqueletos: number
}

/**
 * Percorre a árvore descartando geometrias, materiais, texturas, InstancedMeshes e Skeletons.
 * Por padrão preserva recursos marcados como compartilhados (singletons e cache GLTF).
 */
export function descartarArvore(
  raiz: THREE.Object3D,
  opcoes: { ignorarCompartilhados?: boolean; ignorarTexturas?: boolean } = {},
): ResumoDescarte {
  const ignorarComp = opcoes.ignorarCompartilhados ?? true
  const ignorarTex = opcoes.ignorarTexturas ?? false
  const geos = new Set<THREE.BufferGeometry>()
  const mats = new Set<THREE.Material>()
  const texs = new Set<THREE.Texture>()
  const skeletons = new Set<THREE.Skeleton>()
  let instancias = 0

  raiz.traverse(obj => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      ;(obj as THREE.InstancedMesh).dispose?.()
      instancias++
    }
    const sk = (obj as THREE.SkinnedMesh).skeleton
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh && sk) skeletons.add(sk)
    const geo = (obj as THREE.Mesh).geometry
    if (geo && (!ignorarComp || !ehCompartilhado(geo))) geos.add(geo)
    const rawMat = (obj as { material?: THREE.Material | THREE.Material[] }).material
    if (rawMat) {
      for (const m of Array.isArray(rawMat) ? rawMat : [rawMat]) {
        if (!m) continue
        if (!ignorarTex) {
          for (const t of texturasDoMaterial(m)) {
            if (!ignorarComp || !ehCompartilhado(t)) texs.add(t)
          }
        }
        if (!ignorarComp || !ehCompartilhado(m)) mats.add(m)
      }
    }
  })

  for (const sk of skeletons) sk.dispose?.()
  for (const t of texs) {
    desmarcarCompartilhado(t)
    const img = (t as { image?: unknown }).image
    if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
      try { img.close() } catch { /* já liberado */ }
    }
    t.dispose?.()
  }
  for (const m of mats) { desmarcarCompartilhado(m); m.dispose?.() }
  for (const g of geos) { desmarcarCompartilhado(g); g.dispose?.() }

  return {
    geometrias: geos.size,
    materiais: mats.size,
    texturas: texs.size,
    instancias,
    esqueletos: skeletons.size,
  }
}

/** Cria um erro padronizado de cancelamento (`AbortError`). */
export function criarErroAborto(contexto: string, motivo?: unknown): Error {
  const detalhe = motivo instanceof Error ? motivo.message : typeof motivo === 'string' ? motivo : ''
  const msg = detalhe ? `Carregamento cancelado (${contexto}): ${detalhe}` : `Carregamento cancelado (${contexto})`
  const err = new Error(msg)
  err.name = 'AbortError'
  return err
}

export function ehErroAborto(err: unknown): boolean {
  return Boolean(err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError')
}
