import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { licoesDe, progressoLicoes } from '../core/curriculo.ts'
import { percursoDoIdioma } from '../core/conversa/consulta.ts'
import { avaliarProgressoRoteiro, recomendarSuporteRoteiro } from '../core/roteiro.ts'
import { world } from '../content/world.ts'
import { renderPercurso } from './progresso.ts'
import { ROTEIRO_PADRAO, renderRoteiroHtml, renderRoteiroParaCidade, renderTrilhaHtml } from './trilha.ts'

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

describe('🧭 roteiro A1→B1 (Wanderbuch) na aba Percurso', () => {
  const freiburg = world.cities.freiburg!.content
  const strasbourg = world.cities.strasbourg!.content

  it('Freiburg: renderiza cabeçalho, semana atual, suporte sugerido sem trava, 3 arcos e onde praticar', () => {
    const html = renderRoteiroParaCidade('de', freiburg, { cidadeAtual: 'freiburg', langAtual: 'de', nivelAtual: 'A1' })
    expect(html).toContain('Roteiro · Wanderbuch')
    expect(html).toContain('Livre · nada tranca')
    expect(html).toContain('data-semana-atual="sem-01-morgenrunde"')
    expect(html).toContain('A Ronda da Manhã')
    expect(html).toContain('Suporte A1')
    expect(html).toContain('Primeiro registro sem glosa diante do Kaufhaus')
    expect(html).toContain('Procurar Hanna na cidade')
    expect(html).toContain('data-arco="arco-a1-chegada" data-bloqueado="false" open')
    expect(html).toContain('data-arco="arco-a2-oficio" data-bloqueado="false"')
    expect(html).toContain('data-arco="arco-b1-fronteira" data-bloqueado="false"')
    expect(html).not.toContain('data-bloqueada="true"')
  })

  it('Estrasburgo: destaca a semana da fronteira com suporte independente no francês', () => {
    const html = renderRoteiroParaCidade('fr', strasbourg, { cidadeAtual: 'strasbourg', langAtual: 'fr', nivelAtual: 'A1' })
    expect(html).toContain('data-semana-atual="sem-09-ponte-reno"')
    expect(html).toContain('A Ponte do Reno')
    expect(html).toContain('Madame Roux')
    expect(html).toContain('data-arco="arco-b1-fronteira" data-bloqueado="false" open')
  })

  it('atualiza carimbo conquistado por evidência real e preserva acesso livre às lições em renderPercurso', () => {
    const prog = avaliarProgressoRoteiro(ROTEIRO_PADRAO, {
      flagsPorCidade: { freiburg: ['arco1:virada-demonstrada', 'arco1:virada-ok'] },
      itensHeroi: { 'wanderbuch-eintrag-markt': 1 },
      cidadeAtual: 'freiburg',
      langAtual: 'de',
    })
    const rec = recomendarSuporteRoteiro(ROTEIRO_PADRAO, prog, { lang: 'de', cidadeAtual: 'freiburg' })
    const rotHtml = renderRoteiroHtml({ progresso: prog, recomendacao: rec, city: freiburg, nivelAtual: 'A1' })
    expect(rotHtml).toContain('1/12')
    expect(rotHtml).toContain('Carimbo ✓')

    const per = percursoDoIdioma(CURRICULOS.de, new Map(), freiburg)
    const full = renderPercurso(per, freiburg, rotHtml)
    expect(full).toContain('Roteiro · Wanderbuch')
    expect(full).toContain('rt-curriculo')
    expect(full).toContain('Lições do currículo')
    expect(full).toContain('Kapitel 1 (Guten Tag!)')
  })
})
