// Currículo progressivo de inglês A1–B1 (Dublin, #680).
// Sequência comunicativa baseada nos descritores do CEFR Companion Volume (CoE 2020), calibrada por nível
// com referência ao English Profile (Cambridge / CEFR A1–B1) e às listas-alvo versionadas (en-a1.json, en-a2.json).
// Os objetivos comunicativos, exemplos em inglês irlandês natural (sem caricatura) e associações a exame são
// adaptação nossa (interpretacao: true), salvo os nomes oficiais das quatro provas Cambridge nos itens `hab`.
import type { CurriculoIdioma, NivelCurriculo, RefExame } from '../../core/curriculo.ts'
import type { Skill } from '../../core/pedagogia.ts'
import { item, montar, type Licao } from './_montar.ts'

const cefr = (nivel: NivelCurriculo, secao: string): RefExame => ({ exame: 'CEFR', nivel, secao, interpretacao: true })
const cambridge = (nivel: 'A2 Key' | 'B1 Preliminary', secao: string, interpretacao = true): RefExame => ({
  exame: 'Cambridge', nivel, secao, interpretacao,
})

const exameCan = (nivel: NivelCurriculo) => (hs: Skill[]): RefExame[] => {
  const out: RefExame[] = []
  if (hs.includes('escuta')) out.push(cefr(nivel, 'Listening comprehension'))
  if (hs.includes('fala')) out.push(cefr(nivel, 'Spoken interaction'))
  if (hs.includes('leitura')) out.push(cefr(nivel, 'Reading comprehension'))
  if (hs.includes('escrita')) out.push(cefr(nivel, 'Written production'))
  if (nivel === 'A2' && hs.includes('fala')) out.push(cambridge('A2 Key', 'Speaking', true))
  if (nivel === 'B1' && hs.includes('fala')) out.push(cambridge('B1 Preliminary', 'Speaking', true))
  return out
}

const a1: Licao[] = [
  {
    secao: 'Module 1 (Arrivals & Greetings)',
    can: [
      ['cumprimentar', 'fe', 'Cumprimentar e iniciar conversa em Dublin',
        ['hello', 'hiya', 'good morning', 'good afternoon', 'good evening', 'how are you', "how's it going", 'nice to meet you'], undefined, true],
      ['apresentar-se', 'few', 'Apresentar-se dizendo nome, origem e ocupação',
        ['my name is', "i'm from", 'i am from', 'i live in', 'i am a student', "i'm a student"], undefined, true],
      ['nacionalidade', 'few', 'Dizer origem e nacionalidade em conversa cotidiana',
        ['i am from', "i'm from", 'brazil', 'brazilian', 'ireland', 'irish'], undefined, true],
      ['agradecer-despedir', 'fe', 'Agradecer com naturalidade e despedir-se',
        ['thank you', 'thanks a million', 'cheers', 'goodbye', 'see you', 'take care', 'have a lovely day'], undefined, true],
    ],
    gram: [
      ['to-be', 'Verbo to be no presente (afirmativa, negativa e pergunta)',
        ['i am', 'you are', 'it is', 'they are', 'we are', 'are you', "it's"]],
    ],
  },
  {
    secao: 'Module 2 (Getting Around & Connolly Station)',
    can: [
      ['pedir-ajuda', 'fe', 'Pedir ajuda, repetição ou fala mais lenta',
        ["i don't understand", 'could you repeat', 'slower please', 'can you help me', 'could you help me', 'excuse me', 'sorry'], undefined, true],
      ['pedir-direcoes', 'fel', 'Perguntar e entender direções pela cidade',
        ["sorry, where's", 'where is', 'how do i get to', 'turn left', 'turn right', 'straight ahead', 'across the bridge'], undefined, true],
      ['localizar', 'fel', 'Localizar plataformas, marcos e endereços no bairro',
        ['where is', "where's", 'over there', 'platform two', 'across the square'], undefined, true],
      ['horarios-trem', 'felw', 'Consultar horários, bilhetes e plataformas na estação',
        ['what time is the train', 'next train', 'which platform', 'return ticket', 'single ticket', 'platform two', 'connolly station'], undefined, true],
      ['horas', 'felw', 'Perguntar e dizer horas e horários de funcionamento ou partida',
        ['what time', "o'clock", 'at eight', 'half past', 'starts at'], undefined, true],
    ],
    gram: [
      ['can-could', 'Pedidos educados e capacidade com can / could',
        ['can i have', 'could i get', 'could i have', 'can you help', 'could you tell me']],
      ['prepositions-place', 'Preposições de lugar para situar pessoas e marcos',
        ['next to', 'in front of', 'across from', 'near the', 'behind the', 'between the', 'at the station']],
    ],
  },
  {
    secao: 'Module 3 (Food, Markets & Everyday Objects)',
    can: [
      ['pedir-comida', 'fel', 'Pedir comida e bebida em pub, café ou mercado',
        ['please', 'can i have', 'could i get', 'could i have', "i'd like", 'i would like', 'a cup of tea', 'irish stew', 'soda bread'], undefined, true],
      ['comprar-alimentos', 'fel', 'Comprar alimentos e produtos em feiras e bancas',
        ["i'll take", 'i will take', 'i want to buy', 'a bag of', 'a loaf of'], undefined, true],
      ['escolher-prato', 'fe', 'Escolher pratos e bebidas no balcão ou cardápio',
        ["i'll have", 'i will have', 'what do you have', 'for me please'], undefined, true],
      ['preco', 'fel', 'Perguntar, entender e conferir preços em euro',
        ['how much is', 'how much are', 'that comes to', 'euro fifty', 'in cash', 'by card', 'keep the change'], undefined, true],
      ['descrever-objeto', 'felw', 'Descrever objetos por cor, tamanho e detalhe',
        ['brown suitcase', 'pocket watch', 'small bag', 'blue tag', 'it looks old', 'made of leather', 'heavy bag']],
    ],
    gram: [
      ['there-is-are', 'Existência e localização com there is / there are',
        ['there is', "there's", 'there are', 'is there', 'are there']],
    ],
  },
  {
    secao: 'Module 4 (Routine, Preferences & Parks)',
    can: [
      ['rotina', 'few', 'Falar da rotina diária e horários habituais',
        ['every morning', 'every day', 'usually', 'i work at', 'i walk to', 'in the evening', 'at the weekend']],
      ['preferencias', 'fe', 'Expressar gostos, preferências e escolhas simples',
        ['i like', 'i love', 'i prefer', "i don't like", 'my favourite', 'sounds lovely', "that's grand"]],
      ['orientar-parque', 'fel', 'Combinar encontro e orientar-se em parques e praças',
        ['by the pond', 'near the gate', 'on the bench', 'around the park', 'meet at the green', 'feed the ducks']],
    ],
    gram: [
      ['present-simple', 'Present Simple para rotinas, fatos e perguntas com do / does',
        ['i work', 'she plays', 'he lives', 'do you like', "i don't know", 'does it open']],
    ],
  },
]

const a2: Licao[] = [
  {
    secao: 'Module 5 (Markets, Budgeting & Comparisons)',
    can: [
      ['negociar', 'fe', 'Negociar preços, quantidades e orçamento no mercado',
        ['my budget is', 'too expensive', 'a better price', 'two for five', 'a fair deal', 'could you do', 'what about four'], undefined, true],
      ['comparar-opcoes', 'felw', 'Comparar alternativas por preço, distância ou qualidade',
        ['cheaper than', 'closer than', 'faster than', 'more comfortable', 'better than', 'the best option', 'not as far as']],
      ['descrever', 'felw', 'Descrever cor, idade, material e origem de objetos',
        ['it is blue', "it's blue", 'it is old', "it's old", 'it is from', 'from the 1950s']],
    ],
    gram: [
      ['comparatives', 'Comparativos e superlativos para avaliar escolhas',
        ['cheaper than', 'older than', 'more interesting than', 'better than', 'the best', 'the closest']],
    ],
  },
  {
    secao: 'Module 6 (Invitations, Music & Local Plans)',
    can: [
      ['convite-estudo', 'few', 'Fazer, aceitar ou recusar convites de estudo e encontro',
        ['would you like to', 'are you free', 'shall we meet', 'study group', 'sounds great', "i'd love to", 'maybe later']],
      ['musica-evento', 'fel', 'Conversar sobre música, sessões de pub e eventos locais',
        ['live music', 'trad session', 'starts at eight', 'plays the fiddle', 'favourite tune', 'great atmosphere', 'folk song']],
      ['relacoes', 'fe', 'Falar de vizinhos, amigos e relações do bairro',
        ['neighbour', 'neighbours', 'my friend', 'lives next door', 'my granny']],
    ],
    gram: [
      ['going-to-will', 'Planos e decisões futuras com be going to e will',
        ['going to', "i'm going to", "i'll meet", 'will start', 'we are going to', "it'll be"]],
    ],
  },
  {
    secao: 'Module 7 (Past Events & Following Clues)',
    can: [
      ['contar-passado', 'few', 'Relatar acontecimentos passados e trajetos recentes',
        ['yesterday', 'yesterday i', 'last night', 'i left', 'i left it', 'i went', 'i was', 'i saw someone', 'she went to', 'we arrived at', 'i forgot my']],
      ['confirmar-pista', 'felw', 'Conferir pistas, recibos e informações para resolver um problema',
        ['check the receipt', 'according to', 'matches the description', 'belongs to', 'lost property', 'left on platform', 'that confirms']],
    ],
    gram: [
      ['past-simple', 'Past Simple (verbos regulares e irregulares) para narrar fatos',
        ['i saw', 'i left', 'did you see', 'was here', 'were there', 'she told me', 'we found']],
    ],
  },
]

const b1: Licao[] = [
  {
    secao: 'Module 8 (Heritage & Provenance)',
    can: [
      ['explicar-procedencia', 'felw', 'Explicar origem, história e procedência de objetos ou lugares',
        ['has been here since', 'dates back to', 'passed down from', 'comes from', 'used to belong to', 'originally made in', 'the story behind']],
      ['opiniao', 'few', 'Dar opinião sobre livros, museus e lugares visitados',
        ['i think', 'in my opinion', 'worth seeing', "it's beautiful"]],
      ['justificar-opiniao', 'few', 'Justificar opiniões apresentando motivos e causas',
        ['because', 'that is why', 'the reason is', 'since it']],
    ],
    gram: [
      ['present-perfect', 'Present Perfect para experiências e continuidade com since / for',
        ['have you ever', 'has been', 'have lived', "i've never", "i've just", 'since last year', 'for ten years']],
    ],
  },
  {
    secao: 'Module 9 (Opinions & Travel Decisions)',
    can: [
      ['dar-opiniao', 'few', 'Expressar e justificar opiniões sobre cultura, cidade e escolhas',
        ['in my opinion', 'i think that', 'from my point of view', 'the main reason is', 'on the other hand', 'i agree with', 'it depends on']],
      ['planejar-viagem', 'felw', 'Planejar deslocamentos, conexões e alternativas de viagem',
        ['if we take the', 'in case of delay', 'worth visiting', 'book in advance', 'direct train', 'change at connolly'], undefined, true],
      ['viagem', 'felw', 'Falar sobre planos de passeio e excursões de um dia',
        ['day trip', 'i am going to', "i'm going to", 'plan to visit'], undefined, true],
      ['transporte', 'fel', 'Escolher e combinar meios de transporte urbano e regional',
        ['by train', 'the dart', 'by bus', 'on foot', 'by bike'], undefined, true],
    ],
    gram: [
      ['conditionals-b1', 'Condicionais (1ª e 2ª) para hipóteses, conselhos e planos',
        ['if you take', 'if it rains', 'if we had', 'would rather', 'unless you', 'if i were']],
    ],
  },
  {
    secao: 'Module 10 (Clarifying & Recommendations)',
    can: [
      ['mediar-mal-entendido', 'fe', 'Esclarecer mal-entendidos e resumir combinados com polidez',
        ['what i meant was', 'just to be sure', 'so you mean', 'let me check', 'no worries at all', 'fair enough']],
      ['pedir-recomendacao', 'fel', 'Pedir e dar recomendações sobre lugares, rotas e experiências',
        ['would you recommend', 'what do you suggest', 'worth seeing', 'any tips for', 'where should i']],
    ],
    gram: [
      ['relative-clauses', 'Orações relativas com who, which e where para detalhar pessoas e lugares',
        ['the person who', 'the place where', 'the bridge which', 'someone who', 'a pub where']],
    ],
  },
]

const refProfile = (nivel: NivelCurriculo) => ({
  fonte: 'english-profile',
  secao: `CEFR ${nivel}`,
  nota: 'referência de nível e progressão, adaptação nossa',
})

const provaCambridge = (slug: string, titulo: string, habilidade: Skill, secao: string, nivel: 'A2 Key' | 'B1 Preliminary', nivelCur: NivelCurriculo, ordem: number) =>
  item('en', 'hab', slug, {
    titulo, nivel: nivelCur, ordem, habilidades: [habilidade],
    fontes: [{ fonte: 'cambridge-a2-b1', secao: `${nivel} · 4 modalidades`, nota: secao }],
    exames: [cambridge(nivel, secao, false)], foraDoChat: true,
  })

/** Objetos/itens da conversa livre de Dublin (consumidos por t3 e t4), com singular e plural nas `formas`
 *  e sem falsos positivos em português (ex.: "soda bread", nunca "soda" solto). Seção sem dígito para
 *  agrupar todos em `en.licao.jogo-dublin-00` sem interferir nos 10 módulos CEFR. */
const lexDublin: [string, string[], string, NivelCurriculo, number, string, string?][] = [
  ['tea', ['tea', 'a tea', 'a cup of tea', 'a pot of tea', 'two teas', 'teas', 'cup of tea', 'cups of tea', 'pot of tea'], 'chá', 'A1', 1, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['irish-stew', ['irish stew', 'an irish stew', 'the irish stew', 'stew', 'a stew', 'the stew', 'stews', 'bowl of irish stew'], 'ensopado irlandês (Irish stew)', 'A1', 2, 'conversa livre · objetos de Dublin'],
  ['soda-bread', ['soda bread', 'a soda bread', 'the soda bread', 'a loaf of soda bread', 'brown bread', 'brown soda bread', 'soda breads', 'loaf of soda bread', 'loaves of soda bread'], 'pão irlandês de bicarbonato (soda bread)', 'A1', 3, 'conversa livre · objetos de Dublin'],
  ['vegetables', ['vegetables', 'veg', 'the vegetables', 'some vegetables', 'a bag of vegetables', 'vegetable', 'fresh vegetables'], 'legumes e verduras', 'A1', 4, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['suitcase', ['suitcase', 'the suitcase', 'a suitcase', 'my suitcase', 'suitcases', 'luggage'], 'mala de viagem', 'A1', 5, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['ticket', ['ticket', 'tickets', 'train ticket', 'train tickets', 'return ticket'], 'bilhete (de trem)', 'A1', 6, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['platform', ['platform', 'the platform', 'platform one', 'platform two', 'platform three', 'platforms'], 'plataforma (de estação)', 'A1', 7, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['postcard', ['postcard', 'a postcard', 'the postcard', 'postcards', 'two postcards'], 'cartão-postal', 'A1', 8, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['map', ['map', 'a map', 'the map', 'old map', 'an old map', 'vintage map', 'the old map', 'maps', 'city map', 'dublin map'], 'mapa', 'A1', 9, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['guidebook', ['guidebook', 'a guidebook', 'the guidebook', 'pocket guide', 'a pocket guide', 'the pocket guide', 'guide book', 'guidebooks', 'guide books'], 'guia de viagem', 'A2', 10, 'conversa livre · objetos de Dublin'],
  ['manuscript', ['manuscript', 'the manuscript', 'a manuscript', 'manuscripts'], 'manuscrito', 'B1', 11, 'conversa livre · objetos de Dublin'],
  ['fiddle', ['fiddle', 'the fiddle', 'a fiddle', 'fiddles'], 'violino tradicional irlandês (fiddle)', 'A2', 12, 'conversa livre · objetos de Dublin'],
  ['bridge', ['bridge', 'a bridge', 'the bridge', 'bridges', 'footbridge', 'the white bridge'], 'ponte', 'A1', 13, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['door', ['door', 'the door', 'doors', 'the doors', 'red door', 'georgian door', 'georgian doors'], 'porta (georgiana)', 'A1', 14, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['watch', ['watch', 'watches', 'pocket watch', 'pocket watches'], 'relógio de pulso ou de bolso', 'A2', 15, 'conversa livre · objetos de Dublin', 'en-a2.json'],
  ['book', ['book', 'books', 'old book', 'old books'], 'livro', 'A1', 16, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['basket', ['basket', 'the basket', 'a basket', 'baskets'], 'cesta', 'A1', 17, 'conversa livre · objetos de Dublin'],
  ['timetable', ['timetable', 'the timetable', 'timetables', 'the departures board'], 'quadro de horários', 'A1', 18, 'conversa livre · objetos de Dublin'],
  ['library', ['library', 'the library', 'the old library', 'libraries'], 'biblioteca', 'A1', 19, 'conversa livre · objetos de Dublin'],
  ['book-of-kells', ['book of kells', 'the book of kells'], 'Livro de Kells (manuscrito medieval)', 'A1', 20, 'conversa livre · objetos de Dublin'],
  ['stamp', ['stamp', 'a stamp', 'the stamp', 'stamps'], 'selo', 'A1', 21, 'conversa livre · objetos de Dublin'],
  ['river', ['river', 'a river', 'the river', 'rivers', 'river liffey'], 'rio', 'A1', 22, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['arch', ['arch', 'an arch', 'the arch', 'arches', 'stone arch'], 'arco', 'A1', 23, 'conversa livre · objetos de Dublin'],
  ['notebook', ['notebook', 'a notebook', 'the notebook', 'my notebook', 'notebooks'], 'caderno', 'A1', 24, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['red-collar', ['red collar', 'a red collar', 'the red collar', 'small red collar', 'red collars', 'dog collar', 'dog collars', 'collar', 'a collar', 'the collar', 'collars'], 'coleira vermelha', 'A1', 25, 'conversa livre · objetos de Dublin'],
  ['lead', ['lead', 'a lead', 'the lead', 'dog lead', 'dog leads', 'leads', 'leash', 'a leash', 'the leash', 'leashes'], 'guia (de cachorro)', 'A1', 26, 'conversa livre · objetos de Dublin'],
  ['bench', ['bench', 'a bench', 'the bench', 'green bench', 'the green bench', 'park bench', 'benches'], 'banco (de parque)', 'A1', 27, 'conversa livre · objetos de Dublin'],
  ['lake', ['lake', 'a lake', 'the lake', 'lakes', 'park lake'], 'lago', 'A1', 28, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['flowerbed', ['flowerbed', 'a flowerbed', 'the flowerbed', 'flowerbeds', 'flower bed', 'flower beds'], 'canteiro de flores', 'A1', 29, 'conversa livre · objetos de Dublin'],
  ['tune-sheet', ['tune sheet', 'a tune sheet', 'the tune sheet', 'tune sheets', 'sheet music'], 'partitura da melodia', 'A2', 30, 'conversa livre · objetos de Dublin'],
  ['bow', ['bow', 'a bow', 'the bow', 'fiddle bow', 'bows'], 'arco (de violino)', 'A2', 31, 'conversa livre · objetos de Dublin'],
  ['scales', ['scales', 'the scales', 'a scale', 'the scale', 'market scales', 'weighing scales'], 'balança (de feira)', 'A1', 32, 'conversa livre · objetos de Dublin'],
  ['sketchbook', ['sketchbook', 'a sketchbook', 'the sketchbook', 'my sketchbook', 'sketchbooks', 'sketch book', 'sketch books'], 'caderno de desenhos', 'A1', 33, 'conversa livre · objetos de Dublin'],
  ['watercolours', ['watercolours', 'the watercolours', 'watercolour', 'a watercolour', 'watercolors', 'the watercolors', 'watercolor', 'a watercolor'], 'aquarelas', 'A2', 34, 'conversa livre · objetos de Dublin'],
  ['bicycle', ['bicycle', 'a bicycle', 'the bicycle', 'my bicycle', 'bicycles', 'a bike', 'the bike', 'my bike', 'bikes'], 'bicicleta', 'A1', 35, 'conversa livre · objetos de Dublin', 'en-a1.json'],
  ['quay-wall', ['quay wall', 'a quay wall', 'the quay wall', 'quay walls', 'the quays', 'liffey quays'], 'muro do cais', 'A2', 36, 'conversa livre · objetos de Dublin'],
  ['train', ['train', 'trains'], 'trem', 'A1', 37, 'cena-aula · Connolly Station'],
  ['green-bag', ['green bag', 'green suitcase'], 'mala verde', 'A1', 38, 'cena-aula · Connolly Station'],
  ['luggage-tag', ['luggage tag', 'luggage tags', 'the tag', 'the tags'], 'etiqueta da mala', 'A1', 39, 'cena-aula · Connolly Station'],
  ['receipt', ['receipt', 'receipts'], 'recibo', 'A1', 40, 'cena-aula · Connolly Station'],
  ['owner', ['owner', 'owners'], 'dono', 'A1', 41, 'cena-aula · Connolly Station'],
  ['lost-and-found', ['lost and found', 'lost & found'], 'achados e perdidos', 'A1', 42, 'cena-aula · Connolly Station'],
  ['help-with', ['help with', 'give you a hand'], 'ajudar com', 'A1', 43, 'cena-aula · Connolly Station'],
  ['left-behind', ['left behind', 'left my bag', 'left the bag'], 'deixou para trás', 'A1', 44, 'cena-aula · Connolly Station'],
  ['collect-bag', ['collect the bag', 'collect my bag', 'pick up the bag'], 'retirar a mala', 'A1', 45, 'cena-aula · Connolly Station'],
]

export const curriculoEn: CurriculoIdioma = {
  lang: 'en', versao: 'en-2026.12.1', cidade: 'dublin',
  fontes: [
    {
      id: 'cefr-cv-2020',
      obra: 'Common European Framework of Reference for Languages: Learning, teaching, assessment — Companion Volume',
      edicao: 'Edição oficial de 2020 (Council of Europe Publishing, ISBN 978-92-871-8621-8); organização em 10 módulos A1–B1 é adaptação nossa sobre os descritores',
      editora: 'Council of Europe',
      ano: 2020,
      url: 'https://www.coe.int/en/web/common-european-framework-reference-languages',
      papel: 'sequência comunicativa progressiva A1–B1',
    },
    {
      id: 'english-profile',
      obra: 'English Vocabulary Profile & English Grammar Profile (CEFR A1–B1)',
      edicao: 'Referência pública online de calibração por nível; associações de itens são leitura nossa (interpretacao: true)',
      editora: 'Cambridge University Press & Assessment',
      url: 'https://www.englishprofile.org/',
      papel: 'referência de nível lexical e gramatical A1–B1',
    },
    {
      id: 'lista-alvo-en',
      obra: 'Listas-alvo de inglês A1 e A2 do jogo (en-a1.json, en-a2.json)',
      edicao: 'en-a1-2026-12-03 e en-a2-2026-12-03 (wordfreq 3.1.1 + UD English-EWT, CC BY-SA 4.0)',
      editora: 'jogo-idiomas',
      ano: 2026,
      papel: 'vocabulário frequente de base A1 e A2',
    },
    {
      id: 'cambridge-a2-b1',
      obra: 'Cambridge English Qualifications — A2 Key & B1 Preliminary Handbooks for Teachers',
      edicao: 'Estrutura pública das quatro modalidades (Reading, Writing, Listening, Speaking); ano de revisão não fixado em edição impressa',
      editora: 'Cambridge University Press & Assessment',
      url: 'https://www.cambridgeenglish.org/',
      papel: 'modalidades oficiais de exame para prática fora do chat',
    },
    {
      id: 'jogo-dublin',
      obra: 'Dublin · cenas, atividades e conversa livre do jogo',
      edicao: 'en-2026.12.1',
      editora: 'jogo-idiomas',
      ano: 2026,
      papel: 'situações cotidianas de Dublin, inglês irlandês natural sem caricatura e léxico da conversa livre',
    },
  ],
  itens: [
    ...montar({ lang: 'en', fonte: 'cefr-cv-2020', nivel: 'A1', base: 0, rotuloCan: i => `objetivo ${i} (nosso)`, exameCan: exameCan('A1'), exameGram: [cefr('A1', 'Grammatical accuracy')] }, a1)
      .map(i => ({ ...i, fontes: [...i.fontes, refProfile('A1')] })),
    ...montar({ lang: 'en', fonte: 'cefr-cv-2020', nivel: 'A2', base: 400, rotuloCan: i => `objetivo ${i} (nosso)`, exameCan: exameCan('A2'), exameGram: [cefr('A2', 'Grammatical accuracy')] }, a2)
      .map(i => ({ ...i, fontes: [...i.fontes, refProfile('A2')] })),
    ...montar({ lang: 'en', fonte: 'cefr-cv-2020', nivel: 'B1', base: 700, rotuloCan: i => `objetivo ${i} (nosso)`, exameCan: exameCan('B1'), exameGram: [cefr('B1', 'Grammatical accuracy')] }, b1)
      .map(i => ({ ...i, fontes: [...i.fontes, refProfile('B1')] })),

    // Pronúncia (prática fora do chat)
    item('en', 'pron', 'th-sounds', {
      titulo: 'Distinguir /θ/ e /ð/ em three, thank you, this e there',
      nivel: 'A1', ordem: 180, habilidades: ['escuta', 'fala'],
      fontes: [{ fonte: 'cefr-cv-2020', secao: 'Module 1 (Arrivals & Greetings)', nota: 'prática fonética nossa sobre cumprimentos e números' }],
      exames: [cefr('A1', 'Phonological control')], foraDoChat: true,
    }),
    item('en', 'pron', 'short-long-vowels', {
      titulo: 'Distinguir vogais curtas e longas (/ɪ/ vs /iː/ em live/leave, ship/sheep)',
      nivel: 'A1', ordem: 280, habilidades: ['escuta', 'fala'],
      fontes: [{ fonte: 'cefr-cv-2020', secao: 'Module 2 (Getting Around & Connolly Station)', nota: 'prática fonética nossa para evitar trocas de sentido' }],
      exames: [cefr('A1', 'Phonological control')], foraDoChat: true,
    }),
    item('en', 'pron', 'word-stress-rhythm', {
      titulo: 'Usar tonicidade de palavra e redução vocálica (/ə/) em frases cotidianas',
      nivel: 'A2', ordem: 680, habilidades: ['escuta', 'fala'],
      fontes: [{ fonte: 'cefr-cv-2020', secao: 'Module 6 (Invitations, Music & Local Plans)', nota: 'prática fonética nossa para fluência A2' }],
      exames: [cefr('A2', 'Phonological control')], foraDoChat: true,
    }),
    item('en', 'pron', 'irish-english-intonation', {
      titulo: 'Reconhecer ritmo, entonação e expressões naturais do inglês irlandês cotidiano (Dublin)',
      nivel: 'B1', ordem: 980, habilidades: ['escuta', 'fala'],
      fontes: [{ fonte: 'cefr-cv-2020', secao: 'Module 9 (Opinions & Travel Decisions)', nota: 'compreensão de variedade regional inteligível sem caricatura' }, { fonte: 'jogo-dublin', secao: 'pronúncia e escuta de Dublin' }],
      exames: [cefr('B1', 'Phonological control')], foraDoChat: true,
    }),

    // Habilidades reais fora do chat (escuta sem legenda, leitura real, fala real, modalidades Cambridge)
    item('en', 'hab', 'escuta-sem-legenda', {
      titulo: 'Compreender anúncios de estação e diálogos cotidianos em inglês sem legenda',
      nivel: 'A1', ordem: 5000, habilidades: ['escuta'],
      fontes: [{ fonte: 'cambridge-a2-b1', secao: 'A2 Key · prática fora do chat', nota: 'Listening' }],
      exames: [cefr('A1', 'Listening comprehension')], foraDoChat: true, viagem: true,
    }),
    item('en', 'hab', 'ler-placas', {
      titulo: 'Ler placas de rua, painéis de plataforma e cardápios reais em Dublin',
      nivel: 'A1', ordem: 5001, habilidades: ['leitura'],
      fontes: [{ fonte: 'cambridge-a2-b1', secao: 'A2 Key · prática fora do chat', nota: 'Reading' }],
      exames: [cefr('A1', 'Reading comprehension')], foraDoChat: true, viagem: true,
    }),
    item('en', 'hab', 'fala-interacao-real', {
      titulo: 'Manter interação oral em voz alta sobre compras, direções e rotina',
      nivel: 'A2', ordem: 5002, habilidades: ['fala'],
      fontes: [{ fonte: 'cambridge-a2-b1', secao: 'A2 Key · prática fora do chat', nota: 'Speaking' }],
      exames: [cefr('A2', 'Spoken interaction')], foraDoChat: true, viagem: true,
    }),
    item('en', 'hab', 'escrita-mensagens', {
      titulo: 'Redigir bilhetes, recados e mensagens curtas sem apoio visual',
      nivel: 'A2', ordem: 5003, habilidades: ['escrita'],
      fontes: [{ fonte: 'cambridge-a2-b1', secao: 'A2 Key · prática fora do chat', nota: 'Writing' }],
      exames: [cefr('A2', 'Written production')], foraDoChat: true,
    }),
    provaCambridge('cambridge-listening', 'Treinar compreensão oral no formato Cambridge B1 Preliminary', 'escuta', 'Listening', 'B1 Preliminary', 'B1', 5004),
    provaCambridge('cambridge-reading', 'Treinar compreensão de leitura no formato Cambridge B1 Preliminary', 'leitura', 'Reading', 'B1 Preliminary', 'B1', 5005),
    provaCambridge('cambridge-writing', 'Treinar produção escrita no formato Cambridge B1 Preliminary', 'escrita', 'Writing', 'B1 Preliminary', 'B1', 5006),
    provaCambridge('cambridge-speaking', 'Treinar interação oral no formato Cambridge B1 Preliminary', 'fala', 'Speaking', 'B1 Preliminary', 'B1', 5007),

    // Léxico dos objetos da conversa livre de Dublin
    ...lexDublin.map(([lema, formas, pt, nivel, n, secao, lista]) => item('en', 'lex', lema, {
      titulo: pt, nivel, ordem: 6000 + n, habilidades: ['vocabulario'],
      fontes: [
        { fonte: 'jogo-dublin', secao },
        ...(lista ? [{ fonte: 'lista-alvo-en', secao: lista }] : []),
      ],
      formas, pt,
    })),
  ],
}
