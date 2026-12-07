import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import { cobertura, normalizar, normalizarPalavras, trechosDaCidade, validarCurriculo } from './curriculo.ts'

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
  it('japonês: forma latina (ATM) casa em texto sem espaços — fronteira latino↔kana/kanji separa palavra (#485)', () => {
    // japonês não usa espaços: sem a fronteira de script, "ATMは…" virava uma palavra só ("atmは…") e ja.lex.ATM nunca casava
    expect(normalizarPalavras('ATMは駅の横にあります。')).toBe(' atm は駅の横にあります ')
    expect(normalizarPalavras('駅の中にATMはありますか？')).toBe(' 駅の中に atm はありますか ')
    const cob = cobertura(CURRICULOS.ja, [
      { texto: 'ATMは駅の横にあります。', onde: 't1', quem: 'npc' },
      { texto: '駅の中にATMはありますか？', onde: 't2', quem: 'jogador' },
    ])
    const atm = cob.find(c => c.item === 'ja.lex.ATM')!
    expect(atm.onde).toEqual(['t1', 't2'])
    expect(atm.jogadorDiz).toBe(true)
    // colado a OUTRA palavra latina continua sem casar (a proteção latino↔latino do alemão vale aqui também)
    const colado = cobertura(CURRICULOS.ja, [{ texto: 'SuperATMは高いです。', onde: 't', quem: 'npc' }])
    expect(colado.find(c => c.item === 'ja.lex.ATM')!.onde).toEqual([])
    // e a proteção alemã original segue intacta: "Rot" não casa dentro de "Brot"
    expect(normalizarPalavras('Ein Brot, bitte.')).toBe(' ein brot bitte ')
    const de = cobertura(CURRICULOS.de, [{ texto: 'Ein Brot, bitte.', onde: 't', quem: 'npc' }])
    expect(de.find(c => c.item === 'de.can.nomear-cores')!.onde).toEqual([])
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
    it(`${content.id}: toda cena declara itens reais do currículo e usa as formas deles`, () => expect(conferirNorte(content, cur, Object.values(CURRICULOS).filter(c => c !== cur))).toEqual([]))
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

import { contemFragmento, fragmentosDoItem, ID_CURRICULO } from './curriculo.ts'
import { acharItens } from './conversa/motor.ts'
import { LEVELS } from './types.ts'

describe('francês: cobertura e norte por nível', () => {
  const fr = CURRICULOS.fr
  const city = world.cities.strasbourg!.content
  it('normaliza caixa, NFC e pontuação francesa, sem tirar acentos', () => {
    expect(normalizar('« BONJOUR ! — S’il vous plaît : merci ; »')).toBe(normalizar("bonjour s'il vous plaît merci"))
    expect(normalizar('Cafe\u0301')).toBe('café')
    expect(normalizar('où')).not.toBe(normalizar('ou'))
    expect(normalizar('はるとさんは、どこですか？')).toBe('はるとさんはどこですか')
    expect(normalizar('你好，老师！')).toBe('你好老师')
    expect(normalizar('السلام عليكم')).toBe('السلامعليكم')
    expect(normalizar('أنا من البرازيل')).toBe('أنامنالبرازيل')
    expect(ID_CURRICULO.test('fr.lex.croissant')).toBe(true)
    expect(ID_CURRICULO.test('fr.lex.au revoir')).toBe(false)
  })
  it('fr: cobertura de cumprimentos e pedidos em Strasbourg', () => {
    const cob = cobertura(fr, trechosDaCidade(city))
    for (const id of ['fr.can.cumprimentar', 'fr.can.pedir-comida']) {
      expect(cob.find(c => c.item === id)?.onde).toContain('strasbourg/roux_oi')
      expect(cob.find(c => c.item === id)?.jogadorDiz).toBe(true)
    }
    const pedido = cobertura(fr, [{ texto: 'Oui, S’IL VOUS PLAÎT !', onde: 'teste', quem: 'jogador' }])
    expect(pedido.find(c => c.item === 'fr.can.pedir-comida')?.jogadorDiz).toBe(true)
  })
  it('fr: dez unidades editoriais com ids estáveis e próxima lição', () => {
    const ls = licoesDe(fr)
    const fonte = ls.filter(l => l.fonte === 'francais-pour-tous')
    expect(fonte.map(l => l.id)).toEqual(Array.from({ length: 10 }, (_, i) => `fr.licao.francais-pour-tous-${String(i + 1).padStart(2, '0')}`))
    expect(fonte.map(l => l.nivel)).toEqual(['A1', 'A1', 'A1', 'A1', 'A1', 'A2', 'A2', 'A2', 'A2', 'A2'])
    expect(progressoLicoes(fr, {}).proxima).toBe(fonte[0].id)
    expect(ls.flatMap(l => l.itens).sort()).toEqual(fr.itens.map(i => i.id).sort())
  })
  it('fr: correspondências diretas do DELF são apenas as quatro provas fora do chat', () => {
    const diretas = fr.itens.flatMap(i => (i.exames ?? []).filter(e => !e.interpretacao).map(e => ({ i, e })))
    expect(diretas).toHaveLength(4)
    expect(diretas.map(({ e }) => e.secao)).toEqual(['Compréhension de l’oral', 'Compréhension des écrits', 'Production écrite', 'Production orale'])
    for (const { i, e } of diretas) {
      expect(i.tipo).toBe('hab')
      expect(i.foraDoChat).toBe(true)
      expect(e.exame).toBe('DELF')
      expect(e.nivel).toBe('A1')
    }
  })
  it('strasbourg: cenas marcadas em cada nível (21 da missão + módulos da main), com formas presentes e moradores', () => {
    // Os 21 nós originais da missão seguem presentes; a main acrescentou ponts/gravure/fenetres/horloge/winstub/fournee (37 por nível).
    const ORIGINAIS = ['roux_oi', 'roux_pago', 'theo_estreia', 'theo_estreia_som', 'theo_bis_retorno', 'theo_bis_tocar', 'theo_pos_bis',
      'roux_dedicace', 'roux_dedicace_air', 'roux_dedicace_mot', 'theo_mot', 'theo_mot_lu', 'theo_surprise', 'roux_apres', 'roux_bis_autre',
      'henri_metier', 'henri_essai', 'joris_str', 'henri_oi', 'henri_c2', 'henri_prova']
    for (const nivel of LEVELS) {
      const nos = Object.keys(city.dialog[nivel])
      expect(nos.length, nivel).toBeGreaterThanOrEqual(34)
      expect(nos, nivel).toEqual(expect.arrayContaining(ORIGINAIS))
      for (const [no, node] of Object.entries(city.dialog[nivel])) {
        expect(node.curriculo?.length, nivel + '/' + no).toBeGreaterThan(0)
        // A régua por nível (forma presente na própria cena daquele nível) vale para os 21 nós originais da missão.
        // Os módulos novos da main declaram itens cuja forma pode estar noutro nível do mesmo nó: esses são cobertos
        // integralmente pelo conferirNorte(city, fr) abaixo, que agrega os níveis por nó (sem afrouxar a verificação).
        if (!ORIGINAIS.includes(no)) continue
        const texto = trechosDaCidade({ ...city, lexicon: [], helpers: { repeat: '', slow: '' }, dialog: { A1: {}, A2: {}, B1: {}, [nivel]: { [no]: node } } })
        for (const id of node.curriculo ?? []) {
          const item = itemCurriculo(id)!
          expect(item, id).toBeTruthy()
          expect(fragmentosDoItem(item).some(f => texto.some(t => contemFragmento(t.texto, f))), nivel + '/' + no + ': ' + id).toBe(true)
        }
      }
    }
    expect(city.npcs.map(n => n.id)).toEqual(expect.arrayContaining(['roux', 'henri', 'joris', 'mathis']))
    for (const npc of city.npcs) expect(npc.curriculo?.length, npc.id).toBeGreaterThan(0)
    // todos os nós de Strasbourg (inclusive os módulos novos da main) passam integralmente no norte
    expect(conferirNorte(city, fr)).toEqual([])
    const s = servidoPor(city)
    expect(s.get('fr.can.pedir-comida')).toContain('strasbourg/morador:roux')
    expect(s.get('fr.can.classificar-livro')).toContain('strasbourg/morador:henri')
    expect(s.get('fr.can.falar-do-trabalho')).toContain('strasbourg/morador:joris')
    expect(s.get('fr.gram.venir-de')).toContain('strasbourg/henri_prova')
    expect(s.get('fr.can.perguntar')).toContain('strasbourg/henri_prova')
    expect(s.get('fr.can.apresentar-se')).toContain('strasbourg/theo_estreia')
  })
})

// Revisão #279: primeiro idioma latino. Sem espaço entre palavras, forma curta casava dentro de outra palavra.
describe('francês: casamento por palavra inteira (anti-falso-positivo)', () => {
  const fr = CURRICULOS.fr
  const ondeEsta = (id: string, texto: string) => cobertura(fr, [{ texto, onde: 'teste', quem: 'npc' }]).find(c => c.item === id)!.onde.length > 0
  it('forma latina vira palavras: apóstrofo, hífen, « », caixa e NFC', () => {
    expect(normalizarPalavras('« S’IL VOUS PLAÎT ! »')).toBe(normalizarPalavras("s'il vous plaît"))
    expect(normalizarPalavras('Est-ce que vous…')).toBe(normalizarPalavras('est ce que vous'))
    expect(normalizarPalavras('Cafe\u0301')).toBe(' café ')
    expect(normalizarPalavras('où')).not.toBe(normalizarPalavras('ou'))
  })
  it('"en train" não casa com "entrain"; "mon ami" não casa com "mon amie"; "salut" não casa com "salutation"', () => {
    expect(ondeEsta('fr.can.transporte', 'Une musique pleine d’entrain !')).toBe(false)
    expect(ondeEsta('fr.can.transporte', 'J’arrive de Fribourg en train.')).toBe(true)
    expect(fragmentosDoItem(itemCurriculo('fr.can.relacoes')!).some(f => contemFragmento('Pour mon amie.', f) && f === ' mon ami ')).toBe(false)
    expect(ondeEsta('fr.can.cumprimentar', 'Une salutation polie.')).toBe(false)
    expect(ondeEsta('fr.can.cumprimentar', 'Salut, Théo !')).toBe(true)
    expect(ondeEsta('fr.gram.etre', 'Jesuis')).toBe(false)
  })
  it('nenhuma forma francesa casa com ela mesma colada (sem espaço) nem com sufixo grudado', () => {
    for (const it of fr.itens) for (const f of fragmentosDoItem(it)) {
      const palavras = f.trim().split(' ')
      if (palavras.length > 1) expect(contemFragmento(palavras.join(''), f), it.id + ': ' + f).toBe(false)
      expect(contemFragmento(f.trim() + 'x', f), it.id + ': ' + f).toBe(false)
      expect(contemFragmento('« ' + f.trim().toUpperCase() + ' ! »', f), it.id + ': ' + f).toBe(true)
    }
  })
  it('norte não emenda o fim de uma fala com o começo da seguinte', () => {
    const city = world.cities.strasbourg!.content
    const no = { lines: [{ who: 'theo', de: 'Merci.', pt: 'Obrigado.' }, { who: 'theo', de: 'Beaucoup de monde ici.', pt: 'Muita gente aqui.' }], choices: [], curriculo: ['fr.can.agradecer'] }
    const falsa = { ...city, npcs: [], dialog: { A1: { teste: no }, A2: {}, B1: {} } } as unknown as typeof city
    expect(conferirNorte(falsa, fr)).toEqual(['strasbourg/teste: declara fr.can.agradecer mas nenhuma forma dele aparece na cena'])
  })
  it('conversa livre (acharItens) usa a mesma régua para fr: apóstrofo tipográfico, caixa, NFD e palavra inteira', () => {
    expect(acharItens('fr', fr.itens, 'OUI, S’IL VOUS PLAÎT !')).toContain('fr.can.pedir-comida')
    expect(acharItens('fr', fr.itens, 'oui, s\'il vous plai\u0302t')).toContain('fr.can.pedir-comida')
    expect(acharItens('fr', fr.itens, 'Allons-y, pleine d’entrain !')).not.toContain('fr.can.transporte')
    expect(acharItens('fr', fr.itens, 'Je viens en train.')).toContain('fr.can.transporte')
    expect(acharItens('fr', fr.itens, '« Bonjour ! »')).toContain('fr.can.cumprimentar')
  })
})
it('Cairo aceita currículo complementar da mesma cidade e exige a forma escrita', () => {
  const id = 'ar.esc.alif-baa-u02'
  const city = { ...world.cities.kyoto!.content, id: 'cairo', lang: 'arz', npcs: [],
    dialog: { A1: { placa: { curriculo: [id], lines: [{ who: 'placa', de: 'بَ، تِ؟', pt: 'letras' }], choices: [] } }, A2: {}, B1: {} } }
  expect(conferirNorte(city, CURRICULOS.arz)).toHaveLength(1)
  expect(conferirNorte(city, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
  expect(conferirNorte(city, CURRICULOS.arz, [{ ...CURRICULOS.ar, cidade: 'outra' }])).toHaveLength(1)
  city.dialog.A1.placa.lines[0].de = 'خ'
  expect(conferirNorte(city, CURRICULOS.arz, [CURRICULOS.ar])).toHaveLength(1)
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
describe('japonês na conversa livre de Kyoto (#476)', () => {
  it('versão ja-2026.12.4; os 11 objetos das 3 fichas novas viram itens lex com fonte jogo-kyoto', () => {
    expect(CURRICULOS.ja.versao).toBe('ja-2026.12.4')
    for (const lema of ['さかな', 'ごはん', 'わさび', '朝ご飯', 'まちや', '部屋', 'つくえ', 'トイレ', '掲示板', 'そうじ', '予定']) {
      const it = itemCurriculo(`ja.lex.${lema}`)
      expect(it?.fontes[0].fonte, lema).toBe('jogo-kyoto')
      expect(it?.formas, lema).toContain(lema)
    }
    expect(validarCurriculo(CURRICULOS.ja)).toEqual([])
    // os 35 itens lex anteriores (25 originais + 10 das lições 13/14) e as 36 lições do Irodori seguem intactos
    expect(CURRICULOS.ja.itens.filter(i => i.id.startsWith('ja.lex.')).length).toBe(46)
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
  it('todo objeto à vista de Fumiko, Kazuo-san e Kōsei tem item ja.lex.* com a forma do objeto', () => {
    for (const f of ['fumiko', 'kazuo', 'kosei'].map(id => FICHAS_KYOTO[id])) for (const o of f.objetos) {
      expect(itemCurriculo(`ja.lex.${o.orig}`)?.formas, `${f.id}: ${o.orig}`).toContain(o.orig)
    }
  })
})

import { FICHAS_XIAN, PERCURSO_ZH } from '../content/conversa/xian.ts'
describe("mandarim na conversa livre de Xi'an (#461, #519)", () => {
  const NOVOS = ['xiaoyun', 'laobai', 'yangayi', 'laozhou', 'hejie']
  it('versão zh-2026.12.4; objetos das 5 fichas novas viram itens zh.lex (fonte jogo-xian, ordem 6001+, pinyin junto e separado)', () => {
    expect(CURRICULOS.zh.versao).toBe('zh-2026.12.4')
    expect(validarCurriculo(CURRICULOS.zh)).toEqual([])
    const lex = CURRICULOS.zh.itens.filter(i => i.id.startsWith('zh.lex.'))
    expect(lex.length).toBe(20)
    for (const f of NOVOS.map(id => FICHAS_XIAN[id])) for (const o of f.objetos) {
      const it = itemCurriculo(`zh.lex.${o.orig}`)
      expect(it?.formas, `${f.id}: ${o.orig}`).toEqual([o.orig])
      expect(it?.fontes[0].fonte).toBe('jogo-xian')
      expect(it?.fontes[0].secao).not.toMatch(/\d/)
      expect(it?.ordem).toBeGreaterThan(6000)
      expect(it?.nivel).toBe('A1')
      expect(it?.pt).toBeTruthy()
      expect(it?.romanizacao?.[0]).toBe(o.rom)
      // Pinyin curto (< 6 letras) vai também separado por sílaba: o motor só casa colado a partir de 6.
      if (o.rom.normalize('NFD').replace(/[^a-z]/gi, '').length < 6) expect(it?.romanizacao?.some(r => r.includes(' ')), o.orig).toBe(true)
    }
  })
  it('percurso zh só cita ids do currículo e fontes existentes; zh-a1-01 segue primeiro', () => {
    const ids = new Set(CURRICULOS.zh.itens.map(i => i.id))
    const citados = [...PERCURSO_ZH.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_XIAN).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
    const fontes = new Set(CURRICULOS.zh.fontes.map(x => x.id))
    expect(PERCURSO_ZH.unidades.flatMap(u => u.fontes).filter(x => !fontes.has(x.fonte))).toEqual([])
    expect(PERCURSO_ZH.unidades[0].id).toBe('zh-a1-01')
    expect(PERCURSO_ZH.unidades.length).toBe(11)
  })
  it('todos os zh.lex e os itens jogo-xian caem numa lição só: zh.licao.jogo-xian-00', () => {
    const ls = licoesDe(CURRICULOS.zh).filter(l => l.fonte === 'jogo-xian')
    expect(ls.map(l => l.id)).toEqual(['zh.licao.jogo-xian-00'])
    const l = ls[0]
    for (const i of CURRICULOS.zh.itens.filter(x => x.id.startsWith('zh.lex.'))) expect(l.itens, i.id).toContain(i.id)
    expect(l.itens).toEqual(expect.arrayContaining(['zh.can.comer-comida-de-xian', 'zh.can.pagar-com-celular']))
  })
})

import { FICHAS_CAIRO, PERCURSO_ARZ } from '../content/conversa/cairo.ts'
describe('árabe egípcio na conversa livre do Cairo (#517/#544)', () => {
  // #544: hasan e tarek ganham ficha; os objetos deles (8 lemas novos) viram itens arz.lex (ordem 6012+).
  const NOVOS = ['salma', 'nadia', 'karim', 'hasan', 'tarek']
  it('versão arz-2026.12.4; objetos das fichas viram itens arz.lex (fonte jogo-cairo, ordem 6001+, latim realista)', () => {
    expect(CURRICULOS.arz.versao).toBe('arz-2026.12.4')
    expect(validarCurriculo(CURRICULOS.arz)).toEqual([])
    const lex = CURRICULOS.arz.itens.filter(i => i.id.startsWith('arz.lex.'))
    expect(lex.length).toBe(19)
    for (const f of NOVOS.map(id => FICHAS_CAIRO[id])) for (const o of f.objetos) {
      const it = itemCurriculo(`arz.lex.${o.orig}`)
      expect(it?.formas, `${f.id}: ${o.orig}`).toEqual([o.orig])
      expect(it?.fontes[0].fonte).toBe('jogo-cairo')
      expect(it?.fontes[0].secao).not.toMatch(/\d/)
      expect(it?.ordem).toBeGreaterThan(6000)
      expect(it?.nivel).toBe('A1')
      expect(it?.pt).toBeTruthy()
      // cada lema casa em árabe E em pelo menos uma variante de romanização realista (piso do motor)
      expect(acharItens('arz', CURRICULOS.arz.itens, o.orig), o.orig).toContain(it!.id)
      expect(it!.romanizacao!.some(r => acharItens('arz', CURRICULOS.arz.itens, r).includes(it!.id)), `${o.orig}: ${it!.romanizacao}`).toBe(true)
    }
  })
  it('todos os arz.lex e os itens jogo-cairo caem numa lição só: arz.licao.jogo-cairo-00', () => {
    const ls = licoesDe(CURRICULOS.arz).filter(l => l.fonte === 'jogo-cairo')
    expect(ls.map(l => l.id)).toEqual(['arz.licao.jogo-cairo-00'])
    const l = ls[0]
    for (const i of CURRICULOS.arz.itens.filter(x => x.id.startsWith('arz.lex.'))) expect(l.itens, i.id).toContain(i.id)
    expect(l.itens).toContain('arz.can.negociar-no-khan')
  })
  it('percurso arz só cita ids do currículo e fontes existentes; arz-a1-01 segue primeiro; gramática curta nunca em alvos', () => {
    const ids = new Set(CURRICULOS.arz.itens.map(i => i.id))
    const citados = [...PERCURSO_ARZ.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_CAIRO).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
    const fontes = new Set(CURRICULOS.arz.fontes.map(x => x.id))
    expect(PERCURSO_ARZ.unidades.flatMap(u => u.fontes).filter(x => !fontes.has(x.fonte))).toEqual([])
    expect(PERCURSO_ARZ.unidades[0].id).toBe('arz-a1-01')
    expect(PERCURSO_ARZ.unidades.length).toBe(11)
    for (const u of PERCURSO_ARZ.unidades.slice(1)) expect(u.alvos.filter(a => a.includes('.gram.')), u.id).toEqual([])
  })
  it('português não casa o léxico árabe novo (sem falso positivo por palavra normalizada)', () => {
    for (const txt of ['a santa da igreja', 'o banco de dinheiro', 'quero um quilo de bananas', 'o celular quebrou', 'a tâmara é doce',
      'a estação de trem', 'a rua velha', 'a bola de futebol', 'a mesquita grande', 'a farmácia da esquina', 'o remédio para o resfriado', 'a receita médica', 'a água fresca'])
      expect(acharItens('arz', CURRICULOS.arz.itens, txt).filter(id => id.startsWith('arz.lex.')), txt).toEqual([])
  })
})

import { FICHAS_STRASBOURG, PERCURSO_FR } from '../content/conversa/strasbourg.ts'
describe('francês na conversa livre de Strasbourg (#555)', () => {
  const nucleoFr = (orig: string) => orig.replace(/^(?:le|la|les|un|une|des)\s+/i, '').replace(/^l[’']/i, '').trim()
  it('versão fr-2026.12.2; os 12 objetos das 3 fichas viram itens fr.lex (fonte jogo-strasbourg, ordem 6001+, seção sem dígito)', () => {
    expect(CURRICULOS.fr.versao).toBe('fr-2026.12.2')
    expect(validarCurriculo(CURRICULOS.fr)).toEqual([])
    const lex = CURRICULOS.fr.itens.filter(i => i.id.startsWith('fr.lex.'))
    expect(lex.length).toBe(12)
    for (const f of Object.values(FICHAS_STRASBOURG)) for (const o of f.objetos) {
      const id = `fr.lex.${nucleoFr(o.orig).replace(/\s+/g, '-')}`
      const it = itemCurriculo(id)
      expect(it, `${f.id}: ${id}`).toBeTruthy()
      expect(it?.fontes[0].fonte, id).toBe('jogo-strasbourg')
      expect(it?.fontes[0].secao, id).not.toMatch(/\d/)
      expect(it?.ordem, id).toBeGreaterThan(6000)
      expect(it?.nivel, id).toBe('A1')
      expect(it?.pt, id).toBeTruthy()
      expect(it?.formas?.length, id).toBeGreaterThan(0)
    }
  })
  it('os 12 fr.lex caem numa lição só (fr.licao.jogo-strasbourg-00); as 10 editoriais e os percursos locais 1–3 intactos', () => {
    const ls = licoesDe(CURRICULOS.fr)
    expect(ls.filter(l => l.fonte === 'francais-pour-tous').map(l => l.id)).toEqual(Array.from({ length: 10 }, (_, i) => `fr.licao.francais-pour-tous-${String(i + 1).padStart(2, '0')}`))
    const jogo = ls.filter(l => l.fonte === 'jogo-strasbourg')
    expect(jogo.map(l => l.id).sort()).toEqual(['fr.licao.jogo-strasbourg-00', 'fr.licao.jogo-strasbourg-01', 'fr.licao.jogo-strasbourg-02', 'fr.licao.jogo-strasbourg-03'])
    const l0 = jogo.find(l => l.id === 'fr.licao.jogo-strasbourg-00')!
    for (const i of CURRICULOS.fr.itens.filter(x => x.id.startsWith('fr.lex.'))) expect(l0.itens, i.id).toContain(i.id)
  })
  it('percurso e ofertas só citam ids do currículo fr e fontes existentes; fr-a1-01 segue primeiro', () => {
    const ids = new Set(CURRICULOS.fr.itens.map(i => i.id))
    const citados = [...PERCURSO_FR.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_STRASBOURG).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
    const fontes = new Set(CURRICULOS.fr.fontes.map(x => x.id))
    expect(PERCURSO_FR.unidades.flatMap(u => u.fontes).filter(x => !fontes.has(x.fonte))).toEqual([])
    expect(PERCURSO_FR.unidades[0].id).toBe('fr-a1-01')
    expect(PERCURSO_FR.unidades.length).toBe(10)
  })
  it('português não casa o léxico francês novo (café/croissant exigem marcador francês); francês casa', () => {
    for (const txt of ['como eu peço um café?', 'quero um café', 'quero um croissant', 'quero duas maçãs', 'o que é isso?'])
      expect(acharItens('fr', CURRICULOS.fr.itens, txt).filter(id => id.startsWith('fr.lex.')), txt).toEqual([])
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Je voudrais un café.')).toContain('fr.lex.café')
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Je voudrais un croissant.')).toContain('fr.lex.croissant')
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Ma soeur vient à table.')).toContain('fr.can.familia')
  })
})
