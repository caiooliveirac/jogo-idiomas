// Missão "De onde viemos?" (fio `kara` do caderno; issue #520). Gancho: a Sakura (café em frente ao templo)
// monta um quadro de boas-vindas com o 名前 e o 国 de quem chega à rua do templo; mostra o próprio めいし e
// pergunta a origem do herói (どちらからですか / ブラジルから来ました, Lição 3). Depois o herói procura o
// Yūki (neto da Tanaka, veio de Osaka) e fecha com o Sota, na 京都駅, dizendo onde fica a 改札 (あそこです).
// Fato real: a rua do templo em Higashiyama recebe gente de todo o Japão; o cartão de visita (meishi) com
// nome e país é o jeito japonês de se apresentar. Paralela ao fio `matsuri` (o festival do templo).
// Moradores com ficha de conversa livre (haruto, tanaka, mei, fumiko, kazuo, kosei) ficam de nó único: por
// isso o fio passa pela Sakura, pelo Yūki e pelo Sota, que não têm ficha.
// Só dados (T-06). Flags `kara:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sakura (café em frente ao templo): o quadro de boas-vindas, o めいし com 名前/国 e a origem do herói.
  const sakura_kara: DialogNode = {
    curriculo: ['ja.can.perguntar-origem', 'ja.gram.kara-kimashita', 'ja.esc.kanji-a1-l03', 'ja.lex.めいし', 'ja.lex.ようこそ'],
    lines: [
      diz('sakura', {
        A1: ['こんにちは！ようこそ！', '«Konnichiwa! Yōkoso!» Olá! Bem-vindo!'],
        A2: ['こんにちは！ようこそ、カフェへ！', 'Olá! Bem-vindo ao café!'],
        B1: ['こんにちは！お寺のまえのカフェへ、ようこそ！', 'Olá! Bem-vindo ao café em frente ao templo!'],
      }),
      diz('sakura', {
        A1: ['わたしのめいしです。見て。', '«Watashi no meishi desu. Mite.» Este é o meu cartão de visita. Veja.'],
        A2: ['わたしのめいしです。見てください。', 'Este é o meu cartão de visita. Veja, por favor.'],
        B1: ['わたしのめいしです。名前と国が書いてあります。', 'Este é o meu cartão de visita. O nome e o país estão escritos.'],
      }),
      diz('sakura', {
        A1: ['名前：さくら。国：日本。', '«Namae: Sakura. Kuni: Nihon.» Nome: Sakura. País: Japão.'],
        A2: ['名前はさくら、国は日本です。', 'O nome é Sakura; o país é o Japão.'],
        B1: ['名前：さくら。国：日本。ようこそ、京都へ！', 'Nome: Sakura. País: Japão. Bem-vindo a Kyoto!'],
      }),
      diz('sakura', {
        A1: ['どちらからですか？', '«Dochira kara desu ka?» De onde você vem?'],
        A2: ['どちらから来ましたか？', 'De onde você veio?'],
        B1: ['ご出身は、どちらですか？', 'Qual é a sua origem?'],
      }),
      // eco do outro fio: o chá comprado no konbini do Kenji (flag própria, nunca as antigas)
      diz('sakura', {
        A1: ['けんじさんの店ですね。', '«Kenji-san no mise desu ne.» É a loja do Kenji, né?'],
        A2: ['けんじさんの店ですね。', 'É a loja do Kenji, né?'],
        B1: ['けんじさんの店ですね。', 'É a loja do Kenji, né?'],
      }, 'matsuri:kenji'),
      diz('sakura', {
        A1: ['おちゃを買いましたね。', '«Ocha o kaimashita ne.» Você comprou chá, né?'],
        A2: ['おちゃを買いましたね。祭りですね。', 'Você comprou chá, né? É para o festival, né?'],
        B1: ['おちゃを買いましたね。祭りの準備ですね。', 'Você comprou chá, né? É para a preparação do festival, né?'],
      }, 'matsuri:kenji'),
    ],
    choices: [
      { // errada: o herói diz que veio do Japão (é do Brasil); ela reformula com a forma certa
        de: por('わたしは日本から来ました。', 'わたしは日本から来ましたよ。', 'わたしは、日本から来ました。国は日本です。'),
        pt: por('«Watashi wa Nihon kara kimashita.» Eu vim do Japão.', 'Eu vim do Japão, sabe.', 'Eu vim do Japão. Meu país é o Japão.'), ok: false,
        reply: [diz('sakura', {
          A1: ['いいえ、ちがいます。', '«Iie, chigaimasu.» Não, está errado.'],
          A2: ['ちがいますよ。', 'Está errado.'],
          B1: ['ちがいますよ。', 'Está errado.'],
        }), diz('sakura', {
          A1: ['日本は、わたしの国です。', '«Nihon wa, watashi no kuni desu.» O Japão é o meu país.'],
          A2: ['日本は、わたしの国ですよ。', 'O Japão é o meu país, sabe.'],
          B1: ['日本は、わたしの国ですよ。めいしを見てください。', 'O Japão é o meu país. Veja o cartão.'],
        }), diz('sakura', {
          A1: ['どちらから来ましたか？', '«Dochira kara kimashita ka?» De onde você veio?'],
          A2: ['あなたは、どちらから来ましたか？', 'E você, de onde veio?'],
          B1: ['あなたはブラジルから来ましたね？もういちど、どうぞ。', 'Você veio do Brasil, certo? Mais uma vez, pode falar.'],
        })],
      },
      { // curiosidade: o herói pergunta pelo cartão (名前/国 na boca do jogador)
        de: por('これは、めいしですか？名前と国ですか？', 'これは、めいしですか？名前と国が書いてありますか？', 'このめいしには、名前と国が書いてありますか？'),
        pt: por('«Kore wa, meishi desu ka? Namae to kuni desu ka?» Isto é um cartão de visita? São o nome e o país?', 'Isto é um cartão de visita? O nome e o país estão escritos?', 'Neste cartão estão escritos o nome e o país?'), ok: true, info: true,
        reply: [diz('sakura', {
          A1: ['はい、めいしです。名前と国です。', '«Hai, meishi desu. Namae to kuni desu.» Sim, é um cartão. Nome e país.'],
          A2: ['はい、めいしです。名前と国が書いてあります。', 'Sim, é um cartão. O nome e o país estão escritos.'],
          B1: ['はい、めいしです。名前と国が書いてあります。ようこそ、京都へ！', 'Sim, é um cartão. O nome e o país estão escritos. Bem-vindo a Kyoto!'],
        })],
      },
      { // certa: o herói pergunta a origem e diz a sua; grava a flag que abre o fio
        de: por('どちらからですか？わたしはブラジルから来ました。', 'わたしは、ブラジルから来ました。さくらさんは、どちらからですか？', 'ご出身は、どちらですか？わたしはブラジルから来ました。'),
        pt: por('«Dochira kara desu ka? Watashi wa Burajiru kara kimashita.» De onde você vem? Eu vim do Brasil.', 'Eu vim do Brasil. E você, Sakura, de onde é?', 'Qual é a sua origem? Eu vim do Brasil.'), ok: true,
        producoes: por(
          ['どちらからですか？', 'わたしはブラジルから来ました。', 'ブラジルから来ましたよ。', 'ブラジルからきました。', 'どちらからきましたか？'],
          ['どちらからですか？', 'わたしはブラジルから来ました。', 'ブラジルから来ましたよ。', 'ブラジルからきました。', 'さくらさんは、どちらからきましたか？'],
          ['ご出身は、どちらですか？', 'わたしはブラジルから来ました。', 'ブラジルから来ましたよ。', 'ブラジルからきました。', 'ごしゅっしんは、どちらですか？'],
        ),
        set: ['kara:sakura'], reward: { xp: 10, friend: 'Sakura', stat: { cultura: 1 } }, rewardOnce: 'kara:sakura:xp', effect: 'fechar',
        reply: [diz('sakura', {
          A1: ['いいですね！ようこそ！つぎは、ユウキさんです。', '«Ii desu ne! Yōkoso! Tsugi wa, Yūki-san desu.» Que bom! Bem-vindo! O próximo é o Yūki.'],
          A2: ['いいですね！ようこそ！つぎは、たなかさんのところのユウキさんです。', 'Que bom! Bem-vindo! O próximo é o Yūki, da casa da Tanaka.'],
          B1: ['ブラジル！いいですね。ようこそ！つぎは、ユウキさんです。大阪から来ましたよ。', 'Brasil! Que bom. Bem-vindo! O próximo é o Yūki; ele veio de Osaka.'],
        })],
      },
    ],
  }

  // 2. Yūki (casa de chá da Tanaka, Sannenzaka): o neto que veio de Osaka; から来ました / に住んでいます.
  const yuki_kara: DialogNode = {
    curriculo: ['ja.can.perguntar-origem', 'ja.gram.kara-kimashita', 'ja.gram.ni-sunde-imasu', 'ja.lex.お寺'],
    lines: [
      diz('yuki', {
        A1: ['こんにちは！ユウキです。', '«Konnichiwa! Yūki desu.» Olá! Sou o Yūki.'],
        A2: ['こんにちは！ユウキです。たなかさんのところです。', 'Olá! Sou o Yūki; estou na casa da Tanaka.'],
        B1: ['こんにちは！ユウキです。たなかさんの孫です。', 'Olá! Sou o Yūki, neto da Tanaka.'],
      }),
      diz('yuki', {
        A1: ['大阪から来ました。', '«Ōsaka kara kimashita.» Vim de Osaka.'],
        A2: ['大阪から来ました。たなかさんに、会いに来ました。', 'Vim de Osaka. Vim ver a Tanaka.'],
        B1: ['大阪から来ました。今日は休みで、たなかさんに会いに来ました。', 'Vim de Osaka. Hoje é folga; vim ver a Tanaka.'],
      }),
      diz('yuki', {
        A1: ['いま、大阪に住んでいます。', '«Ima, Ōsaka ni sunde imasu.» Agora moro em Osaka.'],
        A2: ['いま、大阪に住んでいます。', 'Agora moro em Osaka.'],
        B1: ['いま、大阪に住んでいます。京都には、よく来ます。', 'Agora moro em Osaka. Venho a Kyoto com frequência.'],
      }),
      diz('yuki', {
        A1: ['お寺は、きれいです。', '«Otera wa, kirei desu.» O templo é bonito.'],
        A2: ['お寺は、きれいですね。だんごも、おいしいです。', 'O templo é bonito, né? O dango também é gostoso.'],
        B1: ['お寺は、きれいですね。たなかさんのだんごも、おいしいですよ。', 'O templo é bonito, né? O dango da Tanaka também é gostoso.'],
      }),
    ],
    choices: [
      { // errada: o herói acha que o Yūki veio de Kyoto; ele reformula com から来ました
        de: por('ユウキさんは、京都から来ましたか？', 'ユウキさんは、京都から来ましたか？', 'ユウキさんは、京都から来ましたか？大阪じゃなくて？'),
        pt: por('«Yūki-san wa, Kyōto kara kimashita ka?» Você veio de Kyoto?', 'Você veio de Kyoto?', 'Você veio de Kyoto? Não de Osaka?'), ok: false,
        reply: [diz('yuki', {
          A1: ['いいえ、ちがいます。大阪から来ました。', '«Iie, chigaimasu. Ōsaka kara kimashita.» Não, está errado. Vim de Osaka.'],
          A2: ['ちがいますよ。大阪から来ました。', 'Está errado. Vim de Osaka.'],
          B1: ['ちがいますよ。大阪から来ました。京都には、よく来ます。', 'Está errado. Vim de Osaka. Venho a Kyoto com frequência.'],
        })],
      },
      { // curiosidade: に住んでいます na boca do herói; a resposta segue o cânone da Lição 4 (pai e mãe em Kyoto)
        de: por('大阪に住んでいますか？', 'ユウキさんは、どこに住んでいますか？', 'ユウキさんの家族も、大阪に住んでいますか？'),
        pt: por('«Ōsaka ni sunde imasu ka?» Você mora em Osaka?', 'Onde você mora, Yūki?', 'A sua família também mora em Osaka, Yūki?'), ok: true, info: true,
        reply: [diz('yuki', {
          A1: ['はい、大阪に住んでいます。', '«Hai, Ōsaka ni sunde imasu.» Sim, moro em Osaka.'],
          A2: ['いまは、大阪に住んでいます。父と母は京都です。', 'Agora moro em Osaka. Meu pai e minha mãe estão em Kyoto.'],
          B1: ['いいえ、父と母は京都です。わたしは大学の近く、大阪に住んでいます。', 'Não, meu pai e minha mãe moram em Kyoto. Eu moro em Osaka, perto da faculdade.'],
        })],
      },
      { // certa: o herói diz a própria origem e pergunta a do Yūki; grava a flag e manda à estação
        de: por('わたしはブラジルから来ました。ユウキさんは、どちらからですか？', 'わたしはブラジルから来ました。いまは、京都に住んでいます。ユウキさんは、どちらからですか？', 'わたしはブラジルから来ました。いまは京都に住んでいます。ユウキさんは、どちらから来ましたか？'),
        pt: por('«Watashi wa Burajiru kara kimashita. Yūki-san wa, dochira kara desu ka?» Eu vim do Brasil. De onde você vem, Yūki?', 'Eu vim do Brasil. Agora moro em Kyoto. De onde você vem, Yūki?', 'Eu vim do Brasil. Agora moro em Kyoto. De onde você veio, Yūki?'), ok: true,
        producoes: por(
          ['ブラジルから来ましたよ。', 'わたしはブラジルから来ました。', 'どちらからですか？', 'ブラジルからきました。', 'ユウキさんは、どちらからきましたか？'],
          ['ブラジルから来ましたよ。', 'わたしはブラジルから来ました。', 'どちらからですか？', 'ブラジルからきました。', 'ユウキさんは、どちらからきましたか？'],
          ['ブラジルから来ましたよ。', 'わたしはブラジルから来ました。', 'どちらからですか？', 'ブラジルからきました。', 'ユウキさんは、どちらからきましたか？'],
        ),
        set: ['kara:yuki'], reward: { xp: 10, friend: 'Yūki', stat: { cultura: 1 } }, rewardOnce: 'kara:yuki:xp', effect: 'fechar',
        reply: [diz('yuki', {
          A1: ['いいですね！つぎは、駅です。', '«Ii desu ne! Tsugi wa, eki desu.» Que bom! O próximo é a estação.'],
          A2: ['いいですね！つぎは、駅のそうたさんです。', 'Que bom! O próximo é o Sota, da estação.'],
          B1: ['いいですね！ブラジルから京都へ、ですね。つぎは、駅のそうたさんです。', 'Que bom! Do Brasil para Kyoto, né? O próximo é o Sota, da estação.'],
        })],
      },
    ],
  }

  // 3. Sota (京都駅): o amigo de Osaka que ainda não chegou (いません) e a 改札 que o herói aponta (あそこです).
  const sota_kara: DialogNode = {
    curriculo: ['ja.can.perguntar-onde-objeto-esta', 'ja.gram.imasen', 'ja.lex.改札', 'ja.lex.あそこ'],
    lines: [
      diz('sota', {
        A1: ['こんにちは。駅です。', '«Konnichiwa. Eki desu.» Olá. Aqui é a estação.'],
        A2: ['こんにちは。京都駅です。', 'Olá. Aqui é a estação de Kyoto.'],
        B1: ['こんにちは。京都駅は、今日もにぎやかです。', 'Olá. A estação de Kyoto está animada hoje também.'],
      }),
      diz('sota', {
        A1: ['大阪から、友だちが来ます。', '«Ōsaka kara, tomodachi ga kimasu.» Um amigo vem de Osaka.'],
        A2: ['大阪から、友だちが来ます。いま、待っています。', 'Um amigo vem de Osaka. Estou esperando agora.'],
        B1: ['大阪から、友だちが来ます。改札で、待っています。', 'Um amigo vem de Osaka. Estou esperando na catraca.'],
      }),
      diz('sota', {
        A1: ['まだ、いません。', '«Mada, imasen.» Ainda não está aqui.'],
        A2: ['友だちは、まだいません。', 'O amigo ainda não está aqui.'],
        B1: ['でも、友だちは、まだいません。', 'Mas o amigo ainda não está aqui.'],
      }),
      diz('sota', {
        A1: ['改札は、どこですか？', '«Kaisatsu wa, doko desu ka?» Onde fica a catraca?'],
        A2: ['では、教えてください。改札は、どこですか？', 'Então, me diga: onde fica a catraca?'],
        B1: ['では、教えてください。改札は、どこですか？', 'Então, me diga: onde fica a catraca?'],
      }),
      // eco do outro fio: a preparação do festival do Sora (flag própria)
      diz('sota', {
        A1: ['祭りの準備、していますね。', '«Matsuri no junbi, shite imasu ne.» Você está preparando o festival, né?'],
        A2: ['祭りの準備、していますね。', 'Você está preparando o festival, né?'],
        B1: ['祭りの準備、していますね。駅も、にぎやかです。', 'Você está preparando o festival, né? A estação também fica animada.'],
      }, 'matsuri:sora'),
    ],
    choices: [
      { // errada: o herói diz que não há catraca (ありません); ele reformula com あそこです (na Lição 13 o
        // próprio Sota ensinou "ここは改札です": a errada não pode ser "ここ")
        de: por('改札は、ありません。', '改札は、ありませんよ。', '改札は、この駅にはありません。'),
        pt: por('«Kaisatsu wa, arimasen.» Não tem catraca.', 'Não tem catraca, sabe.', 'Esta estação não tem catraca.'), ok: false,
        reply: [diz('sota', {
          A1: ['いいえ、あります。改札は、あそこです。', '«Iie, arimasu. Kaisatsu wa, asoko desu.» Não, tem sim. A catraca é ali.'],
          A2: ['ありますよ。改札は、あそこです。', 'Tem, sim. A catraca é ali.'],
          B1: ['ありますよ。改札は、あそこです。出口の前です。', 'Tem, sim. A catraca é ali. Fica antes da saída.'],
        })],
      },
      { // curiosidade: いません na boca do herói (o amigo que ainda não chegou)
        de: por('友だちは、まだいませんか？', '大阪の友だちは、まだいませんか？', '大阪からの友だちは、まだいませんか？いつ来ますか？'),
        pt: por('«Tomodachi wa, mada imasen ka?» O amigo ainda não está aqui?', 'O amigo de Osaka ainda não está aqui?', 'O amigo de Osaka ainda não está aqui? Quando ele vem?'), ok: true, info: true,
        reply: [diz('sota', {
          A1: ['はい、まだいません。', '«Hai, mada imasen.» Sim, ainda não está.'],
          A2: ['はい、まだいません。待っています。', 'Sim, ainda não está. Estou esperando.'],
          B1: ['はい、まだいません。つぎの電車で、来ます。', 'Sim, ainda não está. Vem no próximo trem.'],
        })],
      },
      { // certa: o herói diz onde a catraca está; grava a flag final do fio
        de: por('改札は、あそこです。', '改札は、あそこです。出口の前です。', 'あそこです。改札は、出口の前にあります。'),
        pt: por('«Kaisatsu wa, asoko desu.» A catraca é ali.', 'A catraca é ali. Fica antes da saída.', 'É ali. A catraca fica antes da saída.'), ok: true,
        producoes: por(
          ['改札は、あそこです。', 'あそこです。', '改札は、あそこですね。', 'かいさつは、あそこです。', 'あそこですよ。'],
          ['改札は、あそこです。', 'あそこです。', '改札は、あそこですね。', 'かいさつは、あそこです。', 'あそこですよ。'],
          ['改札は、あそこです。', 'あそこです。', '改札は、あそこですね。', 'かいさつは、あそこです。', 'あそこですよ。'],
        ),
        set: ['kara:sota'], reward: { xp: 20, friend: 'Sota', stat: { cultura: 1 } }, rewardOnce: 'kara:sota:xp', effect: 'fechar',
        reply: [diz('sota', {
          A1: ['はい！あそこです。よく、わかりましたね。', '«Hai! Asoko desu. Yoku, wakarimashita ne.» Sim! É ali. Você entendeu bem.'],
          A2: ['はい！あそこです。よく、わかりましたね。', 'Sim! É ali. Você entendeu bem.'],
          B1: ['はい！あそこです。よく、わかりましたね。ようこそ、京都へ！', 'Sim! É ali. Você entendeu bem. Bem-vindo a Kyoto!'],
        })],
      },
    ],
  }

  return { sakura_kara, yuki_kara, sota_kara }
}

export const KARA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando a Sakura já ensinou o katakana do café (sakura:l02). */
export const FIO_KARA: Fio = {
  id: 'kara', titulo: 'De onde viemos?', abre: 'sakura:l02',
  etapas: [
    { feito: 'kara:sakura', objetivo: 'Ajude a Sakura: pergunte de onde ela vem e diga a sua origem', onde: 'Sakura, no café em frente ao templo' },
    { feito: 'kara:yuki', objetivo: 'Pergunte ao Yūki de onde ele vem (o neto da Tanaka, de Osaka)', onde: 'Yūki, na casa de chá da Tanaka, na Sannenzaka' },
    { feito: 'kara:sota', objetivo: 'Diga ao Sota onde fica a catraca da estação', onde: 'Sota, na estação 京都駅' },
  ],
}
