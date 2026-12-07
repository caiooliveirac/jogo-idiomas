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
  it('Freiburg: renderiza a trilha de alemão com lições reais e resolve nomes de NPC (who) e spots', () => {
    const freiburg = world.cities.freiburg!.content
    const h = renderTrilhaHtml(CURRICULOS.de, {}, freiburg)
    expect(h).not.toContain('ainda não tem currículo')
    expect(h).toContain('🧭 Trilha · de')
    expect(h).toContain('data-licao="de.licao.netzwerk-neu-a1-01"')
    expect(h).toContain('Kapitel 1 (Guten Tag!)')
    expect(h).toContain('Netzwerk neu A1 · A1')
    expect(h).toMatch(/netzwerk-neu-a1-01" ?>?[\s\S]*?próxima/)
    // Simula cenas e morador declarados (jonas tem who:'kind' → 'Jonas'; kroko_schild é spot com speaker:'schild' → 'Schild')
    const freiburgMarcada = {
      ...freiburg,
      npcs: freiburg.npcs.map(n => n.id === 'jonas' ? { ...n, curriculo: ['de.can.cumprimentar'] } : n),
      dialog: {
        ...freiburg.dialog,
        A1: {
          ...freiburg.dialog.A1,
          kroko_schild: { ...freiburg.dialog.A1.kroko_schild, curriculo: ['de.can.cumprimentar'] },
          mosaik_schluessel: { ...freiburg.dialog.A1.mosaik_schluessel, curriculo: ['de.can.cumprimentar'] },
        },
      },
    }
    const hComOnde = renderTrilhaHtml(CURRICULOS.de, {}, freiburgMarcada)
    expect(hComOnde).toContain('Onde praticar: Schild, Mosaik, Jonas')
  })
  it('cidade sem currículo avisa em vez de quebrar', () => expect(renderTrilhaHtml(undefined, {})).toContain('ainda não tem currículo'))
})
