// Lição 12 do Irodori Starter A1 em Kyoto (`ja.licao.irodori-a1-12`):
// aviso de evento do festival do templo, perguntar se vai, convidar/combinar, finalidade (V-に行きます) e resposta por mensagem.
// Morador novo: Sora (そら), voluntário do festival do templo a leste do torii (`x: 11.5, z: -4.5`).
import type { Dialog, Level } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string | T) => {
    const s = typeof sentido === 'string' ? sentido : sentido[n]
    return n === 'A1' ? `«${romaji}» ${s}` : s
  }
  return {
    sora_aviso: {
      curriculo: [
        'ja.can.ler-aviso-de-evento',
        'ja.gram.ga-arimasu-evento',
        'ja.esc.kanji-a1-l12',
      ],
      lines: [
        {
          who: 'sora',
          de: r(por(
            'こんにちは！わたしは、そらです。',
            'こんにちは！お寺のイベントのそらです。',
            'こんにちは！今年のお寺の祭りの案内を出している、そらです。',
          )),
          pt: pt('Konnichiwa! Watashi wa, Sora desu.', por(
            'Olá! Eu sou o Sora.',
            'Olá! Sou o Sora, dos eventos do templo.',
            'Olá! Sou o Sora, estou colocando o aviso do festival do templo deste ano.',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            'あおいさんから聞きました！',
            'あおいさんから聞きましたよ！',
            'あおいさんから聞きましたよ！',
          )),
          pt: pt('Aoi-san kara kikimashita!', 'A Aoi me contou!'),
          if: 'l11:hobby:ongaku',
        },
        {
          who: 'sora',
          de: r(por(
            '音楽が好きですね！',
            '音楽が大好きなんですね。',
            '音楽が大好きなんですね。祭りにも音楽がありますよ。',
          )),
          pt: pt('Ongaku ga suki desu ne!', por(
            'Você gosta de música, né!',
            'Você adora música, né.',
            'Você adora música, né. No festival também vai ter música!',
          )),
          if: 'l11:hobby:ongaku',
        },
        {
          who: 'sora',
          de: r(por(
            'あおいさんから聞きました！',
            'あおいさんから聞きましたよ！',
            'あおいさんから聞きましたよ！',
          )),
          pt: pt('Aoi-san kara kikimashita!', 'A Aoi me contou!'),
          if: 'l11:hobby:shashin',
        },
        {
          who: 'sora',
          de: r(por(
            '写真が好きですね！',
            '写真が大好きなんですね。',
            '写真が大好きなんですね。お寺の祭りは写真がきれいですよ。',
          )),
          pt: pt('Shashin ga suki desu ne!', por(
            'Você gosta de fotografia, né!',
            'Você adora fotografia, né.',
            'Você adora fotografia, né. O festival do templo rende fotos lindas!',
          )),
          if: 'l11:hobby:shashin',
        },
        {
          who: 'sora',
          de: r(por(
            '今日、壁の案内を見てください！',
            '今日、お寺の壁に案内を出しました。見てください！',
            '今日、壁に案内を出しました。今週のイベントです。見てみてください。',
          )),
          pt: pt('Kyō, kabe no annai o mite kudasai!', por(
            'Hoje, dê uma olhada no aviso na parede!',
            'Hoje coloquei o aviso na parede do templo. Dê uma olhada!',
            'Hoje coloquei o aviso na parede. É o evento desta semana. Dê uma olhada.',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '「今年のお寺の祭り」',
            '「今年のお寺の祭り · 無料」',
            '「今年のお寺の祭り · 今週のイベント · 無料」',
          )),
          pt: pt('“Kotoshi no otera no matsuri”', por(
            '“Festival do templo deste ano”',
            '“Festival do templo deste ano · Gratuito”',
            '“Festival do templo deste ano · Evento desta semana · Gratuito”',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '「いつ：5月8日 · 3時」',
            '「いつ：5月8日（今週）· 午後3時」',
            '「いつ：5月8日（今週）· 午後3時から」',
          )),
          pt: pt('“Itsu: Gogatsu yōka · sanji”', por(
            '“Quando: 8 de maio · 3h”',
            '“Quando: 8 de maio (esta semana) · 3h da tarde”',
            '“Quando: 8 de maio (esta semana) · a partir das 3h da tarde”',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '「場所：お寺 · 音楽とだんご」',
            '「場所：お寺の庭 · 音楽とたなかさんのだんごとおちゃ」',
            '「場所：お寺の庭 · 音楽のイベントと、たなかさんのだんごとおちゃ」',
          )),
          pt: pt('“Basho: otera · ongaku to dango”', por(
            '“Local: templo · música e dango”',
            '“Local: jardim do templo · música, dango e chá da Tanaka-san”',
            '“Local: jardim do templo · evento de música, dango e chá da Tanaka-san”',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '今度、お寺で祭りがあります。',
            '今週、5月8日にお寺で祭りがあります。',
            '今週の5月8日に、お寺の庭で楽しい祭りがあります。',
          )),
          pt: pt('Kondo, otera de matsuri ga arimasu.', por(
            'Em breve tem festival no templo.',
            'Esta semana, no dia 8 de maio, tem festival no templo.',
            'No dia 8 de maio desta semana vai ter um festival animado no jardim do templo.',
          )),
        },
      ],
      choices: [
        {
          de: '今日、こうぼうで祭りがあります。',
          pt: pt('Kyō, kōbō de matsuri ga arimasu.', 'Hoje tem festival na oficina.'),
          ok: false,
          reply: [
            {
              who: 'sora',
              de: r(por(
                'ちがいますよ！',
                'こうぼうじゃないですよ！',
                'こうぼうじゃなくて、お寺の庭ですよ！',
              )),
              pt: pt('Chigaimasu yo!', por(
                'Não é isso!',
                'Não é na oficina!',
                'Não é na oficina, é no jardim do templo!',
              )),
            },
            {
              who: 'sora',
              de: r(por(
                '5月8日、お寺です。',
                '5月8日、お寺で祭りがあります。',
                'それに、今日じゃなくて、今週の5月8日ですよ。',
              )),
              pt: pt('Gogatsu yōka, otera desu.', por(
                'É dia 8 de maio, no templo.',
                'Tem festival no templo no dia 8 de maio.',
                'E não é hoje: é dia 8 de maio, esta semana.',
              )),
            },
          ],
        },
        {
          de: 'はるとさんとメイさんも来ますか？',
          pt: pt('Haruto-san to Mei-san mo kimasu ka?', 'O Haruto e a Mei também vêm?'),
          ok: true,
          info: true,
          reply: [
            {
              who: 'sora',
              de: r(por(
                'はい、来ますよ！',
                'はい、はるとさんもメイさんも来ますよ！',
                'はい、はるとさんもメイさんも来ますよ。',
              )),
              pt: pt('Hai, kimasu yo!', por(
                'Sim, eles vêm!',
                'Sim, o Haruto e a Mei vêm também!',
                'Sim, o Haruto e a Mei vêm também.',
              )),
            },
            {
              who: 'sora',
              de: r(por(
                'だんごもありますよ！',
                'たなかさんのだんごもあります。',
                'たなかさんがおちゃとだんごを作ります。',
              )),
              pt: pt('Dango mo arimasu yo!', por(
                'Também tem dango!',
                'Também tem o dango da Tanaka-san.',
                'A Tanaka-san vai preparar chá e dango.',
              )),
            },
          ],
        },
        {
          de: '5月8日、3時にお寺で祭りがありますね！',
          pt: pt('Gogatsu yōka, sanji ni otera de matsuri ga arimasu ne!', 'No dia 8 de maio, às 3h, tem festival no templo!'),
          ok: true,
          producoes: [
            '5月8日にお寺で祭りがあります。',
            '5月8日、3時にお寺で祭りがあります。',
            'ごがつようかにおてらでまつりがあります。',
            '今週お寺で祭りがあります。',
            '3時にお寺でイベントがあります。',
            '今年のお寺の祭りは5月8日です。',
            '今日、案内を見ました！5月8日にお寺で祭りがあります。',
          ],
          next: 'sora_convite',
        },
      ],
    },
    sora_convite: {
      curriculo: [
        'ja.can.perguntar-se-vai-ao-evento',
        'ja.can.convidar-e-combinar',
        'ja.gram.ni-ikimasu',
        'ja.gram.masen-ka',
        'ja.gram.mashou',
        'ja.gram.ni-ikimasu-finalidade',
        'ja.esc.kanji-a1-l12',
      ],
      lines: [
        {
          who: 'sora',
          de: r(por(
            'そうです！今度の祭りに行きますか？',
            'よく読めましたね！今度のお寺の祭りに行きますか？',
            'はい、そのとおりです！今度のお寺の祭りに行きますか？',
          )),
          pt: pt('Sō desu! Kondo no matsuri ni ikimasu ka?', por(
            'Isso mesmo! Você vai ao próximo festival?',
            'Leu certinho! Você vai ao próximo festival do templo?',
            'Exatamente! Você vai ao próximo festival do templo?',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '音楽を聞きに行きます。',
            'みんな、お寺に音楽を聞きに行きます。',
            'わたしは音楽を聞きに行きます。メイさんは、お寺の絵を見に行きますよ。',
          )),
          pt: pt('Ongaku o kiki ni ikimasu.', por(
            'Eu vou lá ouvir música.',
            'Todo mundo vai ao templo ouvir música.',
            'Eu vou ouvir música. E a Mei vai ver os desenhos do templo.',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            'だんごも食べに行きますよ。',
            'たなかさんのだんごも食べに行きますよ。',
            'それから、たなかさんのだんごを食べに行きます。おちゃも飲みに行きますよ。',
          )),
          pt: pt('Dango mo tabe ni ikimasu yo.', por(
            'Também vou comer dango!',
            'Também vou comer o dango da Tanaka-san!',
            'Depois vamos comer o dango da Tanaka-san e tomar chá também!',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            'いっしょに行きませんか？',
            'よかったら、いっしょに行きませんか？',
            'よかったら、今週の祭り、いっしょに行きませんか？',
          )),
          pt: pt('Issho ni ikimasen ka?', por(
            'Vamos juntos?',
            'Se quiser, vamos juntos?',
            'Se quiser, vamos juntos ao festival desta semana?',
          )),
        },
      ],
      choices: [
        {
          de: 'くぎ、おねがいします。',
          pt: pt('Kugi, onegai shimasu.', 'Um prego, por favor.'),
          ok: false,
          reply: [
            {
              who: 'sora',
              de: r(por(
                'くぎはないですよ！',
                'くぎはないですよ！',
                'はるとさんのこうぼうですね！',
              )),
              pt: pt('Kugi wa nai desu yo!', por(
                'Prego não tem!',
                'Prego não tem!',
                'Isso é da oficina do Haruto!',
              )),
            },
            {
              who: 'sora',
              de: r(por(
                'いっしょに行きませんか？',
                'お寺の祭り、いっしょに行きませんか？',
                '今度のお寺の祭り、いっしょに行きませんか？',
              )),
              pt: pt('Issho ni ikimasen ka?', por(
                'Vamos juntos?',
                'Vamos juntos ao festival do templo?',
                'Vamos juntos ao próximo festival do templo?',
              )),
            },
          ],
        },
        {
          de: 'そらさんも祭りに行きますか？',
          pt: pt('Sora-san mo matsuri ni ikimasu ka?', 'Você também vai ao festival, Sora?'),
          ok: true,
          info: true,
          reply: [
            {
              who: 'sora',
              de: r(por(
                'はい、行きます！',
                'はい、行きますよ！音楽を聞きに行きます。',
                'もちろん行きますよ！お寺の庭に音楽を聞きに行きます。',
              )),
              pt: pt('Hai, ikimasu!', por(
                'Sim, eu vou!',
                'Sim, eu vou! Vou ouvir música.',
                'Claro que vou! Vou ao jardim do templo ouvir música.',
              )),
            },
            {
              who: 'sora',
              de: r(por(
                'おちゃを飲みに行きます。',
                'おちゃも飲みに行きます。',
                'たなかさんのおちゃも飲みに行きますよ。',
              )),
              pt: pt('Ocha o nomi ni ikimasu.', por(
                'Vou tomar chá.',
                'Também vou tomar chá.',
                'Também vou tomar o chá da Tanaka-san.',
              )),
            },
          ],
        },
        {
          de: 'はい、行きましょう！音楽を聞きに行きます！',
          pt: pt('Hai, ikimashō! Ongaku o kiki ni ikimasu!', 'Sim, vamos! Vou ouvir música!'),
          ok: true,
          producoes: [
            'はい、行きましょう！',
            'いっしょに行きましょう！',
            '祭りに行きます。',
            '音楽を聞きに行きます。',
            'はい、いきましょう！',
          ],
          next: 'sora_mensagem',
        },
        {
          de: 'いいですね！だんごを食べに行きます！',
          pt: pt('Ii desu ne! Dango o tabe ni ikimasu!', 'Que legal! Vou comer dango!'),
          ok: true,
          producoes: [
            'お寺に行きます！',
            'だんごを食べに行きます。',
            '写真を見に行きます。',
            'おちゃを飲みに行きます。',
            '今度いっしょに行きましょう！',
          ],
          next: 'sora_mensagem',
        },
      ],
    },
    sora_mensagem: {
      curriculo: [
        'ja.can.responder-convite-por-mensagem',
        'ja.can.convidar-e-combinar',
        'ja.gram.masen-ka',
        'ja.gram.mashou',
        'ja.gram.ni-ikimasu',
        'ja.esc.kanji-a1-l12',
      ],
      lines: [
        {
          who: 'sora',
          de: r(por(
            'あ、今日、メイさんからメッセージです！',
            'あ、今日、メイさんからメッセージが来ましたよ！',
            'あ、ちょうど今日、メイさんから祭りのメッセージが来ましたよ！',
          )),
          pt: pt('A, kyō, Mei-san kara messēji desu!', por(
            'Ah, chegou hoje uma mensagem da Mei!',
            'Ah, chegou hoje uma mensagem da Mei!',
            'Ah, justamente hoje chegou uma mensagem da Mei sobre o festival!',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '「祭り、いっしょに行きませんか？」',
            '「今週5月8日、お寺の祭りに行きませんか？」',
            '「今週5月8日、お寺の祭り、いっしょに行きませんか？」',
          )),
          pt: pt('“Matsuri, issho ni ikimasen ka?”', por(
            '“Vamos juntos ao festival?”',
            '“Vamos ao festival do templo no dia 8 de maio desta semana?”',
            '“Vamos juntos ao festival do templo no dia 8 de maio desta semana?”',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            '「5月8日、3時です！」',
            '「午後3時、門の前で会いましょう！」',
            '「午後3時、門の前で会いましょう！」',
          )),
          pt: pt('“Gogatsu yōka, sanji desu!”', por(
            '“Dia 8 de maio, às 3h!”',
            '“Vamos nos encontrar às 3h da tarde na frente do portão!”',
            '“Vamos nos encontrar às 3h da tarde na frente do portão!”',
          )),
        },
        {
          who: 'sora',
          de: r(por(
            'メッセージ、何を書きますか？',
            'メイさんのメッセージに、何を書きますか？',
            'このメッセージに、何を書きますか？',
          )),
          pt: pt('Messēji, nani o kakimasu ka?', por(
            'O que você escreve na mensagem?',
            'O que você escreve em resposta à mensagem da Mei?',
            'O que você vai escrever em resposta a essa mensagem?',
          )),
        },
      ],
      choices: [
        {
          de: 'はい、5月8日の9時に行きましょう！',
          pt: pt('Hai, gogatsu yōka no kuji ni ikimashō!', 'Sim, vamos dia 8 de maio às 9h!'),
          ok: false,
          reply: [
            {
              who: 'sora',
              de: r(por(
                '9時じゃないです。3時ですよ！',
                '9時じゃないですよ！メッセージをもういちど見てください。',
                'あれ、9時じゃなくて、午後3時ですよ。メッセージをもういちど読んでみてください。',
              )),
              pt: pt('Kuji ja nai desu. Sanji desu yo!', por(
                'Não é às 9h. É às 3h!',
                'Não é às 9h! Olhe a mensagem de novo.',
                'Opa, não é às 9h, é às 3h da tarde. Leia a mensagem de novo.',
              )),
            },
            {
              who: 'sora',
              de: r(por(
                '「行きましょう」か「今度」、どちらですか？',
                '「はい、行きましょう」か「今度また」と書きますよ。',
                '「はい、行きましょう」か「今週はちょっと…」と書いてみましょう。',
              )),
              pt: pt('“Ikimashō” ka “kondo”, dochira desu ka?', por(
                '“Vamos” ou “da próxima vez”, qual?',
                'Escreva “Sim, vamos!” ou “Da próxima vez”.',
                'Tente escrever “Sim, vamos!” ou “Esta semana fica difícil…”.',
              )),
            },
          ],
        },
        {
          de: 'ありがとう！はい、3時にお寺に行きます！行きましょう！',
          pt: pt('Arigatō! Hai, sanji ni otera ni ikimasu! Ikimashō!', 'Obrigado! Sim, vou ao templo às 3h! Vamos!'),
          ok: true,
          producoes: [
            'ありがとう！はい、行きましょう！',
            '5月8日にお寺に行きます！',
            '3時に行きましょう！',
            'ぜひ行きましょう！',
            'はい、いきましょう！',
            '3時に門の前で会いましょう！',
          ],
          reply: [
            {
              who: 'sora',
              de: r(por(
                'いいですね！',
                'いいメッセージですね！',
                'とてもいいメッセージですね！メイさんもうれしいですよ。',
              )),
              pt: pt('Ii desu ne!', por(
                'Que legal!',
                'Que boa mensagem!',
                'Ótima mensagem! A Mei vai ficar feliz também.',
              )),
            },
            {
              who: 'sora',
              de: r(por(
                '3時、お寺で会いましょう！',
                '5月8日、3時、お寺で会いましょう！',
                '5月8日、午後3時、お寺で会いましょう！',
              )),
              pt: pt('Sanji, otera de aimashō!', por(
                'Vamos nos encontrar às 3h no templo!',
                'Vamos nos encontrar dia 8 de maio às 3h no templo!',
                'Vamos nos encontrar dia 8 de maio às 3h da tarde no templo!',
              )),
            },
          ],
          reward: { xp: 10, friend: 'Sora', stat: { cultura: 1 } },
          effect: 'fechar',
        },
        {
          de: 'ありがとう！今週はちょっと…。今度いっしょに行きませんか？',
          pt: pt('Arigatō! Konshū wa chotto…. Kondo issho ni ikimasen ka?', 'Obrigado! Esta semana fica difícil…. Vamos juntos da próxima vez?'),
          ok: true,
          producoes: [
            'すみません、今週はちょっと…。今度行きましょう！',
            'すみません、予定があります。今度いっしょに行きませんか？',
            '残念です。今度おちゃを飲みましょう！',
          ],
          reply: [
            {
              who: 'sora',
              de: r(por(
                'やさしいですね！今度いっしょに行きましょう！',
                'とてもやさしいメッセージですね！今度いっしょにお寺に行きましょう！',
                'とてもやさしいメッセージですね！それなら今度、みんなでお寺に行きましょう！',
              )),
              pt: pt('Yasashii desu ne! Kondo issho ni ikimashō!', por(
                'Que gentil! Vamos juntos da próxima vez!',
                'Que mensagem gentil! Vamos juntos ao templo da próxima vez!',
                'Que mensagem gentil! Então da próxima vez vamos todos juntos ao templo!',
              )),
            },
          ],
          reward: { xp: 10, friend: 'Sora', stat: { cultura: 1 } },
          effect: 'fechar',
        },
      ],
    },
  }
}

export const licao12: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-12',
  speakers: { sora: 'Sora' },
  npcs: [
    {
      id: 'sora', role: 'Voluntário do festival do templo', summary: 'Prepara o festival do templo de 8 de maio, a leste do torii; animado, chama você para ir junto ouvir música e comer dango.',
      who: 'sora',
      at: { x: 11.5, z: -4.5 },
      node: 'sora_aviso',
      done: 'sora:l12',
      color: '#9a4a3a',
      modelo: 'player_m',
      curriculo: [
        'ja.can.ler-aviso-de-evento',
        'ja.can.perguntar-se-vai-ao-evento',
        'ja.can.convidar-e-combinar',
        'ja.can.responder-convite-por-mensagem',
      ],
    },
  ],
  dialog: {
    A1: dialogo('A1'),
    A2: dialogo('A2'),
    B1: dialogo('B1'),
  },
}
