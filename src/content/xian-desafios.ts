// Desafios pedagógicos versionados de Xi'an · Beiyuanmen (issues #889: 0 → 2; #905: 2 → 4; #919: 4 → 6; #953: 6 → 8 de 8).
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
// - `xian-zhonglou` (`src/content/xian-zhonglou.ts`):
//   - `liushifu_zhonglou`: zh.can.falar-do-tempo, zh.can.pegar-taxi-ou-metro
//   - `laozhou_zhonglou`: zh.can.falar-do-tempo, zh.lex.热茶, zh.can.contar-a-rotina
//   - `aqiang_zhonglou`: zh.can.falar-de-hobbies, zh.can.dizer-as-horas
// - `xian-bangmang` (`src/content/xian-bangmang.ts`):
//   - `fangli_bangmang`: zh.gram.zenme-le, zh.can.pedir-conserto
//   - `hejie_bangmang`: zh.can.falar-do-trabalho, zh.gram.zenme-le, zh.can.pagar-com-celular
//   - `sujing_bangmang`: zh.can.pedir-servico, zh.can.falar-do-trabalho
// - `xian-lazi` (`src/content/xian-lazi.ts`):
//   - `sujing_lazi`: zh.can.pechinchar, zh.can.perguntar-preco, zh.lex.辣子, zh.lex.牛肉
//   - `hejie_lazi`: zh.can.dizer-restricao-alimentar, zh.lex.感冒药, zh.lex.体温计, zh.lex.辣子, zh.lex.牛肉
//   - `fangli_lazi`: zh.can.pedir-a-conta, zh.lex.二维码, zh.can.pagar-com-celular
// - `xian-ditu` (`src/content/xian-ditu.ts`):
//   - `aqiang_ditu`: zh.can.dizer-o-que-sabe-fazer, zh.can.falar-de-gostos, zh.lex.大鼓, zh.lex.牛皮, zh.lex.刻刀, zh.lex.地图
//   - `laozhou_ditu`: zh.can.localizar-coisas, zh.can.perguntar-caminho, zh.lex.围巾, zh.lex.地图
//   - `liushifu_ditu`: zh.can.dizer-datas, zh.can.descrever-onde-mora
// - `xian-jiaren` (`src/content/xian-jiaren.ts`):
//   - `sujing_jiaren`: zh.can.telefonar, zh.can.deixar-recado
//   - `fangli_jiaren`: zh.can.falar-da-familia, zh.gram.you-ter
//   - `liushifu_jiaren`: zh.can.falar-da-familia
// - `xian-meitian` (`src/content/xian-meitian.ts`):
//   - `aqiang_meitian`: zh.can.contar-a-rotina, zh.can.cumprimentar
//   - `laozhou_meitian`: zh.can.dizer-as-horas, zh.can.contar-a-rotina, zh.can.explicar-sintomas
//   - `hejie_meitian`: zh.can.comprar-remedio, zh.can.explicar-sintomas, zh.gram.zenme-le
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

const ASSIST: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel']

const EVID_LEITURA: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica a informação certa lendo os hanzi (caminho da mesquita, sintoma/água quente e linha de metrô) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_LEITURA_ZHONGLOU: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas em hanzi (destino da Torre do Tambor, frio/chá quente e horário/hobby de fim de semana) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_LEITURA_DITU: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas em hanzi (couro do tambor e teatro de sombras, posições no mapa da 钟楼/清真寺 e dia da apresentação com moradia perto da 鼓楼) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_LEITURA_MEITIAN: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas em hanzi (rotina das sete da manhã, horas na Torre do Tambor e dor de cabeça com remédio/多喝热水 na farmácia) sem abrir a glosa nem recorrer à reformulação.',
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
  {
    id: 'xian-zhonglou',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: 'O sino e o tambor',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas em mandarim do Liú Shīfu, do Lǎo Zhōu e do Ā Qiáng sobre o frio seco de Xi\'an (今天很冷), o destino da Torre do Tambor (师傅，去鼓楼), o costume 晨钟暮鼓 com 热茶 e o hobby de fim de semana (周末打鼓). Sem cobertura completa de áudio em Xi\'an: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'xian-zhonglou',
      no: 'liushifu_zhonglou',
      nos: ['laozhou_zhonglou', 'aqiang_zhonglou'],
      npc: 'liushifu',
      fimFlags: ['zhonglou:aqiang'],
      cena: 'Do 站前街 junto à Estação de Xi\'an (西安站) à praça da Torre do Tambor (鼓楼) com o Lǎo Zhōu e ao 鼓楼东广场 com o Ā Qiáng.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Dizer o destino ao taxista (师傅，去鼓楼), comentar o frio (今天很冷，多喝热茶) e falar do fim de semana (我周末喜欢打鼓) em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem pinyin na glosa; tradução ao tocar e campo aberto para responder em mandarim.',
        complexidade: 'Combinar destino (去鼓楼), rotina matinal (七点起床), conselho sobre o frio e vento (风很大) e convite ao Ā Qiáng para ensinar tambor.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em hanzi.',
        complexidade: 'Acompanhar referências históricas (钟楼 em frente à 鼓楼, 早上听钟晚上听鼓) e encadear destino, horário (七点/六点), metrô e planos de fim de semana.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_ZHONGLOU,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['哪儿', '旁边', '对面', '周末', '打鼓', '几点', '地铁'],
    interesse: {
      id: 'interesse:xian-torres',
      titulo: 'As duas torres do centro',
      detalhe: 'Pegar táxi, comentar o inverno de Xi\'an, tomar chá quente e conversar sobre horários e hobbies.',
    },
  },
  {
    id: 'xian-bangmang',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: 'O QR da farmácia',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Perguntar à Fāng Lì o que aconteceu com a Hé Jiě (何姐怎么了？), investigar na farmácia (药店) do 大皮院 o trabalho dela (你做什么工作？) diante do celular quebrado que não faz 扫码 e pedir à Sū Jìng que entregue a encomenda (快递) com 请帮我/麻烦你 por produção própria em mandarim (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'xian-bangmang',
      no: 'fangli_bangmang',
      nos: ['hejie_bangmang', 'sujing_bangmang'],
      npc: 'fangli',
      fimFlags: ['bangmang:sujing'],
      cena: 'Da banca de conserto da Fāng Lì na 北广济街 à farmácia (药店) da Hé Jiě no 大皮院 e à entrega da Sū Jìng na 莲湖路.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Perguntar 何姐怎么了？, perguntar o ofício (你做什么工作？) e pedir o envio da encomenda (请帮我，送快递去药店) em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem pinyin na glosa, e campo aberto para escrita ou fala em mandarim.',
        complexidade: 'Confirmar o problema do celular e do 扫码, perguntar o trabalho da Hé Jiě e formular pedido educado com 麻烦你 indicando o 大皮院.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em mandarim (teclado ou microfone).',
        complexidade: 'Encadear perguntas sobre o celular quebrado, a convivência entre dinheiro e 扫码 na farmácia ao lado da 清真寺 e pedido completo com 把 (把快递送到大皮院的药店).',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['扫码', '药店', '旁边', '清真寺', '快递', '不舒服'],
    interesse: {
      id: 'interesse:xian-vizinhanca',
      titulo: 'Ajuda entre vizinhos',
      detalhe: 'Perguntar o que houve, descobrir ofícios do bairro e combinar a entrega de um celular novo.',
    },
  },
  {
    id: 'xian-lazi',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: "A pimenta de Xi'an",
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Perguntar o preço e pechinchar 辣子 e 牛肉 com a Sū Jìng (太贵了，便宜一点儿吧), declarar restrição alimentar na farmácia da Hé Jiě (不要辣的，我不吃肉) diante de 感冒药 e 体温计 e fechar a conta para levar (买单/打包) pelo 二维码 com a Fāng Lì por produção própria em mandarim (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'xian-lazi',
      no: 'sujing_lazi',
      nos: ['hejie_lazi', 'fangli_lazi'],
      npc: 'sujing',
      fimFlags: ['lazi:fangli'],
      cena: 'Da 莲湖路 com a Sū Jìng à farmácia (药店) da Hé Jiě no 大皮院 e à banca da Fāng Lì na 北广济街.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Pechinchar o preço (太贵了，便宜一点儿吧), dizer restrição alimentar (不要辣的，我不吃肉) e pedir a conta para levar (买单，我要打包) em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem pinyin na glosa, e campo aberto para escrita ou fala em mandarim.',
        complexidade: 'Combinar preço e barganha da 辣子 e 牛肉, explicar restrição diante de 感冒药 e 体温计 e confirmar pagamento por 二维码 com 打包.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em mandarim (teclado ou microfone).',
        complexidade: 'Negociar o valor completo com a Sū Jìng, agradecer e recusar carne e pimenta com naturalidade na farmácia e fechar o pagamento por 扫码 com 打包.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['辣子', '牛肉', '太贵了', '便宜一点儿', '感冒药', '体温计', '买单', '打包'],
    interesse: {
      id: 'interesse:xian-pimenta',
      titulo: "Pimenta e pechincha em Xi'an",
      detalhe: 'Pechinchar 辣子 e 牛肉, dizer restrições alimentares na farmácia e pagar para levar pelo QR code.',
    },
  },
  {
    id: 'xian-ditu',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: 'O mapa do bairro',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas em mandarim do Ā Qiáng sobre o 牛皮 do 大鼓 e do 皮影 com 刻刀 para dizer o que sabe fazer e do que gosta, conferir o mapa de papel com o Lǎo Zhōu de 围巾 localizando 清真寺 (在旁边) e 钟楼 (在对面) com 怎么走 e combinar a data do tambor (星期六/几月几号) e a moradia (鼓楼附近) com o Liú Shīfu. Sem cobertura completa de áudio em Xi\'an: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'xian-ditu',
      no: 'aqiang_ditu',
      nos: ['laozhou_ditu', 'liushifu_ditu'],
      npc: 'aqiang',
      fimFlags: ['ditu:liushifu'],
      cena: 'Do 鼓楼东广场 com o Ā Qiáng à praça da Torre do Tambor (鼓楼) com o Lǎo Zhōu e ao 站前街 com o Liú Shīfu.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Dizer o que sabe fazer e do que gosta (我会说一点儿中文，我喜欢大鼓), localizar a 钟楼 (在对面) e perguntar o dia da semana (今天星期几) dizendo onde mora em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem pinyin na glosa; tradução ao tocar e campo aberto para responder em mandarim.',
        complexidade: 'Conectar 牛皮 entre 皮影 e 大鼓, ler referências no mapa (在旁边/在对面) com 怎么走 e combinar data (几月几号) e moradia em 鼓楼附近.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em hanzi.',
        complexidade: 'Contrastar habilidades com 可是 (不会用刻刀，可是会说一点儿中文), encadear localização da 清真寺 e 钟楼 no mapa de papel e confirmar dia, mês e distância a pé até a 鼓楼.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_DITU,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['大鼓', '牛皮', '刻刀', '围巾', '对面', '旁边', '星期'],
    interesse: {
      id: 'interesse:xian-mapa',
      titulo: 'Mapa de papel e ofícios do bairro',
      detalhe: 'Descobrir o couro do tambor e das sombras, orientar-se pelo mapa do Lǎo Zhōu e combinar a data da apresentação.',
    },
  },
  {
    id: 'xian-jiaren',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: 'A encomenda da mãe',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Ligar do celular da Sū Jìng e deixar recado à irmã do Lǎo Bái (请他给我打电话), perguntar à Fāng Lì sobre a família dela (你家有几口人？) ao buscar o número do celular consertado e entregar a encomenda da mãe do Lǎo Bái ao Liú Shīfu (这是老白的快递) por produção própria em mandarim (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'xian-jiaren',
      no: 'sujing_jiaren',
      nos: ['fangli_jiaren', 'liushifu_jiaren'],
      npc: 'sujing',
      fimFlags: ['jiaren:liushifu'],
      cena: 'Da 莲湖路 com a Sū Jìng à banca de conserto da Fāng Lì na 北广济街 e ao 站前街 junto à saída do 西安站 com o Liú Shīfu.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Deixar o recado ao telefone (请他给我打电话), perguntar quantas pessoas há na família (你家有几口人？) e entregar a encomenda (这是老白的快递) em frases curtas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem pinyin na glosa, e campo aberto para escrita ou fala em mandarim.',
        complexidade: 'Combinar pedido de retorno com 谢谢, pergunta sobre quem compõe a família (都有谁) com 有/没有 e entrega explicando que a encomenda veio da mãe do Lǎo Bái.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em mandarim (teclado ou microfone).',
        complexidade: 'Encadear recado polido ao telefone (他不在吗？那请他给我打电话), conversa completa sobre pai, mãe e irmãos em Xi\'an e entrega formal com 麻烦你送过去.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['快递', '手机', '打电话', '妈妈', '爸爸', '姐姐', '几口人'],
    interesse: {
      id: 'interesse:xian-familia',
      titulo: 'Família e recados no bairro',
      detalhe: 'Deixar um recado ao telefone, perguntar sobre a família dos vizinhos e fazer a encomenda da mãe chegar ao Lǎo Bái.',
    },
  },
  {
    id: 'xian-meitian',
    v: CHALLENGE_SCHEMA,
    lang: 'zh',
    titulo: 'O tambor de cada dia',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas em mandarim do Ā Qiáng, do Lǎo Zhōu e da Hé Jiě para contar a própria rotina matinal (我七点起床), conferir as horas na praça da Torre do Tambor (现在几点？) diante da dor de cabeça do Ā Qiáng e pedir remédio na farmácia do 大皮院 (我头疼，有药吗？) ouvindo o conselho 多喝热水. Sem cobertura completa de áudio em Xi\'an: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'xian-meitian',
      no: 'aqiang_meitian',
      nos: ['laozhou_meitian', 'hejie_meitian'],
      npc: 'aqiang',
      fimFlags: ['meitian:hejie'],
      cena: 'Do 鼓楼东广场 com o Ā Qiáng à praça da Torre do Tambor (鼓楼) com o Lǎo Zhōu e à farmácia (药店) da Hé Jiě no 大皮院.',
    },
    porNivel: {
      A1: {
        suporte: 'Pinyin entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Contar a hora em que levanta (我七点起床), perguntar as horas (现在几点？) e relatar dor de cabeça pedindo remédio (我头疼，有药吗？) em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem pinyin na glosa; tradução ao tocar e campo aberto para responder em mandarim.',
        complexidade: 'Combinar rotina diária com 每天, horário de ida à farmácia no 大皮院 e compreensão da posologia (一天三次) com 多喝热水.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em hanzi.',
        complexidade: 'Acompanhar o plano de tocar tambor toda manhã, o relato da noite sem dormir e a recomendação completa da farmácia (吃饭以后吃, 明天还不舒服就再来).',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_MEITIAN,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['起床', '几点', '打鼓', '头疼', '药店', '多喝热水', '不舒服'],
    interesse: {
      id: 'interesse:xian-rotina',
      titulo: 'Rotina matinal e farmácia do bairro',
      detalhe: 'Contar a rotina de cada dia, checar as horas na Torre do Tambor e comprar remédio para a dor de cabeça.',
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
  'xian-zhonglou': {
    titulo: 'O sino e o tambor',
    resumo: 'Diga ao Liú Shīfu que vai à Torre do Tambor, comente o frio com chá quente junto ao Lǎo Zhōu e conte ao Ā Qiáng o que gosta de fazer no fim de semana.',
    interesses: ['interesse:xian-torres', 'cultura', 'cotidiano'],
  },
  'xian-bangmang': {
    titulo: 'O QR da farmácia',
    resumo: 'Pergunte à Fāng Lì o que houve com o celular da Hé Jiě, descubra o trabalho dela no 大皮院 e peça à Sū Jìng que entregue a encomenda na farmácia.',
    interesses: ['interesse:xian-vizinhanca', 'vizinhanca', 'cotidiano'],
  },
  'xian-lazi': {
    titulo: "A pimenta de Xi'an",
    resumo: 'Pergunte o preço e pechinche 辣子 e 牛肉 com a Sū Jìng, diga sua restrição alimentar à Hé Jiě na farmácia e feche a conta para levar com a Fāng Lì.',
    interesses: ['interesse:xian-pimenta', 'comida', 'compras'],
  },
  'xian-ditu': {
    titulo: 'O mapa do bairro',
    resumo: 'Converse com o Ā Qiáng sobre o couro do tambor e do teatro de sombras, leia o mapa de papel com o Lǎo Zhōu e combine a data da apresentação com o Liú Shīfu.',
    interesses: ['interesse:xian-mapa', 'cultura', 'caminho'],
  },
  'xian-jiaren': {
    titulo: 'A encomenda da mãe',
    resumo: 'Ligue do celular da Sū Jìng para deixar recado ao Lǎo Bái, pergunte sobre a família da Fāng Lì e entregue a encomenda ao Liú Shīfu.',
    interesses: ['interesse:xian-familia', 'familia', 'vizinhanca'],
  },
  'xian-meitian': {
    titulo: 'O tambor de cada dia',
    resumo: 'Conte ao Ā Qiáng a sua rotina matinal, pergunte as horas ao Lǎo Zhōu na Torre do Tambor e compre remédio na farmácia da Hé Jiě.',
    interesses: ['interesse:xian-rotina', 'rotina', 'saude'],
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
