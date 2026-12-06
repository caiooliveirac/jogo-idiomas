import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ORDERS, orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { runBot } from './bot.ts'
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
  openClue,
  recordOrderAudioPlayed,
  resetOrderForNextVariant,
  revealOrderGloss,
  saveOrderWord,
  startOrder,
  validateOrderDef,
} from './encomendas.ts'
import { newGame, setTarget, step, TALK_RADIUS } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { SAVE_VERSION } from './pedagogia.ts'
import { findPaidApiReferences, validateContentPurity } from './validar-conteudo.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

const hugOrder = orderById('hug-padaria')!
const weberOrder = orderById('weber-alsacia')!

function loadManifestRealClips(): Set<string> {
  const raw = readFileSync(join(process.cwd(), 'public/voz/manifest.json'), 'utf8')
  const parsed = JSON.parse(raw) as { clips: Array<{ id: string; bytes?: number; sha256?: string }> }
  return new Set(parsed.clips.filter(c => (c.bytes ?? 0) > 0 && Boolean(c.sha256)).map(c => c.id))
}

describe('encomenda da padaria da Frau Hug: validação por dados, geometria e ausência de hardcoding', () => {
  it('valida hug-padaria com mundo, mapa caminhável, catálogo RPG, pureza e zero hardcoding no motor/UI', () => {
    expect(ORDERS.length).toBeGreaterThanOrEqual(2)
    expect(hugOrder).toBeDefined()
    expect(weberOrder).toBeDefined()

    const res = validateOrderDef(hugOrder, { world, rpg })
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)

    // Duas alternativas plausíveis em posições fixas com o mesmo rótulo principal
    expect(hugOrder.options).toHaveLength(2)
    expect(hugOrder.options.map(o => o.id)).toEqual(['embrulho-levar', 'embrulho-servir'])
    expect(hugOrder.options[0].title).toBe(hugOrder.options[1].title)
    expect(hugOrder.options[0].subtitle).toBe(hugOrder.options[1].subtitle)
    expect(hugOrder.variants.map(v => [v.id, v.correctOptionId])).toEqual([
      ['pedido-levar', 'embrulho-levar'],
      ['pedido-servir', 'embrulho-servir'],
    ])

    // Pureza de dados em src/content/encomendas/index.ts e zero API paga
    const indexSrc = readFileSync(join(process.cwd(), 'src/content/encomendas/index.ts'), 'utf8')
    expect(validateContentPurity('encomendas/index.ts', indexSrc)).toEqual([])
    expect(findPaidApiReferences(indexSrc)).toEqual([])

    // Regra 2: nenhum if/referência à encomenda da Frau Hug no motor, UI, game ou render
    const engineFiles = [
      'src/core/encomendas.ts',
      'src/ui/encomendas.ts',
      'src/core/game.ts',
      'src/render/scene.ts',
      'src/ui/hud.ts',
      'src/ui/trem.ts',
      'src/main.ts',
    ]
    for (const rel of engineFiles) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8')
      // No PR #46, hug-padaria também é ID legado do storylet da compra,
      // num namespace separado. Não confundir essa dívida preexistente com a encomenda.
      expect(src).not.toMatch(/embrulho-levar|embrulho-servir|pedido-levar|pedido-servir|bestellzettel-hug|stempelkarte-hug/)
      if (rel !== 'src/core/game.ts') expect(src).not.toContain('hug-padaria')
    }
  })

  it('posiciona o ponto consultável junto à fachada da Bäckerei Hug, caminhável, > 3,5 m de hug/lenaWait e sem disparar hug_oi', () => {
    const pt = hugOrder.cluePoint.at
    expect(isBlocked(freiburgMapa, pt)).toBe(false)
    expect(hugOrder.counterPoint.at).toEqual(pt)
    expect(hugOrder.returnPoint.at).toEqual(pt)

    // Junto à fachada da Bäckerei Hug (medida na caixa do mapa, que acompanha a escala da cidade)
    const bk = freiburgMapa.boxes.find(b => b.name === 'Bäckerei Hug')!
    const fachada = bk.z - bk.d / 2
    expect(pt.x).toBeGreaterThanOrEqual(bk.x - bk.w / 2)
    expect(pt.x).toBeLessThanOrEqual(bk.x + bk.w / 2)
    expect(pt.z).toBeLessThan(fachada)
    expect(pt.z).toBeGreaterThanOrEqual(fachada - 2.5)

    // Mais de 3,5 m de hug, âncora de hug e lenaWait (evita disparar diálogo clássico por acidente)
    const hugNpc = freiburg.npcs.find(n => n.id === 'hug')!
    expect(dist(pt, hugNpc.at)).toBeGreaterThan(3.5)
    expect(dist(pt, freiburgMapa.anchors.hug)).toBeGreaterThan(3.5)
    expect(dist(pt, freiburgMapa.anchors.lenaWait)).toBeGreaterThan(3.5)
    expect(dist(pt, hugNpc.at)).toBeGreaterThan(TALK_RADIUS)

    // Projeção 3D genérica mantém o prop exatamente no ponto sem colidir nem sobrepor hug
    const props = cityOrderProps(ORDERS, freiburg, freiburgMapa)
    const hugProp = props.find(p => p.orderId === 'hug-padaria')
    expect(hugProp).toBeDefined()
    expect(hugProp!.hasNpc).toBe(false)
    expect(hugProp!.renderAt).toEqual(pt)
    expect(hugProp!.propKind).toBe('vitrine')

    // Ficar parado no ponto da encomenda e simular o loop não abre hug_oi
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    g.state.player = { ...pt }
    for (let i = 0; i < 60; i++) step(g, 1 / 30)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.node).toBeNull()
    expect(g.state.talking).toBeNull()
    expect(g.state.flags).not.toContain('padaria')

    const near = nearbyOrderPoint(g, ORDERS)
    expect(near?.order.id).toBe('hug-padaria')
    expect(near?.mode).toBe('clue')

    // Parado na âncora clássica de hug, não abre a encomenda
    g.state.player = { ...freiburgMapa.anchors.hug }
    expect(nearbyOrderPoint(g, ORDERS)).toBeNull()

    // Caminhar do início até o ponto da encomenda chega sem disparar hug_oi (escala humana 1,45 m/s)
    const gWalk = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    setTarget(gWalk, pt)
    for (let i = 0; i < 1500 && gWalk.state.target; i++) step(gWalk, 1 / 30)
    expect(dist(gWalk.state.player, pt)).toBeLessThan(0.5)
    expect(gWalk.state.phase).toBe('explorar')
    expect(gWalk.state.node).toBeNull()

    // Bot clássico da main continua concluindo Freiburg sem interferência
    const gBot = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const endState = runBot(gBot, step, { padariaPrimeiro: true })
    expect(endState.phase).toBe('fim')
    expect(endState.flags).toContain('padaria')
    expect(endState.orders['hug-padaria']).toBeUndefined()
  })
})

describe('dois pedidos com mesmas posições fixas e engano recuperável na padaria', () => {
  it('quem usa a pista entrega ambos os pedidos corretamente na 1ª tentativa mantendo posições fixas [0, 1]', () => {
    for (const variant of hugOrder.variants) {
      expect(hugOrder.options.map(o => o.id)).toEqual(['embrulho-levar', 'embrulho-servir'])

      const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
      const clue = startOrder(g, hugOrder, { variantId: variant.id })
      expect(clue.newlyStarted).toBe(true)
      expect(clue.variant.id).toBe(variant.id)

      // Inspeciona ambos os embrulhos em alemão antes de escolher
      const ins0 = inspectOption(g, hugOrder, hugOrder.options[0].id)
      const ins1 = inspectOption(g, hugOrder, hugOrder.options[1].id)
      expect(ins0.ok && ins1.ok).toBe(true)
      expect(ins0.showArtwork).toBe(false)
      expect(ins0.showDescription).toBe(true)

      const delivered = chooseOption(g, hugOrder, variant.correctOptionId, { audio: { muted: true } })
      expect(delivered.ok).toBe(true)
      expect(delivered.stage).toBe('entregue')
      expect(delivered.swapped).toBe(false)
      expect(delivered.progress.deliveredFirstTry).toBe(true)

      const ret = confirmReturn(g, hugOrder)
      expect(ret.ok).toBe(true)
      expect(ret.stage).toBe('concluida')
      expect(ret.firstTry).toBe(true)
      expect(ret.lines).toEqual(variant.returnScene.B1.firstTry)
    }
  })

  it('escolher sempre o primeiro embrulho produz pelo menos um engano recuperável com detalhe concreto e troca até concluir', () => {
    let recoverableMistakes = 0

    for (const variant of hugOrder.variants) {
      const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
      startOrder(g, hugOrder, { variantId: variant.id })

      // Escolhe sempre options[0] ('embrulho-levar') primeiro
      const firstPick = chooseOption(g, hugOrder, hugOrder.options[0].id, { audio: { muted: true } })
      if (!firstPick.ok) {
        recoverableMistakes++
        expect(firstPick.canSwap).toBe(true)
        expect(firstPick.stage).toBe('pista-lida')
        // Detalhe concreto em alemão do embrulho errado
        expect(firstPick.feedback?.text).toContain('Papiertüte')
        expect(firstPick.feedback?.text).toContain('zum Mitnehmen')
        expect(firstPick.feedback?.text).toContain('zum Hieressen')
        expect(firstPick.progress.wrongAttempts).toBe(1)
        expect(firstPick.progress.mistakes).toBe(1)
        expect(firstPick.progress.firstTry).toBe(false)

        // Troca pelo segundo embrulho e conclui
        const swap = chooseOption(g, hugOrder, hugOrder.options[1].id, { audio: { muted: true } })
        expect(swap.ok).toBe(true)
        expect(swap.stage).toBe('entregue')
        expect(swap.swapped).toBe(true)
        expect(swap.progress.deliveredFirstTry).toBe(false)

        const ret = confirmReturn(g, hugOrder)
        expect(ret.ok).toBe(true)
        expect(ret.stage).toBe('concluida')
        expect(ret.firstTry).toBe(false)
        expect(ret.lines).toEqual(variant.returnScene.A2.afterSwap)
      } else {
        expect(firstPick.stage).toBe('entregue')
        const ret = confirmReturn(g, hugOrder)
        expect(ret.ok).toBe(true)
        expect(ret.firstTry).toBe(true)
      }
    }

    expect(recoverableMistakes).toBeGreaterThanOrEqual(1)
  })
})

describe('persistência no save v3 e idempotência de recompensas na padaria', () => {
  it('fechar e reabrir entre pista e entrega mantém variante, etapa e assistências; após concluir preserva desfecho e concede recompensa uma única vez', () => {
    // 1. Inicia na variante 2 (pedido-servir), usa glosa na pista e salva antes da escolha
    const g1 = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const started = openClue(g1, hugOrder, { variantId: 'pedido-servir' })
    expect(started.newlyStarted).toBe(true)
    expect(started.rewardGranted).toBe(true)
    expect(g1.state.hero.items['bestellzettel-hug']).toBe(1)
    expect(g1.state.hero.xp).toBe(10)
    expect(g1.state.flags).toContain('hug-encomenda:pista')
    // Não dispara viagem de estação por ser na mesma cidade
    expect(activeOrderTravelPrompts(ORDERS, g1.state.orders, 'freiburg')).toEqual([])

    revealOrderGloss(g1, hugOrder, 'clue')
    inspectOption(g1, hugOrder, 'embrulho-levar')

    // Reabrir a pista não troca variante nem duplica recompensa
    const reopenClue = openClue(g1, hugOrder, { variantId: 'pedido-levar' })
    expect(reopenClue.newlyStarted).toBe(false)
    expect(reopenClue.rewardGranted).toBe(false)
    expect(reopenClue.variant.id).toBe('pedido-servir')

    const mem1 = loadSavedMemory(null)
    captureMemory(mem1, g1)
    const raw1 = serializeSavedMemory(mem1)
    const parsed1 = JSON.parse(raw1) as { v: number; orders?: Record<string, unknown> }
    expect(parsed1.v).toBe(SAVE_VERSION)
    expect(parsed1.orders?.['hug-padaria']).toBeDefined()

    // 2. Fecha e reabre o jogo entre a pista e a entrega
    const restored1 = loadSavedMemory(raw1)
    const g2 = newGame(freiburg, freiburgMapa, 'B1', {
      hero: restored1.hero,
      profile: restored1.profile,
      vocab: restored1.vocab,
      progress: restored1.progresso.freiburg,
      orders: restored1.orders,
      now: 2000,
    }, rpg)

    expect(g2.state.orders['hug-padaria'].variantId).toBe('pedido-servir')
    expect(g2.state.orders['hug-padaria'].stage).toBe('pista-lida')
    expect(g2.state.orders['hug-padaria'].clueAssists).toContain('glosa')
    expect(g2.state.orders['hug-padaria'].inspectedOptions).toContain('embrulho-levar')
    expect(activeOrderPointInCity(hugOrder, g2.state.orders['hug-padaria'], 'freiburg')?.mode).toBe('counter')

    // Inspeciona o segundo embrulho, entrega certo e conclui
    inspectOption(g2, hugOrder, 'embrulho-servir')
    const chosen = chooseOption(g2, hugOrder, 'embrulho-servir', { audio: { muted: true } })
    expect(chosen.ok).toBe(true)
    expect(chosen.rewardGranted).toBe(true)
    // Como abriu glosa antes de fechar o jogo, persistiu a assistência: conta só como exposição
    expect(g2.state.profile.de.leitura.demonstrado).toBe(0)
    expect(g2.state.profile.de.leitura.exposicao).toBe(1)

    const ret1 = confirmReturn(g2, hugOrder)
    expect(ret1.ok).toBe(true)
    expect(ret1.stage).toBe('concluida')
    expect(ret1.rewardGranted).toBe(true)
    expect(ret1.alreadyCompleted).toBe(false)
    expect(g2.state.hero.items['stempelkarte-hug']).toBe(1)
    expect(g2.state.hero.friends['Frau Hug']).toBe(1)
    expect(g2.state.hero.xp).toBe(50) // 10 (pista) + 15 (balcão) + 25 (retorno)
    expect(g2.state.flags).toContain('hug-encomenda:concluida')

    // 3. Fecha e reabre DEPOIS de concluir: preserva desfecho e não duplica recompensas
    const snapshotHero = structuredClone(g2.state.hero)
    captureMemory(restored1, g2)
    const raw2 = serializeSavedMemory(restored1)
    const restored2 = loadSavedMemory(raw2)
    const g3 = newGame(freiburg, freiburgMapa, 'B1', {
      hero: restored2.hero,
      profile: restored2.profile,
      vocab: restored2.vocab,
      progress: restored2.progresso.freiburg,
      orders: restored2.orders,
      now: 3000,
    }, rpg)

    expect(g3.state.orders['hug-padaria'].stage).toBe('concluida')
    expect(g3.state.orders['hug-padaria'].variantId).toBe('pedido-servir')
    expect(startOrder(g3, hugOrder).rewardGranted).toBe(false)
    const dupChoose = chooseOption(g3, hugOrder, 'embrulho-servir')
    expect(dupChoose.rewardGranted).toBe(false)
    expect(dupChoose.alreadyResolved).toBe(true)
    const dupReturn = confirmReturn(g3, hugOrder)
    expect(dupReturn.rewardGranted).toBe(false)
    expect(dupReturn.alreadyCompleted).toBe(true)
    expect(g3.state.hero.xp).toBe(snapshotHero.xp)
    expect(g3.state.hero.items['bestellzettel-hug']).toBe(1)
    expect(g3.state.hero.items['stempelkarte-hug']).toBe(1)
    expect(g3.state.hero.friends['Frau Hug']).toBe(1)

    // 4. Testar outro pedido alterna para pedido-levar sem duplicar recompensa (sem farm)
    const nextProg = resetOrderForNextVariant(g3, hugOrder)
    expect(nextProg.variantId).toBe('pedido-levar')
    expect(startOrder(g3, hugOrder).rewardGranted).toBe(false)
    inspectOption(g3, hugOrder, 'embrulho-levar')
    expect(chooseOption(g3, hugOrder, 'embrulho-levar', { audio: { muted: true } }).rewardGranted).toBe(false)
    expect(confirmReturn(g3, hugOrder).rewardGranted).toBe(false)
    expect(g3.state.hero.xp).toBe(snapshotHero.xp)
    expect(g3.state.hero.items['stempelkarte-hug']).toBe(1)
  })

  it('coexiste de forma isolada com a encomenda de Weber/Henri no mesmo save', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(g, weberOrder, { variantId: 'pedido-ponte' })
    startOrder(g, hugOrder, { variantId: 'pedido-servir' })

    expect(g.state.orders['weber-alsacia'].variantId).toBe('pedido-ponte')
    expect(g.state.orders['hug-padaria'].variantId).toBe('pedido-servir')

    // Concluir a padaria não interfere na encomenda pendente de Weber
    chooseOption(g, hugOrder, 'embrulho-servir', { audio: { muted: true } })
    confirmReturn(g, hugOrder)
    expect(g.state.orders['hug-padaria'].stage).toBe('concluida')
    expect(g.state.orders['weber-alsacia'].stage).toBe('pista-lida')
    expect(activeOrderTravelPrompts(ORDERS, g.state.orders, 'freiburg')).toHaveLength(1)
  })
})

describe('pedagogia honesta na padaria: A1, A2, B1, ajuda vs domínio e leitura vs escuta', () => {
  it('A1 (desenho + tradução sempre visível) registra apenas exposição assistida e 0 em escuta', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    startOrder(g, hugOrder, { variantId: 'pedido-levar' })
    const ins = inspectOption(g, hugOrder, 'embrulho-levar')
    expect(ins.showArtwork).toBe(true)
    expect(ins.showCaption).toBe(true)

    const res = chooseOption(g, hugOrder, 'embrulho-levar', { audio: { muted: true } })
    expect(res.ok).toBe(true)
    expect(res.evidences).toHaveLength(1)
    expect(res.evidences[0].lang).toBe('de')
    expect(g.state.profile.de.leitura.demonstrado).toBe(0)
    expect(g.state.profile.de.leitura.exposicao).toBe(1)
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)
  })

  it('A2 diferencia legenda sem ajuda (demonstrado) de tradução aberta (só exposição)', () => {
    const gClean = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(gClean, hugOrder, { variantId: 'pedido-servir' })
    const ins = inspectOption(gClean, hugOrder, 'embrulho-servir')
    expect(ins.showArtwork).toBe(false)
    expect(ins.showCaption).toBe(true)
    expect(ins.showDescription).toBe(false)
    chooseOption(gClean, hugOrder, 'embrulho-servir', { audio: { muted: true } })
    expect(gClean.state.profile.de.leitura.demonstrado).toBe(1)
    expect(gClean.state.profile.de.escuta.demonstrado).toBe(0)

    const gGloss = newGame(freiburg, freiburgMapa, 'A2', { now: 2000 }, rpg)
    startOrder(gGloss, hugOrder, { variantId: 'pedido-servir' })
    inspectOption(gGloss, hugOrder, 'embrulho-servir', { revealGloss: true })
    chooseOption(gGloss, hugOrder, 'embrulho-servir', { audio: { muted: true } })
    expect(gGloss.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gGloss.state.profile.de.leitura.exposicao).toBe(1)
  })

  it('B1 sem ajuda na 1ª tentativa (mesmo mudo) registra leitura demonstrada e 0 em escuta', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(g, hugOrder, { variantId: 'pedido-levar' })

    // Re-ler a comanda no original alemão sem tradução não penaliza
    const c = consultClue(g, hugOrder, { revealGloss: false })
    expect(c.assisted).toBe(false)

    // Inspeciona sem SVG nem glosa
    const ins = inspectOption(g, hugOrder, 'embrulho-levar')
    expect(ins.showArtwork).toBe(false)
    expect(ins.showDescription).toBe(true)

    const res = chooseOption(g, hugOrder, 'embrulho-levar', { audio: { muted: true } })
    expect(res.ok).toBe(true)
    expect(g.state.profile.de.leitura.demonstrado).toBe(1)
    expect(g.state.profile.de.leitura.exposicao).toBe(1)
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)
  })

  it('B1 com ajuda (glosa, painel de vocabulário, palpite cego ou troca) registra só exposição', () => {
    // 1. Consulta palavra no painel de vocabulário + salva na fila única
    const gVocab = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(gVocab, hugOrder, { variantId: 'pedido-levar' })
    inspectOption(gVocab, hugOrder, 'embrulho-levar')
    const w = hugOrder.lexicon!.de[3] // zum Mitnehmen
    consultOrderWord(gVocab, hugOrder, 'de', w, 'zum Mitnehmen', 'counter', true)
    const saved = saveOrderWord(gVocab, hugOrder, 'de', w, 'zum Mitnehmen', 'counter')
    expect(saved.entry.saved).toBe(true)
    expect(saved.duplicate).toBe(false)
    chooseOption(gVocab, hugOrder, 'embrulho-levar', { audio: { muted: true } })
    expect(gVocab.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gVocab.state.profile.de.leitura.exposicao).toBe(1)

    // 2. Palpite cego em B1 (sem inspecionar nenhum embrulho)
    const gBlind = newGame(freiburg, freiburgMapa, 'B1', { now: 2000 }, rpg)
    startOrder(gBlind, hugOrder, { variantId: 'pedido-levar' })
    expect(chooseOption(gBlind, hugOrder, 'embrulho-levar', { audio: { muted: true } }).ok).toBe(true)
    expect(gBlind.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gBlind.state.profile.de.leitura.exposicao).toBe(1)

    // 3. Engano seguido de troca
    const gSwap = newGame(freiburg, freiburgMapa, 'B1', { now: 3000 }, rpg)
    startOrder(gSwap, hugOrder, { variantId: 'pedido-servir' })
    inspectOption(gSwap, hugOrder, 'embrulho-levar')
    expect(chooseOption(gSwap, hugOrder, 'embrulho-levar', { audio: { muted: true } }).ok).toBe(false)
    expect(chooseOption(gSwap, hugOrder, 'embrulho-servir', { audio: { muted: true } }).ok).toBe(true)
    expect(gSwap.state.profile.de.leitura.demonstrado).toBe(0)
    expect(gSwap.state.profile.de.leitura.exposicao).toBeGreaterThan(1)
  })

  it('honestidade de escuta: nega MP3 inexistente ou mudo e testa contrato de reprodução somente-áudio', () => {
    const realManifest = loadManifestRealClips()
    expect(realManifest.has('hug-encomenda-fake')).toBe(false)

    // 1. Sem MP3 real no manifesto -> recusa escuta e registra leitura
    const gNoMp3 = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(gNoMp3, hugOrder, { variantId: 'pedido-levar' })
    expect(recordOrderAudioPlayed(gNoMp3, hugOrder, 'clue', 'hug-encomenda-fake', {
      muted: false, availableAudioIds: realManifest, audioOnly: true,
    })).toBe(false)
    inspectOption(gNoMp3, hugOrder, 'embrulho-levar')
    chooseOption(gNoMp3, hugOrder, 'embrulho-levar', { audio: { muted: false, availableAudioIds: realManifest } })
    expect(gNoMp3.state.profile.de.escuta.demonstrado).toBe(0)
    expect(gNoMp3.state.profile.de.leitura.demonstrado).toBe(1)

    // 2. Com clipe disponível, mas jogo mudo ou com texto (audioOnly: false) -> recusa escuta
    const fakeReady = new Set(['hug-pista-1', 'hug-balcao-1'])
    const gMuted = newGame(freiburg, freiburgMapa, 'B1', { now: 2000 }, rpg)
    startOrder(gMuted, hugOrder, { variantId: 'pedido-levar' })
    expect(recordOrderAudioPlayed(gMuted, hugOrder, 'clue', 'hug-pista-1', {
      muted: true, availableAudioIds: fakeReady, audioOnly: true,
    })).toBe(false)
    expect(recordOrderAudioPlayed(gMuted, hugOrder, 'counter', 'hug-balcao-1', {
      muted: false, availableAudioIds: fakeReady, audioOnly: false,
    })).toBe(false)
    inspectOption(gMuted, hugOrder, 'embrulho-levar')
    chooseOption(gMuted, hugOrder, 'embrulho-levar', { audio: { muted: true, availableAudioIds: fakeReady } })
    expect(gMuted.state.profile.de.escuta.demonstrado).toBe(0)
    expect(gMuted.state.profile.de.leitura.demonstrado).toBe(1)

    // 3. Fixture do contrato somente-áudio, sem alegar reprodução real no jogo.
    const audioOrder = structuredClone(hugOrder)
    audioOrder.variants[1].clue.B1.lines[1].audioClipId = 'hug-pista-1'
    audioOrder.options[1].inspect.B1.audioClipId = 'hug-balcao-1'
    const gListen = newGame(freiburg, freiburgMapa, 'B1', { now: 3000 }, rpg)
    startOrder(gListen, audioOrder, { variantId: 'pedido-servir' })
    expect(recordOrderAudioPlayed(gListen, audioOrder, 'clue', 'hug-pista-1', {
      muted: false, availableAudioIds: fakeReady, audioOnly: true,
    })).toBe(true)
    expect(recordOrderAudioPlayed(gListen, audioOrder, 'counter', 'hug-balcao-1', {
      muted: false, availableAudioIds: fakeReady, audioOnly: true,
    })).toBe(true)
    chooseOption(gListen, audioOrder, 'embrulho-servir', { audio: { muted: false, availableAudioIds: fakeReady, audioOnly: true } })
    expect(gListen.state.profile.de.escuta.demonstrado).toBe(1)
    expect(gListen.state.profile.de.leitura.demonstrado).toBe(0)
  })
})
