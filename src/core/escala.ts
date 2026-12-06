import { escala } from '../content/escala.ts'
import type { Box } from './map.ts'
export { escala }

export function wallHeight(b: Box) {
  return b.h ?? escala.predio.terreo + (b.floors - 1) * escala.predio.pavimento
}
