import { describe, expect, it } from 'vitest'
import { palavras } from './lexico.ts'
import { matchChoice, newGame, sayFree } from './game.ts'
import { grafiaAr, normalizar } from './conversa/escrita.ts'
import { segmentar } from './segmentar.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import type { Choice } from './types.ts'

describe('japonês e mandarim sem espaço entre palavras', () => {
  it('a régua conta palavras em japonês pelo Intl.Segmenter', () => {
    const p = palavras('ここは、わたしのこうぼうです。', 'ja')
    expect(p.length).toBeGreaterThanOrEqual(4)
    expect(p).toContain('わたし')
  })

  it('segmentar suporta locale zh e conta palavras em mandarim', () => {
    const p = segmentar('你叫什么名字？我是巴西人。', 'zh')
    expect(p).toContain('什么')
    expect(p).toContain('名字')
    expect(p).toContain('巴西')
    expect(palavras('早上好！谢谢你。', 'zh')).toContain('谢谢')
  })

  it('mandarim: frase de Xi\'an segmentada com cache por locale, sem quebrar o japonês', () => {
    const zh = segmentar('我想吃羊肉泡馍。', 'zh')
    expect(zh).toContain('羊肉')
    expect(zh).toContain('吃')
    expect(zh.join('')).toBe('我想吃羊肉泡馍')
    expect(palavras('我想吃羊肉泡馍。', 'zh')).toEqual(zh)
    // sem segundo argumento continua japonês (compatível com as chamadas antigas)
    expect(segmentar('ここは、わたしのこうぼうです。')).toEqual(segmentar('ここは、わたしのこうぼうです。', 'ja'))
    expect(segmentar('你好', 'zh-CN')).toEqual(segmentar('你好', 'zh'))
  })

  it('matchChoice em zh limpa ，、。！？ e partículas; em ja 了/的 não somem', () => {
    const choices: Choice[] = [
      { de: '我想吃羊肉泡馍。', pt: 'Quero comer paomo.', ok: true },
      { de: '鼓楼在哪儿？', pt: 'Onde fica a Torre do Tambor?', ok: true, info: true },
    ]
    expect(matchChoice('我想吃羊肉泡馍了！', choices, 'zh')?.pt).toBe('Quero comer paomo.')
    expect(matchChoice('鼓楼，在哪儿呢？', choices, 'zh')?.pt).toBe('Onde fica a Torre do Tambor?')
    expect(matchChoice('的了吗呢吧啊。', choices, 'zh')).toBeNull()
    expect(matchChoice('了', [{ de: '了', pt: 'kanji', ok: true }], 'ja')?.pt).toBe('kanji')
  })

  it('texto latino continua contado como antes', () => {
    expect(palavras('Bonjour ! Un croissant ?')).toEqual(['bonjour', 'un', 'croissant'])
  })

  it('resposta livre em japonês casa com a opção certa', () => {
    const choices: Choice[] = [
      { de: 'すごいですね！', pt: 'Que incrível!', ok: true },
      { de: 'お寺は、どこですか？', pt: 'Onde fica o templo?', ok: true, info: true },
    ]
    expect(matchChoice('お寺はどこ', choices)?.pt).toBe('Onde fica o templo?')
    expect(matchChoice('すごい', choices)?.pt).toBe('Que incrível!')
  })

  it('resposta livre em mandarim ignora partículas básicas e casa com a opção certa', () => {
    const choices: Choice[] = [
      { de: '我要一个肉夹馍。', pt: 'Eu quero um ròujiāmó.', ok: true },
      { de: '可以扫码吗？', pt: 'Posso pagar por QR code?', ok: true, info: true },
      { de: '对不起！', pt: 'Desculpe!', ok: false },
    ]
    expect(matchChoice('我要肉夹馍吧', choices, 'zh')?.pt).toBe('Eu quero um ròujiāmó.')
    expect(matchChoice('可以扫码', choices, 'zh')?.pt).toBe('Posso pagar por QR code?')
    expect(matchChoice('对不起啊', choices, 'zh')?.pt).toBe('Desculpe!')
  })
})

describe('árabe com espaços', () => {
  it('conta palavras com harakat e pontuação árabe', () => {
    expect(palavras('أَهْلًا، إزيك؟')).toEqual(['أَهْلًا', 'إزيك'])
    expect(palavras('اهلا ازيك')).toEqual(['اهلا', 'ازيك'])
  })
  it('casa escrita com ou sem harakat, hamza, tatweel, maqṣūra e tāʾ marbūṭa', () => {
    const choices: Choice[] = [
      { de: 'أنا مصرية', pt: 'Sou egípcia', ok: true },
      { de: 'إلى البيت', pt: 'Para casa', ok: true },
      { de: 'آه', pt: 'Sim', ok: true },
    ]
    expect(matchChoice('أَنَا مِصْرِيَّة', choices)).toBe(choices[0])
    expect(matchChoice('انا مصريه', choices)).toBe(choices[0])
    expect(matchChoice('إلـى البيت؟', choices)).toBe(choices[1])
    expect(matchChoice('الي البيت', choices)).toBe(choices[1])
    expect(matchChoice('اه', choices)).toBe(choices[2])
    expect(matchChoice('شكرا', choices)).toBeNull()
  })
})

describe('árabe: normalização do motor (game.ts, conversa/escrita.ts)', () => {
  it('grafiaAr iguala harakat, taṭwīl, alif/hamza/madda, ؤ/ئ, ى e ة sem juntar palavras', () => {
    expect(grafiaAr('أَهْلًا يا بـــاشا')).toBe('اهلا يا باشا')
    expect(grafiaAr('إزَّيَّك')).toBe(grafiaAr('ازيك'))
    expect(grafiaAr('آسِف')).toBe('اسف')
    expect(grafiaAr('مسؤول')).toBe('مسوول')
    expect(grafiaAr('شاطئ')).toBe(grafiaAr('شاطي'))
    expect(grafiaAr('على')).toBe('علي')
    expect(grafiaAr('قهوة')).toBe('قهوه')
  })
  it('normalizar (conversa livre) tira também espaço e pontuação árabe; outros idiomas intactos', () => {
    expect(normalizar('arz', 'أَهْلًا، إزَّيَّك؟')).toBe('اهلاازيك')
    expect(normalizar('ar', 'مَرْحَبًا!')).toBe('مرحبا')
    expect(normalizar('de', 'Guten Tag!')).toBe(' guten tag ') // latino compara por palavra inteira (main, normalizarLatino)
  })
  it('matchChoice ignora يا e لو سمحت (vocativo e "por favor")', () => {
    const choices: Choice[] = [
      { de: 'شاي', pt: 'Chá', ok: true },
      { de: 'قهوة', pt: 'Café', ok: true },
    ]
    expect(matchChoice('يا عم، شاي لو سمحت', choices)).toBe(choices[0])
    expect(matchChoice('قَهْوَة لو سمحت', choices)).toBe(choices[1])
    expect(matchChoice('يا لو سمحت', choices)).toBeNull()
  })
  it('(#500) o nome do vocativo (يا سلمى) não pesa: "é meu" com o nome segue no "é meu", não no "não é meu"', () => {
    const choices: Choice[] = [
      { de: 'آه، بتاعي.', pt: 'Sim, é minha.', ok: false },
      { de: 'لأ، مش بتاعي. بتاعة مين؟', pt: 'Não, não é minha. De quem é?', ok: true },
    ]
    expect(matchChoice('ايوه بتاعي يا سلمى', choices)).toBe(choices[0])
    expect(matchChoice('مش بتاعي يا سلمى', choices)).toBe(choices[1])
    expect(matchChoice('يا عم، شاي', [{ de: 'شاي', pt: 'Chá', ok: true }])?.de).toBe('شاي')
  })
  it('sayFree aceita a produção árabe declarada sem harakat nem hamza', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', {}, rpg)
    const said: Choice = { de: 'آسِف، مش فاهم', pt: 'Desculpe, não entendi', ok: true, producoes: ['أنا آسِف'] }
    g.city = { ...g.city, lang: 'arz', dialog: { ...g.city.dialog, A1: { teste: { lines: [{ who: 'lena', de: 'أهلا', pt: 'Olá' }], choices: [said, { de: 'شكرا', pt: 'Obrigado', ok: true }] } } } }
    g.state.phase = 'dialogo'
    g.state.node = 'teste'
    expect(sayFree(g, 'انا اسف')).toBe(said)
  })
})
