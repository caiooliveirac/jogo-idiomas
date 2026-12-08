// Portabilidade de Strasbourg (#620, missão #613): o pacote completo da 2ª cidade passa no mesmo motor
// que Freiburg, sem nenhum campo fantasma de Freiburg (âncoras hug/lena, tuning de barco, ramos do Bächle).
// Prova o ciclo inteiro: chegada, Madame Roux, Henri, Camille, Théo/estojo, viagem ida/volta com Freiburg,
// painel, minimapa, save/reload e nova visita preservando o Théo a partir do que o pacote declara.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { xian } from '../content/xian.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { multidaoXian } from '../content/multidao-xian.ts'
import { multidaoFreiburg } from '../content/multidao-freiburg.ts'
import { DESAFIO_CORRIDA } from '../content/desafios.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import {
  atividadeVisual, choose, faseExploravel, hint, interacaoAtividade, leaveConversation, newGame, npcPos,
  objectivePos, progressoAtividade, step, visibleChoices, type Game,
} from './game.ts'
import { cityDensityMetrics, travel } from './world.ts'
import { carimbos, marcasDoMapa } from './painel.ts'
import { nomeIdioma, orientacaoInicial, pacoteDe, validarPacoteCidade } from './pacote-cidade.ts'
import { LEVELS, type CityContent, type Level } from './types.ts'
import type { MapData } from './map.ts'
import {
  captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState,
} from '../ui/pedagogia-bridge.ts'

const SPOT = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const LIMPAS: { id: string; content: CityContent; map: MapData }[] = [
  { id: 'strasbourg', content: strasbourg, map: strasbourgMapa },
  { id: 'kyoto', content: kyoto, map: kyotoMapa },
  { id: 'xian', content: xian, map: xianMapa },
  { id: 'cairo', content: cairo, map: cairoMapa },
]
const FANTASMAS = ['lenaWait', 'boatSpeed', 'headStart', 'boatVisible', 'branchOk', 'branchWrong', 'decoys', 'clumps']

const novo = (lv: Level = 'A1', now = 1000): Game => newGame(strasbourg, strasbourgMapa, lv, { now }, rpg)

/** Compra o croissant na Madame Roux pelo diálogo canônico (mesmo motor de Freiburg, sem comércio hardcoded). */
function compraRoux(g: Game) {
  g.state.hero.money = 500
  g.state.player = { ...npcPos(g, 'roux') }
  step(g, 0.05)
  expect(g.state.phase).toBe('dialogo')
  expect(g.state.talking).toBe('roux')
  expect(g.state.node).toBe('roux_oi')
  choose(g, visibleChoices(g).find(c => c.de === 'Oui, s’il vous plaît !')!)
  expect(g.state.node).toBe('roux_pago')
  choose(g, visibleChoices(g).find(c => c.de === 'Merci, au revoir !')!)
  expect(g.state.flags).toContain('roux')
  expect(g.state.hero.money).toBe(380)
  expect(g.state.hero.items.croissant).toBe(1)
  expect(g.state.completedStorylets).toContain('roux-encontro')
}

describe('pacotes limpos: zero campos fantasmas de Freiburg nas 4 cidades não-Freiburg', () => {
  it('validarPacoteCidade aprova as 5 cidades do mundo', () => {
    for (const [id, entry] of Object.entries(world.cities)) {
      expect(validarPacoteCidade(id, entry, world, rpg), id).toEqual([])
    }
  })

  it('tuning só tem { gloss, marker }; âncoras só têm start/lookAt; sem ramos do Bächle', () => {
    for (const { id, content, map } of LIMPAS) {
      for (const lv of LEVELS) {
        expect(Object.keys(content.tuning[lv]).sort(), `${id}/${lv}`).toEqual(['gloss', 'marker'])
      }
      expect(Object.keys(map.anchors).sort(), id).toEqual(['lookAt', 'start'])
      expect(map.branchOk, id).toBeUndefined()
      expect(map.branchWrong, id).toBeUndefined()
      expect('lostItem' in content, id).toBe(false)
      expect(content.atividades ?? [], id).toEqual([])
      expect(content.comercio ?? {}, id).toEqual({})
    }
    // Kyoto, Xi'an e Cairo não têm curso d'água; Strasbourg tem só o rio l'Ill real (2 pontos, sem bifurcação).
    expect(kyotoMapa.water).toBeUndefined()
    expect(xianMapa.water).toBeUndefined()
    expect(cairoMapa.water).toBeUndefined()
    expect(strasbourgMapa.water).toEqual([{ x: 28, z: 24 }, { x: -38, z: 24 }])
  })

  it('nenhum arquivo de conteúdo das 4 cidades (nem o JSON de Strasbourg) cita os campos fantasmas', () => {
    const alvos = readdirSync('src/content')
      .filter(f => /^(strasbourg|kyoto|xian|cairo)[^/]*\.ts$/.test(f))
      .map(f => join('src/content', f))
    alvos.push('src/content/data/strasbourg-storylets.json')
    expect(alvos.length).toBeGreaterThan(20)
    for (const arquivo of alvos) {
      const fonte = readFileSync(arquivo, 'utf8')
      for (const fantasma of FANTASMAS) {
        expect(new RegExp(`\\b${fantasma}\\b`).test(fonte), `${arquivo}: ${fantasma}`).toBe(false)
      }
      // âncoras falsas de Freiburg: hug/lena como chave de âncora (a dedicatória do bis pode citar 'lena' como alvo).
      expect(/anchors:\s*\{[^}]*\b(?:hug|lena)\b/.test(fonte), `${arquivo}: âncora hug/lena`).toBe(false)
    }
  })

  it('multidão declarada no mapa: cairo, xian e freiburg', () => {
    expect(cairoMapa.multidao).toBe(multidaoCairo)
    expect(xianMapa.multidao).toBe(multidaoXian)
    expect(freiburgMapa.multidao).toBe(multidaoFreiburg)
  })

  it('a espera da corrida é metadado do desafio, não hardcode da UI', () => {
    expect(DESAFIO_CORRIDA.aguardando).toEqual({
      flag: 'reencontro',
      texto: 'A corrida acontece no reencontro, depois do barco e da padaria. Passeie para longe da fonte e volte quando a Lena chamar.',
    })
  })
})

describe('Strasbourg como pacote completo (prova de portabilidade)', () => {
  it('o pacote deriva geografia, idioma, elenco, quests e memória sem inventar nada', () => {
    const p = pacoteDe(strasbourg, strasbourgMapa)
    expect(p.id).toBe('strasbourg')
    expect(p.idioma).toMatchObject({ lang: 'fr', nomeIdioma: 'francês', escrita: 'latina', direcao: 'ltr' })
    expect(p.idioma.subtituloInicio).toBe('Uma praça viva com vários moradores disponíveis em francês.')
    expect(nomeIdioma('fr', strasbourg)).toBe('francês')
    expect(p.geografia.start).toEqual({ x: -24, z: 8 })
    expect(p.geografia.lookAt).toEqual({ x: 6, z: 9.6 })
    expect(p.geografia.cursosDagua).toEqual(['water'])
    // Horizonte próprio da planície alsaciana/Vosges, sem Schlossberg (o morro com torre é de Freiburg).
    expect(p.geografia.horizonte?.marco?.nome).toContain('Vosges')
    expect(JSON.stringify(p.geografia.horizonte)).not.toContain('Schlossberg')
    expect(p.geografia.horizonte?.planicie?.nome).toContain('Alsace')
    expect(p.kitVisual.estilo).toBe('europa')
    expect(p.kitVisual.kitCasas?.every(k => k.startsWith('strasbourg-'))).toBe(true)
    expect(p.conexoes.estacoes.map(e => e.id)).toEqual(['strasbourg'])
    expect(p.conexoes.ligacoes).toEqual(['freiburg'])
    expect(p.marcos.map(m => m.nome)).toEqual(expect.arrayContaining(['Cathédrale Notre-Dame', 'Maison Kammerzell', 'Ponts Couverts']))
    // 12 moradores reais com IDs persistentes, zero NPC fictício.
    expect(p.elenco.npcs.map(n => n.id)).toEqual(['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'marguerite', 'camille', 'theo'])
    expect(new Set(p.elenco.npcs.map(n => n.id)).size).toBe(12)
    expect(p.elenco.rotinas).toHaveLength(12)
    expect(p.quests.fios.length).toBeGreaterThan(0)
    expect(p.quests.storylets.length).toBeGreaterThan(0)
    expect(p.quests.desafios.map(c => c.id)).toEqual(expect.arrayContaining(['banca-roux', 'strasbourg-theo-bis', 'strasbourg-theo-musica']))
    expect(p.atividades).toEqual([])
    expect(p.comercio).toEqual({})
    expect(p.cultura.preservarEmNovaVisita).toEqual({
      desafios: ['strasbourg-theo-bis', 'strasbourg-theo-musica'],
      flags: ['theo'],
      nos: ['theo_'],
    })
  })

  it('densidade preservada: npcsUteis 12, opcoesSimultaneas 11 (e Freiburg intacta)', () => {
    const d = cityDensityMetrics(world)
    expect(d.strasbourg).toMatchObject({ npcsUteis: 12, opcoesSimultaneas: 11 })
    expect(d.freiburg).toMatchObject({ npcsUteis: 22, opcoesSimultaneas: 19 })
  })

  it('chegada nos três níveis: mesma engine, orientação pelo lookAt, nenhuma atividade de Freiburg', () => {
    for (const lv of LEVELS) {
      const g = novo(lv)
      expect(g.state.player, lv).toEqual(strasbourgMapa.anchors.start)
      const o = orientacaoInicial(strasbourgMapa, strasbourg)
      expect(o.alvo, lv).toEqual({ x: 6, z: 9.6 })
      expect(o.heading, lv).toBeCloseTo(Math.atan2(6 - -24, 9.6 - 8), 9)
      expect(faseExploravel(g.state.phase), lv).toBe(true)
      expect(g.state.boat, lv).toBe('antes')
      expect(atividadeVisual(g), lv).toEqual([])
      expect(interacaoAtividade(g), lv).toBeNull()
      expect(progressoAtividade(g), lv).toEqual([])
      expect(objectivePos(g), lv).toBeTruthy()
      expect(typeof hint(g), lv).toBe('string')
    }
  })
})

describe('ciclo completo em Strasbourg com o motor genérico', () => {
  it('Madame Roux, Henri, Camille e Théo/estojo abrem pelo mesmo passo de Freiburg', () => {
    const g = novo()
    compraRoux(g)
    g.state.phase = 'explorar' // a compra encerrou a visita; o passeio continua pelo mesmo motor
    // Henri só aparece com a pista do Herr Weber (conteúdo existente, intacto).
    g.state.flags.push('pista:strassburg')
    g.state.player = { ...npcPos(g, 'henri') }
    step(g, 0.05)
    expect(g.state.talking).toBe('henri')
    leaveConversation(g)
    // Camille, a moradora da gare (storylets #21).
    g.state.player = { ...npcPos(g, 'camille') }
    step(g, 0.05)
    expect(g.state.talking).toBe('camille')
    leaveConversation(g)
    // O estojo de acordeão à beira do Ill abre a estreia do Théo.
    g.state.player = { ...SPOT.at }
    step(g, 0.1)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.talking).toBe('estojo-ill')
    expect(g.state.node).toBe('theo_estreia')
  })

  it('viagem ida/volta com Freiburg pelo trem declarativo (gratuita e instantânea, #597)', () => {
    const g = novo()
    g.state.hero.money = 0
    const ida = travel(g.state.hero, world, 'freiburg')
    expect(ida.ok).toBe(true)
    expect(g.state.hero.city).toBe('freiburg')
    const volta = travel(g.state.hero, world, 'strasbourg')
    expect(volta.ok).toBe(true)
    expect(g.state.hero.city).toBe('strasbourg')
    expect(g.state.hero.money).toBe(0)
    expect(g.state.hero.itemProvenance?.['bilhete-trem']?.length).toBe(2)
  })

  it('painel e minimapa derivam do pacote (carimbos, estação, dica)', () => {
    const g = novo()
    compraRoux(g)
    expect(carimbos(g).map(c => c.id)).toContain('roux')
    expect(marcasDoMapa(g).some(m => m.tipo === 'estacao')).toBe(true)
    expect(typeof hint(g)).toBe('string')
  })

  it('save/reload: o progresso de Strasbourg volta pelo mesmo caminho de Freiburg', () => {
    const g = novo()
    compraRoux(g)
    let mem = loadSavedMemory(null, 10_000)
    captureMemory(mem, g)
    mem = loadSavedMemory(serializeSavedMemory(mem), 20_000)
    const g2 = newGame(strasbourg, strasbourgMapa, 'A1', {
      hero: mem.hero ? { ...mem.hero, city: 'strasbourg' } : undefined,
      progress: mem.progresso.strasbourg,
      progresso: mem.progresso,
      world: mem.world,
      now: 20_000,
    }, rpg)
    expect(g2.state.flags).toContain('roux')
    expect(g2.state.hero.items.croissant).toBe(1)
    expect(g2.state.completedStorylets).toContain('roux-encontro')
    expect(g2.state.npcMemory.roux?.affinity).toBeGreaterThan(0)
  })

  it('nova visita preserva o Théo a partir do que o pacote declara (e só ele)', () => {
    const g = novo()
    compraRoux(g)
    // O bis aconteceu: flags, storylet e nó do Théo no estado vivo.
    g.state.flags.push('theo:bis-concluido', 'theo:estilo-valsa', 'theo:ouviu')
    g.state.completedStorylets.push('theo-encontro')
    g.state.phase = 'explorar'
    g.state.player = { ...SPOT.at }
    step(g, 0.1)
    expect(g.state.node?.startsWith('theo_')).toBe(true)
    choose(g, visibleChoices(g)[0]) // registra a tentativa do nó do Théo (rememberAttempt)
    expect(g.state.attemptedNodes.some(id => id.split(':')[1]?.startsWith('theo_'))).toBe(true)
    let mem = loadSavedMemory(null, 10_000)
    captureMemory(mem, g)
    // Assists de desafio: o bis irrepetível sobrevive; a banca da Roux recomeça.
    mem.progresso.strasbourg = {
      ...mem.progresso.strasbourg!,
      challengeAssists: { 'strasbourg-theo-bis': ['glosa'], 'banca-roux': ['glosa'] },
    }
    mem = loadSavedMemory(serializeSavedMemory(mem), 20_000)
    const nova = resetCityVisit(mem, 'strasbourg')
    const w = nova.world?.strasbourg
    expect(w?.flags).toEqual(expect.arrayContaining(['theo:bis-concluido', 'theo:estilo-valsa', 'theo:ouviu']))
    expect(w?.flags).not.toContain('roux')
    expect(w?.completedStorylets).toEqual(expect.arrayContaining(['roux-encontro', 'theo-encontro']))
    expect(w?.attemptedNodes?.length).toBeGreaterThan(0)
    expect(w?.attemptedNodes?.every(id => id.split(':')[1]?.startsWith('theo_'))).toBe(true)
    expect(nova.progresso.strasbourg?.challengeAssists?.['strasbourg-theo-bis']).toEqual(expect.arrayContaining(['glosa']))
    expect(nova.progresso.strasbourg?.challengeAssists?.['banca-roux']).toBeUndefined()

    // Prova de que é o PACOTE que manda: sem a declaração, a memória do Théo não atravessa a visita.
    const entrada = world.cities.strasbourg
    const original = entrada.content.pacote!.preservarEmNovaVisita
    try {
      entrada.content.pacote!.preservarEmNovaVisita = { desafios: [], flags: [], nos: [] }
      const semDeclaracao = resetCityVisit(mem, 'strasbourg')
      expect(semDeclaracao.world?.strasbourg?.flags ?? []).not.toContain('theo:bis-concluido')
      expect(semDeclaracao.progresso.strasbourg?.challengeAssists ?? {}).toEqual({})
    } finally {
      entrada.content.pacote!.preservarEmNovaVisita = original
    }
  })
})
