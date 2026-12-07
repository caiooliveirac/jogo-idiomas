// Lição 7 do Irodori Starter A1 em Kyoto (`ja.licao.irodori-a1-07`): conhecer uma casa, o que ela tem, como é, tipo de moradia.
// Kazuo-san (かずお), senhorio e zelador das machiya antigas da rua, amigo velho do Haruto, mostra um quarto vago no largo sul.
// Lembra do Haruto (`haruto:oi`, `haruto:meishi`) e da Fumiko (`fumiko:l05`), que mora numa das casas dele.
import type { Dialog, Level } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto e o suporte mudam. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    kazuo_casa: {
      curriculo: [
        'ja.can.entender-tour-pela-casa',
        'ja.gram.koko-wa',
        'ja.gram.adjetivos-na-i',
        'ja.gram.adjetivos-negativo',
        'ja.esc.kanji-a1-l07',
      ],
      lines: [
        {
          who: 'kazuo',
          de: r(por(
            'こんにちは。かずおです。',
            'こんにちは。かずおです。この古い家を見ています。',
            'こんにちは。かずおです。このあたりの古い家を、ずっと見ているんですよ。',
          )),
          pt: pt('Konnichiwa. Kazuo desu.', 'Olá. Sou o Kazuo (cuido das casas antigas da rua).'),
        },
        {
          who: 'kazuo',
          if: 'haruto:oi',
          de: r(por(
            'はるとさんの友だちですね！',
            'はるとさんと話しましたね。わたしの古い友だちです。',
            'はるとさんに会いましたね。この家の木は、はるとさんがなおしたんですよ。',
          )),
          pt: pt('Haruto-san no tomodachi desu ne!', 'Você é amigo do Haruto! (Ele é meu amigo antigo.)'),
        },
        {
          who: 'kazuo',
          if: 'haruto:meishi',
          de: r(por(
            'はるとさんのめいし、ありますね！',
            'はるとさんのめいしを持っていますね！じゃあ、どうぞ。',
            'はるとさんのめいしを持っているなら、安心です。どうぞ、中へ。',
          )),
          pt: pt('Haruto-san no meishi, arimasu ne!', 'Você tem o cartão do Haruto! Então pode entrar.'),
        },
        {
          who: 'kazuo',
          de: r(por(
            'ここは、古い家です。',
            'ここは古い家です。木の家ですよ。',
            'ここはとても古い家です。お寺と同じで、ぜんぶ木でできています。',
          )),
          pt: pt('Koko wa, furui ie desu.', 'Aqui é uma casa antiga (toda de madeira).'),
        },
        {
          who: 'kazuo',
          de: r(por(
            'この家、どうですか？',
            'この家、どうですか？',
            'さあ、この家はどうですか？',
          )),
          pt: pt('Kono ie, dō desu ka?', 'O que você acha desta casa?'),
        },
      ],
      choices: [
        {
          de: '新しいですね！',
          pt: 'É nova, né!',
          ok: false,
          reply: [{
            who: 'kazuo',
            de: r(por(
              'いいえ、新しくないです。古いですよ！',
              'いいえ、新しくないです。とても古いですよ！',
              'はは、新しくないですよ。でも、古いけど、きれいでしょう？',
            )),
            pt: pt('Iie, atarashiku nai desu. Furui desu yo!', 'Não, não é nova. É antiga!'),
          }],
        },
        {
          de: '古いですね。きれいです！',
          pt: 'É antiga, né. É bonita!',
          ok: true,
          producoes: [
            '古いですね',
            'ふるいですね',
            'きれいです。',
            '古くて、きれいです',
            'ふるくて、きれいです',
            '広いですね！',
            'ひろいですね！',
            'きれいな家ですね',
            'きれいないえですね',
            '新しくないです',
            'あたらしくないです',
          ],
          reply: [{
            who: 'kazuo',
            de: r(por(
              'ありがとう！中、どうぞ。',
              'ありがとう！じゃあ、中を見てください。',
              'ありがとう。じゃあ、中も見てください。',
            )),
            pt: pt('Arigatō! Naka, dōzo.', 'Obrigado! Entre, veja por dentro.'),
          }],
          next: 'kazuo_heya',
        },
        {
          de: 'ここは、どこですか？',
          pt: 'Que lugar é este?',
          ok: true,
          info: true,
          reply: [
            {
              who: 'kazuo',
              de: r(por(
                'ここは、わたしの古い家です。',
                'ここはわたしの古い家です。人に貸しています。',
                'ここはわたしの古い家です。いまは、人に貸しているんです。',
              )),
              pt: pt('Koko wa, watashi no furui ie desu.', 'Aqui é a minha casa antiga (eu alugo para os outros).'),
            },
            {
              who: 'kazuo',
              de: r(por(
                'お寺は、あそこです。',
                'お寺はあそこ、門のむこうです。',
                'お寺はあそこです。門のむこうですよ。',
              )),
              pt: pt('Otera wa, asoko desu.', 'O templo fica ali.'),
            },
          ],
        },
      ],
    },
    kazuo_heya: {
      curriculo: [
        'ja.can.perguntar-o-que-a-casa-tem',
        'ja.can.entender-tour-pela-casa',
        'ja.gram.koko-wa',
        'ja.gram.ni-ga-arimasu',
        'ja.gram.arimasen',
      ],
      lines: [
        {
          who: 'kazuo',
          de: r(por(
            'ここは、部屋です。',
            'ここは部屋です。窓が大きいですよ。',
            'ここが部屋です。窓が大きいので、朝は明るいですよ。',
          )),
          pt: pt('Koko wa, heya desu.', 'Aqui é o quarto (a janela é grande).'),
        },
        {
          who: 'kazuo',
          de: r(por(
            '窓の近くに、つくえがあります。',
            '窓の近くに、木のつくえがあります。',
            '窓の近くに、はるとさんが作った木のつくえがあります。',
          )),
          pt: pt('Mado no chikaku ni, tsukue ga arimasu.', 'Perto da janela tem uma escrivaninha (de madeira).'),
        },
        {
          who: 'kazuo',
          de: r(por(
            'テレビは、ありません。',
            'でも、テレビはありません。',
            'でも、テレビはありません。古い家なので。',
          )),
          pt: pt('Terebi wa, arimasen.', 'Mas televisão não tem.'),
        },
      ],
      choices: [
        {
          de: 'テレビ、ください。',
          pt: 'Uma televisão, por favor.',
          ok: false,
          reply: [{
            who: 'kazuo',
            de: r(por(
              'テレビはありません！「〜はありますか」ですよ。',
              'テレビはありません。聞くときは「トイレはありますか」ですよ。',
              'はは、テレビはありません。聞くときは「〜はありますか」と言ってくださいね。',
            )),
            pt: pt('Terebi wa arimasen! "~ wa arimasu ka" desu yo.', 'TV não tem! Para perguntar, diga "~ wa arimasu ka?" (tem…?).'),
          }],
        },
        {
          de: 'トイレはありますか？',
          pt: 'Tem banheiro?',
          ok: true,
          producoes: [
            'トイレはありますか',
            'といれはありますか',
            'おふろはありますか？',
            '部屋につくえはありますか。',
            'へやにつくえはありますか。',
            'ベッドはありますか',
            'トイレはどこにありますか？',
            'テレビはありませんね。トイレはありますか？',
          ],
          reply: [{
            who: 'kazuo',
            de: r(por(
              'はい、あります。あそこにあります。',
              'はい、あります。あそこ、部屋のとなりにあります。',
              'ええ、ありますよ。あそこ、部屋のとなりにあります。',
            )),
            pt: pt('Hai, arimasu. Asoko ni arimasu.', 'Sim, tem. Fica ali (ao lado do quarto).'),
          }],
          next: 'kazuo_sumai',
        },
        {
          de: 'つくえは、どこにありますか？',
          pt: 'Onde fica a escrivaninha?',
          ok: true,
          info: true,
          reply: [{
            who: 'kazuo',
            de: r(por(
              '窓の近くにあります。木です！',
              '窓の近くにあります。お寺と同じ木ですよ。',
              '窓の近くにあります。お寺と同じ木で、はるとさんのこうぼうで作りました。',
            )),
            pt: pt('Mado no chikaku ni arimasu. Ki desu!', 'Fica perto da janela. É de madeira!'),
          }],
        },
      ],
    },
    kazuo_sumai: {
      curriculo: [
        'ja.can.falar-tipo-de-moradia',
        'ja.can.descrever-casa',
        'ja.gram.adjetivos-na-i',
        'ja.gram.adjetivos-negativo',
        'ja.esc.kanji-a1-l07',
      ],
      lines: [
        {
          who: 'kazuo',
          if: 'fumiko:l05',
          de: r(por(
            'ふみこさんと、おちゃですね！',
            'ふみこさんのおちゃ、飲みましたね。あの家も、わたしの。',
            'ふみこさんとおちゃを飲んだんですね。あの人の家も、わたしが貸しているんですよ。',
          )),
          pt: pt('Fumiko-san to, ocha desu ne!', 'Você tomou chá com a Fumiko! (A casa dela também é minha.)'),
        },
        {
          who: 'kazuo',
          de: r(por(
            'あなたの家は、どんな家ですか？',
            'あなたの家は、どんな家ですか？新しいですか？',
            'あなたはアパートですか、マンションですか？新しいですか、広いですか？',
          )),
          pt: pt('Anata no ie wa, donna ie desu ka?', 'E a sua casa, como é? (Apartamento? Nova? Espaçosa?)'),
        },
      ],
      choices: [
        {
          de: 'わたしの家は、せまいじゃないです。',
          pt: 'Minha casa não é apertada. (negação errada)',
          ok: false,
          reply: [{
            who: 'kazuo',
            de: r(por(
              'あ、「せまくないです」ですね！',
              'あ、「せまくないです」ですね。広いですか？',
              'あ、「せまくないです」ですね。じゃあ、広いんですか？',
            )),
            pt: pt('A, "semaku nai desu" desu ne!', 'Ah, é "semaku nai desu" (não é apertada), né?'),
          }],
        },
        {
          de: 'アパートです。ちょっとせまいです。',
          pt: 'É um apartamento (pequeno prédio). É um pouco apertado.',
          ok: true,
          producoes: [
            'アパートです',
            'マンションです。',
            'ちょっとせまいです',
            '広いです。',
            'ひろいです。',
            'せまくないです',
            '新しいアパートです',
            'あたらしいアパートです',
            'マンションです。きれいです',
            '古い家です。広くないです',
            'ふるいいえです。ひろくないです',
          ],
          reply: [{
            who: 'kazuo',
            de: r(por(
              'そうですか！ありがとう。またどうぞ。',
              'そうですか！ありがとう。またこうぼうの近くで会いましょう。',
              'そうですか、ありがとう。またはるとさんのこうぼうの近くで会いましょう。',
            )),
            pt: pt('Sō desu ka! Arigatō. Mata dōzo.', 'Ah, é? Obrigado! Até a próxima (perto da oficina do Haruto).'),
          }],
          set: ['kazuo:l07'],
          reward: { xp: 15, friend: 'Kazuo', stat: { cultura: 1 } },
          rewardOnce: 'kazuo:l07:premio',
          effect: 'fechar',
        },
        {
          de: 'かずおさんの家は、広いですか？',
          pt: 'A sua casa é espaçosa?',
          ok: true,
          info: true,
          reply: [{
            who: 'kazuo',
            de: r(por(
              'いいえ、広くないです。木の家です。',
              'いいえ、広くないです。でも、古い木の家です。',
              'いいえ、あまり広くないです。でも、古い木の家で、とても静かですよ。',
            )),
            pt: pt('Iie, hiroku nai desu. Ki no ie desu.', 'Não, não é espaçosa. Mas é uma casa de madeira.'),
          }],
        },
      ],
    },
  }
}

export const licao07: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-07',
  npcs: [
    {
      id: 'kazuo',
      curriculo: [
        'ja.can.entender-tour-pela-casa',
        'ja.can.perguntar-o-que-a-casa-tem',
        'ja.can.descrever-casa',
        'ja.can.falar-tipo-de-moradia',
      ],
      who: 'kazuo',
      at: { x: -6, z: 8.5 },
      node: 'kazuo_casa',
      done: 'kazuo:l07',
      color: '#4a4a3d',
      apron: '#9a8a6a',
      modelo: 'base_old',
    },
  ],
  speakers: { kazuo: 'Kazuo-san (かずお)' },
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
}
