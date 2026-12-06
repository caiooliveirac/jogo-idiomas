// Compatibilidade de save v3 entre #21 (mundo não linear), #47 (encomendas) e #48 (bis do Théo),
// além de prova de retrocompatibilidade v1/v2/v3 e conclusão do robô (runBot) na escala humana (1,45 m/s).
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { LEVELS } from './types.ts'
import { runBot } from './bot.ts'
import { newGame, step } from './game.ts'
import { confirmReturn, startOrder } from './encomendas.ts'
import { migrate, SAVE_VERSION, saveV } from './pedagogia.ts'
import { resolveNpcNode } from './storylets.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

describe('compatibilidade de save v3 (#21, #47, #48) e retrocompatibilidade v1/v2', () => {
  it('migra saves v1 e v2 para v3 sem perder dados e sem fabricar proficiência demonstrada', () => {
    const rawV1 = JSON.stringify({
      visitas: 2,
      lenaAmiga: true,
      lex: {
        'die Brezel': { heard: 3, understood: 2, said: 1, last: 500 },
        'le croissant': { heard: 2, understood: 1, said: 1, last: 600 },
      },
      hero: { city: 'freiburg', xp: 90, items: { brezel: 1, croissant: 1 } },
    })
    const m1 = loadSavedMemory(rawV1, 5000)
    expect(m1.v).toBe(SAVE_VERSION)
    expect(m1.progresso.freiburg?.boat).toBe('devolvido')
    expect(m1.progresso.freiburg?.flags).toContain('padaria')
    expect(m1.progresso.strasbourg?.flags).toContain('roux')
    expect(m1.profile.de?.leitura.demonstrado ?? 0).toBe(0)
    expect(m1.profile.fr?.leitura.demonstrado ?? 0).toBe(0)
    expect(loadSavedMemory(serializeSavedMemory(m1), 5000)).toEqual(m1)

    const rawV2 = JSON.stringify({
      v: 2,
      visitas: 1,
      lenaAmiga: true,
      level: 'B1',
      hero: {
        city: 'freiburg',
        xp: 60,
        items: { brezel: 1, schiffle: 1 },
        itemProvenance: {
          schiffle: [{ city: 'freiburg', npc: 'lena', story: 'Corrida no Bächle' }],
        },
      },
      profile: {
        de: {
          leitura: { demonstrado: 1, exposicao: 2, ultimo: 4000 },
          escuta: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          escrita: { demonstrado: 1, exposicao: 1, ultimo: 4000 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 0, exposicao: 1, ultimo: 4000 },
        },
      },
      vocab: { v: 1, entries: {} },
      interesses: ['livros'],
      world: {
        freiburg: {
          flags: ['devolvido', 'hanna:feito'],
          completedStorylets: ['lena-barco', 'hanna-feira'],
          npcMemory: {
            hanna: { affinity: 2, tags: ['cortes'], priceDelta: -50, clues: [], completed: ['hanna-feira'], interactions: 1 },
          },
        },
      },
    })
    const m2 = loadSavedMemory(rawV2, 6000)
    expect(m2.v).toBe(3)
    expect(m2.profile.de.leitura.demonstrado).toBe(1)
    expect(m2.profile.de.escrita.demonstrado).toBe(1)
    expect(m2.world?.freiburg?.npcMemory.hanna.priceDelta).toBe(-50)
    expect(m2.hero?.itemProvenance?.schiffle?.[0]?.npc).toBe('lena')
    expect(loadSavedMemory(serializeSavedMemory(m2), 6000)).toEqual(m2)
  })

  it('preserva integralmente fixture real de save v3 da missão #47 (orders Weber/Henri/Hug) em round-trip', () => {
    const fixture47 = {
      v: 3,
      visitas: 2,
      lenaAmiga: false,
      level: 'B1',
      lex: {},
      hero: {
        city: 'freiburg',
        xp: 120,
        level: 2,
        money: 3000,
        job: 'mercador',
        skills: ['pechinchar'],
        items: { 'carta-weber': 1, 'livro-alsacia': 1, 'bestellzettel-hug': 1, 'stempelkarte-hug': 1 },
        collection: ['recado-henri'],
        friends: ['Herr Weber', 'Henri', 'Frau Hug'],
        stats: { escuta: 2, fala: 1, folego: 0, cultura: 3 },
      },
      profile: {
        de: {
          leitura: { demonstrado: 2, exposicao: 2, ultimo: 9000 },
          escuta: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          escrita: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 0, exposicao: 1, ultimo: 9000 },
        },
        fr: {
          leitura: { demonstrado: 1, exposicao: 1, ultimo: 8500 },
          escuta: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          escrita: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 0, exposicao: 0, ultimo: 0 },
        },
      },
      vocab: { v: 1, entries: {} },
      interesses: ['livros'],
      progresso: {
        freiburg: {
          flags: ['weber:feito', 'pista:strasbourg-livro', 'weber:entregue', 'pista:weber-entregue', 'hug-encomenda:pista', 'hug-encomenda:entregue', 'hug-encomenda:concluida'],
          boat: 'antes',
          evidence: [],
          savedByChallenge: {},
          choiceReasons: {},
        },
        strasbourg: {
          flags: ['pista:freiburg-recado-henri', 'henri'],
          boat: 'antes',
          evidence: [],
          savedByChallenge: {},
          choiceReasons: {},
        },
      },
      orders: {
        'weber-alsacia': {
          orderId: 'weber-alsacia',
          variantId: 'pedido-ponte',
          stage: 'concluida',
          inspectedOptions: ['edicao-ponte', 'edicao-catedral'],
          clueConsultCount: 1,
          wrongAttempts: 0,
          mistakes: 0,
          firstTry: true,
          deliveredFirstTry: true,
          chosenOptionId: 'edicao-ponte',
          clueAssists: [],
          counterAssists: [],
          audioVerified: {},
          writtenSeen: { clue: true, counter: true },
          rewarded: { clue: true, counter: true, return: true },
          completedVariants: ['pedido-ponte'],
          updatedAt: 9000,
        },
        'hug-padaria': {
          orderId: 'hug-padaria',
          variantId: 'pedido-levar',
          stage: 'concluida',
          inspectedOptions: ['embrulho-levar', 'embrulho-servir'],
          clueConsultCount: 1,
          wrongAttempts: 0,
          mistakes: 0,
          firstTry: true,
          deliveredFirstTry: true,
          chosenOptionId: 'embrulho-levar',
          clueAssists: [],
          counterAssists: [],
          audioVerified: {},
          writtenSeen: { clue: true, counter: true },
          rewarded: { clue: true, counter: true, return: true },
          completedVariants: ['pedido-levar'],
          updatedAt: 9100,
        },
      },
    }

    const loaded = loadSavedMemory(JSON.stringify(fixture47), 9500)
    expect(loaded.v).toBe(3)
    expect(loaded.orders?.['weber-alsacia']).toMatchObject({
      variantId: 'pedido-ponte',
      stage: 'concluida',
      completedVariants: ['pedido-ponte'],
      rewarded: { clue: true, counter: true, return: true },
    })
    expect(loaded.orders?.['hug-padaria']).toMatchObject({
      variantId: 'pedido-levar',
      stage: 'concluida',
      completedVariants: ['pedido-levar'],
    })
    expect(loaded.profile.de.leitura.demonstrado).toBe(2)
    expect(loaded.profile.fr.leitura.demonstrado).toBe(1)

    // Round-trip completo via saveV/migrate e jogo real sem duplicação de recompensas.
    const roundTripped = loadSavedMemory(serializeSavedMemory(loaded), 9600)
    expect(roundTripped).toEqual(loaded)

    const g = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'B1', { ...roundTripped, freeExplore: true, now: 9600 }, rpg)
    const weberOrder = ORDERS.find(o => o.id === 'weber-alsacia')!
    const hugOrder = ORDERS.find(o => o.id === 'hug-padaria')!
    const xpBefore = g.state.hero.xp
    expect(confirmReturn(g, weberOrder).rewardGranted).toBe(false)
    expect(startOrder(g, hugOrder, { variantId: 'pedido-servir' }).rewardGranted).toBe(false)
    expect(g.state.hero.xp).toBe(xpBefore)
    expect(resolveNpcNode(g.state, g.city, 'weber')).toBeNull()
  })

  it('preserva fixture real de save v3 da missão #48 (memória única de Théo, cancao-alsacia, bis concluído e procedência)', () => {
    const fixture48 = {
      v: 3,
      visitas: 1,
      lenaAmiga: true,
      level: 'A2',
      lex: {},
      hero: {
        city: 'strasbourg',
        xp: 55,
        level: 1,
        money: 1010,
        job: 'viajante',
        skills: [],
        items: {},
        collection: ['cancao-alsacia'],
        friends: ['Lena', 'Théo'],
        stats: { escuta: 2, fala: 1, folego: 0, cultura: 2 },
        itemProvenance: {
          'cancao-alsacia': [{ city: 'strasbourg', npc: 'theo', story: 'Encontro musical no Quai de l’Ill', note: 'Valsa alsaciana' }],
        },
      },
      profile: {
        fr: {
          leitura: { demonstrado: 1, exposicao: 2, ultimo: 7000 },
          escuta: { demonstrado: 1, exposicao: 1, ultimo: 7200 },
          fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          escrita: { demonstrado: 1, exposicao: 1, ultimo: 7100 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 0, exposicao: 0, ultimo: 0 },
        },
      },
      vocab: { v: 1, entries: {} },
      interesses: ['musica'],
      progresso: {
        strasbourg: {
          flags: [
            'theo', 'theo:estilo-valsa', 'theo:ouviu', 'pista:freiburg-musica-alsacia',
            'theo:bis-concluido', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:dedicatoria:melodia',
          ],
          boat: 'antes',
          evidence: [{
            challengeId: 'strasbourg-theo-bis', lang: 'fr', skill: 'escuta',
            ok: true, firstTry: true, assists: ['nenhuma'], t: 7200,
          }],
          savedByChallenge: {},
          choiceReasons: { 'strasbourg-theo-bis': 'interesse' },
        },
      },
      world: {
        strasbourg: {
          flags: ['theo', 'theo:estilo-valsa', 'theo:ouviu', 'pista:freiburg-musica-alsacia'],
          completedStorylets: ['theo-encontro'],
          npcMemory: {
            theo: { affinity: 1, tags: ['musica'], priceDelta: 0, clues: ['pista:freiburg-musica-alsacia'], completed: ['theo-encontro'], interactions: 1 },
          },
        },
      },
      diary: {
        v: 1,
        entries: [{
          id: 'pista:freiburg-musica-alsacia',
          city: 'strasbourg',
          targetCity: 'freiburg',
          kind: 'viagem',
          title: 'Canção alsaciana do Théo',
          detail: 'Levar a lembrança musical para a Münsterplatz.',
          npcId: 'theo',
          t: 7000,
          resolved: false,
        }],
      },
    }

    const loaded = loadSavedMemory(JSON.stringify(fixture48), 8000)
    expect(loaded.v).toBe(3)
    expect(loaded.progresso.strasbourg?.flags).toEqual(expect.arrayContaining([
      'theo', 'theo:estilo-valsa', 'theo:ouviu', 'pista:freiburg-musica-alsacia',
      'theo:bis-concluido', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:dedicatoria:melodia',
    ]))
    expect(loaded.world?.strasbourg?.flags).toEqual(expect.arrayContaining([
      'theo', 'theo:estilo-valsa', 'theo:ouviu', 'theo:bis-concluido', 'theo:dedicatoria:melodia',
    ]))
    expect(loaded.hero?.collection).toContain('cancao-alsacia')
    expect(loaded.hero?.itemProvenance?.['cancao-alsacia']?.[0]).toMatchObject({ city: 'strasbourg', npc: 'theo' })
    expect(loaded.diary?.entries.some(e => e.id === 'pista:freiburg-musica-alsacia')).toBe(true)
    expect(loaded.profile.fr.escuta.demonstrado).toBe(1)

    // Round-trip idempotente.
    expect(loadSavedMemory(serializeSavedMemory(loaded), 8000)).toEqual(loaded)

    // No mundo integrado, Théo reconhece o encontro já concluído (theo_retorno, sem pagar de novo).
    const g = newGame(world.cities.strasbourg.content, world.cities.strasbourg.map, 'A2', { ...loaded, freeExplore: true, now: 8000 }, rpg)
    expect(resolveNpcNode(g.state, g.city, 'theo')).toBe('theo_retorno')
    expect(g.state.flags).toContain('theo:estilo-valsa')
    expect(g.state.flags).not.toContain('theo:estilo-alegre')

    // Nova visita em Strasbourg preserva a memória irrepetível do Théo (#48).
    const reset = resetCityVisit(loaded, 'strasbourg')
    expect(reset.progresso.strasbourg?.flags).toEqual(expect.arrayContaining([
      'theo', 'theo:estilo-valsa', 'theo:ouviu', 'theo:bis-concluido', 'theo:dedicatoria:melodia',
    ]))
    expect(reset.world?.strasbourg?.completedStorylets).toContain('theo-encontro')
    expect(reset.diary?.entries.some(e => e.id === 'pista:freiburg-musica-alsacia')).toBe(true)
  })

  it('sanitiza flags transitórias de bis interrompido (#48) e impede estilos duplicados de Théo sem perder progresso', () => {
    const interrupted = migrate({
      v: 3,
      visitas: 1,
      lenaAmiga: false,
      lex: {},
      profile: {
        fr: {
          leitura: { demonstrado: 1, exposicao: 1, ultimo: 1000 },
          escuta: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          escrita: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 0, exposicao: 0, ultimo: 0 },
        },
      },
      vocab: { v: 1, entries: {} },
      interesses: [],
      progresso: {
        strasbourg: {
          flags: [
            'theo', 'theo:estilo-valsa', 'theo:estilo-alegre', 'theo:ouviu', 'pista:freiburg-musica-alsacia',
            'theo:bis-repetir', 'theo:bis-surpreender', 'theo:bis-tocou-valsa', 'theo:bis-tocou-alegre',
            'theo:dedicatoria:melodia',
          ],
          boat: 'antes',
          evidence: [],
          savedByChallenge: {},
          choiceReasons: {},
        },
      },
      world: {
        strasbourg: {
          flags: ['theo', 'theo:estilo-alegre', 'theo:bis-repetir', 'theo:dedicatoria:melodia'],
          completedStorylets: ['theo-encontro'],
          npcMemory: { theo: { affinity: 1, tags: [], priceDelta: 0, clues: [], completed: ['theo-encontro'], interactions: 1 } },
        },
      },
    })

    for (const flagList of [interrupted.progresso.strasbourg?.flags ?? [], interrupted.world?.strasbourg?.flags ?? []]) {
      expect(flagList).toContain('theo')
      expect(flagList).toContain('theo:estilo-valsa')
      expect(flagList).toContain('theo:ouviu')
      expect(flagList).not.toContain('theo:estilo-alegre')
      expect(flagList).not.toContain('theo:bis-repetir')
      expect(flagList).not.toContain('theo:bis-surpreender')
      expect(flagList).not.toContain('theo:bis-tocou-valsa')
      expect(flagList).not.toContain('theo:bis-tocou-alegre')
      expect(flagList.some(f => f.startsWith('theo:dedicatoria:'))).toBe(false)
    }
    expect(interrupted.progresso.strasbourg?.flags).toContain('pista:freiburg-musica-alsacia')
    expect(interrupted.profile.fr.leitura.demonstrado).toBe(1)
    expect(migrate(saveV(interrupted))).toEqual(interrupted)
  })

  it('save v3 combinado (#21 + #47 + #48) sobrevive a captureMemory + serialize + reload sem perda', () => {
    const combined = loadSavedMemory(JSON.stringify({
      v: 3,
      visitas: 3,
      lenaAmiga: true,
      level: 'B1',
      lex: {},
      hero: {
        city: 'freiburg',
        xp: 180,
        level: 3,
        money: 2450,
        job: 'investigador',
        skills: ['versoes', 'contradicao'],
        items: { 'carta-weber': 1, 'livro-alsacia': 1, 'bestellzettel-hug': 1 },
        collection: ['recado-henri', 'cancao-alsacia'],
        friends: ['Lena', 'Herr Weber', 'Henri', 'Théo'],
        stats: { escuta: 4, fala: 3, folego: 3, cultura: 4 },
        itemProvenance: {
          'livro-alsacia': [{ city: 'freiburg', npc: 'weber', story: 'A edição errada' }],
          'cancao-alsacia': [{ city: 'strasbourg', npc: 'theo', story: 'Encontro no Quai de l’Ill' }],
        },
      },
      profile: {
        de: {
          leitura: { demonstrado: 3, exposicao: 4, ultimo: 10000 },
          escuta: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          escrita: { demonstrado: 2, exposicao: 2, ultimo: 10000 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 1, exposicao: 2, ultimo: 10000 },
        },
        fr: {
          leitura: { demonstrado: 2, exposicao: 2, ultimo: 10000 },
          escuta: { demonstrado: 1, exposicao: 1, ultimo: 10000 },
          fala: { demonstrado: 1, exposicao: 1, ultimo: 10000 },
          escrita: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
          vocabulario: { demonstrado: 0, exposicao: 0, ultimo: 0 },
        },
      },
      vocab: { v: 1, entries: {} },
      interesses: ['livros', 'musica'],
      progresso: {
        freiburg: {
          flags: ['devolvido', 'amiga', 'padaria', 'weber:feito', 'weber:entregue', 'pista:weber-entregue', 'hug-encomenda:pista'],
          boat: 'devolvido',
          evidence: [],
          savedByChallenge: {},
          choiceReasons: {},
        },
        strasbourg: {
          flags: ['henri', 'pista:freiburg-recado-henri', 'theo', 'theo:estilo-alegre', 'theo:ouviu', 'pista:freiburg-musica-alsacia'],
          boat: 'antes',
          evidence: [],
          savedByChallenge: {},
          choiceReasons: {},
        },
      },
      world: {
        freiburg: {
          flags: ['devolvido', 'amiga', 'padaria', 'hanna:feito', 'weber:feito', 'weber:entregue'],
          completedStorylets: ['lena-barco', 'hug-padaria', 'hanna-feira', 'weber-encomenda'],
          npcMemory: {
            hanna: { affinity: 2, tags: ['cortes'], priceDelta: -50, clues: [], completed: ['hanna-feira'], interactions: 2 },
            weber: { affinity: 3, tags: [], priceDelta: 0, clues: ['pista:strasbourg-livro'], completed: ['weber-encomenda'], interactions: 2 },
          },
        },
        strasbourg: {
          flags: ['henri', 'theo', 'theo:estilo-alegre', 'theo:ouviu', 'pista:freiburg-musica-alsacia'],
          completedStorylets: ['henri-encontro', 'theo-encontro'],
          npcMemory: {
            henri: { affinity: 1, tags: ['cortes'], priceDelta: 0, clues: ['pista:freiburg-recado-henri'], completed: ['henri-encontro'], interactions: 1 },
            theo: { affinity: 1, tags: [], priceDelta: 0, clues: ['pista:freiburg-musica-alsacia'], completed: ['theo-encontro'], interactions: 1 },
          },
        },
      },
      diary: {
        v: 1,
        entries: [
          { id: 'pista:strasbourg-livro', city: 'freiburg', targetCity: 'strasbourg', kind: 'viagem', title: 'Livro com Henri', detail: 'Entregue.', npcId: 'weber', t: 9000, resolved: true },
          { id: 'pista:freiburg-musica-alsacia', city: 'strasbourg', targetCity: 'freiburg', kind: 'viagem', title: 'Canção do Théo', detail: 'Alegre.', npcId: 'theo', t: 9500, resolved: false },
        ],
      },
      orders: {
        'weber-alsacia': {
          orderId: 'weber-alsacia',
          variantId: 'pedido-ponte',
          stage: 'concluida',
          inspectedOptions: ['edicao-ponte'],
          clueConsultCount: 1,
          wrongAttempts: 0,
          mistakes: 0,
          firstTry: true,
          deliveredFirstTry: true,
          chosenOptionId: 'edicao-ponte',
          clueAssists: [],
          counterAssists: [],
          audioVerified: {},
          writtenSeen: { clue: true, counter: true },
          rewarded: { clue: true, counter: true, return: true },
          completedVariants: ['pedido-ponte'],
          updatedAt: 9800,
        },
      },
    }), 10_000)

    const g = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'B1', { ...combined, freeExplore: true, now: 10_000 }, rpg)
    captureMemory(combined, g)
    const reloaded = loadSavedMemory(serializeSavedMemory(combined), 10_500)

    expect(reloaded.v).toBe(3)
    expect(reloaded.progresso.freiburg?.boat).toBe('devolvido')
    expect(reloaded.progresso.strasbourg?.flags).toContain('theo:estilo-alegre')
    expect(reloaded.world?.freiburg?.npcMemory.hanna.priceDelta).toBe(-50)
    expect(reloaded.world?.strasbourg?.completedStorylets).toContain('theo-encontro')
    expect(reloaded.diary?.entries).toHaveLength(2)
    expect(reloaded.orders?.['weber-alsacia']?.stage).toBe('concluida')
    expect(reloaded.hero?.itemProvenance?.['livro-alsacia']?.[0]?.npc).toBe('weber')
    expect(reloaded.hero?.itemProvenance?.['cancao-alsacia']?.[0]?.npc).toBe('theo')
    expect(reloaded.profile.de.leitura.demonstrado).toBe(3)
    expect(reloaded.profile.fr.escuta.demonstrado).toBe(1)
  })
})

describe('runBot na escala humana (1,45 m/s andar / 4,5 m/s perseguição)', () => {
  it('completa Freiburg e Strasbourg em A1, A2 e B1 sem erro e sem estourar maxT', () => {
    for (const cityId of ['freiburg', 'strasbourg'] as const) {
      const { content, map } = world.cities[cityId]
      for (const level of LEVELS) {
        const g = newGame(content, map, level, { now: 1000 }, rpg)
        const s = runBot(g, step)
        expect(s.phase, `${cityId}/${level}`).toBe('fim')
        expect(s.t, `${cityId}/${level}`).toBeLessThan(600)
        expect(s.stats.mistakes, `${cityId}/${level}`).toBe(0)
        if (cityId === 'freiburg') {
          expect(s.boat, `${cityId}/${level}`).toBe('devolvido')
          expect(s.flags, `${cityId}/${level}`).toEqual(expect.arrayContaining(['devolvido', 'padaria']))
        } else {
          expect(s.flags, `${cityId}/${level}`).toContain('roux')
        }
      }
    }
  })
})

it('saveV já grava a reconciliação de world/progresso e guardas de Théo repartidas, sem depender de nova migração', () => {
  const mem = loadSavedMemory(null, 1000)
  const split = {
    ...mem,
    progresso: {
      strasbourg: {
        flags: ['theo:ouviu', 'theo:bis-recompensado'],
        boat: 'antes' as const, evidence: [], savedByChallenge: {}, choiceReasons: {},
      },
    },
    world: {
      ' Freiburg ': {
        flags: ['devolvido', 'pista:strasbourg-livro'], completedStorylets: ['lena-barco'], npcMemory: {},
      },
      ' Strasbourg ': {
        flags: ['theo:estilo-alegre', 'theo:bis-tocou-alegre', 'theo:bis-repetir', 'theo:dedicatoria:roux'],
        completedStorylets: ['theo-encontro'], npcMemory: {},
        challengeAssists: { 'strasbourg-theo-bis': ['painel' as const] },
      },
    },
  }
  const raw = saveV(split)
  const disk = JSON.parse(raw)
  expect(disk.progresso.freiburg).toMatchObject({ boat: 'devolvido', flags: expect.arrayContaining(['devolvido', 'pista:strasbourg-livro']) })
  expect(disk.progresso.strasbourg.flags).toEqual(expect.arrayContaining([
    'theo', 'theo:ouviu', 'theo:estreia-recompensada', 'theo:bis-concluido', 'theo:bis-recompensado',
    'theo:estilo-alegre', 'theo:bis-tocou-alegre', 'theo:bis-repetir', 'theo:dedicatoria:roux',
  ]))
  expect(disk.progresso.strasbourg.challengeAssists).toEqual({ 'strasbourg-theo-bis': ['painel'] })
  expect(disk.progresso.strasbourg.evidence).toEqual([])
  expect(disk.profile).toEqual({})
  expect(disk.hero).toBeUndefined()
  const restored = loadSavedMemory(raw, 1000)
  expect(restored).toEqual(disk)
  const { content, map } = world.cities.strasbourg
  const g = newGame(content, map, 'A1', { ...restored, freeExplore: true }, rpg)
  expect(resolveNpcNode(g.state, g.city, 'theo')).toBe('theo_retorno')
  expect(g.state.hero.xp).toBe(0)
  expect(g.state.evidence).toEqual([])
})
