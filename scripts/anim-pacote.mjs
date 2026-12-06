// Junta GLBs de animação do Meshy num pacote só de esqueleto + clipes (sem malha nem textura).
// Ferramenta de produção, fora do build: precisa de @gltf-transform/{core,extensions,functions} e meshoptimizer
// instalados à parte (no magalu: ~/git/.ferramentas-gltf). Uso: node anim-pacote.mjs saida.glb entrada1.glb [entrada2.glb ...]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, resample, dedup, meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const [saida, primeira, ...resto] = process.argv.slice(2)
const doc = await io.read(primeira)
const root = doc.getRoot()
const porNome = new Map(root.listNodes().map(n => [n.getName(), n]))
for (const f of resto) {
  const outro = await io.read(f)
  for (const a of outro.getRoot().listAnimations()) {
    const nova = doc.createAnimation(a.getName())
    for (const c of a.listChannels()) {
      const alvo = porNome.get(c.getTargetNode()?.getName())
      if (!alvo) continue
      const s = c.getSampler()
      const ns = doc.createAnimationSampler().setInterpolation(s.getInterpolation())
        .setInput(doc.createAccessor().setArray(s.getInput().getArray().slice()).setType('SCALAR'))
        .setOutput(doc.createAccessor().setArray(s.getOutput().getArray().slice()).setType(s.getOutput().getType()))
      nova.addSampler(ns).addChannel(doc.createAnimationChannel().setTargetNode(alvo).setTargetPath(c.getTargetPath()).setSampler(ns))
    }
  }
}
// tira malha, pele e textura: o jogo só lê os ossos e os clipes
for (const n of root.listNodes()) { if (n.getMesh()) n.setMesh(null); }
for (const m of root.listMeshes()) m.dispose()
for (const m of root.listMaterials()) m.dispose()
for (const t of root.listTextures()) t.dispose()
// o retarget lê só rotação dos ossos e a posição do quadril: escala e translação dos outros são peso morto
for (const a of root.listAnimations()) for (const c of a.listChannels()) {
  const p = c.getTargetPath(), n = c.getTargetNode()?.getName() ?? ''
  if (p === 'scale' || (p === 'translation' && !/Hips$/.test(n))) { const s = c.getSampler(); c.dispose(); s.dispose() }
}
// escala do nó raiz também não importa: retarget mede no espaço do mundo
await doc.transform(dedup(), resample({ tolerance: 1e-4 }), prune({ keepLeaves: true, propertyTypes: ["Mesh","Material","Texture","Primitive","Accessor","AnimationSampler","Buffer"] }), meshopt({ encoder: MeshoptEncoder, level: "medium" }))
for (const e of root.listExtensionsUsed()) if (!/meshopt/.test(e.extensionName)) e.dispose()
await io.write(saida, doc)
console.log(saida, root.listAnimations().map(a => a.getName()).join(','))
