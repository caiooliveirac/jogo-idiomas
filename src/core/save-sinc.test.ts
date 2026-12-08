import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DIARY_SCHEMA } from './diario.ts'
import { SAVE_VERSION, emptyLangProfile, type Evidence, type SavedState } from './pedagogia.ts'
import { newHero, type Hero } from './rpg.ts'
import {
  SAVE_CONTA_VERSAO,
  aplicarSaveSemVocab,
  assinaturaSaveConta,
  extrairSaveSemVocab,
  mesclarSaves,
  normalizarPreferencias,
  normalizarSaveConta,
  type PreferenciasConta,
  type SaveConta,
  type SaveContaParcial,
  type SaveJogoSemVocab,
} from './save-sinc.ts'
import { emptyVocabStore, saveWord } from './vocab.ts'
import { findPaidApiReferences } from './validar-conteudo.ts'

function makeHero(overrides: Partial<Hero> = {}): Hero {
  const base = newHero(overrides.city ?? 'freiburg')
  return {
    ...base,
    ...overrides,
    stats: { ...base.stats, ...(overrides.stats ?? {}) },
    jobs: { ...base.jobs, ...(overrides.jobs ?? {}) },
    items: { ...(overrides.items ?? {}) },
    friends: { ...(overrides.friends ?? {}) },
    skills: [...(overrides.skills ?? [])],
    collection: [...(overrides.collection ?? [])],
  }
}

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    challengeId: 'ch-padaria',
    lang: 'de',
    skill: 'escuta',
    ok: true,
    firstTry: true,
    assists: ['nenhuma'],
    t: 1000,
    ...overrides,
  }
}

function makeSavedState(overrides: Partial<SavedState> = {}): SavedState {
  return {
    v: SAVE_VERSION,
    visitas: 1,
    lenaAmiga: false,
    lex: {},
    profile: {},
    vocab: emptyVocabStore(),
    interesses: [],
    progresso: {},
    ...overrides,
  }
}

function makeSaveConta(overrides: {
  atualizadoEm?: number
  revisao?: number
  origem?: string
  jogo?: Partial<SaveJogoSemVocab>
  preferencias?: Partial<PreferenciasConta>
} = {}): SaveConta {
  const baseJogo: SaveJogoSemVocab = {
    v: SAVE_VERSION,
    visitas: 1,
    lenaAmiga: false,
    lex: {},
    profile: {},
    interesses: [],
    progresso: {},
    ...(overrides.jogo ?? {}),
  }
  return normalizarSaveConta({
    v: SAVE_CONTA_VERSAO,
    atualizadoEm: overrides.atualizadoEm ?? 1000,
    revisao: overrides.revisao ?? 1,
    ...(overrides.origem ? { origem: overrides.origem } : {}),
    jogo: baseJogo,
    preferencias: {
      carimbosVistos: {},
      ...(overrides.preferencias ?? {}),
    },
  })
}

describe('save-sinc: fronteira arquitetural e exclusão explícita de vocab', () => {
  it('não importa DOM, src/ui/, server/, src/content/ nem APIs pagas', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/core/save-sinc.ts'), 'utf8')
    expect(src).not.toMatch(/from\s+['"][^'"]*(?:ui\/|server\/|content\/|node:)/)
    expect(src).not.toMatch(/\b(?:window|document|localStorage|sessionStorage|fetch|XMLHttpRequest)\b/)
    expect(findPaidApiReferences(src)).toEqual([])
  })

  it('extrairSaveSemVocab e aplicarSaveSemVocab nunca duplicam nem corrompem vocab', () => {
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'de', termo: 'das Boot', pt: 'o barco', contexto: 'Lena', fonte: 'dialogo', now: 500 })
    saveWord(vocab, { lang: 'ja', termo: 'だんご', pt: 'dango', contexto: 'Chaya', fonte: 'quest', now: 900 })

    const saved = makeSavedState({
      visitas: 4,
      lenaAmiga: true,
      level: 'A2',
      hero: makeHero({ money: 4200, city: 'freiburg', items: { brezel: 2 } }),
      vocab,
      lex: { 'das Boot': { heard: 3, understood: 2, said: 1, last: 500 } },
      interesses: ['musica', 'culinaria'],
      relogio: 123_456,
      ultimaSessao: 5_000,
    })

    const extraido = extrairSaveSemVocab(saved)
    expect('vocab' in extraido).toBe(false)
    expect(Object.prototype.hasOwnProperty.call(extraido, 'vocab')).toBe(false)
    expect(extraido.v).toBe(SAVE_VERSION)
    expect(extraido.visitas).toBe(4)
    expect(extraido.hero?.money).toBe(4200)
    expect(extraido.lex['das Boot']?.heard).toBe(3)

    // Modificar o extraído não muta o original
    extraido.interesses.push('esporte')
    expect(saved.interesses).toEqual(['musica', 'culinaria'])

    // Aplicar um save recebido (mesmo com vocab injetado indevidamente em runtime) preserva base.vocab
    const vocabOutro = emptyVocabStore()
    saveWord(vocabOutro, { lang: 'fr', termo: 'le pain', pt: 'o pão', contexto: 'Roux', fonte: 'dialogo', now: 700 })
    const saveComVocabIntruso = {
      ...extraido,
      visitas: 9,
      level: 'B1' as const,
      vocab: vocabOutro,
    } as unknown as SaveJogoSemVocab

    const aplicado = aplicarSaveSemVocab(saved, saveComVocabIntruso)
    expect(aplicado.visitas).toBe(9)
    expect(aplicado.level).toBe('B1')
    expect(Object.keys(aplicado.vocab.entries).sort()).toEqual(['de:boot', 'ja:だんご'])
    expect(aplicado.vocab.entries['fr:pain']).toBeUndefined()
    // Clone independente: alterar vocab aplicado não muta base.vocab
    aplicado.vocab.entries['de:boot'].heard = 999
    expect(saved.vocab.entries['de:boot'].heard).toBe(1)
  })

  it('normalizarSaveConta e mesclarSaves garantem ausência de vocab em todos os níveis', () => {
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'de', termo: 'die Brezel', pt: 'pretzel', contexto: 'Hug', fonte: 'dialogo', now: 100 })
    const rawComVocab = {
      v: 1,
      atualizadoEm: 2000,
      revisao: 2,
      vocab,
      jogo: makeSavedState({ visitas: 3, vocab }),
      preferencias: { carimbosVistos: { freiburg: 2 } },
    }
    const norm = normalizarSaveConta(rawComVocab)
    expect('vocab' in norm).toBe(false)
    expect('vocab' in norm.jogo).toBe(false)

    const merged = mesclarSaves(null, rawComVocab as unknown as SaveContaParcial, { agora: 3000 })
    expect('vocab' in merged).toBe(false)
    expect('vocab' in merged.jogo).toBe(false)
    expect(JSON.stringify(merged)).not.toContain('"vocab"')
  })
})

describe('save-sinc: dois aparelhos jogando offline em paralelo', () => {
  it('preserva 100% do progresso quando cada aparelho joga em uma cidade diferente', () => {
    const profDe = emptyLangProfile()
    profDe.escuta = { demonstrado: 3, exposicao: 5, ultimo: 1100 }
    profDe.fala = { demonstrado: 1, exposicao: 2, ultimo: 1200 }

    const profJa = emptyLangProfile()
    profJa.leitura = { demonstrado: 2, exposicao: 4, ultimo: 2100 }
    profJa.vocabulario = { demonstrado: 1, exposicao: 3, ultimo: 2200 }

    const mac = makeSaveConta({
      atualizadoEm: 1500,
      revisao: 3,
      origem: 'mac',
      jogo: {
        visitas: 5,
        lenaAmiga: true,
        level: 'A2',
        relogio: 50_000,
        ultimaSessao: 1500,
        lex: {
          'das Boot': { heard: 4, understood: 3, said: 2, last: 1200, interval: 2, due: 90_000, saved: true },
        },
        profile: { de: profDe },
        interesses: ['musica', 'rio'],
        hero: makeHero({
          city: 'freiburg',
          money: 3400,
          job: 'padeiro',
          level: 3,
          xp: 45,
          stats: { escuta: 16, fala: 8, leitura: 4, cultura: 10, folego: 6 },
          jobs: { viajante: 20, padeiro: 35 },
          skills: ['cumprimentar', 'pedir-pao'],
          collection: ['elo-de-bronze', 'medalha-barco'],
          friends: { lena: 3, hug: 2 },
          items: { brezel: 2, schiffle: 1 },
          itemProvenance: {
            schiffle: [{ city: 'freiburg', npc: 'lena', story: 'Resgate no Bächle' }],
          },
          elo: {
            pontos: { de: 4 },
            dia: '2026-12-08',
            pares: ['de:padaria:escuta'],
            historico: { 'de:padaria': { dia: '2026-12-08', vezes: 2 } },
            palavras: ['de:brezel'],
            frases: { 'frase:de:eine brezel bitte': { dia: '2026-12-08', vezes: 1 } },
          },
        }),
        progresso: {
          freiburg: {
            flags: ['devolvido', 'amiga', 'padaria', 'item:Brezel'],
            boat: 'devolvido',
            evidence: [makeEvidence({ challengeId: 'ch-padaria', lang: 'de', skill: 'escuta', t: 1100 })],
            savedByChallenge: { 'ch-padaria': ['de:brezel'] },
            choiceReasons: { 'ch-padaria': 'interesse' },
            challengeAssists: { 'ch-barco': ['repetir'] },
          },
        },
        world: {
          freiburg: {
            flags: ['devolvido', 'pista:hugo'],
            completedStorylets: ['st-lena-barco'],
            attemptedNodes: ['A2:hug_oi'],
            challengeAssists: { 'ch-barco': ['repetir'] },
            npcMemory: {
              lena: { affinity: 4, tags: ['gentil'], priceDelta: 0, clues: ['pista:rio'], completed: ['st-lena-barco'], interactions: 3 },
            },
          },
        },
        orders: {
          'ord-hug': {
            orderId: 'ord-hug',
            variantId: 'v-brezel',
            stage: 'concluida',
            inspectedOptions: ['brezel', 'nusszopf'],
            clueConsultCount: 1,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: true,
            chosenOptionId: 'brezel',
            clueAssists: [],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: { clue: true, counter: true },
            rewarded: { clue: true, counter: true, return: true },
            completedVariants: ['v-brezel'],
            updatedAt: 1400,
          },
        },
        discoveries: {
          'disc-freiburg': {
            discoveryId: 'disc-freiburg',
            variantId: 'v1',
            stage: 'concluida',
            inspectedSource: true,
            inspectedTargets: ['torre'],
            hintUsed: false,
            wrongAttempts: 0,
            wrongArrivals: 0,
            firstTry: true,
            resolvedFirstTry: true,
            chosenTargetId: 'torre',
            assists: [],
            writtenSeen: true,
            resolvedMode: 'leitura',
            rewarded: { discover: true, arrival: true },
            completedVariants: ['v1'],
            updatedAt: 1450,
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'd-freiburg-1', city: 'freiburg', kind: 'pista', title: 'Padaria', detail: 'Hug assa brezel cedo', t: 1000 },
          ],
        },
        interiors: {
          freiburg: {
            active: { id: 'padaria', player: { x: 1, z: 2 }, returnAt: { x: 3, z: 4 }, returnHeading: 0.5 },
            visited: ['padaria'],
            inspected: ['padaria:vitrine'],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: false, pt: true },
        carimbosVistos: { freiburg: 3 },
        estiloAndar: 1,
        conversaContinua: false,
      },
    })

    const iphone = makeSaveConta({
      atualizadoEm: 2500,
      revisao: 2,
      origem: 'iphone',
      jogo: {
        visitas: 3,
        lenaAmiga: false,
        level: 'B1',
        relogio: 80_000,
        ultimaSessao: 2500,
        lex: {
          だんご: { heard: 2, understood: 2, said: 1, last: 2200, interval: 1, due: 95_000, saved: true },
        },
        profile: { ja: profJa },
        interesses: ['cha', 'musica'],
        hero: makeHero({
          city: 'kyoto',
          money: 1850,
          job: 'carteiro',
          level: 2,
          xp: 60,
          stats: { escuta: 6, fala: 12, leitura: 20, cultura: 14, folego: 4 },
          jobs: { viajante: 30, carteiro: 25 },
          skills: ['orientacao-kyoto'],
          collection: ['medalha-cha'],
          friends: { haruto: 4 },
          items: { dango: 3 },
          itemProvenance: {
            dango: [{ city: 'kyoto', npc: 'haruto', story: 'Casa de chá à tarde' }],
          },
          elo: {
            pontos: { ja: 3 },
            dia: '2026-12-08',
            pares: ['ja:chaya:leitura'],
            historico: { 'ja:chaya': { dia: '2026-12-08', vezes: 1 } },
            palavras: ['ja:だんご'],
            frases: { 'frase:ja:だんごをください': { dia: '2026-12-08', vezes: 1 } },
          },
        }),
        progresso: {
          kyoto: {
            flags: ['chaya:aberto', 'haruto:conheceu'],
            boat: 'antes',
            evidence: [makeEvidence({ challengeId: 'ch-chaya', lang: 'ja', skill: 'leitura', t: 2100 })],
            savedByChallenge: { 'ch-chaya': ['ja:だんご'] },
            choiceReasons: { 'ch-chaya': 'habilidade' },
          },
        },
        world: {
          kyoto: {
            flags: ['chaya:aberto'],
            completedStorylets: ['st-haruto-cha'],
            attemptedNodes: ['B1:haruto_oi'],
            npcMemory: {
              haruto: { affinity: 5, tags: ['educado'], priceDelta: -50, clues: ['pista:templo'], completed: ['st-haruto-cha'], interactions: 2 },
            },
          },
        },
        orders: {
          'ord-chaya': {
            orderId: 'ord-chaya',
            variantId: 'v-dango',
            stage: 'entregue',
            inspectedOptions: ['dango'],
            clueConsultCount: 2,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: true,
            chosenOptionId: 'dango',
            clueAssists: ['glosa'],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: { clue: true },
            rewarded: { clue: true, counter: true },
            completedVariants: [],
            updatedAt: 2400,
          },
        },
        discoveries: {
          'disc-kyoto': {
            discoveryId: 'disc-kyoto',
            variantId: 'v-templo',
            stage: 'destino-descoberto',
            inspectedSource: true,
            inspectedTargets: ['torii', 'ponte'],
            hintUsed: false,
            wrongAttempts: 0,
            wrongArrivals: 0,
            firstTry: true,
            resolvedFirstTry: true,
            chosenTargetId: 'torii',
            assists: [],
            writtenSeen: true,
            resolvedMode: 'leitura',
            rewarded: { discover: true },
            completedVariants: [],
            updatedAt: 2450,
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'd-kyoto-1', city: 'kyoto', kind: 'viagem', title: 'Chaya', detail: 'Haruto recomendou chá verde', t: 2000 },
          ],
        },
        interiors: {
          kyoto: {
            active: { id: 'chaya', player: { x: 0, z: 1 }, returnAt: { x: 2, z: 2 }, returnHeading: 1.2 },
            visited: ['chaya'],
            inspected: ['chaya:cardapio'],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: true, pt: false },
        carimbosVistos: { kyoto: 4 },
        estiloAndar: 2,
        conversaContinua: true,
      },
    })

    const merged = mesclarSaves(mac, iphone, { agora: 3000, origem: 'iphone' })

    // Metadados
    expect(merged.v).toBe(SAVE_CONTA_VERSAO)
    expect(merged.atualizadoEm).toBe(3000)
    expect(merged.revisao).toBe(4)
    expect(merged.origem).toBe('iphone')

    // Progresso de união de ambas as cidades
    expect(merged.jogo.visitas).toBe(5)
    expect(merged.jogo.lenaAmiga).toBe(true)
    expect(merged.jogo.interesses).toEqual(['cha', 'musica', 'rio'])
    expect(Object.keys(merged.jogo.lex).sort()).toEqual(['das Boot', 'だんご'])
    expect(merged.jogo.profile.de.escuta.demonstrado).toBe(3)
    expect(merged.jogo.profile.ja.leitura.demonstrado).toBe(2)

    expect(merged.jogo.progresso.freiburg.boat).toBe('devolvido')
    expect(merged.jogo.progresso.freiburg.flags).toContain('padaria')
    expect(merged.jogo.progresso.kyoto.flags).toContain('haruto:conheceu')
    expect(merged.jogo.progresso.freiburg.evidence).toHaveLength(1)
    expect(merged.jogo.progresso.kyoto.evidence).toHaveLength(1)

    expect(merged.jogo.world?.freiburg.completedStorylets).toEqual(['st-lena-barco'])
    expect(merged.jogo.world?.kyoto.completedStorylets).toEqual(['st-haruto-cha'])
    expect(merged.jogo.world?.freiburg.npcMemory.lena.affinity).toBe(4)
    expect(merged.jogo.world?.kyoto.npcMemory.haruto.priceDelta).toBe(-50)

    expect(Object.keys(merged.jogo.orders ?? {}).sort()).toEqual(['ord-chaya', 'ord-hug'])
    expect(Object.keys(merged.jogo.discoveries ?? {}).sort()).toEqual(['disc-freiburg', 'disc-kyoto'])

    expect(merged.jogo.diary?.entries.map(e => e.id)).toEqual(['d-freiburg-1', 'd-kyoto-1'])

    // Interiores de ambas as cidades preservados
    expect(merged.jogo.interiors?.freiburg.visited).toEqual(['padaria'])
    expect(merged.jogo.interiors?.freiburg.active?.id).toBe('padaria')
    expect(merged.jogo.interiors?.kyoto.visited).toEqual(['chaya'])
    expect(merged.jogo.interiors?.kyoto.active?.id).toBe('chaya')

    // Herói: união/max + escalares do mais recente (iphone)
    const h = merged.jogo.hero!
    expect(h.level).toBe(3)
    expect(h.xp).toBe(60)
    expect(h.stats).toEqual({ escuta: 16, fala: 12, leitura: 20, cultura: 14, folego: 6 })
    expect(h.jobs).toEqual({ carteiro: 25, padeiro: 35, viajante: 30 })
    expect(h.skills).toEqual(['cumprimentar', 'orientacao-kyoto', 'pedir-pao'])
    expect(h.collection).toEqual(['elo-de-bronze', 'medalha-barco', 'medalha-cha'])
    expect(h.friends).toEqual({ haruto: 4, lena: 3, hug: 2 })
    expect(h.items).toEqual({ brezel: 2, dango: 3, schiffle: 1 })
    expect(Object.keys(h.itemProvenance ?? {}).sort()).toEqual(['dango', 'schiffle'])
    expect(h.elo?.pontos).toEqual({ de: 4, ja: 3 })
    expect(h.elo?.pares).toEqual(['de:padaria:escuta', 'ja:chaya:leitura'])
    expect(h.elo?.palavras).toEqual(['de:brezel', 'ja:だんご'])
    expect(Object.keys(h.elo?.historico ?? {}).sort()).toEqual(['de:padaria', 'ja:chaya'])
    expect(Object.keys(h.elo?.frases ?? {}).sort()).toEqual(['frase:de:eine brezel bitte', 'frase:ja:だんごをください'])

    // Escalares LWW vencidos pelo iphone (atualizadoEm: 2500 > 1500)
    expect(h.city).toBe('kyoto')
    expect(h.money).toBe(1850)
    expect(h.job).toBe('carteiro')
    expect(merged.jogo.level).toBe('B1')
    expect(merged.jogo.relogio).toBe(80_000)
    expect(merged.jogo.ultimaSessao).toBe(2500)

    // Preferências: carimbosVistos por máximo, resto pelo mais recente
    expect(merged.preferencias.carimbosVistos).toEqual({ freiburg: 3, kyoto: 4 })
    expect(merged.preferencias.camadas).toEqual({ orig: true, rom: true, pt: false })
    expect(merged.preferencias.estiloAndar).toBe(2)
    expect(merged.preferencias.conversaContinua).toBe(true)
  })

  it('mescla progresso concorrente na mesma cidade (missões, NPCs, encomendas, descobertas, diário, interiores, elo e consumíveis)', () => {
    const profA = emptyLangProfile()
    profA.escuta = { demonstrado: 4, exposicao: 6, ultimo: 1500 }
    profA.leitura = { demonstrado: 1, exposicao: 2, ultimo: 1200 }

    const profB = emptyLangProfile()
    profB.escuta = { demonstrado: 2, exposicao: 8, ultimo: 2500 }
    profB.leitura = { demonstrado: 3, exposicao: 4, ultimo: 2200 }

    const aparelhoA = makeSaveConta({
      atualizadoEm: 1500,
      revisao: 2,
      jogo: {
        lex: {
          Brezel: { heard: 5, understood: 2, said: 1, last: 1500, interval: 1, due: 50_000, saved: false },
        },
        profile: { de: profA },
        hero: makeHero({
          city: 'freiburg',
          money: 3000,
          items: {
            brezel: 2,
            'baguette-henri': 1,
            'carta-weber': 1,
            'consumivel-apagado': 1,
          },
          itemProvenance: {
            'carta-weber': [{ city: 'freiburg', npc: 'weber', story: 'Carta de Freiburg' }],
            'consumivel-apagado': [{ city: 'freiburg', story: 'Comprado cedo' }],
          },
          elo: {
            pontos: { de: 7 },
            dia: '2026-12-07',
            pares: ['de:velho:escuta'],
            historico: {
              'de:padaria': { dia: '2026-12-06', vezes: 2, ultimo: '2026-12-07' },
            },
            palavras: ['de:brezel'],
            frases: {
              'frase:de:guten tag': { dia: '2026-12-05', vezes: 3 },
            },
          },
        }),
        progresso: {
          freiburg: {
            flags: ['devolvido', 'amiga', 'theo:bis-concluido', 'theo:estilo-valsa'],
            boat: 'devolvido',
            evidence: [
              makeEvidence({ challengeId: 'ch-1', lang: 'de', skill: 'escuta', t: 1000, assists: ['repetir', 'glosa'] }),
              makeEvidence({ challengeId: 'ch-2', lang: 'de', skill: 'fala', t: 1300 }),
            ],
            savedByChallenge: { 'ch-1': ['de:boot', 'de:wasser'] },
            choiceReasons: { 'ch-1': 'interesse', 'ch-2': 'habilidade' },
            challengeAssists: { 'ch-1': ['glosa'] },
          },
        },
        world: {
          freiburg: {
            flags: ['pista:a', 'theo:dedicatoria:lena'],
            completedStorylets: ['st-a'],
            attemptedNodes: ['A1:no_a'],
            challengeAssists: { 'ch-1': ['repetir'] },
            npcMemory: {
              hug: { affinity: 5, tags: ['pontual'], priceDelta: -40, clues: ['c1'], completed: ['st-a'], interactions: 4 },
            },
          },
        },
        orders: {
          'ord-1': {
            orderId: 'ord-1',
            variantId: 'v1',
            stage: 'concluida',
            inspectedOptions: ['opt-1'],
            clueConsultCount: 3,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: true,
            chosenOptionId: 'opt-1',
            clueAssists: ['glosa'],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: { clue: true, counter: true },
            rewarded: { clue: true, counter: true, return: true },
            completedVariants: ['v1'],
            updatedAt: 1200,
          },
          'ord-2': {
            orderId: 'ord-2',
            variantId: 'v1',
            stage: 'pista-lida',
            inspectedOptions: ['opt-a'],
            clueConsultCount: 1,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: false,
            clueAssists: ['repetir'],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: { clue: true },
            rewarded: { clue: true },
            completedVariants: [],
            updatedAt: 1100,
          },
        },
        discoveries: {
          'disc-1': {
            discoveryId: 'disc-1',
            variantId: 'v1',
            stage: 'concluida',
            inspectedSource: true,
            inspectedTargets: ['alvo-a'],
            hintUsed: false,
            wrongAttempts: 0,
            wrongArrivals: 0,
            firstTry: true,
            resolvedFirstTry: true,
            chosenTargetId: 'alvo-a',
            assists: [],
            writtenSeen: true,
            resolvedMode: 'leitura',
            rewarded: { discover: true, arrival: true },
            completedVariants: ['v1'],
            updatedAt: 1200,
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'd-comum', city: 'freiburg', kind: 'pista', title: 'Pista', detail: 'Detalhe', npcId: 'hug', t: 1000 },
            { id: 'd-a', city: 'freiburg', kind: 'fato', title: 'A', detail: 'Feito em A', t: 1600 },
          ],
        },
        interiors: {
          freiburg: {
            active: { id: 'padaria', player: { x: 1, z: 1 }, returnAt: { x: 2, z: 2 }, returnHeading: 0 },
            visited: ['padaria'],
            inspected: ['padaria:forno'],
          },
        },
      },
      preferencias: {
        carimbosVistos: { freiburg: 5 },
      },
    })

    const aparelhoB = makeSaveConta({
      atualizadoEm: 2500,
      revisao: 2,
      jogo: {
        lex: {
          Brezel: { heard: 3, understood: 4, said: 3, last: 2500, interval: 3, due: 90_000, saved: true },
        },
        profile: { de: profB },
        hero: makeHero({
          city: 'freiburg',
          money: 2100,
          items: {
            brezel: 1, // consumiu 1 brezel
            'baguette-henri': 0, // entregou a baguete
            'livro-alsacia': 1, // ganhou item novo offline
          },
          itemProvenance: {
            'livro-alsacia': [{ city: 'freiburg', npc: 'anna', story: 'Presente da livraria' }],
            'consumivel-apagado': [{ city: 'freiburg', story: 'Comprado cedo' }],
          },
          elo: {
            pontos: { de: 9 },
            dia: '2026-12-08',
            pares: ['de:novo:fala'],
            historico: {
              'de:padaria': { dia: '2026-12-08', vezes: 1 },
            },
            palavras: ['de:nusszopf'],
            frases: {
              'frase:de:guten tag': { dia: '2026-12-08', vezes: 2 },
            },
          },
        }),
        progresso: {
          freiburg: {
            flags: ['padaria', 'item:Nusszopf', 'theo:estilo-alegre'],
            boat: 'antes',
            evidence: [
              // Mesma evidência ch-1 com assists em ordem diferente -> deve deduplicar!
              makeEvidence({ challengeId: 'ch-1', lang: 'de', skill: 'escuta', t: 1000, assists: ['glosa', 'repetir'] }),
              makeEvidence({ challengeId: 'ch-3', lang: 'de', skill: 'leitura', t: 2100 }),
            ],
            savedByChallenge: { 'ch-1': ['de:nusszopf'], 'ch-3': ['de:schild'] },
            choiceReasons: { 'ch-1': 'habilidade', 'ch-3': 'interesse' },
            challengeAssists: { 'ch-1': ['seta'] },
          },
        },
        world: {
          freiburg: {
            flags: ['pista:b'],
            completedStorylets: ['st-b'],
            attemptedNodes: ['A1:no_b'],
            challengeAssists: { 'ch-3': ['painel'] },
            npcMemory: {
              hug: { affinity: 2, tags: ['curioso'], priceDelta: -80, clues: ['c2'], completed: ['st-b'], interactions: 6 },
            },
          },
        },
        orders: {
          'ord-1': {
            orderId: 'ord-1',
            variantId: 'v2',
            stage: 'pista-lida',
            inspectedOptions: ['opt-2'],
            clueConsultCount: 1,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: false,
            clueAssists: [],
            counterAssists: ['seta'],
            audioVerified: {},
            writtenSeen: { clue: true },
            rewarded: { clue: true },
            completedVariants: ['v2'],
            updatedAt: 2200,
          },
          'ord-2': {
            orderId: 'ord-2',
            variantId: 'v1',
            stage: 'pista-lida',
            inspectedOptions: ['opt-b'],
            clueConsultCount: 4,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: false,
            clueAssists: ['glosa'],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: { clue: true },
            rewarded: { clue: true },
            completedVariants: [],
            updatedAt: 2400,
          },
        },
        discoveries: {
          'disc-1': {
            discoveryId: 'disc-1',
            variantId: 'v2',
            stage: 'concluida',
            inspectedSource: true,
            inspectedTargets: ['alvo-b'],
            hintUsed: false,
            wrongAttempts: 0,
            wrongArrivals: 0,
            firstTry: true,
            resolvedFirstTry: true,
            chosenTargetId: 'alvo-b',
            assists: ['glosa'],
            writtenSeen: true,
            resolvedMode: 'leitura',
            rewarded: { discover: true, arrival: true },
            completedVariants: ['v2'],
            updatedAt: 2400,
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'd-comum', city: 'freiburg', kind: 'pista', title: 'Pista', detail: 'Detalhe', place: 'Bäckerei', t: 1050, resolved: true },
            { id: 'd-b', city: 'freiburg', kind: 'fato', title: 'B', detail: 'Feito em B', t: 900 },
          ],
        },
        interiors: {
          freiburg: {
            // Saiu do interior no aparelho mais recente!
            visited: ['livraria'],
            inspected: ['livraria:estante'],
          },
        },
      },
      preferencias: {
        carimbosVistos: { freiburg: 2 },
      },
    })

    const merged = mesclarSaves(aparelhoA, aparelhoB, { agora: 2600 })

    // Progresso da cidade
    const fr = merged.jogo.progresso.freiburg
    expect(fr.boat).toBe('devolvido')
    expect(fr.flags).toContain('devolvido')
    expect(fr.flags).toContain('padaria')
    expect(fr.flags).toContain('pista:a')
    expect(fr.flags).toContain('pista:b')
    expect(fr.flags).toContain('theo:estilo-valsa')
    expect(fr.flags).not.toContain('theo:estilo-alegre')
    expect(fr.flags).toContain('theo:dedicatoria:lena')
    expect(fr.evidence).toHaveLength(3) // ch-1 deduplicada + ch-2 + ch-3
    expect(fr.evidence.map(e => e.challengeId)).toEqual(['ch-1', 'ch-2', 'ch-3'])
    expect(fr.savedByChallenge['ch-1']).toEqual(['de:boot', 'de:nusszopf', 'de:wasser'])
    expect(fr.savedByChallenge['ch-3']).toEqual(['de:schild'])
    expect(fr.challengeAssists?.['ch-1']).toEqual(['glosa', 'repetir', 'seta'])
    expect(fr.challengeAssists?.['ch-3']).toEqual(['painel'])
    expect(fr.choiceReasons).toEqual({ 'ch-1': 'habilidade', 'ch-2': 'habilidade', 'ch-3': 'interesse' })

    // World e npcMemory
    const wFr = merged.jogo.world!.freiburg
    expect(wFr.completedStorylets).toEqual(['st-a', 'st-b'])
    expect(wFr.attemptedNodes).toEqual(['A1:no_a', 'A1:no_b'])
    expect(wFr.npcMemory.hug).toEqual({
      affinity: 5,
      tags: ['curioso', 'pontual'],
      priceDelta: -80, // melhor desconto
      clues: ['c1', 'c2'],
      completed: ['st-a', 'st-b'],
      interactions: 6,
    })

    // Orders: estágio mais avançado vence (ord-1: concluida > pista-lida); empate de estágio vence updatedAt (ord-2)
    expect(merged.jogo.orders?.['ord-1'].stage).toBe('concluida')
    expect(merged.jogo.orders?.['ord-1'].completedVariants).toEqual(['v1', 'v2'])
    expect(merged.jogo.orders?.['ord-1'].inspectedOptions).toEqual(['opt-1', 'opt-2'])
    expect(merged.jogo.orders?.['ord-1'].clueAssists).toEqual(['glosa'])
    expect(merged.jogo.orders?.['ord-1'].counterAssists).toEqual(['seta'])
    expect(merged.jogo.orders?.['ord-1'].rewarded).toEqual({ clue: true, counter: true, return: true })
    expect(merged.jogo.orders?.['ord-1'].updatedAt).toBe(2200)

    expect(merged.jogo.orders?.['ord-2'].stage).toBe('pista-lida')
    expect(merged.jogo.orders?.['ord-2'].inspectedOptions).toEqual(['opt-a', 'opt-b'])
    expect(merged.jogo.orders?.['ord-2'].clueAssists).toEqual(['glosa', 'repetir'])
    expect(merged.jogo.orders?.['ord-2'].clueConsultCount).toBe(4)
    expect(merged.jogo.orders?.['ord-2'].updatedAt).toBe(2400)

    // Discoveries: empate de estágio ('concluida') vence updatedAt (v2), unindo variantes/alvos/assists
    const disc1 = merged.jogo.discoveries?.['disc-1']!
    expect(disc1.stage).toBe('concluida')
    expect(disc1.variantId).toBe('v2')
    expect(disc1.chosenTargetId).toBe('alvo-b')
    expect(disc1.completedVariants).toEqual(['v1', 'v2'])
    expect(disc1.inspectedTargets).toEqual(['alvo-a', 'alvo-b'])
    expect(disc1.assists).toEqual(['glosa'])
    expect(disc1.rewarded).toEqual({ discover: true, arrival: true })

    // Diary: deduplicado por id, ordenado cronologicamente, preserva resolved e completa metadados
    expect(merged.jogo.diary?.entries.map(e => e.id)).toEqual(['d-b', 'd-comum', 'd-a'])
    const dComum = merged.jogo.diary!.entries.find(e => e.id === 'd-comum')!
    expect(dComum.resolved).toBe(true)
    expect(dComum.npcId).toBe('hug')
    expect(dComum.place).toBe('Bäckerei')
    expect(dComum.t).toBe(1000)

    // Interiors: união de visited/inspected, active do mais recente (saiu do interior -> undefined)
    expect(merged.jogo.interiors?.freiburg.visited).toEqual(['livraria', 'padaria'])
    expect(merged.jogo.interiors?.freiburg.inspected).toEqual(['livraria:estante', 'padaria:forno'])
    expect(merged.jogo.interiors?.freiburg.active).toBeUndefined()

    // Profile sem regressão
    expect(merged.jogo.profile.de.escuta).toEqual({ demonstrado: 4, exposicao: 8, ultimo: 2500 })
    expect(merged.jogo.profile.de.leitura).toEqual({ demonstrado: 3, exposicao: 4, ultimo: 2200 })

    // Lex por máximo
    expect(merged.jogo.lex.Brezel).toEqual({
      heard: 5,
      understood: 4,
      said: 3,
      last: 2500,
      interval: 3,
      due: 90_000,
      saved: true,
    })

    // Hero items: preserva ganhos em ambos os lados + mais recente para consumíveis modificados/consumidos
    expect(merged.jogo.hero!.items).toEqual({
      'baguette-henri': 0,
      brezel: 1,
      'carta-weber': 1,
      'livro-alsacia': 1,
    })

    // Elo sem perder histórico
    const elo = merged.jogo.hero!.elo!
    expect(elo.pontos).toEqual({ de: 9 })
    expect(elo.dia).toBe('2026-12-08')
    expect(elo.pares).toEqual(['de:novo:fala'])
    expect(elo.palavras).toEqual(['de:brezel', 'de:nusszopf'])
    expect(elo.historico?.['de:padaria']).toEqual({ dia: '2026-12-08', vezes: 2 })
    expect(elo.frases?.['frase:de:guten tag']).toEqual({ dia: '2026-12-08', vezes: 3 })

    // carimbosVistos por máximo
    expect(merged.preferencias.carimbosVistos.freiburg).toBe(5)
  })
})

describe('save-sinc: escalares por carimbo, monotonicidade e atualizações parciais', () => {
  it('vence o mais recente pelo carimbo em todos os campos escalares mutáveis (nos dois sentidos)', () => {
    const antigo = makeSaveConta({
      atualizadoEm: 1000,
      revisao: 4,
      origem: 'mac',
      jogo: {
        level: 'A1',
        relogio: 40_000,
        ultimaSessao: 1000,
        hero: makeHero({ money: 3500, city: 'freiburg', job: 'viajante' }),
        interiors: {
          freiburg: {
            active: { id: 'padaria', player: { x: 1, z: 1 }, returnAt: { x: 2, z: 2 }, returnHeading: 0 },
            visited: ['padaria'],
            inspected: [],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: true, pt: true },
        carimbosVistos: { freiburg: 2 },
        estiloAndar: 3,
        conversaContinua: true,
      },
    })

    const novo = makeSaveConta({
      atualizadoEm: 5000,
      revisao: 2,
      origem: 'iphone',
      jogo: {
        level: 'B1',
        relogio: 25_000,
        ultimaSessao: 4900,
        hero: makeHero({ money: 0, city: 'strasbourg', job: 'padeiro' }),
        interiors: {
          freiburg: {
            active: { id: 'livraria', player: { x: 3, z: 4 }, returnAt: { x: 5, z: 6 }, returnHeading: 1 },
            visited: ['livraria'],
            inspected: [],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: false, pt: false },
        carimbosVistos: { freiburg: 1 },
        estiloAndar: 0,
        conversaContinua: false,
      },
    })

    // Recebido mais novo vence (inclusive valores falsy válidos: money=0, estiloAndar=0, conversaContinua=false)
    const m1 = mesclarSaves(antigo, novo, { agora: 4000 })
    expect(m1.atualizadoEm).toBe(5000) // Math.max(1000, 5000, 4000)
    expect(m1.revisao).toBe(5) // Math.max(4, 2) + 1
    expect(m1.jogo.hero?.money).toBe(0)
    expect(m1.jogo.hero?.city).toBe('strasbourg')
    expect(m1.jogo.hero?.job).toBe('padeiro')
    expect(m1.jogo.level).toBe('B1')
    expect(m1.jogo.relogio).toBe(25_000)
    expect(m1.jogo.ultimaSessao).toBe(4900)
    expect(m1.jogo.interiors?.freiburg.active?.id).toBe('livraria')
    expect(m1.preferencias.camadas).toEqual({ orig: true, rom: false, pt: false })
    expect(m1.preferencias.estiloAndar).toBe(0)
    expect(m1.preferencias.conversaContinua).toBe(false)
    expect(m1.preferencias.carimbosVistos.freiburg).toBe(2)

    // Recebido mais antigo perde nos escalares, mas o carimbo do servidor continua avançando monotonicamente
    const m2 = mesclarSaves(novo, antigo, { agora: 6000 })
    expect(m2.atualizadoEm).toBe(6000) // Math.max(5000, 1000, 6000)
    expect(m2.revisao).toBe(5)
    expect(m2.jogo.hero?.money).toBe(0)
    expect(m2.jogo.hero?.city).toBe('strasbourg')
    expect(m2.jogo.hero?.job).toBe('padeiro')
    expect(m2.jogo.level).toBe('B1')
    expect(m2.jogo.relogio).toBe(25_000)
    expect(m2.jogo.ultimaSessao).toBe(4900)
    expect(m2.jogo.interiors?.freiburg.active?.id).toBe('livraria')
    expect(m2.preferencias.camadas).toEqual({ orig: true, rom: false, pt: false })
    expect(m2.preferencias.estiloAndar).toBe(0)
    expect(m2.preferencias.conversaContinua).toBe(false)
    expect(m2.jogo.interiors?.freiburg.visited).toEqual(['livraria', 'padaria'])

    // Override explícito por opts.recebidoMaisNovo
    const m3 = mesclarSaves(novo, antigo, { agora: 7000, recebidoMaisNovo: true })
    expect(m3.jogo.hero?.money).toBe(3500)
    expect(m3.jogo.hero?.city).toBe('freiburg')
    expect(m3.jogo.level).toBe('A1')
    expect(m3.preferencias.estiloAndar).toBe(3)
    expect(m3.preferencias.conversaContinua).toBe(true)

    const m4 = mesclarSaves(antigo, novo, { agora: 7000, recebidoMaisNovo: false })
    expect(m4.jogo.hero?.money).toBe(3500)
    expect(m4.jogo.hero?.city).toBe('freiburg')
    expect(m4.jogo.level).toBe('A1')
    expect(m4.preferencias.estiloAndar).toBe(3)
    expect(m4.preferencias.conversaContinua).toBe(true)
  })

  it('atualização parcial (SaveContaParcial) preserva escalares omitidos no servidor', () => {
    const servidor = makeSaveConta({
      atualizadoEm: 1000,
      revisao: 3,
      jogo: {
        level: 'A2',
        relogio: 55_000,
        ultimaSessao: 1000,
        hero: makeHero({ money: 4500, city: 'kyoto', job: 'padeiro', items: { dango: 2 } }),
        interiors: {
          kyoto: {
            active: { id: 'chaya', player: { x: 1, z: 2 }, returnAt: { x: 0, z: 0 }, returnHeading: 0 },
            visited: ['chaya'],
            inspected: [],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: true, pt: false },
        carimbosVistos: { kyoto: 3 },
        estiloAndar: 2,
        conversaContinua: false,
      },
    })

    // Só preferências
    const parcialPrefs: SaveContaParcial = {
      atualizadoEm: 2000,
      preferencias: { conversaContinua: true, carimbosVistos: { freiburg: 1 } },
    }
    const r1 = mesclarSaves(servidor, parcialPrefs, { agora: 2000, origem: 'mac' })
    expect(r1.jogo.hero?.money).toBe(4500)
    expect(r1.jogo.hero?.city).toBe('kyoto')
    expect(r1.jogo.hero?.job).toBe('padeiro')
    expect(r1.jogo.hero?.items).toEqual({ dango: 2 })
    expect(r1.jogo.level).toBe('A2')
    expect(r1.jogo.relogio).toBe(55_000)
    expect(r1.jogo.interiors?.kyoto.active?.id).toBe('chaya')
    expect(r1.preferencias).toEqual({
      camadas: { orig: true, rom: true, pt: false },
      carimbosVistos: { freiburg: 1, kyoto: 3 },
      estiloAndar: 2,
      conversaContinua: true,
    })

    // Só dinheiro do herói (sem city/job/items/interiors)
    const parcialHero: SaveContaParcial = {
      atualizadoEm: 3000,
      jogo: { hero: { money: 0 } as Hero },
    }
    const r2 = mesclarSaves(r1, parcialHero, { agora: 3000 })
    expect(r2.jogo.hero?.money).toBe(0)
    expect(r2.jogo.hero?.city).toBe('kyoto')
    expect(r2.jogo.hero?.job).toBe('padeiro')
    expect(r2.jogo.hero?.items).toEqual({ dango: 2 })
    expect(r2.jogo.interiors?.kyoto.active?.id).toBe('chaya')
  })

  it('cobre casos de borda: primeiro envio (servidor null), aparelho novo (atualizadoEm 0), descoberta somente-áudio, npc negativo e elo.ultimo', () => {
    // 1. Primeiro envio com servidor null
    const inicial = makeSaveConta({
      atualizadoEm: 1500,
      revisao: 0,
      origem: 'mac',
      jogo: {
        visitas: 2,
        hero: makeHero({ money: 2800, city: 'freiburg' }),
        discoveries: {
          'disc-audio': {
            discoveryId: 'disc-audio',
            variantId: 'v-audio',
            stage: 'fonte-aberta',
            inspectedSource: false,
            inspectedTargets: [],
            hintUsed: false,
            wrongAttempts: 0,
            wrongArrivals: 0,
            firstTry: true,
            resolvedFirstTry: false,
            assists: [],
            audioVerified: 'clip-audio-1',
            writtenSeen: false,
            rewarded: {},
            completedVariants: [],
            updatedAt: 1400,
          },
        },
        world: {
          freiburg: {
            flags: [],
            completedStorylets: [],
            npcMemory: {
              rude: { affinity: 0, tags: [], priceDelta: 0, clues: [], completed: [], interactions: 0 },
            },
          },
        },
      },
    })
    const salvoSrv = mesclarSaves(null, inicial, { agora: 2000, origem: 'mac-srv' })
    expect(salvoSrv.revisao).toBe(1)
    expect(salvoSrv.atualizadoEm).toBe(2000)
    expect(salvoSrv.origem).toBe('mac-srv')
    expect(salvoSrv.jogo.discoveries?.['disc-audio'].writtenSeen).toBe(false)
    expect(salvoSrv.jogo.discoveries?.['disc-audio'].audioVerified).toBe('clip-audio-1')
    expect(salvoSrv.jogo.discoveries?.['disc-audio'].assists).toEqual([])
    expect(salvoSrv.jogo.discoveries?.['disc-audio'].firstTry).toBe(true)

    // 2. Aparelho zerado (atualizadoEm: 0) nunca sobrescreve escalares do servidor
    const zerado = makeSaveConta({
      atualizadoEm: 0,
      revisao: 0,
      jogo: {
        visitas: 0,
        hero: makeHero({ money: 3000, city: 'kyoto' }),
        world: {
          freiburg: {
            flags: [],
            completedStorylets: [],
            npcMemory: {
              rude: { affinity: -2, tags: ['apressado'], priceDelta: 0, clues: [], completed: [], interactions: 1 },
            },
          },
        },
      },
    })
    const aposZerado = mesclarSaves(salvoSrv, zerado, { agora: 2500 })
    expect(aposZerado.jogo.hero?.money).toBe(2800)
    expect(aposZerado.jogo.hero?.city).toBe('freiburg')
    // Mas preserva a interação real negativa sobre o stub zerado (interactions: 0)
    expect(aposZerado.jogo.world?.freiburg.npcMemory.rude.affinity).toBe(-2)
    expect(aposZerado.jogo.world?.freiburg.npcMemory.rude.interactions).toBe(1)

    // 3. Order 'concluida' (firstTry: true) mesclada com 'nao-iniciada' (firstTry: false) preserva firstTry
    const ordNaoIniciada = makeSaveConta({
      atualizadoEm: 3000,
      jogo: {
        orders: {
          'ord-x': {
            orderId: 'ord-x',
            variantId: 'v1',
            stage: 'nao-iniciada',
            inspectedOptions: [],
            clueConsultCount: 0,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: false,
            deliveredFirstTry: false,
            clueAssists: [],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: {},
            rewarded: {},
            completedVariants: [],
            updatedAt: 2900,
          },
        },
      },
    })
    const ordConcluida = makeSaveConta({
      atualizadoEm: 2800,
      jogo: {
        orders: {
          'ord-x': {
            orderId: 'ord-x',
            variantId: 'v1',
            stage: 'concluida',
            inspectedOptions: ['opt-1'],
            clueConsultCount: 1,
            wrongAttempts: 0,
            mistakes: 0,
            firstTry: true,
            deliveredFirstTry: true,
            chosenOptionId: 'opt-1',
            clueAssists: [],
            counterAssists: [],
            audioVerified: {},
            writtenSeen: { clue: true, counter: true },
            rewarded: { clue: true, counter: true, return: true },
            completedVariants: ['v1'],
            updatedAt: 2800,
          },
        },
      },
    })
    const mOrd = mesclarSaves(ordNaoIniciada, ordConcluida, { agora: 3100 })
    expect(mOrd.jogo.orders?.['ord-x'].stage).toBe('concluida')
    expect(mOrd.jogo.orders?.['ord-x'].firstTry).toBe(true)
    expect(mOrd.jogo.orders?.['ord-x'].deliveredFirstTry).toBe(true)

    // 4. Elo historico preserva `ultimo` quando ainda posterior ao `dia` mesclado
    const eloA = makeSaveConta({
      atualizadoEm: 1000,
      jogo: {
        hero: makeHero({
          elo: {
            pontos: { de: 3 },
            historico: { 'de:cena': { dia: '2026-12-01', vezes: 1, ultimo: '2026-12-05' } },
          },
        }),
      },
    })
    const eloB = makeSaveConta({
      atualizadoEm: 2000,
      jogo: {
        hero: makeHero({
          elo: {
            pontos: { de: 4 },
            historico: { 'de:cena': { dia: '2026-12-03', vezes: 2, ultimo: '2026-12-04' } },
          },
        }),
      },
    })
    const mElo = mesclarSaves(eloA, eloB, { agora: 3000 })
    expect(mElo.jogo.hero?.elo?.historico?.['de:cena']).toEqual({
      dia: '2026-12-03',
      vezes: 2,
      ultimo: '2026-12-05',
    })
  })
})

describe('save-sinc: idempotência, comutatividade e imutabilidade', () => {
  it('mesclarSaves(x, x) é idempotente sem duplicar flags, evidências, diário nem procedência', () => {
    const prof = emptyLangProfile()
    prof.escuta = { demonstrado: 2, exposicao: 3, ultimo: 1500 }

    const x = makeSaveConta({
      atualizadoEm: 2000,
      revisao: 5,
      origem: 'web',
      jogo: {
        visitas: 4,
        lenaAmiga: true,
        level: 'A2',
        relogio: 77_000,
        ultimaSessao: 2000,
        lex: { 'das Boot': { heard: 2, understood: 1, said: 1, last: 1500, interval: 1, due: 100_000, saved: true } },
        profile: { de: prof },
        interesses: ['musica', 'culinaria'],
        hero: makeHero({
          money: 3100,
          city: 'freiburg',
          job: 'padeiro',
          level: 2,
          xp: 35,
          skills: ['pedir-pao'],
          collection: ['medalha-barco'],
          items: { brezel: 2 },
          itemProvenance: {
            brezel: [{ city: 'freiburg', npc: 'hug', story: 'Padaria da praça', note: 'Quentinho' }],
          },
          elo: {
            pontos: { de: 5 },
            dia: '2026-12-08',
            pares: ['de:padaria:escuta'],
            historico: { 'de:padaria': { dia: '2026-12-08', vezes: 1 } },
            palavras: ['de:brezel'],
            frases: { 'frase:de:danke': { dia: '2026-12-08', vezes: 1 } },
          },
        }),
        progresso: {
          freiburg: {
            flags: ['devolvido', 'amiga', 'padaria', 'item:Brezel'],
            boat: 'devolvido',
            evidence: [
              makeEvidence({ challengeId: 'ch-1', t: 1100, assists: ['glosa'] }),
              makeEvidence({ challengeId: 'ch-2', t: 1400 }),
            ],
            savedByChallenge: { 'ch-1': ['de:brezel'] },
            choiceReasons: { 'ch-1': 'interesse' },
            challengeAssists: { 'ch-1': ['glosa'] },
          },
        },
        world: {
          freiburg: {
            flags: ['devolvido', 'pista:rio'],
            completedStorylets: ['st-1'],
            attemptedNodes: ['A2:no1'],
            npcMemory: {
              lena: { affinity: 3, tags: ['amiga'], priceDelta: -20, clues: ['pista:rio'], completed: ['st-1'], interactions: 2 },
            },
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'e1', city: 'freiburg', kind: 'pista', title: 'Pista 1', detail: 'Detalhes', t: 1000 },
            { id: 'e2', city: 'freiburg', kind: 'fato', title: 'Fato 2', detail: 'Mais detalhes', t: 1500, resolved: true },
          ],
        },
        interiors: {
          freiburg: {
            active: { id: 'padaria', player: { x: 1, z: 1 }, returnAt: { x: 2, z: 2 }, returnHeading: 0.4 },
            visited: ['padaria'],
            inspected: ['padaria:vitrine'],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: false, pt: true },
        carimbosVistos: { freiburg: 3 },
        estiloAndar: 1,
        conversaContinua: true,
      },
    })

    const copiaAntes = structuredClone(x)
    const m1 = mesclarSaves(x, x, { agora: 2000 })
    const m2 = mesclarSaves(m1, x, { agora: 2000 })

    expect(x).toEqual(copiaAntes) // não muta entrada
    expect(m1.jogo).toEqual(x.jogo)
    expect(m1.preferencias).toEqual(x.preferencias)
    expect(m2.jogo).toEqual(x.jogo)
    expect(m2.preferencias).toEqual(x.preferencias)
    expect(m1.revisao).toBe(6)
    expect(m2.revisao).toBe(7)
    expect(assinaturaSaveConta(m1)).toBe(assinaturaSaveConta(x))
    expect(assinaturaSaveConta(m2)).toBe(assinaturaSaveConta(x))
  })

  it('é comutativa nas coleções de união e no resultado completo quando os carimbos diferem', () => {
    const a = makeSaveConta({
      atualizadoEm: 1000,
      revisao: 2,
      jogo: {
        visitas: 2,
        lenaAmiga: true,
        level: 'A1',
        relogio: 10_000,
        ultimaSessao: 1000,
        interesses: ['zeta', 'alfa'],
        lex: { Brot: { heard: 3, understood: 1, said: 0, last: 1000, interval: 1, due: 5000 } },
        hero: makeHero({
          money: 2000,
          city: 'freiburg',
          job: 'viajante',
          level: 2,
          xp: 30,
          skills: ['s-b', 's-a'],
          collection: ['c-2', 'c-1'],
          friends: { lena: 2, hug: 1 },
          items: { brezel: 2, 'item-a': 1 },
          itemProvenance: {
            brezel: [{ city: 'freiburg', npc: 'hug', story: 'Padaria A' }],
          },
          elo: {
            pontos: { de: 4, fr: 1 },
            dia: '2026-12-08',
            pares: ['de:b:escuta', 'de:a:leitura'],
            historico: { 'de:cena1': { dia: '2026-12-06', vezes: 2, ultimo: '2026-12-07' } },
            palavras: ['de:boot', 'de:apfel'],
          },
        }),
        progresso: {
          freiburg: {
            flags: ['devolvido', 'amiga', 'z-flag', 'a-flag'],
            boat: 'devolvido',
            evidence: [makeEvidence({ challengeId: 'ch-b', t: 1200 }), makeEvidence({ challengeId: 'ch-a', t: 900 })],
            savedByChallenge: { 'ch-a': ['de:b', 'de:a'] },
            choiceReasons: { 'ch-a': 'interesse' },
            challengeAssists: { 'ch-a': ['seta', 'glosa'] },
          },
        },
        world: {
          freiburg: {
            flags: ['pista:2'],
            completedStorylets: ['st-2', 'st-1'],
            attemptedNodes: ['n2', 'n1'],
            npcMemory: {
              lena: { affinity: 2, tags: ['t2', 't1'], priceDelta: -10, clues: ['c2'], completed: ['st-2'], interactions: 3 },
            },
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'd2', city: 'freiburg', kind: 'pista', title: '2', detail: 'Dois', t: 1000 },
          ],
        },
        interiors: {
          freiburg: {
            visited: ['padaria'],
            inspected: ['padaria:forno'],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: false, pt: true },
        carimbosVistos: { freiburg: 2, kyoto: 1 },
        estiloAndar: 1,
        conversaContinua: false,
      },
    })

    const b = makeSaveConta({
      atualizadoEm: 2000,
      revisao: 2,
      jogo: {
        visitas: 5,
        lenaAmiga: false,
        level: 'A2',
        relogio: 20_000,
        ultimaSessao: 2000,
        interesses: ['beta', 'alfa'],
        lex: { Brot: { heard: 1, understood: 4, said: 2, last: 2000, interval: 2, due: 8000 } },
        hero: makeHero({
          money: 4100,
          city: 'kyoto',
          job: 'padeiro',
          level: 3,
          xp: 15,
          skills: ['s-c', 's-a'],
          collection: ['c-3', 'c-1'],
          friends: { lena: 4, haruto: 2 },
          items: { brezel: 1, 'item-b': 2 },
          itemProvenance: {
            brezel: [{ city: 'freiburg', npc: 'hug', story: 'Padaria B' }],
          },
          elo: {
            pontos: { de: 2, ja: 3 },
            dia: '2026-12-08',
            pares: ['de:c:fala', 'de:a:leitura'],
            historico: { 'de:cena1': { dia: '2026-12-08', vezes: 1 } },
            palavras: ['de:boot', 'ja:だんご'],
          },
        }),
        progresso: {
          freiburg: {
            flags: ['padaria', 'm-flag'],
            boat: 'antes',
            evidence: [makeEvidence({ challengeId: 'ch-c', t: 1000 }), makeEvidence({ challengeId: 'ch-a', t: 900 })],
            savedByChallenge: { 'ch-a': ['de:c', 'de:a'] },
            choiceReasons: { 'ch-a': 'habilidade' },
            challengeAssists: { 'ch-a': ['repetir', 'glosa'] },
          },
        },
        world: {
          freiburg: {
            flags: ['pista:1'],
            completedStorylets: ['st-3', 'st-1'],
            attemptedNodes: ['n3', 'n1'],
            npcMemory: {
              lena: { affinity: 5, tags: ['t3', 't1'], priceDelta: -30, clues: ['c1'], completed: ['st-3'], interactions: 2 },
            },
          },
        },
        diary: {
          v: DIARY_SCHEMA,
          entries: [
            { id: 'd1', city: 'kyoto', kind: 'fato', title: '1', detail: 'Um', t: 1000 },
          ],
        },
        interiors: {
          freiburg: {
            visited: ['livraria'],
            inspected: ['livraria:mapa'],
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: true, pt: false },
        carimbosVistos: { freiburg: 4, strasbourg: 2 },
        estiloAndar: 2,
        conversaContinua: true,
      },
    })

    const ab = mesclarSaves(a, b, { agora: 3000 })
    const ba = mesclarSaves(b, a, { agora: 3000 })

    expect(ab.jogo).toEqual(ba.jogo)
    expect(ab.preferencias).toEqual(ba.preferencias)
    expect(assinaturaSaveConta(ab)).toBe(assinaturaSaveConta(ba))
  })
})

describe('save-sinc: entradas malformadas, nulas, parciais e retrocompatibilidade v1/v2/v3', () => {
  it('normalizarPreferencias tolera nulos, tipos inválidos, formato localStorage e bloqueia prototype pollution', () => {
    expect(normalizarPreferencias(null)).toEqual({ carimbosVistos: {} })
    expect(normalizarPreferencias(undefined)).toEqual({ carimbosVistos: {} })
    expect(normalizarPreferencias('não é json')).toEqual({ carimbosVistos: {} })
    expect(normalizarPreferencias([])).toEqual({ carimbosVistos: {} })

    // Campos malformados espelhando os casos negativos de dados-locais.test.ts
    const mal = JSON.parse(
      '{"camadas":{"orig":"true","rom":false,"pt":true},"carimbosVistos":{"freiburg":-1,"kyoto":3,"__proto__":99,"constructor":5,"bad":1.5},"estiloAndar":"1e99","conversaContinua":"2"}',
    )
    expect(normalizarPreferencias(mal)).toEqual({
      carimbosVistos: { kyoto: 3 },
    })

    // Aceita valores válidos em formato de string do localStorage e normaliza chaves de cidade
    expect(normalizarPreferencias({
      camadas: JSON.stringify({ orig: true, rom: false, pt: true }),
      carimbosVistos: JSON.stringify({ Freiburg: 2, freiburg: 5, Kyoto: 0 }),
      estiloAndar: '2',
      conversaContinua: '1',
    })).toEqual({
      camadas: { orig: true, rom: false, pt: true },
      carimbosVistos: { freiburg: 5, kyoto: 0 },
      estiloAndar: 2,
      conversaContinua: true,
    })

    expect(normalizarPreferencias({ conversaContinua: '0', estiloAndar: 0 })).toEqual({
      carimbosVistos: {},
      estiloAndar: 0,
      conversaContinua: false,
    })
  })

  it('normalizarSaveConta tolera lixo, Infinity, arrays em campos de mapa e prototype pollution', () => {
    for (const lixo of [null, undefined, '', '{incompleto', 42, true, []]) {
      const n = normalizarSaveConta(lixo, 1234)
      expect(n.v).toBe(SAVE_CONTA_VERSAO)
      expect(n.atualizadoEm).toBe(1234)
      expect(n.revisao).toBe(0)
      expect(n.jogo.v).toBe(SAVE_VERSION)
      expect('vocab' in n.jogo).toBe(false)
      expect(n.preferencias).toEqual({ carimbosVistos: {} })
    }

    const hostil = JSON.parse(
      '{"v":1,"atualizadoEm":-50,"revisao":null,"jogo":{"v":3,"visitas":null,"hero":[],"lex":[],"world":{"freiburg":"lixo"},"progresso":{"__proto__":{"flags":["x"]}},"profile":{"__proto__":{"escuta":{"demonstrado":9}}}}}',
    )
    const normHostil = normalizarSaveConta(hostil, 5000)
    expect(normHostil.atualizadoEm).toBe(5000)
    expect(normHostil.revisao).toBe(0)
    expect(normHostil.jogo.hero).toBeUndefined()
    expect(normHostil.jogo.lex).toEqual({})
    expect(normHostil.jogo.world).toBeUndefined()
    expect(Object.keys(normHostil.jogo.progresso)).toEqual([])
    expect(Object.keys(normHostil.jogo.profile)).toEqual([])

    const comInfinity = normalizarSaveConta({
      v: 1,
      atualizadoEm: Infinity,
      revisao: Infinity,
      jogo: {
        v: 3,
        visitas: Infinity,
        relogio: Infinity,
        ultimaSessao: -10,
        profile: { de: { escuta: { demonstrado: Infinity, exposicao: -3, ultimo: Infinity } } },
        hero: { money: Infinity, xp: Infinity, level: -1, stats: { escuta: Infinity } },
      },
    }, 900)
    expect(comInfinity.atualizadoEm).toBe(900)
    expect(comInfinity.revisao).toBe(0)
    expect(comInfinity.jogo.visitas).toBe(0)
    expect(comInfinity.jogo.relogio).toBeUndefined()
    expect(comInfinity.jogo.ultimaSessao).toBeUndefined()
    expect(comInfinity.jogo.profile.de.escuta).toEqual({ demonstrado: 0, exposicao: 0, ultimo: 0 })
    expect(Number.isFinite(comInfinity.jogo.hero!.money)).toBe(true)
    expect(comInfinity.jogo.hero!.xp).toBe(0)
    expect(comInfinity.jogo.hero!.level).toBe(1)
  })

  it('é retrocompatível com saves legados v1, v2 e v3 (diretos ou dentro do envelope)', () => {
    // Save v1 (sem campo v, com lenaAmiga, hero.items.brezel, lex e pedagogia.byLang)
    const v1 = {
      visitas: 3,
      lenaAmiga: true,
      lex: { 'das Boot': { heard: 4, understood: 2, said: 1, last: 800 } },
      hero: { level: 2, xp: 10, money: 2400, items: { brezel: 1, schiffle: 1 }, city: 'freiburg' },
      pedagogia: {
        byLang: { de: { skills: { leitura: { demonstrado: 3, exposicao: 1, ultimo: 700 } } } },
        activePriorities: ['Musica'],
      },
    }
    const n1 = normalizarSaveConta(v1, 1000)
    expect(n1.v).toBe(SAVE_CONTA_VERSAO)
    expect(n1.jogo.v).toBe(SAVE_VERSION)
    expect('vocab' in n1.jogo).toBe(false)
    expect(n1.jogo.lenaAmiga).toBe(true)
    expect(n1.jogo.progresso.freiburg.boat).toBe('devolvido')
    expect(n1.jogo.progresso.freiburg.flags).toContain('padaria')
    expect(n1.jogo.progresso.freiburg.flags).toContain('rennen:concluido')
    // Regra pedagógica de v1: demonstrado legado vira só exposição
    expect(n1.jogo.profile.de.leitura.demonstrado).toBe(0)
    expect(n1.jogo.profile.de.leitura.exposicao).toBe(3)
    expect(n1.jogo.interesses).toEqual(['musica'])
    expect(n1.jogo.lex['das Boot']?.heard).toBe(4)

    // Save v2 (v: 2, sem progresso, com croissant em Strasbourg e vocab que deve ser descartado)
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'fr', termo: 'le croissant', pt: 'croissant', contexto: 'Roux', fonte: 'dialogo', now: 900 })
    const v2 = {
      v: 2,
      visitas: 2,
      lenaAmiga: false,
      hero: { city: 'strasbourg', money: 2800, items: { croissant: 1 } },
      vocab,
    }
    const n2 = normalizarSaveConta(v2, 1500)
    expect(n2.jogo.v).toBe(SAVE_VERSION)
    expect('vocab' in n2.jogo).toBe(false)
    expect(n2.jogo.progresso.strasbourg.flags).toContain('roux')

    // Save v3 (com evidência antiga conversa:* em fala/escrita-curta -> reatribuída para escrita)
    const profV3 = emptyLangProfile()
    profV3.fala = { demonstrado: 1, exposicao: 1, ultimo: 1200 }
    const v3 = makeSavedState({
      visitas: 6,
      profile: { de: profV3 },
      vocab,
      ultimaSessao: 1800,
      progresso: {
        freiburg: {
          flags: ['padaria'],
          boat: 'antes',
          evidence: [
            makeEvidence({
              challengeId: 'conversa:hug:1',
              lang: 'de',
              skill: 'fala',
              modalidade: 'escrita-curta',
              producaoPropria: true,
              t: 1200,
            }),
          ],
          savedByChallenge: {},
          choiceReasons: {},
        },
      },
    })
    const n3 = normalizarSaveConta(v3)
    expect(n3.atualizadoEm).toBe(1800)
    expect('vocab' in n3.jogo).toBe(false)
    expect(n3.jogo.progresso.freiburg.evidence[0].skill).toBe('escrita')
    expect(n3.jogo.profile.de.fala.demonstrado).toBe(0)
    expect(n3.jogo.profile.de.escrita.demonstrado).toBe(1)

    // Mesclar save legado v2 sobre v3 preserva ambos
    const merged = mesclarSaves(n3, v2 as unknown as SaveContaParcial, { agora: 2000 })
    expect(merged.jogo.progresso.freiburg.flags).toContain('padaria')
    expect(merged.jogo.progresso.strasbourg.flags).toContain('roux')
    expect(merged.jogo.visitas).toBe(6)
    expect('vocab' in merged.jogo).toBe(false)
  })
})

describe('save-sinc: assinaturaSaveConta', () => {
  it('é estável entre formatos, independe de metadados/ordem/vocab e detecta qualquer mudança real', () => {
    const saveA = makeSaveConta({
      atualizadoEm: 1000,
      revisao: 1,
      origem: 'mac',
      jogo: {
        visitas: 2,
        level: 'A2',
        interesses: ['musica', 'arte'],
        hero: makeHero({ money: 3000, city: 'freiburg', skills: ['b', 'a'], collection: ['m2', 'm1'] }),
        progresso: {
          freiburg: {
            flags: ['padaria', 'item:Brezel'],
            boat: 'antes',
            evidence: [],
            savedByChallenge: {},
            choiceReasons: {},
          },
        },
      },
      preferencias: {
        camadas: { orig: true, rom: false, pt: true },
        carimbosVistos: { kyoto: 1, freiburg: 2 },
        estiloAndar: 1,
        conversaContinua: false,
      },
    })

    // Mesmo conteúdo com metadados diferentes e ordem invertida de arrays/chaves
    const saveB = makeSaveConta({
      atualizadoEm: 99_999,
      revisao: 42,
      origem: 'iphone',
      jogo: {
        visitas: 2,
        level: 'A2',
        interesses: ['arte', 'musica'],
        hero: makeHero({ city: 'freiburg', money: 3000, skills: ['a', 'b'], collection: ['m1', 'm2'] }),
        progresso: {
          freiburg: {
            flags: ['item:Brezel', 'padaria'],
            boat: 'antes',
            evidence: [],
            savedByChallenge: {},
            choiceReasons: {},
          },
        },
      },
      preferencias: {
        camadas: { pt: true, orig: true, rom: false },
        carimbosVistos: { freiburg: 2, kyoto: 1 },
        estiloAndar: 1,
        conversaContinua: false,
      },
    })

    const sigA = assinaturaSaveConta(saveA)
    const sigB = assinaturaSaveConta(saveB)
    const sigSemEnvelope = assinaturaSaveConta(saveA.jogo, saveA.preferencias)

    expect(sigA).toBe(sigB)
    expect(sigA).toBe(sigSemEnvelope)

    // Mudar apenas vocab não altera a assinatura
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'de', termo: 'der Hund', pt: 'cachorro', contexto: 'rua', fonte: 'dialogo', now: 100 })
    const comVocab = aplicarSaveSemVocab(makeSavedState({ vocab }), saveA.jogo)
    expect(assinaturaSaveConta(comVocab, saveA.preferencias)).toBe(sigA)

    // Mudar qualquer campo real no jogo ou nas preferências muda a assinatura
    const mudancas: Array<[string, SaveConta]> = [
      ['money', makeSaveConta({ ...saveA, jogo: { ...saveA.jogo, hero: makeHero({ ...saveA.jogo.hero, money: 2999 }) } })],
      ['level', makeSaveConta({ ...saveA, jogo: { ...saveA.jogo, level: 'B1' } })],
      ['visitas', makeSaveConta({ ...saveA, jogo: { ...saveA.jogo, visitas: 3 } })],
      ['relogio', makeSaveConta({ ...saveA, jogo: { ...saveA.jogo, relogio: 12_345 } })],
      ['camadas', makeSaveConta({ ...saveA, preferencias: { ...saveA.preferencias, camadas: { orig: true, rom: true, pt: true } } })],
      ['carimbosVistos', makeSaveConta({ ...saveA, preferencias: { ...saveA.preferencias, carimbosVistos: { freiburg: 3, kyoto: 1 } } })],
      ['estiloAndar', makeSaveConta({ ...saveA, preferencias: { ...saveA.preferencias, estiloAndar: 2 } })],
      ['conversaContinua', makeSaveConta({ ...saveA, preferencias: { ...saveA.preferencias, conversaContinua: true } })],
    ]
    for (const [campo, alterado] of mudancas) {
      expect(assinaturaSaveConta(alterado), `deveria mudar ao alterar ${campo}`).not.toBe(sigA)
    }
  })
})
