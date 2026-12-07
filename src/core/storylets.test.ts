// Testes do motor não linear de storylets, pacotes JSON, memória por NPC e fix de repetição do barco (#25, #4, coord. #18).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { DESAFIOS_FREIBURG } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import freiburgStorylets from '../content/data/freiburg-storylets.json' with { type: 'json' }
import { LEVELS, type FlagCond } from './types.ts'
import { isBlocked } from './map.ts'
import { newHero, setJob } from './rpg.ts'
import { migrate, SAVE_VERSION, saveV, validateChallenge } from './pedagogia.ts'
import {
  choose, hint, newGame, npcPos, objectivePos, sayFree, setNpcFocus, step, visibleChoices,
} from './game.ts'
import {
  eligibleStorylets, npcIsInteractive, npcProgress, resolveNpcNode, type StoryletPackJson,
} from './storylets.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

describe('motor declarativo de storylets e pacote JSON de Freiburg', () => {
  it('storylets.ts é genérico (sem if de personagem) e pacote JSON carrega Jonas e Hanna sem alterar DESAFIOS_FREIBURG', () => {
    const src = readFileSync(join(process.cwd(), 'src/core/storylets.ts'), 'utf8')
    const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    expect(code).not.toMatch(/\b(jonas|hanna|lena|hug|roux)\b/i)

    expect(DESAFIOS_FREIBURG).toHaveLength(2)
    expect(freiburg.challenges?.map(c => c.id)).toEqual(
      expect.arrayContaining(['freiburg-barco-escuta', 'freiburg-padaria-pedido', 'freiburg-jonas-versao', 'freiburg-hanna-feira']),
    )

    const jonas = freiburg.npcs.find(n => n.id === 'jonas')!
    const hanna = freiburg.npcs.find(n => n.id === 'hanna')!
    expect(jonas).toBeDefined()
    expect(hanna).toBeDefined()
    expect(isBlocked(freiburgMapa, jonas.at)).toBe(false)
    expect(isBlocked(freiburgMapa, hanna.at)).toBe(false)
    expect(npcIsInteractive(freiburg, jonas)).toBe(true)
    expect(npcIsInteractive(freiburg, hanna)).toBe(true)
    expect(freiburg.speakers.hanna).toBe('Hanna')
  })

  it('pacote JSON é válido nos 3 níveis: mesmos nós, saída sem skill, reply amigável, zero flag órfã e desafios honestos', () => {
    const pack = freiburgStorylets as StoryletPackJson
    const a1Ids = Object.keys(pack.dialog?.A1 ?? {}).sort()
    expect(a1Ids.length).toBeGreaterThanOrEqual(8)

    for (const ch of pack.challenges ?? []) {
      expect(validateChallenge(ch).ok).toBe(true)
      expect(ch.modalidade).not.toBe('escuta-identificar')
    }

    const writtenFlags = new Set<string>(['pista:jonas'])
    const readFlags = new Set<string>()
    for (const st of pack.storylets ?? []) {
      for (const f of st.conditions?.ifFlags ?? []) readFlags.add(f.replace(/^!/, ''))
      for (const f of st.conditions?.notFlags ?? []) readFlags.add(f.replace(/^!/, ''))
    }
    for (const ch of pack.challenges ?? []) {
      for (const f of ch.contexto.fimFlags ?? []) readFlags.add(f)
    }
    for (const lead of pack.travelLeads ?? []) {
      for (const f of lead.ifFlags ?? []) readFlags.add(f.replace(/^!/, ''))
    }

    for (const level of LEVELS) {
      const dialog = pack.dialog?.[level] ?? {}
      expect(Object.keys(dialog).sort()).toEqual(a1Ids)
      for (const [nodeId, node] of Object.entries(dialog)) {
        // Saída alcançável sem skill obrigatória
        expect(node.choices.some(c => c.ok && !c.info && !c.skill), `${level}/${nodeId}`).toBe(true)
        const condFlags = (c?: FlagCond) => !c ? [] : typeof c === 'string' ? [c] : c
        for (const l of node.lines) {
          for (const f of condFlags(l.if)) readFlags.add(f.replace(/^!/, ''))
        }
        for (const c of node.choices) {
          for (const f of condFlags(c.if)) readFlags.add(f.replace(/^!/, ''))
          if (!c.ok) expect(c.reply && c.reply.length > 0, `${level}/${nodeId}: ${c.de}`).toBe(true)
          for (const f of c.set ?? []) writtenFlags.add(f)
          for (const f of c.consequences?.setFlags ?? []) writtenFlags.add(f)
          for (const clue of c.consequences?.clues ?? []) writtenFlags.add(clue.startsWith('pista:') ? clue : `pista:${clue}`)
        }
      }
    }

    // Toda flag lida tem produtor; toda flag escrita no JSON é usada em alguma condição/fala/desafio
    // `rev:<palavra>` é flag virtual do motor de reencontro (core/rev.ts, main): não tem produtor no JSON.
    for (const f of readFlags) if (!f.startsWith('rev:')) expect(writtenFlags.has(f), `flag lida sem produtor: ${f}`).toBe(true)
    for (const f of writtenFlags) {
      if (f === 'pista:jonas') continue
      expect(readFlags.has(f), `flag escrita órfã: ${f}`).toBe(true)
    }
  })

  it('Jonas e Hanna rodam no mesmo motor em qualquer ordem nos 3 níveis e activeNpcFocus guia sem forçar Lena', () => {
    for (const level of LEVELS) {
      const g = newGame(freiburg, freiburgMapa, level, { now: 1000 }, rpg)

      // 1) Focar Hanna primeiro — objectivePos e hint apontam para Hanna, sem disparar o barquinho
      setNpcFocus(g, 'hanna', true)
      expect(objectivePos(g)).toEqual(npcPos(g, 'hanna'))
      expect(hint(g)).toContain('Hanna')
      for (let i = 0; i < 400 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
      expect(g.state.node).toBe('hanna_oi')
      expect(g.state.boat).toBe('antes')
      expect(g.state.boats).toHaveLength(0)

      // Escolhe opção cortês -> hanna_compra -> compra mel
      const cortes = visibleChoices(g).find(c => c.consequences?.rememberTag === 'cortes')!
      choose(g, cortes)
      expect(g.state.node).toBe('hanna_compra')
      const honig = visibleChoices(g).find(c => c.cost === 250)!
      choose(g, honig)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.completedStorylets).toContain('hanna-feira')

      // 2) Agora focar Jonas (após a aposta do crocodilo da main, cai no storylet `jonas_oi`) — sem forçar Lena
      g.state.flags.push('kroko:c1')
      setNpcFocus(g, 'jonas', true)
      expect(objectivePos(g)).toEqual(npcPos(g, 'jonas'))
      expect(hint(g)).toContain('Jonas')
      for (let i = 0; i < 400 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
      expect(g.state.node).toBe('jonas_oi')
      expect(g.state.boat).toBe('antes')

      const gentil = visibleChoices(g).find(c => c.consequences?.rememberTag === 'gentil')!
      choose(g, gentil)
      expect(g.state.node).toBe('jonas_versao')
      const confirma = visibleChoices(g).find(c => c.ok && !c.info)!
      choose(g, confirma)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.completedStorylets).toContain('jonas-versao')
      expect(g.state.flags).toEqual(expect.arrayContaining(['hanna:feito', 'jonas:feito', 'pista:vento_baechle']))
    }
  })

  it('consequência de memória real na Hanna altera afinidade, preço/desconto e nó seguinte', () => {
    // Caminho A: cortês (desconto de 50 centavos e desbloqueio de hanna_fiel)
    const gCortes = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    gCortes.state.player = { ...npcPos(gCortes, 'hanna') }
    step(gCortes, 0.1)
    expect(gCortes.state.node).toBe('hanna_oi')

    choose(gCortes, visibleChoices(gCortes).find(c => c.consequences?.rememberTag === 'cortes')!)
    expect(gCortes.state.node).toBe('hanna_compra')
    expect(gCortes.state.npcMemory.hanna.affinity).toBe(2)
    expect(gCortes.state.npcMemory.hanna.priceDelta).toBe(-50)
    expect(gCortes.state.npcMemory.hanna.tags).toContain('cortes')
    expect(gCortes.state.shown.map(l => l.de).join(' ')).toContain('zwei Euro statt zwei Euro fünfzig')

    // Produção própria livre em hanna_compra registra evidência autônoma e cobra 200 centavos (250 - 50)
    const matched = sayFree(gCortes, 'Ich möchte ein Glas Honig.', 'fala')
    expect(matched?.ok).toBe(true)
    expect(gCortes.state.hero.money).toBe(3000 - 200)
    expect(gCortes.state.hero.items.honig).toBe(1)
    expect(gCortes.state.profile.de.fala.demonstrado).toBe(1)
    expect(resolveNpcNode(gCortes.state, freiburg, 'hanna')).toBe('hanna_fiel')

    // Caminho B: negociar (professionAction: 'negociar') também aplica desconto e dá jobXp
    const gNeg = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    gNeg.state.player = { ...npcPos(gNeg, 'hanna') }
    step(gNeg, 0.1)
    choose(gNeg, visibleChoices(gNeg).find(c => c.professionAction === 'negociar')!)
    expect(gNeg.state.npcMemory.hanna.priceDelta).toBe(-50)
    expect(gNeg.state.npcMemory.hanna.affinity).toBe(1)
    choose(gNeg, visibleChoices(gNeg).find(c => c.cost === 250)!)
    expect(gNeg.state.hero.money).toBe(3000 - 200)
    expect(resolveNpcNode(gNeg.state, freiburg, 'hanna')).toBe('hanna_fiel')

    // Caminho C: apressado (sem desconto, paga 250 centavos e cai em hanna_retorno em vez de hanna_fiel)
    const gSeco = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    gSeco.state.player = { ...npcPos(gSeco, 'hanna') }
    step(gSeco, 0.1)
    choose(gSeco, visibleChoices(gSeco).find(c => c.consequences?.rememberTag === 'apressado')!)
    expect(gSeco.state.npcMemory.hanna.affinity).toBe(0)
    expect(gSeco.state.npcMemory.hanna.priceDelta).toBe(0)
    choose(gSeco, visibleChoices(gSeco).find(c => c.cost === 250)!)
    expect(gSeco.state.hero.money).toBe(3000 - 250)
    expect(resolveNpcNode(gSeco.state, freiburg, 'hanna')).toBe('hanna_retorno')
  })

  it('consequência de memória real no Jonas (gentileza, skill versoes vs acusação) muda pistas e nó seguinte', () => {
    // Caminho 1: investigador com skill `versoes`
    const inv = newHero('freiburg')
    setJob(inv, 'investigador', rpg)
    const gInv = newGame(freiburg, freiburgMapa, 'B1', { hero: inv, now: 1000 }, rpg)
    gInv.state.flags.push('kroko:c1')
    gInv.state.player = { ...npcPos(gInv, 'jonas') }
    step(gInv, 0.1)
    expect(gInv.state.node).toBe('jonas_oi')
    const skillChoice = visibleChoices(gInv).find(c => c.skill === 'versoes')!
    expect(skillChoice.professionAction).toBe('investigar')
    choose(gInv, skillChoice)
    expect(gInv.state.npcMemory.jonas.affinity).toBe(2)
    expect(gInv.state.npcMemory.jonas.clues).toContain('vento_baechle')
    expect(gInv.state.flags).toContain('pista:vento_baechle')
    expect(gInv.state.hero.jobs.investigador).toBeGreaterThan(0)
    choose(gInv, visibleChoices(gInv).find(c => c.ok && !c.info)!)
    expect(resolveNpcNode(gInv.state, freiburg, 'jonas')).toBe('jonas_amigo')

    // Caminho 2: acusar Jonas leva a diálogo defensivo e nó seguinte `jonas_calma` (com reconciliação possível)
    const gAcusa = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    gAcusa.state.flags.push('kroko:c1')
    gAcusa.state.player = { ...npcPos(gAcusa, 'jonas') }
    step(gAcusa, 0.1)
    choose(gAcusa, visibleChoices(gAcusa).find(c => c.consequences?.rememberTag === 'acusou')!)
    expect(gAcusa.state.npcMemory.jonas.affinity).toBe(0)
    expect(gAcusa.state.shown.map(l => l.de).join(' ')).toContain('wirklich nicht')
    choose(gAcusa, visibleChoices(gAcusa).find(c => c.ok && !c.info)!)
    expect(resolveNpcNode(gAcusa.state, freiburg, 'jonas')).toBe('jonas_calma')

    // Reconciliar desbloqueia `jonas_amigo` depois (jogador nunca fica preso)
    gAcusa.state.closedNear = null
    gAcusa.state.player = { ...npcPos(gAcusa, 'jonas') }
    step(gAcusa, 0.1)
    expect(gAcusa.state.node).toBe('jonas_calma')
    choose(gAcusa, visibleChoices(gAcusa).find(c => c.consequences?.completeStorylet === 'jonas-reconciliar')!)
    expect(gAcusa.state.npcMemory.jonas.affinity).toBe(1)
    expect(resolveNpcNode(gAcusa.state, freiburg, 'jonas')).toBe('jonas_amigo')
  })

  it('salvar progresso com devolvido/lena-barco e recarregar NÃO dispara o barquinho e mantém NPCs livres (coord. #18)', () => {
    // 1) Sessão original: devolve o barco e conquista desconto com a Hanna
    const mem = loadSavedMemory(null, 5000)
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { profile: mem.profile, vocab: mem.vocab, now: 5000 }, rpg)
    g1.state.flags.push('devolvido', 'amiga')
    g1.state.completedStorylets.push('lena-barco')
    g1.state.boat = 'devolvido'

    g1.state.player = { ...npcPos(g1, 'hanna') }
    step(g1, 0.1)
    choose(g1, visibleChoices(g1).find(c => c.consequences?.rememberTag === 'cortes')!)
    choose(g1, visibleChoices(g1).find(c => c.cost === 250)!)
    expect(g1.state.completedStorylets).toContain('hanna-feira')

    captureMemory(mem, g1)
    const serialized = serializeSavedMemory(mem)
    const reloaded = loadSavedMemory(serialized, 9000)
    expect(reloaded.v).toBe(SAVE_VERSION)
    expect(reloaded.world?.freiburg.flags).toContain('devolvido')
    expect(reloaded.world?.freiburg.completedStorylets).toEqual(expect.arrayContaining(['lena-barco', 'hanna-feira']))
    expect(reloaded.world?.freiburg.npcMemory.hanna.priceDelta).toBe(-50)

    // 2) Recarrega o jogo com o save: barco já nasce devolvido e NUNCA foge ao andar pela praça!
    const g2 = newGame(freiburg, freiburgMapa, 'A2', {
      lenaAmiga: reloaded.lenaAmiga,
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      world: reloaded.world,
      now: 9000,
    }, rpg)
    expect(g2.state.boat).toBe('devolvido')
    expect(g2.state.boats).toHaveLength(0)

    // Caminha perto da Fischbrunnen e da Lena — não dispara fuga nem cria barcos
    g2.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 40; i++) step(g2, 0.1)
    expect(g2.state.boat).toBe('devolvido')
    expect(g2.state.boats).toHaveLength(0)

    // Jonas continua livre e jogável normalmente, e Hanna lembra o desconto (`hanna_fiel`)
    expect(eligibleStorylets(g2.state, freiburg, 'jonas').map(s => s.id)).toContain('jonas-versao')
    expect(resolveNpcNode(g2.state, freiburg, 'hanna')).toBe('hanna_fiel')
    expect(npcProgress(g2.state, freiburg, 'hanna')).toMatchObject({ done: true, affinity: 2, priceDelta: -50 })

    g2.state.flags.push('kroko:c1')
    g2.state.player = { ...npcPos(g2, 'jonas') }
    step(g2, 0.1)
    expect(g2.state.node).toBe('jonas_oi')

    // 3) Também funciona se apenas `completedStorylets: ['lena-barco']` estiver salvo em `world.freiburg`
    const rawOnlyStorylet = saveV({
      visitas: 1,
      lenaAmiga: true,
      world: { freiburg: { flags: [], completedStorylets: ['lena-barco'], npcMemory: {} } },
    })
    const loaded2 = migrate(rawOnlyStorylet)
    const g3 = newGame(freiburg, freiburgMapa, 'A1', { world: loaded2.world }, rpg)
    expect(g3.state.boat).toBe('devolvido')
    expect(g3.state.boats).toHaveLength(0)
    g3.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 20; i++) step(g3, 0.1)
    expect(g3.state.boat).toBe('devolvido')
    expect(g3.state.boats).toHaveLength(0)
  })
})
