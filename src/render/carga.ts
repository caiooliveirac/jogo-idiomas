// Rastreio de carga e descarte das cenas (#595). Fora de modelo.ts para os testes que simulam modelo.ts
// continuarem valendo; modelo.ts registra aqui cada .glb pedido.
import type * as THREE from 'three'

// Cada cena montada abre um rastreio: conta os modelos pedidos durante o preparo (progresso real, sem
// timer) e lembra os nomes para a evicção ao trocar de cidade. Só existe uma cena viva por vez.

/** Progresso real do preparo de uma cena (src/ui/transicao.ts mostra). */
export interface SceneLoadProgress {
  carregados: number
  total: number
  /** 0..1 (1 só quando tudo assentou) */
  fracao: number
  etapa: 'modelos' | 'primeiro-quadro' | 'pronto'
}

export interface RastreioCarga {
  nomes: Set<string>
  falhas: string[]
  registrar(nome: string, p: Promise<unknown>): void
  /** Resolve quando todo modelo pedido (inclusive os pedidos em cadeia) assentou; rejeita em falha de rede. */
  aguardar(onProgress?: (p: SceneLoadProgress) => void): Promise<void>
  encerrar(): void
}

let rastreio: RastreioCarga | null = null
export const rastreioAtual = () => rastreio
let tamanhoCache = () => 0
export function definirTamanhoCache(f: () => number) { tamanhoCache = f }
/** Quantos modelos estão no cache agora (medição de memória). */
export function cacheModelos(): number { return tamanhoCache() }

/** Erro de transporte (sem rede, abortado, timeout); 404 de arquivo ausente segue com o boneco simples. */
export function falhaDeRede(err: unknown): boolean {
  if (err instanceof TypeError) return true
  const m = String((err as { message?: string })?.message ?? err)
  return /failed to fetch|networkerror|network error|abort|timed? ?out|ERR_/i.test(m)
}

export function iniciarRastreio(): RastreioCarga {
  const pendentes = new Set<Promise<unknown>>()
  let total = 0, feitos = 0, aberto = true
  const r: RastreioCarga = {
    nomes: new Set(),
    falhas: [],
    registrar(nome, p) {
      if (!aberto) return
      r.nomes.add(nome)
      if (pendentes.has(p)) return
      total++
      pendentes.add(p)
      void p.finally(() => { feitos++; pendentes.delete(p) })
    },
    async aguardar(onProgress) {
      const avisar = () => onProgress?.({ carregados: feitos, total, fracao: total ? Math.min(0.99, feitos / total) : 0, etapa: 'modelos' })
      avisar()
      for (;;) {
        if (r.falhas.length) throw new Error(`rede: ${r.falhas.join(', ')}`)
        if (pendentes.size) {
          await Promise.race([...pendentes].map(p => p.then(() => {}, () => {})))
          avisar()
          continue
        }
        // cede um ciclo para as cadeias (.then que pedem o próximo modelo) se registrarem; não é espera artificial
        await new Promise(res => setTimeout(res, 0))
        if (!pendentes.size) break
      }
      if (r.falhas.length) throw new Error(`rede: ${r.falhas.join(', ')}`)
      onProgress?.({ carregados: feitos, total, fracao: 1, etapa: 'modelos' })
    },
    encerrar() { aberto = false; if (rastreio === r) rastreio = null },
  }
  rastreio = r
  return r
}

/** Libera geometrias, materiais e texturas de um objeto (não toca no renderer). */
export function liberarObjeto(o: THREE.Object3D) {
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []
    for (const mt of mats) {
      for (const v of Object.values(mt)) if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose()
      mt.dispose()
    }
  })
}
