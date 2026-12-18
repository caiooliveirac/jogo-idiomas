import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import freiburgMundo from '../content/data/freiburg-mundo.json' with { type: 'json' }
import { avaliarCloze, criarClozeDeVocab, criarClozeManual } from './cloze.ts'
import { applyEvidence, emptyLangProfile, sanitizeCityProgress, scoreEvidence } from './pedagogia.ts'
import { validateModuleBoundary } from './validar-fronteiras.ts'
import { DAY_MS, emptyVocabStore, review, saveWord, type VocabEntry } from './vocab.ts'

const T0 = 1_700_000_000_000

function entrada(parcial: {
  lang?: string
  termo: string
  pt?: string
  contexto?: string
  fala?: string
  desafioId?: string
}): VocabEntry {
  const store = emptyVocabStore()
  return saveWord(store, {
    lang: parcial.lang ?? 'de',
    termo: parcial.termo,
    pt: parcial.pt ?? '',
    contexto: parcial.contexto ?? 'sem frase',
    fonte: 'dialogo',
    now: T0,
    ...(parcial.fala
      ? {
          audio: {
            clipId: 'cloze-teste',
            file: 'cloze-teste.mp3',
            scene: 'A1',
            line: { who: 'hug', de: parcial.fala, pt: parcial.pt ?? '' },
          },
        }
      : {}),
  })
}

describe('cloze a partir de VocabEntry', () => {
  it('modo palavra esconde termo e artigo adjacente, com pista sem entregar a palavra', () => {
    const entry = entrada({
      termo: 'die Brezel',
      pt: 'o pretzel',
      fala: 'Ich möchte eine Brezel, bitte.',
      contexto: 'A1 hug_oi',
    })
    const ex = criarClozeDeVocab(entry, { modo: 'palavra' })
    expect(ex).not.toBeNull()
    expect(ex!.skill).toBe('vocabulario')
    expect(ex!.modo).toBe('palavra')
    expect(ex!.frase).toBe('Ich möchte ___, bitte.')
    expect(ex!.fraseCompleta).toBe('Ich möchte eine Brezel, bitte.')
    expect(ex!.alvo).toBe('eine Brezel')
    expect(ex!.aceitas).toEqual(['eine Brezel'])
    expect(ex!.nucleo).toBe('Brezel')
    expect(ex!.pista).toBe('6 letras, começa com B')
    expect(ex!.pista?.toLowerCase()).not.toContain('brezel')
    expect(ex!.termo).toBe('die Brezel')
  })

  it('modo artigo esconde só o artigo da frase real e mede gramática', () => {
    const entry = entrada({
      termo: 'der Waldhonig',
      fala: 'Lukas verkauft den Waldhonig am Kornhaus.',
    })
    const ex = criarClozeDeVocab(entry, { modo: 'artigo', desafioId: 'freiburg-lukas-comercio' })
    expect(ex).not.toBeNull()
    expect(ex!.skill).toBe('gramatica')
    expect(ex!.modo).toBe('artigo')
    expect(ex!.frase).toBe('Lukas verkauft ___ Waldhonig am Kornhaus.')
    expect(ex!.alvo).toBe('den')
    expect(ex!.nucleo).toBe('Waldhonig')
    expect(ex!.pista).toBe('só o artigo')
    expect(ex!.desafioId).toBe('freiburg-lukas-comercio')
    expect(ex!.frase).not.toContain('den')
  })

  it('usa o artigo da frase, não o do verbete, e não inventa contexto', () => {
    const entry = entrada({
      termo: 'die Brezel',
      contexto: 'padaria',
      fala: 'Hallo! Ich bin Frau Hug. Eine Brezel?',
    })
    // A fala não tem sobra lexical ao redor de "Eine Brezel", e o encontro não contém o termo.
    expect(criarClozeDeVocab(entry, { modo: 'palavra' })).toBeNull()
    expect(criarClozeDeVocab(entry, { modo: 'artigo' })).toBeNull()

    const comFrase = entrada({
      termo: 'die Brezel',
      contexto: 'Ich möchte eine Brezel, bitte.',
    })
    const palavra = criarClozeDeVocab(comFrase)!
    expect(palavra.alvo).toBe('eine Brezel')
    expect(palavra.aceitas).not.toContain('die Brezel')
    const artigo = criarClozeDeVocab(comFrase, { modo: 'artigo' })!
    expect(artigo.alvo).toBe('eine')
    expect(artigo.frase).toBe('Ich möchte ___ Brezel, bitte.')
  })

  it('prefere a fala gravada e cai no primeiro encontro com ocorrência limpa', () => {
    const entry = entrada({
      termo: 'das Boot',
      fala: 'Onde está o barco?',
      contexto: 'Nein, das ist das Boot von Jonas!',
    })
    const ex = criarClozeDeVocab(entry)!
    expect(ex.fraseCompleta).toBe('Nein, das ist das Boot von Jonas!')
    expect(ex.alvo).toBe('das Boot')

    const semFala = entrada({
      termo: 'die Tüte',
      contexto: 'Was kostet die Tüte heute?',
    })
    expect(criarClozeDeVocab(semFala)!.frase).toBe('Was kostet ___ heute?')
  })

  it('recusa ocorrência suja: composto, forma flexionada, ß/ss e frase que é só o termo', () => {
    expect(criarClozeDeVocab(entrada({
      termo: 'der Honig',
      contexto: 'Der Waldhonig ist teuer heute.',
    }))).toBeNull()
    expect(criarClozeDeVocab(entrada({
      termo: 'schön',
      contexto: 'Das ist schon gut heute.',
    }))).toBeNull()
    expect(criarClozeDeVocab(entrada({
      termo: 'schön',
      contexto: 'Das Wetter ist schöner heute.',
    }))).toBeNull()
    expect(criarClozeDeVocab(entrada({
      termo: 'die Straße',
      contexto: 'Die Strasse ist lang heute.',
    }))).toBeNull()
    expect(criarClozeDeVocab(entrada({
      termo: 'die Brezel',
      contexto: 'Eine Brezel?',
    }))).toBeNull()
  })

  it('não trata adjetivo no meio como artigo adjacente; inglês não vira exercício de artigo', () => {
    const adj = entrada({
      termo: 'die Brezel',
      contexto: 'Ich nehme die gute Brezel heute.',
    })
    expect(criarClozeDeVocab(adj, { modo: 'artigo' })).toBeNull()
    const palavra = criarClozeDeVocab(adj)!
    expect(palavra.alvo).toBe('Brezel')
    expect(palavra.frase).toBe('Ich nehme die gute ___ heute.')

    const en = entrada({
      lang: 'en',
      termo: 'the apple',
      contexto: 'I want the apple now.',
    })
    expect(criarClozeDeVocab(en, { modo: 'artigo' })).toBeNull()
    expect(criarClozeDeVocab(en)!.alvo).toBe('the apple')
    expect(criarClozeDeVocab(en)!.frase).toBe('I want ___ now.')
  })

  it('gera artigo em francês, espanhol e italiano, inclusive elisão', () => {
    const fr = criarClozeDeVocab(entrada({
      lang: 'fr',
      termo: "le croissant",
      contexto: "Je voudrais le croissant, s'il vous plaît.",
    }), { modo: 'artigo' })!
    expect(fr.skill).toBe('gramatica')
    expect(fr.frase).toBe("Je voudrais ___ croissant, s'il vous plaît.")
    expect(fr.alvo).toBe('le')

    const elisao = criarClozeDeVocab(entrada({
      lang: 'fr',
      termo: "l'école",
      contexto: "C'est l'école de Marie aujourd'hui.",
    }), { modo: 'artigo' })!
    expect(elisao.frase).toBe("C'est ___école de Marie aujourd'hui.")
    expect(elisao.alvo).toBe("l'")
    expect(elisao.nucleo).toBe('école')

    const es = criarClozeDeVocab(entrada({
      lang: 'es',
      termo: 'la manzana',
      contexto: 'Quiero una manzana, por favor.',
    }), { modo: 'artigo' })!
    expect(es.alvo).toBe('una')
    expect(es.frase).toBe('Quiero ___ manzana, por favor.')

    const it = criarClozeDeVocab(entrada({
      lang: 'it',
      termo: 'il caffè',
      contexto: 'Prendo il caffè, grazie.',
    }), { modo: 'artigo' })!
    expect(it.alvo).toBe('il')
    expect(it.frase).toBe('Prendo ___ caffè, grazie.')
  })

  it('não altera o verbete ao gerar o exercício', () => {
    const entry = entrada({ termo: 'die Brezel', contexto: 'Ich möchte eine Brezel, bitte.' })
    const antes = JSON.stringify(entry)
    criarClozeDeVocab(entry)
    criarClozeDeVocab(entry, { modo: 'artigo' })
    expect(JSON.stringify(entry)).toBe(antes)
  })
})

describe('cloze manual', () => {
  it('cobre freiburg-lukas-comercio (cloze + gramática) sem inventar a frase do JSON', () => {
    const desafios = freiburgMundo.challenges as Array<{
      id: string
      modalidade: string
      skill: string
      lang: string
      vocabAlvo?: string[]
    }>
    const lukas = desafios.find(d => d.id === 'freiburg-lukas-comercio')
    expect(lukas).toMatchObject({ modalidade: 'cloze', skill: 'gramatica', lang: 'de' })
    expect(lukas!.vocabAlvo).toContain('der Waldhonig')

    const ex = criarClozeManual({
      lang: lukas!.lang,
      skill: lukas!.skill as 'gramatica',
      modo: 'estrutura',
      desafioId: lukas!.id,
      frase: 'Ich hätte gern ___ Waldhonig.',
      aceitas: ['den', 'einen'],
      traducao: 'Eu gostaria de ___ mel silvestre.',
      dica: 'Artigo no acusativo, junto de Waldhonig.',
      termo: 'der Waldhonig',
    })
    expect(ex).not.toBeNull()
    expect(ex!.skill).toBe('gramatica')
    expect(ex!.desafioId).toBe('freiburg-lukas-comercio')
    expect(ex!.nucleo).toBe('Waldhonig')
    expect(ex!.fraseCompleta).toBe('Ich hätte gern den Waldhonig.')
    expect(ex!.aceitas).toEqual(['den', 'einen'])
  })

  it('rejeita spec sem lacuna única ou sem variante aceita', () => {
    expect(criarClozeManual({ lang: 'de', frase: 'Ich hätte gern den Waldhonig.', aceitas: ['den'] })).toBeNull()
    expect(criarClozeManual({ lang: 'de', frase: '___ und ___', aceitas: ['den'] })).toBeNull()
    expect(criarClozeManual({ lang: 'de', frase: 'Ich hätte gern ____ Waldhonig.', aceitas: ['den'] })).toBeNull()
    expect(criarClozeManual({ lang: 'de', frase: 'Ich hätte gern ___ Waldhonig.', aceitas: ['  ', '___'] })).toBeNull()
    expect(criarClozeManual({ lang: '  ', frase: '___ Waldhonig.', aceitas: ['den'] })).toBeNull()
  })
})

describe('avaliar cloze: chave estrita, evidência e SRS', () => {
  const entry = entrada({
    termo: 'die Brezel',
    pt: 'o pretzel',
    contexto: 'Ich möchte eine Brezel, bitte.',
  })
  const ex = criarClozeDeVocab(entry)!

  it('aceita caixa, espaços e pontuação de borda e recusa artigo, trema e letra', () => {
    expect(avaliarCloze(ex, '  EINE   Brezel! ', { firstTry: true, t: T0 }).ok).toBe(true)
    expect(avaliarCloze(ex, 'eine Brezel', { firstTry: true, t: T0 }).normalizada).toBe('eine brezel')

    const die = avaliarCloze(ex, 'die Brezel', { firstTry: true, t: T0 })
    expect(die.ok).toBe(false)
    expect(die.reviewOutcome).toBe('errou')
    expect(die.feedback.toLowerCase()).not.toContain('eine')
    expect(die.feedback).toContain('Brezel')

    const schon = criarClozeManual({
      lang: 'de',
      modo: 'palavra',
      frase: 'Das Wetter ist ___ heute.',
      aceitas: ['schön'],
    })!
    expect(avaliarCloze(schon, 'SCHÖN', { firstTry: true, t: T0 }).ok).toBe(true)
    expect(avaliarCloze(schon, 'schon', { firstTry: true, t: T0 }).ok).toBe(false)
    expect(avaliarCloze(schon, 'schon', { firstTry: true, t: T0 }).feedback).toBe('Falta um acento/trema em uma das palavras.')

    expect(avaliarCloze(ex, 'eine Bretzel', { firstTry: true, t: T0 }).ok).toBe(false)
    expect(avaliarCloze(ex, '', { firstTry: true, t: T0 }).feedback).toBe('A lacuna ficou vazia. Escreva a forma que falta.')
  })

  it('acerto autônomo na 1ª tentativa demonstra e recupera de verdade', () => {
    const store = emptyVocabStore()
    const palavra = saveWord(store, {
      lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'Ich möchte eine Brezel, bitte.',
      fonte: 'dialogo', now: T0,
    })
    const gerado = criarClozeDeVocab(palavra)!
    const res = avaliarCloze(gerado, 'eine Brezel', { firstTry: true, assists: ['nenhuma'], t: T0, input: 'escrita' })
    expect(res.ok).toBe(true)
    expect(res.reviewOutcome).toBe('recuperou')
    expect(res.evidence).toMatchObject({
      modalidade: 'cloze',
      skill: 'vocabulario',
      ok: true,
      firstTry: true,
      producaoPropria: true,
      assists: ['nenhuma'],
      t: T0,
    })
    expect(scoreEvidence(res.evidence).demonstrado).toBe(1)
    const perfil = applyEvidence(emptyLangProfile(), res.evidence)
    expect(perfil.vocabulario.demonstrado).toBe(1)
    expect(perfil.gramatica.demonstrado).toBe(0)
    const carta = review(store, gerado.termo!, res.reviewOutcome, { lang: 'de', now: T0 })
    expect(carta?.recuperacoes).toBe(1)
    expect(carta?.intervaloDias).toBe(1)
  })

  function prepararWaldhonig() {
    const store = emptyVocabStore()
    const palavra = saveWord(store, {
      lang: 'de', termo: 'der Waldhonig', pt: 'o mel silvestre',
      contexto: 'Lukas verkauft den Waldhonig am Kornhaus.', fonte: 'desafio', now: T0,
    })
    const gerado = criarClozeDeVocab(palavra, { modo: 'artigo', desafioId: 'freiburg-lukas-comercio' })!
    return { store, gerado }
  }

  it('artigo certo na 1ª tentativa credita gramática, não vocabulário', () => {
    const { gerado } = prepararWaldhonig()
    const res = avaliarCloze(gerado, 'den', { firstTry: true, t: T0, input: 'fala' })
    expect(res.reviewOutcome).toBe('recuperou')
    expect(res.evidence.skill).toBe('gramatica')
    expect(res.evidence.challengeId).toBe('freiburg-lukas-comercio')
    expect(res.evidence.detalhe).toContain('fala')
    expect(scoreEvidence(res.evidence).demonstrado).toBe(1)
    const perfil = applyEvidence(emptyLangProfile(), res.evidence)
    expect(perfil.gramatica.demonstrado).toBe(1)
    expect(perfil.vocabulario.demonstrado).toBe(0)
    expect(avaliarCloze(gerado, 'dem', { firstTry: true, t: T0 }).ok).toBe(false)
    expect(avaliarCloze(gerado, 'die', { firstTry: true, t: T0 }).ok).toBe(false)
    expect(avaliarCloze(gerado, 'das', { firstTry: true, t: T0 }).feedback).toContain('Waldhonig')
    expect(avaliarCloze(gerado, 'das', { firstTry: true, t: T0 }).feedback.toLowerCase()).not.toContain('den')
  })

  it('artigo de Waldhonig: crédito gramatical e os três momentos do SRS (1º dia, precoce, vencido)', () => {
    const { store, gerado } = prepararWaldhonig()
    const autonomo = (t: number) =>
      avaliarCloze(gerado, 'den', { firstTry: true, assists: ['nenhuma'], t, input: 'escrita' })

    const res = autonomo(T0)
    expect(res.ok).toBe(true)
    expect(res.reviewOutcome).toBe('recuperou')
    expect(scoreEvidence(res.evidence).demonstrado).toBe(1)
    const perfil = applyEvidence(emptyLangProfile(), res.evidence)
    expect(perfil.gramatica.demonstrado).toBe(1)
    expect(perfil.vocabulario.demonstrado).toBe(0)

    // 1º momento: a primeira recuperação dá um dia.
    const carta = review(store, gerado.termo!, res.reviewOutcome, { lang: 'de', now: T0 })!
    expect(carta.recuperacoes).toBe(1)
    expect(carta.intervaloDias).toBe(1)
    expect(carta.due).toBe(T0 + DAY_MS)
    // `review` muta a entrada: o vencimento original vai capturado como valor.
    const dueOriginal = carta.due
    const intervaloOriginal = carta.intervaloDias
    const easeOriginal = carta.ease

    // 2º momento: nova tentativa autônoma, mesmo artigo, antes do vencimento.
    const tPrecoce = T0 + 6 * 3_600_000
    expect(tPrecoce).toBeLessThan(dueOriginal)
    const precoce = autonomo(tPrecoce)
    expect(precoce.reviewOutcome).toBe('recuperou')
    const aposPrecoce = review(store, gerado.termo!, precoce.reviewOutcome, { lang: 'de', now: tPrecoce })!
    expect(aposPrecoce).toBe(carta)
    expect(aposPrecoce.recuperacoes).toBe(2)
    expect(aposPrecoce.ultimo).toBe(tPrecoce)
    expect(aposPrecoce.intervaloDias).toBe(intervaloOriginal)
    expect(aposPrecoce.due).toBe(dueOriginal)
    expect(aposPrecoce.ease).toBe(easeOriginal)

    // 3º momento: recuperação depois do vencimento avança a dois dias.
    const tVencido = dueOriginal + 3_600_000
    const vencido = autonomo(tVencido)
    expect(vencido.reviewOutcome).toBe('recuperou')
    const aposVencido = review(store, gerado.termo!, vencido.reviewOutcome, { lang: 'de', now: tVencido })!
    expect(aposVencido.recuperacoes).toBe(3)
    expect(aposVencido.intervaloDias).toBe(2)
    expect(aposVencido.due).toBe(tVencido + 2 * DAY_MS)
    expect(aposVencido.due).toBeGreaterThan(dueOriginal)
  })

  it('confiança da fala vai para a Evidence como metadado, sem mudar acerto, outcome nem crédito', () => {
    const { gerado } = prepararWaldhonig()
    const base = { firstTry: true, assists: ['nenhuma' as const], t: T0 }
    const semConfianca = avaliarCloze(gerado, 'den', { ...base, input: 'fala' })
    expect('confiancaFala' in semConfianca.evidence).toBe(false)

    // Mesmo resultado pedagógico com confiança alta, baixa ou zerada (decisão 3 da auditoria segue aberta).
    for (const [bruta, salva] of [[0.83, 0.83], [0.12, 0.12], [0, 0], [1.7, 1], [-0.2, 0]] as const) {
      const res = avaliarCloze(gerado, 'den', { ...base, input: 'fala', confiancaFala: bruta })
      expect(res.evidence.confiancaFala).toBe(salva)
      expect(res.ok).toBe(true)
      expect(res.reviewOutcome).toBe(semConfianca.reviewOutcome)
      expect(scoreEvidence(res.evidence)).toEqual(scoreEvidence(semConfianca.evidence))
    }
    const errada = avaliarCloze(gerado, 'dem', { ...base, input: 'fala', confiancaFala: 0.95 })
    expect(errada.reviewOutcome).toBe('errou')
    expect(errada.evidence.confiancaFala).toBe(0.95)

    // Valor inválido some; resposta digitada não carrega confiança de reconhecedor de fala.
    for (const invalida of [Number.NaN, Number.POSITIVE_INFINITY]) {
      expect('confiancaFala' in avaliarCloze(gerado, 'den', { ...base, input: 'fala', confiancaFala: invalida }).evidence).toBe(false)
    }
    expect('confiancaFala' in avaliarCloze(gerado, 'den', { ...base, input: 'escrita', confiancaFala: 0.9 }).evidence).toBe(false)
    expect('confiancaFala' in avaliarCloze(gerado, 'den', { ...base, confiancaFala: 0.9 }).evidence).toBe(false)

    // O save guarda exatamente o que o cloze emitiu (mesma régua de saneamento).
    const falada = avaliarCloze(gerado, 'den', { ...base, input: 'fala', confiancaFala: 0.83 }).evidence
    const salvo = sanitizeCityProgress({ flags: [], boat: 'antes', savedByChallenge: {}, choiceReasons: {}, evidence: [falada] })
    expect(salvo.evidence).toEqual([falada])
  })

  it('glosa, escolha guiada ou 2ª tentativa não demonstram e não avançam o intervalo', () => {
    const store = emptyVocabStore()
    saveWord(store, {
      lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'Ich möchte eine Brezel, bitte.',
      fonte: 'dialogo', now: T0,
    })

    const glosa = avaliarCloze(ex, 'eine Brezel', { firstTry: true, assists: ['glosa'], t: T0 })
    expect(glosa.ok).toBe(true)
    expect(glosa.evidence.producaoPropria).toBe(true)
    expect(glosa.reviewOutcome).toBe('reconheceu-assistido')
    expect(scoreEvidence(glosa.evidence).demonstrado).toBe(0)
    const aposGlosa = review(store, 'die Brezel', glosa.reviewOutcome, { lang: 'de', now: T0 + 1 })
    expect(aposGlosa?.intervaloDias).toBe(0)
    expect(aposGlosa?.reconhecimentos).toBe(1)
    expect(aposGlosa?.recuperacoes).toBe(0)

    const guiada = avaliarCloze(ex, 'eine Brezel', { firstTry: true, assists: ['escolha-guiada'], t: T0 })
    expect(guiada.evidence.producaoPropria).toBe(false)
    expect(guiada.reviewOutcome).toBe('reconheceu-assistido')
    expect(scoreEvidence(guiada.evidence).demonstrado).toBe(0)

    const painel = avaliarCloze(ex, 'eine Brezel', { firstTry: true, assists: ['painel'], t: T0 })
    expect(painel.evidence.producaoPropria).toBe(false)
    expect(painel.reviewOutcome).toBe('reconheceu-assistido')

    const segunda = avaliarCloze(ex, 'eine Brezel', { firstTry: false, t: T0 })
    expect(segunda.evidence.producaoPropria).toBe(true)
    expect(segunda.reviewOutcome).toBe('reconheceu-assistido')
    expect(scoreEvidence(segunda.evidence).demonstrado).toBe(0)
  })

  it('erro gera reviewOutcome errou e zera o intervalo no SRS', () => {
    const store = emptyVocabStore()
    saveWord(store, {
      lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'Ich möchte eine Brezel, bitte.',
      fonte: 'dialogo', now: T0,
    })
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: T0 })
    const res = avaliarCloze(ex, 'der Brezel', { firstTry: true, t: T0 + 5 })
    expect(res.ok).toBe(false)
    expect(res.reviewOutcome).toBe('errou')
    expect(scoreEvidence(res.evidence)).toMatchObject({ demonstrado: 0, exposicao: 0.3 })
    const carta = review(store, ex.termo!, res.reviewOutcome, { lang: 'de', now: T0 + 5 })
    expect(carta?.erros).toBe(1)
    expect(carta?.intervaloDias).toBe(0)
    expect(carta?.due).toBe(T0 + 5)
  })

  it('lacuna gramatical do Kornhaus aceita den/einen e aponta o artigo sem entregar', () => {
    const exManual = criarClozeManual({
      lang: 'de',
      skill: 'gramatica',
      modo: 'estrutura',
      desafioId: 'freiburg-lukas-comercio',
      frase: 'Ich hätte gern ___ Waldhonig.',
      aceitas: ['den', 'einen'],
      termo: 'der Waldhonig',
    })!
    expect(avaliarCloze(exManual, 'einen', { firstTry: true, t: T0 }).reviewOutcome).toBe('recuperou')
    expect(scoreEvidence(avaliarCloze(exManual, 'Den', { firstTry: true, t: T0 }).evidence).demonstrado).toBe(1)
    const errado = avaliarCloze(exManual, 'dem', { firstTry: true, t: T0 })
    expect(errado.ok).toBe(false)
    expect(errado.feedback).toBe('Quase lá: confira o artigo antes de Waldhonig.')
    expect(errado.feedback.toLowerCase()).not.toContain('den')
    expect(errado.feedback.toLowerCase()).not.toContain('einen')

    const longo = criarClozeManual({
      lang: 'de',
      skill: 'gramatica',
      frase: 'Ich hätte gern ___.',
      aceitas: ['den Waldhonig', 'einen Waldhonig'],
    })!
    expect(avaliarCloze(longo, 'den Waldhonig', { firstTry: true, t: T0 }).ok).toBe(true)
    const semArtigo = avaliarCloze(longo, 'Waldhonig', { firstTry: true, t: T0 })
    expect(semArtigo.ok).toBe(false)
    expect(semArtigo.feedback.toLowerCase()).not.toContain('den waldhonig')
    expect(semArtigo.feedback.toLowerCase()).not.toContain('einen')
  })
})

describe('fronteira do núcleo', () => {
  it('cloze.ts é puro', () => {
    const fonte = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'cloze.ts'), 'utf8')
    expect(validateModuleBoundary('src/core/cloze.ts', fonte, 'core')).toEqual([])
  })
})
