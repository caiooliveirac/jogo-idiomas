// Missão "O festival do templo" (fio `matsuri` do caderno; issue #520). Gancho: o Sora (voluntário do festival
// do templo em 5月8日, Lição 12) quer o dango do Daiki na festa e pede ao herói que combine o encontro
// (1時はどうですか / お寺でもいいですか, Lição 7 do A2). O herói confirma com o Daiki a recomendação
// (おすすめは, Lição 5 do A2) e fecha no konbini do Kenji, onde compra o chá e conta do próprio trabalho
// (こうぼうで働いています, Lição 1 do A2). Fato real: o festival do templo em Higashiyama reúne música e
// doces; a placa 営業中/準備中 distingue loja aberta de loja em preparação (Lição 14).
// Paralela ao fio `kara` (de onde viemos). Moradores com ficha de conversa livre ficam de nó único: por isso
// o fio passa pelo Sora, pelo Daiki e pelo Kenji, que não têm ficha.
// Só dados (T-06). Flags `matsuri:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romaji Hepburn com mácron entre «» na glosa; A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sora (pátio do templo, junto à Ninenzaka): a preparação do festival e o encontro com o Daiki.
  const sora_matsuri: DialogNode = {
    curriculo: ['ja.can.marcar-encontro', 'ja.gram.wa-dou-desu-ka', 'ja.gram.demo-ii-desu-ka', 'ja.can.comentar-o-tempo', 'ja.lex.だんご'],
    lines: [
      diz('sora', {
        A1: ['こんにちは！祭りの準備です。', '«Konnichiwa! Matsuri no junbi desu.» Olá! É a preparação do festival.'],
        A2: ['こんにちは！祭りの準備をしています。', 'Olá! Estou preparando o festival.'],
        B1: ['こんにちは！お寺の祭りの準備をしています。', 'Olá! Estou preparando o festival do templo.'],
      }),
      diz('sora', {
        A1: ['5月8日、3時です。', '«Gogatsu yōka, sanji desu.» É dia 8 de maio, às 3.'],
        A2: ['5月8日、3時です。お寺で、音楽とだんご。', 'É dia 8 de maio, às 3. No templo, música e dango.'],
        B1: ['5月8日、午後3時からです。お寺の庭で、音楽とだんごがあります。', 'É dia 8 de maio, a partir das 3 da tarde. No jardim do templo tem música e dango.'],
      }),
      diz('sora', {
        A1: ['だんごも、あります。', '«Dango mo, arimasu.» Tem dango também.'],
        A2: ['だいきさんのだんごも、あります。', 'Tem o dango do Daiki também.'],
        B1: ['だいきさんのだんごも、祭りにありますよ。', 'O dango do Daiki também vai estar no festival.'],
      }),
      diz('sora', {
        A1: ['暑いですね。', '«Atsui desu ne.» Está quente, né?'],
        A2: ['暑いですね。だんごを、食べに行きます。', 'Está quente, né? Vou comer dango.'],
        B1: ['今日は、暑いですね。祭りは、にぎやかです。', 'Hoje está quente, né? O festival é animado.'],
      }),
      diz('sora', {
        A1: ['だいきさんと、会いましょう。', '«Daiki-san to, aimashō.» Vamos encontrar o Daiki.'],
        A2: ['だいきさんと、会いましょう。何時がいいですか？', 'Vamos encontrar o Daiki. Que horas é bom?'],
        B1: ['だいきさんと、会いましょう。何時がいいですか？どこがいいですか？', 'Vamos encontrar o Daiki. Que horas é bom? Onde é bom?'],
      }),
    ],
    choices: [
      { // errada: o herói pergunta onde o Daiki está em vez de propor a hora; ele reformula com はどうですか
        de: por('だいきさんは、どこですか？', 'だいきさんは、どこですか？', 'だいきさんは、どこですか？何時に、会いますか？'),
        pt: por('«Daiki-san wa, doko desu ka?» Onde está o Daiki?', 'Onde está o Daiki?', 'Onde está o Daiki? A que horas vamos encontrar?'), ok: false,
        reply: [diz('sora', {
          A1: ['時間、決めましょう。', '«Jikan, kimemashō.» Vamos marcar a hora.'],
          A2: ['時間を、決めましょう。', 'Vamos marcar a hora.'],
          B1: ['だいきさんは、店です。時間を、決めましょう。', 'O Daiki está na barraca. Vamos marcar a hora.'],
        }), diz('sora', {
          A1: ['1時はどうですか？', '«Ichiji wa dō desu ka?» Que tal 1 hora?'],
          A2: ['1時はどうですか？', 'Que tal 1 hora?'],
          B1: ['1時はどうですか？お寺で、会いましょう。', 'Que tal 1 hora? Vamos encontrar no templo.'],
        })],
      },
      { // curiosidade: o herói sugere o templo como alternativa (でもいいですか)
        de: por('お寺でもいいですか？', 'だいきさんと、お寺でもいいですか？', 'お寺でもいいですか？音楽を、聞きに行きます。'),
        pt: por('«Otera demo ii desu ka?» Pode ser no templo?', 'Pode ser no templo, com o Daiki?', 'Pode ser no templo? Vamos ouvir música.'), ok: true, info: true,
        reply: [diz('sora', {
          A1: ['いいですよ！お寺は、広いです。', '«Ii desu yo! Otera wa, hiroi desu.» Pode sim! O templo é amplo.'],
          A2: ['いいですよ！お寺は、広いですね。', 'Pode sim! O templo é amplo, né?'],
          B1: ['いいですよ！お寺は、広くて、きれいです。', 'Pode sim! O templo é amplo e bonito.'],
        })],
      },
      { // certa: o herói comenta o tempo e propõe a hora; grava a flag que abre o fio
        de: por('暑いですね。1時はどうですか？', '暑いですね。1時はどうですか？お寺で、会いましょう。', '暑いですね。では、1時にお寺で会いましょう。'),
        pt: por('«Atsui desu ne. Ichiji wa dō desu ka?» Está quente, né? Que tal 1 hora?', 'Está quente, né? Que tal 1 hora? Vamos encontrar no templo.', 'Está quente, né? Então, vamos encontrar no templo à 1 hora.'), ok: true,
        producoes: por(
          ['暑いですね。', '1時はどうですか？', '1時にお寺ですね。', 'いちじはどうですか？', 'あついですね。いちじはどうですか？'],
          ['暑いですね。', '1時はどうですか？', '1時にお寺ですね。', 'いちじはどうですか？', 'あついですね。いちじはどうですか？'],
          ['暑いですね。', '1時はどうですか？', '1時にお寺ですね。', 'いちじはどうですか？', 'あついですね。いちじにおてらで、あいましょう。'],
        ),
        set: ['matsuri:sora'], reward: { xp: 10, friend: 'Sora', stat: { cultura: 1 } }, rewardOnce: 'matsuri:sora:xp', effect: 'fechar',
        reply: [diz('sora', {
          A1: ['はい！1時、お寺ですね。', '«Hai! Ichiji, otera desu ne.» Sim! À 1 hora, no templo.'],
          A2: ['はい！1時、お寺ですね。だいきさんに、伝えます。', 'Sim! À 1 hora, no templo. Vou avisar o Daiki.'],
          B1: ['はい！1時、お寺ですね。だいきさんに、伝えます。だんごも、お願いします。', 'Sim! À 1 hora, no templo. Vou avisar o Daiki. O dango também, por favor.'],
        })],
      },
    ],
  }

  // 2. Daiki (barraca do largo sul): a recomendação do festival (おすすめは) e o pedido do dango.
  const daiki_matsuri: DialogNode = {
    curriculo: ['ja.can.perguntar-lugares-recomendados', 'ja.can.pedir-comida', 'ja.lex.だんご', 'ja.lex.いらっしゃいませ'],
    lines: [
      diz('daiki', {
        A1: ['いらっしゃいませ！だいきです。', '«Irasshaimase! Daiki desu.» Bem-vindo! Sou o Daiki.'],
        A2: ['いらっしゃいませ！だいきです。', 'Bem-vindo! Sou o Daiki.'],
        B1: ['いらっしゃいませ！だいきです。', 'Bem-vindo! Sou o Daiki.'],
      }),
      diz('daiki', {
        A1: ['そらさんから、聞きました。', '«Sora-san kara, kikimashita.» O Sora me contou.'],
        A2: ['そらさんから、祭りのこと、聞きました。', 'O Sora me contou do festival.'],
        B1: ['そらさんから、祭りのことを聞きました。', 'O Sora me contou sobre o festival.'],
      }),
      diz('daiki', {
        A1: ['祭りですね。', '«Matsuri desu ne.» É o festival, né?'],
        A2: ['祭りですね。', 'É o festival, né?'],
        B1: ['お寺の祭り、楽しみですね。', 'O festival do templo vai ser divertido, né?'],
      }),
      diz('daiki', {
        A1: ['今日は、魚と肉とだんご。', '«Kyō wa, sakana to niku to dango.» Hoje tem peixe, carne e dango.'],
        A2: ['今日は、魚と肉と、だんごがあります。', 'Hoje tem peixe, carne e dango.'],
        B1: ['あそこのメニューを見てください。今日は魚と肉、それからだんごがあります。', 'Veja o cardápio ali. Hoje tem peixe, carne e também dango.'],
      }),
      diz('daiki', {
        A1: ['何にしますか？', '«Nani ni shimasu ka?» O que vai querer?'],
        A2: ['何にしますか？おすすめは、だんごです。', 'O que vai querer? A recomendação é o dango.'],
        B1: ['何にしますか？おすすめは、だんごです。', 'O que vai querer? A recomendação é o dango.'],
      }),
      // eco do outro fio: o Yūki de Osaka também gosta de dango (flag própria)
      diz('daiki', {
        A1: ['ユウキさんも、だんごが好きです。', '«Yūki-san mo, dango ga suki desu.» O Yūki também gosta de dango.'],
        A2: ['ユウキさんも、だんごが好きですね。', 'O Yūki também gosta de dango, né?'],
        B1: ['ユウキさんも、だんごが好きですね。', 'O Yūki também gosta de dango, né?'],
      }, 'kara:yuki'),
      diz('daiki', {
        A1: ['大阪から来ましたね。', '«Ōsaka kara kimashita ne.» Ele veio de Osaka, né?'],
        A2: ['大阪から来ましたね。', 'Ele veio de Osaka, né?'],
        B1: ['大阪から来ましたね。', 'Ele veio de Osaka, né?'],
      }, 'kara:yuki'),
    ],
    choices: [
      { // errada: o herói acha que a recomendação é o peixe; ele reformula com おすすめは
        de: por('おすすめは、魚ですか？', 'おすすめは、魚ですね？', 'おすすめは、魚ですか？だんごじゃなくて？'),
        pt: por('«Osusume wa, sakana desu ka?» A recomendação é o peixe?', 'A recomendação é o peixe?', 'A recomendação é o peixe? Não o dango?'), ok: false,
        reply: [diz('daiki', {
          A1: ['いいえ、ちがいます。おすすめは、だんごです。', '«Iie, chigaimasu. Osusume wa, dango desu.» Não, está errado. A recomendação é o dango.'],
          A2: ['ちがいますよ。おすすめは、だんごです。', 'Está errado. A recomendação é o dango.'],
          B1: ['ちがいますよ。おすすめは、だんごです。', 'Está errado. A recomendação é o dango.'],
        })],
      },
      { // curiosidade: o lugar do festival
        de: por('祭りは、お寺ですか？', '祭りは、お寺ですか？音楽は？', '祭りは、お寺ですか？音楽も、ありますか？'),
        pt: por('«Matsuri wa, otera desu ka?» O festival é no templo?', 'O festival é no templo? E a música?', 'O festival é no templo? Tem música também?'), ok: true, info: true,
        reply: [diz('daiki', {
          A1: ['はい、お寺です。音楽とだんご。', '«Hai, otera desu. Ongaku to dango.» Sim, no templo. Música e dango.'],
          A2: ['はい、お寺です。音楽もだんごも、あります。', 'Sim, no templo. Tem música e dango.'],
          B1: ['はい、お寺の庭です。音楽も、だんごも、ありますよ。', 'Sim, no jardim do templo. Tem música e dango também.'],
        })],
      },
      { // certa: o herói pergunta a recomendação e pede o dango; grava a flag e manda ao konbini
        de: por('おすすめは、何ですか？だんごを、ください。', 'おすすめは、何ですか？だんごを、ふたつください。', 'おすすめは、何ですか？だんごを、ください。祭りに、持っていきます。'),
        pt: por('«Osusume wa, nan desu ka? Dango o, kudasai.» Qual é a recomendação? Um dango, por favor.', 'Qual é a recomendação? Dois dangos, por favor.', 'Qual é a recomendação? Um dango, por favor. Vou levar ao festival.'), ok: true,
        producoes: por(
          ['おすすめは何ですか？', 'だんごをください。', 'おすすめは、何ですか？だんごを、ください。', 'おすすめはなんですか？'],
          ['おすすめは何ですか？', 'だんごをください。', 'だんごを、ひとつください。', 'おすすめはなんですか？'],
          ['おすすめは何ですか？', 'だんごをください。', 'だんごを、ふたつください。', 'おすすめはなんですか？'],
        ),
        set: ['matsuri:daiki'], reward: { xp: 10, friend: 'Daiki', stat: { cultura: 1 } }, rewardOnce: 'matsuri:daiki:xp', effect: 'fechar',
        reply: [diz('daiki', {
          A1: ['だんごですね！はい、どうぞ。', '«Dango desu ne! Hai, dōzo.» Dango, certo! Aqui está.'],
          A2: ['だんごですね！はい、どうぞ。おいしいですよ。', 'Dango, certo! Aqui está. É gostoso.'],
          B1: ['だんごですね！はい、どうぞ。おいしいですよ。祭り、楽しみですね。', 'Dango, certo! Aqui está. É gostoso. O festival vai ser divertido, né?'],
        })],
      },
    ],
  }

  // 3. Kenji (konbini da Ninenzaka): a placa 営業中, o chá e o trabalho do herói (で働いています).
  const kenji_matsuri: DialogNode = {
    curriculo: ['ja.can.falar-do-trabalho', 'ja.gram.te-imasu-estado', 'ja.lex.営業中', 'ja.lex.おちゃ'],
    lines: [
      diz('kenji', {
        A1: ['いらっしゃいませ！けんじです。', '«Irasshaimase! Kenji desu.» Bem-vindo! Sou o Kenji.'],
        A2: ['いらっしゃいませ！けんじです。', 'Bem-vindo! Sou o Kenji.'],
        B1: ['いらっしゃいませ！けんじです。', 'Bem-vindo! Sou o Kenji.'],
      }),
      diz('kenji', {
        A1: ['見て！営業中！', '«Mite! Eigyōchū!» Veja! Está aberto!'],
        A2: ['いま、営業中です。', 'Agora está aberto.'],
        B1: ['看板を見てください。いま、営業中です。', 'Veja a placa. Agora está aberto.'],
      }),
      diz('kenji', {
        A1: ['わたしは、この店で働いています。', '«Watashi wa, kono mise de hataraite imasu.» Eu trabalho nesta loja.'],
        A2: ['わたしは、コンビニで働いています。', 'Eu trabalho no konbini.'],
        B1: ['わたしは、このコンビニで働いています。', 'Eu trabalho neste konbini.'],
      }),
      diz('kenji', {
        A1: ['おちゃも、あります。', '«Ocha mo, arimasu.» Tem chá também.'],
        A2: ['おちゃも、ありますよ。', 'Tem chá também.'],
        B1: ['おちゃも、だんごも、ありますよ。', 'Tem chá e dango também.'],
      }),
      // eco do outro fio: o Sota da estação contou da catraca (flag própria)
      diz('kenji', {
        A1: ['そうたさんから、聞きました。', '«Sōta-san kara, kikimashita.» O Sota me contou.'],
        A2: ['駅のそうたさんから、聞きました。', 'O Sota da estação me contou.'],
        B1: ['駅のそうたさんから、聞きました。', 'O Sota da estação me contou.'],
      }, 'kara:sota'),
      diz('kenji', {
        A1: ['改札、わかりましたね。', '«Kaisatsu, wakarimashita ne.» Você já sabe onde é a catraca, né?'],
        A2: ['改札、わかりましたね。', 'Você já sabe onde é a catraca, né?'],
        B1: ['改札、わかりましたね。', 'Você já sabe onde é a catraca, né?'],
      }, 'kara:sota'),
    ],
    choices: [
      { // errada: o herói acha que o Haruto trabalha no konbini; ele reformula com で働いています
        de: por('はるとさんは、ここで働いていますか？', 'はるとさんは、ここで働いていますか？', 'はるとさんは、ここで働いていますか？こうぼうじゃなくて？'),
        pt: por('«Haruto-san wa, koko de hataraite imasu ka?» O Haruto trabalha aqui?', 'O Haruto trabalha aqui?', 'O Haruto trabalha aqui? Não na oficina?'), ok: false,
        reply: [diz('kenji', {
          A1: ['いいえ。はるとさんは、こうぼうです。', '«Iie. Haruto-san wa, kōbō desu.» Não. O Haruto é da oficina.'],
          A2: ['ちがいますよ。はるとさんは、こうぼうです。', 'Está errado. O Haruto é da oficina.'],
          B1: ['ちがいますよ。はるとさんは、こうぼうです。', 'Está errado. O Haruto é da oficina.'],
        }), diz('kenji', {
          A1: ['こうぼうで働いています。', '«Kōbō de hataraite imasu.» Ele trabalha na oficina.'],
          A2: ['こうぼうで働いています。', 'Ele trabalha na oficina.'],
          B1: ['こうぼうで働いています。わたしは、この店で働いています。', 'Ele trabalha na oficina. Eu trabalho nesta loja.'],
        })],
      },
      { // curiosidade: 営業中 na boca do herói (a placa da loja)
        de: por('いま、営業中ですか？', 'このお店は、いま営業中ですか？', 'いま、営業中ですか？準備中じゃなくて？'),
        pt: por('«Ima, eigyōchū desu ka?» Está aberto agora?', 'Esta loja está aberta agora?', 'Está aberto agora? Não em preparação?'), ok: true, info: true,
        reply: [diz('kenji', {
          A1: ['はい、営業中です！', '«Hai, eigyōchū desu!» Sim, está aberto!'],
          A2: ['はい、営業中です！', 'Sim, está aberto!'],
          B1: ['はい、営業中です！準備中じゃありません。', 'Sim, está aberto! Não está em preparação.'],
        })],
      },
      { // certa: o herói pede o chá e conta do próprio trabalho; grava a flag final do fio
        de: por('おちゃを、ください。わたしは、こうぼうで働いています。', 'おちゃを、ひとつください。わたしは、はるとさんのこうぼうで働いています。', 'おちゃを、ください。わたしは、こうぼうで働いています。はるとさんの、ところです。'),
        pt: por('«Ocha o, kudasai. Watashi wa, kōbō de hataraite imasu.» Um chá, por favor. Eu trabalho na oficina.', 'Um chá, por favor. Eu trabalho na oficina do Haruto.', 'Um chá, por favor. Eu trabalho na oficina. Com o Haruto.'), ok: true,
        producoes: por(
          ['おちゃをください。', 'わたしは、こうぼうで働いています。', 'こうぼうで働いていますよ。', 'こうぼうではたらいています。'],
          ['おちゃをください。', 'わたしは、こうぼうで働いています。', 'こうぼうで働いていますよ。', 'こうぼうではたらいています。'],
          ['おちゃをください。', 'わたしは、こうぼうで働いています。', 'こうぼうで働いていますよ。', 'こうぼうではたらいています。'],
        ),
        set: ['matsuri:kenji'], reward: { xp: 20, friend: 'Kenji', stat: { cultura: 1 } }, rewardOnce: 'matsuri:kenji:xp', effect: 'fechar',
        reply: [diz('kenji', {
          A1: ['はい！おちゃ、どうぞ。', '«Hai! Ocha, dōzo.» Sim! O chá, aqui está.'],
          A2: ['はい！おちゃ、どうぞ。はるとさんの、こうぼうですね。', 'Sim! O chá, aqui está. A oficina do Haruto, né?'],
          B1: ['はい！おちゃ、どうぞ。はるとさんの、こうぼうですね。祭り、楽しみですね。', 'Sim! O chá, aqui está. A oficina do Haruto, né? O festival vai ser divertido, né?'],
        })],
      },
    ],
  }

  return { sora_matsuri, daiki_matsuri, kenji_matsuri }
}

export const MATSURI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Sora já combinou o festival (sora:l12). */
export const FIO_MATSURI: Fio = {
  id: 'matsuri', titulo: 'O festival do templo', abre: 'sora:l12',
  etapas: [
    { feito: 'matsuri:sora', objetivo: 'Ajude o Sora: combine a hora e o lugar do encontro com o Daiki', onde: 'Sora, no pátio do templo, junto à Ninenzaka' },
    { feito: 'matsuri:daiki', objetivo: 'Peça ao Daiki a recomendação e o dango do festival', onde: 'Daiki, na barraca do largo sul' },
    { feito: 'matsuri:kenji', objetivo: 'Compre o chá no konbini do Kenji e conte do seu trabalho', onde: 'Kenji, no konbini da Ninenzaka' },
  ],
}
