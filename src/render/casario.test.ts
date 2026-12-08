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
    // casa13 é o casarão de esquina com torreão: duas fachadas, o torreão pesa para o lado (+z)
    const esquina = new Set(['casa13'])
    for (const c of kit) {
      const f = await frente(`public/modelos/${c}.glb`)
      if (esquina.has(c)) expect(f.cnt['+x'], c).toBeGreaterThan(f.cnt['-x'])
      else expect(f.lado, c).toBe('+x')
    }
  }, 240_000)
})

describe('mosaicos de seixos', () => {
  it('cada mosaico tem textura e fica fora de prédio', async () => {
    const { buildingSolids } = await import('../core/entrada.ts')
    const solidos = freiburgMapa.boxes.flatMap(buildingSolids)
    for (const m of freiburgMapa.mosaicos ?? []) {
      expect(existsSync(`public/texturas/mosaico_${m.tipo}.jpg`), m.tipo).toBe(true)
      const dentro = solidos.some(s => Math.abs(m.at.x - s.x) < s.w / 2 && Math.abs(m.at.z - s.z) < s.d / 2)
      expect(dentro, m.tipo).toBe(false)
    }
  })
})
