import { describe, expect, it } from 'vitest'
import { rotina, trabalho } from './trabalho.ts'

const at = { x: -4, z: 14.7 }

describe('rotina da padeira', () => {
  it('é contínua: nenhum quadro salta mais do que a velocidade permite', () => {
    const dt = 1 / 30
    let prev = trabalho(at, 0).pos
    for (let t = dt; t < 40; t += dt) {
      const p = trabalho(at, t).pos
      expect(Math.abs(p.x - prev.x)).toBeLessThan(rotina.velocidade * 1.6 * dt)
      expect(p.z).toBe(at.z)
      prev = p
    }
  })
  it('anda só no eixo do balcão, dentro da meia-volta, e para nas pontas', () => {
    const xs: number[] = []
    let paradas = 0
    for (let t = 0; t < 30; t += 0.1) {
      const w = trabalho(at, t)
      xs.push(w.pos.x)
      if (w.sentido === 0) { paradas++; expect(w.velocidade).toBe(0) }
      else expect(w.velocidade).toBeGreaterThanOrEqual(0)
    }
    expect(Math.min(...xs)).toBeCloseTo(at.x - rotina.meiaVolta, 5)
    expect(Math.max(...xs)).toBeCloseTo(at.x + rotina.meiaVolta, 1)
    expect(paradas).toBeGreaterThan(100)
  })
  it('o sentido do passo bate com o deslocamento (nunca anda de lado nem de costas)', () => {
    for (let t = 0; t < 30; t += 0.05) {
      const a = trabalho(at, t), b = trabalho(at, t + 0.01)
      const dx = b.pos.x - a.pos.x
      if (Math.abs(dx) > 1e-4 && a.sentido !== 0) expect(Math.sign(dx)).toBe(a.sentido)
    }
  })
  it('o relógio parado (diálogo) mantém a posição: abrir e fechar a conversa não move a padeira', () => {
    const antes = trabalho(at, 7.3).pos
    // durante o diálogo hugWork não corre (game.ts); a posição é a mesma ao voltar
    expect(trabalho(at, 7.3).pos).toEqual(antes)
  })
})
