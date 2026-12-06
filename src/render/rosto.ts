// Pálpebras que piscam e boca que mexe ao falar, pintadas por cima do rosto do modelo e presas ao
// osso Head (os .glb não têm ossos de rosto). Dados em content/rostos.ts. Sem custo de modelo.
import * as THREE from 'three'
import type { RostoDef } from '../content/rostos.ts'

export interface Rosto { update(dt: number, falando: boolean): void }

const eixoZ = new THREE.Vector3(0, 0, 1)

function folha(geo: THREE.BufferGeometry, cor: string, pos: [number, number, number], normal: [number, number, number], afastar: number) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4 }))
  const n = new THREE.Vector3(...normal).normalize()
  m.position.set(...pos).addScaledVector(n, afastar)
  // virada para a normal da pele, mas de pé (sem girar no próprio plano, senão a boca fica torta)
  const x = new THREE.Vector3(0, 1, 0).cross(n).normalize()
  if (x.lengthSq() < 1e-6) m.quaternion.setFromUnitVectors(eixoZ, n)
  else m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n.clone().cross(x), n))
  m.visible = false
  return m
}

export function montarRosto(modelo: THREE.Object3D, def: RostoDef): Rosto | null {
  let head: THREE.Bone | null = null
  modelo.traverse(o => { if (!head && (o as THREE.Bone).isBone && /Head$/.test(o.name)) head = o as THREE.Bone })
  if (!head) return null
  const h = head as THREE.Bone
  // os números do conteúdo foram medidos no espaço local do osso Head: valem em qualquer escala do modelo
  const raiz = new THREE.Group(); raiz.name = 'rosto'
  h.add(raiz)
  const [rx, ry] = def.raioOlho
  const geoOlho = new THREE.CircleGeometry(1, 20); geoOlho.scale(rx * 1.4, ry * 1.3, 1)
  const geoCilio = new THREE.PlaneGeometry(rx * 2.4, ry * 0.22)
  const palpebras = def.olhos.flatMap(o => {
    const lid = folha(geoOlho, def.pele, o.centro, o.normal, 0.0035)
    const cilio = folha(geoCilio, def.cilios, [o.centro[0], o.centro[1] - ry * 0.15, o.centro[2]], o.normal, 0.0042)
    raiz.add(lid, cilio)
    return [lid, cilio]
  })
  const b = def.boca
  const geoBoca = new THREE.CircleGeometry(1, 24); geoBoca.scale(b.largura * 0.55, b.altura * 0.6, 1)
  const fechada = folha(geoBoca, def.pele, b.centro, b.normal, 0.004)
  const labio = folha(new THREE.PlaneGeometry(b.largura * 0.7, b.altura * 0.12), def.labio, b.centro, b.normal, 0.0048)
  raiz.add(fechada, labio)

  let proximaPiscada = 1.5 + Math.random() * 3, piscando = 0, fala = 0, abertaAte = 0
  return {
    update(dt, falando) {
      // piscar: 120 ms a cada 2–6 s, às vezes duas seguidas
      proximaPiscada -= dt
      if (proximaPiscada <= 0) { piscando = 0.12; proximaPiscada = 2 + Math.random() * 4; if (Math.random() < 0.15) proximaPiscada = 0.25 }
      piscando = Math.max(0, piscando - dt)
      for (const p of palpebras) p.visible = piscando > 0
      // falar: alterna a boca pintada (aberta) com a boca fechada, em sílabas de 90–200 ms
      if (falando) {
        fala -= dt
        if (fala <= 0) { abertaAte = Math.random() < 0.55 ? 1 : 0; fala = 0.09 + Math.random() * 0.11 }
        fechada.visible = labio.visible = abertaAte === 0
      } else fechada.visible = labio.visible = false
    },
  }
}
