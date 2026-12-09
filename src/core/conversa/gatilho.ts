// Quando o jogo abre a conversa livre com um morador (sem DOM).
// - Morador de nó único (Kyoto: haruto_oi, tanaka_oi): a conversa livre ocupa o lugar da cena roteirizada.
// - Morador com capítulos de história (Freiburg: Frau Hug, Nico, Frau Sommer) ou atividade própria (Lena):
//   a história/atividade vem primeiro. A conversa livre só abre quando não há capítulo pendente na rua ou quando
//   a atividade já concluiu e não está em andamento — nunca engole a cena da missão.
// - Morador com `cenaPrimeiro` (incluindo ficha derivada, ficha-derivada.ts): a cena roteirizada vem SEMPRE primeiro.
//   Sem cena para abrir agora, a conversa livre entra pelo contrato das cenas: convite ao chegar perto, abre
//   direto se o jogador ia até ele, e quem só passa a caminho de outro lugar não é parado.
import { atividadeEmAndamento, capituloAtual, has, npcPos, npcStatusAtividade, TALK_RADIUS, type Game } from '../game.ts'
import { dist } from '../map.ts'
import { diaDe } from '../relogio.ts'
import { resolveNpcNode } from '../storylets.ts'

/** A cena sem fim (sem `done`) já foi respondida hoje? Mesma chave de `attemptedNodes` do núcleo (dia real). */
function respondidaHoje(g: Game, node: string): boolean {
  const s = g.state
  return s.attemptedNodes.includes(`${s.level}:${node}@${diaDe(s.clockBase + Math.round(s.t * 1000))}`)
}

/**
 * A cena roteirizada que abriu com este morador pode virar conversa livre?
 * Ficha autoral de nó único (sem `cenaPrimeiro`): sim (a conversa fecha a cena, cena.ts).
 * Ficha com `cenaPrimeiro` (autoral marcada assim ou derivada): só a cena que nunca termina (sem `done`,
 * ex.: a feirante) e só depois de respondida hoje; no dia seguinte a cena volta primeiro.
 * Para `cenaPrimeiro`, perguntar só na ABERTURA da cena: depois da primeira resposta ela já conta como respondida hoje.
 */
export function substituiCena(g: Game, npc: string, cenaPrimeiro = false): boolean {
  const n = g.city.npcs.find(x => x.id === npc)
  if (n?.atividade) return false
  const s = g.state
  // Conversa sem missão (base de conhecimento, sem nó de cena): com `cenaPrimeiro` a conversa livre já a contém
  // ("perguntar sobre a cidade"), tenha o morador capítulos ou não. Cena de verdade nunca passa por aqui.
  if (cenaPrimeiro && s.phase === 'dialogo' && s.talking === npc && !s.node) return true
  if (n?.capitulos?.length) return false
  if (!cenaPrimeiro) return true
  return Boolean(n?.node && !n.done && s.node === n.node && respondidaHoje(g, n.node))
}

/**
 * Morador com `cenaPrimeiro` (ou ficha derivada), perto e sem cena para abrir agora: conversa livre.
 * `abrir` = o jogador ia até ele (ou o modo convite está desligado); senão a interface só convida.
 */
export function conversaLivreDerivada(g: Game, cenaPrimeiro: (npc: string) => boolean): { npc: string; abrir: boolean } | null {
  const s = g.state
  if (s.phase !== 'explorar' || s.interior || (s.convite && !s.convite.livre)) return null
  const destino = s.route.at(-1) ?? s.target
  for (const n of g.city.npcs) {
    if (!cenaPrimeiro(n.id) || n.atividade || s.closedNear === n.id || !has(s, n.if)) continue
    if (s.activeNpcFocus && s.activeNpcFocus !== n.id) continue
    const onde = npcPos(g, n.id)
    if (dist(s.player, onde) >= TALK_RADIUS || resolveNpcNode(s, g.city, n.id)) continue
    const indo = Boolean(destino) && dist(destino!, onde) < TALK_RADIUS
    if (destino && !indo) return null
    return { npc: n.id, abrir: !s.modoConvite || indo }
  }
  return null
}

/** Morador com ficha, perto e sem capítulo/atividade pendente na rua: abre a conversa livre (null = nenhum). */
export function moradorParaConversaLivre(g: Game, temFicha: (npc: string) => boolean): string | null {
  const s = g.state
  if (s.phase !== 'explorar' || s.interior || s.convite) return null
  for (const n of g.city.npcs) {
    if (!temFicha(n.id) || s.closedNear === n.id || !has(s, n.if)) continue
    if (n.atividade) {
      if (dist(s.player, npcPos(g, n.id)) >= TALK_RADIUS) continue
      if (npcStatusAtividade(g, n.id)?.etapa === 'concluida' && !atividadeEmAndamento(g, n.id)) return n.id
      continue
    }
    if (!n.capitulos?.length) continue
    if (dist(s.player, npcPos(g, n.id)) >= TALK_RADIUS) continue
    const cap = capituloAtual(s, n)
    // Mesma regra do exploreStep: capítulo seguinte de quem mora num interior acontece lá dentro, não na rua.
    const moraDentro = g.map.interiors?.some(i => i.npcs.some(x => x.id === n.id))
    if (!cap || (cap.node !== n.node && moraDentro)) return n.id
  }
  return null
}
