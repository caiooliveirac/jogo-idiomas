import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import {
  askNpcOutOfQuest, choose, consultWord, focusNpc, newGame, saveWordInGame, sayFree,
  step, triggerProfessionAction, visibleChoices,
} from '../core/game.ts'
import { askGuide } from '../core/conhecimento.ts'
import { setJob } from '../core/rpg.ts'
import { isBlocked } from '../core/map.ts'
import { applySituationAction, type SituationActionRule } from '../core/storylets.ts'
import { estimateSceneStats } from '../render/scene.ts'
import { renderDialogHtml } from './hud.ts'
import {
  loadSavedMemory,
  captureMemory,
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
    expect(loaded.v).toBe(2)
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
    expect(loaded.v).toBe(2)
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

describe('integração jogável: perguntar fora de missão, profissões, exploração livre e #18 (issue #28)', () => {
  it('pergunta fora de missão no diálogo usa a mesma base canônica do Guia, grava encaminhamento no Diário e não inventa fatos', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 1000 }, rpg)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(g.state.talking).toBe('hug')

    const guide = askGuide('Por que viajar de trem para Strasbourg?', 'freiburg')
    const rev0 = g.state.memoryRevision
    const ask = askNpcOutOfQuest(g, 'hug', 'Por que viajar de trem para Strasbourg?')
    expect(ask.kind).toBe('referral')
    expect(ask.intentId).toBe(guide.intent?.id)
    expect(ask.referToNpcId).toBe('weber')
    expect(g.state.memoryRevision).toBeGreaterThan(rev0)
    expect(g.state.diary.entries.some(e => e.referToNpcId === 'weber' && e.travelTo === 'strasbourg')).toBe(true)

    const html = renderDialogHtml(g)
    expect(html).toContain('Perguntar fora de missão')
    expect(html).toContain('Encaminhamento anotado no Diário → Herr Weber')
    expect(html).toContain('data-ask-goto="weber"')

    const unk = askNpcOutOfQuest(g, 'hug', 'Qual a distância até Júpiter?')
    expect(unk.kind).toBe('unknown')
    expect(renderDialogHtml(g)).toContain('Base canônica · sem invenção')
  })

  it('ações reais de profissão alteram estado concreto (preço justo, desconto, item com procedência, Diário) e aparecem no diálogo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 2000 }, rpg)
    setJob(g.state.hero, 'mercador', rpg)
    const klara = freiburg.npcs.find(n => n.id === 'klara')!
    g.state.player = { ...klara.at }
    step(g, 0.1)
    expect(g.state.talking).toBe('klara')

    const beforeHtml = renderDialogHtml(g)
    expect(beforeHtml).toContain('data-prof-action="avaliar-preco-justo"')
    expect(beforeHtml).toContain('data-prof-action="pechinchar-desconto"')

    const evalRes = triggerProfessionAction(g, 'avaliar-preco-justo', 'klara')
    expect(evalRes.ok).toBe(true)
    expect(evalRes.fairPriceCents).toBe(240)
    expect(g.state.diary.entries.some(e => e.id === 'prof:preco-justo')).toBe(true)
    expect(renderDialogHtml(g)).toContain('Preço justo revelado: 2,40 €')

    const moneyBefore = g.state.hero.money
    const discRes = triggerProfessionAction(g, 'pechinchar-desconto', 'klara')
    expect(discRes.ok).toBe(true)
    expect(discRes.discountCents).toBe(30)
    expect(g.state.hero.money).toBe(moneyBefore + 30)
    expect(renderDialogHtml(g)).toContain('Desconto aplicado: +0,30 €')
  })

  it('exploração livre não força #fim após uma única interação e recarregar após devolver o barco não repete a fuga (#18)', () => {
    // Strasbourg: em modo exploração livre, falar com Madame Roux volta a explorar sem encerrar em #fim
    const gs = newGame(strasbourg, strasbourgMapa, 'A1', { freeExplore: true, now: 3000 }, rpg)
    gs.state.player = { ...strasbourg.npcs.find(n => n.id === 'roux')!.at }
    step(gs, 0.1)
    choose(gs, visibleChoices(gs).find(c => c.ok)!)
    choose(gs, visibleChoices(gs).find(c => c.ok)!)
    expect(gs.state.phase).toBe('explorar')
    expect(gs.state.flags).toContain('roux')

    // Freiburg: persiste devolvido + diary + itemProvenance + world e recarrega sem repetir o barquinho
    const mem = loadSavedMemory(null, 4000)
    const gf = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 4000 }, rpg)
    gf.state.flags.push('devolvido')
    gf.state.boat = 'devolvido'
    // Visita Herr Weber fora de ordem para gerar pista de Strasbourg e procedência do item
    focusNpc(gf, 'weber')
    gf.state.player = { ...freiburg.npcs.find(n => n.id === 'weber')!.at }
    step(gf, 0.1)
    choose(gf, visibleChoices(gf).find(c => c.ok && !c.info)!)
    expect(gf.state.flags).toContain('pista:strasbourg-weber')
    expect(gf.state.hero.itemProvenance['brief-weber']?.source).toContain('Herr Weber')
    expect(gf.state.diary.entries.some(e => e.travelTo === 'strasbourg')).toBe(true)

    captureMemory(mem, gf)
    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 5000)
    expect(reloaded.diary.entries.some(e => e.travelTo === 'strasbourg')).toBe(true)
    expect(reloaded.world.cities.freiburg.flags).toContain('devolvido')
    expect(reloaded.hero?.itemProvenance['brief-weber']?.source).toContain('Herr Weber')

    // Ao recarregar Freiburg, o barco já está devolvido e andar pela praça NÃO repete a fuga
    const gf2 = newGame(freiburg, freiburgMapa, 'A2', {
      hero: reloaded.hero, lenaAmiga: reloaded.lenaAmiga, diary: reloaded.diary, world: reloaded.world, freeExplore: true, now: 6000,
    }, rpg)
    expect(gf2.state.boat).toBe('devolvido')
    gf2.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 20; i++) step(gf2, 0.1)
    expect(gf2.state.boat).toBe('devolvido')
    expect(gf2.state.boats).toHaveLength(0)

    // Ao viajar para Strasbourg com o save, Monsieur Henri reconhece a pista do Herr Weber!
    const gs2 = newGame(strasbourg, strasbourgMapa, 'A2', {
      hero: reloaded.hero, diary: reloaded.diary, world: reloaded.world, freeExplore: true, now: 7000,
    }, rpg)
    gs2.state.player = { ...strasbourg.npcs.find(n => n.id === 'henri')!.at }
    step(gs2, 0.1)
    expect(gs2.state.shown.map(l => l.de).join(' ')).toContain('Herr Weber')
  })

  it('percurso headless completo por todos os NPCs, métricas da cena, regra 2 e zero erros de console/exceção', () => {
    const errSpy = vi.spyOn(console, 'error')
    const warnSpy = vi.spyOn(console, 'warn')

    // Regra 2: mesma ação em duas histórias produz consequências distintas puramente pelos dados
    const rules: SituationActionRule[] = [
      { storyId: 'barco', action: 'negociar', setFlags: ['desconto:oficina'], npcId: 'opa', note: 'Desconto na madeira.' },
      { storyId: 'feira', action: 'negociar', setFlags: ['desconto:macas'], npcId: 'klara', note: 'Desconto nas maçãs.' },
    ]
    const flags: string[] = []
    const mem: Record<string, never> = {}
    applySituationAction(rules, 'barco', 'negociar', flags, mem, 10)
    applySituationAction(rules, 'feira', 'negociar', flags, mem, 20)
    expect(flags).toEqual(['desconto:oficina', 'desconto:macas'])

    // Todos os NPCs de Freiburg e Strasbourg são alcançáveis (Frau Hug fica atrás do balcão, acessível pela âncora hug)
    for (const [city, map] of [[freiburg, freiburgMapa], [strasbourg, strasbourgMapa]] as const) {
      for (const n of city.npcs) {
        const approach = n.id === 'hug' ? map.anchors.hug : n.at
        expect(isBlocked(map, approach), `${city.id}/${n.id} bloqueado`).toBe(false)
      }
      const st = estimateSceneStats(map, city)
      expect(st.npcCount).toBe(city.npcs.length + (city.lostItem ? 1 : 0))
      expect(st.meshCount).toBeGreaterThan(20)
      expect(st.drawScope).toContain(city.id)
    }

    // Percorre todos os NPCs de Freiburg em ordem livre sem nenhuma exceção
    const gf = newGame(freiburg, freiburgMapa, 'B1', { freeExplore: true, now: 1000 }, rpg)
    for (const npcId of ['weber', 'opa', 'klara', 'lukas', 'jonas', 'hug']) {
      focusNpc(gf, npcId)
      gf.state.player = { ...freiburg.npcs.find(n => n.id === npcId)!.at }
      step(gf, 0.1)
      expect(gf.state.phase).toBe('dialogo')
      expect(renderDialogHtml(gf)).toContain('Perguntar fora de missão')
      while (gf.state.phase === 'dialogo') {
        const ok = visibleChoices(gf).find(c => c.ok && !c.info)!
        choose(gf, ok)
      }
      expect(gf.state.phase).toBe('explorar')
    }

    // Confere presença do botão flutuante acessível #guiaBtn e overlay #guia no index.html
    const indexHtml = readFileSync('index.html', 'utf8')
    expect(indexHtml).toContain('id="guiaBtn"')
    expect(indexHtml).toContain('min-width: 44px; min-height: 44px')
    expect(indexHtml).toContain('id="guia"')

    expect(errSpy).not.toHaveBeenCalled()
    expect(warnSpy).not.toHaveBeenCalled()
    errSpy.mockRestore()
    warnSpy.mockRestore()
  })
})
