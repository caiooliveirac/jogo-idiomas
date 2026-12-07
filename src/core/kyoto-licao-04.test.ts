import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { renderTrilhaHtml } from '../ui/trilha.ts'
import { cobertura, conferirNorte, servidoPor, trechosDaCidade } from './curriculo.ts'
import { choose, newGame, sayFree, setTarget, step, visibleChoices } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { newHero } from './rpg.ts'
import { LEVELS } from './types.ts'

const ITENS_LICAO_04 = [
  'ja.can.entender-apresentacao-da-familia',
  'ja.can.dizer-onde-mora-e-idade',
  'ja.can.perguntar-sobre-foto',
  'ja.can.ler-post-de-amigo',
  'ja.gram.to-e',
  'ja.gram.interrogativos',
  'ja.gram.ni-sunde-imasu',
  'ja.gram.no-posse',
  'ja.esc.kanji-a1-l04',
] as const

const ITENS_COM_FORMA_ALVO = [
  'ja.can.dizer-onde-mora-e-idade',
  'ja.can.perguntar-sobre-foto',
  'ja.gram.ni-sunde-imasu',
  'ja.gram.no-posse',
  'ja.esc.kanji-a1-l04',
] as const

const NOS_LICAO_04 = ['yuki_foto', 'yuki_idade', 'yuki_post'] as const

describe('Kyoto · lição 4 do Irodori A1 (família, moradia, idade, foto e post)', () => {
  const { content: kyoto, map: kyotoMapa } = world.cities.kyoto!

  it('posiciona o Yūki em ponto caminhável seguro ao lado da casa de chá, sem sobrepor a Tanaka', () => {
    const yuki = kyoto.npcs.find(n => n.id === 'yuki')
    const tanaka = kyoto.npcs.find(n => n.id === 'tanaka')
    expect(yuki).toBeDefined()
    expect(tanaka).toBeDefined()
    expect(isBlocked(kyotoMapa, yuki!.at)).toBe(false)
    expect(dist(yuki!.at, tanaka!.at)).toBeGreaterThan(2.6)
  })

  for (const level of LEVELS) {
    it(`${level}: percurso jogável até o Yūki com falha recuperável, produção livre via sayFree e fechamento limpo`, () => {
      const hero = newHero('kyoto')
      const g = newGame(kyoto, kyotoMapa, level, { hero }, rpg)
      const yuki = kyoto.npcs.find(n => n.id === 'yuki')!

      // Caminha do início até o Yūki sem tocar na Tanaka (desviando pelo lado sul/leste livre).
      // O primeiro ponto fica a oeste da Sakura (-10, -2): um alvo dentro do raio de fala (2,6 m) abre a conversa dela.
      const rota = [{ x: -15, z: -2 }, { x: 18, z: -2 }, yuki.at]
      for (const ponto of rota) {
        if (g.state.phase !== 'explorar') break
        setTarget(g, ponto)
        for (let i = 0; i < 600 && g.state.phase === 'explorar' && g.state.target; i++) step(g, 1 / 30)
      }
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.talking).toBe('yuki')
      expect(g.state.node).toBe('yuki_foto')

      // Cena 1 (yuki_foto): curiosidade (info), falha recuperável (ok: false) e produção livre via sayFree.
      const info1 = visibleChoices(g).find(c => c.info)!
      expect(info1).toBeDefined()
      choose(g, info1)
      expect(g.state.node).toBe('yuki_foto')

      const err1 = visibleChoices(g).find(c => !c.ok)!
      choose(g, err1)
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('yuki_foto')
      expect(g.state.nodeMistakes).toBe(1)

      const resp1 = sayFree(g, 'だれですか？')
      expect(resp1?.ok).toBe(true)
      expect(g.state.node).toBe('yuki_idade')

      // Cena 2 (yuki_idade): falha recuperável e produção livre sobre onde mora.
      const err2 = visibleChoices(g).find(c => !c.ok)!
      choose(g, err2)
      expect(g.state.node).toBe('yuki_idade')
      expect(g.state.nodeMistakes).toBe(1)

      const resp2 = sayFree(g, '日本に住んでいます。')
      expect(resp2?.ok).toBe(true)
      expect(g.state.node).toBe('yuki_post')

      // Cena 3 (yuki_post): falha recuperável (confundir 8 anos com 5 anos) e produção livre lendo o post.
      const err3 = visibleChoices(g).find(c => !c.ok)!
      choose(g, err3)
      expect(g.state.node).toBe('yuki_post')
      expect(g.state.nodeMistakes).toBe(1)

      const resp3 = sayFree(g, '子どもは5歳です。')
      expect(resp3?.ok).toBe(true)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain('yuki:l04')
      expect(g.state.hero.friends['Yūki']).toBeGreaterThanOrEqual(1)
      expect(g.state.hero.xp).toBeGreaterThanOrEqual(15)
    })
  }

  it('respeita suporte progressivo: A1 traz romaji «...» nas falas e A2/B1 removem romaji', () => {
    for (const no of NOS_LICAO_04) {
      const nA1 = kyoto.dialog.A1[no]
      const nA2 = kyoto.dialog.A2[no]
      const nB1 = kyoto.dialog.B1[no]
      for (const l of [...nA1.lines, ...nA1.choices.flatMap(c => c.reply ?? [])]) {
        expect(l.pt, `A1/${no}: ${l.de}`).toMatch(/^«[^»]+»\s+\S/)
      }
      for (const [lv, node] of [['A2', nA2], ['B1', nB1]] as const) {
        for (const l of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${lv}/${no}: ${l.de}`).not.toMatch(/[«»]/)
        }
      }
    }
  })

  it('conferirNorte passa sem erros e todos os 9 itens da lição 4 são servidos e cobertos', () => {
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])

    const serve = servidoPor(kyoto)
    for (const id of ITENS_LICAO_04) {
      const lugares = serve.get(id) ?? []
      expect(lugares.some(l => l.startsWith('kyoto/yuki_') || l === 'kyoto/morador:yuki'), id).toBe(true)
    }

    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(kyoto))
    for (const id of ITENS_COM_FORMA_ALVO) {
      const item = cob.find(c => c.item === id)
      expect(item, id).toBeDefined()
      expect(item!.onde.length, `${id}: onde`).toBeGreaterThan(0)
      expect(item!.jogadorDiz, `${id}: jogadorDiz`).toBe(true)
    }

    // Todos os 4 kanji da escrita da lição 4 aparecem nas cenas novas.
    const textoL04 = NOS_LICAO_04.flatMap(no => {
      const n = kyoto.dialog.A1[no]
      return [...n.lines.map(l => l.de), ...n.choices.flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(r => r.de)])]
    }).join(' ')
    for (const kanji of ['父', '母', '子ども', '日本']) {
      expect(textoL04, `kanji ${kanji}`).toContain(kanji)
    }
  })

  it('renderTrilhaHtml exibe ja.licao.irodori-a1-04 com Onde praticar apontando para Yūki', () => {
    const html = renderTrilhaHtml(CURRICULOS.ja, {}, kyoto)
    const trecho = html.match(/data-licao="ja\.licao\.irodori-a1-04"[\s\S]*?<\/li>/)?.[0]
    expect(trecho).toBeDefined()
    expect(trecho).toContain('Onde praticar:')
    expect(trecho).toContain('Yūki (ユウキ)')
  })
})
