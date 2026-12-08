// Cena mínima headless (T-04): o robô joga a aventura inteira em cada nível e em cada caminho.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { LEVELS, type Level } from './types.ts'
import { newGame, npcPos, step, nudge, setTarget, choose, visibleChoices, matchChoice, sayFree, objectivePos, hint, objetivo, type Memory } from './game.ts'
import { atividadeBaechle } from '../content/freiburg-atividade.ts'
import { runBot, type BotOptions } from './bot.ts'
import { isBlocked, pathLength } from './map.ts'
import { toReview } from './lexicon.ts'

const play = (level: Level, opt: BotOptions = {}, mem: Memory = {}) => runBot(newGame(freiburg, freiburgMapa, level, mem), step, opt)

it('anda 1,45 m por segundo tanto pelo teclado quanto pelo destino tocado', () => {
  for (const input of ['teclado', 'toque']) {
    const g = newGame(freiburg, freiburgMapa, 'A1')
    const start = { ...g.state.player }
    if (input === 'toque') setTarget(g, { x: start.x + 4, z: start.z })
    for (let i = 0; i < 20; i++) {
      if (input === 'teclado') nudge(g, { x: 1, z: 0 }, 0.05)
      step(g, 0.05)
    }
    expect(g.state.player.x - start.x).toBeCloseTo(1.45, 5)
    expect(g.state.player.z).toBe(start.z)
  }
})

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

  it('ponte em português na cena: reformula no idioma da cidade sem erro, sem wie_bitte e sem contar domínio (#752)', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 })
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.nodeMistakes).toBe(0)
    expect(g.state.stats.mistakes).toBe(0)

    // Responder em português sobre algo doce reformula a opção correspondente no idioma da cidade
    expect(sayFree(g, 'como eu peço algo doce?', 'escrita')).toBeNull()
    expect(g.state.nodeMistakes).toBe(0)
    expect(g.state.stats.mistakes).toBe(0)
    expect(g.state.pontePt).toBe(true)
    expect(g.state.shown[0].de).not.toMatch(/Wie bitte/i)
    expect(g.state.shown[0].de).toContain('Süßes')
    expect(g.state.shown[0].pt).toContain('alemão')

    // Registra apenas exposição/apoio, nunca produção própria nem demonstração
    expect(g.state.nodeAssists).toContain('glosa')
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
    expect(g.state.profile.de.escrita.exposicao).toBeGreaterThan(0)
    const evPonte = g.state.evidence.at(-1)!
    expect(evPonte.producaoPropria).toBe(false)
    expect(evPonte.assists).toContain('glosa')

    // Repetir a frase sugerida pela ponte no turno seguinte ainda conta como apoio, não como domínio pleno
    const res = sayFree(g, g.state.shown[0].de, 'escrita')
    expect(res).not.toBeNull()
    expect(g.state.pontePt).toBe(false)
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
  })

  it('ponte em português genérica funciona sem casar tradução e preserva erro para tentativa não casada no idioma alvo (#752)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 2000 })
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    const opcoes = visibleChoices(g).map(c => c.de)

    // Pedido de ajuda genérico em português não conta erro e sugere uma das opções visíveis
    expect(sayFree(g, 'não sei o que falar, me ajuda', 'fala')).toBeNull()
    expect(g.state.nodeMistakes).toBe(0)
    expect(g.state.stats.mistakes).toBe(0)
    expect(g.state.pontePt).toBe(true)
    expect(opcoes).toContain(g.state.shown[0].de)
    expect(g.state.profile.de.fala.demonstrado).toBe(0)

    // Tentativa no idioma alvo sem casamento mantém comportamento existente (erro + wie_bitte)
    expect(sayFree(g, 'Ich möchte ein Fahrrad kaufen', 'escrita')).toBeNull()
    expect(g.state.pontePt).toBe(false)
    expect(g.state.nodeMistakes).toBe(1)
    expect(g.state.stats.mistakes).toBe(1)
    expect(g.state.shown[0].de).toMatch(/Wie bitte/)
  })

  it('português com uma palavra da escolha errada passa pela ponte antes do casamento aproximado', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A1')
    g.state.player = npcPos(g, 'roux')
    step(g, 0.1)
    expect(g.state.node).toBe('roux_oi')
    expect(matchChoice('quero Brezel', visibleChoices(g), 'fr')?.ok).toBe(false)
    expect(sayFree(g, 'quero Brezel')).toBeNull()
    expect(g.state.pontePt).toBe(true)
    expect(g.state.nodeMistakes).toBe(0)
    expect(g.state.stats.mistakes).toBe(0)
    expect(g.state.profile.fr.escrita.demonstrado).toBe(0)
  })

  it('registra separado o que ouviu, entendeu e disse', () => {
    const s = play('A1', { perguntar: true })
    expect(s.lex['die Tüte'].heard).toBeGreaterThan(0)
    expect(s.lex['das Boot'].heard).toBeGreaterThan(0)
    expect(s.lex['rot'].said).toBeGreaterThan(0)
    expect(toReview(s.lex)).toContain('die Tüte')
  })

  it('restaurar progresso após barquinho posiciona Lena na padaria, não dispara fuga e aponta para Frau Hug', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {
      lenaAmiga: true,
      progress: {
        flags: ['devolvido', 'pego'],
        boat: 'devolvido',
        evidence: [{
          challengeId: 'freiburg-barco-escuta', lang: 'de', skill: 'leitura',
          ok: true, firstTry: true, assists: ['nenhuma'], t: 5000,
        }],
        savedByChallenge: { 'freiburg-barco-escuta': ['de:boot'] },
        choiceReasons: { 'freiburg-barco-escuta': 'interesse' },
      },
    })
    expect(g.state.boat).toBe('devolvido')
    expect(g.state.flags).toEqual(expect.arrayContaining(['devolvido', 'amiga', 'pego']))
    expect(npcPos(g, 'lena')).toEqual(freiburgMapa.anchors.lenaWait)
    expect(g.state.evidence).toHaveLength(1)
    expect(g.state.savedByChallenge['freiburg-barco-escuta']).toEqual(['de:boot'])
    expect(objectivePos(g)).toEqual(freiburgMapa.anchors.hug)
    expect(hint(g)).toContain('Frau Hug')

    // Andar perto da Lena e da Fischbrunnen não dispara startEscape nem lena_oi
    g.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 20; i++) step(g, 0.1)
    expect(g.state.boat).toBe('devolvido')
    expect(g.state.node).toBeNull()
    g.state.player = { ...npcPos(g, 'lena') }
    for (let i = 0; i < 20; i++) step(g, 0.1)
    expect(g.state.boat).toBe('devolvido')
    expect(g.state.node).not.toBe('lena_oi')
  })

  it('restaurar barquinho + padaria deixa reencontro e corrida prontos sem repetir barco nem padaria', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {
      lenaAmiga: true,
      progress: {
        flags: ['devolvido', 'padaria', 'item:Brezel', 'rennen_aberto'],
        boat: 'devolvido',
        evidence: [],
        savedByChallenge: {},
        choiceReasons: {},
      },
    })
    expect(g.state.boat).toBe('devolvido')
    expect(g.state.flags).toContain('reencontro')
    expect(g.state.flags).not.toContain('rennen_aberto')
    expect(npcPos(g, 'lena')).toEqual(freiburgMapa.anchors.lena)
    expect(objectivePos(g)).toEqual(freiburgMapa.anchors.lena)
    expect(hint(g)).toContain('Fischbrunnen')

    // Chegar perto da Frau Hug não reabre padaria (no máximo o ritual da manhã, que fecha sem comprar)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(g.state.node).not.toBe('hug_oi')
    if (g.state.node) choose(g, visibleChoices(g).find(c => c.de.startsWith('Heute nichts'))!)
    for (let i = 0; i < 200 && g.state.node; i++) step(g, 0.05)
    expect(g.state.node).toBeNull()

    // Chegar perto da Lena abre diretamente a corrida (lena_rennen), sem softlock
    g.state.player = { ...freiburgMapa.anchors.lena }
    step(g, 0.1)
    expect(g.state.node).toBe('lena_rennen')
  })

  it('restaurar todas as missões concluídas não reinicia barco nem corrida e aponta para a estação', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {
      lenaAmiga: true,
      progress: {
        flags: ['devolvido', 'padaria', 'reencontro', 'venceu'],
        boat: 'devolvido',
        evidence: [],
        savedByChallenge: {},
        choiceReasons: {},
      },
    })
    expect(g.state.boat).toBe('devolvido')
    expect(objectivePos(g)).toEqual(freiburgMapa.stations![0].at)
    // A dica passa a apontar o caderno de viagem (fios do enredo), não mais "missões concluídas".
    expect(hint(g)).toBe(objetivo(g))
    expect(hint(g)).toMatch(/^Gente da praça: /)

    // Chegar perto da Lena ou da Frau Hug não reabre barco, padaria nem corrida
    g.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 15; i++) step(g, 0.1)
    expect(g.state.node).toBeNull()
    g.state.player = { ...freiburgMapa.anchors.hug }
    for (let i = 0; i < 15; i++) step(g, 0.1)
    expect(['hug_oi', 'lena_oi', 'lena_rennen']).not.toContain(g.state.node) // só o ritual da manhã, se for o caso
  })

  it('flag() incrementa memoryRevision imediatamente ao registrar nova flag', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1')
    const revBefore = g.state.memoryRevision
    // Pisar no Bächle dispara flag('lenda')
    g.state.player = { x: 0, z: freiburgMapa.water[0].z }
    step(g, 0.1)
    expect(g.state.flags).toContain('lenda')
    expect(g.state.memoryRevision).toBeGreaterThan(revBefore)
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
    expect(pathLength(g.racePath)).toBeGreaterThan(atividadeBaechle.obstaculos[1] + 5)
  })
})
