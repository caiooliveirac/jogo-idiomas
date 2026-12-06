// Catálogo declarativo de descobertas de informação (só dados).
// Novas descobertas entram aqui puramente por arquivo JSON.
import type { DiscoveryDef } from '../../core/descobertas.ts'

export const DISCOVERIES: readonly DiscoveryDef[] = []

export function discoveryById(id: string): DiscoveryDef | undefined {
  return DISCOVERIES.find(d => d.id === id)
}
