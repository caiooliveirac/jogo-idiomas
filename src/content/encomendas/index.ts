// Catálogo declarativo de encomendas (só dados).
// Novas encomendas (ex.: padaria da Frau Hug) entram aqui puramente por arquivo JSON.
import type { OrderDef } from '../../core/encomendas.ts'
import weberAlsacia from './weber-alsacia.json' with { type: 'json' }

export const ORDERS: readonly OrderDef[] = [
  weberAlsacia as unknown as OrderDef,
]

export function orderById(id: string): OrderDef | undefined {
  return ORDERS.find(o => o.id === id)
}
