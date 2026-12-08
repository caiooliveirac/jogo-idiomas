import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

// Irodori A1 · Lesson 17 (o que fez, impressões, post, tabela de preços, mensagem) na boca do Yamada-san, zelador do templo.
// Mesmo nó nos três níveis: A1 curto e com romaji; A2 junta frases; B1 fala como gente (よ/ね, motivo, comparação).
const curriculo = [
  'ja.can.dizer-o-que-fez', 'ja.can.contar-impressoes', 'ja.can.ler-post-de-passeio',
  'ja.can.ler-tabela-de-precos', 'ja.can.mandar-mensagem-depois-do-passeio',
  'ja.gram.mashita', 'ja.gram.nanimo-dokonimo', 'ja.gram.adjetivo-passado',
  'ja.gram.deshita', 'ja.gram.passado-negativo', 'ja.esc.kanji-a1-l17',
]

type T = [a1: string, a2: string, b1: string]

function dialogo(level: Level): Dialog {
  const i = level === 'A1' ? 0 : level === 'A2' ? 1 : 2
  /** Fala do Yamada-san: texto por nível (string = igual nos três), romaji do A1 e sentido. */
  const l = (de: string | T, ro: string, pt: string | T, cond?: string): Line => {
    const sentido = typeof pt === 'string' ? pt : pt[i]
    return { who: 'yamada', de: typeof de === 'string' ? de : de[i], pt: level === 'A1' ? `«${ro}» ${sentido}` : sentido, ...(cond ? { if: cond } : {}) }
  }
  return {
    yamada_oi: {
      curriculo: [curriculo[0], curriculo[5], curriculo[6]],
      lines: [
        l(['こんにちは。やまだです。', 'こんにちは。お寺のやまだです。', 'こんにちは。このお寺のやまだです。'], 'Konnichiwa. Yamada desu.', ['Olá, sou o Yamada.', 'Olá, sou o Yamada, do templo.', 'Olá, sou o Yamada, deste templo.']),
        l(['こうぼうへ行きましたね。', 'はるとさんのこうぼうへ行きましたね。', 'はるとさんのこうぼうへ行きましたね。すごかったでしょう？'], 'Kōbō e ikimashita ne.', ['Você foi à oficina, né?', 'Você foi à oficina do Haruto, né?', 'Você foi à oficina do Haruto, né? Incrível, não?'], 'haruto:kyoto'),
        l(['お寺はあそこです。', 'お寺はあそこです。きれいですよ。', 'お寺はあそこです。今日は人が少ないですよ。'], 'Otera wa asoko desu.', ['O templo fica ali.', 'O templo fica ali. É bonito.', 'O templo fica ali. Hoje tem pouca gente.'], '!haruto:kyoto'),
        l(['休みの日は何をしましたか。', '週末は何をしましたか。', 'ところで、週末は何をしましたか。'], 'Yasumi no hi wa nani o shimashita ka.', ['O que fez na folga?', 'O que fez no fim de semana?', 'E aí, o que fez no fim de semana?']),
      ],
      choices: [
        { de: 'お寺に行きました。', pt: 'Fui ao templo.', ok: true, producoes: ['こうぼうに行きました。', 'お寺に行きました。', '映画を見ました。', '日本語を勉強しました。', 'おちゃを買いました。'], next: 'yamada_post' },
        { de: 'どこにも行きませんでした。', pt: 'Não fui a lugar nenhum.', ok: true, producoes: ['何もしませんでした。', 'どこにも行きませんでした。', 'どこにも行きませんでした。日本語を勉強しました。'], next: 'yamada_post' },
        { de: '明日行きます。', pt: 'Vou amanhã.', ok: false, reply: [
          l(['明日？昨日の話です。', '明日じゃありません。昨日の話です。', 'いいえ、明日じゃなくて、昨日の話ですよ。'], 'Ashita? Kinō no hanashi desu.', ['Amanhã? Estamos falando de ontem.', 'Não é amanhã. Estamos falando de ontem.', 'Não, não é amanhã, é sobre ontem.']),
          l(['わたしはお寺に行きました。', 'わたしは昨日、お寺に行きました。', 'わたしは昨日、お寺に行きました。あなたは？'], 'Watashi wa otera ni ikimashita.', ['Eu fui ao templo.', 'Eu fui ao templo ontem.', 'Eu fui ao templo ontem. E você?']),
        ] },
      ],
    },
    yamada_post: {
      curriculo: [curriculo[1], curriculo[2], curriculo[7], curriculo[8], curriculo[9]],
      lines: [
        l(['わたしの写真を見てください。', 'わたしの写真と話を見てください。', 'わたしが書いた話です。写真も見てください。'], 'Watashi no shashin o mite kudasai.', ['Veja a minha foto.', 'Veja a minha foto e o meu texto.', 'É um texto que eu escrevi. Veja a foto também.']),
        l('お寺とおちゃの写真です。', 'Otera to ocha no shashin desu.', 'Na foto: o templo e um chá.'),
        l('「昨日は休みでした。', 'Kinō wa yasumi deshita.', '“Ontem foi minha folga.'),
        l(['お寺に行きました。', '朝、お寺に行きました。', '朝早く、お寺に行きました。'], 'Otera ni ikimashita.', ['Fui ao templo.', 'De manhã, fui ao templo.', 'Bem cedo, fui ao templo.']),
        l(['楽しかったです。', '静かでした。楽しかったです。', '人が少なくて、静かでした。とても楽しかったです。'], 'Tanoshikatta desu.', ['Foi divertido.', 'Estava tranquilo. Foi divertido.', 'Tinha pouca gente, estava tranquilo. Foi muito divertido.']),
        l(['雨じゃなかったです。', '雨じゃなかったです。いい天気でした。', '雨じゃなかったです。いい天気でしたよ。'], 'Ame ja nakatta desu.', ['Não choveu.', 'Não choveu. O tempo estava bom.', 'Não choveu. O tempo estava ótimo.']),
        l(['おちゃは高くなかったです。', 'おちゃは高くなかったです。', 'それに、おちゃは高くなかったです。'], 'Ocha wa takaku nakatta desu.', ['O chá não era caro.', 'O chá não era caro.', 'E o chá não era caro.']),
        l(['おちゃはおいしかったです。」', 'おちゃはおいしかったです。」', 'おちゃもおいしかったです。」'], 'Ocha wa oishikatta desu.', ['O chá estava delicioso.”', 'O chá estava delicioso.”', 'O chá também estava delicioso.”']),
        l(['おちゃはどうでしたか。', 'おちゃは、どうでしたか。', 'さて、おちゃはどうでしたか。'], 'Ocha wa dō deshita ka.', ['Como estava o chá?', 'E o chá, como estava?', 'Então, como estava o chá?']),
      ],
      choices: [
        { de: 'おいしかったです。', pt: 'Estava delicioso.', ok: true, producoes: ['おちゃはおいしかったです。', 'おちゃはとてもおいしかったです。', 'おいしかったです。高くなかったです。'], next: 'yamada_ame' },
        { de: 'おいしくなかったです。', pt: 'Não estava gostoso.', ok: false, reply: [
          l(['いいえ、「おいしかったです」。', 'いいえ、「おいしかったです」と書きました。', 'いえ、「おいしかったです」と書きましたよ。'], 'Iie, “oishikatta desu”.', ['Não: “estava delicioso”.', 'Não, escrevi “estava delicioso”.', 'Não, eu escrevi “estava delicioso”.']),
        ] },
      ],
    },
    yamada_ame: {
      curriculo: [curriculo[9], curriculo[8]],
      lines: [l(['もう一つ。', '写真の日の話です。', '写真の日のことですが…'], 'Mō hitotsu.', ['Mais uma.', 'Sobre o dia da foto.', 'Sobre o dia da foto…']), l(['昨日は雨でしたか。', '昨日は雨でしたか。', '昨日は雨でしたか。それとも、いい天気でしたか。'], 'Kinō wa ame deshita ka.', ['Ontem choveu?', 'Ontem choveu?', 'Ontem choveu, ou fez tempo bom?'])],
      choices: [
        { de: '雨じゃなかったです。', pt: 'Não choveu.', ok: true, producoes: ['昨日は雨じゃなかったです。', '雨じゃなかったです。おちゃは高くなかったです。', '雨じゃなかったです。いい天気でした。'], next: 'yamada_preco' },
        { de: '雨でした。', pt: 'Choveu.', ok: false, reply: [
          l(['いいえ、雨じゃなかったです。', 'いいえ、雨じゃなかったです。いい天気でした。', 'いえ、雨じゃなかったですよ。いい天気でした。'], 'Iie, ame ja nakatta desu.', ['Não, não choveu.', 'Não, não choveu. O tempo estava bom.', 'Não, não choveu. O tempo estava bom.']),
        ] },
      ],
    },
    yamada_preco: {
      curriculo: [curriculo[3]],
      lines: [
        l(['お寺に入りますか。', 'お寺の中に入りますか。', 'よかったら、お寺の中に入りますか。'], 'Otera ni hairimasu ka.', ['Quer entrar no templo?', 'Quer entrar no templo?', 'Se quiser, pode entrar no templo.']),
        l(['ここを見てください。', '料金はここです。', '料金はここに書いてあります。'], 'Koko o mite kudasai.', ['Olhe aqui.', 'O preço está aqui.', 'O preço está escrito aqui.']),
        l(['大人：百円。', '料金：大人　百円。', '料金：大人　百円。'], 'Otona: hyaku en.', 'Adulto: 100 ienes.'),
        l('子ども：無料。', 'Kodomo: muryō.', 'Criança: grátis.'),
        l(['いくらですか。', 'あなたの料金はいくらですか。', 'さて、あなたの料金はいくらでしょう？'], 'Ikura desu ka.', ['Quanto é?', 'Quanto você paga?', 'Então, quanto você paga?']),
      ],
      choices: [
        { de: '大人は百円ですね。', pt: 'Adulto paga 100 ienes, certo?', ok: true, producoes: ['大人の料金は百円です。', '子どもは無料ですが、大人は百円です。', '百円です。'], next: 'yamada_mensagem', reply: [l(['はい、百円です。どうぞ。', 'はい、大人は百円です。どうぞ。', 'そうです、大人は百円です。どうぞ、中へ。'], 'Hai, hyaku en desu. Dōzo.', ['Isso, 100 ienes. Pode entrar.', 'Isso, adulto paga 100 ienes. Pode entrar.', 'Isso, adulto paga 100 ienes. Pode entrar.'])] },
        { de: '無料ですね。', pt: 'É grátis, certo?', ok: false, reply: [l('子どもは無料です。', 'Kodomo wa muryō desu.', 'Criança não paga.'), l(['大人は百円です。', '大人の料金は百円です。', 'でも、大人は百円ですよ。'], 'Otona wa hyaku en desu.', ['Adulto paga 100 ienes.', 'Adulto paga 100 ienes.', 'Mas adulto paga 100 ienes.'])] },
      ],
    },
    yamada_mensagem: {
      curriculo: [curriculo[4], curriculo[1], curriculo[5], curriculo[10]],
      lines: [
        l(['みかさんはわたしの友だちです。', 'みかさんはわたしの友だちです。旅行が好きです。', '友だちのみかさんは、旅行が大好きなんです。'], 'Mika-san wa watashi no tomodachi desu.', ['A Mika é minha amiga.', 'A Mika é minha amiga. Gosta de viajar.', 'Minha amiga Mika adora viajar.']),
        l(['みかさんに書きますか。', 'お寺の話を書いてください。', 'お寺の話を、みかさんに書いてください。'], 'Mika-san ni kakimasu ka.', ['Quer escrever para ela?', 'Escreva para ela sobre o templo.', 'Escreva para a Mika sobre o templo.']),
        l(['日本語で書いてください。', '日本語で、短くていいです。', '日本語で、短くていいですよ。'], 'Nihongo de kaite kudasai.', ['Escreva em japonês.', 'Em japonês; pode ser curto.', 'Em japonês; pode ser curtinho.']),
      ],
      choices: [
        { de: 'お寺に行きました。楽しかったです。', pt: 'Enviar: fui ao templo. Foi divertido.', ok: true, producoes: ['お寺に行きました。楽しかったです。', 'おちゃを飲みました。おいしかったです。', '休みでした。お寺はよかったです。', 'お寺に行きました。明日も日本語を勉強します。'], set: ['yamada:mensagem'], reply: [l(['いいですね。みかさんはあそこです。', 'いいですね。みかさんは、あそこにいますよ。', 'いいメッセージですね。みかさんなら、あそこにいますよ。'], 'Ii desu ne. Mika-san wa asoko desu.', ['Que bom. A Mika está ali.', 'Que bom. A Mika está ali.', 'Ótima mensagem. A Mika está logo ali.'])], effect: 'fechar' },
      ],
    },
    yamada_volta: {
      curriculo: ['ja.can.cumprimentar', curriculo[5]],
      lines: [l(['こんにちは。また来ましたね。', 'こんにちは。また来ましたね。', 'やあ、こんにちは。また来ましたね。'], 'Konnichiwa. Mata kimashita ne.', 'Olá! Você voltou.'), l(['昨日の話をしますか。', '昨日の話をしますか。', '昨日の話、聞かせてくれますか。'], 'Kinō no hanashi o shimasu ka.', ['Vamos falar de ontem?', 'Vamos falar de ontem?', 'Me conta de ontem?'])],
      choices: [
        { de: 'はい、お願いします。', pt: 'Sim, por favor. (sem tradução)', ok: true, producoes: ['はい、おねがいします。'], next: 'yamada_semglosa' },
        { de: 'また今度。', pt: 'Fica para outra vez.', ok: true, producoes: ['ありがとう、また今度。'], effect: 'fechar' },
      ],
    },
    yamada_semglosa: {
      curriculo: [curriculo[0], curriculo[5]],
      semGlosa: true,
      lines: [l(['昨日はどこへ？', '昨日はどこへ？', 'で、昨日はどこへ？'], 'Kinō wa doko e?', 'Aonde foi ontem?')],
      choices: [{ de: 'お寺に…。', pt: 'Fui ao templo.', ok: true, producoes: ['お寺に行きました。', 'こうぼうに行きました。', 'どこにも行きませんでした。'], effect: 'fechar' }],
    },
  }
}

export const licao17: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-17',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{ id: 'yamada', role: 'Zelador do templo', summary: 'Recebe quem entra no templo (adulto 100 ienes, criança grátis); calmo, conta a folga de ontem com foto do templo e do chá e é amigo da Mika.', who: 'yamada', at: { x: 9, z: -11 }, node: 'yamada_oi', done: 'yamada:c1', color: '#665d49', modelo: 'base_old', curriculo,
    capitulos: [{ node: 'yamada_volta', if: 'yamada:c1', done: 'yamada:c2', outroDia: true }] }],
  speakers: { yamada: 'Yamada-san (やまだ)' },
}
