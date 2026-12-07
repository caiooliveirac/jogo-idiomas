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
