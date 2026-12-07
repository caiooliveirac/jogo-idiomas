// Dicas pedagógicas CEFR da tela de transição de viagem (issue #597): motor 100% puro, sem DOM/rede/áudio.
// A exposição/leitura de uma dica NUNCA cria Evidence nem incrementa `demonstrado` do ProfileByLang:
// o máximo que ela faz é salvar uma palavra no VocabStore (fonte 'estacao') para revisão posterior.
import type { Level } from './types.ts'
import { LEVELS } from './types.ts'
import { clipId } from './clip.ts'
import { saveWord, type VocabEntry, type VocabStore } from './vocab.ts'

export interface DicaViagem {
  id: string
  cityId: string
  /** Idioma da cidade de destino (de, fr, ja, zh, arz…). */
  lang: string
  level: Level
  /** Frase útil no idioma de destino. */
  phrase: string
  /** Leitura/romanização: obrigatória em ja (kana), zh (pinyin com tons) e arz (transliteração latina). */
  reading?: string
  /** Tradução natural em português. */
  pt: string
  /** Uso breve na estação (contexto de aprendizagem). */
  context: string
  /** Palavra-chave salvável para revisão, quando aplicável. */
  vocab?: { term: string; pt: string }
  /** Só declarar quando casar com uma fala real existente; o áudio só habilita se o clipe estiver no manifesto. */
  audioLine?: { who: string; de: string }
}

/** Cidades cobertas pelo catálogo, com o idioma esperado de cada uma. */
export interface CidadeDica { cityId: string; lang: string }

const KANA = /[\u3040-\u30FF]/
const TOM_PINYIN = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/
const CJK = /[\u3400-\u9FFF]/
const ARABIC = /[\u0600-\u06FF]/
const LATIN = /[A-Za-z]/

/**
 * Validação pura do catálogo: cobertura mínima por cidade × nível, idiomas coerentes,
 * romanização obrigatória e válida em ja/zh/arz, escrita RTL detectável em arz e campos não vazios.
 * Devolve a lista de problemas (vazia = catálogo válido).
 */
export function validarDicasViagem(
  dicas: readonly DicaViagem[],
  cidades: readonly CidadeDica[],
  minPorConjunto = 4,
): string[] {
  const issues: string[] = []
  const ids = new Set<string>()
  for (const d of dicas) {
    if (ids.has(d.id)) issues.push(`${d.id}: id duplicado`)
    ids.add(d.id)
    const cidade = cidades.find(c => c.cityId === d.cityId)
    if (!cidade) issues.push(`${d.id}: cidade desconhecida (${d.cityId})`)
    else if (cidade.lang !== d.lang) issues.push(`${d.id}: lang ${d.lang} não bate com ${cidade.lang} de ${d.cityId}`)
    if (!LEVELS.includes(d.level)) issues.push(`${d.id}: nível CEFR inválido (${d.level})`)
    for (const [campo, valor] of [['phrase', d.phrase], ['pt', d.pt], ['context', d.context]] as const) {
      if (!valor?.trim()) issues.push(`${d.id}: ${campo} vazio`)
    }
    const lang = d.lang.trim().toLowerCase()
    if (lang === 'ja') {
      if (!d.reading?.trim() || !KANA.test(d.reading)) issues.push(`${d.id}: leitura em kana obrigatória em ja`)
    } else if (lang === 'zh') {
      if (!d.reading?.trim() || !TOM_PINYIN.test(d.reading) || CJK.test(d.reading)) issues.push(`${d.id}: pinyin com tons obrigatório em zh`)
    } else if (lang === 'arz' || lang === 'ar') {
      if (!d.reading?.trim() || !LATIN.test(d.reading) || ARABIC.test(d.reading)) issues.push(`${d.id}: transliteração latina obrigatória em arz`)
      if (!ARABIC.test(d.phrase)) issues.push(`${d.id}: frase em escrita árabe (RTL) obrigatória em arz`)
    }
    if (d.vocab && (!d.vocab.term?.trim() || !d.vocab.pt?.trim())) issues.push(`${d.id}: vocab incompleto`)
    if (d.audioLine && (!d.audioLine.who?.trim() || !d.audioLine.de?.trim())) issues.push(`${d.id}: audioLine incompleta`)
  }
  for (const c of cidades) {
    for (const level of LEVELS) {
      const n = dicas.filter(d => d.cityId === c.cityId && d.level === level).length
      if (n < minPorConjunto) issues.push(`${c.cityId}/${level}: ${n} dicas (mínimo ${minPorConjunto})`)
    }
  }
  return issues
}

/** Conjunto de dicas de uma cidade × nível, na ordem declarada do catálogo. */
export function dicasPara(dicas: readonly DicaViagem[], cityId: string, level: Level): DicaViagem[] {
  return dicas.filter(d => d.cityId === cityId && d.level === level)
}

/** Histórico anti-repetição: ids já exibidos no ciclo atual, por chave `${cityId}:${level}`. */
export type HistoricoDicas = Record<string, string[]>

/**
 * Seleciona a próxima dica sem repetição: nunca repete uma dica enquanto houver outra não exibida
 * no conjunto; quando todas já foram exibidas, reinicia o ciclo sem repetir a última em sequência.
 * Puro: devolve o histórico novo sem mutar o recebido.
 */
export function proximaDica(
  dicas: readonly DicaViagem[],
  cityId: string,
  level: Level,
  historico: HistoricoDicas = {},
): { dica: DicaViagem | null; historico: HistoricoDicas } {
  const pool = dicasPara(dicas, cityId, level)
  if (pool.length === 0) return { dica: null, historico }
  const key = `${cityId}:${level}`
  const exibidas = historico[key] ?? []
  const naoExibidas = pool.filter(d => !exibidas.includes(d.id))
  let escolhida: DicaViagem
  let novoCiclo: string[]
  if (naoExibidas.length > 0) {
    escolhida = naoExibidas[0]
    novoCiclo = [...exibidas, escolhida.id]
  } else {
    const ultima = exibidas[exibidas.length - 1]
    const candidatas = pool.filter(d => d.id !== ultima)
    escolhida = candidatas[0] ?? pool[0]
    novoCiclo = [escolhida.id]
  }
  return { dica: escolhida, historico: { ...historico, [key]: novoCiclo } }
}

/**
 * Salva a palavra-chave da dica no VocabStore do idioma (fonte 'estacao', deduplicada por `saveWord`).
 * Só toca o vocabulário: nenhuma Evidence é criada e nenhum contador `demonstrado` é incrementado —
 * exposição/leitura de dica não é produção autônoma do jogador.
 */
export function salvarPalavraDaDica(store: VocabStore, dica: DicaViagem, now?: number): VocabEntry | null {
  if (!dica.vocab) return null
  return saveWord(store, {
    lang: dica.lang,
    termo: dica.vocab.term,
    pt: dica.vocab.pt,
    contexto: `Estação · ${dica.context}`,
    fonte: 'estacao',
    heard: false,
    now,
  })
}

/**
 * Honestidade de áudio: só devolve a referência quando a dica declara uma fala real E o clipe
 * correspondente consta no manifesto (MP3 gravado). Sem clipe real, a UI não habilita botão de áudio.
 */
export function audioDaDica(
  dica: DicaViagem,
  manifestIds: ReadonlySet<string> | readonly string[],
): { clipId: string; who: string; de: string } | null {
  if (!dica.audioLine) return null
  const id = clipId(dica.audioLine)
  const set = manifestIds instanceof Set ? manifestIds : new Set(manifestIds)
  if (!set.has(id)) return null
  return { clipId: id, who: dica.audioLine.who, de: dica.audioLine.de }
}
