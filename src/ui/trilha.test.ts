import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { licoesDe, progressoLicoes } from '../core/curriculo.ts'
import { world } from '../content/world.ts'
import { renderRoteiroHtml, renderTrilhaHtml } from './trilha.ts'
import { renderPercurso } from './progresso.ts'
import { percursoDoIdioma } from '../core/conversa/consulta.ts'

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
    // Mostra moradores reais de Freiburg em "Onde praticar:", incluindo resolução de who (jonas → Jonas) e spots (Schild, Mosaik)
    expect(h).toMatch(/netzwerk-neu-a1-01[\s\S]*?Onde praticar:[^<]*Lena[^<]*Frau Hug/)
    expect(h).toMatch(/netzwerk-neu-a1-04[\s\S]*?Onde praticar:[^<]*Frau Hug[^<]*Frau Yilmaz/)
    expect(h).toMatch(/netzwerk-neu-a2-12[\s\S]*?Onde praticar:[^<]*Jonas[^<]*Mosaik/)
    expect(h).toMatch(/jogo-freiburg-00[\s\S]*?Onde praticar:[^<]*Frau Hug[\s\S]*?Schild/)
    expect(h).not.toContain('Ainda sem cena nesta cidade')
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

it('fr: primeira unidade é a próxima e mostra moradores de Strasbourg', () => {
  const h = renderTrilhaHtml(CURRICULOS.fr, {}, world.cities.strasbourg!.content)
  expect(h).toContain('🧭 Trilha · fr')
  expect(h).toContain('class="trilha-licao nova proxima" data-licao="fr.licao.francais-pour-tous-01"')
  expect(h).toContain('próxima')
  expect(h).toMatch(/Onde praticar: [^<]*Madame Roux[^<]*Henri[^<]*Joris/)
})

describe('📖 roteiro no Wanderbuch (aba Percurso)', () => {
  it('sem evidência: cartão da semana 1 com suporte A1 sem trava, próximo passo e 12 semanas', () => {
    const h = renderRoteiroHtml({ flags: [] })
    expect(h).toContain('Roteiro de aprendizado · Wanderbuch')
    expect(h).toContain('0 de 12 carimbos')
    expect(h).toContain('Semana 1 · A volta da manhã (Morgenrunde)')
    expect(h).toContain('Suporte sugerido: <b>A1</b>')
    expect(h).toContain('nada fica trancado')
    expect(h).toContain('Próximo passo na cidade:')
    expect(h).toContain('Hanna')
    expect([...h.matchAll(/data-semana="/g)]).toHaveLength(12)
    expect(h).toContain('↯ Virada: você ensina as cores ao Jonas')
    expect(h).not.toMatch(/bloquead|trancada/i)
  })
  it('com as flags do arco 1: semana carimbada e o cartão avança para a semana 2', () => {
    const h = renderRoteiroHtml({ flags: ['roteiro:abriu', 'roteiro:ritual', 'roteiro:virada1', 'roteiro:carimbo1'] })
    expect(h).toContain('1 de 12 carimbos')
    expect(h).toContain('roteiro-semana carimbada" data-semana="a1-s1-morgenrunde"')
    expect(h).toMatch(/roteiro-atual[\s\S]*?Semana 2 · Freguês do balcão/)
  })
  it('renderPercurso abre com o roteiro e mantém as lições do currículo acessíveis abaixo', () => {
    const freiburg = world.cities.freiburg!.content
    const h = renderPercurso(percursoDoIdioma(CURRICULOS.de, new Map(), freiburg), freiburg, { flags: [] })
    expect(h.indexOf('Roteiro de aprendizado')).toBeLessThan(h.indexOf('lições firmes'))
    expect(h).toContain('Kapitel 1 (Guten Tag!)')
  })
})

it('fr: Strasbourg aponta onde praticar perguntas (Henri na prova) e apresentação (Théo) e lista as 14 lições medidas, sem id repetido', () => {
  const city = world.cities.strasbourg!.content
  const h = renderTrilhaHtml(CURRICULOS.fr, {}, city)
  const bloco = (id: string) => h.slice(h.indexOf(`data-licao="${id}"`), h.indexOf('</li>', h.indexOf(`data-licao="${id}"`)) + 5)
  expect(bloco('fr.licao.francais-pour-tous-01')).toMatch(/Onde praticar: [^<]*Théo/)
  expect(bloco('fr.licao.francais-pour-tous-05')).toMatch(/Onde praticar: [^<]*Henri/)
  const ids = licoesDe(CURRICULOS.fr).map(l => l.id)
  expect(new Set(ids).size).toBe(ids.length)
  // A trilha mostra só lições medidas pela conversa: o grupo de preparação DELF (todo fora do chat) fica de fora.
  const medidas = progressoLicoes(CURRICULOS.fr, {}).licoes.filter(l => l.medidos > 0).map(l => l.licao)
  expect(medidas).toHaveLength(14)
  expect([...h.matchAll(/data-licao="(fr\.licao\.[^"]+)"/g)].map(m => m[1])).toEqual(medidas)
})
