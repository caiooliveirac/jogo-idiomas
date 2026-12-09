// Base canônica do Guia, um arquivo por cidade em src/content/data/conhecimento/ (motor de cidades portável): `global.json` (perguntas de interface)
// + `<cidade>.json` com `cities.<cidade>`, os perfis dos moradores dela e as intenções `<cidade>:*`.
// Cidade nova = um JSON novo lá e uma linha em PARTES_CONHECIMENTO; nenhuma cidade escreve no arquivo de outra.
// Ordem das intenções = ordem de PARTES_CONHECIMENTO (global antes de Dublin, como era no conhecimento.json único).
import global from '../content/data/conhecimento/global.json' with { type: 'json' }
import freiburg from '../content/data/conhecimento/freiburg.json' with { type: 'json' }
import strasbourg from '../content/data/conhecimento/strasbourg.json' with { type: 'json' }
import kyoto from '../content/data/conhecimento/kyoto.json' with { type: 'json' }
import xian from '../content/data/conhecimento/xian.json' with { type: 'json' }
import cairo from '../content/data/conhecimento/cairo.json' with { type: 'json' }
import dublin from '../content/data/conhecimento/dublin.json' with { type: 'json' }

interface Parte { v: number; schemaVersion: string; cities: Record<string, unknown>; npcs: Record<string, unknown>; intents: unknown[] }

/** Partes na ordem de mesclagem. */
export const PARTES_CONHECIMENTO: Record<string, Parte> = { freiburg, strasbourg, kyoto, xian, cairo, global, dublin } as Record<string, Parte>

/** Chave composta do perfil de um morador NA CIDADE informada (o mesmo morador pode ter um perfil por cidade). */
export const chavePerfil = (cidade: string, id: string) => `${cidade}:${id}`

/** Junta as partes numa base só (mesmo formato do antigo `data/conhecimento.json`).
 *  Morador viajante com perfil em mais de uma cidade (Joris, de Freiburg a Strasbourg): o primeiro
 *  perfil ocupa a chave simples e os seguintes, a chave composta `cidade:id`. Ver `npcProfileFor`
 *  (conhecimento.ts). Id repetido DENTRO da mesma cidade continua erro. */
export function juntarConhecimento(partes: Record<string, Parte>): Parte {
  const out: Parte = { v: 1, schemaVersion: global.schemaVersion, cities: {}, npcs: {}, intents: [] }
  const vistos = new Set<string>()
  for (const [nome, p] of Object.entries(partes)) {
    for (const [k, v] of Object.entries(p.cities)) { if (out.cities[k]) throw new Error(`conhecimento: cidade ${k} repetida (${nome})`); out.cities[k] = v }
    for (const [k, v] of Object.entries(p.npcs)) {
      const perfil = v as { city?: string }
      const existente = out.npcs[k] as { city?: string } | undefined
      if (!existente) { out.npcs[k] = v; continue }
      if (existente.city === perfil.city) throw new Error(`conhecimento: morador ${k} repetido (${nome})`)
      const chave = chavePerfil(String(perfil.city), k)
      if (out.npcs[chave]) throw new Error(`conhecimento: morador ${k} repetido (${nome})`)
      out.npcs[chave] = v
    }
    for (const i of p.intents as { intentId: string }[]) {
      if (vistos.has(i.intentId)) throw new Error(`conhecimento: intenção ${i.intentId} repetida (${nome})`)
      vistos.add(i.intentId); out.intents.push(i)
    }
  }
  return out
}

export const BASE_CONHECIMENTO = juntarConhecimento(PARTES_CONHECIMENTO)
