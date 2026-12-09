import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { loadCityPack, type CityPackJson } from './storylets.ts'
import { cityDensityMetrics, DENSITY_REF_RULE_9, destinations, travel, travelMotives } from './world.ts'
import { isBlocked } from './map.ts'
import { newHero } from './rpg.ts'
import { choose, newGame, sayFree, step, visibleChoices } from './game.ts'
import { runBot } from './bot.ts'
import { LEVELS } from './types.ts'
import { scoreEvidence } from './pedagogia.ts'

describe('mundo e trem', () => {
  it('Freiburg tem trem para Strasbourg e vice-versa', () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('strasbourg')
    expect(destinations(world, 'strasbourg').map(d => d.to)).toContain('freiburg')
  })

  it('viajar é gratuito e instantâneo: muda a cidade do herói sem debitar dinheiro (#597)', () => {
    const h = newHero()
    const r = travel(h, world, 'strasbourg')
    expect(r.ok).toBe(true)
    expect(h.city).toBe('strasbourg')
    expect(h.money).toBe(3000)
    expect(r.events.every(e => !e.text.includes('−'))).toBe(true)
  })

  it('sem dinheiro nenhum, o trem viaja do mesmo jeito; só destino inválido recusa (#597)', () => {
    const h = newHero(); h.money = 0
    const r = travel(h, world, 'strasbourg')
    expect(r.ok).toBe(true)
    expect(h.city).toBe('strasbourg')
    expect(h.money).toBe(0)
    expect(travel(h, world, 'atlantida').ok).toBe(false)
    expect(travel(h, world, 'strasbourg').ok).toBe(false) // já está na cidade
  })

  for (const level of LEVELS) it(`${level}: Strasbourg roda na mesma engine com o mesmo herói e mantém compra da Madame Roux`, () => {
    const hero = newHero('strasbourg'); hero.level = 3
    const { content, map } = world.cities.strasbourg
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.hero.items.croissant).toBe(1)
    expect(s.hero.level).toBe(3)
    expect(s.hero.money).toBe(3000 - 120)
  })

  for (const level of LEVELS) it(`${level}: Kyoto (japonês) roda na mesma engine com o mesmo herói`, () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('kyoto')
    const hero = newHero('kyoto'); hero.level = 2
    const { content, map } = world.cities.kyoto
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.hero.items.dango).toBe(1)
    expect(s.hero.level).toBe(2)
  })

  it('Freiburg ↔ Cairo: trem gratuito e instantâneo nos dois sentidos, sem saldo (#597)', () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('cairo')
    expect(destinations(world, 'cairo').map(d => d.to)).toContain('freiburg')
    const h = newHero(); h.money = 0
    const ida = travel(h, world, 'cairo')
    expect(ida.ok).toBe(true)
    expect(h.city).toBe('cairo')
    expect(h.money).toBe(0)
    expect(travel(h, world, 'freiburg').ok).toBe(true)
    expect(h.city).toBe('freiburg')
    expect(h.money).toBe(0)
    expect(world.rails.find(r => r.b === 'cairo')).toMatchObject({ price: 0, minutes: 0 })
  })

  for (const level of LEVELS) it(`${level}: Cairo (árabe egípcio) roda na mesma engine com o mesmo herói`, () => {
    const hero = newHero('cairo'); hero.level = 2
    const { content, map } = world.cities.cairo
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.hero.items.shai).toBe(1)
    expect(s.hero.level).toBe(2)
  })

  it("Freiburg tem trem para Xi'an e vice-versa; a viagem leva o herói à estação 西安站", () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('xian')
    expect(destinations(world, 'xian').map(d => d.to)).toContain('freiburg')
    const h = newHero()
    expect(travel(h, world, 'xian').ok).toBe(true)
    expect(h.city).toBe('xian')
    expect(world.cities.xian.country).toBe('China')
    expect(world.cities.xian.content.lang).toBe('zh')
  })

  for (const level of LEVELS) it(`${level}: Xi'an (mandarim) roda na mesma engine: Xiǎo Yún fecha, Lǎo Mǎ lembra e encerra`, () => {
    const hero = newHero('xian'); hero.level = 2
    const { content, map } = world.cities.xian
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags).toEqual(expect.arrayContaining(['xiaoyun:oi', 'xiaoyun:beiyuanmen', 'laoma:pediu', 'laoma:paomo']))
    expect(s.hero.items.paomo).toBe(1)
    expect(s.hero.money).toBe(3000 - 300)
  })

  it('toda cidade tem estação no mapa e moradores com nós existentes', () => {
    for (const { content, map } of Object.values(world.cities)) {
      expect(map.stations?.length).toBeGreaterThan(0)
      for (const n of content.npcs) if (n.node) for (const l of LEVELS) expect(content.dialog[l][n.node]).toBeDefined()
    }
  })
})

describe('Strasbourg: pacote JSON multi-NPC (regra 9)', () => {
  const { content, map } = world.cities.strasbourg

  it('carrega 4 NPCs franceses simultâneos de strasbourg-storylets.json, todos caminháveis e com nós idênticos em A1/A2/B1', () => {
    const raw = JSON.parse(readFileSync(join(process.cwd(), 'src/content/data/strasbourg-storylets.json'), 'utf8')) as CityPackJson
    expect(raw.id).toBe('strasbourg')
    expect(raw.lang).toBe('fr')
    expect(raw.npcs.map(n => n.id)).toEqual(['roux', 'henri', 'camille', 'theo'])

    expect(content.lang).toBe('fr')
    expect(content.npcs.map(n => n.id)).toEqual(['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'marguerite', 'camille', 'theo'])
    expect(Object.keys(content.speakers).sort()).toEqual(['bastien', 'camille', 'colette', 'etienne', 'henri', 'joris', 'lucie', 'marguerite', 'mathis', 'odile', 'plaque', 'roux', 'theo', 'touriste']) // plaque/touriste: fios e praça da main

    // Posições caminháveis e fora de colisão
    for (const npc of content.npcs) {
      expect(isBlocked(map, npc.at), `${npc.id} em (${npc.at.x}, ${npc.at.z})`).toBe(false)
    }

    // Mesmos IDs de nós em A1/A2/B1, saída livre sem skill e reply amigável em ok:false
    const a1Nodes = Object.keys(content.dialog.A1).sort()
    expect(a1Nodes).toEqual(expect.arrayContaining(['camille_oi', 'camille_plano', 'camille_retorno', 'henri_c2', 'henri_livro', 'henri_metier', 'henri_oi', 'henri_prova', 'henri_retorno', 'henri_weber_oi', 'joris_str', 'roux_oi', 'roux_pago', 'roux_retorno', 'theo_bis', 'theo_bis_retorno', 'theo_bis_tocar', 'theo_estreia', 'theo_estreia_som', 'theo_oi', 'theo_pos_bis', 'theo_retorno']))
    for (const level of LEVELS) {
      expect(Object.keys(content.dialog[level]).sort()).toEqual(a1Nodes)
      for (const [nodeId, node] of Object.entries(content.dialog[level])) {
        expect(node.choices.some(c => c.ok && !c.info && !c.skill), `${level}/${nodeId} saída livre`).toBe(true)
        for (const c of node.choices) {
          if (!c.ok) expect(c.reply?.length ?? 0, `${level}/${nodeId} reply amigável`).toBeGreaterThan(0)
        }
      }
    }

    // Rótulos funcionais no mapa
    // main: a Gare é o rótulo da estação (map.stations), não um rótulo solto
    const labelTexts = [...map.labels.map(l => l.text), ...(map.stations ?? []).map(st => st.label)]
    for (const expected of ['Bouquiniste Henri', 'Boulangerie Roux', 'Maison Kammerzell', 'Cathédrale', 'Quai de l’Ill · ~ l’Ill ~', 'Gare']) {
      expect(labelTexts).toContain(expected)
    }

    // Vocabulário expandido de Strasbourg: termos reais e presentes nas falas
    const terms = content.lexicon.map(w => w.de)
    for (const term of ['le livre', 'la cathédrale', 'la musique', 'le train', 'la rivière', 'combien', 'à gauche']) {
      expect(terms).toContain(term)
    }
    const allTexts = LEVELS.flatMap(l =>
      Object.values(content.dialog[l]).flatMap(n => [
        ...n.lines.map(x => x.de),
        ...n.choices.flatMap(c => [c.de, ...(c.reply?.map(r => r.de) ?? [])]),
      ]),
    )
    for (const w of content.lexicon) {
      const rx = new RegExp(w.re, 'iu')
      expect(allTexts.some(t => rx.test(t)), `lexicon "${w.de}" presente nas cenas`).toBe(true)
    }

    // Toda produção validada (`producoes`) do pacote JSON é distinta das opções visíveis e das falas do nó
    const key = (t: string) => t.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
    const packNodeIds = new Set(Object.keys(raw.dialog.A1))
    for (const level of LEVELS) {
      for (const [nodeId, node] of Object.entries(content.dialog[level])) {
        if (!packNodeIds.has(nodeId)) continue
        const lineKeys = node.lines.map(l => key(l.de))
        const choiceKeys = node.choices.map(c => key(c.de))
        for (const c of node.choices) {
          for (const p of c.producoes ?? []) {
            const pk = key(p)
            expect(choiceKeys.includes(pk), `${level}/${nodeId} producao copia opcao: ${p}`).toBe(false)
            expect(lineKeys.some(lk => lk.includes(pk)), `${level}/${nodeId} producao contida em fala: ${p}`).toBe(false)
          }
        }
      }
    }
  })

  it('Henri reconhece pista vinda de Freiburg, funciona sem pista, lembra cortesia e entrega recado de volta', () => {
    // 1) Com pista de Herr Weber + resposta cortês por produção própria em A2
    const gComPista = newGame(content, map, 'A2', { now: 1000 }, rpg)
    gComPista.state.flags.push('pista:strasbourg-livro')
    const henriPos = content.npcs.find(n => n.id === 'henri')!.at
    gComPista.state.player = { ...henriPos }
    step(gComPista, 0.1)

    expect(gComPista.state.phase).toBe('dialogo')
    expect(gComPista.state.node).toBe('henri_weber_oi')
    expect(gComPista.state.shown.some(l => l.de.includes('Herr Weber'))).toBe(true)

    const picked = sayFree(gComPista, 'Je voudrais voir ce livre rare.', 'escrita')
    expect(picked).not.toBeNull()
    expect(gComPista.state.flags).toContain('henri:cortes')
    expect(gComPista.state.node).toBe('henri_livro')
    expect(gComPista.state.shown.some(l => l.de.includes('politesse'))).toBe(true)
    expect(gComPista.state.shown.some(l => l.de.includes('Herr Weber'))).toBe(true)

    const evWrite = gComPista.state.evidence.find(e => e.challengeId === 'strasbourg-henri-livro' && e.skill === 'escrita')
    expect(evWrite).toBeDefined()
    expect(scoreEvidence(evWrite!).demonstrado).toBe(1)

    // Fecha conversa recebendo pista de volta para Freiburg e amizade
    const exitChoice = visibleChoices(gComPista).find(c => c.ok && !c.info)!
    choose(gComPista, exitChoice)
    expect(gComPista.state.phase).toBe('explorar')
    expect(gComPista.state.flags).toContain('pista:freiburg-recado-henri')
    expect(gComPista.state.flags).toContain('henri')
    expect(gComPista.state.hero.friends.Henri).toBe(1)

    // 2) Sem pista e sem cortesia em exploração livre: nunca trava e reage à memória da escolha
    const gSemPista = newGame(content, map, 'A1', { now: 2000, freeExplore: true }, rpg)
    gSemPista.state.player = { ...henriPos }
    step(gSemPista, 0.1)
    expect(gSemPista.state.shown.some(l => l.de.includes('Maison Kammerzell'))).toBe(true)
    const directChoice = visibleChoices(gSemPista).find(c => c.set?.includes('henri:direto'))!
    choose(gSemPista, directChoice)
    expect(gSemPista.state.node).toBe('henri_livro')
    expect(gSemPista.state.shown.some(l => l.de.includes('s’il vous plaît'))).toBe(true)
    choose(gSemPista, visibleChoices(gSemPista).find(c => c.ok && !c.info)!)
    expect(gSemPista.state.phase).toBe('explorar')
    expect(gSemPista.state.flags).toContain('pista:freiburg-recado-henri')
  })

  it('Camille orienta perto da Gare e Théo reage à escolha musical com memória e produção validada', () => {
    const g = newGame(content, map, 'B1', { now: 5000 }, rpg)

    // Camille
    const camillePos = content.npcs.find(n => n.id === 'camille')!.at
    g.state.player = { ...camillePos }
    step(g, 0.1)
    expect(g.state.node).toBe('camille_oi')
    const wrongCamille = visibleChoices(g).find(c => !c.ok)!
    choose(g, wrongCamille)
    expect(g.state.node).toBe('camille_oi') // errar não trava
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.node).toBe('camille_plano')
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.flags).toContain('pista:freiburg-trem-camille')
    expect(g.state.hero.friends.Camille).toBe(1)

    // Théo
    const theoPos = content.npcs.find(n => n.id === 'theo')!.at
    g.state.player = { ...theoPos }
    step(g, 0.1)
    expect(g.state.node).toBe('theo_oi')
    const theoPicked = sayFree(g, 'J’aimerais un air rythmé et joyeux.', 'fala')
    expect(theoPicked).not.toBeNull()
    expect(g.state.flags).toContain('theo:estilo-alegre')
    expect(g.state.node).toBe('theo_bis')
    expect(g.state.shown.some(l => l.de.includes('tempo pareil'))).toBe(true)

    const evTheo = g.state.evidence.find(e => e.challengeId === 'strasbourg-theo-musica' && e.skill === 'fala')
    expect(evTheo).toBeDefined()
    expect(scoreEvidence(evTheo!).demonstrado).toBe(1)

    const theoEnd = sayFree(g, 'Bravo, votre musique est magnifique.', 'fala')
    expect(theoEnd).not.toBeNull()
    expect(g.state.phase).toBe('explorar')
    expect(g.state.flags).toContain('pista:freiburg-musica-alsacia')
    expect(g.state.hero.friends['Théo']).toBe(1)
    expect(g.state.hero.collection).toContain('cancao-alsacia')
  })

  it('loadCityPack rejeita pacote JSON inválido (speaker inexistente ou nó faltando)', () => {
    const raw = JSON.parse(readFileSync(join(process.cwd(), 'src/content/data/strasbourg-storylets.json'), 'utf8')) as CityPackJson
    const badSpeaker: CityPackJson = { ...raw, npcs: [{ ...raw.npcs[0], who: 'desconhecido' }] }
    expect(() => loadCityPack(badSpeaker)).toThrow(/speaker desconhecido/)

    const badNodes: CityPackJson = {
      ...raw,
      dialog: { ...raw.dialog, B1: { roux_oi: raw.dialog.B1.roux_oi } },
    }
    expect(() => loadCityPack(badNodes)).toThrow(/diferem de A1/)
  })
})

describe('viagem motivada e telemetria de densidade (regras 4 e 9)', () => {
  it('travelMotives destaca pista:strasbourg-livro quando ativa (via flags ou diário) e mantém viagem livre sem pista', () => {
    // Sem pista: convite livre, nunca bloqueado por CEFR
    const livre = travelMotives(world, 'freiburg', [])
    expect(livre.map(m => m.to)).toEqual(['strasbourg', 'kyoto', 'cairo', 'xian', 'dublin']) // todas as cidades exceto a de origem (#597)
    expect(livre.every(m => m.price === 0 && m.minutes === 0)).toBe(true)
    expect(livre.every(m => !m.temPista && !m.bloqueadaPorNivel)).toBe(true)
    expect(livre[0]).toMatchObject({
      to: 'strasbourg',
      temPista: false,
      pistasAtivas: [],
      bloqueadaPorNivel: false,
    })
    expect(livre[0].motivo).toMatch(/Strasbourg/)

    // Com pista em flags
    const comFlag = travelMotives(world, 'freiburg', ['pista:strasbourg-livro'])
    expect(comFlag[0]).toMatchObject({
      to: 'strasbourg',
      temPista: true,
      pistasAtivas: ['pista:strasbourg-livro'],
      bloqueadaPorNivel: false,
    })
    expect(comFlag[0].motivo).toContain('Herr Weber')
    expect(comFlag[0].motivo).toContain('Henri')
    expect(comFlag[0].motivo).toContain('Maison Kammerzell')

    // Com pista vinda do diário (diaryClues)
    const comDiario = travelMotives(world, 'freiburg', [], [{ id: 'pista:strasbourg-livro' }])
    expect(comDiario[0].temPista).toBe(true)
    expect(comDiario[0].pistasAtivas).toContain('pista:strasbourg-livro')

    // Retorno Strasbourg -> Freiburg motivado pelo recado de Henri
    const volta = travelMotives(world, 'strasbourg', ['pista:freiburg-recado-henri'])
    expect(volta[0]).toMatchObject({
      to: 'freiburg',
      temPista: true,
      pistasAtivas: ['pista:freiburg-recado-henri'],
      bloqueadaPorNivel: false,
    })
    expect(volta[0].motivo).toContain('Henri')
  })

  it('cityDensityMetrics reporta métricas reais e consistentes comparadas à regra 9', () => {
    const metrics = cityDensityMetrics(world)
    expect(Object.keys(metrics).sort()).toEqual(['cairo', 'dublin', 'freiburg', 'kyoto', 'strasbourg', 'xian'])

    const fb = metrics.freiburg
    expect(fb.idioma).toBe('de')
    expect(fb.npcsUteis).toBe(22) // 21 da #21 + Haruto (main)
    expect(fb.figurantes).toBe(1) // Flanierer
    expect(fb.locaisNomeados).toBeGreaterThanOrEqual(6)
    expect(fb.desafios).toBeGreaterThanOrEqual(7)
    expect(fb.opcoesSimultaneas).toBeGreaterThanOrEqual(7)
    expect(fb.referenciaRegra9.npcsUteis.min).toBe(DENSITY_REF_RULE_9.npcsUteis.min)
    expect(fb.referenciaRegra9.npcsUteis.max).toBe(DENSITY_REF_RULE_9.npcsUteis.max)
    expect(fb.referenciaRegra9.figurantes.status).toBe('abaixo')
    expect(['na-faixa', 'acima']).toContain(fb.referenciaRegra9.locaisNomeados.status)

    const sx = metrics.strasbourg
    expect(sx.idioma).toBe('fr')
    expect(sx.npcsUteis).toBe(12) // 10 com corpo (Roux, Henri, Joris, Mathis, Lucie, Bastien, Odile, Colette, Étienne e #540 Marguerite) + (#21) Camille e Théo
    expect(sx.figurantes).toBe(0)
    expect(sx.locaisNomeados).toBe(8) // main: Rue Mercière e ruas nomeadas
    expect(sx.desafios).toBeGreaterThanOrEqual(7)
    expect(sx.opcoesSimultaneas).toBe(11)
    expect(sx.referenciaRegra9.npcsUteis).toMatchObject({ atual: 12, min: 12, max: 16, status: 'na-faixa', faltamParaMinimo: 0 })
    expect(sx.referenciaRegra9.figurantes).toMatchObject({ atual: 0, min: 2, max: 3, status: 'abaixo', faltamParaMinimo: 2 })
    expect(sx.referenciaRegra9.locaisNomeados).toMatchObject({ atual: 8, min: 6, max: 8, status: 'na-faixa', faltamParaMinimo: 0 })
  })
})
