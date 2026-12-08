// Motor plugável de atividades (#619): o núcleo opera atividades declaradas pela cidade sem conhecer
// personagens, lugares nem idioma. Cada `tipo` tem um executor reutilizável (ex.: `correnteza`).
// Nada aqui importa conteúdo: a cidade declara `CityContent.atividades` e o executor lê só esses dados.
import type { Game } from '../game.ts'
import type { MapData } from '../map.ts'
import type { Assist, ChallengeDef, Evidence } from '../pedagogia.ts'
import type { Reward, StatId } from '../rpg.ts'
import type { CityContent, Level, Line, Vec } from '../types.ts'
import { correnteza, type CorrentezaDef } from './correnteza.ts'

export type { CorrentezaDef } from './correnteza.ts'

/** Campos comuns a toda atividade declarada. */
export interface AtividadeBase {
  /** ID persistente da atividade (vira storyletId concluído e chave de memória). */
  id: string
  tipo: string
  /** Morador real (`city.npcs`) que conduz a atividade. */
  npcId: string
  /** Rótulo curto em português (painel/caderno). */
  titulo?: string
}

/** Atividade declarada por uma cidade. União aberta: um tipo novo entra aqui e no registro abaixo. */
export type AtividadeDef = CorrentezaDef

/** O que a UI mostra como ação disponível (botão "pegar"/"empurrar"). */
export interface InteracaoAtividade { atividadeId: string; acao: string; rotulo: string; at: Vec }

/** Barra de progresso ao vivo (HUD) durante uma atividade de percurso; null quando oculta. */
export interface BarraAtividade {
  /** Fração 0..1 do percurso principal. */
  progresso: number
  /** Fração 0..1 do marcador secundário (competidor), ou null quando não há. */
  secundario: number | null
  /** Rótulo curto do fim do percurso (ex.: marco ou grade). */
  fim: string
}

/** Progresso de uma atividade para HUD/painel. */
export interface ProgressoAtividade { atividadeId: string; npcId: string; titulo: string; feitos: number; total: number; etapa: string; concluida: boolean; aberta: boolean }

/** Peça móvel que o render desenha (barco, bola, pipa…): só dado, o render escolhe o modelo por `papel`/`cor`. */
export interface PecaAtividade { id: number; pos: Vec; dir: Vec; papel: string; cor?: string; visivel: boolean; movendo: boolean; principal: boolean }

/** Tudo o que o render precisa para desenhar a atividade agora (sem ler o estado interno). */
export interface VisualAtividade {
  atividadeId: string
  tipo: string
  npcId: string
  /** Trilhas do mapa que a atividade usa (para correnteza/efeitos de água). */
  trilhas: Vec[][]
  /** Velocidade de referência da correnteza neste nível (m/s), para animar textura. */
  velocidade: number
  pecas: PecaAtividade[]
  /** Obstáculos (pontos ao longo da trilha de corrida), já em coordenadas do mapa. */
  obstaculos: Vec[]
  /** Mostra seta/gesto apontando a peça principal. */
  marcador: boolean
}

/** Pose do NPC da atividade: posição e para onde olha. */
export interface PoseAtividadeNpc { pos: Vec; olhaPara: Vec | null; andando: boolean; gesto?: 'aponta' | 'acena' }

/** Situação do NPC da atividade para HUD/minimapa/painel/quadro de escolhas. */
export interface StatusNpcAtividade {
  npcId: string
  conhecido: boolean
  visivelNoMapa: boolean
  aberto: boolean
  etapa: string
  /** Etapa principal da atividade concluída (ex.: objeto devolvido). */
  feito: boolean
  /** Disponível para interação no quadro de escolhas. */
  disponivel: boolean
  /** Afinidade efetiva do morador da atividade. */
  afinidade: number
  /** Desafio pedagógico mais relevante para o estado atual do morador. */
  desafioId?: string
  /** Resumo contextual atualizado (substitui `npc.summary` quando presente). */
  resumo?: string
}

/** Marca de mapa vinda de uma atividade. */
export interface MarcaAtividade { at: Vec; nome: string; tipo: 'morador' }

/**
 * Ferramentas que o núcleo (game.ts) empresta à atividade. Assim o executor não importa game.ts em tempo
 * de execução e continua puro: tudo que muda o estado passa por aqui.
 */
export interface HostAtividade {
  g: Game
  flag(f: string): void
  bark(key: string, at: Vec, seconds?: number): void
  conversar(node: string, quem: string, flags?: string[]): boolean
  abrirNo(node: string, quem?: string): void
  abrirConhecimento(npcId: string): void
  recordAssist(assist: Assist, challengeId?: string): void
  recordEvidence(ev: Evidence, meta?: { alvo?: string }): void
  award(r?: Reward): void
  stat(id: StatId, n: number): void
  logOnce(msg: string): void
  walkTo(p: Vec): void
  clock(): number
  desafio(id?: string): ChallengeDef | undefined
  talkRadius: number
}

/** Executor de um tipo de atividade. Todas as funções recebem o host e a definição de dados. */
export interface AtividadeRuntime<D extends AtividadeBase = AtividadeDef> {
  tipo: string
  /** Estado inicial ao abrir a cidade (inclusive vindo de save). */
  iniciar(h: HostAtividade, def: D, memoria: { amiga?: boolean }): void
  /** Passo de exploração antes dos moradores genéricos; true = abriu conversa (encerra o passo). */
  explorar(h: HostAtividade, def: D, dt: number): boolean
  /** Passo de exploração depois dos moradores (reencontros, caminhar até o NPC em foco). */
  depoisDosMoradores(h: HostAtividade, def: D, dt: number): void
  /** Passo da fase própria da atividade (ex.: corrida). */
  passoFase(h: HostAtividade, def: D, dt: number): void
  /** Efeito de escolha declarado pela atividade; true = tratado. */
  efeito(h: HostAtividade, def: D, effect: string, ctx: { focado: boolean; near: string }): boolean
  /** Ação do botão (pegar/empurrar). */
  agarrar(h: HostAtividade, def: D): boolean
  interacao(g: Game, def: D): InteracaoAtividade | null
  /** Posição viva de um NPC conduzido pela atividade. */
  npcPos(g: Game, def: D, id: string): Vec | undefined
  pose(g: Game, def: D, id: string): PoseAtividadeNpc | null
  /** Bloqueia que outros moradores interrompam (ex.: perseguição em curso). */
  ocupado(g: Game, def: D): boolean
  /** Fechar o diálogo com `near` não tira o foco (perseguição ainda em curso). */
  mantemFoco(g: Game, def: D, near: string): boolean
  /** Desafio pedagógico ativo fora do diálogo. */
  desafioAtivo(g: Game, def: D): ChallengeDef | undefined
  /** O jogador precisa correr agora. */
  correndo(g: Game): boolean
  /** Objetivo (seta) com foco no NPC da atividade, ou undefined se não opina. */
  objetivoFoco(g: Game, def: D): Vec | null | undefined
  /** Objetivo guiado sem foco; undefined = não opina (o núcleo segue o enredo genérico). */
  objetivo(g: Game, def: D): Vec | null | undefined
  dicaFoco(g: Game, def: D): string | undefined
  dicaLivre(g: Game, def: D): string | undefined
  dica(g: Game, def: D): string | undefined
  visual(g: Game, def: D): VisualAtividade
  /** Barra de progresso ao vivo para o HUD (null quando a atividade não exibe barra). */
  barra?(g: Game, def: D): BarraAtividade | null
  /** Subtítulo da tela de fim da visita vindo da atividade (undefined = fallback neutro). */
  subtituloFim?(g: Game, def: D): string | undefined
  /** Verdadeiro se o desafio está em curso nesta atividade (evita reiniciar 1ª tentativa ao recarregar). */
  desafioEmCurso?(g: Game, def: D, challengeId: string): boolean
  progresso(g: Game, def: D): ProgressoAtividade
  status(g: Game, def: D): StatusNpcAtividade
  /** Oferece conversa logo no começo (conta como opção simultânea na densidade). */
  ofereceInicio(def: D): boolean
  /** Flags que a atividade grava (o validador aceita condições sobre elas). */
  declaredFlags(def: D): string[]
  /** Nós de diálogo que a atividade abre (precisam existir em todos os níveis). */
  requiredNodes(def: D): string[]
  /** Ações (effects) que a atividade trata. */
  acoes(def: D): string[]
  /** Flags que uma ação (effect) grava, para o validador de alcançabilidade. */
  flagsDaAcao(def: D, acao: string): string[]
  /** Erros de dados (âncoras/trilhas/NPC inexistentes). */
  validate(def: D, city: CityContent, map: MapData): string[]
  panelEntries(g: Game, def: D): ProgressoAtividade[]
  mapMarks(g: Game, def: D): MarcaAtividade[]
  /** Zona do NPC (posição e faixa onde brinca), para rotas guiadas não abrirem conversa no caminho. */
  npcZone(g: Game, def: D): { pos: Vec; band?: [Vec, Vec] } | null
  /** Falas de balão (barks) que a atividade dispara. */
  barksUsados(def: D): string[]
  /** Fases do jogo que são da atividade (o jogador anda livre nelas). */
  fases: readonly string[]
}

const REGISTRO: Record<string, AtividadeRuntime<any>> = { [correnteza.tipo]: correnteza }

export function runtimeDe(def: AtividadeBase): AtividadeRuntime<any> | undefined { return REGISTRO[def.tipo] }

/** Atividades da cidade com executor conhecido. */
export function atividadesDe(city: CityContent): { def: AtividadeDef; rt: AtividadeRuntime<any> }[] {
  return (city.atividades ?? []).flatMap(def => { const rt = runtimeDe(def); return rt ? [{ def, rt }] : [] })
}

/** Atividade que conduz o morador `npcId`, se houver. */
export function atividadeDoNpc(city: CityContent, npcId: string) {
  return atividadesDe(city).find(a => a.def.npcId === npcId)
}

/** O morador é movido por uma atividade (posição/conversas vêm dela, não de `at`/`node`). */
export function npcDeAtividade(city: CityContent, npcId: string): boolean {
  return Boolean(atividadeDoNpc(city, npcId))
}

/** Flags que um `Choice.effect` grava nesta cidade: núcleo (fim/fechar), comércio (doneFlag) ou atividade. */
export function flagsDoEfeito(city: CityContent, effect: string): string[] {
  if (effect === 'fim' || effect === 'fechar') return []
  const out: string[] = []
  for (const c of Object.values(city.comercio ?? {})) if (c.efeito === effect) out.push(c.doneFlag)
  for (const { def, rt } of atividadesDe(city)) out.push(...rt.flagsDaAcao(def, effect))
  return out
}

/** Flags que as atividades da cidade podem gravar fora de escolhas (fluxo físico). */
export function flagsDeAtividades(city: CityContent): string[] {
  return atividadesDe(city).flatMap(({ def, rt }) => rt.declaredFlags(def))
}

/** Nós que as atividades da cidade abrem diretamente. */
export function nosDeAtividades(city: CityContent): string[] {
  return atividadesDe(city).flatMap(({ def, rt }) => rt.requiredNodes(def))
}

/** O id é um morador real da cidade (em `npcs`) ou um ponto (`spots`). Sem exceção para NPC fictício. */
export function npcReal(city: CityContent, id: string): boolean {
  return city.npcs.some(n => n.id === id) || Boolean(city.spots?.some(sp => sp.id === id))
}

/** Fases que pertencem a alguma atividade registrada. */
export const FASES_ATIVIDADE: readonly string[] = [...new Set(Object.values(REGISTRO).flatMap(r => r.fases))]

/** Tuning do nível para a atividade (ajuda tipada). */
export function tuningDe<T>(porNivel: Record<Level, T>, level: Level): T { return porNivel[level] }

export type { Line }
