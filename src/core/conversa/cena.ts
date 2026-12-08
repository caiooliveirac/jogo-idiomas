// Enredo como contrato (sem DOM): a conversa livre fecha a cena que ela substitui. A cena roteirizada do morador
// vira uma sequência de passos; em cada um, a frase do jogador que é uma resposta certa daquele passo (ou a
// intenção que o morador reconheceu, quando o passo só tem uma resposta certa) faz o passo ACONTECER pelo próprio
// jogo: as mesmas flags, prêmios, carimbo e `done` da versão roteirizada, uma vez só.
// O modelo escreve a conversa; o jogo decide a consequência.
import { capituloAtual, choose, encerrarConversa, has, openDialogNode, type Game } from '../game.ts'
import type { Choice } from '../types.ts'
import { contemFrase } from './adaptacao.ts'

export interface CenaPendente {
  /** Passo atual (nó do diálogo). */
  node: string
  /** Respostas certas deste passo, visíveis para este jogador. */
  certas: Choice[]
  /** Objetivos (`can`) que o passo declara. */
  objetivos: string[]
}

/** Passo pendente da cena que o morador ainda não viveu com o jogador (null = nada pendente). */
export function cenaPendente(g: Game, npcId: string): CenaPendente | null {
  const s = g.state
  const npc = g.city.npcs.find(n => n.id === npcId)
  const cap = npc ? capituloAtual(s, npc) : null
  if (!cap) { if (s.cenaLivre) delete s.cenaLivre[npcId]; return null }
  const cenas = g.city.dialog[s.level] ?? {}
  // Continua do passo em que a conversa parou; se ele sumiu (nível trocado), volta ao começo da cena.
  const id = s.cenaLivre?.[npcId] && cenas[s.cenaLivre[npcId]] ? s.cenaLivre[npcId] : cap.node
  const node = cenas[id]
  if (!node) return null
  const certas = node.choices.filter(c => c.ok && !c.info && has(s, c.if))
  return certas.length ? { node: id, certas, objetivos: (node.curriculo ?? []).filter(x => x.includes('.can.')) } : null
}

/**
 * A frase do jogador na conversa livre faz o passo pendente acontecer? Frase = resposta certa do passo (ou uma
 * variante autoral dela) dita inteira; ou intenção reconhecida pelo morador (`objetivosResolvidos`) quando o
 * passo tem uma só resposta certa e declara o objetivo. Sem casar, nada muda no jogo.
 * `terminou` = a cena acabou neste passo (não havia `next`).
 */
export function fecharCenaPelaConversa(g: Game, npcId: string, o: { texto: string; entrada: 'escrita' | 'fala'; objetivosResolvidos?: readonly string[] }): { node: string; choice: Choice; porIntencao: boolean; terminou: boolean } | null {
  const s = g.state
  if (s.phase !== 'explorar') return null
  const p = cenaPendente(g, npcId)
  if (!p) return null
  const lang = g.city.lang
  let choice = p.certas.find(c => [c.de, ...(c.producoes ?? [])].some(t => contemFrase(lang, o.texto, t))) ?? null
  let porIntencao = false
  if (!choice && p.certas.length === 1 && o.objetivosResolvidos?.some(id => p.objetivos.includes(id))) { choice = p.certas[0]; porIntencao = true }
  if (!choice) return null
  const cenasAntes = s.cenas?.length ?? 0
  if (!openDialogNode(g, p.node, npcId)) return null
  // Por intenção, o passo conclui como resposta escolhida (sem crédito de produção da frase-modelo).
  choose(g, choice, porIntencao ? undefined : o.texto, o.entrada)
  const seguiu = g.state.phase === 'dialogo' && Boolean(choice.next) && g.state.node !== p.node
  const proximo = seguiu ? g.state.node : null
  if (g.state.phase === 'dialogo') encerrarConversa(g)
  s.bubble = null
  if (proximo) (s.cenaLivre ??= {})[npcId] = proximo
  else if (s.cenaLivre) delete s.cenaLivre[npcId]
  // A evidência desta frase já entrou pelo turno da conversa: a cena não a conta de novo.
  if (s.cenas) s.cenas.length = Math.min(s.cenas.length, cenasAntes)
  return { node: p.node, choice, porIntencao, terminou: !proximo }
}
