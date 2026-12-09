import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { CANONICAL_KNOWLEDGE, choose, newGame, setNpcFocus, step, visibleChoices, type Game } from '../core/game.ts'
import { LEVELS, type Level } from '../core/types.ts'
import { isSpeaking, loadVoices, setMuted, speak, stop as stopAudio } from '../audio.ts'
import { clipId } from '../core/clip.ts'
import type { View } from '../render/scene.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { createOrderController } from './encomendas.ts'
import { createGuideController } from './guia.ts'
import {
  MOTIFS,
  currentMotifState,
  onMotifChange,
  playMotif,
  stopMotif,
  type AudioContextLike,
  type AudioParamLike,
  type GainNodeLike,
  type MotifPlaybackState,
  type OscillatorNodeLike,
} from '../audio-motivos.ts'
import { createHud, renderDialogHtml, type HudPedagogyHooks } from './hud.ts'
import { renderSheetHtml } from './ficha.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory, type SavedState } from './pedagogia-bridge.ts'

function openGame(mem?: SavedState, level: Level = 'A1'): Game {
  return newGame(
    strasbourg,
    strasbourgMapa,
    level,
    mem
      ? {
          hero: mem.hero && { ...mem.hero, city: 'strasbourg' },
          lenaAmiga: mem.lenaAmiga,
          profile: mem.profile,
          vocab: mem.vocab,
          progress: mem.progresso.strasbourg,
          progresso: mem.progresso,
          world: mem.world,
          diary: mem.diary,
          orders: mem.orders,
          freeExplore: true,
          now: 5000,
        }
      : { now: 5000 },
    rpg,
  )
}

function approachEstojo(g: Game): Game {
  const spot = strasbourg.spots![0]
  g.state.player = { ...spot.at }
  step(g, 0.1)
  return g
}

function walkAwayFromEstojo(g: Game): void {
  g.state.player = { ...strasbourgMapa.anchors.start }
  step(g, 0.1)
}

function reopenStrasbourg(mem: SavedState, g: Game, level: Level = g.state.level): Game {
  captureMemory(mem, g)
  const reloaded = loadSavedMemory(serializeSavedMemory(mem))
  return openGame(reloaded, level)
}

function makeFakeAudioContext() {
  const oscillators: { stop: ReturnType<typeof vi.fn<() => void>>; disconnect: ReturnType<typeof vi.fn<() => void>> }[] = []
  const gains: { setValueAtTime: ReturnType<typeof vi.fn<(value: number, startTime: number) => void>>; cancelScheduledValues: ReturnType<typeof vi.fn<(cancelTime: number) => void>> }[] = []
  const param = () => {
    const setValueAtTime = vi.fn<(value: number, startTime: number) => void>()
    const linearRampToValueAtTime = vi.fn<(value: number, endTime: number) => void>()
    const exponentialRampToValueAtTime = vi.fn<(value: number, endTime: number) => void>()
    const cancelScheduledValues = vi.fn<(cancelTime: number) => void>()
    const p: AudioParamLike & {
      setValueAtTime: typeof setValueAtTime
      cancelScheduledValues: typeof cancelScheduledValues
    } = {
      value: 0,
      setValueAtTime,
      linearRampToValueAtTime,
      exponentialRampToValueAtTime,
      cancelScheduledValues,
    }
    return p
  }
  const ctx: AudioContextLike = {
    currentTime: 1,
    state: 'running',
    destination: { connect: vi.fn() },
    resume: vi.fn(),
    createOscillator: vi.fn(() => {
      const stop = vi.fn<() => void>()
      const disconnect = vi.fn<() => void>()
      oscillators.push({ stop, disconnect })
      const osc: OscillatorNodeLike = {
        type: 'sawtooth',
        frequency: param(),
        detune: param(),
        connect: vi.fn(),
        disconnect,
        start: vi.fn(),
        stop,
      }
      return osc
    }),
    createGain: vi.fn(() => {
      const gParam = param()
      gains.push({ setValueAtTime: gParam.setValueAtTime, cancelScheduledValues: gParam.cancelScheduledValues })
      const node: GainNodeLike = {
        gain: gParam,
        connect: vi.fn(),
        disconnect: vi.fn(),
      }
      return node
    }),
    createBiquadFilter: vi.fn(() => ({
      type: 'lowpass' as BiquadFilterType,
      frequency: param(),
      Q: param(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
  }
  return { ctx, oscillators, gains }
}

afterEach(() => {
  stopAudio()
  setMuted(false)
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('UI do diálogo do bis do Théo (renderDialogHtml)', () => {
  it('renderiza em theo_estreia os dois motivos (3/4 vs 2/4), alvo-toque e equivalente visual legível', () => {
    const g = approachEstojo(openGame(undefined, 'A1'))
    expect(g.state.node).toBe('theo_estreia')

    const html = renderDialogHtml(g)
    expect(html).toContain('class="motivos"')
    expect(html).toContain('class="motivo-btn alvo-toque" data-motif="valsa"')
    expect(html).toContain('class="motivo-btn alvo-toque" data-motif="alegre"')
    expect(html).toContain('3/4 suave')
    expect(html).toContain('2/4 animado')
    expect(html).toContain('▶ Ouvir')
    expect(html).toContain('class="motivo-visual" role="status" aria-live="polite"')
    expect(html).toContain(MOTIFS.valsa.moodPt)
    expect(html).toContain(MOTIFS.valsa.patternText)
    expect(html).toContain(MOTIFS.alegre.moodPt)
    expect(html).toContain(MOTIFS.alegre.patternText)

    const valsaBars = html.match(/data-motif-track="valsa"[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? ''
    const alegreBars = html.match(/data-motif-track="alegre"[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? ''
    expect((valsaBars.match(/class="motivo-barra(?:\s|")/g) ?? []).length).toBe(MOTIFS.valsa.steps.length)
    expect((alegreBars.match(/class="motivo-barra(?:\s|")/g) ?? []).length).toBe(MOTIFS.alegre.steps.length)
  })

  it('renderiza reconhecimento em francês em theo_bis_retorno, motivo único em theo_bis_tocar e releitura em theo_pos_bis', () => {
    const mem = loadSavedMemory(null, 5000)
    const g1 = approachEstojo(openGame(mem, 'A1'))
    choose(g1, visibleChoices(g1).find(c => c.set?.includes('theo:estilo-valsa'))!)
    choose(g1, visibleChoices(g1).find(c => c.effect === 'fechar')!)

    const g2 = approachEstojo(reopenStrasbourg(mem, g1, 'A2'))
    expect(g2.state.node).toBe('theo_bis_retorno')
    const retornoHtml = renderDialogHtml(g2)
    expect(retornoHtml).toContain('Je n’ai pas oublié')
    expect(retornoHtml).toContain('valse')
    expect(retornoHtml).toContain('data-motif="valsa"')
    expect(retornoHtml).toContain('data-motif="alegre"')
    expect(retornoHtml).toContain('3/4')
    expect(retornoHtml).toContain('2/4')

    choose(g2, visibleChoices(g2).find(c => c.set?.includes('theo:bis-repetir'))!)
    expect(g2.state.node).toBe('theo_bis_tocar')
    const tocarHtml = renderDialogHtml(g2)
    expect(tocarHtml).toContain('Valse du Quai de l’Ill')
    expect(tocarHtml).toContain('data-motif="valsa"')
    expect(tocarHtml).not.toContain('data-motif="alegre"')

    choose(g2, visibleChoices(g2).find(c => c.set?.includes('theo:dedicatoria:roux'))!)
    walkAwayFromEstojo(g2)
    approachEstojo(g2)
    expect(g2.state.node).toBe('theo_pos_bis')
    const posHtml = renderDialogHtml(g2)
    expect(posHtml).toContain('Valse du Quai de l’Ill')
    expect(posHtml).toContain('Madame Roux')
    expect(posHtml).toContain('data-motif="valsa"')
    expect(posHtml).toContain('data-motif="alegre"')
  })

  it('escapa HTML malicioso em falas e rótulos dinâmicos de motivos no diálogo', () => {
    const g = approachEstojo(openGame(undefined, 'A1'))
    const origMotifs = g.city.dialog.A1.theo_estreia.motifs
    g.state.shown = [{ who: 'theo', de: '<img src=x onerror=1> Salut !', pt: '<script>bad()</script>' }]
    g.city.dialog.A1.theo_estreia.motifs = [{ id: 'valsa', label: '<b>Valsa</b> <script>x()</script>' }]
    try {
      const html = renderDialogHtml(g)
      expect(html).not.toContain('<img src=x')
      expect(html).not.toContain('<script>bad()</script>')
      expect(html).not.toContain('<script>x()</script>')
      expect(html).toContain('&lt;img src=x onerror=1&gt;')
      expect(html).toContain('&lt;script&gt;bad()&lt;/script&gt;')
      expect(html).toContain('&lt;b&gt;Valsa&lt;/b&gt; &lt;script&gt;x()&lt;/script&gt;')
    } finally {
      g.city.dialog.A1.theo_estreia.motifs = origMotifs
    }
  })
})

describe('percurso completo no mudo com pista visual e zero fr.escuta', () => {
  it('no mudo, playMotif(valsa) e playMotif(alegre) atualizam o equivalente visual sem criar áudio', () => {
    vi.useFakeTimers()
    setMuted(true)
    const g = approachEstojo(openGame(undefined, 'A1'))
    const audioFactory = vi.fn(() => makeFakeAudioContext().ctx)
    const seen: MotifPlaybackState[] = []
    const unsub = onMotifChange(st => seen.push(st))

    expect(playMotif('valsa', { audioContextFactory: audioFactory })).toBe(true)
    expect(audioFactory).not.toHaveBeenCalled()
    expect(currentMotifState()).toMatchObject({ motifId: 'valsa', playing: true, stepIndex: 0, bar: 1, beat: 1, muted: true })

    const valsaHtml = renderDialogHtml(g)
    expect(valsaHtml).toContain('Modo mudo · pista visual ativa')
    expect(valsaHtml).toContain('Visualizar no mudo')
    expect(valsaHtml).toContain('Visualizando no mudo')
    expect(valsaHtml).toContain('Compasso 1/3 · Tempo 1 · Pista visual no mudo')
    expect(valsaHtml).toContain('class="motivo-barra ativa compasso-inicio" data-step="0"')

    vi.advanceTimersByTime(600)
    expect(currentMotifState().stepIndex).toBe(1)
    expect(renderDialogHtml(g)).toContain('class="motivo-barra ativa" data-step="1"')

    expect(playMotif('alegre', { audioContextFactory: audioFactory })).toBe(true)
    expect(audioFactory).not.toHaveBeenCalled()
    expect(currentMotifState()).toMatchObject({ motifId: 'alegre', playing: true, stepIndex: 0, bar: 1, beat: 1, muted: true })

    const alegreHtml = renderDialogHtml(g)
    expect(alegreHtml).toContain('Danse des Ponts Couverts (2/4 animado) · Compasso 1/3 · Tempo 1 · Pista visual no mudo')
    expect(alegreHtml).toContain('data-motif-track="alegre"')

    vi.advanceTimersByTime(4000)
    expect(currentMotifState().playing).toBe(false)
    expect(seen.some(s => s.motifId === 'valsa' && s.muted)).toBe(true)
    expect(seen.some(s => s.motifId === 'alegre' && s.muted)).toBe(true)
    unsub()
  })

  it('percurso 1 no mudo: valsa → fechar/reabrir → repetir completa com pista visual e zero fr.escuta', () => {
    vi.useFakeTimers()
    setMuted(true)
    const audioFactory = vi.fn(() => makeFakeAudioContext().ctx)
    const mem = loadSavedMemory(null, 5000)

    const g1 = approachEstojo(openGame(mem, 'A1'))
    playMotif('valsa', { audioContextFactory: audioFactory })
    expect(renderDialogHtml(g1)).toContain('Pista visual no mudo')
    stopMotif()

    choose(g1, visibleChoices(g1).find(c => c.set?.includes('theo:estilo-valsa'))!)
    choose(g1, visibleChoices(g1).find(c => c.effect === 'fechar')!)

    const g2 = approachEstojo(reopenStrasbourg(mem, g1, 'A1'))
    expect(g2.state.node).toBe('theo_bis_retorno')
    expect(renderDialogHtml(g2)).toContain('Je me souviens')
    expect(renderDialogHtml(g2)).toContain('Visualizar no mudo')

    choose(g2, visibleChoices(g2).find(c => c.set?.includes('theo:bis-repetir'))!)
    expect(g2.state.node).toBe('theo_bis_tocar')
    playMotif('valsa', { audioContextFactory: audioFactory })
    expect(renderDialogHtml(g2)).toContain('Valse du Quai de l’Ill (3/4 suave) · Compasso 1/3 · Tempo 1 · Pista visual no mudo')
    stopMotif()

    choose(g2, visibleChoices(g2).find(c => c.set?.includes('theo:dedicatoria:roux'))!)
    expect(audioFactory).not.toHaveBeenCalled()
    expect(g2.state.flags).toContain('theo:bis-concluido')
    expect(g2.state.profile.fr.escuta).toMatchObject({ demonstrado: 0, exposicao: 0 })
    expect(g2.state.evidence.some(ev => ev.skill === 'escuta')).toBe(false)
  })

  it('percurso 2 no mudo: alegre → voltar → surpreender completa com pista visual e zero fr.escuta', () => {
    vi.useFakeTimers()
    setMuted(true)
    const audioFactory = vi.fn(() => makeFakeAudioContext().ctx)

    const g = approachEstojo(openGame(undefined, 'A2'))
    playMotif('alegre', { audioContextFactory: audioFactory })
    expect(renderDialogHtml(g)).toContain('Danse des Ponts Couverts (2/4 animado) · Compasso 1/3 · Tempo 1 · Pista visual no mudo')
    stopMotif()

    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:estilo-alegre'))!)
    choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)

    walkAwayFromEstojo(g)
    approachEstojo(g)
    expect(g.state.node).toBe('theo_bis_retorno')
    expect(renderDialogHtml(g)).toContain('Je n’ai pas oublié')
    expect(renderDialogHtml(g)).toContain('joyeux')

    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:bis-surpreender'))!)
    expect(g.state.node).toBe('theo_bis_tocar')
    playMotif('valsa', { audioContextFactory: audioFactory })
    expect(renderDialogHtml(g)).toContain('Valse du Quai de l’Ill (3/4 suave)')
    stopMotif()

    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:dedicatoria:lena'))!)
    walkAwayFromEstojo(g)
    approachEstojo(g)
    expect(g.state.node).toBe('theo_pos_bis')
    expect(renderDialogHtml(g)).toContain('Lena')
    expect(audioFactory).not.toHaveBeenCalled()
    expect(g.state.profile.fr.escuta).toMatchObject({ demonstrado: 0, exposicao: 0 })
    expect(g.state.evidence.some(ev => ev.skill === 'escuta')).toBe(false)
  })
})

describe('ficha do personagem com procedência da dedicatória (renderSheetHtml)', () => {
  it('exibe Dédicace de l’Ill com título musical escolhido e dedicatória no Inventário e Coleção', () => {
    const g = approachEstojo(openGame(undefined, 'A1'))
    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:estilo-valsa'))!)
    choose(g, visibleChoices(g).find(c => c.effect === 'fechar')!)
    walkAwayFromEstojo(g)
    approachEstojo(g)
    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:bis-surpreender'))!)
    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:dedicatoria:lena'))!)

    const html = renderSheetHtml(g, { activePriorities: [], now: 6000 })
    expect(html).toContain('Dédicace de l’Ill')
    expect(html).toContain('Chanson d’Alsace')
    expect(html).toContain('class="item-provenance"')
    const items = html.match(/<li\b[\s\S]*?<\/li>/g) ?? []
    for (const name of ['Dédicace de l’Ill', 'Chanson d’Alsace']) {
      expect(items.find(li => li.includes(name))).toContain('class="item-provenance"')
    }
    expect(html).toContain('Bis à beira do Ill: « Danse des Ponts Couverts »')
    expect(html).toContain('surpresa · dedicada a Lena (Freiburg)')
    expect(html).toContain('Strasbourg · Théo')
  })

  it('escapa HTML dinâmico em itemProvenance na ficha', () => {
    const g = openGame(undefined, 'A1')
    g.state.hero.items['dedicatoria-ill'] = 1
    g.state.hero.collection.push('cancao-alsacia')
    g.state.hero.itemProvenance = {
      'dedicatoria-ill': [
        {
          city: '<img src=x>',
          npc: '<b>Théo</b>',
          story: '<script>alert(1)</script>',
          note: 'para <svg onload=1>',
        },
      ],
      'cancao-alsacia': [
        {
          city: 'strasbourg',
          story: '<em>bis</em>',
        },
      ],
    }

    const html = renderSheetHtml(g, { activePriorities: [], now: 6000 })
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).not.toContain('<img src=x>')
    expect(html).not.toContain('<svg onload=1>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&lt;img src=x&gt;')
    expect(html).toContain('&lt;b&gt;Théo&lt;/b&gt;')
    expect(html).toContain('para &lt;svg onload=1&gt;')
    expect(html).toContain('&lt;em&gt;bis&lt;/em&gt;')
  })
})

describe('parada do motivo ao mutar e ao sair da cena + integrações de UI', () => {
  it('silencia áudio imediatamente ao mutar (setMuted(true)) e encerra tudo com stopMotif()', () => {
    vi.useFakeTimers()
    setMuted(false)
    const g = approachEstojo(openGame(undefined, 'A1'))
    const fake = makeFakeAudioContext()

    expect(playMotif('valsa', { audioContextFactory: () => fake.ctx })).toBe(true)
    expect(fake.oscillators.length).toBeGreaterThan(0)
    expect(currentMotifState().playing).toBe(true)
    expect(currentMotifState().muted).toBe(false)

    setMuted(true)
    expect(currentMotifState().muted).toBe(true)
    expect(fake.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)
    expect(fake.gains.some(gn => gn.setValueAtTime.mock.calls.some(args => args[0] === 0))).toBe(true)
    expect(renderDialogHtml(g)).toContain('Modo mudo · pista visual ativa')

    stopMotif()
    expect(currentMotifState()).toMatchObject({ motifId: null, playing: false, stepIndex: -1, bar: 0, beat: 0 })
    expect(renderDialogHtml(g)).not.toContain('motivo-barra ativa')
  })

  it('mantém contratos de ciclo de vida, alvo-toque e exatamente um localStorage em main.ts', () => {
    const main = readFileSync('src/main.ts', 'utf8')
    const hud = readFileSync('src/ui/hud.ts', 'utf8')
    const scene = readFileSync('src/render/scene.ts', 'utf8')
    const minimap = readFileSync('src/ui/minimapa.ts', 'utf8')
    const html = readFileSync('index.html', 'utf8')

    expect(main.match(/\blocalStorage\b/g)).toHaveLength(1)
    expect(main).toContain('stopAudio()')
    expect(main).toContain("bindAudioLifecycle(window, document,")
    expect(main).toContain("function startNewVisit(level: Level) {\n  stopAudio()")
    expect(main).toContain("stationPanel(g, world, to => { stopAudio()")
    expect(main).toContain('ORDERS, overlayOpen()')
    expect(main).toContain('onOpen: () => stopAudio()')
    expect(main).toContain("if (e.key === 'Escape')")

    expect(hud).toContain('visibleMotifs(g)')
    expect(hud).toContain('stopMotif()')
    expect(hud).toContain('g.city.spots')
    expect(hud).toContain('nearbyOrderPoint')
    expect(hud).toContain('cityOrderProps')

    expect(scene).toContain("p.kind === 'estojo'")
    expect(scene).toContain("sp.kind === 'estojo-acordeao'")
    expect(scene).toContain('streetCamera')
    expect(scene).toContain('orderPropMesh')
    expect(scene).not.toContain('occluders')

    expect(minimap).toContain('g.city.spots')
    expect(minimap).toContain('orderPoints')

    expect(html).toContain('.motivos')
    expect(html).toContain('.motivo-visual')
    expect(html).toContain('.motivo-barras')
    expect(html).toContain('.motivo-barra.ativa')
    expect(html).toContain('.fala.theo b')
    expect(html).toContain('.item-provenance')
    expect(html).toContain('#encomenda')
    expect(html).toContain('./src/entry.ts')
  })

  it('para motivo musical sincronamente ao abrir o painel #encomenda (lista ou encomenda)', () => {
    vi.useFakeTimers()
    setMuted(false)
    const g = approachEstojo(openGame(undefined, 'A1'))
    const fake = makeFakeAudioContext()
    const fakeContainer = {
      hidden: true,
      innerHTML: '',
      querySelectorAll: () => [],
    } as unknown as HTMLElement

    const ctrl = createOrderController({
      container: fakeContainer,
      orders: ORDERS,
      getGame: () => g,
      cityNames: { freiburg: 'Freiburg', strasbourg: 'Strasbourg' },
      isMuted: () => false,
      availableAudioIds: () => new Set(),
      onPersist: () => {},
      onWalkTo: () => {},
      onWalkToStation: () => {},
      onOpenVocab: () => {},
      onOpen: () => stopAudio(),
    })

    expect(playMotif('valsa', { audioContextFactory: () => fake.ctx })).toBe(true)
    expect(currentMotifState().playing).toBe(true)

    ctrl.openList()
    expect(currentMotifState().playing).toBe(false)
    expect(fake.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)

    const fake2 = makeFakeAudioContext()
    expect(playMotif('alegre', { audioContextFactory: () => fake2.ctx })).toBe(true)
    expect(currentMotifState().playing).toBe(true)

    ctrl.openOrder(ORDERS[0])
    expect(currentMotifState().playing).toBe(false)
    expect(fake2.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)
  })

  it('abrir Guia ou Diário interrompe áudio e animação do motivo, inclusive por toggle', () => {
    vi.useFakeTimers()
    setMuted(false)
    const g = approachEstojo(openGame())
    const ctrl = createGuideController({
      container: { hidden: true, innerHTML: '' } as HTMLElement,
      base: CANONICAL_KNOWLEDGE,
      getCityId: () => g.city.id, getLevel: () => g.state.level, getFlags: () => g.state.flags,
      getDiary: () => g.state.diary, onDiaryChange: next => { g.state.diary = next },
      onOpen: () => stopAudio(),
    })
    const main = readFileSync('src/main.ts', 'utf8')
    expect(main).toMatch(/const guideCtrl = createGuideController\(\{[\s\S]*?onOpen: \(\) => stopAudio\(\)/)
    expect(main).toMatch(/if \(e\.key === 'Escape'\) \{[\s\S]*?stopAudio\(\)[\s\S]*?guideCtrl\.close\(\)/)
    for (const open of [() => ctrl.open('diario'), () => ctrl.toggle('guia')]) {
      ctrl.close()
      const fake = makeFakeAudioContext()
      playMotif('valsa', { audioContextFactory: () => fake.ctx })
      expect(currentMotifState().playing).toBe(true)
      open()
      expect(ctrl.isOpen()).toBe(true)
      expect(currentMotifState().playing).toBe(false)
      expect(fake.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)
    }
  })
})

describe('Auditoria #65 — dois percursos no mudo em todos os níveis', () => {
  for (const level of LEVELS) {
    for (const style of ['valsa', 'alegre'] as const) {
      it(`${level}: ${style} com pista visual completa e sem evidência de escuta`, () => {
        vi.useFakeTimers()
        setMuted(true)
        const factory = vi.fn(() => makeFakeAudioContext().ctx)
        const mem = loadSavedMemory(null)
        let g = approachEstojo(openGame(mem, level))
        const pick = (flag: string) => choose(g, visibleChoices(g).find(c => c.set?.includes(flag))!)
        const watch = (id: 'valsa' | 'alegre') => {
          const steps: number[] = []
          playMotif(id, { audioContextFactory: factory, onUpdate: state => {
            if (state.playing) {
              expect(state.muted).toBe(true)
              expect(renderDialogHtml(g, state)).toContain('Pista visual no mudo')
              steps.push(state.stepIndex)
            }
          } })
          vi.runAllTimers()
          expect(steps).toEqual(MOTIFS[id].steps.map((_, i) => i))
          expect(currentMotifState().playing).toBe(false)
        }
        watch(style)
        pick('theo:estilo-' + style)
        watch(style)
        pick('theo:ouviu')
        if (style === 'valsa') g = approachEstojo(reopenStrasbourg(mem, g, level))
        else { walkAwayFromEstojo(g); approachEstojo(g) }
        expect(g.state.node).toBe('theo_bis_retorno')
        pick(style === 'valsa' ? 'theo:bis-repetir' : 'theo:bis-surpreender')
        watch('valsa')
        pick('theo:dedicatoria:roux')
        expect(factory).not.toHaveBeenCalled()
        expect(g.state.hero.items['dedicatoria-ill']).toBe(1)
        expect(g.state.profile.fr.escuta).toMatchObject({ demonstrado: 0, exposicao: 0 })
        expect(g.state.evidence.filter(ev => ev.skill === 'escuta')).toEqual([])
      })
    }
  }
})

describe('Ciclo de vida do HUD reconciliado — callbacks reais em DOM mínimo de Node', () => {
  function hudFixture(g: Game, blocked = () => false) {
    const choice = { dataset: { c: '0' }, onclick: () => {} }
    const leave = { onclick: () => {} }
    const suggest = { dataset: { npcSuggest: 'musique' }, onclick: () => {} }
    const prof = { dataset: { profAction: 'opa-fabricar-vela' }, onclick: () => {} }
    const input = { value: '' }
    const askInput = { value: 'musique' }
    const mic = { onclick: () => {}, classList: { add() {}, remove() {} } }
    const form = {
      onsubmit: (_e: { preventDefault(): void }) => {},
      querySelector: (sel: string) => sel === 'input' ? input : mic,
    }
    const askForm = {
      onsubmit: (_e: { preventDefault(): void }) => {},
      querySelector: () => askInput,
    }
    const elem = () => ({
      hidden: true, style: {}, dataset: {}, textContent: '', appendChild() {},
      querySelector: (sel: string) => sel === 'form.livre' ? form : sel === 'form[data-npc-ask-form]' ? askForm : null,
      querySelectorAll: (sel: string) => sel === '.escolha[data-c]' ? [choice]
        : sel === '[data-sair]' ? [leave]
        : sel === '[data-prof-action]' ? [prof]
        : sel === '[data-npc-suggest]' ? [suggest] : [],
    })
    const elements = new Map<string, ReturnType<typeof elem>>()
    vi.stubGlobal('document', {
      querySelector: (sel: string) => {
        if (!elements.has(sel)) elements.set(sel, elem())
        return elements.get(sel)
      },
      createElement: elem,
    })
    let result: ((e: { results: { transcript: string }[][] }) => void) | undefined
    vi.stubGlobal('window', { SpeechRecognition: class {
      onresult?: typeof result
      start() { result = this.onresult }
    } })
    const hooks: HudPedagogyHooks = {
      choiceReasons: new Map(), bot: true, isBlocked: blocked,
      onPersist() {}, onOpenVocab() {}, onShowEvidence() {},
    }
    const hud = createHud({ current: g }, () => ({}), hooks)
    const view = { project: () => ({ x: 0, y: 0, visible: true }) } as unknown as View
    return {
      update: () => hud.update(g, view),
      click: () => choice.onclick(),
      text: () => { input.value = 'une valse'; form.onsubmit({ preventDefault() {} }) },
      mic: () => mic.onclick(),
      voice: () => result?.({ results: [[{ transcript: 'une valse' }]] }),
      leave: () => leave.onclick(),
      ask: () => askForm.onsubmit({ preventDefault() {} }),
      suggest: () => suggest.onclick(),
      profession: () => prof.onclick(),
      detachedChoice: () => choice.onclick,
    }
  }

  async function voiceFixture(g: Game) {
    const line = g.state.shown[0]
    const pause = vi.fn()
    const play = vi.fn(async () => {})
    vi.stubGlobal('fetch', async () => ({
      ok: true, json: async () => ({ clips: [{ id: clipId(line), bytes: 1, sha256: 'mock' }] }),
    }))
    vi.stubGlobal('Audio', class { pause = pause; play = play })
    await loadVoices()
    return { line, pause, play }
  }

  for (const action of ['click', 'text', 'mic', 'voice'] as const) {
    it(`para voz e motivo antes do próximo frame na ação ${action}`, async () => {
      vi.useFakeTimers()
      const g = approachEstojo(openGame())
      const audio = await voiceFixture(g)
      const fixture = hudFixture(g)
      try {
        fixture.update()
        if (action === 'voice') fixture.mic()
        speak([audio.line])
        expect(isSpeaking()).toBe(true)
        fixture[action]()
        expect(isSpeaking()).toBe(false)
        expect(audio.pause).toHaveBeenCalled()
        // Reconstroi outro turno para testar o motivo independentemente da voz.
        const next = hudFixture(approachEstojo(openGame()))
        next.update()
        if (action === 'voice') next.mic()
        const fake = makeFakeAudioContext()
        playMotif('valsa', { audioContextFactory: () => fake.ctx })
        next[action]()
        expect(currentMotifState().playing).toBe(false)
        expect(fake.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)
        expect(vi.getTimerCount()).toBe(0)
      } finally { stopAudio(); vi.unstubAllGlobals() }
    })
  }

  it('não reinicia voz em turno pendente quando encomenda já bloqueia HUD', async () => {
    const g = approachEstojo(openGame())
    const audio = await voiceFixture(g)
    const fixture = hudFixture(g, () => true)
    try {
      fixture.update()
      expect(audio.play).not.toHaveBeenCalled()
      expect(isSpeaking()).toBe(false)
    } finally { stopAudio(); vi.unstubAllGlobals() }
  })

  it('bis e pergunta livre coexistem; pergunta e saída param áudio e callbacks de um HTML removido não respondem', async () => {
    vi.useFakeTimers()
    const g = approachEstojo(openGame())
    g.state.freeExplore = true
    await voiceFixture(g)
    const fixture = hudFixture(g)
    fixture.update()
    const html = renderDialogHtml(g)
    expect(html).toContain('data-motif="valsa"')
    expect(html).toContain('form class="livre"')
    expect(html).toContain('Perguntar fora de missão')
    expect(html.match(/<form\b/g)).toHaveLength(1)
    const htmlAsk = renderDialogHtml(g, undefined, { subpainel: 'perguntar' })
    expect(htmlAsk).toContain('data-npc-ask-form')
    expect(htmlAsk.match(/<form\b/g)).toHaveLength(1)
    const stale = fixture.detachedChoice()
    for (const action of ['ask', 'suggest'] as const) {
      const fake = makeFakeAudioContext()
      playMotif('valsa', { audioContextFactory: () => fake.ctx })
      fixture[action]()
      expect(currentMotifState().playing).toBe(false)
      expect(fake.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)
      expect(g.state.lastNpcAsk?.npcId).toBe('theo')
      expect(g.state.npcMemory['estojo-ill']).toBeUndefined()
    }
    stale()
    expect(g.state.node).toBe('theo_estreia')
    playMotif('alegre', { audioContextFactory: () => makeFakeAudioContext().ctx })
    fixture.leave()
    expect(g.state.phase).toBe('explorar')
    expect(currentMotifState().playing).toBe(false)
  })

  it('combina motivos, profissão e pergunta no mesmo HUD, com formulários e callbacks independentes', async () => {
    vi.useFakeTimers()
    const city = structuredClone(freiburg)
    const g = newGame(city, freiburgMapa, 'A2', { freeExplore: true }, rpg)
    setNpcFocus(g, 'opa', false)
    g.state.player = { ...city.npcs.find(n => n.id === 'opa')!.at }
    step(g, 0.1)
    expect(g.state.talking).toBe('opa')
    // Fixture de composição: hoje Théo não tem ação de profissão própria.
    city.dialog.A2[g.state.node!].motifs = [{ id: 'valsa', label: 'Motivo de teste' }]
    const html = renderDialogHtml(g)
    expect(html).toContain('data-motif="valsa"')
    expect(html).toContain('data-prof-action="opa-fabricar-vela"')
    expect(html).toContain('Perguntar fora de missão')
    // #752: no máximo 1 formulário visível por vez (barra única ou sub-painel perguntar)
    expect(html.match(/<form\b/g)).toHaveLength(1)
    expect(html.match(/<\/form>/g)).toHaveLength(1)
    const htmlAsk = renderDialogHtml(g, undefined, { subpainel: 'perguntar' })
    expect(htmlAsk).toContain('data-npc-ask-form')
    expect(htmlAsk.match(/<form\b/g)).toHaveLength(1)
    expect(htmlAsk.match(/<\/form>/g)).toHaveLength(1)
    await voiceFixture(g)
    const fixture = hudFixture(g)
    fixture.update()
    const fake = makeFakeAudioContext()
    playMotif('valsa', { audioContextFactory: () => fake.ctx })
    fixture.profession()
    expect(g.state.lastProfessionResult?.ok).toBe(true)
    expect(g.state.hero.items['vela-madeira']).toBe(1)
    expect(currentMotifState().playing).toBe(false)
    expect(fake.oscillators.every(o => o.stop.mock.calls.length > 0)).toBe(true)
    fixture.ask()
    expect(g.state.lastNpcAsk?.npcId).toBe('opa')
    expect(g.state.hero.items['vela-madeira']).toBe(1)
    const mem = loadSavedMemory(null)
    captureMemory(mem, g)
    const traveled = openGame(loadSavedMemory(serializeSavedMemory(mem)), 'A2')
    const items = renderSheetHtml(traveled).match(/<li\b[\s\S]*?<\/li>/g) ?? []
    const item = items.find(li => li.includes('Ersatzsegel aus Holz'))
    expect(item).toContain('class="item-provenance"')
    expect(item).toContain('Freiburg · Opa Schreiner')
  })
})
