// Gera scripts/dados/freq-<lang>.txt e lemas-<lang>.txt a partir de um pacote do legado `idiomas`
// (src/data/lang/packs/<lang>.json; repo arquivado, leitura pública). Reproduz exatamente as listas de/fr.
// Uso: node scripts/freq-do-legado.mjs <caminho/do/pack.json>
import { readFileSync, writeFileSync } from 'node:fs'
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const idx = new Map(d.lemmas.map((l, i) => [l, i]))
const res = new Map()
d.forms.forEach((f, i) => {
  const li = d.fl[i] >= 0 ? d.fl[i] : idx.get(f)
  if (li !== undefined && li < 6000 && !res.has(f.toLowerCase())) res.set(f.toLowerCase(), li + 1)
})
for (const [l, i] of idx) if (i < 6000 && !res.has(l.toLowerCase())) res.set(l.toLowerCase(), i + 1)
const dados = new URL('./dados/', import.meta.url)
writeFileSync(new URL(`freq-${d.lang}.txt`, dados), [...res].map(([k, v]) => `${k} ${v}`).join('\n') + '\n')
writeFileSync(new URL(`lemas-${d.lang}.txt`, dados), d.lemmas.slice(0, 3000).map((l, i) => `${l} ${d.pos[i]}`).join('\n') + '\n')
console.log(`freq-${d.lang}.txt: ${res.size} formas · lemas-${d.lang}.txt: 3000`)
