// Tipos do núcleo (T-03): nada aqui conhece DOM, three.js ou áudio.
import type { Reward } from './rpg.ts'
export type Level = 'A1' | 'A2' | 'B1'
export const LEVELS: Level[] = ['A1', 'A2', 'B1']

export interface Vec { x: number; z: number }

export type Speaker = 'hug' | 'lena' | 'passant' | 'kind'

/** Uma fala. `if` mostra só com a flag; `if: '!x'` só sem ela. */
export interface Line { who: Speaker; de: string; pt: string; if?: string }

export type Effect = 'ajudar' | 'ignorar' | 'devolvido' | 'padaria' | 'regata' | 'fim'

export interface Choice {
  de: string
  pt: string
  /** true = resposta que faz sentido. false = o NPC reformula (reply) e as escolhas ficam. */
  ok: boolean
  /** Pergunta por curiosidade: responde e some da lista, sem contar erro. */
  info?: boolean
  reply?: Line[]
  next?: string
  effect?: Effect
  set?: string[]
  if?: string
  /** Recompensa ao escolher (XP, dinheiro, item, coleção, amizade, XP de profissão). */
  reward?: Reward
  /** Custo em centavos (pago ao escolher). */
  cost?: number
  /** Só aparece para quem tem a skill; sem ela, aparece trancada. */
  skill?: string
}

export interface DialogNode { lines: Line[]; choices: Choice[] }
export type Dialog = Record<string, DialogNode>

/** Falas soltas (balões) disparadas por eventos do mundo. */
export interface Barks {
  grito: Line
  lenda: Line
  braco_errado: Line
  barco_errado: Line
  barco_preso: Line
  voltou: Line
  reencontro: Line
  folhas: Line
  wie_bitte: Line
}

export interface LevelTuning {
  boatSpeed: number
  headStart: number
  /** Distância em que os barcos aparecem; Infinity = sempre. */
  boatVisible: number
  /** Gesto/seta da Lena apontando o barco certo. */
  marker: boolean
  /** Quanto o barco da Lena espera nas folhas na corrida de barquinhos. */
  lenaWait: number
  gloss: 'sempre' | 'toque' | 'ajuda'
}

export interface Word { de: string; pt: string; re: string }

export interface CityContent {
  id: string
  name: string
  speakers: Record<Speaker, string>
  dialog: Record<Level, Dialog>
  barks: Record<Level, Barks>
  tuning: Record<Level, LevelTuning>
  /** Palavras acompanhadas (ouvida / entendida / dita), compartilhadas pelos níveis. */
  lexicon: Word[]
  /** Frases de apoio que o jogador pode dizer a qualquer momento no diálogo. */
  helpers: { repeat: string; slow: string }
  /** Preço por item na padaria/loja, por nível, em centavos; o item vem da flag `item:X`. */
  shop?: Record<Level, Record<string, number>>
  /** Recompensas de eventos do mundo (não de escolhas). */
  eventRewards?: Partial<Record<'lenda' | 'regata_venceu' | 'regata_perdeu' | 'barco_pego', Reward>>
}
