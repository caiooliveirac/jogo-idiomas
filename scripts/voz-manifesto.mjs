// Manifesto das vozes pré-gravadas, guardado por cidade (zonas, 07/12/2026).
//
//   public/voz/manifest/_base.json      v, lang, model, flow_id e voices (vozes por personagem; muda só ao gerar voz)
//   public/voz/manifest/<cidade>.json   clips da cidade (só a missão daquela cidade edita)
//   public/voz/manifest.json            GERADO (fora do git): junção dos dois, que o jogo e os testes leem
//
// Antes o manifesto era um JSON único de 60 mil linhas que toda missão de cidade regenerava: duas cidades
// em paralelo sempre colidiam nele. `npm run check`, `build`, `dev` e `test` juntam antes de rodar.
//
//   node scripts/vozes.mjs --juntar    só junta (rápido; não lê o conteúdo do jogo)
//   node scripts/vozes.mjs --separar   copia para os arquivos por cidade o que veio no manifest.json
//                                      (ex.: depois de gerar mp3 no magalu com gerar-vozes.mjs)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const BASE_CAMPOS = ['v', 'lang', 'model', 'flow_id', 'voices']

const lerJson = arq => JSON.parse(readFileSync(arq, 'utf8'))
const gravar = (arq, d) => writeFileSync(arq, JSON.stringify(d, null, 2) + '\n')
const pasta = dir => join(dir, 'manifest')

/** Lê os arquivos por cidade. `ordem` = ids das cidades na ordem do mundo (as demais vão depois, em ordem alfabética). */
export function lerPartes(dir, ordem = []) {
  const p = pasta(dir)
  if (!existsSync(join(p, '_base.json'))) return null
  const base = lerJson(join(p, '_base.json'))
  const cidades = readdirSync(p).filter(f => f.endsWith('.json') && f !== '_base.json').map(f => f.slice(0, -5))
  cidades.sort((a, b) => (ordem.indexOf(a) + 1 || 1e9) - (ordem.indexOf(b) + 1 || 1e9) || a.localeCompare(b))
  return { base, cidades: Object.fromEntries(cidades.map(c => [c, lerJson(join(p, `${c}.json`)).clips ?? []])) }
}

/** Manifesto inteiro (mesmo formato de sempre) a partir das partes. */
export function montar(partes, made = new Date().toISOString().slice(0, 10)) {
  const clips = Object.values(partes.cidades).flat()
  const langs = [...new Set(clips.map(c => c.lang).filter(Boolean))]
  const { base } = partes
  return { v: base.v, lang: base.lang, langs, model: base.model, flow_id: base.flow_id, made, voices: base.voices ?? {}, clips }
}

/** Grava as partes a partir de um manifesto inteiro (cada clipe vai para a cidade do campo `city`). */
export function separar(dir, manifesto) {
  const p = pasta(dir)
  mkdirSync(p, { recursive: true })
  gravar(join(p, '_base.json'), Object.fromEntries(BASE_CAMPOS.map(k => [k, manifesto[k]])))
  const porCidade = {}
  for (const c of manifesto.clips) (porCidade[c.city ?? '_sem-cidade'] ??= []).push(c)
  const antigos = readdirSync(p).filter(f => f.endsWith('.json') && f !== '_base.json').map(f => f.slice(0, -5))
  for (const c of new Set([...antigos, ...Object.keys(porCidade)])) gravar(join(p, `${c}.json`), { clips: porCidade[c] ?? [] })
}

/**
 * Junta as partes em public/voz/manifest.json. Se o manifest.json que está no disco tiver dado de geração
 * (bytes, sha256…) que as partes não têm, ele entra nas partes antes: gerar mp3 e esquecer o --separar
 * não apaga nada.
 */
export function juntar(dir, ordem = []) {
  const arq = join(dir, 'manifest.json')
  let partes = lerPartes(dir, ordem)
  if (!partes) {
    if (!existsSync(arq)) throw new Error('sem public/voz/manifest/_base.json nem manifest.json')
    separar(dir, lerJson(arq))
    partes = lerPartes(dir, ordem)
  }
  if (existsSync(arq)) {
    const disco = lerJson(arq)
    const porId = new Map((disco.clips ?? []).map(c => [c.id, c]))
    let absorvidos = 0
    for (const lista of Object.values(partes.cidades)) {
      for (const c of lista) {
        const d = porId.get(c.id)
        if (!d) continue
        // mesmo id = mesmo texto e mesma voz (hash): o que o disco tem a mais veio da geração do mp3
        for (const [k, v] of Object.entries(d)) if (v !== undefined && c[k] === undefined) { c[k] = v; absorvidos++ }
      }
    }
    const vozes = disco.voices ?? {}
    for (const [k, v] of Object.entries(vozes)) {
      const atual = partes.base.voices?.[k]
      if (!atual || (String(atual.id ?? '').startsWith('PREENCHER') && !String(v.id ?? '').startsWith('PREENCHER'))) {
        partes.base.voices = { ...(partes.base.voices ?? {}), [k]: v }; absorvidos++
      }
    }
    if (absorvidos) separar(dir, montar(partes))
  }
  const m = montar(partes)
  gravar(arq, m)
  return m
}
