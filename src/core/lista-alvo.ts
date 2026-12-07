// Lista-alvo de palavras por nível (sem DOM). Mede quanto da lista do nível o jogador já domina e escolhe o que
// praticar: vencidas da revisão espaçada primeiro, depois as vistas que ainda não saem sozinhas, depois as novas
// por frequência. Usa a fila única de `vocab.ts` (P-27): não cria SRS paralelo. Mesmo motor para todo idioma;
// a lista é dado (`src/content/lista-alvo/<lang>-<nivel>.json`, gerada por `scripts/lista-alvo.mjs`).
import type { Level } from './types.ts'
import { normalizeTerm, review, saveWord, vocabKey, type VocabEntry, type VocabStore } from './vocab.ts'

export interface PalavraAlvo {
  /** Forma de dicionário sem artigo. */
  l: string
  /** Artigo (substantivo alemão). */
  a?: string
  pt: string
  /** Pronúncia para digitar quando a escrita é difícil (pinyin no chinês). */
  p?: string
  /** Conceito do esqueleto comum (scripts/dados/conceitos-a1.tsv): liga a mesma palavra entre os idiomas.
   *  Separados por espaço quando uma palavra cobre mais de um conceito (ex.: árabe خبز = pão e assar). */
  k?: string
  /** Classe no pacote (N V A D F P). */
  c?: string
  /** Posto do lema por frequência (1 = mais comum). */
  r?: number
  /** Formas flexionadas comuns do pacote (só para mostrar: o lematizador mistura lemas, ex. "seine" em "sein"). */
  f?: string[]
  /** Alternativas curadas que valem como resposta escrita. */
  alt?: string[]
  /** Frase do Tatoeba: [alvo, português, id, autor]. */
  ex?: [string, string, number, string]
  /** O léxico de alguma cidade já ensina. */
  jogo?: 1
}

export interface ListaAlvo {
  v: 1
  lang: string
  nivel: Level
  versao: string
  criterio: string
  fontes: { id: string; nome: string; licenca: string; url?: string }[]
  palavras: PalavraAlvo[]
}

/** nova: nunca vista · vista: apareceu · reconhece: entendeu o sentido · produz: disse sozinha · retida: disse sozinha em dias espaçados. */
export type EstadoPalavra = 'nova' | 'vista' | 'reconhece' | 'produz' | 'retida'
export const ESTADOS: readonly EstadoPalavra[] = ['nova', 'vista', 'reconhece', 'produz', 'retida']
/** Intervalo da revisão que conta como retida: só se chega a 4 dias com três recuperações espaçadas e sem erro no meio. */
export const RETIDA_DIAS = 4

export const termoAlvo = (p: PalavraAlvo): string => (!p.a ? p.l : /['’]$/.test(p.a) ? `${p.a}${p.l}` : `${p.a} ${p.l}`)
export const entradaDe = (store: VocabStore, lang: string, p: PalavraAlvo): VocabEntry | undefined =>
  store.entries[vocabKey(lang, p.l)]

export function estadoPalavra(e: VocabEntry | undefined): EstadoPalavra {
  if (!e) return 'nova'
  if (e.recuperacoes > 0 && e.intervaloDias >= RETIDA_DIAS) return 'retida'
  if (e.recuperacoes > 0 && e.intervaloDias > 0) return 'produz'
  if (e.reconhecimentos > 0 || e.understood > 0 || e.recuperacoes > 0) return 'reconhece'
  return 'vista'
}

export interface ProgressoLista {
  total: number
  por: Record<EstadoPalavra, number>
  /** Retidas sobre o total, 0–100. */
  retidasPct: number
}

export function progressoLista(lista: ListaAlvo, store: VocabStore): ProgressoLista {
  const por = Object.fromEntries(ESTADOS.map(s => [s, 0])) as Record<EstadoPalavra, number>
  for (const p of lista.palavras) por[estadoPalavra(entradaDe(store, lista.lang, p))]++
  const total = lista.palavras.length
  return { total, por, retidasPct: total ? Math.round((100 * por.retida) / total) : 0 }
}

/** conhecer: palavra nova (o jogador diz se já sabe) · reconhecer: escolher o sentido · lembrar: escrever a palavra a partir do sentido. */
export type TipoPratica = 'conhecer' | 'reconhecer' | 'lembrar'
export interface ItemPratica { palavra: PalavraAlvo; tipo: TipoPratica }

/**
 * Próximas `n` palavras para praticar agora. Ordem: vencidas na revisão (erradas antes), depois vistas ou
 * reconhecidas que ainda não saem sozinhas (as que o jogo já mostrou primeiro), depois novas por frequência.
 * Palavra com revisão marcada para o futuro não volta antes da hora.
 */
export function filaPratica(lista: ListaAlvo, store: VocabStore, now: number, n = 5): ItemPratica[] {
  const vencidas: { p: PalavraAlvo; e: VocabEntry }[] = []
  const vistas: { p: PalavraAlvo; e: VocabEntry }[] = []
  const novas: PalavraAlvo[] = []
  for (const p of lista.palavras) {
    const e = entradaDe(store, lista.lang, p)
    if (!e) { novas.push(p); continue }
    if (e.due > now) continue
    if (e.recuperacoes > 0 || e.erros > 0) vencidas.push({ p, e })
    else vistas.push({ p, e })
  }
  const r = (p: PalavraAlvo) => p.r ?? Number.MAX_SAFE_INTEGER
  vencidas.sort((a, b) => (b.e.erros > 0 ? 1 : 0) - (a.e.erros > 0 ? 1 : 0) || a.e.due - b.e.due || r(a.p) - r(b.p))
  vistas.sort((a, b) => (b.e.reconhecimentos > 0 ? 1 : 0) - (a.e.reconhecimentos > 0 ? 1 : 0) || (b.p.jogo ?? 0) - (a.p.jogo ?? 0) || r(a.p) - r(b.p))
  novas.sort((a, b) => r(a) - r(b))
  return [
    ...vencidas.map(({ p }) => ({ palavra: p, tipo: 'lembrar' as const })),
    ...vistas.map(({ p, e }) => ({ palavra: p, tipo: e.reconhecimentos > 0 || e.understood > 0 ? 'lembrar' as const : 'reconhecer' as const })),
    ...novas.map(p => ({ palavra: p, tipo: 'conhecer' as const })),
  ].slice(0, n)
}

/** Três sentidos para escolher: o certo e dois de palavras da mesma classe, sorteio fixo pela semente. */
export function opcoesSentido(lista: ListaAlvo, alvo: PalavraAlvo, semente = 0): { opcoes: string[]; certa: number } {
  let s = (semente ^ 0x9e3779b9) >>> 0
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  const mesma = lista.palavras.filter(p => p !== alvo && p.pt !== alvo.pt && (!alvo.c || p.c === alvo.c))
  const pool = mesma.length >= 2 ? mesma : lista.palavras.filter(p => p !== alvo && p.pt !== alvo.pt)
  const escolhidas: string[] = []
  while (escolhidas.length < 2 && escolhidas.length < pool.length) {
    const pt = pool[Math.floor(rnd() * pool.length)].pt
    if (!escolhidas.includes(pt)) escolhidas.push(pt)
  }
  const certa = Math.floor(rnd() * (escolhidas.length + 1))
  const opcoes = [...escolhidas]
  opcoes.splice(certa, 0, alvo.pt)
  return { opcoes, certa }
}

const sem = (s: string) => s.replace(/ß/g, 'ss').replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/ue/g, 'ü')
/** Resposta escrita confere com a palavra (com ou sem artigo, caixa livre, ss por ß, ae/oe/ue por umlaut, alternativas curadas, pronúncia sem tom; flexões do pacote não valem). */
export function confere(lang: string, p: PalavraAlvo, resposta: string): boolean {
  const r = normalizeTerm(resposta, lang)
  if (!r) return false
  const alvo = normalizeTerm(p.l, lang)
  if (r === alvo || sem(r) === sem(alvo) || (p.alt ?? []).some(f => normalizeTerm(f, lang) === r)) return true
  // Pinyin (ou outra pronúncia dada) vale sem tom, sem espaço e sem número de tom: "ni hao", "nǐhǎo", "ni3hao3".
  return !!p.p && semTom(r) !== '' && semTom(r) === semTom(p.p)
}
const semTom = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s\d'’-]/g, '')

/**
 * Registra a resposta na fila única. conhecer+nova: salva para revisão (exposição) · conhecer+"já sei": nada
 * (o teste de lembrar vem em seguida e decide) · reconhecer certo: reconhecimento, sem avançar o intervalo ·
 * lembrar certo: recuperação (avança o intervalo) · errado: volta para hoje.
 */
export function registrarPratica(
  store: VocabStore, lista: ListaAlvo, p: PalavraAlvo, tipo: TipoPratica, acertou: boolean, now: number,
): VocabEntry | null {
  if (tipo === 'conhecer' && acertou) return entradaDe(store, lista.lang, p) ?? null
  const e = saveWord(store, {
    lang: lista.lang, termo: termoAlvo(p), pt: p.pt, contexto: `lista ${lista.nivel}: ${p.ex?.[0] ?? termoAlvo(p)}`,
    fonte: 'desafio', now, saved: true,
  })
  if (tipo === 'conhecer') return e
  return review(store, e.key, !acertou ? 'errou' : tipo === 'lembrar' ? 'recuperou' : 'reconheceu-assistido', { lang: lista.lang, now })
}
