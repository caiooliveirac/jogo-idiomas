// Motor visual · passo 5: GLB do Tripo → public/modelos/<nome>.glb com frente medida, sha256 e linha no CREDITOS.md.
// Uso: node scripts/visual/integrar.mjs <arquivo.glb> <nome> "<procedência>" "<task → modelo>"
// A procedência diz de onde veio o conceito (vault arte/cidades/<cidade>/…) e as referências (Commons, autor, licença).
import { copyFileSync, readFileSync, appendFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { frente } from '../frente.mjs'
const [glb, nome, proc, tarefa] = process.argv.slice(2)
if (!tarefa) { console.error('uso: integrar.mjs <glb> <nome> "<procedência>" "<task → modelo>"'); process.exit(1) }
const destino = `public/modelos/${nome}.glb`
copyFileSync(glb, destino)
const sha = createHash('sha256').update(readFileSync(destino)).digest('hex')
const f = await frente(destino)
const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
if (!creditos.includes(`| ${nome}.glb |`)) appendFileSync('public/modelos/CREDITOS.md', `| ${nome}.glb | ${proc} | ${tarefa} | ${sha} |\n`)
console.log(JSON.stringify({ nome, bytes: readFileSync(destino).length, sha, ...f }))
if (f.lado !== '+x') console.warn(`atenção: frente medida em ${f.lado}, não +x; ajuste o giro no mapa`)
