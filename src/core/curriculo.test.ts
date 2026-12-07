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
  it("Xi'an: norte cobrado, Lições 1, 4 e 7 + comida de Xi'an servidas e ditas pelo jogador", () => {
    const xian = world.cities.xian!.content
    expect(NORTE_COBRADO).toContain('xian')
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const s = servidoPor(xian)
    expect(s.get('zh.can.cumprimentar')).toContain('xian/xiaoyun_beiyuanmen')
    expect(s.get('zh.can.perguntar-caminho')).toContain('xian/xiaoyun_caminho')
    expect(s.get('zh.can.pedir-comida')).toContain('xian/laoma_paomo')
    expect(s.get('zh.can.comer-comida-de-xian')).toContain('xian/morador:laoma')
    expect(s.get('zh.can.pagar-com-celular')).toContain('xian/laoma_pago')
    const cob = cobertura(CURRICULOS.zh, trechosDaCidade(xian))
    for (const id of ['zh.can.apresentar-se', 'zh.can.perguntar-caminho', 'zh.can.pedir-comida', 'zh.can.pagar-com-celular']) {
      expect(cob.find(c => c.item === id)?.jogadorDiz, id).toBe(true)
    }
  })
})
