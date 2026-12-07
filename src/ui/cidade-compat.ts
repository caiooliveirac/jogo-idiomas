// Camada de compatibilidade transitória da UI com o pacote de cidade (issue #622, missão #613).
//
// POR QUE ESTE ARQUIVO EXISTE: as partes t1 (#619, núcleo) e t2 (#620, pacotes) rodam em paralelo e
// ainda não aterrissaram nesta branch. O contrato delas (CityContent.subtituloInicio / nomeIdioma /
// preservarEmNovaVisita, ChallengeDef.aguardando, Lena em freiburg.npcs, workClock, interacaoAtividade,
// progressoAtividade, resumoFim, atividadeEmAndamento, npcStatusAtividade, faseExploravel) é consumido
// aqui PRIMEIRO do pacote declarativo; só na ausência dele caímos no estado atual do núcleo.
//
// REGRA: nenhum outro arquivo de src/ui/ nem src/main.ts conhece nomes de cidade, NPC, atividade ou
// âncora. Todo literal específico (Lena, regata, Kaufhaus, grade, Théo…) mora SÓ aqui.
// QUANDO t1/t2 ENTRAREM: religar cada export deste arquivo ao hook equivalente do núcleo/pacote e
// apagar os fallbacks (t5, #623). As assinaturas abaixo já são as do contrato para a troca ser mecânica.
import type { Game } from '../core/game.ts'
import { pathLength } from '../core/map.ts'
import type { CityContent } from '../core/types.ts'
import { hasCityProgressData, type ChallengeDef, type SavedState } from '../core/pedagogia.ts'

/** Metadados que t2 (#620) declara no pacote; lidos estruturalmente para funcionar antes e depois. */
interface PacoteEstendido extends CityContent {
  subtituloInicio?: string
  nomeIdioma?: string
  preservarEmNovaVisita?: { desafios?: string[]; flags?: string[]; nos?: string[] }
}

/** Desafio com espera declarativa (t1): a missão só começa quando a flag existir. */
interface DesafioEstendido extends ChallengeDef {
  aguardando?: { flag: string; texto: string }
}

/** Status de um participante de atividade, mesma forma de NpcChoiceStatus (pedagogia-bridge). */
export interface StatusAtividade {
  npcId: string
  name: string
  role?: string
  summary?: string
  challengeId?: string
  affinity: number
  priceDelta: number
  done: boolean
  available: boolean
  focused: boolean
}

/** Relógio de trabalho dos interiores (t1 renomeia state.hugWork → state.workClock). */
export function workClock(g: Game): number {
  const s = g.state as Game['state'] & { workClock?: number }
  return s.workClock ?? s.hugWork
}

/** Fases em que o herói se move livremente (explorar + atividade de correnteza). */
export function faseExploravel(phase: string): boolean {
  return phase === 'explorar' || phase === 'regata'
}

/** Rótulo do botão de ação quando há algo da atividade para pegar/empurrar. */
export function interacaoAtividade(g: Game): { rotulo: string } | null {
  const s = g.state
  if (s.phase === 'regata') return { rotulo: 'Empurrar o barco' }
  if (g.city.lostItem) return { rotulo: 'Pegar este barco' }
  return null
}

export interface ProgressoAtividade {
  /** Fração 0..1 do percurso principal. */
  progresso: number
  /** Fração 0..1 do marcador secundário (competidor), ou null quando não há. */
  secundario: number | null
  /** Rótulo do fim do percurso. */
  fim: string
}

/** Progresso da atividade de correnteza para a barra do HUD; null quando não há atividade visível. */
export function progressoAtividade(g: Game): ProgressoAtividade | null {
  const s = g.state
  const real = s.phase === 'regata'
    ? s.race?.mine
    : s.boat === 'fugindo' && s.flags.includes('ajudando') ? s.boats.find(b => !b.decoy) : undefined
  if (!real) return null
  const path = s.phase === 'regata' ? g.racePath : g.path
  const L = pathLength(path)
  return {
    progresso: real.s / L,
    secundario: s.phase === 'regata' && s.race ? s.race.hers.s / L : null,
    fim: s.phase === 'regata' ? 'Kaufhaus' : 'grade',
  }
}

/** Subtítulo da tela de fim de visita: resultado da atividade ou convite a continuar. */
export function resumoFim(g: Game): string {
  const s = g.state
  if (s.flags.includes('venceu')) return 'Você ganhou a corrida de barquinhos!'
  if (s.flags.includes('perdeu')) return 'A Lena chegou antes — mas você ganhou um barquinho de madeira!'
  return 'A praça ainda tem histórias abertas.'
}

/** O morador participa de uma atividade em andamento (barco fugindo/pego)? */
export function atividadeEmAndamento(g: Game, npcId: string): boolean {
  const s = g.state
  return Boolean(g.city.lostItem && npcId === 'lena' && (s.boat === 'fugindo' || s.boat === 'pego'))
}

/** Participantes de atividade que ainda não estão em city.npcs (t2 declara Lena como NPC real). */
function participantes(g: Game): { id: string; rotuloY: number; status: StatusAtividade }[] {
  if (!g.city.lostItem) return []
  const s = g.state
  const chs = g.city.challenges ?? []
  const feito = (c: ChallengeDef) => c.contexto.fimFlags?.some(f => s.flags.includes(f)) ?? false
  const done = s.flags.includes('devolvido') || s.completedStorylets.includes('lena-barco')
  const ch = done && s.flags.includes('reencontro')
    ? chs.find(c => c.id === 'corrida-baechle' && !feito(c)) ?? chs.find(c => c.contexto.npc === 'lena')
    : chs.find(c => c.contexto.npc === 'lena')
  const aff = s.npcMemory.lena?.affinity ?? (done || s.flags.includes('amiga') ? 1 : 0)
  return [{
    id: 'lena',
    rotuloY: 1.6,
    status: {
      npcId: 'lena',
      name: g.city.speakers.lena ?? 'Lena',
      role: 'Criança no Bächle',
      summary: done ? 'Barquinho devolvido · corrida livre após a padaria' : 'Barquinho no Bächle perto da Fischbrunnen',
      challengeId: ch?.id,
      affinity: aff,
      priceDelta: s.npcMemory.lena?.priceDelta ?? 0,
      done,
      available: true,
      focused: s.activeNpcFocus === 'lena',
    },
  }]
}

/** Status completos dos participantes de atividade ausentes de city.npcs (para o quadro de missões). */
export function npcsAtividade(g: Game): StatusAtividade[] {
  return participantes(g).map(p => p.status)
}

/** Posição/altura do rótulo dos participantes de atividade ausentes de city.npcs (para o HUD). */
export function participantesAtividade(g: Game): { id: string; rotuloY: number }[] {
  return participantes(g).map(p => ({ id: p.id, rotuloY: p.rotuloY }))
}

/** Enriquecimento de status para um NPC do pacote que participa de atividade. */
export function npcStatusAtividade(g: Game, npcId: string): Partial<StatusAtividade> | null {
  return participantes(g).find(p => p.id === npcId)?.status ?? null
}

/** O desafio está ligado a um evento de atividade em andamento (assist de retomada)? */
export function desafioEventoAtividade(g: Game, ch: ChallengeDef): boolean {
  const s = g.state
  return (s.boat === 'pego' || s.boat === 'fugindo') && ch.contexto.evento === 'barco_pego'
}

// Subtítulos de primeira visita por idioma enquanto t2 não declara subtituloInicio em cada pacote.
const SUBTITULOS_COMPAT: Record<string, string> = {
  de: 'Uma praça viva com vários moradores disponíveis ao mesmo tempo.',
  fr: 'Uma praça viva com vários moradores disponíveis em francês.',
  ja: 'Uma manhã na rua do templo, em japonês.',
  arz: 'Uma manhã no Cairo, em árabe egípcio.',
  zh: 'Uma manhã perto da Torre do Tambor, em mandarim.',
}

/** Subtítulo da tela inicial: identidade do pacote, com fallback transitório por idioma. */
export function subtituloDaCidade(city: CityContent): string | undefined {
  return (city as PacoteEstendido).subtituloInicio ?? SUBTITULOS_COMPAT[city.lang]
}

/** O que sobrevive à nova visita: desafios, prefixos de flags e prefixos de nós (t2 declara no pacote). */
export function preservarEmNovaVisita(content: CityContent | undefined): { desafios: string[]; flags: string[]; nos: string[] } {
  // t2 (#620): o pacote de cidade declara a memória da nova visita; o fallback abaixo só vale sem declaração.
  const doPacote = content?.pacote?.preservarEmNovaVisita
  if (doPacote) return { desafios: doPacote.desafios ?? [], flags: doPacote.flags ?? [], nos: doPacote.nos ?? [] }
  const decl = (content as PacoteEstendido | undefined)?.preservarEmNovaVisita
  if (decl) return { desafios: decl.desafios ?? [], flags: decl.flags ?? [], nos: decl.nos ?? [] }
  // Fallback transitório: memória única do Théo (#48) enquanto o pacote não a declara.
  return { desafios: ['strasbourg-theo-bis', 'strasbourg-theo-musica'], flags: ['theo'], nos: ['theo_'] }
}

/** Espera declarativa do desafio: flag exigida + texto curto; null quando pode começar já. */
export function aguardandoDesafio(ch: ChallengeDef): { flag: string; texto: string } | null {
  const decl = (ch as DesafioEstendido).aguardando
  if (decl) return decl
  if (ch.id === 'corrida-baechle') {
    return { flag: 'reencontro', texto: 'A corrida acontece no reencontro, depois do barco e da padaria. Passeie para longe da fonte e volte quando a Lena chamar.' }
  }
  return null
}

/** A cidade lembra das escolhas do jogador? (memória genérica para a tela inicial) */
export function memoriaCidade(city: CityContent, saved: SavedState): boolean {
  const key = city.id.trim().toLowerCase()
  const w = saved.world?.[key]
  if (w && (w.flags.length > 0 || w.completedStorylets.length > 0 || Object.keys(w.npcMemory).length > 0)) return true
  const p = saved.progresso[key]
  if (p && hasCityProgressData(p)) return true
  // Save legado v2: a amizade da Lena era um booleano global, sem progresso por cidade.
  if (saved.lenaAmiga && (city as PacoteEstendido).lostItem) return true
  return false
}
