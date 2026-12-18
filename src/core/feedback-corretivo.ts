// Feedback corretivo diagnóstico para produção livre não reconhecida.
// Puro: sem DOM, sem rede, sem API paga. A distância de edição só classifica o desvio;
// nunca promove erro de artigo, acento ou letra a acerto.
//
// O chamador (ex.: sayFree) passa as variantes aceitas (`producoes` e/ou `de`).
// Na 1ª tentativa o prompt é metalinguístico e não traz a resposta completa.
// A partir da 2ª, `reformulacao` pode trazer o recast da variante mais próxima.
import { answerKey } from './casamento.ts'

export type TipoDesvio =
  | 'vazia'
  | 'artigo-ou-genero'
  | 'ortografia-ou-acento'
  | 'palavra-faltante'
  | 'ordem-ou-estrutura'
  | 'desconhecida'

export interface DiagnosticoCorretivo {
  tipo: TipoDesvio
  /** Elicitação curta em português. Não contém a resposta completa. */
  prompt: string
  /** true só quando `reformulacao` entrega o recast (tentativa >= 2). */
  revelouResposta: boolean
  /** Recast modelo. Ausente na 1ª tentativa. */
  reformulacao?: string
  /**
   * true quando a entrada já coincide com uma variante pela mesma chave de `answerKey`
   * (caixa, espaços e pontuação de borda). Não é desvio; o jogo é que não a reconheceu
   * por outro critério. `tipo` fica `desconhecida` porque não há classe de acerto neste contrato.
   */
  coincide: boolean
}

export interface DiagnosticoOpts {
  /** 1 = sem recast. >= 2 pode incluir `reformulacao`. Omissão conta como 1. */
  tentativa?: number
}

const ARTIGOS: Record<string, ReadonlySet<string>> = {
  de: new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines']),
  fr: new Set(['le', 'la', 'les', 'un', 'une', 'du', 'des', 'au', 'aux', "l'", "d'"]),
  en: new Set(['the', 'a', 'an']),
  es: new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas']),
  it: new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', "l'", "un'"]),
}

const PROMPT_ACENTO = 'Falta um acento/trema em uma das palavras.'
const PROMPT_ACENTO_SOBRA = 'Sobrou um acento/trema em uma das palavras.'
const PROMPT_LETRA = 'Quase: confira a grafia — uma letra difere.'
const PROMPT_FALTA = 'Falta uma palavra importante na frase.'
const PROMPT_ORDEM = 'As palavras estão quase todas; confira a ordem.'
const PROMPT_DISTANTE = 'Não reconheci essa resposta. Tente de novo com as palavras da situação.'
const PROMPT_VAZIA = 'A resposta veio vazia. Escreva uma tentativa no idioma.'
const PROMPT_ARTIGO_SEM_NOME = 'Quase lá: confira o artigo (gênero ou caso).'
const PROMPT_GENERICO = 'Quase. Ajuste a forma — eu ainda não entrego a resposta.'

interface Partes {
  artigos: string[]
  conteudo: string[]
}

interface Avaliacao {
  tipo: TipoDesvio
  ordem: number
  distancia: number
  indice: number
  prompt: string
  esperada: string
}

function langBase(lang: string): string {
  return lang.trim().toLowerCase().split(/[-_]/)[0] ?? ''
}

function ehArtigo(token: string, lang: string): boolean {
  return ARTIGOS[langBase(lang)]?.has(token) ?? false
}

/** Dobrar só para diagnóstico (acento, trema, ß). A aceitação do cloze não usa isto. */
function foldTok(token: string): string {
  return token
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Quantos diacríticos (e ß) a frase tem: diz se o desvio de acento é falta ou sobra. */
function marcas(tokens: readonly string[]): number {
  const t = tokens.join(' ')
  return (t.match(/ß/g)?.length ?? 0) + (t.normalize('NFD').match(/\p{M}/gu)?.length ?? 0)
}

/** "Käffee" diante de "Kaffee" sobra trema; "Tute" diante de "Tüte" falta. Empate fica no texto de falta. */
function promptAcento(entrada: readonly string[], esperada: readonly string[]): string {
  return marcas(entrada) > marcas(esperada) ? PROMPT_ACENTO_SOBRA : PROMPT_ACENTO
}

function tokenizar(texto: string, lang: string): string[] {
  const chave = answerKey(texto, lang)
  if (!chave) return []
  const base = langBase(lang)
  const brutos = chave.split(/\s+/u).filter(Boolean)
  const saida: string[] = []
  for (const tok of brutos) {
    const elidido = base === 'fr'
      ? /^(l'|d')([\p{L}\p{N}].+)$/u.exec(tok)
      : base === 'it'
        ? /^(l'|un')([\p{L}\p{N}].+)$/u.exec(tok)
        : null
    if (elidido?.[1] && elidido[2]) saida.push(elidido[1], elidido[2])
    else saida.push(tok)
  }
  return saida
}

function partir(tokens: readonly string[], lang: string): Partes {
  const base = langBase(lang)
  const artigos: string[] = []
  const conteudo: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i] ?? ''
    const prox = tokens[i + 1]
    if (base === 'fr' && t === 'de' && (prox === 'la' || prox === "l'")) {
      artigos.push(`${t} ${prox}`)
      i++
      continue
    }
    if (ehArtigo(t, lang)) artigos.push(t)
    else conteudo.push(t)
  }
  return { artigos, conteudo }
}

function foldLista(tokens: readonly string[]): string[] {
  return tokens.map(foldTok)
}

function iguais(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((t, i) => t === b[i])
}

function multisetIgual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort()
  const sb = [...b].sort()
  return sa.every((t, i) => t === sb[i])
}

function subsequencia(needle: readonly string[], hay: readonly string[]): boolean {
  let j = 0
  for (const t of hay) {
    if (j < needle.length && t === needle[j]) j++
  }
  return j === needle.length
}

function damerau(a: string, b: string): number {
  const A = [...a]
  const B = [...b]
  const n = A.length
  const m = B.length
  if (!n) return m
  if (!m) return n
  if (n > 160 || m > 160) return Math.max(n, m)
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
  for (let i = 0; i <= n; i++) dp[i]![0] = i
  for (let j = 0; j <= m; j++) dp[0]![j] = j
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const custo = A[i - 1] === B[j - 1] ? 0 : 1
      let v = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + custo)
      if (i > 1 && j > 1 && A[i - 1] === B[j - 2] && A[i - 2] === B[j - 1]) {
        v = Math.min(v, dp[i - 2]![j - 2]! + 1)
      }
      dp[i]![j] = v
    }
  }
  return dp[n]![m]!
}

function distanciaFrase(a: readonly string[], b: readonly string[]): number {
  return damerau(foldLista(a).join(' '), foldLista(b).join(' '))
}

function superficie(original: string, token: string, lang: string): string {
  if (!token) return token
  const rx = new RegExp(`(?<![\\p{L}\\p{N}'])${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}'])`, 'giu')
  for (const m of original.matchAll(rx)) {
    if (foldTok(answerKey(m[0], lang)) === foldTok(token)) return m[0]
  }
  return token
}

function nomePertoDoArtigo(tokens: readonly string[], original: string, lang: string): string | null {
  for (let i = 0; i < tokens.length; i++) {
    if (!ehArtigo(tokens[i] ?? '', lang)) continue
    for (let j = i + 1; j < tokens.length; j++) {
      const tok = tokens[j] ?? ''
      if (tok && !ehArtigo(tok, lang)) {
        const nome = superficie(original, tok, lang)
        return [...nome].length >= 2 ? nome : null
      }
    }
  }
  const partes = partir(tokens, lang)
  const ultimo = partes.conteudo[partes.conteudo.length - 1]
  if (!ultimo || [...ultimo].length < 2) return null
  const nome = superficie(original, ultimo, lang)
  return [...nome].length >= 2 ? nome : null
}

function promptArtigo(falta: boolean, nome: string | null): string {
  if (!nome) return PROMPT_ARTIGO_SEM_NOME
  return falta
    ? `Quase: falta o artigo antes de ${nome}.`
    : `Quase lá: confira o artigo antes de ${nome}.`
}

function conteudoIgual(a: Partes, b: Partes): boolean {
  return iguais(foldLista(a.conteudo), foldLista(b.conteudo))
}

function soAcento(a: readonly string[], b: readonly string[]): boolean {
  if (!a.length || a.length !== b.length) return false
  const fa = foldLista(a)
  const fb = foldLista(b)
  return iguais(fa, fb) && !iguais(a, b)
}

function umaLetra(a: readonly string[], b: readonly string[]): boolean {
  if (!a.length || a.length !== b.length) return false
  let diffs = 0
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? ''
    const y = b[i] ?? ''
    if (x === y || foldTok(x) === foldTok(y)) continue
    diffs++
    if (diffs > 1) return false
    const d = Math.min(damerau(x, y), damerau(foldTok(x), foldTok(y)))
    if (d !== 1) return false
  }
  return diffs === 1
}

function trocaDeArtigo(a: readonly string[], b: readonly string[], lang: string): boolean {
  if (!a.length || a.length !== b.length) return false
  let dx = -1
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? ''
    const y = b[i] ?? ''
    if (x === y || foldTok(x) === foldTok(y)) continue
    if (dx >= 0) return false
    dx = i
  }
  if (dx < 0) return false
  const x = a[dx] ?? ''
  const y = b[dx] ?? ''
  if (!ehArtigo(x, lang) && !ehArtigo(y, lang)) return false
  if (ehArtigo(x, lang) && ehArtigo(y, lang)) return true
  // "Haus" × "die" não é artigo: só conta se o núcleo (outro token) permanece.
  return a.some((t, i) => i !== dx && !ehArtigo(t, lang)) || b.some((t, i) => i !== dx && !ehArtigo(t, lang))
}

function faltaPalavra(tentativa: readonly string[], esperada: readonly string[]): boolean {
  const a = foldLista(tentativa)
  const b = foldLista(esperada)
  if (!a.length || a.length >= b.length) return false
  if (!subsequencia(a, b)) return false
  const faltam = b.length - a.length
  // Uma palavra a menos, ou pelo menos metade do conteúdo ainda presente.
  return faltam === 1 || a.length * 2 >= b.length
}

function reordenado(a: readonly string[], b: readonly string[]): boolean {
  if (a.length < 2 || a.length !== b.length) return false
  const fa = foldLista(a)
  const fb = foldLista(b)
  if (iguais(fa, fb)) return false
  return multisetIgual(fa, fb)
}

function vazaResposta(prompt: string, respostas: readonly string[], lang: string): boolean {
  const texto = answerKey(prompt, lang)
  if (!texto) return false
  const cerca = ` ${texto} `
  for (const r of respostas) {
    const k = answerKey(r, lang)
    if (k.length < 2) continue
    if (texto === k || cerca.includes(` ${k} `)) return true
  }
  return false
}

function classificar(entrada: string, esperada: string, lang: string, indice: number): Avaliacao {
  const tA = tokenizar(entrada, lang)
  const tB = tokenizar(esperada, lang)
  const pA = partir(tA, lang)
  const pB = partir(tB, lang)
  const distancia = distanciaFrase(tA, tB)
  const base = { indice, distancia, esperada }

  // Núcleo igual só depois de dobrar o acento não autoriza "confira o artigo":
  // "Tute" diante de "die Tüte" é ortografia, e o prompt não pode soletrar o trema.
  const conteudoEstrito = iguais(pA.conteudo, pB.conteudo)
  const conteudoDobrado = conteudoIgual(pA, pB)
  if (conteudoDobrado && !conteudoEstrito && pA.conteudo.length > 0) {
    return { ...base, tipo: 'ortografia-ou-acento', ordem: 1, prompt: promptAcento(pA.conteudo, pB.conteudo) }
  }

  const artigosDiferem = pA.artigos.join('\0') !== pB.artigos.join('\0')
  if ((conteudoEstrito && artigosDiferem) || trocaDeArtigo(tA, tB, lang)) {
    const falta = pA.artigos.length < pB.artigos.length
    const nome = nomePertoDoArtigo(tB, esperada, lang) ?? nomePertoDoArtigo(tA, entrada, lang)
    return { ...base, tipo: 'artigo-ou-genero', ordem: 0, prompt: promptArtigo(falta, nome) }
  }
  if (soAcento(tA, tB)) {
    return { ...base, tipo: 'ortografia-ou-acento', ordem: 1, prompt: promptAcento(tA, tB) }
  }
  if (umaLetra(tA, tB)) {
    return { ...base, tipo: 'ortografia-ou-acento', ordem: 1, prompt: PROMPT_LETRA }
  }
  if (faltaPalavra(pA.conteudo, pB.conteudo)) {
    return { ...base, tipo: 'palavra-faltante', ordem: 2, prompt: PROMPT_FALTA }
  }
  if (reordenado(tA, tB) || reordenado(pA.conteudo, pB.conteudo)) {
    return { ...base, tipo: 'ordem-ou-estrutura', ordem: 3, prompt: PROMPT_ORDEM }
  }
  return { ...base, tipo: 'desconhecida', ordem: 4, prompt: PROMPT_DISTANTE }
}

export function diagnosticarRespostaLivre(
  entrada: string,
  esperadas: readonly string[],
  lang: string,
  opts?: DiagnosticoOpts,
): DiagnosticoCorretivo {
  const idioma = lang?.trim() ? lang : 'de'
  const variantes = esperadas.filter(e => typeof e === 'string' && e.trim())
  const tentativa = opts?.tentativa
  const revelar = typeof tentativa === 'number' && Number.isFinite(tentativa) && tentativa >= 2
  const tokens = tokenizar(entrada ?? '', idioma)

  if (!tokens.length) {
    const reformulacao = revelar ? variantes[0]?.trim() : undefined
    return {
      tipo: 'vazia',
      prompt: PROMPT_VAZIA,
      revelouResposta: Boolean(reformulacao),
      ...(reformulacao ? { reformulacao } : {}),
      coincide: false,
    }
  }

  const chave = answerKey(entrada, idioma)
  if (chave && variantes.some(v => answerKey(v, idioma) === chave)) {
    return {
      tipo: 'desconhecida',
      prompt: 'Essa forma coincide com uma resposta aceita.',
      revelouResposta: false,
      coincide: true,
    }
  }

  if (!variantes.length) {
    return { tipo: 'desconhecida', prompt: PROMPT_DISTANTE, revelouResposta: false, coincide: false }
  }

  const avaliacoes = variantes.map((esperada, indice) => classificar(entrada, esperada, idioma, indice))
  avaliacoes.sort((a, b) => a.ordem - b.ordem || a.distancia - b.distancia || a.indice - b.indice)
  const melhor = avaliacoes[0]!
  const prompt = vazaResposta(melhor.prompt, [melhor.esperada], idioma) ? PROMPT_GENERICO : melhor.prompt
  const reformulacao = revelar ? melhor.esperada.trim() : undefined
  return {
    tipo: melhor.tipo,
    prompt,
    revelouResposta: Boolean(reformulacao),
    ...(reformulacao ? { reformulacao } : {}),
    coincide: false,
  }
}
