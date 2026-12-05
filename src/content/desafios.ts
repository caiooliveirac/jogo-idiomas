// Desafios pedagógicos versionados e previsão da aventura de Freiburg (só dados).
// Mesma cena e mesmos nós em A1/A2/B1: só suporte e complexidade mudam em `porNivel`.
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

export const DESAFIO_BARCO: ChallengeDef = {
  id: 'freiburg-barco-escuta',
  v: CHALLENGE_SCHEMA,
  lang: 'de',
  titulo: 'Resgatar o barquinho da Lena no Bächle',
  modalidade: 'escuta-identificar',
  skill: 'escuta',
  skillsSecundarias: ['vocabulario'],
  mecanismo: 'Ouvir o pedido e a descrição ou direção dita pela Lena e identificar fisicamente o barquinho certo no Bächle sem cair nos barcos-isca nem no braço errado.',
  contexto: {
    quest: 'freiburg-manha',
    no: 'lena_oi',
    nos: ['lena_oi', 'lena_volta'],
    evento: 'barco_pego',
    cena: 'Bächle perto da Fischbrunnen: o barquinho vermelho da Lena escapa na correnteza.',
  },
  porNivel: {
    A1: {
      suporte: 'Seta sobre o barquinho certo, tradução sempre visível e barco visível o tempo todo.',
      complexidade: 'Frases curtas de 2 a 3 palavras ("Mein Boot!", "Das rote!") com ritmo lento (1,3 m/s).',
      assistPadrao: ['glosa', 'seta'],
    },
    A2: {
      suporte: 'Sem seta; tradução disponível ao tocar; barco visível enquanto percorre o canal.',
      complexidade: 'Reconhecer o barco certo pela descrição oral ("das rote mit dem weißen Segel") entre barcos-isca, ritmo médio (1,7 m/s).',
      assistPadrao: [],
    },
    B1: {
      suporte: 'Sem seta e tradução só ao pedir ajuda; barco só fica visível a menos de 7 m.',
      complexidade: 'Seguir indicações faladas de referência e direção ("am Kaufhaus vorbei, links, Richtung Martinstor") fora do campo de visão, ritmo rápido (2,3 m/s).',
      assistPadrao: [],
    },
  },
  evidencia: {
    demonstrado: 'Pegar o barquinho certo da Lena na primeira tentativa, sem errar barco-isca nem braço do Bächle e sem seta ou glosa.',
    exposicao: 'Identificar o barquinho com seta, tradução visível, pedido de repetição/devagar ou após errar barco-isca ou braço.',
    exigeProducao: false,
  },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'seta'],
  vocabAlvo: ['das Boot', 'rot', 'Hilfe', 'links', 'das Gitter', 'das Segel'],
}

export const DESAFIO_PADARIA: ChallengeDef = {
  id: 'freiburg-padaria-pedido',
  v: CHALLENGE_SCHEMA,
  lang: 'de',
  titulo: 'Fazer o pedido na padaria da Frau Hug',
  modalidade: 'fala-livre',
  skill: 'fala',
  skillsSecundarias: ['leitura', 'vocabulario'],
  mecanismo: 'Entender a oferta e disponibilidade no balcão da Frau Hug e responder com o pedido e a embalagem (por produção própria em texto/voz livre, ou via opções guiadas com crédito reduzido).',
  contexto: {
    quest: 'freiburg-manha',
    no: 'hug_oi',
    nos: ['hug_oi', 'hug_tuete'],
    evento: 'padaria',
    cena: 'Balcão da Bäckerei Hug no lado sul da Münsterplatz.',
  },
  porNivel: {
    A1: {
      suporte: 'Opções guiadas com tradução sempre visível e botões de repetir ou falar mais devagar.',
      complexidade: 'Aceitar oferta direta de Brezel e responder ao preço ou agradecimento ("Ja, bitte!", "Danke schön!").',
      assistPadrao: ['glosa', 'escolha-guiada'],
    },
    A2: {
      suporte: 'Opções sem tradução inicial (glosa ao tocar) e campo aberto para responder com as próprias palavras.',
      complexidade: 'Fazer o pedido completo ("Eine Brezel, bitte.") e decidir sobre o saquinho ("Tüte") conferindo o preço.',
      assistPadrao: [],
    },
    B1: {
      suporte: 'Sem tradução fácil; campo aberto para fala/texto livre; opções guiadas reduzem o crédito.',
      complexidade: 'Entender que as Brezeln acabaram, negociar alternativa disponível (Laugenstange ou algo doce como Nusszopf) e responder sobre Tüte ou Beutel.',
      assistPadrao: [],
    },
  },
  evidencia: {
    demonstrado: 'Formular o pedido adequado ao estoque e à embalagem com produção própria (texto/fala livre) na primeira tentativa e sem glosa.',
    exposicao: 'Concluir o pedido escolhendo opções guiadas ou consultando tradução.',
    exigeProducao: true,
  },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada'],
  vocabAlvo: ['die Brezel', 'die Tüte', 'danke', 'die Laugenstange', 'der Nusszopf', 'der Beutel'],
}

export const DESAFIOS_FREIBURG: ChallengeDef[] = [DESAFIO_BARCO, DESAFIO_PADARIA]

export const QUEST_FREIBURG: QuestDef = {
  id: 'freiburg-manha',
  v: CHALLENGE_SCHEMA,
  city: 'freiburg',
  lang: 'de',
  titulo: 'Manhã na Münsterplatz',
  resumo: 'Resgate o barquinho da Lena no Bächle e faça seu pedido na padaria da Frau Hug.',
  interesses: ['cotidiano', 'cidade', 'padaria', 'amizade'],
  desafios: DESAFIOS_FREIBURG,
  oportunidades: {
    escuta: 3,
    fala: 2,
    leitura: 2,
    vocabulario: 3,
    gramatica: 1,
    escrita: 1,
  },
  nivelSugerido: 'A1',
  bloqueadaPorNivel: false,
}

export const QUESTS: QuestDef[] = [QUEST_FREIBURG]
