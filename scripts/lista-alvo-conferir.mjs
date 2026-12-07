// Verificação cruzada de um esqueleto a1/<lang>.txt contra o léxico aberto do repo legado (Open Multilingual
// Wordnet com glosas PT/EN): para cada conceito, a palavra escolhida tem um sentido que bate com a glosa?
// Divergência quase sempre é sinônimo ou homógrafo; serve para achar troca de sentido, não para reprovar.
// uso: node scripts/lista-alvo-conferir.mjs <lang> --legado <clone do repo idiomas> [-v] [--nivel a1]
import { readFileSync } from 'node:fs'
const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const lang = args.find((a, i) => !a.startsWith('-') && !args[i - 1]?.startsWith('--'))
const legado = opt('--legado'), nivel = opt('--nivel', 'a1')
if (!lang || !legado) { console.error('uso: node scripts/lista-alvo-conferir.mjs <lang> --legado <dir> [-v]'); process.exit(2) }
const dados = new URL('./dados/', import.meta.url)
const linhas = u => readFileSync(u, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))
const con = linhas(new URL(`conceitos-${nivel}.tsv`, dados)).map(l => l.split('\t'))
const en = linhas(new URL(`${nivel}/en.txt`, dados)), vals = linhas(new URL(`${nivel}/${lang}.txt`, dados))
const sn = JSON.parse(readFileSync(`${legado}/src/data/lang/lex/${lang}.json`, 'utf8')).sn
const toks = s => new Set(s.normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2))
let ok = 0, diverge = 0, sem = 0
const rel = []
con.forEach(([id, pt], i) => {
  const v = vals[i]
  if (!v || v === '-') return
  const sentidos = v.split('|').flatMap(f => [...(sn[f.trim()] ?? []), ...(sn[f.trim().toLowerCase()] ?? [])])
  if (!sentidos.length) { sem++; return }
  const quer = new Set([...toks(pt), ...toks(en[i].replaceAll('|', ' '))])
  if (sentidos.some(s => s[1].some(g => [...toks(g)].some(t => quer.has(t))))) ok++
  else { diverge++; rel.push(`  ${id.padEnd(18)} ${v.padEnd(24)} (${pt}) léxico: ${sentidos.slice(0, 3).map(s => s[1].slice(0, 3).join(', ')).join('; ')}`) }
})
console.log(`${lang} ${nivel}: confere ${ok} · diverge ${diverge} · sem verbete ${sem}`)
if (args.includes('-v')) console.log(rel.join('\n'))
