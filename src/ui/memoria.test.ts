import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { botTick, runBot } from '../core/bot.ts'
import { newGame, step, choose, visibleChoices, useGloss, sayFree, saveWordInGame, grab, type Game } from '../core/game.ts'
import { travel } from '../core/world.ts'
import { review } from '../core/vocab.ts'
import type { Level } from '../core/types.ts'
import {
  captureMemory, challengeById, cityChallenges, cityProgressSummary, isChallengeDone,
  loadSavedMemory, nextPendingChallenge, resetCityVisit, serializeSavedMemory,
  type ChoiceReason, type SavedState,
} from './pedagogia-bridge.ts'
import { completedChallengeIds, newlyCompletedChallenges } from './hud.ts'
import { memoryStorage } from './memoria.ts'
import { isGameWorkerScope } from './cache.ts'
import { scoreEvidence } from '../core/pedagogia.ts'
import { renderForecastCard } from './missao.ts'

function open(mem: SavedState, city = 'freiburg', level: Level = 'A2') {
  const { content, map } = world.cities[city]
  return newGame(content, map, level, { hero: mem.hero && { ...mem.hero, city }, lenaAmiga: mem.lenaAmiga,
    profile: mem.profile, vocab: mem.vocab, progress: mem.progresso[city], now: 10000 }, rpg)
}
function until(g: Game, predicate: () => boolean) {
  while (!predicate() && g.state.t < 600) { botTick(g); step(g, 1 / 30) }
  expect(predicate()).toBe(true)
}
function reopen(mem: SavedState, g: Game, level: Level = 'B1') {
  captureMemory(mem, g)
  return open(loadSavedMemory(serializeSavedMemory(mem)), g.city.id, level)
}

describe('auditoria issue 31', () => {
  it.each([
    [{}, 'freiburg-padaria-pedido'],
    [{ brezel: 1 }, 'corrida-baechle'],
    [{ laugenstange: 2, croissant: 1 }, 'corrida-baechle'],
    [{ nusszopf: 1, schiffle: 1, croissant: 1 }, 'freiburg-jonas-versao'],
  ] as const)('migra save v2 com amizade e inventário %j sem criar crédito', (items, next) => {
    const mem = loadSavedMemory(JSON.stringify({ v: 2, lenaAmiga: true, visitas: 3,
      hero: { city: 'freiburg', items, xp: 50 }, profile: {}, vocab: { v: 1, entries: {} } }))
    expect(loadSavedMemory(serializeSavedMemory(mem))).toEqual(mem)
    const g = open(mem, 'freiburg', 'A1')
    expect(g.state.boat).toBe('devolvido')
    expect(nextPendingChallenge(g.city.id, g.state.flags)?.id).toBe(next)
    if ('schiffle' in items) expect(isChallengeDone(challengeById('corrida-baechle')!, g.state.flags)).toBe(true)
    expect(g.state.evidence).toEqual([])
    expect(Object.values(g.state.profile.de).every(s => s.demonstrado === 0)).toBe(true)
    g.state.player = { ...g.state.posAtividade.lena }
    step(g, 0.1)
    expect(g.state.node).not.toBe('lena_oi')
    if ('croissant' in items) {
      const fr = open(mem, 'strasbourg')
      expect(isChallengeDone(challengeById('banca-roux')!, fr.state.flags)).toBe(true)
      expect(nextPendingChallenge(fr.city.id, fr.state.flags)?.id).toBe('strasbourg-henri-livro')
      expect(isChallengeDone(challengeById('strasbourg-theo-bis')!, fr.state.flags)).toBe(false)
      expect(fr.state.evidence).toEqual([])
    }
  })
  it.each(['falou_lena', 'ajudando', 'pego', 'ignorou', 'rennen_aberto'] as const)('retoma e termina após fechar em %s', stage => {
    const mem = loadSavedMemory(null)
    const g = open(mem)
    if (stage === 'ignorou') {
      until(g, () => g.state.node === 'lena_oi')
      choose(g, visibleChoices(g).find(c => c.effect === 'ignorar')!)
    } else if (stage === 'pego') until(g, () => g.state.boat === 'pego')
    else if (stage === 'rennen_aberto') until(g, () => g.state.phase === 'regata')
    else until(g, () => g.state.flags.includes(stage))
    const next = reopen(mem, g)
    expect(next.state.flags).not.toContain(stage)
    expect(runBot(next, step).phase).toBe('fim')
    for (const id of ['freiburg-barco-escuta', 'freiburg-padaria-pedido', 'corrida-baechle']) {
      expect(isChallengeDone(challengeById(id)!, next.state.flags)).toBe(true)
    }
    expect(nextPendingChallenge(next.city.id, next.state.flags)?.id).toBe('freiburg-jonas-versao')
  })
  it('não transforma tentativa interrompida com glosa em produção autônoma ao trocar nível', () => {
    const mem = loadSavedMemory(null)
    const g = open(mem, 'freiburg', 'A2')
    g.state.player = { ...g.map.anchors.hug! }
    step(g, 0.1)
    useGloss(g)
    const next = reopen(mem, g, 'B1')
    next.state.player = { ...next.map.anchors.hug! }
    step(next, 0.1)
    sayFree(next, 'Ich hätte gern eine Laugenstange.')
    expect(next.state.evidence.at(-1)?.assists).toContain('glosa')
    expect(next.state.profile.de.escrita.demonstrado).toBe(0)
  })
  it('preserva dados entre níveis, aberturas e viagens reais com saldo inicial', () => {
    let mem = loadSavedMemory(null)
    let g = open(mem)
    const reason = new Map<string, ChoiceReason>([['freiburg-padaria-pedido', 'habilidade']])
    const word = saveWordInGame(g, 'die Brezel', 'desafio', 'padaria', 'freiburg-padaria-pedido')
    review(g.state.vocab, word.key, 'recuperou', { now: 10100 })
    g.state.player = { ...g.map.anchors.hug! }
    step(g, 0.1)
    expect(sayFree(g, 'Danke, ich hätte gern eine Brezel.')?.ok).toBe(true)
    expect(g.state.profile.de.escrita.demonstrado).toBe(1)
    runBot(g, step)
    expect(g.state.phase).toBe('fim')
    captureMemory(mem, g, true, reason)
    const de = structuredClone(mem.progresso.freiburg)
    const profile = structuredClone(mem.profile.de)
    const srs = structuredClone(mem.vocab.entries[word.key])
    expect(travel(g.state.hero, world, 'strasbourg').ok).toBe(true)
    captureMemory(mem, g, false, reason)
    mem = loadSavedMemory(serializeSavedMemory(mem))
    expect(mem.hero?.city).toBe('strasbourg')
    g = open(mem, 'strasbourg', 'B1')
    until(g, () => g.state.node === 'roux_oi')
    expect(sayFree(g, 'Je voudrais un croissant.', 'fala')?.ok).toBe(true)
    expect(g.state.profile.fr.fala.demonstrado).toBe(1)
    runBot(g, step)
    expect(g.state.phase).toBe('fim')
    captureMemory(mem, g)
    const fr = structuredClone(mem.progresso.strasbourg)
    const profileFr = structuredClone(mem.profile.fr)
    // Viagem gratuita e instantânea (#597): nem exige saldo nem debita — volta com money = 0.
    g.state.hero.money = 0
    expect(travel(g.state.hero, world, 'freiburg').ok).toBe(true)
    expect(g.state.hero.money).toBe(0)
    captureMemory(mem, g)
    for (const level of ['A1', 'A2', 'B1'] as const) {
      mem = loadSavedMemory(serializeSavedMemory(mem))
      g = open(mem, 'freiburg', level)
      const seen = new Set(completedChallengeIds(g.city.id, g.state.flags))
      expect(newlyCompletedChallenges(g.city.id, g.state.flags, seen)).toEqual([])
      expect(g.state.evidence).toEqual(de.evidence)
      expect(g.state.savedByChallenge).toEqual(de.savedByChallenge)
      expect(g.state.profile.de).toEqual(profile)
      expect(g.state.profile.fr).toEqual(profileFr)
      expect(g.state.vocab.entries[word.key]).toEqual(srs)
      captureMemory(mem, g)
      expect(mem.progresso.freiburg.choiceReasons).toEqual(de.choiceReasons)
      expect(mem.progresso.strasbourg).toEqual(fr)
      expect(mem.level).toBe(level)
    }
    const fresh = resetCityVisit(mem, 'freiburg')
    g = open(fresh)
    captureMemory(fresh, g)
    expect(open(loadSavedMemory(serializeSavedMemory(fresh))).state.boat).toBe('antes')
    expect(fresh.progresso.strasbourg).toEqual(fr)
  })
  it('lex francês sem lex legado é estável no round-trip', () => {
    const mem = loadSavedMemory(null)
    const g = open(mem, 'strasbourg')
    saveWordInGame(g, 'le croissant')
    captureMemory(mem, g)
    const legacy = { ...mem, v: 2, lex: {} }
    const loaded = loadSavedMemory(JSON.stringify(legacy))
    expect(loaded.lex['le croissant']).toBeDefined()
    expect(loadSavedMemory(serializeSavedMemory(loaded))).toEqual(loaded)
  })
  it('bot não resolve armazenamento e termina ambas as cidades nos três níveis', () => {
    const accessor = vi.fn(() => { throw new Error('storage proibido') })
    const storage = memoryStorage(true, accessor)
    for (const city of ['freiburg', 'strasbourg']) for (const level of ['A1', 'A2', 'B1'] as const) {
      const mem = storage.load()
      const g = open(mem, city, level)
      expect(runBot(g, step).phase).toBe('fim')
      captureMemory(mem, g)
      storage.save(mem)
    }
    expect(accessor).not.toHaveBeenCalled()
    const main = readFileSync('src/main.ts', 'utf8')
    expect(main.match(/\blocalStorage\b/g)).toHaveLength(1)
    expect(main).toContain('memoryStorage(bot, () => localStorage)')
  })
})

it('grava e lê pelo adaptador normal, sem travar quando o armazenamento falha', () => {
  const values = new Map<string, string>()
  const getItem = vi.fn((key: string) => values.get(key) ?? null)
  const setItem = vi.fn((key: string, raw: string) => { values.set(key, raw) })
  const storage = memoryStorage(false, () => ({ getItem, setItem }))
  const mem = storage.load()
  const g = open(mem)
  until(g, () => g.state.boat === 'devolvido')
  captureMemory(mem, g)
  storage.save(mem)
  expect(getItem).toHaveBeenCalledWith('freiburg-memoria-v1')
  expect(setItem).toHaveBeenCalledWith('freiburg-memoria-v1', expect.any(String))
  expect(open(storage.load()).state.boat).toBe('devolvido')
  const unavailable = memoryStorage(false, () => { throw Error('indisponível') })
  expect(unavailable.load()).toEqual(loadSavedMemory(null))
  expect(() => unavailable.save(mem)).not.toThrow()
})

it('resgatar novamente após interrupção com barco na mão não duplica prêmio', () => {
  const mem = loadSavedMemory(null)
  const g = open(mem)
  until(g, () => g.state.boat === 'pego')
  const next = reopen(mem, g)
  expect(next.state.flags).toContain('resgate_recompensado')
  until(next, () => next.state.boat === 'fugindo' && next.state.flags.includes('ajudando'))
  const { xp, level } = next.state.hero
  next.state.player = { ...next.state.boats.find(b => !b.decoy)!.pos }
  expect(grab(next)).toBe(true)
  expect(next.state.hero).toMatchObject({ xp, level })
})

it('cache e SW ficam estritamente sob /jogo/', () => {
  for (const path of ['/jogo', '/jogo/', '/jogo/antigo/']) expect(isGameWorkerScope('https://idiomas.mnrs.com.br' + path)).toBe(true)
  for (const path of ['/', '/jogos/', '/jogo-antigo/', '/outro/jogo/']) expect(isGameWorkerScope('https://idiomas.mnrs.com.br' + path)).toBe(false)
  expect(isGameWorkerScope('inválido')).toBe(false)
  const config = readFileSync('deploy/nginx.conf', 'utf8')
  const locations = [...config.matchAll(/^\s*location\s+(?:=\s+)?([^\s{]+)/gm)].map(m => m[1])
  expect(locations.length).toBeGreaterThan(0)
  expect(locations.every(path => path === '/jogo' || path.startsWith('/jogo/'))).toBe(true)
  expect(config).toContain('no-cache, no-store, must-revalidate')
})

it('erro anterior e reinício parcial da padaria não liberam crédito na segunda tentativa', () => {
  const mem = loadSavedMemory(null)
  const g = open(mem)
  g.state.player = { ...g.map.anchors.hug! }
  step(g, 0.1)
  expect(sayFree(g, 'xyz')).toBeNull()
  const next = reopen(mem, g)
  next.state.player = { ...next.map.anchors.hug! }
  step(next, 0.1)
  expect(sayFree(next, 'Ich hätte gern eine Laugenstange.')?.ok).toBe(true)
  expect(scoreEvidence(next.state.evidence.at(-1)!).demonstrado).toBe(0)
  // O item escolhido ainda não foi entregue: trocar de nível não carrega o item parcial.
  const again = reopen(mem, next, 'A1')
  expect(again.state.flags.some(f => f.startsWith('item:'))).toBe(false)
  expect(runBot(again, step).phase).toBe('fim')
})

it('corrida recusada permanece encerrada e o cartão não força repetir', () => {
  const mem = loadSavedMemory(null)
  const g = open(mem)
  until(g, () => g.state.node === 'lena_rennen')
  choose(g, visibleChoices(g).find(c => c.set?.includes('rennen:nein'))!)
  const next = reopen(mem, g)
  expect(isChallengeDone(challengeById('corrida-baechle')!, next.state.flags)).toBe(true)
  expect(nextPendingChallenge(next.city.id, next.state.flags)?.id).toBe('freiburg-jonas-versao')
  const seen = new Set(completedChallengeIds(next.city.id, next.state.flags))
  expect(newlyCompletedChallenges(next.city.id, next.state.flags, seen)).toEqual([])
  const all = cityChallenges(next.city.id)
  const card = renderForecastCard({ challenge: challengeById('corrida-baechle')!, allChallenges: all, doneFlags: next.state.flags,
    level: next.state.level, lexicon: next.city.lexicon, reason: 'interesse', highlighted: false,
    cityName: next.city.name, destinations: cityProgressSummary(next.city.id).destinations })
  expect(card).toContain('data-missao-action="evidence"')
  expect(card).not.toContain('data-missao-action="start"')
  // Ao concluir também todos os demais moradores, o cartão oferece estação e nova visita.
  const allDoneFlags = [...new Set([...next.state.flags, ...all.flatMap(c => c.contexto.fimFlags?.[0] ? [c.contexto.fimFlags[0]] : [])])]
  expect(nextPendingChallenge(next.city.id, allDoneFlags)).toBeUndefined()
  const doneCard = renderForecastCard({ challenge: challengeById('corrida-baechle')!, allChallenges: all, doneFlags: allDoneFlags,
    level: next.state.level, lexicon: next.city.lexicon, reason: 'interesse', highlighted: false,
    cityName: next.city.name, destinations: cityProgressSummary(next.city.id).destinations })
  expect(doneCard).toContain('data-missao-action="station"')
  expect(doneCard).toContain('data-missao-action="new-visit"')
  next.state.player = { ...next.state.posAtividade.lena }
  step(next, 0.1)
  expect(next.state.node).toBeNull()
})

it('save inconsistente não inventa conclusão de corrida nem evidência autônoma', () => {
  const mem = loadSavedMemory(JSON.stringify({ v: 3, progresso: { freiburg: {
    flags: ['venceu', 'rennen_aberto'], evidence: [{ challengeId: 'freiburg-barco-escuta', lang: 'de',
      skill: 'leitura', ok: true, firstTry: true, assists: ['desconhecida'], t: 1 }]
  } } }))
  const g = open(mem)
  expect(g.state.flags).not.toContain('venceu')
  expect(scoreEvidence(g.state.evidence[0]).demonstrado).toBe(0)
  expect(loadSavedMemory(serializeSavedMemory(mem))).toEqual(mem)
})

it('falha transitória de leitura não permite substituir o save desconhecido por vazio', () => {
  const setItem = vi.fn()
  const storage = memoryStorage(false, () => ({
    getItem: () => { throw Error('leitura indisponível') }, setItem,
  }))
  const mem = storage.load()
  storage.save(mem)
  expect(setItem).not.toHaveBeenCalled()
})

it('resetCityVisit limpa progresso e world da cidade alvo sem perder Strasbourg, diário nem perfil (#18 + #21)', () => {
  const mem = loadSavedMemory(null, 10_000)
  const gf = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'A2', { freeExplore: true, now: 10_000 }, rpg)
  gf.state.flags.push('devolvido', 'amiga', 'hanna:feito')
  gf.state.boat = 'devolvido'
  gf.state.completedStorylets.push('lena-barco', 'hanna-feira')
  gf.state.npcMemory.hanna = { affinity: 2, tags: ['cortes'], priceDelta: -50, clues: [], completed: ['hanna-feira'], interactions: 1 }
  captureMemory(mem, gf)
  const gs = newGame(world.cities.strasbourg.content, world.cities.strasbourg.map, 'A2', { hero: mem.hero, freeExplore: true, now: 11_000 }, rpg)
  gs.state.flags.push('roux')
  gs.state.completedStorylets.push('roux-croissant')
  captureMemory(mem, gs)

  const fresh = resetCityVisit(mem, 'freiburg')
  expect(fresh.progresso.freiburg).toBeUndefined()
  expect(fresh.world?.freiburg).toBeUndefined()
  expect(fresh.progresso.strasbourg?.flags).toContain('roux')
  expect(fresh.world?.strasbourg?.completedStorylets).toContain('roux-croissant')
  expect(fresh.lenaAmiga).toBe(true)

  const reloaded = loadSavedMemory(serializeSavedMemory(fresh), 12_000)
  const replay = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'A2', {
    lenaAmiga: reloaded.lenaAmiga, hero: reloaded.hero, profile: reloaded.profile,
    vocab: reloaded.vocab, progress: reloaded.progresso.freiburg, world: reloaded.world, freeExplore: true, now: 12_000,
  }, rpg)
  expect(replay.state.boat).toBe('antes')
  expect(replay.state.flags).toEqual(['amiga'])
  expect(replay.state.npcMemory).toEqual({})
})
