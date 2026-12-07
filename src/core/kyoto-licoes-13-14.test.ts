import { describe, expect, it } from 'vitest'
import { licao13 } from '../content/kyoto-licoes/licao-13.ts'
import { licao14 } from '../content/kyoto-licoes/licao-14.ts'
import { curriculoJa } from '../content/curriculo/ja.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, contemFragmento, fragmentosDoItem, licoesDe, servidoPor, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, newGame, openDialogNode, sayFree, step, visibleChoices, walkTo } from './game.ts'
import { dist, distToPath, isBlocked } from './map.ts'
import { chayaInterior } from '../content/interiores.ts'
import { newHero } from './rpg.ts'
import { LEVELS, type Choice, type Level } from './types.ts'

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
        const declarados = new Set(Object.values(dialog).flatMap(n => n.curriculo!))
        expect(new Set([...declarados].filter(id => !id.startsWith('ja.lex.')))).toEqual(new Set(objetivos))
        // Vocabulário novo da lição (lexicon) também diz em que cena se pratica: a trilha não fica sem "onde praticar".
        for (const lex of licao.lexicon!) expect(declarados.has(`ja.lex.${lex.de}`), lex.de).toBe(true)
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
      // O largo tem 16+ moradores (#485): contornar os que não são o alvo, como em kyoto-licoes-17-18.test.ts.
      walkTo(g, npc.at, v => content.npcs.some(n => dist(n.at, npc.at) > 4 && capituloAtual(g.state, n) && dist(n.at, g.state.player) > 3 && dist(n.at, v) < 3))
      for (let t = 0; t < 4000 && g.state.phase === 'explorar'; t++) step(g, 1 / 30)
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

  it('novos moradores estão fora de obstáculos, a mais de 4 m do percurso original e de todos os demais moradores', () => {
    const haruto = content.npcs.find(n => n.id === 'haruto')!
    const tanaka = content.npcs.find(n => n.id === 'tanaka')!
    for (const npc of licoes.flatMap(l => l.npcs!)) {
      expect(isBlocked(map, npc.at), npc.id).toBe(false)
      expect(distToPath(npc.at, [map.anchors.start, haruto.at, tanaka.at]), npc.id).toBeGreaterThan(4)
      // #485: com o elenco das lições 02–18 na main, ninguém pode ficar dentro do TALK_RADIUS de outro morador
      // (exploreStep abre o primeiro que estiver perto): folga > 4 m contra todos, o ponto de partida e o portal da casa de chá.
      for (const outro of content.npcs.filter(n => n.id !== npc.id)) {
        expect(dist(npc.at, outro.at), `${npc.id} × ${outro.id}`).toBeGreaterThan(4)
      }
      expect(dist(npc.at, map.anchors.start), `${npc.id} × start`).toBeGreaterThan(4)
      expect(dist(npc.at, chayaInterior.portal.at), `${npc.id} × portal da chaya`).toBeGreaterThan(4)
    }
  })

  it('pratica todos os kanji e placas solicitados em todos os níveis', () => {
    for (const nivel of LEVELS) {
      const textos = licoes.flatMap(l => Object.values(l.dialog[nivel]).flatMap(n => n.lines.map(l => l.de))).join('|')
      for (const forma of ['出口', '改札', '乗り換え', '東', '西', '南', '北', '会社', '来ます', '行きます', '乗ります',
        '大きい', '小さい', '高い', '低い', '前', '後ろ', '横', '営業中', '準備中', '定休日']) expect(textos).toContain(forma)
    }
  })

  // Revisão #274 (t2): provas de regressão dos achados.
  const nos = (nivel: Level) => licoes.flatMap(l => Object.entries(l.dialog[nivel]).map(([id, node]) => ({ id, node, npc: l.npcs![0] })))
  const abrir = (nivel: Level, id: string, npc: string) => {
    const g = newGame(content, map, nivel, { hero: newHero('kyoto'), now: 0 }, rpg)
    g.state.flags.push('haruto:kyoto', 'kyoto:l13-praticada')
    expect(openDialogNode(g, id, npc)).toBe(true)
    return g
  }
  const certas = (cs: Choice[]) => cs.filter(c => c.ok && !c.info)

  it('toda forma certa digitada (variante, opção ou forma da reformulação) cai na escolha certa, nunca no distrator de partícula', () => {
    for (const nivel of LEVELS) for (const { id, node, npc } of nos(nivel)) {
      const ok = certas(node.choices)[0]
      for (const texto of [ok.de, ...ok.producoes!]) {
        const g = abrir(nivel, id, npc.id)
        expect(sayFree(g, texto)?.ok, `${nivel} ${id}: "${texto}"`).toBe(true)
      }
      // O jogador que repete a forma certa da reformulação (「…」 ou "…、ですね") não pode cair no distrator.
      for (const erro of node.choices.filter(c => !c.ok)) for (const linha of erro.reply!) {
        const forma = linha.de.match(/^「(.+)」$/)?.[1] ?? linha.de.match(/^(.+)、ですね。$/)?.[1]
        if (!forma) continue
        const g = abrir(nivel, id, npc.id)
        expect(sayFree(g, forma)?.ok, `${nivel} ${id}: "${forma}"`).not.toBe(false)
      }
    }
  })

  it('cada resposta certa aceita escrita só em kana (sem kanji) e ao menos uma fala própria que não está na tela', () => {
    for (const nivel of LEVELS) for (const { id, node, npc } of nos(nivel)) {
      const ok = certas(node.choices)[0]
      expect(ok.producoes!.some(p => !/\p{Script=Han}/u.test(p)), `${id}: variante em kana`).toBe(true)
      const g = abrir(nivel, id, npc.id)
      expect(sayFree(g, ok.producoes![0])).toBe(ok)
      expect(g.state.evidence.at(-1)?.producaoPropria, `${nivel} ${id}`).toBe(true)
    }
  })

  it('todo erro reformula a forma certa do item na fala do morador, sem confirmar o erro com "はい"', () => {
    const porId = new Map(curriculoJa.itens.map(i => [i.id, i]))
    for (const nivel of LEVELS) for (const { id, node } of nos(nivel)) {
      const frags = node.curriculo!.filter(i => !i.startsWith('ja.esc.')).flatMap(i => fragmentosDoItem(porId.get(i)!))
      for (const erro of node.choices.filter(c => !c.ok)) {
        const reply = erro.reply!.map(l => l.de).join('|')
        // Mesma regra de curriculo.ts (contemFragmento): fragmento latino casa como palavra inteira, o resto compacto.
        expect(frags.some(f => contemFragmento(reply, f)), `${nivel} ${id}: "${erro.de}" → ${reply}`).toBe(true)
        expect(erro.reply![0].de, `${nivel} ${id}`).not.toMatch(/^(はい|ええ)/)
      }
    }
  })

  it('A1, A2 e B1 têm os mesmos nós mas texto diferente; romaji Hepburn com mácron só no A1', () => {
    const textos = (nivel: Level, id: string) => {
      const n = licoes.find(l => l.dialog[nivel][id])!.dialog[nivel][id]
      return [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])].map(l => l.de).join('|')
    }
    for (const { id, node } of nos('A1')) {
      expect(textos('A2', id), `${id} A1≠A2`).not.toBe(textos('A1', id))
      expect(textos('B1', id), `${id} A2≠B1`).not.toBe(textos('A2', id))
      for (const line of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) {
        const romaji = line.pt.match(/«(.+?)»/)![1]
        expect(romaji, `${id}: ${line.de}`).not.toMatch(/ou|uu|oo|ô|û|[぀-ヿ一-鿿]/)
      }
    }
    for (const nivel of ['A2', 'B1'] as const) for (const { node } of nos(nivel)) {
      for (const line of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) expect(line.pt).not.toMatch(/[«»]|[āēīōū]/)
    }
  })

  it('a língua decide a ação: saída pela direção dita, loja pela placa lida', () => {
    const g = abrir('A1', 'kyoto_l13_placas', 'sota')
    g.state.flags = g.state.flags.filter(f => f !== 'kyoto:l13-praticada')
    expect(sayFree(g, 'ひがしのでぐちはどこですか？')?.ok).not.toBe(true)
    expect(sayFree(g, '東の出口はどこですか？')?.ok).toBe(false)
    expect(g.state.flags).not.toContain('kyoto:l13-praticada')
    expect(sayFree(g, 'にしのでぐちはどこですか？')?.ok).toBe(true)
    expect(g.state.flags).toContain('kyoto:l13-praticada')

    const loja = abrir('A1', 'kyoto_l14_loja', 'naoko')
    expect(sayFree(loja, '定休日ですね。')?.ok).toBe(false)
    expect(loja.state.phase).toBe('dialogo')
    expect(sayFree(loja, 'じゅんびちゅうですね。まちます。')?.ok).toBe(true)
    expect(loja.state.phase).toBe('explorar')
  })
})

