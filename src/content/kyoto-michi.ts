// Missão "O caminho da ferramenta" (fio `michi` do caderno; issue #763). Gancho: depois de pegar as plainas
// emprestadas com o Ren (Lição 10), o herói pede ajuda para ler o rótulo de uso de uma ferramenta antiga
// (〜てもらえませんか / これはどう読みますか / 方, Lição 9 do A2), confirma o caminho a pé até a parada de ônibus
// e o ATM com o Sato-san na loja de ferramentas (バス停はどこですか / まっすぐ行って / たいんですが, Lição 6 do A2)
// e fecha com a Naoko na Ninenzaka pedindo direções por telefone (もしもし / に行きたいんですが / じゃなくて,
// Lição 6 do A2). Fato real: na região de Higashiyama, lojas tradicionais fecham em dias fixos (定休日) ou
// colocam placa de preparação (準備中), e pontos de ônibus e caixas eletrônicos ficam perto das avenidas.
// Paralela a `kara`, `matsuri` e `shiki`. Moradores com ficha de conversa livre ficam de nó único.
// Só dados (T-06). Flags `michi:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Ren (道具屋, loja de ferramentas): pedir ajuda com a leitura/modo de usar da plaina (〜てもらえませんか / 方).
  const ren_michi: DialogNode = {
    curriculo: ['ja.can.pedir-ajuda-com-japones', 'ja.gram.te-moraemasen-ka', 'ja.gram.kata', 'ja.lex.かんな', 'ja.lex.準備中'],
    lines: [
      diz('ren', {
        A1: ['こんにちは！かんな、ありがとう。', '«Konnichiwa! Kanna, arigatō.» Olá! Obrigado pelas plainas.'],
        A2: ['こんにちは！かんなを運んでくれて、ありがとう。', 'Olá! Obrigado por levar as plainas.'],
        B1: ['こんにちは！かんなを運んでくれて、本当にありがとう。', 'Olá! Muito obrigado por levar as plainas.'],
      }),
      diz('ren', {
        A1: ['いま、店は準備中です。', '«Ima, mise wa junbichū desu.» Agora a loja está em preparação.'],
        A2: ['いまは準備中ですが、少し話せますよ。', 'Agora estamos em preparação, mas podemos conversar um pouco.'],
        B1: ['いまは準備中ですが、道具のことなら少し話せますよ。', 'Agora estamos em preparação, mas sobre ferramentas podemos conversar um pouco.'],
      }),
      diz('ren', {
        A1: ['古い紙です。かんなの言葉です。', '«Furui kami desu. Kanna no kotoba desu.» É um papel antigo. São palavras da plaina.'],
        A2: ['古い紙があります。かんなの言葉が書いてあります。', 'Tem um papel antigo. Estão escritas palavras sobre a plaina.'],
        B1: ['古い紙を見つけました。かんなの使い方が、かんじで書いてあります。', 'Encontrei um papel antigo. O modo de usar a plaina está escrito em kanji.'],
      }),
      diz('ren', {
        A1: ['かんじ、わかりますか？', '«Kanji, wakarimasu ka?» Você entende os kanji?'],
        A2: ['かんじ、わかりますか？聞いてくださいね。', 'Você entende os kanji? Pode perguntar, tá?'],
        B1: ['かんじや使い方がわからなければ、いつでも聞いてくださいね。', 'Se não souber os kanji ou o modo de usar, pergunte quando quiser.'],
      }),
      // eco cruzado do fio shiki: previsão do tempo e estações do Yamada-san
      diz('ren', {
        A1: ['やまださんに、会いましたね。', '«Yamada-san ni, aimashita ne.» Você encontrou o Yamada, né?'],
        A2: ['やまださんに会いましたね。いい天気でしょう？', 'Você encontrou o Yamada, né? O tempo deve ficar bom, né?'],
        B1: ['やまださんに会いましたね。あしたはいい天気でしょう？', 'Você encontrou o Yamada, né? Amanhã o tempo deve ficar bom, né?'],
      }, 'shiki:yamada'),
    ],
    choices: [
      { // errada: o herói pede pregos (cânone: Haruto/loja sabem que não se usa prego no templo); Ren reformula com てもらえませんか
        de: por('くぎを、ください。', 'くぎを、ひとつください。', 'かんなじゃなくて、くぎをください。'),
        pt: por('«Kugi o, kudasai.» Um prego, por favor.', 'Um prego, por favor.', 'Não a plaina, um prego, por favor.'), ok: false,
        reply: [diz('ren', {
          A1: ['くぎ？ちがいます。かんなです。', '«Kugi? Chigaimasu. Kanna desu.» Prego? Não. É a plaina.'],
          A2: ['くぎじゃありませんよ。かんなの話です。', 'Não é prego. Estamos falando da plaina.'],
          B1: ['くぎは使いませんよ。いまはかんなの紙を見ています。', 'Não usamos pregos. Agora estamos vendo o papel da plaina.'],
        }), diz('ren', {
          A1: ['教えてもらえませんか？', '«Oshiete moraemasen ka?» Você poderia me ensinar?'],
          A2: ['「教えてもらえませんか」と言ってみましょう。', 'Experimente dizer: “Você poderia me ensinar?”.'],
          B1: ['「かんなの使い方を教えてもらえませんか」と言ってみてください。', 'Tente dizer: “Você poderia me ensinar como usar a plaina?”.'],
        })],
      },
      { // curiosidade: これはどう読みますか + 読み方 na boca do jogador
        de: por('これはどう読みますか？読み方を教えてください。', 'すみません、これはどう読みますか？読み方を教えてください。', 'れんさん、この漢字はどう読みますか？読み方を教えてください。'),
        pt: por('«Kore wa dō yomimasu ka? Yomikata o oshiete kudasai.» Como se lê isto? Me ensine a leitura, por favor.', 'Com licença, como se lê isto? Me ensine a leitura, por favor.', 'Ren, como se lê este kanji? Me ensine a leitura, por favor.'), ok: true, info: true,
        reply: [diz('ren', {
          A1: ['これは「かんな」と読みます。', '«Kore wa "kanna" to yomimasu.» Isto se lê “kanna”.'],
          A2: ['これは「かんな」、こちらは「木」と読みますよ。', 'Isto se lê “kanna”, e este aqui se lê “ki”.'],
          B1: ['これは「かんな」、こちらは「使い方」と読みます。やさしいですよ。', 'Isto se lê “kanna”, e este aqui se lê “tsukaikata”. É fácil.'],
        })],
      },
      { // certa: pede ajuda com o modo de usar/leitura (方 + てもらえませんか); grava michi:ren e manda ao Sato-san
        de: por('かんなの使い方を教えてもらえませんか？', 'すみません、かんなの使い方を教えてもらえませんか？', 'れんさん、このかんなの使い方を教えてもらえませんか？'),
        pt: por('«Kanna no tsukaikata o oshiete moraemasen ka?» Pode me ensinar como usar a plaina?', 'Com licença, pode me ensinar como usar a plaina?', 'Ren, você poderia me ensinar como usar esta plaina?'), ok: true,
        producoes: por(
          ['使い方を教えてもらえませんか？', '読み方を教えてもらえませんか？', 'これはどう読みますか？', 'つかい方を教えてもらえませんか？', 'かんなのつかいかたをおしえてもらえませんか？', 'よみかたをおしえてもらえませんか？'],
          ['使い方を教えてもらえませんか？', '読み方を教えてもらえませんか？', 'これはどう読みますか？', 'かんなの使い方を教えてもらえませんか？', 'かんなのつかいかたをおしえてもらえませんか？', 'よみかたをおしえてもらえませんか？'],
          ['使い方を教えてもらえませんか？', '読み方を教えてもらえませんか？', 'これはどう読みますか？', 'かんなの使い方を教えてもらえませんか？', 'かんなのつかいかたをおしえてもらえませんか？', 'おしえてもらえませんか？'],
        ),
        set: ['michi:ren'], reward: { xp: 10, friend: 'Ren', stat: { leitura: 1 } }, rewardOnce: 'michi:ren:xp', effect: 'fechar',
        reply: [diz('ren', {
          A1: ['いいですよ！つぎは、さとうさんです。', '«Ii desu yo! Tsugi wa, Satō-san desu.» Claro! O próximo é o Sato-san.'],
          A2: ['いいですよ！さとうさんの店にも行ってください。', 'Claro! Passe também na loja do Sato-san, por favor.'],
          B1: ['もちろんです！この紙は、さとうさんにも見せてください。', 'Claro! Mostre este papel para o Sato-san também, por favor.'],
        })],
      },
    ],
  }

  // 2. Sato-san (loja de ferramentas): pedir e entender direções a pé até a parada de ônibus e o ATM.
  const sato_michi: DialogNode = {
    curriculo: ['ja.can.pedir-direcoes-a-pe', 'ja.gram.ikitai-n-desu-ga', 'ja.gram.te-direcoes', 'ja.lex.ATM', 'ja.lex.定休日'],
    lines: [
      diz('sato', {
        A1: ['こんにちは！さとうです。', '«Konnichiwa! Satō desu.» Olá! Sou o Sato.'],
        A2: ['こんにちは！れんさんから聞きましたよ。', 'Olá! O Ren me contou.'],
        B1: ['こんにちは！れんさんから、かんなの紙のことを聞きましたよ。', 'Olá! O Ren me contou sobre o papel da plaina.'],
      }),
      diz('sato', {
        A1: ['あしたは、店の定休日です。', '«Ashita wa, mise no teikyūbi desu.» Amanhã é a folga regular da loja.'],
        A2: ['あしたは定休日です。今日、駅の近くへ行きます。', 'Amanhã é folga regular. Hoje vou até perto da estação.'],
        B1: ['あしたは店の定休日なので、今日のうちに駅の近くへ行きます。', 'Como amanhã é a folga regular da loja, hoje mesmo vou até perto da estação.'],
      }),
      diz('sato', {
        A1: ['この道を行って、左です。', '«Kono michi o itte, hidari desu.» Siga esta rua e vire à esquerda.'],
        A2: ['この道を行って、左にバスがあります。', 'Siga esta rua e à esquerda passam os ônibus.'],
        B1: ['この道をずっと行って、左のところにバスの場所とATMがあります。', 'Seguindo sempre por esta rua, à esquerda ficam o ponto de ônibus e o caixa eletrônico.'],
      }),
      diz('sato', {
        A1: ['どこへ行きたいですか？', '«Doko e ikitai desu ka?» Para onde você quer ir?'],
        A2: ['あなたも、バスかATMへ行きたいですか？', 'Você também quer ir ao ônibus ou ao caixa eletrônico?'],
        B1: ['あなたも、バスの場所や駅のATMへ行きたいのですか？', 'Você também quer ir ao ponto de ônibus ou ao caixa eletrônico da estação?'],
      }),
      // eco cruzado do fio shiki: hobby da Aoi (cânone: 3º andar da loja do Sato tem livros!)
      diz('sato', {
        A1: ['あおいさんは、本が好きですね。', '«Aoi-san wa, hon ga suki desu ne.» A Aoi gosta de livros, né?'],
        A2: ['あおいさんと話しましたね。3階に本がありますよ。', 'Você falou com a Aoi, né? Tem livros no 3º andar.'],
        B1: ['あおいさんと趣味の話をしましたね。3階に京都の本がありますよ。', 'Você conversou de hobbies com a Aoi, né? Há livros de Kyoto no 3º andar.'],
      }, 'shiki:aoi'),
    ],
    choices: [
      { // errada: o herói diz que o ponto de ônibus fica no 2º andar (cânone Lição 15: 2階 é bolsa e roupa!)
        de: por('バス停は、2階です。', 'バス停は、2階にありますよ。', 'バス停とATMは、この店の2階です。'),
        pt: por('«Basutei wa, nikai desu.» O ponto de ônibus fica no 2º andar.', 'O ponto de ônibus fica no 2º andar.', 'O ponto de ônibus e o caixa eletrônico ficam no 2º andar desta loja.'), ok: false,
        reply: [diz('sato', {
          A1: ['いいえ、2階はかばんです！', '«Iie, nikai wa kaban desu!» Não, no 2º andar ficam as bolsas!'],
          A2: ['ちがいますよ、2階はかばんと服です！', 'Está errado, o 2º andar é de bolsas e roupas!'],
          B1: ['はは、2階はかばんと服ですよ。バスの場所は外です。', 'Haha, o 2º andar é de bolsas e roupas. O ponto de ônibus fica lá fora.'],
        }), diz('sato', {
          A1: ['この道を行って、左ですよ。', '«Kono michi o itte, hidari desu yo.» Siga esta rua e vire à esquerda.'],
          A2: ['「行きたいんですが」と聞いてみてください。', 'Tente perguntar: “Eu queria ir…”.'],
          B1: ['「行きたいんですが、どこですか」と聞いてみてください。この道を行って、左です。', 'Tente perguntar: “Eu queria ir lá, onde fica?”. Siga esta rua e vire à esquerda.'],
        })],
      },
      { // curiosidade: バス停はどこですか + ATM na boca do jogador
        de: por('バス停はどこですか？ATMもありますか？', 'すみません、バス停はどこですか？近くにATMもありますか？', 'さとうさん、バス停はどこですか？その近くにATMもありますか？'),
        pt: por('«Basutei wa doko desu ka? Ētīemu mo arimasu ka?» Onde fica o ponto de ônibus? Também tem caixa eletrônico?', 'Com licença, onde fica o ponto de ônibus? Também tem caixa eletrônico por perto?', 'Sato-san, onde fica o ponto de ônibus? Também há caixa eletrônico ali perto?'), ok: true, info: true,
        reply: [diz('sato', {
          A1: ['この道を行って、左です。', '«Kono michi o itte, hidari desu.» Siga esta rua e vire à esquerda.'],
          A2: ['この道を行って、左です。ATMは駅の横ですよ。', 'Siga esta rua e vire à esquerda. O caixa eletrônico fica ao lado da estação.'],
          B1: ['この道をずっと行って、左です。ATMは駅の横にありますよ。', 'Siga sempre por esta rua e vire à esquerda. O caixa eletrônico fica ao lado da estação.'],
        }), diz('sato', {
          A1: ['ATMもありますよ。', '«Ētīemu mo arimasu yo.» Também tem caixa eletrônico.'],
          A2: ['すぐわかりますよ。', 'Você vai achar logo.'],
          B1: ['駅の近くだから、すぐわかりますよ。', 'Como é perto da estação, você vai achar logo.'],
        })],
      },
      { // certa: たいんですが + まっすぐ行って + て na boca do jogador; grava michi:sato e manda à Naoko
        de: por('バス停に行きたいんですが。まっすぐ行って、左ですね。', 'すみません、バス停に行きたいんですが。まっすぐ行って、左ですね。', 'さとうさん、バス停に行きたいんですが、まっすぐ行って左ですね。'),
        pt: por('«Basutei ni ikitai n desu ga. Massugu itte, hidari desu ne.» Eu queria ir ao ponto de ônibus. Vou reto e à esquerda, certo?', 'Com licença, eu queria ir ao ponto de ônibus. Vou reto e à esquerda, certo?', 'Sato-san, eu queria ir ao ponto de ônibus; é ir reto e virar à esquerda, certo?'), ok: true,
        producoes: por(
          ['バス停に行きたいんですが。', 'まっすぐ行って、左ですね。', 'バス停はどこですか？', 'バスていにいきたいんですが。', 'まっすぐいって、ひだりですね。'],
          ['バス停に行きたいんですが。', 'まっすぐ行って、左ですね。', 'バス停はどこですか？', 'バスていにいきたいんですが。', 'まっすぐいって、ひだりですね。'],
          ['バス停に行きたいんですが。', 'まっすぐ行って、左ですね。', 'バス停はどこですか？', 'バスていにいきたいんですが。', 'まっすぐいって、ひだりですね。'],
        ),
        set: ['michi:sato'], reward: { xp: 10, friend: 'Sato', stat: { cultura: 1 } }, rewardOnce: 'michi:sato:xp', effect: 'fechar',
        reply: [diz('sato', {
          A1: ['はい！つぎは、なおこさんです。', '«Hai! Tsugi wa, Naoko-san desu.» Isso! A próxima é a Naoko.'],
          A2: ['はい、そうです！なおこさんにも電話してみてください。', 'Isso mesmo! Experimente ligar para a Naoko também.'],
          B1: ['そうです！なおこさんが二寧坂で待っていますよ。', 'Exatamente! A Naoko está esperando na Ninenzaka.'],
        })],
      },
    ],
  }

  // 3. Naoko (vizinha na Ninenzaka, sem done → capítulo com antes: true): pedir direções por telefone (もしもし / に行きたいんですが / じゃなくて).
  const naoko_michi: DialogNode = {
    curriculo: ['ja.can.pedir-direcoes-por-telefone', 'ja.gram.ikitai-n-desu-ga', 'ja.gram.ja-nakute', 'ja.lex.もしもし', 'ja.lex.ATM'],
    lines: [
      diz('naoko', {
        A1: ['もしもし！なおこです。', '«Moshi moshi! Naoko desu.» Alô! Sou a Naoko.'],
        A2: ['もしもし、なおこです。さとうさんから聞きましたよ。', 'Alô, sou a Naoko. O Sato-san me contou.'],
        B1: ['もしもし、なおこです。さとうさんから電話の練習のことを聞きましたよ。', 'Alô, sou a Naoko. O Sato-san me falou do treino de telefonema.'],
      }),
      diz('naoko', {
        A1: ['いま、どこへ行きたいですか？', '«Ima, doko e ikitai desu ka?» Aonde você quer ir agora?'],
        A2: ['いま、駅のATMへ行きたいですか？', 'Você quer ir ao caixa eletrônico da estação agora?'],
        B1: ['いま、駅の横のATMへ行きたいのですか？電話で聞いてみましょう。', 'Você quer ir ao caixa eletrônico ao lado da estação agora? Vamos perguntar por telefone.'],
      }),
      diz('naoko', {
        A1: ['ATMは、駅の横です。', '«Ētīemu wa, eki no yoko desu.» O caixa eletrônico é ao lado da estação.'],
        A2: ['ATMは、中じゃなくて、駅の横にありますよ。', 'O caixa eletrônico não é dentro, fica ao lado da estação.'],
        B1: ['ATMは、駅の中じゃなくて、駅の横にあります。間違えやすいですね。', 'O caixa eletrônico não fica dentro da estação, mas ao lado. É fácil confundir, né?'],
      }),
      diz('naoko', {
        A1: ['電話で言ってください。', '«Denwa de itte kudasai.» Diga ao telefone, por favor.'],
        A2: ['さあ、「もしもし」から言ってみてください。', 'Vamos lá, tente falar começando por “alô”.'],
        B1: ['さあ、「もしもし」と言って、行きたい場所を聞いてみてください。', 'Vamos lá, diga “alô” e pergunte sobre o lugar aonde quer ir.'],
      }),
      // eco cruzado do fio shiki: viagem da Mika
      diz('naoko', {
        A1: ['みかさんも、元気ですね。', '«Mika-san mo, genki desu ne.» A Mika também está animada, né?'],
        A2: ['みかさんに会いましたね。旅行の話、楽しいですね。', 'Você encontrou a Mika, né? As histórias de viagem são divertidas, né?'],
        B1: ['みかさんに会いましたね。お寺や温泉の話をしていましたよ。', 'Você encontrou a Mika, né? Ela estava falando do templo e de fontes termais.'],
      }, 'shiki:mika'),
    ],
    choices: [
      { // errada: desliga sem perguntar o caminho; Naoko reformula com もしもし e に行きたいんですが
        de: por('さようなら！またあした。', 'すみません、さようなら。またあした。', 'もう帰ります。さようなら、またあした。'),
        pt: por('«Sayōnara! Mata ashita.» Tchau! Até amanhã.', 'Desculpe, tchau. Até amanhã.', 'Já vou voltar. Tchau, até amanhã.'), ok: false,
        reply: [diz('naoko', {
          A1: ['あれ、もう終わり？', '«Are, mō owari?» Ué, já acabou?'],
          A2: ['あれ、まだ道を聞いていませんよ。', 'Ué, você ainda não perguntou o caminho.'],
          B1: ['あら、まだ道を聞いていませんよ。もういちど電話してみましょう。', 'Ora, você ainda não perguntou o caminho. Vamos tentar ligar de novo.'],
        }), diz('naoko', {
          A1: ['もしもし、ATMに行きたいんですが。', '«Moshi moshi, Ētīemu ni ikitai n desu ga.» Alô, eu queria ir ao caixa eletrônico…'],
          A2: ['「もしもし、ATMに行きたいんですが」と言ってみてください。', 'Tente dizer: “Alô, eu queria ir ao caixa eletrônico…”.'],
          B1: ['「もしもし、ATMに行きたいんですが」と丁寧に言ってみましょう。', 'Experimente dizer com educação: “Alô, eu queria ir ao caixa eletrônico…”.'],
        })],
      },
      { // curiosidade: じゃなくて + ATM na boca do jogador
        de: por('ATMは、中じゃなくて、横ですか？', 'すみません、ATMは駅の中じゃなくて、横ですか？', 'なおこさん、ATMは駅の中じゃなくて、駅の横にありますか？'),
        pt: por('«Ētīemu wa, naka ja nakute, yoko desu ka?» O caixa eletrônico não é dentro, é ao lado?', 'Com licença, o caixa eletrônico não é dentro da estação, é ao lado?', 'Naoko, o caixa eletrônico não fica dentro da estação, mas ao lado da estação?'), ok: true, info: true,
        reply: [diz('naoko', {
          A1: ['はい、中じゃなくて、横です。', '«Hai, naka ja nakute, yoko desu.» Sim, não é dentro, é ao lado.'],
          A2: ['はい、駅の中じゃなくて、駅の横にありますよ。', 'Sim, não fica dentro da estação, mas ao lado da estação.'],
          B1: ['そうです、トイレは中ですが、ATMは中じゃなくて駅の横ですよ。', 'Isso mesmo: o banheiro fica dentro, mas o caixa eletrônico não é dentro, é ao lado da estação.'],
        })],
      },
      { // certa: もしもし + に行きたいんですが + たいんですが + ATM na boca do jogador; fecha o fio michi
        de: por('もしもし、ATMに行きたいんですが。', 'もしもし、すみません。駅のATMに行きたいんですが。', 'もしもし、なおこさんですか？駅の横のATMに行きたいんですが。'),
        pt: por('«Moshi moshi, Ētīemu ni ikitai n desu ga.» Alô, eu queria ir ao caixa eletrônico.', 'Alô, com licença. Eu queria ir ao caixa eletrônico da estação.', 'Alô, é a Naoko? Eu queria ir ao caixa eletrônico ao lado da estação.'), ok: true,
        producoes: por(
          ['もしもし、ATMに行きたいんですが。', 'ATMに行きたいんですが。', '駅のATMに行きたいんですが。', 'もしもし、えきのよこにいきたいんですが。', 'えきにいきたいんですが。'],
          ['もしもし、ATMに行きたいんですが。', 'ATMに行きたいんですが。', '駅のATMに行きたいんですが。', 'もしもし、えきのよこにいきたいんですが。', 'えきにいきたいんですが。'],
          ['もしもし、ATMに行きたいんですが。', 'ATMに行きたいんですが。', '駅の横のATMに行きたいんですが。', 'もしもし、えきのよこにいきたいんですが。', 'えきにいきたいんですが。'],
        ),
        set: ['michi:naoko'], reward: { xp: 20, friend: 'Naoko', stat: { cultura: 1 } }, rewardOnce: 'michi:naoko:xp', effect: 'fechar',
        reply: [diz('naoko', {
          A1: ['はい！いいですね。すぐわかりますよ。', '«Hai! Ii desu ne. Sugu wakarimasu yo.» Sim! Muito bem. Você vai achar logo.'],
          A2: ['はい、とてもいいですね！この道を行けばわかりますよ。', 'Sim, muito bem! Se seguir esta rua, vai achar logo.'],
          B1: ['とても丁寧で上手ですね！これで京都の道はもう安心ですよ。', 'Muito educado e bem falado! Com isso você já pode andar tranquilo por Kyoto.'],
        })],
      },
    ],
  }

  return { ren_michi, sato_michi, naoko_michi }
}

export const MICHI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Ren já passou o bilhete das plainas (ren:kanna). */
export const FIO_MICHI: Fio = {
  id: 'michi', titulo: 'O caminho da ferramenta', abre: 'ren:kanna',
  etapas: [
    { feito: 'michi:ren', objetivo: 'Peça ao Ren ajuda para ler o modo de usar da plaina', onde: 'Ren, na loja de ferramentas (道具屋)' },
    { feito: 'michi:sato', objetivo: 'Confirme com o Sato-san o caminho a pé até o ponto de ônibus', onde: 'Sato-san, na loja de ferramentas' },
    { feito: 'michi:naoko', objetivo: 'Peça direções por telefone para a Naoko até o caixa eletrônico', onde: 'Naoko, na alameda da Ninenzaka' },
  ],
}
