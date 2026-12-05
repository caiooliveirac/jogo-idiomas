import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, step } from '../core/game.ts'
import { renderDialogHtml } from './hud.ts'
import {
  loadSavedMemory,
  recordSkillEvidence,
  saveWord,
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
    expect(loaded.pedagogia.v).toBe(1)
    expect(loaded.vocab.v).toBe(1)
  })

  it('persiste e recarrega perfil por idioma, prioridades e vocabulário sem duplicar', () => {
    const mem = loadSavedMemory(null)
    recordSkillEvidence(mem.pedagogia, 'de', 'escuta', false)
    recordSkillEvidence(mem.pedagogia, 'fr', 'fala', true)
    togglePriority(mem.pedagogia, 'fraqueza:de:escrita')
    saveWord(mem.vocab, 'de', { de: 'die Brezel', pt: 'o pretzel' }, { context: 'Eine Brezel?' }, 1000)
    saveWord(mem.vocab, 'de', { de: 'die Brezel', pt: 'o pretzel' }, { context: 'Eine Brezel?' }, 2000)

    const raw = serializeSavedMemory(mem)
    const reloaded = loadSavedMemory(raw)
    expect(reloaded.pedagogia.byLang.de.skills.escuta.demonstrado).toBe(1)
    expect(reloaded.pedagogia.byLang.fr.skills.fala.assistido).toBe(1)
    expect(reloaded.pedagogia.activePriorities).toContain('fraqueza:de:escrita')
    expect(savedWords(reloaded.vocab, 'de')).toHaveLength(1)
  })

  it('trata JSON inválido sem quebrar', () => {
    const loaded = loadSavedMemory('{invalido')
    expect(loaded.visitas).toBe(0)
    expect(loaded.lenaAmiga).toBe(false)
    expect(loaded.pedagogia.v).toBe(1)
    expect(loaded.vocab.v).toBe(1)
  })
})
