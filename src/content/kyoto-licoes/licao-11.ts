// Lição 11 do Irodori Starter A1 em Kyoto (`ja.licao.irodori-a1-11`):
// hobbies, preferências, dia de folga, frequência ampliada, companhia+lugar e leitura de perfil.
// Moradora nova: Aoi (あおい), amiga da Mei perto do banco do templo (`x: -6.5, z: -5.5`).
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
    aoi_hobby: {
      curriculo: [
        'ja.can.falar-de-hobbies',
        'ja.can.conversar-sobre-preferidos',
        'ja.gram.wa-nan-desu-ka',
        'ja.gram.donna',
        'ja.gram.amari-grau',
        'ja.esc.kanji-a1-l11',
      ],
      lines: [
        {
          who: 'aoi',
          de: r(por(
            'こんにちは！わたしは、あおいです。',
            'こんにちは！わたしはあおいです。お寺の前で休んでいます。',
            'こんにちは！わたしはあおいです。よくお寺の前の庭で本を読みます。',
          )),
          pt: pt('Konnichiwa! Watashi wa, Aoi desu.', por(
            'Olá! Eu sou a Aoi.',
            'Olá! Eu sou a Aoi. Estou descansando em frente ao templo.',
            'Olá! Eu sou a Aoi. Costumo ler livros no jardim em frente ao templo.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            'よく本を読みます。',
            '趣味は本と音楽です。よく本を読みます。',
            '趣味は本と音楽です。夜は、たいてい音楽を聞きます。',
          )),
          pt: pt('Yoku hon o yomimasu.', por(
            'Leio livros com frequência.',
            'Meus hobbies são leitura e música. Leio livros com frequência.',
            'Meus hobbies são leitura e música. À noite, geralmente ouço música.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '音楽も聞きます。',
            '音楽もよく聞きます。',
            '映画もよく見ますが、ゲームはあまり好きじゃないです。',
          )),
          pt: pt('Ongaku mo kikimasu.', por(
            'Também ouço música.',
            'Também ouço música com frequência.',
            'Também vejo filmes com frequência, mas não gosto muito de jogos.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            'ゲームはあまり好きじゃないです。',
            'ゲームはあまり好きじゃないです。お寺は大好きです。',
            'でも、お寺の静かな時間が大好きです。',
          )),
          pt: pt('Gēmu wa amari suki ja nai desu.', por(
            'Não gosto muito de jogos.',
            'Não gosto muito de jogos. Mas adoro o templo.',
            'Mas adoro o tempo silencioso do templo.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '趣味は何ですか？',
            'あなたの趣味は何ですか？',
            'あなたの趣味は何ですか？',
          )),
          pt: pt('Shumi wa nan desu ka?', 'Qual é o seu hobby?'),
        },
        {
          who: 'aoi',
          de: r(por(
            'どんな音楽が好きですか？',
            'どんな音楽や写真が好きですか？',
            'あなたは、どんな音楽や写真が好きですか？',
          )),
          pt: pt('Donna ongaku ga suki desu ka?', por(
            'De que tipo de música você gosta?',
            'De que tipo de música ou fotografia você gosta?',
            'E você, de que tipo de música ou fotografia gosta?',
          )),
        },
      ],
      choices: [
        {
          de: 'はい、そうです。',
          pt: pt('Hai, sō desu.', 'Sim, isso mesmo.'),
          ok: false,
          reply: [
            {
              who: 'aoi',
              de: r(por(
                'え？「何ですか」ですよ！',
                'え？「はい」じゃないですよ。「何ですか」です！',
                'え？「はい」じゃなくて、「何ですか」と聞きましたよ！',
              )),
              pt: pt('E? “Nan desu ka” desu yo!', por(
                'Hã? Eu perguntei “o quê”!',
                'Hã? Não é “sim”. Eu perguntei “o quê”!',
                'Hã? Não perguntei sim ou não, perguntei “o quê”!',
              )),
            },
            {
              who: 'aoi',
              de: r(por(
                '趣味は何ですか？',
                'いまは趣味の話です。趣味は何ですか？',
                'いまは趣味の話をしています。趣味は何ですか？',
              )),
              pt: pt('Shumi wa nan desu ka?', por(
                'Qual é o seu hobby?',
                'Agora estamos falando de hobbies. Qual é o seu hobby?',
                'Estamos conversando sobre hobbies. Qual é o seu hobby?',
              )),
            },
          ],
        },
        {
          de: 'あおいさんの趣味は何ですか？どんな本が好きですか？',
          pt: pt('Aoi-san no shumi wa nan desu ka? Donna hon ga suki desu ka?', 'Qual é o seu hobby, Aoi? De que tipo de livro você gosta?'),
          ok: true,
          info: true,
          reply: [
            {
              who: 'aoi',
              de: r(por(
                '趣味は本です！',
                '趣味は本です。',
                '趣味は本です。',
              )),
              pt: pt('Shumi wa hon desu!', 'Meu hobby é leitura!'),
            },
            {
              who: 'aoi',
              de: r(por(
                '京都の本が大好きです。',
                '京都の歴史の本が大好きです！',
                '古い京都の歴史や文化の本が大好きなんです！',
              )),
              pt: pt('Kyōto no hon ga daisuki desu.', por(
                'Eu adoro livros sobre Kyoto.',
                'Eu adoro livros de história de Kyoto!',
                'Eu adoro livros sobre a história e a cultura antiga de Kyoto!',
              )),
            },
          ],
        },
        {
          de: '趣味は音楽です。音楽が大好きです！',
          pt: pt('Shumi wa ongaku desu. Ongaku ga daisuki desu!', 'Meu hobby é música. Eu adoro música!'),
          ok: true,
          producoes: [
            '趣味は音楽です。',
            '音楽が大好きです。',
            'よく音楽を聞きます。',
            '音楽を聞きます。',
            '趣味は音楽です。ゲームはあまり好きじゃないです。',
            '趣味は音楽です。映画はあまり見ません。',
            'しゅみはおんがくです。',
            'おんがくがだいすきです。',
          ],
          set: ['l11:hobby:ongaku'],
          next: 'aoi_folga',
        },
        {
          de: '趣味は写真です。お寺の写真が大好きです！',
          pt: pt('Shumi wa shashin desu. Otera no shashin ga daisuki desu!', 'Meu hobby é fotografia. Eu adoro fotos de templos!'),
          ok: true,
          producoes: [
            '趣味は写真です。',
            '写真が大好きです。',
            'お寺の写真が好きです。',
            '趣味は写真です。ゲームはあまり好きじゃないです。',
            'しゅみはしゃしんです。',
            'しゃしんがだいすきです。',
          ],
          set: ['l11:hobby:shashin'],
          next: 'aoi_folga',
        },
      ],
    },
    aoi_folga: {
      curriculo: [
        'ja.can.falar-do-dia-de-folga',
        'ja.gram.frequencia-ampliada',
        'ja.gram.to-de-companhia',
        'ja.gram.amari-grau',
        'ja.esc.kanji-a1-l11',
      ],
      lines: [
        {
          who: 'aoi',
          de: r(por(
            '音楽、いいですね！わたしも大好きです。',
            '音楽ですか、いいですね！わたしもよく音楽を聞きます。',
            '音楽が大好きなんですね！わたしもよく家で音楽を聞きます。',
          )),
          pt: pt('Ongaku, ii desu ne! Watashi mo daisuki desu.', por(
            'Música, que legal! Eu também adoro.',
            'Música, que legal! Eu também ouço música com frequência.',
            'Você adora música, né! Eu também costumo ouvir música em casa.',
          )),
          if: 'l11:hobby:ongaku',
        },
        {
          who: 'aoi',
          de: r(por(
            '写真、いいですね！お寺はきれいです。',
            '写真ですか、いいですね！お寺の写真はきれいですよ。',
            '写真が大好きなんですね！お寺の庭は写真がとてもきれいですよ。',
          )),
          pt: pt('Shashin, ii desu ne! Otera wa kirei desu.', por(
            'Fotografia, que legal! O templo é bonito.',
            'Fotografia, que legal! Fotos do templo ficam lindas.',
            'Você adora fotografia, né! O jardim do templo rende fotos muito bonitas.',
          )),
          if: 'l11:hobby:shashin',
        },
        {
          who: 'aoi',
          de: r(por(
            '休みの日は、うちでゆっくりします。',
            '休みの日は、うちでゆっくりします。',
            '休みの日は、たいてい、うちでゆっくりします。',
          )),
          pt: pt('Yasumi no hi wa, uchi de yukkuri shimasu.', por(
            'No dia de folga, descanso em casa.',
            'No dia de folga, descanso em casa.',
            'No dia de folga, geralmente descanso em casa.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '友だちと公園で本を読みます。',
            '午後は、友だちとお寺でおちゃを飲みます。',
            '午後は、よく友だちとお寺でおちゃを飲みます。ゲームはあまりしません。',
          )),
          pt: pt('Tomodachi to kōen de hon o yomimasu.', por(
            'Leio livros com amigos no parque.',
            'À tarde, tomo chá com amigos no templo.',
            'À tarde, costumo tomar chá com amigos no templo. Videogame, quase nunca.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '休みの日、何をしますか？',
            '休みの日は、いつも何をしますか？',
            'あなたは休みの日に、たいてい何をしますか？',
          )),
          pt: pt('Yasumi no hi, nani o shimasu ka?', por(
            'O que você faz no dia de folga?',
            'O que você sempre faz no dia de folga?',
            'O que você geralmente faz nos dias de folga?',
          )),
        },
      ],
      choices: [
        {
          de: 'くぎは、ありません。木だけです。',
          pt: pt('Kugi wa, arimasen. Ki dake desu.', 'Prego não tem. Só madeira.'),
          ok: false,
          reply: [
            {
              who: 'aoi',
              de: r(por(
                'はは、はるとさんですね！',
                'はは、はるとさんのまねですね！',
                'はは、それははるとさんのこうぼうの話ですね！',
              )),
              pt: pt('Haha, Haruto-san desu ne!', por(
                'Haha, parece o Haruto!',
                'Haha, imitando o Haruto!',
                'Haha, essa é a conversa da oficina do Haruto!',
              )),
            },
            {
              who: 'aoi',
              de: r(por(
                '休みの日、何をしますか？',
                '休みの日は、うちでゆっくりしますか？',
                '休みの日は、たいてい、うちでゆっくりしますか？',
              )),
              pt: pt('Yasumi no hi, nani o shimasu ka?', por(
                'E no dia de folga, o que você faz?',
                'No dia de folga, você descansa em casa?',
                'No dia de folga, você geralmente descansa em casa?',
              )),
            },
          ],
        },
        {
          de: '休みの日は、たいていうちでゆっくりします。',
          pt: pt('Yasumi no hi wa, taitei uchi de yukkuri shimasu.', 'No dia de folga, geralmente descanso em casa.'),
          ok: true,
          producoes: [
            '休みの日は、うちでゆっくりします。',
            'うちでゆっくりします。',
            'たいてい本を読みます。',
            'たいていうちでゆっくりします。',
            'ゲームはあまりしません。',
            'やすみのひは、うちでゆっくりします。',
          ],
          next: 'aoi_perfil',
        },
        {
          de: 'ときどき友だちとお寺で本を読みます。',
          pt: pt('Tokidoki tomodachi to otera de hon o yomimasu.', 'Às vezes leio livros com amigos no templo.'),
          ok: true,
          producoes: [
            '友だちとお寺で写真を見ます。',
            '友だちと公園で音楽を聞きます。',
            'ときどき映画を見ます。',
            'ゲームはぜんぜんしません。',
            '友だちとお寺でだんごを食べます。',
          ],
          next: 'aoi_perfil',
        },
      ],
    },
    aoi_perfil: {
      curriculo: [
        'ja.can.ler-perfil',
        'ja.can.conversar-sobre-preferidos',
        'ja.gram.donna',
        'ja.gram.amari-grau',
        'ja.esc.kanji-a1-l11',
      ],
      lines: [
        {
          who: 'aoi',
          de: r(por(
            'メイさんのカード、見てください！',
            '友だちのメイさんのカードを見てください。',
            'お寺にいる友だちのメイさんの紹介カードを見てください。',
          )),
          pt: pt('Mei-san no kādo, mite kudasai!', por(
            'Olhe o cartão de perfil da Mei!',
            'Olhe o cartão de perfil da minha amiga Mei.',
            'Olhe o cartão de apresentação da minha amiga Mei, que fica no templo.',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '「名前：メイ。趣味：絵と写真。」',
            '「名前：メイ · 趣味：お寺の絵と写真」',
            '「名前：メイ · 趣味：お寺の絵と写真 · よく本も読みます」',
          )),
          pt: pt('“Namae: Mei. Shumi: e to shashin.”', por(
            '“Nome: Mei. Hobby: desenho e fotografia.”',
            '“Nome: Mei · Hobby: desenhos e fotos do templo”',
            '“Nome: Mei · Hobby: desenhos e fotos do templo · também lê muitos livros”',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '「好き：お寺の木とだんご。」',
            '「大好き：お寺の木とたなかさんのだんご」',
            '「大好き：お寺の木とたなかさんのだんご · 休みの日はお寺で絵を見ます」',
          )),
          pt: pt('“Suki: otera no ki to dango.”', por(
            '“Gosta de: madeira do templo e dango.”',
            '“Adora: madeira do templo e o dango da Tanaka-san”',
            '“Adora: madeira do templo e o dango da Tanaka-san · nos dias de folga vê desenhos no templo”',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '「休みの日：お寺で絵を見ます。」',
            '「休みの日：お寺で絵を見ます。」',
            '「休みの日：友だちとお寺で絵を見ます。」',
          )),
          pt: pt('“Yasumi no hi: otera de e o mimasu.”', por(
            '“Dia de folga: vê desenhos no templo.”',
            '“Dia de folga: vê desenhos no templo.”',
            '“Dia de folga: vê desenhos no templo com amigos.”',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            '「ゲームはあまり好きじゃないです。」',
            '「ゲームはあまり好きじゃないです。」',
            '「ゲームはあまり好きじゃないです。映画もあまり見ません。」',
          )),
          pt: pt('“Gēmu wa amari suki ja nai desu.”', por(
            '“Não gosta muito de jogos.”',
            '“Não gosta muito de jogos.”',
            '“Não gosta muito de jogos. Também não vê muitos filmes.”',
          )),
        },
        {
          who: 'aoi',
          de: r(por(
            'メイさんは、どんなことが好きですか？',
            'カードを見ましたね。メイさんはどんなことが好きですか？',
            'メイさんの紹介を読みましたね。メイさんはどんなものが好きですか？',
          )),
          pt: pt('Mei-san wa, donna koto ga suki desu ka?', por(
            'De que tipo de coisa a Mei gosta?',
            'Viu o cartão? De que tipo de coisa a Mei gosta?',
            'Leu a apresentação da Mei? De que tipo de coisa ela gosta?',
          )),
        },
      ],
      choices: [
        {
          de: 'ゲームが大好きです。',
          pt: pt('Gēmu ga daisuki desu.', 'Ela adora jogos.'),
          ok: false,
          reply: [
            {
              who: 'aoi',
              de: r(por(
                'ゲームはあまり好きじゃないです！',
                'もういちどカードを見てください！',
                'カードをもういちど見てください。',
              )),
              pt: pt('Gēmu wa amari suki ja nai desu!', por(
                'Ela não gosta muito de jogos!',
                'Olhe o cartão de novo!',
                'Leia o cartão mais uma vez.',
              )),
            },
            {
              who: 'aoi',
              de: r(por(
                '絵とだんごが好きです。',
                'ゲームはあまり好きじゃないです。絵とだんごです。',
                'ゲームはあまり好きじゃないと書いてありますよ。絵とだんごが好きです。',
              )),
              pt: pt('E to dango ga suki desu.', por(
                'Ela gosta de desenho e dango.',
                'Ela não gosta muito de jogos. É desenho e dango.',
                'Está escrito que ela não gosta muito de jogos. Ela gosta de desenho e dango.',
              )),
            },
          ],
        },
        {
          de: 'メイさんは、どこにいますか？',
          pt: pt('Mei-san wa, doko ni imasu ka?', 'Onde está a Mei?'),
          ok: true,
          info: true,
          reply: [
            {
              who: 'aoi',
              de: r(por(
                'あそこ、お寺の前です。',
                'あそこ、お寺の前にいますよ。',
                'あそこ、お寺の前で今日も木を見ていますよ。',
              )),
              pt: pt('Asoko, otera no mae desu.', por(
                'Ali, na frente do templo.',
                'Ela está ali, na frente do templo.',
                'Ela está ali na frente do templo, olhando a madeira hoje também.',
              )),
            },
          ],
        },
        {
          de: '絵とだんごが大好きです！ありがとう！',
          pt: pt('E to dango ga daisuki desu! Arigatō!', 'Ela adora desenhos e dango! Obrigado!'),
          ok: true,
          producoes: [
            '絵と写真が大好きです。',
            'お寺の木とだんごが好きです。',
            'メイさんの趣味は絵です。',
            'ゲームはあまり好きじゃないです。',
          ],
          reply: [
            {
              who: 'aoi',
              de: r(por(
                'そうです！また話しましょう！',
                'そうですよ！またお寺で話しましょう。',
                'よく読めましたね！メイさんとも、ぜひ趣味の話をしてみてください。',
              )),
              pt: pt('Sō desu! Mata hanashimashō!', por(
                'Isso mesmo! Vamos conversar de novo!',
                'Exatamente! Vamos conversar no templo de novo.',
                'Você leu muito bem! Converse sobre hobbies com a Mei também.',
              )),
            },
          ],
          reward: { xp: 10, friend: 'Aoi', stat: { cultura: 1 } },
          effect: 'fechar',
        },
      ],
    },
  }
}

export const licao11: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-11',
  speakers: { aoi: 'Aoi' },
  npcs: [
    {
      id: 'aoi', role: 'Amiga da Mei', summary: 'Fica perto do banco do templo; tranquila, lê muito (adora livros sobre Kyoto), ouve música e não liga para jogos.',
      who: 'aoi',
      at: { x: -6.5, z: -5.5 },
      node: 'aoi_hobby',
      done: 'aoi:l11',
      color: '#4a6e7a',
      modelo: 'base_young',
      curriculo: [
        'ja.can.falar-de-hobbies',
        'ja.can.conversar-sobre-preferidos',
        'ja.can.falar-do-dia-de-folga',
        'ja.can.ler-perfil',
      ],
    },
  ],
  dialog: {
    A1: dialogo('A1'),
    A2: dialogo('A2'),
    B1: dialogo('B1'),
  },
}
