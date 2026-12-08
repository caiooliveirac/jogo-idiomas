// Lição 4 do Irodori Starter A1 em Kyoto (`ja.licao.irodori-a1-04`): família, onde mora, idade, foto e post de amigo.
// Yūki (ユウキ), neto da Tanaka-san que estuda em Osaka (cânone em src/content/conversa/kyoto.ts), veio visitar a avó.
// Ao lado da casa de chá, ele e a Tanaka mostram uma foto da família e um post curto no celular.
import type { Dialog, Level } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto e o suporte mudam. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    yuki_foto: {
      curriculo: [
        'ja.can.entender-apresentacao-da-familia',
        'ja.can.perguntar-sobre-foto',
        'ja.gram.to-e',
        'ja.gram.no-posse',
        'ja.esc.kanji-a1-l04',
      ],
      lines: [
        {
          who: 'yuki',
          de: r(por(
            'こんにちは！ユウキです。おちゃ、どうぞ！',
            'こんにちは！たなかさんの孫のユウキです。おちゃをどうぞ！',
            'こんにちは！たなかさんの孫のユウキです。今日は休みで京都に来ました。おちゃをどうぞ！',
          )),
          pt: pt('Konnichiwa! Yūki desu. Ocha, dōzo!', 'Olá! Sou o Yūki (neto da Tanaka-san). Aceite um chá!'),
        },
        {
          who: 'tanaka',
          de: r(por(
            '見て！わたしの家族の写真です。',
            'これ、見てください！わたしの日本の家族の写真です。',
            'ちょうどよかった！これ、わたしの日本の家族の写真なんです。みんな元気ですよ。',
          )),
          pt: pt('Mite! Watashi no kazoku no shashin desu.', 'Olha! É a foto da minha família (no Japão).'),
        },
        {
          who: 'yuki',
          de: r(por(
            '父と母と、子どもです。',
            '左が父と母です。となりに子どもと猫もいますよ！',
            '左が父と母です。真ん中に子どもがいて、横に猫もいます。だれかわかりますか？',
          )),
          pt: pt('Chichi to haha to, kodomo desu.', 'É meu pai, minha mãe e uma criança (com um gato ao lado).'),
        },
      ],
      choices: [
        {
          de: 'あれは、猫ですか？',
          pt: 'Aquele é o gato?',
          ok: false,
          reply: [{
            who: 'yuki',
            de: r(por(
              'いいえ、子どもです！猫は横です。',
              'いいえ、猫じゃないです！猫は横で、となりは子どもですよ。',
              'はは、ちがいますよ！猫は横です。真ん中の子どもは、だれだと思いますか？',
            )),
            pt: pt('Iie, kodomo desu! Neko wa yoko desu.', 'Não, é uma criança! O gato está ao lado.'),
          }],
        },
        {
          de: 'この子どもは、だれですか？',
          pt: 'Quem é esta criança?',
          ok: true,
          producoes: [
            'だれですか？',
            'これは何ですか？',
            '子どもはだれですか？',
            '父と母の写真ですね。',
            'わたしの家族です。',
          ],
          next: 'yuki_idade',
        },
        {
          de: 'これは何ですか？',
          pt: 'O que é isto?',
          ok: true,
          info: true,
          reply: [
            {
              who: 'tanaka',
              de: r(por(
                '日本の家族の写真です！',
                '日本の家族の写真です。後ろにだんごもありますよ！',
                'わたしの家族の写真です。休みの日に、みんなでおちゃとだんごを食べました。',
              )),
              pt: pt('Nihon no kazoku no shashin desu!', 'É a foto da família no Japão!'),
            },
            {
              who: 'yuki',
              de: r(por(
                'だんごも、ありますよ！',
                'おちゃとだんご、おいしかったです！',
                'たなかさんのおちゃとだんごは、家族みんな大好きなんです。',
              )),
              pt: pt('Dango mo, arimasu yo!', 'Tem até dango (na foto)!'),
            },
          ],
        },
      ],
    },
    yuki_idade: {
      curriculo: [
        'ja.can.dizer-onde-mora-e-idade',
        'ja.gram.ni-sunde-imasu',
        'ja.gram.interrogativos',
        'ja.gram.no-posse',
      ],
      lines: [
        {
          who: 'yuki',
          de: r(por(
            'わたしです！写真では8歳です。',
            '小さいわたしです！この写真では8歳でした。',
            '小さいころのわたしです！この写真のときは、まだ8歳だったんですよ。',
          )),
          pt: pt('Watashi desu! Shashin de wa hassai desu.', 'Sou eu! Na foto eu tinha 8 anos.'),
        },
        {
          who: 'yuki',
          de: r(por(
            'いま、大阪に住んでいます。',
            'いまは大阪に住んでいます。父と母は京都です。',
            'いまは大学の近く、大阪に住んでいます。父と母は京都のお寺の近くです。',
          )),
          pt: pt('Ima, Ōsaka ni sunde imasu.', 'Agora eu moro em Osaka (meus pais moram em Kyoto).'),
        },
        {
          who: 'tanaka',
          de: r(por(
            'どこに住んでいますか？',
            'あなたはどこに住んでいますか？',
            'よかったら教えてください。いま、どこに住んでいますか？',
          )),
          pt: pt('Doko ni sunde imasu ka?', 'Onde você mora?'),
        },
        {
          who: 'yuki',
          de: r(por(
            '何歳ですか？',
            'いつ京都へ来ましたか？何歳ですか？',
            'いつ日本へ来ましたか？そして、何歳ですか？',
          )),
          pt: pt('Nansai desu ka?', 'Quantos anos você tem? (Quando veio?)'),
        },
      ],
      choices: [
        {
          de: 'おちゃ、おねがいします。',
          pt: 'Um chá, por favor.',
          ok: false,
          reply: [{
            who: 'tanaka',
            de: r(por(
              'ありがとう！でも、どこに住んでいますか？',
              'おちゃ？ありがとう！でも、どこに住んでいますか？何歳ですか？',
              'おちゃですね、ありがとう！あ、その前に、どこに住んでいますか？何歳ですか？',
            )),
            pt: pt('Arigatō! Demo, doko ni sunde imasu ka?', 'Obrigada! Mas onde você mora? (E quantos anos tem?)'),
          }],
        },
        {
          de: 'いま、日本に住んでいます。ユウキさんは何歳ですか？',
          pt: 'Agora moro no Japão. Quantos anos você tem, Yūki?',
          ok: true,
          producoes: [
            '日本に住んでいます。',
            '京都に住んでいます。',
            '大阪に住んでいます。',
            '何歳ですか？',
            '写真の子どもは8歳です。',
            'はたちです。',
          ],
          reply: [{
            who: 'yuki',
            de: r(por(
              'はたちです！日本、楽しいですか？',
              'いまははたちです！いつ日本へ来ましたか？',
              'いまははたちで学生です！日本に住んでいるんですね。いつ京都へ来ましたか？',
            )),
            pt: pt('Hatachi desu! Nihon, tanoshii desu ka?', 'Tenho 20 anos! Está gostando do Japão?'),
          }],
          next: 'yuki_post',
        },
        {
          de: '父と母は、どこに住んでいますか？',
          pt: 'Onde seus pais moram?',
          ok: true,
          info: true,
          reply: [
            {
              who: 'yuki',
              de: r(por(
                '京都に住んでいます！',
                '父と母は京都に住んでいます！',
                '父と母は京都に住んでいます。あのお寺の近くなので、よく会いに行きます。',
              )),
              pt: pt('Kyōto ni sunde imasu!', 'Moram em Kyoto!'),
            },
            {
              who: 'tanaka',
              de: r(por(
                'お寺の近くです！',
                'あのお寺の近くですよ！',
                'わたしの家からも近くて、休みの日はみんなで集まりますよ。',
              )),
              pt: pt('Otera no chikaku desu!', 'Perto do templo!'),
            },
          ],
        },
      ],
    },
    yuki_post: {
      curriculo: [
        'ja.can.ler-post-de-amigo',
        'ja.can.entender-apresentacao-da-familia',
        'ja.gram.no-posse',
        'ja.gram.ni-sunde-imasu',
        'ja.esc.kanji-a1-l04',
      ],
      lines: [
        {
          who: 'yuki',
          de: r(por(
            'スマホ、見て！友だちの投稿です。',
            'あ、スマホを見てください！大阪の友だちの投稿です。',
            'あ、ちょっとスマホを見てください！大阪に住んでいる友だちの新しい投稿です。',
          )),
          pt: pt('Sumaho, mite! Tomodachi no tōkō desu.', 'Olha o celular! É o post de um amigo (de Osaka).'),
        },
        {
          who: 'yuki',
          de: r(por(
            '「日本の京都！お寺でだんご！」',
            '「日本の京都のお寺です！だんご、おいしい！」',
            '「日本の京都に来ました！お寺の前で、だんごを食べました！」',
          )),
          pt: pt('"Nihon no Kyōto! Otera de dango!"', '"Kyoto no Japão! Dango no templo!"'),
        },
        {
          who: 'yuki',
          de: r(por(
            '「父と母！子どもは5歳です。」',
            '「父と母と、5歳の子どもです。みんな元気！」',
            '「父と母と、5歳の子どもと一緒です。家族みんな元気です！」',
          )),
          pt: pt('"Chichi to haha! Kodomo wa gosai desu."', '"Pai e mãe! A criança tem 5 anos."'),
        },
        {
          who: 'tanaka',
          de: r(por(
            '子どもは、何歳ですか？',
            'お寺のだんごですね！子どもは何歳ですか？',
            'お寺の前でみんな笑顔ですね。この投稿の子どもは、何歳でしたか？',
          )),
          pt: pt('Kodomo wa, nansai desu ka?', 'Quantos anos tem a criança (do post)?'),
        },
      ],
      choices: [
        {
          de: '子どもは8歳です。',
          pt: 'A criança tem 8 anos.',
          ok: false,
          reply: [{
            who: 'yuki',
            de: r(por(
              'いいえ、投稿を見て！5歳です。',
              'いいえ、8歳はわたしです！投稿を見て、子どもは5歳です。',
              'はは、8歳はさっきのわたしの写真です！投稿の子どもは5歳ですよ。',
            )),
            pt: pt('Iie, tōkō o mite! Gosai desu.', 'Não, olha o post! Tem 5 anos (8 anos era eu na foto!).'),
          }],
        },
        {
          de: '5歳です！日本の家族、すごいですね！',
          pt: 'Tem 5 anos! A família no Japão é incrível!',
          ok: true,
          producoes: [
            '5歳です。',
            '子どもは5歳です。',
            '日本の家族の写真ですね。',
            'お寺のだんご、おいしいですね。',
            'ありがとうございます！',
          ],
          reply: [{
            who: 'tanaka',
            de: r(por(
              'ありがとう！またおちゃとだんご、どうぞ！',
              'ありがとう！またいつでも、おちゃとだんごをどうぞ！',
              'よく読めましたね、ありがとう！またおちゃとだんごを食べに来てくださいね。',
            )),
            pt: pt('Arigatō! Mata ocha to dango, dōzo!', 'Obrigada! Volte sempre para um chá e dango!'),
          }],
          set: ['yuki:l04'],
          reward: { xp: 15, friend: 'Yūki', stat: { cultura: 1 } },
          rewardOnce: 'yuki:l04:premio',
          effect: 'fechar',
        },
        {
          de: 'この友だちは、どこに住んでいますか？',
          pt: 'Onde este amigo mora?',
          ok: true,
          info: true,
          reply: [
            {
              who: 'yuki',
              de: r(por(
                '大阪に住んでいます！',
                '大阪に住んでいます。',
                '大阪に住んでいます。',
              )),
              pt: pt('Ōsaka ni sunde imasu!', 'Mora em Osaka!'),
            },
            {
              who: 'yuki',
              de: r(por(
                '昨日、京都へ来ました！',
                '昨日、家族と京都へ旅行に来ました！',
                '昨日、家族みんなで京都のお寺へ旅行に来たそうです。',
              )),
              pt: pt('Kinō, Kyōto e kimashita!', 'Veio para Kyoto ontem (com a família)!'),
            },
          ],
        },
      ],
    },
  }
}

export const licao04: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-04',
  npcs: [
    {
      id: 'yuki', role: 'Neto da Tanaka-san', summary: 'Tem 20 anos, estuda em Osaka e veio visitar a avó na casa de chá; alegre, mostra a foto da família e posts no celular e gosta de dango.',
      curriculo: [
        'ja.can.entender-apresentacao-da-familia',
        'ja.can.dizer-onde-mora-e-idade',
        'ja.can.perguntar-sobre-foto',
        'ja.can.ler-post-de-amigo',
      ],
      who: 'yuki',
      at: { x: 19.5, z: 6.5 },
      node: 'yuki_foto',
      done: 'yuki:l04',
      color: '#4f6d82',
      modelo: 'player_m',
    },
  ],
  speakers: { yuki: 'Yūki (ユウキ)' },
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
}
