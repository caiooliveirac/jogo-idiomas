// Quando o jogo abre a conversa livre com um morador (sem DOM).
// - Morador de nó único (Kyoto: haruto_oi, tanaka_oi): a conversa livre ocupa o lugar da cena roteirizada.
// - Morador com capítulos de história (Freiburg: Frau Hug, Nico, Frau Sommer) ou atividade própria (Lena):
//   a história/atividade vem primeiro. A conversa livre só abre quando não há capítulo pendente na rua ou quando
//   a atividade já concluiu e não está em andamento — nunca engole a cena da missão.
// - Morador com `cenaPrimeiro` (incluindo ficha derivada, ficha-derivada.ts): a cena roteirizada vem SEMPRE primeiro.
//   Sem cena para abrir agora, a conversa livre entra pelo contrato das cenas: convite ao chegar perto, abre
//   direto se o jogador ia até ele, e quem só passa a caminho de outro lugar não é parado.
import { atividadeEmAndamento, capituloAtual, encerrarConversa, has, npcPos, npcStatusAtividade, openDialogNode, TALK_RADIUS, type Game } from '../game.ts'
import { dist } from '../map.ts'
import { diaDe } from '../relogio.ts'
import { resolveNpcNode } from '../storylets.ts'
import type { CityContent } from '../types.ts'
import type { PautaAula } from './tipos.ts'

function noAlcancavelNaPauta(dialog: CityContent['dialog'] | undefined, inicio: string | undefined, alvo: string): boolean {
  if (!dialog || !inicio) return false
  for (const nivel of Object.values(dialog)) {
    if (!nivel?.[inicio]) continue
    const vistos = new Set<string>()
    const fila = [inicio]
    while (fila.length) {
      const id = fila.shift()!
      if (id === alvo) return true
      if (vistos.has(id) || !nivel[id]) continue
      vistos.add(id)
      for (const ch of nivel[id].choices) if (ch.next && !vistos.has(ch.next)) fila.push(ch.next)
    }
  }
  return false
}

/** Pauta de cena-aula associada a este morador e nó da cena (null = cena sem pauta). */
export function pautaParaCena(
  city: Pick<CityContent, 'pautas'> & { dialog?: CityContent['dialog'] },
  npc: string,
  node: string | null | undefined,
): PautaAula | null {
  if (!node || !city.pautas?.length) return null
  return city.pautas.find(p => {
    if (p.npc !== npc) return false
    if (p.node === node || p.noInicial === node || Boolean(p.beats?.includes(node))) return true
    return !p.beats?.length && noAlcancavelNaPauta(city.dialog, p.node ?? p.noInicial, node)
  }) ?? null
}

/** A pauta de cena-aula já foi concluída para este jogador? */
export function pautaConcluida(g: Game, pauta: PautaAula): boolean {
  const s = g.state
  if (pauta.concluidaQuando) return has(s, pauta.concluidaQuando)
  if (pauta.done) return has(s, pauta.done)
  const npcDef = g.city.npcs.find(n => n.id === pauta.npc)
  const noInicio = pauta.node ?? pauta.noInicial
  if (npcDef && noInicio) {
    if (npcDef.node === noInicio && npcDef.done) return has(s, npcDef.done)
    const cap = npcDef.capitulos?.find(c => c.node === noInicio)
    if (cap?.done) return has(s, cap.done)
  }
  return false
}

/** Pauta de cena-aula ativa (ainda não concluída) para este morador e nó. */
export function pautaAtivaParaCena(g: Game, npc: string, node: string | null | undefined): PautaAula | null {
  const p = pautaParaCena(g.city, npc, node)
  if (!p) return null
  return pautaConcluida(g, p) ? null : p
}

/** Marca fallback temporário para a árvore roteirizada neste beat (e na pauta correspondente, enquanto durar o diálogo). */
export function forcarArvoreSeguranca(g: Game, npc: string, beat: string, motivo?: string): void {
  const pauta = pautaParaCena(g.city, npc, beat)
  ;(g.state.arvoreSeguranca ??= {})[npc] = {
    beat,
    ...(pauta ? { pautaId: pauta.id } : {}),
    ...(motivo ? { motivo } : {}),
  }
}

/** Remove a trava temporária de árvore de segurança para este morador. */
export function limparArvoreSeguranca(g: Game, npc: string): void {
  if (g.state.arvoreSeguranca) delete g.state.arvoreSeguranca[npc]
}

/** A rede de segurança forçou a árvore roteirizada para este morador/beat? */
export function arvoreSegurancaAtiva(g: Game, npc: string, beat?: string | null): boolean {
  const reg = g.state.arvoreSeguranca?.[npc]
  if (!reg) return false
  if (!beat) return true
  if (reg.beat === beat) return true
  if (reg.pautaId) {
    const p = pautaParaCena(g.city, npc, beat)
    if (p && p.id === reg.pautaId) return true
  }
  return false
}

/**
 * Rede de segurança da cena-aula: marca o fallback temporário para `beatAtual` e abre o nó na árvore
 * roteirizada para a cena continuar exatamente como hoje, sem travamento.
 */
export function voltarParaArvoreDeAula(g: Game, npc: string, beatAtual: string, motivo?: string): boolean {
  if (!beatAtual) return false
  if (g.state.phase === 'dialogo') encerrarConversa(g)
  forcarArvoreSeguranca(g, npc, beatAtual, motivo)
  return openDialogNode(g, beatAtual, npc)
}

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
  // Cena-aula (T-20 / #846): morador com ficha autoral (sem `cenaPrimeiro`) em nó com pauta ativa abre como cena-aula, mesmo com
  // capítulos — exceto quando a rede de segurança forçou a árvore roteirizada para este beat.
  if (!cenaPrimeiro && s.phase === 'dialogo' && (!s.talking || s.talking === npc) && s.node) {
    const pauta = pautaAtivaParaCena(g, npc, s.node)
    if (pauta) return !arvoreSegurancaAtiva(g, npc, s.node)
  }
  if (n?.capitulos?.length) return false
  if (!cenaPrimeiro) return true
  return Boolean(n?.node && !n.done && s.node === n.node && respondidaHoje(g, n.node))
}

/** Resultado do gatilho de conversa livre: `abrir` = jogador ia até o morador ou modo convite desligado. */
export interface GatilhoConversaLivre {
  npc: string
  abrir: boolean
}

function intencaoDeFalar(g: Game, n: Game['city']['npcs'][number], onde: { x: number; z: number }): { passando: boolean; indo: boolean } {
  const s = g.state
  const destino = s.route.at(-1) ?? s.target
  const anda = s.activeNpcFocus !== n.id && Boolean(n.ronda) && !s.interior
  const raio = anda ? 1.6 : TALK_RADIUS
  const indo = (Boolean(destino) && dist(destino!, onde) < raio) || (!destino && s.activeNpcFocus === n.id)
  return { passando: Boolean(destino) && !indo, indo }
}

/**
 * Morador com `cenaPrimeiro` (ou ficha derivada), perto e sem cena para abrir agora: conversa livre.
 * `abrir` = o jogador ia até ele (ou o modo convite está desligado); senão a interface só convida.
 */
export function conversaLivreDerivada(g: Game, cenaPrimeiro: (npc: string) => boolean): GatilhoConversaLivre | null {
  const s = g.state
  if (s.phase !== 'explorar' || s.interior || (s.convite && !s.convite.livre)) return null
  for (const n of g.city.npcs) {
    if (!cenaPrimeiro(n.id) || n.atividade || s.closedNear === n.id || !has(s, n.if)) continue
    if (s.activeNpcFocus && s.activeNpcFocus !== n.id) continue
    const onde = npcPos(g, n.id)
    if (dist(s.player, onde) >= TALK_RADIUS || resolveNpcNode(s, g.city, n.id)) continue
    const { passando, indo } = intencaoDeFalar(g, n, onde)
    if (passando) continue
    return { npc: n.id, abrir: !s.modoConvite || indo }
  }
  return null
}

/**
 * Morador de ficha autoral perto, sem capítulo pendente na rua (ou com a atividade própria já concluída e fora
 * de andamento): conversa livre. Aplica o mesmo contrato de convite de `conversaLivreDerivada`: quem só passa
 * a caminho de outro lugar não é parado; com `modoConvite` ativo, só abre direto se o jogador ia até ele.
 */
export function conversaLivreAutoral(g: Game, temFicha: (npc: string) => boolean): GatilhoConversaLivre | null {
  const s = g.state
  if (s.phase !== 'explorar' || s.interior || (s.convite && !s.convite.livre)) return null
  for (const n of g.city.npcs) {
    if (!temFicha(n.id) || s.closedNear === n.id || !has(s, n.if)) continue
    if (!n.atividade && !n.capitulos?.length) continue
    if (s.activeNpcFocus && s.activeNpcFocus !== n.id) continue
    const onde = npcPos(g, n.id)
    if (dist(s.player, onde) >= TALK_RADIUS) continue
    if (n.atividade) {
      // Atividade própria (Lena): a conversa livre só depois de concluída e fora de andamento.
      if (npcStatusAtividade(g, n.id)?.etapa !== 'concluida' || atividadeEmAndamento(g, n.id)) continue
    } else {
      const cap = capituloAtual(s, n)
      // Mesma regra do exploreStep: capítulo seguinte de quem mora num interior acontece lá dentro, não na rua.
      const moraDentro = g.map.interiors?.some(i => i.npcs.some(x => x.id === n.id))
      if (cap && !(cap.node !== n.node && moraDentro)) continue
    }
    const { passando, indo } = intencaoDeFalar(g, n, onde)
    if (passando) continue
    return { npc: n.id, abrir: !s.modoConvite || indo }
  }
  return null
}

/**
 * Morador com ficha autoral, perto e sem capítulo pendente na rua que deve abrir a conversa livre agora
 * (null = nenhum). Quando `!modoConvite` (robô/testes legados) devolve o id do morador; com `modoConvite`
 * ativo, chegar perto sem ir até ele apenas emite `g.state.convite` (`livre: true`) e devolve null.
 */
export function moradorParaConversaLivre(g: Game, temFicha: (npc: string) => boolean): string | null {
  const res = conversaLivreAutoral(g, temFicha)
  if (!res) return null
  if (!res.abrir) {
    g.state.convite ??= { quem: res.npc, node: '', flags: [], livre: true }
    return null
  }
  return res.npc
}
