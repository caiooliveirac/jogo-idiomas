// Cairo (#309): RTL real com o conteúdo do Cairo (não com dublês): diálogo da ahwa, balão, resposta livre,
// placas/rótulos do mapa da Shari' al-Muizz e cartão de inspeção da ahwa. Glosa/romanização ficam LTR isoladas;
// Freiburg e Kyoto continuam sem `dir`. Sem navegador.
import { ic } from './icones.ts'
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
import { newGame, step } from '../core/game.ts'
import { newHero } from '../core/rpg.ts'
import type { InteriorInteraction } from '../core/interiores.ts'
import type { Level } from '../core/types.ts'
import { renderBubbleHtml, renderDialogHtml, atualizarRotulo, type RotuloEl } from './hud.ts'
import { renderInteriorBannerHtml, renderInteriorInspectHtml } from './interior.ts'
import { speechLang, langDisplayName, rotuloDir } from './direcao-texto.ts'

const { content: cairo, map: cairoMapa } = world.cities.cairo!
const RTL = 'lang="arz" dir="rtl"'

function falarCom(cityId: string, npcId: string, level: Level = 'A1') {
  const { content, map } = world.cities[cityId]!
  const g = newGame(content, map, level, { hero: newHero(cityId) }, rpg)
  g.state.player = { ...content.npcs.find(n => n.id === npcId)!.at }
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  return g
}

const fakeRotulo = (): RotuloEl & { attrs: Record<string, string> } => {
  const attrs: Record<string, string> = {}
  return {
    className: '', dataset: {}, attrs, textContent: null,
    setAttribute(n: string, v: string) { attrs[n] = v },
    removeAttribute(n: string) { delete attrs[n] },
  }
}

describe('Cairo: RTL no diálogo da ahwa', () => {
  it('speechLang do Cairo é ar-EG e o idioma se chama árabe egípcio', () => {
    expect(cairo.lang).toBe('arz')
    expect(speechLang(cairo.lang)).toBe('ar-EG')
    expect(langDisplayName(cairo.lang)).toBe('árabe egípcio')
  })

  it('A1: falas, escolhas, apoio, despedida e campo livre em RTL; glosa com romanização fica fora do trecho RTL', () => {
    const g = falarCom('cairo', 'sayyid', 'A1')
    expect(g.state.node).toBe('sayyid_ahwa')
    const html = renderDialogHtml(g)
    for (const l of g.state.shown) expect(html).toContain(`<span class="de" ${RTL}>`)
    expect(html).toMatch(new RegExp(`<span class="de" ${RTL}>[^<]*(<[^>]+>[^<]*)*السلام`))
    // glosa A1: «romanização» sentido, numa span .pt separada (LTR pelo CSS), nunca dentro do span RTL
    expect(html).toContain('<span class="pt">«Issalāmu ʿalēku! Ahlan ya bāša!» A paz esteja com vocês! Olá, chefe!</span>')
    expect(html).not.toMatch(/dir="rtl"[^>]*>[^<]*«/)
    // escolhas: árabe RTL, português em <small> fora do span
    expect(html).toContain(`<span ${RTL}>وعليكم السلام! الحمد لله.</span><small>E sobre vocês a paz! Tudo bem, graças a Deus.</small>`)
    // apoio e despedida
    expect(html).toContain(`data-h="repeat">${ic('repetir')} <span ${RTL}>${cairo.helpers.repeat}</span>`)
    expect(html).toContain(`data-h="slow">${ic('devagar')} <span ${RTL}>${cairo.helpers.slow}</span>`)
    expect(html).toContain(`<span ${RTL}>${cairo.helpers.bye}</span><small>sair da conversa</small>`)
    // campo de resposta livre: o cursor anda da direita para a esquerda
    expect(html).toMatch(new RegExp(`<input name="t"[^>]*${RTL}>`))
  })

  it('A2/B1: mesmo RTL, glosa sem romanização (escondida até tocar no A2/B1)', () => {
    for (const level of ['A2', 'B1'] as const) {
      const g = falarCom('cairo', 'hasan', level)
      expect(g.state.node).toBe('hasan_minen')
      const html = renderDialogHtml(g)
      expect(html).toContain(`<span class="de" ${RTL}>`)
      expect(html).not.toContain('«')
      expect(html).toContain('<span class="pt" hidden>')
    }
  })

  it('balão do mundo: fala árabe RTL e glosa LTR em <small>', () => {
    const line = cairo.dialog.A1.hasan_minen.lines[0]
    const b = renderBubbleHtml(line, cairo, 'sempre')
    expect(b).toContain(`<b>Ḥasan</b> <span ${RTL}>`)
    expect(b).toContain(`<small>${line.pt}</small>`)
    expect(b.indexOf('<small>')).toBeGreaterThan(b.indexOf('</span>'))
  })

  it('Freiburg e Kyoto continuam LTR (sem dir) no diálogo e no balão', () => {
    for (const [city, npc] of [['freiburg', 'hug'], ['kyoto', 'haruto']] as const) {
      const g = falarCom(city, npc)
      expect(g.state.phase, city).toBe('dialogo')
      expect(renderDialogHtml(g), city).not.toContain('dir="rtl"')
      expect(renderBubbleHtml(g.state.shown[0], g.city, 'sempre'), city).not.toContain('dir="rtl"')
    }
  })
})

describe("Cairo: RTL nas placas e rótulos da Shari' al-Muizz", () => {
  it('todo rótulo do mapa e a estação, que começam em árabe, ganham dir="rtl" + lang="arz"', () => {
    const textos = [...cairoMapa.labels.map(l => l.text), `🚉 ${cairoMapa.stations![0].label}`]
    for (const t of textos) {
      const el = fakeRotulo()
      atualizarRotulo(el, t, 'rotulo', cairo.lang)
      expect(el.attrs, t).toEqual({ dir: 'rtl', lang: 'arz' })
      expect(rotuloDir(t, cairo.lang).dir, t).toBe('rtl')
    }
  })

  it('nomes de morador em latim (Ḥasan, ʿAmm Sayyid) ficam LTR no Cairo', () => {
    for (const nome of Object.values(cairo.speakers)) {
      const el = fakeRotulo()
      atualizarRotulo(el, nome!, 'rotulo npc', cairo.lang)
      expect(el.attrs, nome).toEqual({})
    }
  })

  it('rótulos de Freiburg e Kyoto não ganham dir', () => {
    for (const id of ['freiburg', 'kyoto']) {
      const { content, map } = world.cities[id]!
      for (const l of map.labels) {
        const el = fakeRotulo()
        atualizarRotulo(el, l.text, 'rotulo', content.lang)
        expect(el.attrs, l.text).toEqual({})
      }
    }
  })
})

describe('Cairo: RTL no cartão de inspeção da ahwa', () => {
  const payload = (id: string) => (ahwaSayyidInterior.fixtures.find(f => f.id === id)!.interaction as Extract<InteriorInteraction, { kind: 'inspect' }>).payload

  it('cardápio: texto, título e kicker em RTL; tradução/romanização LTR isolada', () => {
    const html = renderInteriorInspectHtml({ inspect: payload('ahwa-cardapio'), lang: cairo.lang, gloss: 'sempre', lexicon: cairo.lexicon, interiorName: ahwaSayyidInterior.name })
    expect(html).toContain(`<p class="de" ${RTL}>`)
    // regressão #335: o título árabe e o kicker (nome da ahwa) também são texto-alvo e ganham dir
    expect(html).toContain(`<h2 ${RTL}>المشروبات</h2>`)
    expect(html).toContain(`<p class="interior-kicker" ${RTL}>`)
    expect(html.match(/dir="rtl"/g)).toHaveLength(3)
    expect(html).toContain('<p class="interior-pt">«šāy · ʾahwa · yansūn · karkadē» chá · café · anis · hibisco</p>')
    expect(html).not.toMatch(/class="interior-pt"[^>]*dir=/)
    expect(html).toMatch(/شاي/)
    expect(html).toMatch(/قهوة/)
  })

  it('título em latim (fallback do Sayyid) e cartão de Freiburg ficam sem dir', () => {
    const sayyid = ahwaSayyidInterior.npcs[0].interaction as Extract<InteriorInteraction, { kind: 'dialog' }>
    const html = renderInteriorInspectHtml({ inspect: sayyid.fallbackInspect!, lang: cairo.lang, gloss: 'sempre', lexicon: cairo.lexicon })
    expect(html).toContain('<h2>ʿAmm Sayyid</h2>')
    expect(html).not.toMatch(/<h2[^>]*dir=/)
    expect(html).toContain(`<p class="de" ${RTL}>`) // o texto de fala continua RTL; só o título latino fica sem dir
    const { content, map } = world.cities.freiburg!
    const def = map.interiors![0]
    const f = def.fixtures.find(x => x.interaction?.kind === 'inspect')!
    const htmlF = renderInteriorInspectHtml({ inspect: (f.interaction as Extract<InteriorInteraction, { kind: 'inspect' }>).payload, lang: content.lang, gloss: 'sempre', lexicon: content.lexicon, interiorName: def.name })
    expect(htmlF).not.toContain('dir="rtl"')
  })

  it('banner do interior: nome árabe da ahwa em RTL; padaria de Freiburg sem dir', () => {
    const b = renderInteriorBannerHtml(ahwaSayyidInterior, cairo.lang)
    expect(b).toContain(`<span class="interior-badge-nome" ${RTL}>`)
    expect(b).toContain('data-interior-action="exit"')
    const { map } = world.cities.freiburg!
    expect(renderInteriorBannerHtml(map.interiors![0], 'de')).not.toContain('dir="rtl"')
  })

  it('A2/B1: a tradução fica escondida atrás do botão "Ver tradução do texto em árabe egípcio"', () => {
    const html = renderInteriorInspectHtml({ inspect: payload('ahwa-balcao'), lang: cairo.lang, gloss: 'ajuda', lexicon: cairo.lexicon })
    expect(html).toContain(`<p class="de" ${RTL}>`)
    expect(html).toContain('aria-label="Ver tradução do texto em árabe egípcio"')
    expect(html).toContain('<p class="interior-pt" hidden>')
  })
})

describe('Cairo: placeholder em português no campo de resposta RTL', () => {
  it('regressão #335: HUD e conversa livre isolam o placeholder LTR (a reticência não pula para o outro lado)', () => {
    const hudCss = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
    const clCss = readFileSync(new URL('./conversa-livre.css', import.meta.url), 'utf8')
    expect(hudCss).toMatch(/\.livre input\[dir="rtl"\]::placeholder\s*\{[^}]*direction:\s*ltr/)
    expect(clCss).toMatch(/\.cl-form input\[dir="rtl"\]::placeholder\s*\{[^}]*direction:\s*ltr/)
  })
})
