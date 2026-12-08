// Regressões de integração t1–t5 exercitando o mesmo caminho de ações/save da UI, sem navegador.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { botTick, runBot } from './bot.ts'
import {
  askNpcOutOfQuest, catchable, choose, grab, leaveConversation, navigateToReference, newGame,
  objectivePos, sayFree, setNpcFocus, step, triggerProfessionAction, useGloss, visibleChoices, type Game,
  npcPos,
} from './game.ts'
import { dist, isBlocked } from './map.ts'
import { captureMemory, cityNpcStatuses, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'
import { requestStationTravel } from '../ui/trem.ts'
import { travelMotives } from './world.ts'
import { setJob } from './rpg.ts'
import { resolveNpcNode } from './storylets.ts'
import type { SavedState } from './pedagogia.ts'

const start = (level: Level, cityId = 'freiburg', mem = loadSavedMemory(null, 1000), freeExplore = true) => {
  const { content, map } = world.cities[cityId]
  return newGame(content, map, level, { ...mem, freeExplore, now: 1000 }, rpg)
}
function until(g: Game, done: () => boolean, tick?: () => void) {
  for (let i = 0; i < 3600 && !done(); i++) {
    tick?.()
    step(g, 0.05)
    if (isBlocked(g.map, g.state.player)) throw new Error('jogador entrou em obstáculo durante percurso')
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
      expect(ids).toHaveLength(19) // 18 da #21 + Haruto (entrada de Kyoto, main)
      for (const id of ids) {
        const g = start(level)
        expect(g.state.activeNpcFocus).toBeNull()
        expect(objectivePos(g)).toBeNull()
        visit(g, id)
        if (id !== 'lena') expect(g.state.boat).toBe('antes')
      }
    })

    it(`${level}: todo par ordenado de moradores é acessível pelo quadro`, () => {
      const ids = cityNpcStatuses(start(level)).map(n => n.npcId)
      for (const first of ids) for (const second of ids.filter(id => id !== first)) {
        const g = start(level)
        visit(g, first)
        playConversation(g)
        visit(g, second)
      }
    })

    it(`${level}: atravessa Freiburg visitando os 18 moradores em ordens opostas`, () => {
      const ids = cityNpcStatuses(start(level)).map(n => n.npcId)
      for (const order of [ids, [...ids].reverse()]) {
        const g = start(level)
        for (const id of order) {
          visit(g, id)
          playConversation(g)
        }
        expect(g.state.phase).toBe('explorar')
        expect(g.state.flags).toEqual(expect.arrayContaining(['padaria', 'kroko:c1', 'hanna:feito', 'opa:feito', 'klara:feito', 'lukas:feito', 'weber:feito']))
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
    expect(g.state.hero.money).toBe(3000)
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
    expect(g.state.npcMemory.henri.completed).toContain('henri-encontro')
    const money = g.state.hero.money
    visit(g, 'henri')
    expect(g.state.node).toBe('henri_retorno')
    playConversation(g)
    expect(g.state.hero.money).toBe(money)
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
    expect(g.state.diary.entries.find(e => e.id === 'pista:freiburg-recado-henri')?.resolved).toBe(true)
    expect(travelMotives(world, g.city.id, g.state.flags, g.state.diary)[0].temPista).toBe(false)
    visit(g, 'weber')
    expect(g.state.node).toBeNull()
    expect(askNpcOutOfQuest(g, 'weber', 'Qual livro o Herr Weber procura em Strasbourg?').clue).toBeUndefined()
    leaveConversation(g)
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
    // main: o passante ganhou capítulo diário (passant_dia); fora dele, não há missão presa.
    expect([null, 'passant_dia']).toContain(g.state.node)
    expect(askNpcOutOfQuest(g, 'passant', 'Qual a lenda do Bächle?').known).toBe(true)
    leaveConversation(g)
    // o passante circula perto do Rathaus: conta a posição viva dele (pausada na conversa)
    expect(dist(g.state.player, npcPos(g, 'passant'))).toBeLessThan(2.6)
  })
})

describe('regressões da integração das ações e economia', () => {
  it('desconto de profissão + diálogo + retomada não acumula abatimentos indevidos', () => {
    let g = start('A2')
    setJob(g.state.hero, 'mercador', rpg)
    visit(g, 'hanna')
    expect(triggerProfessionAction(g, 'hanna-negociar-feira', 'hanna').ok).toBe(true)
    choose(g, visibleChoices(g).find(c => c.consequences?.rememberTag === 'cortes')!)
    expect(g.state.npcMemory.hanna.priceDelta).toBe(-50)
    g = saveReload(g).g
    visit(g, 'hanna')
    choose(g, visibleChoices(g).find(c => c.consequences?.rememberTag === 'cortes')!)
    expect(g.state.npcMemory.hanna.priceDelta).toBe(-50)
    const money = g.state.hero.money
    choose(g, visibleChoices(g).find(c => c.cost === 250)!)
    expect(g.state.hero.money).toBe(money - 200)
    expect(resolveNpcNode(g.state, g.city, 'hanna')).toBe('hanna_fiel')
  })

  it('avaliar antes de aceitar preço cheio não elimina a oportunidade de reconciliação e desconto', () => {
    const g = start('A2')
    setJob(g.state.hero, 'mercador', rpg)
    visit(g, 'lukas')
    expect(triggerProfessionAction(g, 'lukas-avaliar-mel', 'lukas').ok).toBe(true)
    choose(g, visibleChoices(g).find(c => c.consequences?.rememberTag === 'direto')!)
    playConversation(g)
    expect(resolveNpcNode(g.state, g.city, 'lukas')).toBe('lukas_retorno')
    visit(g, 'lukas')
    expect(triggerProfessionAction(g, 'lukas-negociar-mel', 'lukas').ok).toBe(true)
    expect(g.state.flags).not.toContain('lukas:cheio')
    expect(g.state.npcMemory.lukas.priceDelta).toBe(-80)
  })

  it('sem pista ainda, investigação não inventa confirmação; sem dinheiro, compra não concede item e saída continua livre', () => {
    const g = start('B1')
    setJob(g.state.hero, 'investigador', rpg)
    visit(g, 'weber')
    expect(triggerProfessionAction(g, 'weber-investigar-livro', 'weber').ok).toBe(false)
    expect(g.state.flags).not.toContain('pista:strasbourg-livro')
    leaveConversation(g)
    visit(g, 'hanna')
    choose(g, visibleChoices(g).find(c => c.consequences?.rememberTag === 'cortes')!)
    g.state.hero.money = 0
    choose(g, visibleChoices(g).find(c => c.cost === 250)!)
    expect(g.state.hero.money).toBe(0)
    expect(g.state.hero.items.honig).toBeUndefined()
    expect(g.state.purchaseError).toContain('Faltam')
    visit(g, 'klara') // selecionar outro NPC também encerra a conversa anterior
  })

  it('Hanna dá uma pista de visita própria, sem depender da linha do Herr Weber', () => {
    const g = start('A2')
    visit(g, 'hanna')
    playConversation(g)
    visit(g, 'hanna')
    playConversation(g)
    expect(g.state.flags).toContain('pista:strasbourg-feira')
    const motive = travelMotives(world, g.city.id, g.state.flags, g.state.diary)[0]
    expect(motive.temPista).toBe(true)
    expect(motive.motivo).toContain('Hanna')
    expect(g.state.diary.entries.find(e => e.id === 'pista:strasbourg-feira')?.targetCity).toBe('strasbourg')
  })

  it('pergunta factual sem pista também sobrevive ao save e não mede proficiência autônoma', () => {
    let g = start('B1')
    visit(g, 'hug')
    const answer = askNpcOutOfQuest(g, 'hug', 'Quanto custa a Brezel na padaria?')
    expect(answer.known).toBe(true)
    expect(answer.diaryEntry?.kind).toBe('fato')
    expect(g.state.nodeAssists).toContain('painel')
    g = saveReload(g).g
    expect(g.state.diary.entries.find(e => e.id === answer.factId)?.detail).toBe(answer.canonicalFact?.pt)
  })
})

it('reabrir um nó após erro ou ajuda não converte uma tentativa conhecida em produção autônoma', () => {
  let g = start('A2')
  visit(g, 'hug')
  const wrong = visibleChoices(g).find(c => !c.ok)!
  choose(g, wrong)
  useGloss(g)
  g = saveReload(g).g
  visit(g, 'hug')
  const production = visibleChoices(g).find(c => c.ok && c.producoes?.length)!
  const picked = sayFree(g, production.producoes![0])
  expect(picked?.ok).toBe(true)
  const ev = g.state.evidence.find(e => e.skill === 'escrita' && e.challengeId === 'freiburg-padaria-pedido')!
  expect(ev.firstTry).toBe(false)
  expect(ev.assists).toContain('glosa')
  expect(g.state.profile.de.escrita.demonstrado).toBe(0)
})

it('encerramento substantivo dos storylets JSON conta a produção própria; despedida não dá XP gratuito', () => {
  const g = start('A2')
  visit(g, 'opa')
  choose(g, visibleChoices(g).find(c => c.ok && !c.info && !c.skill)!)
  const before = g.state.profile.de.escrita.demonstrado
  expect(sayFree(g, 'Bitte machen Sie das Segel fertig.', 'escrita')?.ok).toBe(true)
  expect(g.state.profile.de.escrita.demonstrado).toBe(before + 1)
  visit(g, 'opa')
  expect(g.state.node).toBe('opa_artesao')
  const xp = g.state.hero.xp
  playConversation(g)
  expect(g.state.hero.xp).toBe(xp)
})
