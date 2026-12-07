// Quando o jogo abre a conversa livre com um morador (sem DOM).
// - Morador de nó único (Kyoto: haruto_oi, tanaka_oi): a conversa livre ocupa o lugar da cena roteirizada.
// - Morador com capítulos de história (Freiburg: Frau Hug, Nico, Frau Sommer): a história vem primeiro.
//   A conversa livre só abre quando não há capítulo pendente para ele na rua (o ritual de hoje já foi,
//   ou o próximo capítulo espera uma condição) — nunca engole a cena da missão.
import { capituloAtual, has, npcPos, TALK_RADIUS, type Game } from '../game.ts'
import { dist } from '../map.ts'

/** A cena roteirizada que abriu com este morador pode virar conversa livre? */
export function substituiCena(g: Game, npc: string): boolean {
  const n = g.city.npcs.find(x => x.id === npc)
  return !n?.capitulos?.length
}

/** Morador com ficha, perto e sem capítulo pendente na rua: abre a conversa livre (null = nenhum). */
export function moradorParaConversaLivre(g: Game, temFicha: (npc: string) => boolean): string | null {
  const s = g.state
  if (s.phase !== 'explorar' || s.interior || s.convite) return null
  for (const n of g.city.npcs) {
    if (!n.capitulos?.length || !temFicha(n.id) || s.closedNear === n.id || !has(s, n.if)) continue
    if (dist(s.player, npcPos(g, n.id)) >= TALK_RADIUS) continue
    const cap = capituloAtual(s, n)
    // Mesma regra do exploreStep: capítulo seguinte de quem mora num interior acontece lá dentro, não na rua.
    const moraDentro = g.map.interiors?.some(i => i.npcs.some(x => x.id === n.id))
    if (!cap || (cap.node !== n.node && moraDentro)) return n.id
  }
  return null
}
