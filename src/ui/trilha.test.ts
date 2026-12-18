import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { licoesDe, progressoLicoes } from '../core/curriculo.ts'
import { world } from '../content/world.ts'
import { renderRoteiroHtml, renderTrilhaHtml } from './trilha.ts'
import { ROTEIRO_DE } from '../content/roteiro.ts'
import { avaliarRoteiro, flagsPorCidadeDoRoteiro, recomendarSuporte, roteiroDaCidade, type EstadoJogador } from '../core/roteiro.ts'
import { ROTEIROS } from '../content/roteiro.ts'
import { percursoDoIdioma } from '../core/conversa/consulta.ts'
import { niveisPorItem, registroVazio } from '../core/conversa/motor.ts'
import { renderLicoesRecolhidas, renderPercurso } from './progresso.ts'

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

// ── Altura da aba Percurso sem navegador: o que fica visível sem abrir nada e uma estimativa em px pelo CSS da aba. ──
// Modelo (conservador): Nunito com largura média de glifo 0,55 em (0,58 em negrito; 0,72 em no h3 em caixa alta com
// espaçamento), line-height 1,35; alturas mínimas de 44/48 px de summary/botão; paddings, bordas e gaps de progresso.css.
// Painel visível medido na #1091: 707 px (390×844) e 607 px (1280×800); largura útil 366 px e 674 px.

/** Tira o conteúdo de todo <details> fechado (fica só o summary), de dentro para fora. */
export function visivel(html: string): string {
  const re = /<details([^>]*)>((?:(?!<details[\s>])[\s\S])*?)<\/details>/
  let h = html
  for (let antes = ''; h !== antes;) {
    antes = h
    h = h.replace(re, (_m, at: string, corpo: string) => (/\sopen(\s|=|$)/.test(at) ? `<div>${corpo}</div>` : (corpo.match(/<summary[\s\S]*?<\/summary>/)?.[0] ?? '')))
  }
  return h
}
const texto = (h: string) => h.replace(/<svg[\s\S]*?<\/svg>/g, 'ii').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, 'x').replace(/\s+/g, ' ').trim()
const linhas = (t: string, fs: number, k: number, largura: number) => Math.max(1, Math.ceil((t.length * fs * k) / largura))
const LH = 1.35

/** Estimativa da altura (px) do conteúdo visível da aba; `atéArcoAtual` = fundo da última semana do arco atual. */
export function alturaEstimada(aba: string, largura: number, padTopo: number): { total: number; ateArcoAtual: number } {
  const v = visivel(aba)
  let y = padTopo
  const topo = v.slice(0, v.indexOf('<article'))
  const h3 = texto(topo.match(/<h3[\s\S]*?<\/h3>/)![0])
  y += linhas(h3, 12, 0.72, largura) * 12 + 6
  y += linhas(texto(topo.match(/<p class="pg-nota">[\s\S]*?<\/p>/)![0]), 13, 0.55, largura) * 13 * LH + 6
  // Cartão da semana atual: borda 2+2, padding 6/8 e 12 nas laterais.
  const card = v.slice(v.indexOf('<article'), v.indexOf('</article>'))
  const li = largura - 28
  let c = 18
  for (const [re, fs, k, extra] of [
    [/<p class="rt-rotulo">[\s\S]*?<\/p>/, 12, 0.55, 0], [/<h4[\s\S]*?<\/h4>/, 17, 0.58, 2], [/<\/h4>\s*<p>[\s\S]*?<\/p>/, 15, 0.55, 4],
    [/<p class="rt-sinais">[\s\S]*?<\/p>/, 12, 0.55, 4], [/<div class="rt-sugestao"[\s\S]*?<\/div>/, 14, 0.55, 14],
  ] as const) { const m = card.match(re); if (m) c += linhas(texto(m[0]), fs, k, li - (re.source.includes('sugestao') ? 14 : 0)) * fs * LH + extra }
  if (card.includes('pg-barra')) c += 14
  for (const b of card.match(/<li[\s\S]*?<\/li>/g) ?? []) c += 4 + (b.includes('<button') ? Math.max(48, linhas(texto(b), 14, 0.56, li - 32) * 14 * LH + 20) : linhas(texto(b), 13, 0.55, li) * 13 * LH + 4)
  y += 6 + c
  // Arcos: o atual aberto (título + semanas de 44 px), os outros numa linha recolhida.
  const arcos = v.slice(v.indexOf('</article>'), v.indexOf('</section>'))
  for (const arco of arcos.split('<li class="rt-arco').slice(1)) {
    y += 6
    if (arco.startsWith(' atual')) {
      y += linhas(texto(arco.match(/<p class="rt-arco-t">[\s\S]*?<\/p>/)![0]), 13, 0.56, largura) * 13 * LH + 4
      for (const sem of arco.match(/<summary[\s\S]*?<\/summary>/g) ?? []) y += 4 + Math.max(44, linhas(texto(sem), 15, 0.58, largura - 23) * 15 * LH + 3)
      var fimArco = y
    } else y += Math.max(44, linhas(texto(arco.match(/<summary[\s\S]*?<\/summary>/)![0]), 14, 0.56, largura - 23) * 14 * LH + 11)
  }
  const fim = fimArco! ?? y
  for (const sum of v.slice(v.indexOf('</section>')).match(/<summary[\s\S]*?<\/summary>/g) ?? []) y += 4 + Math.max(44, linhas(texto(sum), 14, 0.56, largura - 23) * 14 * LH + 11)
  return { total: Math.round(y + 18), ateArcoAtual: Math.round(fim) }
}

describe('🧭 Percurso cabe na tela (sem navegador)', () => {
  const cidades = Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content]))
  const SEG = new Date(2026, 11, 14, 10, 0).getTime()
  const fr = world.cities.freiburg!.content
  const pc = percursoDoIdioma(CURRICULOS.de, niveisPorItem(registroVazio(), 'de'), fr)
  const aba = (estado: EstadoJogador, cidade = 'freiburg') => {
    const av = avaliarRoteiro(ROTEIRO_DE, estado)
    return renderRoteiroHtml(ROTEIRO_DE, av, recomendarSuporte(ROTEIRO_DE, av, estado), cidades, cidade) + renderLicoesRecolhidas(pc, renderPercurso(pc, fr))
  }
  const ESTADOS: [string, EstadoJogador][] = [
    ['novo', { flags: [], nivel: 'A1', agora: SEG }],
    ['arco em curso', { flags: ['wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:probe'], nivel: 'A1', agora: SEG }],
    ['semana 1 feita', { flags: ['wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel', 'wb:fr:stempel', 'wb:fr:probe', 'wb:fr:zurueck'], items: { 'wanderbuch-stempel-opa': 1 }, nivel: 'A2', agora: SEG }],
  ]
  const TELAS = [{ nome: '390×844', largura: 366, painel: 707, pad: 12 }, { nome: '1280×800', largura: 674, painel: 607, pad: 16 }] as const

  for (const [nome, estado] of ESTADOS) for (const t of TELAS) {
    it(`${nome} · ${t.nome}: cabeçalho, semana atual e o arco atual antes de rolar; a aba inteira em ≤ 1,3 tela`, () => {
      const h = aba(estado)
      const { total, ateArcoAtual } = alturaEstimada(h, t.largura, t.pad)
      if (process.env.ALTURA_LOG) console.log(JSON.stringify({ estado: nome, tela: t.nome, ateArcoAtual, total, telas: +(total / t.painel).toFixed(2) }))
      expect(ateArcoAtual).toBeLessThanOrEqual(t.painel)
      expect(total / t.painel).toBeLessThanOrEqual(1.3)
    })
  }

  it('o que fica visível: 4 semanas do arco atual, os outros 2 arcos e as lições numa linha cada; nada de largura fixa', () => {
    const h = aba(ESTADOS[0][1])
    const v = visivel(h)
    expect([...v.matchAll(/class="rt-semana /g)]).toHaveLength(4)
    expect([...v.matchAll(/<li class="rt-arco" data-arco=/g)]).toHaveLength(2)
    expect([...h.matchAll(/class="rt-semana /g)]).toHaveLength(12)
    expect(v).toContain('Lições do currículo (livres)')
    expect(v).not.toContain('class="pg-licao')
    expect(h).toContain('class="pg-licao')
    // Controles visíveis: summaries (44 px pelo CSS) e no máximo 2 botões de "procurar" (48 px).
    expect([...v.matchAll(/<button /g)].length).toBeLessThanOrEqual(2)
    expect(v.match(/<summary class="[^"]*alvo-toque/g)!.length).toBe(4 + 2 + 1)
    expect(h).not.toMatch(/style="[^"]*(?<!-)width:\s*\d+px/)
    expect(h).not.toMatch(/white-space:\s*nowrap/)
  })

  it('CSS do roteiro: alvos de 44 px, nada com largura fixa que estoure 390 px', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./progresso.css', import.meta.url), 'utf8')
    const rt = css.slice(css.indexOf('/* 🧭 Roteiro A1→B1'))
    expect(css).toMatch(/\.pg details > summary \{[^}]*min-height: 44px/)
    expect(css).toMatch(/\.pg-botao \{[^}]*min-height: 48px/)
    expect(rt).toMatch(/\.rt-onde \{[^}]*min-height: 44px/)
    expect(rt).not.toMatch(/(?<![-\w])(min-)?width:\s*(\d{3,})px/)
    expect(rt).not.toMatch(/white-space:\s*nowrap/)
  })
})

describe('🧭 roteiro em Strasbourg (o Wanderbuch não some)', () => {
  const cidades = Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content]))
  const SEG = new Date(2026, 11, 14, 10, 0).getTime()
  it('em Strasbourg o Percurso mostra o roteiro do alemão com o carimbo de Freiburg vindo do progresso salvo', () => {
    const r = roteiroDaCidade(ROTEIROS, 'strasbourg', world.cities.strasbourg!.content.lang)
    expect(r).toBe(ROTEIRO_DE)
    const freiburg = ['wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel', 'wb:fr:stempel', 'wb:fr:probe', 'wb:fr:zurueck']
    const flagsStras = ['joris:c1']
    const estado: EstadoJogador = { flags: flagsStras, flagsPorCidade: flagsPorCidadeDoRoteiro(r!, 'strasbourg', flagsStras, { freiburg: { flags: freiburg } }), items: { 'wanderbuch-stempel-opa': 1 }, nivel: 'A2', agora: SEG }
    const av = avaliarRoteiro(r!, estado)
    expect(av.semanas[0]).toMatchObject({ id: 's01', estado: 'feita', marca: true, virada: 'demonstrada', feitas: 5 })
    expect(av.atual).not.toBe('s01')
    const h = renderRoteiroHtml(r!, av, recomendarSuporte(r!, av, estado), cidades, 'strasbourg')
    expect(h).toContain('Wanderbuch')
    expect(h).toContain('1/6 carimbos · 1 virada feita')
    expect(h).toMatch(/class="rt-semana feita" data-semana="s01"[\s\S]*?aria-label="carimbo"/)
    // Sem progresso por cidade, as flags de Strasbourg não podem contar como as de Freiburg (e vice-versa).
    expect(avaliarRoteiro(r!, { flags: freiburg, flagsPorCidade: { strasbourg: [] }, agora: SEG }).semanas[0].estado).toBe('feita')
  })
  it('cidade fora de qualquer roteiro: cai no roteiro do idioma (ou em nenhum)', () => {
    expect(roteiroDaCidade(ROTEIROS, 'freiburg', 'de')).toBe(ROTEIRO_DE)
    expect(roteiroDaCidade(ROTEIROS, 'kyoto', 'ja')).toBeUndefined()
  })
})
