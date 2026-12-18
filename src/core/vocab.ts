// Serviço universal de vocabulário por idioma (sem DOM, sem áudio, sem rede).
// Unifica o registro de vocabulário com `lexicon.ts` (não cria SRS paralelo).
//
// Agendamento espaçado adotado:
// O repositório legado `idiomas` não estava acessível neste ambiente para reuso de FSRS,
// então usamos um agendamento simples e determinístico (estilo SM-2 reduzido):
// - Entrada nova começa com `intervaloDias = 0`, `ease = 2.0`, `due = now` (pronta para recuperação ativa).
// - Só `'recuperou'` (recuperação genuína) avança `intervaloDias`: 0 -> 1 -> 2 -> 4 -> 8... (multiplicado por `ease`, teto 2.5)
//   e agenda `due = now + intervaloDias * DAY_MS`.
// - `'reconheceu-assistido'` registra exposição/reconhecimento mas NÃO avança `intervaloDias` nem `due`.
// - `'errou'` reseta `intervaloDias = 0`, reduz `ease` (piso 1.3) e marca `due = now` para revisão imediata.
import { LEVELS, type CityContent, type Level, type Line, type Word } from './types.ts'
import { clipId } from './clip.ts'
import type { Lex, WordLog } from './lexicon.ts'

export const VOCAB_SCHEMA = 1 as const
export const DAY_MS = 86_400_000

/** 'estacao': palavra salva da dica da tela de transição (#595); só exposição, nunca evidência. */
export type VocabSource = 'dialogo' | 'quest' | 'desafio' | 'migracao' | 'estacao'
export type ReviewOutcome = 'reconheceu-assistido' | 'recuperou' | 'errou'

export interface VocabAudioRef {
  /** ID determinístico do clipe (compatível com public/voz/manifest.json e clipId). */
  clipId: string
  /** Nome esperado do arquivo no manifesto (ex.: 'hug-zjgggl.mp3'). */
  file: string
  /** Fala completa de onde o áudio vem (o tocador fica na UI). */
  line: Line
  /** Cena/nó onde a fala aparece (ex.: 'A1 hug_oi'). */
  scene: string
}

export interface VocabEncounter {
  t: number
  contexto: string
  fonte: VocabSource
}

export interface VocabEntry {
  /** Chave canônica deduplicada: `${lang}:${termoNormalizado}`. */
  key: string
  lang: string
  /** Forma canônica de exibição (ex.: 'das Boot', 'die Tüte'). */
  termo: string
  /** Tradução/significado em português. */
  pt: string
  /** Referência opcional ao áudio já existente no manifesto. */
  audio?: VocabAudioRef
  /** Histórico de encontros (diálogo, quest, desafio, migração, estação). */
  encontros: VocabEncounter[]
  /** Só palavras salvas entram na fila; encontros automáticos ficam no histórico. */
  saved: boolean
  /** Contadores compatíveis com WordLog. */
  heard: number
  understood: number
  said: number
  /** Contadores pedagógicos: reconhecimento assistido vs recuperação genuína vs erro. */
  reconhecimentos: number
  recuperacoes: number
  erros: number
  /** Agendamento espaçado. */
  intervaloDias: number
  ease: number
  due: number
  ultimo: number
}

export interface VocabStore {
  v: number
  entries: Record<string, VocabEntry>
}

export interface SaveWordInput {
  lang: string
  termo: string
  pt?: string
  contexto: string
  fonte: VocabSource
  audio?: VocabAudioRef | null
  now?: number
  saved?: boolean
  heard?: boolean
}

export interface LookupOptions {
  level?: Level
  /** Conjunto opcional de clip IDs presentes em public/voz/manifest.json. */
  manifestIds?: ReadonlySet<string> | readonly string[]
}

export interface LookupResult {
  termo: string
  lang: string
  word: Word | null
  pt: string | null
  audio: VocabAudioRef | null
  contexto: string | null
}

const ARTICLES: Record<string, RegExp> = {
  de: /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines)\s+/i,
  fr: /^(?:(?:de\s+l['’]|l['’]|d['’])|(?:de\s+la|du|des|le|la|les|un|une)\s+)/i,
  en: /^(?:the|an|a)\s+/i,
  es: /^(?:el|la|los|las|un|una|unos|unas)\s+/i,
  pt: /^(?:o|a|os|as|um|uma|uns|umas)\s+/i,
  it: /^(?:(?:l['’]|un['’])|(?:il|lo|la|i|gli|le|un|uno|una)\s+)/i,
  nl: /^(?:de|het|een)\s+/i,
  el: /^(?:ο|η|το|οι|τα|ένας|μια|ένα)\s+/i,
  // Mandarim não tem artigo: nunca tirar nada do começo (pinyin "a " ou "o " não é artigo).
  zh: /(?!)/,
}
const ALL_ARTICLES = /^(?:(?:de\s+l['’]|l['’]|d['’])|(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|de\s+la|du|des|le|la|les|un|une|the|an|a|el|los|las|una|unos|unas|o|os|as|um|uma|uns|umas)\s+)/i

// Inclui pontuação CJK (mandarim/japonês): ，、。！？；：（）「」『』《》〈〉【】
const EDGE_PUNCT = /^[\s.,!?;:„“"''()[\]…—–\-，、。！？；：（）「」『』《》〈〉【】·]+|[\s.,!?;:„“"''()[\]…—–\-，、。！？；：（）「」『』《》〈〉【】·]+$/g
const round2 = (n: number) => Math.round(n * 100) / 100

/** Limpa espaços e pontuação nas bordas sem perder o artigo. */
export function cleanTerm(termo: string): string {
  return termo.normalize('NFC').trim().replace(EDGE_PUNCT, '').replace(/\s+/g, ' ').trim()
}

/** Normaliza caixa, artigo inicial e espaços para deduplicação consistente por idioma. */
export function normalizeTerm(termo: string, lang?: string): string {
  const cleaned = cleanTerm(termo).toLowerCase().replace(/’/g, "'")
  if (!cleaned) return ''
  const rx = lang ? (ARTICLES[lang.trim().toLowerCase()] ?? ALL_ARTICLES) : ALL_ARTICLES
  const stripped = cleaned.replace(rx, '').trim()
  return stripped || cleaned
}

export function hasLeadingArticle(termo: string, lang?: string): boolean {
  const cleaned = cleanTerm(termo).toLowerCase().replace(/’/g, "'")
  const rx = lang ? (ARTICLES[lang.trim().toLowerCase()] ?? ALL_ARTICLES) : ALL_ARTICLES
  return rx.test(cleaned) && cleaned.replace(rx, '').trim().length > 0
}

export function vocabKey(lang: string, termo: string): string {
  return `${lang.trim().toLowerCase()}:${normalizeTerm(termo, lang)}`
}

export function emptyVocabStore(): VocabStore {
  return { v: VOCAB_SCHEMA, entries: {} }
}

export function cloneVocabStore(store: VocabStore): VocabStore {
  const entries: Record<string, VocabEntry> = {}
  for (const [k, e] of Object.entries(store.entries)) {
    entries[k] = {
      ...e,
      audio: e.audio ? { ...e.audio, line: { ...e.audio.line } } : undefined,
      encontros: e.encontros.map(x => ({ ...x })),
    }
  }
  return { v: VOCAB_SCHEMA, entries }
}

/**
 * Salva uma palavra ou expressão no store do idioma com deduplicação (caixa, artigo, espaços)
 * e registro no histórico de encontros. Reencontros preservam o agendamento existente.
 */
export function saveWord(store: VocabStore, input: SaveWordInput): VocabEntry {
  const lang = input.lang.trim().toLowerCase()
  const cleaned = cleanTerm(input.termo)
  const key = vocabKey(lang, cleaned)
  const now = input.now ?? Date.now()
  const existing = store.entries[key]

  if (existing) {
    if (!hasLeadingArticle(existing.termo, lang) && hasLeadingArticle(cleaned, lang)) {
      existing.termo = cleaned
    }
    if (!existing.pt && input.pt) existing.pt = input.pt
    if (!existing.audio && input.audio) existing.audio = { ...input.audio, line: { ...input.audio.line } }
    const lastEnc = existing.encontros[existing.encontros.length - 1]
    if (!lastEnc || lastEnc.contexto !== input.contexto || lastEnc.fonte !== input.fonte || lastEnc.t !== now) {
      existing.encontros.push({ t: now, contexto: input.contexto, fonte: input.fonte })
    }
    if (input.saved !== false) existing.saved = true
    if (input.heard ?? (input.fonte === 'dialogo' || input.fonte === 'desafio')) existing.heard++
    existing.ultimo = Math.max(existing.ultimo, now)
    return existing
  }

  const entry: VocabEntry = {
    key,
    lang,
    termo: cleaned || input.termo.trim(),
    pt: input.pt ?? '',
    audio: input.audio ? { ...input.audio, line: { ...input.audio.line } } : undefined,
    encontros: [{ t: now, contexto: input.contexto, fonte: input.fonte }],
    saved: input.saved !== false,
    heard: (input.heard ?? (input.fonte === 'dialogo' || input.fonte === 'desafio')) ? 1 : 0,
    understood: 0,
    said: 0,
    reconhecimentos: 0,
    recuperacoes: 0,
    erros: 0,
    intervaloDias: 0,
    ease: 2.0,
    due: now,
    ultimo: now,
  }
  store.entries[key] = entry
  return entry
}

function findEntry(store: VocabStore, termo: string, lang?: string): VocabEntry | null {
  if (store.entries[termo]) return store.entries[termo]
  if (lang) {
    const k = vocabKey(lang, termo)
    return store.entries[k] ?? null
  }
  for (const e of Object.values(store.entries)) {
    if (vocabKey(e.lang, termo) === e.key) return e
  }
  return null
}

/**
 * Registra o resultado de uma revisão/uso de vocabulário.
 * - 'recuperou': recuperação genuína -> avança intervalo e `due` quando a palavra está vencida (`now >= due`) ou é nova (`intervaloDias <= 0`).
 *   Revisão precoce antes do vencimento (`intervaloDias > 0 && now < due`) registra a recuperação (`recuperacoes`, `said`, `ultimo`),
 *   mas NÃO infla `intervaloDias` nem empurra `due` (anti-cramming / efeito de espaçamento real).
 * - 'reconheceu-assistido': exposição/reconhecimento -> NÃO avança intervalo nem `due`.
 * - 'errou': reseta intervalo para 0 e agenda `due = now`.
 */
export function review(
  store: VocabStore,
  termo: string,
  outcome: ReviewOutcome,
  opts: { lang?: string; now?: number } = {},
): VocabEntry | null {
  const entry = findEntry(store, termo, opts.lang)
  if (!entry) return null
  const now = opts.now ?? Date.now()

  switch (outcome) {
    case 'recuperou':
      entry.recuperacoes++
      entry.said++
      if (entry.intervaloDias <= 0 || now >= entry.due) {
        entry.intervaloDias = entry.intervaloDias <= 0
          ? 1
          : Math.max(entry.intervaloDias + 1, Math.round(entry.intervaloDias * entry.ease))
        entry.ease = Math.min(2.5, round2(entry.ease + 0.1))
        entry.due = now + entry.intervaloDias * DAY_MS
      }
      break
    case 'reconheceu-assistido':
      entry.reconhecimentos++
      entry.understood++
      // Reconhecimento assistido conta como exposição e NÃO avança o intervalo espaçado.
      break
    case 'errou':
      entry.erros++
      entry.intervaloDias = 0
      entry.ease = Math.max(1.3, round2(entry.ease - 0.2))
      entry.due = now
      break
  }
  entry.ultimo = now
  return entry
}

function primaryContextGroup(entry: VocabEntry): string {
  const enc = entry.encontros[0]
  if (!enc) return 'sem-contexto'
  const ctxHead = (enc.contexto.split(':')[0] ?? '').trim().toLowerCase()
  return `${enc.fonte}:${ctxHead}`
}

function interleaveByGroup(entries: VocabEntry[]): VocabEntry[] {
  const groups = new Map<string, VocabEntry[]>()
  for (const e of entries) {
    const g = primaryContextGroup(e)
    const bucket = groups.get(g)
    if (bucket) bucket.push(e)
    else groups.set(g, [e])
  }
  const queues = [...groups.values()]
  const out: VocabEntry[] = []
  let remaining = entries.length
  while (remaining > 0) {
    for (const q of queues) {
      const next = q.shift()
      if (next) {
        out.push(next)
        remaining--
      }
    }
  }
  return out
}

/**
 * Devolve entradas vencidas para revisão espaçada (`due <= now`), ordenadas por prioridade.
 * Quando `intercalar: true`, alterna entradas por fonte/contexto primário preservando a prioridade dentro de cada grupo.
 */
export function dueWords(
  store: VocabStore,
  opts: { lang?: string; now?: number; limit?: number; intercalar?: boolean } = {},
): VocabEntry[] {
  const now = opts.now ?? Date.now()
  const lang = opts.lang?.trim().toLowerCase()
  const list = Object.values(store.entries)
    .filter(e => (!lang || e.lang === lang) && e.saved && e.due <= now)
    .sort((a, b) => {
      if ((a.erros > 0) !== (b.erros > 0)) return a.erros > 0 ? -1 : 1
      if ((a.recuperacoes === 0) !== (b.recuperacoes === 0)) return a.recuperacoes === 0 ? -1 : 1
      const aGap = (a.understood + a.reconhecimentos) - a.recuperacoes
      const bGap = (b.understood + b.reconhecimentos) - b.recuperacoes
      if (bGap !== aGap) return bGap - aGap
      if (a.due !== b.due) return a.due - b.due
      return a.key.localeCompare(b.key)
    })
  const ordered = opts.intercalar ? interleaveByGroup(list) : list
  return opts.limit !== undefined ? ordered.slice(0, opts.limit) : ordered
}

/**
 * Estimativa determinística de retenção em [0, 1] (curva de esquecimento tipo FSRS: R(t, S) = 1 / (1 + t / (9 * S))).
 * - Em `now <= ultimo`: retorna 1. Em `now = ultimo + intervaloDias`: retorna 0.9.
 * - Decai monotonicamente com o tempo decorrido; maior `intervaloDias` implica decaimento mais lento.
 * - Puramente diagnóstica: não altera persistência nem cria SRS paralelo.
 */
export function retencaoEstimada(
  entry: Pick<VocabEntry, 'intervaloDias' | 'ultimo' | 'due' | 'erros'>,
  now: number,
): number {
  if (!Number.isFinite(now)) return 0
  const ref = entry.ultimo > 0 ? entry.ultimo : entry.due
  if (ref <= 0) return now <= 0 ? 1 : 0
  const elapsedMs = now - ref
  if (elapsedMs <= 0) return 1
  const elapsedDays = elapsedMs / DAY_MS
  const estabilidadeDias = entry.intervaloDias > 0
    ? entry.intervaloDias
    : (entry.erros > 0 ? 0.15 : 0.25)
  const r = 1 / (1 + elapsedDays / (9 * estabilidadeDias))
  return Math.max(0, Math.min(1, r))
}

/**
 * Palavras que o mundo deve trazer de volta (pedido de morador, placa, recado): vistas ou ouvidas, ainda pouco
 * recuperadas e sem aparecer há pelo menos `minDias`. Inclui as não salvas, porque quem só ouviu também esquece;
 * a fila de revisão (`dueWords`) continua só com as salvas. Errou ou venceu na fila: volta primeiro.
 */
export function paraReencontrar(
  store: VocabStore,
  opts: { lang?: string; now?: number; limit?: number; minDias?: number; maxRecuperacoes?: number } = {},
): VocabEntry[] {
  const now = opts.now ?? Date.now()
  const lang = opts.lang?.trim().toLowerCase()
  const espera = (opts.minDias ?? 1) * DAY_MS
  const teto = opts.maxRecuperacoes ?? 2
  const vencida = (e: VocabEntry) => e.saved && e.due <= now
  const list = Object.values(store.entries)
    .filter(e => (!lang || e.lang === lang) && e.recuperacoes < teto && (vencida(e) || now - e.ultimo >= espera))
    .sort((a, b) => {
      if ((a.erros > 0) !== (b.erros > 0)) return a.erros > 0 ? -1 : 1
      if (vencida(a) !== vencida(b)) return vencida(a) ? -1 : 1
      if (a.recuperacoes !== b.recuperacoes) return a.recuperacoes - b.recuperacoes
      if (a.ultimo !== b.ultimo) return a.ultimo - b.ultimo
      return a.key.localeCompare(b.key)
    })
  return opts.limit !== undefined ? list.slice(0, opts.limit) : list
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Consulta um termo no conteúdo de uma cidade:
 * - encontra o significado em `city.lexicon` (por chave normalizada ou regex `w.re`),
 * - encontra uma fala de diálogo ou bark com referência de áudio (`clipId` do manifesto).
 * Nunca toca áudio nem faz chamadas de rede.
 */
export function lookup(city: CityContent, termo: string, opts: LookupOptions = {}): LookupResult {
  const cleaned = cleanTerm(termo)
  const norm = normalizeTerm(cleaned, city.lang)
  const word = city.lexicon.find(w => normalizeTerm(w.de, city.lang) === norm)
    ?? city.lexicon.find(w => new RegExp(w.re, 'iu').test(cleaned))
    ?? null

  const matcher = word
    ? new RegExp(word.re, 'iu')
    : norm
      ? new RegExp(`(?:^|[^\\p{L}])${escapeRe(norm)}(?:[^\\p{L}]|$)`, 'iu')
      : null

  const manifestSet = opts.manifestIds
    ? (opts.manifestIds instanceof Set ? opts.manifestIds : new Set(opts.manifestIds))
    : null

  const levels: Level[] = opts.level
    ? [opts.level, ...LEVELS.filter(l => l !== opts.level)]
    : LEVELS

  let audio: VocabAudioRef | null = null
  if (matcher) {
    outer: for (const level of levels) {
      const dialog = city.dialog[level]
      for (const [nodeId, node] of Object.entries(dialog)) {
        const candidates: Line[] = [...node.lines]
        for (const c of node.choices) if (c.reply) candidates.push(...c.reply)
        for (const line of candidates) {
          if (!matcher.test(line.de)) continue
          const id = clipId(line)
          if (manifestSet && !manifestSet.has(id)) continue
          audio = { clipId: id, file: `${id}.mp3`, line, scene: `${level} ${nodeId}` }
          break outer
        }
      }
      for (const [barkKey, line] of Object.entries(city.barks[level])) {
        if (!line || !matcher.test(line.de)) continue
        const id = clipId(line)
        if (manifestSet && !manifestSet.has(id)) continue
        audio = { clipId: id, file: `${id}.mp3`, line, scene: `${level} ${barkKey}` }
        break outer
      }
    }
  }

  return {
    termo: word?.de ?? cleaned,
    lang: city.lang,
    word,
    pt: word?.pt ?? null,
    audio,
    contexto: audio ? audio.line.de : null,
  }
}

/** Migra o `Lex` legado (`Record<string, WordLog>`) para `VocabStore` unificado. */
export function lexToVocab(lex: Lex, lang: string, lexiconWords: Word[] = [], now = 0): VocabStore {
  const store = emptyVocabStore()
  const normLang = lang.trim().toLowerCase()
  for (const [term, log] of Object.entries(lex)) {
    if (!log || typeof log !== 'object') continue
    // Lex guarda itens, não frases. Não funde termo antigo desconhecido só
    // porque contém o radical de outro (ex.: Bootshaus não é Boot).
    const w = lexiconWords.find(x => normalizeTerm(x.de, normLang) === normalizeTerm(term, normLang))
    const key = vocabKey(normLang, w?.de ?? term)
    const heard = Number(log.heard) || 0
    const understood = Number(log.understood) || 0
    const said = Number(log.said) || 0
    const last = Number(log.last) || 0
    const intervaloDias = log.interval !== undefined
      ? Math.max(0, Number(log.interval) || 0)
      : 0
    const baseTime = last > 1e9 ? last : now
    const due = log.due !== undefined
      ? Number(log.due) || 0
      : (intervaloDias > 0 ? baseTime + intervaloDias * DAY_MS : baseTime)

    const existing = store.entries[key]
    if (existing) {
      if (w) existing.termo = w.de
      else if (!hasLeadingArticle(existing.termo, normLang) && hasLeadingArticle(term, normLang)) existing.termo = cleanTerm(term)
      if (!existing.pt && w?.pt) existing.pt = w.pt
      existing.saved ||= log.saved !== false
      existing.heard += heard
      existing.understood += understood
      existing.said += said
      existing.reconhecimentos += understood
      existing.encontros.push({ t: last || now, contexto: `Save anterior (lex): ${term}`, fonte: 'migracao' })
      existing.intervaloDias = Math.max(existing.intervaloDias, intervaloDias)
      existing.due = Math.min(existing.due, due)
      existing.ultimo = Math.max(existing.ultimo, last)
      continue
    }

    store.entries[key] = {
      key,
      lang: normLang,
      termo: w?.de ?? (cleanTerm(term) || term),
      pt: w?.pt ?? '',
      encontros: [{ t: last || now, contexto: `Save anterior (lex): ${term}`, fonte: 'migracao' }],
      saved: log.saved !== false,
      heard,
      understood,
      said,
      reconhecimentos: understood,
      recuperacoes: 0,
      erros: 0,
      intervaloDias,
      ease: 2.0,
      due,
      ultimo: last,
    }
  }
  return store
}

/** Projeta um `VocabStore` para o formato `Lex` (mantém compatibilidade sem SRS paralelo). */
export function vocabToLex(store: VocabStore, lang?: string): Lex {
  const out: Lex = {}
  const normLang = lang?.trim().toLowerCase()
  for (const e of Object.values(store.entries)) {
    if (normLang && e.lang !== normLang) continue
    const prev: WordLog | undefined = out[e.termo]
    if (prev) {
      prev.heard += e.heard
      prev.understood += e.understood
      prev.said += e.said
      prev.last = Math.max(prev.last, e.ultimo)
      prev.interval = Math.max(prev.interval ?? 0, e.intervaloDias)
      prev.due = Math.min(prev.due ?? e.due, e.due)
      prev.saved ||= e.saved
    } else {
      out[e.termo] = {
        heard: e.heard,
        understood: e.understood,
        said: e.said,
        last: e.ultimo,
        interval: e.intervaloDias,
        due: e.due,
        saved: e.saved,
      }
    }
  }
  return out
}

/** Normaliza um `VocabStore` vindo de JSON/persistência para garantir integridade de todos os campos. */
export function normalizeVocabStore(raw: unknown): VocabStore {
  const store = emptyVocabStore()
  if (!raw || typeof raw !== 'object') return store
  const entries = (raw as Partial<VocabStore>).entries
  if (!entries || typeof entries !== 'object') return store
  for (const e of Object.values(entries)) {
    if (!e || typeof e !== 'object' || typeof e.lang !== 'string' || typeof e.termo !== 'string') continue
    const lang = e.lang.trim().toLowerCase()
    const key = vocabKey(lang, e.termo)
    const encontros = Array.isArray(e.encontros)
      ? e.encontros
          .filter(x => x && typeof x === 'object')
          .map(x => ({
            t: Number(x.t) || 0,
            contexto: String(x.contexto ?? ''),
            fonte: (x.fonte === 'dialogo' || x.fonte === 'quest' || x.fonte === 'desafio' || x.fonte === 'migracao' || x.fonte === 'estacao')
              ? x.fonte
              : 'dialogo' as VocabSource,
          }))
      : []
    const audio = e.audio && typeof e.audio === 'object' && e.audio.line
      ? {
          clipId: String(e.audio.clipId ?? ''),
          file: String(e.audio.file ?? ''),
          line: { ...e.audio.line },
          scene: String(e.audio.scene ?? ''),
        }
      : undefined
    const normalized: VocabEntry = {
      key,
      lang,
      saved: e.saved !== false,
      termo: cleanTerm(e.termo) || e.termo,
      pt: typeof e.pt === 'string' ? e.pt : '',
      audio: audio && audio.clipId ? audio : undefined,
      encontros,
      heard: Number(e.heard) || 0,
      understood: Number(e.understood) || 0,
      said: Number(e.said) || 0,
      reconhecimentos: Number(e.reconhecimentos) || 0,
      recuperacoes: Number(e.recuperacoes) || 0,
      erros: Number(e.erros) || 0,
      intervaloDias: Math.max(0, Number(e.intervaloDias) || 0),
      ease: Math.min(2.5, Math.max(1.3, Number(e.ease) || 2.0)),
      due: Number(e.due) || 0,
      ultimo: Number(e.ultimo) || 0,
    }
    const prev = store.entries[key]
    if (!prev) store.entries[key] = normalized
    else {
      const merged = mergeVocab({ v: VOCAB_SCHEMA, entries: { [key]: prev } }, { v: VOCAB_SCHEMA, entries: { [key]: normalized } }).entries[key]
      for (const field of ['heard', 'understood', 'said', 'reconhecimentos', 'recuperacoes', 'erros'] as const) {
        merged[field] = prev[field] + normalized[field]
      }
      store.entries[key] = merged
    }
  }
  return store
}

/** Mescla dois `VocabStore` sem duplicar entradas nem perder histórico de encontros. */
export function mergeVocab(base: VocabStore, add: VocabStore): VocabStore {
  const out = cloneVocabStore(base)
  for (const [k, v] of Object.entries(add.entries)) {
    const b = out.entries[k]
    if (!b) {
      out.entries[k] = {
        ...v,
        audio: v.audio ? { ...v.audio, line: { ...v.audio.line } } : undefined,
        encontros: v.encontros.map(x => ({ ...x })),
      }
      continue
    }
    if (!hasLeadingArticle(b.termo, b.lang) && hasLeadingArticle(v.termo, v.lang)) b.termo = v.termo
    b.saved ||= v.saved
    if (!b.pt && v.pt) b.pt = v.pt
    if (!b.audio && v.audio) b.audio = { ...v.audio, line: { ...v.audio.line } }
    for (const enc of v.encontros) {
      if (!b.encontros.some(x => x.t === enc.t && x.contexto === enc.contexto && x.fonte === enc.fonte)) {
        b.encontros.push({ ...enc })
      }
    }
    b.heard = Math.max(b.heard, v.heard)
    b.understood = Math.max(b.understood, v.understood)
    b.said = Math.max(b.said, v.said)
    b.reconhecimentos = Math.max(b.reconhecimentos, v.reconhecimentos)
    b.recuperacoes = Math.max(b.recuperacoes, v.recuperacoes)
    b.erros = Math.max(b.erros, v.erros)
    if (v.ultimo >= b.ultimo) {
      b.intervaloDias = v.intervaloDias
      b.ease = v.ease
      b.due = v.due
      b.ultimo = v.ultimo
    }
  }
  return out
}
