// Vida por cima do clipe (aditiva, depois do mixer): a cabeça vira para quem interessa, o peito respira,
// cada um tem postura própria e, falando, acena de leve com a cabeça. Os rigs (Meshy, Tripo) não têm ossos
// de rosto nem morphs: a expressão vem do corpo. Prova numérica em src/render/vivacidade.test.ts.
import * as THREE from 'three'

export interface Jeito {
  /** inclinação do tronco em graus (+ para a frente: curvado; − para trás: peito aberto) */
  postura: number
  /** respirações por minuto */
  respiracao: number
  /** quanto a cabeça segue o alvo (0–1) e quão rápido (1/s) */
  atencao: number
  rapidez: number
}

export const jeitos: Record<string, Jeito> = {
  normal: { postura: 0, respiracao: 14, atencao: 0.85, rapidez: 4 },
  idoso: { postura: 7, respiracao: 12, atencao: 0.7, rapidez: 2.2 },
  ereto: { postura: -3, respiracao: 13, atencao: 0.9, rapidez: 5 },
  agitado: { postura: 2, respiracao: 20, atencao: 1, rapidez: 7 },
  crianca: { postura: -1, respiracao: 22, atencao: 1, rapidez: 8 },
}

/** Limites do olhar (rad): quanto a cabeça+pescoço giram em relação ao tronco. */
export const limites = { guinada: 1.2, arfagem: 0.45 }

const nome = (n: string) => n.replace(/^.*mixamorig:?/i, '').replace(/[:_]/g, '').toLowerCase()

export interface Vivacidade {
  /** depois do mixer: `alvo` no mundo (ou null para olhar em frente) */
  update(dt: number, alvo: THREE.Vector3 | null, falando: boolean): void
  /** ângulos atuais aplicados (rad), para teste */
  olhar(): { guinada: number; arfagem: number }
}

export function vivacidade(raiz: THREE.Object3D, jeito: Jeito = jeitos.normal, semente = Math.random() * 1000): Vivacidade | null {
  const b: Record<string, THREE.Bone> = {}
  raiz.traverse(x => { if ((x as THREE.Bone).isBone) b[nome(x.name)] ??= x as THREE.Bone })
  const cabeca = b.head, pescoco = b.neck, peito = b.spine2 ?? b.spine1 ?? b.spine
  if (!cabeca) return null
  let g = 0, a = 0, t = semente
  const qw = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion())
  // O mixer só reescreve um osso quando o valor do clipe muda: num trecho parado do clipe, o que
  // somamos no quadro anterior ficaria e acumularia (cabeça girando). Guardamos o que escrevemos e,
  // se o mixer não tocou no osso, voltamos à base antes de somar de novo.
  const tocados = [peito, pescoco, cabeca].filter(Boolean) as THREE.Bone[]
  const memoria = new Map<THREE.Bone, { base: THREE.Quaternion; escrito: THREE.Quaternion }>()
  /** gira o osso no mundo por `q` mantendo o resto da hierarquia */
  const girarMundo = (osso: THREE.Object3D, q: THREE.Quaternion) => {
    const mundo = q.clone().multiply(qw(osso))
    osso.quaternion.copy(qw(osso.parent!).invert().multiply(mundo))
    osso.updateMatrixWorld(true)
  }
  return {
    olhar: () => ({ guinada: g, arfagem: a }),
    update(dt, alvo, falando) {
      t += dt
      for (const o of tocados) {
        const m = memoria.get(o)
        if (m && o.quaternion.equals(m.escrito)) o.quaternion.copy(m.base)
        memoria.set(o, { base: o.quaternion.clone(), escrito: o.quaternion.clone() })
      }
      raiz.updateMatrixWorld(true)
      // eixos do corpo (a raiz olha para +Z local)
      const rq = qw(raiz)
      const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(rq).setY(0).normalize()
      const cima = new THREE.Vector3(0, 1, 0)
      const lado = new THREE.Vector3().crossVectors(cima, frente).normalize()
      // postura e respiração no peito
      if (peito) {
        const resp = Math.sin((t * jeito.respiracao / 60) * Math.PI * 2) * 0.018
        girarMundo(peito, new THREE.Quaternion().setFromAxisAngle(lado, THREE.MathUtils.degToRad(jeito.postura) * 0.5 + resp))
      }
      // alvo → guinada e arfagem desejadas, relativas ao tronco, com limite
      let gq = 0, aq = 0
      if (alvo) {
        const olho = cabeca.getWorldPosition(new THREE.Vector3())
        const d = alvo.clone().sub(olho)
        const h = Math.hypot(d.dot(frente), d.dot(lado))
        gq = Math.atan2(d.dot(lado), d.dot(frente)) * jeito.atencao
        aq = Math.atan2(d.y, h) * jeito.atencao
        // atrás das costas: não torce o pescoço, olha só de canto
        if (Math.abs(gq) > limites.guinada * 1.4) gq = 0
      }
      gq = THREE.MathUtils.clamp(gq, -limites.guinada, limites.guinada)
      aq = THREE.MathUtils.clamp(aq, -limites.arfagem, limites.arfagem)
      const k = 1 - Math.exp(-jeito.rapidez * dt)
      g += (gq - g) * k; a += (aq - a) * k
      // falando: acenos curtos de cabeça (irregulares, não um metrônomo)
      const aceno = falando ? Math.sin(t * 9.5) * Math.sin(t * 2.3) * 0.06 : 0
      const giro = new THREE.Quaternion().setFromAxisAngle(cima, g)
        .multiply(new THREE.Quaternion().setFromAxisAngle(lado, -(a + aceno)))
      // divide entre pescoço (40%) e cabeça (o resto), para não parecer boneco de mola
      if (pescoco) {
        girarMundo(pescoco, new THREE.Quaternion().slerp(giro, 0.4))
        girarMundo(cabeca, new THREE.Quaternion().slerp(giro, 0.6))
      } else girarMundo(cabeca, giro)
      for (const o of tocados) memoria.get(o)!.escrito.copy(o.quaternion)
    },
  }
}
