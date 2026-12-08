import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  askNpcOutOfQuest, newGame, step, sayFree, choose, visibleChoices, saveWordInGame, consultWord, focusNpc,
} from '../core/game.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { DESAFIO_BARCO, DESAFIO_PADARIA } from '../content/desafios.ts'
import { freiburg } from '../content/freiburg.ts'
import {
  captureMemory,
  challengeForecast,
  cityNpcStatuses,
  loadSavedMemory,
  questEvidence,
  challengeById,
  cityChallenges,
  cityDestinations,
  computePedagogicalReward,
  resetCityVisit,
  type ChallengeDef,
} from './pedagogia-bridge.ts'
import { cidadeSintetica, desafioSintetico, mapaSintetico } from './cidade-sintetica.fixture.ts'
import {
  CITY_BOARD_PAGE_SIZE, formatForecastDots, missionBadgeText, renderCityBoardHtml, renderEvidenceCard, renderForecastCard,
  renderSessionEvidenceSummary,
} from './missao.ts'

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

it('quadro de escolha livre lista todos os NPCs simultâneos com status, afinidade e botão de foco', () => {
  const g = newGame(freiburg, freiburgMapa, 'A2')
  g.state.flags.push('hanna:feito', 'hanna:desconto')
  g.state.completedStorylets.push('hanna-feira')
  g.state.npcMemory.hanna = { affinity: 2, tags: ['cortes'], priceDelta: -50, clues: [], completed: ['hanna-feira'], interactions: 2 }
  g.state.activeNpcFocus = 'jonas'

  const statuses = cityNpcStatuses(g)
  expect(statuses.map(s => s.npcId)).toEqual(['lena', 'hug', 'jonas', 'mia', 'hoffmann', 'yilmaz', 'meier', 'joris', 'sommer', 'lenz', 'seidel', 'nico', 'selin', 'haruto', 'hanna', 'opa', 'klara', 'lukas', 'weber']) // haruto: entrada de Kyoto em Freiburg (main)
  const html = renderForecastCard({
    challenge: challengeById('freiburg-jonas-versao')!,
    level: 'A2',
    lexicon: freiburg.lexicon,
    reason: 'interesse',
    highlighted: false,
    allChallenges: cityChallenges('freiburg'),
    doneFlags: g.state.flags,
    npcStatuses: statuses,
    activeNpcFocus: g.state.activeNpcFocus,
  })
  expect(html).toContain('Moradores disponíveis agora')
  expect(html).toContain('data-missao-action="focus-npc" data-npc="jonas"')
  expect(html).toContain('data-missao-action="focus-npc" data-npc="hanna"')
  expect(html).toContain('Seguindo até Jonas')
  expect(html).toContain('Concluído · ♥2 · desconto ativo')
  expect(html).not.toContain('disabled')
})

describe('Quadro Não Linear da Cidade (renderCityBoardHtml — issue #28 e #743)', () => {
  it('Freiburg exibe 6–7 opções na visão inicial priorizando andamento/foco, expande sob demanda e preserva filtros', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true }, rpg)
    askNpcOutOfQuest(g, 'weber', 'Qual livro o Herr Weber procura em Strasbourg?')

    const initialHtml = renderCityBoardHtml({ game: g, filterMode: 'todos' })
    const initialOptions = initialHtml.match(/class="quadro-opcao /g) ?? []
    expect(initialOptions.length).toBeGreaterThanOrEqual(6)
    expect(initialOptions.length).toBeLessThanOrEqual(7)
    expect(initialOptions).toHaveLength(CITY_BOARD_PAGE_SIZE)
    expect(initialHtml).toContain('19 opções abertas agora') // 18 da #21 + Haruto (main)
    expect(initialHtml).toContain('Todos (19)')
    expect(initialHtml).toContain('Mostrando 6 de 19 opções')
    expect(initialHtml).toContain('data-board-more="12"')
    expect(initialHtml).toContain('Mostrar mais (+6)')
    expect(initialHtml).toContain('data-board-more="19"')
    expect(initialHtml).toContain('Por interesse')
    expect(initialHtml).toContain('Por habilidade')
    expect(initialHtml).toContain('Por NPC')
    // Herr Weber está em andamento (no fim da lista original), então sobe para o 1º lote
    expect(initialHtml).toContain('Ir até Herr Weber')
    expect(initialHtml).toContain('Em andamento')
    expect(initialHtml).not.toContain('disabled')

    // Expansão mostra as demais opções e oferece recolher
    const expandedHtml = renderCityBoardHtml({ game: g, filterMode: 'todos', visibleCount: 19 })
    expect(expandedHtml.match(/class="quadro-opcao /g) ?? []).toHaveLength(19)
    expect(expandedHtml).toContain('Ir até Opa Schreiner')
    expect(expandedHtml).toContain('Ir até Klara')
    expect(expandedHtml).toContain('Ir até Lukas')
    expect(expandedHtml).toContain('Ir até Hanna')
    expect(expandedHtml).toContain('Mostrar menos')

    // Filtros continuam buscando em todas as 19 opções da cidade
    const byInterest = renderCityBoardHtml({ game: g, filterMode: 'interesse', filterValue: 'viagem' })
    expect(byInterest).toContain('Encomenda rara do Herr Weber')
    expect(byInterest).not.toContain('Placas do Historisches Kaufhaus')

    const bySkill = renderCityBoardHtml({ game: g, filterMode: 'habilidade', filterValue: 'fala' })
    expect(bySkill).toContain('Padaria da Frau Hug')
    expect(bySkill).toContain('Especiarias e mel no Kornhaus')

    const byNpc = renderCityBoardHtml({ game: g, filterMode: 'npc', filterValue: 'opa' })
    expect(byNpc).toContain('Oficina do Opa Schreiner')
    expect(byNpc).not.toContain('Padaria da Frau Hug')

    const dest = focusNpc(g, 'weber')
    expect(dest).toEqual(freiburg.npcs.find(n => n.id === 'weber')!.at)
    expect(g.state.activeNpcFocus).toBe('weber')
  })

  it('prioriza foco, em andamento e destacadas antes de disponíveis e concluídas no 1º lote', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true }, rpg)
    g.state.flags.push('devolvido', 'padaria')
    g.state.activeNpcFocus = 'opa'
    askNpcOutOfQuest(g, 'weber', 'Onde fica o livro?')
    const klaraChallenge = freiburg.challenges!.find(c => c.contexto.npc === 'klara')!

    const html = renderCityBoardHtml({
      game: g,
      highlightedChallengeIds: new Set([klaraChallenge.id]),
    })
    const npcs = [...html.matchAll(/<article class="quadro-opcao [^"]*" data-npc="([^"]+)"/g)].map(m => m[1])
    expect(npcs).toHaveLength(CITY_BOARD_PAGE_SIZE)
    expect(npcs[0]).toBe('opa') // foco ativo
    expect(npcs[1]).toBe('weber') // em andamento
    expect(npcs[2]).toBe('klara') // destacada
    expect(npcs).not.toContain('lena') // concluída fica atrás das abertas
  })

  it('Strasbourg mostra 6 moradores e até um ponto na visão inicial, expandindo o quadro completo', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A1', { freeExplore: true }, rpg)
    const initial = renderCityBoardHtml({ game: g, filterMode: 'todos' })
    const initialOptions = initial.match(/class="quadro-opcao /g) ?? []
    expect(initialOptions).toHaveLength(CITY_BOARD_PAGE_SIZE)
    expect(initial).toContain('11 opções abertas agora')
    const totalCards = (html: string) => (html.match(/<article class="quadro-opcao(?: |")/g) ?? []).length
    const html = renderCityBoardHtml({ game: g, filterMode: 'todos', visibleCount: 100 })
    const total = totalCards(html)
    const displayed = totalCards(initial)
    expect(displayed).toBeGreaterThanOrEqual(6)
    expect(displayed).toBeLessThanOrEqual(7)
    expect(initial).toContain(`Mostrando ${displayed} de ${total} opções`)
    expect(initial).toContain(`Mostrar mais (+${Math.min(CITY_BOARD_PAGE_SIZE, total - displayed)})`)

    const optionMatches = html.match(/class="quadro-opcao /g) ?? []
    expect(optionMatches).toHaveLength(11)
    expect(html).toContain('Ir até Mathis')
    expect(html).toContain('Ir até Lucie')
    expect(html).toContain('Ir até Bastien')
    expect(html).toContain('Ir até Odile')
    expect(html).toContain('Ir até Colette')
    expect(html).toContain('Ir até Étienne')
    expect(html).toContain('Ir até Marguerite')
    expect(html).toContain('Ir até Madame Roux')
    expect(html).toContain('Ir até Henri')
    expect(html).toContain('Ir até Camille')
    expect(html).toContain('Ir até Théo')
    expect(html).not.toContain('disabled')
  })

  it('o bis aparece como ponto de exploração próprio, não como segundo Théo, e tem previsão/rota nos filtros', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A2', { freeExplore: true }, rpg)
    const all = renderCityBoardHtml({ game: g, visibleCount: 20 })
    expect(all.match(/<article[^>]*data-npc="theo"/g)).toHaveLength(1)
    expect(all.match(/<article[^>]*data-spot="estojo-ill"/g)).toHaveLength(1)
    expect(all).toContain('data-board-preview="strasbourg-theo-bis"')
    expect(all).toContain('data-board-goto="estojo-ill"')
    expect(renderCityBoardHtml({ game: g, filterMode: 'interesse', filterValue: 'musica-ill' })).toContain('data-spot="estojo-ill"')
    expect(renderCityBoardHtml({ game: g, filterMode: 'npc', filterValue: 'theo' })).toContain('data-spot="estojo-ill"')
    expect(renderCityBoardHtml({ game: g, filterMode: 'npc', filterValue: 'henri' })).not.toContain('data-spot="estojo-ill"')
    expect(focusNpc(g, 'estojo-ill')).toEqual(strasbourg.spots![0].at)
    for (let i = 0; i < 3600 && g.state.phase === 'explorar'; i++) step(g, 1 / 30)
    expect(g.state.talking).toBe('estojo-ill')
  })

  it('vários pontos de exploração compartilham a paginação, sem furar o lote inicial de sete', () => {
    const spot = strasbourg.spots![0]
    const cidade = { ...strasbourg, spots: Array.from({ length: 4 }, (_, i) => ({
      ...spot, id: `spot-teste-${i}`, entries: [{ node: spot.entries[0].node }],
    })) }
    const g = newGame(cidade, strasbourgMapa, 'A1', { freeExplore: true }, rpg)
    const inicial = renderCityBoardHtml({ game: g })
    const contar = (html: string) => (html.match(/<article class="quadro-opcao(?: |")/g) ?? []).length
    expect(contar(inicial)).toBe(7)
    expect(inicial).toContain('Mostrando 7 de 15 opções')
    expect(inicial).toContain('data-board-more="13"')
    const expandido = renderCityBoardHtml({ game: g, visibleCount: 15 })
    expect(contar(expandido)).toBe(15)
    expect(expandido).toContain('Mostrando todas as 15 opções')
    const extras = renderCityBoardHtml({ game: g, ordersHtml: '<p>Encomenda</p>', discoveriesHtml: '<p>Descoberta</p>' })
    expect(extras).toContain('<details><summary class="alvo-toque">Mais encomendas</summary>')
    expect(extras).toContain('<details><summary class="alvo-toque">Mais descobertas</summary>')
  })

  it('selo de novidade formata contagem e entrada na cidade não abre #missao sozinho (#743)', () => {
    expect(missionBadgeText(0)).toBe('')
    expect(missionBadgeText(1)).toBe('1')
    expect(missionBadgeText(9)).toBe('9')
    expect(missionBadgeText(10)).toBe('9+')

    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain('id="missaoHud" class="alvo-toque"')
    expect(html).toContain('id="missaoBtn" class="alvo-toque"')
    expect(html.match(/class="missao-badge" hidden/g)).toHaveLength(2)

    const main = readFileSync('src/main.ts', 'utf8')
    expect(main).not.toContain('if (!bot) showForecast()')
    expect(main).toContain('onMissionNotice:')
    expect(main).toContain('limparNovidadeMissao()')
    expect(main).toContain('conversaLivreAutoral(')
  })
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
  const all = cityChallenges('freiburg')
  const allDoneFlags = all.flatMap(c => c.contexto.fimFlags?.[0] ? [c.contexto.fimFlags[0]] : [])
  const html = renderForecastCard({
    challenge: challengeById('corrida-baechle')!,
    level: 'A2',
    lexicon: freiburg.lexicon,
    reason: 'interesse',
    highlighted: false,
    allChallenges: all,
    doneFlags: allDoneFlags,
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

describe('portabilidade do quadro, dos cartões e da nova visita (#622)', () => {
  it('cidade sintética mínima: quadro e cartão funcionam sem nenhum campo de Freiburg', () => {
    const g = newGame(cidadeSintetica, mapaSintetico, 'A1', { freeExplore: true }, rpg)
    const statuses = cityNpcStatuses(g)
    expect(statuses.map(s => s.npcId)).toEqual(['zia'])
    const board = renderCityBoardHtml({ game: g })
    expect(board).toContain('Todos (1)')
    expect(board).toContain('Ir até Zia')
    expect(board).not.toContain('Lena')
    expect(board).not.toContain('Kaufhaus')
    const card = renderForecastCard({
      challenge: desafioSintetico, level: 'A1', lexicon: cidadeSintetica.lexicon,
      reason: 'interesse', highlighted: false, doneFlags: [],
    })
    expect(card).toContain('Cumprimento na praça')
    expect(card).toContain('data-missao-action="start"')
    expect(card).not.toContain('reencontro')
    expect(card).not.toContain('barquinho')
    const concluido = renderForecastCard({
      challenge: desafioSintetico, level: 'A1', lexicon: cidadeSintetica.lexicon,
      reason: 'interesse', highlighted: false, doneFlags: ['zia:feito'],
    })
    expect(concluido).toContain('data-missao-action="evidence"')
  })

  it('espera declarativa (aguardando) trava o início sem conhecer o ID da missão', () => {
    const comEspera = { ...desafioSintetico, aguardando: { flag: 'zia:convite', texto: 'Zia espera o convite da praça.' } } as ChallengeDef
    const esperando = renderForecastCard({
      challenge: comEspera, level: 'A1', lexicon: cidadeSintetica.lexicon,
      reason: 'interesse', highlighted: false, doneFlags: [],
    })
    expect(esperando).toContain('Zia espera o convite da praça.')
    expect(esperando).not.toContain('data-missao-action="start"')
    const liberado = renderForecastCard({
      challenge: comEspera, level: 'A1', lexicon: cidadeSintetica.lexicon,
      reason: 'interesse', highlighted: false, doneFlags: ['zia:convite'],
    })
    expect(liberado).toContain('data-missao-action="start"')
  })

  it('atividade em andamento marca o cartão do participante no quadro (sem checagem por nome)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true }, rpg)
    g.state.boat = 'fugindo'
    const html = renderCityBoardHtml({ game: g })
    expect(html).toMatch(/status-em-andamento[^"]*"[^>]*data-npc="lena"/)
  })

  it('nova visita em Strasbourg preserva Théo (flags, evidências, assists e nós) e solta o resto', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A2', { freeExplore: true, now: 1000 }, rpg)
    g.state.flags.push('theo', 'theo:ouviu', 'theo:bis-concluido', 'roux')
    g.state.attemptedNodes.push('strasbourg:theo_bis', 'strasbourg:roux_oi')
    g.state.challengeAssists['strasbourg-theo-bis'] = ['glosa']
    g.state.challengeAssists['banca-roux'] = ['glosa']
    g.state.evidence.push({ challengeId: 'strasbourg-theo-bis', lang: 'fr', skill: 'escuta', ok: true, firstTry: true, assists: ['nenhuma'], t: 1 })
    g.state.evidence.push({ challengeId: 'banca-roux', lang: 'fr', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 2 })
    const mem = loadSavedMemory(null, 1000)
    captureMemory(mem, g)
    const fresh = resetCityVisit(mem, 'strasbourg')
    const flags = fresh.progresso.strasbourg!.flags
    expect(flags).toEqual(expect.arrayContaining(['theo', 'theo:ouviu', 'theo:bis-concluido', 'theo:bis-recompensado']))
    expect(flags).not.toContain('roux')
    expect(fresh.progresso.strasbourg!.evidence.map(e => e.challengeId)).toEqual(['strasbourg-theo-bis'])
    expect(fresh.world!.strasbourg!.attemptedNodes).toEqual(['strasbourg:theo_bis'])
    expect(fresh.world!.strasbourg!.challengeAssists).toEqual({ 'strasbourg-theo-bis': ['glosa'] })
  })

  it('nova visita em cidade sintética limpa o percurso sem exigir flags ou estado de barco', () => {
    const g = newGame(cidadeSintetica, mapaSintetico, 'A1', { now: 1000 }, rpg)
    g.state.flags.push('zia:feito', 'pista:vila')
    const mem = loadSavedMemory(null, 1000)
    captureMemory(mem, g)
    const fresh = resetCityVisit(mem, 'vila-sintetica')
    expect(fresh.progresso['vila-sintetica']?.flags).toEqual(['pista:vila'])
    expect(fresh.progresso['vila-sintetica']?.flags).not.toContain('zia:feito')
    expect(fresh.world?.['vila-sintetica']?.flags ?? []).not.toContain('theo')
    expect(fresh.hero).toEqual(mem.hero)
    expect(fresh.vocab).toEqual(mem.vocab)
  })
})
