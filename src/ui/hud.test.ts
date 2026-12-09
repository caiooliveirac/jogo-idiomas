import { ic } from './icones.ts'
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { rpg } from '../content/rpg.ts'
import {
  CANONICAL_KNOWLEDGE, askNpcOutOfQuest, choose, consultWord, focusNpc, hint, newGame, npcPos,
  objectivePos, openDialogNode, saveWordInGame, sayFree, step, triggerProfessionAction, visibleChoices,
} from '../core/game.ts'
import { clipId } from '../core/clip.ts'
import { _reiniciarVozes, loadVoices } from '../audio.ts'
import { SAVE_VERSION } from '../core/pedagogia.ts'
import { DAY_MS, review } from '../core/vocab.ts'
import { botTick, runBot } from '../core/bot.ts'
import { askGuide } from '../core/conhecimento.ts'
import { getItemProvenance, setJob } from '../core/rpg.ts'
import { isBlocked } from '../core/map.ts'
import { applyStoryletConsequences, effectiveChoiceCost } from '../core/storylets.ts'
import { world } from '../content/world.ts'
import { createHud, completedChallengeIds, newlyCompletedChallenges, renderBubbleHtml, renderDialogHtml, renderStartScreenHtml, atualizarRotulo, type RotuloEl } from './hud.ts'
import { subtituloDaCidade } from '../core/pacote-cidade.ts'
import { cidadeSintetica, mapaSintetico } from './cidade-sintetica.fixture.ts'
import type { View } from '../render/scene.ts'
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
  g.state.player = { ...npcPos(g, 'lena') }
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
    expect(html).not.toContain('class="glosa')
  })

  it('B1: palavras do lexicon (Schiffle, links) são tocáveis e glosa começa oculta', () => {
    const g = openLena('B1')
    const html = renderDialogHtml(g)
    expect(html).toContain('data-vocab="das Boot"')
    expect(html).toContain('data-vocab="links"')
    expect(html).toContain('class="glosa alvo-toque"')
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

describe('integração jogável: perguntar fora de missão, profissões, exploração livre e #18 (issue #28)', () => {
  it('pergunta fora de missão no diálogo usa a mesma base canônica do Guia, grava encaminhamento no Diário e não inventa fatos', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 1000 }, rpg)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(g.state.talking).toBe('hug')

    const q = 'Qual livro o Herr Weber procura em Strasbourg?'
    const guide = askGuide(CANONICAL_KNOWLEDGE, 'freiburg', q, 'A2')
    const rev0 = g.state.memoryRevision
    const ask = askNpcOutOfQuest(g, 'hug', q)
    expect(ask.matched).toBe(true)
    expect(ask.known).toBe(false)
    expect(ask.intentId).toBe(guide.intentId)
    expect(ask.referral?.npcId).toBe('weber')
    expect(g.state.memoryRevision).toBeGreaterThan(rev0)
    expect(g.state.diary.entries.some(e => e.kind === 'encaminhamento' && e.npcId === 'weber')).toBe(true)

    const html = renderDialogHtml(g)
    expect(html).toContain('Perguntar fora de missão')
    expect(html).toContain('Encaminhamento')
    expect(html).toContain('Herr Weber')
    expect(html).toContain('data-npc-goto-npc="weber"')
    expect(html).toContain('Encaminhamento salvo no Diário')

    // Quando o morador domina o tema, devolve exatamente o mesmo fato canônico do Guia
    const guideBrezel = askGuide(CANONICAL_KNOWLEDGE, 'freiburg', 'Quanto custa a Brezel na padaria?', 'A2')
    const npcBrezel = askNpcOutOfQuest(g, 'hug', 'Quanto custa a Brezel na padaria?')
    expect(npcBrezel.known).toBe(true)
    expect(npcBrezel.factId).toBe(guideBrezel.factId)

    // Pergunta fora do escopo não inventa fatos
    const unk = askNpcOutOfQuest(g, 'hug', 'Qual a distância até Júpiter?')
    expect(unk.matched).toBe(false)
    expect(unk.known).toBe(false)
    expect(renderDialogHtml(g)).toContain('Não entendeu')
  })

  it('ações reais de profissão alteram estado concreto (preço justo, desconto, item com procedência, Diário) e aparecem no diálogo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 2000 }, rpg)
    setJob(g.state.hero, 'mercador', rpg)
    const lukas = freiburg.npcs.find(n => n.id === 'lukas')!
    g.state.player = { ...lukas.at }
    step(g, 0.1)
    expect(g.state.talking).toBe('lukas')

    const beforeHtml = renderDialogHtml(g)
    expect(beforeHtml).toContain('data-prof-action="lukas-avaliar-mel"')
    expect(beforeHtml).toContain('data-prof-action="lukas-negociar-mel"')

    const evalRes = triggerProfessionAction(g, 'lukas-avaliar-mel', 'lukas')
    expect(evalRes.ok).toBe(true)
    expect(evalRes.appraisal?.fairPrice).toBe(260)
    expect(g.state.diary.entries.some(e => e.id === 'prof:lukas-avaliar-mel')).toBe(true)
    expect(renderDialogHtml(g)).toContain('Preço justo estimado em 2,60 €')

    const discRes = triggerProfessionAction(g, 'lukas-negociar-mel', 'lukas')
    expect(discRes.ok).toBe(true)
    expect(discRes.effectivePrice).toBe(240)
    expect(g.state.npcMemory.lukas?.priceDelta).toBe(-80)
    expect(renderDialogHtml(g)).toContain('Desconto aplicado: −0,80 €')
    expect(renderDialogHtml(g)).toContain('preço efetivo: 2,40 €')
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
    choose(gf, visibleChoices(gf).find(c => c.ok && !c.info && !c.skill)!)
    choose(gf, visibleChoices(gf).find(c => c.ok && !c.info && !c.skill)!)
    expect(gf.state.flags).toContain('pista:strasbourg-livro')
    expect(getItemProvenance(gf.state.hero, 'carta-weber')[0]).toMatchObject({ city: 'freiburg', npc: 'weber' })
    expect(gf.state.diary.entries.some(e => e.targetCity === 'strasbourg')).toBe(true)

    captureMemory(mem, gf)
    const reloaded = loadSavedMemory(serializeSavedMemory(mem), 5000)
    expect(reloaded.diary?.entries.some(e => e.targetCity === 'strasbourg')).toBe(true)
    expect(reloaded.world?.freiburg.flags).toContain('devolvido')
    expect(getItemProvenance(reloaded.hero!, 'carta-weber')[0]).toMatchObject({ city: 'freiburg', npc: 'weber' })

    // Ao recarregar Freiburg, o barco já está devolvido e andar pela praça NÃO repete a fuga
    const gf2 = newGame(freiburg, freiburgMapa, 'A2', {
      hero: reloaded.hero, lenaAmiga: reloaded.lenaAmiga, diary: reloaded.diary, world: reloaded.world, freeExplore: true, now: 6000,
    }, rpg)
    expect(gf2.state.boat).toBe('devolvido')
    gf2.state.player = { ...npcPos(gf2, 'lena') }
    for (let i = 0; i < 20; i++) step(gf2, 0.1)
    expect(gf2.state.boat).toBe('devolvido')
    expect(gf2.state.boats).toHaveLength(0)

    // Ao viajar para Strasbourg com o save, Henri reconhece a pista do Herr Weber!
    const gs2 = newGame(strasbourg, strasbourgMapa, 'A2', {
      hero: reloaded.hero, diary: reloaded.diary, world: reloaded.world, freeExplore: true, now: 7000,
    }, rpg)
    gs2.state.player = { ...strasbourg.npcs.find(n => n.id === 'henri')!.at }
    step(gs2, 0.1)
    expect(gs2.state.shown.map(l => l.de).join(' ')).toContain('Herr Weber')
  })

  it('percurso headless completo por todos os NPCs, métricas da cena, base canônica alinhada e zero erros de console/exceção', () => {
    const errSpy = vi.spyOn(console, 'error')
    const warnSpy = vi.spyOn(console, 'warn')

    // Regra 2: consequências declarativas alteram memória/desconto sem if por personagem
    const gRule = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true }, rpg)
    applyStoryletConsequences(gRule.state, gRule.state.hero, rpg, {
      de: 'Danke!', pt: 'Obrigado!', ok: true,
      consequences: { npcId: 'klara', affinityDelta: 1, priceDelta: -50, rememberTag: 'cortes', setFlags: ['desconto:macas'] },
    }, 'klara')
    expect(gRule.state.flags).toContain('desconto:macas')
    expect(effectiveChoiceCost(gRule.state, { cost: 200 }, 'klara')).toBe(150)

    // Conferir que nenhum NPC/encaminhamento da base canônica aponta para ID inexistente nas cidades reais
    for (const npc of Object.values(CANONICAL_KNOWLEDGE.npcs)) {
      const city = world.cities[npc.city]?.content
      expect(city, `cidade ausente: ${npc.city}`).toBeDefined()
      const exists = city.npcs.some(n => n.id === npc.id)
      expect(exists, `NPC ${npc.city}/${npc.id} em conhecimento.json não existe em world`).toBe(true)
    }

    // Todos os NPCs de Freiburg e Strasbourg são alcançáveis (Frau Hug fica atrás do balcão, acessível pela âncora hug)
    for (const [city, map] of [[freiburg, freiburgMapa], [strasbourg, strasbourgMapa]] as const) {
      for (const n of city.npcs) {
        const approach = n.id === 'hug' ? map.anchors.hug! : n.at
        expect(isBlocked(map, approach), `${city.id}/${n.id} bloqueado`).toBe(false)
      }
    }

    // Percorre todos os NPCs interativos fixos de Freiburg em ordem livre sem nenhuma exceção
    const gf = newGame(freiburg, freiburgMapa, 'B1', { freeExplore: true, now: 1000 }, rpg)
    for (const npcId of ['weber', 'opa', 'klara', 'lukas', 'jonas', 'hanna', 'hug']) {
      focusNpc(gf, npcId)
      gf.state.player = { ...freiburg.npcs.find(n => n.id === npcId)!.at }
      step(gf, 0.1)
      expect(gf.state.phase, `esperava diálogo com ${npcId}`).toBe('dialogo')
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
    g2.state.player = { ...npcPos(g2, 'lena') }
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
    g2.state.player = { ...npcPos(g2, 'lena') }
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
    // Roda até concluir o arco da Lena/padaria/corrida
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
    // Os 3 desafios da Lena/padaria permanecem concluídos e os demais moradores seguem disponíveis (mundo não linear).
    expect(nextPendingChallenge('freiburg', g2.state.flags)?.id).toBe('freiburg-jonas-versao')
    expect(g2.state.evidence.length).toBeGreaterThan(0)
    expect(questEvidence(g2, cityChallenges('freiburg')[0]).evidences.length).toBeGreaterThan(0)
    expect(g2.state.profile.de).toEqual(g1.state.profile.de)
    expect(g2.state.vocab.entries['de:brezel']).toMatchObject({
      saved: true,
      recuperacoes: 1,
      intervaloDias: 1,
      due: t0 + 500 + DAY_MS,
    })

    // Concluindo também todos os demais moradores da praça, a cidade fica 100% concluída e sugere Strasbourg.
    const allDoneFlags = [...new Set([
      ...reloaded.progresso.freiburg.flags,
      ...cityChallenges('freiburg').flatMap(c => c.contexto.fimFlags?.[0] ? [c.contexto.fimFlags[0]] : []),
    ])]
    expect(nextPendingChallenge('freiburg', allDoneFlags)).toBeUndefined()
    const summary = cityProgressSummary('freiburg', { ...reloaded.progresso.freiburg, flags: allDoneFlags })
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
    expect(fresh.world?.freiburg).toBeUndefined()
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
      world: reloaded.world,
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
      hasMemory: true,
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
      hasMemory: true,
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
      hasMemory: false,
      hasProgress: false,
    })
    expect(xianHtml).toContain("Xi'an")
    // Sem subtituloInicio do pacote, o fallback é genérico e nomeia o idioma (nada de ternário por cidade).
    expect(xianHtml).toContain('Uma praça viva com vários moradores disponíveis em mandarim.')
    expect(xianHtml).toContain('mandarim')
    // Com o subtítulo do pacote (t2/#620), a identidade da cidade vem direto dos dados.
    const xianPacote = renderStartScreenHtml({
      cityName: "Xi'an · Torre do Tambor", lang: 'zh', visits: 0,
      subtituloInicio: 'Uma manhã perto da Torre do Tambor, em mandarim.',
    })
    expect(xianPacote).toContain('Uma manhã perto da Torre do Tambor, em mandarim.')
  })
})

describe('tela inicial e HUD portáteis: Strasbourg e cidade sintética sem campos de Freiburg (#622)', () => {
  it('Strasbourg recebe o subtítulo do pacote e a linha de memória em qualquer idioma', () => {
    const primeira = renderStartScreenHtml({
      cityName: strasbourg.name, lang: strasbourg.lang, visits: 0,
      subtituloInicio: subtituloDaCidade(strasbourg),
    })
    expect(primeira).toContain('Strasbourg')
    expect(primeira).toContain('francês')
    expect(primeira).not.toContain('Lena')
    expect(primeira).not.toContain('barquinho')
    const retorno = renderStartScreenHtml({ cityName: strasbourg.name, lang: 'fr', visits: 1, hasMemory: true })
    expect(retorno).toContain('Visita nº 2.')
    expect(retorno).toContain('A praça lembra das suas escolhas.')
    const semMemoria = renderStartScreenHtml({ cityName: strasbourg.name, lang: 'fr', visits: 1, hasMemory: false })
    expect(semMemoria).toContain('Visita nº 2.')
    expect(semMemoria).not.toContain('lembra das suas escolhas')
  })

  it('cidade sintética: fallback genérico nomeia o idioma e não vaza identidade de Freiburg', () => {
    const html = renderStartScreenHtml({ cityName: cidadeSintetica.name, lang: cidadeSintetica.lang, visits: 0 })
    expect(html).toContain('Vila Sintética')
    expect(html).toContain('Uma praça viva com vários moradores disponíveis em espanhol.')
    expect(html).not.toContain('Lena')
    expect(html).not.toContain('Freiburg')
    expect(html).not.toContain('barquinho')
    expect(html).not.toContain('Kaufhaus')
  })

  // Harness de DOM mínimo (mesmo padrão de interior.test.ts): prova o HUD sem navegador.
  class ElementStub {
    hidden = false
    textContent = ''
    innerHTML = ''
    className = ''
    style: Record<string, string> = {}
    children: ElementStub[] = []
    dataset: Record<string, string> = {}
    classes = new Set<string>()
    classList = { toggle: (c: string, force?: boolean) => { if (force === undefined) { if (this.classes.has(c)) this.classes.delete(c); else this.classes.add(c) } else if (force) this.classes.add(c); else this.classes.delete(c) } }
    onclick: (() => void) | null = null
    appendChild(child: ElementStub) { this.children.push(child) }
    querySelector() { return null }
    querySelectorAll() { return [] }
  }
  const montarDom = () => {
    const elements = new Map<string, ElementStub>()
    const get = (sel: string) => {
      if (!elements.has(sel)) elements.set(sel, new ElementStub())
      return elements.get(sel)!
    }
    vi.stubGlobal('document', { querySelector: get, createElement: () => new ElementStub() })
    return get
  }
  const view = { project: () => ({ x: 0, y: 0, visible: true }) } as unknown as View
  const ped = {
    choiceReasons: new Map(), bot: true, isBlocked: () => false,
    onPersist() {}, onOpenVocab() {}, onShowEvidence() {},
  }

  it('HUD da cidade sintética: rótulo da moradora pelo pacote, sem barra de corrida e fim genérico', () => {
    const get = montarDom()
    try {
      const g = newGame(cidadeSintetica, mapaSintetico, 'A1', { now: 1000 }, rpg)
      const hud = createHud({ current: g }, () => ({}), ped)
      g.state.player = { x: 2, z: 3 } // em cima da Zia
      hud.update(g, view)
      const rotulos = get('#rotulos').children.filter(e => !e.hidden).map(e => e.textContent)
      expect(rotulos).toContain('Zia')
      expect(rotulos.join(' ')).not.toContain('Lena')
      expect(get('#corrida').hidden).toBe(true)
      expect(get('#acao').hidden).toBe(true)
      g.state.phase = 'fim'
      hud.update(g, view)
      expect(get('#fim').innerHTML).toContain('A praça ainda tem histórias abertas.')
      expect(get('#fim').innerHTML).not.toContain('Lena')
      expect(get('#fim').innerHTML).not.toContain('corrida de barquinhos')
    } finally { vi.unstubAllGlobals() }
  })

  it('HUD de Freiburg consome os hooks de atividade: barra, competidor, botão e fim do percurso', () => {
    const get = montarDom()
    try {
      const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
      const hud = createHud({ current: g }, () => ({}), ped)
      // Barco fugindo com ajuda: barra sem competidor, fim na grade.
      g.state.boat = 'fugindo'
      g.state.flags.push('ajudando')
      g.state.boats = [{ id: 0, s: 5, pos: { x: 0, z: 0 }, dir: { x: 1, z: 0 }, moving: true, decoy: false }]
      g.state.player = { x: 0, z: 0 } // perto do barco: o botão de ação aparece
      hud.update(g, view)
      expect(get('#corrida').hidden).toBe(false)
      expect(get('#corrida').dataset.fim).toBe('grade')
      expect(get('#corrida b').hidden).toBe(true)
      expect(get('#acao').textContent).toBe('Pegar este barco')
      // Regata: competidor visível, fim no Kaufhaus, botão de empurrar.
      g.state.phase = 'regata'
      g.state.race = {
        mine: { id: 3, s: 2, pos: { x: 0, z: 0 }, dir: { x: 1, z: 0 }, moving: false, decoy: true },
        hers: { id: 4, s: 4, pos: { x: 1, z: 0 }, dir: { x: 1, z: 0 }, moving: true, decoy: true },
        herWait: 0, stuck: true, cleared: [], herCleared: [], start: 0,
      }
      g.state.player = { x: 0, z: 0 }
      hud.update(g, view)
      expect(get('#corrida').dataset.fim).toBe('Kaufhaus')
      expect(get('#corrida b').hidden).toBe(false)
      expect(get('#acao').textContent).toBe('Empurrar o barco')
      // Fim da visita com vitória: subtítulo vem do resumo genérico do núcleo/compat.
      g.state.phase = 'fim'
      g.state.flags.push('venceu')
      hud.update(g, view)
      expect(get('#fim').innerHTML).toContain('Você ganhou a corrida de barquinhos!')
    } finally { vi.unstubAllGlobals() }
  })

  it('concluir desafio emite aviso de novidade sem reabrir evidência automaticamente (#743)', () => {
    const get = montarDom()
    try {
      const shownEvidence: string[] = []
      const notices: string[] = []
      let persisted = 0
      const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000, convite: true }, rpg)
      const hud = createHud({ current: g }, () => ({}), {
        choiceReasons: new Map(),
        bot: false,
        isBlocked: () => false,
        onPersist: () => { persisted++ },
        onOpenVocab() {},
        onShowEvidence: cid => { shownEvidence.push(cid) },
        onMissionNotice: cid => { notices.push(cid) },
      })
      hud.syncInitialChallenges(g)
      hud.update(g, view)
      expect(notices).toEqual([])
      expect(shownEvidence).toEqual([])

      // Concluir desafio da padaria: persiste e sinaliza selo de novidade, sem abrir painel sozinho
      g.state.flags.push('padaria')
      hud.update(g, view)
      expect(persisted).toBe(1)
      expect(notices).toEqual(['freiburg-padaria-pedido'])
      expect(shownEvidence).toEqual([])

      // Novo frame não duplica a notificação
      hud.update(g, view)
      expect(notices).toEqual(['freiburg-padaria-pedido'])

      // Convite de conversa livre mostra botão 💬 e aceita só no toque
      g.state.convite = { quem: 'nico', node: '', flags: [], livre: true }
      hud.update(g, view)
      expect(get('#acao').hidden).toBe(false)
      expect(get('#acao').innerHTML).toBe(`${ic('conversa')} Nico`)
      get('#acao').onclick?.()
      expect(g.state.conviteLivreAceito).toBe('nico')
      expect(g.state.convite).toBeNull()

      // Modo robô (?bot=1): persiste sem disparar aviso de novidade
      const botNotices: string[] = []
      const gBot = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
      const hudBot = createHud({ current: gBot }, () => ({}), {
        choiceReasons: new Map(),
        bot: true,
        isBlocked: () => false,
        onPersist() {},
        onOpenVocab() {},
        onMissionNotice: cid => { botNotices.push(cid) },
      })
      hudBot.syncInitialChallenges(gBot)
      gBot.state.flags.push('padaria')
      hudBot.update(gBot, view)
      expect(botNotices).toEqual([])
    } finally { vi.unstubAllGlobals() }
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
      expect(html).toContain(`data-h="repeat">${ic('repetir')} <span ${attr}>تاني</span>`)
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

describe('cena #dialogo numa tela só: barra única, sub-painel exclusivo, alvo-toque e visualViewport (#752)', () => {
  const openSubpanels = (html: string) =>
    [...html.matchAll(/<div class="dialogo-gaveta[^"]*" data-subpainel="([^"]+)"([^>]*)>/g)]
      .filter(m => !/\bhidden\b/.test(m[2]))
      .map(m => m[1])

  const countInputs = (html: string) => (html.match(/<input\b/g) ?? []).length
  const countMics = (html: string) => (html.match(/data-ic="mic"/g) ?? []).length

  it('mantém no máximo 1 campo de texto, 1 botão 🎤 e <= 1 sub-painel aberto em todos os estados', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 2000 }, rpg)
    setJob(g.state.hero, 'mercador', rpg)
    g.state.player = { ...freiburg.npcs.find(n => n.id === 'lukas')!.at }
    step(g, 0.1)

    // Estado inicial: todos os sub-painéis fechados, 1 input e 1 mic
    const inicial = renderDialogHtml(g)
    expect(openSubpanels(inicial)).toEqual([])
    expect(countInputs(inicial)).toBe(1)
    expect(countMics(inicial)).toBe(1)
    expect(inicial).toContain('class="dialogo-corpo"')
    expect(inicial).toContain('class="dialogo-barra"')
    expect(inicial).toContain('data-dialogo-mais')

    // Abrir cada sub-painel fecha o anterior e nunca duplica input ou 🎤
    for (const sp of ['palavras', 'profissao', 'perguntar'] as const) {
      const html = renderDialogHtml(g, undefined, { subpainel: sp })
      expect(openSubpanels(html)).toEqual([sp])
      expect(countInputs(html)).toBe(1)
      expect(countMics(html)).toBe(1)
    }

    // No modo perguntar, a barra principal dá lugar ao botão de voltar à resposta
    const askHtml = renderDialogHtml(g, undefined, { subpainel: 'perguntar' })
    expect(askHtml).not.toContain('<form class="livre">')
    expect(askHtml).toContain('data-fechar-subpainel')
    expect(askHtml).toContain('data-npc-ask-form')
  })

  it('marca todos os controles interativos da cena com .alvo-toque (>= 44px)', () => {
    const g = openLena('B1')
    const html = renderDialogHtml(g)
    const buttons = [...html.matchAll(/<button\b([^>]*)>/g)].map(m => m[1])
    expect(buttons.length).toBeGreaterThanOrEqual(8)
    for (const attrs of buttons) {
      expect(attrs, `<button${attrs}> deve ter .alvo-toque`).toMatch(/class="[^"]*\balvo-toque\b/)
    }
    expect(html).toContain('data-h="repeat"')
    expect(html).toContain('data-h="slow"')
    expect(html).toContain('class="dialogo-fechar alvo-toque"')
    expect(html).toContain('class="mic alvo-toque"')
    expect(html).toContain('class="enviar alvo-toque"')
    expect(html).toContain('class="dialogo-mais alvo-toque"')
    expect(html).toContain('class="glosa alvo-toque"')
  })

  it('exibe a ponte em português com tradução visível em B1 sem precisar de 2 erros', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(sayFree(g, 'como eu peço algo doce?', 'escrita')).toBeNull()
    const html = renderDialogHtml(g)
    expect(html).toContain('class="ajuda ponte-pt"')
    expect(html).not.toContain('<span class="pt" hidden>')
    expect(html).toContain('<span class="pt">')
    expect(html).not.toContain('Wie bitte')
  })

  it('atualiza --vv-altura via visualViewport e não rouba foco automaticamente ao abrir #dialogo', () => {
    let focusedCount = 0
    let scrolledCount = 0
    const listeners = new Map<string, () => void>()
    const setProps: Record<string, string> = {}
    const inputStub = {
      value: '',
      focus() { focusedCount++ },
      scrollIntoView() { scrolledCount++ },
      addEventListener() {},
    }
    const micStub = { hidden: false, classList: { add() {}, remove() {} }, onclick: null as (() => void) | null }
    const formStub = {
      onsubmit: null as ((e: { preventDefault(): void }) => void) | null,
      querySelector(sel: string) { return sel === 'input' ? inputStub : sel === '.mic' ? micStub : null },
    }
    const dialogStub = {
      hidden: true,
      inert: false,
      innerHTML: '',
      style: { setProperty(k: string, v: string) { setProps[k] = v } },
      contains(el: unknown) { return el === inputStub },
      querySelector(sel: string) { return sel === 'form.livre' ? formStub : null },
      querySelectorAll() { return [] },
    }
    const elements = new Map<string, unknown>([['#dialogo', dialogStub]])
    const get = (sel: string) => {
      if (!elements.has(sel)) {
        elements.set(sel, {
          hidden: false, textContent: '', innerHTML: '', dataset: {}, style: {},
          classList: { toggle() {} }, onclick: null, appendChild() {}, querySelector() { return null }, querySelectorAll() { return [] },
        })
      }
      return elements.get(sel)
    }
    const vv = {
      height: 520,
      offsetTop: 0,
      addEventListener(ev: string, fn: () => void) { listeners.set(ev, fn) },
    }
    vi.stubGlobal('visualViewport', vv)
    vi.stubGlobal('window', { innerHeight: 844 })
    vi.stubGlobal('document', { querySelector: get, createElement: () => get('tmp'), activeElement: null as unknown })
    try {
      const g = openLena('A1')
      const hud = createHud({ current: g }, () => ({}), {
        choiceReasons: new Map(), bot: true, isBlocked: () => false, onPersist() {}, onOpenVocab() {},
      })
      const view = { project: () => ({ x: 0, y: 0, visible: true }) } as unknown as View
      hud.update(g, view)
      expect(dialogStub.hidden).toBe(false)
      expect(setProps['--vv-altura']).toBe('520px')
      expect(setProps['--vv-fundo']).toBe('324px')
      // Nunca rouba foco ao abrir a cena
      expect(focusedCount).toBe(0)
      // Quando o teclado virtual abre com o campo focado pelo jogador, recalcula --vv-altura e mantém campo visível
      ;(globalThis.document as unknown as { activeElement: unknown }).activeElement = inputStub
      vv.height = 410
      listeners.get('resize')?.()
      expect(setProps['--vv-altura']).toBe('410px')
      expect(setProps['--vv-fundo']).toBe('434px')
      expect(scrolledCount).toBe(1)
      vv.offsetTop = 80
      listeners.get('scroll')?.()
      expect(setProps['--vv-fundo']).toBe('354px')
      expect(scrolledCount).toBe(2)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('createHud: abrir um sub-painel pelo botão 💡/abas fecha o anterior e voltar devolve a barra principal', () => {
    let htmlAtual = ''
    const handlers = new Map<string, () => void>()
    const dialogStub = {
      hidden: true,
      inert: false,
      style: { setProperty() {} },
      get innerHTML() { return htmlAtual },
      set innerHTML(v: string) {
        htmlAtual = v
        handlers.clear()
      },
      querySelector(sel: string) {
        if (sel === '[data-dialogo-mais]') {
          return { set onclick(fn: () => void) { handlers.set('mais', fn) } }
        }
        if (sel === '[data-subpainel]:not([hidden])') {
          return openSubpanels(htmlAtual).length ? {} : null
        }
        if (sel === '[data-abrir-subpainel]') {
          const m = /data-abrir-subpainel="([^"]+)"/.exec(htmlAtual)
          return m ? { dataset: { abrirSubpainel: m[1] } } : null
        }
        return null
      },
      querySelectorAll(sel: string) {
        if (sel === '[data-abrir-subpainel]') {
          return [...htmlAtual.matchAll(/data-abrir-subpainel="([^"]+)"/g)].map(m => ({
            dataset: { abrirSubpainel: m[1] },
            set onclick(fn: () => void) { handlers.set(`aba:${m[1]}`, fn) },
          }))
        }
        if (sel === '[data-fechar-subpainel]') {
          return htmlAtual.includes('data-fechar-subpainel')
            ? [{ set onclick(fn: () => void) { handlers.set('voltar', fn) } }]
            : []
        }
        return []
      },
    }
    const elements = new Map<string, unknown>([['#dialogo', dialogStub]])
    const get = (sel: string) => {
      if (!elements.has(sel)) {
        elements.set(sel, {
          hidden: false, textContent: '', innerHTML: '', dataset: {}, style: {},
          classList: { toggle() {} }, onclick: null, appendChild() {}, querySelector() { return null }, querySelectorAll() { return [] },
        })
      }
      return elements.get(sel)
    }
    vi.stubGlobal('window', {})
    vi.stubGlobal('document', { querySelector: get, createElement: () => get('tmp') })
    try {
      const g = newGame(freiburg, freiburgMapa, 'A2', { freeExplore: true, now: 2000 }, rpg)
      setJob(g.state.hero, 'mercador', rpg)
      g.state.player = { ...freiburg.npcs.find(n => n.id === 'lukas')!.at }
      step(g, 0.1)
      const hud = createHud({ current: g }, () => ({}), {
        choiceReasons: new Map(), bot: true, isBlocked: () => false, onPersist() {}, onOpenVocab() {},
      })
      hud.update(g, { project: () => ({ x: 0, y: 0, visible: true }) } as unknown as View)
      expect(openSubpanels(htmlAtual)).toEqual([])
      expect(countInputs(htmlAtual)).toBe(1)

      // 1º clique em 💡 abre o primeiro sub-painel disponível (palavras)
      handlers.get('mais')?.()
      expect(openSubpanels(htmlAtual)).toEqual(['palavras'])
      expect(countInputs(htmlAtual)).toBe(1)

      // Clicar na aba de profissão fecha palavras e abre só profissão
      handlers.get('aba:profissao')?.()
      expect(openSubpanels(htmlAtual)).toEqual(['profissao'])
      expect(countInputs(htmlAtual)).toBe(1)

      // Clicar na aba de perguntar fecha profissão, abre perguntar e oculta form.livre (sem 2 inputs/2 🎤)
      handlers.get('aba:perguntar')?.()
      expect(openSubpanels(htmlAtual)).toEqual(['perguntar'])
      expect(countInputs(htmlAtual)).toBe(1)
      expect(countMics(htmlAtual)).toBe(1)

      // Voltar à resposta fecha perguntar e devolve a barra principal
      handlers.get('voltar')?.()
      expect(openSubpanels(htmlAtual)).toEqual([])
      expect(htmlAtual).toContain('<form class="livre">')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('CSS de #dialogo mantém flex vertical, corpo rolável e uso de --vv-altura', () => {
    const css = readFileSync('src/ui/painel.css', 'utf8')
    expect(css).toContain('flex-direction: column')
    expect(css).toContain('--vv-altura')
    expect(css).toContain('.dialogo-corpo')
    expect(css).toContain('.dialogo-barra')
    expect(css).toContain('.dialogo-drawer')
  })
})

describe('balão multilinha e multi-falante', () => {
  it('renderBubbleHtml preserva compatibilidade para 1 fala (Line ou [Line]) e formata múltiplas falas sem repetir o mesmo falante', () => {
    const reply = freiburg.dialog.A1.hoffmann_c2.choices.find(c => c.ok)!.reply!
    const single = renderBubbleHtml(reply[0], freiburg, 'sempre')
    const singleArr = renderBubbleHtml([reply[0]], freiburg, 'sempre')
    expect(singleArr).toBe(single)
    expect(single).not.toContain('balao-fala')
    expect(single).toContain('<b>Herr Hoffmann</b> ')

    const multi = renderBubbleHtml(reply, freiburg, 'sempre')
    expect(multi.match(/class="balao-fala"/g)).toHaveLength(4)
    expect(multi.match(/<b>Herr Hoffmann<\/b>/g)).toHaveLength(1)
    expect(multi).toContain('data-line="0"')
    expect(multi).toContain('data-line="1"')
    expect(multi).toContain('Für die Kinder vom')
    expect(multi).toContain('Ich sage es Frau Hug.')
    expect(multi).toContain('<small>Para as crianças da corrida.</small>')
    expect(multi).toContain('<small>Vou contar à Frau Hug.</small>')
  })

  it('renderBubbleHtml exibe novo falante quando who muda (meier → seidel)', () => {
    const reply = freiburg.dialog.A1.seidel_oi.choices.find(c => c.de === 'Ich komme zum Stammtisch.')!.reply!
    const html = renderBubbleHtml(reply, freiburg, 'sempre')
    expect(html.match(/class="balao-fala"/g)).toHaveLength(2)
    expect(html).toContain('<b>Herr Meier</b> ')
    expect(html).toContain('<b>Martina Seidel</b> ')
    expect(html.indexOf('<b>Herr Meier</b>')).toBeLessThan(html.indexOf('<b>Martina Seidel</b>'))
  })

  it('renderBubbleHtml em idioma RTL (Cairo arz) isola span dir="rtl" e <small> em cada fala', () => {
    const reply = cairo.dialog.A1.nadia_souk_hisab.choices.find(c => c.ok && !c.next && !c.info && (c.reply?.length ?? 0) > 1)!.reply!
    const html = renderBubbleHtml(reply, cairo, 'sempre')
    const blocks = html.split('<div class="balao-fala">').slice(1)
    expect(blocks).toHaveLength(reply.length)
    for (let i = 0; i < reply.length; i++) {
      expect(blocks[i]).toContain('<span lang="arz" dir="rtl">')
      expect(blocks[i]).toContain(`<small>${reply[i].pt}</small>`)
      expect(blocks[i].indexOf('<small>')).toBeGreaterThan(blocks[i].indexOf('</span>'))
    }
  })

  it('createHud().update() renderiza balão multilinha, abre vocabulário da 2ª fala com contexto certo e dispara áudio em sequência', async () => {
    class BubbleStub {
      hidden = false
      textContent = ''
      private _html = ''
      vocabButtons: { dataset: Record<string, string>; onclick: (() => void) | null }[] = []
      className = ''
      style: Record<string, string> = {}
      children: BubbleStub[] = []
      dataset: Record<string, string> = {}
      onclick: (() => void) | null = null
      get innerHTML() { return this._html }
      set innerHTML(v: string) {
        this._html = v
        this.vocabButtons = []
        const re = /<button[^>]*class="[^"]*vocab-alvo[^"]*"[^>]*>/g
        let m: RegExpExecArray | null
        while ((m = re.exec(v)) !== null) {
          const tag = m[0]
          const vocab = /data-vocab="([^"]+)"/.exec(tag)?.[1]
          const line = /data-line="([^"]+)"/.exec(tag)?.[1]
          const dataset: Record<string, string> = {}
          if (vocab !== undefined) dataset.vocab = vocab
          if (line !== undefined) dataset.line = line
          this.vocabButtons.push({ dataset, onclick: null })
        }
      }
      appendChild(child: BubbleStub) { this.children.push(child) }
      querySelector() { return null }
      querySelectorAll(sel: string) { return sel === '.vocab-alvo' ? this.vocabButtons : [] }
    }

    const elements = new Map<string, BubbleStub>()
    const get = (sel: string) => {
      if (!elements.has(sel)) elements.set(sel, new BubbleStub())
      return elements.get(sel)!
    }
    const playedSrcs: string[] = []
    class FakeAudio {
      src: string
      playbackRate = 1
      onended: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor(src: string) { this.src = src }
      play() {
        playedSrcs.push(this.src)
        this.onended?.()
        return Promise.resolve()
      }
      pause() {}
    }

    vi.stubGlobal('document', { querySelector: get, createElement: () => new BubbleStub() })
    vi.stubGlobal('Audio', FakeAudio)
    _reiniciarVozes()
    try {
      const reply = freiburg.dialog.A1.hoffmann_c2.choices.find(c => c.ok)!.reply!
      const clips = reply.map(l => ({ id: clipId(l), bytes: 100, sha256: 'abc' }))
      await loadVoices(1, async () => ({ ok: true, status: 200, json: async () => ({ clips }) }) as unknown as Response)

      const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
      expect(openDialogNode(g, 'hoffmann_c2', 'hoffmann')).toBe(true)
      choose(g, visibleChoices(g).find(c => c.ok)!)

      const opened: { wordDe: string; context?: string; contextPt?: string; lineDe?: string }[] = []
      const hud = createHud({ current: g }, () => ({}), {
        choiceReasons: new Map(), bot: true, isBlocked: () => false,
        onPersist() {},
        onOpenVocab(req) { opened.push({ wordDe: req.word.de, context: req.context, contextPt: req.contextPt, lineDe: req.line?.de }) },
        onShowEvidence() {},
      })
      const view = { project: () => ({ x: 100, y: 100, visible: true }) } as unknown as View
      hud.update(g, view)

      const balao = get('#balao')
      expect(balao.hidden).toBe(false)
      expect(balao.innerHTML.match(/class="balao-fala"/g)).toHaveLength(4)

      const btnRennen = balao.vocabButtons.find(b => b.dataset.vocab === 'das Rennen')
      expect(btnRennen).toBeDefined()
      expect(btnRennen?.dataset.line).toBe('1')
      btnRennen?.onclick?.()
      expect(opened).toEqual([{
        wordDe: 'das Rennen',
        context: reply[1].de,
        contextPt: reply[1].pt,
        lineDe: reply[1].de,
      }])

      // Áudio disparado para todas as 4 falas em sequência.
      expect(playedSrcs).toEqual(reply.map(l => expect.stringContaining(`${clipId(l)}.mp3`)))
    } finally {
      _reiniciarVozes()
      vi.unstubAllGlobals()
    }
  })
})
