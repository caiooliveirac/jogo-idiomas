import { describe, expect, it } from 'vitest'
import { newGame, step, sayFree, choose, visibleChoices, saveWordInGame, consultWord } from '../core/game.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { DESAFIO_BARCO, DESAFIO_PADARIA } from '../content/desafios.ts'
import { freiburg } from '../content/freiburg.ts'
import {
  challengeForecast,
  questEvidence,
  challengeById,
  cityChallenges,
  cityDestinations,
  computePedagogicalReward,
} from './pedagogia-bridge.ts'
import { formatForecastDots, renderEvidenceCard, renderForecastCard, renderSessionEvidenceSummary } from './missao.ts'

describe('cartão de missão: previsão antes e evidência depois', () => {
  it('formata a previsão por habilidade em bolinhas legíveis em uma olhada', () => {
    const barco = DESAFIO_BARCO
    const dots = formatForecastDots(challengeForecast(barco, 'A2').porSkill)
    expect(dots.text).toBe('Leitura ●●● · Vocabulário ●●○')
    expect(dots.aria).toContain('Leitura 3 de 3')
    expect(dots.aria).toContain('Vocabulário 2 de 3')
  })

  it('renderiza o cartão de previsão antes do barco com motivo, palavras tocáveis e sem trancar missões', () => {
    const barco = DESAFIO_BARCO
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
    expect(html).toContain('Leitura ●●●')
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
    const padaria = DESAFIO_PADARIA
    const g = newGame(freiburg, freiburgMapa, 'B1')
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    sayFree(g, 'Ich möchte eine Laugenstange.')
    consultWord(g, 'Tüte', 'desafio', 'die Tüte')
    saveWordInGame(g, 'die Tüte')
    const ev = questEvidence(g, padaria)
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
    const g = newGame(freiburg, freiburgMapa, 'B1')
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    const ev = questEvidence(g, DESAFIO_PADARIA, 'habilidade')
    const reward = computePedagogicalReward(ev)
    expect(reward.autonomousCount).toBe(0)
    expect(reward.assistedCount).toBe(2)
    expect(reward.headline).toContain('só exposição')
    expect(g.state.profile.de.leitura.demonstrado).toBe(0)
  })

  it('renderiza resumo consolidado da sessão escapando termos', () => {
    const ev = questEvidence(newGame(freiburg, freiburgMapa, 'B1'), DESAFIO_BARCO)
    const html = renderSessionEvidenceSummary([ev], 'de', [{ term: '<b>das Boot</b>', pt: 'o barco' }])
    expect(html).toContain('Evidências no seu alemão')
    expect(html).toContain('&lt;b&gt;das Boot&lt;/b&gt;')
    expect(html).not.toContain('<b>das Boot</b>')
  })
})

it('flags de conclusão e XP isolados não geram recompensa nos cartões', () => {
  const g = newGame(freiburg, freiburgMapa, 'B1')
  g.state.flags.push('devolvido', 'padaria', 'item:Laugenstange', 'venceu')
  g.state.hero.xp = 200
  const ev = questEvidence(g, DESAFIO_PADARIA)
  expect(computePedagogicalReward(ev)).toMatchObject({ autonomousCount: 0, assistedCount: 0 })
  expect(renderEvidenceCard({ challenge: DESAFIO_PADARIA, evidence: ev, lexicon: freiburg.lexicon })).toContain('Sem evidência observável')
})

it('o cartão usa o mesmo contrato do núcleo e não promete iniciar corrida antes do reencontro', () => {
  const corrida = challengeById('corrida-baechle')!
  const html = renderForecastCard({ challenge: corrida, level: 'B1', lexicon: freiburg.lexicon, reason: 'interesse', highlighted: false })
  expect(html).toContain('depois do barco e da padaria')
  expect(html).not.toContain('data-missao-action="start"')
  expect(renderForecastCard({ challenge: corrida, level: 'B1', lexicon: freiburg.lexicon, reason: 'interesse', highlighted: false, doneFlags: ['devolvido', 'padaria', 'reencontro'] })).toContain('data-missao-action="start"')
  expect(cityChallenges('freiburg')).toBe(freiburg.challenges)
})

it('desafio concluído oferece Ver evidências e ir para a próxima missão pendente (sem reempurrar o barco)', () => {
  const html = renderForecastCard({
    challenge: DESAFIO_BARCO,
    level: 'A2',
    lexicon: freiburg.lexicon,
    reason: 'interesse',
    highlighted: false,
    allChallenges: cityChallenges('freiburg'),
    doneFlags: ['devolvido'],
    cityName: freiburg.name,
    destinations: cityDestinations('freiburg'),
  })
  expect(html).toContain('✓ O barquinho da Lena')
  expect(html).toContain('data-missao-action="evidence"')
  expect(html).toContain('Ver evidências')
  expect(html).toContain('Próxima: Padaria da Frau Hug')
  expect(html).not.toContain('data-missao-action="start"')
})

it('quando todas as missões da cidade terminam, mostra conclusão e oferece estação/Strasbourg, evidências e nova visita', () => {
  const html = renderForecastCard({
    challenge: challengeById('corrida-baechle')!,
    level: 'A2',
    lexicon: freiburg.lexicon,
    reason: 'interesse',
    highlighted: false,
    allChallenges: cityChallenges('freiburg'),
    doneFlags: ['devolvido', 'padaria', 'venceu'],
    cityName: freiburg.name,
    destinations: cityDestinations('freiburg'),
  })
  expect(html).toContain('Todas as missões de Freiburg concluídas!')
  expect(html).toContain('data-missao-action="station"')
  expect(html).toContain('Strasbourg')
  expect(html).toContain('data-missao-action="evidence"')
  expect(html).toContain('data-missao-action="new-visit"')
  expect(html).toContain('Explorar livremente')
  expect(html).not.toContain('data-missao-action="start"')
})
