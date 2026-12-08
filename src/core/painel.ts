// Painel do herói (HUD), sem DOM: tudo aqui é leitura do estado do jogo. Os fios do enredo ficam em caderno.ts.
// Carimbos = capítulos vividos com cada morador; chamados = conversas que estão abertas agora;
// agenda = dias da semana em que um morador conhecido tem algo próprio; barras = progresso real.
// Regra do mapa (vault specs/minimapa.md): morador só aparece depois de conhecido; quem ainda é
// desconhecido só aparece como "?" nos níveis com seta (tuning.marker).
import { capituloAtual, has, npcPos, npcStatusAtividade, objectivePos, progressoAtividade, type Game } from './game.ts'
import { sementeDe } from './comportamento.ts'
import { vocabToLex } from './vocab.ts'
import { xpToNext } from './rpg.ts'
import { ronda } from './ronda.ts'
import { DIAS } from './relogio.ts'
import type { FlagCond, NpcDef, Vec } from './types.ts'

export interface Carimbo {
  id: string
  nome: string
  cor: string
  /** capítulos vividos e capítulos escritos para este morador */
  feitos: number
  total: number
  conhecido: boolean
  /** tem conversa aberta agora */
  aberto: boolean
}

export interface Chamado {
  id: string
  nome: string
  cor: string
  at: Vec
  /** metros até o herói */
  dist: number
  tipo: 'morador' | 'lugar'
  /** morador que o herói ainda não conhece: a interface mostra "?" */
  novo: boolean
}

export interface Marca { at: Vec; cor: string; tipo: 'morador' | 'aberto' | 'novo' | 'estacao' | 'objetivo' | 'destaque'; nome: string }

/** Cor do destaque pedido pelo Guia no minimapa. */
export const COR_DESTAQUE = '#38c8f0'

/** Posição viva de um morador vinda da cena (`view.moradores()`); sem ela, vale a conta do núcleo. */
export type Onde = (id: string) => Vec | undefined

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)

/** Onde o morador está agora (quem faz ronda anda; a cena usa a mesma conta). */
export function posMorador(g: Game, n: NpcDef, onde?: Onde): Vec {
  return onde?.(n.id) ?? (n.ronda ? ronda(n.ronda, g.state.t + sementeDe(n.id) % 97).pos : n.at)
}

const nomeDe = (g: Game, n: NpcDef) => g.city.speakers[n.who] ?? n.id
const conhece = (g: Game, n: NpcDef) => Boolean(n.done && g.state.flags.includes(n.done))

export function carimbos(g: Game): Carimbo[] {
  const s = g.state
  const out: Carimbo[] = []
  // Moradores conduzidos por atividade (core/atividades): o carimbo vem do progresso da atividade.
  for (const p of progressoAtividade(g)) {
    const n = g.city.npcs.find(x => x.id === p.npcId)
    const st = npcStatusAtividade(g, p.npcId)
    out.push({ id: p.npcId, nome: n ? nomeDe(g, n) : p.titulo, cor: n?.color ?? '#e0a020', feitos: p.feitos, total: p.total,
      conhecido: Boolean(st?.conhecido), aberto: p.aberta })
  }
  for (const n of g.city.npcs) {
    if (!n.node || !n.done) continue
    const fins = [n.done, ...(n.capitulos ?? []).map(c => c.done)]
    out.push({ id: n.id, nome: nomeDe(g, n), cor: n.color, feitos: fins.filter(f => s.flags.includes(f)).length, total: fins.length,
      conhecido: conhece(g, n), aberto: Boolean(capituloAtual(s, n)) })
  }
  return out
}

/** Conversas e lugares abertos agora, do mais perto ao mais longe. */
export function chamados(g: Game, max = 3, onde?: Onde): Chamado[] {
  const s = g.state
  const seta = g.city.tuning[s.level].marker
  const out: Chamado[] = []
  for (const n of g.city.npcs) {
    if (!n.node || !capituloAtual(s, n)) continue
    const novo = !conhece(g, n)
    if (novo && !seta) continue
    const at = posMorador(g, n, onde)
    out.push({ id: n.id, nome: nomeDe(g, n), cor: n.color, at, dist: dist(at, s.player), tipo: 'morador', novo })
  }
  for (const sp of g.city.spots ?? []) {
    if ((sp.doneFlag && s.flags.includes(sp.doneFlag)) || !sp.entries.some(e => has(s, e.if))) continue
    out.push({ id: sp.id, nome: sp.label, cor: '#d98a24', at: sp.at, dist: dist(sp.at, s.player), tipo: 'lugar', novo: false })
  }
  return out.sort((a, b) => a.dist - b.dist).slice(0, max)
}

/** O que o mapa desenha além do chão: moradores conhecidos, quem tem conversa aberta, lugares, estação, objetivo
 *  e o destaque do Guia (quando ativo, a marca de objetivo no mesmo ponto não se repete). */
export function marcasDoMapa(g: Game, onde?: Onde): Marca[] {
  const s = g.state
  const seta = g.city.tuning[s.level].marker
  const out: Marca[] = []
  for (const st of g.map.stations ?? []) out.push({ at: st.at, cor: '#2b2420', tipo: 'estacao', nome: st.label })
  for (const n of g.city.npcs) {
    const st = npcStatusAtividade(g, n.id)
    if (st?.visivelNoMapa) out.push({ at: npcPos(g, n.id), cor: n.color, tipo: 'morador', nome: nomeDe(g, n) })
  }
  for (const n of g.city.npcs) {
    if (!n.node) continue
    const aberto = Boolean(capituloAtual(s, n))
    const sabe = conhece(g, n) || s.hero.skills.includes('orientacao')
    if (!sabe && !(aberto && seta)) continue
    out.push({ at: posMorador(g, n, onde), cor: n.color, tipo: sabe ? (aberto ? 'aberto' : 'morador') : 'novo', nome: nomeDe(g, n) })
  }
  const op = objectivePos(g)
  const destaque = s.guideHighlight?.at
  // O destaque foi pedido pelo jogador ao Guia: aparece em todo nível (não depende da seta de A1).
  if (destaque) out.push({ at: { ...destaque }, cor: COR_DESTAQUE, tipo: 'destaque', nome: s.guideHighlight!.label })
  if (op && seta && !(destaque && op.x === destaque.x && op.z === destaque.z)) out.push({ at: op, cor: '#ffcc33', tipo: 'objetivo', nome: '' })
  return out
}

const diasDe = (c?: FlagCond): string[] =>
  (typeof c === 'string' ? [c] : c ?? []).filter(f => f.startsWith('dia:')).map(f => f.slice(4))

/** Dias da semana em que um morador já conhecido tem fala ou resposta própria (ex.: Stammtisch de quinta). */
export function agendaSemana(g: Game): { dia: string; quem: { nome: string; cor: string }[] }[] {
  const dialogo = g.city.dialog[g.state.level]
  const porDia = new Map<string, { nome: string; cor: string }[]>()
  for (const n of g.city.npcs) {
    if (!n.node || !conhece(g, n)) continue
    const dias = new Set<string>()
    for (const id of [n.node, ...(n.capitulos ?? []).map(c => c.node)]) {
      const no = dialogo[id]
      if (!no) continue
      for (const l of no.lines) diasDe(l.if).forEach(d => dias.add(d))
      for (const c of no.choices) diasDe(c.if).forEach(d => dias.add(d))
    }
    for (const d of dias) porDia.set(d, [...(porDia.get(d) ?? []), { nome: nomeDe(g, n), cor: n.color }])
  }
  return DIAS.filter(d => porDia.has(d)).map(d => ({ dia: d, quem: porDia.get(d)! }))
}

export interface Barras {
  /** fração do XP até o próximo nível */
  xp: number
  carimbos: { feitos: number; total: number }
  /** palavras da cidade: ouvidas e ditas pelo jogador */
  palavras: { ouvidas: number; ditas: number; total: number }
}

export function barras(g: Game): Barras {
  const h = g.state.hero
  const cs = carimbos(g)
  const lex = vocabToLex(g.state.vocab, g.city.lang)
  let ouvidas = 0, ditas = 0
  for (const w of g.city.lexicon) {
    const e = lex[w.de] ?? g.state.lex[w.de]
    if (e?.heard || e?.understood || e?.said) ouvidas++
    if (e?.said) ditas++
  }
  return {
    xp: Math.max(0, Math.min(1, h.xp / xpToNext(h.level))),
    carimbos: { feitos: cs.reduce((a, c) => a + c.feitos, 0), total: cs.reduce((a, c) => a + c.total, 0) },
    palavras: { ouvidas, ditas, total: g.city.lexicon.length },
  }
}

/** Ângulo (rad, horário, 0 = para cima na tela) de `de` até `para`, com a câmera olhando para `frente`. */
export function rumoNaTela(de: Vec, para: Vec, frente: Vec): number {
  const dx = para.x - de.x, dz = para.z - de.z
  const x = -dx * frente.z + dz * frente.x, y = dx * frente.x + dz * frente.z
  return Math.atan2(x, y)
}

/** Dia da semana, período e feira para o relógio do painel (mesmas regras de `relogio.ts`). */
export function relogioPainel(ms: number): { dia: (typeof DIAS)[number]; hora: string; noite: boolean; feira: boolean } {
  const d = new Date(ms)
  const h = d.getHours(), dia = DIAS[d.getDay()]
  return { dia, hora: `${String(h).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, noite: h < 5 || h >= 18, feira: dia !== 'dom' && h >= 7 && h < 14 }
}
