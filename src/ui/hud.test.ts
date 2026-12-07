import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, step, sayFree, consultWord, saveWordInGame, objectivePos, hint } from '../core/game.ts'
import { SAVE_VERSION } from '../core/pedagogia.ts'
import { DAY_MS, review } from '../core/vocab.ts'
import { botTick, runBot } from '../core/bot.ts'
import { completedChallengeIds, newlyCompletedChallenges, renderBubbleHtml, renderDialogHtml, renderStartScreenHtml, atualizarRotulo, type RotuloEl } from './hud.ts'
import { renderForecastCard } from './missao.ts'
import {
  cityChallenges,
  cityDestinations,
  cityProgressSummary,
  loadSavedMemory,
  captureMemory,
  nextPendingChallenge,
  questEvidence,
  resetCityVisit,
  savedWords,
  serializeSavedMemory,
  togglePriority,
  type ChoiceReason,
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
    expect(loaded.v).toBe(SAVE_VERSION)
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
    expect(loaded.v).toBe(SAVE_VERSION)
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

describe('regressão issue #22: progresso persiste após barquinho, padaria e fim de Freiburg', () => {
  it('1) concluir o barquinho, serializar, recarregar e reabrir avança para a padaria sem reiniciar lena_oi', () => {
    const mem = loadSavedMemory(null, 1000)
    const reasons = new Map<string, ChoiceReason>([['freiburg-barco-escuta', 'habilidade']])
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { profile: mem.profile, vocab: mem.vocab, now: 1000 }, rpg)
    while (!g1.state.flags.includes('devolvido') && g1.state.t < 200) {
      botTick(g1)
      step(g1, 1 / 30)
    }
    expect(g1.state.flags).toContain('devolvido')
    captureMemory(mem, g1, false, reasons)
    const raw = serializeSavedMemory(mem)
    const reloaded = loadSavedMemory(raw, 2000)
    expect(reloaded.level).toBe('A2')
    expect(reloaded.progresso.freiburg.choiceReasons['freiburg-barco-escuta']).toBe('habilidade')
    expect(loadSavedMemory(serializeSavedMemory(reloaded))).toEqual(reloaded)

    const g2 = newGame(freiburg, freiburgMapa, reloaded.level ?? 'A2', {
      lenaAmiga: reloaded.lenaAmiga,
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      progress: reloaded.progresso.freiburg,
      now: 2000,
    }, rpg)
    expect(g2.state.boat).toBe('devolvido')
    expect(objectivePos(g2)).toEqual(freiburgMapa.anchors.hug)
    expect(hint(g2)).toContain('Frau Hug')

    const next = nextPendingChallenge('freiburg', g2.state.flags)!
    expect(next.id).toBe('freiburg-padaria-pedido')
    const card = renderForecastCard({
      challenge: next,
      level: g2.state.level,
      lexicon: freiburg.lexicon,
      reason: 'interesse',
      highlighted: false,
      allChallenges: cityChallenges('freiburg'),
      doneFlags: g2.state.flags,
      cityName: freiburg.name,
      destinations: cityDestinations('freiburg'),
    })
    expect(card).toContain('Padaria da Frau Hug')
    expect(card).toContain('✓ O barquinho da Lena')

    // Pré-popular seenChallenges evita abrir evidência antiga do barco no frame 1
    const seen = new Set(completedChallengeIds('freiburg', g2.state.flags))
    expect(seen.has('freiburg-barco-escuta')).toBe(true)
    expect(newlyCompletedChallenges('freiburg', g2.state.flags, seen)).toEqual([])

    // Andar perto da Lena não dispara startEscape nem abre lena_oi
    g2.state.player = { ...g2.state.lena }
    for (let i = 0; i < 20; i++) step(g2, 0.1)
    expect(g2.state.node).not.toBe('lena_oi')
    expect(g2.state.boat).toBe('devolvido')
  })

  it('2) concluir barquinho + padaria e reabrir deixa reencontro e corrida prontos sem repetir barco nem padaria', () => {
    const mem = loadSavedMemory(null, 1000)
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { profile: mem.profile, vocab: mem.vocab, now: 1000 }, rpg)
    while (!(g1.state.flags.includes('devolvido') && g1.state.flags.includes('padaria')) && g1.state.t < 300) {
      botTick(g1)
      step(g1, 1 / 30)
    }
    captureMemory(mem, g1)
    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 3000)
    const g2 = newGame(freiburg, freiburgMapa, 'A2', {
      lenaAmiga: reloaded.lenaAmiga,
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      progress: reloaded.progresso.freiburg,
      now: 3000,
    }, rpg)
    expect(g2.state.boat).toBe('devolvido')
    expect(g2.state.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria', 'reencontro']))
    expect(nextPendingChallenge('freiburg', g2.state.flags)?.id).toBe('corrida-baechle')

    // Aproximar da Frau Hug não reabre a padaria; aproximar da Lena abre a corrida
    g2.state.player = { ...freiburgMapa.anchors.hug }
    step(g2, 0.1)
    expect(g2.state.node).toBeNull()
    g2.state.player = { ...freiburgMapa.anchors.lena }
    step(g2, 0.1)
    expect(g2.state.node).toBe('lena_rennen')
  })

  it('3) concluir todas as missões de Freiburg persiste evidências, perfil, vocabulário/SRS e oferece estação/Strasbourg ou nova visita', () => {
    const t0 = 10_000
    const mem = loadSavedMemory(null, t0)
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { profile: mem.profile, vocab: mem.vocab, now: t0 }, rpg)
    // Salva palavra e registra recuperação SRS
    const entry = saveWordInGame(g1, 'die Brezel', 'desafio', 'hug_oi', 'freiburg-padaria-pedido')
    review(g1.state.vocab, entry.key, 'recuperou', { now: t0 + 500 })
    // Roda até concluir todas as missões
    runBot(g1, step, { textoLivre: true })
    expect(g1.state.phase).toBe('fim')
    captureMemory(mem, g1, true)

    const reloaded = loadSavedMemory(serializeSavedMemory(mem), t0 + 5000)
    const g2 = newGame(freiburg, freiburgMapa, reloaded.level ?? 'A2', {
      lenaAmiga: reloaded.lenaAmiga,
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      progress: reloaded.progresso.freiburg,
      now: t0 + 5000,
    }, rpg)
    expect(g2.state.boat).toBe('devolvido')
    expect(nextPendingChallenge('freiburg', g2.state.flags)).toBeUndefined()
    expect(g2.state.evidence.length).toBeGreaterThan(0)
    expect(questEvidence(g2, cityChallenges('freiburg')[0]).evidences.length).toBeGreaterThan(0)
    expect(g2.state.profile.de).toEqual(g1.state.profile.de)
    expect(g2.state.vocab.entries['de:brezel']).toMatchObject({
      saved: true,
      recuperacoes: 1,
      intervaloDias: 1,
      due: t0 + 500 + DAY_MS,
    })

    const summary = cityProgressSummary('freiburg', reloaded.progresso.freiburg)
    expect(summary.allDone).toBe(true)
    expect(summary.destinations[0]?.to).toBe('strasbourg')
  })

  it('4) migração de save v2 do Caio (lenaAmiga: true) marca o barquinho concluído sem inventar proficiência', () => {
    const v2Raw = JSON.stringify({
      v: 2,
      visitas: 1,
      lenaAmiga: true,
      lex: { 'das Boot': { heard: 6, understood: 4, said: 2, last: 999 } },
      hero: { level: 2, xp: 40, money: 2500, city: 'freiburg', friends: { Lena: 1 } },
      profile: {},
      vocab: { v: 1, entries: {} },
      interesses: [],
    })
    const loaded = loadSavedMemory(v2Raw, 5000)
    expect(loaded.v).toBe(SAVE_VERSION)
    expect(loaded.progresso.freiburg.boat).toBe('devolvido')
    expect(loaded.progresso.freiburg.flags).toContain('devolvido')
    expect(loaded.profile).toEqual({})

    const g = newGame(freiburg, freiburgMapa, 'A1', {
      lenaAmiga: loaded.lenaAmiga,
      hero: loaded.hero,
      profile: loaded.profile,
      vocab: loaded.vocab,
      progress: loaded.progresso.freiburg,
      now: 5000,
    }, rpg)
    expect(g.state.boat).toBe('devolvido')
    expect(nextPendingChallenge('freiburg', g.state.flags)?.id).toBe('freiburg-padaria-pedido')
    expect(g.state.profile.de.leitura.demonstrado).toBe(0)
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)
  })

  it('5) resetCityVisit limpa só o percurso da cidade mantendo hero, profile, vocab/SRS, interesses, visitas e lenaAmiga', () => {
    const t0 = 20_000
    const mem = loadSavedMemory(null, t0)
    togglePriority(mem.interesses, 'fraqueza:de:fala')
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { profile: mem.profile, vocab: mem.vocab, now: t0 }, rpg)
    const e = saveWordInGame(g1, 'die Tüte', 'desafio', 'hug_tuete')
    review(g1.state.vocab, e.key, 'recuperou', { now: t0 + 100 })
    runBot(g1, step, { textoLivre: true })
    captureMemory(mem, g1, true)

    const beforeHero = structuredClone(mem.hero)
    const beforeProfile = structuredClone(mem.profile)
    const beforeVocab = structuredClone(mem.vocab)

    const fresh = resetCityVisit(mem, 'freiburg')
    // Função pura: não mutou mem original
    expect(mem.progresso.freiburg).toBeDefined()
    expect(fresh.progresso.freiburg).toBeUndefined()
    expect(fresh.hero).toEqual(beforeHero)
    expect(fresh.profile).toEqual(beforeProfile)
    expect(fresh.vocab).toEqual(beforeVocab)
    expect(fresh.interesses).toEqual(['fraqueza:de:fala'])
    expect(fresh.visitas).toBe(1)
    expect(fresh.lenaAmiga).toBe(true)

    // Ao recarregar o save v3 após nova visita, o barco recomeça limpo (com Lena amiga)
    const reloaded = loadSavedMemory(serializeSavedMemory(fresh), t0 + 1000)
    expect(reloaded.progresso.freiburg).toBeUndefined()
    const gReplay = newGame(freiburg, freiburgMapa, 'A2', {
      lenaAmiga: reloaded.lenaAmiga,
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      progress: reloaded.progresso.freiburg,
      now: t0 + 1000,
    }, rpg)
    expect(gReplay.state.boat).toBe('antes')
    expect(gReplay.state.flags).toEqual(['amiga'])
  })

  it('renderStartScreenHtml exibe cidade/idioma ativos, resumo do progresso, Continuar e Nova visita', () => {
    const freiburgHtml = renderStartScreenHtml({
      cityName: 'Freiburg · Münsterplatz',
      lang: 'de',
      visits: 1,
      friend: true,
      savedLevel: 'A2',
      completedTitles: ['O barquinho da Lena'],
      nextTitle: 'Padaria da Frau Hug',
      allDone: false,
      hasProgress: true,
    })
    expect(freiburgHtml).toContain('Freiburg')
    expect(freiburgHtml).toContain('✓ O barquinho da Lena')
    expect(freiburgHtml).toContain('Padaria da Frau Hug')
    expect(freiburgHtml).toContain('Continuar em A2')
    expect(freiburgHtml).toContain('mantém seu progresso')
    expect(freiburgHtml).toContain('data-start-action="new-visit"')

    const strasbourgHtml = renderStartScreenHtml({
      cityName: 'Strasbourg · Place de la Cathédrale',
      lang: 'fr',
      visits: 2,
      friend: true,
      savedLevel: 'B1',
      hasProgress: false,
    })
    expect(strasbourgHtml).toContain('Strasbourg')
    expect(strasbourgHtml).toContain('francês')
    expect(strasbourgHtml).not.toContain('Freiburg')
    expect(strasbourgHtml).not.toContain('alemão')

    const xianHtml = renderStartScreenHtml({
      cityName: "Xi'an · Torre do Tambor",
      lang: 'zh',
      visits: 0,
      friend: false,
      hasProgress: false,
    })
    expect(xianHtml).toContain("Xi'an")
    expect(xianHtml).toContain('Uma manhã perto da Torre do Tambor, em mandarim.')
    expect(xianHtml).toContain('mandarim')
  })
})

describe('direção do texto-alvo', () => {
  it.each(['arz', 'ar', 'de', 'fr', 'ja'])('%s: fala, escolha, apoio, despedida, resposta e balão isolam a glosa', lang => {
    const g = openLena('A1')
    const line = { who: 'lena', de: 'أهلا', pt: 'Olá' }
    g.city = { ...g.city, lang, lexicon: [], helpers: { repeat: 'تاني', slow: 'بشويش', bye: 'سلام' },
      dialog: { ...g.city.dialog, A1: { teste: { lines: [line], choices: [{ de: 'أهلا', pt: 'Olá', ok: true }] } } } }
    g.state.node = 'teste'
    g.state.shown = [line]
    const html = renderDialogHtml(g)
    const bubble = renderBubbleHtml(line, g.city, 'sempre')
    if (lang === 'arz' || lang === 'ar') {
      const attr = `lang="${lang}" dir="rtl"`
      expect(html).toContain(`<span class="de" ${attr}>أهلا</span>`)
      expect(html).toContain(`data-c="0"><span ${attr}>أهلا</span><small>Olá</small>`)
      expect(html).toContain(`data-h="repeat">🔁 <span ${attr}>تاني</span>`)
      expect(html).toContain(`<span ${attr}>سلام</span><small>sair da conversa</small>`)
      expect(html).toMatch(new RegExp(`<input name="t"[^>]*${attr}>`))
      expect(bubble).toContain(`<span ${attr}>أهلا</span><small>Olá</small>`)
    } else {
      expect(html).not.toContain('dir="rtl"')
      expect(bubble).not.toContain('dir="rtl"')
    }
    expect(html).toContain('<span class="pt">Olá</span>')
    expect(bubble).toContain('<small>Olá</small>')
  })
})

describe('rótulos/placas do mundo (#rotulos): RTL só na placa em árabe', () => {
  const fake = (): RotuloEl & { attrs: Record<string, string>; writes: number } => {
    const attrs: Record<string, string> = {}
    const el = {
      className: '', dataset: {} as { lang?: string }, attrs, writes: 0,
      _t: '' as string | null,
      get textContent() { return this._t },
      set textContent(v: string | null) { this._t = v; this.writes++ },
      setAttribute(n: string, v: string) { attrs[n] = v },
      removeAttribute(n: string) { delete attrs[n] },
    }
    return el
  }

  it('placa árabe numa cidade arz: dir="rtl" + lang="arz"; nome em latim fica LTR', () => {
    const el = fake()
    atualizarRotulo(el, 'قهوة الفيشاوي', 'rotulo', 'arz')
    expect(el.attrs).toEqual({ dir: 'rtl', lang: 'arz' })
    expect(el.textContent).toBe('قهوة الفيشاوي')
    atualizarRotulo(el, '🚉 محطة مصر', 'rotulo', 'arz')
    expect(el.attrs).toEqual({ dir: 'rtl', lang: 'arz' })
    atualizarRotulo(el, 'Ḥasan', 'rotulo npc', 'arz')
    expect(el.attrs).toEqual({})
    expect(el.className).toBe('rotulo npc')
  })

  it('escrita árabe numa cidade LTR vira lang="ar"; placas de/fr/ja não ganham dir', () => {
    const el = fake()
    atualizarRotulo(el, 'القاهرة', 'rotulo', 'de')
    expect(el.attrs).toEqual({ dir: 'rtl', lang: 'ar' })
    for (const [t, l] of [['🚉 Freiburg Hbf', 'de'], ['Cathédrale', 'fr'], ['はるとさん', 'ja'], ['Café الفيشاوي', 'arz']]) {
      atualizarRotulo(el, t, 'rotulo', l)
      expect(el.attrs, t).toEqual({})
    }
  })

  it('não reescreve o texto a cada quadro se nada mudou', () => {
    const el = fake()
    atualizarRotulo(el, 'سبيل', 'rotulo', 'arz')
    atualizarRotulo(el, 'سبيل', 'rotulo', 'arz')
    expect(el.writes).toBe(1)
  })
})
