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
  it('cobertura acha em Xi\'an a pronúncia, Lição 1 e comida típica ditas pelo jogador', () => {
    const cob = cobertura(CURRICULOS.zh, trechosDaCidade(world.cities.xian!.content))
    for (const id of ['zh.pron.quatro-tons', 'zh.pron.mudanca-de-tom', 'zh.can.cumprimentar', 'zh.can.apresentar-se', 'zh.can.agradecer-e-desculpar', 'zh.can.comer-comida-de-xian', 'zh.can.pagar-com-celular']) {
      const item = cob.find(c => c.item === id)!
      expect(item.onde.length, id).toBeGreaterThan(0)
      expect(item.jogadorDiz, id).toBe(true)
    }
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
  it('Xi\'an: Chén Lǎoshī serve pronúncia, Xiǎo Yún serve Lição 1 e Lǎo Mǎ serve o quiosque', () => {
    const s = servidoPor(world.cities.xian!.content)
    expect(s.get('zh.pron.quatro-tons')).toContain('xian/chen_oi')
    expect(s.get('zh.pron.mudanca-de-tom')).toContain('xian/chen_tons')
    expect(s.get('zh.can.apresentar-se')).toContain('xian/xiaoyun_oi')
    expect(s.get('zh.can.comer-comida-de-xian')).toContain('xian/laoma_oi')
    expect(s.get('zh.can.pagar-com-celular')).toContain('xian/laoma_pago')
    expect(s.get('zh.can.perguntar-preco')).toContain('xian/morador:laoma')
  })
  it('Xi\'an: A1 mostra pinyin com tons entre «» na glosa; A2 e B1 omitem pinyin e progridem no texto', () => {
    const xian = world.cities.xian!.content
    for (const [id, nA1] of Object.entries(xian.dialog.A1)) {
      const nA2 = xian.dialog.A2[id], nB1 = xian.dialog.B1[id]
      expect(nA1.lines.every(l => /^«[^»]+»\s+\S/.test(l.pt)), `A1 ${id}`).toBe(true)
      expect(nA2.lines.every(l => !l.pt.includes('«')), `A2 ${id}`).toBe(true)
      expect(nB1.lines.every(l => !l.pt.includes('«')), `B1 ${id}`).toBe(true)
      const txt = (n: typeof nA1) => n.lines.map(l => l.de).join('|')
      expect(txt(nA1), `${id} A1 vs A2`).not.toBe(txt(nA2))
      expect(txt(nA2), `${id} A2 vs B1`).not.toBe(txt(nB1))
    }
  })
})
