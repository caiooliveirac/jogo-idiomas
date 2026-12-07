import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import { cobertura, normalizar, trechosDaCidade, validarCurriculo } from './curriculo.ts'

describe('currículo versionado', () => {
  for (const c of Object.values(CURRICULOS)) {
    it(`${c.lang}: ids, fontes e seções válidos`, () => expect(validarCurriculo(c)).toEqual([]))
    it(`${c.lang}: todo item de exame marca se a associação é nossa`, () => {
      for (const i of c.itens) for (const e of i.exames ?? []) expect(typeof e.interpretacao, i.id).toBe('boolean')
    })
  }
  it('ids prometidos à conversa livre existem', () => {
    for (const id of ['ja.can.cumprimentar', 'ja.can.apresentar-se', 'ja.can.falar-de-gostos', 'ja.can.pedir-comida', 'ja.can.perguntar-caminho',
      'ja.gram.desu', 'ja.gram.masu', 'ja.gram.ga-suki', 'ja.esc.hiragana', 'ja.esc.katakana', 'ja.hab.escuta-sem-legenda']) expect(itemCurriculo(id), id).toBeTruthy()
  })
  it('Kyoto: o lexicon inteiro está no currículo de japonês', () => {
    const kyoto = world.cities.kyoto!.content
    for (const w of kyoto.lexicon) expect(itemCurriculo(`ja.lex.${w.de}`), w.de).toBeTruthy()
  })
  it('cobertura acha em Kyoto o cumprimento dito pelo jogador', () => {
    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(world.cities.kyoto!.content))
    const oi = cob.find(c => c.item === 'ja.can.cumprimentar')!
    expect(oi.onde.length).toBeGreaterThan(0)
    expect(oi.jogadorDiz).toBe(true)
  })
  it('alemão: normalização ignora maiúsculas/minúsculas e pontuação alemã', () => {
    expect(normalizar('Guten Tag!')).toBe(normalizar('guten tag'))
    expect(normalizar('„Danke schön!“')).toBe(normalizar('danke schön'))
    expect(normalizar('„Nein!“ — sagte Jonas.')).toBe('neinsagtejonas')
    const cob = cobertura(CURRICULOS.de, [
      { texto: 'guten tag! ich hätte gern eine brezel.', onde: 'teste/1', quem: 'jogador' },
      { texto: '„Was kostet eine Brezel?“', onde: 'teste/2', quem: 'npc' },
    ])
    expect(cob.find(c => c.item === 'de.can.cumprimentar')!.onde).toEqual(['teste/1'])
    expect(cob.find(c => c.item === 'de.can.pedir-comida-e-bebida')!.jogadorDiz).toBe(true)
    expect(cob.find(c => c.item === 'de.can.fazer-compras-de-alimentos')!.onde).toContain('teste/2')
  })
  it('alemão: forma casa só palavra inteira (sem falso positivo dentro de outra palavra)', () => {
    const achou = (id: string, texto: string) => cobertura(CURRICULOS.de, [{ texto, onde: 't', quem: 'npc' }]).find(c => c.item === id)!.onde.length > 0
    // tirar espaços fazia "Rot, bitte" casar em "Brot, bitte" e "morgens" em "Morgen spielen"
    expect(achou('de.can.nomear-cores', 'Ein Brot, bitte.')).toBe(false)
    expect(achou('de.can.nomear-cores', 'Rot, bitte!')).toBe(true)
    expect(achou('de.can.falar-da-rotina-diaria', 'Morgen spielen wir wieder.')).toBe(false)
    expect(achou('de.gram.genitivo-com-nome', 'Er heiratet jemanden aus Freiburg, sagt man!')).toBe(false)
    expect(achou('de.gram.preposicoes-duplas-dativo', 'Im Süden, beim Bächle.')).toBe(false)
    expect(achou('de.can.falar-de-trabalho-e-profissao', 'Wo ist die Bäckerei?')).toBe(false)
    expect(achou('de.can.falar-de-trabalho-e-profissao', 'Ich bin Bäcker.')).toBe(true)
    // pontuação e quebra de linha entre as palavras continuam não importando
    expect(achou('de.can.cumprimentar', '„Guten\nTag!“')).toBe(true)
  })
  it('alemão: nenhuma forma é pedaço curto que casa com qualquer fala (ich, ein, ist…)', () => {
    const vazias = new Set(['ich', 'du', 'sie', 'er', 'es', 'wir', 'ein', 'eine', 'der', 'die', 'das', 'ist', 'und', 'oder', 'aber', 'nicht', 'mit', 'am', 'im', 'in', 'ja', 'nein', 'bitte', 'danke'])
    for (const it of CURRICULOS.de.itens) for (const f of it.formas ?? []) {
      const palavras = f.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
      expect(palavras.join('').length, `${it.id} «${f}»`).toBeGreaterThan(2)
      // fórmula fixa de cortesia é o próprio objetivo; o item de conectores ensina justamente und/oder/aber
      const formula = ['ja bitte', 'nein danke'].includes(palavras.join(' ')) || it.id === 'de.gram.conectores-und-oder-aber'
      if (it.tipo === 'can' && !formula) expect(palavras.every(p => vazias.has(p)), `${it.id} «${f}» só tem palavra funcional`).toBe(false)
    }
  })
  it('outras escritas seguem comparando sem espaço (japonês sem fronteira de palavra)', () => {
    const cob = cobertura(CURRICULOS.ja, [{ texto: 'こんにちは、はるとさん。', onde: 't', quem: 'jogador' }])
    expect(cob.find(c => c.item === 'ja.can.cumprimentar')!.onde).toEqual(['t'])
  })
  it('alemão: fontes honestas (Wortliste A2 é de 2016; 2026 é só revisão do PDF) e exame só sem interpretação na estrutura oficial', () => {
    const f = new Map(CURRICULOS.de.fontes.map(x => [x.id, x]))
    expect(f.get('goethe-a2-wl')!.ano).toBe(2016)
    expect(f.get('goethe-a2-wl')!.edicao).toMatch(/não confirmado/)
    expect(f.get('netzwerk-neu-a1')!.edicao).toMatch(/1183131631.*A1\.2/)
    for (const i of CURRICULOS.de.itens) for (const e of i.exames ?? []) {
      // associação a capítulo de livro ou a objetivo nosso é sempre leitura nossa
      if (i.fontes[0].fonte.startsWith('netzwerk') || i.fontes[0].fonte === 'jogo-freiburg') expect(e.interpretacao, i.id).toBe(true)
      else expect(i.foraDoChat, i.id).toBe(true)
    }
  })
  it('Freiburg: cena de revisão sem ajuda não carimba ohne + acusativo só pelo "Heute ohne Hilfe!"', () => {
    const city = world.cities.freiburg!.content
    for (const no of Object.keys(city.dialog.A1 ?? {}).filter(n => n.endsWith('_ohne'))) {
      expect(city.dialog.A1[no].curriculo ?? [], no).not.toContain('de.gram.preposicao-ohne-acusativo')
    }
    expect(itemCurriculo('de.gram.preposicao-ohne-acusativo')!.formas).not.toContain('ohne Hilfe')
  })
  it('cobertura acha em Freiburg cumprimento, pedido e preço ditos pelo jogador', () => {
    const cob = cobertura(CURRICULOS.de, trechosDaCidade(world.cities.freiburg!.content))
    for (const id of ['de.can.cumprimentar', 'de.can.pedir-comida-e-bebida', 'de.can.fazer-compras-de-alimentos', 'de.can.perguntar-e-dar-caminho']) {
      const hit = cob.find(c => c.item === id)!
      expect(hit.onde.length, id).toBeGreaterThan(0)
      expect(hit.jogadorDiz, id).toBe(true)
    }
  })
})

import { licoesDe, progressoLicoes } from './curriculo.ts'
describe('lições sobre o currículo', () => {
  it('japonês: 18 + 18 lições do Irodori na ordem, ids estáveis', () => {
    const ls = licoesDe(CURRICULOS.ja).filter(l => l.fonte.startsWith('irodori'))
    expect(ls.length).toBe(36)
    expect(ls[0].id).toBe('ja.licao.irodori-a1-01')
    expect(ls[4].itens).toContain('ja.can.falar-de-gostos')
    expect(ls[18].id).toBe('ja.licao.irodori-a2-1-01')
  })
  it('progresso: sem evidência a 1ª lição é a próxima; recuperar 80% a firma e a sugestão avança', () => {
    const c = CURRICULOS.ja
    expect(progressoLicoes(c, {}).proxima).toBe('ja.licao.irodori-a1-01')
    const l1 = licoesDe(c)[0]
    const niveis = Object.fromEntries(l1.itens.map(i => [i, 'recuperado' as const]))
    const p = progressoLicoes(c, niveis)
    expect(p.licoes[0].estado).toBe('firme')
    expect(p.proxima).toBe(licoesDe(c)[1].id)
  })
  it('alemão: 12 + 12 lições do Netzwerk neu na ordem, ids estáveis e progresso avança', () => {
    const ls = licoesDe(CURRICULOS.de).filter(l => l.fonte.startsWith('netzwerk-neu'))
    expect(ls.length).toBe(24)
    expect(ls[0].id).toBe('de.licao.netzwerk-neu-a1-01')
    expect(ls[0].itens).toContain('de.can.cumprimentar')
    expect(ls[3].itens).toContain('de.can.fazer-compras-de-alimentos')
    expect(ls[12].id).toBe('de.licao.netzwerk-neu-a2-01')
    expect(ls[23].id).toBe('de.licao.netzwerk-neu-a2-12')
    expect(progressoLicoes(CURRICULOS.de, {}).proxima).toBe('de.licao.netzwerk-neu-a1-01')
    const l1 = ls[0]
    const p = progressoLicoes(CURRICULOS.de, Object.fromEntries(l1.itens.map(i => [i, 'recuperado' as const])))
    expect(p.licoes[0].estado).toBe('firme')
    expect(p.proxima).toBe('de.licao.netzwerk-neu-a1-02')
  })
  it('alemão: cada Kapitel vira uma lição só (objetivos e gramática juntos, sem fragmentar) e o resto é bloco local ou prova', () => {
    const ls = licoesDe(CURRICULOS.de)
    expect(ls.map(l => l.id)).toEqual([
      ...Array.from({ length: 12 }, (_, i) => `de.licao.netzwerk-neu-a1-${String(i + 1).padStart(2, '0')}`),
      ...Array.from({ length: 12 }, (_, i) => `de.licao.netzwerk-neu-a2-${String(i + 1).padStart(2, '0')}`),
      'de.licao.jogo-freiburg-00', 'de.licao.goethe-a1-db-01', 'de.licao.goethe-a2-db-02', 'de.licao.goethe-a1-wl-01', 'de.licao.goethe-a2-wl-02',
    ])
    for (const l of ls.filter(x => x.fonte.startsWith('netzwerk'))) {
      expect(l.itens.some(i => i.startsWith('de.can.')), l.id).toBe(true)
      expect(l.itens.some(i => i.startsWith('de.gram.')), l.id).toBe(true)
      expect(l.secao, l.id).toMatch(/^Kapitel \d+ \(.+\)$/)
    }
    // na trilha só aparecem lições medidas pela conversa: as 24 do livro e o bloco local
    expect(progressoLicoes(CURRICULOS.de, {}).licoes.filter(l => l.medidos > 0).length).toBe(25)
  })
  it('todo idioma tem lições e nenhuma fica vazia', () => {
    for (const c of Object.values(CURRICULOS)) for (const l of licoesDe(c)) expect(l.itens.length, l.id).toBeGreaterThan(0)
  })
})

import { conferirNorte, servidoPor } from './curriculo.ts'
import { curriculoDe, NORTE_COBRADO } from '../content/curriculo/index.ts'
describe('norte: o conteúdo declara o currículo que segue', () => {
  for (const { content } of Object.values(world.cities)) {
    const cur = curriculoDe(content.lang)
    if (!cur || !NORTE_COBRADO.includes(content.id)) continue
    it(`${content.id}: toda cena declara itens reais do currículo e usa as formas deles`, () => expect(conferirNorte(content, cur)).toEqual([]))
  }
  it('Kyoto: Tanaka serve o pedido de bebida e o Haruto puxa conversa sobre trabalho', () => {
    const s = servidoPor(world.cities.kyoto!.content)
    expect(s.get('ja.can.aceitar-bebida')).toContain('kyoto/tanaka_oi')
    expect(s.get('ja.can.falar-do-trabalho')).toContain('kyoto/morador:haruto')
  })
  it('Freiburg: cenas e moradores servem compras, placas, profissões, tratamento du/Sie e prova de elo', () => {
    expect(NORTE_COBRADO).toContain('freiburg')
    const s = servidoPor(world.cities.freiburg!.content)
    expect(s.get('de.can.fazer-compras-de-alimentos')).toEqual(expect.arrayContaining(['freiburg/hug_oi', 'freiburg/hug_tuete', 'freiburg/yilmaz_oi', 'freiburg/hug_prova', 'freiburg/placa_markt', 'freiburg/morador:hug']))
    expect(s.get('de.can.falar-de-trabalho-e-profissao')).toEqual(expect.arrayContaining(['freiburg/joris_oi', 'freiburg/sommer_oi', 'freiburg/placa_kornhaus', 'freiburg/morador:joris']))
    expect(s.get('de.can.ler-avisos-e-placas-locais')).toEqual(expect.arrayContaining(['freiburg/kroko_schild', 'freiburg/lenz_oi', 'freiburg/placa_kaufhaus', 'freiburg/morador:jonas']))
    expect(s.get('de.can.falar-de-cultura-e-historia')).toEqual(expect.arrayContaining(['freiburg/placa_archiv', 'freiburg/morador:lenz']))
    expect(s.get('de.can.dizer-dias-da-semana')).toEqual(expect.arrayContaining(['freiburg/passant_dia', 'freiburg/placa_markt']))
    expect(s.get('de.can.tratar-por-du-ou-sie')).toEqual(expect.arrayContaining(['freiburg/hug_du', 'freiburg/morador:hug']))
    expect(s.get('de.can.falar-do-tempo-e-clima')).toEqual(expect.arrayContaining(['freiburg/meier_dia', 'freiburg/seidel_qui', 'freiburg/morador:meier']))
    expect(s.get('de.can.falar-de-arte-e-imagens')).toEqual(expect.arrayContaining(['freiburg/jonas_mosaik', 'freiburg/mosaik_schluessel', 'freiburg/mosaik_buch', 'freiburg/mosaik_traube']))
  })
  it("Xi'an: norte cobrado, Lições 1, 4 e 7 + comida de Xi'an servidas e ditas pelo jogador", () => {
    const xian = world.cities.xian!.content
    expect(NORTE_COBRADO).toContain('xian')
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const s = servidoPor(xian)
    expect(s.get('zh.can.cumprimentar')).toContain('xian/xiaoyun_beiyuanmen')
    expect(s.get('zh.can.perguntar-caminho')).toContain('xian/xiaoyun_caminho')
    expect(s.get('zh.can.pedir-comida')).toContain('xian/laoma_paomo')
    expect(s.get('zh.can.comer-comida-de-xian')).toContain('xian/morador:laoma')
    expect(s.get('zh.can.pagar-com-celular')).toContain('xian/laoma_pago')
    const cob = cobertura(CURRICULOS.zh, trechosDaCidade(xian))
    for (const id of ['zh.can.apresentar-se', 'zh.can.perguntar-caminho', 'zh.can.pedir-comida', 'zh.can.pagar-com-celular']) {
      expect(cob.find(c => c.item === id)?.jogadorDiz, id).toBe(true)
    }
  })
})

import { FICHAS_FREIBURG, PERCURSO_DE } from '../content/conversa/freiburg.ts'
describe('alemão na conversa livre de Freiburg (#364)', () => {
  it('versão de-2026.12.4, objetos das fichas viram itens lex com fonte jogo-freiburg e o norte de Freiburg segue cobrado', () => {
    expect(CURRICULOS.de.versao).toBe('de-2026.12.4')
    for (const lema of ['Brezel', 'Nusszopf', 'Tüte', 'Kaffee', 'Fahrrad', 'Holz', 'Werkzeug', 'Boot', 'Uhr',
      // #420: Frau Yilmaz, Martina Seidel e Dr. Lenz
      'Apfel', 'Birne', 'Traube', 'Markt', 'Stammtisch', 'Saft', 'Rätsel', 'Kamm', 'Maß', 'Archiv', 'Buch', 'Schild']) {
      const it = itemCurriculo(`de.lex.${lema}`)
      expect(it?.fontes[0].fonte, lema).toBe('jogo-freiburg')
      expect(it?.formas, lema).toContain(lema)
    }
    expect(validarCurriculo(CURRICULOS.de)).toEqual([])
    expect(NORTE_COBRADO).toEqual(expect.arrayContaining(['kyoto', 'freiburg', 'xian']))
  })
  it('percurso e ofertas só citam ids do currículo de alemão', () => {
    const ids = new Set(CURRICULOS.de.itens.map(i => i.id))
    const citados = [...PERCURSO_DE.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_FREIBURG).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
  })
  it('#420: todo objeto à vista de Yilmaz, Seidel e Lenz tem item de.lex com o substantivo (e o plural de Äpfel/Bücher)', () => {
    for (const f of ['yilmaz', 'seidel', 'lenz'].map(id => FICHAS_FREIBURG[id])) for (const o of f.objetos) {
      const lema = o.orig.split(' ').at(-1)!
      expect(itemCurriculo(`de.lex.${lema}`)?.formas, `${f.id}: ${lema}`).toContain(lema)
    }
    expect(itemCurriculo('de.lex.Apfel')?.formas).toEqual(['Apfel', 'Äpfel'])
    expect(itemCurriculo('de.lex.Buch')?.formas).toEqual(['Buch', 'Bücher'])
    expect(CURRICULOS.de.itens.filter(i => i.id.startsWith('de.lex.')).length).toBe(21)
  })
})

import { FICHAS_KYOTO, PERCURSO_JA } from '../content/conversa/kyoto.ts'
import { acharItens } from './conversa/motor.ts'
describe('japonês na conversa livre de Kyoto (#476)', () => {
  it('versão ja-2026.12.3; os 11 objetos das 3 fichas novas viram itens lex com fonte jogo-kyoto', () => {
    expect(CURRICULOS.ja.versao).toBe('ja-2026.12.3')
    for (const lema of ['さかな', 'ごはん', 'わさび', '朝ご飯', 'まちや', '部屋', 'つくえ', 'トイレ', '掲示板', 'そうじ', '予定']) {
      const it = itemCurriculo(`ja.lex.${lema}`)
      expect(it?.fontes[0].fonte, lema).toBe('jogo-kyoto')
      expect(it?.formas, lema).toContain(lema)
    }
    expect(validarCurriculo(CURRICULOS.ja)).toEqual([])
    // os 25 itens lex anteriores e as 36 lições do Irodori seguem intactos
    expect(CURRICULOS.ja.itens.filter(i => i.id.startsWith('ja.lex.')).length).toBe(36)
    expect(licoesDe(CURRICULOS.ja).filter(l => l.fonte.startsWith('irodori')).length).toBe(36)
    expect(itemCurriculo('ja.lex.こんにちは')?.fontes[0].fonte).toBe('irodori-a1')
    expect(itemCurriculo('ja.lex.かんな')?.fontes[0].fonte).toBe('jogo-kyoto')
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
  it('todo objeto à vista de Fumiko, Kazuo-san e Kōsei tem item ja.lex.* com a forma do objeto', () => {
    for (const f of ['fumiko', 'kazuo', 'kosei'].map(id => FICHAS_KYOTO[id])) for (const o of f.objetos) {
      expect(itemCurriculo(`ja.lex.${o.orig}`)?.formas, `${f.id}: ${o.orig}`).toContain(o.orig)
    }
  })
})
