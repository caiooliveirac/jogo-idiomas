import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// O GLB contém a pose de repouso. As articulações acompanham a distância real
// percorrida pelo ator, inclusive quando ele para no meio da missão.
export async function carregarLena(parent: THREE.Group, fallback: THREE.Group) {
  const { scene } = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'modelos/lena.glb')
  const box = new THREE.Box3().setFromObject(scene, true)
  const altura = new THREE.Box3().setFromObject(fallback, true).getSize(new THREE.Vector3()).y
  const scale = altura / (box.max.y - box.min.y)
  scene.scale.multiplyScalar(scale)
  scene.position.y -= scale * box.min.y
  scene.updateMatrixWorld(true)
  scene.traverse(obj => { if (obj instanceof THREE.Mesh) obj.castShadow = true })

  function articulation(name: string) {
    const joint = scene.getObjectByName(name)!
    const rest = joint.quaternion.clone()
    const inverse = joint.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()
    const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(inverse)
    return (angle: number) => joint.quaternion.setFromAxisAngle(axis, angle).multiply(rest)
  }
  const legs = [articulation('LeftUpLeg'), articulation('RightUpLeg')]
  const knees = [articulation('LeftLeg'), articulation('RightLeg')]
  const arms = [articulation('LeftArm'), articulation('RightArm')]
  parent.add(scene)
  fallback.visible = false
  let phase = 0, weight = 0
  return (distance: number, dt: number, gesture: number | undefined) => {
    const walking = distance > 0.0001 && distance < 1.3
    if (walking) phase += distance * 2 * Math.PI / (altura * 0.8)
    weight = THREE.MathUtils.damp(weight, walking ? 1 : 0, 16, dt)
    for (let i = 0; i < 2; i++) {
      const swing = Math.sin(phase + i * Math.PI) * weight
      legs[i](-0.45 * swing)
      knees[i](Math.max(0, -swing) * 0.55)
      arms[i](i === 1 && gesture !== undefined ? gesture : 0.3 * swing)
    }
  }
}
