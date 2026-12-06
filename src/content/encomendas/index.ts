// Catálogo declarativo de encomendas (só dados).
// Novas encomendas entram aqui puramente por arquivo JSON.
import type { OrderDef } from '../../core/encomendas.ts'
import hugPadaria from './hug-padaria.json' with { type: 'json' }
import weberAlsacia from './weber-alsacia.json' with { type: 'json' }

export const ORDERS: readonly OrderDef[] = [
  weberAlsacia as unknown as OrderDef,
  hugPadaria as unknown as OrderDef,
]

export function orderById(id: string): OrderDef | undefined {
  return ORDERS.find(o => o.id === id)
}
