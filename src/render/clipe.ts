import * as THREE from 'three'

const nomeOsso = (n: string) => n.replace(/^.*mixamorig:?/i, '').replace(/[:_]/g, '').toLowerCase()

function ossos(raiz: THREE.Object3D) {
  const m = new Map<string, THREE.Bone>()
  const colunas: THREE.Bone[] = []
  raiz.traverse(x => {
    if (!(x as THREE.Bone).isBone) return
    // a coluna muda de nome entre exportadores (Mixamo: Spine → Spine1 → Spine2; Meshy web:
    // Spine02 → Spine01 → Spine, de baixo para cima): vale a ordem a partir do quadril, não o nome
    if (/^spine\d*$/.test(nomeOsso(x.name))) { colunas.push(x as THREE.Bone); return }
    if (!m.has(nomeOsso(x.name))) m.set(nomeOsso(x.name), x as THREE.Bone)
  })
  const fundura = (b: THREE.Object3D) => { let d = 0; for (let p = b.parent; p; p = p.parent) d++; return d }
  colunas.sort((a, b) => fundura(a) - fundura(b)).forEach((b, i) => { const n = i ? `spine${i}` : 'spine'; if (!m.has(n)) m.set(n, b) })
  return m
}

/** Frente do personagem em repouso, no espaço do mundo: do calcanhar para os dedos. */
function frente(b: Map<string, THREE.Bone>) {
  const p = (n: string) => b.get(n)!.getWorldPosition(new THREE.Vector3())
  return p('lefttoebase').sub(p('leftfoot')).setY(0).normalize()
}

/**
 * Transfere um clipe entre esqueletos Mixamo com poses de repouso e eixos diferentes (Meshy → Tripo).
 * Para cada osso: alinha a direção de repouso do alvo à da fonte (e a frente do corpo à da fonte),
 * depois aplica a variação de rotação da fonte em relação ao repouso dela, no espaço do mundo.
 * Copiar a rotação local direto (o que parecia funcionar medindo só a direção dos ossos) torce a pele:
 * cabeça de lado e pernas coladas.
 */
export function retargetar(clip: THREE.AnimationClip, fonte: THREE.Object3D, alvo: THREE.Object3D): THREE.AnimationClip {
  // as medidas mexem nos ossos: guarda o repouso dos dois e devolve no fim
  const salvo: [THREE.Object3D, THREE.Vector3, THREE.Quaternion, THREE.Vector3][] = []
  for (const r of [fonte, alvo]) r.traverse(x => { if ((x as THREE.Bone).isBone) salvo.push([x, x.position.clone(), x.quaternion.clone(), x.scale.clone()]) })
  const restaurar = () => { for (const [x, p, q, e] of salvo) { x.position.copy(p); x.quaternion.copy(q); x.scale.copy(e) } fonte.updateMatrixWorld(true); alvo.updateMatrixWorld(true) }
  fonte.updateMatrixWorld(true); alvo.updateMatrixWorld(true)
  const bf = ossos(fonte), ba = ossos(alvo)
  // nome canônico de cada osso (a coluna é pela ordem, não pelo nome): use sempre este, nunca o nome cru
  const canon = new Map<THREE.Object3D, string>()
  for (const m of [bf, ba]) for (const [n, b] of m) canon.set(b, n)
  const cn = (o: THREE.Object3D) => canon.get(o) ?? nomeOsso(o.name)
  const qw = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion())
  const pw = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
  // giro do corpo inteiro: frente do alvo → frente da fonte
  const giro = new THREE.Quaternion().setFromUnitVectors(frente(ba), frente(bf))
  const nomes = [...ba.keys()].filter(n => bf.has(n))
  // filho de referência com o MESMO nome nos dois esqueletos (o quadril tem coluna e duas coxas:
  // pegar "o primeiro filho" de cada um alinhava a coluna de um com a coxa do outro)
  const prioridade = ['spine', 'neck', 'head', 'middle1']
  const filhoComum = (f: THREE.Bone, a: THREE.Bone): [THREE.Bone?, THREE.Bone?] => {
    const fs = f.children.filter(c => (c as THREE.Bone).isBone) as THREE.Bone[]
    const as = a.children.filter(c => (c as THREE.Bone).isBone) as THREE.Bone[]
    const comuns = as.filter(c => fs.some(x => cn(x) === cn(c)))
    comuns.sort((x, y) => {
      const px = prioridade.findIndex(p => cn(x).includes(p)), py = prioridade.findIndex(p => cn(y).includes(p))
      return (px < 0 ? 99 : px) - (py < 0 ? 99 : py)
    })
    const ca = comuns[0]
    return ca ? [fs.find(x => cn(x) === cn(ca)), ca] : [undefined, undefined]
  }
  const repF = new Map<string, THREE.Quaternion>(), repA = new Map<string, THREE.Quaternion>()
  for (const n of nomes) {
    const f = bf.get(n)!, a = ba.get(n)!
    repF.set(n, qw(f))
    let ra = giro.clone().multiply(qw(a))
    const [cf, ca] = filhoComum(f, a)
    if (cf && ca) {
      const df = pw(cf).sub(pw(f)).normalize()
      const da = pw(ca).sub(pw(a)).applyQuaternion(giro).normalize()
      if (df.lengthSq() > 0 && da.lengthSq() > 0) ra = new THREE.Quaternion().setFromUnitVectors(da, df).multiply(ra)
    }
    repA.set(n, ra)
  }
  // amostra a fonte nos tempos do clipe e monta as rotações locais do alvo
  const mixer = new THREE.AnimationMixer(fonte)
  const acao = mixer.clipAction(clip); acao.play()
  const tempos = new Set<number>()
  for (const t of clip.tracks) for (const x of t.times) tempos.add(x)
  const ts = [...tempos].sort((a, b) => a - b)
  const valores = new Map<string, number[]>(nomes.map(n => [n, []]))
  const mundo = new Map<string, THREE.Quaternion>()
  // ordem pai → filho
  const ordem: string[] = []
  alvo.traverse(x => { const n = cn(x); if ((x as THREE.Bone).isBone && valores.has(n) && ba.get(n) === x && !ordem.includes(n)) ordem.push(n) })
  for (const t of ts) {
    mixer.setTime(t); fonte.updateMatrixWorld(true)
    mundo.clear()
    for (const n of ordem) {
      const a = ba.get(n)!
      const delta = qw(bf.get(n)!).multiply(repF.get(n)!.clone().invert())
      const w = delta.multiply(repA.get(n)!)
      mundo.set(n, w)
      const pai = a.parent!
      const wp = (pai as THREE.Bone).isBone && mundo.has(cn(pai)) ? mundo.get(cn(pai))! : qw(pai)
      const local = wp.clone().invert().multiply(w)
      valores.get(n)!.push(local.x, local.y, local.z, local.w)
    }
  }
  acao.stop(); mixer.uncacheRoot(fonte)
  const trilhas: THREE.KeyframeTrack[] = ordem.map(n => new THREE.QuaternionKeyframeTrack(`${ba.get(n)!.name}.quaternion`, ts, valores.get(n)!))
  // quadril: oscilação vertical da fonte, na escala do alvo
  const hf = bf.get('hips'), ha = ba.get('hips')
  if (hf && ha) {
    const y0 = pw(hf).y, ya = pw(ha).y, k = ya / (y0 || 1), pos: number[] = []
    const mixer2 = new THREE.AnimationMixer(fonte); mixer2.clipAction(clip).play()
    const pai = ha.parent!, inv = new THREE.Matrix4().copy(pai.matrixWorld).invert()
    const base = pw(ha)
    for (const t of ts) {
      mixer2.setTime(t); fonte.updateMatrixWorld(true)
      const dy = (pw(hf).y - y0) * k
      const p = base.clone().add(new THREE.Vector3(0, dy, 0)).applyMatrix4(inv)
      pos.push(p.x, p.y, p.z)
    }
    mixer2.stopAllAction(); mixer2.uncacheRoot(fonte)
    trilhas.push(new THREE.VectorKeyframeTrack(`${ha.name}.position`, ts, pos))
  }
  const novo = new THREE.AnimationClip(clip.name, clip.duration, trilhas)
  // pernas de comprimento diferente fazem o pé flutuar ou afundar: o quadril desce/sobe o quanto
  // o dedo de apoio (o mais baixo) se afasta da altura que tem em repouso
  const toeE = ba.get('lefttoebase'), toeD = ba.get('righttoebase'), trilhaQ = trilhas.at(-1)
  if (toeE && toeD && hf && ha && trilhaQ instanceof THREE.VectorKeyframeTrack) {
    const repouso = Math.min(pw(toeE).y, pw(toeD).y)
    const m3 = new THREE.AnimationMixer(alvo); m3.clipAction(novo).play()
    let menor = Infinity
    for (const t of ts) { m3.setTime(t); alvo.updateMatrixWorld(true); menor = Math.min(menor, pw(toeE).y, pw(toeD).y) }
    m3.stopAllAction(); m3.uncacheRoot(alvo)
    const pai = ha.parent!, inv = new THREE.Matrix4().copy(pai.matrixWorld).invert()
    // em espaço local do pai, a translação equivalente a deslocar no mundo
    const o0 = new THREE.Vector3(0, 0, 0).applyMatrix4(inv), o1 = new THREE.Vector3(0, repouso - menor, 0).applyMatrix4(inv)
    const d = o1.sub(o0)
    const v = trilhaQ.values
    for (let i = 0; i < v.length; i += 3) { v[i] += d.x; v[i + 1] += d.y; v[i + 2] += d.z }
  }
  restaurar()
  return novo
}
