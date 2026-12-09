// Casamento aproximado de respostas livres nas cenas roteirizadas (sem DOM, sem rede, sem src/content).
// Isola normalização, stopwords e partículas por idioma (de, fr, en, ja, zh, arz/ar),
// preserva traços contrastivos de pares mínimos, polaridade, ordem de tokens e faz desempate seguro.
import { grafiaAr } from './conversa/escrita.ts'
import { segmentar, semEspaco } from './segmentar.ts'
import type { Choice } from './types.ts'

export type IdiomaCasamento = 'de' | 'fr' | 'en' | 'ja' | 'zh' | 'arz' | 'lat'

const ARABE = /\p{Script=Arabic}/u

/** Resolve o idioma efetivo a partir do parâmetro `lang` ou da escrita do texto/escolhas (fallback latino: `'de'`). */
export function resolverIdioma(text: string, lang?: string, choices?: readonly Choice[]): IdiomaCasamento {
  const l = lang?.trim().toLowerCase()
  if (l) {
    if (l.startsWith('zh')) return 'zh'
    if (l.startsWith('ja')) return 'ja'
    if (l === 'ar' || l.startsWith('ar-') || l.startsWith('arz')) return 'arz'
    if (l.startsWith('fr')) return 'fr'
    if (l.startsWith('en')) return 'en'
    if (l.startsWith('de')) return 'de'
    return 'lat'
  }
  const amostra = choices?.length ? `${text} ${choices.map(c => c.de).join(' ')}` : text
  if (ARABE.test(text) || ARABE.test(amostra)) return 'arz'
  if (semEspaco(text) || semEspaco(amostra)) return 'ja'
  return 'de'
}

/**
 * Chave normalizada para comparação exata (`producoes` e `choice.de`).
 * - Escrita sem espaço (`ja`/`zh` ou CJK): elimina pontuação e espaços (`师傅，去鼓楼。` === `师傅去鼓楼`, `おちゃ、ください` === `おちゃください`).
 * - Árabe: aplica `grafiaAr` mantendo separação entre palavras.
 * - Latim: mantém acentos e separação por espaço, dobra ligaduras `œ→oe`/`æ→ae` e unifica apóstrofos.
 */
export function answerKey(text: string, lang?: string): string {
  const idioma = resolverIdioma(text, lang)
  if (idioma === 'arz') {
    return grafiaAr(text).replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
  }
  if (idioma === 'ja' || idioma === 'zh') {
    return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
  }
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim()
}

// --- Stopwords, cortesia e polaridade estritamente isoladas por idioma ---

const STOP_DE = new Set([
  'ich', 'du', 'er', 'es', 'wir', 'ihr', 'sie',
  'ist', 'bin', 'bist', 'sind',
  'das', 'der', 'die', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer',
  'und', 'bitte', 'danke', 'ja', 'mal', 'doch', 'denn', 'dein', 'deine', 'deinen', 'mein', 'meine', 'meinen',
  'ach', 'na',
])
const CORTESIA_DE = new Set(['bitte', 'danke', 'ja', 'mal', 'doch', 'denn', 'ach', 'na'])
const NEG_DE = new Set(['nein', 'nicht', 'kein', 'keine', 'keinen', 'keinem', 'keiner', 'nie', 'niemals', 'nichts', 'niemand'])

// Francês: NUNCA incluir `mal`, `du`, `de`, `des`, `au`, `aux`, `ne`/`pas`/`non`, `avant`/`apres`.
// Determinantes (artigos e possessivos) ficam fora do conteúdo mas 100% vivos em `tokensBrutos` (contraste `la`×`ma`).
const STOP_FR = new Set([
  'je', 'j', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'moi', 'toi',
  'c', 'ce', 'cet', 'cette', 'ces', 'le', 'la', 'les', 'l', 'un', 'une',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'notre', 'votre', 'leur', 'leurs',
  'et', 'est', 'suis', 'es', 'sommes', 'etes', 'sont', 'ai', 'as', 'avons', 'avez', 'ont',
  'oui', 'merci', 's', 'plait', 'svp', 'stp', 'alors', 'voila', 'donc', 'bah', 'ben', 'eh', 'he', 'hein',
])
const CORTESIA_FR = new Set(['oui', 'merci', 'svp', 'stp', 'alors', 'voila', 'donc', 'bah', 'ben', 'eh', 'he', 'hein'])
const NEG_FR = new Set(['non', 'pas', 'jamais', 'rien', 'personne', 'aucun', 'aucune', 'aucuns', 'aucunes'])

// Inglês: NUNCA incluir palavras alemãs (`die`/`mal`), negações (`not`/`no`/`never`) ou preposições.
// Determinantes (artigos e possessivos) ficam em `tokensBrutos` para contraste (`my`×`your`).
const STOP_EN = new Set([
  'i', 'you', 'he', 'she', 'it', 'we', 'they',
  'my', 'your', 'his', 'her', 'its', 'our', 'their',
  'am', 'is', 'are', 'was', 'were', 'be',
  'the', 'a', 'an', 'and',
  'please', 'thanks', 'thank', 'yes', 'yeah', 'yep', 'oh', 'well', 'um', 'uh', 'hey', 'hi', 'hello', 'excuse', 'me',
])
const CORTESIA_EN = new Set(['please', 'thanks', 'thank', 'yes', 'yeah', 'yep', 'oh', 'well', 'um', 'uh', 'hey', 'hi', 'hello', 'excuse', 'me'])
const NEG_EN = new Set(['no', 'not', 'never', 'none', 'nothing', 'nobody', 'neither', 'nope'])

// Japonês: `了` e `的` NÃO são removidos em `ja`; fórmulas de cortesia e desinência `-mashita` são tratadas como funcionais.
const PARTICULAS_JA = /^[はをがにでのもねよかへとさん]$/u
const STOP_JA = new Set([
  'です', 'ます', 'まし', 'ま', 'した', 'から', 'ので', 'わたし', '私', 'これ', 'それ', 'あれ',
  'おねがいします', 'ください', 'ありがとう', 'はい', 'ええ', 'あの', 'えっと', 'じゃあ', 'では',
])
const CORTESIA_JA = new Set(['おねがいします', 'ください', 'ありがとう', 'はい', 'ええ', 'あの', 'えっと', 'じゃあ', 'では'])
const EXPRESSOES_JA = /(お願いします|おねがいします|下さい|ください|ありがとうございます|ありがとう)/gu
const NEG_JA = new Set(['いいえ', 'いや', 'ない', 'ません', 'だめ', 'ちがいます', '違います'])

// Mandarim: partículas modais/estruturais em STOP_ZH (preservadas em `tokensBrutos` para pares mínimos).
const PARTICULAS_ZH = /^[的了吗呢吧啊呀哦]$/u
const STOP_ZH = new Set(['请', '嗯', '谢谢'])
// 请 pode ocupar um slot sintático contrastivo: preservar posição nos pares mínimos.
const CORTESIA_ZH = new Set(['嗯', '谢谢'])
const EXCECOES_NEG_ZH = new Set(['对不起', '不错', '不客气', '不用谢'])
const PRONOME_VERBO_ZH = /^(我|你|他|她|它)(在|去|来|是|有|想|要|会|能|说|看|吃|喝|坐|给|不|没|很|也|都)(.*)$/u
const AUX_VERBO_ZH = /^(想|要|会|能|不|没)(去|来|在|是|有|看|吃|喝|说|打|买|坐)$/u

// Árabe: vocativo (`يا <nome>`, `يا <título> <nome>` sem atravessar vírgula) e cortesia `لو سمحت`.
const VOCATIVO_AR = /(^|[^\p{L}])يا\s+(?:(?:عم|دكتور|دكتوره|استاذ|استاذه|حاج|حاجه|ست|اسطى)\s+)?\p{L}+/gu
const CORTESIA_AR_FRASE = /(^|[^\p{L}])لو\s+سمحت(?:ي|وا)?(?=$|[^\p{L}])/gu
const STOP_AR = new Set(['يا', 'سمحت', 'سمحتي', 'سمحتوا'])
const NEG_AR = new Set(['مش', 'لا'])

function foldLatino(t: string): string {
  return t
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Expande contrações comuns do inglês para preservar negações (`can't` → `can not`, `isn't` → `is not`) nos tokens. */
function expandirIngles(t: string): string {
  return t
    .replace(/\bcan't\b|\bcannot\b|\bcant\b/g, 'can not')
    .replace(/\bwon't\b|\bwont\b/g, 'will not')
    .replace(/\bshan't\b|\bshant\b/g, 'shall not')
    .replace(/\b(do|does|did|is|are|was|were|could|would|should|have|has|had)n't\b/g, '$1 not')
    .replace(/\b(dont|doesnt|didnt|isnt|arent|wasnt|werent|couldnt|wouldnt|shouldnt|havent|hasnt|hadnt)\b/g, m => `${m.slice(0, -2)} not`)
    .replace(/\bi'm\b|\bim\b/g, 'i am')
    .replace(/\b(you|we|they)'re\b/g, '$1 are')
    .replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
    .replace(/\b(i|you|he|she|it|we|they)'ll\b/g, '$1 will')
    .replace(/\b(it|that|there|here|what|where|who|he|she)'s\b/g, '$1 is')
    .replace(/\blet's\b/g, 'let us')
}

function tokenizarJa(t: string): string[] {
  const norm = t.normalize('NFKC')
  const out: string[] = []
  let last = 0
  for (const m of norm.matchAll(EXPRESSOES_JA)) {
    const idx = m.index ?? 0
    if (idx > last) {
      out.push(...segmentar(norm.slice(last, idx).replace(/[、。，！？!?]/g, ' '), 'ja'))
    }
    const expr = m[0]
    if (expr === 'お願いします' || expr === 'おねがいします') out.push('おねがいします')
    else if (expr === '下さい' || expr === 'ください') out.push('ください')
    else out.push('ありがとう')
    last = idx + expr.length
  }
  if (last < norm.length) {
    out.push(...segmentar(norm.slice(last).replace(/[、。，！？!?]/g, ' '), 'ja'))
  }
  return out
}

function tokenizarZh(t: string): string[] {
  const segs = segmentar(t.normalize('NFKC').replace(/[、。，！？!?]/g, ' '), 'zh')
  const out: string[] = []
  for (const s of segs) {
    const m = PRONOME_VERBO_ZH.exec(s)
    if (m) {
      out.push(m[1])
      const resto = m[2] + m[3]
      const m2 = AUX_VERBO_ZH.exec(resto)
      if (m2) out.push(m2[1], m2[2])
      else if (m[3]) out.push(m[2], ...segmentar(m[3], 'zh'))
      else out.push(m[2])
      continue
    }
    const m2 = AUX_VERBO_ZH.exec(s)
    if (m2) out.push(m2[1], m2[2])
    else out.push(s)
  }
  return out
}

function tokenizarAr(t: string): string[] {
  // Remove "لو سمحت" como fórmula de cortesia e vocativos "يا <título> <nome>" (respeitando vírgula em "يا عم، شاي").
  const limpo = grafiaAr(t)
    .replace(CORTESIA_AR_FRASE, '$1 ')
    .replace(VOCATIVO_AR, '$1 ')
  const palavras = limpo.match(/[\p{L}\p{N}]+/gu) ?? []
  return palavras
    .filter(w => !STOP_AR.has(w))
}

/** Tokens brutos do texto no idioma (preservam partículas, stopwords, preposições e palavras de 1 letra). */
export function tokensBrutos(t: string, lang?: string): string[] {
  const idioma = resolverIdioma(t, lang)
  if (idioma === 'ja') return tokenizarJa(t)
  if (idioma === 'zh') return tokenizarZh(t)
  if (idioma === 'arz') return tokenizarAr(t)
  let folded = idioma === 'en' ? expandirIngles(foldLatino(t)) : foldLatino(t)
  // Fórmulas compostas de cortesia colapsadas para o núcleo de cortesia sem apagar palavras em outros contextos.
  if (idioma === 'fr') folded = folded.replace(/\bmerci\s+beaucoup\b/g, 'merci')
    .replace(/\bs[’' ]?il\s+(?:vous|te)\s+plait\b/g, 'svp')
  else if (idioma === 'de') folded = folded.replace(/\bvielen\s+dank\b/g, 'danke').replace(/\bbitte\s+scho?en\b/g, 'bitte')
    .replace(/\bmochte\s+gerne?\b/g, 'mochte')
  else if (idioma === 'en') folded = folded.replace(/\bthank\s+you(?:\s+(?:very|so)\s+much)?\b|\bthanks\s+a\s+lot\b/g, 'thanks')
  return folded.replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
}

function ehStopword(w: string, idioma: IdiomaCasamento): boolean {
  if (idioma === 'ja') return PARTICULAS_JA.test(w) || STOP_JA.has(w)
  if (idioma === 'zh') return PARTICULAS_ZH.test(w) || STOP_ZH.has(w)
  if (idioma === 'arz') return STOP_AR.has(w)
  if (idioma === 'de') return w.length <= 1 || STOP_DE.has(w)
  if (idioma === 'fr') return w.length <= 1 || STOP_FR.has(w)
  if (idioma === 'en') return w.length <= 1 || STOP_EN.has(w)
  return w.length <= 1
}

function ehCortesia(w: string, idioma: IdiomaCasamento): boolean {
  if (idioma === 'de') return CORTESIA_DE.has(w)
  if (idioma === 'fr') return CORTESIA_FR.has(w)
  if (idioma === 'en') return CORTESIA_EN.has(w)
  if (idioma === 'ja') return CORTESIA_JA.has(w)
  if (idioma === 'zh') return CORTESIA_ZH.has(w)
  return false
}

function temNegacao(raw: readonly string[], idioma: IdiomaCasamento): boolean {
  if (idioma === 'de') return raw.some(w => NEG_DE.has(w))
  if (idioma === 'fr') {
    // Em francês, ", non ?" no fim de uma frase longa é confirmação ("não é?"), não negação da frase.
    const semTag = raw.length >= 4 && raw[raw.length - 1] === 'non' ? raw.slice(0, -1) : raw
    return semTag.some(w => NEG_FR.has(w))
  }
  if (idioma === 'en') return raw.some(w => NEG_EN.has(w))
  if (idioma === 'ja') return raw.some(w => NEG_JA.has(w) || w.endsWith('ません') || w.endsWith('ない'))
  if (idioma === 'zh') return raw.some(w => !EXCECOES_NEG_ZH.has(w) && (w === '不' || w === '没' || w === '别' || w.startsWith('不') || w.startsWith('没')))
  if (idioma === 'arz') return raw.some(w => NEG_AR.has(w) || (w.length >= 4 && w.startsWith('م') && w.endsWith('ش')))
  return false
}

/** Tokens de conteúdo do texto no idioma (sem stopwords, partículas ou fórmulas puras de cortesia). */
export function tokensConteudo(t: string, lang?: string): string[] {
  const idioma = resolverIdioma(t, lang)
  return tokensBrutos(t, idioma).filter(w => !ehStopword(w, idioma))
}

/**
 * Equivalência de produção árabe ignorando vocativo (`يا ...`) e cortesia (`لو سمحت`).
 * Usada em `sayFree` para aceitar `"بتاع سيد لو سمحت"` sobre a produção `"بتاع سيد"`.
 */
export function mesmaProducaoAr(producao: string, text: string): boolean {
  if (!ARABE.test(text)) return false
  const a = tokensConteudo(producao, 'arz').join(' ')
  const b = tokensConteudo(text, 'arz').join(' ')
  return a.length > 0 && a === b
}

// --- Similaridade lexical (prefixo seguro só em latim, menor peso que igualdade exata) ---

function ehIdiomaLatino(idioma: IdiomaCasamento): boolean {
  return idioma === 'de' || idioma === 'fr' || idioma === 'en' || idioma === 'lat'
}

function prefixoComum(a: string, b: string): number {
  const n = Math.min(a.length, b.length)
  let i = 0
  while (i < n && a[i] === b[i]) i++
  return i
}

const PESO_PREFIXO = 0.65
const PESO_GENERO_POSSE_AR = 0.85
const SUFIXOS_POSSE_AR = ['ي', 'يا', 'ك', 'كي', 'كو', 'كم', 'ه', 'ها', 'هم', 'نا', 'ني']

/**
 * Em árabe egípcio, a mesma posse concorda em gênero com o objeto (`بتاعي` masc. ↔ `بتاعتي` fem.),
 * inserindo apenas `ت` antes do MESMO sufixo possessivo. Nunca confunde posse diferente (`بتاع` × `بتاعي`, `بحب` × `بحبه`).
 */
function mesmaPosseOutroGeneroAr(a: string, b: string): boolean {
  const [curta, longa] = a.length < b.length ? [a, b] : [b, a]
  if (longa.length !== curta.length + 1 || curta.length < 4) return false
  for (const suf of SUFIXOS_POSSE_AR) {
    if (!curta.endsWith(suf) || !longa.endsWith(suf)) continue
    const raiz = curta.slice(0, -suf.length)
    if (raiz.length >= 3 && longa === `${raiz}ت${suf}`) return true
  }
  return false
}

/**
 * Em árabe, alternância ortográfica egípcio ↔ MSA com vogal longa `ا` estritamente no meio da palavra
 * (`بكم` ↔ `بكام`, `كم` ↔ `كام`). Nunca casa acréscimo no final (`بتاع` × `بتاعي`, `بحب` × `بحبه`).
 */
function alifMedialAr(a: string, b: string): boolean {
  const [curta, longa] = a.length < b.length ? [a, b] : [b, a]
  if (longa.length !== curta.length + 1 || curta.length < 2) return false
  for (let i = 1; i < curta.length; i++) {
    if (`${curta.slice(0, i)}ا${curta.slice(i)}` === longa) return true
  }
  return false
}

function pesoToken(w: string, conjunto: ReadonlySet<string>, idioma: IdiomaCasamento): number {
  if (conjunto.has(w)) return 1
  if (idioma === 'arz') {
    for (const x of conjunto) if (mesmaPosseOutroGeneroAr(w, x) || alifMedialAr(w, x)) return PESO_GENERO_POSSE_AR
    return 0
  }
  if (!ehIdiomaLatino(idioma) || w.length < 4) return 0
  for (const x of conjunto) {
    if (x.length < 4) continue
    const p = prefixoComum(w, x)
    if (p >= 4 && p / Math.max(w.length, x.length) >= 0.6) return PESO_PREFIXO
  }
  return 0
}

// --- Sinal de ordem sobre tokens comuns (LCS + pares concordantes, imune a stopwords extras) ---

function lcsLen(a: readonly string[], b: readonly string[]): number {
  const m = a.length, n = b.length
  if (!m || !n) return 0
  const dp = new Uint16Array(n + 1)
  for (let i = 1; i <= m; i++) {
    let prev = 0
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1])
      prev = tmp
    }
  }
  return dp[n]
}

function scoreOrdem(saidRaw: readonly string[], candRaw: readonly string[]): number {
  const candSet = new Set(candRaw)
  const saidSet = new Set(saidRaw)
  const sComuns = saidRaw.filter(t => candSet.has(t))
  const cComuns = candRaw.filter(t => saidSet.has(t))
  const k = Math.min(sComuns.length, cComuns.length)
  if (k < 2) return 0

  const lcs = lcsLen(sComuns, cComuns) / k

  // Fração de pares ordenados concordantes entre tokens únicos comuns (invariante a tamanho).
  const posCand = new Map<string, number>()
  for (let i = 0; i < cComuns.length; i++) if (!posCand.has(cComuns[i])) posCand.set(cComuns[i], i)
  const seqPos: number[] = []
  const vistos = new Set<string>()
  for (const t of sComuns) {
    if (vistos.has(t)) continue
    vistos.add(t)
    const p = posCand.get(t)
    if (p !== undefined) seqPos.push(p)
  }
  let pares = 0, concordantes = 0
  for (let i = 0; i < seqPos.length; i++) {
    for (let j = i + 1; j < seqPos.length; j++) {
      pares++
      if (seqPos[i] < seqPos[j]) concordantes++
    }
  }
  const tau = pares > 0 ? concordantes / pares : 0
  return 0.5 * lcs + 0.5 * tau
}

// --- Avaliação de formas e contraste par-a-par ---

interface FormaAnalisada {
  raw: string[]
  rawSet: Set<string>
  content: string[]
  contentSet: Set<string>
  neg: boolean
}

interface AvaliacaoForma {
  forma: FormaAnalisada
  recall: number
  f1: number
  coberturaCompleta: boolean
  precisaoCompleta: boolean
  exactRatio: number
  order: number
  base: number
}

function analisarForma(texto: string, idioma: IdiomaCasamento): FormaAnalisada {
  const raw = tokensBrutos(texto, idioma)
  const content = raw.filter(w => !ehStopword(w, idioma))
  return { raw, rawSet: new Set(raw), content, contentSet: new Set(content), neg: temNegacao(raw, idioma) }
}

function avaliarForma(
  forma: FormaAnalisada,
  saidRaw: readonly string[],
  saidContentSet: ReadonlySet<string>,
  idioma: IdiomaCasamento,
): AvaliacaoForma {
  const candC = [...forma.contentSet]
  const saidC = [...saidContentSet]
  if (!candC.length || !saidC.length) {
    return { forma, recall: 0, f1: 0, coberturaCompleta: false, precisaoCompleta: false, exactRatio: 0, order: 0, base: 0 }
  }
  let hitsCand = 0, exactCand = 0
  for (const w of candC) {
    const p = pesoToken(w, saidContentSet, idioma)
    hitsCand += p
    if (p === 1) exactCand++
  }
  if (hitsCand === 0) {
    return { forma, recall: 0, f1: 0, coberturaCompleta: false, precisaoCompleta: false, exactRatio: 0, order: 0, base: 0 }
  }
  let hitsSaid = 0, matchedSaid = 0
  for (const x of saidC) {
    const p = pesoToken(x, forma.contentSet, idioma)
    hitsSaid += p
    if (p === 1) matchedSaid++
  }
  const recall = hitsCand / candC.length
  const precision = hitsSaid / saidC.length
  const f1 = (2 * recall * precision) / (recall + precision)
  const exactRatio = exactCand / hitsCand
  const order = scoreOrdem(saidRaw, forma.raw)
  const base = f1 + 0.03 * exactRatio + 0.05 * order
  return {
    forma,
    recall,
    f1,
    coberturaCompleta: exactCand === candC.length,
    precisaoCompleta: matchedSaid === saidC.length,
    exactRatio,
    order,
    base,
  }
}

interface Candidato {
  choice: Choice
  deForma: FormaAnalisada
  melhor: AvaliacaoForma
  total: number
}

function contarIntersecao(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let n = 0
  for (const x of a) if (b.has(x)) n++
  return n
}

/**
 * Verifica se, no slot exato onde `pComExtra` tem o token contrastivo `onlyExtra` e `pBase` não tem,
 * a fala substituiu os tokens intermediários de `pBase` por um token de conteúdo estranho
 * (ex.: `J'aime [du] film` no lugar de `J'aime [de] ce film` × `J'aime ce film`), sem falsos positivos
 * para advérbios/acréscimos que preservam `pBase` (`Oui, j'aime bien ce film`).
 */
function temSubstituicaoNoSlot(
  saidRaw: readonly string[],
  pComExtra: FormaAnalisada,
  pBase: FormaAnalisada,
  onlyExtra: readonly string[],
  idioma: IdiomaCasamento,
): boolean {
  for (const tok of onlyExtra) {
    const pos = pComExtra.raw.indexOf(tok)
    if (pos < 0) continue
    let esq: string | null = null
    for (let i = pos - 1; i >= 0; i--) {
      if (pBase.contentSet.has(pComExtra.raw[i])) { esq = pComExtra.raw[i]; break }
    }
    let dir: string | null = null
    for (let i = pos + 1; i < pComExtra.raw.length; i++) {
      if (pBase.contentSet.has(pComExtra.raw[i])) { dir = pComExtra.raw[i]; break }
    }
    if (!esq || !dir) continue
    const sEsq = saidRaw.indexOf(esq)
    const sDir = sEsq >= 0 ? saidRaw.indexOf(dir, sEsq + 1) : -1
    if (sEsq < 0 || sDir < 0) continue

    const entreSaid = saidRaw.slice(sEsq + 1, sDir)
    const temEstranho = entreSaid.some(t => !ehStopword(t, idioma) && !pBase.rawSet.has(t))
    if (!temEstranho) continue

    const bEsq = pBase.raw.indexOf(esq)
    const bDir = bEsq >= 0 ? pBase.raw.indexOf(dir, bEsq + 1) : -1
    const entreBase = bEsq >= 0 && bDir > bEsq ? pBase.raw.slice(bEsq + 1, bDir) : []
    const faltouAlgoDaBase = entreBase.length === 0 || entreBase.some(t => !entreSaid.includes(t))
    if (faltouAlgoDaBase) return true
  }
  return false
}

/**
 * Calcula o delta contrastivo entre dois candidatos elegíveis `a` e `b` em `[-1, +1]`.
 * Positivo favorece `a`; negativo favorece `b`; `0` indica ausência de pista discriminante.
 */
function deltaContrastivo(
  a: Candidato,
  b: Candidato,
  saidRaw: readonly string[],
  saidRawSet: ReadonlySet<string>,
  saidNeg: boolean,
  idioma: IdiomaCasamento,
): { delta: number; conflito?: boolean } {
  // 1. Escolhe o par de formas que forma o par mínimo mais próximo entre `a` e `b`.
  const pares: [FormaAnalisada, FormaAnalisada][] = [
    [a.deForma, b.deForma],
    [a.melhor.forma, b.melhor.forma],
    [a.deForma, b.melhor.forma],
    [a.melhor.forma, b.deForma],
  ]

  let melhorPar: {
    pA: FormaAnalisada
    pB: FormaAnalisada
    onlyA: string[]
    onlyB: string[]
    diffLen: number
    sobrep: number
  } | null = null

  for (const [pA, pB] of pares) {
    const minRaw = Math.min(pA.rawSet.size, pB.rawSet.size)
    if (minRaw === 0) continue
    const sharedContent = contarIntersecao(pA.contentSet, pB.contentSet)
    if (sharedContent === 0) continue
    const sharedRaw = contarIntersecao(pA.rawSet, pB.rawSet)
    const sobrep = sharedRaw / minRaw
    if (sobrep < 0.5) continue

    // Verifica se a fala de fato tocou no núcleo comum desse par.
    let falaNoNucleo = false
    for (const t of pA.contentSet) {
      if (pB.contentSet.has(t) && saidRawSet.has(t)) { falaNoNucleo = true; break }
    }
    if (!falaNoNucleo) continue

    const rawOnlyA = [...pA.rawSet].filter(t => !pB.rawSet.has(t) && !b.melhor.forma.rawSet.has(t))
    const rawOnlyB = [...pB.rawSet].filter(t => !pA.rawSet.has(t) && !a.melhor.forma.rawSet.has(t))
    const semCortA = rawOnlyA.filter(t => !ehCortesia(t, idioma))
    const semCortB = rawOnlyB.filter(t => !ehCortesia(t, idioma))
    const onlyA = semCortA.length || semCortB.length ? semCortA : rawOnlyA
    const onlyB = semCortA.length || semCortB.length ? semCortB : rawOnlyB
    const diffLen = onlyA.length + onlyB.length

    if (!melhorPar || diffLen < melhorPar.diffLen || (diffLen === melhorPar.diffLen && sobrep > melhorPar.sobrep)) {
      melhorPar = { pA, pB, onlyA, onlyB, diffLen, sobrep }
    }
  }

  // Polaridade (negação vs afirmação): quando duas escolhas competidoras têm polaridades opostas
  // e não há contraste lexical não-polaridade decidindo contra, a presença/ausência de negação decide.
  const polaridade = a.melhor.forma.neg !== b.melhor.forma.neg ? (a.melhor.forma.neg === saidNeg ? 1 : -1) : 0

  if (!melhorPar) return { delta: polaridade }
  const { pA, pB, onlyA, onlyB } = melhorPar

  if (onlyA.length > 0 && onlyB.length > 0) {
    const rA = onlyA.filter(t => saidRawSet.has(t)).length / onlyA.length
    const rB = onlyB.filter(t => saidRawSet.has(t)).length / onlyB.length
    if (rA !== rB) return { delta: rA - rB }
    if (polaridade !== 0) return { delta: polaridade }
    // Par mínimo estreito entre as formas ativas em que o jogador omitiu os traços discriminantes dos dois lados:
    // não deixa assimetria de comprimento/stopword decidir entre ok:true e ok:false.
    if (
      rA === 0 && rB === 0
      && pA === a.melhor.forma && pB === b.melhor.forma
      && onlyA.length <= 2 && onlyB.length <= 2 && melhorPar.sobrep >= 0.6
    ) {
      return { delta: 0, conflito: true }
    }
    return { delta: 0 }
  }
  if (onlyA.length > 0 && onlyB.length === 0) {
    const rA = onlyA.filter(t => saidRawSet.has(t)).length / onlyA.length
    if (rA > 0) return { delta: rA }
    if (polaridade !== 0) return { delta: polaridade }
    if (temSubstituicaoNoSlot(saidRaw, pA, pB, onlyA, idioma)) return { delta: 0, conflito: true }
    return { delta: -1 }
  }
  if (onlyB.length > 0 && onlyA.length === 0) {
    const rB = onlyB.filter(t => saidRawSet.has(t)).length / onlyB.length
    if (rB > 0) return { delta: -rB }
    if (polaridade !== 0) return { delta: polaridade }
    if (temSubstituicaoNoSlot(saidRaw, pB, pA, onlyB, idioma)) return { delta: 0, conflito: true }
    return { delta: 1 }
  }
  // Mesmo conjunto de tokens brutos (par reordenado, ex.: "师傅，去鼓楼" × "鼓楼，去师傅"): ordem decide.
  return { delta: scoreOrdem(saidRaw, pA.raw) - scoreOrdem(saidRaw, pB.raw) }
}

const MIN_SCORE = 0.34
const PESO_CONTRASTE = 0.45
const TIE_EPS = 0.015

function semArtigoAr(w: string): string {
  return w.length >= 4 && w.startsWith('ال') ? w.slice(2) : w
}

function tokensDaEscolha(c: Choice, idioma: IdiomaCasamento): Set<string> {
  const s = new Set<string>(tokensConteudo(c.de, idioma))
  for (const p of c.producoes ?? []) {
    for (const t of tokensConteudo(p, idioma)) s.add(t)
  }
  return s
}

function contemTermoEscolha(tok: string, conjunto: ReadonlySet<string>, idioma: IdiomaCasamento): boolean {
  if (conjunto.has(tok)) return true
  if (idioma === 'arz') {
    const base = semArtigoAr(tok)
    if (base.length >= 2) {
      for (const t of conjunto) {
        if (semArtigoAr(t) === base) return true
      }
    }
  }
  return false
}

const FUNCIONAL_AR_NAO_CONTRASTIVO = new Set(['ده', 'دي', 'دول'])

/**
 * Rejeita correspondência fraca (cobertura < 0.5) quando a fala traz um termo de conteúdo
 * ausente na escolha vencedora mas presente em outra escolha de `ok` oposto
 * (ex.: "مابحبش الشاي" frente a "مابحبش الكشري. الحساب لو سمحت." × "بحب شاي.").
 */
function contaminadoPorEscolhaOposta(
  vencedor: Candidato,
  choices: readonly Choice[],
  saidContent: readonly string[],
  idioma: IdiomaCasamento,
): boolean {
  if (vencedor.melhor.coberturaCompleta || vencedor.melhor.recall >= 0.5) return false
  const tokensVencedor = tokensDaEscolha(vencedor.choice, idioma)
  const estranhos = saidContent.filter(w =>
    !(idioma === 'arz' && FUNCIONAL_AR_NAO_CONTRASTIVO.has(w)) &&
    !contemTermoEscolha(w, tokensVencedor, idioma),
  )
  if (!estranhos.length) return false
  for (const outra of choices) {
    if (outra === vencedor.choice || outra.ok === vencedor.choice.ok) continue
    const tokensOutra = tokensDaEscolha(outra, idioma)
    if (estranhos.some(w => contemTermoEscolha(w, tokensOutra, idioma))) return true
  }
  return false
}

function resolverEmpateSeguro(empatados: readonly Choice[]): Choice | null {
  if (!empatados.length) return null
  if (empatados.length === 1) return empatados[0]
  const todasOk = empatados.every(c => c.ok)
  const mesmaIntencao = empatados.every(c => Boolean(c.info) === Boolean(empatados[0].info))
  return todasOk && mesmaIntencao ? empatados[0] : null
}

function resolverExato(choices: readonly Choice[], chaveTexto: string, idioma: IdiomaCasamento): { achou: boolean; escolha: Choice | null } {
  const exatosDe = choices.filter(c => answerKey(c.de, idioma) === chaveTexto)
  if (exatosDe.length) return { achou: true, escolha: resolverEmpateSeguro(exatosDe) }
  const exatosProd = choices.filter(c => c.producoes?.some(p => answerKey(p, idioma) === chaveTexto))
  if (exatosProd.length) return { achou: true, escolha: resolverEmpateSeguro(exatosProd) }
  return { achou: false, escolha: null }
}

/**
 * Correspondência exata normalizada (por `choice.de` e depois `choice.producoes`), com desempate seguro.
 * Prioriza a opção visível exata e evita que empates conflitantes avancem.
 */
export function matchExactChoice(text: string, choices: Choice[], lang?: string): Choice | null {
  if (!choices.length) return null
  const idioma = resolverIdioma(text, lang, choices)
  const chaveTexto = answerKey(text, idioma)
  if (!/[\p{L}\p{N}]/u.test(chaveTexto)) return null
  return resolverExato(choices, chaveTexto, idioma).escolha
}

/**
 * Casa uma resposta livre com a escolha mais provável do nó, sem IA.
 * - Normalização e stopwords isoladas por idioma (`de`, `fr`, `en`, `ja`, `zh`, `arz`/`ar`).
 * - Avalia `choice.de` e variantes fiéis em `choice.producoes` (tolerando cortesia/stopwords extras).
 * - Contrasta pares mínimos preservando partículas, artigos, preposições, palavras de 1 letra, polaridade e ordem.
 * - Desempate seguro: nunca cai em `choices[0]` (`ok: false`) diante de empate conflitante.
 */
export function matchChoice(text: string, choices: Choice[], lang?: string): Choice | null {
  if (!choices.length) return null
  const idioma = resolverIdioma(text, lang, choices)
  const chaveTexto = answerKey(text, idioma)
  if (!/[\p{L}\p{N}]/u.test(chaveTexto)) return null

  // 1. Correspondência exata normalizada (por `choice.de` ou `choice.producoes`), com desempate seguro.
  const exato = resolverExato(choices, chaveTexto, idioma)
  if (exato.achou) return exato.escolha

  // 2. Gate de substância: entrada feita só de partículas, vocativo ou cortesia nunca casa no fuzzy.
  const saidRaw = tokensBrutos(text, idioma)
  const saidContent = saidRaw.filter(w => !ehStopword(w, idioma))
  if (!saidContent.length) return null
  const saidRawSet = new Set(saidRaw)
  const saidContentSet = new Set(saidContent)
  const saidNeg = temNegacao(saidRaw, idioma)

  // Uma cópia com cortesia ou acentos diferentes não deve perder para uma
  // produção curta de outra opção nem para a soma de contrastes com terceiros.
  const semCortesia = (raw: readonly string[]) => raw.filter(t => !ehCortesia(t, idioma)).join(' ')
  const chaveBruta = semCortesia(saidRaw)
  const equivalentes = choices.filter(c => semCortesia(tokensBrutos(c.de, idioma)) === chaveBruta)
  if (equivalentes.length) return resolverEmpateSeguro(equivalentes)

  // 3. Pontua cada escolha: `choice.de` entra pelo limiar fuzzy; `choice.producoes` só entra se a fala
  //    cobrir integralmente o conteúdo da variante sem palavras estranhas (ex.: hiragana + おねがいします).
  const elegiveis: Candidato[] = []
  for (const choice of choices) {
    const deForma = analisarForma(choice.de, idioma)
    const avDe = avaliarForma(deForma, saidRaw, saidContentSet, idioma)
    let melhor: AvaliacaoForma | null = avDe.f1 >= MIN_SCORE ? avDe : null

    const deKey = answerKey(choice.de, idioma)
    const vistas = new Set<string>(deKey ? [deKey] : [])
    for (const p of choice.producoes ?? []) {
      const k = answerKey(p, idioma)
      if (!k || vistas.has(k)) continue
      vistas.add(k)
      const forma = analisarForma(p, idioma)
      const av = avaliarForma(forma, saidRaw, saidContentSet, idioma)
      if (av.coberturaCompleta && av.precisaoCompleta && av.f1 >= MIN_SCORE) {
        if (!melhor || av.base > melhor.base) melhor = av
      }
    }

    if (melhor) {
      elegiveis.push({ choice, deForma, melhor, total: melhor.base })
    }
  }

  if (!elegiveis.length) return null
  if (elegiveis.length === 1) {
    return contaminadoPorEscolhaOposta(elegiveis[0], choices, saidContent, idioma) ? null : elegiveis[0].choice
  }

  // 4. Camada contrastiva simétrica par-a-par (polaridade, pares mínimos e ordem).
  const conflitos: [number, number][] = []
  for (let i = 0; i < elegiveis.length; i++) {
    for (let j = i + 1; j < elegiveis.length; j++) {
      const res = deltaContrastivo(elegiveis[i], elegiveis[j], saidRaw, saidRawSet, saidNeg, idioma)
      if (res.conflito) conflitos.push([i, j])
      if (Math.abs(res.delta) > 0.01) {
        elegiveis[i].total += PESO_CONTRASTE * res.delta
        elegiveis[j].total -= PESO_CONTRASTE * res.delta
      }
    }
  }

  // 5. Seleção do topo com desempate seguro (nunca cai cegamente em choices[0] errado).
  let maxTotal = -Infinity
  for (const c of elegiveis) if (c.total > maxTotal) maxTotal = c.total
  const topoIdx = elegiveis.map((c, idx) => ({ c, idx })).filter(({ c }) => maxTotal - c.total <= TIE_EPS)
  // Se o vencedor está em conflito de slot com outro candidato de `ok` diferente, devolve null (pede para repetir).
  for (const [i, j] of conflitos) {
    if (elegiveis[i].choice.ok !== elegiveis[j].choice.ok && topoIdx.some(({ idx }) => idx === i || idx === j)) {
      return null
    }
  }
  const escolha = resolverEmpateSeguro(topoIdx.map(({ c }) => c.choice))
  if (!escolha) return null
  const venc = topoIdx.find(({ c }) => c.choice === escolha)?.c
  if (venc && contaminadoPorEscolhaOposta(venc, choices, saidContent, idioma)) return null
  return escolha
}
