import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, step, sayFree, consultWord, saveWordInGame } from '../core/game.ts'
import { renderDialogHtml } from './hud.ts'
import {
  loadSavedMemory,
  captureMemory,
  savedWords,
  serializeSavedMemory,
  togglePriority,
} from './pedagogia-bridge.ts'

function openLena(level: 'A1' | 'A2' | 'B1') {
  const g = newGame(freiburg, freiburgMapa, level, {}, rpg)
  g.state.player = { ...g.state.lena }
  for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  return g
}

describe('diálogo (renderDialogHtml) nos 3 níveis', () => {
  it('A1: palavras do lexicon são botões tocáveis e tradução aparece direto', () => {
    const g = openLena('A1')
    const html = renderDialogHtml(g)
    expect(html).toContain('class="vocab-alvo alvo-toque"')
    expect(html).toContain('data-vocab="das Boot"')
    expect(html).toContain('aria-label="Consultar vocabulário:')
    expect(html).toContain('<span class="pt">Meu barco! Meu barco!</span>')
    expect(html).not.toContain('class="glosa"')
  })

  it('B1: palavras do lexicon (Schiffle, links) são tocáveis e glosa começa oculta', () => {
    const g = openLena('B1')
    const html = renderDialogHtml(g)
    expect(html).toContain('data-vocab="das Boot"')
    expect(html).toContain('data-vocab="links"')
    expect(html).toContain('class="glosa"')
    expect(html).toContain('<span class="pt" hidden>')
  })

  it('escapa HTML malicioso em falas do diálogo', () => {
    const g = openLena('A1')
    g.state.shown = [{ who: 'lena', de: '<img src=x> Mein Boot!', pt: '<b>tradução</b>' }]
    const html = renderDialogHtml(g)
    expect(html).not.toContain('<img src=x>')
    expect(html).toContain('&lt;img src=x&gt;')
    expect(html).toContain('&lt;b&gt;tradução&lt;/b&gt;')
  })
})

describe('persistência versionada e retrocompatibilidade (freiburg-memoria-v1)', () => {
  it('carrega save antigo sem perder lex, hero, visitas e lenaAmiga', () => {
    const oldSave = JSON.stringify({
      visitas: 3,
      lenaAmiga: true,
      lex: { 'das Boot': { heard: 5, understood: 3, said: 2, last: 12345 } },
      hero: { level: 2, xp: 18, money: 2880, city: 'freiburg', friends: { Lena: 2 } },
    })

    const loaded = loadSavedMemory(oldSave)
    expect(loaded.visitas).toBe(3)
    expect(loaded.lenaAmiga).toBe(true)
    expect(loaded.lex['das Boot'].said).toBe(2)
    expect(loaded.hero?.level).toBe(2)
    expect(loaded.hero?.money).toBe(2880)
    expect(loaded.v).toBe(2)
    expect(loaded.vocab.v).toBe(1)
  })

  it('persiste e recarrega perfil por idioma, prioridades e vocabulário sem duplicar', () => {
    const mem = loadSavedMemory(null, 1000)
    const g = newGame(freiburg, freiburgMapa, 'A2', { profile: mem.profile, vocab: mem.vocab, now: 1000 }, rpg)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    sayFree(g, 'Ich möchte eine Brezel.', 'fala')
    consultWord(g, 'Brezel', 'desafio', 'Eine Brezel?')
    togglePriority(mem.interesses, 'fraqueza:de:escrita')
    saveWordInGame(g, 'die Brezel')
    saveWordInGame(g, 'BREZEL')
    captureMemory(mem, g)
    const raw = serializeSavedMemory(mem)
    const reloaded = loadSavedMemory(raw)
    expect(reloaded.profile.de.fala.demonstrado).toBe(1)
    expect(reloaded.profile.de.vocabulario.demonstrado).toBe(0)
    expect(reloaded.interesses).toContain('fraqueza:de:escrita')
    expect(savedWords(reloaded.vocab, 'de')).toHaveLength(1)
    expect(reloaded.vocab.entries['de:brezel'].recuperacoes).toBe(0)
    expect(reloaded.vocab.entries['de:brezel'].due).toBe(1100)
    expect(loadSavedMemory(serializeSavedMemory(reloaded))).toEqual(reloaded)

  })

  it('trata JSON inválido sem quebrar', () => {
    const loaded = loadSavedMemory('{invalido')
    expect(loaded.visitas).toBe(0)
    expect(loaded.lenaAmiga).toBe(false)
    expect(loaded.v).toBe(2)
    expect(loaded.vocab.v).toBe(1)
  })
})

it('save real legado multilingue mantém herói, amizade, visitas, todos os termos e totais na primeira gravação', () => {
  const hero = newGame(freiburg, freiburgMapa, 'A2', {}, rpg).state.hero
  Object.assign(hero, { level: 5, xp: 32, money: 1234, city: 'strasbourg', items: { brezel: 3 }, friends: { Lena: 2 },
    collection: ['lenda-baechle'], skills: ['orientacao'], jobs: { viajante: 42 } })
  const log = (heard: number, said: number) => ({ heard, understood: 2, said, last: 150 })
  const raw = JSON.stringify({ visitas: 7, lenaAmiga: true, hero, lex: {
    'das Boot': log(3, 1), ' BOOT ': log(4, 2),
    'le croissant': log(6, 4), 'termo antigo fora do catálogo': log(2, 0),
  } })
  const mem = loadSavedMemory(raw, 1000)
  expect(mem.hero).toEqual(hero)
  expect(mem.lex).toEqual(JSON.parse(raw).lex)
  expect(mem.vocab.entries['de:boot']).toMatchObject({ heard: 7, said: 3, recuperacoes: 0, intervaloDias: 0 })
  expect(mem.vocab.entries['fr:croissant']).toMatchObject({ heard: 6, said: 4, recuperacoes: 0 })
  expect(mem.vocab.entries['de:termo antigo fora do catálogo']).toBeDefined()
  expect(mem.profile).toEqual({})
  const g = newGame(freiburg, freiburgMapa, 'A2', { hero: mem.hero, lenaAmiga: mem.lenaAmiga, profile: mem.profile, vocab: mem.vocab, now: 2000 }, rpg)
  const preserved = structuredClone(g.state.vocab)
  captureMemory(mem, g)
  captureMemory(mem, g)
  const restored = loadSavedMemory(serializeSavedMemory(mem))
  expect(restored.vocab).toEqual(preserved)
  expect(restored.visitas).toBe(7)
  expect(restored.lenaAmiga).toBe(true)
  expect(restored.hero).toEqual(hero)
  expect(restored.profile.de.leitura.demonstrado).toBe(0)
})

it('migra a ponte intermediária de UI sem transformar cliques antigos em demonstração ou intervalo', () => {
  const raw = JSON.stringify({
    pedagogia: { v: 1, byLang: { de: { skills: { fala: { demonstrado: 4, exposicao: 6, assistido: 2 } } } },
      activePriorities: ['fraqueza:de:leitura'] },
    vocab: { v: 1, byLang: { de: {
      'das boot': { term: 'das Boot', pt: 'o barco', saved: true, savedAt: 42, context: 'Mein Boot!', assistedLookups: 2, retrievals: 5, exposures: 8, intervalDays: 9, due: 9999 },
    } } },
  })
  const mem = loadSavedMemory(raw, 1000)
  expect(mem.profile.de.fala).toMatchObject({ demonstrado: 0, exposicao: 6 })
  expect(mem.interesses).toContain('fraqueza:de:leitura')
  expect(mem.vocab.entries['de:boot']).toMatchObject({ saved: true, reconhecimentos: 2, said: 5, recuperacoes: 0, intervaloDias: 0 })
  expect(mem.vocab.entries['de:boot'].encontros.some(x => x.contexto.includes('Mein Boot!'))).toBe(true)
  expect(loadSavedMemory(serializeSavedMemory(mem))).toEqual(mem)
})

it('migração da UI intermediária mantém encontros não salvos fora da fila', () => {
  const mem = loadSavedMemory(JSON.stringify({
    lex: { 'das Boot': { heard: 8, understood: 4, said: 2, last: 5 } },
    vocab: { v: 1, byLang: { de: { boot: { term: 'das Boot', pt: 'o barco', saved: false, exposures: 14 } } } },
  }), 1000)
  expect(mem.vocab.entries['de:boot']).toMatchObject({ heard: 8, said: 2, saved: false })
  expect(savedWords(mem.vocab, 'de')).toEqual([])
})
