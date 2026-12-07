// Montagem compacta dos currículos: cada lição da fonte vira itens `can`, `gram` e `esc` com a seção citada.
// Títulos são nossos (português); nada de texto das fontes além de nomes de lição/padrão gramatical.
import type { Skill } from '../../core/pedagogia.ts'
import type { ItemCurriculo, NivelCurriculo, RefExame, TipoItem } from '../../core/curriculo.ts'

/** f fala · e escuta · l leitura · w escrita (códigos curtos para as tabelas). */
const HAB: Record<string, Skill> = { f: 'fala', e: 'escuta', l: 'leitura', w: 'escrita', g: 'gramatica', v: 'vocabulario' }
export const habs = (cod: string): Skill[] => [...cod].map(c => HAB[c]).filter(Boolean)

/** [slug, habilidades, título, formas?, romanização?, viagem?] */
export type LinhaCan = [string, string, string, string[]?, string[]?, boolean?]
/** [slug, título, formas?, romanização?] */
export type LinhaGram = [string, string, string[]?, string[]?]

export interface Licao {
  /** Seção como a fonte a nomeia (ex.: "Lesson 5"). */
  secao: string
  can: LinhaCan[]
  gram?: LinhaGram[]
  /** Escrita introduzida na lição (kanji, hanzi, letras). */
  esc?: { slug: string; titulo: string; formas: string[]; romanizacao?: string[] }
}

export interface Opcoes {
  lang: string
  fonte: string
  nivel: NivelCurriculo
  /** Ordem base (soma o índice da lição × 100). */
  base: number
  /** Como chamar o can-do na seção (ex.: n => `Can-do ${n}`). */
  rotuloCan: (i: number, licao: number) => string
  exameCan?: (habilidades: Skill[]) => RefExame[] | undefined
  exameGram?: RefExame[]
  exameEsc?: RefExame[]
}

export function montar(o: Opcoes, licoes: Licao[]): ItemCurriculo[] {
  const out: ItemCurriculo[] = []
  let canSeq = 0
  licoes.forEach((l, li) => {
    const ordem0 = o.base + (li + 1) * 100
    l.can.forEach(([slug, hb, titulo, formas, rom, viagem], i) => {
      canSeq++
      const hs = habs(hb)
      out.push(item(o.lang, 'can', slug, {
        titulo, nivel: o.nivel, ordem: ordem0 + i, habilidades: hs,
        fontes: [{ fonte: o.fonte, secao: `${l.secao} · ${o.rotuloCan(i + 1, canSeq)}` }],
        exames: o.exameCan?.(hs), formas, romanizacao: rom, viagem,
      }))
    })
    const cans = l.can.map(c => `${o.lang}.can.${c[0]}`)
    l.gram?.forEach(([slug, titulo, formas, rom], i) => out.push(item(o.lang, 'gram', slug, {
      titulo, nivel: o.nivel, ordem: ordem0 + 50 + i, habilidades: ['gramatica'],
      fontes: [{ fonte: o.fonte, secao: `${l.secao} · gramática ${i + 1}` }], exames: o.exameGram,
      formas, romanizacao: rom, serve: cans,
    })))
    if (l.esc) out.push(item(o.lang, 'esc', l.esc.slug, {
      titulo: l.esc.titulo, nivel: o.nivel, ordem: ordem0 + 90, habilidades: ['leitura', 'escrita'],
      fontes: [{ fonte: o.fonte, secao: `${l.secao} · escrita` }], exames: o.exameEsc,
      formas: l.esc.formas, romanizacao: l.esc.romanizacao, serve: cans,
    }))
  })
  return out
}

export function item(lang: string, tipo: TipoItem, slug: string, resto: Omit<ItemCurriculo, 'id' | 'tipo'>): ItemCurriculo {
  const it: ItemCurriculo = { id: `${lang}.${tipo}.${slug}`, tipo, ...resto }
  for (const k of Object.keys(it) as (keyof ItemCurriculo)[]) if (it[k] === undefined) delete it[k]
  return it
}
