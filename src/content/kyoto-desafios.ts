// Desafios pedagógicos versionados de Kyoto · rua do templo (issue #926: 0 → 2; issue #965: 2 → 4 de 8).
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
