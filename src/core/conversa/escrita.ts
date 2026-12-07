// Escrita e romanização para casar o que o jogador escreveu com itens do currículo (sem DOM).
// O jogador pode escrever na escrita nativa, em romanização ou em português; aqui só se compara.
// ja: katakana → hiragana, romaji (Hepburn ou digitação de teclado) → hiragana.
// zh: pinyin sem tons (marcas ou números). ar/arz: sem harakat/tatweel; "franco" (3 = ع, 7 = ح) em minúsculas.

const ROMAJI: Record<string, string> = {
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ', rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  shi: 'し', chi: 'ち', tsu: 'つ', tu: 'つ', si: 'し', ti: 'ち', fu: 'ふ', hu: 'ふ', ji: 'じ', zi: 'じ', di: 'ぢ', du: 'づ',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', sa: 'さ', su: 'す', se: 'せ', so: 'そ',
  ta: 'た', te: 'て', to: 'と', na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', he: 'へ', ho: 'ほ', ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ', ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', za: 'ざ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  da: 'だ', de: 'で', do: 'ど', ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ', a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
}
const CHAVES = Object.keys(ROMAJI).sort((a, b) => b.length - a.length)

/** Katakana → hiragana (ー vira a vogal longa depois, só para comparar). */
export function hiragana(s: string): string {
  return s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
}

/** Romaji → hiragana. Aceita Hepburn com mácron (ō), "ou"/"oo", n' e consoante dobrada (kitte → きって). */
export function romajiParaKana(entrada: string): string {
  let s = entrada.toLowerCase().normalize('NFD').replace(/[̄̂]/g, ':').normalize('NFC')
  s = s.replace(/([aeiou]):/g, (_, v: string) => v + (v === 'o' ? 'u' : v === 'e' ? 'i' : v))
  let out = ''
  for (let i = 0; i < s.length;) {
    const c = s[i]
    if (!/[a-z]/.test(c)) { out += c; i++; continue }
    if (c === 'n' && (s[i + 1] === "'" || s[i + 1] === undefined || !/[aeiouy]/.test(s[i + 1]))) {
      out += 'ん'; i += s[i + 1] === "'" ? 2 : 1; continue
    }
    if (c !== 'n' && c === s[i + 1] && /[bcdfghjkmprstvwz]/.test(c)) { out += 'っ'; i++; continue }
    const k = CHAVES.find(k => s.startsWith(k, i))
    if (k) { out += ROMAJI[k]; i += k.length; continue }
    out += c; i++
  }
  return out
}

const sinais = /[\s、。，．,.!?！？「」『』…~〜・:;"'()（）\-]/g

/** Forma comparável de um texto em japonês: hiragana, sem pontuação nem espaços; romaji vira kana. */
export function normalizarJa(texto: string): string {
  const t = texto.normalize('NFKC')
  const kana = /[a-z]/i.test(t) ? romajiParaKana(t) : t
  return hiragana(kana).replace(sinais, '').replace(/ー/g, '')
}

/** Pinyin ou hanzi comparável: sem tons, sem espaços, minúsculo. */
export function normalizarZh(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[1-5]/g, '').replace(sinais, '').replace(/ü|v/g, 'u')
}

/**
 * Grafia árabe comparável, preservando os limites das palavras: sem harakat, alif sobrescrito e taṭwīl;
 * alif com hamza/madda/waṣla = ا; ؤ = و; ئ e ى = ي; ة = ه (como se digita no Egito).
 */
export function grafiaAr(texto: string): string {
  return texto.normalize('NFC').replace(/[\u064B-\u0652\u0670\u0640]/gu, '').replace(/[\u0622\u0623\u0625\u0671]/gu, '\u0627')
    .replace(/\u0624/gu, '\u0648').replace(/[\u0626\u0649]/gu, '\u064A').replace(/\u0629/gu, '\u0647').toLowerCase()
}

/** Árabe sem harakat e tatweel; "franco" minúsculo sem espaços. */
export function normalizarAr(texto: string): string {
  return grafiaAr(texto).replace(/[\s،؟.!?,'-]/g, '')
}

export function normalizar(lang: string, texto: string): string {
  if (lang === 'ja') return normalizarJa(texto)
  if (lang === 'zh') return normalizarZh(texto)
  if (lang === 'ar' || lang === 'arz') return normalizarAr(texto)
  return texto.toLowerCase().replace(sinais, '')
}

/** Proporção de caracteres da escrita nativa (para saber se o jogador escreveu no idioma ou em português). */
export function fracaoNativa(lang: string, texto: string): number {
  const re = lang === 'ja' ? /[぀-ヿ一-鿿]/ : lang === 'zh' ? /[一-鿿]/ : /[؀-ۿ]/
  const letras = [...texto].filter(c => /\p{L}/u.test(c))
  return letras.length ? letras.filter(c => re.test(c)).length / letras.length : 0
}

const PALAVRAS_PT = /\b(o|a|que|é|eu|você|voce|não|nao|isso|como|se|diz|qual|de|do|da|um|uma|para|por|com|meu|minha|gosto|quero|sim|obrigad[oa]|tudo|bem|me|ajuda|porque|quando|onde|muito)\b/gi

/** O jogador escreveu em português (ponte)? Heurística barata: palavras-função do português. */
export function parecePortuguesBr(texto: string): boolean {
  const n = (texto.match(PALAVRAS_PT) ?? []).length
  const total = texto.split(/\s+/).filter(Boolean).length
  return total > 0 && n / total >= 0.3
}
