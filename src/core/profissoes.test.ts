// Testes das ações concretas de profissão (avaliar, negociar, investigar, fabricar)
// e da expansão JSON de Freiburg para 8 opções simultâneas (regras 1, 2, 4 e 7).
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { DESAFIOS_FREIBURG, DESAFIOS_FREIBURG_COMPLETO, QUESTS_FREIBURG } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import freiburgMundo from '../content/data/freiburg-mundo.json' with { type: 'json' }
import { LEVELS, type FlagCond } from './types.ts'
import { dist, isBlocked } from './map.ts'
import { addItem, getItemProvenance, newHero, setJob } from './rpg.ts'
import { canPlayQuest, emptyLangProfile, validateChallenge } from './pedagogia.ts'
import {
  choose, newGame, npcPos, sayFree, setNpcFocus, step, visibleChoices,
} from './game.ts'
import {
  effectiveChoiceCost, npcIsInteractive, resolveNpcNode, type NpcMemory, type StoryletPackJson,
} from './storylets.ts'
import { travelMotives } from './world.ts'
import {
  availableProfessionActions,
  DEFAULT_PROFESSION_CATALOG,
  executeProfessionAction,
} from './profissoes.ts'

describe('profissões como ações concretas (regras 4 e 7)', () => {
  it('avaliar (mercador / skill avaliar) calcula preço justo, margem e raridade sem mutar outros NPCs', () => {
    const hero = newHero('freiburg')
    // Sem ser mercador, a ação aparece como opcional/trancada mas jamais impede a conversa normal
    const locked = availableProfessionActions(hero, 'lukas', [])
    const avaliarLocked = locked.find(a => a.action.id === 'lukas-avaliar-mel')!
    expect(avaliarLocked.unlocked).toBe(false)
    expect(avaliarLocked.optional).toBe(true)
    expect(avaliarLocked.lockedReason).toMatch(/mercador/i)

    // Ao virar mercador, `avaliar` fica desbloqueada e revela preço justo real
    setJob(hero, 'mercador', rpg)
    const flags: string[] = []
    const npcMemory: Record<string, NpcMemory> = {}
    const res = executeProfessionAction('lukas-avaliar-mel', { hero, npcId: 'lukas', flags, npcMemory, rpg })

    expect(res.ok).toBe(true)
    expect(res.kind).toBe('avaliar')
    expect(res.appraisal).toMatchObject({
      askingPrice: 320,
      fairPrice: 260,
      marginCents: 60,
      hasMargin: true,
      rare: true,
    })
    expect(res.appraisal!.verdict).toContain('2,60 €')
    expect(flags).toContain('lukas:avaliou')
    expect(npcMemory.lukas.tags).toContain('avaliou')
    expect(hero.jobs.mercador).toBeGreaterThan(0)
  })

  it('negociar (mercador / skill pechinchar) aplica desconto real em centavos na npcMemory e amplia se já avaliou', () => {
    const hero = newHero('freiburg')
    setJob(hero, 'mercador', rpg)
    const flags: string[] = []
    const npcMemory: Record<string, NpcMemory> = {}

    // 1) Primeiro avalia (revela margem), depois negocia (desconto base -60 + bônus -20 = -80 centavos)
    executeProfessionAction('lukas-avaliar-mel', { hero, npcId: 'lukas', flags, npcMemory, rpg })
    const neg = executeProfessionAction('lukas-negociar-mel', { hero, npcId: 'lukas', flags, npcMemory, rpg })

    expect(neg.ok).toBe(true)
    expect(neg.kind).toBe('negociar')
    expect(npcMemory.lukas.priceDelta).toBe(-80)
    expect(neg.effectivePrice).toBe(240)
    expect(effectiveChoiceCost({ npcMemory }, { cost: 320 }, 'lukas')).toBe(240)
    expect(npcMemory.lukas.tags).toContain('negociou')
    expect(flags).toContain('lukas:desconto')
    expect(neg.npcReaction.length).toBeGreaterThan(10)

    // 2) Negociar sem avaliar aplica desconto base (-60 -> 260 centavos)
    const hero2 = newHero('freiburg')
    setJob(hero2, 'mercador', rpg)
    const mem2: Record<string, NpcMemory> = {}
    const neg2 = executeProfessionAction('lukas-negociar-mel', { hero: hero2, npcId: 'lukas', flags: [], npcMemory: mem2, rpg })
    expect(neg2.ok).toBe(true)
    expect(mem2.lukas.priceDelta).toBe(-60)
    expect(neg2.effectivePrice).toBe(260)
  })

  it('investigar (investigador / versoes, contradicao) cruza pistas e produz pista verificada + acesso a nova fala', () => {
    const hero = newHero('freiburg')
    setJob(hero, 'investigador', rpg)

    // Caso 1: cruzar versões de Jonas + Lena
    const flagsJonas = ['devolvido', 'pista:jonas']
    const memJonas: Record<string, NpcMemory> = {}
    const resJonas = executeProfessionAction('jonas-investigar-versoes', {
      hero, npcId: 'jonas', flags: flagsJonas, npcMemory: memJonas, rpg,
    })
    expect(resJonas.ok).toBe(true)
    expect(resJonas.kind).toBe('investigar')
    expect(resJonas.verifiedClue?.clue).toBe('pista:vento-confirmado')
    expect(resJonas.verifiedClue?.unlockFlag).toBe('jonas:contradicao-resolvida')
    expect(resJonas.verifiedClue?.matchedFlags).toEqual(['pista:jonas', 'devolvido'])
    expect(flagsJonas).toEqual(expect.arrayContaining(['pista:vento-confirmado', 'jonas:contradicao-resolvida']))
    expect(memJonas.jonas.clues).toContain('pista:vento-confirmado')

    // Caso 2: investigar encomenda do Herr Weber produz pista de Strasbourg + carta com procedência
    const flagsWeber = ['pista:klara-weber']
    const memWeber: Record<string, NpcMemory> = {}
    const resWeber = executeProfessionAction('weber-investigar-livro', {
      hero, npcId: 'weber', flags: flagsWeber, npcMemory: memWeber, rpg,
    })
    expect(resWeber.ok).toBe(true)
    expect(flagsWeber).toEqual(expect.arrayContaining(['pista:strasbourg-livro', 'weber:pista-verificada', 'weber:detalhes']))
    expect(hero.items['carta-weber']).toBe(1)
    expect(getItemProvenance(hero, 'carta-weber')[0]).toMatchObject({ city: 'freiburg', npc: 'weber' })
  })

  it('fabricar (gastronomo / viajante / ingredientes, receita) cria vela reserva e pão temperado com procedência', () => {
    // 1) Fabricar vela reserva na oficina do Opa como viajante
    const viajante = newHero('freiburg')
    const memOpa: Record<string, NpcMemory> = {}
    const flagsOpa: string[] = []
    const vela = executeProfessionAction('opa-fabricar-vela', {
      hero: viajante, npcId: 'opa', flags: flagsOpa, npcMemory: memOpa, rpg,
    })
    expect(vela.ok).toBe(true)
    expect(vela.kind).toBe('fabricar')
    expect(vela.crafted).toMatchObject({ itemId: 'vela-madeira', qty: 1 })
    expect(viajante.items['vela-madeira']).toBe(1)
    expect(getItemProvenance(viajante, 'vela-madeira')[0]).toMatchObject({
      city: 'freiburg',
      npc: 'opa',
    })
    expect(flagsOpa).toContain('opa:fabricou')

    // 2) Fabricar pão temperado com mel (consome ingredientes e grava procedência)
    const gastro = newHero('freiburg')
    setJob(gastro, 'gastronomo', rpg)
    // Sem ingredientes: avisa claramente sem travar
    const semIngredientes = availableProfessionActions(gastro, 'lukas', [])
      .find(a => a.action.id === 'gastronomo-fabricar-pao-mel')!
    expect(semIngredientes.unlocked).toBe(false)
    expect(semIngredientes.lockedReason).toMatch(/Faltam materiais/i)

    addItem(gastro, 'brezel')
    addItem(gastro, 'mel-floresta')
    const pao = executeProfessionAction('gastronomo-fabricar-pao-mel', {
      hero: gastro, npcId: 'lukas', flags: [], npcMemory: {}, rpg,
    })
    expect(pao.ok).toBe(true)
    expect(pao.crafted).toEqual({ itemId: 'pao-mel', qty: 1, consumed: { brezel: 1, 'mel-floresta': 1 } })
    expect(gastro.items['pao-mel']).toBe(1)
    expect(gastro.items.brezel).toBeUndefined()
    expect(gastro.items['mel-floresta']).toBeUndefined()
    expect(getItemProvenance(gastro, 'pao-mel')[0]).toMatchObject({ city: 'freiburg', npc: 'lukas' })
  })

  it('nenhum nó de diálogo em Freiburg trava sem profissão ou skill', () => {
    const plain = newHero('freiburg') // viajante nível 1, zero skills
    expect(plain.skills).toEqual([])
    for (const action of DEFAULT_PROFESSION_CATALOG.actions) {
      expect(action.nonBlockingNote.length).toBeGreaterThan(10)
    }
    for (const level of LEVELS) {
      for (const [nodeId, node] of Object.entries(freiburg.dialog[level])) {
        // Sempre existe ao menos 1 saída alcançável sem skill nem condição bloqueadora
        expect(
          node.choices.some(c => c.ok && !c.info && !c.skill),
          `${level}/${nodeId} deve ter saída livre sem skill`,
        ).toBe(true)
      }
    }
  })
})

describe('expansão de Freiburg em JSON (freiburg-mundo.json · regras 1, 2, 4 e 7)', () => {
  it('oferece >= 7 opções/NPCs simultâneos caminháveis, bem espaçados, sem bloqueio por CEFR e preservando DESAFIOS_FREIBURG', () => {
    expect(DESAFIOS_FREIBURG).toHaveLength(2)
    expect(DESAFIOS_FREIBURG_COMPLETO.length).toBeGreaterThanOrEqual(7)
    expect(QUESTS_FREIBURG.length).toBeGreaterThanOrEqual(7)

    // Nenhuma quest bloqueada por CEFR mesmo com perfil zerado em B1
    const zerado = emptyLangProfile()
    for (const q of QUESTS_FREIBURG) {
      expect(q.bloqueadaPorNivel).toBe(false)
      for (const level of LEVELS) {
        expect(canPlayQuest(q, zerado, level).allowed).toBe(true)
      }
    }

    // NPCs interativos simultâneos em Freiburg (Lena via atividade + moradores interativos em npcs)
    const interactive = freiburg.npcs.filter(n => npcIsInteractive(freiburg, n))
    const totalOptions = interactive.length + (freiburg.atividades?.length ?? 0)
    expect(totalOptions).toBeGreaterThanOrEqual(7)
    expect(interactive.map(n => n.id)).toEqual(
      expect.arrayContaining(['hug', 'jonas', 'hanna', 'opa', 'klara', 'lukas', 'weber']),
    )

    // Todos os novos NPCs (e moradores em área aberta) estão em posições caminháveis (`isBlocked === false`) e bem espaçados
    const allPos = [
      { id: 'lena', at: freiburgMapa.anchors.lena },
      { id: 'hug-anchor', at: freiburgMapa.anchors.hug },
      ...freiburg.npcs.filter(n => n.id !== 'hug').map(n => ({ id: n.id, at: n.at })),
    ]
    for (const p of allPos) {
      expect(isBlocked(freiburgMapa, p.at), `${p.id} (${p.at.x}, ${p.at.z})`).toBe(false)
    }
    for (let i = 0; i < interactive.length; i++) {
      for (let j = i + 1; j < interactive.length; j++) {
        const d = dist(interactive[i].at, interactive[j].at)
        // Mia/Hoffmann e Seidel/Vogt ocupam as mesmas portas na main: o foco explícito ou portão distingue os dois
        // (matriz de percursos reais em mundo-integrado.test).
        const pairKey = [interactive[i].id, interactive[j].id].sort().join(':')
        const mainPair = pairKey === 'hoffmann:mia' || pairKey === 'seidel:vogt'
        expect(d, `distância ${interactive[i].id} ↔ ${interactive[j].id}`).toBeGreaterThanOrEqual(mainPair ? 2.7 : 4.5)
      }
    }

    // Placas dos novos pontos funcionais presentes no mapa
    const labels = freiburgMapa.labels.map(l => l.text)
    expect(labels).toEqual(expect.arrayContaining(['Werkstatt', 'Buchhandlung Weber', 'Marktstand']))
  })

  it('freiburg-mundo.json tem nós idênticos em A1/A2/B1, reply amigável, produções distintas, zero flag órfã e desafios válidos', () => {
    const pack = freiburgMundo as StoryletPackJson
    const a1Ids = Object.keys(pack.dialog?.A1 ?? {}).sort()
    expect(a1Ids).toHaveLength(13)

    for (const ch of pack.challenges ?? []) {
      expect(validateChallenge(ch).ok, ch.id).toBe(true)
      expect(ch.modalidade).not.toBe('escuta-identificar')
    }
    // Habilidades variadas cobertas pelos 4 novos desafios
    const skills = new Set((pack.challenges ?? []).flatMap(c => [c.skill, ...(c.skillsSecundarias ?? [])]))
    expect([...skills]).toEqual(expect.arrayContaining(['leitura', 'escrita', 'fala', 'gramatica', 'vocabulario']))

    const externalFlags = new Set(['devolvido', 'pista:vento_baechle', 'pista:freiburg-recado-henri'])
    const writtenFlags = new Set<string>(externalFlags)
    const readFlags = new Set<string>()
    for (const st of pack.storylets ?? []) {
      for (const f of st.conditions?.ifFlags ?? []) readFlags.add(f.replace(/^!/, ''))
      for (const f of st.conditions?.notFlags ?? []) readFlags.add(f.replace(/^!/, ''))
    }
    for (const ch of pack.challenges ?? []) {
      for (const f of ch.contexto.fimFlags ?? []) readFlags.add(f)
    }
    for (const lead of pack.travelLeads ?? []) {
      for (const f of [...(lead.ifFlags ?? []), ...(lead.notFlags ?? [])]) readFlags.add(f.replace(/^!/, ''))
    }

    const norm = (t: string) => t.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    for (const level of LEVELS) {
      const dialog = pack.dialog?.[level] ?? {}
      expect(Object.keys(dialog).sort()).toEqual(a1Ids)
      for (const [nodeId, node] of Object.entries(dialog)) {
        expect(node.choices.some(c => c.ok && !c.info && !c.skill), `${level}/${nodeId}`).toBe(true)
        const lineKeys = node.lines.map(l => norm(l.de))
        const choiceKeys = node.choices.map(c => norm(c.de))
        const condFlags = (c?: FlagCond) => !c ? [] : typeof c === 'string' ? [c] : c
        for (const l of node.lines) for (const f of condFlags(l.if)) readFlags.add(f.replace(/^!/, ''))
        for (const c of node.choices) {
          for (const f of condFlags(c.if)) readFlags.add(f.replace(/^!/, ''))
          if (!c.ok) expect(c.reply?.length ?? 0, `${level}/${nodeId}: ${c.de}`).toBeGreaterThan(0)
          for (const p of c.producoes ?? []) {
            const pk = norm(p)
            expect(choiceKeys.includes(pk), `${level}/${nodeId} producao copia opcao: ${p}`).toBe(false)
            expect(lineKeys.some(lk => lk.includes(pk)), `${level}/${nodeId} producao contida em fala: ${p}`).toBe(false)
          }
          for (const f of c.set ?? []) writtenFlags.add(f)
          for (const f of c.consequences?.setFlags ?? []) writtenFlags.add(f)
          for (const clue of c.consequences?.clues ?? []) writtenFlags.add(clue.startsWith('pista:') ? clue : `pista:${clue}`)
        }
      }
    }

    // `rev:<palavra>` é flag virtual do motor de reencontro (core/rev.ts, main): não tem produtor no JSON.
    for (const f of readFlags) if (!f.startsWith('rev:')) expect(writtenFlags.has(f), `flag lida sem produtor: ${f}`).toBe(true)
    for (const f of writtenFlags) {
      if (externalFlags.has(f)) continue
      expect(readFlags.has(f), `flag escrita órfã: ${f}`).toBe(true)
    }
  })

  it('Opa, Klara, Lukas e Herr Weber rodam completos no motor, gravam procedência e ativam a pista para Strasbourg', () => {
    const hero = newHero('freiburg')
    setJob(hero, 'mercador', rpg)
    const g = newGame(freiburg, freiburgMapa, 'A2', { hero, now: 1000 }, rpg)

    // 1) Klara (leitura de placa no Kaufhaus -> mapa-praca + pistas klara-weber e kornhaus-lukas)
    setNpcFocus(g, 'klara', true)
    for (let i = 0; i < 400 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    expect(g.state.node).toBe('klara_oi')
    choose(g, visibleChoices(g).find(c => c.ok && !c.info && !c.skill)!)
    expect(g.state.node).toBe('klara_placa')
    choose(g, visibleChoices(g).find(c => c.ok && !c.info && !c.skill)!)
    expect(g.state.flags).toEqual(expect.arrayContaining(['klara:feito', 'pista:klara-weber', 'pista:kornhaus-lukas']))
    expect(g.state.hero.items['mapa-praca']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'mapa-praca')[0]).toMatchObject({ city: 'freiburg', npc: 'klara' })

    // 2) Lukas (reage à pista da Klara, negocia com `pechinchar` -> desconto real 320 - 60 = 260 centavos)
    const moneyBefore = g.state.hero.money
    g.state.player = { ...npcPos(g, 'lukas') }
    g.state.activeNpcFocus = 'lukas'
    step(g, 0.1)
    expect(g.state.node).toBe('lukas_oi')
    expect(g.state.shown.some(l => l.de.includes('Klara'))).toBe(true)
    const negChoice = visibleChoices(g).find(c => c.skill === 'pechinchar')!
    choose(g, negChoice)
    expect(g.state.npcMemory.lukas.priceDelta).toBe(-60)
    expect(g.state.node).toBe('lukas_negocio')
    // Produção própria livre na compra
    expect(sayFree(g, 'Ich kaufe ein Glas Waldhonig.', 'escrita')?.ok).toBe(true)
    expect(g.state.hero.money).toBe(moneyBefore - 260)
    expect(g.state.hero.items['mel-floresta']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'mel-floresta')[0]).toMatchObject({ city: 'freiburg', npc: 'lukas' })
    expect(resolveNpcNode(g.state, freiburg, 'lukas')).toBe('lukas_parceiro')

    // 3) Opa Schreiner (lembra se ajudou a Lena e entrega vela-madeira com procedência por produção própria)
    g.state.flags.push('devolvido')
    g.state.player = { ...npcPos(g, 'opa') }
    g.state.activeNpcFocus = 'opa'
    step(g, 0.1)
    expect(g.state.node).toBe('opa_oi')
    expect(g.state.shown.some(l => l.de.includes('Lena'))).toBe(true)
    expect(sayFree(g, 'Ich möchte ein Ersatzsegel bestellen.', 'escrita')?.ok).toBe(true)
    expect(g.state.node).toBe('opa_bancada')
    expect(sayFree(g, 'Bitte machen Sie das Segel fertig.', 'escrita')?.ok).toBe(true)
    expect(g.state.hero.items['vela-madeira']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'vela-madeira')[0]).toMatchObject({ city: 'freiburg', npc: 'opa' })
    expect(resolveNpcNode(g.state, freiburg, 'opa')).toBe('opa_artesao')

    // 4) Herr Weber (reage à pista da Klara -> entrega carta-weber + flag pista:strasbourg-livro -> motiva trem!)
    g.state.player = { ...npcPos(g, 'weber') }
    g.state.activeNpcFocus = 'weber'
    step(g, 0.1)
    expect(g.state.node).toBe('weber_oi')
    expect(g.state.shown.some(l => l.de.includes('Klara'))).toBe(true)
    choose(g, visibleChoices(g).find(c => c.ok && !c.info && !c.skill)!)
    expect(g.state.node).toBe('weber_carta')
    choose(g, visibleChoices(g).find(c => c.ok && !c.info && !c.skill)!)
    expect(g.state.flags).toContain('pista:strasbourg-livro')
    expect(g.state.hero.items['carta-weber']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'carta-weber')[0]).toMatchObject({ city: 'freiburg', npc: 'weber' })

    // Pista de Herr Weber motiva viagem de trem para Strasbourg (sem bloqueio por nível)
    const motives = travelMotives(world, 'freiburg', g.state.flags)
    expect(motives[0]).toMatchObject({
      to: 'strasbourg',
      temPista: true,
      bloqueadaPorNivel: false,
    })
    expect(motives[0].pistasAtivas).toContain('pista:strasbourg-livro')

    // 5) Retorno de Strasbourg com recado de Henri: Herr Weber reage e entrega `livro-alsacia` com procedência
    g.state.flags.push('pista:freiburg-recado-henri')
    g.state.closedNear = null
    g.state.player = { ...npcPos(g, 'weber') }
    step(g, 0.1)
    expect(g.state.node).toBe('weber_strasbourg')
    const recadoChoice = visibleChoices(g).find(c => c.if === 'pista:freiburg-recado-henri')!
    choose(g, recadoChoice)
    expect(g.state.hero.items['livro-alsacia']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'livro-alsacia')[0]).toMatchObject({ city: 'freiburg', npc: 'weber' })
  })

  it('funciona integralmente sem nenhuma profissão ou skill em A1, A2 e B1 (e Lukas permite reconciliação)', () => {
    for (const level of LEVELS) {
      const g = newGame(freiburg, freiburgMapa, level, { now: 2000 }, rpg)
      expect(g.state.hero.skills).toEqual([])

      // Caminho direto (sem desconto) no Lukas -> cobra 320 e abre `lukas_retorno` para conquistar desconto depois
      const money0 = g.state.hero.money
      g.state.player = { ...npcPos(g, 'lukas') }
      g.state.activeNpcFocus = 'lukas'
      step(g, 0.1)
      expect(g.state.node).toBe('lukas_oi')
      const direto = visibleChoices(g).find(c => c.consequences?.rememberTag === 'direto')!
      choose(g, direto)
      expect(g.state.node).toBe('lukas_negocio')
      const comprar = visibleChoices(g).find(c => c.cost === 320)!
      choose(g, comprar)
      expect(g.state.hero.money).toBe(money0 - 320)
      expect(resolveNpcNode(g.state, freiburg, 'lukas')).toBe('lukas_retorno')

      // Voltar depois e conversar com calma ativa desconto real
      g.state.closedNear = null
      g.state.player = { ...npcPos(g, 'lukas') }
      step(g, 0.1)
      expect(g.state.node).toBe('lukas_retorno')
      choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
      expect(g.state.npcMemory.lukas.priceDelta).toBe(-40)
      expect(resolveNpcNode(g.state, freiburg, 'lukas')).toBe('lukas_parceiro')
    }
  })
})
