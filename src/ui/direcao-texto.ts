// Direção do texto-alvo (árabe, RTL). Só o trecho no idioma estudado ganha dir="rtl"; glosa em português,
// romanização e o painel em volta continuam LTR (isolados por `unicode-bidi: isolate` no CSS). Funções puras.

/** Código para o reconhecimento de voz do navegador (árabe egípcio e padrão usam `ar-EG`). */
export function speechLang(lang: string): string {
  return ({ de: 'de-DE', fr: 'fr-FR', en: 'en-US', es: 'es-ES', ja: 'ja-JP', zh: 'zh-CN', arz: 'ar-EG', ar: 'ar-EG' } as Record<string, string>)[lang.trim().toLowerCase()] ?? 'de-DE'
}

/** Nome do idioma em português, para rótulos ("Seu árabe egípcio", "Ver tradução do texto em alemão"). */
export function langDisplayName(lang: string): string {
  return ({ de: 'alemão', fr: 'francês', en: 'inglês', es: 'espanhol', ja: 'japonês', zh: 'mandarim', arz: 'árabe egípcio', ar: 'árabe' } as Record<string, string>)[lang.trim().toLowerCase()] ?? lang
}

/** `ar`, `arz` e variantes regionais (`ar-EG`, `arz-EG`…). */
export const isRtlLang = (lang: string | undefined | null): boolean => /^(?:ar|arz)(?:[-_]|$)/i.test((lang ?? '').trim())

/** `' dir="rtl"'` para idioma RTL, `''` para os demais (pronto para colar dentro de uma tag). */
export const rtlAttr = (lang: string | undefined | null): string => isRtlLang(lang) ? ' dir="rtl"' : ''

const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u
const STRONG = /[\p{L}]/u

/** O texto tem alguma letra de escrita da direita para a esquerda (árabe, hebraico…). */
export const hasRtlScript = (text: string): boolean => RTL_CHAR.test(text)

/** Direção pela 1ª letra forte, como o `dir="auto"` do navegador ("🚉 القاهرة" → rtl, "Café الفيشاوي" → ltr). */
export function firstStrongDir(text: string): 'rtl' | 'ltr' | null {
  for (const ch of text) {
    if (RTL_CHAR.test(ch)) return 'rtl'
    if (STRONG.test(ch)) return 'ltr'
  }
  return null
}

export interface RotuloDir {
  /** `'rtl'` quando a placa começa em escrita RTL; ausente nas placas LTR (não mexe nelas). */
  dir?: 'rtl'
  /** Idioma da placa: o da cidade se for RTL, senão `ar` (escrita árabe numa cidade LTR). */
  lang?: string
}

/**
 * Atributos de um rótulo/placa do mundo (`#rotulos .rotulo`). Decide pelo texto, não pela cidade: no Cairo,
 * o nome "Ḥasan" em latim fica LTR e "قهوة" fica RTL; em Freiburg nada muda.
 */
export function rotuloDir(text: string, cityLang: string): RotuloDir {
  if (!hasRtlScript(text) || firstStrongDir(text) !== 'rtl') return {}
  return { dir: 'rtl', lang: isRtlLang(cityLang) ? cityLang : 'ar' }
}

/**
 * Aplica `rotuloDir` num elemento já existente. Só toca em `dir`/`lang` quando a placa é (ou acabou de deixar
 * de ser) RTL, marcado em `dataset.rtl`: placas LTR seguem exatamente como antes.
 */
export function aplicarRotuloDir(
  el: { dataset: { rtl?: string }; setAttribute(n: string, v: string): void; removeAttribute(n: string): void },
  text: string, cityLang: string,
): void {
  const r = rotuloDir(text, cityLang)
  if (r.dir && r.lang) {
    el.setAttribute('dir', r.dir)
    el.setAttribute('lang', r.lang)
    el.dataset.rtl = '1'
  } else if (el.dataset.rtl) {
    el.removeAttribute('dir')
    el.removeAttribute('lang')
    delete el.dataset.rtl
  }
}
