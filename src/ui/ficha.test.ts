import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, step, sayFree, consultWord, saveWordInGame, askNpcOutOfQuest, triggerProfessionAction } from '../core/game.ts'
import { setJob } from '../core/rpg.ts'
import {
  cityChallenges,
  langDisplayName,
  priorities,
  speechLang,
  suggestedReason,
  togglePriority,
} from './pedagogia-bridge.ts'
import { renderSheetHtml } from './ficha.ts'
import { renderCadernoHtml } from './ficha.ts'

describe('ficha do personagem e perfil por idioma (renderSheetHtml)', () => {
  it('mostra "Seu alemão" em Freiburg com todas as 6 habilidades (demonstrado × exposição) e atributos RPG de personagem', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    sayFree(g, 'Ich möchte eine Brezel.', 'fala')
    consultWord(g, 'Tüte', 'desafio', 'Eine Tüte?')
    saveWordInGame(g, 'die Tüte')
    const html = renderSheetHtml(g, { activePriorities: [], now: 2000 })
    expect(html).toContain('Seu alemão')
    expect(html).toContain('Leitura')
    expect(html).toContain('Escuta')
    expect(html).toContain('Fala')
    expect(html).toContain('Escrita')
    expect(html).toContain('Gramática')
    expect(html).toContain('Recuperação de vocabulário')
    expect(html).toContain('<strong>1</strong> demonstrado × <strong>1</strong> exposição')
    expect(html).toContain('Atributos do personagem')
    expect(html).toContain('Personagem · Nível 1')
    expect(html).toContain('Priorizar')
    expect(html).toContain('Revisar vocabulário (1 pendente)')
    expect(html).toContain('alvo-toque')
  })

  it('mostra "Seu francês" em Strasbourg', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A1', {}, rpg)
    const html = renderSheetHtml(g, { activePriorities: [], now: 1000 })
    expect(html).toContain('Seu francês')
    expect(html).not.toContain('Seu alemão')
    expect(html).toContain('Banca da Madame Roux')
  })

  it('mandarim (zh): "Seu mandarim", elo de mandarim no caderno e voz zh-CN (cidade de teste, sem Xi\'an registrada)', () => {
    const g = newGame({ ...freiburg, lang: 'zh' }, freiburgMapa, 'A1', {}, rpg)
    const html = renderSheetHtml(g, { activePriorities: [], now: 1000 })
    expect(html).toContain('Seu mandarim')
    expect(html).not.toContain('Seu alemão')
    expect(renderCadernoHtml(g)).toContain('Elo de mandarim')
    expect(langDisplayName('zh')).toBe('mandarim')
    expect(speechLang('zh')).toBe('zh-CN')
    expect(speechLang(' ZH ')).toBe('zh-CN')
    expect(speechLang('ja')).toBe('ja-JP')
  })

  it('priorizar destaca missões correspondentes sem trancar nenhuma', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', {}, rpg)
    const activePriorities: string[] = []
    const list = priorities(g, activePriorities, 1000)
    const weakness = list.find(p => p.kind === 'fraqueza')!
    togglePriority(activePriorities, weakness.id)
    const html = renderSheetHtml(g, { activePriorities, now: 1000 })
    expect(html).toContain(`data-prio="${weakness.id}" aria-pressed="true"`)
    expect(html).toContain('ficha-missao alvo-toque destaque')
    // Nenhuma missão da cidade fica disabled/trancada.
    const missionButtons = html.match(/<button[^>]*data-open-mission="[^"]+"[^>]*>/g) ?? []
    expect(missionButtons.length).toBe(cityChallenges('freiburg').length)
    for (const btn of missionButtons) expect(btn).not.toContain('disabled')
  })

  it('escapa HTML em campos dinâmicos da ficha', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', {}, rpg)
    g.state.hero.friends['<script>bad</script>'] = 2
    const html = renderSheetHtml(g)
    expect(html).not.toContain('<script>bad</script>')
    expect(html).toContain('&lt;script&gt;bad&lt;/script&gt;')
  })
})

it('interesse não vira motivo de habilidade e uma revisão destaca desafios com o termo vencido', () => {
  const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 })
  saveWordInGame(g, 'die Tüte')
  const items = priorities(g, ['interesse:gastronomia-local', 'revisao:de'], 2000)
  const interest = items.find(p => p.id === 'interesse:gastronomia-local')!
  const review = items.find(p => p.id === 'revisao:de')!
  expect(review.matchingChallengeIds).toEqual(['freiburg-padaria-pedido'])
  expect(suggestedReason([interest], 'freiburg-padaria-pedido')).toBe('interesse')
  expect(suggestedReason([interest, review], 'freiburg-padaria-pedido')).toBe('habilidade')
})

it('mostra procedência e utilidade de itens, memória por NPC, ações das profissões e resumo do Diário separados do idioma', () => {
  const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 5000 }, rpg)
  setJob(g.state.hero, 'gastronomo', rpg)
  const res = triggerProfessionAction(g, 'opa-fabricar-vela', 'opa')
  expect(res.ok).toBe(true)
  askNpcOutOfQuest(g, 'hug', 'Qual livro o Herr Weber procura em Strasbourg?')

  const html = renderSheetHtml(g, { activePriorities: [], now: 6000 })
  // Separação visual explícita entre perfil do idioma e bloco RPG
  expect(html.indexOf('class="idioma-perfil"')).toBeLessThan(html.indexOf('class="ficha-rpg-bloco"'))
  expect(html).toContain('Seu alemão')
  // Procedência e utilidade do item fabricado
  expect(html).toContain('Ersatzsegel aus Holz')
  expect(html).toContain('Origem: Fabricada na bancada da oficina do Opa Schreiner atrás do Münster')
  expect(html).toContain('Utilidade: Peça artesanal da oficina do Opa; uso como reparo do Schiffle ainda não é uma mecânica.')
  // Memória por NPC da cidade atual
  expect(html).toContain('Moradores em Freiburg')
  expect(html).toContain('Opa Schreiner')
  expect(html).toContain('lembra: artesao')
  // Profissões descrevendo ações reais
  expect(html).toContain('Avalia o preço justo')
  expect(html).toContain('Cruza versões entre moradores')
  // Resumo rápido do Diário
  expect(html).toContain('Diário de pistas <small>(1)</small>')
  expect(html).toContain('Herr Weber')
  expect(html).toContain('data-open-diary="1"')
})
