import { describe, expect, it } from 'vitest'
import { licao13 } from '../content/kyoto-licoes/licao-13.ts'
import { licao14 } from '../content/kyoto-licoes/licao-14.ts'
import { curriculoJa } from '../content/curriculo/ja.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, licoesDe, servidoPor, trechosDaCidade } from './curriculo.ts'
import { choose, newGame, openDialogNode, sayFree, step, visibleChoices, walkTo } from './game.ts'
import { distToPath, isBlocked } from './map.ts'
import { newHero } from './rpg.ts'
import { LEVELS } from './types.ts'

const { content, map } = world.cities.kyoto
const licoes = [licao13, licao14]

describe('Kyoto · Irodori Starter 13 e 14', () => {
  for (const [i, licao] of licoes.entries()) {
    const total = i === 0 ? 12 : 8
    it(`${licao.licao}: ${total} objetivos declarados e cobertos nos módulos`, () => {
      const objetivos = licoesDe(curriculoJa).find(l => l.id === licao.licao)!.itens
      expect(objetivos).toHaveLength(total)
      const recorte = { ...content, dialog: licao.dialog, npcs: licao.npcs!, lexicon: [], helpers: { repeat: '', slow: '' } }
      expect(conferirNorte(recorte, curriculoJa)).toEqual([])
      const servido = servidoPor(recorte)
      const cob = cobertura(curriculoJa, trechosDaCidade(recorte))
      for (const id of objetivos) {
        expect(servido.get(id)?.some(s => s.includes('/morador:')), id).toBe(true)
        expect(servido.get(id)?.some(s => !s.includes('/morador:')), id).toBe(true)
        const item = cob.find(c => c.item === id)!
        expect(item.onde.length, id).toBeGreaterThan(0)
        expect(item.jogadorDiz, id).toBe(true)
      }
      for (const nivel of LEVELS) {
        const dialog = licao.dialog[nivel]
        expect(Object.keys(dialog)).toEqual(Object.keys(licao.dialog.A1))
        expect(new Set(Object.values(dialog).flatMap(n => n.curriculo!))).toEqual(new Set(objetivos))
        for (const [id, node] of Object.entries(dialog)) {
          expect(content.dialog[nivel][id]).toBe(node)
          for (const line of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) {
            expect(line.pt.includes('«') && line.pt.includes('»'), id).toBe(nivel === 'A1')
          }
          for (const c of node.choices.filter(c => !c.ok)) expect(c.reply?.length, id).toBeGreaterThan(0)
        }
      }
    })

    for (const nivel of LEVELS) it(`${licao.licao} ${nivel}: caminhar, errar, recuperar e produzir até fechar`, () => {
      const g = newGame(content, map, nivel, { hero: newHero('kyoto') }, rpg)
      const npc = licao.npcs![0]
      walkTo(g, npc.at)
      for (let t = 0; t < 1800 && g.state.phase === 'explorar'; t++) step(g, 1 / 30)
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe(npc.node)
      const visitados = new Set<string>()
      while (g.state.phase === 'dialogo') {
        const id = g.state.node!
        expect(visitados.has(id), id).toBe(false)
        visitados.add(id)
        const escolhas = visibleChoices(g)
        const erro = escolhas.find(c => !c.ok)!
        const certo = escolhas.find(c => c.ok && !c.info)!
        choose(g, erro)
        expect(g.state.node).toBe(id)
        expect(g.state.nodeMistakes).toBe(1)
        expect(sayFree(g, certo.producoes![0])).toBe(certo)
      }
      expect(visitados).toEqual(new Set(Object.keys(licao.dialog[nivel])))
      expect(g.state.phase).toBe('explorar')
      expect(g.state.evidence.filter(e => e.ok && e.producaoPropria && e.skill === 'escrita')).toHaveLength(visitados.size)
    })
  }

  it('a oficina e a prática de trem são lembradas sem exigir ordem de jogo', () => {
    const g = newGame(content, map, 'A1', { hero: newHero('kyoto'), now: 0 }, rpg)
    const naoko = licao14.npcs![0]
    const sota = licao13.npcs![0]
    expect(openDialogNode(g, naoko.node!, naoko.id)).toBe(true)
    expect(g.state.shown.some(l => l.if === 'kyoto:l13-praticada')).toBe(false)
    while (g.state.phase === 'dialogo') choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.phase).toBe('explorar')

    g.state.flags.push('haruto:kyoto')
    expect(openDialogNode(g, sota.node!, sota.id)).toBe(true)
    expect(g.state.shown.some(l => l.if === 'haruto:kyoto')).toBe(true)
    for (const _ of Object.keys(licao13.dialog.A1)) choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.flags).toContain('kyoto:l13-praticada')
    expect(openDialogNode(g, naoko.node!, naoko.id)).toBe(true)
    expect(g.state.shown.some(l => l.if === 'kyoto:l13-praticada')).toBe(true)
  })

  it('novos moradores estão fora de obstáculos e a mais de 4 m do percurso original', () => {
    const haruto = content.npcs.find(n => n.id === 'haruto')!
    const tanaka = content.npcs.find(n => n.id === 'tanaka')!
    for (const npc of licoes.flatMap(l => l.npcs!)) {
      expect(isBlocked(map, npc.at), npc.id).toBe(false)
      expect(distToPath(npc.at, [map.anchors.start, haruto.at, tanaka.at]), npc.id).toBeGreaterThan(4)
    }
  })

  it('pratica todos os kanji e placas solicitados em todos os níveis', () => {
    for (const nivel of LEVELS) {
      const textos = licoes.flatMap(l => Object.values(l.dialog[nivel]).flatMap(n => n.lines.map(l => l.de))).join('|')
      for (const forma of ['出口', '改札', '乗り換え', '東', '西', '南', '北', '会社', '来ます', '行きます', '乗ります',
        '大きい', '小さい', '高い', '低い', '前', '後ろ', '横', '営業中', '準備中', '定休日']) expect(textos).toContain(forma)
    }
  })
})
