// Deixa um personagem do acervo leve para a web: textura até 1024 px em WebP (malha intacta: quantizar
// com meshopt desmonta a pele no three.js, o teste de postura acusa o boneco virado e no ar).
// Uso: node leve.mjs entrada.glb saida.glb
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { textureCompress, meshopt, prune, dedup } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const [ent, sai] = process.argv.slice(2)
const doc = await io.read(ent)
await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 85 }))
await io.write(sai, doc)
