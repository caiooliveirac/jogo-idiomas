// Currículo × conteúdo de Strasbourg (zona da cidade, 07/12/2026). Saiu de curriculo.test.ts, onde cada
// cidade acrescentava o seu bloco no fim do mesmo arquivo e as missões em paralelo colidiam ali.
import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import { cobertura, normalizar, normalizarPalavras, trechosDaCidade, validarCurriculo, licoesDe, progressoLicoes, conferirNorte, servidoPor, contemFragmento, fragmentosDoItem, ID_CURRICULO } from './curriculo.ts'
import { acharItens } from './conversa/motor.ts'
import { percursoDoIdioma } from './conversa/consulta.ts'
import { renderTrilhaHtml } from '../ui/trilha.ts'
import { LEVELS } from './types.ts'
import { FICHAS_STRASBOURG, PERCURSO_FR } from '../content/conversa/strasbourg.ts'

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


describe('francês na conversa livre de Strasbourg (#555/#632)', () => {
  const nucleoFr = (orig: string) => orig.replace(/^(?:le|la|les|un|une|des)\s+/i, '').replace(/^l[’']/i, '').trim()
  it('versão fr-2026.12.4; os 24 objetos das 6 fichas viram itens fr.lex (fonte jogo-strasbourg, ordem 6001+, seção sem dígito)', () => {
    expect(CURRICULOS.fr.versao).toBe('fr-2026.12.4')
    expect(validarCurriculo(CURRICULOS.fr)).toEqual([])
    const lex = CURRICULOS.fr.itens.filter(i => i.id.startsWith('fr.lex.'))
    expect(lex.length).toBe(24)
    for (const f of ['roux', 'lucie', 'bastien', 'odile', 'colette', 'etienne'].map(id => FICHAS_STRASBOURG[id])) for (const o of f.objetos) {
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
  it('os 24 fr.lex caem numa lição só (fr.licao.jogo-strasbourg-00); as 10 editoriais e os percursos locais 1–3 intactos', () => {
    const ls = licoesDe(CURRICULOS.fr)
    expect(ls.filter(l => l.fonte === 'francais-pour-tous').map(l => l.id)).toEqual(Array.from({ length: 10 }, (_, i) => `fr.licao.francais-pour-tous-${String(i + 1).padStart(2, '0')}`))
    const jogo = ls.filter(l => l.fonte === 'jogo-strasbourg')
    expect(jogo.map(l => l.id).sort()).toEqual(['fr.licao.jogo-strasbourg-00', 'fr.licao.jogo-strasbourg-01', 'fr.licao.jogo-strasbourg-02', 'fr.licao.jogo-strasbourg-03'])
    const l0 = jogo.find(l => l.id === 'fr.licao.jogo-strasbourg-00')!
    for (const i of CURRICULOS.fr.itens.filter(x => x.id.startsWith('fr.lex.'))) expect(l0.itens, i.id).toContain(i.id)
  })
  it('percurso e ofertas só citam ids do currículo fr e fontes existentes; fr-a1-01 segue primeiro (16 unidades)', () => {
    const ids = new Set(CURRICULOS.fr.itens.map(i => i.id))
    const citados = [...PERCURSO_FR.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_STRASBOURG).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
    const fontes = new Set(CURRICULOS.fr.fontes.map(x => x.id))
    expect(PERCURSO_FR.unidades.flatMap(u => u.fontes).filter(x => !fontes.has(x.fonte))).toEqual([])
    expect(PERCURSO_FR.unidades[0].id).toBe('fr-a1-01')
    expect(PERCURSO_FR.unidades.length).toBe(16)
  })
  it('português não casa o léxico francês novo (café/croissant/kilo/marché/quais exigem marcador francês); francês casa', () => {
    for (const txt of [
      'como eu peço um café?', 'quero um café', 'quero um croissant', 'quero duas maçãs', 'o que é isso?',
      'quero um kilo de maçãs', 'dois kilos de frutas', 'marche devagar até o mercado', 'quais frutas você vende?',
      'onde fica a farmácia?', 'tomei o medicamento com água', 'gosto de história e da universidade',
    ])
      expect(acharItens('fr', CURRICULOS.fr.itens, txt).filter(id => id.startsWith('fr.lex.')), txt).toEqual([])
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Je voudrais un café.')).toContain('fr.lex.café')
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Je voudrais un croissant.')).toContain('fr.lex.croissant')
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Ma soeur vient à table.')).toContain('fr.can.familia')
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Un kilo de pommes, s’il vous plaît.')).toEqual(expect.arrayContaining(['fr.lex.kilo', 'fr.lex.pomme']))
    expect(acharItens('fr', CURRICULOS.fr.itens, 'J’adore les fruits du marché de Noël.')).toEqual(expect.arrayContaining(['fr.lex.fruits', 'fr.lex.marché']))
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Où est la pharmacie avec la croix verte ?')).toEqual(expect.arrayContaining(['fr.lex.pharmacie', 'fr.lex.croix-verte']))
    expect(acharItens('fr', CURRICULOS.fr.itens, 'Prenez ce médicament avec de l’eau.')).toEqual(expect.arrayContaining(['fr.lex.médicament', 'fr.lex.eau']))
    expect(acharItens('fr', CURRICULOS.fr.itens, 'J’étudie l’histoire à l’université, près du quai de la rivière.')).toEqual(expect.arrayContaining(['fr.lex.histoire', 'fr.lex.université', 'fr.lex.quai', 'fr.lex.rivière']))
  })
  it('cânone #645/#787: fr.licao.jogo-strasbourg-00 aponta roux, lucie e bastien na trilha sem alterar os assuntos (.can.) dos moradores', () => {
    const city = world.cities.strasbourg!.content
    const serve = servidoPor(city)
    const esperados: Record<string, string[]> = {
      roux: ['fr.lex.croissant', 'fr.lex.pain', 'fr.lex.café', 'fr.lex.four'],
      lucie: ['fr.lex.tarte-flambée', 'fr.lex.jus-de-pomme', 'fr.lex.dîner', 'fr.lex.table'],
      bastien: ['fr.lex.horloge', 'fr.lex.tram', 'fr.lex.cathédrale', 'fr.lex.apôtres'],
    }
    for (const [idNpc, lexIds] of Object.entries(esperados)) {
      const npc = city.npcs.find(n => n.id === idNpc)!
      for (const lexId of lexIds) {
        expect(npc.curriculo, `${idNpc} declara ${lexId}`).toContain(lexId)
        expect(serve.get(lexId), `${lexId} servido por ${idNpc}`).toContain(`strasbourg/morador:${idNpc}`)
      }
      // assuntos da conversa livre (src/main.ts) filtram apenas `.can.` — não são contaminados por `fr.lex.*`
      const assuntos = (npc.curriculo ?? []).filter(id => id.includes('.can.'))
      expect(assuntos.every(id => !id.startsWith('fr.lex.')), idNpc).toBe(true)
      expect(assuntos.length, idNpc).toBe(4)
    }
    const per = percursoDoIdioma(CURRICULOS.fr, new Map(), city)
    const l0 = per.licoes.find(l => l.id === 'fr.licao.jogo-strasbourg-00')!
    expect(l0.onde).toEqual(['strasbourg/morador:roux', 'strasbourg/morador:lucie', 'strasbourg/morador:bastien'])
    const html = renderTrilhaHtml(CURRICULOS.fr, new Map(), city)
    const blocoL0 = html.slice(html.indexOf('data-licao="fr.licao.jogo-strasbourg-00"'))
    expect(blocoL0).toContain('Onde praticar: Madame Roux, Lucie, Bastien')
    expect(conferirNorte(city, CURRICULOS.fr)).toEqual([])
  })
})
