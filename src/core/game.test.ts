// Cena mínima headless (T-04): o robô joga a aventura inteira em cada nível e em cada caminho.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { LEVELS, type Level } from './types.ts'
import { newGame, step, choose, visibleChoices, matchChoice, sayFree, type Memory } from './game.ts'
import { runBot, type BotOptions } from './bot.ts'
import { isBlocked, pathLength } from './map.ts'
import { toReview } from './lexicon.ts'

const play = (level: Level, opt: BotOptions = {}, mem: Memory = {}) => runBot(newGame(freiburg, freiburgMapa, level, mem), step, opt)

describe('aventura do barquinho', () => {
  for (const level of LEVELS) {
    it(`${level}: ajuda, devolve, padaria, reencontro e corrida até o fim`, () => {
      const s = play(level)
      expect(s.phase).toBe('fim')
      expect(s.stats.mistakes).toBe(0)
      expect(s.flags).toEqual(expect.arrayContaining(['pego', 'devolvido', 'padaria', 'reencontro']))
      expect(s.flags.some(f => f === 'venceu' || f === 'perdeu')).toBe(true)
    })

    it(`${level}: errar fala e pegar barco errado não trava`, () => {
      const s = play(level, { erros: 1 })
      expect(s.phase).toBe('fim')
      expect(s.stats.wrongBoat).toBeGreaterThanOrEqual(1)
      expect(s.stats.mistakes).toBeGreaterThanOrEqual(4)
    })

    it(`${level}: ignorar a Lena e voltar depois`, () => {
      const s = play(level, { ignorar: true })
      expect(s.flags).toContain('ignorou')
      expect(s.phase).toBe('fim')
    })

    it(`${level}: padaria antes da Lena`, () => {
      const s = play(level, { padariaPrimeiro: true })
      expect(s.phase).toBe('fim')
      expect(s.flags.indexOf('padaria')).toBeLessThan(s.flags.indexOf('devolvido'))
    })

    it(`${level}: responder com as próprias palavras`, () => {
      const s = play(level, { textoLivre: true, perguntar: true })
      expect(s.phase).toBe('fim')
      expect(s.stats.freeText).toBeGreaterThan(3)
    })
  }

  it('B1: seguir o braço errado custa o barco limpo, mas a aventura termina', () => {
    const s = play('B1', { bracoErrado: true })
    expect(s.stats.wrongBranch).toBe(true)
    expect(s.flags).toContain('preso')
    expect(s.phase).toBe('fim')
  })

  it('a Lena lembra de quem a ajudou (memória entre sessões)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { lenaAmiga: true })
    g.state.player = { x: 18, z: 8.6 }
    for (let i = 0; i < 30 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    const all = [g.state.bubble?.line.de, ...g.state.shown.map(l => l.de)].join(' ')
    expect(all).toMatch(/wieder/)
  })

  it('B1: pedir algo doce muda o que se compra', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1')
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(g.state.node).toBe('hug_oi')
    choose(g, visibleChoices(g).find(c => c.de.includes('Süßes'))!)
    expect(g.state.shown.map(l => l.de).join(' ')).toContain('zwei Euro dreißig')
  })

  it('texto livre: casa com a opção certa ou pede para repetir', () => {
    const cs = freiburg.dialog.A1.lena_oi.choices
    expect(matchChoice('das rote', cs)?.de).toBe('Das rote?')
    expect(matchChoice('ich hole dein boot', cs)?.de).toBe('Ich hole es!')
    expect(matchChoice('xyz', cs)).toBeNull()
    const g = newGame(freiburg, freiburgMapa, 'A1')
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(sayFree(g, 'qwertz')).toBeNull()
    expect(g.state.shown[0].de).toMatch(/Wie bitte/)
  })

  it('registra separado o que ouviu, entendeu e disse', () => {
    const s = play('A1', { perguntar: true })
    expect(s.lex['die Tüte'].heard).toBeGreaterThan(0)
    expect(s.lex['das Boot'].heard).toBeGreaterThan(0)
    expect(s.lex['rot'].said).toBeGreaterThan(0)
    expect(toReview(s.lex)).toContain('die Tüte')
  })
})

describe('conteúdo e mapa', () => {
  it('cada nível tem os mesmos nós; todo next existe; toda cena tem saída', () => {
    const ids = Object.keys(freiburg.dialog.A1).sort()
    for (const level of LEVELS) {
      const d = freiburg.dialog[level]
      expect(Object.keys(d).sort()).toEqual(ids)
      for (const n of Object.values(d)) {
        for (const c of n.choices) if (c.next) expect(d[c.next]).toBeDefined()
        expect(n.choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })

  it('pontos-chave caminháveis e Bächle longo o bastante', () => {
    const a = freiburgMapa.anchors
    for (const p of [a.start, a.hug, a.lena, a.lenaWait]) expect(isBlocked(freiburgMapa, p)).toBe(false)
    const g = newGame(freiburg, freiburgMapa, 'A1')
    expect(pathLength(g.path)).toBeGreaterThan(40)
    expect(pathLength(g.racePath)).toBeGreaterThan(a.clumps[1] + 5)
  })
})
