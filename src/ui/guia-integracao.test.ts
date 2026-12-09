// Integração do Guia flutuante (#612, parte t3) sem navegador: botão #guiaFab e tecla G, destaques de mapa,
// missão, objeto e HUD, fronteira interface × mundo nos moradores, RTL do árabe, escape XSS e voz na conversa livre.
// Fixture local de KnowledgeBase (ja/zh/arz + interface), independente da expansão do conhecimento.json (t2).
import { ic } from './icones.ts'
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { askGuide, askNpc, CANONICAL_KNOWLEDGE, type KnowledgeBase, type LeveledText } from '../core/conhecimento.ts'
import { addDiaryEntry, emptyDiary } from '../core/diario.ts'
import {
  answerGuideQuestion,
  createGuideController,
  fabBadgeText,
  guidePlaceholder,
  npcLimitsOf,
  npcProfessionOf,
  pendingDiaryCount,
  renderGuidePanelHtml,
  renderNpcAskHtml,
} from './guia.ts'
import {
  destaqueExpirou,
  highlightButtonLabel,
  INTERFACE_FAQ,
  isOutOfUniverse,
  matchInterfaceFaq,
  normalizeHighlight,
  resolverPontoDestaque,
  suggestedInterfaceQuestions,
  type GuideHighlight,
} from './guia-destaque.ts'
import { COR_DESTAQUE, desenharDestaque, destaqueDoMapa } from './minimapa.ts'
import { ATALHOS_PAINEL } from './painel.ts'
import { atalhos } from '../content/atalhos.ts'
import { renderClFormHtml, renderPerguntarCidadeHtml } from './conversa-livre.ts'
import type { ReconhecedorVoz } from './voz-entrada.ts'

const lv = (target: string, pt: string): LeveledText => ({ A1: { target, pt }, A2: { target, pt }, B1: { target, pt } })

/** Base mínima com Cairo (árabe, RTL), Kyoto (japonês) e Xi'an (mandarim). */
const FIXTURE: KnowledgeBase = {
  v: 1,
  cities: {
    cairo: { id: 'cairo', name: 'Cairo · Shari\' al-Muizz', lang: 'arz', notUnderstood: lv('مش فاهم', 'Não entendi'), referralTemplate: lv('اسأل {npc}', 'Pergunte a {npc}') },
    kyoto: { id: 'kyoto', name: 'Kyoto · Nishiki', lang: 'ja', notUnderstood: lv('すみません、わかりません', 'Desculpe, não entendi'), referralTemplate: lv('{npc}に聞いて', 'Pergunte a {npc}') },
    xian: { id: 'xian', name: 'Xi\'an · Huimin', lang: 'zh', notUnderstood: lv('我不明白', 'Não entendi'), referralTemplate: lv('问{npc}', 'Pergunte a {npc}') },
  },
  npcs: {
    hasan: {
      id: 'hasan', name: 'Ḥasan', city: 'cairo', place: 'Café al-Fishawi', tone: 'calmo e brincalhão',
      knownTopics: ['lugar', 'preco'], knownIntents: ['cairo:cafe'],
      intro: lv('أيوه،', 'Sim,'), dontKnowLine: lv('معرفش', 'Não sei'),
    },
    yuki: {
      id: 'yuki', name: 'Yuki', city: 'kyoto', place: 'Nishiki', tone: 'gentil', knownTopics: ['costume'], knownIntents: [],
      intro: lv('はい、', 'Sim,'), dontKnowLine: lv('わかりません', 'Não sei'),
    },
  },
  intents: [
    {
      intentId: 'cairo:cafe', city: 'cairo', topic: 'lugar',
      suggestedQuestion: { target: 'فين القهوة؟', pt: 'Onde fica o café?' },
      aliases: { pt: ['onde fica o cafe', 'cafe', 'fishawi'] },
      fact: { id: 'fato:cafe', text: lv('القهوة جنب الجامع', 'O café fica ao lado da mesquita') },
      owners: ['hasan'], referral: { npcId: 'hasan', npcName: 'Ḥasan', place: 'Café al-Fishawi' },
    },
    {
      intentId: 'kyoto:mercado', city: 'kyoto', topic: 'lugar',
      suggestedQuestion: { target: '市場はどこ？', pt: 'Onde é o mercado?' },
      aliases: { pt: ['mercado', 'onde e o mercado'] },
      fact: { id: 'fato:mercado', text: lv('錦市場はこの通りです', 'O mercado Nishiki é esta rua') },
      owners: ['outro'], referral: { npcName: 'Sr. Tanaka', place: 'Nishiki' },
    },
  ],
}

const fakeRec = () => {
  const criados: (ReconhecedorVoz & { iniciado?: boolean })[] = []
  const fabrica = () => {
    const r = { lang: '', interimResults: true, onresult: null, onerror: null, onend: null, start() { r.iniciado = true }, stop() { r.onend?.() } } as ReconhecedorVoz & { iniciado?: boolean }
    criados.push(r)
    return r
  }
  return { fabrica, criados }
}

describe('#guiaFab: botão flutuante do Guia e tecla G', () => {
  const html = readFileSync('index.html', 'utf8')
  const css = readFileSync('src/ui/painel.css', 'utf8')
  const main = readFileSync('src/main.ts', 'utf8')

  it('existe, é alvo de toque, começa escondido e tem badge; #guiaBtn do caderno continua', () => {
    expect(html).toMatch(/<button id="guiaFab" class="alvo-toque" type="button" hidden aria-label="Guia de ajuda \(G\)[^"]*"/)
    expect(html).toContain('class="guiaFab-badge" hidden')
    expect(html).toContain('id="guiaBtn"')
    expect(html).toContain('id="guia"')
  })

  it('CSS: >= 44×44, à esquerda acima do minimapa (longe de #acoesHeroi/#acao à direita) e some em início, fim, diálogo e conversa livre', () => {
    const regra = /#guiaFab \{([^}]*)\}/.exec(css)![1]
    const px = (prop: string) => Number(new RegExp(`(?:^|;)\\s*${prop}: (\\d+)px`).exec(regra)?.[1])
    expect(px('width')).toBeGreaterThanOrEqual(44)
    expect(px('height')).toBeGreaterThanOrEqual(44)
    expect(regra).toContain('min-width: 44px; min-height: 44px')
    expect(regra).toMatch(/left: 12px/)
    expect(regra).not.toMatch(/(?:^|;)\s*right:/)
    // acima do minimapa (132 px + 12 px de margem): o fundo do botão começa depois do topo do minimapa
    expect(Number(/\+ (\d+)px\)/.exec(regra)![1])).toBeGreaterThan(132)
    for (const sel of ["body:not([data-fase]) #guiaFab", "body[data-fase='dialogo'] #guiaFab", "body[data-fase='fim'] #guiaFab", 'body:has(#conversaLivre) #guiaFab', 'body:has(#inicio:not([hidden])) #guiaFab']) {
      expect(css).toContain(sel)
    }
    // celular: minimapa de 104 px, o botão sobe junto e fica acima dele
    expect(css).toMatch(/@media \(max-width: 560px\)[\s\S]*#guiaFab \{ left: 10px; bottom: calc\(max\(12px, env\(safe-area-inset-bottom\)\) \+ 134px\)/)
  })

  it('tecla G: livre (não colide com o herói nem com o painel) e abre o Guia pelo #guiaBtn', () => {
    const g = ATALHOS_PAINEL.find(a => a.tecla === 'G')
    expect(g).toEqual({ tecla: 'G', acao: 'abrir o Guia e Diário de ajuda', toque: 'botão Guia' })
    expect(atalhos.some(a => a.tecla.toLowerCase() === 'g')).toBe(false)
    expect(ATALHOS_PAINEL.filter(a => a.tecla === 'G')).toHaveLength(1)
    expect(readFileSync('src/ui/painel.ts', 'utf8')).toContain("g: '#guiaBtn'")
  })

  it('main.ts liga o botão, o badge, os destaques e preserva onOpen: () => stopAudio()', () => {
    expect(main).toMatch(/const guideCtrl = createGuideController\(\{[\s\S]*?onOpen: \(\) => stopAudio\(\)/)
    expect(main).toContain('guiaFab.onclick')
    expect(main).toContain('onHighlight: (h, o) => applyGuideHighlight(h, o)')
    expect(main).toContain('atualizarBadgeGuia()')
    expect(main).toContain('onOpenGuide: q =>')
    expect(main).toContain('painel.abrirMapa()')
    expect(main).toContain('showForecast(h.challengeId)')
  })

  it('badge: conta pendências da cidade e vira 9+', () => {
    let d = emptyDiary()
    d = addDiaryEntry(d, { id: 'a', city: 'freiburg', kind: 'pista', title: 'A', detail: 'a' }, 1)
    d = addDiaryEntry(d, { id: 'b', city: 'strasbourg', kind: 'pista', title: 'B', detail: 'b' }, 2)
    expect(pendingDiaryCount(d, 'freiburg')).toBe(1)
    expect(fabBadgeText(0)).toBe('')
    expect(fabBadgeText(3)).toBe('3')
    expect(fabBadgeText(12)).toBe('9+')
  })
})

describe('Guia: cartão, idioma, RTL, Ajuda/Interface e destaques', () => {
  const view = (lastAnswer: ReturnType<typeof askGuide> | null, lang = 'arz', cityId = 'cairo') => ({
    cityId, cityName: 'Cairo', lang, level: 'A1' as const, tab: 'guia' as const, suggestions: [], lastAnswer, diary: emptyDiary(),
    interfaceSuggestions: suggestedInterfaceQuestions(4),
  })

  it('container é um cartão (.card), placeholder diz o idioma da cidade e a fala em árabe é RTL', () => {
    const ans = askGuide(FIXTURE, 'cairo', 'onde fica o cafe', 'A1')
    expect(ans.matched).toBe(true)
    const html = renderGuidePanelHtml(view(ans))
    expect(html).toContain('<div class="card guia-card"')
    expect(html).toContain(`placeholder="${guidePlaceholder('arz')}"`)
    expect(guidePlaceholder('arz')).toBe('Pergunte em português ou em árabe egípcio…')
    expect(guidePlaceholder('ja')).toContain('japonês')
    expect(guidePlaceholder('zh')).toContain('mandarim')
    expect(html).toMatch(/<p class="guia-fala-alvo" lang="arz" dir="rtl">/)
    expect(html).not.toContain('Pergunte em PT, DE ou FR')
    // japonês não é RTL
    const ja = renderGuidePanelHtml(view(askGuide(FIXTURE, 'kyoto', 'mercado', 'A1'), 'ja', 'kyoto'))
    expect(ja).toMatch(/<p class="guia-fala-alvo" lang="ja">/)
  })

  it('Ajuda / Interface: atalhos rápidos aparecem junto com as perguntas da cidade', () => {
    const html = renderGuidePanelHtml(view(null))
    expect(html).toContain('<h3>Ajuda / Interface</h3>')
    for (const q of suggestedInterfaceQuestions(4)) expect(html).toContain(`data-guia-suggest="${q.target}"`)
    expect(html).toContain('class="guia-mic alvo-toque"')
    expect(html).toContain('guia-voz-idioma')
  })

  it('pergunta de interface: o Guia responde em PT com destaque de controle do HUD', () => {
    const ans = answerGuideQuestion(FIXTURE, 'cairo', 'como abro o mapa?', 'A1', [])
    expect(ans.matched).toBe(true)
    const html = renderGuidePanelHtml(view(ans))
    expect(html).toContain('guia-resposta encontrada interface')
    expect(html).toContain('Ajuda · Interface')
    expect(html).toContain('data-guia-highlight="ui"')
    expect(html).toContain('✨ Mostrar na tela')
    expect(html).not.toMatch(/guia-fala-alvo" lang="pt" dir="rtl"/)
    expect(matchInterfaceFaq('quais são as teclas?')?.highlight.panel).toBe('atalhos')
    expect(matchInterfaceFaq('xyz')).toBeNull()
    // a cidade vem primeiro: pergunta da cidade não vira interface
    expect(answerGuideQuestion(FIXTURE, 'cairo', 'onde fica o cafe', 'A1', []).intentId).toBe('cairo:cafe')
    // todos os destaques do FAQ apontam para algo
    for (const f of INTERFACE_FAQ) expect(f.highlight.selector ?? f.highlight.panel).toBeTruthy()
  })

  it('cada tipo de destaque tem seu botão (mapa, missão, objeto, tela) e o motor pode mandar em pt ou en', () => {
    const tipos: [unknown, string][] = [
      [{ kind: 'mapa', place: 'Café' }, '📍 Destacar no mapa'],
      [{ kind: 'quest', challengeId: 'c1' }, '📜 Destacar missão'],
      [{ tipo: 'object', at: { x: 1, z: 2 } }, '✨ Destacar objeto'],
      [{ kind: 'hud', selector: '#mapaMini' }, '✨ Mostrar na tela'],
    ]
    for (const [raw, label] of tipos) {
      const h = normalizeHighlight(raw)!
      expect(highlightButtonLabel(h)).toBe(label)
      const ans = askGuide(FIXTURE, 'cairo', 'cafe', 'A1')
      ;(ans as { highlight?: unknown }).highlight = raw
      const html = renderGuidePanelHtml(view(ans))
      expect(html).toContain(label)
      expect(html).toContain(`data-guia-highlight="${h.kind}"`)
      // "→ Ir até" continua junto
      expect(html).toContain('→ Ir até Ḥasan')
    }
    expect(normalizeHighlight({ kind: 'nada' })).toBeNull()
    expect(normalizeHighlight({ kind: 'mapa', at: { x: NaN, z: 1 } })).toEqual({ kind: 'mapa' })
  })

  it('controlador: tocar no destaque chama onHighlight com abrirMapa para mapa; voz pergunta pelo mesmo motor', () => {
    const listeners: Record<string, (ev: Event) => void> = {}
    const mic = { dataset: {}, classList: { toggle: vi.fn() }, setAttribute: vi.fn(), addEventListener: (_t: string, fn: (ev: Event) => void) => { listeners.mic = fn }, title: '' }
    const input = { value: '' }
    const container = {
      hidden: true, innerHTML: '',
      addEventListener: (t: string, fn: (ev: Event) => void) => { listeners[t] = fn },
      querySelector: (sel: string) => (sel === '.guia-mic' ? mic : sel === 'input[name="query"]' ? input : null),
    } as unknown as HTMLElement
    const onHighlight = vi.fn()
    const stop = vi.fn()
    const { fabrica, criados } = fakeRec()
    const ctrl = createGuideController({
      container, base: FIXTURE, getCityId: () => 'cairo', getLevel: () => 'A1', getFlags: () => [],
      getDiary: () => emptyDiary(), onDiaryChange: () => {}, onHighlight, onOpen: stop, voiceFactory: fabrica,
    })
    ctrl.open('guia')
    expect(container.innerHTML).toContain('Ajuda / Interface')
    ctrl.askGuideQuery('onde fica o mapa')
    const click = (dataset: Record<string, string>) => {
      const btn = { dataset, closest: () => btn }
      listeners.click({ target: btn } as unknown as Event)
    }
    click({ guiaHighlight: 'ui' })
    expect(onHighlight).toHaveBeenCalledWith(expect.objectContaining({ kind: 'ui', selector: '#mapaMini' }), { abrirMapa: false, andar: false })

    // voz: 🎤 → para o áudio → transcrição em PT vira pergunta
    listeners.mic({ preventDefault() {} } as unknown as Event)
    expect(stop).toHaveBeenCalled()
    expect(criados[0].lang).toBe('ar-EG')
    criados[0].onresult?.({ results: [[{ transcript: 'onde fica o cafe' }]] })
    expect(input.value).toBe('onde fica o cafe')
    expect(container.innerHTML).toContain('القهوة جنب الجامع')

    // destaque de mapa vindo do motor
    const ans = ctrl.askGuideQuery('cafe') as ReturnType<typeof askGuide> & { highlight?: GuideHighlight }
    expect(ans.matched).toBe(true)
    ;(ans as { highlight?: GuideHighlight }).highlight = { kind: 'mapa', place: 'Café al-Fishawi' }
    click({ guiaHighlight: 'mapa' })
    expect(onHighlight).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'mapa' }), { abrirMapa: true, andar: false })
    expect(ctrl.lastHighlight()?.kind).toBe('mapa')

    // openWithQuery (vindo de um morador) abre na aba Guia já respondendo
    ctrl.close()
    const r = ctrl.openWithQuery('quais são as teclas')
    expect(ctrl.isOpen()).toBe(true)
    expect(ctrl.getTab()).toBe('guia')
    expect(r.intentId).toBe('ui:atalhos')
  })
})

describe('Morador: ofício, jeito, limites e fronteira "pergunte ao Guia"', () => {
  it('mostra profissão, tom e limites; deriva do perfil quando o motor ainda não traz', () => {
    const p = FIXTURE.npcs.hasan
    expect(npcProfessionOf(p)).toBe('trabalha em Café al-Fishawi')
    expect(npcProfessionOf({ ...p, profession: 'dono do café' } as typeof p)).toBe('dono do café')
    expect(npcLimitsOf(p)).toBe('lugar, preço. Fora disso, encaminha para quem sabe.')
    expect(npcLimitsOf({ ...p, limits: ['não fala de política'] } as unknown as typeof p)).toBe('não fala de política')
    const html = renderNpcAskHtml({
      npcId: 'hasan', npcName: 'Ḥasan', npcTone: p.tone, npcProfession: npcProfessionOf(p), npcLimits: npcLimitsOf(p),
      lang: 'arz', level: 'A1', suggestions: [], answer: askNpc(FIXTURE, 'cairo', 'hasan', 'cafe', 'A1'),
    })
    expect(html).toContain('<b>Ofício</b> trabalha em Café al-Fishawi')
    expect(html).toContain('<b>Jeito</b> calmo e brincalhão')
    expect(html).toContain('<b>Limites</b> lugar, preço')
    expect(html).toMatch(/<p class="npc-fala-alvo" lang="arz" dir="rtl">/)
    expect(html).toContain('class="npc-ask-mic alvo-toque"')
  })

  it('pergunta sobre a interface: badge, botão para o Guia e nenhum encaminhamento falso', () => {
    const ans = askNpc(FIXTURE, 'cairo', 'hasan', 'como abro o mapa', 'A1')
    expect(isOutOfUniverse(ans)).toBe(true)
    const html = renderNpcAskHtml({ npcId: 'hasan', npcName: 'Ḥasan', npcTone: 'calmo', lang: 'arz', level: 'A1', suggestions: [], answer: ans })
    expect(html).toContain('npc-resposta fora-universo')
    expect(html).toContain('Dentro do mundo · pergunte ao Guia')
    expect(html).toContain('data-npc-open-guide="como abro o mapa"')
    expect(html).toContain('Abrir Guia de ajuda')
    expect(html).not.toContain('Encaminhamento salvo')
    expect(html).not.toContain('data-npc-goto')
    // com o motor dizendo explicitamente, vale o que ele disser
    const explicita = { ...askNpc(FIXTURE, 'cairo', 'hasan', 'cafe', 'A1'), outOfUniverse: true }
    expect(isOutOfUniverse(explicita)).toBe(true)
    expect(isOutOfUniverse({ ...ans, outOfUniverse: false } as typeof ans)).toBe(false)
  })

  it('não sabe: encaminhamento clicável continua (Kyoto)', () => {
    const ans = askNpc(FIXTURE, 'kyoto', 'yuki', 'mercado', 'A1')
    expect(ans.matched && !ans.known).toBe(true)
    const html = renderNpcAskHtml({ npcId: 'yuki', npcName: 'Yuki', npcTone: 'gentil', lang: 'ja', level: 'A1', suggestions: [], answer: ans })
    expect(html).toContain('npc-resposta encaminhamento')
    expect(html).toContain('→ Ir até Sr. Tanaka')
  })

  it('escape XSS em profissão, limites, tom, destaque e pergunta fora do universo', () => {
    const mal = '<img src=x onerror=alert(1)>'
    const ans = askNpc(FIXTURE, 'cairo', 'hasan', `mapa ${mal}`, 'A1')
    const html = renderNpcAskHtml({ npcId: 'hasan', npcName: mal, npcTone: mal, npcProfession: mal, npcLimits: mal, lang: 'arz', level: 'A1', suggestions: [], answer: ans })
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    const g = askGuide(FIXTURE, 'cairo', 'cafe', 'A1') as ReturnType<typeof askGuide> & { highlight?: unknown }
    g.highlight = { kind: 'mapa', label: mal, place: mal }
    const gh = renderGuidePanelHtml({ cityId: 'cairo', cityName: mal, lang: 'arz', level: 'A1', tab: 'guia', suggestions: [], lastAnswer: g, diary: emptyDiary(), interfaceSuggestions: [{ intentId: mal, topic: 'costume', target: mal, pt: mal }] })
    expect(gh).not.toContain('<img')
    expect(gh).toContain('data-highlight-label="&lt;img')
  })
})

describe('Destaque no mapa e na cena 3D', () => {
  const mundo = {
    cityId: 'freiburg',
    npcs: [{ id: 'hug', at: { x: 5, z: 6 } }],
    labels: [{ text: 'Bäckerei Hug · padaria', at: { x: 10, z: 12 } }, { text: 'Münster', at: { x: 0, z: -20 } }],
    stations: [{ label: '🚉 Hauptbahnhof', at: { x: 40, z: 0 } }],
  }

  it('resolve ponto por at, morador (posição viva primeiro), placa e estação; outra cidade → estação', () => {
    expect(resolverPontoDestaque({ kind: 'objeto', at: { x: 1, z: 2 } }, mundo)).toEqual({ x: 1, z: 2 })
    expect(resolverPontoDestaque({ kind: 'mapa', npcId: 'hug' }, mundo)).toEqual({ x: 5, z: 6 })
    expect(resolverPontoDestaque({ kind: 'mapa', npcId: 'hug' }, { ...mundo, onde: () => ({ x: 7, z: 7 }) })).toEqual({ x: 7, z: 7 })
    expect(resolverPontoDestaque({ kind: 'mapa', place: 'Bäckerei Hug' }, mundo)).toEqual({ x: 10, z: 12 })
    expect(resolverPontoDestaque({ kind: 'mapa', place: 'Hauptbahnhof' }, mundo)).toEqual({ x: 40, z: 0 })
    expect(resolverPontoDestaque({ kind: 'mapa', place: 'Strasbourg', city: 'strasbourg' }, mundo)).toEqual({ x: 40, z: 0 })
    expect(resolverPontoDestaque({ kind: 'mapa', place: 'Lugar que não existe' }, mundo)).toBeNull()
  })

  it('expira por tempo ou quando o herói chega', () => {
    const d = { at: { x: 0, z: 0 }, ate: 1000 }
    expect(destaqueExpirou(d, 500, { x: 10, z: 0 })).toBe(false)
    expect(destaqueExpirou(d, 1000, { x: 10, z: 0 })).toBe(true)
    expect(destaqueExpirou(d, 500, { x: 1, z: 1 })).toBe(true)
  })

  it('minimapa: marca "destaque" (do Guia ou do núcleo) com anel duplo azul/ouro e rótulo só no mapa grande', () => {
    expect(destaqueDoMapa({ destaque: { at: { x: 1, z: 1 }, rotulo: 'Café' } })).toEqual({ at: { x: 1, z: 1 }, rotulo: 'Café' })
    expect(destaqueDoMapa({}, [{ at: { x: 2, z: 3 }, tipo: 'destaque', nome: 'Hug' }])).toEqual({ at: { x: 2, z: 3 }, rotulo: 'Hug' })
    expect(destaqueDoMapa({}, [{ at: { x: 2, z: 3 }, tipo: 'morador' }])).toBeNull()
    const chamadas: string[] = []
    const cores: unknown[] = []
    const ctx = {
      strokeStyle: '' as unknown, fillStyle: '' as unknown, lineWidth: 0, font: '', textAlign: 'center' as CanvasTextAlign,
      beginPath: () => chamadas.push('beginPath'), arc: () => chamadas.push('arc'),
      stroke() { chamadas.push('stroke'); cores.push(this.strokeStyle) }, fill() { chamadas.push('fill') },
      fillText: (t: string) => chamadas.push(`fillText:${t}`), strokeText: () => chamadas.push('strokeText'),
    }
    desenharDestaque(ctx, 50, 50, 1, 0, { fora: true, rotulo: 'Café', mini: true })
    expect(chamadas.filter(c => c === 'arc')).toHaveLength(3)
    expect(cores).toEqual([COR_DESTAQUE.ouro, COR_DESTAQUE.azul])
    expect(chamadas.some(c => c.startsWith('fillText'))).toBe(false)
    desenharDestaque(ctx, 50, 50, 1, 0, { fora: false, rotulo: 'Café', mini: false })
    expect(chamadas).toContain('fillText:Café')
  })

  it('cena 3D: anel #2f6fd6 criado uma vez (nenhuma geometria nova por quadro) e visível em freeExplore', () => {
    const src = readFileSync('src/render/scene.ts', 'utf8')
    expect(src).toContain("new THREE.MeshBasicMaterial({ color: '#2f6fd6'")
    expect(src).toContain('export function pontoDestaqueGuia')
    const quadro = src.slice(src.indexOf('// destaque do Guia: aparece também em freeExplore'), src.indexOf('amb.render()', src.indexOf('// destaque do Guia: aparece também em freeExplore')))
    expect(quadro.length).toBeGreaterThan(50)
    expect(quadro).not.toContain('new THREE')
    expect(quadro).not.toMatch(/freeExplore\)|tune\.marker/)
  })
})

describe('Conversa livre: 🎤 e consulta canônica', () => {
  it('formulário com 🎤 e seletor de idioma (zh), sem quebrar o placeholder', () => {
    const html = renderClFormHtml('zh', { suportado: true, idioma: 'alvo' })
    expect(html).toContain('<form class="cl-form">')
    expect(html).toContain('class="cl-mic alvo-toque"')
    expect(html).toContain('class="cl-voz-idioma voz-idioma alvo-toque"')
    expect(html).toContain('placeholder="Escreva em mandarim, pinyin ou português…"')
    expect(renderClFormHtml('arz')).toContain('dir="rtl"')
    expect(renderClFormHtml('ja', { suportado: false, idioma: 'alvo' })).toContain('disabled')
  })

  it('"💬 Perguntar sobre a cidade": bloco retrátil com perfil, perguntas canônicas e limites', () => {
    const html = renderPerguntarCidadeHtml({
      npcId: 'hasan', npcName: 'Ḥasan', npcTone: 'calmo', npcProfession: 'dono do café', npcLimits: 'lugar, preço',
      lang: 'arz', level: 'A1', suggestions: [{ intentId: 'cairo:cafe', topic: 'lugar', target: 'فين القهوة؟', pt: 'Onde fica o café?' }],
    })
    expect(html).toContain('<details class="cl-perguntar">')
    expect(html).toContain(`${ic('conversa')} Perguntar sobre a cidade`)
    expect(html).toContain('<b>Ofício</b> dono do café')
    expect(html).toContain('data-npc-suggest="فين القهوة؟"')
    expect(html).toContain('<span lang="arz" dir="rtl">')
  })

  it('base canônica real (Freiburg) segue respondendo pelo mesmo caminho', () => {
    const ans = answerGuideQuestion(CANONICAL_KNOWLEDGE, 'freiburg', 'Qual livro o Herr Weber procura em Strasbourg?', 'A2', [])
    expect(ans.matched).toBe(true)
    expect(ans.lang).toBe('de')
  })
})

describe('Regressão da revisão #648: RTL no Cairo, erro de voz, fonte única de destaque e CSS', () => {
  it('no Cairo, resposta de interface em PT nunca recebe dir="rtl", enquanto resposta árabe do mundo recebe dir="rtl"', () => {
    const uiAns = answerGuideQuestion(CANONICAL_KNOWLEDGE, 'cairo', 'Como abro o mapa?', 'A1', [])
    expect(uiAns.matched).toBe(true)
    expect(uiAns.lang).toBe('pt')
    const uiHtml = renderGuidePanelHtml({
      cityId: 'cairo', cityName: 'Cairo', lang: 'arz', level: 'A1', tab: 'guia', suggestions: [], lastAnswer: uiAns, diary: emptyDiary(),
    })
    expect(uiHtml).toContain('<p class="guia-fala-alvo" lang="pt">')
    expect(uiHtml).not.toMatch(/guia-fala-alvo"[^>]*dir="rtl"/)

    const worldAns = answerGuideQuestion(CANONICAL_KNOWLEDGE, 'cairo', 'بكام الشاي', 'A1', [])
    expect(worldAns.lang).toBe('arz')
    const worldHtml = renderGuidePanelHtml({
      cityId: 'cairo', cityName: 'Cairo', lang: 'arz', level: 'A1', tab: 'guia', suggestions: [], lastAnswer: worldAns, diary: emptyDiary(),
    })
    expect(worldHtml).toContain('<p class="guia-fala-alvo" lang="arz" dir="rtl">')
  })

  it('erro de voz seguido de onend não apaga a mensagem em .guia-voz-status e o Guia usa o FAQ canônico da base', () => {
    const listeners: Record<string, (ev: Event) => void> = {}
    const mic = { dataset: {}, classList: { toggle: vi.fn() }, setAttribute: vi.fn(), addEventListener: (_t: string, fn: (ev: Event) => void) => { listeners.mic = fn }, title: '' }
    const status = { textContent: '' }
    const container = {
      hidden: true, innerHTML: '',
      addEventListener: (t: string, fn: (ev: Event) => void) => { listeners[t] = fn },
      querySelector: (sel: string) => (sel === '.guia-mic' ? mic : sel === '.guia-voz-status' ? status : null),
    } as unknown as HTMLElement
    const { fabrica, criados } = fakeRec()
    const ctrl = createGuideController({
      container, base: CANONICAL_KNOWLEDGE, getCityId: () => 'cairo', getLevel: () => 'A1', getFlags: () => [],
      getDiary: () => emptyDiary(), onDiaryChange: () => {}, voiceFactory: fabrica,
    })
    ctrl.open('guia')
    expect(container.innerHTML).toContain('Como abro o mapa e o minimapa?')
    listeners.mic({ preventDefault() {} } as unknown as Event)
    expect(status.textContent).toBe('🎤 Ouvindo…')
    criados[0].onerror?.({ error: 'not-allowed' })
    criados[0].onend?.()
    expect(status.textContent).toMatch(/Microfone bloqueado/)
  })

  it('resolverPontoDestaque resolve praça da cidade (ex.: "rua do templo" em Kyoto) e prédio nomeado', () => {
    expect(resolverPontoDestaque({ kind: 'mapa', place: 'rua do templo' }, {
      cityId: 'kyoto', cityName: 'Kyoto · rua do templo', start: { x: -24, z: 2 }, npcs: [], labels: [],
    })).toEqual({ x: -24, z: 2 })
    expect(resolverPontoDestaque({ kind: 'mapa', place: 'Casa Branca' }, {
      cityId: 'freiburg', npcs: [], labels: [], boxes: [{ name: 'Casa Branca', x: 11, z: -4 }],
    })).toEqual({ x: 11, z: -4 })
  })

  it('integração estrutural: main.ts usa o núcleo (applyCoreGuideHighlight), minimapa não desenha destaque 2x, voz é parada e CSS protege .guia-mic', () => {
    const main = readFileSync('src/main.ts', 'utf8')
    expect(main).toContain('applyGuideHighlight as applyCoreGuideHighlight')
    expect(main).toContain('applyCoreGuideHighlight(g, coreH')
    expect(main).toContain('g?.state.guideHighlight?.at')
    // Proxy da view propaga escrita (`view.destaqueGuia = ...`) para `activeView` após viagem em página (#595)
    expect(main).toMatch(/new Proxy\(\{\} as View,[\s\S]*?set\(_, k, value\)/)
    expect(main).toMatch(/const novaConversa =[\s\S]*?pararAudio: \(\) => stopAudio\(\)[\s\S]*?conhecimento: npc =>/)

    const painelSrc = readFileSync('src/ui/painel.ts', 'utf8')
    expect(painelSrc).toContain('aberto, fechar, abrirMenu, abrirMapa, abrirAtalhos,')
    expect(painelSrc).toContain('redesenhar()')

    const mini = readFileSync('src/ui/minimapa.ts', 'utf8')
    expect(mini).toContain("const ordem: Marca['tipo'][] = ['estacao', 'morador', 'novo', 'aberto', 'objetivo']")

    const hudSrc = readFileSync('src/ui/hud.ts', 'utf8')
    expect(hudSrc).toContain('stopNpcVoice()')
    const clSrc = readFileSync('src/ui/conversa-livre.ts', 'utf8')
    expect(clSrc).toContain('vozCidadeCtrl?.parar()')

    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain('.guia-form .guia-mic')
    expect(html).toContain('.guia-form .voz-idioma')
  })
})
