// A cabeça olha para o alvo dentro dos limites, não torce além deles, e o pé não sai do lugar.
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { vivacidade, jeitos, limites } from './vivacidade.ts'
import { elenco } from '../content/elenco.ts'
// @ts-expect-error script .mjs sem tipos
import { montar } from '../../scripts/elenco.mjs'

const nome = (n: string) => n.replace(/^.*mixamorig:?/i, '').replace(/[:_]/g, '').toLowerCase()

describe('vivacidade: olhar, respiração e postura sobre o clipe', () => {
  for (const id of ['heroi', 'hug', 'meier', 'mia'] as const) {
    it(`${id}: a cabeça vira para o alvo (erro ≤ 12° dentro dos limites), trava atrás das costas e os pés não mexem`, async () => {
      const m = await montar(elenco[id])
      const mixer = new THREE.AnimationMixer(m.o)
      mixer.clipAction(m.clipes.get(elenco[id].gestos.ocioso[0])).play()
      const ossos: Record<string, THREE.Object3D> = {}
      m.root.traverse((x: THREE.Object3D) => { if ((x as THREE.Bone).isBone) ossos[nome(x.name)] ??= x })
      const pw = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
      const qw = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion())
      const v = vivacidade(m.root, { ...jeitos.normal, atencao: 1, rapidez: 50 }, 0)!
      for (const [graus, alto] of [[0, 1.5], [40, 1.6], [-55, 1.2], [60, 2.2]] as const) {
        const ang = THREE.MathUtils.degToRad(graus)
        const alvo = new THREE.Vector3(Math.sin(ang) * 3, alto, Math.cos(ang) * 3)
        // volta a olhar em frente antes de medir a base (o caso anterior deixou a cabeça virada)
        for (let i = 0; i < 30; i++) { mixer.setTime(1); m.root.updateMatrixWorld(true); v.update(1 / 30, null, false) }
        m.root.updateMatrixWorld(true)
        const antes = qw(ossos.head), peAntes = pw(ossos.leftfoot)
        // na rapidez 50/s, 30 quadros chegam ao alvo
        for (let i = 0; i < 30; i++) { mixer.setTime(1); m.root.updateMatrixWorld(true); v.update(1 / 30, alvo, false) }
        const delta = qw(ossos.head).multiply(antes.invert())
        // direção do olhar = frente do corpo girada pelo delta da cabeça; comparar com a direção do olho ao alvo
        const olho = pw(ossos.head)
        const olhar = new THREE.Vector3(0, 0, 1).applyQuaternion(delta)
        const quer = alvo.clone().sub(olho).normalize()
        const guinadaQuer = Math.atan2(quer.x, quer.z), guinadaFeita = Math.atan2(olhar.x, olhar.z)
        expect(Math.abs(guinadaFeita - guinadaQuer) * 180 / Math.PI, `${id} ${graus}° guinada`).toBeLessThanOrEqual(12)
        expect(pw(ossos.leftfoot).distanceTo(peAntes), `${id} pé`).toBeLessThan(0.005)
      }
      // alvo atrás: não torce o pescoço
      const atras = new THREE.Vector3(0, 1.5, -3)
      for (let i = 0; i < 30; i++) { mixer.setTime(1); m.root.updateMatrixWorld(true); v.update(1 / 30, atras, false) }
      expect(Math.abs(v.olhar().guinada)).toBeLessThanOrEqual(limites.guinada)
      expect(Math.abs(v.olhar().guinada)).toBeLessThan(0.05)
    }, 240_000)
  }
  it('clipe parado (mixer não reescreve o osso): a cabeça não acumula giro de um quadro para o outro', async () => {
    const m = await montar(elenco.hug)
    const mixer = new THREE.AnimationMixer(m.o)
    mixer.clipAction(m.clipes.get('Idle')).play()
    const head = (() => { let h: THREE.Object3D | undefined; m.root.traverse((x: THREE.Object3D) => { if ((x as THREE.Bone).isBone && /Head$/.test(x.name)) h ??= x }); return h! })()
    const v = vivacidade(m.root, { ...jeitos.normal, respiracao: 0 }, 0)!
    const alvo = new THREE.Vector3(1, 1.5, 3)
    const ang: number[] = []
    mixer.setTime(1)
    for (let i = 0; i < 120; i++) { mixer.setTime(1); m.root.updateMatrixWorld(true); v.update(1 / 30, alvo, false); ang.push(head.getWorldQuaternion(new THREE.Quaternion()).y) }
    expect(Math.abs(ang[119] - ang[60])).toBeLessThan(1e-3)
  }, 240_000)
})
