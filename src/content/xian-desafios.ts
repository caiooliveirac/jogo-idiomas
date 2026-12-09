// Desafios pedagógicos versionados de Xi'an · Beiyuanmen (issue #889: 0 → 2 de 8).
// Nenhum desafio bloqueia por nível (`bloqueadaPorNivel: false`); cada um prevê oportunidades por habilidade
// e separa demonstração observável de exposição/ajuda.
// Honestidade de modalidade: nenhum nó de Xi'an tem cobertura completa de .mp3 em `public/voz/` hoje, portanto
// nenhum desafio declara `escuta-identificar`, `skill: 'escuta'`, `skillsSecundarias` com `'escuta'` ou
// `oportunidades.escuta > 0` (leitura textual não conta como escuta).
//
// Cobertura do currículo `zh` nos nós ancorados (declarados em `curriculo` nos arquivos de cena):
// - `xian-qingzhensi` (`src/content/xian-qingzhensi.ts`):
//   - `aqiang_qingzhensi`: zh.can.apresentar-se, zh.can.perguntar-caminho, zh.lex.清真寺, zh.gram.jiao-nome, zh.gram.shi
//   - `hejie_qingzhensi`: zh.lex.药店, zh.lex.热水, zh.lex.清真寺, zh.gram.zenme-le, zh.can.explicar-sintomas
//   - `liushifu_qingzhensi`: zh.can.pegar-taxi-ou-metro, zh.can.agradecer-e-desculpar, zh.lex.热水, zh.lex.清真寺, zh.gram.zenme
// - `xian-liangpi` (`src/content/xian-liangpi.ts`):
//   - `sujing_liangpi`: zh.can.pedir-comida, zh.can.comer-comida-de-xian, zh.lex.肉夹馍, zh.lex.凉皮, zh.gram.classificadores-basicos, zh.gram.zhe-na
//   - `laozhou_liangpi`: zh.lex.鼓楼, zh.lex.钟楼, zh.lex.皮影, zh.gram.hen-adjetivo, zh.gram.tai-le, zh.gram.zai-estar
//   - `fangli_liangpi`: zh.can.agradecer-e-desculpar, zh.can.pedir-a-conta, zh.lex.手机, zh.gram.qing, zh.gram.le-mudanca
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

const ASSIST: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel']

const EVID_LEITURA: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica a informação certa lendo os hanzi (caminho da mesquita, sintoma/água quente e linha de metrô) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em mandarim (teclado ou voz) aceita pelas variantes da cena, sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

export const DESAFIOS_XIAN: ChallengeDef[] = [
  {
    id: 'xian-qingzhensi',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: 'A Grande Mesquita',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas em mandarim do Ā Qiáng, da Hé Jiě e do Liú Shīfu para apresentar-se, localizar a Grande Mesquita (清真寺), relatar dor de cabeça na farmácia (药店) e confirmar a linha certa de metrô (地铁). Sem cobertura completa de áudio em Xi\'an: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'xian-qingzhensi',
      no: 'aqiang_qingzhensi',
      nos: ['hejie_qingzhensi', 'liushifu_qingzhensi'],
      npc: 'aqiang',
      fimFlags: ['qingzhensi:liushifu'],
      cena: 'Do 鼓楼东广场 até a farmácia (药店) do 大皮院, ao lado da mesquita, e a saída da Estação de Xi\'an (西安站).',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Apresentar-se (我是巴西人), perguntar o caminho da 清真寺, dizer 我头疼 e perguntar a linha de 地铁 em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem pinyin na glosa; tradução ao tocar e campo aberto para responder em mandarim.',
        complexidade: 'Combinar apresentação, orientação até a 药店 no 大皮院, pedido de 热水 e pergunta polida com 请问 sobre o metrô.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em hanzi.',
        complexidade: 'Acompanhar referências locais encadeadas (化觉巷, 大皮院, baldeação de metrô) e formular pedidos completos com 怎么 e 谢谢.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['清真寺', '药店', '头疼', '多喝热水', '地铁', '对面'],
    interesse: {
      id: 'interesse:xian-mesquita',
      titulo: 'Rota da Grande Mesquita',
      detalhe: 'Apresentar-se, pedir caminho e resolver imprevistos no bairro muçulmano de Xi\'an.',
    },
  },
  {
    id: 'xian-liangpi',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: "O lanche de Xi'an",
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Pedir 肉夹馍 e 一碗 凉皮 à Sū Jìng usando classificadores e demonstrativos (这个/那个), comentar o frio e a posição da 钟楼 (对面) com o Lǎo Zhōu e fechar a conta (买单) pelo celular com a Fāng Lì por produção própria em mandarim (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'xian-liangpi',
      no: 'sujing_liangpi',
      nos: ['laozhou_liangpi', 'fangli_liangpi'],
      npc: 'sujing',
      fimFlags: ['liangpi:fangli'],
      cena: 'Da 莲湖路 com a Sū Jìng à praça da Torre do Tambor (鼓楼) com o Lǎo Zhōu e à banca da Fāng Lì na 北广济街.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Pedir 一个肉夹馍 e 一碗凉皮, descrever o frio com 太冷了 e pedir a conta com 请买单 em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem pinyin na glosa, e campo aberto para escrita ou fala em mandarim.',
        complexidade: 'Combinar demonstrativos (这个/那个), localização da 钟楼 em frente à 鼓楼 e pedido educado de pagamento pelo celular.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em mandarim (teclado ou microfone).',
        complexidade: 'Encadear pedido completo com 还要, reação natural ao clima e à ausência de celular do Lǎo Zhōu, e agradecimento formal (对不起麻烦你了) ao fechar a conta.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['肉夹馍', '一碗', '凉皮', '二十块', '对面', '买单'],
    interesse: {
      id: 'interesse:xian-comida',
      titulo: "Comida de rua em Xi'an",
      detalhe: 'Pedir 肉夹馍 e 凉皮, conversar na Torre do Tambor e acertar a conta com a vizinhança.',
    },
  },
]

const QUEST_INFO: Record<string, { titulo: string; resumo: string; interesses: string[] }> = {
  'xian-qingzhensi': {
    titulo: 'A Grande Mesquita',
    resumo: 'Apresente-se ao Ā Qiáng, peça o caminho da Grande Mesquita, passe na farmácia da Hé Jiě e confira o metrô com o Liú Shīfu.',
    interesses: ['interesse:xian-mesquita', 'cultura', 'caminho'],
  },
  'xian-liangpi': {
    titulo: "O lanche de Xi'an",
    resumo: 'Peça 肉夹馍 e 一碗凉皮 à Sū Jìng, leve ao Lǎo Zhōu na Torre do Tambor e acerte a conta pelo celular com a Fāng Lì.',
    interesses: ['interesse:xian-comida', 'comida', 'cotidiano'],
  },
}

export const QUESTS_XIAN: QuestDef[] = Object.entries(QUEST_INFO).map(([id, q]) => {
  const desafios = DESAFIOS_XIAN.filter(d => d.contexto.quest === id)
  const oportunidades: QuestDef['oportunidades'] = {}
  for (const d of desafios) {
    for (const [k, v] of Object.entries(d.oportunidades ?? {})) {
      oportunidades[k as keyof typeof oportunidades] = (oportunidades[k as keyof typeof oportunidades] ?? 0) + (v ?? 0)
    }
  }
  return {
    id,
    v: CHALLENGE_SCHEMA,
    city: 'xian',
    lang: 'zh',
    ...q,
    desafios,
    oportunidades,
    nivelSugerido: 'A1',
    bloqueadaPorNivel: false,
  }
})
