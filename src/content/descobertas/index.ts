// Catálogo declarativo de descobertas de informação (só dados).
// Novas descobertas entram aqui puramente por arquivo JSON.
import type { DiscoveryDef } from '../../core/descobertas.ts'
import camilleOrientacaoGare from './camille-orientacao-gare.json' with { type: 'json' }
import klaraMapaKaufhaus from './klara-mapa-kaufhaus.json' with { type: 'json' }

export const DISCOVERIES: readonly DiscoveryDef[] = [
  klaraMapaKaufhaus as unknown as DiscoveryDef,
  camilleOrientacaoGare as unknown as DiscoveryDef,
]

export function discoveryById(id: string): DiscoveryDef | undefined {
  return DISCOVERIES.find(d => d.id === id)
}
