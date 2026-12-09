import { describe, expect, it, vi } from 'vitest'
import { BASE_CONHECIMENTO as rawBase } from '../core/conhecimento-partes.ts'
import { askGuide, askNpc, parseKnowledgeBase, suggestedQuestions } from '../core/conhecimento.ts'
import { addDiaryEntry, emptyDiary, type DiaryStore } from '../core/diario.ts'
import { answerGuideQuestion, createGuideController, renderGuidePanelHtml, renderNpcAskHtml } from './guia.ts'

const base = parseKnowledgeBase(rawBase)

describe('UI do Guia/FAQ, Diário e Perguntar fora de missão (src/ui/guia.ts)', () => {
  it('renderiza abas Guia / FAQ e Diário com perguntas sugeridas e alvos de toque >= 44px (alvo-toque)', () => {
    const suggestions = suggestedQuestions(base, 'freiburg', undefined, [], 4)
    const answer = askGuide(base, 'freiburg', 'Qual livro o Herr Weber procura em Strasbourg?', 'A2')
    let diary = emptyDiary()
    diary = addDiaryEntry(diary, answer.clue!, 1000)

    const guideHtml = renderGuidePanelHtml({
      cityId: 'freiburg',
      cityName: 'Freiburg · Münsterplatz',
      lang: 'de',
      level: 'A2',
      tab: 'guia',
      query: 'livro weber',
      suggestions,
      lastAnswer: answer,
      diary,
    })

    expect(guideHtml).toContain('data-guia-tab="guia" aria-selected="true"')
    expect(guideHtml).toContain('data-guia-tab="diario" aria-selected="false"')
    expect(guideHtml).toContain('Diário (1)')
    expect(guideHtml).toContain('class="guia-sugestao alvo-toque"')
    expect(guideHtml).toContain('class="guia-enviar alvo-toque"')
    expect(guideHtml).toContain('Anotado no Diário:')
    expect(guideHtml).toContain('Buchhandlung Weber')
    expect(guideHtml).toContain('data-guia-goto-npc="weber"')

    const diaryHtml = renderGuidePanelHtml({
      cityId: 'freiburg',
      cityName: 'Freiburg · Münsterplatz',
      lang: 'de',
      level: 'A2',
      tab: 'diario',
      suggestions,
      diary,
    })

    expect(diaryHtml).toContain('data-guia-tab="guia" aria-selected="false"')
    expect(diaryHtml).toContain('data-guia-tab="diario" aria-selected="true"')
    expect(diaryHtml).toContain('Pistas de viagem')
    expect(diaryHtml).toContain('Livro raro para Herr Weber em Strasbourg')
    expect(diaryHtml).toContain('Destino: strasbourg')
    expect(diaryHtml).toContain('data-diario-resolve="pista:weber-strasbourg"')
    expect(diaryHtml).toContain('class="diario-resolver alvo-toque"')
  })

  it('exibe encaminhamento claro no bloco de NPC fora de missão quando o morador não sabe', () => {
    const referralAns = askNpc(base, 'freiburg', 'jonas', 'Onde fica a Bäckerei Hug?', 'A2')
    expect(referralAns.known).toBe(false)

    const html = renderNpcAskHtml({
      npcId: 'jonas',
      npcName: 'Jonas',
      npcTone: base.npcs.jonas.tone,
      lang: 'de',
      level: 'A2',
      query: 'Onde fica a padaria?',
      suggestions: suggestedQuestions(base, 'freiburg', 'jonas', [], 4),
      answer: referralAns,
    })

    expect(html).toContain('Perguntar fora de missão')
    expect(html).toContain('Não sabe · encaminha')
    expect(html).toContain('Encaminhamento')
    expect(html).toContain('Frau Hug · Bäckerei Hug')
    expect(html).toContain('data-npc-goto-npc="hug"')
    expect(html).toContain('data-npc-goto-place="Bäckerei Hug"')
    expect(html).toContain('class="npc-ir alvo-toque"')
    expect(html).toContain('Encaminhamento salvo no Diário')
  })

  it('escapa HTML malicioso contra XSS em perguntas, respostas, nomes de cidade e entradas do diário', () => {
    const xss = '<script>alert("xss")</script><img src=x onerror=1>'
    const diary = addDiaryEntry(
      emptyDiary(),
      {
        id: 'pista:xss',
        city: 'freiburg',
        kind: 'pista',
        title: `Título ${xss}`,
        detail: `Detalhe ${xss}`,
        place: `Lugar ${xss}`,
        t: 50,
      },
    )

    const guideHtml = renderGuidePanelHtml({
      cityId: 'freiburg',
      cityName: `Cidade ${xss}`,
      lang: 'de',
      level: 'A1',
      tab: 'diario',
      query: xss,
      suggestions: [{ intentId: 'i1', topic: 'lugar', target: xss, pt: xss }],
      diary,
    })

    expect(guideHtml).not.toContain('<script>')
    expect(guideHtml).not.toContain('<img ')
    expect(guideHtml).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;')

    const npcHtml = renderNpcAskHtml({
      npcId: 'hug',
      npcName: `Frau ${xss}`,
      npcTone: xss,
      lang: 'de',
      level: 'A1',
      query: xss,
      suggestions: [{ intentId: 'i1', topic: 'preco', target: xss, pt: xss }],
      answer: {
        mode: 'npc',
        cityId: 'freiburg',
        lang: 'de',
        level: 'A1',
        npcId: 'hug',
        npcName: xss,
        npcTone: xss,
        query: xss,
        matched: true,
        known: false,
        reply: { target: xss, pt: xss },
        referral: { npcId: 'weber', npcName: xss, place: xss },
        suggestions: [],
        score: 80,
      },
    })

    expect(npcHtml).not.toContain('<script>')
    expect(npcHtml).not.toContain('<img ')
    expect(npcHtml).toContain('&lt;img src=x onerror=1&gt;')
  })

  it('controlador createGuideController grava pistas/encaminhamentos no diário, alterna abas e resolve entradas', () => {
    let diary: DiaryStore = emptyDiary()
    const fakeContainer = {
      hidden: true,
      innerHTML: '',
    } as unknown as HTMLElement

    const onNavigate = vi.fn()
    const onAskResult = vi.fn()
    const ctrl = createGuideController({
      container: fakeContainer,
      base,
      getCityId: () => 'freiburg',
      getLevel: () => 'A2',
      getFlags: () => [],
      getDiary: () => diary,
      onDiaryChange: next => {
        diary = next
      },
      onNavigate,
      onAskResult,
      now: () => 5000,
    })

    expect(ctrl.isOpen()).toBe(false)
    ctrl.open('guia')
    expect(ctrl.isOpen()).toBe(true)
    expect(fakeContainer.hidden).toBe(false)
    expect(fakeContainer.innerHTML).toContain('Guia / FAQ')

    // Pergunta para NPC que não sabe -> grava encaminhamento no diário automaticamente
    const npcAns = askNpc(base, 'freiburg', 'jonas', 'Qual livro o Herr Weber procura em Strasbourg?', 'A2')
    diary = addDiaryEntry(diary, npcAns.diaryEntry!, 5000)
    expect(npcAns.known).toBe(false)
    expect(diary.entries).toHaveLength(1)
    expect(diary.entries[0].kind).toBe('encaminhamento')
    expect(diary.entries[0].npcId).toBe('weber')

    // Pergunta no Guia que desbloqueia pista de viagem -> grava no diário sem perder encaminhamento
    const guideAns = ctrl.askGuideQuery('Qual livro o Herr Weber procura em Strasbourg?')
    expect(guideAns.matched).toBe(true)
    expect(diary.entries).toHaveLength(2)
    expect(diary.entries.some(e => e.id === 'pista:weber-strasbourg')).toBe(true)
    expect(onAskResult).toHaveBeenCalledTimes(1)

    // Alterna para aba Diário e resolve uma entrada
    ctrl.setTab('diario')
    expect(ctrl.getTab()).toBe('diario')
    expect(fakeContainer.innerHTML).toContain('pista:weber-strasbourg')

    ctrl.resolveEntry('pista:weber-strasbourg')
    expect(diary.entries.find(e => e.id === 'pista:weber-strasbourg')?.resolved).toBe(true)
    expect(fakeContainer.innerHTML).toContain('✓ Resolvida')

    ctrl.close()
    expect(ctrl.isOpen()).toBe(false)
    expect(fakeContainer.hidden).toBe(true)
  })

  it('renderiza resposta conhecida com pista e fallback honesto quando pergunta não é entendida', () => {
    const knownAns = askNpc(base, 'freiburg', 'weber', 'Qual livro o Herr Weber procura em Strasbourg?', 'B1')
    const knownHtml = renderNpcAskHtml({
      npcId: 'weber',
      npcName: 'Herr Weber',
      npcTone: base.npcs.weber.tone,
      lang: 'de',
      level: 'B1',
      suggestions: suggestedQuestions(base, 'freiburg', 'weber', [], 3),
      answer: knownAns,
    })
    expect(knownHtml).toContain('class="npc-resposta sabe"')
    expect(knownHtml).toContain('Pista anotada no Diário:')
    expect(knownHtml).toContain('Livro raro para Herr Weber em Strasbourg')

    const unknownAns = askNpc(base, 'strasbourg', 'roux', 'Qual a senha da lua?', 'A1')
    const unknownHtml = renderNpcAskHtml({
      npcId: 'roux',
      npcName: 'Madame Roux',
      npcTone: base.npcs.roux.tone,
      lang: 'fr',
      level: 'A1',
      suggestions: suggestedQuestions(base, 'strasbourg', 'roux', [], 3),
      answer: unknownAns,
    })
    expect(unknownHtml).toContain('class="npc-resposta nao-entendido"')
    expect(unknownHtml).toContain('Não entendeu')
    expect(unknownHtml).toContain('data-npc-suggest=')
    expect(unknownHtml.match(/data-npc-suggest=/g)?.length).toBe(3)
  })
})

describe('Guia #612: cartão, voz, interface e destaque (Freiburg/Strasbourg reais)', () => {
  it('cartão com .card, placeholder em alemão/francês, 🎤 e atalhos de Ajuda / Interface', () => {
    const view = (cityId: string, lang: string) => renderGuidePanelHtml({
      cityId, cityName: cityId, lang, level: 'A2', tab: 'guia', suggestions: suggestedQuestions(base, cityId, undefined, [], 3),
      diary: emptyDiary(), interfaceSuggestions: [{ intentId: 'ui:mapa', topic: 'costume', target: 'Como abro o mapa da cidade?', pt: 'Como abro o mapa da cidade?' }],
    })
    const de = view('freiburg', 'de')
    expect(de).toContain('class="card guia-card"')
    expect(de).toContain('placeholder="Pergunte em português ou em alemão…"')
    expect(de).toContain('class="guia-mic alvo-toque"')
    expect(de).toContain('Ajuda / Interface')
    expect(de).not.toContain('dir="rtl"')
    expect(view('strasbourg', 'fr')).toContain('placeholder="Pergunte em português ou em francês…"')
  })

  it('pergunta de interface em Freiburg vira resposta de Ajuda com botão "Mostrar na tela"', () => {
    const ans = answerGuideQuestion(base, 'freiburg', 'como abro o mapa', 'A2', [])
    const html = renderGuidePanelHtml({ cityId: 'freiburg', cityName: 'Freiburg', lang: 'de', level: 'A2', tab: 'guia', suggestions: [], lastAnswer: ans, diary: emptyDiary() })
    expect(html).toContain('✨ Mostrar na tela')
    expect(html).toContain('data-guia-highlight="ui"')
  })
})
