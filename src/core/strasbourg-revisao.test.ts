// Auditoria independente #236: contratos da missão #202, sem browser.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { TALK_RADIUS, capituloAtual, choose, glossAgora, newGame, openDialogNode, sayFree, step, useGloss, visibleChoices, walkTo } from './game.ts'
import { pontosDemonstrados, pontosDoElo } from './elos.ts'
import { duplicadas, lacunas, lerFreq, lerLemas, mapa, palavras, type Base } from './lexico.ts'
import { revSemPalavra } from './rev.ts'
import { dist, distToPath, isBlocked, walkingRoute } from './map.ts'
import { DISCOVERIES } from '../content/descobertas/index.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { discoveryPointPosition, discoveryTargetPosition } from './descobertas.ts'
import { orderPointPosition } from './encomendas.ts'
import { LEVELS, type CityContent, type Vec } from './types.ts'
import { DAY_MS, emptyVocabStore, saveWord, vocabKey } from './vocab.ts'
import { noteHeard } from './lexicon.ts'
import { tokenizeVocabText } from '../ui/vocab.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'

const now = new Date(2026, 11, 7, 9).getTime()
const base = lerRegua() as Base
const freq = lerFreq(readFileSync('scripts/dados/freq-fr.txt', 'utf8'))
// As 23 palavras-alvo da missão #202 (lista explícita: a main também soma palavras próprias, como la flèche e la baguette).
const ALVOS_202 = [
  'le pain', 'le matin', 'l’heure', 'le prix', 'le temps', 'le soleil', 'la pluie', 'le pont',
  'la page', 'le cadeau', 'l’imprimerie', 'le client', 'le bois', 'l’outil', 'l’équipe', 'la route',
  'la tarte flambée', 'le jus de pomme', 'le dîner', 'l’horloge', 'l’apôtre', 'le tram', 'le four',
]
const newWords = ALVOS_202.map(de => strasbourg.lexicon.find(w => w.de === de)!).filter(Boolean)
const fresh = () => newGame(strasbourg, strasbourgMapa, 'A1', { now }, rpg)

describe.each(LEVELS)('vocabulário auditado por nível (%s)', level => {
  it('23 alvos novos, todos com 3 falas e rev positiva que realmente contém o alvo', () => {
    expect(newWords).toHaveLength(23)
    for (const w of newWords) expect(base.palavrasAntigas!.strasbourg, w.de).not.toContain(w.de)
    const m = mapa(strasbourg, level, freq)
    const lines = Object.values(strasbourg.dialog[level]).flatMap(n => n.lines)
    for (const word of newWords) {
      const p = m.find(p => p.palavra === word.de)!
      expect(p.encontros, word.de).toBeGreaterThanOrEqual(3)
      expect(p.pedida, word.de).toBe(true)
      const key = vocabKey('fr', word.de)
      const rev = 'rev:' + key.slice(3)
      const re = new RegExp(word.re, 'iu')
      expect(lines.some(l => (Array.isArray(l.if) ? l.if : [l.if]).includes(rev) && re.test(l.de)), word.de).toBe(true)
    }
    for (const ready of ['bonjour', 'la carte', 'l’accordéon', 'le tampon', 'le toit', 'le cahier', 'le bouquiniste']) {
      expect(m.find(p => p.palavra === ready)?.pedida, ready).toBe(true)
    }
    // A exceção de Kyoto (daiki_tennai, #417) é legítima na main; o rigor zero-exceções vale para Strasbourg.
    expect(base.excecoes.filter(e => e.cidade === 'strasbourg')).toEqual([])
    expect(base.sementesAceitas).toEqual([])
    expect(duplicadas(strasbourg)).toEqual([])
    expect(revSemPalavra(strasbourg)).toEqual([])
  })
})

it('o A1 bate a meta mesmo sem as variantes de produção invisíveis', () => {
  const city = structuredClone(strasbourg)
  for (const node of Object.values(city.dialog.A1)) for (const choice of node.choices) delete choice.producoes
  const lemas = lerLemas(readFileSync('scripts/dados/lemas-fr.txt', 'utf8'))
  const visible = lacunas(city, 'A1', freq, lemas)
  expect(visible.distintos).toBeGreaterThanOrEqual(500)
  expect(visible.presentes).toBeGreaterThanOrEqual(180)
})

it('glosas das escolhas variam com o francês, inclusive quando muda a pergunta', () => {
  const choices = LEVELS.map(level => strasbourg.dialog[level].roux_four.choices[1])
  expect(choices.map(c => c.pt)).toEqual(['Qual é o preço do pão?', 'Qual é o preço de um pão grande?', 'O preço muda conforme o dia?'])
})

it('mesmos IDs e complexidade crescente de fala, sem cópia literal entre níveis', () => {
  const ids = Object.keys(strasbourg.dialog.A1).sort()
  for (const level of LEVELS) expect(Object.keys(strasbourg.dialog[level]).sort()).toEqual(ids)
  const avg = LEVELS.map(level => {
    const lines = Object.values(strasbourg.dialog[level]).flatMap(n => n.lines)
    return lines.reduce((sum, l) => sum + palavras(l.de).length, 0) / lines.length
  })
  expect(avg[0]).toBeLessThan(avg[1])
  expect(avg[1]).toBeLessThan(avg[2])
})

it('limites Unicode têm a mesma semântica no motor, no léxico e no texto tocável', () => {
  const word = strasbourg.lexicon.find(w => w.de === 'l’équipe')!
  const line = { who: 'joris', de: 'L’équipe travaille.', pt: 'A equipe trabalha.' }
  const lex = {}
  noteHeard(lex, [word], [line], 1)
  expect(lex).toHaveProperty('l’équipe')
  expect(tokenizeVocabText(line.de, [word]).some(s => s.word === word && s.text === 'équipe')).toBe(true)
  const g = fresh()
  openDialogNode(g, 'joris_bois', 'joris')
  expect(g.state.vocab.entries['fr:équipe']).toBeDefined()
  for (const [term, good, bad] of [
    ['l’équipe', 'équipe', 'prééquipe'],
    ['la tarte flambée', 'tarte flambée', 'tarte flambéesss'],
    ['le jus de pomme', 'jus de pommes', 'jus de pommettes'],
  ]) {
    const re = new RegExp(strasbourg.lexicon.find(w => w.de === term)!.re, 'iu')
    expect(re.test(good)).toBe(true)
    expect(re.test(bad)).toBe(false)
  }
})

const scenes = [
  ['roux_sans_aide', 'roux', 'le pain', 'Un pain, s’il vous plaît.'],
  ['theo_sans_aide', 'theo', 'le pont', 'C’est le pont.'],
  ['henri_sans_aide', 'henri', 'le livre', 'C’est un livre.'],
  ['lucie_sans_aide', 'lucie', 'la tarte flambée', 'Une tarte flambée, s’il vous plaît.'],
] as const

describe.each(scenes)('%s no A1', (id, npc, term, answer) => {
  const enter = () => {
    const g = fresh()
    expect(openDialogNode(g, id, npc)).toBe(true)
    expect(glossAgora(g)).toBe('toque')
    return g
  }
  it('sem alvo visível, primeira produção correta recupera e dá elo de francês', () => {
    const g = enter()
    const re = new RegExp(strasbourg.lexicon.find(w => w.de === term)!.re, 'iu')
    expect(g.state.shown.some(l => re.test(l.de))).toBe(false)
    expect(visibleChoices(g).some(c => re.test(c.de))).toBe(false)
    sayFree(g, answer)
    expect(pontosDoElo(g.state, 'fr')).toBe(2)
    expect(g.state.vocab.entries[vocabKey('fr', term)].recuperacoes).toBe(1)
    expect(g.state.flags).toContain(npc + ':sans-aide')
    expect(g.state.phase).toBe('explorar')
  })
  it('lacuna, desistência, glosa e erro anterior não viram demonstração nem flag de autonomia', () => {
    for (const mode of ['lacuna', 'desistir', 'glosa', 'erro']) {
      const g = enter()
      const money = g.state.hero.money
      if (mode === 'lacuna') choose(g, visibleChoices(g).find(c => c.producoes?.length)!)
      else if (mode === 'desistir') choose(g, visibleChoices(g).find(c => c.de === 'Je ne sais plus.')!)
      else {
        if (mode === 'glosa') useGloss(g)
        else choose(g, visibleChoices(g).find(c => !c.ok)!)
        sayFree(g, answer)
      }
      expect(g.state.phase).toBe('explorar')
      expect(pontosDemonstrados(g.state.profile, 'fr'), mode).toBe(0)
      expect(pontosDoElo(g.state, 'fr'), mode).toBe(0)
      expect(g.state.flags, mode).not.toContain(npc + ':sans-aide')
      if (mode === 'desistir') expect(g.state.hero.money).toBe(money)
    }
  })
  it('a revisão sorteada no mesmo dia oculta o convite no nó de origem', () => {
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'fr', termo: term, pt: term, fonte: 'dialogo', contexto: 'ontem', now: now - 2 * DAY_MS, saved: false })
    const g = newGame(strasbourg, strasbourgMapa, 'A1', { now, vocab }, rpg)
    // Para Lucie a palavra volta na Roux, não no próprio ritual.
    if (npc === 'lucie') {
      openDialogNode(g, 'roux_dia', 'roux')
      expect(g.state.shown.some(l => l.if === 'rev:tarte flambée')).toBe(true)
      choose(g, visibleChoices(g).find(c => c.ok && c.effect)!)
    }
    openDialogNode(g, npc === 'theo' ? 'theo_pos_bis' : npc + '_dia', npc)
    expect(visibleChoices(g).some(c => c.next === id)).toBe(false)
  })
})

it('não marca o próximo capítulo quando a escolha grava o done do capítulo atual', () => {
  const city: CityContent = structuredClone(strasbourg)
  const lucie = city.npcs.find(n => n.id === 'lucie')!
  city.dialog.A1.lucie_oi.choices.find(c => c.ok && !c.info)!.set = ['lucie:c1']
  const g = newGame(city, strasbourgMapa, 'A1', { now }, rpg)
  openDialogNode(g, 'lucie_oi', 'lucie')
  choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
  expect(g.state.flags).toContain('lucie:c1')
  expect(g.state.flags).not.toContain('lucie:repas')
  expect(capituloAtual(g.state, lucie)).toBeNull()
})

it('rewardOnce da placa atravessa resetCityVisit e não duplica cartão nem XP', () => {
  const g = fresh()
  const read = (game: typeof g) => {
    openDialogNode(game, 'horloge_plaque', 'horloge-plaque')
    choose(game, visibleChoices(game).find(c => c.ok && c.reward)!)
  }
  read(g)
  let mem = loadSavedMemory(null, now)
  captureMemory(mem, g, true)
  mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), now + DAY_MS), 'strasbourg')
  const g2 = newGame(strasbourg, strasbourgMapa, 'A1', { now: now + DAY_MS, hero: mem.hero, progress: mem.progresso.strasbourg }, rpg)
  const xpBefore = g2.state.hero.xp
  read(g2)
  expect(g2.state.hero.items['carte-horloge']).toBe(1)
  expect(g2.state.hero.xp).toBe(xpBefore)
})

it('Lucie cobra o preço em centavos, permite visita gratuita e não cobra de novo sem recompensa', () => {
  const g = fresh()
  const buy = () => {
    openDialogNode(g, 'lucie_oi', 'lucie')
    choose(g, visibleChoices(g).find(c => c.reward?.item === 'tarte-flambee')!)
  }
  const before = g.state.hero.money
  buy()
  expect(g.state.hero.money).toBe(before - 900)
  expect(g.state.hero.items['tarte-flambee']).toBe(1)
  buy()
  expect(g.state.hero.money).toBe(before - 900)
  expect(g.state.hero.items['tarte-flambee']).toBe(1)
  const poor = fresh()
  poor.state.hero.money = 0
  openDialogNode(poor, 'lucie_oi', 'lucie')
  choose(poor, visibleChoices(poor).find(c => c.ok && !c.info && !c.cost)!)
  expect(poor.state.hero.money).toBe(0)
  expect(poor.state.flags).toContain('lucie:c1')
  expect(poor.state.phase).toBe('explorar')
})

describe.each(['lucie', 'bastien', 'horloge-plaque'])('geometria: %s', id => {
  it('âncora não bloqueada, longe da água, rota caminhável e interação por passos sem teleporte', () => {
    const target = (strasbourg.npcs.find(n => n.id === id) ?? strasbourg.spots!.find(s => s.id === id))!.at
    expect(isBlocked(strasbourgMapa, target)).toBe(false)
    expect(distToPath(target, strasbourgMapa.water ?? [])).toBeGreaterThan(1)
    expect(walkingRoute(strasbourgMapa, strasbourgMapa.anchors.start, target).at(-1)).toEqual(target)
    const g = fresh()
    // Evita que a aventura inicial interrompa a caminhada a outro destino.
    g.state.flags.push('roux', 'roux:four', 'roux:quartier', 'roux:weekend')
    for (const npc of ['lucie', 'bastien']) if (npc !== id) g.state.flags.push(npc + ':c1', npc + ':visto@2026-12-07')
    walkTo(g, target)
    for (let i = 0; i < 3600 && !g.state.node; i++) step(g, 1 / 30)
    expect(g.state.talking).toBe(id)
    expect(g.state.phase).toBe('dialogo')
  })
})

// #242: moradores e placa da praça não podem abrir diálogo no meio de uma caminhada guiada.
describe('convivência da praça com caminhadas guiadas (#242)', () => {
  const praca = ['lucie', 'bastien', 'horloge-plaque'].map(id => ({ id, at: (strasbourg.npcs.find(n => n.id === id) ?? strasbourg.spots!.find(s => s.id === id))!.at }))
  const camille = DISCOVERIES.find(d => d.id === 'camille-orientacao-gare')!
  const camillePts = [discoveryPointPosition(camille.sourcePoint, strasbourg, strasbourgMapa), ...camille.targets.map(t => discoveryTargetPosition(t, strasbourgMapa))]
  const walkable = (base: Vec): Vec => {
    if (!isBlocked(strasbourgMapa, base)) return { ...base }
    for (let r = 1; r <= 8; r++) for (let i = 0; i < 8; i++) {
      const p = { x: Math.round(base.x + Math.cos(i * Math.PI / 4) * r), z: Math.round(base.z + Math.sin(i * Math.PI / 4) * r) }
      if (!isBlocked(strasbourgMapa, p)) return p
    }
    return { ...strasbourgMapa.anchors.start }
  }
  // Mesmos pontos do fixture francês de src/ui/descobertas.test.ts.
  const fixturePts = [{ x: 2, z: 2 }, { x: 6, z: -2 }, { x: -6, z: 2 }, { x: 0, z: 6 }].map(walkable)

  it('Lucie, Bastien e a placa ficam a mais de TALK_RADIUS + 1 dos pontos e fora das rotas', () => {
    expect(fixturePts).toEqual([{ x: 2, z: 2 }, { x: 3, z: -2 }, { x: -6, z: 4 }, { x: 0, z: 6 }])
    const orderPts = ORDERS.flatMap(o => [o.cluePoint, o.counterPoint, o.returnPoint]).filter(p => p?.cityId === 'strasbourg').map(p => orderPointPosition(p!, strasbourg, strasbourgMapa))
    for (const { id, at } of praca) {
      expect(isBlocked(strasbourgMapa, at), id).toBe(false)
      expect(distToPath(at, strasbourgMapa.water ?? []), id).toBeGreaterThan(1)
      for (const p of [...camillePts, ...fixturePts, ...orderPts]) expect(dist(at, p), `${id} × ${p.x},${p.z}`).toBeGreaterThan(TALK_RADIUS + 1)
      for (const other of [...strasbourg.npcs, ...strasbourg.spots!].filter(o => o.id !== id)) expect(dist(at, other.at), `${id} × ${other.id}`).toBeGreaterThan(TALK_RADIUS + 1)
      // Rotas pedestres entre todos os pares de pontos não passam ao alcance de conversa.
      for (const pts of [camillePts, fixturePts]) for (const a of pts) for (const b of pts) if (a !== b) {
        const route = walkingRoute(strasbourgMapa, a, b)
        expect(route.at(-1)).toEqual(b)
        expect(distToPath(at, [a, ...route]), `${id}: ${a.x},${a.z} → ${b.x},${b.z}`).toBeGreaterThan(TALK_RADIUS)
      }
    }
  })

  it.each(LEVELS)('caminhada guiada pela descoberta da Camille e pelo fixture não abre diálogo (%s)', level => {
    for (const pts of [camillePts, fixturePts]) {
      const g = newGame(strasbourg, strasbourgMapa, level, { now: 1000 }, rpg)
      for (const dest of [...pts, pts[0]]) {
        walkTo(g, dest)
        let steps = 0
        for (; steps < 4000 && g.state.target; steps++) {
          step(g, 0.05)
          expect(g.state.phase, `${dest.x},${dest.z}`).toBe('explorar')
          expect(g.state.node).toBeNull()
        }
        expect(steps).toBeLessThan(4000)
        expect(dist(g.state.player, dest)).toBeLessThan(0.2)
      }
    }
  })

  it('rota com vários waypoints passando ao lado do Bastien não abre diálogo; só o destino final conta', () => {
    const bastien = praca.find(p => p.id === 'bastien')!.at
    const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 }, rpg)
    const start = { x: bastien.x - 4, z: bastien.z + 3 }
    const nearWaypoint = { x: bastien.x, z: bastien.z + 1.2 }
    const after = { x: bastien.x + 4, z: bastien.z + 3 }
    const far = { x: 2, z: 2 }
    for (const p of [start, nearWaypoint, after, far]) expect(isBlocked(strasbourgMapa, p)).toBe(false)
    expect(dist(nearWaypoint, bastien)).toBeLessThan(TALK_RADIUS)
    expect(dist(far, bastien)).toBeGreaterThan(TALK_RADIUS + 1)
    g.state.player = { ...start }
    g.state.target = { ...nearWaypoint }
    g.state.route = [{ ...after }, { ...far }]
    let passed = false
    for (let i = 0; i < 4000 && g.state.target; i++) {
      step(g, 0.05)
      if (dist(g.state.player, bastien) < TALK_RADIUS) passed = true
      expect(g.state.phase).toBe('explorar')
      expect(g.state.talking ?? null).toBeNull()
    }
    expect(passed).toBe(true)
    expect(dist(g.state.player, far)).toBeLessThan(0.2)

    // Controle: indo até o Bastien (destino final perto dele), a conversa abre ao chegar.
    walkTo(g, bastien)
    for (let i = 0; i < 4000 && !g.state.node; i++) step(g, 0.05)
    expect(g.state.talking).toBe('bastien')
    expect(g.state.node).toBeTruthy()
  })
})
