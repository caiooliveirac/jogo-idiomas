// A pose de quem pedala, calculada na hora sobre o clipe parado: pé no pedal, mão no guidão e
// quadril no selim, em toda a volta da pedivela, para o herói e para os moradores adultos.
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { bicicleta, ciclista, medidas } from './bicicleta.ts'
import { elenco } from '../content/elenco.ts'
// @ts-expect-error script .mjs sem tipos
import { montar } from '../../scripts/elenco.mjs'

const nome = (n: string) => n.replace(/^.*mixamorig:?/i, '').replace(/[:_]/g, '').toLowerCase()

describe('bicicleta: pose de quem pedala', () => {
  for (const id of ['heroi', 'joris', 'lena'] as const) {
    it(`${id}: pé ≤ 4 cm do pedal, mão ≤ 6 cm do guidão e quadril no selim em toda a volta, virando e inclinando`, async () => {
      const m = await montar(elenco[id])
      const bike = bicicleta(medidas(m.root))
      const cena = new THREE.Group(); cena.add(bike.grupo); cena.add(m.root)
      const mixer = new THREE.AnimationMixer(m.o)
      mixer.clipAction(m.clipes.get(elenco[id].gestos.ocioso[0])).play()
      const rider = ciclista(m.root)!
      expect(rider).toBeTruthy()
      const ossos: Record<string, THREE.Object3D> = {}
      m.root.traverse((x: THREE.Object3D) => { if ((x as THREE.Bone).isBone) ossos[nome(x.name)] ??= x })
      const pw = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
      let pe = 0, mao = 0, quadril = 0, rodado = 0
      for (let k = 0; k < 12; k++) {
        // 1/12 de volta do pedal, com o guidão virando e a bicicleta inclinando como numa curva
        rodado += (2 * Math.PI * 0.35) / 0.42 / 12
        bike.atualizar({ rodado, pedalando: 1, guidao: 0.3 * Math.sin(k), inclinacao: 0.3 * Math.sin(k) })
        m.root.position.set(0, 0, 0)
        mixer.setTime(0.1 * k); cena.updateMatrixWorld(true)
        const L = (v: THREE.Vector3) => bike.grupo.localToWorld(v.clone())
        const [pE, pD] = bike.pedais().map(L), [gE, gD] = bike.punhos().map(L)
        rider.posar({ selim: L(bike.selim()), pedais: [pE, pD], punhos: [gE, gD], frente: new THREE.Vector3(0, 0, 1) })
        cena.updateMatrixWorld(true)
        pe = Math.max(pe, pw(ossos.leftfoot).distanceTo(pE), pw(ossos.rightfoot).distanceTo(pD))
        mao = Math.max(mao, pw(ossos.lefthand).distanceTo(gE), pw(ossos.righthand).distanceTo(gD))
        const q = pw(ossos.leftupleg).add(pw(ossos.rightupleg)).multiplyScalar(0.5)
        quadril = Math.max(quadril, q.distanceTo(L(bike.selim())))
      }
      expect(pe, 'pé').toBeLessThanOrEqual(0.04)
      expect(mao, 'mão').toBeLessThanOrEqual(0.06)
      expect(quadril, 'quadril').toBeLessThanOrEqual(0.01)
    }, 60_000)
  }
})
