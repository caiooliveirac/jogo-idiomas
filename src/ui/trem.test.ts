import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, askNpcOutOfQuest } from '../core/game.ts'
import { LEVELS } from '../core/types.ts'
import { travelMotives, type TravelMotiveView } from '../core/world.ts'
import { renderStationHtml, requestStationTravel } from './trem.ts'

describe('painel da estação (renderStationHtml e requestStationTravel)', () => {
  it('destaca a pista ativa com cidade, país, idioma, viagem gratuita/instantânea e aviso de viagem livre (#597)', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', {}, rpg)
    g.state.flags.push('pista:strasbourg-livro')

    const motives = travelMotives(world, 'freiburg', g.state.flags)
    const html = renderStationHtml(g, world, motives)

    expect(html).toContain('Strasbourg · Place de la Cathédrale')
    expect(html).toContain('França')
    expect(html).toContain('francês (fr)')
    expect(html).toContain('grátis · instantâneo')
    expect(html).not.toContain('19,90 €')
    expect(html).not.toContain('80 min')
    expect(html).toContain('Pista ativa')
    expect(html).toContain('Pista do Herr Weber: livro raro com Henri na Maison Kammerzell')
    expect(html).toContain('class="destino com-pista"')
    expect(html).toContain('data-pista-ativa="true"')
    expect(html).toContain('Viagem livre em qualquer nível (A1, A2 ou B1)')
    expect(html).not.toContain('disabled')
  })

  it('mostra os nomes dos cinco idiomas (de/fr/ja/zh/arz) e lista todas as cidades a partir de qualquer uma (#597)', () => {
    const { content, map } = world.cities.cairo
    const g = newGame(content, map, 'A1', {}, rpg)
    const html = renderStationHtml(g, world)
    // O Cairo é a cidade atual: as outras quatro aparecem com o nome correto do idioma.
    for (const rotulo of ['alemão (de)', 'francês (fr)', 'japonês (ja)', 'mandarim (zh)']) {
      expect(html).toContain(rotulo)
    }
    const deKyoto = renderStationHtml(newGame(world.cities.kyoto.content, world.cities.kyoto.map, 'A1', {}, rpg), world)
    expect(deKyoto).toContain('árabe egípcio (arz)')
    const destinos = [...html.matchAll(/data-to="([^"]+)"/g)].map(m => m[1])
    expect(destinos.sort()).toEqual(['dublin', 'freiburg', 'kyoto', 'strasbourg', 'xian'])
    expect(html).toContain('sem saldo, sem nível, sem passagem')
    expect(html).not.toContain('retorno de cortesia')
    expect(html).not.toContain('passagem de prática')
  })

  it('exibe convite de exploração livre quando não há pista e nunca bloqueia por nível CEFR (A1/A2/B1)', () => {
    const { content, map } = world.cities.freiburg
    for (const level of LEVELS) {
      const g = newGame(content, map, level, {}, rpg)
      const motives = travelMotives(world, 'freiburg', [])
      const html = renderStationHtml(g, world, motives)

      expect(html).toContain('Exploração livre')
      expect(html).toContain('data-pista-ativa="false"')
      expect(html).toContain('data-bloqueada-por-nivel="false"')
      expect(html).toContain('sem bloqueio por CEFR')
      expect(html).not.toContain('disabled')
    }
  })

  it('escapa HTML perigoso em campos dinâmicos (nome, país, motivo e erro)', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A2', {}, rpg)
    const malicious: TravelMotiveView[] = [
      {
        to: 'strasbourg"><script>x()</script>',
        cityName: '<script>alert(1)</script>',
        country: '<img src=x onerror=1>',
        lang: 'fr',
        minutes: 80,
        price: 1990,
        temPista: true,
        pistasAtivas: ['pista:xss'],
        titulo: '<b>Pista</b>',
        motivo: '<svg onload=alert(1)>Pista perigosa & "teste"',
        destinoLocal: '<i>Kammerzell</i>',
        bloqueadaPorNivel: false,
        avisoNivel: 'Viagem livre em qualquer nível.',
      },
    ]

    const html = renderStationHtml(g, world, malicious, 'Erro <script>bad()</script>')
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('<svg')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&lt;img src=x onerror=1&gt;')
    expect(html).toContain('&lt;svg onload=alert(1)&gt;Pista perigosa &amp; &quot;teste&quot;')
    expect(html).toContain('Erro &lt;script&gt;bad()&lt;/script&gt;')
  })

  it('viaja sem saldo nenhum em A1, preserva o dinheiro e só recusa destino inválido (#597)', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', {}, rpg)
    g.state.hero.money = 0

    const ok = requestStationTravel(g, world, 'strasbourg')
    expect(ok).toEqual({ ok: true, to: 'strasbourg', cityName: 'Strasbourg · Place de la Cathédrale' })
    expect(g.state.hero.city).toBe('strasbourg')
    expect(g.state.hero.money).toBe(0)
    expect(g.state.events.some(e => e.text.includes('gratuita'))).toBe(true)

    // Destino inexistente: erro legível, sem débito e sem mudar a cidade
    const fail = requestStationTravel(g, world, 'atlantida')
    expect(fail.ok).toBe(false)
    if (!fail.ok) {
      const htmlErro = renderStationHtml(g, world, undefined, fail.error)
      expect(htmlErro).toContain(`<p class="erro" role="alert">${fail.error}</p>`)
    }
    expect(g.state.hero.city).toBe('strasbourg')
    expect(g.state.hero.money).toBe(0)
  })

  it('destaca viagem motivada usando diretamente o DiaryStore (g.state.diary)', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A2', {}, rpg)
    askNpcOutOfQuest(g, 'weber', 'Qual livro o Herr Weber procura em Strasbourg?')

    const motives = travelMotives(world, g.city.id, [], g.state.diary)
    expect(motives[0].temPista).toBe(true)
    const html = renderStationHtml(g, world, motives)
    expect(html).toContain('Pista ativa')
    expect(html).toContain('Strasbourg')
  })

  it('volta de Strasbourg para Freiburg de graça com pouco saldo, sem cortesia nem passagem (#597)', () => {
    const { content, map } = world.cities.strasbourg
    const g = newGame(content, map, 'A2', {}, rpg)
    g.state.hero.money = 400
    const html = renderStationHtml(g, world)
    expect(html).not.toContain('retorno de cortesia')
    expect(html).toContain('grátis · instantâneo')
    const ok = requestStationTravel(g, world, 'freiburg')
    expect(ok).toEqual({ ok: true, to: 'freiburg', cityName: 'Freiburg · Münsterplatz' })
    expect(g.state.hero.money).toBe(400)
    expect(g.state.hero.city).toBe('freiburg')
  })
})
