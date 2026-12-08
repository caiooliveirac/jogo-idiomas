// Testes dos casos reais de descoberta: Klara (Freiburg · de) e Camille (Strasbourg · fr).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DISCOVERIES, discoveryById } from '../content/descobertas/index.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { world } from '../content/world.ts'
import {
  activeDiscoveryTravelPrompts,
  auditarIsolamentoVisaoDescoberta,
  auditDiscoveriesFirstButton,
  confirmDiscoveryArrival,
  consultDiscoveryWord,
  discoveryEvidenceChallenge,
  discoveryLexiconForLang,
  discoveryPointPosition,
  discoveryTargetPosition,
  inspectDiscoverySource,
  inspectDiscoveryTarget,
  openDiscovery,
  recordDiscoveryAudioPlayed,
  resetDiscoveryForNextVariant,
  saveDiscoveryWord,
  submitDiscoveryChoice,
  submitDiscoveryProduction,
  validateDiscoveryDef,
  type DiscoveryDef,
  type VisaoDescoberta,
} from './descobertas.ts'
import { newGame, TALK_RADIUS } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { validateChallenge } from './pedagogia.ts'
import { getItemProvenance } from './rpg.ts'
import { ronda } from './ronda.ts'
import { temRegressao } from './turista.ts'
import { LEVELS, type Vec } from './types.ts'
import { findPaidApiReferences, validateContentPurity } from './validar-conteudo.ts'

const KLARA_ID = 'klara-mapa-kaufhaus'
const CAMILLE_ID = 'camille-orientacao-gare'

function distToSegment(p: Vec, a: Vec, b: Vec): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len2 = dx * dx + dz * dz
  if (len2 === 0) return dist(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

function distToRondaLoop(p: Vec, pontos: readonly Vec[]): number {
  let min = Infinity
  for (let i = 0; i < pontos.length; i++) {
    min = Math.min(min, distToSegment(p, pontos[i], pontos[(i + 1) % pontos.length]))
  }
  return min
}

function requireDiscovery(id: string): DiscoveryDef {
  const def = discoveryById(id)
  if (!def) throw new Error(`Descoberta esperada não encontrada: ${id}`)
  return def
}

describe('catálogo, validação declarativa e pureza dos casos Klara e Camille', () => {
  it('registra Klara (de) e Camille (fr), aprova validateDiscoveryDef e itens RPG', () => {
    expect(DISCOVERIES).toHaveLength(2)
    const klara = requireDiscovery(KLARA_ID)
    const camille = requireDiscovery(CAMILLE_ID)

    expect(klara.lang).toBe('de')
    expect(klara.sourcePoint.cityId).toBe('freiburg')
    expect(klara.sourcePoint.npcId).toBe('klara')
    expect(camille.lang).toBe('fr')
    expect(camille.sourcePoint.cityId).toBe('strasbourg')
    expect(camille.sourcePoint.npcId).toBe('camille')

    expect(validateDiscoveryDef(klara, { world, rpg })).toEqual({ ok: true, errors: [] })
    expect(validateDiscoveryDef(camille, { world, rpg })).toEqual({ ok: true, errors: [] })

    for (const def of [klara, camille]) {
      for (const mode of ['leitura', 'escuta', 'escrita', 'fala'] as const) {
        expect(validateChallenge(discoveryEvidenceChallenge(def, mode))).toEqual({ ok: true, erros: [] })
      }
    }

    const mapaPraca = rpg.items.find(i => i.id === 'mapa-praca')
    const roteiroCamille = rpg.items.find(i => i.id === 'roteiro-camille')
    expect(mapaPraca).toMatchObject({ id: 'mapa-praca', name: 'Platzkarte Münsterplatz', kind: 'ferramenta' })
    expect(roteiroCamille).toMatchObject({ id: 'roteiro-camille', name: 'Plan de Camille', kind: 'ferramenta' })

    const indexSrc = readFileSync(join(process.cwd(), 'src/content/descobertas/index.ts'), 'utf8')
    expect(validateContentPurity('descobertas/index.ts', indexSrc)).toEqual([])
    expect(findPaidApiReferences(indexSrc)).toEqual([])
    for (const file of ['klara-mapa-kaufhaus.json', 'camille-orientacao-gare.json']) {
      const raw = readFileSync(join(process.cwd(), 'src/content/descobertas', file), 'utf8')
      expect(findPaidApiReferences(raw)).toEqual([])
    }
  })

  it('mantém ordem fixa [0, 1, 2], variante inicial no índice 1 e B1 sem entregar o nome do destino de graça', () => {
    const klara = requireDiscovery(KLARA_ID)
    expect(klara.targets.map(t => t.id)).toEqual(['fischbrunnen', 'kornhaus', 'martinstor'])
    expect(klara.variants.map(v => v.id)).toEqual(['rota-kornhaus', 'rota-martinstor', 'rota-fischbrunnen'])
    expect(klara.variants[0].correctTargetId).toBe('kornhaus')
    expect(klara.variants.map(v => klara.targets.findIndex(t => t.id === v.correctTargetId))).toEqual([1, 2, 0])

    for (const t of klara.targets) {
      expect(t.description.text.toLowerCase()).not.toContain(t.title.toLowerCase())
    }
    for (const v of klara.variants) {
      const b1Text = [v.source.B1.heading, ...v.source.B1.lines.map(l => l.text)].join(' ').toLowerCase()
      const correctTitle = klara.targets.find(t => t.id === v.correctTargetId)!.title.toLowerCase()
      expect(b1Text).not.toContain(correctTitle)
    }

    const camille = requireDiscovery(CAMILLE_ID)
    expect(camille.targets.map(t => t.id)).toEqual(['cathedrale', 'maison-kammerzell', 'quai-ill'])
    expect(camille.variants.map(v => v.id)).toEqual(['destino-kammerzell', 'destino-ill', 'destino-cathedrale'])
    expect(camille.variants[0].correctTargetId).toBe('maison-kammerzell')
    expect(camille.variants.map(v => camille.targets.findIndex(t => t.id === v.correctTargetId))).toEqual([1, 2, 0])

    for (const t of camille.targets) {
      expect(t.description.text.toLowerCase()).not.toContain(t.title.toLowerCase())
    }
    for (const v of camille.variants) {
      const b1Text = [v.source.B1.heading, ...v.source.B1.lines.map(l => l.text)].join(' ').toLowerCase()
      const correctTitle = camille.targets.find(t => t.id === v.correctTargetId)!.title.toLowerCase()
      expect(b1Text).not.toContain(correctTitle)
    }
  })

  it('tem vocabulário rico por idioma cujas regexes casam com textos reais das descobertas', () => {
    for (const def of DISCOVERIES) {
      const corpus = [
        ...def.targets.flatMap(t => [
          t.title,
          t.subtitle ?? '',
          t.caption.text,
          t.description.text,
          ...LEVELS.flatMap(lv => [t.inspect[lv].text, ...t.arrivalScene[lv].lines.map(l => l.text)]),
        ]),
        ...def.variants.flatMap(v =>
          LEVELS.flatMap(lv => [
            v.source[lv].heading,
            ...v.source[lv].lines.map(l => l.text),
            v.hint[lv].text,
            v.wrongFeedback[lv].text,
            v.rightFeedback[lv].text,
          ]),
        ),
      ].join('\n')

      const words = def.lexicon?.[def.lang] ?? []
      expect(words.length).toBeGreaterThanOrEqual(10)
      for (const w of words) {
        const re = new RegExp(w.re, 'i')
        expect(re.test(corpus), `${def.id}: regex "${w.re}" (${w.de}) não casou no corpus`).toBe(true)
      }
    }
  })
})

describe('caminhabilidade real, distâncias seguras e rotas pedestres em Freiburg e Strasbourg', () => {
  it('Klara (Freiburg ×1,5): origem e 3 marcos ancorados são caminháveis, alcançáveis e respeitam NPCs, ronda, encomendas e estação', () => {
    const klara = requireDiscovery(KLARA_ID)
    const { content, map } = world.cities.freiburg
    const sourceAt = discoveryPointPosition(klara.sourcePoint, content, map)
    expect(klara.sourcePoint.mapAnchor).toBeDefined()
    expect(sourceAt).toEqual({ x: -30, z: 19.2 })
    expect(isBlocked(freiburgMapa, sourceAt)).toBe(false)

    const startToSource = walkingRoute(map, map.anchors.start, sourceAt)
    expect(startToSource.length).toBeGreaterThan(0)
    expect(dist(startToSource[startToSource.length - 1], sourceAt)).toBeLessThan(0.01)

    const pontosKlara: Array<{ id: string; at: Vec }> = [
      { id: 'sourcePoint', at: sourceAt },
      ...klara.targets.map(t => {
        expect(t.mapAnchor, `${t.id} sem mapAnchor`).toBeDefined()
        return { id: t.id, at: discoveryTargetPosition(t, map) }
      }),
    ]

    const safeDist = TALK_RADIUS + 1
    for (const pt of pontosKlara) {
      expect(isBlocked(map, pt.at), `${pt.id} bloqueado`).toBe(false)
      for (const npc of content.npcs) {
        expect(dist(pt.at, npc.at), `${pt.id} colado em ${npc.id}`).toBeGreaterThan(safeDist)
        if (npc.ronda) {
          expect(
            distToRondaLoop(pt.at, npc.ronda.pontos),
            `${pt.id} invade trajetória fechada da ronda de ${npc.id}`,
          ).toBeGreaterThan(safeDist)
          const period = npc.ronda.pontos.reduce((sum, p, i, points) =>
            sum + npc.ronda!.parada + dist(p, points[(i + 1) % points.length]) / npc.ronda!.velocidade, 0)
          for (let t = 0; t <= period; t += 1) {
            expect(
              dist(pt.at, ronda(npc.ronda, t).pos),
              `${pt.id} colide com ronda de ${npc.id} em t=${t}s`,
            ).toBeGreaterThan(safeDist)
          }
        }
      }
      // Lena (inclusive passeio ±4 em x) e lenaWait
      for (const lenaPos of [
        map.anchors.lena!,
        { x: map.anchors.lena!.x - 4, z: map.anchors.lena!.z },
        { x: map.anchors.lena!.x + 4, z: map.anchors.lena!.z },
        map.anchors.lenaWait!,
      ]) {
        expect(dist(pt.at, lenaPos), `${pt.id} próximo de Lena`).toBeGreaterThan(safeDist)
      }
      // Encomendas e estação em Freiburg
      for (const order of ORDERS) {
        if (order.cluePoint.cityId === 'freiburg') {
          expect(dist(pt.at, order.cluePoint.at), `${pt.id} próximo da pista ${order.id}`).toBeGreaterThan(safeDist)
        }
        if (order.counterPoint.cityId === 'freiburg') {
          expect(dist(pt.at, order.counterPoint.at), `${pt.id} próximo do balcão ${order.id}`).toBeGreaterThan(safeDist)
        }
      }
      for (const st of map.stations ?? []) {
        expect(dist(pt.at, st.at), `${pt.id} próximo da estação ${st.label}`).toBeGreaterThan(safeDist)
      }
    }

    for (const target of klara.targets) {
      const targetAt = discoveryTargetPosition(target, map)
      const fromSource = walkingRoute(map, sourceAt, targetAt)
      expect(fromSource.length).toBeGreaterThan(0)
      expect(dist(fromSource[fromSource.length - 1], targetAt)).toBeLessThan(0.01)

      const fromStart = walkingRoute(map, map.anchors.start, targetAt)
      expect(fromStart.length).toBeGreaterThan(0)
      expect(dist(fromStart[fromStart.length - 1], targetAt)).toBeLessThan(0.01)
    }
  })

  it('Camille (Strasbourg): origem e 3 marcos são caminháveis, longe da árvore/Gare/Henri/Théo e alcançáveis', () => {
    const camille = requireDiscovery(CAMILLE_ID)
    const { content, map } = world.cities.strasbourg
    const sourceAt = discoveryPointPosition(camille.sourcePoint, content, map)
    expect(isBlocked(strasbourgMapa, sourceAt)).toBe(false)

    // Longe da árvore (-20, 6) e fora do raio da Gare (-27, 10)
    expect(dist(sourceAt, { x: -20, z: 6 })).toBeGreaterThan(2)
    for (const st of map.stations ?? []) {
      expect(dist(sourceAt, st.at)).toBeGreaterThan(TALK_RADIUS + 2)
    }
    const startToSource = walkingRoute(map, map.anchors.start, sourceAt)
    expect(startToSource.length).toBeGreaterThan(0)
    expect(dist(startToSource[startToSource.length - 1], sourceAt)).toBeLessThan(0.01)

    // Maison Kammerzell fora do balcão de Henri (-14, 11.5); Quai de l'Ill fora do estojo de Théo (12.5, 19.6)
    const kammerzell = camille.targets.find(t => t.id === 'maison-kammerzell')!
    const quaiIll = camille.targets.find(t => t.id === 'quai-ill')!
    const henriOrder = ORDERS.find(o => o.id === 'weber-alsacia')!
    expect(dist(discoveryTargetPosition(kammerzell, map), henriOrder.counterPoint.at)).toBeGreaterThan(TALK_RADIUS + 1)
    const estojo = content.spots!.find(s => s.id === 'estojo-ill')!
    expect(dist(discoveryTargetPosition(quaiIll, map), estojo.at)).toBeGreaterThan(TALK_RADIUS + 1)

    for (const target of camille.targets) {
      const targetAt = discoveryTargetPosition(target, map)
      expect(isBlocked(map, targetAt), `${target.id} bloqueado`).toBe(false)
      for (const npc of content.npcs) {
        expect(dist(targetAt, npc.at)).toBeGreaterThan(TALK_RADIUS + 1)
      }
      const fromSource = walkingRoute(map, sourceAt, targetAt)
      expect(fromSource.length).toBeGreaterThan(0)
      expect(dist(fromSource[fromSource.length - 1], targetAt)).toBeLessThan(0.01)

      const fromStart = walkingRoute(map, map.anchors.start, targetAt)
      expect(fromStart.length).toBeGreaterThan(0)
      expect(dist(fromStart[fromStart.length - 1], targetAt)).toBeLessThan(0.01)
    }
  })
})

describe('fluxo completo A1/A2/B1, efeitos reais compatíveis com PR #46 e isolamento por idioma/modalidade', () => {
  it('Klara e Camille funcionam em A1, A2 e B1 nas 3 variantes com efeitos no mundo, procedência e travelPrompts', () => {
    const klara = requireDiscovery(KLARA_ID)
    const camille = requireDiscovery(CAMILLE_ID)

    for (const level of LEVELS) {
      for (const def of [klara, camille]) {
        const city = world.cities[def.sourcePoint.cityId]
        for (const variant of def.variants) {
          const g = newGame(city.content, city.map, level, { now: 1000 }, rpg)
          const opened = openDiscovery(g, def, { variantId: variant.id })
          expect(opened.variant.id).toBe(variant.id)
          inspectDiscoverySource(g, def)
          for (const t of def.targets) inspectDiscoveryTarget(g, def, t.id)

          const pick = submitDiscoveryChoice(g, def, variant.correctTargetId, { audio: { muted: true } })
          expect(pick.ok).toBe(true)
          expect(pick.stage).toBe('destino-descoberto')
          expect(pick.rewardGranted).toBe(true)

          const target = def.targets.find(t => t.id === variant.correctTargetId)!
          g.state.player = discoveryTargetPosition(target, g.map)
          const arrival = confirmDiscoveryArrival(g, def)
          expect(arrival.ok).toBe(true)
          expect(arrival.stage).toBe('concluida')
          expect(arrival.firstTry).toBe(true)
          expect(arrival.rewardGranted).toBe(true)

          const langSkills = g.state.profile[def.lang]
          if (level === 'A1') {
            expect(langSkills?.leitura.demonstrado ?? 0).toBe(0)
            expect(langSkills?.leitura.exposicao ?? 0).toBeGreaterThan(0)
          } else {
            expect(langSkills?.leitura.demonstrado ?? 0).toBeGreaterThanOrEqual(1)
          }

          if (def.id === KLARA_ID) {
            expect(g.state.hero.items['mapa-praca']).toBe(1)
            expect(g.state.hero.friends.Klara).toBe(1)
            expect(g.state.flags).toEqual(expect.arrayContaining([
              'klara:feito',
              'pista:klara-weber',
              'pista:kornhaus-lukas',
              'klara:mapa-concluido',
            ]))
            const prov = getItemProvenance(g.state.hero, 'mapa-praca')
            expect(prov[0]).toMatchObject({ city: 'freiburg', npc: 'Klara' })
            const prompts = activeDiscoveryTravelPrompts(DISCOVERIES, g.state.discoveries, 'freiburg')
            expect(prompts.some(p => p.discoveryId === KLARA_ID && p.toCity === 'strasbourg')).toBe(true)
          } else {
            expect(g.state.hero.items['roteiro-camille']).toBe(1)
            expect(g.state.hero.friends.Camille).toBe(1)
            expect(g.state.flags).toEqual(expect.arrayContaining([
              'camille:mapa-lido',
              'camille:orientou',
              'pista:freiburg-trem-camille',
              'camille',
              'camille:orientacao-concluida',
            ]))
            const prov = getItemProvenance(g.state.hero, 'roteiro-camille')
            expect(prov[0]).toMatchObject({ city: 'strasbourg', npc: 'Camille' })
            const prompts = activeDiscoveryTravelPrompts(DISCOVERIES, g.state.discoveries, 'strasbourg')
            expect(prompts.some(p => p.discoveryId === CAMILLE_ID && p.toCity === 'freiburg' && p.replayFareIfBroke)).toBe(true)
          }
        }
      }
    }
  })

  it('respeita alreadyRewardedIfFlag (sem duplicação com PR #46) e recupera erros específicos por alvo e marco errado', () => {
    const klara = requireDiscovery(KLARA_ID)
    const gLegacy = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'B1', { now: 1000 }, rpg)
    gLegacy.state.flags.push('klara:feito')
    openDiscovery(gLegacy, klara)
    inspectDiscoverySource(gLegacy, klara)
    const legacyPick = submitDiscoveryChoice(gLegacy, klara, klara.variants[0].correctTargetId)
    expect(legacyPick.ok).toBe(true)
    expect(legacyPick.rewardGranted).toBe(false)
    expect(gLegacy.state.hero.items['mapa-praca']).toBeUndefined()

    const camille = requireDiscovery(CAMILLE_ID)
    const gRec = newGame(world.cities.strasbourg.content, world.cities.strasbourg.map, 'A2', { now: 1000 }, rpg)
    openDiscovery(gRec, camille, { variantId: 'destino-kammerzell' })
    inspectDiscoverySource(gRec, camille)

    const wrong = submitDiscoveryChoice(gRec, camille, 'cathedrale')
    expect(wrong.ok).toBe(false)
    expect(wrong.canRetry).toBe(true)
    expect(wrong.feedback?.text).toBe(camille.variants[0].wrongTargetFeedback!.cathedrale.A2.text)

    const right = submitDiscoveryChoice(gRec, camille, 'maison-kammerzell')
    expect(right.ok).toBe(true)
    expect(right.recovered).toBe(true)

    // Chegada física ao marco errado não trava e devolve feedback concreto
    gRec.state.player = { ...camille.targets[2].at } // quai-ill
    const wrongArrival = confirmDiscoveryArrival(gRec, camille)
    expect(wrongArrival.ok).toBe(false)
    expect(wrongArrival.wrongLandmark).toBe(true)
    expect(wrongArrival.feedback?.text).toBe(camille.variants[0].wrongTargetFeedback!['quai-ill'].A2.text)

    // Chegada física ao marco certo usa afterRecovery
    gRec.state.player = { ...camille.targets[1].at } // maison-kammerzell
    const okArrival = confirmDiscoveryArrival(gRec, camille)
    expect(okArrival.ok).toBe(true)
    expect(okArrival.firstTry).toBe(false)
    expect(okArrival.lines).toEqual(camille.variants[0].arrivalConfirm.A2.afterRecovery)

    // Trocar de variante não duplica recompensa
    resetDiscoveryForNextVariant(gRec, camille)
    openDiscovery(gRec, camille)
    inspectDiscoverySource(gRec, camille)
    const secondPick = submitDiscoveryChoice(gRec, camille, camille.variants[1].correctTargetId)
    expect(secondPick.ok).toBe(true)
    expect(secondPick.rewardGranted).toBe(false)
    expect(gRec.state.hero.items['roteiro-camille']).toBe(1)
  })

  it('isola perfis e vocabulário entre de e fr e mantém leitura, escuta, escrita e fala estritamente separados', () => {
    const klara = requireDiscovery(KLARA_ID)
    const camille = requireDiscovery(CAMILLE_ID)

    // 1) Isolamento de perfil e vocabulário entre de e fr no mesmo jogador
    const gDe = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'B1', { now: 1000 }, rpg)
    openDiscovery(gDe, klara)
    inspectDiscoverySource(gDe, klara)
    const deWord = discoveryLexiconForLang(klara, 'de')[0]
    consultDiscoveryWord(gDe, klara, deWord, 'Klara', false, true)
    const savedDe = saveDiscoveryWord(gDe, klara, deWord, 'Klara')
    expect(savedDe.duplicate).toBe(false)
    expect(savedDe.entry.lang).toBe('de')
    expect(saveDiscoveryWord(gDe, klara, deWord, 'Klara').duplicate).toBe(true)

    // Tentativa de crédito em escuta com texto já visto e sem clipe MP3 real deve ser recusada
    expect(recordDiscoveryAudioPlayed(gDe, klara, 'inexistente', {
      muted: false,
      audioOnly: true,
      availableAudioIds: new Set(['inexistente']),
    })).toBe(false)

    submitDiscoveryChoice(gDe, klara, klara.variants[0].correctTargetId, { audio: { muted: true } })
    expect(gDe.state.profile.de?.leitura.demonstrado).toBe(1)
    expect(gDe.state.profile.de?.escuta.demonstrado).toBe(0)
    expect(gDe.state.profile.de?.escrita.demonstrado).toBe(0)
    expect(gDe.state.profile.de?.fala.demonstrado).toBe(0)
    expect(gDe.state.profile.fr).toBeUndefined()

    // Transfere perfil e vocab para Strasbourg (fr)
    const gFr = newGame(world.cities.strasbourg.content, world.cities.strasbourg.map, 'B1', {
      hero: gDe.state.hero,
      profile: gDe.state.profile,
      vocab: gDe.state.vocab,
      discoveries: gDe.state.discoveries,
      now: 2000,
    }, rpg)
    openDiscovery(gFr, camille)
    inspectDiscoverySource(gFr, camille)
    const frWord = discoveryLexiconForLang(camille, 'fr')[0]
    const savedFr = saveDiscoveryWord(gFr, camille, frWord, 'Camille')
    expect(savedFr.duplicate).toBe(false)
    expect(savedFr.entry.lang).toBe('fr')

    submitDiscoveryChoice(gFr, camille, camille.variants[0].correctTargetId, { audio: { muted: true } })
    expect(gFr.state.profile.de?.leitura.demonstrado).toBe(1)
    expect(gFr.state.profile.fr?.leitura.demonstrado).toBe(1)
    expect(gFr.state.profile.fr?.escuta.demonstrado).toBe(0)
    expect(gFr.state.profile.fr?.escrita.demonstrado).toBe(0)
    expect(gFr.state.profile.fr?.fala.demonstrado).toBe(0)
    expect(Object.values(gFr.state.vocab.entries).filter(e => e.saved && e.lang === 'de')).toHaveLength(1)
    expect(Object.values(gFr.state.vocab.entries).filter(e => e.saved && e.lang === 'fr')).toHaveLength(1)

    // 2) Produção própria: todas as producoes autorais de Klara e Camille funcionam em escrita e fala sem cópia
    for (const def of [klara, camille]) {
      const city = world.cities[def.sourcePoint.cityId]
      for (const level of LEVELS) {
        for (const variant of def.variants) {
          for (const input of ['escrita', 'fala'] as const) {
            for (const prod of variant.producoes[level]) {
              const gp = newGame(city.content, city.map, level, { now: 3000 }, rpg)
              openDiscovery(gp, def, { variantId: variant.id })
              inspectDiscoverySource(gp, def)
              const res = submitDiscoveryProduction(gp, def, prod, input)
              expect(res.ok, `${def.id}/${variant.id}/${level}/${input}: "${prod}" falhou`).toBe(true)
              expect(res.rejectedAsCopy).toBe(false)
              const skills = gp.state.profile[def.lang]!
              const other = input === 'escrita' ? 'fala' : 'escrita'
              expect(skills[other].demonstrado).toBe(0)
              expect(skills.leitura.demonstrado).toBe(0)
              expect(skills.escuta.demonstrado).toBe(0)
              if (level === 'A1') {
                expect(skills[input].demonstrado).toBe(0)
                expect(skills[input].exposicao).toBeGreaterThan(0)
              } else {
                expect(skills[input].demonstrado).toBe(1)
              }
            }
          }
        }
      }
    }

    // 3) Cópia literal de título/texto visível na cena é rejeitada
    const gCopy = newGame(world.cities.freiburg.content, world.cities.freiburg.map, 'B1', { now: 4000 }, rpg)
    openDiscovery(gCopy, klara, { variantId: 'rota-kornhaus' })
    const copyAttempt = submitDiscoveryProduction(gCopy, klara, 'Kornhaus', 'escrita')
    expect(copyAttempt.ok).toBe(false)
    expect(copyAttempt.rejectedAsCopy).toBe(true)
    expect(gCopy.state.profile.de?.escrita.demonstrado ?? 0).toBe(0)
  })
})

describe('auditoria anti-clique-cego e integração CLI nos casos reais', () => {
  it('clique cego no 1º botão falha em variants[0] e variants[1] e nunca soma demonstrado', () => {
    for (const def of DISCOVERIES) {
      const city = world.cities[def.sourcePoint.cityId]
      for (const level of LEVELS) {
        for (const [idx, variant] of def.variants.entries()) {
          const g = newGame(city.content, city.map, level, { now: 1000 }, rpg)
          openDiscovery(g, def, { variantId: variant.id })
          const pick = submitDiscoveryChoice(g, def, def.targets[0].id, { audio: { muted: true } })
          if (idx === 0 || idx === 1) {
            expect(pick.ok).toBe(false)
          } else {
            expect(pick.ok).toBe(true)
          }
          const skills = g.state.profile[def.lang]
          const totalDem = skills
            ? skills.leitura.demonstrado + skills.escuta.demonstrado + skills.escrita.demonstrado + skills.fala.demonstrado
            : 0
          expect(totalDem).toBe(0)
        }
      }
    }
  })

  it('auditDiscoveriesFirstButton aprova os 2 casos reais nos 3 níveis sem vazamento de gabarito nem regressão', () => {
    const snapshots: VisaoDescoberta[] = []
    const violacoes: string[] = []
    const resultados = auditDiscoveriesFirstButton(DISCOVERIES, world, LEVELS, {
      rpg,
      aoObservarVisao: (v) => {
        snapshots.push(v)
        violacoes.push(...auditarIsolamentoVisaoDescoberta(v))
      },
    })

    // 2 descobertas × 3 níveis × 3 variantes × 2 estratégias = 36 execuções
    expect(resultados).toHaveLength(36)
    expect(snapshots).toHaveLength(18)
    expect(violacoes).toEqual([])
    expect(temRegressao(resultados)).toBe(false)
    expect(resultados.every(r => r.classificacao === 'ok')).toBe(true)

    const seguePista = resultados.filter(r => r.estrategia === 'segue-pista')
    expect(seguePista).toHaveLength(18)
    for (const r of seguePista) {
      expect(r.resultado).toBe('cumpriu-objetivo')
      expect(r.erros).toBe(0)
      expect(r.persistiuNoSave).toBe(true)
      if (r.nivel === 'A2' || r.nivel === 'B1') {
        expect(r.evidencia.categoria).toBe('demonstrada')
        expect(r.evidencia.demonstradoPorSkill.leitura).toBeGreaterThanOrEqual(1)
      }
    }

    const primeiroBotao = resultados.filter(r => r.estrategia === 'primeiro-botao')
    expect(primeiroBotao).toHaveLength(18)
    for (const r of primeiroBotao) {
      expect(r.evidencia.demonstradoTotal).toBe(0)
    }
    expect(primeiroBotao.filter(r => r.resultado === 'errou-sem-concluir')).toHaveLength(12)
  })

  it('CLI scripts/turista.mjs inclui as descobertas no modo padrão sem alterar o modo --dados', () => {
    const padraoOut = execFileSync(process.execPath, ['scripts/turista.mjs', '--json'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    })
    const padrao = JSON.parse(padraoOut) as {
      regressao: boolean
      resumo: { total: number; regressao: number }
      resultados: Array<{ id: string; npc: string; grupoContrastante?: string }>
    }
    expect(padrao.regressao).toBe(false)
    expect(padrao.resumo.regressao).toBe(0)
    expect(padrao.resultados.filter(r => r.grupoContrastante === `descoberta:${KLARA_ID}`)).toHaveLength(18)
    expect(padrao.resultados.filter(r => r.grupoContrastante === `descoberta:${CAMILLE_ID}`)).toHaveLength(18)

    const provaPath = join(process.cwd(), 'src/content/data/turista-prova.json')
    const dadosOut = execFileSync(process.execPath, ['scripts/turista.mjs', '--dados', provaPath, '--json'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    })
    const dados = JSON.parse(dadosOut) as { regressao: boolean; resumo: { total: number; regressao: number } }
    expect(dados.regressao).toBe(false)
    expect(dados.resumo.total).toBe(6)
    expect(dados.resumo.regressao).toBe(0)
  })
})
