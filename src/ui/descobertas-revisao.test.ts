// QA integrado #113: controles reais, conteúdo real, relógio e caminhada reais,
// com dublê estrito de DOM/canvas e Web Speech. Não abre navegador.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync, statSync } from 'node:fs'
import { DISCOVERIES } from '../content/descobertas/index.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import {
  activeDiscoveryDestination, construirVisaoDescoberta, confirmDiscoveryArrival, discoveryChallengeId,
  discoveryPointPosition, discoveryRewardFlags, discoveryTargetPosition,
  nearbyDiscoveryArrival, nearbyDiscoveryPoint, recordDiscoveryAudioPlayed, walkToDiscovery,
  type DiscoveryDef,
} from '../core/descobertas.ts'
import { newGame, step, walkTo, type Game } from '../core/game.ts'
import { dist, isBlocked } from '../core/map.ts'
import { getLangProfile, scoreEvidence, SKILLS, type SavedState, type Skill } from '../core/pedagogia.ts'
import { getItemProvenance } from '../core/rpg.ts'
import type { Level, Vec, Word } from '../core/types.ts'
import { normalizeTerm, vocabKey } from '../core/vocab.ts'
import type { View } from '../render/scene.ts'
import {
  createDiscoveryController, discoveryVocabCallbacks, type DiscoverySpeechRecognition,
} from './descobertas.ts'
import { createHud } from './hud.ts'
import { memoryStorage } from './memoria.ts'
import { createMinimap, paraTela, prenderNaBorda, transformacaoMini } from './minimapa.ts'
import { captureMemory, resetCityVisit, savedWords } from './pedagogia-bridge.ts'
import { renderStationHtml, stationPanel } from './trem.ts'
import { createVocabController, type OpenVocabRequest } from './vocab.ts'

// Só implementa operações realmente usadas pelo controlador. Botões/form
// nascem do HTML de produção e são substituídos a cada repaint.
const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const plain = (s: string) => decode(s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
class ElementStub {
  hidden = true
  inert = false
  style: Record<string, string> = {}
  className = ''
  dataset: Record<string, string> = {}
  classList = {
    add: (cls: string) => {
      const parts = this.className.split(' ').filter(Boolean)
      if (!parts.includes(cls)) this.className = [...parts, cls].join(' ')
    },
    remove: (cls: string) => {
      this.className = this.className.split(' ').filter(c => c && c !== cls).join(' ')
    },
    toggle: (cls: string, force?: boolean) => {
      const has = this.className.split(' ').includes(cls)
      const on = force ?? !has
      if (on) this.classList.add(cls)
      else this.classList.remove(cls)
      return on
    },
  }
  textContent = ''
  value = ''
  isConnected = true
  children: ElementStub[] = []
  onclick?: () => void
  onsubmit?: (event: { preventDefault(): void }) => void
  private html = ''
  private tag = ''
  private attrs: Record<string, string> = {}
  private hostLang?: string

  get innerHTML() { return this.html }
  set innerHTML(html: string) {
    this.html = html
    this.children = []
    for (const m of html.matchAll(/<(button|form|input)\b([^>]*)>/g)) {
      const el = new ElementStub()
      el.tag = m[1]
      el.attrs = Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, decode(v)]))
      el.dataset = Object.fromEntries(Object.entries(el.attrs).filter(([k]) => k.startsWith('data-'))
        .map(([k, v]) => [k.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v]))
      el.className = el.attrs.class ?? ''
      const before = html.slice(0, m.index)
      el.hostLang = [...before.matchAll(/data-vocab-lang="([^"]+)"/g)].at(-1)?.[1]
      if (el.tag === 'button') el.textContent = plain(html.slice(m.index! + m[0].length).split('</button>')[0])
      if (el.tag === 'input') {
        const form = this.children.findLast(c => c.tag === 'form')
        form?.children.push(el)
      } else this.children.push(el)
    }
  }

  appendChild(el: ElementStub) { this.children.push(el) }
  addEventListener(type: string, cb: () => void) { if (type === 'click') this.onclick = cb }
  focus() {}
  closest(selector: string) {
    return selector === '[data-vocab-lang]' && this.hostLang ? { dataset: { vocabLang: this.hostLang } } : null
  }
  querySelectorAll(selector: string): ElementStub[] {
    if (selector.startsWith('.')) return this.children.filter(el => el.className.split(' ').includes(selector.slice(1)))
    const m = /^(\w+)?\[([\w-]+)(?:="([^"]*)")?\]$/.exec(selector)
    if (!m) throw new Error('Seletor não implementado no dublê: ' + selector)
    return this.children.filter(el => (!m[1] || el.tag === m[1]) && m[2] in el.attrs &&
      (m[3] === undefined || el.attrs[m[2]] === m[3]))
  }
  querySelector(selector: string) { return this.querySelectorAll(selector)[0] ?? null }
  click(selector?: string, dataset?: Record<string, string>) {
    const el = selector ? this.querySelectorAll(selector).find(b => Object.entries(dataset ?? {}).every(([k, v]) => b.dataset[k] === v)) : this
    expect(el?.onclick, 'controle real: ' + selector + ' ' + JSON.stringify(dataset)).toBeTypeOf('function')
    el!.onclick!()
  }
  submit(text: string) {
    const form = this.querySelector('[data-discovery-form="production"]')!
    expect(form.onsubmit).toBeTypeOf('function')
    form.querySelector('input[name="t"]')!.value = text
    let prevented = false
    form.onsubmit!({ preventDefault: () => { prevented = true } })
    expect(prevented).toBe(true)
  }
}

function documentStub() {
  const elements = new Map<string, ElementStub>()
  const el = (selector: string) => {
    if (!elements.has(selector)) elements.set(selector, new ElementStub())
    return elements.get(selector)!
  }
  vi.stubGlobal('HTMLElement', ElementStub)
  vi.stubGlobal('document', { querySelector: el, createElement: () => new ElementStub(), activeElement: null })
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => { cb(); return 1 })
  return el
}
afterEach(() => vi.unstubAllGlobals())

function walk(g: Game, at: Vec, discovery = true) {
  expect(isBlocked(g.map, at)).toBe(false)
  if (discovery) walkToDiscovery(g, at)
  else walkTo(g, at)
  let steps = 0
  for (; steps < 2400 && g.state.target && g.state.phase === 'explorar'; steps++) {
    const before = { ...g.state.player }
    step(g, 0.05)
    expect(dist(before, g.state.player)).toBeLessThanOrEqual(4.5 * 0.05 + 1e-8)
    expect(isBlocked(g.map, g.state.player)).toBe(false)
  }
  expect(steps, 'estourou limite de passos até ' + JSON.stringify(at)).toBeLessThan(2400)
  expect(g.state.phase, 'diálogo acidental no caminho até ' + JSON.stringify(at)).toBe('explorar')
  expect(g.state.target).toBeNull()
  expect(dist(g.state.player, at), 'rota até ' + JSON.stringify(at)).toBeLessThan(0.2)
}

const scenarios = [
  {
    def: DISCOVERIES.find(d => d.id === 'klara-mapa-kaufhaus')!,
    ids: ['kornhaus', 'martinstor', 'fischbrunnen'],
    cues: [/gestuftem Treppengiebel/, /mittelalterlicher Wehrturm/, /steinerne Säule über einem achteckigen Becken/],
    details: [/Speicherbau|Speicher|Treppengiebel/, /Durchgangs|Wehrturm|Tor/, /Becken|Brunnen/],
    writing: 'Die Spur auf der Platzkarte meint das Kornhaus am Nordrand.',
    speaking: 'Ich mache mich auf den Weg zum historischen Kornhaus.',
    word: 'die Karte', otherLang: 'fr', item: 'mapa-praca', legacyFlag: 'klara:feito',
    legacyFlags: ['klara:feito', 'pista:klara-weber', 'pista:kornhaus-lukas'],
    legacyStory: 'klara-kaufhaus', speechLang: 'de-DE', stationTo: 'strasbourg',
  },
  {
    def: DISCOVERIES.find(d => d.id === 'camille-orientacao-gare')!,
    ids: ['maison-kammerzell', 'quai-ill', 'cathedrale'],
    cues: [/demeure Renaissance/, /promenade pavée qui épouse les berges/, /sanctuaire gothique en grès rose/],
    details: [/colombages|boiseries/, /berges|promenade/, /flèche|grès rose/],
    writing: 'Cet itinéraire indique la Maison Kammerzell sur la droite.',
    speaking: 'Je me dirige à droite vers la Maison Kammerzell.',
    word: 'le plan', otherLang: 'de', item: 'roteiro-camille', legacyFlag: 'camille:orientou',
    legacyFlags: ['camille:orientou', 'camille:mapa-lido', 'pista:freiburg-trem-camille', 'camille'],
    legacyStory: 'camille-encontro', speechLang: 'fr-FR', stationTo: 'freiburg',
  },
]
const cityNames = Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content.name]))
const hugFile = 'public/voz/hug-zjgggl.mp3'
const hugId = 'hug-zjgggl'

function harness(def: DiscoveryDef, level: Level = 'B1', initialRaw: string | null = null, muted = false, audioIds: readonly string[] = []) {
  const el = documentStub()
  const panel = el('#descoberta')
  const vocabPanel = el('#vocab-painel')
  const dados = new Map<string, string>()
  if (initialRaw !== null) dados.set('freiburg-memoria-v1', initialRaw)
  const storage = memoryStorage(false, () => ({ getItem: k => dados.get(k) ?? null, setItem: (k, value) => { dados.set(k, value) } }))
  let mem = storage.load()
  let now = 1000
  function game(cityId: string, lv: Level): Game {
    const city = world.cities[cityId]
    const g = newGame(city.content, city.map, lv, {
      ...mem, progress: mem.progresso[cityId], hero: mem.hero ? { ...mem.hero, city: cityId } : undefined,
      now: now += 10_000,
    }, rpg)
    for (const flag of discoveryRewardFlags(DISCOVERIES, g.state.discoveries, cityId)) {
      if (!g.state.flags.includes(flag)) g.state.flags.push(flag)
    }
    return g
  }
  const ref: { current: Game } = { current: game(def.sourcePoint.cityId, level) }
  const persist = () => { captureMemory(mem, ref.current); storage.save(mem) }
  let lastReq: OpenVocabRequest | undefined
  let callbacks: ReturnType<typeof discoveryVocabCallbacks> | undefined
  const vocab = createVocabController({
    container: vocabPanel as unknown as HTMLElement,
    onPlayAudio: () => { throw new Error('Não há áudio destas descobertas') },
    onLookup: req => callbacks!.onLookup(req),
    onSave: req => callbacks!.onSave(req),
    onRevealTranslation: req => callbacks!.onRevealTranslation?.(req),
  })
  let rec: DiscoverySpeechRecognition | undefined
  let failSpeechStart = false
  let stopped = 0
  const ctrl = createDiscoveryController({
    container: panel as unknown as HTMLElement, discoveries: DISCOVERIES, getGame: () => ref.current,
    cityNames, isMuted: () => muted, availableAudioIds: () => new Set(audioIds),
    onPersist: persist, onWalkTo: at => walk(ref.current, at),
    onWalkToStation: () => walk(ref.current, ref.current.map.stations![0].at, false),
    onOpenVocab: req => {
      expect(req.discovery).toBeDefined()
      callbacks = discoveryVocabCallbacks(ref.current, req.discovery!, persist)
      lastReq = req
      vocab.open(req)
    },
    createSpeechRecognition: () => rec = {
      lang: '', interimResults: true, onresult: null, onend: null,
      start() { if (failSpeechStart) throw Error('microfone indisponível') },
      abort() { stopped++ },
    },
  })
  const hud = createHud(ref, () => { throw Error('fim inesperado') }, {
    choiceReasons: new Map(), bot: false, isBlocked: () => ctrl.isOpen() || vocab.isOpen(),
    onPersist: persist, onOpenVocab: () => {}, onShowEvidence: () => {},
    orders: ORDERS, discoveries: DISCOVERIES,
    onOpenDiscovery: match => {
      if ('target' in match) ctrl.openArrival(match.discovery, match.target)
      else ctrl.openDiscovery(match.discovery, match.point, match.mode)
    },
  })
  const updateHud = () => hud.update(ref.current, {
    project: (at: Vec) => ({ x: at.x, y: at.z, visible: true }),
  } as unknown as View)
  const action = (name: string, dataset?: Record<string, string>) => panel.click(`[data-discovery-action="${name}"]`, dataset)
  const progress = (d = def) => ref.current.state.discoveries[d.id]
  const openAtSource = (d = def) => {
    ctrl.close()
    walk(ref.current, discoveryPointPosition(d.sourcePoint, ref.current.city, ref.current.map))
    expect(nearbyDiscoveryPoint(ref.current, DISCOVERIES)?.discovery.id).toBe(d.id)
    updateHud()
    expect(el('#acao').hidden).toBe(false)
    el('#acao').click()
    expect(ctrl.isOpen()).toBe(true)
  }
  const inspect = () => action('inspect-source')
  const select = (id: string) => action('choose-target', { target: id })
  const atTarget = (d: DiscoveryDef, id: string) => {
    const target = d.targets.find(t => t.id === id)!
    walk(ref.current, discoveryTargetPosition(target, ref.current.map))
    expect(nearbyDiscoveryArrival(ref.current, DISCOVERIES)?.target.id).toBe(id)
    updateHud()
    el('#acao').click()
  }
  const finish = (d: DiscoveryDef, id: string) => {
    action('goto-destination')
    expect(nearbyDiscoveryArrival(ref.current, DISCOVERIES)?.target.id).toBe(id)
    updateHud()
    el('#acao').click()
    action('confirm-arrival', { target: id })
    expect(progress(d).stage).toBe('concluida')
    expect(panel.innerHTML).toContain('Testar outra variante')
  }
  const reload = (cityId = ref.current.city.id, lv = ref.current.state.level, newVisit = false) => {
    ctrl.close(); vocab.close(); persist()
    mem = storage.load()
    if (newVisit) { mem = resetCityVisit(mem, cityId); storage.save(mem) }
    ref.current = game(cityId, lv)
    hud.syncInitialChallenges(ref.current)
    return mem
  }
  const atStation = () => {
    ctrl.close()
    walk(ref.current, ref.current.map.stations![0].at, false)
    expect(ref.current.state.atStation).toBeTruthy()
    stationPanel(ref.current, world, to => reload(to), ORDERS, false, DISCOVERIES)
  }
  const totals = (lang = def.lang) => getLangProfile(ref.current.state.profile, lang)
  const evidence = (d = def) => ref.current.state.evidence.filter(e => e.challengeId === discoveryChallengeId(d))
  const saveWord = (term: string) => {
    panel.click('.vocab-alvo', { vocab: term })
    expect(vocabPanel.hidden).toBe(false)
    expect(vocabPanel.innerHTML).not.toContain('data-vocab-action="audio"')
    if (vocabPanel.querySelector('[data-vocab-action="reveal"]')) vocabPanel.click('[data-vocab-action="reveal"]')
    vocabPanel.click('[data-vocab-action="save"]')
    expect(vocabPanel.innerHTML).toContain('Salvo para revisão')
    vocabPanel.click('[data-vocab-action="save"]')
    expect(vocabPanel.innerHTML).toContain('Já está na sua lista')
    const req = lastReq!
    const alias: Word = { ...req.word, de: '  ' + normalizeTerm(req.word.de, req.lang).toUpperCase().replace(/ /g, '  ') + '  ' }
    expect(vocabKey(req.lang, alias.de)).toBe(vocabKey(req.lang, req.word.de))
    // Mesmo controlador do #vocab-painel com variante de caixa/artigo/espaços.
    vocab.open({ ...req, word: alias })
    vocabPanel.click('[data-vocab-action="save"]')
    expect(vocabPanel.innerHTML).toContain('Já está na sua lista')
    vocabPanel.click('[data-vocab-action="close"]')
    expect(savedWords(ref.current.state.vocab, req.lang).map(w => w.key)).toContain(vocabKey(req.lang, term))
  }
  // Canvas: operações reais de desenho, não pixels ou imagens.
  const strokes: { color: string; at: number[] }[] = []
  const fills: string[] = []
  let lastArc: number[] = []
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: '', lineJoin: '', font: '', textAlign: '', textBaseline: '',
    save() {}, restore() {}, clip() {}, translate() {}, rotate() {},
    clearRect() {}, fillRect() {}, beginPath() { lastArc = [] }, moveTo() {}, lineTo() {}, closePath() {},
    arc(x: number, y: number) { lastArc = [x, y] },
    fill() { fills.push(this.fillStyle) }, stroke() { strokes.push({ color: this.strokeStyle, at: lastArc }) },
    fillText() {}, strokeText() {},
  }
  const minimap = () => {
    fills.length = strokes.length = 0
    const g = ref.current
    const points = DISCOVERIES.filter(d => d.sourcePoint.cityId === g.city.id).map(d => discoveryPointPosition(d.sourcePoint, g.city, g.map))
    const draw = createMinimap(
      { width: 160, height: 160, getContext: () => ctx, addEventListener() {} } as unknown as HTMLCanvasElement,
      () => ref.current,
      () => ({ x: 0, z: 1 }),
      [],
      game => ({
        rumo: { x: 0, z: 1 },
        bicicleta: null,
        pontosDescoberta: points,
        destinosDescoberta: DISCOVERIES.flatMap(d => {
          const dest = activeDiscoveryDestination(d, game.state.discoveries[d.id])
          return dest && dest.cityId === game.city.id ? [discoveryTargetPosition(dest.target, game.map)] : []
        }),
      }),
    )
    draw(g)
    const t = transformacaoMini({ x: 0, z: 1 }, g.state.player, 160)
    const visiblePoint = points.some(pt => {
      const q = paraTela(t, pt)
      return !prenderNaBorda(q.x, q.y, 80, 80 - 9 * (160 / 120)).fora
    })
    if (visiblePoint) expect(fills).toContain('#1f7a6e')
    return strokes.filter(s => s.color === '#ffd447')
  }
  return {
    panel, vocabPanel, el, ctrl, ref, persist, reload, progress, action, inspect, select, finish,
    updateHud, openAtSource, atTarget, atStation, totals, evidence, saveWord, minimap,
    memory: () => storage.load(), recognition: () => rec!, stopped: () => stopped,
    failSpeech: () => { failSpeechStart = true },
  }
}

function expectOnly(h: ReturnType<typeof harness>, lang: string, skill?: Skill, demonstrated = 0) {
  const p = h.totals(lang)
  for (const sk of SKILLS) expect(p[sk].demonstrado, lang + ':' + sk).toBe(sk === skill ? demonstrated : 0)
  // Nem sequer exposição de escuta num painel textual.
  expect(p.escuta.exposicao).toBe(0)
}

describe.each(scenarios)('QA real: $def.id ($def.lang)', ({ def, ids, cues, details, writing, speaking, word, otherLang, item, speechLang, legacyFlag, legacyFlags, legacyStory, stationTo }) => {
  it.each(['A2', 'B1'] as const)('leitura limpa em %s: apenas leitura; UI nunca conta escuta', level => {
    const h = harness(def, level, null, false, [hugId])
    h.openAtSource()
    expect(h.panel.innerHTML).not.toContain('<svg class="descoberta-svg')
    expect(h.panel.innerHTML).not.toContain(def.variants[0].id)
    expect(h.panel.innerHTML).toContain('Sem áudio nesta atividade')
    const before = construirVisaoDescoberta(def, def.variants[0], h.progress(), level, false, world)
    expect(before.falasFonte).toEqual([])
    expect(before).not.toHaveProperty('varianteId')
    h.inspect()
    expect(h.panel.innerHTML).not.toContain(def.variants[0].id)
    const after = construirVisaoDescoberta(def, def.variants[0], h.progress(), level, false, world)
    expect(after.falasFonte).toHaveLength(def.variants[0].source[level].lines.length)
    expect(Object.isFrozen(after)).toBe(true)
    expect(Object.isFrozen(after.alvos[0])).toBe(true)
    h.select(ids[0])
    expect(h.progress().resolvedMode).toBe('leitura')
    expectOnly(h, def.lang, 'leitura', 1)
    expect(h.totals(def.lang).leitura.exposicao).toBe(1)
    expectOnly(h, otherLang)
  })

  it.each(['glosa', 'dica', 'painel', 'cego', 'A1→B1', 'frase sem fonte'] as const)('%s não produz evidência autônoma', help => {
    const h = harness(def, help === 'A1→B1' ? 'A1' : 'B1', null, true)
    h.openAtSource()
    if (help === 'A1→B1') {
      expect(h.panel.innerHTML).toContain('<svg')
      h.action('close')
      h.reload(def.sourcePoint.cityId, 'B1', true)
      expect(h.progress().assists).toEqual(expect.arrayContaining(['glosa', 'seta']))
      h.openAtSource()
    }
    if (help !== 'cego' && help !== 'frase sem fonte') h.inspect()
    if (help === 'glosa') h.action('reveal-gloss')
    if (help === 'dica') {
      h.action('request-hint')
      expect(h.panel.innerHTML).toContain('Dica graduada')
    }
    if (help === 'painel') {
      h.saveWord(word)
      expect(h.progress().assists).toContain('painel')
    }
    if (help === 'frase sem fonte') h.panel.submit(writing)
    else h.select(ids[0])
    expect(h.progress().stage).toBe('destino-descoberto')
    expectOnly(h, def.lang)
    const skill = help === 'frase sem fonte' ? 'escrita' : 'leitura'
    expect(h.totals()[skill].exposicao).toBe(1)
    expect(h.evidence().every(e => scoreEvidence(e).demonstrado === 0)).toBe(true)
  })

  it('escrita autoral pelo formulário e fala autoral pelo microfone são exclusivas', () => {
    const w = harness(def)
    w.openAtSource(); w.inspect()
    w.panel.submit(writing)
    expect(w.progress().resolvedMode).toBe('escrita')
    expectOnly(w, def.lang, 'escrita', 1)
    expect(w.evidence().at(-1)).toMatchObject({ modalidade: 'escrita-curta', producaoPropria: true })
    const f = harness(def)
    f.openAtSource(); f.inspect()
    f.action('mic')
    const rec = f.recognition()
    expect(rec.lang).toBe(speechLang)
    expect(rec.interimResults).toBe(false)
    rec.onresult!({ results: [[{ transcript: speaking }]] })
    expect(f.progress().resolvedMode).toBe('fala')
    expectOnly(f, def.lang, 'fala', 1)
    expect(f.evidence().at(-1)).toMatchObject({ modalidade: 'fala-livre', producaoPropria: true })
    expect(f.panel.innerHTML).not.toContain('name="t"')
  })

  it('cópia de opção e de pista, erro e recuperação: apenas exposição', () => {
    const h = harness(def)
    h.openAtSource(); h.inspect()
    const title = def.targets.find(t => t.id === ids[0])!.title
    h.panel.submit(title)
    expect(h.panel.innerHTML).toContain('Evite copiar exatamente')
    const source = def.variants[0].source.B1.lines.at(-1)!.text
    h.panel.submit(source)
    expect(h.panel.innerHTML).toContain('Evite copiar exatamente')
    expect(h.progress().wrongAttempts).toBe(2)
    h.panel.submit(writing)
    expect(h.progress().stage).toBe('destino-descoberto')
    expectOnly(h, def.lang)
    expect(h.totals().escrita.exposicao).toBeCloseTo(1.6)
    expect(h.evidence().map(e => e.producaoPropria)).toEqual([false, false, true])
  })

  it.each([false, true])('escuta zero sem clipe da fonte (mudo=%s), mesmo com MP3 alheio real', muted => {
    expect(statSync(hugFile).size).toBeGreaterThan(0)
    const h = harness(def, 'B1', null, muted, [hugId])
    h.openAtSource()
    expect(recordDiscoveryAudioPlayed(h.ref.current, def, hugId, {
      muted, audioOnly: true, availableAudioIds: new Set([hugId]),
    })).toBe(false)
    h.inspect()
    h.select(ids[0])
    expectOnly(h, def.lang, 'leitura', 1)
    expect(h.progress().audioVerified).toBeUndefined()
  })

  it('resultado de microfone tardio não altera painel reaberto; falha do dispositivo é recuperável', () => {
    const h = harness(def)
    h.openAtSource(); h.inspect(); h.action('mic')
    const old = h.recognition().onresult!
    h.action('close'); h.openAtSource()
    old({ results: [[{ transcript: speaking }]] })
    expect(h.progress().stage).toBe('fonte-aberta')
    expect(h.stopped()).toBe(1)
    expectOnly(h, def.lang)
    h.failSpeech(); h.action('mic')
    expect(h.panel.innerHTML).toContain('Microfone indisponível')
    h.panel.submit(writing)
    expectOnly(h, def.lang, 'escrita', 1)
  })

  it('3 variantes caminham e recuperam, rótulos/minimapa/estação refletem estado; replay e reload não pagam de novo', () => {
    const h = harness(def)
    h.ctrl.openList()
    h.panel.click('[data-discovery-list-action="open"]', { discovery: def.id })
    expect(h.panel.innerHTML).toContain('data-discovery-action="goto-source"')
    expect(h.progress()).toBeUndefined()
    h.action('goto-source')
    h.updateHud()
    const sourceLabel = h.el('#rotulos').children.find(el => el.textContent === '🗺️ ' + def.sourcePoint.label)!
    expect(sourceLabel.hidden).toBe(false)
    expect(h.minimap()).toHaveLength(0)
    expect(h.el('#rotulos').children.some(el => el.textContent.startsWith('★ ') && !el.hidden)).toBe(false)
    expect(renderStationHtml(h.ref.current, world, ORDERS, DISCOVERIES)).not.toContain(def.travelPrompts![0].title)
    h.el('#acao').click()
    let rewardSnapshot: unknown
    for (const i of [0, 1, 2, 0]) {
      expect(h.progress().variantId).toBe(def.variants[i].id)
      h.inspect()
      expect(plain(h.panel.innerHTML)).toMatch(cues[i])
      expect([...h.panel.innerHTML.matchAll(/data-target-pos="(\d+)" data-target-id="([^"]+)"/g)]
        .map(m => m[2])).toEqual(def.targets.map(t => t.id))
      const target = def.targets.find(t => t.id === ids[i])!
      h.action('inspect-target', { target: target.id })
      expect(plain(h.panel.innerHTML)).toMatch(details[i])
      if (i === 0 && rewardSnapshot === undefined) {
        h.select(ids[1])
        expect(h.progress().wrongAttempts).toBe(1)
        expect(h.panel.innerHTML).toContain('Ainda não é este destino')
      }
      h.select(ids[i])
      expect(h.progress().chosenTargetId).toBe(ids[i])
      const rings = h.minimap()
      expect(rings).toHaveLength(1)
      const at = discoveryTargetPosition(target, h.ref.current.map)
      const t = transformacaoMini({ x: 0, z: 1 }, h.ref.current.state.player, 160)
      const raw = paraTela(t, at)
      const expected = prenderNaBorda(raw.x, raw.y, 80, 80 - 9 * (160 / 120))
      expect(rings[0].at[0]).toBeCloseTo(expected.x)
      expect(rings[0].at[1]).toBeCloseTo(expected.y)
      h.updateHud()
      // Longe do destino quem guia é o anel do minimapa; o rótulo ★ só aparece ao chegar perto.
      expect(h.el('#rotulos').children.some(el => el.textContent === '★ ' + target.title && !el.hidden)).toBe(false)
      const antes = h.ref.current.state.player
      h.ref.current.state.player = { x: at.x + 1, z: at.z }
      h.updateHud()
      const label = h.el('#rotulos').children.find(el => el.textContent === '★ ' + target.title)!
      expect(label.hidden).toBe(false)
      expect(label.style.transform).toContain(`translate(${Math.round(at.x)}px, ${Math.round(at.z)}px)`)
      h.ref.current.state.player = antes
      // Mesmo ID do destino sem presença física não confirma a chegada.
      expect(confirmDiscoveryArrival(h.ref.current, def, ids[i])).toMatchObject({ ok: false, tooFar: true })
      expect(h.progress().stage).toBe('destino-descoberto')
      if (i === 0 && rewardSnapshot === undefined) {
        h.ctrl.close()
        h.atTarget(def, ids[1])
        expect(h.panel.innerHTML).toContain('Marco diferente do destino descoberto')
        expect(h.progress().wrongArrivals).toBe(1)
      }
      h.finish(def, ids[i])
      expect(h.minimap()).toHaveLength(0)
      h.updateHud()
      expect(h.el('#rotulos').children.some(el => el.textContent.startsWith('★ ') && !el.hidden)).toBe(false)
      expect(h.ref.current.state.hero.items[item]).toBe(1)
      expect(getItemProvenance(h.ref.current.state.hero, item)).toEqual([def.discoverReward!.reward!.provenance])
      if (!rewardSnapshot) rewardSnapshot = structuredClone(h.ref.current.state.hero)
      else expect(h.ref.current.state.hero).toEqual(rewardSnapshot)
      expect(h.ref.current.state.flags).toEqual(expect.arrayContaining([...def.discoverReward!.flags!, ...def.arrivalReward!.flags!]))
      expect(renderStationHtml(h.ref.current, world, ORDERS, DISCOVERIES)).toContain(def.travelPrompts![0].title)
      if (h.progress().completedVariants.length === 3 && i === 0) break
      // O botão de replay é acionado no destino físico, longe da fonte:
      // deve preparar a variante, não exibir a pista daquele lugar.
      h.action('next-variant')
      expect(h.progress().stage).toBe('nao-iniciada')
      expect(h.panel.innerHTML).toContain('goto-source')
      expect(h.panel.innerHTML).not.toContain('inspect-source')
      const previous = structuredClone(h.progress())
      h.reload(def.sourcePoint.cityId, 'B1')
      expect(h.progress()).toEqual(previous)
      h.openAtSource()
      expect(renderStationHtml(h.ref.current, world, ORDERS, DISCOVERIES)).toContain(def.travelPrompts![0].title)
    }
    expect(h.progress().completedVariants).toEqual(def.variants.map(v => v.id))
    expect(h.totals().leitura.demonstrado).toBe(2) // primeira recuperação e replay não contam
    expect(h.totals().leitura.exposicao).toBeCloseTo(4.3)
    expect(h.evidence().at(-1)!.assists).toContain('escolha-guiada')
    h.atStation()
    expect(h.el('#estacao').hidden).toBe(false)
    expect(h.el('#estacao').innerHTML).toContain(def.travelPrompts![0].title)
    expect(h.el('#estacao').querySelector('button[data-to]')!.dataset.to).toBe(stationTo)
  })

  it('save parcial e legado do PR #46 conservam ajuda, flags, inventário e recompensa única', () => {
    const h = harness(def)
    h.openAtSource(); h.inspect(); h.action('request-hint'); h.action('close')
    const broken = JSON.parse(JSON.stringify(h.memory())) as SavedState
    const p = broken.discoveries![def.id]
    // Metadados incompletos de uma primeira tentativa: nunca presumir autonomia.
    delete (p as Partial<typeof p>).hintUsed
    p.assists = []
    const partial = harness(def, 'B1', JSON.stringify(broken))
    partial.openAtSource(); partial.select(ids[0])
    expectOnly(partial, def.lang)
    expect(partial.totals().leitura.exposicao).toBe(1)
    const mid = partial.memory()
    delete (mid.discoveries![def.id] as Partial<typeof p>).rewarded
    const restored = harness(def, 'B1', JSON.stringify(mid))
    expect(restored.progress().rewarded.discover).toBe(true)
    restored.ctrl.openDiscovery(def)
    restored.finish(def, ids[0])
    expect(restored.ref.current.state.hero.items[item]).toBe(1)
    const done = restored.memory()
    delete (done.discoveries![def.id] as Partial<typeof p>).rewarded
    const again = harness(def, 'B1', JSON.stringify(done))
    expect(again.progress().rewarded).toEqual({ discover: true, arrival: true })
    again.openAtSource()
    expect(again.panel.innerHTML).toContain('Resumo de evidências')
    expect(again.ref.current.state.hero).toEqual(restored.ref.current.state.hero)

    // Flags do save v3 do storylet anterior à fábrica (PR #46).
    const cityId = def.sourcePoint.cityId
    const legacy = harness(def, 'B1', JSON.stringify({
      v: 3, hero: { city: cityId, xp: 7, items: def.lang === 'de' ? { [item]: 1 } : {}, friends: { [def.discoverReward!.reward!.friend!]: 1 },
        ...(def.lang === 'de' ? { itemProvenance: { [item]: [{ city: cityId, npc: 'klara', story: 'Leitura da placa histórica do Historisches Kaufhaus com Klara' }] } } : {}) },
      world: { [cityId]: { flags: legacyFlags, completedStorylets: [legacyStory], npcMemory: { [def.sourcePoint.npcId!]: { affinity: 1 } } } },
      diary: { v: 1, entries: [{ city: cityId, storylet: legacyStory }] },
      orders: { 'hug-padaria': { variantId: 'pedido-legado', stage: 'pista-lida' } },
    }))
    legacy.reload(cityId, 'B1', true)
    expect(legacy.ref.current.state.flags).toContain(legacyFlag)
    expect(legacy.memory().world?.[cityId]?.completedStorylets).toContain(legacyStory)
    // (#21) npcMemory é normalizado (campos padrão completados) e o diário só guarda entradas do schema DiaryEntry.
    expect(legacy.memory().world?.[cityId]?.npcMemory).toEqual({ [def.sourcePoint.npcId!]: expect.objectContaining({ affinity: 1 }) })
    expect(legacy.memory().diary?.entries ?? []).not.toContainEqual({ city: cityId, storylet: legacyStory })
    expect(legacy.memory().orders?.['hug-padaria']).toBeDefined()
    legacy.openAtSource(); legacy.inspect()
    const before = structuredClone(legacy.ref.current.state.hero)
    legacy.select(ids[0])
    expect(legacy.ref.current.state.hero).toEqual(before)
    expect(legacy.progress().rewarded.discover).toBe(true)
    expect(legacy.ref.current.state.flags).toEqual(expect.arrayContaining(legacyFlags))
    legacy.finish(def, ids[0])
    expect(legacy.progress().rewarded.arrival).toBe(true)
  })
})

it('dois idiomas, um #vocab-painel/VocabStore e o mesmo save de ida e volta', () => {
  const [de, fr] = scenarios
  const h = harness(de.def)
  h.openAtSource(); h.inspect(); h.saveWord(de.word)
  h.select(de.ids[0]); h.finish(de.def, de.ids[0])
  h.reload('freiburg', 'B1', true)
  h.openAtSource()
  expect(h.panel.innerHTML).toContain('Resumo de evidências')
  expect(h.panel.innerHTML).toContain('Palavras salvas <small>(1)</small>')
  // Já consultou painel; demonstra só em variante inédita.
  h.action('next-variant'); h.openAtSource(); h.inspect(); h.select(de.ids[1]); h.finish(de.def, de.ids[1])
  const deProfile = structuredClone(h.totals('de'))
  expect(deProfile.leitura.demonstrado).toBe(1)
  expectOnly(h, 'fr')
  h.atStation()
  h.el('#estacao').click('button[data-to]', { to: 'strasbourg' })
  expect(h.ref.current.city.id).toBe('strasbourg')
  h.openAtSource(fr.def); h.inspect(); h.saveWord(fr.word)
  h.select(fr.ids[0]); h.finish(fr.def, fr.ids[0])
  h.action('next-variant'); h.openAtSource(fr.def); h.inspect(); h.select(fr.ids[1]); h.finish(fr.def, fr.ids[1])
  const frProfile = structuredClone(h.totals('fr'))
  expect(frProfile.leitura.demonstrado).toBe(1)
  expect(h.totals('de')).toEqual(deProfile)
  const entries = h.memory().vocab.entries
  const deKey = vocabKey('de', de.word), frKey = vocabKey('fr', fr.word)
  expect(Object.values(entries).filter(e => e.saved).map(e => e.key).sort()).toEqual([deKey, frKey])
  for (const key of [deKey, frKey]) expect(entries[key]).toMatchObject({ saved: true, recuperacoes: 0, intervaloDias: 0 })
  h.atStation()
  h.el('#estacao').click('button[data-to]', { to: 'freiburg' })
  expect(h.ref.current.city.id).toBe('freiburg')
  expect(h.totals('fr')).toEqual(frProfile)
  expect(h.totals('de')).toEqual(deProfile)
  expect(h.ref.current.state.vocab.entries).toEqual(entries)
  expect(h.ref.current.state.savedByChallenge[discoveryChallengeId(de.def)]).toEqual([deKey])
  expect(h.memory().progresso.strasbourg.savedByChallenge[discoveryChallengeId(fr.def)]).toEqual([frKey])
})

it('motor/UI genéricos não acoplam IDs de caso; áudio real é apenas o arquivo legado', () => {
  for (const file of ['src/core/descobertas.ts', 'src/ui/descobertas.ts', 'src/ui/hud.ts', 'src/main.ts']) {
    const code = readFileSync(file, 'utf8')
    // Kaufhaus no HUD é o rótulo anterior da regata, não um ID de descoberta.
    expect(code).not.toMatch(/\b(?:klara|camille|kaufhaus|kammerzell)\b/)
  }
  for (const d of DISCOVERIES) for (const v of d.variants) for (const lv of ['A1', 'A2', 'B1'] as const) {
    expect(v.source[lv].lines.every(l => l.audioClipId === undefined)).toBe(true)
  }
})
