// Guarda automatizada anti-regressão de portabilidade (issue #652, t5 da missão #613 / #8).
// Varre os arquivos de produção do motor/render/UI/main contra hardcodes de Freiburg e aliases
// removidos, valida rejeição de pacotes malformados/NPCs fictícios e prova a portabilidade de
// ponta a ponta (Freiburg MVP, Strasbourg, 5 pacotes e cidade sintética mínima em todas as camadas).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { runBot } from './bot.ts'
import {
  atividadeVisual, barraAtividade, choose, grab, hint, interacaoAtividade, newGame, npcPos,
  objectivePos, step, subtituloFim, visibleChoices,
} from './game.ts'
import type { MapData } from './map.ts'
import { orientacaoInicial, pacoteDe, preservarEmNovaVisita, validarPacoteCidade } from './pacote-cidade.ts'
import { barras, carimbos, chamados, marcasDoMapa } from './painel.ts'
import { CHALLENGE_SCHEMA } from './pedagogia.ts'
import { LEVELS, type CityContent, type Dialog } from './types.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { validateStoryletWorld } from './validar-storylets.ts'
import { cityDensityMetrics, travel, type WorldDef } from './world.ts'
import { montarHorizonte } from '../render/horizonte.ts'
import { atividadeVisual as atividadeVisualRender } from '../render/pacote.ts'
import { createView, type View } from '../render/scene.ts'
import { createHud, renderStartScreenHtml } from '../ui/hud.ts'
import { renderCityBoardHtml, renderForecastCard } from '../ui/missao.ts'
import { captureMemory, cityNpcStatuses, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class { load() { return new three.Texture() } },
    WebGLRenderer: class {
      shadowMap = {}
      capabilities = { getMaxAnisotropy: () => 1 }
      setPixelRatio() {}
      setSize() {}
      render(scene: THREE.Scene) { scene.updateMatrixWorld(true) }
    },
  }
})
vi.mock('../render/bicicleta.ts', async importOriginal => {
  const mod = await importOriginal<typeof import('../render/bicicleta.ts')>()
  return { ...mod, medidas: () => ({ perna: 0.82, braco: 0.55 }), ciclista: () => ({ posar() {} }) }
})
vi.mock('../render/ambiente.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    montarAmbiente: (renderer: { render: (s: THREE.Scene, c: THREE.Camera) => void }, scene: THREE.Scene) =>
      ({ seguirSol() {}, resize() {}, tempo() {}, animar() {}, registrarLampiao() {}, aoMudarLuz() {}, render() { renderer.render(scene, new three.PerspectiveCamera()) } }),
    texturaChao: () => new three.Texture(),
    materialAgua: () => new three.MeshPhysicalMaterial({ normalMap: new three.Texture(), clearcoatNormalMap: new three.Texture() }),
    correnteza() {},
  }
})
vi.mock('../render/modelo.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    ator: () => new Promise(() => {}),
    objeto: async () => null,
    marco: async () => { const g = new three.Group(); g.add(new three.Mesh()); return g },
    casaNaVaga: async () => null,
  }
})

afterEach(() => { vi.unstubAllGlobals() })

const listarProducao = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const full = join(dir, e.name)
  if (e.isDirectory()) return listarProducao(full)
  if (!full.endsWith('.ts') || full.endsWith('.test.ts') || full.endsWith('.fixture.ts')) return []
  return [full]
})

function arquivosMotor(): string[] {
  const core = listarProducao('src/core').filter(p => {
    const rel = relative('src/core', p).replace(/\\/g, '/')
    if (rel === 'save-legado.ts') return false
    if (rel.startsWith('conversa/idiomas/')) return false
    return true
  })
  return [
    ...core,
    ...listarProducao('src/render'),
    ...listarProducao('src/ui'),
    'src/main.ts',
  ].sort()
}

function cidadeSinteticaMinima(): { content: CityContent; map: MapData } {
  const dialog: Dialog = {
    sara_oi: {
      lines: [{ who: 'sara', de: 'Ciao! Tutto bene?', pt: 'Oi! Tudo bem?' }],
      choices: [
        { de: 'Sì, grazie!', pt: 'Sim, obrigado!', ok: true, producoes: ['Tutto bene, grazie!'], set: ['sara:feito'], effect: 'fim' },
        { de: 'Non capisco.', pt: 'Não entendi.', ok: false, reply: [{ who: 'sara', de: 'Tutto bene?', pt: 'Tudo bem?' }] },
      ],
    },
  }
  const barks = { wie_bitte: { who: 'sara', de: 'Come?', pt: 'Como?' } }
  const content: CityContent = {
    id: 'lucca',
    name: 'Lucca · Piazza',
    lang: 'it',
    speakers: { sara: 'Sara' },
    npcs: [{ id: 'sara', who: 'sara', at: { x: 3, z: 0 }, node: 'sara_oi', done: 'sara:feito', color: '#3b6ea5', role: 'Moradora', summary: 'Cumprimenta quem chega.' }],
    intro: 'Uma praça mínima de teste em italiano.',
    pacote: { idioma: { nomeIdioma: 'italiano', escrita: 'latina', direcao: 'ltr', subtituloInicio: 'Uma manhã tranquila em Lucca.' } },
    dialog: { A1: dialog, A2: dialog, B1: dialog },
    barks: { A1: barks, A2: barks, B1: barks },
    tuning: {
      A1: { marker: true, gloss: 'sempre' },
      A2: { marker: false, gloss: 'toque' },
      B1: { marker: false, gloss: 'ajuda' },
    },
    lexicon: [{ de: 'ciao', pt: 'oi', re: '\\bciao\\b' }],
    helpers: { repeat: 'Puoi ripetere?', slow: 'Più lentamente, per favore.' },
    challenges: [{
      id: 'lucca-ola', v: CHALLENGE_SCHEMA, lang: 'it', titulo: 'Cumprimento em Lucca',
      modalidade: 'escolha-dialogo', skill: 'fala', mecanismo: 'Responder ao cumprimento.',
      contexto: { quest: 'lucca-q', no: 'sara_oi', npc: 'sara', fimFlags: ['sara:feito'], cena: 'Sara cumprimenta na praça.' },
      porNivel: {
        A1: { suporte: 'Tradução visível.', complexidade: 'Uma frase.' },
        A2: { suporte: 'Tradução ao tocar.', complexidade: 'Resposta curta.' },
        B1: { suporte: 'Sem tradução fácil.', complexidade: 'Produção livre.' },
      },
      evidencia: { demonstrado: 'Respondeu sem ajuda.', exposicao: 'Respondeu com apoio.' },
      assistPermitida: ['nenhuma', 'glosa'],
    }],
  }
  const map: MapData = {
    bounds: { minX: -12, maxX: 12, minZ: -12, maxZ: 12 },
    ground: '#cdbb9c',
    boxes: [],
    props: [],
    anchors: { start: { x: 0, z: 0 } },
    labels: [{ text: 'Piazza', at: { x: 0, z: 0 } }],
    stations: [{ id: 'lucca', at: { x: -8, z: 0 }, label: 'Stazione' }],
  }
  return { content, map }
}

function stubRenderDom() {
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  return { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
}

describe('auditoria estática anti-regressão: zero hardcodes de Freiburg e zero aliases @deprecated no motor', () => {
  const PROIBIDOS = [
    'Bäckerei Hug',
    'Historisches Kaufhaus',
    'Fischbrunnen',
    'Münsterplatz',
    'lena_oi',
    'lena_volta',
    'lena_rennen',
    'lena_ende',
    'corrida-baechle',
    'strasbourg-theo-bis',
    "city.id === 'freiburg'",
    "n.modelo === 'frau_hug'",
    'MULTIDAO_POR_CIDADE',
    'lostItem',
    'hugWork',
  ]

  it('nenhum arquivo de produção de core (exceto save-legado e idiomas), render, ui ou main contém termos proibidos', () => {
    const arquivos = arquivosMotor()
    expect(arquivos.length).toBeGreaterThan(40)
    const violacoes: string[] = []
    for (const arq of arquivos) {
      const src = readFileSync(arq, 'utf8')
      for (const termo of PROIBIDOS) {
        if (src.includes(termo)) violacoes.push(`${arq}: contém "${termo}"`)
      }
    }
    expect(violacoes).toEqual([])
  })

  it('camada transitória src/ui/cidade-compat.ts foi removida e tipos centrais não mantêm aliases @deprecated', () => {
    expect(existsSync('src/ui/cidade-compat.ts')).toBe(false)
    for (const arq of [
      'src/core/types.ts',
      'src/core/map.ts',
      'src/core/game.ts',
      'src/core/interiores.ts',
      'src/core/storylets.ts',
      'src/ui/hud.ts',
    ]) {
      const src = readFileSync(arq, 'utf8')
      expect(src, arq).not.toContain('@deprecated')
    }
    for (const termo of ['boatSpeed', 'headStart', 'boatVisible', 'lenaWait', 'lostItemPersonZone']) {
      expect(readFileSync('src/core/types.ts', 'utf8')).not.toContain(termo)
      expect(readFileSync('src/core/map.ts', 'utf8')).not.toContain(termo)
    }
  })

  it('State criado por newGame usa workClock/posAtividade e não expõe hugWork/lena; os 5 pacotes têm tuning estrito', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    expect(typeof g.state.workClock).toBe('number')
    expect(g.state.posAtividade.lena).toBeDefined()
    expect('hugWork' in g.state).toBe(false)
    expect('lena' in g.state).toBe(false)

    expect(Object.keys(world.cities).sort()).toEqual(['cairo', 'dublin', 'freiburg', 'kyoto', 'strasbourg', 'xian'])
    for (const [id, entry] of Object.entries(world.cities)) {
      expect(validarPacoteCidade(id, entry, world, rpg), id).toEqual([])
      expect('lostItem' in entry.content, id).toBe(false)
      expect('decoys' in entry.map.anchors, id).toBe(false)
      expect('clumps' in entry.map.anchors, id).toBe(false)
      for (const lv of LEVELS) {
        expect(Object.keys(entry.content.tuning[lv]).sort(), `${id}/${lv}`).toEqual(['gloss', 'marker'])
      }
    }

    const density = cityDensityMetrics(world)
    expect(density.freiburg.npcsUteis).toBe(22)
    expect(density.freiburg.opcoesSimultaneas).toBe(19)
    expect(density.strasbourg.npcsUteis).toBe(12)
    expect(density.strasbourg.opcoesSimultaneas).toBe(11)
  })
})

describe('validadores rejeitam pacotes malformados, sem anchors.start e com NPC fictício', () => {
  const mundoDe = (content: CityContent, map: MapData): WorldDef => ({
    cities: { [content.id]: { content, map, country: 'Itália' } },
    rails: [],
  })
  const questDe = (content: CityContent) => content.challenges?.length ? [{
    id: 'lucca-q', v: 1, city: content.id, lang: content.lang, titulo: 'Lucca', resumo: 'Teste',
    interesses: ['cidade'], desafios: content.challenges, oportunidades: { fala: 1 }, bloqueadaPorNivel: false as const,
  }] : []

  it('validateWorldContent e validateStoryletWorld rejeitam pacote sem anchors.start sem lançar exceção', () => {
    const { content, map } = cidadeSinteticaMinima()
    const semStart = { ...map, anchors: {} } as unknown as MapData
    const w = mundoDe(content, semStart)
    const q = questDe(content)
    const emptyBase = { v: 1 as const, cities: {}, npcs: {}, intents: [] }
    const emptyProf = { actions: [] }

    const stIssues = validateStoryletWorld(w, q, rpg, [], emptyBase, emptyProf)
    expect(stIssues.some(i => i.code === 'anchor-start-missing')).toBe(true)

    const wcRes = validateWorldContent(w, q, rpg)
    expect(wcRes.ok).toBe(false)
    expect(wcRes.errors.some(i => i.code === 'anchor-start-missing')).toBe(true)
    expect(validarPacoteCidade(content.id, { content, map: semStart }, w, rpg).some(e => e.includes('anchors.start'))).toBe(true)
  })

  it('validateWorldContent e validateStoryletWorld rejeitam NPC fictício em desafio, storylet, comércio e atividade', () => {
    const emptyBase = { v: 1 as const, cities: {}, npcs: {}, intents: [] }
    const emptyProf = { actions: [] }

    // 1. Desafio com NPC fictício
    const c1 = cidadeSinteticaMinima()
    c1.content.challenges![0].contexto.npc = 'fantasma'
    expect(validateStoryletWorld(mundoDe(c1.content, c1.map), questDe(c1.content), rpg, [], emptyBase, emptyProf).some(i => i.code === 'unknown-npc')).toBe(true)
    expect(validateWorldContent(mundoDe(c1.content, c1.map), questDe(c1.content), rpg).ok).toBe(false)

    // 2. Comércio com vendedor fictício
    const c2 = cidadeSinteticaMinima()
    c2.content.comercio = {
      loja: {
        npcId: 'vendedor-fantasma', efeito: 'comprar', doneFlag: 'compra', storyletId: 'compra',
        precosPorNivel: { A1: { Pao: 100 } }, itemFlagPrefix: 'item:',
        proveniencia: { paga: 'Compra', cortesia: 'Cortesia', nota: 'Nota' },
      },
    }
    expect(validateStoryletWorld(mundoDe(c2.content, c2.map), questDe(c2.content), rpg, [], emptyBase, emptyProf).some(i => i.code === 'comercio-invalido')).toBe(true)
    expect(validateWorldContent(mundoDe(c2.content, c2.map), questDe(c2.content), rpg).errors.some(i => i.code === 'comercio-invalido')).toBe(true)

    // 3. Atividade com NPC fictício (mesmo em Freiburg se o NPC sumir de npcs)
    const freiburgSemLena: CityContent = { ...freiburg, npcs: freiburg.npcs.filter(n => n.id !== 'lena') }
    const wf = { cities: { freiburg: { content: freiburgSemLena, map: freiburgMapa, country: 'Alemanha' } }, rails: [] }
    expect(validateStoryletWorld(wf, [], rpg, [], emptyBase, emptyProf).some(i => i.code === 'atividade-invalida')).toBe(true)
    expect(validateWorldContent(wf, [], rpg).errors.some(i => i.code === 'atividade-invalida')).toBe(true)
  })

  it('validateWorldContent e validateStoryletWorld rejeitam campos obrigatórios de pacote ausentes', () => {
    const emptyBase = { v: 1 as const, cities: {}, npcs: {}, intents: [] }
    const emptyProf = { actions: [] }
    const { content, map } = cidadeSinteticaMinima()
    const incompleto = {
      ...content,
      name: '',
      intro: '',
      tuning: { A1: { marker: true, gloss: 'sempre' }, A2: {}, B1: { marker: false, gloss: 'ajuda' } },
      barks: { A1: content.barks.A1, A2: {}, B1: content.barks.B1 },
    } as unknown as CityContent
    const w = mundoDe(incompleto, map)
    const q = questDe(incompleto)

    const stIssues = validateStoryletWorld(w, q, rpg, [], emptyBase, emptyProf)
    expect(stIssues.some(i => i.code === 'city-package-incomplete')).toBe(true)
    expect(stIssues.some(i => i.code === 'city-tuning-incomplete')).toBe(true)
    expect(stIssues.some(i => i.code === 'city-no-wie-bitte')).toBe(true)

    const wc = validateWorldContent(w, q, rpg)
    expect(wc.ok).toBe(false)
    expect(wc.errors.some(i => i.code === 'city-package-incomplete')).toBe(true)
    expect(wc.errors.some(i => i.code === 'city-tuning-incomplete')).toBe(true)
    expect(wc.errors.some(i => i.code === 'city-no-wie-bitte')).toBe(true)
  })
})

describe('cidade sintética limpa de ponta a ponta (núcleo, validadores, painel, UI e render)', () => {
  it('funciona em todas as camadas só com anchors.start, sem água, sem atividade e sem âncoras extras', () => {
    const { content, map } = cidadeSinteticaMinima()
    const w: WorldDef = { cities: { lucca: { content, map, country: 'Itália' } }, rails: [] }
    const q = [{
      id: 'lucca-q', v: 1, city: 'lucca', lang: 'it', titulo: 'Lucca', resumo: 'Teste',
      interesses: ['cidade'], desafios: content.challenges!, oportunidades: { fala: 1 }, bloqueadaPorNivel: false as const,
    }]

    // 1. Validadores
    expect(validarPacoteCidade('lucca', { content, map }, w, rpg)).toEqual([])
    expect(validateStoryletWorld(w, q, rpg, [], { v: 1, cities: {}, npcs: {}, intents: [] }, { actions: [] })).toEqual([])
    const wc = validateWorldContent(w, q, rpg)
    // Ignora apenas erros de conhecimento global se houver; para a cidade lucca, zero erros.
    expect(wc.errors.filter(e => e.scope.startsWith('city:lucca') || e.scope.startsWith('lucca'))).toEqual([])

    // 2. Núcleo + pacote + painel
    const g = newGame(content, map, 'A1', { now: 1000 }, rpg)
    expect(pacoteDe(content, map).idioma.nomeIdioma).toBe('italiano')
    expect(orientacaoInicial(map, content).alvo).toEqual({ x: 3, z: 0 })
    expect(atividadeVisual(g)).toEqual([])
    expect(interacaoAtividade(g)).toBeNull()
    expect(barraAtividade(g)).toBeNull()
    expect(subtituloFim(g)).toBe('A praça ainda tem histórias abertas.')
    expect(carimbos(g)).toHaveLength(1)
    expect(chamados(g).map(c => c.id)).toEqual(['sara'])
    expect(marcasDoMapa(g).length).toBeGreaterThan(0)
    expect(barras(g).carimbos.total).toBe(1)

    // Interação + conclusão
    g.state.player = { x: 2.5, z: 0 }
    step(g, 0.1)
    expect(g.state.phase).toBe('dialogo')
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    expect(g.state.phase).toBe('dialogo')
    choose(g, visibleChoices(g).find(c => c.ok)!)
    expect(g.state.flags).toContain('sara:feito')
    expect(g.state.phase).toBe('fim')

    // 3. UI (tela inicial, quadro, cartão, HUD, nova visita)
    const startHtml = renderStartScreenHtml({
      cityName: content.name, lang: content.lang, visits: 0,
      subtituloInicio: content.pacote?.idioma?.subtituloInicio,
    })
    expect(startHtml).toContain('Uma manhã tranquila em Lucca.')
    expect(startHtml).not.toContain('Freiburg')
    expect(cityNpcStatuses(g).map(s => s.npcId)).toEqual(['sara'])
    expect(renderCityBoardHtml({ game: g })).toContain('Sara')
    expect(renderForecastCard({
      challenge: content.challenges![0], level: 'A1', lexicon: content.lexicon,
      reason: 'interesse', highlighted: false,
    })).toContain('Cumprimento em Lucca')

    const mem = loadSavedMemory(null, 1000)
    captureMemory(mem, g, true)
    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 2000)
    expect(reloaded.progresso.lucca?.flags).toContain('sara:feito')
    const reset = resetCityVisit(reloaded, 'lucca')
    expect(reset.progresso.lucca).toBeUndefined()

    // HUD real via stub mínimo
    class ElStub {
      hidden = false; textContent = ''; innerHTML = ''; className = ''; style: Record<string, string> = {}
      children: ElStub[] = []; dataset: Record<string, string> = {}; onclick: (() => void) | null = null
      appendChild(c: ElStub) { this.children.push(c) }
      querySelector() { return null }
      querySelectorAll() { return [] }
    }
    const els = new Map<string, ElStub>()
    const get = (sel: string) => { if (!els.has(sel)) els.set(sel, new ElStub()); return els.get(sel)! }
    vi.stubGlobal('document', { querySelector: get, createElement: () => new ElStub() })
    try {
      const hud = createHud({ current: g }, () => ({}), {
        choiceReasons: new Map(), bot: true, isBlocked: () => false,
        onPersist() {}, onOpenVocab() {}, onShowEvidence() {},
      })
      hud.update(g, { project: () => ({ x: 10, y: 10, visible: true }) } as unknown as View)
      expect(get('#fim').innerHTML).toContain('A praça ainda tem histórias abertas.')
      expect(get('#corrida').hidden).toBe(true)
    } finally { vi.unstubAllGlobals() }

    // 4. Render 3D (cena + horizonte + atividadeVisual)
    const canvas = stubRenderDom()
    try {
      const view = createView(canvas, map, content, [])
      view.resize()
      expect(view.moradores()).toHaveLength(1)
      expect(atividadeVisualRender(g).moveis).toEqual([])
      const grupo = new THREE.Group()
      montarHorizonte(map, grupo)
      expect(grupo.children.length).toBeGreaterThan(0)
    } finally { vi.unstubAllGlobals() }
  })
})

describe('integridade completa do MVP de Freiburg e prova de portabilidade em Strasbourg', () => {
  it('Freiburg: barco errado, braço errado, grade, padaria (paga/desconto/grátis/saquinho), corrida (vitória/derrota/recusa), lenda e runBot A1/A2/B1', () => {
    // runBot cobre A1/A2/B1 + barco errado + braço errado + padaria primeiro
    for (const lv of LEVELS) {
      const s = runBot(newGame(freiburg, freiburgMapa, lv, { now: 1000 }, rpg), step, { erros: 1, bracoErrado: true })
      expect(s.phase, lv).toBe('fim')
      expect(s.flags, lv).toEqual(expect.arrayContaining(['devolvido', 'padaria', 'reencontro']))
      expect(s.stats.wrongBoat, lv).toBeGreaterThan(0)
      expect(s.stats.wrongBranch, lv).toBe(true)
    }

    // Recusa da corrida (rennen:nein)
    const gRecusa = newGame(freiburg, freiburgMapa, 'A1', {
      now: 1000,
      progress: { flags: ['devolvido', 'padaria'], boat: 'devolvido', evidence: [], savedByChallenge: {}, choiceReasons: {} },
    }, rpg)
    gRecusa.state.player = { ...npcPos(gRecusa, 'lena') }
    step(gRecusa, 0.1)
    expect(gRecusa.state.node).toBe('lena_rennen')
    const recusar = visibleChoices(gRecusa).find(c => c.set?.includes('rennen:nein'))!
    choose(gRecusa, recusar)
    expect(gRecusa.state.flags).toContain('rennen:nein')
    expect(gRecusa.state.phase).toBe('fim')

    // Derrota na corrida (deixa o barco preso sem empurrar até o rival cruzar)
    const gDerrota = newGame(freiburg, freiburgMapa, 'A1', {
      now: 1000,
      progress: { flags: ['devolvido', 'padaria'], boat: 'devolvido', evidence: [], savedByChallenge: {}, choiceReasons: {} },
    }, rpg)
    gDerrota.state.player = { ...npcPos(gDerrota, 'lena') }
    step(gDerrota, 0.1)
    choose(gDerrota, visibleChoices(gDerrota).find(c => c.effect === 'regata')!)
    expect(gDerrota.state.phase).toBe('regata')
    for (let i = 0; i < 1200 && gDerrota.state.phase === 'regata'; i++) step(gDerrota, 0.1)
    expect(gDerrota.state.flags).toContain('perdeu')
    expect(gDerrota.state.hero.items.schiffle).toBe(1)
    expect(subtituloFim(gDerrota)).toContain('barquinho de madeira')

    // Barco preso na grade (sem pegar durante a fuga, alcança a grade e ainda é resgatável)
    const gGrade = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    gGrade.state.player = { ...npcPos(gGrade, 'lena') }
    step(gGrade, 0.1)
    choose(gGrade, visibleChoices(gGrade).find(c => c.effect === 'ajudar')!)
    for (let i = 0; i < 2000 && gGrade.state.boats.some(b => !b.decoy && b.moving); i++) step(gGrade, 0.1)
    const preso = gGrade.state.boats.find(b => !b.decoy)!
    expect(preso.moving).toBe(false)
    expect(hint(gGrade)).toContain('grade')
    gGrade.state.player = { ...preso.pos }
    expect(grab(gGrade)).toBe(true)
    expect(gGrade.state.flags).toContain('preso')

    // Padaria paga com desconto e saquinho (tuete:ja em A2)
    const gDesc = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    gDesc.state.hero.money = 500
    gDesc.state.npcMemory.hug = { interactions: 1, affinity: 1, priceDelta: -30, tags: [], clues: [], completed: [] }
    gDesc.state.player = { ...freiburgMapa.anchors.hug }
    step(gDesc, 0.1)
    expect(gDesc.state.node).toBe('hug_oi')
    while (gDesc.state.phase === 'dialogo') {
      const cs = visibleChoices(gDesc)
      const tuete = cs.find(c => c.set?.includes('tuete:ja'))
      choose(gDesc, tuete ?? cs.find(c => c.ok && !c.info)!)
    }
    expect(gDesc.state.flags).toContain('padaria')
    expect(gDesc.state.hero.money).toBe(410) // 120 (A2) - 30 = 90 centavos
    expect(gDesc.state.hero.items.brezel).toBe(1)
    expect(gDesc.state.hero.items.tuete).toBe(1)

    // Padaria grátis (cortesia depois de devolver o barquinho)
    const gGratis = newGame(freiburg, freiburgMapa, 'A2', {
      now: 1000,
      progress: { flags: ['devolvido'], boat: 'devolvido', evidence: [], savedByChallenge: {}, choiceReasons: {} },
    }, rpg)
    gGratis.state.hero.money = 500
    gGratis.state.player = { ...freiburgMapa.anchors.hug }
    step(gGratis, 0.1)
    while (gGratis.state.phase === 'dialogo') {
      const cs = visibleChoices(gGratis)
      choose(gGratis, cs.find(c => c.set?.includes('tuete:ja')) ?? cs.find(c => c.ok && !c.info)!)
    }
    expect(gGratis.state.flags).toContain('padaria')
    expect(gGratis.state.hero.money).toBe(500) // cortesia!
    expect(gGratis.state.hero.items.brezel).toBe(1)
    expect(gGratis.state.hero.items.tuete).toBe(1)

    // Lenda do Bächle ao pisar na água
    const gLenda = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    gLenda.state.player = { x: 10, z: freiburgMapa.water[0].z }
    step(gLenda, 0.1)
    expect(gLenda.state.flags).toContain('lenda')
    expect(gLenda.state.hero.collection).toContain('lenda-baechle')
  })

  it('Strasbourg: pacote completo, viagem ida/volta com Freiburg e nova visita preservando Théo', () => {
    const p = pacoteDe(strasbourg, strasbourgMapa)
    expect(p.idioma.lang).toBe('fr')
    expect(p.idioma.nomeIdioma).toBe('francês')
    expect(p.geografia.horizonte?.marco?.nome).toContain('Vosges')
    expect(p.geografia.horizonte?.marco?.torre).toBeUndefined()
    expect(preservarEmNovaVisita(strasbourg).desafios).toContain('strasbourg-theo-bis')

    // Viagem ida/volta Freiburg ↔ Strasbourg
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    g.state.hero.money = 2000
    expect(travel(g.state.hero, world, 'strasbourg').ok).toBe(true)
    expect(g.state.hero.city).toBe('strasbourg')
    expect(travel(g.state.hero, world, 'freiburg').ok).toBe(true)
    expect(g.state.hero.city).toBe('freiburg')

    // Todos os desafios declarados no mundo batem com QUESTS
    expect(QUESTS.flatMap(q => q.desafios).length).toBe(
      Object.values(world.cities).reduce((n, e) => n + (e.content.challenges?.length ?? 0), 0),
    )
    expect(objectivePos(newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 }, rpg))).not.toBeNull()
  })
})
