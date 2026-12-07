// Testes da cena declarativa "O bis à beira do Ill" em Strasbourg (issue #52):
// estreia, retorno na mesma sessão e após save/reload, 4 combinações de bis, dedicatória
// com procedência, anti-multiplicação, compatibilidade com save do PR #46, caminhabilidade
// e integridade pedagógica (zero evidência falsa de escuta).
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { rpg } from '../content/rpg.ts'
import { chooseOption, inspectOption, startOrder } from './encomendas.ts'
import {
  choose,
  hint,
  leaveConversation,
  setNpcFocus,
  triggerProfessionAction,
  newGame,
  npcPos,
  objectivePos,
  PLAYER_SPEED,
  sayFree,
  setTarget,
  step,
  visibleChoices,
  visibleMotifs,
  walkTo,
  type Game,
} from './game.ts'
import { dist, isBlocked } from './map.ts'
import { applyReward, getItemProvenance, newHero, normalizeHero } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'
import {
  captureMemory,
  loadSavedMemory,
  resetCityVisit,
  serializeSavedMemory,
  type SavedState,
} from '../ui/pedagogia-bridge.ts'

const SPOT = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!

function openFromMem(mem: SavedState, level: Level, now = 10_000): Game {
  return newGame(
    strasbourg,
    strasbourgMapa,
    level,
    {
      hero: mem.hero ? { ...mem.hero, city: 'strasbourg' } : undefined,
      lenaAmiga: mem.lenaAmiga,
      profile: mem.profile,
      vocab: mem.vocab,
      progress: mem.progresso.strasbourg,
      progresso: mem.progresso,
      orders: mem.orders,
      world: mem.world,
      diary: mem.diary,
      freeExplore: true,
      now,
    },
    rpg,
  )
}

function approachSpot(g: Game) {
  g.state.player = { ...SPOT.at }
  step(g, 0.1)
}

function leaveAndReturn(g: Game) {
  // Afasta mais de TALK_RADIUS + 1.5 (4,1 m) para limpar closedNear e volta na mesma sessão.
  g.state.player = { x: SPOT.at.x, z: SPOT.at.z - 5.0 }
  expect(dist(g.state.player, SPOT.at)).toBeGreaterThan(4.1)
  step(g, 0.1)
  expect(g.state.closedNear).toBeNull()
  approachSpot(g)
}

function saveAndReopen(mem: SavedState, g: Game, level: Level = g.state.level): { mem: SavedState; g: Game } {
  captureMemory(mem, g)
  const reloaded = loadSavedMemory(serializeSavedMemory(mem), 20_000)
  return { mem: reloaded, g: openFromMem(reloaded, level, 20_000) }
}

function pickByFlag(g: Game, flagName: string) {
  const c = visibleChoices(g).find(x => x.ok && !x.info && x.set?.includes(flagName))
  expect(c, `escolha com flag ${flagName} em ${g.state.level}/${g.state.node}`).toBeDefined()
  choose(g, c!)
}

function shownFrench(g: Game) {
  return g.state.shown.map(l => l.de).join(' ')
}

function assertNoListeningEvidence(g: Game) {
  expect(g.state.profile.fr.escuta.demonstrado).toBe(0)
  expect(g.state.profile.fr.escuta.exposicao).toBe(0)
  expect(g.state.evidence.filter(e => e.skill === 'escuta')).toEqual([])
}

describe('O bis à beira do Ill — invariantes estruturais e caminhabilidade', () => {
  it('não duplica Théo em strasbourg.npcs e usa o estojo de acordeão como ponto de exploração', () => {
    expect(strasbourg.npcs.filter(n => n.id === 'theo' || n.who === 'theo')).toHaveLength(1)
    expect(strasbourg.npcs[0].id).toBe('roux')
    expect(strasbourg.npcs.map(n => n.id)).toEqual(['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'marguerite', 'camille', 'theo'])
    expect(SPOT).toBeDefined()
    expect(SPOT.kind).toBe('estojo-acordeao')
    expect(SPOT.doneFlag).toBe('theo:bis-concluido')
    expect(strasbourg.speakers.theo).toBe('Théo')
    expect(strasbourgMapa.props.some(p => p.kind === 'estojo' && p.x === SPOT.at.x && p.z === SPOT.at.z)).toBe(true)
    expect(isBlocked(strasbourgMapa, SPOT.at)).toBe(false)
  })

  it('caminhabilidade: anda de anchors.start até o estojo sem ficar preso (escala humana 1,45 m/s e entry north) e abre theo_estreia', () => {
    const rouxBox = strasbourgMapa.boxes.find(b => b.name === 'Boulangerie Roux')
    expect(PLAYER_SPEED).toBe(1.45)
    expect(rouxBox?.entry).toBe('north')
    expect(rouxBox?.floors).toBe(3)

    // Sem colisão entre o estojo à beira do Ill (12.5, 19.6) e o balcão de Henri (-14, 11.5)
    const weber = ORDERS.find(o => o.id === 'weber-alsacia')!
    expect(dist(SPOT.at, weber.counterPoint.at)).toBeGreaterThan(20)
    expect(isBlocked(strasbourgMapa, SPOT.at)).toBe(false)
    expect(isBlocked(strasbourgMapa, weber.counterPoint.at)).toBe(false)

    // Caminhada direta por toque (setTarget) a 1,45 m/s saindo de anchors.start sem travar no vestíbulo norte da Boulangerie Roux
    const g = newGame(strasbourg, strasbourgMapa, 'A1', {}, rpg)
    expect(npcPos(g, 'estojo-ill')).toEqual(SPOT.at)
    setTarget(g, SPOT.at)
    let steps = 0
    for (; steps < 2400 && g.state.phase === 'explorar'; steps++) {
      step(g, 1 / 30)
    }
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.node).toBe('theo_estreia')
    expect(g.state.talking).toBe('estojo-ill')
    expect(steps).toBeLessThan(2400)

    // Rota pedestre (walkTo, motor da #47) saindo de anchors.start após concluir Roux também chega ao estojo
    const gRoute = newGame(strasbourg, strasbourgMapa, 'A1', {}, rpg)
    gRoute.state.flags.push('roux')
    walkTo(gRoute, SPOT.at)
    let routeSteps = 0
    for (; routeSteps < 1200 && gRoute.state.phase === 'explorar'; routeSteps++) {
      step(gRoute, 1 / 30)
    }
    expect(gRoute.state.phase).toBe('dialogo')
    expect(gRoute.state.node).toBe('theo_estreia')
    expect(gRoute.state.talking).toBe('estojo-ill')
    expect(routeSteps).toBeLessThan(1200)
  })

  it('objectivePos e hint priorizam moradores pendentes, depois estojo de Théo e por fim a estação Gare', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A2', {}, rpg)
    expect(objectivePos(g)).toEqual(strasbourg.npcs[0].at)
    expect(hint(g)).toContain('Madame Roux')

    // Conclui moradores da praça: próximo objetivo passa a ser o estojo à beira do Ill
    g.state.flags.push('roux', 'henri', 'camille', 'theo')
    expect(objectivePos(g)).toEqual(SPOT.at)
    expect(hint(g)).toContain(SPOT.label)

    // Andar a partir da banca da Madame Roux até o estojo chega sem ficar preso
    g.state.player = { ...strasbourg.npcs[0].at }
    setTarget(g, objectivePos(g))
    for (let i = 0; i < 600 && g.state.phase === 'explorar'; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('theo_estreia')

    // Depois do bis concluído, aponta para a estação Gare
    g.state.phase = 'explorar'
    g.state.node = null
    g.state.flags.push('theo:bis-concluido')
    expect(objectivePos(g)).toEqual(strasbourgMapa.stations![0].at)
    expect(hint(g)).toContain('estação de trem')
  })
})

describe('O bis à beira do Ill — percursos completos em A1, A2 e B1', () => {
  for (const level of LEVELS) {
    it(`${level}: Percurso 1 — valsa → fechar e reabrir (save/reload) → repetir → dedicar + releitura`, () => {
      let mem = loadSavedMemory(null, 10_000)
      let g = openFromMem(mem, level, 10_000)

      // 1ª visita (estreia)
      approachSpot(g)
      expect(g.state.node).toBe('theo_estreia')
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['valsa', 'alegre'])
      pickByFlag(g, 'theo:estilo-valsa')

      expect(g.state.node).toBe('theo_estreia_som')
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['valsa'])
      expect(shownFrench(g)).toMatch(/valse/i)
      pickByFlag(g, 'theo:ouviu')

      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toEqual(expect.arrayContaining(['theo:estilo-valsa', 'theo', 'theo:ouviu', 'theo:estreia-recompensada']))
      expect(g.state.hero.collection).toContain('cancao-alsacia')
      expect(g.state.hero.friends['Théo']).toBe(1)

      // Fechar e reabrir (save/reload)
      ;({ mem, g } = saveAndReopen(mem, g, level))
      approachSpot(g)
      expect(g.state.node).toBe('theo_bis_retorno')
      expect(shownFrench(g)).toMatch(/valse/i)
      expect(shownFrench(g)).toMatch(/répète|reprenne|surprend|surprenne/i)
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['valsa', 'alegre'])

      // Escolhe repetir a valsa
      pickByFlag(g, 'theo:bis-repetir')
      expect(g.state.node).toBe('theo_bis_tocar')
      expect(g.state.flags).toContain('theo:bis-tocou-valsa')
      expect(shownFrench(g)).toContain('« Valse du Quai de l’Ill »')
      expect(visibleMotifs(g)).toEqual([{ id: 'valsa', label: '« Valse du Quai de l’Ill »', if: 'theo:bis-tocou-valsa' }])

      // Dedica a Madame Roux
      pickByFlag(g, 'theo:dedicatoria:roux')
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toEqual(expect.arrayContaining(['theo:dedicatoria:roux', 'theo:bis-concluido', 'theo:bis-recompensado']))
      expect(g.state.hero.items['dedicatoria-ill']).toBe(1)
      expect(getItemProvenance(g.state.hero, 'dedicatoria-ill')).toEqual([
        {
          city: 'strasbourg',
          npc: 'Théo',
          story: 'Bis à beira do Ill: « Valse du Quai de l’Ill »',
          note: 'repetido · dedicada a Madame Roux',
        },
      ])

      // 3ª visita após reload: releitura da dedicatória + mudança de tom + dois motivos
      ;({ mem, g } = saveAndReopen(mem, g, level))
      approachSpot(g)
      expect(g.state.node).toBe('theo_pos_bis')
      const reread = shownFrench(g)
      expect(reread).toContain('« Valse du Quai de l’Ill »')
      expect(reread).toContain('Madame Roux')
      expect(reread).toMatch(/ami du quai|habitué|complice/i)
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['valsa', 'alegre'])
      expect(visibleChoices(g).some(c => c.info)).toBe(true)

      assertNoListeningEvidence(g)
    })

    it(`${level}: Percurso 2 — tema alegre → voltar na mesma sessão (> 4,1 m) → surpreender → dedicar`, () => {
      const mem = loadSavedMemory(null, 10_000)
      const g = openFromMem(mem, level, 10_000)

      // 1ª visita com tema alegre
      approachSpot(g)
      expect(g.state.node).toBe('theo_estreia')
      pickByFlag(g, 'theo:estilo-alegre')
      expect(g.state.node).toBe('theo_estreia_som')
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['alegre'])
      pickByFlag(g, 'theo:ouviu')
      expect(g.state.closedNear).toBe('estojo-ill')

      // Sem afastar > 4,1 m não reabre imediatamente
      step(g, 0.1)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.node).toBeNull()

      // Afasta > 4,1 m e volta na mesma sessão
      leaveAndReturn(g)
      expect(g.state.node).toBe('theo_bis_retorno')
      expect(shownFrench(g)).toMatch(/joyeu/i)
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['alegre', 'valsa'])

      // Escolhe surpreender (troca para valsa)
      pickByFlag(g, 'theo:bis-surpreender')
      expect(g.state.node).toBe('theo_bis_tocar')
      expect(g.state.flags).toContain('theo:bis-tocou-valsa')
      expect(shownFrench(g)).toMatch(/joyeu/i)
      expect(shownFrench(g)).toContain('« Valse du Quai de l’Ill »')
      expect(visibleMotifs(g).map(m => m.id)).toEqual(['valsa'])

      // Dedica a Lena em Freiburg
      pickByFlag(g, 'theo:dedicatoria:lena')
      expect(g.state.hero.items['dedicatoria-ill']).toBe(1)
      expect(getItemProvenance(g.state.hero, 'dedicatoria-ill')).toEqual([
        {
          city: 'strasbourg',
          npc: 'Théo',
          story: 'Bis à beira do Ill: « Valse du Quai de l’Ill »',
          note: 'surpresa · dedicada a Lena (Freiburg)',
        },
      ])

      // 3ª visita na mesma sessão mostra releitura com título e destinatário
      leaveAndReturn(g)
      expect(g.state.node).toBe('theo_pos_bis')
      expect(shownFrench(g)).toContain('« Valse du Quai de l’Ill »')
      expect(shownFrench(g)).toContain('Lena')

      assertNoListeningEvidence(g)
    })

    it(`${level}: percursos complementares (valsa → surpreender e alegre → repetir)`, () => {
      // valsa → surpreender (toca Danse des Ponts Couverts) → dedicar aos viajantes
      const g1 = openFromMem(loadSavedMemory(null), level)
      approachSpot(g1)
      pickByFlag(g1, 'theo:estilo-valsa')
      pickByFlag(g1, 'theo:ouviu')
      leaveAndReturn(g1)
      pickByFlag(g1, 'theo:bis-surpreender')
      expect(g1.state.flags).toContain('theo:bis-tocou-alegre')
      expect(shownFrench(g1)).toMatch(/valse/i)
      expect(shownFrench(g1)).toContain('« Danse des Ponts Couverts »')
      expect(visibleMotifs(g1).map(m => m.id)).toEqual(['alegre'])
      pickByFlag(g1, 'theo:dedicatoria:viajantes')
      expect(getItemProvenance(g1.state.hero, 'dedicatoria-ill')).toEqual([
        {
          city: 'strasbourg',
          npc: 'Théo',
          story: 'Bis à beira do Ill: « Danse des Ponts Couverts »',
          note: 'surpresa · dedicada aos viajantes do Ill',
        },
      ])
      leaveAndReturn(g1)
      expect(g1.state.node).toBe('theo_pos_bis')
      expect(shownFrench(g1)).toContain('« Danse des Ponts Couverts »')
      expect(shownFrench(g1)).toMatch(/voyageurs/i)
      assertNoListeningEvidence(g1)

      // alegre → repetir (toca Danse des Ponts Couverts) → dedicar a Madame Roux
      const g2 = openFromMem(loadSavedMemory(null), level)
      approachSpot(g2)
      pickByFlag(g2, 'theo:estilo-alegre')
      pickByFlag(g2, 'theo:ouviu')
      leaveAndReturn(g2)
      pickByFlag(g2, 'theo:bis-repetir')
      expect(g2.state.flags).toContain('theo:bis-tocou-alegre')
      expect(shownFrench(g2)).toMatch(/joyeu/i)
      expect(shownFrench(g2)).toContain('« Danse des Ponts Couverts »')
      expect(visibleMotifs(g2).map(m => m.id)).toEqual(['alegre'])
      pickByFlag(g2, 'theo:dedicatoria:roux')
      expect(getItemProvenance(g2.state.hero, 'dedicatoria-ill')).toEqual([
        {
          city: 'strasbourg',
          npc: 'Théo',
          story: 'Bis à beira do Ill: « Danse des Ponts Couverts »',
          note: 'repetido · dedicada a Madame Roux',
        },
      ])
      leaveAndReturn(g2)
      expect(g2.state.node).toBe('theo_pos_bis')
      expect(shownFrench(g2)).toContain('« Danse des Ponts Couverts »')
      expect(shownFrench(g2)).toContain('Madame Roux')
      assertNoListeningEvidence(g2)
    })
  }
})

describe('O bis à beira do Ill — proteção anti-multiplicação de recompensa', () => {
  for (const level of LEVELS) {
    it(`${level}: reentrar 3ª, 4ª e 5ª vezes (mesma sessão e após reabrir) não multiplica XP, item, coleção, amizade nem procedência`, () => {
      let mem = loadSavedMemory(null, 10_000)
      let g = openFromMem(mem, level, 10_000)

      approachSpot(g)
      pickByFlag(g, 'theo:estilo-valsa')
      pickByFlag(g, 'theo:ouviu')
      leaveAndReturn(g)
      pickByFlag(g, 'theo:bis-repetir')
      pickByFlag(g, 'theo:dedicatoria:roux')

      const snap = {
        xp: g.state.hero.xp,
        level: g.state.hero.level,
        dedicatoria: g.state.hero.items['dedicatoria-ill'],
        collection: [...g.state.hero.collection],
        theoFriend: g.state.hero.friends['Théo'],
        provenance: structuredClone(g.state.hero.itemProvenance),
        stats: { ...g.state.hero.stats },
      }
      expect(snap.dedicatoria).toBe(1)
      expect(snap.collection).toEqual(['cancao-alsacia'])
      expect(snap.theoFriend).toBe(2)
      expect(snap.provenance?.['dedicatoria-ill']).toHaveLength(1)

      // 3ª visita (mesma sessão, incluindo pergunta info: true)
      leaveAndReturn(g)
      expect(g.state.node).toBe('theo_pos_bis')
      const infoChoice = visibleChoices(g).find(c => c.info)!
      choose(g, infoChoice)
      const exit3 = visibleChoices(g).find(c => c.effect === 'fechar')!
      choose(g, exit3)

      // 4ª visita (após save/reload)
      ;({ mem, g } = saveAndReopen(mem, g, level))
      approachSpot(g)
      expect(g.state.node).toBe('theo_pos_bis')
      choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)

      // 5ª visita (mesma sessão + novo save/reload)
      leaveAndReturn(g)
      expect(g.state.node).toBe('theo_pos_bis')
      choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
      ;({ mem, g } = saveAndReopen(mem, g, level))

      expect(g.state.hero.xp).toBe(snap.xp)
      expect(g.state.hero.level).toBe(snap.level)
      expect(g.state.hero.items['dedicatoria-ill']).toBe(snap.dedicatoria)
      expect(g.state.hero.collection).toEqual(snap.collection)
      expect(g.state.hero.friends['Théo']).toBe(snap.theoFriend)
      expect(g.state.hero.itemProvenance).toEqual(snap.provenance)
      expect(g.state.hero.stats).toEqual(snap.stats)
      assertNoListeningEvidence(g)
    })
  }

  it('rewardOnce impede conceder recompensa duas vezes mesmo se um nó recompensado for reaberto com a flag já gravada', () => {
    const g = openFromMem(loadSavedMemory(null), 'A2')
    approachSpot(g)
    pickByFlag(g, 'theo:estilo-valsa')
    pickByFlag(g, 'theo:ouviu')
    const xpAfterDebut = g.state.hero.xp
    const friendAfterDebut = g.state.hero.friends['Théo']

    // Simula reentrada artificial em theo_estreia_som com theo:estreia-recompensada já presente
    g.state.phase = 'dialogo'
    g.state.node = 'theo_estreia_som'
    g.state.shown = strasbourg.dialog.A2.theo_estreia_som.lines
    pickByFlag(g, 'theo:ouviu')

    expect(g.state.hero.xp).toBe(xpAfterDebut)
    expect(g.state.hero.friends['Théo']).toBe(friendAfterDebut)
  })
})

describe('O bis à beira do Ill — compatibilidade com save v3 do PR #46 (memória única)', () => {
  for (const style of ['valsa', 'alegre'] as const) {
    const styleFlag = style === 'valsa' ? 'theo:estilo-valsa' : 'theo:estilo-alegre'
    const expectedFr = style === 'valsa' ? /valse/i : /joyeu/i

    it(`save do PR #46 com ${styleFlag} em progresso.strasbourg.flags e world.strasbourg abre direto theo_bis_retorno e preserva world`, () => {
      const pr46Save = JSON.stringify({
        v: 3,
        visitas: 2,
        lenaAmiga: true,
        lex: {},
        hero: {
          level: 2,
          xp: 25,
          money: 1800,
          city: 'strasbourg',
          items: { croissant: 1 },
          collection: ['cancao-alsacia'],
          friends: { 'Théo': 1 },
        },
        level: 'A2',
        profile: {},
        vocab: { v: 1, entries: {} },
        interesses: [],
        progresso: {
          strasbourg: {
            flags: ['roux', 'theo', 'theo:ouviu', styleFlag, 'pista:freiburg-musica-alsacia'],
            boat: 'antes',
            evidence: [],
            savedByChallenge: {},
            choiceReasons: {},
          },
        },
        world: {
          strasbourg: {
            flags: ['roux', 'theo', 'theo:ouviu', styleFlag, 'pista:freiburg-musica-alsacia'],
            completedStorylets: ['roux-encontro', 'theo-encontro'],
            npcMemory: {
              theo: {
                affinity: 1,
                tags: [],
                priceDelta: 0,
                clues: ['pista:freiburg-musica-alsacia'],
                completed: ['theo-encontro'],
                interactions: 1,
              },
            },
          },
        },
      })

      let mem = loadSavedMemory(pr46Save, 30_000)
      expect(mem.world?.strasbourg?.completedStorylets).toEqual(['roux-encontro', 'theo-encontro'])
      expect(mem.world?.strasbourg?.npcMemory?.theo).toBeDefined()
      expect(mem.profile).toEqual({})

      for (const level of LEVELS) {
        const g = openFromMem(mem, level, 30_000)
        approachSpot(g)
        expect(g.state.node).toBe('theo_bis_retorno')
        expect(shownFrench(g)).toMatch(expectedFr)
        expect(visibleMotifs(g)[0].id).toBe(style)
      }

      // Conclui o bis e verifica sincronização única de progresso + world no round-trip
      const g = openFromMem(mem, 'A2', 30_000)
      approachSpot(g)
      pickByFlag(g, 'theo:bis-surpreender')
      pickByFlag(g, 'theo:dedicatoria:lena')
      captureMemory(mem, g)
      const reloaded = loadSavedMemory(serializeSavedMemory(mem), 31_000)
      expect(reloaded.progresso.strasbourg.flags).toContain('theo:bis-concluido')
      expect(reloaded.world?.strasbourg?.flags).toEqual(reloaded.progresso.strasbourg.flags)
      expect(reloaded.world?.strasbourg?.completedStorylets).toEqual(['roux-encontro', 'theo-encontro'])
      expect(reloaded.world?.strasbourg?.npcMemory?.theo).toEqual(mem.world?.strasbourg?.npcMemory?.theo)
      expect(loadSavedMemory(serializeSavedMemory(reloaded))).toEqual(reloaded)
      assertNoListeningEvidence(g)
    })

    it(`save do PR #46 com ${styleFlag} apenas em world.strasbourg.flags é mesclado em progresso sem inventar proficiência`, () => {
      const pr46WorldOnly = JSON.stringify({
        v: 3,
        visitas: 1,
        lenaAmiga: false,
        lex: {},
        hero: { level: 1, xp: 15, money: 2000, city: 'strasbourg', collection: ['cancao-alsacia'], friends: { 'Théo': 1 } },
        profile: {},
        vocab: { v: 1, entries: {} },
        interesses: [],
        progresso: {},
        world: {
          strasbourg: {
            flags: ['theo', 'theo:ouviu', styleFlag],
            completedStorylets: ['theo-encontro'],
            npcMemory: { theo: { affinity: 1, tags: [], priceDelta: 0, clues: [], completed: ['theo-encontro'], interactions: 1 } },
          },
          freiburg: {
            flags: ['devolvido'],
            completedStorylets: ['lena-barco'],
            npcMemory: {},
          },
        },
      })

      const mem = loadSavedMemory(pr46WorldOnly, 40_000)
      expect(mem.progresso.strasbourg.flags).toEqual(expect.arrayContaining(['theo', 'theo:ouviu', styleFlag]))
      expect(mem.progresso.strasbourg.evidence).toEqual([])
      expect(mem.profile).toEqual({})

      const g = openFromMem(mem, 'B1', 40_000)
      approachSpot(g)
      expect(g.state.node).toBe('theo_bis_retorno')
      expect(shownFrench(g)).toMatch(expectedFr)
      assertNoListeningEvidence(g)

      // Nova visita preserva a memória irrepetível e não altera Freiburg
      const fresh = resetCityVisit(mem, 'strasbourg')
      expect(fresh.progresso.strasbourg.flags).toContain(styleFlag)
      expect(fresh.world?.strasbourg?.flags).toContain(styleFlag)
      expect(fresh.world?.freiburg?.completedStorylets).toEqual(['lena-barco'])
      const afterReset = openFromMem(loadSavedMemory(serializeSavedMemory(fresh)), 'A1', 41_000)
      approachSpot(afterReset)
      expect(afterReset.state.node).toBe('theo_bis_retorno')
    })
  }

  it('reabrir no meio de theo_bis_tocar antes da dedicatória limpa flags transitórias do bis sem perder a preferência inicial', () => {
    let mem = loadSavedMemory(null, 10_000)
    let g = openFromMem(mem, 'A2', 10_000)
    approachSpot(g)
    pickByFlag(g, 'theo:estilo-valsa')
    pickByFlag(g, 'theo:ouviu')
    leaveAndReturn(g)
    pickByFlag(g, 'theo:bis-repetir')
    expect(g.state.node).toBe('theo_bis_tocar')

    // Jogador fecha antes de escolher dedicatória e reabre: pode mudar de ideia para surpreender sem conflito de flags
    ;({ mem, g } = saveAndReopen(mem, g, 'A2'))
    expect(g.state.flags).toContain('theo:estilo-valsa')
    expect(g.state.flags).not.toContain('theo:bis-repetir')
    expect(g.state.flags).not.toContain('theo:bis-tocou-valsa')
    approachSpot(g)
    expect(g.state.node).toBe('theo_bis_retorno')
    pickByFlag(g, 'theo:bis-surpreender')
    expect(g.state.flags).toContain('theo:bis-tocou-alegre')
    expect(g.state.flags).not.toContain('theo:bis-tocou-valsa')
    pickByFlag(g, 'theo:dedicatoria:viajantes')
    expect(getItemProvenance(g.state.hero, 'dedicatoria-ill')[0].story).toContain('Danse des Ponts Couverts')
  })
})

describe('O bis à beira do Ill — integridade pedagógica e produção própria em francês', () => {
  it('produção própria via sayFree em A2 e B1 registra evidência real de escrita/fala com ZERO evidência de escuta', () => {
    // Escrita autônoma em A2
    const gEscrita = openFromMem(loadSavedMemory(null), 'A2', 10_000)
    approachSpot(gEscrita)
    expect(sayFree(gEscrita, 'Une mélodie douce pour le quai.', 'escrita')?.ok).toBe(true)
    expect(gEscrita.state.node).toBe('theo_estreia_som')
    expect(gEscrita.state.profile.fr.escrita.demonstrado).toBe(1)
    expect(sayFree(gEscrita, 'Merci pour cette chanson.', 'escrita')?.ok).toBe(true)
    expect(gEscrita.state.profile.fr.escrita.demonstrado).toBe(2)
    assertNoListeningEvidence(gEscrita)

    // Fala autônoma em B1 durante retorno e dedicatória
    const gFala = openFromMem(loadSavedMemory(null), 'B1', 20_000)
    approachSpot(gFala)
    expect(sayFree(gFala, 'J’aimerais un air rythmé.', 'fala')?.ok).toBe(true)
    expect(sayFree(gFala, 'Bravo, ta musique est splendide.', 'fala')?.ok).toBe(true)
    leaveAndReturn(gFala)
    expect(gFala.state.node).toBe('theo_bis_retorno')
    expect(sayFree(gFala, 'Fais-moi entendre la valse douce.', 'fala')?.ok).toBe(true)
    expect(gFala.state.node).toBe('theo_bis_tocar')
    expect(sayFree(gFala, 'J’aimerais l’offrir à mon amie du Bächle.', 'fala')?.ok).toBe(true)
    expect(gFala.state.profile.fr.fala.demonstrado).toBe(4)
    expect(gFala.state.hero.items['dedicatoria-ill']).toBe(1)
    assertNoListeningEvidence(gFala)
  })

  it('todas as variantes autorais producoes dos nós de Théo nos 3 níveis são originais (não copiam linhas nem opções)', () => {
    const key = (t: string) => t.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
    const theoNodes = ['theo_estreia', 'theo_estreia_som', 'theo_bis_retorno', 'theo_bis_tocar'] as const
    for (const level of LEVELS) {
      for (const nid of theoNodes) {
        const node = strasbourg.dialog[level][nid]
        const shownTexts = [...node.lines.map(l => key(l.de)), ...node.choices.map(c => key(c.de))]
        for (const c of node.choices) {
          for (const p of c.producoes ?? []) {
            const pk = key(p)
            expect(pk.length, `${level}/${nid}: produção vazia`).toBeGreaterThan(0)
            expect(shownTexts.some(t => t.includes(pk)), `${level}/${nid}: produção "${p}" é substring do nó`).toBe(false)
          }
        }
      }
    }
  })

  it('falha recuperável (ok: false) reformula gentilmente sem travar o diálogo nos 3 níveis', () => {
    for (const level of LEVELS) {
      const g = openFromMem(loadSavedMemory(null), level)
      approachSpot(g)
      const wrong1 = visibleChoices(g).find(c => !c.ok)!
      choose(g, wrong1)
      expect(g.state.node).toBe('theo_estreia')
      expect(shownFrench(g).length).toBeGreaterThan(0)
      pickByFlag(g, 'theo:estilo-valsa')
      const wrong2 = visibleChoices(g).find(c => !c.ok)!
      choose(g, wrong2)
      expect(g.state.node).toBe('theo_estreia_som')
      pickByFlag(g, 'theo:ouviu')
      leaveAndReturn(g)
      const wrong3 = visibleChoices(g).find(c => !c.ok)!
      choose(g, wrong3)
      expect(g.state.node).toBe('theo_bis_retorno')
      pickByFlag(g, 'theo:bis-repetir')
      const wrong4 = visibleChoices(g).find(c => !c.ok)!
      choose(g, wrong4)
      expect(g.state.node).toBe('theo_bis_tocar')
      pickByFlag(g, 'theo:dedicatoria:roux')
      expect(g.state.phase).toBe('explorar')
      assertNoListeningEvidence(g)
    }
  })

  it('itemProvenance preserva e normaliza procedência no herói sem duplicar entradas idênticas', () => {
    const h = newHero('strasbourg')
    const prov = { city: 'strasbourg', npc: 'Théo', story: 'Bis à beira do Ill: « Valse du Quai de l’Ill »', note: 'repetido · dedicada a Madame Roux' }
    applyReward(h, { item: 'dedicatoria-ill', provenance: prov }, rpg)
    applyReward(h, { item: 'dedicatoria-ill', provenance: { ...prov, city: ' strasbourg ' } }, rpg)
    expect(getItemProvenance(h, 'dedicatoria-ill')).toEqual([prov])

    const norm = normalizeHero({
      ...h,
      itemProvenance: {
        'dedicatoria-ill': [
          prov,
          { ...prov },
          { city: '', story: 'inválida' },
        ],
      },
    }, 'strasbourg')
    expect(norm.itemProvenance?.['dedicatoria-ill']).toEqual([prov])
  })
})

describe('Auditoria #65 — interrupções, recompensas e round-trip', () => {
  for (const level of LEVELS) {
    it(`${level}: reabrir estreia parcial, interromper bis repetidamente e reiniciar visita não remunera duas vezes`, () => {
      let mem = loadSavedMemory(null)
      let g = openFromMem(mem, level)
      approachSpot(g)
      pickByFlag(g, 'theo:estilo-alegre')
      const initial = structuredClone(g.state.hero)
      ;({ mem, g } = saveAndReopen(mem, g))
      approachSpot(g)
      expect(g.state.node).toBe('theo_estreia_som')
      expect(g.state.hero).toEqual(initial)
      pickByFlag(g, 'theo:ouviu')
      const debut = structuredClone(g.state.hero)
      for (let i = 0; i < 5; i++) {
        ;({ mem, g } = saveAndReopen(mem, g))
        approachSpot(g)
        pickByFlag(g, i % 2 ? 'theo:bis-surpreender' : 'theo:bis-repetir')
        expect(g.state.hero).toEqual(debut)
      }
      pickByFlag(g, 'theo:dedicatoria:roux')
      const completed = structuredClone(g.state.hero)
      captureMemory(mem, g)
      mem = resetCityVisit(mem, 'strasbourg')
      g = openFromMem(loadSavedMemory(serializeSavedMemory(mem)), level)
      approachSpot(g)
      expect(g.state.node).toBe('theo_pos_bis')
      expect(shownFrench(g)).toContain('Danse des Ponts Couverts')
      choose(g, visibleChoices(g).find(c => c.info)!)
      choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
      expect(g.state.hero).toEqual(completed)
      assertNoListeningEvidence(g)
    })
  }

  it('preserva diário, tentativas e apoios do schema PR #46 e resolve conflito de preferência', () => {
    const diary = { v: 1, entries: [{ id: 'pista:freiburg-musica-alsacia', city: 'strasbourg', kind: 'pista',
      title: 'Musique', detail: 'Théo indique Freiburg', npcId: 'theo', targetCity: 'freiburg', t: 123 }] }
    const worldCity = {
      flags: ['theo', 'theo:ouviu', 'theo:estilo-alegre', 'theo:bis-repetir'],
      completedStorylets: ['theo-encontro'],
      npcMemory: { theo: { affinity: 1, tags: [], priceDelta: 0, clues: [], completed: ['theo-encontro'], interactions: 1 } },
      attemptedNodes: ['B1:theo_bis'],
      challengeAssists: { 'strasbourg-theo-musica': ['glosa'] },
    }
    const mem = loadSavedMemory(JSON.stringify({ v: 3, diary, world: { strasbourg: worldCity },
      progresso: { strasbourg: { flags: ['theo:estilo-valsa'] } } }))
    expect(mem.profile).toEqual({})
    expect(mem.progresso.strasbourg.challengeAssists).toEqual(worldCity.challengeAssists)
    const g = openFromMem(mem, 'B1')
    approachSpot(g)
    expect(g.state.flags.filter(f => f.startsWith('theo:estilo-'))).toEqual(['theo:estilo-valsa'])
    expect(g.state.flags).not.toContain('theo:bis-repetir')
    captureMemory(mem, g)
    const roundTrip = loadSavedMemory(serializeSavedMemory(mem))
    expect(roundTrip.diary).toEqual(diary)
    expect(roundTrip.world?.strasbourg?.attemptedNodes).toEqual(worldCity.attemptedNodes)
    expect(roundTrip.world?.strasbourg?.npcMemory).toEqual(worldCity.npcMemory)
    expect(roundTrip.world?.strasbourg?.challengeAssists).toEqual({
      ...worldCity.challengeAssists, 'strasbourg-theo-bis': ['escolha-guiada'],
    })
    expect(roundTrip.world?.strasbourg?.flags.filter(f => f.startsWith('theo:estilo-'))).toEqual(['theo:estilo-valsa'])
    assertNoListeningEvidence(g)
  })
})

describe('Coexistência #48 + #47 + #46 — save v3 unificado (Théo, encomendas e world/diary)', () => {
  it('faz round-trip completo preservando progresso de Théo, world/diary (#46) e orders/pista:* (#47) sem duplicar NPC nem recompensas e com escuta fr = 0', () => {
    const weber = ORDERS.find(o => o.id === 'weber-alsacia')!
    const hug = ORDERS.find(o => o.id === 'hug-padaria')!
    const diary = {
      v: 1 as const,
      entries: [
        {
          id: 'pista:strasbourg-theo-bis',
          city: 'strasbourg',
          kind: 'pista',
          title: 'Quai de l’Ill',
          detail: 'Théo lembra a peça pedida na primeira visita',
          npcId: 'theo',
          targetCity: 'strasbourg',
          t: 456,
        },
      ],
    }
    const worldStrasbourg = {
      flags: ['theo:estilo-valsa', 'theo', 'theo:ouviu', 'theo:estreia-recompensada'],
      completedStorylets: ['theo-encontro'],
      npcMemory: { theo: { affinity: 1, tags: ['musica'], priceDelta: 0, clues: ['ill'], completed: ['theo-encontro'], interactions: 1 } },
      attemptedNodes: ['A2:theo_estreia'],
      challengeAssists: { 'strasbourg-theo-musica': ['glosa' as const] },
    }

    // 1) Carrega save v3 já com metadados PR #46 (world + diary) e inicia encomendas em Freiburg (#47)
    let mem = loadSavedMemory(JSON.stringify({
      v: 3,
      diary,
      world: { strasbourg: worldStrasbourg },
      progresso: {
        strasbourg: {
          flags: ['theo:estilo-valsa', 'theo', 'theo:ouviu', 'theo:estreia-recompensada'],
          boat: 'antes',
          evidence: [],
          savedByChallenge: {},
          choiceReasons: {},
        },
      },
    }), 10_000)

    const gFreiburg = newGame(
      freiburg,
      freiburgMapa,
      'A2',
      {
        hero: mem.hero,
        profile: mem.profile,
        vocab: mem.vocab,
        progress: mem.progresso.freiburg,
        progresso: mem.progresso,
        orders: mem.orders,
        world: mem.world,
        diary: mem.diary,
        freeExplore: true,
        now: 11_000,
      },
      rpg,
    )
    const startedWeber = startOrder(gFreiburg, weber)
    expect(startedWeber.newlyStarted).toBe(true)
    expect(gFreiburg.state.flags).toContain('pista:strasbourg-livro')
    startOrder(gFreiburg, hug)
    captureMemory(mem, gFreiburg)
    mem = loadSavedMemory(serializeSavedMemory(mem), 12_000)

    expect(mem.progresso.freiburg?.flags).toContain('pista:strasbourg-livro')
    expect(mem.orders?.['weber-alsacia']?.stage).toBe('pista-lida')
    expect(mem.orders?.['hug-padaria']?.stage).toBe('pista-lida')
    expect(mem.diary?.entries).toEqual(expect.arrayContaining([
      diary.entries[0],
      expect.objectContaining({ id: 'pista:strasbourg-livro', targetCity: 'strasbourg' }),
    ]))
    expect(mem.world?.strasbourg?.completedStorylets).toEqual(['theo-encontro'])

    // 2) Viaja para Strasbourg: recebe pista:* de Freiburg, conclui o bis de Théo com dedicatória e avança encomenda no Henri
    let g = openFromMem(mem, 'A2', 15_000)
    expect(strasbourg.npcs.map(n => n.id)).toEqual(['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'marguerite', 'camille', 'theo'])
    expect(strasbourg.npcs.filter(n => n.id === 'theo' || n.who === 'theo')).toHaveLength(1)
    expect(g.state.flags).toContain('pista:strasbourg-livro')
    expect(g.state.flags).toContain('theo:estilo-valsa')
    expect(g.state.orders['weber-alsacia']?.stage).toBe('pista-lida')

    approachSpot(g)
    expect(g.state.node).toBe('theo_bis_retorno')
    pickByFlag(g, 'theo:bis-repetir')
    expect(g.state.node).toBe('theo_bis_tocar')
    pickByFlag(g, 'theo:dedicatoria:roux')
    expect(g.state.flags).toContain('theo:bis-concluido')
    expect(g.state.hero.items['dedicatoria-ill']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'dedicatoria-ill')).toHaveLength(1)

    // Interage no balcão do Henri em Strasbourg sem interferir em Théo nem gerar escuta sem áudio
    const variantId = g.state.orders['weber-alsacia']!.variantId
    const correctId = weber.variants.find(v => v.id === variantId)!.correctOptionId
    inspectOption(g, weber, correctId)
    const chosen = chooseOption(g, weber, correctId, { audio: { muted: true, availableAudioIds: new Set(), audioOnly: false } })
    expect(chosen.ok).toBe(true)
    expect(g.state.orders['weber-alsacia']?.stage).toBe('entregue')
    expect(g.state.flags).toContain('pista:freiburg-recado-henri')
    expect(g.state.hero.items['carta-weber']).toBe(1)
    expect(g.state.hero.collection).toContain('recado-henri')

    // 3) Round-trip de persistência completa
    captureMemory(mem, g)
    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 25_000)
    expect(reloaded.v).toBe(3)
    expect(reloaded.diary?.entries).toEqual(expect.arrayContaining([
      diary.entries[0],
      expect.objectContaining({ id: 'pista:strasbourg-livro', targetCity: 'strasbourg' }),
    ]))
    expect(reloaded.world?.strasbourg?.completedStorylets).toEqual(expect.arrayContaining(['theo-encontro', 'henri-encontro']))
    expect(reloaded.world?.strasbourg?.npcMemory?.theo).toEqual(worldStrasbourg.npcMemory.theo)
    expect(reloaded.world?.strasbourg?.attemptedNodes).toEqual(expect.arrayContaining(['A2:theo_estreia', 'A2:theo_bis_retorno', 'A2:theo_bis_tocar']))
    expect(reloaded.world?.strasbourg?.flags).toEqual(expect.arrayContaining(['theo:estilo-valsa', 'theo:bis-concluido', 'theo:dedicatoria:roux']))
    expect(reloaded.progresso.strasbourg?.flags).toEqual(expect.arrayContaining(['theo:estilo-valsa', 'theo:bis-concluido', 'pista:strasbourg-livro', 'pista:freiburg-recado-henri']))
    expect(reloaded.progresso.freiburg?.flags).toContain('pista:strasbourg-livro')
    expect(reloaded.orders?.['weber-alsacia']?.stage).toBe('entregue')
    expect(reloaded.orders?.['hug-padaria']?.stage).toBe('pista-lida')
    expect(reloaded.hero?.items['dedicatoria-ill']).toBe(1)
    expect(getItemProvenance(reloaded.hero!, 'dedicatoria-ill')).toHaveLength(1)

    // 4) Nova visita em Strasbourg preserva bis irrepetível, diary, orders e pista:* de Freiburg, sem multiplicar recompensas
    const heroBeforeReset = structuredClone(reloaded.hero!)
    const afterReset = resetCityVisit(reloaded, 'strasbourg')
    expect(afterReset.diary).toEqual(reloaded.diary)
    expect(afterReset.orders?.['weber-alsacia']?.stage).toBe('entregue')
    expect(afterReset.orders?.['hug-padaria']?.stage).toBe('pista-lida')
    expect(afterReset.progresso.freiburg?.flags).toContain('pista:strasbourg-livro')
    expect(afterReset.progresso.strasbourg?.flags).toEqual(expect.arrayContaining(['theo:estilo-valsa', 'theo:bis-concluido']))
    expect(afterReset.world?.strasbourg?.flags).toEqual(expect.arrayContaining(['theo:estilo-valsa', 'theo:bis-concluido', 'pista:freiburg-recado-henri']))
    // Reiniciar a cidade de origem antes de viajar não pode apagar uma pista
    // durável nem depender de main.start() para restaurar o recibo pago.
    expect(afterReset.progresso.strasbourg.flags).toContain('pista:freiburg-recado-henri')
    const resetOrigin = resetCityVisit(afterReset, 'freiburg')
    expect(resetOrigin.progresso.freiburg.flags).toContain('pista:strasbourg-livro')
    expect(resetOrigin.orders).toEqual(afterReset.orders)
    expect(resetOrigin.diary).toEqual(reloaded.diary)

    const gAfter = openFromMem(loadSavedMemory(serializeSavedMemory(afterReset), 30_000), 'A2', 30_000)
    expect(gAfter.state.flags).toContain('pista:strasbourg-livro')
    expect(gAfter.state.orders['weber-alsacia']?.stage).toBe('entregue')
    approachSpot(gAfter)
    expect(gAfter.state.node).toBe('theo_pos_bis')
    choose(gAfter, visibleChoices(gAfter).find(c => c.effect === 'fechar')!)
    expect(gAfter.state.hero).toEqual(heroBeforeReset)
    assertNoListeningEvidence(gAfter)
  })

  it('memória única compartilhada entre o NPC theo (#21) e o estojo-ill (#48), sem duplicar estreia', () => {
    // 1) Estreia pelo NPC theo → ao chegar no estojo-ill abre direto o bis lembrando o estilo, sem duplicar cancao-alsacia
    const g1 = newGame(strasbourg, strasbourgMapa, 'A2', { now: 10_000 }, rpg)
    const theoPos = npcPos(g1, 'theo')!
    g1.state.player = { x: theoPos.x, z: theoPos.z + 1.8 }
    walkTo(g1, theoPos)
    for (let i = 0; i < 60 && g1.state.phase === 'explorar'; i++) step(g1, 0.05)
    expect(g1.state.phase).toBe('dialogo')
    expect(g1.state.node).toBe('theo_oi')
    pickByFlag(g1, 'theo:estilo-valsa')
    expect(g1.state.node).toBe('theo_bis')
    pickByFlag(g1, 'theo:ouviu')
    expect(g1.state.flags).toEqual(expect.arrayContaining(['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:estreia-recompensada']))
    expect(g1.state.hero.collection.filter(id => id === 'cancao-alsacia')).toHaveLength(1)
    const xpAfterNpcDebut = g1.state.hero.xp

    approachSpot(g1)
    expect(g1.state.node).toBe('theo_bis_retorno')
    expect(g1.state.hero.xp).toBe(xpAfterNpcDebut)
    expect(g1.state.hero.collection.filter(id => id === 'cancao-alsacia')).toHaveLength(1)

    // 2) Estreia pelo estojo-ill → ao voltar ao NPC theo abre theo_retorno (nunca repete theo_oi nem duplica recompensa)
    const g2 = newGame(strasbourg, strasbourgMapa, 'A2', { now: 10_000 }, rpg)
    approachSpot(g2)
    expect(g2.state.node).toBe('theo_estreia')
    pickByFlag(g2, 'theo:estilo-alegre')
    expect(g2.state.node).toBe('theo_estreia_som')
    pickByFlag(g2, 'theo:ouviu')
    expect(g2.state.flags).toEqual(expect.arrayContaining(['theo', 'theo:ouviu', 'theo:estilo-alegre', 'theo:estreia-recompensada']))
    const xpAfterSpotDebut = g2.state.hero.xp

    g2.state.player = { x: theoPos.x, z: theoPos.z + 1.8 }
    walkTo(g2, theoPos)
    for (let i = 0; i < 60 && g2.state.phase === 'explorar'; i++) step(g2, 0.05)
    expect(g2.state.phase).toBe('dialogo')
    expect(g2.state.node).toBe('theo_retorno')
    expect(g2.state.hero.xp).toBe(xpAfterSpotDebut)
    expect(g2.state.hero.collection.filter(id => id === 'cancao-alsacia')).toHaveLength(1)
  })
})

// Regressão #115: simula a sessão humana (world + progresso + diário + encomendas),
// inclusive a troca de cidade, caminhadas direcionadas e o mesmo NPC acessado por duas entradas.
describe('coexistência #21/#47/#48 em sessão humana e save v3', () => {
  const arrive = (g: Game, id: string) => {
    setNpcFocus(g, id, true)
    for (let i = 0; i < 3600 && g.state.phase === 'explorar'; i++) step(g, 1 / 30)
    expect(g.state.phase, id).toBe('dialogo')
    expect(g.state.talking).toBe(id)
  }

  for (const level of LEVELS) for (const style of ['valsa', 'alegre'] as const) for (const first of ['theo', 'estojo-ill'] as const) {
    it(`${level}: ${first} primeiro / ${style}, save e nova visita preservam memória única, pista, profissão e encomendas`, () => {
      const mem = loadSavedMemory(null, 1000)
      // Resgate já concluído em Freiburg e duas encomendas vivas, com dados de profissão.
      const gf = newGame(freiburg, freiburgMapa, level, { freeExplore: true, now: 1000 }, rpg)
      gf.state.flags.push('devolvido', 'amiga')
      gf.state.boat = 'devolvido'
      gf.state.completedStorylets.push('lena-barco')
      arrive(gf, 'opa')
      const craft = triggerProfessionAction(gf, 'opa-fabricar-vela', 'opa')
      expect(craft.ok).toBe(true)
      expect(gf.state.hero.items['vela-madeira']).toBe(1)
      leaveConversation(gf)
      for (const order of ORDERS) expect(startOrder(gf, order).newlyStarted).toBe(true)
      captureMemory(mem, gf)
      let g = openFromMem(loadSavedMemory(serializeSavedMemory(mem), 2000), level, 2000)

      // Não teletransporta a interação: cada ponto é percorrido por setNpcFocus/step.
      arrive(g, first)
      expect(g.state.node).toBe(first === 'theo' ? 'theo_oi' : 'theo_estreia')
      pickByFlag(g, `theo:estilo-${style}`)
      pickByFlag(g, 'theo:ouviu')
      const afterDebut = structuredClone(g.state.hero)
      const memory = structuredClone(g.state.npcMemory.theo)
      expect(memory).toMatchObject({ affinity: 1, interactions: 1, completed: ['theo-encontro'], clues: ['pista:freiburg-musica-alsacia'] })
      expect(Object.keys(g.state.npcMemory)).toEqual(['theo'])
      expect(g.state.completedStorylets).toEqual(['theo-encontro'])
      expect(g.state.flags).toEqual(expect.arrayContaining(['theo', 'theo:ouviu', 'theo:estreia-recompensada', 'pista:freiburg-musica-alsacia']))
      expect(g.state.flags.filter(f => f.startsWith('theo:estilo-'))).toEqual([`theo:estilo-${style}`])
      expect(afterDebut.collection.filter(i => i === 'cancao-alsacia')).toHaveLength(1)
      expect(afterDebut.friends['Théo']).toBe(1)
      expect(getItemProvenance(afterDebut, 'cancao-alsacia')).toHaveLength(1)
      expect(g.state.diary.entries.filter(e => e.id === 'pista:freiburg-musica-alsacia')).toHaveLength(1)
      assertNoListeningEvidence(g)

      // Alterna entrada depois de salvar: a estreia não é uma segunda aventura.
      captureMemory(mem, g)
      let current = loadSavedMemory(serializeSavedMemory(mem), 3000)
      g = openFromMem(current, level, 3000)
      if (first === 'estojo-ill') {
        arrive(g, 'theo')
        expect(g.state.node).toBe('theo_retorno')
        expect(shownFrench(g)).toMatch(style === 'valsa' ? /valse/i : /joyeu/i)
        choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
        expect(g.state.hero).toEqual(afterDebut)
      }
      arrive(g, 'estojo-ill')
      expect(g.state.node).toBe('theo_bis_retorno')
      expect(visibleMotifs(g)[0].id).toBe(style)
      expect(g.state.hero).toEqual(afterDebut)
      expect(g.state.npcMemory.theo).toEqual(memory)

      // Interrupção sem reload: trocar repetição por surpresa não deixa duas músicas/dedicatórias.
      pickByFlag(g, 'theo:bis-repetir')
      leaveConversation(g)
      arrive(g, 'theo')
      expect(g.state.node).toBe('theo_retorno')
      choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
      arrive(g, 'estojo-ill')
      pickByFlag(g, 'theo:bis-surpreender')
      expect(visibleMotifs(g).map(m => m.id)).toEqual([style === 'valsa' ? 'alegre' : 'valsa'])
      expect(g.state.flags).not.toContain('theo:bis-repetir')
      expect(g.state.flags.filter(f => f.startsWith('theo:bis-tocou-'))).toHaveLength(1)
      pickByFlag(g, 'theo:dedicatoria:roux')
      expect(g.state.hero.items['dedicatoria-ill']).toBe(1)
      expect(g.state.hero.collection.filter(i => i === 'cancao-alsacia')).toHaveLength(1)
      expect(g.state.hero.friends['Théo']).toBe(2)
      const expectedXp = structuredClone(afterDebut)
      applyReward(expectedXp, { xp: 15 }, rpg)
      expect([g.state.hero.level, g.state.hero.xp]).toEqual([expectedXp.level, expectedXp.xp])
      expect(getItemProvenance(g.state.hero, 'dedicatoria-ill')).toHaveLength(1)

      captureMemory(current, g)
      current = loadSavedMemory(serializeSavedMemory(current), 4000)
      const snapshot = structuredClone(current)
      expect(loadSavedMemory(serializeSavedMemory(current), 4000)).toEqual(snapshot)
      expect(current.v).toBe(3)
      expect(current.world!.strasbourg.npcMemory.theo).toEqual(memory)
      expect(current.progresso.freiburg.flags).toContain('devolvido')
      expect(current.orders).toEqual(mem.orders)
      expect(current.hero!.itemProvenance!['vela-madeira']).toEqual(mem.hero!.itemProvenance!['vela-madeira'])
      expect(current.diary!.entries).toEqual(g.state.diary.entries)
      const reset = resetCityVisit(current, 'strasbourg')
      expect(reset.orders).toEqual(current.orders)
      expect(reset.diary).toEqual(current.diary)
      expect(reset.world!.strasbourg.npcMemory).toEqual(current.world!.strasbourg.npcMemory)
      expect(reset.world!.strasbourg.attemptedNodes).toEqual(current.world!.strasbourg.attemptedNodes)
      expect(reset.progresso.strasbourg.flags.filter(f => f.startsWith('theo:') || f.startsWith('pista:')).sort())
        .toEqual(current.progresso.strasbourg.flags.filter(f => f.startsWith('theo:') || f.startsWith('pista:')).sort())
      g = openFromMem(loadSavedMemory(serializeSavedMemory(reset), 5000), level, 5000)
      arrive(g, 'theo')
      choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
      arrive(g, 'estojo-ill')
      expect(g.state.node).toBe('theo_pos_bis')
      choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
      expect(g.state.hero).toEqual(snapshot.hero)
      assertNoListeningEvidence(g)
      // Voltar por viagem/reload, não "nova visita" voluntária, conserva o resgate #18.
      captureMemory(reset, g)
      const back = newGame(freiburg, freiburgMapa, level, { ...loadSavedMemory(serializeSavedMemory(reset), 6000), freeExplore: true }, rpg)
      expect(back.state.boat).toBe('devolvido')
      expect(back.state.boats).toEqual([])
      expect(back.state.flags).toContain('pista:freiburg-musica-alsacia')
    })
  }
})

it('interromper a estreia no NPC não remunera a escolha de estilo repetida; o estojo retoma a preferência final', () => {
  const g = newGame(strasbourg, strasbourgMapa, 'B1', { freeExplore: true }, rpg)
  const initialHero = structuredClone(g.state.hero)
  for (const style of ['valsa', 'alegre', 'valsa', 'alegre']) {
    setNpcFocus(g, 'theo', true)
    for (let i = 0; i < 3600 && g.state.phase === 'explorar'; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('theo_oi')
    pickByFlag(g, `theo:estilo-${style}`)
    expect(g.state.hero).toEqual(initialHero)
    leaveConversation(g)
  }
  approachSpot(g)
  expect(g.state.node).toBe('theo_estreia_som')
  expect(visibleMotifs(g).map(m => m.id)).toEqual(['alegre'])
  pickByFlag(g, 'theo:ouviu')
  expect(g.state.hero.xp).toBe(initialHero.xp + 10)
  expect(g.state.hero.friends['Théo']).toBe(1)
  assertNoListeningEvidence(g)
})
