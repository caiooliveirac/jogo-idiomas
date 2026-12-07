// Dicas da tela de transição (#595): escolha por idioma + nível CEFR, rodízio sem repetição e
// "salvar palavra para revisão" como exposição pura (sem Evidence, sem mexer em profile.demonstrado).
import type { Level, Line } from './types.ts'
import { saveWord, vocabKey, type VocabEntry, type VocabStore } from './vocab.ts'

export interface DicaEstacao {
  id: string
  /** idioma do destino (de, fr, ja, zh, arz) */
  lang: string
  nivel: Level
  /** frase útil na estação, no idioma do destino */
  frase: string
  /** romanização (ja/zh/arz) */
  leitura?: string
  /** tradução em português */
  pt: string
  /** nota curta de contexto */
  nota: string
  /** palavra que dá para salvar na revisão */
  vocab?: { termo: string; pt: string }
  /** fala gravada (só ganha botão "Ouvir" se o clipe existir no manifesto) */
  audioLine?: Line
}

const ORDEM: Record<Level, number> = { A1: 0, A2: 1, B1: 2 }

/** Dicas do idioma até o nível do jogador (nível acima não aparece; o próprio nível vem primeiro). */
export function dicasPara(todas: readonly DicaEstacao[], lang: string, nivel: Level): DicaEstacao[] {
  const max = ORDEM[nivel] ?? 0
  return todas
    .filter(d => d.lang === lang && ORDEM[d.nivel] <= max)
    .sort((a, b) => Math.abs(ORDEM[a.nivel] - max) - Math.abs(ORDEM[b.nivel] - max))
}

/**
 * Próxima dica sem repetir as já vistas; quando todas já passaram, recomeça pelo ciclo mas
 * nunca devolve a mesma da vez anterior (se houver outra). `vistas` é mutado (histórico curto).
 */
export function proximaDica(todas: readonly DicaEstacao[], lang: string, nivel: Level, vistas: string[], sorteio: () => number = Math.random): DicaEstacao | null {
  const lista = dicasPara(todas, lang, nivel)
  if (!lista.length) return null
  const anterior = vistas[vistas.length - 1]
  let livres = lista.filter(d => !vistas.includes(d.id))
  if (!livres.length) {
    // ciclo completo: esquece o histórico deste idioma, menos a última mostrada
    const ids = new Set(lista.map(d => d.id))
    for (let i = vistas.length - 1; i >= 0; i--) if (ids.has(vistas[i]) && vistas[i] !== anterior) vistas.splice(i, 1)
    livres = lista.filter(d => d.id !== anterior)
    if (!livres.length) livres = lista
  }
  // prefere o nível do jogador quando há opção nele
  const doNivel = livres.filter(d => d.nivel === nivel)
  const pool = doNivel.length ? doNivel : livres
  const d = pool[Math.min(pool.length - 1, Math.floor(sorteio() * pool.length))]
  vistas.push(d.id)
  if (vistas.length > 40) vistas.splice(0, vistas.length - 40)
  return d
}

/** A palavra da dica já está salva na revisão? */
export function dicaSalva(store: VocabStore, dica: DicaEstacao): boolean {
  return Boolean(dica.vocab && store.entries[vocabKey(dica.lang, dica.vocab.termo)]?.saved)
}

/**
 * Salva a palavra da dica na revisão (fonte 'estacao'). Sem duplicar: se já estava salva, não mexe em nada.
 * Não ouve nem demonstra: heard=false; nada de Evidence nem profile (quem chama só persiste o store).
 */
export function salvarPalavraDaDica(store: VocabStore, dica: DicaEstacao, now = Date.now()): { entry: VocabEntry | null; duplicate: boolean } {
  if (!dica.vocab) return { entry: null, duplicate: false }
  const key = vocabKey(dica.lang, dica.vocab.termo)
  if (store.entries[key]?.saved) return { entry: store.entries[key], duplicate: true }
  const entry = saveWord(store, {
    lang: dica.lang,
    termo: dica.vocab.termo,
    pt: dica.vocab.pt,
    contexto: dica.frase,
    fonte: 'estacao',
    now,
    saved: true,
    heard: false,
  })
  return { entry, duplicate: false }
}
