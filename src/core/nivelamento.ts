// Nivelamento por palavras (P-42), sem DOM. Teste opcional no início: o jogador marca as palavras que sabe o que
// significam; algumas são inventadas. Estimativa = 5000 × (acertos nas reais − alarmes nas inventadas), como no
// X-Lex (Meara e Milton 2003). Sugere A1, A2 ou B1 para começar. Não é proficiência nem evidência (T-15): não
// toca no perfil, no elo nem no vocabulário. Regra e fontes: vault `specs/vocabulario.md`.
import type { Level } from './types.ts'

export interface BancoNivelamento {
  /** Cinco faixas de palavras reais: 1–1000, 1001–2000 … 4001–5000 lemas mais comuns. */
  faixas: string[][]
  /** Palavras inventadas com a forma do idioma. */
  falsas: string[]
}
export interface ItemNivelamento { palavra: string; faixa: number /* 1..5; 0 = inventada */ }
export interface ResultadoNivelamento {
  /** Palavras estimadas entre as 5000 mais comuns (0 a 5000, de 50 em 50). */
  estimativa: number
  nivel: Level
  /** Marcou inventadas demais: a estimativa vale pouco. */
  duvidoso: boolean
  falsasMarcadas: number
}

/**
 * Corte entre níveis, em palavras das 5000 mais comuns. Francês: meio do caminho entre as médias de Milton e
 * Alexiou (2009): A1 1160, A2 1650, B1 2422. Alemão: sem tabela publicada que eu tenha lido; usa as faixas do
 * inglês da mesma tabela (A1 abaixo de 1500, A2 1500–2500, B1 2750–3250). Ordem de grandeza, não régua.
 */
export const CORTES: Record<string, { a2: number; b1: number }> = {
  fr: { a2: 1400, b1: 2050 },
  de: { a2: 1500, b1: 2600 },
}
const CORTE_PADRAO = CORTES.de

function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
function embaralhar<T>(xs: readonly T[], r: () => number): T[] {
  const a = xs.slice()
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Sorteia `porFaixa` palavras de cada faixa e `falsas` inventadas, embaralhadas. Mesma semente, mesmo teste. */
export function montarTeste(banco: BancoNivelamento, semente: number, porFaixa = 8, falsas = 10): ItemNivelamento[] {
  const r = rng(semente)
  const reais = banco.faixas.flatMap((f, i) => embaralhar(f, r).slice(0, porFaixa).map(palavra => ({ palavra, faixa: i + 1 })))
  const inventadas = embaralhar(banco.falsas, r).slice(0, falsas).map(palavra => ({ palavra, faixa: 0 }))
  return embaralhar([...reais, ...inventadas], r)
}

export function pontuar(itens: readonly ItemNivelamento[], marcadas: ReadonlySet<string>, lang: string): ResultadoNivelamento {
  const reais = itens.filter(i => i.faixa > 0), falsas = itens.filter(i => i.faixa === 0)
  const acertos = reais.filter(i => marcadas.has(i.palavra)).length
  const falsasMarcadas = falsas.filter(i => marcadas.has(i.palavra)).length
  const taxa = (reais.length ? acertos / reais.length : 0) - (falsas.length ? falsasMarcadas / falsas.length : 0)
  const estimativa = Math.max(0, Math.round((5000 * taxa) / 50) * 50)
  const corte = CORTES[lang] ?? CORTE_PADRAO
  const nivel: Level = estimativa >= corte.b1 ? 'B1' : estimativa >= corte.a2 ? 'A2' : 'A1'
  return { estimativa, nivel, duvidoso: falsas.length > 0 && falsasMarcadas / falsas.length >= 0.3, falsasMarcadas }
}
