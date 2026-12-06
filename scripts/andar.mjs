// Medida numérica do "jeito de andar" de um clipe num modelo (sem navegador):
// balanço lateral do quadril, rolagem da bacia, largura do passo e giro do tronco, tudo na escala do modelo.
// Andar dito feminino/desfilado: quadril balança muito para os lados, bacia rola e os pés cruzam a linha.
// Uso: node scripts/andar.mjs <modelo> <pacote> <clipe>[,<clipe>...]
import * as THREE from 'three'
import { montar } from './elenco.mjs'

const nome = n => n.replace(/^.*mixamorig:?/i, '').toLowerCase()
export function jeitoDeAndar({ root, o }, clip) {
  const ossos = {}
  o.traverse(x => { if (x.isBone) ossos[nome(x.name)] ??= x })
  const h = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y
  const mixer = new THREE.AnimationMixer(o); mixer.clipAction(clip).play()
  const pw = b => b.getWorldPosition(new THREE.Vector3())
  const N = 48, lat = [], roll = [], largura = [], tronco = []
  for (let k = 0; k < N; k++) {
    mixer.setTime(clip.duration * k / N); root.updateMatrixWorld(true)
    const hip = pw(ossos.hips), e = pw(ossos.leftupleg), d = pw(ossos.rightupleg)
    lat.push(hip.x)
    // rolagem da bacia: inclinação da linha entre as coxas no plano frontal (x, y)
    roll.push(Math.atan2(e.y - d.y, Math.abs(e.x - d.x) || 1e-6) * 180 / Math.PI)
    const pe = pw(ossos.leftfoot), pd = pw(ossos.rightfoot)
    largura.push(pe.x - pd.x)
    const oe = pw(ossos.leftarm), od = pw(ossos.rightarm)
    tronco.push(Math.atan2(oe.z - od.z, oe.x - od.x) * 180 / Math.PI)
  }
  mixer.stopAllAction(); mixer.uncacheRoot(o)
  const amp = a => (Math.max(...a) - Math.min(...a)) / 2
  // largura: média da distância lateral entre os pés (negativa = pés cruzam a linha do corpo)
  const sinal = Math.sign(largura.reduce((s, x) => s + x, 0)) || 1
  return {
    quadrilLateral: +(amp(lat) / h).toFixed(4),
    bacia: +amp(roll).toFixed(1),
    passoLargura: +(largura.reduce((s, x) => s + x * sinal, 0) / N / h).toFixed(4),
    tronco: +amp(tronco).toFixed(1),
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [modelo, pacote, clipes] = process.argv.slice(2)
  const m = await montar({ modelo, altura: 1.74, clipes: pacote.split(',') })
  for (const c of clipes.split(',')) if (m.clipes.has(c)) console.log(c.padEnd(28), JSON.stringify(jeitoDeAndar(m, m.clipes.get(c))))
}
