// Gera scripts/dados/freq-arz.txt a partir da lista de árabe dialetal do CAMeL Lab (CC BY-SA 4.0).
// Uso: node scripts/freq-camel.mjs DA_freq_lists.tsv > scripts/dados/freq-arz.txt
// Fonte: https://github.com/CAMeL-Lab/Camel_Arabic_Frequency_Lists (release v1.0, DA_freq_lists.tsv.zip).
// A lista já vem sem tashkil e com alef, alef maqsura e tā' marbūṭa normalizados (o `postoDe` normaliza igual).
// Ficam só as formas em escrita árabe (sai latim, número, emoji); o posto é refeito depois do filtro.
// Sem lematizador de dialeto: o posto é da FORMA, não do lema (ver scripts/dados/FONTES.md).
import { createReadStream } from 'node:fs'
import { createInterface } from 'node:readline'

const N = 20000
const arquivo = process.argv[2]
if (!arquivo) { console.error('uso: node scripts/freq-camel.mjs DA_freq_lists.tsv'); process.exit(2) }
const so = /^[\p{Script=Arabic}]+$/u
let posto = 0
const saida = []
for await (const linha of createInterface({ input: createReadStream(arquivo, 'utf8'), crlfDelay: Infinity })) {
  const forma = linha.split('\t', 1)[0]
  if (!forma || !so.test(forma) || /[٠-٩۰-۹]/u.test(forma)) continue
  saida.push(`${forma} ${++posto}`)
  if (posto >= N) break
}
process.stdout.write(saida.join('\n') + '\n')
