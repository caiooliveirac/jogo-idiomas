// Cairo (missão #262): robô chega ao fim nos 3 níveis, resposta livre em árabe, placa do Alif Baa,
// transliteração só no A1, norte curricular do Módulo 1 e mapa sem nada de Freiburg. Sem navegador.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { newGame, step, sayFree, matchChoice, visibleChoices } from './game.ts'
import { runBot } from './bot.ts'
import { newHero } from './rpg.ts'
import { destinations } from './world.ts'
import { licoesDe } from './curriculo.ts'
import { LEVELS, type Level } from './types.ts'

const { content: cairo, map: cairoMapa } = world.cities.cairo!

function abrir(level: Level, id: string) {
  const g = newGame(cairo, cairoMapa, level, { hero: newHero('cairo') }, rpg)
  const alvo = cairo.npcs.find(n => n.id === id)?.at ?? cairo.spots!.find(s => s.id === id)!.at
  g.state.player = { ...alvo }
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  return g
}

describe('Cairo: a mesma engine, em árabe egípcio', () => {
  it('Freiburg tem trem para o Cairo', () => expect(destinations(world, 'freiburg').map(d => d.to)).toContain('cairo'))

  for (const level of LEVELS) it(`${level}: o robô (?cidade=cairo&bot=1) chega ao fim, com e sem texto livre`, () => {
    for (const textoLivre of [false, true]) {
      const hero = newHero('cairo'); hero.level = 2
      const s = runBot(newGame(cairo, cairoMapa, level, { hero }, rpg), step, { textoLivre, erros: 1 })
      expect(s.phase, `textoLivre=${textoLivre}`).toBe('fim')
      expect(s.hero.items.shai).toBe(1)
      expect(s.flags).toEqual(expect.arrayContaining(['hasan:mona', 'mona:aish', 'sayyid:oi']))
      if (textoLivre) expect(s.stats.freeText).toBeGreaterThan(0)
    }
  })

  it('matchChoice reconhece produção árabe sem harakat, com harakat e com hamza trocada (ا/أ/إ)', () => {
    const cs = cairo.dialog.A1.hasan_oi.choices
    const certa = cs.find(c => c.ok)!
    for (const dito of ['انا من البرازيل', 'أنا برازيلي', 'أَنَا مِنَ البَرَازِيل', 'إنا برازيلي']) expect(matchChoice(dito, cs), dito).toBe(certa)
    const oi = cairo.dialog.A1.sayyid_oi.choices
    expect(matchChoice('وَعَلَيْكُمُ السَّلَام', oi)?.ok).toBe(true)
    expect(matchChoice('صباح النور', oi)?.ok).toBe(false)
    expect(matchChoice('شاي', cairo.dialog.A1.sayyid_shai.choices)?.de).toBe('شاي، لو سمحت.')
  })

  it('sayFree: produção curta sem hamza ("اسف" por "آسف") é reconhecida pela lista de producoes', () => {
    const g = abrir('A1', 'mona')
    expect(g.state.node).toBe('mona_oi')
    expect(sayFree(g, 'اسف')?.ok).toBe(true)
    expect(g.state.node).toBe('mona_aish')
  })

  it('sayFree em árabe avança a cena do Hasan e conta como fala própria', () => {
    const g = abrir('A1', 'hasan')
    expect(g.state.node).toBe('hasan_oi')
    expect(sayFree(g, 'انا من البرازيل')).toBeTruthy()
    expect(g.state.node).toBe('hasan_mona')
    expect(g.state.flags).toContain('hasan:oi')
    expect(g.state.stats.freeText).toBe(1)
  })

  it('toda produção autoral das respostas certas, sem hamza nem pontuação, leva a uma resposta certa', () => {
    for (const level of LEVELS) for (const [no, n] of Object.entries(cairo.dialog[level]))
      for (const c of n.choices.filter(c => c.ok)) for (const p of c.producoes ?? []) {
        const g = newGame(cairo, cairoMapa, level, { hero: newHero('cairo') }, rpg)
        Object.assign(g.state, { phase: 'dialogo', node: no })
        const dito = p.replace(/[أإآ]/g, 'ا').replace(/[،.!؟]/g, '')
        expect(sayFree(g, dito)?.ok, `${level} ${no}: ${dito}`).toBe(true)
      }
  })

  it('placa do portão: as 6 letras do Alif Baa u02 (ا ب ت ث و ي), lida em voz alta pelo jogador', () => {
    const texto = cairo.dialog.A1.placa_alifbaa.lines.map(l => l.de).join(' ')
    for (const letra of ['ا', 'ب', 'ت', 'ث', 'و', 'ي']) expect(texto, letra).toContain(letra)
    expect(cairo.dialog.A1.placa_alifbaa.curriculo).toEqual(['ar.esc.alif-baa-u02'])
    const g = abrir('A1', 'placa-alifbaa')
    expect(g.state.node).toBe('placa_alifbaa')
    expect(visibleChoices(g).some(c => !c.ok)).toBe(true)
    sayFree(g, 'باب')
    expect(g.state.flags).toContain('placa:alifbaa')
  })

  it('transliteração entre «» na glosa do A1 e nunca no A2/B1', () => {
    for (const level of LEVELS) for (const [no, n] of Object.entries(cairo.dialog[level])) {
      const glosas = [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])].map(l => l.pt)
      for (const pt of glosas) if (level === 'A1') expect(pt, `${no}: ${pt}`).toMatch(/^«[^»]+»/)
      else expect(pt, `${level} ${no}: ${pt}`).not.toMatch(/«/)
    }
  })

  it('norte: o Módulo 1 do Kallimni Bishweesh (01-01 e 01-02) está inteiro nas cenas do Cairo', () => {
    const declarados = new Set(LEVELS.flatMap(l => Object.values(cairo.dialog[l]).flatMap(n => n.curriculo ?? [])))
    for (const id of ['arz.licao.kallimni-bishweesh-01-01', 'arz.licao.kallimni-bishweesh-01-02']) {
      const licao = licoesDe(CURRICULOS.arz).find(l => l.id === id)!
      expect(licao.itens.filter(i => !declarados.has(i)), id).toEqual([])
    }
    expect(declarados).toContain('ar.esc.alif-baa-u02')
  })

  it('conversa livre: toda ficha do Cairo (ʿAmm Sayyid) é um morador do mapa', () => {
    for (const f of Object.values(FICHAS.cairo)) {
      expect(f.cidade).toBe('cairo')
      expect(cairo.npcs.map(n => n.id)).toContain(f.id)
    }
  })

  it('mapa: estilo egípcio, sem Bächle, sem telhado europeu, com mesquita, arco e casas do Cairo', () => {
    expect(cairoMapa.estilo).toBe('egito')
    expect(cairoMapa.water).toEqual([])
    expect(cairoMapa.branchOk).toEqual([])
    for (const b of cairoMapa.boxes) {
      expect(['cairo', 'mesquita', 'arco'], b.name).toContain(b.kind)
      expect(b.roof, b.name).toBeUndefined()
    }
    expect(cairoMapa.stations?.length).toBe(1)
  })
})
