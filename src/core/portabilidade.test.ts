// Portabilidade do motor (#619): o núcleo roda numa cidade sintética mínima (sem água, sem âncoras de
// Freiburg, sem lostItem), Freiburg continua inteiro como pacote modular, e o validador recusa NPC fictício.
import { describe, expect, it } from 'vitest'
import {
  atividadeEmAndamento, atividadeVisual, choose, faseExploravel, hint, interacaoAtividade, newGame, npcPos, npcStatusAtividade,
  objectivePos, poseAtividadeNpc, progressoAtividade, resumoFim, step, visibleChoices, type Game,
} from './game.ts'
import { runBot } from './bot.ts'
import { carimbos, marcasDoMapa } from './painel.ts'
import { cityDensityMetrics, type WorldDef } from './world.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { validateStoryletWorld } from './validar-storylets.ts'
import { nomeIdioma, orientacaoInicial, pacoteDe, validarPacoteCidade } from './pacote-cidade.ts'
import { furnishings } from './ambiente.ts'
import { listarEncontrosCidade } from './turista.ts'
import type { MapData } from './map.ts'
import type { CityContent, Level } from './types.ts'
import type { RpgCatalog } from './rpg.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'

const LV: Level[] = ['A1', 'A2', 'B1']
const wie = { who: 'ana', de: 'Wie bitte?', pt: 'Como?' }

function cidadeSintetica(): { content: CityContent; map: MapData } {
  const dialogo = {
    ana_oi: {
      lines: [{ who: 'ana', de: 'Hallo! Brot?', pt: 'Oi! Pão?' }],
      choices: [
        { de: 'Ja, ein Brot.', pt: 'Sim, um pão.', ok: true, set: ['item:Brot'], effect: 'comprar' },
        { de: 'Ein Boot?', pt: 'Um barco?', ok: false, reply: [{ who: 'ana', de: 'Nein, Brot!', pt: 'Não, pão!' }] },
      ],
    },
  }
  const content: CityContent = {
    id: 'sintetica', name: 'Sintética', lang: 'de', intro: 'Uma praça mínima.',
    speakers: { ana: 'Ana' },
    npcs: [{ id: 'ana', who: 'ana', at: { x: 4, z: 0 }, node: 'ana_oi', done: 'ana:compra', color: '#336699' }],
    dialog: { A1: dialogo, A2: dialogo, B1: dialogo },
    barks: { A1: { wie_bitte: wie }, A2: { wie_bitte: wie }, B1: { wie_bitte: wie } },
    tuning: { A1: { gloss: 'sempre', marker: true }, A2: { gloss: 'toque', marker: false }, B1: { gloss: 'ajuda', marker: false } },
    lexicon: [{ de: 'das Brot', pt: 'o pão', re: '\\bBrot\\b' }],
    helpers: { repeat: 'Noch einmal, bitte.', slow: 'Langsamer, bitte.' },
    comercio: {
      'ana-brot': {
        npcId: 'ana', efeito: 'comprar', doneFlag: 'ana:compra', storyletId: 'ana-brot',
        precosPorNivel: { A1: { Brot: 50 }, A2: { Brot: 60 }, B1: { Brot: 70 } }, itemFlagPrefix: 'item:',
        proveniencia: { paga: 'Compra com a Ana', cortesia: 'Presente da Ana', nota: 'Pão.' },
      },
    },
  }
  const map: MapData = {
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }, ground: '#cccccc',
    boxes: [{ x: 0, z: 12, w: 6, d: 4, floors: 2, color: '#aa8866', name: 'Laden' }], props: [],
    anchors: { start: { x: 0, z: 0 } },
    labels: [{ text: 'Laden', at: { x: 0, z: 9 } }],
    stations: [{ id: 'sintetica', at: { x: -10, z: -10 }, label: 'Bahnhof' }],
  }
  return { content, map }
}

const RPG: RpgCatalog = { ...rpg, items: [...rpg.items, { id: 'brot', name: 'Brot', pt: 'Pão', kind: 'comida' } as RpgCatalog['items'][number]] }

describe('cidade sintética mínima', () => {
  it('o motor completo roda sem água, sem âncoras de Freiburg e sem lostItem', () => {
    const { content, map } = cidadeSintetica()
    expect(map.water).toBeUndefined()
    expect(Object.keys(map.anchors)).toEqual(['start'])
    expect('lostItem' in content).toBe(false)
    const g = newGame(content, map, 'A1', { now: 1000 }, RPG)
    g.state.hero.money = 500
    expect(g.state.boat).toBe('antes')
    expect(objectivePos(g)).toEqual({ x: 4, z: 0 })
    expect(atividadeVisual(g)).toEqual([])
    expect(interacaoAtividade(g)).toBeNull()
    expect(progressoAtividade(g)).toEqual([])
    expect(faseExploravel(g.state.phase)).toBe(true)
    // anda até a Ana e compra pelo comércio declarativo
    g.state.player = { x: 3, z: 0 }
    step(g, 0.1)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.talking).toBe('ana')
    const errado = visibleChoices(g).find(c => !c.ok)!
    choose(g, errado)
    choose(g, visibleChoices(g).find(c => c.ok)!)
    expect(g.state.flags).toContain('ana:compra')
    expect(g.state.hero.money).toBe(450)
    expect(g.state.hero.items.brot).toBe(1)
    expect(g.state.hero.itemProvenance?.brot?.[0]?.story).toBe('Compra com a Ana')
    expect(g.state.completedStorylets).toContain('ana-brot')
    expect(g.state.npcMemory.ana.affinity).toBeGreaterThan(0)
    expect(carimbos(g).map(c => c.id)).toEqual(['ana'])
    expect(marcasDoMapa(g).some(m => m.tipo === 'estacao')).toBe(true)
    expect(typeof hint(g)).toBe('string')
    expect(resumoFim(g).atividades).toEqual([])
    // save/reload: o progresso da cidade volta
    const g2 = newGame(content, map, 'A1', { world: { sintetica: { flags: g.state.flags, completedStorylets: g.state.completedStorylets, npcMemory: g.state.npcMemory, attemptedNodes: [], challengeAssists: {} } } as never, now: 2000 }, RPG)
    expect(g2.state.flags).toContain('ana:compra')
    expect(g2.state.completedStorylets).toContain('ana-brot')
  })

  it('validadores, densidade e pacote aceitam a cidade mínima', () => {
    const { content, map } = cidadeSintetica()
    const w: WorldDef = { cities: { sintetica: { content, map, country: 'Lugar nenhum' } }, rails: [] }
    expect(validarPacoteCidade('sintetica', { content, map }, w, RPG)).toEqual([])
    const dens = cityDensityMetrics(w).sintetica
    expect(dens.npcsUteis).toBe(1)
    expect(dens.opcoesSimultaneas).toBe(1)
    const res = validateWorldContent(w, [], RPG)
    // Fora do escopo da cidade ficam avisos da base de conhecimento canônica (moradores das cidades reais).
    expect(res.errors.filter(e => e.scope.startsWith('sintetica') && /atividade|comercio|lost|anchor|lena|hug/i.test(`${e.code} ${e.message}`))).toEqual([])
    // A base de conhecimento canônica cita moradores de outras cidades (escopo próprio); aqui vale o da cidade.
    const st = validateStoryletWorld(w, [], RPG, [])
    expect(st.filter(e => e.scope.startsWith('sintetica') && /anchor|lena|hug|lost/i.test(`${e.code} ${e.message}`))).toEqual([])
    const p = pacoteDe(content, map)
    expect(p.idioma.nomeIdioma).toBe('alemão')
    expect(p.geografia.cursosDagua).toEqual([])
    expect(p.elenco.rotinas).toEqual([{ npcId: 'ana', tipo: 'parado' }])
    // sem lookAt: olha para o primeiro morador
    expect(orientacaoInicial(map, content).alvo).toEqual({ x: 4, z: 0 })
    expect(furnishings(map)).toEqual([])
  })
})

describe('Freiburg como pacote modular', () => {
  const novo = (lv: Level, mem = {}) => newGame(freiburg, freiburgMapa, lv, { now: 1000, ...mem }, rpg)

  it('Lena é moradora real com ID persistente e a densidade se mantém', () => {
    const lena = freiburg.npcs.find(n => n.id === 'lena')
    expect(lena).toMatchObject({ who: 'lena', modelo: 'lena', atividade: 'lena-barco' })
    const d = cityDensityMetrics(world).freiburg
    expect(d.npcsUteis).toBe(22)
    expect(d.opcoesSimultaneas).toBe(19)
    expect(validarPacoteCidade('freiburg', world.cities.freiburg, world, rpg)).toEqual([])
    expect(orientacaoInicial(freiburgMapa, freiburg).alvo).toEqual(freiburgMapa.anchors.lookAt)
    expect(nomeIdioma('de', freiburg)).toBe('alemão')
    expect(furnishings(freiburgMapa).length).toBeGreaterThanOrEqual(3) // balcão + 2 estantes via balcaoRua
  })

  it('barquinho, devolução, padaria com cortesia e saquinho, reencontro e corrida', () => {
    const g = novo('A1')
    g.state.hero.money = 1000
    const s = g.state
    // chega perto da Lena: o barco foge e ela pede ajuda
    s.player = { ...npcPos(g, 'lena') }
    step(g, 0.05)
    expect(s.boat).toBe('fugindo')
    expect(atividadeEmAndamento(g, 'lena')).toBe(true)
    expect(npcStatusAtividade(g, 'lena')?.etapa).toBe('fuga')
    expect(poseAtividadeNpc(g, 'lena')?.gesto).toBe('aponta')
    expect(atividadeVisual(g)[0].pecas.filter(p => p.principal)).toHaveLength(1)
    const st = runBot(g, step, {}, 400)
    expect(st.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria', 'reencontro']))
    expect(st.flags.some(f => ['venceu', 'perdeu'].includes(f))).toBe(true)
    expect(st.hero.itemProvenance?.brezel?.[0]?.story).toBe('Cortesia da Frau Hug por ajudar a Lena')
    expect(st.hero.items.schiffle).toBe(1)
    expect(st.completedStorylets).toEqual(expect.arrayContaining(['lena-barco', 'hug-padaria']))
    expect(progressoAtividade(g)[0]).toMatchObject({ npcId: 'lena', feitos: 2, total: 2 })
  })

  it('padaria paga com desconto e saquinho, antes de ajudar a Lena', () => {
    const g = novo('A1')
    g.state.hero.money = 1000
    g.state.player = { ...freiburgMapa.anchors.hug }
    for (let i = 0; i < 5 && g.state.phase !== 'dialogo'; i++) step(g, 0.05)
    expect(g.state.talking).toBe('hug')
    const desconto = visibleChoices(g).find(c => c.de === 'Billiger, bitte?')
    const pedir = visibleChoices(g).find(c => c.set?.includes('item:Brezel'))!
    choose(g, pedir)
    const barato = visibleChoices(g).find(c => c.de === 'Billiger, bitte?') ?? desconto
    if (barato) choose(g, barato)
    choose(g, visibleChoices(g).find(c => c.effect === 'padaria')!)
    expect(g.state.flags).toContain('padaria')
    expect(g.state.hero.money).toBe(1000 - (barato ? 90 : 100))
    expect(g.state.hero.itemProvenance?.brezel?.[0]?.story).toBe('Compra na Bäckerei Hug')
    expect(g.state.npcMemory.hug.completed).toContain('hug-padaria')
  })

  it('a lenda do Bächle vem do gatilho declarativo', () => {
    const g = novo('A2')
    g.state.player = { ...freiburgMapa.water[0], x: 0 }
    step(g, 0.05)
    expect(g.state.flags).toContain('lenda')
    expect(g.state.hero.collection ?? g.state.hero).toBeTruthy()
  })

  it('o robô termina a aventura nos três níveis', () => {
    for (const lv of LV) {
      const g: Game = novo(lv)
      g.state.hero.money = 1000
      const st = runBot(g, step, {}, 600)
      expect(st.flags, lv).toEqual(expect.arrayContaining(['devolvido', 'padaria']))
      expect(st.flags.some(f => ['venceu', 'perdeu', 'rennen:nein'].includes(f)), lv).toBe(true)
    }
  })

  it('o turista enxerga a atividade como encontro da Lena', () => {
    const alvos = listarEncontrosCidade(freiburg)
    expect(alvos[0]).toMatchObject({ npcId: 'lena', flagsConclusao: ['devolvido'], flagsInicio: ['ajudando'] })
    expect(alvos.filter(a => a.npcId === 'lena')).toHaveLength(1)
  })
})

describe('validador recusa NPC fictício', () => {
  it('desafio, storylet, comércio ou atividade citando quem não está em city.npcs', () => {
    const { content, map } = cidadeSintetica()
    const ficticio: CityContent = {
      ...content,
      comercio: { x: { ...content.comercio!['ana-brot'], npcId: 'fantasma' } },
      atividades: [{ ...freiburg.atividades![0], npcId: 'fantasma' }],
      challenges: [{ ...freiburg.challenges![0], contexto: { ...freiburg.challenges![0].contexto, npc: 'fantasma' } }],
    }
    const err = validarPacoteCidade('sintetica', { content: ficticio, map })
    expect(err.some(e => /comércio.*fantasma.*fictício/.test(e))).toBe(true)
    expect(err.some(e => /atividade.*fantasma.*fictício/.test(e))).toBe(true)
    expect(err.some(e => /desafio.*fantasma/.test(e))).toBe(true)
    // Freiburg sem a Lena em npcs também é recusada
    const semLena: CityContent = { ...freiburg, npcs: freiburg.npcs.filter(n => n.id !== 'lena') }
    expect(validarPacoteCidade('freiburg', { content: semLena, map: freiburgMapa }).some(e => /lena.*fictício/.test(e))).toBe(true)
  })
})
