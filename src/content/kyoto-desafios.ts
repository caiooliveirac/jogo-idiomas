// Desafios pedagógicos versionados de Kyoto · rua do templo (issue #926: 0 → 2; issue #965: 2 → 4; issue #978: 4 → 6; issue #985: 6 → 8 de 8).
// Nenhum desafio bloqueia por nível (`bloqueadaPorNivel: false`); cada um prevê oportunidades por habilidade
// e separa demonstração observável de exposição/ajuda.
// Honestidade de modalidade: não há arquivos .mp3 físicos de Kyoto em `public/voz/` hoje, portanto nenhum
// desafio declara `escuta-identificar`, `skill: 'escuta'`, `skillsSecundarias` com `'escuta'` ou
// `oportunidades.escuta > 0` (leitura textual não conta como escuta).
//
// Cobertura do currículo `ja` nos nós ancorados (declarados em `curriculo` nos arquivos de cena):
// - `kyoto-michi` (`src/content/kyoto-michi.ts`):
//   - `ren_michi`: ja.can.pedir-ajuda-com-japones, ja.gram.te-moraemasen-ka, ja.gram.kata, ja.lex.かんな, ja.lex.準備中, ja.lex.けずる
//   - `sato_michi`: ja.can.pedir-direcoes-a-pe, ja.gram.ikitai-n-desu-ga, ja.gram.te-direcoes, ja.lex.ATM, ja.lex.定休日, ja.lex.バス停
//   - `naoko_michi`: ja.can.pedir-direcoes-por-telefone, ja.gram.ikitai-n-desu-ga, ja.gram.ja-nakute, ja.lex.もしもし, ja.lex.ATM
// - `kyoto-shiki` (`src/content/kyoto-shiki.ts`):
//   - `aoi_shiki`: ja.can.falar-do-hobby-com-verbo, ja.gram.koto-desu, ja.gram.no-ga-suki, ja.gram.ga-dekimasu, ja.lex.お寺
//   - `yamada_shiki`: ja.can.dizer-estacao-preferida, ja.gram.ichiban, ja.gram.ni-naru, ja.can.entender-previsao-do-tempo, ja.gram.deshou, ja.lex.にぎやか, ja.lex.晴れ, ja.lex.季節
//   - `mika_shiki`: ja.can.convidar-por-experiencia, ja.gram.ta-koto-ga-aru, ja.gram.te-mitai, ja.lex.おちゃ
// - `kyoto-aji` (`src/content/kyoto-aji.ts`):
//   - `daiki_aji`: ja.can.escolher-o-que-comprar, ja.gram.dotchi-hou, ja.gram.te-iku-kuru, ja.gram.nan-demo-ii, ja.lex.さかな, ja.lex.だんご, ja.lex.おちゃ
//   - `kenji_aji`: ja.can.perguntar-ingredientes, ja.can.ler-rotulo-de-alimento, ja.lex.原材料, ja.lex.卵, ja.lex.小麦, ja.lex.だんご
//   - `yuki_aji`: ja.can.comentar-aparencia-da-comida, ja.can.comentar-comida-depois-de-provar, ja.gram.sou-aparencia, ja.gram.te-miru, ja.lex.おいしい, ja.lex.だんご, ja.lex.おちゃ
// - `kyoto-omiyage` (`src/content/kyoto-omiyage.ts`):
//   - `sato_omiyage`: ja.gram.ageru, ja.gram.to-omoimasu, ja.gram.to-itte-imashita, ja.lex.お土産, ja.lex.きれい
//   - `sota_omiyage`: ja.can.entregar-presente, ja.can.falar-dos-pertences, ja.gram.morau, ja.gram.kureru, ja.lex.お土産, ja.lex.めいし, ja.lex.ありがとう
//   - `aoi_omiyage`: ja.can.visitar-uma-casa, ja.can.parabenizar, ja.can.agradecer-por-tudo, ja.lex.お土産, ja.lex.お寺, ja.lex.きれい
// - `kyoto-shigoto` (`src/content/kyoto-shigoto.ts`):
//   - `ren_shigoto`: ja.can.avisar-problema-no-trabalho, ja.can.perguntar-como-usar-maquina, ja.gram.n-desu-ga, ja.gram.to-condicional, ja.esc.kanji-a2-l13, ja.lex.電気, ja.lex.扇風機, ja.lex.つくえ, ja.lex.くぎ
//   - `sora_shigoto`: ja.gram.sou-previsao, ja.can.pedir-licenca-rapida, ja.gram.te-mo-ii, ja.esc.kanji-a2-l14, ja.lex.用事, ja.lex.お寺
//   - `yamada_shigoto`: ja.can.pedir-para-sair-mais-cedo, ja.gram.nakereba-naranai, ja.gram.sorede, ja.esc.kanji-a2-l14, ja.lex.用事, ja.lex.お寺
// - `kyoto-genki` (`src/content/kyoto-genki.ts`):
//   - `sakura_genki`: ja.can.explicar-sintomas, ja.gram.n-desu-explicar, ja.gram.naide-kudasai, ja.esc.kanji-a2-l15, ja.lex.熱, ja.lex.薬, ja.lex.おちゃ
//   - `naoko_genki`: ja.can.ler-bula, ja.gram.mae-ni-ta-ato, ja.gram.naide-kudasai, ja.esc.kanji-a2-l15, ja.lex.食後, ja.lex.一日三回, ja.lex.薬
//   - `mika_genki`: ja.can.dar-conselho-de-saude, ja.can.falar-de-habitos-de-saude, ja.gram.to-ii, ja.gram.sugiru, ja.gram.tari-tari, ja.gram.you-ni-shite-iru, ja.esc.kanji-a2-l16, ja.lex.おちゃ
// - `kyoto-kara` (`src/content/kyoto-kara.ts`):
//   - `sakura_kara`: ja.can.perguntar-origem, ja.gram.kara-kimashita, ja.esc.kanji-a1-l03, ja.lex.めいし, ja.lex.ようこそ
//   - `yuki_kara`: ja.can.perguntar-origem, ja.gram.kara-kimashita, ja.gram.ni-sunde-imasu, ja.lex.お寺
//   - `sota_kara`: ja.can.perguntar-onde-objeto-esta, ja.gram.imasen, ja.lex.改札, ja.lex.あそこ
// - `kyoto-matsuri` (`src/content/kyoto-matsuri.ts`):
//   - `sora_matsuri`: ja.can.marcar-encontro, ja.gram.wa-dou-desu-ka, ja.gram.demo-ii-desu-ka, ja.can.comentar-o-tempo, ja.lex.だんご
//   - `daiki_matsuri`: ja.can.perguntar-lugares-recomendados, ja.can.pedir-comida, ja.lex.だんご, ja.lex.いらっしゃいませ
//   - `kenji_matsuri`: ja.can.falar-do-trabalho, ja.gram.te-imasu-estado, ja.lex.営業中, ja.lex.おちゃ
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

const ASSIST: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel']

const EVID_LEITURA_MICHI: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em japonês (papel da plaina かんな/準備中, rota até バス停/ATM no dia anterior ao 定休日 e localização ao lado da estação no telefonema com もしもし) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA_SHIKI: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em japonês (teclado ou voz) aceita pelas variantes da cena (hobby com verbo, estação preferida com motivo e experiência/vontade de viagem), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

const EVID_LEITURA_AJI: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em japonês (comparação de opções para levar na barraca do Daiki com どっちがいいですか/のほうがいいです, leitura do rótulo de ingredientes 原材料/卵/小麦 no konbini do Kenji e avaliação do だんご com o Yūki) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA_OMIYAGE: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em japonês (teclado ou voz) aceita pelas variantes da cena (opinar sobre o presente com と思います/あげます, entregar lembrança e contar de quem recebeu o めいし com これ、お土産です/もらったんです e parabenizar/agradecer à Aoi com おめでとうございます/いろいろお世話になりました), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

const EVID_FALA_SHIGOTO: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em japonês (teclado ou voz) aceita pelas variantes da cena (avisar o Ren sobre o ventilador parado com 扇風機が動かないんですが/電気をつけると, pedir licença rápida ao Sora com 少し出てもいいですか e pedir ao Yamada-san para sair mais cedo por um compromisso com 用事があります/それで/早く帰らなければなりません/帰ってもいいでしょうか), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

const EVID_LEITURA_GENKI: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em japonês (sintomas leves com 熱があります/頭が痛いです no café da Sakura, leitura da bula 食後 · 一日三回 na caixa do remédio com a Naoko distinguindo antes/depois das refeições e troca de conselhos e hábitos de saúde com 〜といいですよ/〜たり/〜ようにしています com a Mika) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

const EVID_FALA_KARA: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em japonês (teclado ou voz) aceita pelas variantes da cena (perguntar a origem e dizer a própria com どちらからですか/ブラジルから来ました diante do めいし da Sakura, conversar sobre origem e moradia com o Yūki e indicar onde fica a catraca com 改札は、あそこです ao Sota), sem escolha guiada e sem ajuda na primeira tentativa.',
  exposicao: 'Clique na opção pronta, consulta à glosa ou resposta após a reformulação do morador.',
  exigeProducao: true,
}

const EVID_LEITURA_MATSURI: ChallengeDef['evidencia'] = {
  demonstrado: 'Identifica as pistas escritas em japonês (preparação do festival em 5月8日 e combinação de horário/local com 1時はどうですか/お寺でもいいですか junto ao Sora, recomendação do だんご com おすすめは何ですか na barraca do Daiki e leitura da placa 営業中 com pedido de おちゃ e relato do trabalho こうぼうで働いています no konbini do Kenji) sem abrir a glosa nem recorrer à reformulação.',
  exposicao: 'Leitura com glosa aberta, escolha guiada assistida ou acerto depois da reformulação do morador.',
  exigeProducao: false,
}

export const DESAFIOS_KYOTO: ChallengeDef[] = [
  {
    id: 'kyoto-michi',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'O caminho da ferramenta',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas em japonês do Ren, do Sato-san e da Naoko para pedir ajuda com a leitura/modo de usar da plaina (かんな / 使い方 / 〜てもらえませんか), confirmar a rota a pé até o ponto de ônibus (バス停) diante da placa de folga (定休日) e treinar um pedido de direções por telefone até o caixa eletrônico (もしもし / ATM / 〜に行きたいんですが / じゃなくて). Sem cobertura de áudio em Kyoto: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'kyoto-michi',
      no: 'ren_michi',
      nos: ['sato_michi', 'naoko_michi'],
      npc: 'ren',
      fimFlags: ['michi:naoko'],
      cena: 'Da loja de ferramentas (道具屋) com o Ren e o Sato-san até a alameda da Ninenzaka com a Naoko.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Pedir ajuda com a plaina (教えてもらえませんか), confirmar o caminho ao バス停 (まっすぐ行って、左) e abrir o telefonema com もしもし em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem romaji na glosa; tradução ao tocar e campo aberto para responder em japonês.',
        complexidade: 'Combinar leitura de avisos (準備中, 定休日), pergunta polida com 〜に行きたいんですが e distinção espacial com じゃなくて (中じゃなくて、横).',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura e formulação própria em japonês (kana e kanji).',
        complexidade: 'Acompanhar explicações encadeadas sobre o papel antigo da plaina (木をけずる道具), direção contínua até a estação e confirmação polida por telefone com a Naoko.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_MICHI,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['かんな', '準備中', 'けずる', 'バス停', '定休日', 'ATM', 'もしもし'],
    interesse: {
      id: 'interesse:kyoto-ferramentas',
      titulo: 'Caminho e oficinas de Higashiyama',
      detalhe: 'Ler instruções de ferramentas tradicionais, confirmar trajetos a pé e pedir direções por telefone em Kyoto.',
    },
  },
  {
    id: 'kyoto-shiki',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'As estações do templo',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Contar à Aoi o próprio hobby com verbo e habilidades (趣味は〜することです / 〜のが好きです / ができます), escolher a estação preferida no jardim do templo com o Yamada-san comentando a previsão do tempo (いちばん / になります / 晴れ / でしょう) e trocar experiências e vontades de viagem com a Mika (〜たことがあります / 〜てみたい) por produção própria em japonês (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'kyoto-shiki',
      no: 'aoi_shiki',
      nos: ['yamada_shiki', 'mika_shiki'],
      npc: 'aoi',
      fimFlags: ['shiki:mika'],
      cena: 'Do banco perto do templo com a Aoi ao pátio do templo com o zelador Yamada-san e à conversa sobre viagens com a Mika.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Dizer o hobby com ことです, escolher a estação com いちばん好きです e expressar vontade com てみたいです em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romaji na glosa, e campo aberto para escrita ou fala em japonês.',
        complexidade: 'Combinar hobby e língua (少し日本語ができます), justificar a estação com きれいになりますから e conectar experiência (見たことがあります) ao desejo de ir ao 温泉.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em japonês (teclado ou microfone).',
        complexidade: 'Encadear gostos e capacidade com 〜のが好きで, reagir à previsão (晴れ/にぎやかになります) com justificativa completa e formular planos combinando jardim, 温泉 e おちゃ.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_SHIKI,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['お寺', '晴れ', '季節', 'にぎやか', 'おちゃ'],
    interesse: {
      id: 'interesse:kyoto-estacoes',
      titulo: 'Estações e passeios no templo',
      detalhe: 'Conversar sobre hobbies, escolher a estação favorita no templo e trocar experiências de viagem e fontes termais.',
    },
  },
  {
    id: 'kyoto-aji',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'Os sabores da rua',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as opções da barraca do Daiki para comparar o que levar (どっちがいいですか / 〜のほうがいいです / 買って行きます / 〜でもいいです), conferir o rótulo de ingredientes e alérgenos no konbini do Kenji (原材料 / 卵 / 小麦 / 卵を使っていますか) e experimentar o だんご com o Yūki comentando aparência e sabor (おいしそうですね / 〜てみます / 甘くておいしいです). Sem cobertura de áudio em Kyoto: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'kyoto-aji',
      no: 'daiki_aji',
      nos: ['kenji_aji', 'yuki_aji'],
      npc: 'daiki',
      fimFlags: ['aji:yuki'],
      cena: 'Da barraca de comida do Daiki no largo sul ao konbini do Kenji e ao lado da casa de chá da Tanaka-san com o Yūki.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Comparar carne e peixe (肉のほうがいいです), perguntar se o だんご leva 卵 (卵を使っていますか) e reagir com おいしそうですね / 甘くておいしいです em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem romaji na glosa; tradução ao tocar e campo aberto para responder em japonês.',
        complexidade: 'Encadear preferência comparada (魚より、肉のほうがいいです), leitura de 原材料 com 卵 e 小麦 no konbini e relato depois de experimentar (だんごを食べてみます).',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura de rótulos e formulação própria em japonês (kana e kanji).',
        complexidade: 'Decidir compras para o grupo (肉とだんごを買って行きます), conferir restrições no rótulo (原材料を見て、だんごにします) e descrever aparência e sabor combinando おちゃ e だんご.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_AJI,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['原材料', '卵', '小麦', 'だんご', 'おちゃ'],
    interesse: {
      id: 'interesse:kyoto-sabores',
      titulo: 'Sabores e rótulos de Higashiyama',
      detalhe: 'Comparar pratos para levar na barraca, conferir ingredientes e alérgenos no rótulo do konbini e provar doces tradicionais.',
    },
  },
  {
    id: 'kyoto-omiyage',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'A lembrança de Kyoto',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Opinar sobre o presente de aniversário da Aoi na loja do Sato-san (〜と言っていました / 〜と思います / あげます), entregar uma lembrança ao Sota na estação contando de quem recebeu o cartão de visitas (これ、お土産です / 〜にもらったんです / もらいます / くれます) e cumprimentar, parabenizar e agradecer à Aoi perto do templo (ごめんください / おじゃまします / おめでとうございます / いろいろお世話になりました) por produção própria em japonês (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'kyoto-omiyage',
      no: 'sato_omiyage',
      nos: ['sota_omiyage', 'aoi_omiyage'],
      npc: 'sato',
      fimFlags: ['omiyage:aoi'],
      cena: 'Da loja de ferramentas do Sato-san à estação com o Sota e ao banco perto do templo com a Aoi.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Dar opinião curta (本がいいと思います), entregar o presente (これ、お土産です) e usar saudações diretas de parabéns e gratidão (おめでとうございます).',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romaji na glosa, e campo aberto para escrita ou fala em japonês.',
        complexidade: 'Combinar relato e escolha do presente (京都の本がいいと思います), contar a origem do めいし (はるとさんにもらったんです) e encadear visita e agradecimento (ごめんください / いろいろお世話になりました).',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em japonês (teclado ou microfone).',
        complexidade: 'Justificar o presente citando a Mei (3階のきれいな本がいいと思います), alternar あげます/もらいます/くれます ao conversar com o Sota e fechar com cumprimentos completos de visita, aniversário e gratidão em Kyoto.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_OMIYAGE,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['お土産', 'めいし', 'ありがとう', 'お寺'],
    interesse: {
      id: 'interesse:kyoto-lembrancas',
      titulo: 'Lembranças e etiquetas de visita',
      detalhe: 'Escolher presentes em Kyoto, contar de quem recebeu um objeto e praticar cumprimentos de visita, parabéns e agradecimento.',
    },
  },
  {
    id: 'kyoto-shigoto',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'Imprevisto no trabalho',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Avisar o Ren na loja de ferramentas sobre o ventilador parado e o barulho ao ligar a energia (扇風機が動かないんですが / 電気をつけると、音がします / 使い方を教えてもらえませんか), pedir licença rápida ao Sora no preparo do templo (終わりそうですね / 少し出てもいいですか) e pedir ao Yamada-san para sair mais cedo por causa de um compromisso (用事があります / それで / 早く帰らなければなりません / 帰ってもいいでしょうか) por produção própria em japonês (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'kyoto-shigoto',
      no: 'ren_shigoto',
      nos: ['sora_shigoto', 'yamada_shigoto'],
      npc: 'ren',
      fimFlags: ['shigoto:yamada'],
      cena: 'Da loja de ferramentas com o Ren ao leste do torii com o Sora e ao templo com o Yamada-san.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Avisar o defeito (扇風機が動かないんですが), pedir licença rápida (少し出てもいいですか) e pedir para sair cedo (用事があります / 帰ってもいいでしょうか) em frases diretas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romaji na glosa, e campo aberto para escrita ou fala em japonês.',
        complexidade: 'Conectar causa e efeito com 〜ると (電気をつけると、変な音がします), combinar previsão (終わりそうですね) com pedido de licença e justificar saída com それで e 〜なければなりません.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em japonês (teclado ou microfone).',
        complexidade: 'Descrever a pane completa do ventilador do templo, negociar saída breve com o Sora diante de 用事 e formalizar o pedido polido de saída antecipada ao Yamada-san.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_SHIGOTO,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['電気', '扇風機', 'くぎ', '用事', 'お寺'],
    interesse: {
      id: 'interesse:kyoto-trabalho',
      titulo: 'Trabalho e etiqueta no templo',
      detalhe: 'Avisar imprevistos com equipamentos na oficina, pedir licença rápida e combinar saída antecipada no templo.',
    },
  },
  {
    id: 'kyoto-genki',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'Cuidar da saúde',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Acompanhar as pistas textuais da Sakura para explicar sintomas leves (頭が痛いです / 少し熱があるんです / 心配しないでください), ler a bula da caixa de remédio com a Naoko na Ninenzaka identificando momento e frequência corretos (食後 · 一日三回 / ご飯を食べたあと / 寝る前に飲まないでください) e trocar conselhos e hábitos de saúde com a Mika perto do templo (〜といいですよ / 歩きすぎます / 〜たり、〜たり / 〜ようにしています). Sem cobertura de áudio em Kyoto: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'kyoto-genki',
      no: 'sakura_genki',
      nos: ['naoko_genki', 'mika_genki'],
      npc: 'sakura',
      fimFlags: ['genki:mika'],
      cena: 'Do café em frente ao templo com a Sakura à alameda da Ninenzaka com a Naoko e perto do templo com a Mika.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Relatar febre e dor de cabeça (頭が痛いです / 熱があるんです), confirmar a bula (食後 · 一日三回) e citar hábitos simples (毎日歩くようにしています) em frases curtas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem romaji na glosa; tradução ao tocar e campo aberto para responder em japonês.',
        complexidade: 'Combinar explicação com 〜んです e pedido de 薬, distinguir 食後/食べたあと de 前に na bula da Naoko e encadear hábitos com 〜たり、〜たり e 〜ようにしています.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura de bula e formulação própria em japonês (kana e kanji).',
        complexidade: 'Detalhar sintomas encadeados com a Sakura, conferir restrições da bula (食後 · 一日三回 com água, sem café antes de dormir) e articular conselhos e rotina de bem-estar com a Mika.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_GENKI,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['熱', '薬', '食後', '一日三回', 'おちゃ'],
    interesse: {
      id: 'interesse:kyoto-saude',
      titulo: 'Saúde e rotina em Higashiyama',
      detalhe: 'Explicar sintomas leves, ler instruções de bula em japonês e trocar hábitos saudáveis com os moradores.',
    },
  },
  {
    id: 'kyoto-kara',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'De onde viemos?',
    modalidade: 'fala-livre',
    skill: 'fala',
    skillsSecundarias: ['escrita', 'leitura', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler o cartão de visita (めいし com 名前 e 国) da Sakura no café em frente ao templo para perguntar a origem e dizer a própria (どちらからですか / ブラジルから来ました / ようこそ), conversar com o Yūki na casa de chá da Tanaka sobre origem e moradia (大阪から来ました / に住んでいます) e indicar onde fica a catraca (改札) ao Sota na estação 京都駅 (友だちはまだいません / あそこです) por produção própria em japonês (teclado ou voz). Opções guiadas contam só como exposição.',
    contexto: {
      quest: 'kyoto-kara',
      no: 'sakura_kara',
      nos: ['yuki_kara', 'sota_kara'],
      npc: 'sakura',
      fimFlags: ['kara:sota'],
      cena: 'Do café em frente ao templo com a Sakura à casa de chá da Tanaka com o Yūki e à estação 京都駅 com o Sota.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis; opções guiadas disponíveis como apoio de exposição.',
        complexidade: 'Dizer de onde veio (ブラジルから来ました), perguntar a origem do Yūki (どちらからですか) e apontar a catraca (あそこです) em frases curtas.',
        assistPadrao: ['glosa', 'escolha-guiada'],
      },
      A2: {
        suporte: 'Tradução disponível ao tocar, sem romaji na glosa, e campo aberto para escrita ou fala em japonês.',
        complexidade: 'Combinar origem e moradia atual (ブラジルから来ました / ここに住んでいます), reagir ao cartão com 名前/国 e situar a 改札 diante da saída com o Sota.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Sem tradução automática; campo aberto para produção própria em japonês (teclado ou microfone).',
        complexidade: 'Usar registro polido para origem (ご出身は、どちらですか), conectar rotina familiar entre Kyoto e Osaka com o Yūki e orientar o Sota na estação movimentada.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_FALA_KARA,
    assistPermitida: ASSIST,
    oportunidades: { fala: 3, escrita: 2, leitura: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['めいし', 'ようこそ', 'お寺', '改札', 'あそこ'],
    interesse: {
      id: 'interesse:kyoto-origem',
      titulo: 'Boas-vindas e origens em Kyoto',
      detalhe: 'Apresentar a própria origem com cartão de visita, conversar sobre onde cada morador vive e indicar a catraca na estação.',
    },
  },
  {
    id: 'kyoto-matsuri',
    v: CHALLENGE_SCHEMA,
    lang: 'ja',
    titulo: 'O festival do templo',
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario', 'gramatica'],
    mecanismo: 'Ler as pistas escritas em japonês do Sora a leste do torii para comentar o calor e combinar hora e local do encontro para o festival do templo (5月8日 / 暑いですね / 1時はどうですか / お寺でもいいですか), pedir a recomendação e o doce na barraca do Daiki (いらっしゃいませ / おすすめは何ですか / だんごをください) e conferir a placa de funcionamento no konbini do Kenji comprando chá e contando onde trabalha (営業中 / おちゃをください / こうぼうで働いています). Sem cobertura de áudio em Kyoto: a evidência entregue é textual (leitura e produção), nunca escuta.',
    contexto: {
      quest: 'kyoto-matsuri',
      no: 'sora_matsuri',
      nos: ['daiki_matsuri', 'kenji_matsuri'],
      npc: 'sora',
      fimFlags: ['matsuri:kenji'],
      cena: 'Do pátio do templo a leste do torii com o Sora à barraca do largo sul com o Daiki e ao konbini da Ninenzaka com o Kenji.',
    },
    porNivel: {
      A1: {
        suporte: 'Romaji Hepburn entre «» e tradução sempre visíveis, com escolhas guiadas e seta até o morador.',
        complexidade: 'Propor o horário do encontro (1時はどうですか), pedir o だんご na barraca e confirmar a placa 営業中 comprando おちゃ em frases diretas.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Sem romaji na glosa; tradução ao tocar e campo aberto para responder em japonês.',
        complexidade: 'Articular hora e local do encontro no お寺 com o Sora, pedir recomendação com おすすめは何ですか ao Daiki e relatar o trabalho na oficina do Haruto ao Kenji.',
        assistPadrao: [],
      },
      B1: {
        suporte: 'Tradução só sob ajuda e campo aberto para leitura de placas e formulação própria em japonês (kana e kanji).',
        complexidade: 'Combinar detalhes do festival no jardim do templo, encomendar だんご para levar ao evento e distinguir 営業中/準備中 contando a rotina no konbini.',
        assistPadrao: [],
      },
    },
    evidencia: EVID_LEITURA_MATSURI,
    assistPermitida: ASSIST,
    oportunidades: { leitura: 3, fala: 2, vocabulario: 3, gramatica: 2 },
    vocabAlvo: ['だんご', 'いらっしゃいませ', '営業中', 'おちゃ', 'お寺'],
    interesse: {
      id: 'interesse:kyoto-festival',
      titulo: 'Festival e comércio do templo',
      detalhe: 'Combinar hora e local para o festival do templo, pedir recomendações na barraca e ler placas de funcionamento no konbini.',
    },
  },
]

const QUEST_INFO: Record<string, { titulo: string; resumo: string; interesses: string[] }> = {
  'kyoto-michi': {
    titulo: 'O caminho da ferramenta',
    resumo: 'Peça ajuda ao Ren com o papel da plaina, confirme o caminho até o ponto de ônibus com o Sato-san e peça direções por telefone até o caixa eletrônico com a Naoko.',
    interesses: ['interesse:kyoto-ferramentas', 'caminho', 'cotidiano'],
  },
  'kyoto-shiki': {
    titulo: 'As estações do templo',
    resumo: 'Conte seu hobby à Aoi, diga ao Yamada-san de qual estação mais gosta no templo e troque experiências e desejos de viagem com a Mika.',
    interesses: ['interesse:kyoto-estacoes', 'cultura', 'viagem'],
  },
  'kyoto-aji': {
    titulo: 'Os sabores da rua',
    resumo: 'Compare opções para levar na barraca do Daiki, confira o rótulo de ingredientes no konbini do Kenji e prove o dango com o Yūki comentando aparência e sabor.',
    interesses: ['interesse:kyoto-sabores', 'comida', 'cotidiano'],
  },
  'kyoto-omiyage': {
    titulo: 'A lembrança de Kyoto',
    resumo: 'Escolha um livro de presente para a Aoi com o Sato-san, entregue uma lembrança ao Sota contando de quem recebeu o cartão e parabenize e agradeça à Aoi perto do templo.',
    interesses: ['interesse:kyoto-lembrancas', 'cultura', 'presentes'],
  },
  'kyoto-shigoto': {
    titulo: 'Imprevisto no trabalho',
    resumo: 'Avise o Ren sobre o ventilador parado e pergunte como usar, peça licença rápida ao Sora no templo e combine com o Yamada-san para sair mais cedo por causa de um compromisso.',
    interesses: ['interesse:kyoto-trabalho', 'trabalho', 'cotidiano'],
  },
  'kyoto-genki': {
    titulo: 'Cuidar da saúde',
    resumo: 'Explique sintomas leves à Sakura no café em frente ao templo, leia a bula do remédio com a Naoko na Ninenzaka e troque conselhos e hábitos de saúde com a Mika.',
    interesses: ['interesse:kyoto-saude', 'saude', 'cotidiano'],
  },
  'kyoto-kara': {
    titulo: 'De onde viemos?',
    resumo: 'Pergunte a origem da Sakura e diga a sua diante do cartão de visitas no café, converse com o Yūki na casa de chá da Tanaka e diga ao Sota onde fica a catraca na estação.',
    interesses: ['interesse:kyoto-origem', 'cultura', 'cotidiano'],
  },
  'kyoto-matsuri': {
    titulo: 'O festival do templo',
    resumo: 'Combine com o Sora a hora e o local do encontro para o festival do templo, peça a recomendação e o dango na barraca do Daiki e compre chá contando do seu trabalho no konbini do Kenji.',
    interesses: ['interesse:kyoto-festival', 'comida', 'cultura'],
  },
}

export const QUESTS_KYOTO: QuestDef[] = Object.entries(QUEST_INFO).map(([id, q]) => {
  const desafios = DESAFIOS_KYOTO.filter(d => d.contexto.quest === id)
  const oportunidades: QuestDef['oportunidades'] = {}
  for (const d of desafios) {
    for (const [k, v] of Object.entries(d.oportunidades ?? {})) {
      oportunidades[k as keyof typeof oportunidades] = (oportunidades[k as keyof typeof oportunidades] ?? 0) + (v ?? 0)
    }
  }
  return {
    id,
    v: CHALLENGE_SCHEMA,
    city: 'kyoto',
    lang: 'ja',
    ...q,
    desafios,
    oportunidades,
    nivelSugerido: 'A1',
    bloqueadaPorNivel: false,
  }
})
