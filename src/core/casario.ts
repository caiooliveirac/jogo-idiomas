// Casario: enche cada casa comum do mapa (sem nome e sem modelo próprio) com uma fileira de casas
// geminadas do kit, de frente para a praça. Puro (sem three.js): só decide qual modelo, onde e virado
// para onde; o render mede o .glb e escala para caber em cada vaga.
import type { Box, MapData } from './map.ts'

export type Frente = '+x' | '-x' | '+z' | '-z'
export interface Vaga { box: Box; modelo: string; x: number; z: number; largura: number; profundidade: number; frente: Frente; espelho: boolean }

/** Lado da caixa voltado para o centro da praça (0, 0). */
export function frenteDa(b: Box): Frente {
  return Math.abs(b.x) * 0.6 > Math.abs(b.z) ? (b.x > 0 ? '-x' : '+x') : (b.z > 0 ? '-z' : '+z')
}

/** Giro (rad, sobre y) que leva a frente dos modelos do Tripo (+x) para `f`. */
export function giroPara(f: Frente) {
  return { '+x': 0, '-x': Math.PI, '+z': -Math.PI / 2, '-z': Math.PI / 2 }[f]
}

/** Tipos de caixa que o kit de casas pode preencher: casa europeia, casa-loja de Xi'an, casa do Cairo e casa georgiana de Dublin. */
const COMUNS: ReadonlySet<Box['kind']> = new Set<Box['kind']>(['casa', 'loja-xian', 'cairo', 'georgiana'])

export function casasComuns(m: MapData): Box[] {
  return m.boxes.filter(b => COMUNS.has(b.kind) && !b.name && !b.modelo && !b.parteDe)
}

/** Fileira de vagas por casa comum. `larguraTipica` = fachada típica de uma casa do kit (m). */
export function casario(m: MapData, larguraTipica = 5.4 * (m.escala ?? 1)): Vaga[] {
  const vagas: Vaga[] = []
  casasComuns(m).forEach((b, bi) => {
    const kit = b.kit ?? m.kitCasas ?? []
    if (!kit.length) return
    const frente = b.frente ?? frenteDa(b)
    const aoLongoX = frente === '+z' || frente === '-z'
    const comprimento = aoLongoX ? b.w : b.d, profundidade = aoLongoX ? b.d : b.w
    const n = Math.max(1, Math.floor(comprimento / larguraTipica))
    const largura = comprimento / n
    for (let i = 0; i < n; i++) {
      // vizinhos nunca repetem o mesmo modelo; a escolha é estável entre recargas
      const modelo = kit[(bi * 5 + i) % kit.length]
      const desloc = -comprimento / 2 + largura * (i + 0.5)
      vagas.push({ box: b, modelo, frente, largura, profundidade, espelho: (bi + i) % 2 === 1,
        x: aoLongoX ? b.x + desloc : b.x, z: aoLongoX ? b.z : b.z + desloc })
    }
  })
  return vagas
}
