// Pacote de Dublin (missão #674/t3) num WorldDef isolado: o `world` global só recebe Dublin na integração (t5).
// Mapa: usa `dublinMapa` (t2) se já estiver na base; senão, um mapa-fixture aberto com as mesmas posições do pacote.
// Currículo: `curriculoEn` (t1) se já estiver na base, sempre com a ponte `curriculoEnDublin` como extra da cidade.
import { readdirSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dublin, curriculoEnDublin, POSICOES_DUBLIN } from '../content/dublin.ts'
import { itensDublin, PRECOS_DUBLIN } from '../content/dublin-itens.ts'
import { elencoDublin } from '../content/dublin-elenco.ts'
import { DESAFIOS_DUBLIN, QUESTS_DUBLIN } from '../content/dublin-desafios.ts'
import { ITENS_BASE, rpg } from '../content/rpg.ts'
import { QUESTS } from '../content/desafios.ts'
import { world } from '../content/world.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { choose, newGame, npcPos, openDialogNode, step, visibleChoices, type Game } from './game.ts'
import { activeInterior, enterInterior, executeInteriorAction, exitInterior, interiorNpcPosition, nearbyInteriorAction } from './interiores.ts'
import { cityDensityMetrics, type WorldDef } from './world.ts'
import { validarPacoteCidade, pacoteDe } from './pacote-cidade.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { conferirNorte, type CurriculoIdioma } from './curriculo.ts'
import { varrerMundoPrimeiroBotao, temRegressao, formatarRelatorio } from './turista.ts'
import { duplicadas, estreiasCurtas, lerFreq, regua, type Base } from './lexico.ts'
import { revSemPalavra } from './rev.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'
import type { MapData } from './map.ts'
import type { RpgCatalog } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const mapaReal = Object.values(import.meta.glob<{ dublinMapa?: MapData }>('../content/dublin-mapa.ts', { eager: true }))[0]?.dublinMapa
const curriculoT1 = Object.values(import.meta.glob<{ curriculoEn?: CurriculoIdioma }>('../content/curriculo/en.ts', { eager: true }))[0]?.curriculoEn
  ?? (CURRICULOS as Record<string, CurriculoIdioma | undefined>).en

/** Mapa-fixture: aberto (sem prédio no caminho), estação Connolly, rio Liffey e os 8 lugares com função nomeados. */
const FIXTURE: MapData = {
  estilo: 'europa',
  bounds: { minX: -50, maxX: 60, minZ: -50, maxZ: 60 }, ground: '#b9b2a4',
  boxes: [
    { x: 50, z: -44, w: 10, d: 6, floors: 2, color: '#8c6b4f', name: 'Connolly Station' },
    { x: -20, z: -44, w: 12, d: 4, floors: 2, color: '#9a7a5a', name: 'Moore Street Market' },
    { x: -14, z: 0, w: 6, d: 4, floors: 3, color: '#7a3b2e', name: 'The Liffey Lantern' },
    { x: 22, z: 4, w: 10, d: 4, floors: 3, color: '#a39a8a', name: 'Trinity College' },
    { x: -34, z: 18, w: 6, d: 6, floors: 2, color: '#7b5b4b', name: 'George’s Street Arcade' },
    { x: 48, z: 24, w: 8, d: 6, floors: 4, color: '#8a4a3a', name: 'Merrion Square' },
    { x: -24, z: 30, w: 4, d: 6, floors: 3, color: '#9b6b5b', name: 'Grafton Street' },
    { x: -30, z: 50, w: 4, d: 4, floors: 1, color: '#5a7a4a', name: 'St Stephen’s Green' },
  ],
  props: [],
  water: [{ x: 58, z: -16 }, { x: -48, z: -16 }],
  anchors: { start: { x: 44, z: -40 }, lookAt: POSICOES_DUBLIN.ciaran },
  labels: [{ text: 'Connolly Station', at: { x: 50, z: -40 } }, { text: 'Ha’penny Bridge', at: { x: 0, z: -10 } }, { text: 'Temple Bar', at: { x: -10, z: 6 } }],
  stations: [{ id: 'dublin', at: { x: 40, z: -44 }, label: 'Connolly Station' }],
}
const MAPA = mapaReal ?? FIXTURE
const RPG: RpgCatalog = { ...rpg, items: [...rpg.items, ...itensDublin] }
const W: WorldDef = { cities: { ...world.cities, dublin: { content: dublin, map: MAPA, country: 'Irlanda' } }, rails: world.rails }
const SO_DUBLIN: WorldDef = { cities: { dublin: W.cities.dublin }, rails: [] }
const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

const novo = (lv: Level = 'A1'): Game => { const g = newGame(dublin, MAPA, lv, { now: 1000 }, RPG); g.state.hero.money = 3000; return g }
function falar(g: Game, npc: string) {
  g.state.player = { ...npcPos(g, npc) }
  step(g, 0.05)
  if (g.state.phase !== 'dialogo') {
    const int = MAPA.interiors?.find(i => i.npcs.some(x => x.id === npc))
    if (int) {
      enterInterior(g, int.id)
      const inpc = activeInterior(g)!.npcs.find(x => x.id === npc)!
      const p = interiorNpcPosition(inpc, g.state.workClock).pos
      g.state.player = { x: p.x, z: p.z - 0.8 }
      const acao = nearbyInteriorAction(g)
      if (acao) executeInteriorAction(g, acao, { openDialog: r => { openDialogNode(g, r.node, r.speakerId) }, openOrder: () => {}, openInspect: () => {}, exit: () => {} })
    }
  }
  expect(g.state.phase, `abrir ${npc}`).toBe('dialogo')
  expect(g.state.talking).toBe(npc)
}
function escolher(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `escolha "${trecho}" em ${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
}
function sair(g: Game) {
  if (activeInterior(g)) exitInterior(g)
  // ponto neutro fora das rondas (Colin pedala em z = -10.5 entre x = -24 e 38)
  g.state.player = { x: -35, z: -10.5 }
  for (let i = 0; i < 40; i++) step(g, 0.1)
}

describe('Dublin: pacote, catálogo e elenco', () => {
  it('validarPacoteCidade sem erro; pacote declara idioma, ligações e fios', () => {
    expect(validarPacoteCidade('dublin', { content: dublin, map: MAPA }, W, RPG)).toEqual([])
    const p = pacoteDe(dublin, MAPA)
    expect(p.idioma).toMatchObject({ lang: 'en', nomeIdioma: 'inglês', escrita: 'latina', direcao: 'ltr' })
    expect(p.idioma.subtituloInicio).toBeTruthy()
    expect(p.conexoes.ligacoes).toEqual(['freiburg', 'strasbourg'])
    expect(p.quests.fios.length).toBeGreaterThanOrEqual(7)
    expect(Object.keys(p.comercio)).toEqual(['moore-niamh'])
    expect(new Set(p.elenco.rotinas.map(r => r.tipo))).toEqual(new Set(['parado', 'ronda', 'work', 'bicicleta']))
    expect(p.cultura.preservarEmNovaVisita.flags).toContain('mala:')
  })

  it('itens: tabela canônica de preços, ids novos, utilidade e 2+ rotas', () => {
    expect(PRECOS_DUBLIN).toEqual({ 'dublin-tea': 250, 'dublin-irish-stew': 850, 'dublin-soda-bread': 300, 'dublin-stew-veg': 450, 'dublin-postcard': 200, 'dublin-vintage-map': 500, 'dublin-pocket-guide': 400 })
    const base = new Set(ITENS_BASE.map(i => i.id))
    for (const it of itensDublin) {
      expect(base.has(it.id), it.id).toBe(false)
      expect(it.utility?.length, it.id).toBeGreaterThan(20)
      expect(it.routes?.length, it.id).toBeGreaterThanOrEqual(2)
    }
    for (const id of Object.keys(PRECOS_DUBLIN)) expect(itensDublin.some(i => i.id === id), id).toBe(true)
  })

  it('elenco: os 14 moradores com corpo do acervo (glb em disco) e o mesmo modelo do NpcDef', () => {
    expect(Object.keys(elencoDublin).sort()).toEqual(dublin.npcs.map(n => n.id).sort())
    for (const n of dublin.npcs) {
      const papel = elencoDublin[n.id as keyof typeof elencoDublin]
      expect(papel.modelo, n.id).toBe(n.modelo)
      expect(existsSync(join('public/modelos', `${papel.modelo}.glb`)), papel.modelo).toBe(true)
      for (const c of papel.clipes) expect(existsSync(join('public/modelos', `${c}.glb`)), c).toBe(true)
      expect(papel.altura).toBeGreaterThan(1.5)
      expect(papel.altura).toBeLessThan(1.9)
    }
  })

  it('desafios: ≥ 6, nunca bloqueiam, sem escuta sem mp3, oportunidades e evidência separada', () => {
    expect(DESAFIOS_DUBLIN.length).toBeGreaterThanOrEqual(6)
    expect(QUESTS_DUBLIN.length).toBe(7)
    for (const q of QUESTS_DUBLIN) { expect(q.bloqueadaPorNivel).toBe(false); expect(q.desafios.length).toBeGreaterThan(0) }
    for (const d of DESAFIOS_DUBLIN) {
      expect(d.modalidade, d.id).not.toBe('escuta-identificar')
      expect(Object.keys(d.porNivel).sort()).toEqual(['A1', 'A2', 'B1'])
      expect(Object.values(d.oportunidades ?? {}).reduce((a, b) => a + (b ?? 0), 0)).toBeGreaterThan(0)
      expect(d.evidencia.exposicao, d.id).toBeTruthy()
    }
  })
})

describe('Dublin: validador, densidade e currículo', () => {
  it('validateWorldContent ok, sem erro, com Dublin junto das cidades reais', () => {
    const res = validateWorldContent(W, [...QUESTS, ...QUESTS_DUBLIN], RPG, { availableAudioFiles: mp3() })
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)
    const c = res.cities.find(x => x.cityId === 'dublin')!
    expect(c.npcsUteis).toBe(14)
  })

  it('densidade: 14 moradores úteis (faixa 12–16) e ≥ 7 opções simultâneas desde a chegada', () => {
    const d = cityDensityMetrics(SO_DUBLIN).dublin
    expect(d.npcsUteis).toBe(14)
    expect(d.npcsUteis).toBeGreaterThanOrEqual(12)
    expect(d.npcsUteis).toBeLessThanOrEqual(16)
    expect(d.opcoesSimultaneas).toBeGreaterThanOrEqual(7)
  })

  it('norte pedagógico: toda cena declara currículo en válido e usa a forma', () => {
    const principal = curriculoT1 ?? { ...curriculoEnDublin, cidade: 'en', itens: [] }
    expect(conferirNorte(dublin, principal, [curriculoEnDublin])).toEqual([])
  })

  it('mesmos nós em A1, A2 e B1; toda escolha errada tem resposta amigável', () => {
    const nos = (lv: Level) => Object.keys(dublin.dialog[lv]).sort()
    expect(nos('A2')).toEqual(nos('A1'))
    expect(nos('B1')).toEqual(nos('A1'))
    for (const lv of LEVELS) for (const [id, no] of Object.entries(dublin.dialog[lv])) {
      for (const c of no.choices.filter(x => !x.ok)) expect(c.reply?.length, `${lv}/${id}: ${c.de}`).toBeGreaterThan(0)
      expect(no.choices.some(x => x.ok && !x.skill), `${lv}/${id}: saída sem skill`).toBe(true)
    }
    expect(dublin.tuning.A1.gloss).toBe('sempre')
  })
})

describe('Dublin: as duas rotas da mala esquecida', () => {
  it('rota A: etiqueta → pista (Siobhán) → devolve ao Eoin; Ciarán e Maeve lembram', () => {
    const g = novo('A1')
    falar(g, 'ciaran'); escolher(g, 'Can I help?'); escolher(g, 'I can find the owner.')
    expect(g.state.flags).toEqual(expect.arrayContaining(['mala:aberta', 'mala:investigar', 'mala:decidiu']))
    expect(g.state.hero.items['dublin-luggage-tag']).toBe(1)
    sair(g)
    falar(g, 'siobhan'); expect(g.state.node).toBe('siobhan_mala'); escolher(g, 'Eoin! Thank you!')
    expect(g.state.flags).toContain('pista:mala-dono')
    sair(g)
    falar(g, 'eoin'); expect(g.state.node).toBe('eoin_devolver')
    escolher(g, 'A red bag'); expect(g.state.node).toBe('eoin_devolver')
    escolher(g, 'A green bag, from Belfast')
    expect(g.state.flags).toEqual(expect.arrayContaining(['mala:devolvida', 'mala:resolvida']))
    expect(g.state.flags).not.toContain('mala:achados')
    expect(g.state.hero.items['dublin-eoin-thanks-note']).toBe(1)
    expect(g.state.hero.itemProvenance?.['dublin-eoin-thanks-note']?.[0]?.npc).toBe('Eoin')
    expect(g.state.npcMemory.eoin.tags).toContain('devolveu-em-maos')
    expect(g.state.npcMemory.eoin.affinity).toBeGreaterThanOrEqual(3)
    sair(g)
    falar(g, 'ciaran'); expect(g.state.node).toBe('ciaran_eco'); escolher(g, 'Thanks, Ciarán!')
    sair(g)
    falar(g, 'maeve'); expect(g.state.node).toBe('maeve_trinity') // a 1ª conversa da Maeve vem antes do eco
    sair(g)
  })

  it('rota B: Lost & Found com o Ciarán → protocolo; o Eoin agradece depois ao retirar', () => {
    const g = novo('A2')
    falar(g, 'ciaran'); escolher(g, 'Can I help you'); escolher(g, 'Lost and Found'); escolher(g, 'The train was at 10:15'); escolher(g, 'My name is')
    expect(g.state.flags).toEqual(expect.arrayContaining(['mala:achados', 'mala:decidiu', 'mala:resolvida']))
    expect(g.state.flags).not.toContain('mala:investigar')
    expect(g.state.hero.items['dublin-lost-found-receipt']).toBe(1)
    expect(g.state.npcMemory.ciaran.tags).toContain('registrou-mala')
    expect(g.state.npcMemory.ciaran.affinity).toBeGreaterThanOrEqual(2)
    expect(g.state.completedStorylets).toContain('ciaran-mala')
    sair(g)
    falar(g, 'eoin'); expect(g.state.node).toBe('eoin_retirou'); escolher(g, 'You’re welcome')
    expect(g.state.npcMemory.eoin.tags).toContain('achados')
    expect(g.state.hero.items['dublin-eoin-thanks-note'] ?? 0).toBe(0)
    // a rota A fica fechada: nenhuma pista reabre a devolução em mãos
    sair(g)
    falar(g, 'siobhan'); expect(g.state.node).toBe('siobhan_ponte')
  })

  it('Moore Street: 1ª venda a preço de referência, desconto lembrado na volta', () => {
    const g = novo('A1')
    falar(g, 'aoife'); escolher(g, 'Yes! Bread and veg')
    expect(g.state.hero.money).toBe(4000)
    sair(g)
    falar(g, 'niamh'); escolher(g, 'One soda bread')
    expect(g.state.hero.money).toBe(3700)
    expect(g.state.hero.items['dublin-soda-bread']).toBe(1)
    sair(g)
    falar(g, 'padraig'); escolher(g, 'One bag, please')
    expect(g.state.hero.money).toBe(3250)
    expect(g.state.npcMemory.padraig.priceDelta).toBe(-50)
    sair(g)
    falar(g, 'aoife'); expect(g.state.node).toBe('aoife_jantar'); escolher(g, 'Here is the bread')
    expect(g.state.flags).toEqual(expect.arrayContaining(['jantar:aoife', 'jantar:feito']))
    expect(g.state.hero.items['dublin-stew-home']).toBe(1)
  })
})

describe('Dublin: turista do primeiro botão e régua', () => {
  it('turista A1/A2/B1 sem regressão em Dublin', () => {
    const r = varrerMundoPrimeiroBotao(SO_DUBLIN, LEVELS, { rpg: RPG })
    expect(r.length).toBeGreaterThan(0)
    expect(temRegressao(r), formatarRelatorio(r)).toBe(false)
  })

  it('régua léxica sem achado bloqueante; sem duplicada, rev órfão nem estreia curta', () => {
    const base = lerRegua() as Base
    const freqArq = new URL('../../scripts/dados/freq-en.txt', import.meta.url)
    const freq = existsSync(freqArq) ? lerFreq(readFileSync(freqArq, 'utf8')) : undefined
    const b: Base = { ...base, palavrasAntigas: { ...(base.palavrasAntigas ?? {}), dublin: [] },
      semFrequencia: { ...(base.semFrequencia ?? {}), ...(freq ? {} : { en: 'lista de frequência do inglês chega com o currículo en (t1); até lá só a raridade fica suspensa' }) },
      nomes: { ...base.nomes, en: [...(base.nomes.en ?? []), 'Dublin', 'Connolly', 'Belfast', 'Liffey', 'Eoin', 'Duffy', 'Ciarán', 'Siobhán', 'Aoife', 'Maeve', 'Niamh', 'Pádraig', 'Declan', 'Aisling', 'Orla', 'Séamus', 'Fiona', 'Rónán', 'Colin', 'Biscuit', 'Byrne', 'Collins', 'Kells', 'Trinity', 'Merrion', 'Grafton', 'Moore', 'Henry', 'Galway', 'Cork', 'GPO', 'DART', 'Freiburg', 'Strasbourg', 'Temple', 'Ha’penny'] } }
    expect(regua([dublin], freq ? { en: freq } : {}, b, false)).toEqual([])
    expect(duplicadas(dublin)).toEqual([])
    expect(revSemPalavra(dublin)).toEqual([])
    expect(estreiasCurtas([dublin], b)).toEqual([])
  })
})
