// Testes do motor de casamento aproximado por idioma (issue #793).
// Cobre: normalização (answerKey), stopwords isoladas nos 6 idiomas, pares mínimos sem producoes exata,
// prefixo seguro, ordem de tokens, vírgula em CJK/árabe, desempate seguro e honestidade pedagógica.
import { describe, expect, it } from 'vitest'
import { answerKey, matchChoice, matchExactChoice, mesmaProducaoAr, resolverIdioma, tokensBrutos, tokensConteudo } from './casamento.ts'
import { newGame, sayFree } from './game.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { dublin } from '../content/dublin.ts'
import { dublinMapa } from '../content/dublin-mapa.ts'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { xian } from '../content/xian.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { LEVELS, type Choice } from './types.ts'

describe('answerKey: normalização exata por escrita', () => {
  it('elimina vírgulas (，、), pontuação e espaços em escrita sem espaço (ja/zh)', () => {
    expect(answerKey('师傅去鼓楼', 'zh')).toBe(answerKey('师傅，去鼓楼。', 'zh'))
    expect(answerKey('师傅去鼓楼')).toBe(answerKey('师傅，去鼓楼。'))
    expect(answerKey('お寺はどこですか', 'ja')).toBe(answerKey('お寺は、どこですか？', 'ja'))
    expect(answerKey('おちゃください', 'ja')).toBe(answerKey('おちゃ、ください', 'ja'))
    expect(answerKey('さかなにしますおねがいします', 'ja')).toBe(answerKey('さかなにします、おねがいします。', 'ja'))
    // Preserva o prolongamento vocálico ー em katakana.
    expect(answerKey('コーヒー、ください', 'ja')).toBe('コーヒーください')
  })

  it('mantém separação por espaço no latim, dobra ligaduras œ→oe e æ→ae e unifica apóstrofo', () => {
    expect(answerKey('Ma sœur !', 'fr')).toBe(answerKey('ma soeur', 'fr'))
    expect(answerKey('Cœur et æther', 'fr')).toBe('coeur et aether')
    expect(answerKey('J’aime ce film.', 'fr')).toBe("j'aime ce film")
    expect(answerKey('J\'aime ce film', 'fr')).toBe(answerKey('J’aime ce film.', 'fr'))
    expect(answerKey('Rot, bitte', 'de')).not.toBe(answerKey('Rotbitte', 'de'))
  })

  it('normaliza árabe com grafiaAr preservando limites de palavras', () => {
    expect(answerKey('أَنَا آسِف!', 'arz')).toBe('انا اسف')
    expect(answerKey('قَهْوَة، لو سمحت', 'arz')).toBe('قهوه لو سمحت')
    expect(answerKey('إلـى البيت؟')).toBe('الي البيت')
  })
})

describe('stopwords isoladas nos 6 idiomas (de, fr, en, ja, zh, arz)', () => {
  it('francês não herda stopwords alemãs: mal e du permanecem no conteúdo', () => {
    expect(tokensConteudo('J’ai mal à la tête.', 'fr')).toContain('mal')
    expect(tokensConteudo('Je viens du Brésil.', 'fr')).toContain('du')
    expect(tokensBrutos('Je viens à Fribourg.', 'fr')).toContain('a')
    expect(tokensBrutos('Un kilo de pommes.', 'fr')).toContain('de')
    expect(tokensBrutos('Un kilo des pommes.', 'fr')).toContain('des')
  })

  it('inglês não herda stopwords alemãs (die/mal) e expande contrações negativas', () => {
    expect(tokensConteudo('Never say die', 'en')).toContain('die')
    expect(tokensConteudo('I can’t come today', 'en')).toEqual(expect.arrayContaining(['can', 'not', 'come', 'today']))
    expect(tokensConteudo("It isn't in the lake", 'en')).toEqual(expect.arrayContaining(['not', 'in', 'lake']))
    expect(tokensConteudo('I dont know', 'en')).toEqual(expect.arrayContaining(['do', 'not', 'know']))
  })

  it('japonês preserva 了 e 的 e trata cortesia (おねがいします/ください) sem contaminar し', () => {
    expect(tokensConteudo('了', 'ja')).toEqual(['了'])
    expect(tokensConteudo('的', 'ja')).toEqual(['的'])
    expect(matchChoice('了', [{ de: '了', pt: 'kanji', ok: true }], 'ja')?.pt).toBe('kanji')
    expect(matchChoice('的', [{ de: '的', pt: 'kanji', ok: true }], 'ja')?.pt).toBe('kanji')
    // おねがいします vira um único token canônico e não vaza 'し' para 魚をします.
    expect(tokensBrutos('魚にします、おねがいします', 'ja')).not.toContain('し')
    expect(tokensConteudo('おねがいします', 'ja')).toEqual([])
    expect(tokensConteudo('ください', 'ja')).toEqual([])
  })

  it('mandarim limpa partículas no conteúdo mas preserva-as em tokensBrutos e descola pronome+verbo', () => {
    expect(tokensConteudo('的了吗呢吧啊。', 'zh')).toEqual([])
    expect(tokensBrutos('何姐怎么了？', 'zh')).toContain('了')
    expect(tokensBrutos('我喜欢周末打鼓吗？', 'zh')).toContain('吗')
    expect(tokensBrutos('师傅，我在鼓楼，谢谢。', 'zh')).toContain('在')
  })

  it('árabe remove vocativos e لو سمحت respeitando vírgula em يا عم، شاي', () => {
    expect(tokensConteudo('يا عم، شاي لو سمحت', 'arz')).toEqual(['شاي'])
    expect(tokensConteudo('يا عم، شاي', 'arz')).toEqual(['شاي'])
    expect(tokensConteudo('يا دكتور طارق، فيه دوا هنا؟', 'arz')).toEqual(['فيه', 'دوا', 'هنا'])
    expect(tokensConteudo('يا لو سمحت', 'arz')).toEqual([])
    expect(mesmaProducaoAr('بتاع سيد', 'بتاع سيد لو سمحت')).toBe(true)
    expect(mesmaProducaoAr('شاي', 'يا عم، شاي لو سمحت')).toBe(true)
  })

  it('entradas só de cortesia ou partículas devolvem null nos 6 idiomas', () => {
    const csDe: Choice[] = [{ de: 'Ich möchte eine Brezel, bitte.', pt: 'Quero um brezel.', ok: true }]
    const csFr: Choice[] = [{ de: 'Un kilo de pommes, s’il vous plaît.', pt: 'Um quilo de maçãs.', ok: true }]
    const csEn: Choice[] = [{ de: 'One cup of tea, please. Thanks!', pt: 'Um chá, por favor.', ok: true }]
    const csJa: Choice[] = [{ de: '魚にします。', pt: 'Vou de peixe.', ok: true }, { de: '魚をします。', pt: 'Errada', ok: false }]
    const csZh: Choice[] = [{ de: '我想吃羊肉泡馍。', pt: 'Quero paomo.', ok: true }]
    const csAr: Choice[] = [{ de: 'شاي، لو سمحت.', pt: 'Chá.', ok: true }]

    expect(matchChoice('bitte', csDe, 'de')).toBeNull()
    expect(matchChoice('ja, danke bitte', csDe, 'de')).toBeNull()
    expect(matchChoice('s’il vous plaît', csFr, 'fr')).toBeNull()
    expect(matchChoice('oui, merci', csFr, 'fr')).toBeNull()
    expect(matchChoice('please', csEn, 'en')).toBeNull()
    expect(matchChoice('yes, thanks please', csEn, 'en')).toBeNull()
    expect(matchChoice('おねがいします', csJa, 'ja')).toBeNull()
    expect(matchChoice('ください', csJa, 'ja')).toBeNull()
    expect(matchChoice('はをがに', csJa, 'ja')).toBeNull()
    expect(matchChoice('的了吗呢吧啊。', csZh, 'zh')).toBeNull()
    expect(matchChoice('请', csZh, 'zh')).toBeNull()
    expect(matchChoice('يا لو سمحت', csAr, 'arz')).toBeNull()
    expect(matchChoice('لو سمحت', csAr, 'arz')).toBeNull()
  })

  it('autodetecção sem lang mantém árabe, CJK e fallback latino "de"', () => {
    expect(resolverIdioma('انا من البرازيل')).toBe('arz')
    expect(resolverIdioma('お寺はどこ')).toBe('ja')
    expect(resolverIdioma('das rote')).toBe('de')
    expect(resolverIdioma('J’ai mal à la tête', 'fr')).toBe('fr')
    expect(resolverIdioma('It is not in the lake', 'en')).toBe('en')
    expect(resolverIdioma('师傅去鼓楼', 'zh-CN')).toBe('zh')
  })
})

describe('pares mínimos sem depender de producoes exata (6 idiomas)', () => {
  it('japonês: 魚にします × 魚をします (inclusive com おねがいします e hiragana em producoes)', () => {
    const semProd: Choice[] = [
      { de: '魚をします。', pt: 'Errada (を)', ok: false },
      { de: '魚にします。', pt: 'Certa (に)', ok: true },
    ]
    expect(matchChoice('魚にします、おねがいします', semProd, 'ja')).toBe(semProd[1])
    expect(matchChoice('魚にします', semProd, 'ja')).toBe(semProd[1])
    expect(matchChoice('魚をします、おねがいします', semProd, 'ja')).toBe(semProd[0])
    expect(matchChoice('魚をします', semProd, 'ja')).toBe(semProd[0])
    // Só o substantivo sem partícula (に/を): devolve null, nunca choices[0].
    expect(matchChoice('魚', semProd, 'ja')).toBeNull()

    // Variante natural em hiragana com cortesia casando com producoes sem a cortesia listada.
    const comProd: Choice[] = [
      { de: '魚をします。', pt: 'Errada', ok: false },
      { de: '魚にします。', pt: 'Certa', ok: true, producoes: ['さかなにします'] },
    ]
    expect(matchChoice('さかなにします、おねがいします', comProd, 'ja')).toBe(comProd[1])
    expect(matchChoice('さかなにします、お願いします', comProd, 'ja')).toBe(comProd[1])
  })

  it('japonês: おさらをください × おさらがください', () => {
    const cs: Choice[] = [
      { de: 'おさらがください。', pt: 'Errada (が)', ok: false },
      { de: 'おさらをください。', pt: 'Certa (を)', ok: true },
    ]
    expect(matchChoice('おさらをください', cs, 'ja')).toBe(cs[1])
    expect(matchChoice('おさらがください', cs, 'ja')).toBe(cs[0])
    // Sem が nem を e sem producoes: empate conflitante devolve null, nunca choices[0].
    expect(matchChoice('おさら、ください', cs, 'ja')).toBeNull()
  })

  it('francês: J’ai mal à la tête × J’ai mal à ma tête', () => {
    const cs: Choice[] = [
      { de: 'J’ai mal à ma tête.', pt: 'Errada (ma)', ok: false },
      { de: 'J’ai mal à la tête.', pt: 'Certa (la)', ok: true },
    ]
    expect(matchChoice('J’ai mal à la tête', cs, 'fr')).toBe(cs[1])
    expect(matchChoice('Oui, j’ai mal à la tête', cs, 'fr')).toBe(cs[1])
    expect(matchChoice('J’ai mal à ma tête', cs, 'fr')).toBe(cs[0])
    expect(matchChoice('Oui, j’ai mal à ma tête', cs, 'fr')).toBe(cs[0])
    expect(matchChoice('mal tête', cs, 'fr')).toBeNull()
  })

  it('francês: Un kilo de pommes × Un kilo des pommes', () => {
    const cs: Choice[] = [
      { de: 'Un kilo des pommes.', pt: 'Errada (des)', ok: false },
      { de: 'Un kilo de pommes.', pt: 'Certa (de)', ok: true },
    ]
    expect(matchChoice('Un kilo de pommes', cs, 'fr')).toBe(cs[1])
    expect(matchChoice('Un kilo de pommes, s’il vous plaît', cs, 'fr')).toBe(cs[1])
    expect(matchChoice('Un kilo des pommes', cs, 'fr')).toBe(cs[0])
    expect(matchChoice('Un kilo des pommes, s’il vous plaît', cs, 'fr')).toBe(cs[0])
  })

  it('francês: Je viens de Fribourg / du Brésil × Je viens à Fribourg / au Brésil', () => {
    const fribourg: Choice[] = [
      { de: 'Je viens à Fribourg.', pt: 'Errada (à)', ok: false },
      { de: 'Je viens de Fribourg.', pt: 'Certa (de)', ok: true, producoes: ['Je viens du Brésil.'] },
    ]
    expect(matchChoice('Je viens de Fribourg', fribourg, 'fr')).toBe(fribourg[1])
    expect(matchChoice('Oui, je viens de Fribourg', fribourg, 'fr')).toBe(fribourg[1])
    expect(matchChoice('Je viens du Brésil', fribourg, 'fr')).toBe(fribourg[1])
    expect(matchChoice('Oui, je viens du Brésil, merci', fribourg, 'fr')).toBe(fribourg[1])
    expect(matchChoice('Je viens à Fribourg', fribourg, 'fr')).toBe(fribourg[0])
    // Sem preposição ('de' nem 'à'): não cai nem no acerto nem no erro.
    expect(matchChoice('Je viens Fribourg', fribourg, 'fr')).toBeNull()

    const bresil: Choice[] = [
      { de: 'Je viens au Brésil.', pt: 'Errada (au)', ok: false },
      { de: 'Je viens du Brésil.', pt: 'Certa (du)', ok: true },
    ]
    expect(matchChoice('Je viens du Brésil', bresil, 'fr')).toBe(bresil[1])
    expect(matchChoice('Je viens au Brésil', bresil, 'fr')).toBe(bresil[0])
  })

  it('francês: Oui, j’aime ce film × J’aime de ce film (nos dois sentidos, sem e com producoes)', () => {
    const cs: Choice[] = [
      { de: 'J’aime de ce film.', pt: 'Errada (de)', ok: false },
      { de: 'J’aime ce film.', pt: 'Certa', ok: true },
    ]
    expect(matchChoice('Oui, j’aime ce film', cs, 'fr')).toBe(cs[1])
    expect(matchChoice('Oui, j’aime de ce film', cs, 'fr')).toBe(cs[0])
    expect(matchChoice('J’aime de ce film', cs, 'fr')).toBe(cs[0])
    expect(matchChoice('J’aime du film', cs, 'fr')).toBeNull()

    // Mesmo quando a certa tem producoes curta e a errada só tem frase longa de B1:
    const csB1: Choice[] = [
      { de: 'J’aime de ce film, surtout pour sa musique.', pt: 'Errada B1', ok: false },
      { de: 'J’aime ce film, surtout pour sa musique.', pt: 'Certa B1', ok: true, producoes: ['J’aime ce film.'] },
    ]
    expect(matchChoice('Oui, j’aime ce film', csB1, 'fr')).toBe(csB1[1])
    expect(matchChoice('Oui, j’aime bien ce film', csB1, 'fr')).toBe(csB1[1])
    expect(matchChoice('Oui, j’aime de ce film', csB1, 'fr')).toBe(csB1[0])

    // Tag question ", non ?" não vira negação e cortesia composta "merci beaucoup" não quebra producoes:
    const fournee: Choice[] = [
      { de: 'Après le pain, s’il vous plaît : quand le four est moins chaud, non ?', pt: 'Errada', ok: false },
      { de: 'Avant le pain, s’il vous plaît : quand le four est très chaud.', pt: 'Certa', ok: true },
    ]
    expect(matchChoice('Après le pain, quand le four est moins chaud.', fournee, 'fr')).toBe(fournee[0])
    expect(matchChoice('Avant le pain, quand le four est très chaud.', fournee, 'fr')).toBe(fournee[1])

    const cortesiaFr: Choice[] = [
      { de: 'Aïe ! J’ai mal à ma tête. Le médicament, merci.', pt: 'Errada', ok: false },
      { de: 'J’ai mal à la tête. Le médicament, merci.', pt: 'Certa', ok: true, producoes: ['Je prends le médicament.'] },
    ]
    expect(matchChoice('Oui, je prends le médicament, merci beaucoup', cortesiaFr, 'fr')).toBe(cortesiaFr[1])
  })

  it('mandarim: 何姐怎么了 × 何姐怎么 e 我喜欢周末打鼓 × 我喜欢周末打鼓吗', () => {
    const hejie: Choice[] = [
      { de: '何姐怎么？', pt: 'Errada (sem 了)', ok: false },
      { de: '何姐怎么了？', pt: 'Certa (com 了)', ok: true },
    ]
    expect(matchChoice('何姐怎么了', hejie, 'zh')).toBe(hejie[1])
    expect(matchChoice('何姐怎么了？手机坏了吗？', hejie, 'zh')).toBe(hejie[1])
    expect(matchChoice('何姐怎么', hejie, 'zh')).toBe(hejie[0])

    const dagu: Choice[] = [
      { de: '我喜欢周末打鼓吗？', pt: 'Errada (pergunta 吗)', ok: false },
      { de: '我喜欢周末打鼓。', pt: 'Certa (afirmação)', ok: true },
    ]
    expect(matchChoice('我喜欢周末打鼓', dagu, 'zh')).toBe(dagu[1])
    expect(matchChoice('我喜欢周末打鼓吗', dagu, 'zh')).toBe(dagu[0])
  })

  it('mandarim: ordem de tokens distingue 师傅，去鼓楼 × 鼓楼，去师傅 (com e sem vírgula)', () => {
    const cs: Choice[] = [
      { de: '鼓楼，去师傅。', pt: 'Errada (invertida)', ok: false },
      { de: '师傅，去鼓楼。', pt: 'Certa', ok: true },
    ]
    expect(matchChoice('师傅，去鼓楼', cs, 'zh')).toBe(cs[1])
    expect(matchChoice('师傅去鼓楼', cs, 'zh')).toBe(cs[1])
    expect(matchChoice('师傅去鼓楼，谢谢', cs, 'zh')).toBe(cs[1])
    expect(matchChoice('鼓楼，去师傅', cs, 'zh')).toBe(cs[0])
    expect(matchChoice('鼓楼去师傅，谢谢', cs, 'zh')).toBe(cs[0])
  })

  it('árabe: بتاع سيد لو سمحت × ده بتاعي! e não colisão de sufixo (بحب × بحبه)', () => {
    const semProd: Choice[] = [
      { de: 'ده بتاعي!', pt: 'Errada (meu)', ok: false },
      { de: 'ده كتاب بتاع عم سيد.', pt: 'Certa (do Sayyid)', ok: true },
    ]
    expect(matchChoice('بتاع سيد لو سمحت', semProd, 'arz')).toBe(semProd[1])
    expect(matchChoice('ده بتاعي!', semProd, 'arz')).toBe(semProd[0])

    const sufixo: Choice[] = [
      { de: 'بحبه أوي.', pt: 'Amo-o muito', ok: false },
      { de: 'بحب الشاي.', pt: 'Amo chá', ok: true },
    ]
    expect(matchChoice('بحب', sufixo, 'arz')).toBe(sufixo[1])
    expect(matchChoice('بحبه', sufixo, 'arz')).toBe(sufixo[0])

    // Posse de mesmo dono em gênero oposto (بتاعي ↔ بتاعتي) e alif medial MSA↔egípcio (بكم ↔ بكام):
    const polar: Choice[] = [
      { de: 'آه، بتاعي.', pt: 'Sim, é minha.', ok: false },
      { de: 'لأ، مش بتاعي. بتاعة مين؟', pt: 'Não, não é minha.', ok: true, producoes: ['مش بتاعي'] },
    ]
    expect(matchChoice('ايوه بتاعي', polar, 'arz')).toBe(polar[0])
    expect(matchChoice('مش بتاعتي', polar, 'arz')).toBe(polar[1])

    const alifMedial: Choice[] = [
      { de: 'بكام السبيل؟', pt: 'Quanto custa o sabil?', ok: false },
      { de: 'السبيل فين؟', pt: 'Onde fica o sabil?', ok: true },
    ]
    expect(matchChoice('بكم السبيل', alifMedial, 'arz')).toBe(alifMedial[0])
    expect(matchChoice('السبيل فين', alifMedial, 'arz')).toBe(alifMedial[1])
  })

  it('inglês (Dublin): contraste de negação, preposições e possessivos', () => {
    const neg: Choice[] = [
      { de: 'It is in the lake.', pt: 'Está no lago.', ok: false },
      { de: 'It is not in the lake.', pt: 'Não está no lago.', ok: true },
    ]
    expect(matchChoice("It isn't in the lake", neg, 'en')).toBe(neg[1])
    expect(matchChoice('It isnt in the lake', neg, 'en')).toBe(neg[1])
    expect(matchChoice('It is in the lake', neg, 'en')).toBe(neg[0])

    const modal: Choice[] = [
      { de: 'I can come today.', pt: 'Posso vir hoje.', ok: false },
      { de: 'I can’t come today.', pt: 'Não posso vir hoje.', ok: true },
    ]
    expect(matchChoice("I can't come today", modal, 'en')).toBe(modal[1])
    expect(matchChoice('I cannot come today', modal, 'en')).toBe(modal[1])
    expect(matchChoice('I can come today', modal, 'en')).toBe(modal[0])

    const prep: Choice[] = [
      { de: 'The train to Galway.', pt: 'O trem para Galway.', ok: false },
      { de: 'The train from Galway.', pt: 'O trem de Galway.', ok: true },
    ]
    expect(matchChoice('The train from Galway, please', prep, 'en')).toBe(prep[1])
    expect(matchChoice('The train to Galway, please', prep, 'en')).toBe(prep[0])
    expect(matchChoice('The train Galway', prep, 'en')).toBeNull()

    const poss: Choice[] = [
      { de: 'Is it your bag?', pt: 'É sua mala?', ok: false },
      { de: 'Is it my bag?', pt: 'É minha mala?', ok: true },
    ]
    expect(matchChoice('Is it my bag', poss, 'en')).toBe(poss[1])
    expect(matchChoice('Is it your bag', poss, 'en')).toBe(poss[0])
    expect(matchChoice('bag', poss, 'en')).toBeNull()
  })

  it('alemão e prefixo seguro: tokens de 1–3 letras não geram falso acerto; exato vence prefixo', () => {
    const falso: Choice[] = [
      { de: 'Demain, je pars.', pt: 'Amanhã eu parto.', ok: true },
      { de: 'Je suis malade.', pt: 'Estou doente.', ok: true },
    ]
    expect(matchChoice('de', falso, 'fr')).toBeNull()
    expect(matchChoice('ma', falso, 'fr')).toBeNull()
    expect(matchChoice('mal', falso, 'fr')).toBeNull()
    expect(matchChoice('la', [{ de: 'Langsam, bitte.', pt: 'Devagar.', ok: true }], 'de')).toBeNull()

    const exatoVsPref: Choice[] = [
      { de: 'Ich kaufe Brezeln.', pt: 'Plural', ok: false },
      { de: 'Ich kaufe eine Brezel.', pt: 'Singular', ok: true },
    ]
    expect(matchChoice('Bitte, ich kaufe eine Brezel', exatoVsPref, 'de')).toBe(exatoVsPref[1])
    expect(matchChoice('Bitte, ich kaufe Brezeln', exatoVsPref, 'de')).toBe(exatoVsPref[0])

    const negDe: Choice[] = [
      { de: 'Ich habe Zeit.', pt: 'Tenho tempo.', ok: false },
      { de: 'Ich habe keine Zeit.', pt: 'Não tenho tempo.', ok: true },
    ]
    expect(matchChoice('Ich habe keine Zeit', negDe, 'de')).toBe(negDe[1])
    expect(matchChoice('Ich habe Zeit', negDe, 'de')).toBe(negDe[0])
  })
})

describe('desempate seguro', () => {
  it('empate conflitante (ok: false × ok: true) sem pista discriminante devolve null, nunca choices[0]', () => {
    const csDe: Choice[] = [
      { de: 'Ich möchte ein Brot.', pt: 'Errada', ok: false },
      { de: 'Ich möchte eine Brezel, bitte.', pt: 'Certa', ok: true },
    ]
    expect(matchChoice('Ich möchte', csDe, 'de')).toBeNull()

    const csFr: Choice[] = [
      { de: 'Après le pain, s’il vous plaît !', pt: 'Errada', ok: false },
      { de: 'Avant le pain, s’il vous plaît !', pt: 'Certa', ok: true },
    ]
    expect(matchChoice('le pain', csFr, 'fr')).toBeNull()
  })

  it('empate entre intenções distintas (info vs ação) devolve null', () => {
    const cs: Choice[] = [
      { de: 'Das Boot kaufen?', pt: 'Pergunta', ok: true, info: true },
      { de: 'Das Boot holen.', pt: 'Ação', ok: true },
    ]
    expect(matchChoice('das Boot', cs, 'de')).toBeNull()
  })

  it('empate entre duas escolhas ok: true equivalentes mantém a primeira válida (hasan_minen)', () => {
    const cs = cairo.dialog.A1.hasan_minen.choices
    const primeiraOk = cs.find(c => c.ok)!
    expect(matchChoice('انا من البرازيل', cs)).toBe(primeiraOk)

    // Mesmo sem producoes, duas escolhas ok: true empatadas no topo devolvem a primeira.
    const semProd: Choice[] = [
      { de: 'أنا مصري.', pt: 'Errada', ok: false },
      { de: 'أنا من البرازيل. أنا برازيلي.', pt: 'Masc', ok: true },
      { de: 'أنا من البرازيل. أنا برازيلية.', pt: 'Fem', ok: true },
    ]
    expect(matchChoice('انا من البرازيل', semProd, 'arz')).toBe(semProd[1])
  })
})

describe('honestidade pedagógica em sayFree / escolher()', () => {
  function jogoNo(lang: string, choices: Choice[]) {
    const g = newGame(freiburg, freiburgMapa, 'A1', {}, rpg)
    g.city = {
      ...g.city,
      lang,
      dialog: {
        ...g.city.dialog,
        A1: {
          teste: {
            lines: [{ who: 'lena', de: 'Prompt', pt: 'Prompt' }],
            choices,
          },
        },
      },
    }
    g.state.phase = 'dialogo'
    g.state.node = 'teste'
    g.state.shown = [{ who: 'lena', de: 'Prompt', pt: 'Prompt' }]
    return g
  }

  it('resposta casada só por matchChoice (fuzzy) nunca ganha producaoPropria: true', () => {
    const cs: Choice[] = [
      { de: 'J’aime de ce film.', pt: 'Errada', ok: false },
      { de: 'J’aime ce film.', pt: 'Certa', ok: true, producoes: ['J’adore ce film !'] },
    ]
    const g = jogoNo('fr', cs)
    const r = sayFree(g, 'Oui, j’aime ce film', 'escrita')
    expect(r).toBe(cs[1])
    const ev = g.state.evidence.at(-1)!
    expect(ev.ok).toBe(true)
    expect(ev.producaoPropria).toBe(false)
    expect(ev.assists).toContain('escolha-guiada')
  })

  it('variante autoral em producoes (inclusive sem vírgula em CJK e ligadura oe em fr) ganha producaoPropria: true', () => {
    const csJa: Choice[] = [
      { de: 'おちゃをください。', pt: 'Chá, por favor.', ok: true, producoes: ['おちゃ、ください。'] },
    ]
    const gJa = jogoNo('ja', csJa)
    expect(sayFree(gJa, 'おちゃください', 'escrita')).toBe(csJa[0])
    expect(gJa.state.evidence.at(-1)!.producaoPropria).toBe(true)

    const csZh: Choice[] = [
      { de: '师傅，我要去鼓楼，谢谢。', pt: 'À Torre do Tambor.', ok: true, producoes: ['师傅，去鼓楼。'] },
    ]
    const gZh = jogoNo('zh', csZh)
    expect(sayFree(gZh, '师傅去鼓楼', 'escrita')).toBe(csZh[0])
    expect(gZh.state.evidence.at(-1)!.producaoPropria).toBe(true)

    const csFr: Choice[] = [
      { de: 'C’est ma famille.', pt: 'É minha família.', ok: true, producoes: ['C’est ma sœur.'] },
    ]
    const gFr = jogoNo('fr', csFr)
    expect(sayFree(gFr, "C'est ma soeur", 'escrita')).toBe(csFr[0])
    expect(gFr.state.evidence.at(-1)!.producaoPropria).toBe(true)
  })

  it('copiar choice.de visível (mesmo tirando vírgula em CJK) nunca ganha producaoPropria: true', () => {
    const csJa: Choice[] = [
      { de: 'おちゃ、ください。', pt: 'Chá, por favor.', ok: true, producoes: ['おちゃ、ください。', 'おちゃをください。'] },
    ]
    const g = jogoNo('ja', csJa)
    expect(sayFree(g, 'おちゃください', 'escrita')).toBe(csJa[0])
    expect(g.state.evidence.at(-1)!.producaoPropria).toBe(false)
  })

  it('sayFree não ignora o desempate nem deixa producao sobrepor uma opção visível errada', () => {
    const errada = { de: 'J’aime de ce film.', pt: 'Erro', ok: false }
    const certa = { de: 'J’aime ce film.', pt: 'Certa', ok: true, producoes: [errada.de] }
    expect(sayFree(jogoNo('fr', [certa, errada]), errada.de)).toBe(errada)
    const ambiguas = [{ ...certa, de: errada.de }, errada]
    const g = jogoNo('fr', ambiguas)
    expect(sayFree(g, errada.de)).toBeNull()
    expect(g.state.evidence.at(-1)?.producaoPropria).toBe(false)
  })

  it('produção declarada já exibida no nodeText não prova autoria, inclusive em CJK', () => {
    const cs = [{ de: 'お茶をください。', pt: 'Chá', ok: true, producoes: ['おちゃ、ください。'] }]
    const g = jogoNo('ja', cs)
    g.state.nodeText = ['おちゃ、ください。']
    expect(sayFree(g, 'おちゃください')).toBe(cs[0])
    expect(g.state.evidence.at(-1)?.producaoPropria).toBe(false)
  })

  it('sem reconhecimento, nem lixo nem cópia de fala do NPC prova produção', () => {
    const g = jogoNo('en', [{ de: 'A cup of tea.', pt: 'Chá', ok: true }])
    g.state.nodeText = ['Random prompt']
    expect(sayFree(g, 'Random prompt')).toBeNull()
    expect(g.state.evidence.at(-1)?.producaoPropria).toBe(false)
  })

})


// Sondas independentes em conteúdo instalado, sem modificar as cenas.
const CIDADES = [
  [freiburg, freiburgMapa, 'hug_oi', 'bitte', 'danke bitte'],
  [strasbourg, strasbourgMapa, 'marguerite_chevet', 'merci', 's’il vous plaît'],
  [dublin, dublinMapa, 'niamh_moore', 'please', 'thanks please'],
  [kyoto, kyotoMapa, 'daiki_menu', 'おねがいします', 'ありがとう'],
  [xian, xianMapa, 'sujing_jiaren', '谢谢', '谢谢'],
  [cairo, cairoMapa, 'hoda_kushari', 'لو سمحت', 'يا هدى، لو سمحت'],
] as const

describe('issue #829: cenas reais nos seis idiomas e três níveis', () => {
  for (const [cidade, mapa, id, cortesia, ruido] of CIDADES) for (const nivel of LEVELS) {
    it(`${cidade.id} ${nivel} ${id}: cópia, pontuação, cortesia e lixo`, () => {
      const cs = cidade.dialog[nivel][id].choices.filter(c => !c.if && !c.skill)
      expect(cs.some(c => c.ok)).toBe(true)
      expect(cs.some(c => !c.ok)).toBe(true)
      for (const c of cs) {
        const texto = answerKey(c.de, cidade.lang)
        expect(matchChoice(c.de, cs, cidade.lang), c.de).toBe(c)
        expect(matchChoice(texto, cs, cidade.lang), texto).toBe(c)
        if (tokensConteudo(c.de, cidade.lang).length) {
          expect(matchChoice(`${c.de} ${cortesia}`, cs, cidade.lang), c.de).toBe(c)
        }
      }
      for (const lixo of ['', '?!،。、，', "’''", 'zzqxv 89273', ruido]) {
        expect(matchChoice(lixo, cs, cidade.lang), lixo).toBeNull()
      }
    })

    it(`${cidade.id} ${nivel}: evidência real distingue cópia e produção declarada`, () => {
      const no = cidade.dialog[nivel][id]
      const abrir = () => {
        const g = newGame(cidade, mapa, nivel, {}, rpg)
        g.state.phase = 'dialogo'
        g.state.node = id
        g.state.hero.money = 10000
        g.state.nodeText = no.lines.map(l => l.de)
        return g
      }
      // Um caminho válido, sem pré-condições de flags/skills.
      const cs = no.choices.filter(c => !c.if && !c.skill)
      const certa = cs.find(c => c.ok && !c.info && c.producoes?.length)!
      expect(certa).toBeDefined()
      const copia = abrir()
      expect(sayFree(copia, answerKey(certa.de, cidade.lang))).toBe(certa)
      expect(copia.state.evidence.at(-1)?.producaoPropria).toBe(false)
      const key = (t: string) => answerKey(t, cidade.lang)
      const p = certa.producoes!.find(p =>
        ![...no.lines.map(l => l.de), ...cs.map(c => c.de)].some(t => key(t).includes(key(p))))
      expect(p, 'variante autoral disponível').toBeDefined()
      const autoral = abrir()
      expect(sayFree(autoral, key(p!), 'fala')).toBe(certa)
      expect(autoral.state.evidence.at(-1)?.producaoPropria).toBe(true)
      expect(autoral.state.evidence.at(-1)?.skill).toBe('fala')
    })

  }

  it.each([
    [freiburg, 'hug_oi', 'Ich möchte gerne eine Brezel, bitte', 'Ein Boot, danke bitte', 'A1'],
    [strasbourg, 'marguerite_chevet', 'Oui, j’aime ce film car il est drole, merci', 'Oui, j’aime de ce film, merci', 'B1'],
    [dublin, 'niamh_moore', 'A loaf of soda bread, thanks', 'Ten loaves, thanks', 'B1'],
    [kyoto, 'daiki_menu', 'さかなにします、おねがいします', '魚をします、ありがとう', 'A1'],
    [xian, 'liushifu_zhonglou', '师傅去鼓楼谢谢', '师傅我在鼓楼谢谢', 'A2'],
    [cairo, 'hoda_kushari', 'عَايِز كُشَري يا هدى', 'عايز شاي لو سمحت يا هدى', 'B1'],
  ] as const)('variante natural e erro com cortesia: %#', (cidade, id, certa, errada, nivel) => {
    const cs = cidade.dialog[nivel][id].choices
    expect(matchChoice(certa, cs, cidade.lang)?.ok, certa).toBe(true)
    expect(matchChoice(errada, cs, cidade.lang)?.ok, errada).toBe(false)
  })

  // Todas as opções substantivas, sem condições de estado nem duplicatas de
  // apresentação. O restante exige uma configuração de flags específica.
  for (const [cidade, , , cortesia] of CIDADES) {
    it(`${cidade.id}: varredura de cenas sem condicionais (A1/A2/B1)`, () => {
      let sondas = 0
      for (const nivel of LEVELS) for (const [id, no] of Object.entries(cidade.dialog[nivel])) {
        const cs = no.choices
        if (cs.some(c => c.if || c.skill) || !cs.some(c => c.ok) || !cs.some(c => !c.ok)) continue
        if (new Set(cs.map(c => answerKey(c.de, cidade.lang))).size !== cs.length) continue
        for (const c of cs) {
          const msg = `${nivel} ${id}: ${c.de}`
          expect(matchChoice(answerKey(c.de, cidade.lang), cs, cidade.lang), msg).toBe(c)
          sondas++
          if (!tokensConteudo(c.de, cidade.lang).length) continue
          expect(matchChoice(`${c.de} ${cortesia}`, cs, cidade.lang), msg).toBe(c)
          sondas++
        }
      }
      expect(sondas).toBeGreaterThan(0)
      console.info(`#829 ${cidade.id}: ${sondas} sondas de corpus`)
    })
  }

  it('Xi’an: a posição de 请 ainda distingue o erro mesmo com 谢谢 extra', () => {
    for (const nivel of LEVELS) {
      const cs = xian.dialog[nivel].sujing_jiaren.choices
      for (const c of cs) {
        expect(matchChoice(c.de + '，谢谢。', cs, 'zh'), c.de).toBe(c)
      }
    }
  })

  it('variante de produção exige núcleo exato, não mero prefixo; cortesia não apaga pronomes franceses', () => {
    const cs: Choice[] = [{ de: 'I want a drink.', pt: 'Bebida', ok: true, producoes: ['An apple.'] }]
    expect(matchChoice('Apples, please', cs, 'en')).toBeNull()
    expect(matchChoice('An apple, please', cs, 'en')).toBe(cs[0])
    expect(tokensBrutos('Il vous parle, s’il vous plaît', 'fr')).toEqual(['il', 'vous', 'parle', 'svp'])
  })

  it('chamadas legadas sem lang mantêm a separação e a grafia', () => {
    expect(matchChoice('Ein Boot, danke', freiburg.dialog.A1.hug_oi.choices)?.ok).toBe(false)
    expect(matchChoice('师傅去鼓楼', xian.dialog.A1.liushifu_zhonglou.choices)?.ok).toBe(true)
    expect(matchChoice('يا هدى، عايز كشري', cairo.dialog.A1.hoda_kushari.choices)?.ok).toBe(true)
  })

  it('Cairo: vocativo não atravessa pontuação e locale ar-EG usa a mesma grafia', () => {
    expect(tokensConteudo('يا، شاي', 'arz')).toEqual(['شاي'])
    expect(tokensConteudo('يا عم، شاي', 'arz')).toEqual(['شاي'])
    expect(answerKey('أَنَا آسِف!', 'ar-EG')).toBe(answerKey('انا اسف', 'arz'))
  })

  it('matchExactChoice: respeita forma exata/produção com desempate seguro sem cair no fuzzy (ponte PT)', () => {
    const cs: Choice[] = [
      { de: 'Un croissant, s’il vous plaît.', pt: 'Um croissant', ok: true, producoes: ['un croissant', 'cafe'] },
      { de: 'Un brezel.', pt: 'Um brezel', ok: false, producoes: ['cafe'] },
    ]
    // Fuzzy não entra em matchExactChoice (usado quando a entrada parece português)
    expect(matchExactChoice('quero Brezel', cs, 'fr')).toBeNull()
    // Produção exata sem conflito casa normalmente
    expect(matchExactChoice('un croissant', cs, 'fr')).toBe(cs[0])
    // Empate conflitante em produção devolve null (desempate seguro)
    expect(matchExactChoice('cafe', cs, 'fr')).toBeNull()
  })

  it('cobertura parcial contaminada por termo de escolha de ok oposto devolve null (Cairo Hoda e latim)', () => {
    for (const nivel of LEVELS) {
      const cs = cairo.dialog[nivel].hoda_kushari_hisab.choices
      expect(matchChoice('مابحبش الشاي', cs, 'arz'), nivel).toBeNull()
    }
    const csFr: Choice[] = [
      { de: 'Je prends un croissant chaud.', pt: 'Croissant', ok: true },
      { de: 'Je veux une grande tarte au brezel.', pt: 'Brezel', ok: false },
    ]
    expect(matchChoice('Je prends un brezel', csFr, 'fr')).toBeNull()
  })
})
