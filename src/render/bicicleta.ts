// Bicicleta holandesa (Hollandrad) de Freiburg montada em peças no código: quadro baixo, para-lamas creme,
// protetor de corrente, garupa, cesta da padaria na frente, campainha, farol e descanso. Sem asset pago.
// Rodas, pedivela e guidão se mexem; inclina nas curvas. A pose de quem pedala é calculada na hora:
// quadril no selim, pés nos pedais e mãos no guidão por IK de dois ossos sobre o clipe parado
// (a biblioteca do Meshy não tem "pedalar"). Provas: src/render/bicicleta.test.ts e src/core/pedal.test.ts.
import * as THREE from 'three'

/** Medidas em metros, frente em +Z, chão em y = 0; selim e guidão se ajustam a quem monta. */
export const quadroBase = {
  roda: 0.35,
  eixoTras: -0.52,
  eixoFrente: 0.55,
  movimento: { y: 0.3, z: 0 },
  pedivela: 0.17,
  /** afastamento lateral de cada pedal */
  pedalX: 0.13,
  selim: { y: 0.96, z: -0.26 },
  guidao: { y: 1.04, z: 0.34, x: 0.26 },
  /** caixa de direção (onde o garfo gira) e inclinação do eixo de direção */
  caixa: { y: 0.86, z: 0.38 },
  anguloDirecao: 0.32,
  /** voltas do pedal por volta da roda (relação de marcha) */
  marcha: 0.42,
} as const

/** Selim regulado como numa loja: pedal embaixo, perna quase esticada (92%); guidão ao alcance do braço. */
export function regular(perna: number, braco = 0.55) {
  const b = quadroBase
  const selimY = b.movimento.y - b.pedivela + 0.04 + 0.92 * perna
  return { ...b, selim: { y: selimY, z: b.selim.z }, guidao: { ...b.guidao, y: selimY + 0.14, z: b.selim.z + 0.25 + 0.55 * braco } }
}

const mat = (c: string, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })
export const paleta = { quadro: '#2e5e52', creme: '#efe2c4', pneu: '#2a2522', aco: '#b9b6ad', couro: '#6b4329', farol: '#f6e7a8' }

export interface Bicicleta {
  grupo: THREE.Group
  /** atualiza rodas, pedivela, guidão e inclinação a partir da física (src/core/pedal.ts) */
  atualizar(e: { rodado: number; pedalando: number; guidao: number; inclinacao: number }): void
  /** estacionada: descanso para baixo, encostada nele */
  estacionar(sim: boolean): void
  /** posições no espaço do grupo (já com guidão virado e inclinação) */
  pedais(): [THREE.Vector3, THREE.Vector3]
  selim(): THREE.Vector3
  punhos(): [THREE.Vector3, THREE.Vector3]
  campainha(): THREE.Vector3
}

export function bicicleta(medidas: { perna: number; braco: number } = { perna: 0.82, braco: 0.55 }, cores = paleta): Bicicleta {
  const q = regular(medidas.perna, medidas.braco)
  const g = new THREE.Group()
  const inclina = new THREE.Group()
  g.add(inclina)
  const M = { quadro: mat(cores.quadro, 0.45, 0.2), creme: mat(cores.creme, 0.6), pneu: mat(cores.pneu, 0.95), aco: mat(cores.aco, 0.35, 0.8), couro: mat(cores.couro, 0.8), farol: new THREE.MeshStandardMaterial({ color: cores.farol, emissive: '#5a4a10', roughness: 0.3 }) }
  const sombra = (m: THREE.Mesh) => { m.castShadow = true; return m }
  const V = (y: number, z: number, x = 0) => new THREE.Vector3(x, y, z)
  const curva = (pts: THREE.Vector3[], raio: number, m: THREE.Material, pai: THREE.Object3D = inclina) => {
    const c = new THREE.CatmullRomCurve3(pts)
    const mesh = sombra(new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(8, pts.length * 8), raio, 8, false), m))
    pai.add(mesh); return mesh
  }
  const reta = (a: THREE.Vector3, b: THREE.Vector3, raio: number, m: THREE.Material, pai: THREE.Object3D = inclina) => curva([a, b], raio, m, pai)

  // rodas: pneu, aro, 18 raios, cubo
  const rodas: THREE.Group[] = []
  const roda = (z: number) => {
    const r = new THREE.Group(); r.position.set(0, q.roda, z)
    const pneu = sombra(new THREE.Mesh(new THREE.TorusGeometry(q.roda - 0.025, 0.028, 10, 40), M.pneu)); pneu.rotation.y = Math.PI / 2
    const aro = new THREE.Mesh(new THREE.TorusGeometry(q.roda - 0.055, 0.01, 6, 40), M.aco); aro.rotation.y = Math.PI / 2
    r.add(pneu, aro)
    for (let i = 0; i < 18; i++) {
      const raio = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, q.roda - 0.06, 3), M.aco)
      const a = (i / 18) * Math.PI * 2
      raio.position.set((i % 2 ? 1 : -1) * 0.012, Math.cos(a) * (q.roda - 0.06) / 2, Math.sin(a) * (q.roda - 0.06) / 2)
      raio.rotation.x = a
      r.add(raio)
    }
    const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10), M.aco); cubo.rotation.z = Math.PI / 2
    r.add(cubo)
    return r
  }
  const tras = roda(q.eixoTras); inclina.add(tras); rodas.push(tras)

  // quadro baixo (step-through), curvo, como as holandesas
  const mov = V(q.movimento.y, q.movimento.z), canoSelim = V(q.selim.y - 0.1, q.selim.z + 0.04), caixaBaixo = V(q.caixa.y - 0.12, q.caixa.z)
  curva([mov, V(q.movimento.y + 0.05, 0.16), V(0.6, 0.3), caixaBaixo], 0.026, M.quadro)
  curva([V(q.movimento.y + 0.06, 0.02), V(0.52, 0.12), V(0.72, 0.28), V(q.caixa.y - 0.02, q.caixa.z - 0.01)], 0.02, M.quadro)
  reta(mov, canoSelim, 0.024, M.quadro)
  reta(mov, V(q.roda, q.eixoTras, 0.05), 0.014, M.quadro); reta(mov, V(q.roda, q.eixoTras, -0.05), 0.014, M.quadro)
  reta(canoSelim, V(q.roda, q.eixoTras, 0.05), 0.012, M.quadro); reta(canoSelim, V(q.roda, q.eixoTras, -0.05), 0.012, M.quadro)
  reta(V(q.caixa.y - 0.16, q.caixa.z - 0.04), V(q.caixa.y + 0.04, q.caixa.z + 0.02), 0.03, M.quadro)
  // canote e selim de molas
  reta(canoSelim, V(q.selim.y - 0.05, q.selim.z), 0.012, M.aco)
  const selim = sombra(new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8), M.couro)); selim.scale.set(0.9, 0.32, 1.3); selim.position.set(0, q.selim.y - 0.02, q.selim.z); inclina.add(selim)
  for (const x of [-0.04, 0.04]) { const mola = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 5, 10), M.aco); mola.position.set(x, q.selim.y - 0.06, q.selim.z - 0.07); mola.rotation.y = Math.PI / 2; inclina.add(mola) }
  // para-lama traseiro, garupa e protetor de corrente
  const paraLama = (pai: THREE.Object3D, z: number, de: number, ate: number) => {
    const m = sombra(new THREE.Mesh(new THREE.TorusGeometry(q.roda + 0.02, 0.03, 4, 24, ate - de), M.creme))
    m.rotation.set(0, Math.PI / 2, 0); m.rotateZ(de); m.position.set(0, q.roda, z); m.scale.set(1, 1, 1.6)
    pai.add(m)
  }
  paraLama(inclina, q.eixoTras, Math.PI * 0.05, Math.PI * 0.85)
  const garupa = new THREE.Group(); inclina.add(garupa)
  for (const x of [-0.07, 0.07]) reta(V(q.roda + 0.1, q.eixoTras - 0.12, x), V(q.roda + 0.1, q.eixoTras + 0.26, x), 0.008, M.aco, garupa)
  for (const z of [-0.1, 0.05, 0.2]) reta(V(q.roda + 0.1, q.eixoTras + z, -0.07), V(q.roda + 0.1, q.eixoTras + z, 0.07), 0.006, M.aco, garupa)
  reta(V(q.roda + 0.1, q.eixoTras - 0.1, 0.07), V(q.roda, q.eixoTras, 0.06), 0.006, M.aco, garupa)
  reta(V(q.roda + 0.1, q.eixoTras - 0.1, -0.07), V(q.roda, q.eixoTras, -0.06), 0.006, M.aco, garupa)
  const protetor = sombra(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.62), M.quadro)); protetor.position.set(0.1, q.movimento.y + 0.02, (q.movimento.z + q.eixoTras) / 2 + 0.02); inclina.add(protetor)
  // descanso
  const descanso = new THREE.Group(); descanso.position.set(-0.06, q.movimento.y - 0.02, q.movimento.z - 0.18); inclina.add(descanso)
  reta(V(0, 0, 0), V(-0.03, -(q.movimento.y - 0.02), 0), 0.009, M.aco, descanso)

  // garfo e guidão: giram juntos no eixo de direção inclinado
  const direcao = new THREE.Group()
  direcao.position.set(0, q.caixa.y, q.caixa.z)
  direcao.rotation.x = q.anguloDirecao
  inclina.add(direcao)
  const garfo = new THREE.Group(); direcao.add(garfo)
  const local = (p: THREE.Vector3) => { direcao.updateMatrix(); return p.clone().applyMatrix4(direcao.matrix.clone().invert()) }
  const eixoF = local(V(q.roda, q.eixoFrente))
  for (const x of [-0.05, 0.05]) curva([V(-0.05, 0.0, x), eixoF.clone().add(V(0.12, 0.02, x)).multiplyScalar(0.5).add(V(0, 0, x * 0)), eixoF.clone().add(V(0, 0, x))], 0.014, M.quadro, garfo)
  const frente = roda(0); frente.position.copy(eixoF); garfo.add(frente); rodas.push(frente)
  const lamaF = new THREE.Group(); lamaF.position.copy(eixoF).sub(V(q.roda, 0)); garfo.add(lamaF)
  paraLama(lamaF, 0, Math.PI * 0.25, Math.PI * 1.05)
  // guidão curvado para trás (holandês), punhos de couro, campainha e farol
  const gTopo = local(V(q.guidao.y, q.guidao.z - 0.02))
  reta(V(0, 0, 0), gTopo, 0.016, M.aco, garfo)
  const punhoL = local(V(q.guidao.y, q.guidao.z, q.guidao.x)), punhoR = local(V(q.guidao.y, q.guidao.z, -q.guidao.x))
  curva([punhoR.clone().add(V(0, 0, 0.0)), gTopo.clone().add(V(0, 0, -0.12)), gTopo, gTopo.clone().add(V(0, 0, 0.12)), punhoL], 0.012, M.aco, garfo)
  for (const p of [punhoL, punhoR]) { const c = sombra(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), M.couro)); c.position.copy(p); c.rotation.z = Math.PI / 2; garfo.add(c) }
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.aco); bell.position.copy(punhoL).add(V(0.02, 0.0, -0.09)); garfo.add(bell)
  const farol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.06, 12), M.farol); farol.rotation.x = Math.PI / 2; farol.position.copy(local(V(q.caixa.y + 0.02, q.caixa.z + 0.1))); garfo.add(farol)
  // suporte da cesta (a cesta da padaria entra depois, se o modelo carregar)
  const suporteCesta = new THREE.Group(); suporteCesta.position.copy(local(V(q.caixa.y + 0.06, q.caixa.z + 0.2))); garfo.add(suporteCesta)
  reta(V(0, -0.02, 0), V(0, -0.02, -0.12), 0.008, M.aco, suporteCesta)
  void import('./modelo.ts').then(m => m.objeto('baker_basket', 0.3)).then(c => { if (c) { c.position.set(0, -0.04, 0.04); suporteCesta.add(c) } }).catch(() => {})

  // pedivela, coroa e pedais
  const pedivela = new THREE.Group(); pedivela.position.set(0, q.movimento.y, q.movimento.z); inclina.add(pedivela)
  const coroa = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 28), M.aco); coroa.rotation.y = Math.PI / 2; coroa.position.x = 0.07; pedivela.add(coroa)
  const pedalMesh: THREE.Mesh[] = []
  for (const lado of [1, -1]) {
    const braco = new THREE.Mesh(new THREE.BoxGeometry(0.018, q.pedivela, 0.026), M.aco)
    braco.position.set(lado * 0.085, (lado * q.pedivela) / 2, 0); pedivela.add(braco)
    const pedal = sombra(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.065), M.pneu))
    pedal.position.set(lado * q.pedalX, lado * q.pedivela, 0); pedivela.add(pedal); pedalMesh.push(pedal)
  }

  let ang = 0, ultimoRodado = 0, giroRoda = 0, guidao = 0
  const noGrupo = (o: THREE.Object3D, p: THREE.Vector3) => {
    g.updateMatrixWorld(true)
    return g.worldToLocal(o.localToWorld(p.clone()))
  }
  return {
    grupo: g,
    atualizar(e) {
      const d = e.rodado - ultimoRodado; ultimoRodado = e.rodado
      giroRoda += d / q.roda
      for (const r of rodas) r.rotation.x = giroRoda
      // pedivela só gira pedalando: roda livre deixa o pé parado (e a catraca canta)
      ang += (d / q.roda) * q.marcha * e.pedalando
      pedivela.rotation.x = ang
      for (const p of pedalMesh) p.rotation.x = -ang
      guidao = e.guidao
      // virar à direita (guidão +) gira o garfo para −X: em torno do eixo de direção, ângulo negativo
      direcao.rotation.set(q.anguloDirecao, 0, 0); direcao.rotateY(-guidao)
      inclina.rotation.z = e.inclinacao
    },
    estacionar(sim) {
      descanso.rotation.z = sim ? 0 : -1.3
      inclina.rotation.z = sim ? -0.1 : inclina.rotation.z
    },
    pedais() {
      return [1, -1].map(lado => {
        const a = ang + (lado === 1 ? 0 : Math.PI)
        return noGrupo(inclina, V(q.movimento.y + Math.cos(a) * q.pedivela + 0.04, q.movimento.z + Math.sin(a) * q.pedivela, lado * q.pedalX))
      }) as [THREE.Vector3, THREE.Vector3]
    },
    selim: () => noGrupo(inclina, V(q.selim.y, q.selim.z)),
    punhos: () => [noGrupo(garfo, punhoL), noGrupo(garfo, punhoR)],
    campainha: () => noGrupo(garfo, bell.position),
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
