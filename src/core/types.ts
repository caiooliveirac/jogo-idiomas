// Tipos do núcleo (T-03): nada aqui conhece DOM, three.js ou áudio.
import type { Reward } from './rpg.ts'
import type { DiaryEntryInput } from './diario.ts'
import type { ChallengeDef } from './pedagogia.ts'
import type { StoryletConsequence, StoryletDef, TravelLead } from './storylets.ts'
import type { AtividadeDef } from './atividades/index.ts'
import type { ComercioDef } from './comercio.ts'
import type { GatilhoTrilha, PacoteCidadeMeta } from './pacote-cidade.ts'
export type Level = 'A1' | 'A2' | 'B1'
export const LEVELS: Level[] = ['A1', 'A2', 'B1']

export interface Vec { x: number; z: number }

/** Identificador aberto de falante (sem union fechada por personagem). */
export type Speaker = string

export type FlagCond = string | readonly string[]

/** Uma fala. `if` mostra só com a(s) flag(s); `'!x'` só sem ela. */
export interface Line { who: Speaker; de: string; pt: string; if?: FlagCond; pista?: boolean }

/** Fala solta que o jogador ouve ao passar perto de `npc` (sem abrir diálogo). Ex.: áudio já pago do acervo. */
export interface AmbientLine extends Line { npc: string }

/**
 * Efeito de uma escolha. `fim` e `fechar` são do núcleo; o resto é ação modular declarada pela cidade
 * (ações de atividade em `CityContent.atividades[].acoes`, efeito de comércio em `CityContent.comercio[].efeito`).
 * Ex. em Freiburg: 'ajudar' | 'ignorar' | 'devolvido' | 'regata' (atividade) e 'padaria' (comércio).
 */
export type Effect = 'fim' | 'fechar' | (string & {})

export interface Choice {
  de: string
  pt: string
  /** true = resposta que faz sentido. false = o NPC reformula (reply) e as escolhas ficam. */
  ok: boolean
  /** Variantes autorais não exibidas, validadas para produção própria; o fuzzy match é só jogabilidade. */
  producoes?: string[]
  /** Item do herói entregue ao escolher (presente, encomenda); use junto com `if: 'tem:<item>'`. */
  entrega?: string
  /** Pergunta por curiosidade: responde e some da lista, sem contar erro. */
  info?: boolean
  reply?: Line[]
  next?: string
  effect?: Effect
  set?: string[]
  /** Subconjunto de set que só é gravado com produção autônoma demonstrada (não por clique na lacuna). */
  setIfDemonstrated?: string[]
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
  /**
   * Cena sem tradução à vista também no A1 (vale o regime do A2: tradução só ao tocar, e tocar conta como ajuda).
   * É onde quem joga no A1 pode demonstrar sem ajuda e fazer o elo andar; o jogador entra nela por escolha.
   */
  semGlosa?: boolean
  /** Itens do currículo que esta cena ensina ou pede (`ja.can.pedir-comida`): o norte por baixo da cena. */
  curriculo?: string[]
}
export type Dialog = Record<string, DialogNode>

/** Falas soltas (balões) disparadas por eventos do mundo. Chave aberta (a atividade/gatilho declara a sua); só `wie_bitte` é obrigatória. */
export type BarkKey = string
export type Barks = Record<string, Line | undefined> & { wie_bitte: Line }

/** Capítulo seguinte de um morador: abre `node` quando `if` vale e `done` ainda não existe. */
export interface Capitulo {
  node: string
  if?: FlagCond
  done: string
  /** Ritual diário: volta a abrir a cada dia do aparelho (a flag gravada é `done@AAAA-MM-DD`). */
  diario?: boolean
  /** Projeto de vários dias: só abre num dia em que ainda não houve conversa encerrada com este morador. */
  outroDia?: boolean
  /** Assunto que passa na frente da conversa de sempre (ex.: entregar a dedicatória antes do croissant). */
  antes?: boolean
}

/** Etapa de um fio do enredo no caderno de viagem: termina quando a condição `feito` vale. */
export interface FioEtapa {
  feito: FlagCond
  /** O que fazer, em português curto (aparece na dica e no caderno). */
  objetivo: string
  /** Onde fica, em palavras de quem anda pela praça. */
  onde?: string
  /** Condição de relógio em que a etapa é "hoje" (ex.: 'dia:qui'). */
  quando?: FlagCond
}

/** Fio do enredo: aparece no caderno quando `abre` vale. `paralelo` = lista de tarefas sem ordem. */
export interface Fio { id: string; titulo: string; abre?: FlagCond; paralelo?: boolean; etapas: FioEtapa[] }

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
  /** faz a ronda de bicicleta (desce e fica ao lado dela nas paradas) */
  bicicleta?: boolean
  /** Itens do currículo que este morador tem motivo para puxar na conversa livre (gostos, ofício, lugar). */
  curriculo?: string[]
  /** Morador de bairro: conversa quando o jogador chega perto, mas não vira objetivo (seta/dica) da cidade. */
  opcional?: boolean
  /** Objeto que o morador carrega na mão (ex.: um brinquedo); só dado, o render decide o desenho. */
  objetoMao?: string
  /** Morador movido por uma atividade modular (id da atividade): a posição e as conversas vêm dela, não de `at`/`node`. */
  atividade?: string
}

/** Regime do nível: só o que o núcleo usa. Ajustes de atividade ficam em `AtividadeDef.tuningPorNivel`. */
export interface LevelTuning {
  /** Seta/gesto apontando o objetivo. */
  marker: boolean
  gloss: 'sempre' | 'toque' | 'ajuda'
  /** @deprecated (t5 remove) espelho de `tuningPorNivel.velocidade` da atividade correnteza, lido por render/ até t3. */
  boatSpeed?: number
  /** @deprecated (t5 remove) espelho de `tuningPorNivel.vantagem`. */
  headStart?: number
  /** @deprecated (t5 remove) espelho de `tuningPorNivel.visivel`. */
  boatVisible?: number
  /** @deprecated (t5 remove) espelho de `tuningPorNivel.esperaRival`. */
  lenaWait?: number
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
  /** `placa`: algo para ler no lugar (ex.: a placa do crocodilo); só o estojo tem objeto 3D próprio. */
  kind: 'estojo-acordeao' | 'placa'
  speaker?: Speaker
  entries: ExploreSpotEntry[]
  doneFlag?: string
  /** Leitura de bairro: abre quando o jogador chega perto, mas não vira objetivo (seta/dica) da cidade. */
  opcional?: boolean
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
  /**
   * @deprecated (t5 remove) era o interruptor do barquinho de Freiburg. O núcleo não lê mais: use `atividades`.
   * Fica opcional só para render/ e ui/ compilarem até t3/t4 (derivado de `atividades` em Freiburg).
   */
  lostItem?: boolean
  /** Atividades modulares da cidade (core/atividades): o núcleo as opera sem conhecer personagens. */
  atividades?: AtividadeDef[]
  /** Lojas/balcões declarativos (core/comercio.ts), por id. */
  comercio?: Record<string, ComercioDef>
  /** Gatilhos culturais ao pisar numa trilha do mapa (ex.: lenda local ao tocar a água). */
  gatilhosTrilha?: GatilhoTrilha[]
  /** Metadados declarativos do pacote de cidade (core/pacote-cidade.ts). */
  pacote?: PacoteCidadeMeta
  /** Dica em português quando não há objetivo do encontro. */
  intro: string
  dialog: Record<Level, Dialog>
  barks: Record<Level, Barks>
  tuning: Record<Level, LevelTuning>
  /** Palavras acompanhadas (ouvida / entendida / dita), compartilhadas pelos níveis. */
  lexicon: Word[]
  /** Frases de apoio que o jogador pode dizer a qualquer momento no diálogo. */
  /** Frases de apoio; `bye`/`byePt` = despedida que encerra qualquer conversa (opcional). */
  helpers: { repeat: string; slow: string; bye?: string; byePt?: string }
  /** Preço por item na padaria/loja, por nível, em centavos; o item vem da flag `item:X`. */
  shop?: Record<Level, Record<string, number>>
  /** Recompensas de eventos do mundo (não de escolhas), por chave aberta declarada pela atividade/gatilho. */
  eventRewards?: Record<string, Reward | undefined>
  /** Prefixos de flags que os moradores lembram entre visitas ("nova visita" só refaz o episódio, não apaga o enredo). */
  memoria?: string[]
  /** Quem confirma a subida de elo nesta cidade (a cena tem `set: ['elo:prova-ok']` na resposta certa). */
  provaElo?: { npc: string; onde: string }
  /** Fios do enredo mostrados no caderno de viagem e na dica de objetivo. */
  fios?: Fio[]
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
  /** Falas ouvidas ao passar perto de um morador, em rodízio, no máximo uma a cada AMBIENT_GAP s. */
  aoPassar?: AmbientLine[]
}
