import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ORDERS, orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { world } from '../content/world.ts'
import { newGame } from './game.ts'
import { isBlocked } from './map.ts'
import { migrate, SAVE_VERSION, saveV } from './pedagogia.ts'
import { validateContentPurity, findPaidApiReferences } from './validar-conteudo.ts'
import { travel } from './world.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'
import {
  activeOrderPointInCity,
  activeOrderTravelPrompts,
  chooseOption,
  cityOrderProps,
  confirmReturn,
  consultClue,
  consultOrderWord,
  inspectOption,
  nearbyOrderPoint,
  orderPointPosition,
  openClue,
  recordOrderAudioPlayed,
  resetOrderForNextVariant,
  revealOrderGloss,
  saveOrderWord,
  startOrder,
  validateOrderDef,
  type OrderDef,
} from './encomendas.ts'

const weberOrder = orderById('weber-alsacia')!

function loadManifestRealClips(): Set<string> {
  const raw = readFileSync(join(process.cwd(), 'public/voz/manifest.json'), 'utf8')
  const parsed = JSON.parse(raw) as { clips: Array<{ id: string; bytes?: number; sha256?: string }> }
  return new Set(parsed.clips.filter(c => (c.bytes ?? 0) > 0 && Boolean(c.sha256)).map(c => c.id))
}

describe('validação declarativa e fronteiras das encomendas', () => {
  it('valida weber-alsacia com mundo, mapa caminhável, catálogo RPG e pureza de conteúdo', () => {
    expect(ORDERS.length).toBeGreaterThanOrEqual(1)
    expect(weberOrder).toBeDefined()

    const res = validateOrderDef(weberOrder, { world, rpg })
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)

    // Todos os pontos consultáveis precisam ser caminháveis no mapa real.
    expect(isBlocked(freiburgMapa, weberOrder.cluePoint.at)).toBe(false)
    expect(isBlocked(strasbourgMapa, weberOrder.counterPoint.at)).toBe(false)
    expect(isBlocked(freiburgMapa, weberOrder.returnPoint.at)).toBe(false)

    // As duas capas possuem o mesmo título e posições fixas distintas.
    expect(weberOrder.options).toHaveLength(2)
    expect(weberOrder.options[0].title).toBe(weberOrder.options[1].title)
    expect(weberOrder.options[0].id).not.toBe(weberOrder.options[1].id)

    // Pureza do módulo em src/content/encomendas/index.ts e zero API paga.
    const indexSrc = readFileSync(join(process.cwd(), 'src/content/encomendas/index.ts'), 'utf8')
    expect(validateContentPurity('encomendas/index.ts', indexSrc)).toEqual([])
    expect(findPaidApiReferences(indexSrc)).toEqual([])
  })

  it('rejeita definição de encomenda inválida (ponto bloqueado, falta de cobertura de variante ou item RPG inexistente)', () => {
    const broken = structuredClone(weberOrder)
    broken.cluePoint.at = { x: 2, z: -8 } // centro do Münster em Freiburg (bloqueado)
    broken.variants[1].correctOptionId = broken.options[0].id // nenhuma variante cobre options[1]
    broken.clueReward = { reward: { item: 'item-fantasma' } }

    const res = validateOrderDef(broken, { world, rpg })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.includes('não é caminhável'))).toBe(true)
    expect(res.errors.some(e => e.includes('nenhuma variante aponta'))).toBe(true)
    expect(res.errors.some(e => e.includes('item-fantasma'))).toBe(true)
  })
})

describe('dois pedidos com mesmas posições fixas e engano recuperável', () => {
  it('jogador que usa a pista entrega ambos os pedidos corretamente com posições fixas das capas', () => {
    for (const variant of weberOrder.variants) {
      // As opções nunca mudam de posição entre pedidos.
      expect(weberOrder.options.map(o => o.id)).toEqual(['edicao-ponte', 'edicao-catedral'])

      const gFr = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
      const clue = startOrder(gFr, weberOrder, { variantId: variant.id })
      expect(clue.newlyStarted).toBe(true)
      expect(clue.variant.id).toBe(variant.id)

      // Viaja para Strasbourg preservando a mesma encomenda
      const gSt = newGame(strasbourg, strasbourgMapa, 'B1', {
        hero: gFr.state.hero,
        profile: gFr.state.profile,
        vocab: gFr.state.vocab,
        orders: gFr.state.orders,
        now: 2000,
      }, rpg)

      // Inspeciona as capas e escolhe conforme a pista
      const ins0 = inspectOption(gSt, weberOrder, weberOrder.options[0].id)
      const ins1 = inspectOption(gSt, weberOrder, weberOrder.options[1].id)
      expect(ins0.ok && ins1.ok).toBe(true)

      const delivered = chooseOption(gSt, weberOrder, variant.correctOptionId, { audio: { muted: true } })
      expect(delivered.ok).toBe(true)
      expect(delivered.stage).toBe('entregue')
      expect(delivered.swapped).toBe(false)

      // Volta a Freiburg e confirma o retorno
      const gBack = newGame(freiburg, freiburgMapa, 'B1', {
        hero: gSt.state.hero,
        profile: gSt.state.profile,
        vocab: gSt.state.vocab,
        orders: gSt.state.orders,
        now: 3000,
      }, rpg)
      const ret = confirmReturn(gBack, weberOrder)
      expect(ret.ok).toBe(true)
      expect(ret.stage).toBe('concluida')
      expect(ret.firstTry).toBe(true)
      expect(ret.lines).toEqual(variant.returnScene.B1.firstTry)
    }
  })

  it('escolher sempre a 1ª capa produz pelo menos 1 engano recuperável com detalhe concreto e troca bem-sucedida', () => {
    let recoverableMistakes = 0

    for (const variant of weberOrder.variants) {
      const g = newGame(strasbourg, strasbourgMapa, 'A2', { now: 1000 }, rpg)
      startOrder(g, weberOrder, { variantId: variant.id })

      // Jogador sempre escolhe options[0] primeiro
      const firstPick = chooseOption(g, weberOrder, weberOrder.options[0].id, { audio: { muted: true } })
      if (!firstPick.ok) {
        recoverableMistakes++
        expect(firstPick.canSwap).toBe(true)
        expect(firstPick.stage).toBe('pista-lida') // não trava!
        expect(firstPick.feedback?.text).toContain('pont')
        expect(firstPick.feedback?.text).toContain('cathédrale')
        expect(firstPick.progress.wrongAttempts).toBe(1)
        expect(firstPick.progress.mistakes).toBe(1)
        expect(firstPick.progress.firstTry).toBe(false)

        // Troca pela 2ª capa após o feedback concreto
        const swap = chooseOption(g, weberOrder, weberOrder.options[1].id, { audio: { muted: true } })
        expect(swap.ok).toBe(true)
        expect(swap.stage).toBe('entregue')
        expect(swap.swapped).toBe(true)
        expect(swap.progress.deliveredFirstTry).toBe(false)

        // Retorno reage à troca (afterSwap)
        const ret = confirmReturn(g, weberOrder)
        expect(ret.ok).toBe(true)
        expect(ret.firstTry).toBe(false)
        expect(ret.lines).toEqual(variant.returnScene.A2.afterSwap)
      } else {
        expect(firstPick.stage).toBe('entregue')
      }
    }

    expect(recoverableMistakes).toBeGreaterThanOrEqual(1)
  })

  it('suporta encomenda 100% na mesma cidade puramente por dados (base para t2 na padaria)', () => {
    const sameCityOrder: OrderDef = structuredClone(weberOrder)
    sameCityOrder.id = 'teste-mesma-cidade'
    sameCityOrder.clueLang = 'de'
    sameCityOrder.counterLang = 'de'
    sameCityOrder.cluePoint = { cityId: 'freiburg', at: { x: -4, z: 13.6 }, label: 'Balcão', propKind: 'vitrine' }
    sameCityOrder.counterPoint = { cityId: 'freiburg', at: { x: -4, z: 13.6 }, label: 'Balcão', propKind: 'vitrine' }
    sameCityOrder.returnPoint = { cityId: 'freiburg', at: { x: -4, z: 13.6 }, label: 'Balcão', propKind: 'vitrine' }
    sameCityOrder.clueReward = { reward: { xp: 5 }, flags: ['teste:pista'] }
    sameCityOrder.counterReward = { reward: { xp: 10 }, flags: ['teste:entregue'] }
    sameCityOrder.returnReward = { reward: { xp: 15 }, flags: ['teste:concluida'] }

    expect(validateOrderDef(sameCityOrder, { world, rpg }).ok).toBe(true)

    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(g, sameCityOrder, { variantId: 'pedido-catedral' })
    inspectOption(g, sameCityOrder, 'edicao-catedral')
    const res = chooseOption(g, sameCityOrder, 'edicao-catedral', { audio: { muted: true } })
    expect(res.ok).toBe(true)
    expect(res.evidences).toHaveLength(1)
    expect(res.evidences[0].lang).toBe('de')
    expect(g.state.profile.de.leitura.demonstrado).toBe(1)
    const ret = confirmReturn(g, sameCityOrder)
    expect(ret.ok).toBe(true)
    expect(ret.stage).toBe('concluida')
  })
})

describe('persistência cross-cidade no save v3 e idempotência de recompensas', () => {
  it('preserva variante, etapa e flags ao fechar/reabrir entre pista, entrega e retorno sem duplicar recompensas', () => {
    // 1. Freiburg: lê a carta na variante 2 (catedral)
    const g1 = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const start1 = openClue(g1, weberOrder, { variantId: 'pedido-catedral' })
    expect(start1.rewardGranted).toBe(true)
    expect(g1.state.hero.items['carta-weber']).toBe(1)
    expect(g1.state.hero.xp).toBe(25)
    expect(g1.state.flags).toContain('weber:feito')
    expect(g1.state.flags).toContain('pista:strasbourg-livro')

    // Reabrir a carta nunca muda a variante nem duplica recompensa
    const startAgain = openClue(g1, weberOrder, { variantId: 'pedido-ponte' })
    expect(startAgain.newlyStarted).toBe(false)
    expect(startAgain.rewardGranted).toBe(false)
    expect(startAgain.variant.id).toBe('pedido-catedral')
    expect(g1.state.hero.items['carta-weber']).toBe(1)
    expect(g1.state.hero.xp).toBe(25)

    // Pista de viagem ativa para Strasbourg
    const promptsToSt = activeOrderTravelPrompts(ORDERS, g1.state.orders, 'freiburg')
    expect(promptsToSt).toHaveLength(1)
    expect(promptsToSt[0].toCity).toBe('strasbourg')

    // Viaja para Strasbourg e fecha/salva o jogo no meio do caminho
    const goSt = travel(g1.state.hero, world, 'strasbourg')
    expect(goSt.ok).toBe(true)
    const mem1 = loadSavedMemory(null)
    captureMemory(mem1, g1)
    const raw1 = serializeSavedMemory(mem1)
    const parsed1 = JSON.parse(raw1) as { v: number; orders?: Record<string, unknown> }
    expect(parsed1.v).toBe(SAVE_VERSION)
    expect(parsed1.orders?.['weber-alsacia']).toBeDefined()

    // 2. Reabre o jogo em Strasbourg a partir do save v3
    const restored1 = loadSavedMemory(raw1)
    expect(restored1.orders?.['weber-alsacia']?.variantId).toBe('pedido-catedral')
    expect(restored1.orders?.['weber-alsacia']?.stage).toBe('pista-lida')

    const g2 = newGame(strasbourg, strasbourgMapa, 'B1', {
      hero: restored1.hero,
      profile: restored1.profile,
      vocab: restored1.vocab,
      progress: restored1.progresso.strasbourg,
      orders: restored1.orders,
      now: 2000,
    }, rpg)

    // Consulta a carta no balcão (sem tradução em B1) -> variante permanece a mesma
    const consulted = consultClue(g2, weberOrder)
    expect(consulted.variant.id).toBe('pedido-catedral')
    expect(consulted.assisted).toBe(false)

    // Inspeciona e entrega a capa certa
    const moneyBeforeCounter = g2.state.hero.money
    inspectOption(g2, weberOrder, 'edicao-catedral')
    const chosen = chooseOption(g2, weberOrder, 'edicao-catedral', { audio: { muted: true } })
    expect(chosen.ok).toBe(true)
    expect(chosen.rewardGranted).toBe(true)
    expect(g2.state.hero.collection).toContain('recado-henri')
    expect(g2.state.hero.friends.Henri).toBe(1)
    expect(g2.state.hero.money).toBe(moneyBeforeCounter + 1990) // garante volta de trem!
    expect(g2.state.flags).toContain('pista:freiburg-recado-henri')
    expect(g2.state.flags).toContain('henri')

    // Pista de viagem de volta ativa para Freiburg
    const promptsBack = activeOrderTravelPrompts(ORDERS, g2.state.orders, 'strasbourg')
    expect(promptsBack).toHaveLength(1)
    expect(promptsBack[0].toCity).toBe('freiburg')

    // Fecha e reabre antes do retorno a Freiburg
    const goBack = travel(g2.state.hero, world, 'freiburg')
    expect(goBack.ok).toBe(true)
    captureMemory(restored1, g2)
    const raw2 = serializeSavedMemory(restored1)
    const restored2 = loadSavedMemory(raw2)

    // 3. Reabre em Freiburg e confirma retorno
    const g3 = newGame(freiburg, freiburgMapa, 'B1', {
      hero: restored2.hero,
      profile: restored2.profile,
      vocab: restored2.vocab,
      progress: restored2.progresso.freiburg,
      orders: restored2.orders,
      now: 3000,
    }, rpg)

    const ret1 = confirmReturn(g3, weberOrder)
    expect(ret1.ok).toBe(true)
    expect(ret1.stage).toBe('concluida')
    expect(ret1.rewardGranted).toBe(true)
    expect(ret1.alreadyCompleted).toBe(false)
    expect(g3.state.hero.items['livro-alsacia']).toBe(1)
    expect(g3.state.flags).toContain('weber:entregue')
    expect(g3.state.flags).toContain('pista:weber-entregue')

    // 4. Fecha e reabre APÓS concluir: desfecho preservado e nenhuma recompensa duplicada
    const snapshotHero = structuredClone(g3.state.hero)
    captureMemory(restored2, g3)
    const raw3 = serializeSavedMemory(restored2)
    const restored3 = loadSavedMemory(raw3)
    const g4 = newGame(freiburg, freiburgMapa, 'B1', {
      hero: restored3.hero,
      profile: restored3.profile,
      vocab: restored3.vocab,
      progress: restored3.progresso.freiburg,
      orders: restored3.orders,
      now: 4000,
    }, rpg)

    expect(g4.state.orders['weber-alsacia'].stage).toBe('concluida')
    const dupStart = startOrder(g4, weberOrder)
    const dupChoose = chooseOption(g4, weberOrder, 'edicao-catedral')
    const dupReturn = confirmReturn(g4, weberOrder)
    expect(dupStart.rewardGranted).toBe(false)
    expect(dupChoose.rewardGranted).toBe(false)
    expect(dupChoose.alreadyResolved).toBe(true)
    expect(dupReturn.rewardGranted).toBe(false)
    expect(dupReturn.alreadyCompleted).toBe(true)
    expect(g4.state.hero.xp).toBe(snapshotHero.xp)
    expect(g4.state.hero.level).toBe(snapshotHero.level)
    expect(g4.state.hero.money).toBe(snapshotHero.money)
    expect(g4.state.hero.items['livro-alsacia']).toBe(1)
    expect(g4.state.hero.items['carta-weber']).toBe(1)

    // 5. Ação explícita para testar outro pedido alterna para pedido-ponte sem duplicar recompensas
    const resetProg = resetOrderForNextVariant(g4, weberOrder)
    expect(resetProg.stage).toBe('nao-iniciada')
    expect(resetProg.variantId).toBe('pedido-ponte')
    const startNext = startOrder(g4, weberOrder)
    expect(startNext.variant.id).toBe('pedido-ponte')
    expect(startNext.rewardGranted).toBe(false) // sem farm
  })

  it('mantém compatibilidade de migração com saves v1/v2/v3 sem orders e com flags/NPCs do PR #46', () => {
    const legacyV1 = migrate(JSON.stringify({ lex: { 'das Boot': { heard: 1, understood: 1, said: 0, last: 1 } } }))
    expect(legacyV1.v).toBe(SAVE_VERSION)
    expect(legacyV1.orders).toBeUndefined()

    const saveV3NoOrders = migrate(saveV({ visitas: 2, lenaAmiga: true }))
    expect(saveV3NoOrders.v).toBe(SAVE_VERSION)
    expect(saveV3NoOrders.orders).toBeUndefined()

    // Se PR #46 já concedeu flags weber:feito / pista:freiburg-recado-henri / weber:entregue, não duplica recompensas
    const gPr46 = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    gPr46.state.flags.push('weber:feito', 'pista:freiburg-recado-henri', 'weber:entregue')
    const moneyStart = gPr46.state.hero.money
    expect(startOrder(gPr46, weberOrder, { variantId: 'pedido-ponte' }).rewardGranted).toBe(false)
    expect(chooseOption(gPr46, weberOrder, 'edicao-ponte').rewardGranted).toBe(false)
    expect(confirmReturn(gPr46, weberOrder).rewardGranted).toBe(false)
    expect(gPr46.state.hero.money).toBe(moneyStart)
    expect(gPr46.state.hero.xp).toBe(0)

    // Se city.npcs contém weber (como no PR #46), cityOrderProps marca hasNpc e desloca prop sem colidir
    const cityWithoutWeber = { id: 'freiburg', npcs: freiburg.npcs.filter(n => n.id !== 'weber') }
    const cityWithWeber = {
      id: 'freiburg',
      npcs: [...cityWithoutWeber.npcs, { id: 'weber', who: 'passant' as const, at: { x: 24, z: -4 }, color: '#4b3f72' }],
    }
    const propsMain = cityOrderProps(ORDERS, cityWithoutWeber, freiburgMapa)
    const propsPr46 = cityOrderProps(ORDERS, cityWithWeber, freiburgMapa)
    expect(propsMain[0].hasNpc).toBe(false)
    expect(propsMain[0].renderAt).toEqual({ x: 24, z: -4 })
    expect(propsPr46[0].hasNpc).toBe(true)
    expect(propsPr46[0].renderAt).not.toEqual({ x: 24, z: -4 })
    expect(isBlocked(freiburgMapa, propsPr46[0].renderAt)).toBe(false)
  })
})

describe('evidência pedagógica rigorosa: A1, A2, B1, ajuda vs domínio e leitura vs escuta', () => {
  it('A1 registra apenas exposição assistida (desenho + glosa sempre visível) e 0 em escuta', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    startOrder(g, weberOrder, { variantId: 'pedido-ponte' })
    const ins = inspectOption(g, weberOrder, 'edicao-ponte')
    expect(ins.showArtwork).toBe(true)
    expect(ins.showCaption).toBe(true)

    const res = chooseOption(g, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    expect(res.ok).toBe(true)
    expect(g.state.profile.de.leitura.demonstrado).toBe(0)
    expect(g.state.profile.de.leitura.exposicao).toBe(1)
    expect(g.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(g.state.profile.fr.leitura.exposicao).toBe(1)
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)
    expect(g.state.profile.fr.escuta.demonstrado).toBe(0)
  })

  it('B1 sem ajuda na 1ª tentativa (mesmo mudo) registra leitura autônoma (de e fr) e 0 em escuta', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(g, weberOrder, { variantId: 'pedido-catedral' })

    // Re-ler a carta original sem tradução em B1 não conta como ajuda
    const c = consultClue(g, weberOrder, { revealGloss: false })
    expect(c.assisted).toBe(false)

    // Inspeciona sem revelar tradução nem desenho
    const ins = inspectOption(g, weberOrder, 'edicao-catedral')
    expect(ins.showArtwork).toBe(false)
    expect(ins.showDescription).toBe(true)

    const res = chooseOption(g, weberOrder, 'edicao-catedral', { audio: { muted: true } })
    expect(res.ok).toBe(true)
    expect(g.state.profile.de.leitura.demonstrado).toBe(1)
    expect(g.state.profile.de.leitura.exposicao).toBe(1)
    expect(g.state.profile.fr.leitura.demonstrado).toBe(1)
    expect(g.state.profile.fr.leitura.exposicao).toBe(1)
    // Jogo mudo nunca credita escuta
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)
    expect(g.state.profile.fr.escuta.demonstrado).toBe(0)
  })

  it('B1 com tradução aberta, consulta no painel, palpite cego ou erro prévio conta apenas como exposição', () => {
    // Caso 1: abrir tradução na pista + painel de vocabulário no balcão
    const gHelp = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(gHelp, weberOrder, { variantId: 'pedido-ponte' })
    revealOrderGloss(gHelp, weberOrder, 'clue')
    inspectOption(gHelp, weberOrder, 'edicao-ponte')
    const frWord = weberOrder.lexicon!.fr[0]
    consultOrderWord(gHelp, weberOrder, 'fr', frWord, 'la lettre', 'counter', true)
    const saved = saveOrderWord(gHelp, weberOrder, 'fr', frWord, 'la lettre', 'counter')
    expect(saved.entry.saved).toBe(true)
    expect(saved.duplicate).toBe(false)

    chooseOption(gHelp, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    expect(gHelp.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gHelp.state.profile.de.leitura.exposicao).toBe(1)
    expect(gHelp.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(gHelp.state.profile.fr.leitura.exposicao).toBe(1)

    // Caso 2: palpite cego em B1 (sem inspecionar nenhuma capa)
    const gBlind = newGame(freiburg, freiburgMapa, 'B1', { now: 2000 }, rpg)
    startOrder(gBlind, weberOrder, { variantId: 'pedido-ponte' })
    const blindRes = chooseOption(gBlind, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    expect(blindRes.ok).toBe(true)
    expect(gBlind.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gBlind.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(gBlind.state.profile.fr.leitura.exposicao).toBe(1)

    // Caso 3: erro seguido de troca em B1
    const gSwap = newGame(freiburg, freiburgMapa, 'B1', { now: 3000 }, rpg)
    startOrder(gSwap, weberOrder, { variantId: 'pedido-catedral' })
    inspectOption(gSwap, weberOrder, 'edicao-ponte')
    expect(chooseOption(gSwap, weberOrder, 'edicao-ponte', { audio: { muted: true } }).ok).toBe(false)
    expect(chooseOption(gSwap, weberOrder, 'edicao-catedral', { audio: { muted: true } }).ok).toBe(true)
    expect(gSwap.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gSwap.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(gSwap.state.profile.fr.leitura.exposicao).toBeGreaterThan(1)
  })

  it('A2 diferencia legenda sem ajuda (demonstrado) de tradução aberta (só exposição)', () => {
    const gClean = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(gClean, weberOrder, { variantId: 'pedido-ponte' })
    const ins = inspectOption(gClean, weberOrder, 'edicao-ponte')
    expect(ins.showArtwork).toBe(false)
    expect(ins.showCaption).toBe(true)
    expect(ins.showDescription).toBe(false)
    chooseOption(gClean, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    expect(gClean.state.profile.de.leitura.demonstrado).toBe(1)
    expect(gClean.state.profile.fr.leitura.demonstrado).toBe(1)

    const gGloss = newGame(freiburg, freiburgMapa, 'A2', { now: 2000 }, rpg)
    startOrder(gGloss, weberOrder, { variantId: 'pedido-ponte' })
    inspectOption(gGloss, weberOrder, 'edicao-ponte', { revealGloss: true })
    chooseOption(gGloss, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    expect(gGloss.state.profile.fr.leitura.demonstrado).toBe(0)
    expect(gGloss.state.profile.fr.leitura.exposicao).toBe(1)
  })

  it('honestidade de escuta: nega MP3 inexistente ou mudo e testa contrato de reprodução somente-áudio', () => {
    const realManifest = loadManifestRealClips()
    expect(realManifest.has('hug-zjgggl')).toBe(true)
    expect(realManifest.has('weber-fake-clip')).toBe(false)

    // 1. Clipe inexistente no manifesto real -> recusa escuta
    const gNoMp3 = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(gNoMp3, weberOrder, { variantId: 'pedido-ponte' })
    expect(recordOrderAudioPlayed(gNoMp3, weberOrder, 'clue', 'weber-fake-clip', {
      muted: false, availableAudioIds: realManifest, audioOnly: true,
    })).toBe(false)
    inspectOption(gNoMp3, weberOrder, 'edicao-ponte')
    chooseOption(gNoMp3, weberOrder, 'edicao-ponte', { audio: { muted: false, availableAudioIds: realManifest } })
    expect(gNoMp3.state.profile.de.escuta.demonstrado).toBe(0)
    expect(gNoMp3.state.profile.de.leitura.demonstrado).toBe(1)

    // 2. Clipe real presente, mas jogo mudo ou com apoio escrito (audioOnly: false) -> recusa escuta
    const withAudio = new Set(['weber-pista-1', 'henri-balcao-1'])
    const gMuted = newGame(freiburg, freiburgMapa, 'B1', { now: 2000 }, rpg)
    startOrder(gMuted, weberOrder, { variantId: 'pedido-ponte' })
    expect(recordOrderAudioPlayed(gMuted, weberOrder, 'clue', 'weber-pista-1', {
      muted: true, availableAudioIds: withAudio, audioOnly: true,
    })).toBe(false)
    expect(recordOrderAudioPlayed(gMuted, weberOrder, 'clue', 'weber-pista-1', {
      muted: false, availableAudioIds: withAudio, audioOnly: false,
    })).toBe(false)
    inspectOption(gMuted, weberOrder, 'edicao-ponte')
    chooseOption(gMuted, weberOrder, 'edicao-ponte', { audio: { muted: true, availableAudioIds: withAudio } })
    expect(gMuted.state.profile.de.escuta.demonstrado).toBe(0)
    expect(gMuted.state.profile.fr.escuta.demonstrado).toBe(0)

    // 3. Contrato de um futuro adaptador somente-áudio: fixture declarativa,
    // IDs e recibos simulados. Não há clipes reais desta encomenda no acervo.
    const audioOrder = structuredClone(weberOrder)
    audioOrder.variants[0].clue.B1.lines[1].audioClipId = 'weber-pista-1'
    audioOrder.options[0].inspect.B1.audioClipId = 'henri-balcao-1'
    const gListen = newGame(freiburg, freiburgMapa, 'B1', { now: 3000 }, rpg)
    startOrder(gListen, audioOrder, { variantId: 'pedido-ponte' })
    expect(recordOrderAudioPlayed(gListen, audioOrder, 'clue', 'weber-pista-1', {
      muted: false, availableAudioIds: withAudio, audioOnly: true,
    })).toBe(true)
    expect(recordOrderAudioPlayed(gListen, audioOrder, 'counter', 'henri-balcao-1', {
      muted: false, availableAudioIds: withAudio, audioOnly: true,
    })).toBe(true)
    chooseOption(gListen, audioOrder, 'edicao-ponte', { audio: { muted: false, availableAudioIds: withAudio, audioOnly: true } })
    expect(gListen.state.profile.de.escuta.demonstrado).toBe(1)
    expect(gListen.state.profile.fr.escuta.demonstrado).toBe(1)
    expect(gListen.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gListen.state.profile.fr.leitura.demonstrado).toBe(0)
  })

  it('localiza ponto consultável próximo e resolve modo por etapa na praça', () => {
    const gFr = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    expect(nearbyOrderPoint(gFr, ORDERS)).toBeNull()

    // Aproxima da Buchhandlung Weber em Freiburg
    gFr.state.player = orderPointPosition(weberOrder.cluePoint, gFr.city, gFr.map)
    const nearClue = nearbyOrderPoint(gFr, ORDERS)
    expect(nearClue?.order.id).toBe('weber-alsacia')
    expect(nearClue?.mode).toBe('clue')

    startOrder(gFr, weberOrder, { variantId: 'pedido-ponte' })
    expect(activeOrderPointInCity(weberOrder, gFr.state.orders['weber-alsacia'], 'freiburg')?.mode).toBe('clue')

    // Em Strasbourg após pista lida, aproxima do balcão do Henri
    const gSt = newGame(strasbourg, strasbourgMapa, 'A1', { orders: gFr.state.orders, now: 2000 }, rpg)
    gSt.state.player = orderPointPosition(weberOrder.counterPoint, gSt.city, gSt.map)
    const nearCounter = nearbyOrderPoint(gSt, ORDERS)
    expect(nearCounter?.mode).toBe('counter')
    expect(nearCounter?.actionLabel).toContain('Henri')
  })
})
