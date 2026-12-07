// Régua de autoria e mapa de vocabulário. Barato: não leia o conteúdo inteiro, pergunte aqui.
// Uso: npm run lexico                              resumo por cidade/nível + achados dos nós novos (sai 1 se houver)
//      npm run lexico -- <nó|cidade>               achados só dali (inclui nós antigos)
//      npm run lexico -- --tudo                    dívida dos nós antigos também
//      npm run lexico -- --mapa [cidade] [--nivel A1|A2|B1] [--json]
//                                                  cada palavra-alvo: encontros, vozes, se o jogador a diz;
//                                                  o que reusar, o que pedir e o que falta do núcleo de frequência
import { readFileSync, existsSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { DOSE_BROTO, DOSE_FIRME, ESTREIA_MIN, PORQUE, duplicadas, estreiasCurtas, lacunas, lerFreq, lerLemas, mapa, regua, resumo, temExcecaoFrequencia } from '../src/core/lexico.ts'
import { revSemPalavra } from '../src/core/rev.ts'
import { lerRegua } from './dados/regua.mjs'
import { LEVELS } from '../src/core/types.ts'

const dados = new URL('./dados/', import.meta.url)
const ler = f => readFileSync(new URL(f, dados), 'utf8')
const base = lerRegua() // regua-base.json (comum) + regua/<idioma>.json (nomes, referencia, semFrequencia)
const cidades = Object.values(world.cities).map(c => c.content)
const freqs = {}, lemas = {}
for (const c of cidades) {
  if (existsSync(new URL(`freq-${c.lang}.txt`, dados))) freqs[c.lang] ??= lerFreq(ler(`freq-${c.lang}.txt`))
  else if (temExcecaoFrequencia(base, c.lang)) console.log(`sem lista de frequência para "${c.lang}" (${c.id}): ${base.semFrequencia[c.lang]}`)
  else throw new Error(`Sem frequência nem exceção documentada para ${c.lang}`)
  if (existsSync(new URL(`lemas-${c.lang}.txt`, dados))) lemas[c.lang] ??= lerLemas(ler(`lemas-${c.lang}.txt`))
}
// Idioma com exceção `semFrequencia` (arz): o mapa e o resumo rodam com lista vazia (reencontro, dose, voz,
// fala própria continuam medidos); só a cobertura/raridade por frequência fica sem número.
const SEM_LISTA = new Map()
const freqDe = lang => freqs[lang] ?? (temExcecaoFrequencia(base, lang) ? SEM_LISTA : undefined)
const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined }
const tudo = args.includes('--tudo')
const alvo = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--nivel')
const mostra = as => {
  for (const a of as) console.log(`  ${a.cidade} ${a.nivel} ${a.no} · ${a.regra}: ${a.detalhe}`)
  for (const r of new Set(as.map(a => a.regra))) console.log(`  → ${r}: ${PORQUE[r]}`)
}
const lista = (xs, n = 14) => xs.length ? xs.slice(0, n).join(', ') + (xs.length > n ? ` … (+${xs.length - n})` : '') : '—'

if (args.includes('--mapa')) {
  const niveis = opt('--nivel') ? [opt('--nivel')] : ['A1']
  const saida = []
  for (const c of cidades.filter(c => freqDe(c.lang) && (!alvo || c.id === alvo))) for (const n of niveis) {
    const m = mapa(c, n, freqDe(c.lang)), l = lemas[c.lang] && freqs[c.lang] ? lacunas(c, n, freqs[c.lang], lemas[c.lang]) : null
    saida.push({ cidade: c.id, nivel: n, palavras: m, lacunas: l, referencia: base.referencia?.[c.lang]?.[n] })
  }
  if (args.includes('--json')) { console.log(JSON.stringify(saida, null, 1)); process.exit(0) }
  for (const { cidade, nivel, palavras: m, lacunas: l, referencia } of saida) {
    const por = d => m.filter(p => p.dose === d)
    console.log(`# ${cidade} ${nivel} · ${m.length} palavras-alvo em uso`)
    if (l) console.log(`Palavras diferentes nas falas: ${l.distintos}${referencia ? ` (ordem de grandeza do nível: ${referencia})` : ''} · dos ${l.n} lemas mais comuns do idioma aparecem ${l.presentes}`)
    console.log(`Dose de encontros escritos: semente (1–${DOSE_BROTO - 1}) ${por('semente').length} · broto (${DOSE_BROTO}–${DOSE_FIRME - 1}) ${por('broto').length} · firme (${DOSE_FIRME}+) ${por('firme').length}`)
    console.log(`Reusar na próxima cena (1 encontro só): ${lista(m.filter(p => p.encontros <= 1).map(p => p.palavra))}`)
    console.log(`Prontas para pedir ao jogador (${DOSE_BROTO - 1}+ encontros, nunca ditas): ${lista(m.filter(p => p.encontros >= DOSE_BROTO - 1 && !p.dita).map(p => p.palavra))}`)
    console.log(`Uma voz só (2+ encontros): ${lista(m.filter(p => p.encontros >= 2 && p.vozes === 1).map(p => p.palavra))}`)
    console.log(`Voltam sozinhas na boca de um morador (fala com rev:): ${lista(m.filter(p => p.volta).map(p => p.palavra))}`)
    console.log(`Parecidas com o português (mais leves): ${lista(m.filter(p => p.parecida).map(p => p.palavra))}`)
    console.log(`Raras no idioma (fora dos 6000 lemas; só valem se a cidade pede): ${lista(m.filter(p => !p.expressao && p.posto === undefined).map(p => p.palavra))}`)
    if (l) console.log(`Núcleo de frequência que ainda não aparece: ${lista(l.faltam, 30)}`)
    if (tudo) for (const p of m) console.log(`  ${p.palavra} · ${p.encontros} encontro(s) em ${p.cenas.length} cena(s), ${p.vozes} voz(es)${p.dita ? ', dita' : ''}${p.pedida ? ', pedida' : ''}${p.volta ? ', volta' : ''}${p.posto ? ` · posto ${p.posto}` : ''}`)
    console.log('')
  }
  process.exit(0)
}

if (alvo) {
  const as = regua(cidades, freqs, base, false).filter(a => a.no === alvo || a.cidade === alvo)
  console.log(as.length ? `Achados em ${alvo}:` : `Nada a corrigir em ${alvo}.`)
  mostra(as)
  process.exit(0)
}
for (const c of cidades) if (freqDe(c.lang)) for (const n of LEVELS) {
  const r = resumo(c, n, freqDe(c.lang), base.nomes[c.lang], base.nucleo?.[c.lang])
  const usadas = r.alvos.filter(a => a.cenas > 0)
  const uma = usadas.filter(a => a.cenas === 1).map(a => a.palavra), mudas = usadas.filter(a => !a.dita).map(a => a.palavra)
  const umaVoz = usadas.filter(a => a.cenas > 1 && a.vozes === 1).map(a => a.palavra)
  console.log(`${c.id} ${n}: ${r.cenas} cenas, ${r.falas} falas, ${r.mediaPorFala} palavras/fala, ${freqs[c.lang] ? `${r.cobertura}% na faixa do nível` : 'sem lista de frequência (cobertura não medida)'} · palavras-alvo em uso: ${usadas.length}, em um lugar só ${uma.length}, nunca ditas pelo jogador ${mudas.length}`)
  if (tudo && uma.length) console.log(`  um lugar só: ${uma.join(', ')}`)
  if (tudo && mudas.length) console.log(`  nunca ditas: ${mudas.join(', ')}`)
  if (tudo && umaVoz.length) console.log(`  uma voz só: ${umaVoz.join(', ')}`)
}
const repetidas = cidades.flatMap(c => duplicadas(c).map(d => `${c.id}: ${d}`))
if (repetidas.length) { console.log(`\nLexicon com entradas repetidas (junte numa só):`); for (const r of repetidas) console.log(`  ${r}`) }
const orfas = cidades.flatMap(c => revSemPalavra(c).map(f => `${c.id}: ${f}`))
if (orfas.length) { console.log(`\nFlag rev: sem palavra no lexicon (confira a grafia ou crie a entrada):`); for (const r of orfas) console.log(`  ${r}`) }
const curtas = estreiasCurtas(cidades, base)
if (curtas.length) {
  console.log(`\nPalavra nova com menos de ${ESTREIA_MIN} aparições no nível (uma vez só quase não fica):`)
  for (const e of curtas) console.log(`  ${e.cidade} ${e.nivel} · ${e.palavra}: ${e.aparicoes}`)
  console.log('  → repita em outra fala, numa resposta, num balão (`barks`) ou numa fala de volta (`rev:`); se a palavra não é alvo, troque por uma comum.')
  console.log('  → exceção consciente: scripts/dados/regua-base.json › sementesAceitas, com motivo.')
}
const novos = regua(cidades, freqs, base, !tudo)
console.log(novos.length ? `\n${tudo ? 'Achados (antigos e novos)' : 'Nós novos fora da régua'}: ${novos.length}` : '\nNós novos: dentro da régua.')
mostra(novos)
if (novos.length && !tudo) console.log('Exceção consciente: uma linha em scripts/dados/regua-base.json › excecoes, com motivo.')
console.log('Planejar vocabulário de um capítulo: npm run lexico -- --mapa (skill jogo-vocabulario).')
process.exitCode = (novos.length && !tudo) || repetidas.length || orfas.length || curtas.length ? 1 : 0
