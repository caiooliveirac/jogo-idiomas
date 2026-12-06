import { describe, expect, it } from 'vitest'
import { acoes, alternarBicicleta, iniciarAcao, moveu, novaAcao, passoAcao, ritmoAcao } from './acao.ts'

describe('ações do herói', () => {
  it('rolagem avança exatamente a distância combinada e termina na duração do clipe', () => {
    const e = novaAcao(), dt = 1 / 60
    expect(iniciarAcao(e, 'rolar', 10, undefined, 1.3)).toBe(true)
    let andou = 0, t = 10
    while (e.atual) { andou += passoAcao(e, t).avanco * dt; t += dt }
    expect(andou).toBeCloseTo(acoes.rolar.avanco, 1)
    expect(t - 10).toBeCloseTo(1.3, 1)
  })

  it('não empilha: pulo no meio da rolagem é recusado, e há intervalo curto depois', () => {
    const e = novaAcao()
    iniciarAcao(e, 'rolar', 0, undefined, 1)
    expect(iniciarAcao(e, 'pular', 0.5)).toBe(false)
    passoAcao(e, 1.01)
    expect(e.atual).toBeNull()
    expect(iniciarAcao(e, 'pular', 1.1)).toBe(false)
    expect(iniciarAcao(e, 'pular', 1.5)).toBe(true)
  })

  it('andar interrompe gesto, mas não pulo; de bicicleta não pula, não rola nem faz gesto', () => {
    const e = novaAcao()
    iniciarAcao(e, 'gesto', 0, 'dancar'); moveu(e); expect(e.atual).toBeNull()
    iniciarAcao(e, 'pular', 1); moveu(e); expect(e.atual).toBe('pular')
    const b = novaAcao(); alternarBicicleta(b)
    for (const a of ['pular', 'rolar', 'gesto'] as const) expect(iniciarAcao(b, a, 5, 'acenar')).toBe(false)
  })

  it('velocidade: bicicleta > correr > andar', () => {
    const e = novaAcao()
    expect(ritmoAcao(e)).toBe(1)
    e.correndo = true; expect(ritmoAcao(e)).toBe(acoes.correr)
    alternarBicicleta(e); expect(ritmoAcao(e)).toBe(acoes.bicicleta)
    expect(e.correndo).toBe(false)
  })
})
