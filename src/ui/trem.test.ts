import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, askNpcOutOfQuest } from '../core/game.ts'
import { LEVELS } from '../core/types.ts'
import { travelMotives, type TravelMotiveView } from '../core/world.ts'
import { renderStationHtml, requestStationTravel } from './trem.ts'

describe('painel da estação (renderStationHtml e requestStationTravel)', () => {
  it('destaca a pista ativa com cidade, país, idioma, tempo, preço e aviso de viagem livre', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', {}, rpg)
    g.state.flags.push('pista:strasbourg-livro')

    const motives = travelMotives(world, 'freiburg', g.state.flags)
    const html = renderStationHtml(g, world, motives)

    expect(html).toContain('Strasbourg · Place de la Cathédrale')
    expect(html).toContain('França')
    expect(html).toContain('francês (fr)')
    expect(html).toContain('80 min')
    expect(html).toContain('19,90 €')
    expect(html).toContain('Pista ativa')
    expect(html).toContain('Pista do Herr Weber: livro raro com Henri na Maison Kammerzell')
    expect(html).toContain('class="destino com-pista"')
    expect(html).toContain('data-pista-ativa="true"')
    expect(html).toContain('Viagem livre em qualquer nível (A1, A2 ou B1)')
    expect(html).not.toContain('disabled')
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

  it('recusa com mensagem limpa quando falta dinheiro e permite viajar quando há saldo', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', {}, rpg)
    g.state.hero.money = 500

    const fail = requestStationTravel(g, world, 'strasbourg')
    expect(fail.ok).toBe(false)
    if (!fail.ok) {
      expect(fail.error).toMatch(/Não dá: faltam 14,90 €\./)
      const htmlErro = renderStationHtml(g, world, undefined, fail.error)
      expect(htmlErro).toContain('<p class="erro" role="alert">Não dá: faltam 14,90 €.</p>')
    }
    expect(g.state.hero.city).toBe('freiburg')

    // Com dinheiro suficiente em A1 (sem bloqueio por nível CEFR), embarca normalmente
    g.state.hero.money = 3000
    const ok = requestStationTravel(g, world, 'strasbourg')
    expect(ok).toEqual({ ok: true, to: 'strasbourg', cityName: 'Strasbourg · Place de la Cathédrale' })
    expect(g.state.hero.city).toBe('strasbourg')
    expect(g.state.hero.money).toBe(3000 - 1990)
    expect(g.state.events.some(e => e.kind === 'money')).toBe(true)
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

  it('mostra retorno de cortesia em Strasbourg quando falta saldo para voltar a Freiburg (regra 12)', () => {
    const { content, map } = world.cities.strasbourg
    const g = newGame(content, map, 'A2', {}, rpg)
    g.state.hero.money = 400
    const html = renderStationHtml(g, world)
    expect(html).toContain('retorno de cortesia')
    const ok = requestStationTravel(g, world, 'freiburg')
    expect(ok).toEqual({ ok: true, to: 'freiburg', cityName: 'Freiburg · Münsterplatz' })
    expect(g.state.hero.money).toBe(400)
    expect(g.state.hero.city).toBe('freiburg')
  })
})
