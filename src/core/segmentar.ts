// Palavras de idiomas sem espaço (japonês, chinês): Intl.Segmenter, grátis no Node e no navegador.
// Texto latino segue o caminho antigo (regex por letras), para não mudar a contagem de Freiburg/Strasbourg.
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u

export const semEspaco = (texto: string): boolean => CJK.test(texto)

const segs = new Map<string, Intl.Segmenter>()
/** Palavras (só as "word-like") de um texto em escrita sem espaço. Aceita locale (`'ja'` ou `'zh'`; padrão `'ja'`). */
export function segmentar(texto: string, lang: 'ja' | 'zh' | (string & {}) = 'ja'): string[] {
  const locale = lang.trim().toLowerCase().startsWith('zh') ? 'zh' : 'ja'
  let seg = segs.get(locale)
  if (!seg) {
    seg = new Intl.Segmenter(locale, { granularity: 'word' })
    segs.set(locale, seg)
  }
  return [...seg.segment(texto.normalize('NFC'))].filter(s => s.isWordLike).map(s => s.segment)
}
