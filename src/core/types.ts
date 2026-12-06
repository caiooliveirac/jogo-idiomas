// Tipos do núcleo (T-03): nada aqui conhece DOM, three.js ou áudio.
import type { Reward } from './rpg.ts'
import type { DiaryEntryInput } from './diario.ts'
import type { ChallengeDef } from './pedagogia.ts'
import type { StoryletConsequence, StoryletDef, TravelLead } from './storylets.ts'
export type Level = 'A1' | 'A2' | 'B1'
export const LEVELS: Level[] = ['A1', 'A2', 'B1']

export interface Vec { x: number; z: number }

/** Identificador aberto de falante (sem union fechada por personagem). */
export type Speaker = string

export type FlagCond = string | readonly string[]

/** Uma fala. `if` mostra só com a(s) flag(s); `'!x'` só sem ela. */
export interface Line { who: Speaker; de: string; pt: string; if?: FlagCond; pista?: boolean }

export type Effect = 'ajudar' | 'ignorar' | 'devolvido' | 'padaria' | 'regata' | 'fim' | 'fechar'

export interface Choice {
  de: string
  pt: string
  /** true = resposta que faz sentido. false = o NPC reformula (reply) e as escolhas ficam. */
  ok: boolean
  /** Variantes autorais não exibidas, validadas para produção própria; o fuzzy match é só jogabilidade. */
  producoes?: string[]
  /** Pergunta por curiosidade: responde e some da lista, sem contar erro. */
  info?: boolean
  reply?: Line[]
  next?: string
  effect?: Effect
  set?: string[]
  if?: FlagCond
  /** Recompensa ao escolher (XP, dinheiro, item, coleção, amizade, XP de profissão). */
  reward?: Reward
  /** Flag que impede conceder a recompensa mais de uma vez. */
  rewardOnce?: string
  /** Custo em centavos (pago ao escolher; ajustado por `npcMemory[npc].priceDelta`). */
  cost?: number
  /** Só aparece para quem tem a skill; sem ela, aparece trancada. */
  skill?: string
  /** Consequências declarativas (flags, memória/afinidade/preço por NPC, pistas, storylets). */
  consequences?: StoryletConsequence
  /** Ação real de profissão/habilidade associada a esta escolha (ex.: investigar, negociar, avaliar). */
  professionAction?: string
}

export interface MotifCue {
  id: 'valsa' | 'alegre'
  label?: string
  if?: FlagCond
}

export interface DialogNode {
  lines: Line[]
  choices: Choice[]
  motifs?: MotifCue[]
  /** RPG só por recompensas explícitas; prática e curiosidade continuam gerando evidências reais. */
  rewardOnly?: boolean
}
export type Dialog = Record<string, DialogNode>

/** Falas soltas (balões) disparadas por eventos do mundo. Só `wie_bitte` é obrigatória. */
export type BarkKey = 'grito' | 'lenda' | 'braco_errado' | 'barco_errado' | 'barco_preso' | 'voltou' | 'reencontro' | 'folhas' | 'wie_bitte'
export type Barks = Partial<Record<BarkKey, Line>> & { wie_bitte: Line }

/** Capítulo seguinte de um morador: abre `node` quando `if` vale e `done` ainda não existe. */
export interface Capitulo { node: string; if?: FlagCond; done: string }

/** Morador genérico: chegar perto abre `node` (se houver). `done` = flag que encerra a conversa. */
export interface NpcDef {
  id: string
  who: Speaker
  at: Vec
  node?: string
  done?: string
  /** Capítulos depois do primeiro (`node`/`done`): o morador volta a falar quando a condição de um vale. */
  capitulos?: Capitulo[]
  if?: FlagCond
  color: string
  apron?: string
  scale?: number
  /** Anda de um lado para o outro trabalhando (ex.: arrumando pães). */
  work?: boolean
  /** Papel social/profissão exibido no quadro de escolhas (ex.: "Feirante"). */
  role?: string
  /** Resumo curto do que este NPC oferece na cidade. */
  summary?: string
  /** IDs de storylets ligados a este NPC em `CityContent.storylets`. */
  storyletIds?: string[]
  /** Modelo pintado em public/modelos/<modelo>.glb; sem ele (ou até carregar) fica o boneco simples. */
  modelo?: string
  /** Passeia em laço por estes pontos, parando em cada um (ex.: o oficial em andança cruzando a praça). */
  ronda?: { pontos: Vec[]; velocidade: number; parada: number }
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

export interface ExploreSpotEntry {
  node: string
  if?: FlagCond
}

export interface ExploreSpotDef {
  id: string
  at: Vec
  label: string
  kind: 'estojo-acordeao'
  speaker?: Speaker
  entries: ExploreSpotEntry[]
  doneFlag?: string
}

export interface CityContent {
  id: string
  name: string
  /** Idioma da cidade (código ISO). */
  lang: string
  speakers: Partial<Record<Speaker, string>>
  npcs: NpcDef[]
  /** Pontos de exploração interativos da cidade (sem duplicar NPCs). */
  spots?: ExploreSpotDef[]
  /** Liga o encontro "perder algo → devolver → reencontrar" do barquinho (Freiburg). */
  lostItem?: boolean
  /** Dica em português quando não há objetivo do encontro. */
  intro: string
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
  /** Desafios pedagógicos versionados ancorados nas cenas desta cidade. */
  challenges?: ChallengeDef[]
  /** Situações/storylets declarativos carregados de dados JSON ou catálogo da cidade. */
  storylets?: StoryletDef[]
  /** Pistas narrativas que motivam viagens para outras cidades. */
  travelLeads?: TravelLead[]
  /** Metadados de pistas locais, compartilhados por diálogos e profissões. */
  clueNotes?: Record<string, Omit<DiaryEntryInput, 'id' | 'city' | 't'>>
  /** Compatibilidade declarativa entre IDs de pistas narrativas. */
  clueAliases?: Record<string, string[]>
}
