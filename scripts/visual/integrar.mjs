// Motor visual · passo 5: GLB do Tripo → public/modelos/<nome>.glb com frente medida, sha256 e linha no CREDITOS.md.
// Uso: node scripts/visual/integrar.mjs <arquivo.glb> <nome> "<procedência>" "<task → modelo>" [créditos gastos]
// Créditos (lidos na conta do Tripo, não estimados) vão junto do task → modelo no CREDITOS.md; triângulos saem no JSON.
// A procedência diz de onde veio o conceito (vault arte/cidades/<cidade>/…) e as referências (Commons, autor, licença).
import { copyFileSync, readFileSync, appendFileSync, existsSync, constants } from 'node:fs'
import { createHash } from 'node:crypto'
import { frente } from '../frente.mjs'
import { triangulosGlb } from './triangulos.mjs'
const [glb, nome, proc, tarefa, gastos] = process.argv.slice(2)
if (!tarefa) { console.error('uso: integrar.mjs <glb> <nome> "<procedência>" "<task → modelo>" [créditos gastos]'); process.exit(1) }
if (gastos !== undefined && !/^\d+(\.\d+)?$/.test(gastos)) { console.error(`créditos gastos deve ser número (veio "${gastos}")`); process.exit(1) }
const destino = `public/modelos/${nome}.glb`
const bytes = readFileSync(glb)
const sha = createHash('sha256').update(bytes).digest('hex')
const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
const linha = creditos.split('\n').find(l => l.startsWith(`| ${nome}.glb |`))
// Não sobrescrever um asset registrado: isso deixaria SHA/procedência antigos na tabela.
if ((linha && !linha.includes(sha)) || (existsSync(destino) &&
    (!linha || createHash('sha256').update(readFileSync(destino)).digest('hex') !== sha))) {
  console.error(`conflito em ${destino}: mantenha o ativo existente e revise os créditos antes de substituir`)
  process.exit(1)
}
// Medir e validar antes de escrever qualquer arquivo no acervo.
const triangulos = triangulosGlb(bytes)
if (triangulos <= 0) throw new Error('GLB sem triângulos')
const f = await frente(glb)
if (!existsSync(destino)) copyFileSync(glb, destino, constants.COPYFILE_EXCL)
if (!linha) appendFileSync('public/modelos/CREDITOS.md', `| ${nome}.glb | ${proc} | ${tarefa}${gastos === undefined ? '' : ` · ${gastos} créditos`} | ${sha} |\n`)
console.log(JSON.stringify({ nome, bytes: bytes.length, sha, triangulos, creditos: gastos === undefined ? null : Number(gastos), ...f }))
if (f.lado !== '+x') console.warn(`atenção: frente medida em ${f.lado}, não +x; ajuste o giro no mapa`)
