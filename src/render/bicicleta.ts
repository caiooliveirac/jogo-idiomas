// Bicicleta montada em peças simples (sem asset pago) e a pose de quem pedala, calculada na hora:
// quadril no selim, pés nos pedais e mãos no guidão por IK de dois ossos sobre o clipe parado.
// A biblioteca do Meshy não tem "pedalar"; assim qualquer esqueleto Mixamo/Meshy pedala sem clipe novo.
// Prova numérica: src/render/bicicleta.test.ts (pé no pedal, mão no guidão, quadril no selim).
import * as THREE from 'three'

/** Medidas em metros, frente em +Z, chão em y = 0; selim e guidão se ajustam à perna de quem monta. */
export const quadroBase = {
  roda: 0.34,
  eixoTras: -0.5,
  eixoFrente: 0.55,
  movimento: { y: 0.3, z: 0 },
  pedivela: 0.17,
  /** afastamento lateral de cada pedal */
  pedalX: 0.13,
  selim: { y: 0.96, z: -0.24 },
  guidao: { y: 1.04, z: 0.34, x: 0.22 },
  /** voltas do pedal por volta da roda (relação de marcha), só visual */
  marcha: 0.4,
} as const

const cor = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })

export interface Bicicleta {
  grupo: THREE.Group
  /** gira rodas e pedivela pela distância andada (m) */
  rodar(distancia: number): void
  angulo(): number
  /** posições no espaço do grupo */
  pedais(): [THREE.Vector3, THREE.Vector3]
  selim(): THREE.Vector3
  punhos(): [THREE.Vector3, THREE.Vector3]
}

/** Selim regulado como numa loja: com o pedal embaixo, a perna fica quase esticada (92% do comprimento). */
export function regular(perna: number, braco = 0.55) {
  const b = quadroBase
  const selimY = b.movimento.y - b.pedivela + 0.04 + 0.92 * perna
  // guidão ao alcance do braço com o tronco inclinado: personagem estilizado tem braço curto
  return { ...b, selim: { y: selimY, z: b.selim.z }, guidao: { ...b.guidao, y: selimY + 0.12, z: b.selim.z + 0.25 + 0.55 * braco } }
}

export function bicicleta(medidas: { perna: number; braco: number } = { perna: 0.82, braco: 0.55 }, corQuadro = '#2f6f5e'): Bicicleta {
  const q = regular(medidas.perna, medidas.braco)
  const g = new THREE.Group()
  const metal = cor(corQuadro), pneu = cor('#2a2623'), couro = cor('#5a3a26'), aco = cor('#9a9a92')
  const rodas: THREE.Group[] = []
  for (const z of [q.eixoTras, q.eixoFrente]) {
    const r = new THREE.Group()
    r.position.set(0, q.roda, z)
    const aro = new THREE.Mesh(new THREE.TorusGeometry(q.roda - 0.02, 0.025, 8, 28), pneu)
    aro.rotation.y = Math.PI / 2
    r.add(aro)
    for (let i = 0; i < 6; i++) {
      const raio = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, (q.roda - 0.03) * 2, 4), aco)
      raio.rotation.x = (i * Math.PI) / 6
      r.add(raio)
    }
    g.add(r); rodas.push(r)
  }
  const tubo = (a: THREE.Vector3, b: THREE.Vector3, raio = 0.022, mat = metal) => {
    const d = b.clone().sub(a)
    const m = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, d.length(), 8), mat)
    m.position.copy(a).add(b).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    m.castShadow = true
    g.add(m)
  }
  const V = (y: number, z: number, x = 0) => new THREE.Vector3(x, y, z)
  const mov = V(q.movimento.y, q.movimento.z), canoSelim = V(q.selim.y - 0.08, q.selim.z + 0.03)
  const caixa = V(Math.min(0.82, q.guidao.y - 0.16), q.eixoFrente - 0.12)
  tubo(mov, canoSelim); tubo(mov, caixa, 0.026); tubo(canoSelim, caixa)
  tubo(mov, V(q.roda, q.eixoTras)); tubo(canoSelim, V(q.roda, q.eixoTras), 0.016)
  tubo(caixa, V(q.roda, q.eixoFrente), 0.02); tubo(caixa, V(q.guidao.y, q.guidao.z - 0.04), 0.02)
  tubo(V(q.guidao.y, q.guidao.z, -q.guidao.x - 0.04), V(q.guidao.y, q.guidao.z, q.guidao.x + 0.04), 0.016)
  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.26), couro)
  banco.position.set(0, q.selim.y - 0.03, q.selim.z); g.add(banco)
  // pedivela e pedais
  const pedivela = new THREE.Group()
  pedivela.position.set(0, q.movimento.y, q.movimento.z)
  const pedalMesh: THREE.Mesh[] = []
  for (const lado of [1, -1]) {
    const braco = new THREE.Mesh(new THREE.BoxGeometry(0.02, q.pedivela, 0.025), aco)
    braco.position.set(lado * 0.08, (lado * q.pedivela) / 2, 0)
    pedivela.add(braco)
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.06), pneu)
    pedal.position.set(lado * q.pedalX, lado * q.pedivela, 0)
    pedivela.add(pedal); pedalMesh.push(pedal)
  }
  g.add(pedivela)
  let ang = 0
  return {
    grupo: g,
    rodar(distancia) {
      const giro = distancia / q.roda
      for (const r of rodas) r.rotation.x += giro
      ang += giro * q.marcha
      pedivela.rotation.x = ang
      // pedal fica na horizontal enquanto a pedivela gira
      for (const p of pedalMesh) p.rotation.x = -ang
    },
    angulo: () => ang,
    pedais() {
      return [1, -1].map(lado => {
        const a = ang + (lado === 1 ? 0 : Math.PI)
        // altura do pé um pouco acima do eixo do pedal (sola)
        return V(q.movimento.y + Math.cos(a) * q.pedivela + 0.04, q.movimento.z + Math.sin(a) * q.pedivela, lado * q.pedalX)
      }) as [THREE.Vector3, THREE.Vector3]
    },
    selim: () => V(q.selim.y, q.selim.z),
    punhos: () => [V(q.guidao.y, q.guidao.z, q.guidao.x), V(q.guidao.y, q.guidao.z, -q.guidao.x)],
  }
}

const nome = (n: string) => n.replace(/^.*mixamorig:?/i, '').replace(/[:_]/g, '').toLowerCase()

/** Perna (coxa + canela) e braço (braço + antebraço) no repouso, para regular selim e guidão. */
export function medidas(raiz: THREE.Object3D): { perna: number; braco: number } {
  const b: Record<string, THREE.Object3D> = {}
  raiz.updateMatrixWorld(true)
  raiz.traverse(x => { if ((x as THREE.Bone).isBone) b[nome(x.name)] ??= x })
  const p = (n: string) => b[n].getWorldPosition(new THREE.Vector3())
  return {
    perna: p('leftupleg').distanceTo(p('leftleg')) + p('leftleg').distanceTo(p('leftfoot')),
    braco: p('leftarm').distanceTo(p('leftforearm')) + p('leftforearm').distanceTo(p('lefthand')),
  }
}

export interface Ciclista {
  /** aplica a pose sobre o que o mixer acabou de calcular; alvos no espaço do mundo */
  posar(alvos: { selim: THREE.Vector3; pedais: [THREE.Vector3, THREE.Vector3]; punhos: [THREE.Vector3, THREE.Vector3]; frente: THREE.Vector3 }): void
}

/** Prepara o IK de um personagem (raiz = o grupo que o jogo move). Lado 1 = esquerda do personagem (+X). */
export function ciclista(raiz: THREE.Object3D): Ciclista | null {
  const b: Record<string, THREE.Bone> = {}
  raiz.traverse(x => { if ((x as THREE.Bone).isBone) b[nome(x.name)] ??= x as THREE.Bone })
  const need = ['hips', 'leftupleg', 'leftleg', 'leftfoot', 'rightupleg', 'rightleg', 'rightfoot', 'leftarm', 'leftforearm', 'lefthand', 'rightarm', 'rightforearm', 'righthand', 'spine']
  if (need.some(n => !b[n])) return null
  const pw = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
  const qw = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion())
  /** gira `osso` no mundo para levar a direção (de -> para) até `alvo` */
  const apontar = (osso: THREE.Object3D, de: THREE.Vector3, para: THREE.Vector3, alvo: THREE.Vector3) => {
    const atual = para.clone().sub(de).normalize(), quer = alvo.clone().sub(de).normalize()
    if (atual.lengthSq() < 1e-8 || quer.lengthSq() < 1e-8) return
    const giro = new THREE.Quaternion().setFromUnitVectors(atual, quer)
    const mundo = giro.multiply(qw(osso))
    osso.quaternion.copy(qw(osso.parent!).invert().multiply(mundo))
    osso.updateMatrixWorld(true)
  }
  const doisOssos = (a: THREE.Bone, m: THREE.Bone, f: THREE.Bone, alvo: THREE.Vector3, polo: THREE.Vector3) => {
    raiz.updateMatrixWorld(true)
    const A = pw(a), B = pw(m), C = pw(f)
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C)
    const dir = alvo.clone().sub(A)
    const d = THREE.MathUtils.clamp(dir.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4)
    dir.normalize()
    const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
    const dobra = polo.clone().sub(dir.clone().multiplyScalar(polo.dot(dir))).normalize()
    const joelho = A.clone().add(dir.clone().multiplyScalar(l1 * cosA)).add(dobra.multiplyScalar(l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA))))
    apontar(a, A, B, joelho)
    apontar(m, pw(m), pw(f), alvo)
  }
  return {
    posar({ selim, pedais, punhos, frente }) {
      raiz.updateMatrixWorld(true)
      // 1) quadril no selim: desloca o personagem inteiro
      const quadril = pw(b.leftupleg).add(pw(b.rightupleg)).multiplyScalar(0.5)
      raiz.position.add(selim.clone().sub(quadril))
      raiz.updateMatrixWorld(true)
      // 2) tronco inclinado para a frente, na direção do guidão
      const meioPunho = punhos[0].clone().add(punhos[1]).multiplyScalar(0.5)
      const ombro = pw(b.leftarm).add(pw(b.rightarm)).multiplyScalar(0.5)
      const alvoOmbro = pw(b.spine).add(meioPunho.clone().sub(pw(b.spine)).normalize().lerp(new THREE.Vector3(0, 1, 0), 0.55).normalize().multiplyScalar(ombro.distanceTo(pw(b.spine))))
      apontar(b.spine, pw(b.spine), ombro, alvoOmbro)
      // 3) pernas: joelho para a frente; braços: cotovelo para fora e para baixo
      const cima = new THREE.Vector3(0, 1, 0)
      doisOssos(b.leftupleg, b.leftleg, b.leftfoot, pedais[0], frente.clone().add(cima.clone().multiplyScalar(0.3)))
      doisOssos(b.rightupleg, b.rightleg, b.rightfoot, pedais[1], frente.clone().add(cima.clone().multiplyScalar(0.3)))
      const fora = new THREE.Vector3().crossVectors(cima, frente).normalize()
      doisOssos(b.leftarm, b.leftforearm, b.lefthand, punhos[0], fora.clone().add(cima.clone().multiplyScalar(-0.6)))
      doisOssos(b.rightarm, b.rightforearm, b.righthand, punhos[1], fora.clone().negate().add(cima.clone().multiplyScalar(-0.6)))
    },
  }
}
