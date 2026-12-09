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

const troca = (c: Choice) => Boolean(c.cost || c.reward?.item)
/** Saldo de folga para o passo pago que a conversa já cobrou: a escolha passa pelo caixa sem mexer no bolso. */
const CREDITO = 1e9

/**
 * Faz um passo acontecer pelo jogo. 'ok' = aconteceu (o ponteiro da cena andou ou a cena acabou);
 * texto = o jogo recusou (falta dinheiro) e o passo continua pendente; null = a cena não abriu.
 * `semTroca`: a conversa já cobrou e entregou neste turno; o passo conta, mas não cobra nem entrega de novo.
 */
function passo(g: Game, npcId: string, p: CenaPendente, choice: Choice, texto: string | undefined, entrada: 'escrita' | 'fala', semTroca: boolean): { terminou: boolean } | string | null {
  const s = g.state
  const cenasAntes = s.cenas?.length ?? 0
  if (!openDialogNode(g, p.node, npcId)) return null
  const saldo = s.hero.money, eventos = s.events.length
  const item = choice.reward?.item
  const tinha = item ? s.hero.items[item] ?? 0 : 0
  if (semTroca) s.hero.money += CREDITO
  choose(g, choice, texto, entrada)
  const recusa = s.purchaseError
  if (semTroca) {
    s.hero.money = saldo + Math.max(0, s.hero.money - saldo - CREDITO)
    if (item && (s.hero.items[item] ?? 0) > tinha) s.hero.items[item] = tinha
    s.events.splice(eventos, s.events.length - eventos, ...s.events.slice(eventos).filter(e => e.kind !== 'money' && e.kind !== 'item'))
  }
  const seguiu = s.phase === 'dialogo' && Boolean(choice.next) && s.node !== p.node
  const proximo = seguiu ? s.node : null
  if (s.phase === 'dialogo') encerrarConversa(g)
  s.bubble = null
  // A evidência desta frase já entrou pelo turno da conversa: a cena não a conta de novo.
  if (s.cenas) s.cenas.length = Math.min(s.cenas.length, cenasAntes)
  // Compra recusada: nada aconteceu, o passo continua onde estava.
  if (recusa) { s.purchaseError = null; return recusa }
  if (proximo) (s.cenaLivre ??= {})[npcId] = proximo
  else if (s.cenaLivre) delete s.cenaLivre[npcId]
  return { terminou: !proximo }
}

/**
 * A frase do jogador na conversa livre faz o passo pendente acontecer? Frase = resposta certa do passo (ou uma
 * variante autoral dela) dita inteira; ou intenção reconhecida pelo morador (`objetivosResolvidos`) quando o
 * passo tem uma só resposta certa e declara o objetivo. Sem casar, nada muda no jogo.
 * `terminou` = a cena acabou (não havia `next`). `faltou` = o jogo recusou o passo (sem dinheiro): nada mudou.
 * `trocaFeita`: a conversa já vendeu neste turno. O passo pago da cena (este ou o seguinte) acontece sem cobrar
 * nem entregar de novo: uma compra, uma cobrança.
 */
export function fecharCenaPelaConversa(g: Game, npcId: string, o: { texto: string; entrada: 'escrita' | 'fala'; objetivosResolvidos?: readonly string[]; trocaFeita?: boolean; itemVendido?: string; assistida?: boolean }): { node: string; choice: Choice; porIntencao: boolean; terminou: boolean; faltou?: string } | null {
  const s = g.state
  if (s.phase !== 'explorar') return null
  const p = cenaPendente(g, npcId)
  const chave = `${g.city.id}:${npcId}`
  if (!p) { if (s.hero.trocasCena) delete s.hero.trocasCena[chave]; return null }
  if (o.itemVendido) (s.hero.trocasCena ??= {})[chave] = o.itemVendido
  const pago = (c: Choice) => Boolean(o.trocaFeita && !o.itemVendido)
    || Boolean(c.reward?.item && c.reward.item === s.hero.trocasCena?.[chave])
  const consumir = (c: Choice) => { if (troca(c) && pago(c) && s.hero.trocasCena) delete s.hero.trocasCena[chave] }
  const lang = g.city.lang
  let choice = p.certas.find(c => [c.de, ...(c.producoes ?? [])].some(t => contemFrase(lang, o.texto, t))) ?? null
  let porIntencao = false
  if (!choice && p.certas.length === 1 && o.objetivosResolvidos?.some(id => p.objetivos.includes(id))) { choice = p.certas[0]; porIntencao = true }
  // Uma venda comprovada também cumpre o pedido único imediatamente anterior à cobrança.
  // Não salte saudações ou escolhas ambíguas (ex.: chá ou café).
  if (!choice && o.itemVendido && p.certas.length === 1) {
    const unica = p.certas[0]
    const seguinte = unica.next && g.city.dialog[s.level]?.[unica.next]
    if (unica.reward?.item === o.itemVendido || (seguinte && seguinte.choices.some(c => c.ok && !c.info && c.reward?.item === o.itemVendido))) {
      choice = unica; porIntencao = true
    }
  }
  if (!choice) return null
  // Por intenção ou toque em sugestão, o passo conclui como resposta escolhida (sem crédito de produção da frase-modelo).
  const r = passo(g, npcId, p, choice, porIntencao || o.assistida ? undefined : o.texto, o.entrada, pago(choice) && troca(choice))
  if (!r) return null
  if (typeof r === 'string') return { node: p.node, choice, porIntencao, terminou: false, faltou: r }
  consumir(choice)
  let terminou = r.terminou
  // A conversa já vendeu: os passos pagos que restam (o "obrigado" que cobra) acontecem agora, sem cobrar de novo.
  for (let k = 0; (o.trocaFeita || s.hero.trocasCena?.[chave]) && !troca(choice) && !terminou && k < 3; k++) {
    const q = cenaPendente(g, npcId)
    const paga = q?.certas.find(c => troca(c) && pago(c))
    if (!q || !paga) break
    const rq = passo(g, npcId, q, paga, undefined, o.entrada, true)
    if (!rq || typeof rq === 'string') break
    consumir(paga)
    terminou = rq.terminou
  }
  return { node: p.node, choice, porIntencao, terminou }
}
