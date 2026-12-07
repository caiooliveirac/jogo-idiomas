// Direção apenas do texto-alvo, nunca do painel inteiro.
export const isRtlLang = (lang: string): boolean => /^(?:ar|arz)(?:-|$)/i.test(lang.trim())
export const rtlAttr = (lang: string): string => isRtlLang(lang) ? ' dir="rtl"' : ''
