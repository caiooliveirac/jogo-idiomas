// Casas do kit: arquivo, crédito e frente (+x, convenção do Tripo) medidos no .glb.
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
// @ts-expect-error script .mjs sem tipos
import { frente } from '../../scripts/frente.mjs'

describe('kit de casas', () => {
  const kit = freiburgMapa.kitCasas ?? []
  it('tem casas, cada uma com arquivo e crédito', () => {
    expect(kit.length).toBeGreaterThanOrEqual(6)
    const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
    for (const c of kit) { expect(existsSync(`public/modelos/${c}.glb`), c).toBe(true); expect(creditos, c).toContain(`${c}.glb`) }
  })
  it('toda casa tem a fachada em +x (senão a fileira fica de lado ou de costas para a praça)', async () => {
    for (const c of kit) expect((await frente(`public/modelos/${c}.glb`)).lado, c).toBe('+x')
  }, 60_000)
})
