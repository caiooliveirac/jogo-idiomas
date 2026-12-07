// Régua de autoria lida de dois lugares (zonas, 07/12/2026):
//   scripts/dados/regua-base.json   comum: nota, antigos, palavrasAntigas, excecoes, sementesAceitas
//   scripts/dados/regua/<lang>.json do idioma: nomes, referencia, semFrequencia (só a cidade do idioma edita)
// Antes tudo ficava num arquivo só e toda missão de cidade acrescentava nome próprio no mesmo JSON.
import { readFileSync, readdirSync } from 'node:fs'

/** Mesmo formato do antigo regua-base.json inteiro. */
export function lerRegua(dir = new URL('./', import.meta.url)) {
  const base = JSON.parse(readFileSync(new URL('regua-base.json', dir), 'utf8'))
  const out = { ...base, nomes: {}, referencia: {}, semFrequencia: {} }
  for (const f of readdirSync(new URL('regua/', dir)).filter(f => f.endsWith('.json')).sort()) {
    const lang = f.slice(0, -'.json'.length)
    const d = JSON.parse(readFileSync(new URL(`regua/${f}`, dir), 'utf8'))
    for (const campo of ['nomes', 'referencia', 'semFrequencia']) if (d[campo] !== undefined) out[campo][lang] = d[campo]
  }
  return out
}
