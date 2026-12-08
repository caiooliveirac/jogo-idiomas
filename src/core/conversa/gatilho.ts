// Quando o jogo abre a conversa livre com um morador (sem DOM).
// - Morador de nó único (Kyoto: haruto_oi, tanaka_oi): a conversa livre ocupa o lugar da cena roteirizada.
// - Morador com capítulos de história (Freiburg: Frau Hug, Nico, Frau Sommer) ou atividade própria (Lena):
//   a história/atividade vem primeiro. A conversa livre só abre quando não há capítulo pendente na rua ou quando
//   a atividade já concluiu e não está em andamento — nunca engole a cena da missão.
import { atividadeEmAndamento, capituloAtual, has, npcPos, npcStatusAtividade, TALK_RADIUS, type Game } from '../game.ts'
import { dist } from '../map.ts'

/** A cena roteirizada que abriu com este morador pode virar conversa livre? */
export function substituiCena(g: Game, npc: string): boolean {
  const n = g.city.npcs.find(x => x.id === npc)
  return !n?.capitulos?.length && !n?.atividade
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
