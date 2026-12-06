// Regressões de integração t1–t5 exercitando o mesmo caminho de ações/save da UI, sem navegador.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { botTick, runBot } from './bot.ts'
import {
  askNpcOutOfQuest, catchable, choose, grab, leaveConversation, navigateToReference, newGame,
  objectivePos, setNpcFocus, step, visibleChoices, type Game,
} from './game.ts'
import { dist, isBlocked } from './map.ts'
import { captureMemory, cityNpcStatuses, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'
import { requestStationTravel } from '../ui/trem.ts'
import { travelMotives } from './world.ts'
import type { SavedState } from './pedagogia.ts'

const start = (level: Level, cityId = 'freiburg', mem = loadSavedMemory(null, 1000), freeExplore = true) => {
  const { content, map } = world.cities[cityId]
  return newGame(content, map, level, { ...mem, freeExplore, now: 1000 }, rpg)
}
function until(g: Game, done: () => boolean, tick?: () => void) {
  for (let i = 0; i < 1800 && !done(); i++) {
    tick?.()
    step(g, 0.05)
    expect(isBlocked(g.map, g.state.player)).toBe(false)
  }
  expect(done(), JSON.stringify({ city: g.city.id, player: g.state.player, target: g.state.target,
    phase: g.state.phase, talking: g.state.talking, flags: g.state.flags, focus: g.state.activeNpcFocus })).toBe(true)
}
function visit(g: Game, id: string) {
  setNpcFocus(g, id, true)
  until(g, () => g.state.phase === 'dialogo')
  expect(g.state.talking).toBe(id)
}
function playConversation(g: Game) {
  for (let n = 0; n < 20 && g.state.phase === 'dialogo'; n++) {
    const c = visibleChoices(g).find(c => c.ok && !c.info && !c.skill)
    if (!c) { leaveConversation(g); return }
    choose(g, c)
  }
  expect(g.state.phase).not.toBe('dialogo')
}
const saveReload = (g: Game, mem: SavedState = loadSavedMemory(null), city = g.city.id) => {
  captureMemory(mem, g)
  const loaded = loadSavedMemory(serializeSavedMemory(mem), 2000)
  return { mem: loaded, g: start(g.state.level, city, loaded) }
}

describe('revisão #44: escolhas reais e persistência #18', () => {
  for (const level of LEVELS) {
    it(`${level}: todos os moradores podem ser a primeira escolha e o percurso não força Lena`, () => {
      const ids = cityNpcStatuses(start(level)).map(n => n.npcId)
      expect(ids).toHaveLength(8)
      for (const id of ids) {
        const g = start(level)
        expect(g.state.activeNpcFocus).toBeNull()
        expect(objectivePos(g)).toBeNull()
        visit(g, id)
        if (id !== 'lena') expect(g.state.boat).toBe('antes')
      }
    })

    it(`${level}: atravessa Freiburg visitando os 8 moradores em ordens opostas`, () => {
      const ids = cityNpcStatuses(start(level)).map(n => n.npcId)
      for (const order of [ids, [...ids].reverse()]) {
        const g = start(level)
        for (const id of order) {
          visit(g, id)
          playConversation(g)
        }
        expect(g.state.phase).toBe('explorar')
        expect(g.state.flags).toEqual(expect.arrayContaining(['padaria', 'jonas:feito', 'hanna:feito', 'opa:feito', 'klara:feito', 'lukas:feito', 'weber:feito']))
        expect(g.state.boat).toBe('fugindo') // Lena pode aguardar enquanto as outras histórias acontecem.
      }
    })

    it(`${level}: recarrega encontro aberto, ajuda, captura e devolução sem fuga automática nem foco forçado`, () => {
      let g = start(level)
      visit(g, 'lena')
      const first = saveReload(g)
      g = first.g
      const expectFree = (stage: 'fugindo' | 'pego' | 'devolvido') => {
        expect(g.state.phase).toBe('explorar')
        expect(g.state.activeNpcFocus).toBeNull()
        expect(objectivePos(g)).toBeNull()
        expect(g.state.boat).toBe(stage)
        expect(g.state.boats.every(b => !b.moving)).toBe(true)
        visit(g, 'opa')
        expect(g.state.boat).toBe(stage)
        leaveConversation(g)
      }
      expectFree('fugindo')
      visit(g, 'lena')
      choose(g, visibleChoices(g).find(c => c.effect === 'ajudar')!)
      g = saveReload(g, first.mem).g
      expectFree('fugindo')
      setNpcFocus(g, 'lena', true)
      until(g, () => Boolean(catchable(g)))
      expect(grab(g)).toBe(true)
      g = saveReload(g, first.mem).g
      const xp = g.state.hero.xp
      expectFree('pego')
      expect(grab(g)).toBe(false)
      expect(g.state.hero.xp).toBe(xp)
      visit(g, 'lena')
      expect(g.state.node).toBe('lena_volta')
      choose(g, visibleChoices(g).find(c => c.effect === 'devolvido')!)
      g = saveReload(g, first.mem).g
      expectFree('devolvido')
      visit(g, 'lena')
      expect(g.state.node).toBeNull() // consulta fora da missão, não repetição
      expect(g.state.boats).toEqual([])
    })

    it(`${level}: runBot termina os dois recortes sem erro`, () => {
      for (const cityId of Object.keys(world.cities)) {
        const g = start(level, cityId, loadSavedMemory(null), false)
        const s = runBot(g, step)
        expect(s.phase).toBe('fim')
        expect(s.stats.mistakes).toBe(0)
      }
    })
  }

  it('save antigo com amizade e herói em Strasbourg não perde a devolução ao voltar a Freiburg', () => {
    const mem = loadSavedMemory(JSON.stringify({ v: 1, lenaAmiga: true, world: { strasbourg: { flags: ['roux'] } }, hero: { city: 'strasbourg' } }))
    const g = start('A1', 'freiburg', mem)
    expect(g.state.boat).toBe('devolvido')
    expect(g.state.boats).toEqual([])
    // Aproximar da Lena não recria a missão.
    visit(g, 'lena')
    expect(g.state.node).toBeNull()
  })

  it('corrida interrompida pode reabrir por escolha explícita, sem repetir abertura ou prêmio', () => {
    let g = start('A2', 'freiburg', loadSavedMemory(null), false)
    until(g, () => g.state.node === 'lena_rennen', () => botTick(g))
    choose(g, visibleChoices(g).find(c => c.effect === 'regata')!)
    expect(g.state.phase).toBe('regata')
    g = saveReload(g).g
    expect(g.state.boat).toBe('devolvido')
    expect(g.state.activeNpcFocus).toBeNull()
    visit(g, 'lena')
    expect(g.state.node).toBe('lena_rennen')
  })
})

describe('revisão #44: portabilidade, diário e moradores fora de missão', () => {
  for (const level of LEVELS) it(`${level}: carta, trem, Henri e retorno preservam estado e perfis por cidade`, () => {
    let g = start(level)
    // O jogador tem dinheiro suficiente para a ida e volta nesta prova de viagem.
    g.state.hero.money = 6000
    visit(g, 'weber')
    playConversation(g)
    expect(g.state.hero.items['carta-weber']).toBe(1)
    expect(g.state.diary.entries.find(e => e.id === 'pista:strasbourg-livro')).toMatchObject({ targetCity: 'strasbourg', npcId: 'henri' })
    expect(travelMotives(world, g.city.id, g.state.flags, g.state.diary)[0].temPista).toBe(true)
    expect(navigateToReference(g, { city: 'strasbourg', npcId: 'henri' })).toBe(true)
    until(g, () => Boolean(g.state.atStation))
    expect(requestStationTravel(g, world, 'strasbourg').ok).toBe(true)
    expect(requestStationTravel(g, world, 'freiburg').ok).toBe(false)
    const there = saveReload(g, undefined, 'strasbourg')
    g = there.g
    expect(g.state.flags).toContain('pista:strasbourg-livro')
    expect(g.state.flags).not.toContain('weber:feito')
    for (const id of ['theo', 'camille', 'roux', 'henri']) {
      visit(g, id)
      playConversation(g)
    }
    expect(g.state.flags).toEqual(expect.arrayContaining(['henri', 'theo', 'camille', 'roux']))
    expect(g.state.diary.entries.find(e => e.id === 'pista:freiburg-recado-henri')).toMatchObject({ targetCity: 'freiburg', npcId: 'weber' })
    expect(navigateToReference(g, { city: 'freiburg', npcId: 'weber' })).toBe(true)
    until(g, () => Boolean(g.state.atStation))
    expect(requestStationTravel(g, world, 'freiburg').ok).toBe(true)
    g = saveReload(g, there.mem, 'freiburg').g
    expect(g.state.flags).toContain('weber:feito')
    expect(g.state.flags).toContain('pista:freiburg-recado-henri')
    expect(g.state.flags).not.toContain('henri')
    expect(g.state.profile.fr).toBeDefined()
    visit(g, 'weber')
    expect(g.state.node).toBe('weber_strasbourg')
    playConversation(g)
    expect(g.state.hero.items['livro-alsacia']).toBe(1)
  })

  it('passante e padeiros já visitados continuam disponíveis para perguntas e encaminhamentos reais', () => {
    let g = start('A2')
    visit(g, 'hug')
    playConversation(g)
    visit(g, 'hug')
    expect(g.state.node).toBeNull()
    const ans = askNpcOutOfQuest(g, 'hug', 'Qual livro o Herr Weber procura em Strasbourg?')
    expect(ans.known).toBe(false)
    expect(ans.referral?.npcId).toBe('weber')
    expect(navigateToReference(g, ans.referral!)).toBe(true)
    until(g, () => g.state.phase === 'dialogo')
    expect(g.state.talking).toBe('weber')
    const known = askNpcOutOfQuest(g, 'weber', 'Qual livro o Herr Weber procura em Strasbourg?')
    expect(known.known).toBe(true)
    g = saveReload(g).g
    expect(g.state.diary.entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'encaminhamento', npcId: 'weber' }),
      expect.objectContaining({ kind: 'viagem', npcId: 'henri', targetCity: 'strasbourg' }),
    ]))
    visit(g, 'passant')
    expect(g.state.node).toBeNull()
    expect(askNpcOutOfQuest(g, 'passant', 'Qual a lenda do Bächle?').known).toBe(true)
    leaveConversation(g)
    expect(dist(g.state.player, g.city.npcs.find(n => n.id === 'passant')!.at)).toBeLessThan(2.6)
  })
})
