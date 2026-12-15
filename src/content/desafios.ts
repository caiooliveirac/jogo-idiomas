// Desafios pedagógicos versionados e previsão da aventura de Freiburg (só dados).
// Mesma cena e mesmos nós em A1/A2/B1: só suporte e complexidade mudam em `porNivel`.
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'
import freiburgStorylets from './data/freiburg-storylets.json' with { type: 'json' }
import strasbourgPack from './data/strasbourg-storylets.json' with { type: 'json' }
import freiburgMundo from './data/freiburg-mundo.json' with { type: 'json' }
import freiburgRoteiroArco1 from './data/freiburg-roteiro-arco1.json' with { type: 'json' }
import { QUESTS_DUBLIN } from './dublin-desafios.ts'
import { QUESTS_KYOTO } from './kyoto-desafios.ts'
import { QUESTS_XIAN } from './xian-desafios.ts'
import { QUESTS_CAIRO } from './cairo-desafios.ts'

export const DESAFIO_BARCO: ChallengeDef = {
  // ID estável da proposta original; sem mp3 do barco a modalidade entregue é textual.
  id: 'freiburg-barco-escuta',
  v: CHALLENGE_SCHEMA,
  lang: 'de',
  titulo: 'O barquinho da Lena',
  oportunidades: { leitura: 3, vocabulario: 2 },
  interesse: { id: 'interesse:historia-baechle', titulo: 'História da praça e Bächle', detalhe: 'Ajudar a Lena, conhecer a lenda do Bächle e fazer amizade.' },
  modalidade: 'leitura-identificar',
  skill: 'leitura',
  skillsSecundarias: ['vocabulario'],
  mecanismo: 'Compreender o pedido da Lena e identificar o barquinho certo no Bächle. Nesta fatia o barco não tem áudio gravado: a ação usa a pista escrita, não avalia escuta.',
  contexto: {
    quest: 'freiburg-manha',
    no: 'lena_oi',
    nos: ['lena_oi', 'lena_volta'],
    evento: 'barco_pego', npc: 'lena', fimFlags: ['devolvido'],
    cena: 'Perto da Fischbrunnen, a Lena pede Hilfe: das Boot escapou no Bächle.',
  },
  porNivel: {
    A1: {
      suporte: 'Seta sobre o barquinho certo, tradução sempre visível e barco visível o tempo todo.',
      complexidade: 'Frases curtas e resgate com apoio visual; ritmo lento (1,3 m/s).',
      assistPadrao: ['glosa', 'seta'],
    },
    A2: {
      suporte: 'Sem seta; tradução disponível ao tocar; barco visível enquanto percorre o canal.',
      complexidade: 'Reconhecer a descrição entre barcos-isca, ritmo médio (1,7 m/s).',
      assistPadrao: [],
    },
    B1: {
      suporte: 'Sem seta e tradução só ao pedir ajuda; barco só fica visível a menos de 7 m.',
      complexidade: 'Seguir indicações de referência e direção fora do campo de visão, ritmo rápido (2,3 m/s).',
      assistPadrao: [],
    },
  },
  evidencia: {
    demonstrado: 'Identificar o barco por pista linguística, na primeira tentativa sem ajuda; com pista escrita, evidência de leitura.',
    exposicao: 'Identificar o barquinho com seta, tradução visível, pedido de repetição/devagar ou após errar barco-isca ou braço.',
    exigeProducao: false,
  },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'seta', 'escolha-guiada', 'painel'],
  vocabAlvo: ['das Boot', 'rot', 'Hilfe', 'links', 'das Gitter', 'das Segel'],
}

export const DESAFIO_PADARIA: ChallengeDef = {
  id: 'freiburg-padaria-pedido',
  v: CHALLENGE_SCHEMA,
  lang: 'de',
  titulo: 'Padaria da Frau Hug',
  oportunidades: { fala: 2, escrita: 2, leitura: 2, vocabulario: 2 },
  interesse: { id: 'interesse:gastronomia-local', titulo: 'Gastronomia e cotidiano', detalhe: 'Conversar com a padeira e descobrir pães locais.' },
  modalidade: 'fala-livre',
  skill: 'fala',
  skillsSecundarias: ['escrita', 'leitura', 'vocabulario'],
  mecanismo: 'Entender a oferta e disponibilidade no balcão da Frau Hug e responder com o pedido e a embalagem por texto livre ou voz (se o microfone estiver disponível). Opções guiadas contam só como exposição.',
  contexto: {
    quest: 'freiburg-manha',
    no: 'hug_oi',
    nos: ['hug_oi', 'hug_tuete'],
    evento: 'padaria', npc: 'hug', fimFlags: ['padaria'],
    cena: 'No lado sul da praça, a Frau Hug vende pães como die Brezel e oferece die Tüte.',
  },
  porNivel: {
    A1: {
      suporte: 'Opções guiadas com tradução sempre visível e botões de repetir ou falar mais devagar.',
      complexidade: 'Aceitar oferta direta de Brezel e responder ao preço ou agradecer.',
      assistPadrao: ['glosa', 'escolha-guiada'],
    },
    A2: {
      suporte: 'Opções sem tradução inicial (glosa ao tocar) e campo aberto para responder com as próprias palavras.',
      complexidade: 'Fazer o pedido completo e decidir sobre a embalagem conferindo o preço.',
      assistPadrao: [],
    },
    B1: {
      suporte: 'Sem tradução fácil; campo aberto para fala/texto livre; opções guiadas contam só como exposição.',
      complexidade: 'Entender que as Brezeln acabaram, negociar alternativa disponível (Laugenstange ou algo doce como Nusszopf) e responder sobre Tüte ou Beutel.',
      assistPadrao: [],
    },
  },
  evidencia: {
    demonstrado: 'Produção própria validada por variantes do pedido, sem copiar opções ou pistas, sem ajuda na primeira tentativa: escrita no teclado, fala no microfone.',
    exposicao: 'Concluir o pedido escolhendo opções guiadas ou consultando tradução.',
    exigeProducao: true,
  },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel'],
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
  // O agregado usa as oportunidades declaradas nos próprios desafios.
  oportunidades: {},
  nivelSugerido: 'A1',
  bloqueadaPorNivel: false,
}

// Cartões já entregues pela UI (corrida e Strasbourg), agora no mesmo catálogo.
export const DESAFIO_CORRIDA: ChallengeDef = {
  id: 'corrida-baechle', v: CHALLENGE_SCHEMA, lang: 'de',
  titulo: 'Corrida de barquinhos', modalidade: 'escolha-dialogo', skill: 'leitura',
  skillsSecundarias: ['vocabulario'],
  mecanismo: 'Combinar as regras com a Lena e reagir aos avisos durante a corrida.',
  contexto: { quest: 'corrida-baechle', no: 'lena_rennen', nos: ['lena_ende'], npc: 'lena',
    fimFlags: ['venceu', 'perdeu', 'rennen:nein', 'rennen:concluido'], cena: 'Lena convida para das Rennen até o Kaufhaus.' },
  // Espera declarativa (#620): a corrida só abre no reencontro; o aviso do cartão vem daqui, não da UI.
  aguardando: { flag: 'reencontro', texto: 'A corrida acontece no reencontro, depois do barco e da padaria. Passeie para longe da fonte e volte quando a Lena chamar.' },
  porNivel: {
    A1: { suporte: 'Tradução visível.', complexidade: 'Combinados curtos.' },
    A2: { suporte: 'Tradução ao tocar.', complexidade: 'Combinados com destino.' },
    B1: { suporte: 'Tradução sob pedido.', complexidade: 'Compreender as regras nas folhas.' },
  },
  evidencia: { demonstrado: 'Sem avaliação autônoma da corrida nesta fatia.', exposicao: 'Diálogo guiado; ganhar ou perder não comprova idioma.' },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel', 'seta'],
  oportunidades: { leitura: 2, vocabulario: 2 },
  vocabAlvo: ['das Boot', 'das Rennen', 'gewinnen', 'morgen'],
  interesse: { id: 'interesse:amizade-jogos', titulo: 'Brincadeiras e reencontro', detalhe: 'Aceitar o desafio amigável da Lena.' },
}

export const DESAFIO_ROUX: ChallengeDef = {
  id: 'banca-roux', v: CHALLENGE_SCHEMA, lang: 'fr',
  titulo: 'Banca da Madame Roux', modalidade: 'fala-livre', skill: 'fala',
  skillsSecundarias: ['escrita', 'leitura', 'vocabulario'],
  mecanismo: 'Cumprimentar, entender a oferta e fazer um pedido em francês.',
  contexto: { quest: 'strasbourg-banca', no: 'roux_oi', nos: ['roux_pago'], npc: 'roux',
    fimFlags: ['roux'], cena: 'Na praça da catedral, diga bonjour e peça le croissant com s’il vous plaît.' },
  porNivel: {
    A1: { suporte: 'Tradução visível.', complexidade: 'Saudação e pedido simples.' },
    A2: { suporte: 'Tradução ao tocar.', complexidade: 'Pedido e pagamento.' },
    B1: { suporte: 'Tradução sob pedido.', complexidade: 'Adaptar pedido ao estoque.' },
  },
  evidencia: { demonstrado: 'Produção própria validada, distinguindo voz de texto.', exposicao: 'Escolhas guiadas e respostas com ajuda.', exigeProducao: true },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel'],
  oportunidades: { fala: 2, escrita: 2, leitura: 2, vocabulario: 2 },
  vocabAlvo: ['bonjour', 'le croissant', 'merci', 's’il vous plaît'],
  interesse: { id: 'interesse:viagem-frances', titulo: 'Viagem de trem e padaria francesa', detalhe: 'Estrear o francês na banca da Madame Roux.' },
}

export const DESAFIO_THEO_BIS: ChallengeDef = {
  id: 'strasbourg-theo-bis',
  v: CHALLENGE_SCHEMA,
  lang: 'fr',
  titulo: 'O bis à beira do Ill',
  modalidade: 'fala-livre',
  skill: 'fala',
  skillsSecundarias: ['escrita', 'leitura', 'vocabulario'],
  mecanismo: 'Escolher um estilo musical com Théo junto ao estojo de acordeão no Quai de l’Ill, voltar para o bis reagindo em francês à preferência lembrada (repetir ou surpreender) e dedicar a melodia. Os motivos instrumentais são experiência musical/cultural de jogo: escuta de francês só conta quando há fala francesa realmente ouvida e compreendida.',
  contexto: {
    quest: 'strasbourg-theo-bis',
    no: 'theo_estreia',
    nos: ['theo_estreia_som', 'theo_bis_retorno', 'theo_bis_tocar', 'theo_pos_bis'],
    npc: 'estojo-ill',
    fimFlags: ['theo:bis-concluido'],
    cena: 'À beira do rio l’Ill, junto ao estojo de acordeão, escolha la valse ou une musique joyeuse, volte para o bis e ganhe la dédicace.',
  },
  porNivel: {
    A1: {
      suporte: 'Tradução sempre visível, prévias dos dois motivos musicais (com pista visual) e botões de repetir ou falar devagar.',
      complexidade: 'Escolher entre valsa calma ou música alegre, reconhecer a lembrança de Théo na volta e dedicar o bis com frases curtas.',
      assistPadrao: ['glosa', 'escolha-guiada'],
    },
    A2: {
      suporte: 'Tradução disponível ao tocar, prévias dos dois motivos (com pista visual) e campo aberto para responder em francês.',
      complexidade: 'Pedir o estilo preferido, decidir entre repetir ou surpreender na volta e escolher a dedicatória em francês.',
      assistPadrao: [],
    },
    B1: {
      suporte: 'Sem tradução fácil; prévias musicais com pista visual e campo aberto para fala ou escrita própria em francês.',
      complexidade: 'Dialogar com nuances sobre o estilo musical, reagir à lembrança de Théo trocando ou mantendo o clima e formular a dedicatória completa.',
      assistPadrao: [],
    },
  },
  evidencia: {
    demonstrado: 'Produção própria em francês validada por variantes autorais, sem copiar opções e sem ajuda na primeira tentativa (escrita no teclado ou fala no microfone). Os motivos instrumentais são experiência musical/cultural; escuta de francês só conta com fala francesa realmente ouvida e compreendida.',
    exposicao: 'Escolhas guiadas, consultas de tradução ou reprodução/pista visual dos motivos instrumentais sem produção própria.',
    exigeProducao: true,
  },
  assistPermitida: ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel'],
  oportunidades: { fala: 2, escrita: 2, leitura: 2, vocabulario: 2 },
  vocabAlvo: ['la valse', 'l’accordéon', 'la musique', 'la rivière', 'le bis', 'la dédicace', 'calme', 'joyeux'],
  interesse: { id: 'interesse:musica-ill', titulo: 'Música à beira do Ill', detalhe: 'Pedir uma melodia ao Théo, voltar para o bis e guardar sua dedicatória.' },
}

// Catálogo completo de desafios e opções simultâneas em Freiburg (regras 1 e 2: >= 7 opções sem história linear).
// `DESAFIOS_FREIBURG` acima permanece intacto (2 desafios base do MVP) para total retrocompatibilidade.
export const DESAFIOS_FREIBURG_ARCO1: ChallengeDef[] =
  freiburgRoteiroArco1.challenges as ChallengeDef[]

export const DESAFIOS_FREIBURG_JSON: ChallengeDef[] = [
  ...(freiburgStorylets.challenges as ChallengeDef[]),
  ...(freiburgMundo.challenges as ChallengeDef[]),
  ...DESAFIOS_FREIBURG_ARCO1,
]

export const QUEST_FREIBURG_ARCO1: QuestDef = {
  id: 'freiburg-arco1-morgenrunde',
  v: CHALLENGE_SCHEMA,
  city: 'freiburg',
  lang: 'de',
  titulo: 'A Ronda da Manhã (Wanderbuch · Arco 1)',
  resumo: 'Ler o quadro da praça, levar o pedido da Hanna ao Opa Schreiner e conquistar o primeiro carimbo sem ajuda com a Klara.',
  interesses: ['interesse:wanderbuch', 'comercio-local', 'artesanato'],
  desafios: DESAFIOS_FREIBURG_ARCO1,
  oportunidades: { leitura: 2, gramatica: 2, escrita: 3, vocabulario: 5 },
  nivelSugerido: 'A1',
  bloqueadaPorNivel: false,
}

export const DESAFIOS_FREIBURG_COMPLETO: ChallengeDef[] = [
  ...DESAFIOS_FREIBURG,
  DESAFIO_CORRIDA,
  ...DESAFIOS_FREIBURG_JSON,
]

const questFor = (city: string, ch: ChallengeDef): QuestDef => ({
  id: ch.contexto.quest, v: CHALLENGE_SCHEMA, city, lang: ch.lang, titulo: ch.titulo,
  resumo: ch.interesse?.detalhe ?? ch.mecanismo,
  interesses: ch.interesse ? [ch.interesse.id] : [city],
  desafios: [ch], oportunidades: {}, nivelSugerido: 'A1', bloqueadaPorNivel: false,
})

export const QUESTS_FREIBURG: QuestDef[] = [
  QUEST_FREIBURG,
  questFor('freiburg', DESAFIO_CORRIDA),
  ...(freiburgStorylets.challenges as ChallengeDef[]).map(ch => questFor('freiburg', ch)),
  ...(freiburgMundo.challenges as ChallengeDef[]).map(ch => questFor('freiburg', ch)),
  QUEST_FREIBURG_ARCO1,
]

export const QUESTS: QuestDef[] = [
  ...QUESTS_FREIBURG,
  ...(strasbourgPack.challenges as ChallengeDef[]).map(ch => questFor('strasbourg', ch)),
  questFor('strasbourg', DESAFIO_THEO_BIS),
  // Dublin (#674): 7 quests das atividades.
  ...QUESTS_DUBLIN,
  // Xi'an (#889): 2 quests dos desafios pedagógicos (qingzhensi e liangpi).
  ...QUESTS_XIAN,
  // Kyoto (#926): 2 quests dos desafios pedagógicos (michi e shiki).
  ...QUESTS_KYOTO,
  // Cairo (#986): 2 quests dos desafios pedagógicos (fanus e dikka).
  ...QUESTS_CAIRO,
]
