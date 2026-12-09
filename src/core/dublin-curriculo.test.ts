// Currículo A1–B1 de inglês (Dublin), suporte EN na conversa, régua léxica e catálogo das 30 experiências (#680).
// Zona da cidade Dublin: tudo concentrado aqui, sem editar testes gerais de outras cidades.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CURRICULOS, NORTE_COBRADO, curriculoDe, itemCurriculo } from '../content/curriculo/index.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { DUBLIN_CATALOGO } from '../content/dublin-catalogo.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'
import { ID_CURRICULO, contemFragmento, fragmentosDoItem, licoesDe, progressoLicoes, validarCurriculo } from './curriculo.ts'
import { lerFreq, lerLemas, postoDe } from './lexico.ts'
import { nomeIdioma as nomeIdiomaPacote } from './pacote-cidade.ts'
import { validateContentPurity } from './validar-conteudo.ts'
import { SAUDACAO_LOCAL, fracaoNativa, nomeIdioma, parecePortuguesBr } from './conversa/escrita.ts'
import { IDIOMAS_CONVERSA } from './conversa/idiomas/index.ts'
import { respostaLocal } from './conversa/local.ts'
import { acharItens, memoriaVazia } from './conversa/motor.ts'
import { sistemaEstavel } from './conversa/prompt.ts'
import type { Ficha } from './conversa/tipos.ts'

const ROOT = process.cwd()

const FICHA_DUBLIN: Ficha = {
  id: 'aoife',
  nome: 'Aoife',
  cidade: 'Dublin',
  lang: 'en',
  quem: 'Atendente de pub e café perto de Temple Bar',
  personalidade: 'Acolhedora, prática e bem-humorada',
  jeitoDeFalar: 'Inglês irlandês cotidiano de Dublin, frases claras sem caricatura',
  cadencia: 'perguntador',
  humor: 'Leve e direto',
  motivo: 'Gosta de ajudar quem acabou de chegar a Dublin',
  gostos: ['Chá preto forte', 'Sessões de fiddle à noite'],
  opinioes: ['Pão de bicarbonato fresco ganha de qualquer coisa'],
  relacoes: ['Conhece os feirantes da Moore Street'],
  fatos: ['Trabalha perto da Ha’penny Bridge', 'Vende chá, Irish stew e soda bread'],
  improvisavel: ['O clima do dia em Dublin'],
  desconhece: ['Horários de voos internacionais'],
  curiosidades: ['De onde o jogador veio'],
  rotina: { manha: 'Prepara chá e pão', tarde: 'Atende o almoço', noite: 'Escuta música ao vivo' },
  encontros: [],
  objetos: [
    { orig: 'a cup of tea', rom: '', pt: 'uma xícara de chá', nota: 'Chá preto servido bem quente.' },
    { orig: 'Irish stew', rom: '', pt: 'ensopado irlandês', nota: 'Prato tradicional com legumes.' },
    { orig: 'soda bread', rom: '', pt: 'pão irlandês de bicarbonato', nota: 'Feito com farinha integral e leitelho.' },
    { orig: 'fresh vegetables', rom: '', pt: 'legumes frescos', nota: 'Trazidos cedo da Moore Street.' },
    { orig: 'a suitcase', rom: '', pt: 'uma mala de viagem', nota: 'Mala de couro marrom.' },
  ],
  oferece: [
    { item: 'tea', pt: 'uma xícara de chá', preco: 350, exige: ['en.lex.tea'] },
    { item: 'irish-stew', pt: 'ensopado irlandês', preco: 1250, exige: ['en.lex.irish-stew'] },
    { item: 'soda-bread', pt: 'pão de bicarbonato', preco: 400, exige: ['en.lex.soda-bread'] },
  ],
  local: {
    saudacao: [{ orig: 'Hello! Lovely to see you.', rom: '', pt: 'Olá! Que bom ver você.' }],
    retorno: [{ orig: 'Welcome back! How are you?', rom: '', pt: 'Que bom ter você de volta! Como vai?' }],
    despedida: [{ orig: 'Cheers, see you soon!', rom: '', pt: 'Valeu, até breve!' }],
    obrigado: [{ orig: "You're grand, no worries!", rom: '', pt: 'Por nada, tranquilo!' }],
    naoEntendi: [{ orig: "No worries! I'll say it slower.", rom: '', pt: 'Sem problemas! Vou falar mais devagar.' }],
    pergunta: [{ orig: 'Would you like a cup of tea?', rom: '', pt: 'Você gostaria de uma xícara de chá?' }],
    outro: [{ orig: 'Grand! Tell me more.', rom: '', pt: 'Ótimo! Me conte mais.' }],
  },
}

const localEn = (entrada: string, turno = 0, ficha: Ficha = FICHA_DUBLIN) =>
  respostaLocal({ ficha, memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: curriculoEn.itens })

describe('currículo de inglês A1–B1 (Dublin)', () => {
  it('passa em validarCurriculo, está registrado em CURRICULOS e não entra em NORTE_COBRADO ainda', () => {
    expect(validarCurriculo(curriculoEn)).toEqual([])
    expect(CURRICULOS.en).toBe(curriculoEn)
    expect(curriculoDe('en')).toBe(curriculoEn)
    expect(NORTE_COBRADO).not.toContain('dublin')
    expect(ID_CURRICULO.test('en.can.cumprimentar')).toBe(true)
    expect(ID_CURRICULO.test('en.lex.soda-bread')).toBe(true)
    expect(ID_CURRICULO.test('en.lex.soda bread')).toBe(false)
  })

  it('cobre A1, A2 e B1, as 6 habilidades e todos os tipos (can, gram, pron, hab, lex)', () => {
    const niveis = new Set(curriculoEn.itens.map(i => i.nivel))
    expect([...niveis].sort()).toEqual(['A1', 'A2', 'B1'])

    const habilidades = new Set(curriculoEn.itens.flatMap(i => i.habilidades))
    expect([...habilidades].sort()).toEqual(['escrita', 'escuta', 'fala', 'gramatica', 'leitura', 'vocabulario'])

    const tipos = new Set(curriculoEn.itens.map(i => i.tipo))
    for (const t of ['can', 'gram', 'pron', 'hab', 'lex'] as const) expect(tipos.has(t), t).toBe(true)

    for (const p of curriculoEn.itens.filter(i => i.tipo === 'pron' || i.tipo === 'hab')) {
      expect(p.foraDoChat, p.id).toBe(true)
    }
  })

  it('expõe todos os itens can, gram e lex estáveis prometidos para t3 e t4', () => {
    const cans = [
      'en.can.cumprimentar', 'en.can.apresentar-se', 'en.can.pedir-ajuda', 'en.can.pedir-direcoes',
      'en.can.pedir-comida', 'en.can.preco', 'en.can.negociar', 'en.can.descrever-objeto',
      'en.can.horarios-trem', 'en.can.rotina', 'en.can.preferencias', 'en.can.convite-estudo',
      'en.can.musica-evento', 'en.can.contar-passado', 'en.can.comparar-opcoes', 'en.can.explicar-procedencia',
      'en.can.dar-opiniao', 'en.can.orientar-parque', 'en.can.agradecer-despedir', 'en.can.confirmar-pista',
    ]
    const grams = [
      'en.gram.to-be', 'en.gram.present-simple', 'en.gram.can-could', 'en.gram.there-is-are',
      'en.gram.prepositions-place', 'en.gram.past-simple', 'en.gram.comparatives', 'en.gram.going-to-will',
      'en.gram.present-perfect', 'en.gram.conditionals-b1',
    ]
    const lexs = [
      'en.lex.tea', 'en.lex.irish-stew', 'en.lex.soda-bread', 'en.lex.vegetables',
      'en.lex.suitcase', 'en.lex.ticket', 'en.lex.platform', 'en.lex.postcard',
      'en.lex.map', 'en.lex.guidebook', 'en.lex.manuscript', 'en.lex.fiddle',
      'en.lex.bridge', 'en.lex.door', 'en.lex.watch', 'en.lex.book',
    ]
    for (const id of [...cans, ...grams, ...lexs]) {
      const it = itemCurriculo(id)
      expect(it, id).toBeTruthy()
      expect(it?.formas?.length, id).toBeGreaterThan(0)
    }
    // Singular e plural em todos os en.lex.*
    for (const id of lexs) {
      const it = itemCurriculo(id)!
      expect(it.formas!.length, id).toBeGreaterThanOrEqual(2)
      expect(it.pt, id).toBeTruthy()
    }
  })

  it('associações a exame são honestas (interpretacao: true em can/gram/pron; false só nas 4 provas Cambridge fora do chat)', () => {
    const diretas = curriculoEn.itens.flatMap(i => (i.exames ?? []).filter(e => !e.interpretacao).map(e => ({ i, e })))
    expect(diretas).toHaveLength(4)
    expect(diretas.map(({ e }) => e.secao)).toEqual(['Listening', 'Reading', 'Writing', 'Speaking'])
    for (const { i, e } of diretas) {
      expect(i.tipo).toBe('hab')
      expect(i.foraDoChat).toBe(true)
      expect(e.exame).toBe('Cambridge')
    }
  })

  it('gera lições A1, A2 e B1 na ordem e avança progressoLicoes ao recuperar 80%', () => {
    const ls = licoesDe(curriculoEn)
    const cefr = ls.filter(l => l.fonte === 'cefr-cv-2020')
    expect(cefr).toHaveLength(10)
    expect(cefr.map(l => l.nivel)).toEqual(['A1', 'A1', 'A1', 'A1', 'A2', 'A2', 'A2', 'B1', 'B1', 'B1'])
    expect(cefr[0].id).toBe('en.licao.cefr-cv-2020-01')
    expect(cefr[9].id).toBe('en.licao.cefr-cv-2020-10')

    const lexLicao = ls.find(l => l.id === 'en.licao.jogo-dublin-00')
    expect(lexLicao?.itens).toHaveLength(curriculoEn.itens.filter(i => i.tipo === 'lex').length)

    expect(progressoLicoes(curriculoEn, {}).proxima).toBe(cefr[0].id)
    const p = progressoLicoes(curriculoEn, Object.fromEntries(cefr[0].itens.map(id => [id, 'recuperado' as const])))
    expect(p.licoes[0].estado).toBe('firme')
    expect(p.proxima).toBe(cefr[1].id)
  })

  it('adere às listas-alvo en-a1.json e en-a2.json e não dispara falso positivo em português', () => {
    const a1 = JSON.parse(readFileSync(join(ROOT, 'src/content/lista-alvo/en-a1.json'), 'utf8')) as { palavras: { l: string; alt?: string[] }[] }
    const a2 = JSON.parse(readFileSync(join(ROOT, 'src/content/lista-alvo/en-a2.json'), 'utf8')) as { palavras: { l: string; alt?: string[] }[] }
    const termos = (lista: { palavras: { l: string; alt?: string[] }[] }) =>
      new Set(lista.palavras.flatMap(p => [p.l.toLowerCase(), ...(p.alt ?? []).map(a => a.toLowerCase())]))
    const setA1 = termos(a1)
    const setA2 = termos(a2)

    for (const it of curriculoEn.itens) {
      for (const ref of it.fontes.filter(f => f.fonte === 'lista-alvo-en')) {
        const alvo = ref.secao === 'en-a1.json' ? setA1 : setA2
        const lema = it.id.split('.')[2]
        const bate = alvo.has(lema) || (it.formas ?? []).some(f => alvo.has(f.toLowerCase()))
        expect(bate, `${it.id} em ${ref.secao}`).toBe(true)
      }
    }

    for (const frasePt of [
      'quero um chá e uma água com soda, por favor',
      'como eu digo relógio em inglês?',
      'onde fica a ponte e a porta da estação?',
      'eu gosto de livro antigo e mapa da cidade',
      'onde fica o lago, o banco e o canteiro de flores do parque?',
      'meu cachorro perdeu a coleira vermelha e a guia perto do arco',
      'escrevi no caderno sobre o rio e as casas antigas',
      'gosto de partitura, arco de violino e balança de feira',
      'meu caderno de desenhos tem aquarelas da cidade',
      'vou andar de bike e de bicicleta pelas quays perto do muro do cais',
    ]) {
      expect(acharItens('en', curriculoEn.itens, frasePt).filter(id => id.startsWith('en.lex.')), frasePt).toEqual([])
    }
    expect(acharItens('en', curriculoEn.itens, 'Could I get a cup of tea and some soda bread?')).toEqual(
      expect.arrayContaining(['en.can.pedir-comida', 'en.lex.tea', 'en.lex.soda-bread']),
    )
    expect(acharItens('en', curriculoEn.itens, 'Two train tickets for platform two, please.')).toEqual(
      expect.arrayContaining(['en.lex.ticket', 'en.lex.platform']),
    )
    expect(acharItens('en', curriculoEn.itens, 'Cross the bridge over the river and go through the arch.')).toEqual(
      expect.arrayContaining(['en.lex.bridge', 'en.lex.river', 'en.lex.arch']),
    )
    expect(acharItens('en', curriculoEn.itens, 'I found a small red collar and a dog lead behind the green bench next to the lake and the flowerbed.')).toEqual(
      expect.arrayContaining(['en.lex.red-collar', 'en.lex.lead', 'en.lex.bench', 'en.lex.lake', 'en.lex.flowerbed']),
    )
    expect(acharItens('en', curriculoEn.itens, 'I drew the Georgian door in my notebook.')).toEqual(
      expect.arrayContaining(['en.lex.door', 'en.lex.notebook']),
    )
    expect(acharItens('en', curriculoEn.itens, 'He placed the fiddle bow beside the tune sheet and the scales.')).toEqual(
      expect.arrayContaining(['en.lex.fiddle', 'en.lex.bow', 'en.lex.tune-sheet', 'en.lex.scales']),
    )
    expect(acharItens('en', curriculoEn.itens, 'She brought her sketchbook and watercolours on her bicycle along the quay wall.')).toEqual(
      expect.arrayContaining(['en.lex.sketchbook', 'en.lex.watercolours', 'en.lex.bicycle', 'en.lex.quay-wall']),
    )
    // Proteção de palavra inteira: nenhum fragmento casa colado
    for (const it of curriculoEn.itens) for (const f of fragmentosDoItem(it)) {
      expect(contemFragmento(`${f.trim()}x`, f), `${it.id}: ${f}`).toBe(false)
    }
  })
})

describe('suporte EN no núcleo, escrita, prompt e conversa local', () => {
  it('registra en em pacote-cidade, escrita, SAUDACAO_LOCAL e IDIOMAS_CONVERSA com euro (€)', () => {
    expect(nomeIdiomaPacote('en')).toBe('inglês')
    expect(nomeIdioma('en')).toBe('inglês')
    expect(SAUDACAO_LOCAL.en).toBe('Hello')
    expect(IDIOMAS_CONVERSA.en).toBeTruthy()
    expect(IDIOMAS_CONVERSA.en.dicas?.naoErros).toMatch(/apóstrofo/)
    expect(IDIOMAS_CONVERSA.en.dicas?.naoErros).toMatch(/US\/UK/)
    const sys = sistemaEstavel(FICHA_DUBLIN)
    expect(sys).toContain('3,50 €')
    expect(sys).toContain('12,50 €')
    expect(sys).toContain('inglês irlandês')
    expect(sys).toContain('I don’t understand')
  })

  it('fracaoNativa("en") distingue inglês (inclusive termos de Dublin) de português', () => {
    expect(fracaoNativa('en', 'Could I get a cup of tea, please?')).toBeGreaterThan(0.7)
    expect(fracaoNativa('en', 'Sorry, where is Ha’penny Bridge?')).toBeGreaterThan(0.5)
    expect(fracaoNativa('en', 'Thanks a million, that is grand!')).toBeGreaterThan(0.7)
    expect(parecePortuguesBr('Could I get a cup of tea, please?', 'en')).toBe(false)
    expect(parecePortuguesBr('Where is the platform?', 'en')).toBe(false)
    expect(parecePortuguesBr('como eu peço um chá em inglês?', 'en')).toBe(true)
    expect(parecePortuguesBr('quero uma soda por favor', 'en')).toBe(true)
    expect(parecePortuguesBr('onde fica o mercado da cidade?', 'en')).toBe(true)
  })

  it('modo local EN trata saudação, nome, pedido, objeto, não entendi, agradecimento e despedida', () => {
    // Saudações
    for (const s of ['Hello!', 'Good morning', 'Good afternoon', 'Good evening', 'How are you?', "How's it going?", 'Hows it going']) {
      expect(localEn(s).sentido, s).toBe('cumprimentou')
    }

    // Nome (e rejeição via NAO_NOME_EN)
    for (const [frase, esperado] of [
      ['My name is Caio', 'Caio'],
      ["My name's Ana", 'Ana'],
      ["I'm Lucas", 'Lucas'],
      ['I am Sofia', 'Sofia'],
    ] as const) {
      const r = localEn(frase)
      expect(r.sentido, frase).toBe('disse o nome')
      expect(r.fala[0].orig).toContain(esperado)
      expect(r.lembrar[0].texto).toBe(`o jogador se chama ${esperado}`)
    }
    for (const naoNome of ["I'm Brazilian", 'I am Irish', "I'm Teacher", "I'm Tired", "I'm Grand", "I'm Sorry", "I'm a student"]) {
      expect(localEn(naoNome).sentido, naoNome).not.toBe('disse o nome')
    }

    // Pedido de compra (com e sem apóstrofo, e Cheers/Thanks com pedido ativo)
    const rPed0 = localEn('Could I get a cup of tea, please?', 0)
    expect(rPed0.acao).toBe('oferecer_item')
    expect(rPed0.item).toBe('tea')
    expect(rPed0.fala[0].orig).toMatch(/^Here you go: /)

    const rPed1 = localEn('Id like Irish stew please', 1)
    expect(rPed1.acao).toBe('oferecer_item')
    expect(rPed1.item).toBe('irish-stew')
    expect(rPed1.fala[0].orig).toMatch(/^Here you go: /)

    const rPedCheers = localEn('A cup of tea, cheers', 0)
    expect(rPedCheers.acao).toBe('oferecer_item')
    expect(rPedCheers.item).toBe('tea')

    const rPedSorry = localEn('Sorry, could I have soda bread?', 0)
    expect(rPedSorry.acao).toBe('oferecer_item')
    expect(rPedSorry.item).toBe('soda-bread')

    // Pergunta de objeto (singular vs plural)
    const rObjSing = localEn("What's a suitcase?")
    expect(rObjSing.fala[0].orig).toBe('This is a suitcase.')
    expect(rObjSing.ensino).toHaveLength(1)

    const rObjPl = localEn('What are fresh vegetables?')
    expect(rObjPl.fala[0].orig).toBe('These are fresh vegetables.')

    const rObjHow = localEn('How do you say Irish stew?')
    expect(rObjHow.fala[0].orig).toBe('This is Irish stew.')

    // Não entendi (com e sem apóstrofo; Sorry/Pardon curtos)
    for (const n of ["I don't understand", 'I dont understand', 'Sorry?', 'Pardon?', 'Again please', 'Slower please']) {
      expect(localEn(n).sentido, n).toBe('não entendeu')
    }

    // Agradecimento (sem pedido ativo)
    for (const a of ['Thank you', 'Thanks', 'Thanks a million', 'Cheers!']) {
      expect(localEn(a).sentido, a).toBe('agradeceu')
    }

    // Despedida (inclusive Cheers quando despedida)
    for (const d of ['Goodbye', 'Bye', 'See you!', 'Cheers, bye', 'Cheers then']) {
      const r = localEn(d)
      expect(r.sentido, d).toBe('despedida')
      expect(r.acao, d).toBe('despedir')
    }
  })

  it('não quebra o comportamento de de/fr/ja/zh/arz no modo local', () => {
    const baseFicha = (lang: string): Ficha => ({ ...FICHA_DUBLIN, lang, oferece: [], objetos: [{ orig: 'test', rom: '', pt: 'teste', nota: 'n' }] })
    expect(respostaLocal({ ficha: baseFicha('de'), memoria: memoriaVazia(), entrada: 'Guten Tag', turno: 0, sugestoes: [], itens: [] }).sentido).toBe('cumprimentou')
    expect(respostaLocal({ ficha: baseFicha('fr'), memoria: memoriaVazia(), entrada: 'Bonjour', turno: 0, sugestoes: [], itens: [] }).sentido).toBe('cumprimentou')
    expect(respostaLocal({ ficha: baseFicha('fr'), memoria: memoriaVazia(), entrada: 'Au revoir', turno: 0, sugestoes: [], itens: [] }).acao).toBe('despedir')
    expect(respostaLocal({ ficha: baseFicha('ja'), memoria: memoriaVazia(), entrada: 'こんにちは', turno: 0, sugestoes: [], itens: [] }).sentido).toBe('cumprimentou')
    expect(respostaLocal({ ficha: baseFicha('zh'), memoria: memoriaVazia(), entrada: '你好', turno: 0, sugestoes: [], itens: [] }).sentido).toBe('cumprimentou')
    expect(respostaLocal({ ficha: baseFicha('arz'), memoria: memoriaVazia(), entrada: 'ازيك', turno: 0, sugestoes: [], itens: [] }).sentido).toBe('cumprimentou')
    // Padrão exclusivo de EN ("Cheers") não vira agradecimento em alemão ou francês
    expect(respostaLocal({ ficha: baseFicha('de'), memoria: memoriaVazia(), entrada: 'Cheers', turno: 0, sugestoes: [], itens: [] }).sentido).not.toBe('agradeceu')
    expect(respostaLocal({ ficha: baseFicha('fr'), memoria: memoriaVazia(), entrada: 'Cheers', turno: 0, sugestoes: [], itens: [] }).sentido).not.toBe('agradeceu')
  })
})

describe('régua léxica de inglês (scripts/dados/)', () => {
  it('lê freq-en.txt, lemas-en.txt e regua/en.json com nomes de Dublin e referência A1–B1', () => {
    const freq = lerFreq(readFileSync(join(ROOT, 'scripts/dados/freq-en.txt'), 'utf8'))
    const lemas = lerLemas(readFileSync(join(ROOT, 'scripts/dados/lemas-en.txt'), 'utf8'))
    const regua = lerRegua()

    expect(freq.size).toBeGreaterThan(2500)
    expect(lemas.lema.length).toBeGreaterThan(1200)
    expect(lemas.lema.length).toBe(lemas.classe.length)

    // Palavras funcionais, contrações e termos cotidianos de Dublin com posto dentro da faixa
    for (const w of ['the', 'be', 'and', 'could', 'would', 'don', 're', 've', 'tea', 'stew', 'ticket', 'platform', 'bridge', 'door', 'cheers', 'grand', 'lovely', 'colour', 'centre']) {
      const r = postoDe(freq, w)
      expect(r, w).toBeDefined()
      expect(r!, w).toBeLessThanOrEqual(2000)
    }

    // Nomes próprios de Dublin e referência A1/A2/B1 na régua
    expect(regua.nomes.en).toEqual(expect.arrayContaining([
      'Dublin', 'Liffey', 'Connolly', 'Trinity', 'Kells', 'Merrion', 'Grafton', 'Moore', 'Temple', 'Stephen',
      'Wicklow', 'Howth', 'Guinness', 'Jameson', 'Beckett', 'Croke', 'Ciarán', 'Aoife', 'Niamh', 'Pádraig',
      'Maeve', 'Declan', 'Orla', 'Séamus', 'Fiona', 'Rónán', 'Siobhán', 'Eoin', 'Aisling', 'Colin',
      'Ireland', 'Irish', 'DART', 'Luas', 'Freiburg', 'Strasbourg',
    ]))
    expect(regua.referencia.en).toMatchObject({ A1: expect.any(String), A2: expect.any(String), B1: expect.any(String) })
  })
})

describe('catálogo das 30 experiências de Dublin', () => {
  it('respeita pureza de src/content/ (sem DOM, rede ou API paga)', () => {
    const src = readFileSync(join(ROOT, 'src/content/dublin-catalogo.ts'), 'utf8')
    expect(validateContentPurity('src/content/dublin-catalogo.ts', src)).toEqual([])
    const curSrc = readFileSync(join(ROOT, 'src/content/curriculo/en.ts'), 'utf8')
    expect(validateContentPurity('src/content/curriculo/en.ts', curSrc)).toEqual([])
  })

  it('lista exatamente 30 experiências (1 a 30), com 8 jogáveis em centro-estacao e 22 catalogadas com fatos vs ficção', () => {
    expect(DUBLIN_CATALOGO).toHaveLength(30)
    expect(DUBLIN_CATALOGO.map(e => e.numero)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    expect(new Set(DUBLIN_CATALOGO.map(e => e.id)).size).toBe(30)

    const jogaveis = DUBLIN_CATALOGO.filter(e => e.status === 'jogavel')
    const catalogadas = DUBLIN_CATALOGO.filter(e => e.status === 'catalogada')
    expect(jogaveis).toHaveLength(8)
    expect(catalogadas).toHaveLength(22)
    expect(jogaveis.map(e => e.numero)).toEqual([1, 3, 4, 6, 7, 8, 9, 10])
    for (const j of jogaveis) expect(j.recorte, j.id).toBe('centro-estacao')

    // Book of Kells (#2) e Grafton Street (#5) explicitamente catalogados em centro-estacao sem fachada vazia
    const kells = DUBLIN_CATALOGO.find(e => e.numero === 2)!
    expect(kells.status).toBe('catalogada')
    expect(kells.recorte).toBe('centro-estacao')
    expect(kells.motivoStatus).toMatch(/Trinity/i)

    const grafton = DUBLIN_CATALOGO.find(e => e.numero === 5)!
    expect(grafton.status).toBe('catalogada')
    expect(grafton.recorte).toBe('centro-estacao')
    expect(grafton.motivoStatus).toMatch(/eixo vivo|fachadas vazias/i)

    for (const e of DUBLIN_CATALOGO) {
      expect(e.nome.trim().length, e.id).toBeGreaterThan(2)
      expect(e.tema.trim().length, e.id).toBeGreaterThan(2)
      expect(e.motivoStatus.trim().length, e.id).toBeGreaterThan(20)
      expect(e.cefrAlvo.length, e.id).toBeGreaterThan(0)
      expect(e.fatosReais.length, e.id).toBeGreaterThan(0)
      expect(e.ficcaoDoJogo.length, e.id).toBeGreaterThan(0)
      expect(e.fontesInstitucionais.length, e.id).toBeGreaterThan(0)
      for (const f of e.fontesInstitucionais) {
        expect(f.url, `${e.id}: ${f.nome}`).toMatch(/^https:\/\//)
      }
    }
  })
})
