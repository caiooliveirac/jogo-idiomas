import { describe, expect, it } from 'vitest'
import { ESCALA_TEMPO, agoraJogo, baseDoRelogio } from './tempo.ts'
import { has, newGame, step } from './game.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { migrate, saveV } from './pedagogia.ts'

describe('relógio do jogo: 12× o real, só jogando, salvo no perfil', () => {
  const qua2330 = new Date(2026, 11, 9, 23, 30).getTime()

  it('uma hora real jogada vale doze no mundo', () => {
    expect(ESCALA_TEMPO).toBe(12)
    expect(agoraJogo({ jogoBase: 0, t: 3600 }) / 3_600_000).toBe(12)
  })

  it('o dia da cidade vira jogando: de quarta 23h30 a quinta depois de 10 min reais (2 h no mundo)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: qua2330, relogio: qua2330 }, rpg)
    expect(has(g.state, 'dia:qua')).toBe(true)
    for (let i = 0; i < 600; i++) step(g, 1) // 600 s reais
    expect(has(g.state, 'dia:qui')).toBe(true)
    expect(new Date(agoraJogo(g.state)).getHours()).toBe(1)
    // o relógio real (revisão espaçada, evidências) andou só 10 minutos
    expect(g.state.clockBase + Math.round(g.state.t * 1000) - qua2330).toBe(600_000)
  })

  it('a próxima sessão continua de onde parou; a primeira começa na hora do aparelho', () => {
    const salvo = new Date(2026, 11, 10, 6, 0).getTime()
    expect(baseDoRelogio(salvo, qua2330)).toBe(salvo)
    expect(baseDoRelogio(undefined, qua2330)).toBe(qua2330)
  })

  it('?hora= e ?dia= posicionam o mundo para testes e previews', () => {
    const b = new Date(baseDoRelogio(undefined, qua2330, '?dia=sab&hora=10.5'))
    expect(b.getDay()).toBe(6)
    expect(b.getHours()).toBe(10)
    expect(b.getMinutes()).toBe(30)
  })

  it('o save guarda o relógio do mundo', () => {
    const mem = migrate(null)
    const volta = migrate(JSON.parse(saveV({ ...mem, relogio: qua2330 })))
    expect(volta.relogio).toBe(qua2330)
  })
})
