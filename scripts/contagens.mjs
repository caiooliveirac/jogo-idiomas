// Contagens por cidade conferidas pelos testes (src/content/contagens/<cidade>.ts, docs/zonas.md).
// Uso: npm run contagens                       mostra o medido × o registrado de cada cidade
//      npm run contagens -- <cidade> --gravar  grava o medido no arquivo SÓ dessa cidade (depois de conferir que a mudança é a esperada)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { rpg } from '../src/content/rpg.ts'
import { QUESTS } from '../src/content/desafios.ts'
import { LEVELS } from '../src/core/types.ts'
import { varrerMundoPrimeiroBotao } from '../src/core/turista.ts'
import { validateWorldContent } from '../src/core/validar-conteudo.ts'
import { CONTAGENS } from '../src/content/contagens/index.ts'

const args = process.argv.slice(2)
const alvo = args.find(a => !a.startsWith('--'))
const mp3 = readdirSync(new URL('../public/voz/', import.meta.url)).filter(f => f.endsWith('.mp3'))
const turista = {}
for (const r of varrerMundoPrimeiroBotao(world, LEVELS, { rpg })) turista[r.cidade] = (turista[r.cidade] ?? 0) + 1
const cidades = Object.fromEntries(validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3 }).cities.map(c => [c.cityId, c]))
const medido = c => ({ turista: turista[c] ?? 0, npcsUteis: cidades[c]?.npcsUteis ?? 0, figurantes: cidades[c]?.figurantes ?? 0 })

let diferente = false
for (const c of Object.keys(CONTAGENS)) {
  if (alvo && c !== alvo) continue
  const m = medido(c), reg = CONTAGENS[c]
  const difs = Object.keys(m).filter(k => m[k] !== reg[k])
  if (difs.length) diferente = true
  console.log(`${c.padEnd(11)} ${difs.length ? '≠' : '='} ` + Object.keys(m).map(k => `${k} ${m[k]}${m[k] !== reg[k] ? ` (registrado ${reg[k]})` : ''}`).join(' · '))
  if (args.includes('--gravar') && alvo === c && difs.length) {
    const arq = new URL(`../src/content/contagens/${c}.ts`, import.meta.url)
    let s = readFileSync(arq, 'utf8')
    for (const k of difs) s = s.replace(new RegExp(`(\\n  ${k}: )\\d+`), `$1${m[k]}`)
    writeFileSync(arq, s)
    console.log(`  gravado em src/content/contagens/${c}.ts (atualize o comentário de quem entrou)`)
  }
}
if (args.includes('--gravar') && !alvo) { console.log('--gravar exige a cidade (uma zona por vez)'); process.exit(2) }
process.exit(diferente && !args.includes('--gravar') ? 1 : 0)
