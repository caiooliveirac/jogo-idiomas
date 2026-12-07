import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { licoesDe } from '../core/curriculo.ts'
import { world } from '../content/world.ts'
import { renderTrilhaHtml } from './trilha.ts'

describe('🧭 trilha', () => {
  const kyoto = world.cities.kyoto!.content
  it('sem evidência: a lição 1 do Irodori é a próxima e mostra onde praticar em Kyoto', () => {
    const h = renderTrilhaHtml(CURRICULOS.ja, {}, kyoto)
    expect(h).toContain('data-licao="ja.licao.irodori-a1-01"')
    expect(h).toMatch(/irodori-a1-01" ?>?[\s\S]*?próxima/)
    expect(h).toContain('Onde praticar: Haruto')
  })
  it('lição 1 dita sem ajuda fica firme e a sugestão passa para a lição 2', () => {
    const l1 = licoesDe(CURRICULOS.ja)[0]
    const h = renderTrilhaHtml(CURRICULOS.ja, Object.fromEntries(l1.itens.map(i => [i, 'reutilizado' as const])), kyoto)
    expect(h).toContain('trilha-licao firme')
    expect(h).toContain('class="trilha-licao nova proxima" data-licao="ja.licao.irodori-a1-02"')
  })
  it('cidade sem currículo avisa em vez de quebrar', () => expect(renderTrilhaHtml(undefined, {})).toContain('ainda não tem currículo'))
  it('mandarim: trilha de zh aponta onde praticar em Xi\'an (pronúncia, Lição 1 e quiosque)', () => {
    const xian = world.cities.xian!.content
    const h = renderTrilhaHtml(CURRICULOS.zh, {}, xian)
    expect(h).toContain('data-licao="zh.licao.tiyan-shenghuo-00"')
    expect(h).toMatch(/tiyan-shenghuo-00" ?>?[\s\S]*?próxima/)
    expect(h).toContain('Onde praticar: Chén Lǎoshī')
    expect(h).toContain('data-licao="zh.licao.tiyan-shenghuo-01"')
    expect(h).toContain('Xiǎo Yún')
    expect(h).toContain('data-licao="zh.licao.jogo-xian-00"')
    expect(h).toContain('Onde praticar: Lǎo Mǎ')
  })
})
