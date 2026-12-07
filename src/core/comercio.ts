// Comércio declarativo (#619): lojas e balcões declarados nos dados da cidade. O núcleo cobra, dá o item,
// grava a memória do vendedor e conclui a missão sem conhecer padaria, pão nem vendedor algum.
import { emptyNpcMemory, type NpcMemory } from './storylets.ts'
import type { Reward } from './rpg.ts'
import type { CityContent, Level } from './types.ts'

export interface ComercioDef {
  /** Morador real (`city.npcs`) que vende. */
  npcId: string
  /** `Choice.effect` que fecha a compra. */
  efeito: string
  /** Flag gravada ao concluir a compra (missão do balcão). */
  doneFlag: string
  /** Storylet concluído (memória do vendedor e do mundo). */
  storyletId: string
  /** Preço por item e nível, em centavos. O item vem da flag `<itemFlagPrefix><Item>`. */
  precosPorNivel: Partial<Record<Level, Record<string, number>>>
  /** Prefixo das flags de item escolhido (ex.: `item:`). */
  itemFlagPrefix: string
  /** Com esta flag, o item sai de graça (cortesia). */
  gratisSeFlag?: string
  /** Brinde extra quando a flag existe (ex.: um saquinho pedido). */
  bonusSeFlag?: { flag: string; item: string; historia: string; nota: string }
  /** XP de profissão ao comprar. */
  jobXp?: number
  /** História de procedência do item (paga/cortesia) e nota padrão. */
  proveniencia: { paga: string; cortesia: string; nota: string }
  /** Linha de log por item escolhido (resumo da partida). */
  logsPorItem?: Record<string, string>
  /** Prefixos de flags de pedido parcial apagados ao recarregar sem a compra concluída (evita softlock). */
  pedidoParcial?: string[]
}

/** Host mínimo emprestado pelo núcleo. */
export interface HostComercio {
  city: CityContent
  level: Level
  flags: string[]
  npcMemory: Record<string, NpcMemory>
  completedStorylets: string[]
  flag(f: string): void
  award(r: Reward): void
  itemUtility(id: string): string | undefined
}

/** Comércios declarados na cidade, como lista com id. */
export function comerciosDe(city: CityContent): (ComercioDef & { id: string })[] {
  return Object.entries(city.comercio ?? {}).map(([id, c]) => ({ ...c, id }))
}

/** O comércio cujo efeito de escolha é `effect`. */
export function comercioDoEfeito(city: CityContent, effect: string | undefined): (ComercioDef & { id: string }) | undefined {
  return effect ? comerciosDe(city).find(c => c.efeito === effect) : undefined
}

const itemEscolhido = (c: ComercioDef, flags: string[]) => flags.find(f => f.startsWith(c.itemFlagPrefix))?.slice(c.itemFlagPrefix.length)

/** Preço que o jogador paga agora (0 se cortesia), já com o desconto lembrado pelo vendedor. */
export function precoComercio(c: ComercioDef, level: Level, flags: string[], npcMemory: Record<string, NpcMemory>): number {
  if (c.gratisSeFlag && flags.includes(c.gratisSeFlag)) return 0
  const item = itemEscolhido(c, flags) ?? ''
  return Math.max(0, (c.precosPorNivel[level]?.[item] ?? 0) + (npcMemory[c.npcId]?.priceDelta ?? 0))
}

/** Log declarativo do item escolhido nesta escolha. */
export function logDoItem(city: CityContent, set: readonly string[] | undefined): string[] {
  const out: string[] = []
  for (const c of comerciosDe(city)) for (const f of set ?? []) {
    if (!f.startsWith(c.itemFlagPrefix)) continue
    const log = c.logsPorItem?.[f.slice(c.itemFlagPrefix.length)]
    if (log) out.push(log)
  }
  return out
}

/** Fecha a compra: cobra, entrega o item com procedência, brinde, memória do vendedor e missão concluída. */
export function concluirCompra(h: HostComercio, c: ComercioDef): void {
  h.flag(c.doneFlag)
  const item = itemEscolhido(c, h.flags)
  if (item) {
    const free = Boolean(c.gratisSeFlag && h.flags.includes(c.gratisSeFlag))
    const price = precoComercio(c, h.level, h.flags, h.npcMemory)
    if (price && !free) h.award({ money: -price })
    const itemId = item.toLowerCase()
    h.award({
      item: itemId,
      ...(c.jobXp ? { jobXp: c.jobXp } : {}),
      provenance: { city: h.city.id, npc: c.npcId, story: free ? c.proveniencia.cortesia : c.proveniencia.paga, note: h.itemUtility(itemId) ?? c.proveniencia.nota },
    })
  }
  const bonus = c.bonusSeFlag
  if (bonus && h.flags.includes(bonus.flag)) {
    h.award({ item: bonus.item, provenance: { city: h.city.id, npc: c.npcId, story: bonus.historia, note: h.itemUtility(bonus.item) ?? bonus.nota } })
  }
  if (!h.completedStorylets.includes(c.storyletId)) h.completedStorylets.push(c.storyletId)
  const mem = h.npcMemory[c.npcId] ??= emptyNpcMemory()
  mem.interactions++
  mem.affinity = Math.max(mem.affinity + 1, 1)
  if (!mem.completed.includes(c.storyletId)) mem.completed.push(c.storyletId)
}

/** Ao recarregar sem a compra concluída, apaga o pedido parcial (item escolhido, brinde) para não travar. */
export function limparPedidoParcial(city: CityContent, flags: string[]): void {
  for (const c of comerciosDe(city)) {
    if (flags.includes(c.doneFlag)) continue
    const prefixos = c.pedidoParcial ?? [c.itemFlagPrefix]
    for (let i = flags.length - 1; i >= 0; i--) if (prefixos.some(p => flags[i].startsWith(p))) flags.splice(i, 1)
  }
}

/** Erros de dados do comércio: vendedor fictício, nível sem preço. */
export function validarComercio(city: CityContent): string[] {
  const err: string[] = []
  for (const c of comerciosDe(city)) {
    const ok = city.npcs.some(n => n.id === c.npcId) || city.spots?.some(sp => sp.id === c.npcId || sp.speaker === c.npcId)
    if (!ok) err.push(`${city.id}: comércio ${c.id}: vendedor ${c.npcId} não existe em city.npcs/spots (NPC fictício)`)
    if (!Object.keys(c.precosPorNivel).length) err.push(`${city.id}: comércio ${c.id}: sem precosPorNivel`)
  }
  return err
}
