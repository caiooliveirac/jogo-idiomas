// Lição 5 do Irodori Starter A1 em Kyoto (`ja.licao.irodori-a1-05`): gostos, recusa educada, bebida e café da manhã.
// Fumiko (ふみこ), vizinha da fileira oeste de machiya, cozinha comida caseira na porta de casa e oferece de tudo.
// Lembra da Mei (`mei:oi`) e do Yūki (`yuki:l04`); quem fecha a conversa com ela fica marcado (`fumiko:l05`) para o Kazuo-san.
import type { Dialog, Level } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto e o suporte mudam. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    fumiko_gostos: {
      curriculo: [
        'ja.can.falar-de-gostos',
        'ja.can.gostos-comida-japonesa',
        'ja.gram.ga-suki',
        'ja.gram.wa-chotto',
      ],
      lines: [
        {
          who: 'fumiko',
          de: r(por(
            'こんにちは！ふみこです。',
            'こんにちは！となりのふみこです。',
            'こんにちは！この家に住んでいる、ふみこです。いま、ごはんを作っています。',
          )),
          pt: pt('Konnichiwa! Fumiko desu.', 'Olá! Sou a Fumiko (a vizinha).'),
        },
        {
          who: 'fumiko',
          if: 'mei:oi',
          de: r(por(
            'メイさんと話しましたね！',
            'メイさんと話しましたね。だんごが好きな子です。',
            'メイさんと話したんですね。あの子は、わたしのだんごが大好きなんですよ。',
          )),
          pt: pt('Mei-san to hanashimashita ne!', 'Você conversou com a Mei! (Ela adora os meus dango.)'),
        },
        {
          who: 'fumiko',
          if: 'kazuo:l07',
          de: r(por(
            'かずおさんの家、見ましたね！',
            'かずおさんの家を見ましたね。わたしの家もそうです。',
            'かずおさんの古い家を見たんですね。わたしもかずおさんの家を借りているんですよ。',
          )),
          pt: pt('Kazuo-san no ie, mimashita ne!', 'Você viu a casa do Kazuo-san! (Eu também moro numa casa dele.)'),
        },
        {
          who: 'fumiko',
          de: r(por(
            '魚と肉、何が好きですか？',
            '今日は魚と肉があります。何が好きですか？',
            '今日は魚と肉を作りました。何が好きですか？だめなものも言ってくださいね。',
          )),
          pt: pt('Sakana to niku, nani ga suki desu ka?', 'Peixe ou carne: do que você gosta?'),
        },
        {
          who: 'fumiko',
          de: r(por(
            'わさびも、どうぞ！',
            '魚には、わさびもどうぞ！',
            '魚には、わさびをつけて食べてみてください！',
          )),
          pt: pt('Wasabi mo, dōzo!', 'Pode pegar wasabi também (para o peixe)!'),
        },
      ],
      choices: [
        {
          de: 'わさび、きらいです！',
          pt: 'Odeio wasabi!',
          ok: false,
          reply: [{
            who: 'fumiko',
            de: r(por(
              'はは！「わさびはちょっと…」がいいですよ。',
              'はは、「きらい」はちょっと強いです。「わさびはちょっと…」でいいですよ。',
              'はは、「きらい」だと少し強いですね。「わさびはちょっと…」と言えば、やさしく聞こえますよ。',
            )),
            pt: pt('Haha! "Wasabi wa chotto…" ga ii desu yo.', 'Haha! Diga "wasabi wa chotto…" (é mais gentil que "odeio").'),
          }],
        },
        {
          de: 'わさびはちょっと…。魚が好きです！',
          pt: 'Wasabi, é que… (não muito). Gosto de peixe!',
          ok: true,
          producoes: [
            'わさびはちょっと…',
            'わさびはちょっと',
            '魚が好きです',
            'さかなが好きです',
            '肉が好きです。',
            'にくが好きです。',
            'だんごが好きです！',
            '魚が好きです。肉は好きじゃないです。',
          ],
          // Neutro: o jogador pode dizer que gosta de peixe, carne ou dango — não empurrar peixe.
          reply: [{
            who: 'fumiko',
            de: r(por(
              'わかりました！じゃあ、どうぞ。',
              'わかりました！わさびなしで、どうぞ。',
              'わかりました！じゃあ、わさびなしで、どうぞ。',
            )),
            pt: pt('Wakarimashita! Jā, dōzo.', 'Entendi! Aqui está (sem wasabi).'),
          }],
          next: 'fumiko_nomimono',
        },
        {
          de: 'ふみこさんは、何が好きですか？',
          pt: 'E a senhora, do que gosta?',
          ok: true,
          info: true,
          reply: [
            {
              who: 'fumiko',
              de: r(por(
                'わたしは魚が好きです！',
                'わたしは魚が好きです。肉は好きじゃないです。',
                'わたしは魚が好きです。肉は、あまり好きじゃないんです。',
              )),
              pt: pt('Watashi wa sakana ga suki desu!', 'Eu gosto de peixe! (Carne não muito.)'),
            },
            {
              who: 'fumiko',
              de: r(por(
                'おちゃとだんごも好きです。',
                'おちゃとだんごも大好きです！',
                'それから、たなかさんのおちゃとだんごも大好きです。',
              )),
              pt: pt('Ocha to dango mo suki desu.', 'Também gosto de chá e dango.'),
            },
          ],
        },
      ],
    },
    fumiko_nomimono: {
      curriculo: [
        'ja.can.aceitar-bebida',
        'ja.gram.masu',
        'ja.gram.wo-objeto',
        'ja.esc.kanji-a1-l05',
      ],
      lines: [
        {
          who: 'fumiko',
          de: r(por(
            '何を飲みますか？おちゃ？水？',
            'おちゃと水があります。何を飲みますか？',
            'あついおちゃと、冷たい水があります。どちらを飲みますか？',
          )),
          pt: pt('Nani o nomimasu ka? Ocha? Mizu?', 'Chá ou água: o que você vai beber?'),
        },
        {
          who: 'fumiko',
          de: r(por(
            'コーヒーは、ありません。',
            'すみません、コーヒーはありません。',
            'ごめんなさい、うちにはコーヒーがないんです。',
          )),
          pt: pt('Kōhī wa, arimasen.', 'Café não tem.'),
        },
      ],
      choices: [
        {
          de: 'コーヒーを飲みます。',
          pt: 'Vou beber café.',
          ok: false,
          reply: [{
            who: 'fumiko',
            de: r(por(
              'コーヒーはありません！おちゃは？',
              'コーヒーはないんです！おちゃか水を飲みますか？',
              'コーヒーはないんですよ。おちゃか水なら、どちらを飲みますか？',
            )),
            pt: pt('Kōhī wa arimasen! Ocha wa?', 'Café não tem! Quer beber chá (ou água)?'),
          }],
        },
        {
          de: 'おちゃを飲みます。いただきます！',
          pt: 'Vou beber chá. Obrigado (itadakimasu)!',
          ok: true,
          producoes: [
            'おちゃを飲みます',
            'おちゃをのみます',
            '水を飲みます。',
            'みずをのみます。',
            'おちゃ、おねがいします',
            '水、おねがいします。',
            'みず、おねがいします。',
            'いただきます',
          ],
          // Neutro: serve o que o jogador pediu (chá ou água), não sempre chá.
          reply: [{
            who: 'fumiko',
            de: r(por(
              'はい、どうぞ！',
              'はい、わかりました。どうぞ！',
              'はい、わかりました。じゃあ、どうぞ。',
            )),
            pt: pt('Hai, dōzo!', 'Aqui está!'),
          }],
          next: 'fumiko_asagohan',
        },
        {
          de: 'ふみこさんは、何を飲みますか？',
          pt: 'E a senhora, o que bebe?',
          ok: true,
          info: true,
          reply: [{
            who: 'fumiko',
            de: r(por(
              'いつも、おちゃを飲みます。',
              'わたしはいつも、おちゃを飲みます。',
              'わたしは朝から夜まで、いつもおちゃを飲みます。',
            )),
            pt: pt('Itsumo, ocha o nomimasu.', 'Eu sempre bebo chá.'),
          }],
        },
      ],
    },
    fumiko_asagohan: {
      curriculo: [
        'ja.can.falar-do-cafe-da-manha',
        'ja.gram.masen',
        'ja.gram.frequencia-basica',
        'ja.gram.wo-objeto',
        'ja.esc.kanji-a1-l05',
      ],
      lines: [
        {
          who: 'fumiko',
          de: r(por(
            '朝ご飯、何を食べますか？',
            'あなたは、朝ご飯に何を食べますか？',
            'ところで、あなたは朝ご飯にいつも何を食べますか？',
          )),
          pt: pt('Asagohan, nani o tabemasu ka?', 'O que você come no café da manhã?'),
        },
        {
          who: 'fumiko',
          de: r(por(
            'わたしは、いつも魚です。',
            'わたしは、いつもごはんと魚を食べます。',
            'わたしは毎日、ごはんと魚を食べます。パンはあまり食べません。',
          )),
          pt: pt('Watashi wa, itsumo sakana desu.', 'Eu sempre como (arroz e) peixe.'),
        },
        {
          who: 'fumiko',
          if: 'yuki:l04',
          de: r(por(
            'ユウキくんは、朝ご飯なしです！',
            'ユウキくんは、朝ご飯をあまり食べません。',
            'ユウキくんに会ったんですね。大阪では、朝ご飯をあまり食べないそうですよ。',
          )),
          pt: pt('Yūki-kun wa, asagohan nashi desu!', 'Você conheceu o Yūki! Ele quase não toma café da manhã.'),
        },
      ],
      choices: [
        {
          de: 'パンが食べます。',
          pt: 'Pão come. (partícula errada)',
          ok: false,
          reply: [{
            who: 'fumiko',
            de: r(por(
              'あ、「パンを食べます」ですね！',
              'あ、「パンを食べます」ですね。いつもですか？',
              'あ、「パンを食べます」ですね。毎日ですか？よく食べますか？',
            )),
            pt: pt('A, "pan o tabemasu" desu ne!', 'Ah, "pan O tabemasu" (come pão), né? Sempre?'),
          }],
        },
        {
          de: 'いつもパンを食べます。',
          pt: 'Sempre como pão.',
          ok: true,
          producoes: [
            'パンを食べます',
            'パンをたべます',
            'ご飯を食べます。',
            'ごはんをたべます。',
            'いつも魚を食べます',
            'いつもさかなをたべます',
            'よくパンを食べます。',
            'よくパンをたべます。',
            '朝ご飯はあまり食べません。',
            'あさごはんはあまりたべません。',
            'あまり食べません',
            'あまりたべません',
          ],
          reply: [{
            who: 'fumiko',
            de: r(por(
              'そうですか！ありがとう。またね！',
              'そうですか！ありがとう。また、おちゃを飲みに来てね。',
              'そうなんですね、ありがとう。またおちゃを飲みに来てくださいね。',
            )),
            pt: pt('Sō desu ka! Arigatō. Mata ne!', 'Ah, é? Obrigada! Volte para tomar chá.'),
          }],
          set: ['fumiko:l05'],
          reward: { xp: 15, friend: 'Fumiko', stat: { cultura: 1 } },
          rewardOnce: 'fumiko:l05:premio',
          effect: 'fechar',
        },
        {
          de: 'ふみこさんは、パンを食べますか？',
          pt: 'A senhora come pão?',
          ok: true,
          info: true,
          reply: [{
            who: 'fumiko',
            de: r(por(
              'パンは、あまり食べません。',
              'パンはあまり食べません。ごはんが好きです。',
              'パンはあまり食べませんね。やっぱり、ごはんとおちゃが好きです。',
            )),
            pt: pt('Pan wa, amari tabemasen.', 'Pão eu quase não como (prefiro arroz).'),
          }],
        },
      ],
    },
  }
}

export const licao05: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-05',
  npcs: [
    {
      id: 'fumiko',
      curriculo: [
        'ja.can.falar-de-gostos',
        'ja.can.gostos-comida-japonesa',
        'ja.can.aceitar-bebida',
        'ja.can.falar-do-cafe-da-manha',
      ],
      who: 'fumiko',
      at: { x: -21, z: -10.5 },
      node: 'fumiko_gostos',
      done: 'fumiko:l05',
      color: '#8a5a6a',
      apron: '#e9dcc4',
      modelo: 'player_f',
    },
  ],
  speakers: { fumiko: 'Fumiko (ふみこ)' },
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
}
