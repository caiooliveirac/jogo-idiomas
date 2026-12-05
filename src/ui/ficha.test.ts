import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame } from '../core/game.ts'
import {
  cityChallenges,
  createProfileStore,
  createVocabStore,
  priorities,
  recordSkillEvidence,
  saveWord,
  togglePriority,
} from './pedagogia-bridge.ts'
import { renderSheetHtml } from './ficha.ts'

describe('ficha do personagem e perfil por idioma (renderSheetHtml)', () => {
  it('mostra "Seu alemão" em Freiburg com todas as 6 habilidades (demonstrado × exposição) e atributos RPG de personagem', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    const profile = createProfileStore()
    const vocab = createVocabStore()
    recordSkillEvidence(profile, 'de', 'escuta', false)
    recordSkillEvidence(profile, 'de', 'escuta', true)
    recordSkillEvidence(profile, 'de', 'leitura', false)
    saveWord(vocab, 'de', { de: 'die Tüte', pt: 'o saquinho' }, { context: 'Eine Tüte?' }, 1000)

    const html = renderSheetHtml(g, { profile, vocab, now: 2000 })
    expect(html).toContain('Seu alemão')
    expect(html).toContain('Leitura')
    expect(html).toContain('Escuta')
    expect(html).toContain('Fala')
    expect(html).toContain('Escrita')
    expect(html).toContain('Gramática')
    expect(html).toContain('Recuperação de vocabulário')
    expect(html).toContain('<strong>1</strong> demonstrado × <strong>2</strong> exposição')
    expect(html).toContain('Atributos do personagem')
    expect(html).toContain('Personagem · Nível 1')
    expect(html).toContain('Priorizar')
    expect(html).toContain('Revisar vocabulário (1 pendente)')
    expect(html).toContain('alvo-toque')
  })

  it('mostra "Seu francês" em Strasbourg', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A1', {}, rpg)
    const html = renderSheetHtml(g, { profile: createProfileStore(), vocab: createVocabStore(), now: 1000 })
    expect(html).toContain('Seu francês')
    expect(html).not.toContain('Seu alemão')
    expect(html).toContain('Banca da Madame Roux')
  })

  it('priorizar destaca missões correspondentes sem trancar nenhuma', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', {}, rpg)
    const profile = createProfileStore()
    const vocab = createVocabStore()
    const list = priorities(profile, vocab, 'de', cityChallenges('freiburg'), 1000)
    const weakness = list.find(p => p.kind === 'fraqueza')!
    togglePriority(profile, weakness.id)

    const html = renderSheetHtml(g, { profile, vocab, now: 1000 })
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
