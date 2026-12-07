import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { licoesDe, progressoLicoes } from '../core/curriculo.ts'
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
})

it('fr: primeira unidade é a próxima e mostra moradores de Strasbourg', () => {
  const h = renderTrilhaHtml(CURRICULOS.fr, {}, world.cities.strasbourg!.content)
  expect(h).toContain('🧭 Trilha · fr')
  expect(h).toContain('class="trilha-licao nova proxima" data-licao="fr.licao.francais-pour-tous-01"')
  expect(h).toContain('próxima')
  expect(h).toMatch(/Onde praticar: [^<]*Madame Roux[^<]*Henri[^<]*Joris/)
})

it('fr: Strasbourg aponta onde praticar perguntas (Henri na prova) e apresentação (Théo) e lista as 13 lições medidas, sem id repetido', () => {
  const city = world.cities.strasbourg!.content
  const h = renderTrilhaHtml(CURRICULOS.fr, {}, city)
  const bloco = (id: string) => h.slice(h.indexOf(`data-licao="${id}"`), h.indexOf('</li>', h.indexOf(`data-licao="${id}"`)) + 5)
  expect(bloco('fr.licao.francais-pour-tous-01')).toMatch(/Onde praticar: [^<]*Théo/)
  expect(bloco('fr.licao.francais-pour-tous-05')).toMatch(/Onde praticar: [^<]*Henri/)
  const ids = licoesDe(CURRICULOS.fr).map(l => l.id)
  expect(new Set(ids).size).toBe(ids.length)
  // A trilha mostra só lições medidas pela conversa: o grupo de preparação DELF (todo fora do chat) fica de fora.
  const medidas = progressoLicoes(CURRICULOS.fr, {}).licoes.filter(l => l.medidos > 0).map(l => l.licao)
  expect(medidas).toHaveLength(13)
  expect([...h.matchAll(/data-licao="(fr\.licao\.[^"]+)"/g)].map(m => m[1])).toEqual(medidas)
})
