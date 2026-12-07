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
  it('Freiburg: renderiza a trilha de alemão com lições reais e mostra onde praticar com moradores e spots', () => {
    const freiburg = world.cities.freiburg!.content
    const h = renderTrilhaHtml(CURRICULOS.de, {}, freiburg)
    expect(h).not.toContain('ainda não tem currículo')
    expect(h).toContain('🧭 Trilha · de')
    expect(h).toContain('data-licao="de.licao.netzwerk-neu-a1-01"')
    expect(h).toContain('Kapitel 1 (Guten Tag!)')
    expect(h).toContain('Netzwerk neu A1 · A1')
    expect(h).toMatch(/netzwerk-neu-a1-01" ?>?[\s\S]*?próxima/)
  })
  it('Freiburg: "Onde praticar" resolve morador (who → nome) quando a cidade declara o que ele puxa', () => {
    const f = world.cities.freiburg!.content
    const hug = f.npcs.find(n => n.id === 'hug')!
    const cidade = { ...f, npcs: f.npcs.map(n => n.id === 'hug' ? { ...n, curriculo: ['de.can.cumprimentar'] } : n) }
    const h = renderTrilhaHtml(CURRICULOS.de, {}, cidade)
    expect(h).toMatch(new RegExp(`netzwerk-neu-a1-01[\\s\\S]*?Onde praticar:[^<]*${f.speakers[hug.who] ?? 'Frau Hug'}`))
  })
  it('cidade sem currículo avisa em vez de quebrar', () => expect(renderTrilhaHtml(undefined, {})).toContain('ainda não tem currículo'))
})
