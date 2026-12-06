// Régua de autoria: a cena cabe no nível, recicla palavras e pede fala própria? Barato: não leia o conteúdo inteiro.
// Uso: npm run lexico                      resumo por cidade/nível + achados dos nós novos (sai 1 se houver)
//      npm run lexico -- <nó|cidade>       achados e palavras-alvo só dali (inclui nós antigos)
//      npm run lexico -- --tudo            dívida dos nós antigos também
import { readFileSync, existsSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { PORQUE, lerFreq, regua, resumo } from '../src/core/lexico.ts'
import { LEVELS } from '../src/core/types.ts'

const dados = new URL('./dados/', import.meta.url)
const base = JSON.parse(readFileSync(new URL('regua-base.json', dados), 'utf8'))
const cidades = Object.values(world.cities).map(c => c.content)
const freqs = {}
for (const c of cidades) {
  const f = new URL(`freq-${c.lang}.txt`, dados)
  if (existsSync(f)) freqs[c.lang] ??= lerFreq(readFileSync(f, 'utf8'))
  else console.log(`sem lista de frequência para "${c.lang}" (${c.id}): veja scripts/dados/FONTES.md`)
}
const args = process.argv.slice(2)
const tudo = args.includes('--tudo')
const alvo = args.find(a => !a.startsWith('--'))
const mostra = as => {
  for (const a of as) console.log(`  ${a.cidade} ${a.nivel} ${a.no} · ${a.regra}: ${a.detalhe}`)
  for (const r of new Set(as.map(a => a.regra))) console.log(`  → ${r}: ${PORQUE[r]}`)
}

if (alvo) {
  const as = regua(cidades, freqs, base, false).filter(a => a.no === alvo || a.cidade === alvo)
  console.log(as.length ? `Achados em ${alvo}:` : `Nada a corrigir em ${alvo}.`)
  mostra(as)
  process.exit(0)
}
for (const c of cidades) if (freqs[c.lang]) for (const n of LEVELS) {
  const r = resumo(c, n, freqs[c.lang], base.nomes[c.lang])
  const usadas = r.alvos.filter(a => a.cenas > 0)
  const uma = usadas.filter(a => a.cenas === 1).map(a => a.palavra), mudas = usadas.filter(a => !a.dita).map(a => a.palavra)
  const umaVoz = usadas.filter(a => a.cenas > 1 && a.vozes === 1).map(a => a.palavra)
  console.log(`${c.id} ${n}: ${r.cenas} cenas, ${r.falas} falas, ${r.mediaPorFala} palavras/fala, ${r.cobertura}% na faixa do nível · palavras-alvo em uso: ${usadas.length}, em um lugar só ${uma.length}, nunca ditas pelo jogador ${mudas.length}`)
  if (tudo && uma.length) console.log(`  um lugar só: ${uma.join(', ')}`)
  if (tudo && mudas.length) console.log(`  nunca ditas: ${mudas.join(', ')}`)
  if (tudo && umaVoz.length) console.log(`  uma voz só: ${umaVoz.join(', ')}`)
}
const novos = regua(cidades, freqs, base, !tudo)
console.log(novos.length ? `\n${tudo ? 'Achados (antigos e novos)' : 'Nós novos fora da régua'}: ${novos.length}` : '\nNós novos: dentro da régua.')
mostra(novos)
if (novos.length && !tudo) console.log('Exceção consciente: uma linha em scripts/dados/regua-base.json › excecoes, com motivo.')
process.exitCode = novos.length && !tudo ? 1 : 0
