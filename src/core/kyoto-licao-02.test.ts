import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { cobertura, servidoPor, trechosDaCidade } from './curriculo.ts'
import { choose, newGame, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { LEVELS, type Level } from './types.ts'

const NOS = ['sakura_oi', 'sakura_lingua', 'sakura_kana'] as const
const ITENS = [
  'ja.can.pedir-para-repetir',
  'ja.can.dizer-que-linguas-fala',
  'ja.can.perguntar-como-se-diz',
  'ja.esc.katakana',
] as const

function abrir(level: Level) {
  const { content, map } = world.cities.kyoto
  const g = newGame(content, map, level, {}, rpg)
  const sakura = content.npcs.find(n => n.id === 'sakura')!
  walkTo(g, sakura.at)
  for (let i = 0; i < 4000 && g.state.phase === 'explorar'; i++) step(g, 1 / 30)
  return { g, sakura }
}

function errar(g: Game) {
  const escolha = visibleChoices(g).find(c => !c.ok)
  expect(escolha, g.state.node ?? '').toBeTruthy()
  choose(g, escolha!)
  expect(g.state.phase).toBe('dialogo')
  expect(g.state.shown.some(l => l.de.trim() && l.pt.trim())).toBe(true)
  return g.state.shown.map(l => l.de).join('')
}

describe('Kyoto: lição 2 da Sakura', () => {
  for (const level of LEVELS) {
    it(`${level}: erra, fala com as próprias palavras e volta a explorar sem encerrar a cidade`, () => {
      const { g, sakura } = abrir(level)
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('sakura_oi')
      expect(g.state.talking).toBe('sakura')

      expect(errar(g)).toMatch(/おねがいします/)
      expect(g.state.node).toBe('sakura_oi')
      expect(sayFree(g, 'すみません、わかりません')?.next).toBe('sakura_lingua')
      expect(g.state.node).toBe('sakura_lingua')

      expect(errar(g)).toMatch(/すこしできます/)
      expect(sayFree(g, 'ポルトガル語も、すこしできます')?.next).toBe('sakura_kana')
      expect(g.state.node).toBe('sakura_kana')

      expect(errar(g)).toMatch(/コーヒー/)
      const placa = visibleChoices(g).find(c => c.info)
      expect(placa?.de).toContain('アイウエオ')
      choose(g, placa!)
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('sakura_kana')
      expect(g.state.shown.some(l => l.de.includes('コーヒー'))).toBe(true)

      const fim = sayFree(g, 'ブラジルは、日本語で何と言いますか')
      expect(fim?.effect).toBe('fechar')
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain(sakura.done)
      expect(g.state.bubble?.line.de).toMatch(/コーヒー/)
    })
  }

  it('A1 traz romaji nas falas e nas reformulações; A2 e B1 não', () => {
    const dialog = world.cities.kyoto.content.dialog
    const pts = (level: Level) => NOS.flatMap(id => {
      const no = dialog[level][id]
      return [...no.lines.map(l => l.pt), ...no.choices.flatMap(c => (c.reply ?? []).map(l => l.pt))]
    })
    expect(pts('A1').length).toBeGreaterThan(0)
    expect(pts('A1').every(p => p.includes('«') && p.includes('»'))).toBe(true)
    expect(pts('A2').every(p => !p.includes('«'))).toBe(true)
    expect(pts('B1').every(p => !p.includes('«'))).toBe(true)
  })

  it('os quatro itens da lição 2 são ouve e diz e estão declarados nas cenas da Sakura', () => {
    const kyoto = world.cities.kyoto.content
    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(kyoto))
    const serve = servidoPor(kyoto)
    const cena: Record<(typeof ITENS)[number], string> = {
      'ja.can.pedir-para-repetir': 'kyoto/sakura_oi',
      'ja.can.dizer-que-linguas-fala': 'kyoto/sakura_lingua',
      'ja.can.perguntar-como-se-diz': 'kyoto/sakura_kana',
      'ja.esc.katakana': 'kyoto/sakura_kana',
    }
    for (const id of ITENS) {
      const item = cob.find(c => c.item === id)
      expect(item?.jogadorDiz, id).toBe(true)
      expect(serve.get(id), id).toContain(cena[id])
      expect(serve.get(id), id).toContain('kyoto/morador:sakura')
    }
  })
})
