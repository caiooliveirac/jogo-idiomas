import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { licoesDe, progressoLicoes } from '../core/curriculo.ts'
import { world } from '../content/world.ts'
import { renderRoteiroHtml, renderTrilhaHtml } from './trilha.ts'
import { ROTEIRO_DE } from '../content/roteiro.ts'
import { avaliarRoteiro, recomendarSuporte, type EstadoJogador } from '../core/roteiro.ts'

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

describe('🧭 roteiro A1→B1 na aba Percurso', () => {
  const cidades = Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content]))
  const SEG = new Date(2026, 11, 14, 10, 0).getTime()
  const html = (estado: EstadoJogador) => {
    const av = avaliarRoteiro(ROTEIRO_DE, estado)
    return { av, h: renderRoteiroHtml(ROTEIRO_DE, av, recomendarSuporte(ROTEIRO_DE, av, estado), cidades, 'freiburg') }
  }

  it('sem progresso: cabeçalho, a semana 1 como cartão atual com convite e botões de onde praticar; nada trancado', () => {
    const { h } = html({ flags: [], nivel: 'A1', agora: SEG })
    expect(h).toContain('Ano de estrada: de Freiburg a Strasbourg')
    expect(h).toContain('data-ic="bussola"')
    expect(h).toContain('Nada fica trancado')
    expect(h.indexOf('class="rt-atual"')).toBeLessThan(h.indexOf("rt-arcos"))
    expect(h).toMatch(/class="rt-atual" data-semana="s01"[\s\S]*?Palavras emprestadas/)
    expect(h).toContain('data-acao="procurar" data-npc="opa"')
    expect(h).toMatch(/class="pg-botao sec alvo-toque rt-onde" data-acao="procurar"/)
    expect([...h.matchAll(/class="rt-semana /g)]).toHaveLength(12)
    expect(h).not.toMatch(/disabled|aria-disabled|bloquead/)
    expect(h).toContain('em preparação')
  })

  it('arco feito: semana 1 com carimbo e virada, a atual passa adiante e a sugestão vira o ritual (sem trocar o nível)', () => {
    const flags = ['wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel', 'wb:fr:stempel', 'wb:fr:probe', 'wb:fr:zurueck']
    const { av, h } = html({ flags, items: { 'wanderbuch-stempel-opa': 1 }, nivel: 'A1', agora: SEG })
    expect(av.semanas[0]).toMatchObject({ estado: 'feita', marca: true, virada: 'demonstrada' })
    expect(h).toMatch(/class="rt-semana feita" data-semana="s01"[\s\S]*?aria-label="carimbo"[\s\S]*?aria-label="virada feita"/)
    expect(h).toContain('1/6 carimbos · 1 virada feita')
    expect(h).toMatch(/class="rt-sugestao" data-foco="ritual"/)
    expect(h).not.toMatch(/class="rt-atual" data-semana="s01"/)
  })

  it('semanas de Strasbourg mostram a ponte do alemão e o nome dos moradores de lá, sem botão de procurar em Freiburg', () => {
    const { h } = html({ flags: [], agora: SEG })
    const s09 = h.slice(h.indexOf('data-semana="s09"'), h.indexOf('data-semana="s10"'))
    expect(s09).toContain('Ponte:')
    expect(s09).toContain(cidades.strasbourg!.speakers.joris ?? 'joris')
    expect(s09).not.toContain('data-acao="procurar"')
  })
})
