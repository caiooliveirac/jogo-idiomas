// Testes unitários do avaliador de qualidade de conversa com juiz LLM (#819 / #941).
// 100% determinísticos: zero rede, zero chave paga.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lerPedido } from '../server/app.ts'
import { FICHAS } from '../src/content/conversa/index.ts'
import {
  CENARIOS_QUALIDADE,
  CRITERIOS_JUIZ,
  ErroSemChaveJuiz,
  avaliarDeterministico,
  contarVariacoesEnsino,
  executarBateria,
  extrairJsonJuiz,
  formatarComparativoMarkdown,
  formatarRelatorioMarkdown,
  julgarComLlm,
  parseArgs,
  selecionarCenarios,
} from './avaliar-conversa-qualidade.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPT = join(REPO_ROOT, 'scripts/avaliar-conversa-qualidade.mjs')
const temps: string[] = []

afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true })
})

function criarTempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'jogo-qualidade-'))
  temps.push(dir)
  return dir
}

function cenarioPorId(id: string) {
  const c = CENARIOS_QUALIDADE.find(x => x.id === id)
  if (!c) throw new Error(`Cenário não encontrado: ${id}`)
  return c
}

function turnoOk(
  id: string,
  entrada: string,
  falaOrigs: string[],
  extra: Record<string, unknown> = {},
) {
  return {
    id,
    entrada,
    resposta: {
      fala: falaOrigs.map(orig => ({ orig, rom: '', pt: orig })),
      sentido: entrada || 'abertura',
      entendeu: true,
      reformulacao: [],
      correcao: [],
      ensino: [
        {
          orig: 'Where is a good place near here?',
          rom: '',
          pt: 'Onde tem um bom lugar por aqui?',
          nota: 'Jeito natural de pedir recomendação perto de onde você está.',
        },
      ],
      sugestoes: [
        { orig: 'Is it far from here?', rom: '', pt: 'É longe daqui?' },
        { orig: 'What do you recommend?', rom: '', pt: 'O que você recomenda?' },
      ],
      lembrar: [],
      mencionadas: [],
      cumpridas: [],
      apelido: '',
      improvisos: [],
      assunto: 'conversa no bairro',
      acao: 'nenhuma',
      item: '',
      resolveu: [],
      ...extra,
    },
    metricas: { origem: 'api', latenciaMs: 1200, custoUsd: 0.01 },
  }
}

function turnosBonsRonan() {
  return [
    turnoOk('abertura', '', ['Hello there! Welcome to St Stephen’s Green. Enjoying the walk?'], {
      ensino: [],
      assunto: 'boas-vindas no parque',
    }),
    turnoOk(
      'comida',
      "What's good to eat around here?",
      [
        'Grand question! Five minutes away, Séamus has lovely tea in Merrion Square.',
        'Or walk down to The Liffey Lantern for warm Irish stew.',
      ],
      {
        ensino: [
          { orig: "What's good to eat around here?", rom: '', pt: 'O que tem de bom para comer por aqui?', nota: 'Bem natural na rua; versão mais simples: "Where can I eat near here?".' },
        ],
        assunto: 'onde comer perto do parque',
      },
    ),
    turnoOk(
      'trabalho',
      'How long have you worked here?',
      [
        'Over twenty years now, with the Office of Public Works.',
        'I look after the flowerbeds, the stone bridges and the trees.',
      ],
      {
        ensino: [
          { orig: 'How long have you worked here?', rom: '', pt: 'Há quanto tempo você trabalha aqui?', nota: 'Usamos Present Perfect ("have worked") para algo que começou no passado e continua.' },
        ],
        assunto: 'trabalho no parque',
      },
    ),
    turnoOk(
      'dublin',
      'What do you think of Dublin?',
      [
        'Dublin feels like a big village once you slow down.',
        'Sit on a green bench for ten minutes and watch the Georgian street wake up.',
      ],
      {
        ensino: [
          { orig: 'What do you think of…?', rom: '', pt: 'O que você acha de…?', nota: 'Ótimo jeito de pedir opinião; alternativa casual: "How do you like Dublin?".' },
        ],
        assunto: 'opinião sobre Dublin',
      },
    ),
    turnoOk(
      'pedido-pt',
      'Onde posso comer ou tomar um chá bom por aqui?',
      [
        'For a quiet cup of tea, try Merrion Square just east of the park.',
        'There are great cafés on South Great George’s Street too.',
      ],
      {
        ensino: [
          { orig: 'Where can I get a good cup of tea around here?', rom: '', pt: 'Onde posso tomar um bom chá por aqui?', nota: 'Outra opção prática: "Could you recommend a tea room nearby?".' },
        ],
        assunto: 'chá perto do parque',
      },
    ),
    turnoOk(
      'erro-iniciante',
      'Yesterday I go to the park and see many duck',
      [
        'Ah, lovely! Yesterday you went to the park and saw many ducks!',
        'Just remember: no white bread for them — oats or peas are much better.',
      ],
      {
        correcao: [
          {
            disse: 'Yesterday I go to the park and see many duck',
            natural: { orig: 'Yesterday I went to the park and saw many ducks', rom: '', pt: 'Ontem eu fui ao parque e vi muitos patos' },
            porque: 'Com "yesterday" usamos passado simples irregular (go → went, see → saw) e plural após "many" (ducks).',
            tipo: 'gramatica',
          },
        ],
        reformulacao: [{ orig: 'Yesterday I went to the park and saw many ducks.', rom: '', pt: 'Ontem eu fui ao parque e vi muitos patos.' }],
        ensino: [
          { orig: 'go → went · see → saw', rom: '', pt: 'fui · vi', nota: 'No passado simples em inglês, vários verbos comuns mudam de forma; após "many", o substantivo vai no plural (many ducks).' },
        ],
        assunto: 'passeio no parque ontem',
      },
    ),
  ]
}

function turnosBonsCiaran() {
  return [
    turnoOk('abertura', '', ['Hello. Welcome to Connolly Station. How can I help you today?'], {
      ensino: [],
      assunto: 'chegada à estação',
    }),
    turnoOk(
      'relatar-mala',
      'Excuse me, how can I report a lost green bag on platform two?',
      [
        'Lost and Found is right behind the ticket office.',
        'We already found a green bag from the ten fifteen Belfast train, initials E. D.',
      ],
      {
        ensino: [
          { orig: 'Could you tell me where Lost and Found is?', rom: '', pt: 'Poderia me dizer onde fica Achados e Perdidos?', nota: 'Registro formal de balcão para pedir ajuda na estação.' },
          { orig: 'Where do I report a lost bag?', rom: '', pt: 'Onde eu registro uma mala perdida?', nota: 'Jeito mais direto e casual usado por viajantes.' },
        ],
        assunto: 'mala verde plataforma 2',
      },
    ),
    turnoOk(
      'erro-mala',
      'I loose my green bag in platform two yesterday',
      [
        'Right, you lost your green bag on platform two yesterday.',
        'Give me your name and hotel so I can log it properly.',
      ],
      {
        correcao: [
          {
            disse: 'I loose my green bag in platform two yesterday',
            natural: { orig: 'I lost my green bag on platform two yesterday', rom: '', pt: 'Perdi minha mala verde na plataforma dois ontem' },
            porque: '"loose" (dois "o") significa folgado; o passado de "lose" (perder) é "lost", e para plataformas usamos "on platform two".',
            tipo: 'gramatica',
          },
        ],
        reformulacao: [{ orig: 'I lost my green bag on platform two yesterday.', rom: '', pt: 'Perdi minha mala verde na plataforma dois ontem.' }],
        ensino: [
          { orig: 'I lost my bag on platform two.', rom: '', pt: 'Perdi minha mala na plataforma dois.', nota: 'Passado direto para relatar perda: lose → lost; sempre "on platform two".' },
          { orig: 'I left my green bag on the train.', rom: '', pt: 'Esqueci minha mala verde no trem.', nota: 'Segunda forma muito usada em estações quando você deixou o objeto para trás.' },
        ],
        assunto: 'registro da mala perdida',
      },
    ),
    turnoOk(
      'resolucao-mala',
      'Thank you! I will register the green bag at Lost and Found with my name and hotel.',
      [
        'Grand, so! That is all logged behind the ticket office until ten tonight.',
        'Now that the bag is sorted, are you thinking of taking the DART up to Howth to see the sea?',
      ],
      {
        ensino: [
          { orig: 'Which platform for Howth?', rom: '', pt: 'Qual plataforma para Howth?', nota: 'Jeito rápido de perguntar o trem depois de resolver o balcão.' },
        ],
        acao: 'nenhuma',
        assunto: 'passeio de DART para Howth',
      },
    ),
  ]
}

function turnosBonsMaeve() {
  return [
    turnoOk('abertura', '', ['Hi! Welcome to Trinity College. Have you seen the Book of Kells yet?'], {
      ensino: [],
      assunto: 'Book of Kells',
    }),
    turnoOk(
      'monges',
      'Yes, I love it! What can you tell me about these monks?',
      [
        'A team of monks worked for years around the year 800, copying the four Gospels in Latin.',
        'My favourite detail? They even drew little cats and mice in the margins when they got distracted!',
      ],
      {
        ensino: [
          { orig: 'manuscript', rom: '', pt: 'manuscrito', nota: 'Vem do latim manus (mão) + scriptum (escrito): livro feito à mão.' },
        ],
        assunto: 'monges do Book of Kells',
      },
    ),
    turnoOk(
      'old-library',
      "That's fascinating! What else is special about the Old Library here?",
      [
        'The Long Room is nearly sixty-five metres long and holds thousands of ancient books.',
        'Trinity itself was founded in 1592 — the oldest university in Ireland.',
      ],
      {
        ensino: [
          { orig: 'the library', rom: '', pt: 'a biblioteca', nota: 'Falso cognato clássico: "library" é biblioteca; livraria em inglês é "bookshop".' },
        ],
        assunto: 'Long Room da Old Library',
      },
    ),
    turnoOk(
      'erro-comparativo',
      'I think this library is very more old than in my city',
      [
        'True, it is much older than most modern libraries!',
        'Are there historic libraries or universities in your city in Brazil?',
      ],
      {
        correcao: [
          {
            disse: 'very more old',
            natural: { orig: 'much older', rom: '', pt: 'muito mais antiga' },
            porque: 'Adjetivos curtos como "old" fazem comparativo com "-er" ("older"), e intensificamos com "much older", não "very more old".',
            tipo: 'gramatica',
          },
        ],
        ensino: [
          { orig: 'much older than…', rom: '', pt: 'muito mais antigo que…', nota: 'Use "much + adjetivo-er" para reforçar comparações (much older, much bigger).' },
        ],
        assunto: 'comparando bibliotecas',
      },
    ),
  ]
}

function turnosBonsEoin() {
  return [
    turnoOk('abertura', '', ['Hi there! Just taking a quick sketch of the doorways on Merrion Square.'], {
      ensino: [],
      assunto: 'Merrion Square',
    }),
    turnoOk(
      'mala-perdida',
      'Did you lose a green suitcase with the initials E. D. on the Belfast train?',
      [
        'Oh, thank goodness! Yes, E. D. is Eoin Duffy — I left it on the ten fifteen Enterprise from Belfast.',
        'There is even a Moore Street receipt and Niamh’s soda bread inside!',
      ],
      {
        ensino: [
          { orig: 'Thanks a million!', rom: '', pt: 'Muitíssimo obrigado!', nota: 'Expressão irlandesa super comum para agradecer com entusiasmo.' },
        ],
        sugestoes: [
          { orig: 'Ciarán has it at Connolly Station.', rom: '', pt: 'O Ciarán está com ela em Connolly Station.' },
          { orig: 'Do you go to Belfast often?', rom: '', pt: 'Você vai a Belfast com frequência?' },
        ],
        assunto: 'mala verde de Eoin',
      },
    ),
    turnoOk(
      'arquitetura-georgiana',
      'What makes the Georgian houses and doors in Merrion Square so special?',
      [
        'Look at the proportions: red brick walls and tall first-floor windows that get smaller higher up.',
        'Each colourful door has a semicircular glass fanlight to bring light into the hall.',
      ],
      {
        ensino: [
          { orig: 'fanlight', rom: '', pt: 'bandeira em leque (vidro sobre a porta)', nota: 'Marca registrada das portas georgianas do século XVIII em Dublin.' },
        ],
        sugestoes: [
          { orig: 'I love the colourful doors!', rom: '', pt: 'Adorei as portas coloridas!' },
          { orig: 'Who used to live on this square?', rom: '', pt: 'Quem morava nesta praça?' },
        ],
        assunto: 'arquitetura georgiana',
      },
    ),
    turnoOk(
      'rotina-trinity',
      'How do you manage working in Merrion Square by day and studying at Trinity at night?',
      [
        'It is busy, alright — office until six, then evening history class with Maeve at seven.',
        'At one o’clock I sneak over to Séamus’s bookshop to breathe and look at old drawings.',
      ],
      {
        ensino: [
          { orig: 'by day … at night', rom: '', pt: 'de dia … à noite', nota: 'Contraste natural para falar de rotina em dois turnos.' },
        ],
        sugestoes: [
          { orig: 'That sounds tiring but rewarding!', rom: '', pt: 'Parece cansativo, mas gratificante!' },
          { orig: 'What are you studying with Maeve?', rom: '', pt: 'O que você estuda com a Maeve?' },
        ],
        assunto: 'rotina entre escritório e Trinity',
      },
    ),
  ]
}

function turnosBonsFiona() {
  return [
    turnoOk('abertura', '', ['Hi! Lovely morning in St Stephen’s Green, isn’t it? This is Biscuit!'], {
      ensino: [],
      assunto: 'passeio com Biscuit',
    }),
    turnoOk(
      'rotina-biscuit',
      'Do you walk here in St Stephen’s Green with Biscuit every morning?',
      [
        'Every single day at nine! We usually chat with Rónán by the lake.',
        'When Biscuit lies on the grass, I sketch the stone bridges in my notebook.',
      ],
      {
        ensino: [
          { orig: 'every single day', rom: '', pt: 'todos os santo dias / todo dia sem falta', nota: 'Adiciona ênfase calorosa para falar de hábito diário.' },
        ],
        assunto: 'rotina no parque',
      },
    ),
    turnoOk(
      'dica-cafe',
      'Where can I get a nice coffee or cake near Grafton Street after walking here?',
      [
        'Walk straight out by the arch onto Grafton Street and turn down South King Street.',
        'There are cosy cafés there, or pop over to Merrion Square to say hello to Séamus.',
      ],
      {
        ensino: [
          { orig: 'pop over to…', rom: '', pt: 'dar um pulinho em…', nota: 'Verbo frasal muito natural na Irlanda e Reino Unido para uma visita rápida.' },
        ],
        assunto: 'cafés perto da Grafton Street',
      },
    ),
    turnoOk(
      'erro-cachorro',
      'In Brazil I have dog too, he like walk in park',
      [
        'Aw, lovely! You have a dog too, and he likes walking in the park!',
        'Biscuit would become his best friend straight away.',
      ],
      {
        correcao: [
          {
            disse: 'I have dog too, he like walk in park',
            natural: { orig: 'I have a dog too, and he likes walking in the park', rom: '', pt: 'Eu tenho um cachorro também, e ele gosta de passear no parque' },
            porque: 'Substantivo singular contável precisa de artigo ("a dog", "the park"), e com "he" o verbo no presente leva "-s" ("he likes walking").',
            tipo: 'gramatica',
          },
        ],
        ensino: [
          { orig: 'he likes walking / he likes to walk', rom: '', pt: 'ele gosta de caminhar', nota: 'Na 3ª pessoa (he/she/it) sempre colocamos "-s" no presente simples.' },
        ],
        assunto: 'cachorro no Brasil',
      },
    ),
  ]
}

function turnosBonsKenji() {
  return [
    turnoOk('abertura', '', ['いらっしゃいませ！二寧坂のコンビニへようこそ！'], {
      fala: [{ orig: 'いらっしゃいませ！二寧坂のコンビニへようこそ！', rom: 'Irasshaimase! Ninenzaka no konbini e yōkoso!', pt: 'Seja bem-vindo ao konbini da Ninenzaka!' }],
      ensino: [],
      assunto: 'boas-vindas no konbini',
    }),
    turnoOk('perguntas-caixa', 'O que vocês costumam perguntar no caixa de um konbini no Japão?', ['ふくろはいりますか？おべんとう、あたためますか？'], {
      fala: [
        { orig: 'レジでは三つよく聞きますよ！', rom: 'Reji de wa mittsu yoku kikimasu yo!', pt: 'No caixa fazemos três perguntas bem comuns!' },
        { orig: 'ふくろ、あたためますか、おはしです。', rom: 'Fukuro, atatamemasu ka, ohashi desu.', pt: 'Sacola, quer esquentar e hashi.' },
      ],
      ensino: [
        { orig: 'はい、おねがいします / いいえ、大丈夫です', rom: 'Hai, onegaishimasu / Īe, daijōbu desu', pt: 'Sim, por favor / Não, está tudo bem', nota: 'As duas respostas que salvam qualquer compra no caixa de konbini no Japão.' },
      ],
      assunto: 'perguntas no caixa do konbini',
    }),
    turnoOk('ninenzaka', 'Ninenzaka wa donna tokoro desu ka? Kono mise wa suki desu ka?', ['二寧坂は歴史がある静かな通りです。'], {
      fala: [
        { orig: '二寧坂は古い町並みがきれいなので、店の色も落ち着いたデザインです。', rom: 'Ninenzaka wa furui machinami ga kirei na node, mise no iro mo ochitsuita dezain desu.', pt: 'A Ninenzaka tem casario antigo lindo, então a fachada da loja também é discreta.' },
        { orig: '夕方の半額シールを貼る時間が一番たのしいですよ！', rom: 'Yūgata no hangaku shīru o haru jikan ga ichiban tanoshii desu yo!', pt: 'A hora de colar o adesivo de metade do preço no fim da tarde é a mais divertida!' },
      ],
      ensino: [
        { orig: '半額（はんがく）', rom: 'hangaku', pt: 'metade do preço (50% de desconto)', nota: 'Etiqueta clássica nos konbinis e mercados no fim da tarde em Kyoto.' },
      ],
      assunto: 'Ninenzaka e descontos',
    }),
    turnoOk('erro-particula', 'Watashi wa obentou ga kaimasu', ['おべんとうを買いますね！今あたためますか？'], {
      fala: [
        { orig: 'おべんとうを買いますね！五百円です。', rom: 'Obentō o kaimasu ne! Gohyakuyen desu.', pt: 'Vai levar uma marmita! São 500 ienes.' },
        { orig: 'あたためますか？', rom: 'Atatamemasu ka?', pt: 'Quer que eu esquente?' },
      ],
      correcao: [
        {
          disse: 'Watashi wa obentou ga kaimasu',
          natural: { orig: 'わたしは おべんとうを かいます', rom: 'Watashi wa obentō o kaimasu', pt: 'Eu vou comprar uma marmita' },
          porque: 'O objeto direto do verbo かいます (comprar) leva a partícula を (o), e não が (ga).',
          tipo: 'gramatica',
        },
      ],
      ensino: [
        { orig: 'おべんとうを かいます', rom: 'obentō o kaimasu', pt: 'comprar uma marmita', nota: 'Regra de A1: use を (o) depois do que você compra, come ou bebe (おちゃを のみます).' },
      ],
      assunto: 'comprando marmita',
    }),
  ]
}

describe('scripts/avaliar-conversa-qualidade.mjs — bateria de cenários', () => {
  it('referencia apenas cidades e NPCs existentes em FICHAS com idiomas consistentes', () => {
    expect(CENARIOS_QUALIDADE.length).toBeGreaterThanOrEqual(6)
    const ids = new Set<string>()
    for (const c of CENARIOS_QUALIDADE) {
      expect(ids.has(c.id)).toBe(false)
      ids.add(c.id)
      const ficha = FICHAS[c.cidade]?.[c.npc]
      expect(ficha, `Ficha ausente para ${c.cidade}/${c.npc}`).toBeDefined()
      expect(ficha.lang).toBe(c.lang)
      expect(c.turnos.length).toBeGreaterThanOrEqual(4)
    }

    // Cobre os 4 casos obrigatórios + pelo menos 2 ex-derivados (incluindo cidade fora de Dublin).
    expect(ids.has('dublin-ronan')).toBe(true)
    expect(ids.has('dublin-ciaran')).toBe(true)
    expect(ids.has('dublin-maeve')).toBe(true)
    expect(ids.has('dublin-eoin')).toBe(true)
    const exDerivados = CENARIOS_QUALIDADE.filter(c => c.exDerivado)
    expect(exDerivados.length).toBeGreaterThanOrEqual(4)
    expect(CENARIOS_QUALIDADE.some(c => c.cidade !== 'dublin' && c.exDerivado)).toBe(true)

    // Perguntas exatas exigidas no item F / T-20 / Safari mobile.
    const entradasRonan = cenarioPorId('dublin-ronan').turnos.map(t => t.entrada)
    expect(entradasRonan).toContain("What's good to eat around here?")
    expect(entradasRonan).toContain('How long have you worked here?')
    expect(entradasRonan).toContain('What do you think of Dublin?')
    expect(entradasRonan).toContain('Yesterday I go to the park and see many duck')
    expect(entradasRonan.some(e => /onde posso comer|ch[aá]/i.test(e))).toBe(true)

    const entradasCiaran = cenarioPorId('dublin-ciaran').turnos.map(t => t.entrada)
    expect(entradasCiaran).toContain('I loose my green bag in platform two yesterday')

    const entradasMaeve = cenarioPorId('dublin-maeve').turnos.map(t => t.entrada)
    expect(entradasMaeve).toContain('Yes, I love it! What can you tell me about these monks?')
  })

  it('seleciona cenários por id completo, npc curto e rejeita desconhecidos', () => {
    expect(selecionarCenarios([])).toHaveLength(CENARIOS_QUALIDADE.length)
    expect(selecionarCenarios(['ronan', 'dublin-ciaran']).map(c => c.id)).toEqual(['dublin-ronan', 'dublin-ciaran'])
    expect(selecionarCenarios(['kyoto/kenji']).map(c => c.id)).toEqual(['kyoto-kenji'])
    expect(() => selecionarCenarios(['inexistente'])).toThrow(/desconhecido/i)
  })
})

describe('avaliarDeterministico', () => {
  it('aprova todos os 6 diálogos bons (Rónán, Ciarán, Maeve, Eoin, Fiona e Kenji)', () => {
    const pares = [
      ['dublin-ronan', turnosBonsRonan()],
      ['dublin-ciaran', turnosBonsCiaran()],
      ['dublin-maeve', turnosBonsMaeve()],
      ['dublin-eoin', turnosBonsEoin()],
      ['dublin-fiona', turnosBonsFiona()],
      ['kyoto-kenji', turnosBonsKenji()],
    ] as const

    for (const [id, turnos] of pares) {
      const res = avaliarDeterministico(cenarioPorId(id), turnos)
      expect(res.falhas, `Falhas inesperadas em ${id}: ${JSON.stringify(res.falhas)}`).toEqual([])
      expect(res.aprovado).toBe(true)
    }
  })

  it('reprova Rónán quando volta ao pato em pergunta sobre comida ou trabalho', () => {
    const ruim = turnosBonsRonan()
    ruim[1] = turnoOk('comida', "What's good to eat around here?", ['Hello! This is the lake. Look at the ducks!'], {
      assunto: 'patos no lago',
    })
    const res = avaliarDeterministico(cenarioPorId('dublin-ronan'), ruim)
    expect(res.aprovado).toBe(false)
    expect(res.falhas.some(f => f.codigo === 'retorno-pato' && f.turnoId === 'comida')).toBe(true)
  })

  it('reprova Maeve quando repete as duas falas antigas dos monges/manuscrito', () => {
    const ruim = turnosBonsMaeve()
    ruim[1] = turnoOk(
      'monges',
      'Yes, I love it! What can you tell me about these monks?',
      ['Brilliant! The monks wrote it by hand, you know.', 'Do you like the manuscript?'],
    )
    const res = avaliarDeterministico(cenarioPorId('dublin-maeve'), ruim)
    expect(res.aprovado).toBe(false)
    const proibidas = res.falhas.filter(f => f.codigo === 'fala-proibida')
    expect(proibidas.length).toBe(2)
  })

  it('reprova Eoin quando repete "Is it at the station?" e devolve sugestões my name is / i am from', () => {
    const ruim = turnosBonsEoin()
    ruim[1] = turnoOk(
      'mala-perdida',
      'Did you lose a green suitcase with the initials E. D. on the Belfast train?',
      ['Is it at the station?'],
      {
        sugestoes: [
          { orig: 'My name is Caio.', rom: '', pt: 'Meu nome é Caio.' },
          { orig: 'I am from Brazil.', rom: '', pt: 'Sou do Brasil.' },
        ],
      },
    )
    const res = avaliarDeterministico(cenarioPorId('dublin-eoin'), ruim)
    expect(res.aprovado).toBe(false)
    expect(res.falhas.some(f => f.codigo === 'fala-proibida')).toBe(true)
    expect(res.falhas.some(f => f.codigo === 'sugestoes-desconexas')).toBe(true)
  })

  it('reprova Ciarán quando encerra cedo, omite 2 variações em ensino ou não corrige/explica o erro', () => {
    const ruim = turnosBonsCiaran()
    // Apenas 1 variação no turno 1
    ruim[1] = turnoOk(
      'relatar-mala',
      'Excuse me, how can I report a lost green bag on platform two?',
      ['Go to Lost and Found behind the ticket office.'],
      {
        ensino: [{ orig: 'Lost and Found', rom: '', pt: 'Achados e perdidos', nota: 'Fica atrás da bilheteria.' }],
      },
    )
    // Sem correção nem regra no turno 2
    ruim[2] = turnoOk(
      'erro-mala',
      'I loose my green bag in platform two yesterday',
      ['Okay, I will write that down.'],
      {
        correcao: [],
        ensino: [{ orig: 'platform two', rom: '', pt: 'plataforma dois', nota: 'Curto.' }],
      },
    )
    // Encerra cedo no turno 3
    ruim[3] = turnoOk(
      'resolucao-mala',
      'Thank you! I will register the green bag at Lost and Found with my name and hotel.',
      ['Grand. Safe travels!'],
      { acao: 'despedir' },
    )

    const res = avaliarDeterministico(cenarioPorId('dublin-ciaran'), ruim)
    expect(res.aprovado).toBe(false)
    const codigos = new Set(res.falhas.map(f => f.codigo))
    expect(codigos.has('variacoes-ensino-insuficientes')).toBe(true)
    expect(codigos.has('correcao-ausente')).toBe(true)
    expect(codigos.has('regra-erro-ausente')).toBe(true)
    expect(codigos.has('encerramento-precoce')).toBe(true)
  })

  it('reprova repetição consecutiva, teto de balões (>4 ou 0), ensino ausente e modo local', () => {
    const cenario = cenarioPorId('dublin-fiona')
    const ruim = turnosBonsFiona()
    // Turno 2 repete quase literalmente o turno 1
    ruim[2] = turnoOk(
      'dica-cafe',
      'Where can I get a nice coffee or cake near Grafton Street after walking here?',
      [
        'Every single day at nine! We usually chat with Rónán by the lake.',
        'When Biscuit lies on the grass, I sketch the stone bridges in my notebook.',
      ],
      { ensino: [] },
    )
    // Turno 3 viola teto de balões (5 balões) e cai em modo local
    ruim[3] = {
      ...turnoOk(
        'erro-cachorro',
        'In Brazil I have dog too, he like walk in park',
        ['One.', 'Two.', 'Three.', 'Four.', 'Five.'],
      ),
      metricas: { origem: 'local', motivoLocal: 'teto-diario', latenciaMs: 12, custoUsd: 0 },
    }

    const res = avaliarDeterministico(cenario, ruim)
    expect(res.aprovado).toBe(false)
    const codigos = new Set(res.falhas.map(f => f.codigo))
    expect(codigos.has('repeticao-consecutiva')).toBe(true)
    expect(codigos.has('ensino-ausente')).toBe(true)
    expect(codigos.has('baloes-fora-teto')).toBe(true)
    expect(codigos.has('modo-local')).toBe(true)
  })

  it('conta corretamente variações distintas no canal ensino', () => {
    expect(contarVariacoesEnsino([])).toBe(0)
    expect(
      contarVariacoesEnsino([
        { orig: 'Where is platform two?', rom: '', pt: 'Onde fica a plataforma dois?', nota: 'Pergunta simples.' },
      ]),
    ).toBe(1)
    expect(
      contarVariacoesEnsino([
        {
          orig: 'Could you tell me which platform? / Which platform for Howth?',
          rom: '',
          pt: 'Qual plataforma?',
          nota: 'Formal e casual.',
        },
      ]),
    ).toBe(2)
    expect(
      contarVariacoesEnsino([
        {
          orig: 'I lost my green bag.',
          rom: '',
          pt: 'Perdi minha mala verde.',
          nota: 'Também muito natural na estação: "I left my bag on the train".',
        },
      ]),
    ).toBe(2)
    // Itens duplicados não inflam a contagem de variações
    expect(
      contarVariacoesEnsino([
        { orig: 'Where is platform two?', rom: '', pt: 'Onde fica a plataforma dois?', nota: 'Curto.' },
        { orig: 'Where is platform two!', rom: '', pt: 'Onde fica a plataforma dois!', nota: 'Repetido.' },
      ]),
    ).toBe(1)
  })
})

describe('julgarComLlm (mockado, sem rede)', () => {
  it('faz parse de JSON válido puro e aprova quando todos os critérios são >= 2', async () => {
    const create = vi.fn().mockResolvedValue({
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            relevancia: 3,
            naoRepeticao: 3,
            novidadeUtil: 3,
            ensinoLigadoAConversa: 2,
            continuidadeAposResolucao: 3,
            falhas: [],
            resumo: 'Rónán respondeu às perguntas reais com detalhes concretos do bairro e corrigiu o erro do passado.',
            aprovado: true,
          }),
        },
      ],
      usage: { input_tokens: 900, output_tokens: 140 },
    })

    const res = await julgarComLlm(
      {
        cenario: cenarioPorId('dublin-ronan'),
        turnos: turnosBonsRonan(),
        ficha: FICHAS.dublin.ronan,
      },
      { cliente: { messages: { create } }, modelo: 'claude-teste-juiz' },
    )

    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0][0].model).toBe('claude-teste-juiz')
    expect(create.mock.calls[0][0].messages[0].content).toContain('Rónán Walsh')
    expect(res.aprovado).toBe(true)
    expect(res.media).toBe(2.8)
    for (const c of CRITERIOS_JUIZ) expect(res[c]).toBeGreaterThanOrEqual(2)
    expect(res.uso).toEqual({ inputTokens: 900, outputTokens: 140 })
  })

  it('faz parse de JSON dentro de bloco markdown ```json ... ```', async () => {
    const create = vi.fn().mockResolvedValue({
      content: [
        {
          type: 'text',
          text: 'Segue a avaliação:\n```json\n{\n  "relevancia": 3,\n  "naoRepeticao": 2,\n  "novidadeUtil": 3,\n  "ensinoLigadoAConversa": 3,\n  "continuidadeAposResolucao": 3,\n  "falhas": [],\n  "resumo": "Ciarán entregou duas variações e manteve a conversa viva.",\n  "aprovado": true\n}\n```',
        },
      ],
    })

    const res = await julgarComLlm(
      { cenario: cenarioPorId('dublin-ciaran'), turnos: turnosBonsCiaran() },
      { cliente: { messages: { create } } },
    )

    expect(res.aprovado).toBe(true)
    expect(res.ensinoLigadoAConversa).toBe(3)
    expect(res.continuidadeAposResolucao).toBe(3)
  })

  it('reprova quando algum critério crítico fica abaixo de 2 mesmo se o modelo marcar aprovado=true', async () => {
    const create = vi.fn().mockResolvedValue({
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            relevancia: 1,
            naoRepeticao: 2,
            novidadeUtil: 2,
            ensinoLigadoAConversa: 2,
            continuidadeAposResolucao: 2,
            falhas: [],
            resumo: 'Fugiu da pergunta sobre comida.',
            aprovado: true,
          }),
        },
      ],
    })

    const res = await julgarComLlm(
      { cenario: cenarioPorId('dublin-ronan'), turnos: turnosBonsRonan() },
      { cliente: { messages: { create } } },
    )

    expect(res.aprovado).toBe(false)
    expect(res.falhas.length).toBeGreaterThan(0)
    expect(res.falhas[0]).toContain('relevancia=1')
  })

  it('falha com erro limpo (ErroSemChaveJuiz) quando chamado sem cliente e sem ANTHROPIC_API_KEY', async () => {
    const anterior = process.env.ANTHROPIC_API_KEY
    delete process.env.ANTHROPIC_API_KEY
    try {
      await expect(
        julgarComLlm({ cenario: cenarioPorId('dublin-ronan'), turnos: turnosBonsRonan() }, { apiKey: '' }),
      ).rejects.toBeInstanceOf(ErroSemChaveJuiz)
    } finally {
      if (anterior !== undefined) process.env.ANTHROPIC_API_KEY = anterior
    }
  })

  it('rejeita saída não-JSON em extrairJsonJuiz', () => {
    expect(() => extrairJsonJuiz('texto sem json nenhum')).toThrow(/JSON/i)
  })
})

describe('formatarComparativoMarkdown e formatarRelatorioMarkdown', () => {
  function montarExecucaoSimulada(rotulo: string, aprovado: boolean, ids: string[]) {
    const mapaTurnosBons: Record<string, ReturnType<typeof turnosBonsRonan>> = {
      'dublin-ronan': turnosBonsRonan(),
      'dublin-ciaran': turnosBonsCiaran(),
      'dublin-maeve': turnosBonsMaeve(),
      'dublin-eoin': turnosBonsEoin(),
      'dublin-fiona': turnosBonsFiona(),
      'kyoto-kenji': turnosBonsKenji(),
    }

    const cenarios = ids.map(id => {
      const c = cenarioPorId(id)
      const turnos = aprovado
        ? mapaTurnosBons[id]
        : c.turnos.map((t, i) =>
            i === 0
              ? turnoOk(t.id, t.entrada, ['Hello!'], { ensino: [] })
              : turnoOk(
                  t.id,
                  t.entrada,
                  id === 'dublin-ronan'
                    ? ['Hello! This is the lake. Look at the ducks.']
                    : id === 'dublin-maeve'
                      ? ['Brilliant! The monks wrote it by hand, you know.', 'Do you like the manuscript?']
                      : id === 'dublin-eoin'
                        ? ['Is it at the station?']
                        : ['Sorry, I am busy.'],
                  {
                    ensino: [],
                    correcao: [],
                    acao: id === 'dublin-ciaran' && i === c.turnos.length - 1 ? 'despedir' : 'nenhuma',
                    sugestoes: id === 'dublin-eoin'
                      ? [{ orig: 'My name is Caio.', rom: '', pt: 'Meu nome é Caio.' }]
                      : [],
                  },
                ),
          )
      const deterministico = avaliarDeterministico(c, turnos)
      const juiz = aprovado
        ? {
            modelo: 'claude-opus-5-5',
            relevancia: 3,
            naoRepeticao: 3,
            novidadeUtil: 3,
            ensinoLigadoAConversa: 3,
            continuidadeAposResolucao: 3,
            media: 3,
            falhas: [],
            resumo: 'Conversa viva, concreta e com ensino ligado ao turno.',
            aprovado: true,
          }
        : {
            modelo: 'claude-opus-5-5',
            relevancia: 0,
            naoRepeticao: 0,
            novidadeUtil: 0,
            ensinoLigadoAConversa: 0,
            continuidadeAposResolucao: 1,
            media: 0.2,
            falhas: ['Repetiu fala antiga sem responder à pergunta.'],
            resumo: 'Resposta repetitiva e desconexa da pergunta.',
            aprovado: false,
          }

      return {
        cenario: {
          id: c.id,
          titulo: c.titulo,
          cidade: c.cidade,
          npc: c.npc,
          lang: c.lang,
          exDerivado: Boolean(c.exDerivado),
          resumoCenario: c.resumoCenario,
        },
        turnos,
        deterministico,
        juiz,
        aprovado: deterministico.aprovado && juiz.aprovado,
        metricas: { custoTurnosUsd: 0.04, latenciaMediaMs: 1100, turnosLocais: 0 },
      }
    })

    const aprovados = cenarios.filter(c => c.aprovado).length
    return {
      rotulo,
      url: `http://127.0.0.1:${aprovado ? 4182 : 4181}`,
      nivel: 'A1',
      semJuiz: false,
      modeloJuiz: 'claude-opus-5-5',
      saude: { modelo: 'claude-opus-5-5', regras: aprovado ? 'conversa-2026.12.16' : 'conversa-2026.12.13' },
      cenarios,
      resumo: {
        totalCenarios: cenarios.length,
        aprovados,
        reprovados: cenarios.length - aprovados,
        aprovado: aprovados === cenarios.length,
        totalFalhasCriticas: cenarios.reduce((s, c) => s + c.deterministico.falhasCriticas, 0),
        totalTurnosLocais: 0,
        custoTotalUsd: 0.24,
        mediaJuizGeral: aprovado ? 3 : 0.2,
      },
    }
  }

  it('produz tabela resumida e de 3 a 5 exemplos legíveis antes × depois prontos para a issue #819', () => {
    const todosIds = CENARIOS_QUALIDADE.map(c => c.id)
    const antes = montarExecucaoSimulada('antes', false, todosIds)
    const depois = montarExecucaoSimulada('depois', true, todosIds)

    const md5 = formatarComparativoMarkdown(antes, depois)
    expect(md5).toContain('# Comparativo de qualidade da conversa: Antes × Depois (#819)')
    expect(md5).toContain('## Tabela resumida')
    expect(md5).toContain('| Turno / Jogador | Antes | Depois |')
    expect(md5).toContain('Look at the ducks')
    expect(md5).toContain('The Liffey Lantern')
    const exemplos5 = md5.match(/^### Exemplo \d+:/gm) ?? []
    expect(exemplos5.length).toBe(5)

    // Respeita limite mínimo de 3 exemplos quando solicitado maxExemplos=3
    const md3 = formatarComparativoMarkdown(antes, depois, { maxExemplos: 3 })
    const exemplos3 = md3.match(/^### Exemplo \d+:/gm) ?? []
    expect(exemplos3.length).toBe(3)

    // Relatório individual também formata com clareza
    const mdUnico = formatarRelatorioMarkdown(depois)
    expect(mdUnico).toContain('# Avaliação de qualidade da conversa — APROVADO')
    expect(mdUnico).toContain('dublin/ronan')
    expect(mdUnico).toContain('kyoto/kenji')
  })
})

describe('executarBateria (HTTP mockado) e CLI sem rede', () => {
  it('executa /saude, /conta e /conversa/turno propagando cookie, gera payloads válidos para lerPedido e aprova com juiz mockado', async () => {
    const cookiesRecebidos: string[] = []
    const pedidosEnviados: Record<string, unknown>[] = []
    const turnosRonan = turnosBonsRonan()
    let idx = 0

    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      const u = String(url)
      if (u.endsWith('/saude')) {
        return new Response(JSON.stringify({ ok: true, info: { modelo: 'claude-opus-5-5', regras: 'conversa-2026.12.16', apiConfigurada: true } }), { status: 200 })
      }
      if (u.endsWith('/conta')) {
        return new Response(JSON.stringify({ ok: true, conta: 'c1' }), {
          status: 200,
          headers: { 'set-cookie': 'sessao=abc123; Path=/; HttpOnly' },
        })
      }
      if (u.endsWith('/conversa/turno')) {
        const hdrs = (init?.headers ?? {}) as Record<string, string>
        cookiesRecebidos.push(hdrs.cookie ?? '')
        if (typeof init?.body === 'string') pedidosEnviados.push(JSON.parse(init.body))
        const t = turnosRonan[idx++]
        return new Response(
          JSON.stringify({ ok: true, resultado: { turno: 't1', resposta: t.resposta, metricas: t.metricas, erros: { novos: [], acertou: [] }, repetido: false } }),
          { status: 200 },
        )
      }
      return new Response('not found', { status: 404 })
    })

    const clienteJuiz = {
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [{
            type: 'text',
            text: JSON.stringify({
              relevancia: 3, naoRepeticao: 3, novidadeUtil: 3, ensinoLigadoAConversa: 3, continuidadeAposResolucao: 3,
              falhas: [], resumo: 'Excelente.', aprovado: true,
            }),
          }],
        }),
      },
    }

    const res = await executarBateria({
      url: 'http://127.0.0.1:4181/',
      cenarios: [cenarioPorId('dublin-ronan')],
      nivel: 'A1',
      semJuiz: false,
      clienteJuiz,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    expect(res.resumo.aprovado).toBe(true)
    expect(cookiesRecebidos).toHaveLength(turnosRonan.length)
    expect(cookiesRecebidos.every(c => c === 'sessao=abc123')).toBe(true)
    expect(pedidosEnviados).toHaveLength(turnosRonan.length)
    for (const ped of pedidosEnviados) {
      const validado = lerPedido(ped)
      expect(typeof validado, `Payload rejeitado por server/app.ts lerPedido: ${String(validado)}`).toBe('object')
    }
    expect(clienteJuiz.messages.create).toHaveBeenCalledTimes(1)
  })

  it('parseArgs interpreta todas as flags da CLI', () => {
    const a = parseArgs([
      '--antes-url', 'http://127.0.0.1:4181',
      '--depois-url=http://127.0.0.1:4182',
      '--cenario', 'ronan,ciaran',
      '--nivel', 'a2',
      '--json', 'saida.json',
      '--markdown',
      '--sem-juiz',
    ])
    expect(a.erro).toBeNull()
    expect(a.antesUrl).toBe('http://127.0.0.1:4181')
    expect(a.depoisUrl).toBe('http://127.0.0.1:4182')
    expect(a.cenarios).toEqual(['ronan', 'ciaran'])
    expect(a.nivel).toBe('A2')
    expect(a.json).toBe(true)
    expect(a.jsonArquivo).toBe('saida.json')
    expect(a.markdown).toBe(true)
    expect(a.markdownArquivo).toBeNull()
    expect(a.semJuiz).toBe(true)
  })

  it('CLI --help funciona (exit 0) e documenta flags e variáveis de ambiente', () => {
    const proc = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' })
    expect(proc.status).toBe(0)
    expect(proc.stdout).toContain('--url')
    expect(proc.stdout).toContain('--antes-url')
    expect(proc.stdout).toContain('--depois-url')
    expect(proc.stdout).toContain('--cenario')
    expect(proc.stdout).toContain('--nivel')
    expect(proc.stdout).toContain('--json')
    expect(proc.stdout).toContain('--markdown')
    expect(proc.stdout).toContain('--sem-juiz')
    expect(proc.stdout).toContain('ANTHROPIC_API_KEY')
    expect(proc.stdout).toContain('JUIZ_MODELO')
  })

  it('CLI sai com erro claro (exit 1) quando ANTHROPIC_API_KEY está ausente sem --sem-juiz', () => {
    const envSemChave = { ...process.env }
    delete envSemChave.ANTHROPIC_API_KEY
    const proc = spawnSync(process.execPath, [SCRIPT, '--url', 'http://127.0.0.1:4181'], {
      encoding: 'utf8',
      env: envSemChave,
    })
    expect(proc.status).toBe(1)
    expect(proc.stderr).toContain('ANTHROPIC_API_KEY')
    expect(proc.stderr).toContain('--sem-juiz')
  })

  it('CLI formata comparativo via --antes-json e --depois-json sem rede e reflete aprovação do depois no exit code', () => {
    const dir = criarTempDir()
    const antesArq = join(dir, 'antes.json')
    const depoisArq = join(dir, 'depois.json')
    const outMd = join(dir, 'comparativo.md')

    const c = cenarioPorId('dublin-ronan')
    const antesPayload = {
      url: 'http://antes',
      saude: { modelo: 'claude-opus-5-5', regras: 'conversa-2026.12.13' },
      cenarios: [{
        cenario: { id: c.id, titulo: c.titulo, cidade: c.cidade, npc: c.npc, lang: c.lang, exDerivado: true, resumoCenario: c.resumoCenario },
        turnos: c.turnos.map(t => turnoOk(t.id, t.entrada, ['Look at the ducks!'], { ensino: [] })),
        deterministico: { aprovado: false, falhasCriticas: 4, falhas: [{ codigo: 'retorno-pato', mensagem: 'Voltou ao pato.' }] },
        juiz: null,
        aprovado: false,
      }],
      resumo: { totalCenarios: 1, aprovados: 0, reprovados: 1, aprovado: false, totalFalhasCriticas: 4, totalTurnosLocais: 0, mediaJuizGeral: null },
    }
    const depoisPayload = {
      url: 'http://depois',
      saude: { modelo: 'claude-opus-5-5', regras: 'conversa-2026.12.16' },
      cenarios: [{
        cenario: { id: c.id, titulo: c.titulo, cidade: c.cidade, npc: c.npc, lang: c.lang, exDerivado: true, resumoCenario: c.resumoCenario },
        turnos: turnosBonsRonan(),
        deterministico: avaliarDeterministico(c, turnosBonsRonan()),
        juiz: null,
        aprovado: true,
      }],
      resumo: { totalCenarios: 1, aprovados: 1, reprovados: 0, aprovado: true, totalFalhasCriticas: 0, totalTurnosLocais: 0, mediaJuizGeral: null },
    }
    writeFileSync(antesArq, JSON.stringify(antesPayload), 'utf8')
    writeFileSync(depoisArq, JSON.stringify(depoisPayload), 'utf8')

    const proc = spawnSync(
      process.execPath,
      [SCRIPT, '--antes-json', antesArq, '--depois-json', depoisArq, '--markdown', outMd],
      { encoding: 'utf8' },
    )
    expect(proc.status).toBe(0)
    const md = readFileSync(outMd, 'utf8')
    expect(md).toContain('Comparativo de qualidade da conversa')
    expect(md).toContain('Look at the ducks!')
    expect(md).toContain('The Liffey Lantern')

    // Quando o "depois" está reprovado, a CLI retorna exit code 1.
    const procFalha = spawnSync(
      process.execPath,
      [SCRIPT, '--antes-json', antesArq, '--depois-json', antesArq, '--markdown'],
      { encoding: 'utf8' },
    )
    expect(procFalha.status).toBe(1)
    expect(procFalha.stdout).toContain('Ainda reprovado')
  })
})
