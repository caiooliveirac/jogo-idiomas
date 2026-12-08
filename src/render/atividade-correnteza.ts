// Visual modular da atividade de correnteza (missão #613, t3).
// Consome EXCLUSIVAMENTE o snapshot genérico `atividadeVisual(g)` (src/render/pacote.ts converte
// a API `VisualAtividade[]` do núcleo, t1/#619, para este desenho). Nada aqui conhece cidade nenhuma:
// nem o item perdido, nem a criança, nem o evento/barcos do estado, nem âncoras de tufos,
// nem o ajuste de velocidade da correnteza — tudo chega pronto no snapshot.
import * as THREE from 'three'
import type { Vec } from '../core/types.ts'
import type { Gesto } from '../core/comportamento.ts'
import { correnteza } from './ambiente.ts'
import { descartarArvore } from './descarte.ts'

/** Objeto móvel da atividade (barquinho): posição, direção e visibilidade já resolvidas pelo núcleo. */
export interface MovelVisual { id: number; pos: Vec; dir: Vec; visivel: boolean }

/** Snapshot genérico que o render desenha; o núcleo decide o quê, o render decide como. */
export interface AtividadeVisual {
  /** Velocidade da correnteza (m/s) que anima a lâmina d'água. */
  velocidadeCorrenteza: number
  moveis: MovelVisual[]
  /** O herói carrega o item da atividade? */
  carregado: boolean
  /** Tufos/obstáculos na trilha (posições no plano do chão). */
  tufos: Vec[]
  /** Seta de objetivo: posição e se flutua sobre a água; `null` = escondida. */
  objetivo: { pos: Vec; sobreAgua: boolean } | null
  /** A fase atual permite exploração (sem diálogo/fim). */
  faseExploravel: boolean
}

/** Pose prioritária de um NPC cuja posição/gesto a atividade controla (ex.: Lena no resgate). */
export interface PoseAtividadeNpc {
  pos: Vec
  /** Gesto da história quando o NPC está parado (socorro/acenar/comemorar). */
  gestoParado?: Gesto
  /** Para onde olhar quando parado; senão o render segue o movimento. */
  olharParado?: Vec
}

/** Casco/vela dos barquinhos por id (paleta do render, não do conteúdo). */
const LOOK: [string, string][] = [
  ['#ffffff', '#c8372d'], ['#ffffff', '#3a6fc0'], ['#ffffff', '#e0b030'],
  ['#ffffff', '#3f9a4a'], ['#ffffff', '#c8372d'],
]

function barco(sail: string, hull: string) {
  const g = new THREE.Group()
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.32), new THREE.MeshStandardMaterial({ color: hull }))
  h.position.y = 0.12; h.castShadow = true; g.add(h)
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.32, 0); s.lineTo(0, 0.5); s.closePath()
  const sm = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: sail, side: THREE.DoubleSide }))
  sm.position.set(-0.12, 0.22, 0); sm.castShadow = true; g.add(sm)
  return g
}

export interface Correnteza {
  update(vis: AtividadeVisual, dt: number, t: number, player: Vec, playerY: number): void
  dispose(): void
}

/** Cria o desenho da correnteza sob `parent`; `waterMats` são as lâminas d'água da trilha. */
export function criarCorrenteza(parent: THREE.Object3D, waterMats: THREE.MeshPhysicalMaterial[]): Correnteza {
  const moveis = new Map<number, THREE.Group>()
  const carregado = barco('#ffffff', '#c8372d'); carregado.visible = false; parent.add(carregado)
  const tufoMat = new THREE.MeshStandardMaterial({ color: '#7b8f3a', flatShading: true })
  let tufosDesenhados = false

  function desenharTufos(tufos: Vec[]) {
    for (const p of tufos) {
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), tufoMat)
        leaf.position.set(p.x + (i - 1.5) * 0.18, 0.08, p.z + ((i % 2) - 0.5) * 0.25)
        parent.add(leaf)
      }
    }
    tufosDesenhados = true
  }

  return {
    update(vis, dt, t, player, playerY) {
      // correnteza: a velocidade vem do snapshot, não do tuning da cidade
      correnteza(waterMats, dt * (0.6 + vis.velocidadeCorrenteza * 0.4))
      for (const m of waterMats) if (m.map) m.map.offset.x -= dt * vis.velocidadeCorrenteza * 0.6
      // tufos/obstáculos na trilha (estáticos: desenha uma vez)
      if (!tufosDesenhados && vis.tufos.length) desenharTufos(vis.tufos)
      // item carregado junto ao herói
      carregado.visible = vis.carregado
      if (vis.carregado) carregado.position.set(player.x + 0.3, 1.1 + playerY, player.z + 0.2)
      // objetos móveis
      const vivos = new Set<number>()
      for (const mv of vis.moveis) {
        vivos.add(mv.id)
        let m = moveis.get(mv.id)
        if (!m) { const [sail, hull] = LOOK[mv.id] ?? LOOK[2]; m = barco(sail, hull); parent.add(m); moveis.set(mv.id, m) }
        m.position.set(mv.pos.x, 0.02 + Math.sin(t * 4 + mv.id) * 0.02, mv.pos.z)
        m.rotation.y = -Math.atan2(mv.dir.z, mv.dir.x || 1e-6)
        m.visible = mv.visivel
      }
      for (const [id, m] of moveis) if (!vivos.has(id)) { parent.remove(m); descartarArvore(m, { ignorarCompartilhados: true }); moveis.delete(id) }
    },
    dispose() {
      for (const m of moveis.values()) { parent.remove(m); descartarArvore(m, { ignorarCompartilhados: true }) }
      moveis.clear()
      tufosDesenhados = false
    },
  }
}
