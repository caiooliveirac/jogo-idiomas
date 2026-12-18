// Motor de cloze (recuperação ativa lexical e gramatical). Puro: sem DOM, sem rede, sem API paga.
//
// A lacuna só nasce de uma frase real do VocabEntry (fala gravada ou encontro) ou de um
// spec declarativo. Nunca inventa contexto. A avaliação usa `answerKey`: caixa, espaços e
// pontuação de borda não contam; artigo/gênero, trema e letra trocada continuam erro.
//
// `frase`, `pista`, `traducao` e `dica` podem ir para a tela. `alvo`, `aceitas` e
// `fraseCompleta` são gabarito — o feedback da 1ª tentativa não os entrega.
import { answerKey } from './casamento.ts'
import { diagnosticarRespostaLivre } from './feedback-corretivo.ts'
import { SKILLS, sanitizarConfiancaFala, type Assist, type Evidence, type Skill } from './pedagogia.ts'
import { cleanTerm, hasLeadingArticle, type ReviewOutcome, type VocabEntry } from './vocab.ts'

export type ClozeModo = 'palavra' | 'artigo' | 'estrutura'

export interface ClozeExercise {
  id: string
  lang: string
  modo: ClozeModo
  skill: Skill
  /** Frase com uma lacuna `___`. É o que o jogador vê. */
  frase: string
  /** Frase completa de origem (gabarito; não mostrar antes da correção). */
  fraseCompleta: string
  /** Texto escondido pela lacuna (gabarito). */
  alvo: string
  /** Preenchimentos aceitos da lacuna (gabarito). */
  aceitas: readonly string[]
  /** Núcleo lexical (sem artigo), quando conhecido. */
  nucleo?: string
  pista?: string
  traducao?: string
  dica?: string
  /** Termo do vocabulário, para `review()`. */
  termo?: string
  desafioId?: string
}

export interface ClozeManualSpec {
  id?: string
  lang: string
  /** Frase com exatamente uma lacuna `___`. */
  frase: string
  aceitas: readonly string[]
  skill?: Skill
  modo?: ClozeModo
  pista?: string
  traducao?: string
  dica?: string
  termo?: string
  desafioId?: string
}

export interface ClozeEvalOpts {
  firstTry: boolean
  assists?: Assist[]
  t: number
  input?: 'escrita' | 'fala'
  /**
   * `confidence` do reconhecedor de fala (Web Speech), só quando `input === 'fala'`.
   * Vai para `Evidence.confiancaFala` como metadado; não muda acerto, outcome nem crédito.
   */
  confiancaFala?: number
}

export interface ClozeResult {
  ok: boolean
  /** Chave de `answerKey` da resposta (vazia se não houver letras). */
  normalizada: string
  evidence: Evidence
  reviewOutcome: ReviewOutcome
  /** Texto curto em português. Não traz a resposta pronta. */
  feedback: string
}

export interface ClozeVocabOpts {
  modo?: 'palavra' | 'artigo'
  desafioId?: string
}

/** Idiomas em que esconder só o artigo mede gênero/caso de forma verificável. */
const IDIOMAS_ARTIGO = new Set(['de', 'fr', 'es', 'it'])

/** Artigos separados (os mais longos primeiro na hora de casar). Elisão fica à parte. */
const ARTIGOS: Record<string, readonly string[]> = {
  de: ['einen', 'einem', 'einer', 'eines', 'eine', 'ein', 'der', 'die', 'das', 'den', 'dem', 'des'],
  fr: ['de la', 'des', 'du', 'les', 'une', 'un', 'le', 'la'],
  es: ['unos', 'unas', 'los', 'las', 'una', 'el', 'la', 'un'],
  it: ['uno', 'una', 'gli', 'il', 'lo', 'le', 'la', 'un', 'i'],
  en: ['the', 'an', 'a'],
}

const ELIDIDOS: Record<string, readonly string[]> = {
  fr: ["de l'", "l'", "d'"],
  it: ["un'", "l'"],
}

const REVELAM: ReadonlySet<Assist> = new Set(['escolha-guiada', 'painel'])

function langBase(lang: string): string {
  return lang.trim().toLowerCase().split(/[-_]/)[0] ?? ''
}

function escaparRx(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function preparar(texto: string): string {
  return texto.normalize('NFC').replace(/[’‘ʼ`]/g, "'").replace(/[ \t]+/g, ' ').trim()
}

function alternativas(lang: string): string[] {
  const base = langBase(lang)
  const lista = [...(ELIDIDOS[base] ?? []), ...(ARTIGOS[base] ?? [])]
  return lista.sort((a, b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0))
}

function artigoConhecido(artigo: string, lang: string): boolean {
  const a = artigo.trim()
  if (!a) return false
  if (/['’]$/u.test(a)) return hasLeadingArticle(`${a}x`, lang)
  return hasLeadingArticle(`${a} x`, lang)
}

function casarNoFim(texto: string, lang: string): string | null {
  const t = texto.replace(/\s+$/u, '')
  const baixo = t.toLowerCase()
  for (const art of alternativas(lang)) {
    const a = art.toLowerCase()
    if (!baixo.endsWith(a)) continue
    const ini = t.length - art.length
    const antes = ini > 0 ? t[ini - 1] ?? '' : ''
    if (antes && /[\p{L}\p{N}]/u.test(antes)) continue
    const superficie = t.slice(ini)
    if (!artigoConhecido(superficie, lang)) continue
    return superficie
  }
  return null
}

function casarNoInicio(texto: string, lang: string): string | null {
  const baixo = texto.toLowerCase()
  for (const art of alternativas(lang)) {
    const a = art.toLowerCase()
    if (!baixo.startsWith(a)) continue
    const depois = texto[art.length] ?? ''
    const elidido = /['’]$/u.test(art)
    if (elidido) {
      if (!depois || !/[\p{L}\p{N}]/u.test(depois)) continue
    } else if (!/\s/u.test(depois)) continue
    const superficie = texto.slice(0, art.length)
    if (!artigoConhecido(superficie, lang)) continue
    return superficie
  }
  return null
}

function nucleoDe(termo: string, lang: string): string {
  const art = casarNoInicio(termo, lang)
  if (!art) return termo.trim()
  return termo.slice(art.length).replace(/^\s+/u, '').trim()
}

function nucleoAceitavel(nucleo: string, lang: string): boolean {
  const n = [...nucleo].length
  if (n >= 2) return true
  const base = langBase(lang)
  return n === 1 && (base === 'ja' || base === 'zh')
}

function sentencas(texto: string): string[] {
  const norm = preparar(texto)
  if (!norm) return []
  return norm.split(/(?<=[.!?…])\s+|\n+/u).map(s => s.trim()).filter(Boolean)
}

function localizar(frase: string, alvo: string, lang: string): { start: number; end: number } | null {
  const limpo = cleanTerm(alvo).replace(/[’‘ʼ`]/g, "'")
  if (!limpo) return null
  const flex = limpo.split(/\s+/u).map(escaparRx).join('\\s+')
  const rx = new RegExp(`(?<![\\p{L}\\p{N}])${flex}(?![\\p{L}\\p{N}])`, 'giu')
  const chave = answerKey(limpo, lang)
  for (const m of frase.matchAll(rx)) {
    if (m.index === undefined) continue
    // `i` unicode pode casar ß/ss; a chave estrita recusa essa folga.
    if (answerKey(m[0], lang) === chave) return { start: m.index, end: m.index + m[0].length }
  }
  return null
}

function sobraContexto(frase: string, start: number, end: number): boolean {
  return /[\p{L}\p{N}]/u.test(`${frase.slice(0, start)} ${frase.slice(end)}`)
}

function pistaPalavra(nucleo: string): string {
  const letras = [...nucleo]
  const n = letras.length
  const inicial = letras[0]?.toLocaleUpperCase('pt-BR') ?? ''
  return `${n} ${n === 1 ? 'letra' : 'letras'}, começa com ${inicial}`
}

function textoOpcional(valor: string | undefined): string | undefined {
  const t = valor?.trim()
  return t ? t : undefined
}

interface SpanAlvo {
  frase: string
  artigo: { start: number; end: number } | null
  nucleo: { start: number; end: number }
  nucleoTexto: string
}

function spanNaFrase(frase: string, termo: string, lang: string): SpanAlvo | null {
  const termoLimpo = cleanTerm(termo).replace(/[’‘ʼ`]/g, "'")
  const nucleo = nucleoDe(termoLimpo, lang)
  if (!nucleoAceitavel(nucleo, lang)) return null

  let nucleoSpan = localizar(frase, nucleo, lang)
  if (termoLimpo.toLowerCase() !== nucleo.toLowerCase()) {
    const cheio = localizar(frase, termoLimpo, lang)
    if (cheio) {
      const dentro = frase.slice(cheio.start, cheio.end)
      const art = casarNoInicio(dentro, lang)
      const resto = art ? dentro.slice(art.length).replace(/^\s+/u, '') : dentro
      const rel = dentro.length - resto.length
      nucleoSpan = { start: cheio.start + rel, end: cheio.end }
    }
  }
  if (!nucleoSpan) return null

  const antesSem = frase.slice(0, nucleoSpan.start).replace(/\s+$/u, '')
  const art = casarNoFim(antesSem, lang)
  const artigo = art
    ? { start: antesSem.length - art.length, end: antesSem.length }
    : null
  return { frase, artigo, nucleo: nucleoSpan, nucleoTexto: frase.slice(nucleoSpan.start, nucleoSpan.end) }
}

function montarGerado(
  span: SpanAlvo,
  entry: VocabEntry,
  modo: 'palavra' | 'artigo',
  desafioId?: string,
): ClozeExercise | null {
  const apagaStart = span.artigo?.start ?? span.nucleo.start
  const apagaEnd = span.nucleo.end
  if (!sobraContexto(span.frase, apagaStart, apagaEnd)) return null

  const lang = entry.lang.trim()
  const idBase = textoOpcional(desafioId) ?? entry.key
  const nucleo = span.nucleoTexto
  const comum = {
    lang,
    nucleo,
    termo: entry.termo,
    ...(textoOpcional(desafioId) ? { desafioId: textoOpcional(desafioId) } : {}),
  }

  if (modo === 'artigo') {
    if (!span.artigo) return null
    const alvo = span.frase.slice(span.artigo.start, span.artigo.end)
    if (!alvo) return null
    const frase = `${span.frase.slice(0, span.artigo.start)}___${span.frase.slice(span.artigo.end)}`
    return {
      ...comum,
      id: `cloze:${idBase}:artigo`,
      modo,
      skill: 'gramatica',
      frase,
      fraseCompleta: span.frase,
      alvo,
      aceitas: [alvo],
      pista: 'só o artigo',
    }
  }

  const alvo = span.frase.slice(apagaStart, apagaEnd).replace(/\s+/g, ' ').trim()
  if (!alvo) return null
  const frase = `${span.frase.slice(0, apagaStart)}___${span.frase.slice(apagaEnd)}`
  return {
    ...comum,
    id: `cloze:${idBase}:palavra`,
    modo,
    skill: 'vocabulario',
    frase,
    fraseCompleta: span.frase,
    alvo,
    aceitas: [alvo],
    pista: pistaPalavra(nucleo),
  }
}

function candidatos(entry: VocabEntry): string[] {
  const lista: string[] = []
  const fala = entry.audio?.line?.de
  if (fala?.trim()) lista.push(fala)
  for (const enc of entry.encontros ?? []) {
    if (enc.contexto?.trim()) lista.push(enc.contexto)
  }
  return lista
}

export function criarClozeDeVocab(entry: VocabEntry, opts?: ClozeVocabOpts): ClozeExercise | null {
  const modo = opts?.modo ?? 'palavra'
  if (modo !== 'palavra' && modo !== 'artigo') return null
  if (!entry?.lang?.trim() || !entry.termo?.trim()) return null
  if (modo === 'artigo' && !IDIOMAS_ARTIGO.has(langBase(entry.lang))) return null

  for (const bruto of candidatos(entry)) {
    for (const frase of sentencas(bruto)) {
      const span = spanNaFrase(frase, entry.termo, entry.lang)
      if (!span) continue
      const ex = montarGerado(span, entry, modo, opts?.desafioId)
      if (ex) return ex
    }
  }
  return null
}

function idManual(spec: ClozeManualSpec, frase: string): string {
  if (spec.id?.trim()) return spec.id.trim()
  if (spec.desafioId?.trim()) return `cloze:${spec.desafioId.trim()}:manual`
  const slug = answerKey(frase, spec.lang).slice(0, 48).replace(/\s+/g, '-')
  return `cloze:manual:${langBase(spec.lang)}:${slug || 'lacuna'}`
}

function nucleoDaFrase(frase: string, alvo: string, lang: string): string | undefined {
  const depois = /(?<!_)___(?!_)\s*([\p{L}\p{N}][\p{L}\p{N}'’-]*)/u.exec(frase)
  if (depois?.[1] && [...depois[1]].length >= 2) return depois[1]
  const nucleo = nucleoDe(cleanTerm(alvo).replace(/[’‘ʼ`]/g, "'"), lang)
  return nucleo && nucleoAceitavel(nucleo, lang) ? nucleo : undefined
}

export function criarClozeManual(spec: ClozeManualSpec): ClozeExercise | null {
  if (!spec?.lang?.trim()) return null
  const frase = spec.frase?.trim() ?? ''
  const lacunas = frase.match(/(?<!_)___(?!_)/g)
  if (!lacunas || lacunas.length !== 1) return null
  const aceitas = spec.aceitas
    .map(a => a.trim())
    .filter(a => a.length > 0 && a !== '___')
  if (!aceitas.length) return null

  const modo: ClozeModo = spec.modo ?? 'estrutura'
  if (modo !== 'palavra' && modo !== 'artigo' && modo !== 'estrutura') return null
  const skillPadrao: Skill = modo === 'palavra' ? 'vocabulario' : 'gramatica'
  const skill = spec.skill ?? skillPadrao
  if (!SKILLS.includes(skill)) return null

  const alvo = aceitas[0]!
  const nucleo = nucleoDaFrase(frase, alvo, spec.lang)
  const pista = textoOpcional(spec.pista)
  const traducao = textoOpcional(spec.traducao)
  const dica = textoOpcional(spec.dica)
  const termo = textoOpcional(spec.termo)
  const desafioId = textoOpcional(spec.desafioId)

  return {
    id: idManual(spec, frase),
    lang: spec.lang.trim(),
    modo,
    skill,
    frase,
    fraseCompleta: frase.replace(/(?<!_)___(?!_)/, alvo),
    alvo,
    aceitas,
    ...(nucleo ? { nucleo } : {}),
    ...(pista ? { pista } : {}),
    ...(traducao ? { traducao } : {}),
    ...(dica ? { dica } : {}),
    ...(termo ? { termo } : {}),
    ...(desafioId ? { desafioId } : {}),
  }
}

function normalizarAssists(assists: readonly Assist[] | undefined): Assist[] {
  const reais = (assists ?? []).filter(a => a !== 'nenhuma')
  return reais.length ? [...reais] : ['nenhuma']
}

function decidirOutcome(
  ok: boolean,
  firstTry: boolean,
  producaoPropria: boolean,
  assists: readonly Assist[],
): ReviewOutcome {
  if (!ok) return 'errou'
  const semAssistencia = assists.every(a => a === 'nenhuma')
  if (firstTry && producaoPropria && semAssistencia) return 'recuperou'
  return 'reconheceu-assistido'
}

function vaza(texto: string, aceitas: readonly string[], lang: string): boolean {
  const chave = answerKey(texto, lang)
  if (!chave) return false
  const cerca = ` ${chave} `
  return aceitas.some(a => {
    const k = answerKey(a, lang)
    return k.length >= 2 && (chave === k || cerca.includes(` ${k} `))
  })
}

function feedbackAcerto(outcome: ReviewOutcome): string {
  if (outcome === 'recuperou') return 'Certo — você recuperou a forma sozinho.'
  return 'Certo, com apoio. Conta como reconhecimento, não como recuperação plena.'
}

function feedbackErro(ex: ClozeExercise, resposta: string): string {
  const diag = diagnosticarRespostaLivre(resposta, ex.aceitas, ex.lang, { tentativa: 1 })
  if (diag.tipo === 'vazia') return 'A lacuna ficou vazia. Escreva a forma que falta.'
  let texto = diag.prompt
  if (diag.tipo === 'artigo-ou-genero' && ex.nucleo) {
    const falta = diag.prompt.includes('falta o artigo')
    texto = falta
      ? `Quase: falta o artigo antes de ${ex.nucleo}.`
      : `Quase lá: confira o artigo antes de ${ex.nucleo}.`
  }
  if (vaza(texto, ex.aceitas, ex.lang)) {
    return diag.tipo === 'artigo-ou-genero'
      ? 'Quase lá: confira o artigo (gênero ou caso).'
      : 'Ainda não. Tente de novo a forma que completa a lacuna.'
  }
  return texto
}

function detalhe(ex: ClozeExercise, ok: boolean, resposta: string, input: 'escrita' | 'fala' | undefined): string {
  const trecho = resposta.trim().replace(/\s+/g, ' ').slice(0, 60)
  return `cloze ${ex.modo} (${input ?? 'escrita'}): ${ok ? 'acertou' : 'errou'} «${trecho}»`
}

export function avaliarCloze(ex: ClozeExercise, resposta: string, opts: ClozeEvalOpts): ClozeResult {
  const assists = normalizarAssists(opts.assists)
  // Glosa, repetir, devagar e seta ainda são produção do jogador.
  // Escolha guiada e o painel (revelação) não são.
  const producaoPropria = !assists.some(a => REVELAM.has(a))
  const normalizada = answerKey(resposta ?? '', ex.lang)
  const ok = normalizada.length > 0 && ex.aceitas.some(a => answerKey(a, ex.lang) === normalizada)
  const reviewOutcome = decidirOutcome(ok, opts.firstTry === true, producaoPropria, assists)
  const feedback = ok ? feedbackAcerto(reviewOutcome) : feedbackErro(ex, resposta ?? '')
  const evidence: Evidence = {
    challengeId: ex.desafioId || ex.id,
    lang: ex.lang,
    skill: ex.skill,
    ok,
    firstTry: opts.firstTry === true,
    assists,
    t: opts.t,
    modalidade: 'cloze',
    producaoPropria,
    detalhe: detalhe(ex, ok, resposta ?? '', opts.input),
  }
  // Confiança de ASR só tem sentido em resposta falada; digitada não carrega o campo.
  const confiancaFala = opts.input === 'fala' ? sanitizarConfiancaFala(opts.confiancaFala) : undefined
  if (confiancaFala !== undefined) evidence.confiancaFala = confiancaFala
  return { ok, normalizada, evidence, reviewOutcome, feedback }
}
