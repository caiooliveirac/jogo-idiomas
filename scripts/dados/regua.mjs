// Régua de autoria lida de dois lugares (zonas, 07/12/2026):
//   scripts/dados/regua-base.json   comum: nota, antigos, palavrasAntigas, excecoes, sementesAceitas
//   scripts/dados/regua/<lang>.json do idioma: nomes, referencia, semFrequencia, raridadeInformativa, nucleoDoCurriculo
//   (só a cidade do idioma edita)
// Antes tudo ficava num arquivo só e toda missão de cidade acrescentava nome próprio no mesmo JSON.
import { readFileSync, readdirSync } from 'node:fs'
import { CURRICULOS } from '../../src/content/curriculo/index.ts'
import { nucleoDeFormas } from '../../src/core/lexico.ts'

/** Mesmo formato do antigo regua-base.json inteiro, mais `nucleo` (formas do currículo que contam como comuns). */
export function lerRegua(dir = new URL('./', import.meta.url)) {
  const base = JSON.parse(readFileSync(new URL('regua-base.json', dir), 'utf8'))
  const out = { ...base, nomes: {}, referencia: {}, semFrequencia: {}, raridadeInformativa: {}, nucleo: {} }
  for (const f of readdirSync(new URL('regua/', dir)).filter(f => f.endsWith('.json')).sort()) {
    const lang = f.slice(0, -'.json'.length)
    const d = JSON.parse(readFileSync(new URL(`regua/${f}`, dir), 'utf8'))
    for (const campo of ['nomes', 'referencia', 'semFrequencia', 'raridadeInformativa']) if (d[campo] !== undefined) out[campo][lang] = d[campo]
    // `nucleoDoCurriculo`: motivo de contar as formas do currículo do idioma como comuns (lista que não representa
    // bem o idioma falado). Sem o campo, nada muda.
    if (typeof d.nucleoDoCurriculo === 'string' && d.nucleoDoCurriculo.trim().length > 10 && CURRICULOS[lang])
      out.nucleo[lang] = nucleoDeFormas(CURRICULOS[lang].itens.flatMap(i => i.formas ?? []), lang)
  }
  return out
}
