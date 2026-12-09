// Currículo × conteúdo de Kyoto (zona da cidade, 07/12/2026). Saiu de curriculo.test.ts, onde cada
// cidade acrescentava o seu bloco no fim do mesmo arquivo e as missões em paralelo colidiam ali.
import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { validarCurriculo, licoesDe } from './curriculo.ts'
import { acharItens } from './conversa/motor.ts'
import { FICHAS_KYOTO, PERCURSO_JA } from '../content/conversa/kyoto.ts'

describe('japonês na conversa livre de Kyoto (#476)', () => {
  it('versão ja-2026.12.5; os 11 objetos das 3 fichas novas viram itens lex com fonte jogo-kyoto', () => {
    expect(CURRICULOS.ja.versao).toBe('ja-2026.12.5')
    for (const lema of ['さかな', 'ごはん', 'わさび', '朝ご飯', 'まちや', '部屋', 'つくえ', 'トイレ', '掲示板', 'そうじ', '予定']) {
      const it = itemCurriculo(`ja.lex.${lema}`)
      expect(it?.fontes[0].fonte, lema).toBe('jogo-kyoto')
      expect(it?.formas, lema).toContain(lema)
    }
    expect(validarCurriculo(CURRICULOS.ja)).toEqual([])
    // O repertório anterior é um piso: fios posteriores acrescentam itens sem substituir o acervo.
    expect(CURRICULOS.ja.itens.filter(i => i.id.startsWith('ja.lex.')).length).toBeGreaterThanOrEqual(46)
    expect(licoesDe(CURRICULOS.ja).filter(l => l.fonte.startsWith('irodori')).length).toBe(36)
    expect(itemCurriculo('ja.lex.こんにちは')?.fontes[0].fonte).toBe('irodori-a1')
    expect(itemCurriculo('ja.lex.かんな')?.fontes[0].fonte).toBe('jogo-kyoto')
    expect(itemCurriculo('ja.lex.ATM')?.fontes[0].fonte).toBe('jogo-kyoto')
  })
  it('kanji comum de 2+ caracteres tem forma kana e romanização que casam kanji, hiragana e romaji', () => {
    expect(itemCurriculo('ja.lex.朝ご飯')?.formas).toEqual(['朝ご飯', 'あさごはん', '朝ごはん'])
    expect(itemCurriculo('ja.lex.部屋')?.formas).toEqual(['部屋', 'へや'])
    expect(itemCurriculo('ja.lex.掲示板')?.formas).toEqual(['掲示板', 'けいじばん'])
    expect(itemCurriculo('ja.lex.そうじ')?.formas).toEqual(['そうじ', '掃除'])
    expect(itemCurriculo('ja.lex.そうじ')?.romanizacao).toEqual(['sōji', 'souji'])
    expect(itemCurriculo('ja.lex.予定')?.formas).toEqual(['予定', 'よてい'])
    for (const [t, id] of [['朝ご飯', 'ja.lex.朝ご飯'], ['あさごはん', 'ja.lex.朝ご飯'], ['asagohan', 'ja.lex.朝ご飯'],
      ['掃除', 'ja.lex.そうじ'], ['そうじ', 'ja.lex.そうじ'], ['souji', 'ja.lex.そうじ'], ['へや', 'ja.lex.部屋'], ['heya', 'ja.lex.部屋']] as [string, string][]) {
      expect(acharItens('ja', CURRICULOS.ja.itens, t), t).toContain(id)
    }
  })
  it('percurso e fichas de Kyoto só citam ids do currículo de japonês', () => {
    const ids = new Set(CURRICULOS.ja.itens.map(i => i.id))
    const citados = [...PERCURSO_JA.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_KYOTO).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
  })
  // #492 (revisão adversarial): as lições escrevem 魚 (Fumiko, lição 5), 朝ごはん (Kōsei, lição 9), ご飯, 机 e 町家.
  // Antes, o jogador que copiava a grafia da fala ("魚が好きです") não gerava evidência do alvo ja.lex.さかな.
  it('#492: kana ganha o kanji das lições e todas as grafias casam (inclusive kanji de 1 caractere)', () => {
    for (const [t, id] of [['魚が好きです', 'ja.lex.さかな'], ['ご飯を食べます', 'ja.lex.ごはん'], ['7時から朝ごはんです', 'ja.lex.朝ご飯'],
      ['机があります', 'ja.lex.つくえ'], ['町家です', 'ja.lex.まちや'], ['soji', 'ja.lex.そうじ'], ['sōji', 'ja.lex.そうじ']] as [string, string][]) {
      expect(acharItens('ja', CURRICULOS.ja.itens, t), t).toContain(id)
    }
    expect(itemCurriculo('ja.lex.予定')?.pt).toBe('plano, programação')
  })
  it('#492: forma de 1 kanji num item de várias formas não quebra os itens de forma única nem casa em romaji', () => {
    expect(acharItens('ja', CURRICULOS.ja.itens, '木です')).toContain('ja.lex.木')
    expect(acharItens('ja', CURRICULOS.ja.itens, 'sakana')).toContain('ja.lex.さかな')
    // romaji nunca vira kanji: "tsukue" casa pela romanização, não pelo 机
    expect(acharItens('ja', CURRICULOS.ja.itens, 'tsukue')).toContain('ja.lex.つくえ')
    for (const frase of ['こんにちは', 'ありがとう', 'いいえ', 'わかりません', 'さようなら', 'だんごをください', 'これは何ですか', 'おちゃください', 'はい']) {
      const novos = acharItens('ja', CURRICULOS.ja.itens, frase).filter(id => ['さかな', 'ごはん', 'わさび', '朝ご飯', 'まちや', '部屋', 'つくえ', 'トイレ', '掲示板', 'そうじ', '予定'].some(l => id === `ja.lex.${l}`))
      expect(novos, frase).toEqual([])
    }
  })
  it('#791: だんご ganha a grafia 団子 (IME) e pedir/comida + お願いします casam em kanji, kana e romaji, sem falso positivo nos 11 de #476', () => {
    expect(itemCurriculo('ja.lex.だんご')?.formas).toEqual(['だんご', '団子'])
    expect(itemCurriculo('ja.can.pedir-comida')?.formas).toContain('〜、お願いします')
    expect(itemCurriculo('ja.can.pedir-comida')?.formas).toEqual(['〜をください', '〜、おねがいします', 'おさら、ください', '〜、お願いします'])
    expect(itemCurriculo('ja.gram.onegaishimasu-kudasai')?.formas).toContain('お願いします')
    expect(itemCurriculo('ja.gram.onegaishimasu-kudasai')?.formas).toEqual(['おねがいします', 'ください', 'お願いします'])
    const tem = (t: string, id: string) => acharItens('ja', CURRICULOS.ja.itens, t).includes(id)
    // kanji do IME casa o lex do dango; a frase inteira casa pedido + gramática + lex
    expect(tem('団子', 'ja.lex.だんご'), '団子').toBe(true)
    for (const t of ['団子をお願いします', 'だんごをください', 'dango o kudasai']) {
      expect(tem(t, 'ja.lex.だんご'), t).toBe(true)
      expect(tem(t, 'ja.gram.onegaishimasu-kudasai'), t).toBe(true)
      expect(tem(t, 'ja.can.pedir-comida'), t).toBe(true)
    }
    // nenhum desses pedidos casa um dos 11 itens de #476 (falso positivo)
    const novos11 = ['さかな', 'ごはん', 'わさび', '朝ご飯', 'まちや', '部屋', 'つくえ', 'トイレ', '掲示板', 'そうじ', '予定'].map(l => `ja.lex.${l}`)
    for (const t of ['団子', '団子をお願いします', 'だんごをください', 'dango o kudasai']) {
      const achados = acharItens('ja', CURRICULOS.ja.itens, t).filter(id => novos11.includes(id))
      expect(achados, t).toEqual([])
    }
  })
  it('todo objeto à vista de Fumiko, Kazuo-san e Kōsei tem item ja.lex.* com a forma do objeto', () => {
    for (const f of ['fumiko', 'kazuo', 'kosei'].map(id => FICHAS_KYOTO[id])) for (const o of f.objetos) {
      expect(itemCurriculo(`ja.lex.${o.orig}`)?.formas, `${f.id}: ${o.orig}`).toContain(o.orig)
    }
  })
})
