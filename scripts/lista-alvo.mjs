// Gera a lista-alvo de palavras de um nível (src/content/lista-alvo/<lang>-<nivel>.json) a partir do pacote de
// vocabulário do legado (acervo/legado-idiomas/vocabulario/<lang>/) e do léxico das cidades do idioma.
// Mesma receita para qualquer idioma com pacote: curadoria do nível se houver, senão as mais frequentes com glosa PT.
// Uso: node scripts/lista-alvo.mjs <lang> [--nivel A1] [--tamanho 650] [--pacote dir] [--checar]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { vocabKey } from '../src/core/vocab.ts'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const lang = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!lang) { console.error('uso: node scripts/lista-alvo.mjs <lang> [--nivel A1] [--tamanho 650]'); process.exit(2) }
const nivel = opt('--nivel', 'A1')
const tamanho = Number(opt('--tamanho', nivel === 'A1' ? 650 : 1300))
const dir = new URL(`../${opt('--pacote', `acervo/legado-idiomas/vocabulario/${lang}`)}/`, import.meta.url)
const saida = new URL(`../src/content/lista-alvo/${lang}-${nivel.toLowerCase()}.json`, import.meta.url)

const p = JSON.parse(readFileSync(new URL('pacote.json', dir), 'utf8'))
const lx = existsSync(new URL('lexico.json', dir)) ? JSON.parse(readFileSync(new URL('lexico.json', dir), 'utf8')) : { sn: {}, sources: [] }
const idx = new Map(p.lemmas.map((l, i) => [l, i]))
const chave = l => vocabKey(lang, l)
const porChave = new Map()
p.lemmas.forEach((l, i) => { const k = chave(l); if (!porChave.has(k)) porChave.set(k, i) })

// Formas flexionadas de cada lema (para casar com o que aparece nas falas).
const formas = new Map()
p.forms.forEach((f, i) => {
  const li = p.fl[i] >= 0 ? p.fl[i] : idx.get(f)
  if (li === undefined) return
  const xs = formas.get(li) ?? []
  if (xs.length < 6 && f !== p.lemmas[li] && !xs.includes(f)) xs.push(f)
  formas.set(li, xs)
})
// Frase do Tatoeba com tradução PT, uma por lema (CC BY 2.0 FR; autor e id guardados para o crédito).
const exemplo = new Map()
for (const [li, de, pt, l2, id, autor] of p.tx ?? []) if (l2 === 'pt' && !exemplo.has(li)) exemplo.set(li, [de, pt, id, autor])

const glosaPt = l => {
  const s = (lx.sn?.[l] ?? []).find(x => x[2] === 'pt')
  return s ? s[1].slice(0, 2).join(', ') : ''
}
const artigo = li => ({ m: 'der', f: 'die', n: 'das' })[p.g?.[li]] ?? ''

// Palavras que o jogo já ensina (léxico das cidades do idioma), uma palavra só, presentes no pacote.
const doJogo = new Map()
for (const c of Object.values(world.cities)) {
  if (c.content.lang !== lang) continue
  for (const w of c.content.lexicon ?? []) {
    const k = chave(w.de)
    if (k.split(':')[1].includes(' ')) continue
    const li = porChave.get(k)
    if (li !== undefined && !doJogo.has(li)) doJogo.set(li, w.pt)
  }
}

// Com curadoria (scripts/dados/curadoria-<lang>-<nivel>.tsv: forma de dicionário TAB glosa PT), a lista é ela;
// o pacote só dá posto, formas e frase. Sem curadoria: lemas mais frequentes com glosa PT do léxico (glosas ruidosas).
const ARTIGO = /^(der|die|das)\s+(.+)$/
const curadoria = new URL(`dados/curadoria-${lang}-${nivel.toLowerCase()}.tsv`, import.meta.url)
const linhas = []
if (existsSync(curadoria)) {
  for (const ln of readFileSync(curadoria, 'utf8').split('\n')) {
    if (!ln.trim() || ln.startsWith('#')) continue
    const [forma, pt] = ln.split('\t')
    const m = lang === 'de' ? forma.match(ARTIGO) : null
    const l = m ? m[2] : forma
    const li = idx.get(l) ?? idx.get(l.replace(/ß/g, 'ss')) ?? porChave.get(chave(l))
    // fora dos lemas (danke, später, alles): posto aproximado pela forma, para a fila de novas não as deixar por último
    const fi = li === undefined ? p.forms.findIndex(f => f.toLowerCase() === l.toLowerCase()) : -1
    linhas.push({ l, a: m?.[1], pt, li, rf: fi >= 0 ? fi + 1 : undefined })
  }
} else {
  for (const li of [...doJogo.keys()]) linhas.push({ l: p.lemmas[li], a: artigo(li) || undefined, pt: doJogo.get(li), li })
  for (let li = 0; li < p.lemmas.length && linhas.length < tamanho; li++) {
    const pt = glosaPt(p.lemmas[li])
    if (p.pos[li] !== 'X' && pt && !linhas.some(x => x.li === li)) linhas.push({ l: p.lemmas[li], a: artigo(li) || undefined, pt, li })
  }
}
const repetidas = linhas.map(x => chave(x.l)).filter((k, i, a) => a.indexOf(k) !== i)
if (repetidas.length) { console.error(`mesma chave de vocabulário duas vezes (junte as glosas): ${repetidas.join(', ')}`); process.exit(1) }
const semPosto = linhas.filter(x => x.li === undefined && !x.rf).map(x => x.l)
const posto = x => (x.li !== undefined ? x.li + 1 : x.rf ?? 1e9)
linhas.sort((a, b) => posto(a) - posto(b))

const lista = {
  v: 1, lang, nivel, versao: `${lang}-${nivel.toLowerCase()}-${p.built}`,
  criterio: existsSync(curadoria)
    ? `curadoria scripts/dados/curadoria-${lang}-${nivel.toLowerCase()}.tsv (temas do ${nivel}, conferida contra a frequência); glosas nossas`
    : `léxico das cidades + lemas mais frequentes com glosa PT, até ${tamanho} (glosas automáticas, revisar)`,
  fontes: [...p.sources.filter(s => ['wordfreq', 'ud', 'tatoeba'].includes(s.id))]
    .map(s => ({ id: s.id, nome: s.name, licenca: s.license, url: s.url })),
  palavras: linhas.map(({ l, a, pt, li, rf }) => ({
    l, ...(a ? { a } : {}), pt, ...(li !== undefined ? { c: p.pos[li], r: li + 1 } : rf ? { r: rf } : {}),
    ...(li !== undefined && formas.get(li)?.length ? { f: formas.get(li) } : {}),
    ...(li !== undefined && exemplo.has(li) ? { ex: exemplo.get(li) } : {}), ...(li !== undefined && doJogo.has(li) ? { jogo: 1 } : {}),
  })),
}
const txt = JSON.stringify(lista) + '\n'
if (args.includes('--checar')) {
  const atual = existsSync(saida) ? readFileSync(saida, 'utf8') : ''
  if (atual !== txt) { console.error(`lista-alvo ${lang} ${nivel} desatualizada: rode node scripts/lista-alvo.mjs ${lang}`); process.exit(1) }
  console.log(`lista-alvo ${lang} ${nivel}: em dia`)
} else {
  mkdirSync(new URL('../src/content/lista-alvo/', import.meta.url), { recursive: true })
  writeFileSync(saida, txt)
  const comEx = lista.palavras.filter(w => w.ex).length
  const doJ = lista.palavras.filter(w => w.jogo).length
  console.log(`${lang} ${nivel}: ${lista.palavras.length} palavras (${doJ} já no jogo, ${comEx} com frase, ${semPosto.length} fora do pacote: ${semPosto.slice(0, 12).join(', ')}) · ${Buffer.byteLength(txt)} B`)
}
