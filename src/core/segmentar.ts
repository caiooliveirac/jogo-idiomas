// Palavras de idiomas sem espaço (japonês, chinês): Intl.Segmenter, grátis no Node e no navegador.
// Texto latino segue o caminho antigo (regex por letras), para não mudar a contagem de Freiburg/Strasbourg.
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u

export const semEspaco = (texto: string): boolean => CJK.test(texto)

let seg: Intl.Segmenter | undefined
/** Palavras (só as "word-like") de um texto em escrita sem espaço. */
export function segmentar(texto: string): string[] {
  seg ??= new Intl.Segmenter('ja', { granularity: 'word' })
  return [...seg.segment(texto.normalize('NFC'))].filter(s => s.isWordLike).map(s => s.segment)
}
