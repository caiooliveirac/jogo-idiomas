// Palavra que volta (sem DOM): o que o jogador já encontrou e ainda não lembrou sozinho vira condição que o
// conteúdo usa como flag virtual, sem gravar nada: `rev:<palavra sem artigo>` (ex.: `if: 'rev:tüte'`).
// O morador então reusa a palavra numa fala já escrita (e já gravada), em vez de o jogo abrir um cartão de revisão.
// Regra e fontes: vault `specs/vocabulario.md`.
import type { CityContent, FlagCond } from './types.ts'
import { LEVELS } from './types.ts'
import { paraReencontrar, vocabKey, type VocabStore } from './vocab.ts'

export const REV = 'rev:'
export const ehRev = (f: string) => f.startsWith(REV)
/** Quantas palavras voltam por dia: poucas, para a conversa não virar lição. */
export const REV_POR_DIA = 2

const conds = (c?: FlagCond): string[] => (c === undefined ? [] : typeof c === 'string' ? [c] : [...c]).map(f => f.replace(/^!/, ''))

/** Flags `rev:` que o conteúdo da cidade usa em falas ou respostas (qualquer nível). */
export function revEscritas(city: CityContent): string[] {
  const out = new Set<string>()
  for (const nivel of LEVELS) for (const node of Object.values(city.dialog[nivel] ?? {})) {
    for (const l of node.lines) for (const f of conds(l.if)) if (ehRev(f)) out.add(f)
    for (const ch of node.choices) {
      for (const f of conds(ch.if)) if (ehRev(f)) out.add(f)
      for (const r of ch.reply ?? []) for (const f of conds(r.if)) if (ehRev(f)) out.add(f)
    }
  }
  return [...out].sort()
}

/** Flags `rev:` que não batem com nenhuma entrada do `lexicon`: erro de digitação ou palavra que falta lá. */
export function revSemPalavra(city: CityContent): string[] {
  const chaves = new Set(city.lexicon.flatMap(w => w.de.split('/').map(t => vocabKey(city.lang, t))))
  return revEscritas(city).filter(f => !chaves.has(vocabKey(city.lang, f.slice(REV.length))))
}

/** As palavras do dia: as primeiras da lista de `paraReencontrar` que têm fala escrita com `rev:` nesta cidade. */
export function sortearRev(vocab: VocabStore, city: CityContent, now: number, quantas = REV_POR_DIA): string[] {
  const porChave = new Map(revEscritas(city).map(f => [vocabKey(city.lang, f.slice(REV.length)), f]))
  if (!porChave.size) return []
  const out: string[] = []
  for (const e of paraReencontrar(vocab, { lang: city.lang, now })) {
    // Entrada "der Papa / der Opa" vale para qualquer das formas escritas.
    const f = e.termo.split('/').map(t => porChave.get(vocabKey(city.lang, t))).find(Boolean)
    if (f && !out.includes(f)) out.push(f)
    if (out.length >= quantas) break
  }
  return out
}
