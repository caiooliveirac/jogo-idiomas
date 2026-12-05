import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import {
  addQuestEvidence,
  addQuestSavedWord,
  challengeById,
  cityChallenges,
  computePedagogicalReward,
  createQuestEvidence,
} from './pedagogia-bridge.ts'
import { formatForecastDots, renderEvidenceCard, renderForecastCard, renderSessionEvidenceSummary } from './missao.ts'

describe('cartão de missão: previsão antes e evidência depois', () => {
  it('formata a previsão por habilidade em bolinhas legíveis em uma olhada', () => {
    const barco = challengeById('barco-lena')!
    const dots = formatForecastDots(barco.forecast)
    expect(dots.text).toBe('Escuta ●●● · Fala ●●○ · Vocabulário ●●○ · Leitura ●○○')
    expect(dots.aria).toContain('Escuta 3 de 3')
    expect(dots.aria).toContain('Leitura 1 de 3')
  })

  it('renderiza o cartão de previsão antes do barco com motivo, palavras tocáveis e sem trancar missões', () => {
    const barco = challengeById('barco-lena')!
    const html = renderForecastCard({
      challenge: barco,
      level: 'B1',
      lexicon: freiburg.lexicon,
      reason: 'habilidade',
      highlighted: true,
      priorityLabels: ['Fortalecer Escuta'],
      allChallenges: cityChallenges('freiburg'),
      doneFlags: [],
    })
    expect(html).toContain('O barquinho da Lena')
    expect(html).toContain('Escuta ●●●')
    expect(html).toContain('Escolher por interesse')
    expect(html).toContain('Fortalecer habilidade')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Combina com sua prioridade: Fortalecer Escuta')
    expect(html).toContain('XP é do personagem · evidência é do idioma')
    expect(html).toContain('class="vocab-alvo alvo-toque"')
    expect(html).toContain('data-vocab="das Boot"')
    expect(html).toContain('nenhuma aventura fica trancada')
    expect(html).not.toContain('disabled')
  })

  it('renderiza o resumo de evidências separando sem ajuda, com ajuda, palavras salvas e XP do personagem', () => {
    const padaria = challengeById('padaria-hug')!
    const ev = createQuestEvidence(padaria.id, 'de', 'interesse')
    addQuestEvidence(ev, { skill: 'leitura', detail: 'Entendeu que die Brezel acabou', assisted: false })
    addQuestEvidence(ev, { skill: 'vocabulario', detail: 'Consultou die Tüte no painel', assisted: true, assistKind: 'painel' })
    addQuestSavedWord(ev, { term: 'die Tüte', pt: 'o saquinho' })

    const html = renderEvidenceCard({
      challenge: padaria,
      evidence: ev,
      lexicon: freiburg.lexicon,
      nextChallenge: challengeById('corrida-baechle'),
    })
    expect(html).toContain('Padaria da Frau Hug')
    expect(html).toContain('Demonstrado sem ajuda')
    expect(html).toContain('Com ajuda')
    expect(html).toContain('Palavras salvas')
    expect(html).toContain('die Tüte')
    expect(html).toContain('consulta no painel')
    expect(html).toContain('XP é do personagem · evidência é do idioma')
    expect(html).toContain('alvo-toque')
  })

  it('não converte conclusão só com ajuda em evidência autônoma na recompensa pedagógica', () => {
    const ev = createQuestEvidence('padaria-hug', 'de', 'habilidade')
    addQuestEvidence(ev, { skill: 'leitura', detail: 'Abriu tradução da fala', assisted: true, assistKind: 'glosa' })

    const reward = computePedagogicalReward(ev)
    expect(reward.autonomousCount).toBe(0)
    expect(reward.assistedCount).toBe(1)
    expect(reward.headline).toContain('só exposição')
    expect(reward.detail).toContain('não gera evidência autônoma')
  })

  it('renderiza resumo consolidado da sessão escapando termos', () => {
    const ev = createQuestEvidence('barco-lena', 'de')
    addQuestEvidence(ev, { skill: 'escuta', detail: 'Pegou o barco', assisted: false })
    const html = renderSessionEvidenceSummary([ev], 'de', [{ term: '<b>das Boot</b>', pt: 'o barco' }])
    expect(html).toContain('Evidências no seu alemão')
    expect(html).toContain('&lt;b&gt;das Boot&lt;/b&gt;')
    expect(html).not.toContain('<b>das Boot</b>')
  })
})
