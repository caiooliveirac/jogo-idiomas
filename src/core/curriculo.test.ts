import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import { cobertura, trechosDaCidade, validarCurriculo } from './curriculo.ts'

describe('currículo versionado', () => {
  for (const c of Object.values(CURRICULOS)) {
    it(`${c.lang}: ids, fontes e seções válidos`, () => expect(validarCurriculo(c)).toEqual([]))
    it(`${c.lang}: todo item de exame marca se a associação é nossa`, () => {
      for (const i of c.itens) for (const e of i.exames ?? []) expect(typeof e.interpretacao, i.id).toBe('boolean')
    })
  }
  it('ids prometidos à conversa livre existem', () => {
    for (const id of ['ja.can.cumprimentar', 'ja.can.apresentar-se', 'ja.can.falar-de-gostos', 'ja.can.pedir-comida', 'ja.can.perguntar-caminho',
      'ja.gram.desu', 'ja.gram.masu', 'ja.gram.ga-suki', 'ja.esc.hiragana', 'ja.esc.katakana', 'ja.hab.escuta-sem-legenda']) expect(itemCurriculo(id), id).toBeTruthy()
  })
  it('Kyoto: o lexicon inteiro está no currículo de japonês', () => {
    const kyoto = world.cities.kyoto!.content
    for (const w of kyoto.lexicon) expect(itemCurriculo(`ja.lex.${w.de}`), w.de).toBeTruthy()
  })
  it('cobertura acha em Kyoto o cumprimento dito pelo jogador', () => {
    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(world.cities.kyoto!.content))
    const oi = cob.find(c => c.item === 'ja.can.cumprimentar')!
    expect(oi.onde.length).toBeGreaterThan(0)
    expect(oi.jogadorDiz).toBe(true)
  })
})

import { licoesDe, progressoLicoes } from './curriculo.ts'
describe('lições sobre o currículo', () => {
  it('japonês: 18 + 18 lições do Irodori na ordem, ids estáveis', () => {
    const ls = licoesDe(CURRICULOS.ja).filter(l => l.fonte.startsWith('irodori'))
    expect(ls.length).toBe(36)
    expect(ls[0].id).toBe('ja.licao.irodori-a1-01')
    expect(ls[4].itens).toContain('ja.can.falar-de-gostos')
    expect(ls[18].id).toBe('ja.licao.irodori-a2-1-01')
  })
  it('progresso: sem evidência a 1ª lição é a próxima; recuperar 80% a firma e a sugestão avança', () => {
    const c = CURRICULOS.ja
    expect(progressoLicoes(c, {}).proxima).toBe('ja.licao.irodori-a1-01')
    const l1 = licoesDe(c)[0]
    const niveis = Object.fromEntries(l1.itens.map(i => [i, 'recuperado' as const]))
    const p = progressoLicoes(c, niveis)
    expect(p.licoes[0].estado).toBe('firme')
    expect(p.proxima).toBe(licoesDe(c)[1].id)
  })
  it('todo idioma tem lições e nenhuma fica vazia', () => {
    for (const c of Object.values(CURRICULOS)) for (const l of licoesDe(c)) expect(l.itens.length, l.id).toBeGreaterThan(0)
  })
})

import { conferirNorte, servidoPor } from './curriculo.ts'
import { curriculoDe, NORTE_COBRADO } from '../content/curriculo/index.ts'
describe('norte: o conteúdo declara o currículo que segue', () => {
  for (const { content } of Object.values(world.cities)) {
    const cur = curriculoDe(content.lang)
    if (!cur || !NORTE_COBRADO.includes(content.id)) continue
    it(`${content.id}: toda cena declara itens reais do currículo e usa as formas deles`, () => expect(conferirNorte(content, cur)).toEqual([]))
  }
  it('Kyoto: Tanaka serve o pedido de bebida e o Haruto puxa conversa sobre trabalho', () => {
    const s = servidoPor(world.cities.kyoto!.content)
    expect(s.get('ja.can.aceitar-bebida')).toContain('kyoto/tanaka_oi')
    expect(s.get('ja.can.falar-do-trabalho')).toContain('kyoto/morador:haruto')
  })
})

import { fragmentosDoItem, normalizar, ID_CURRICULO } from './curriculo.ts'
import { LEVELS } from './types.ts'

describe('francês: cobertura e norte por nível', () => {
  const fr = CURRICULOS.fr
  const city = world.cities.strasbourg!.content
  it('normaliza caixa, NFC e pontuação francesa, sem tirar acentos', () => {
    expect(normalizar('« BONJOUR ! — S’il vous plaît : merci ; »')).toBe(normalizar("bonjour s'il vous plaît merci"))
    expect(normalizar('Cafe\u0301')).toBe('café')
    expect(normalizar('où')).not.toBe(normalizar('ou'))
    expect(normalizar('はるとさんは、どこですか？')).toBe('はるとさんはどこですか')
    expect(normalizar('你好，老师！')).toBe('你好老师')
    expect(normalizar('السلام عليكم')).toBe('السلامعليكم')
    expect(normalizar('أنا من البرازيل')).toBe('أنامنالبرازيل')
    expect(ID_CURRICULO.test('fr.lex.croissant')).toBe(true)
    expect(ID_CURRICULO.test('fr.lex.au revoir')).toBe(false)
  })
  it('fr: cobertura de cumprimentos e pedidos em Strasbourg', () => {
    const cob = cobertura(fr, trechosDaCidade(city))
    for (const id of ['fr.can.cumprimentar', 'fr.can.pedir-comida']) {
      expect(cob.find(c => c.item === id)?.onde).toContain('strasbourg/roux_oi')
      expect(cob.find(c => c.item === id)?.jogadorDiz).toBe(true)
    }
    const pedido = cobertura(fr, [{ texto: 'Oui, S’IL VOUS PLAÎT !', onde: 'teste', quem: 'jogador' }])
    expect(pedido.find(c => c.item === 'fr.can.pedir-comida')?.jogadorDiz).toBe(true)
  })
  it('fr: dez unidades editoriais com ids estáveis e próxima lição', () => {
    const ls = licoesDe(fr)
    const fonte = ls.filter(l => l.fonte === 'francais-pour-tous')
    expect(fonte.map(l => l.id)).toEqual(Array.from({ length: 10 }, (_, i) => `fr.licao.francais-pour-tous-${String(i + 1).padStart(2, '0')}`))
    expect(fonte.map(l => l.nivel)).toEqual(['A1', 'A1', 'A1', 'A1', 'A1', 'A2', 'A2', 'A2', 'A2', 'A2'])
    expect(progressoLicoes(fr, {}).proxima).toBe(fonte[0].id)
    expect(ls.flatMap(l => l.itens).sort()).toEqual(fr.itens.map(i => i.id).sort())
  })
  it('fr: correspondências diretas do DELF são apenas as quatro provas fora do chat', () => {
    const diretas = fr.itens.flatMap(i => (i.exames ?? []).filter(e => !e.interpretacao).map(e => ({ i, e })))
    expect(diretas).toHaveLength(4)
    expect(diretas.map(({ e }) => e.secao)).toEqual(['Compréhension de l’oral', 'Compréhension des écrits', 'Production écrite', 'Production orale'])
    for (const { i, e } of diretas) {
      expect(i.tipo).toBe('hab')
      expect(i.foraDoChat).toBe(true)
      expect(e.exame).toBe('DELF')
      expect(e.nivel).toBe('A1')
    }
  })
  it('strasbourg: 21 cenas marcadas em cada nível, com formas presentes e 3 moradores', () => {
    for (const nivel of LEVELS) {
      expect(Object.keys(city.dialog[nivel])).toHaveLength(21)
      for (const [no, node] of Object.entries(city.dialog[nivel])) {
        expect(node.curriculo?.length, nivel + '/' + no).toBeGreaterThan(0)
        const texto = trechosDaCidade({ ...city, lexicon: [], helpers: { repeat: '', slow: '' }, dialog: { A1: {}, A2: {}, B1: {}, [nivel]: { [no]: node } } })
        for (const id of node.curriculo ?? []) {
          const item = itemCurriculo(id)!
          expect(item, id).toBeTruthy()
          expect(fragmentosDoItem(item).some(f => texto.some(t => normalizar(t.texto).includes(f))), nivel + '/' + no + ': ' + id).toBe(true)
        }
      }
    }
    expect(city.npcs.map(n => n.id)).toEqual(['roux', 'henri', 'joris'])
    for (const npc of city.npcs) expect(npc.curriculo?.length, npc.id).toBeGreaterThan(0)
    const s = servidoPor(city)
    expect(s.get('fr.can.pedir-comida')).toContain('strasbourg/morador:roux')
    expect(s.get('fr.can.classificar-livro')).toContain('strasbourg/morador:henri')
    expect(s.get('fr.can.falar-do-trabalho')).toContain('strasbourg/morador:joris')
    expect(s.get('fr.gram.venir-de')).toContain('strasbourg/henri_prova')
  })
})
