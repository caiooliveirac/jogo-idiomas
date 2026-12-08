import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

// Irodori A1 · Lesson 18 (planos, o que quer fazer no Japão, contar viagem, post) na boca da Mika, que adora viajar.
// Mesmo nó nos três níveis: A1 curto e com romaji; A2 junta frases; B1 fala como gente (よ/ね, motivo, convite).
const curriculo = [
  'ja.can.falar-de-planos', 'ja.can.dizer-o-que-quer-fazer-no-japao',
  'ja.can.escrever-post-de-passeio', 'ja.can.contar-viagem',
  'ja.gram.tai-desu', 'ja.gram.dokoka', 'ja.gram.ato-conector',
  'ja.gram.e-ikimasu', 'ja.gram.sorekara', 'ja.gram.soreni-demo', 'ja.esc.kanji-a1-l18',
]

type T = [a1: string, a2: string, b1: string]

function dialogo(level: Level): Dialog {
  const i = level === 'A1' ? 0 : level === 'A2' ? 1 : 2
  /** Fala da Mika: texto por nível (string = igual nos três), romaji do A1 e sentido. */
  const l = (de: string | T, ro: string, pt: string | T, cond?: string): Line => {
    const sentido = typeof pt === 'string' ? pt : pt[i]
    return { who: 'mika', de: typeof de === 'string' ? de : de[i], pt: level === 'A1' ? `«${ro}» ${sentido}` : sentido, ...(cond ? { if: cond } : {}) }
  }
  return {
    mika_oi: {
      curriculo: [curriculo[0], curriculo[1], curriculo[4], curriculo[5]],
      lines: [
        l(['こんにちは、みかです。', 'こんにちは、みかです。', 'あ、こんにちは。みかです。'], 'Konnichiwa, Mika desu.', 'Olá, sou a Mika.'),
        l(['お寺の話、ありがとう！', 'お寺のメッセージ、ありがとう！', 'お寺のメッセージ、ありがとう！楽しそうでしたね。'], 'Otera no hanashi, arigatō!', ['Obrigada pela mensagem do templo!', 'Obrigada pela mensagem do templo!', 'Obrigada pela mensagem do templo! Parece que foi divertido.'], 'yamada:mensagem'),
        l(['お寺は好きですか。', 'お寺は好きですか。わたしは大好きです。', 'お寺、好きですか。わたしは大好きなんです。'], 'Otera wa suki desu ka.', ['Você gosta de templos?', 'Você gosta de templos? Eu adoro.', 'Gosta de templos? Eu adoro.'], '!yamada:mensagem'),
        l(['メイさんに会いましたね。', 'メイさんに会いましたね。', 'メイさんにもう会いましたね。'], 'Mei-san ni aimashita ne.', ['Você conheceu a Mei, né?', 'Você conheceu a Mei, né?', 'Você já conheceu a Mei, né?'], 'mei:oi'),
        l(['メイさんはあそこです。', 'メイさんはお寺にいます。', 'メイさんなら、お寺にいますよ。'], 'Mei-san wa asoko desu.', ['A Mei está ali.', 'A Mei está no templo.', 'A Mei? Está no templo.'], '!mei:oi'),
        l(['日本で何がしたいですか。', 'あなたは、日本で何がしたいですか。', 'ところで、日本で何がしたいですか。'], 'Nihon de nani ga shitai desu ka.', ['O que você quer fazer no Japão?', 'E aí, o que você quer fazer no Japão?', 'E aí, o que você quer fazer no Japão?']),
      ],
      choices: [
        { de: 'どこかへ旅行したいです。', pt: 'Quero viajar para algum lugar.', ok: true, producoes: ['どこかへ行きたいです。', '温泉に行きたいです。', 'お寺を見たいです。', '日本語を勉強したいです。'], next: 'mika_pergunta' },
        { de: '昨日行きました。', pt: 'Fui ontem.', ok: false, reply: [
          l(['昨日？いいえ、これからの話です。', '昨日じゃなくて、これからの話です。', '昨日じゃなくて、これからの話ですよ。'], 'Kinō? Iie, korekara no hanashi desu.', ['Ontem? Não, falo do que vem.', 'Não é ontem; falo do que vem.', 'Não é ontem; estou falando do que vem.']),
          l(['わたしは、どこかへ旅行したいです。', 'わたしは、どこかへ旅行したいです。', 'わたしは、どこかへ旅行したいです。あなたは？'], 'Watashi wa, dokoka e ryokō shitai desu.', ['Eu quero viajar para algum lugar.', 'Eu quero viajar para algum lugar.', 'Eu quero viajar para algum lugar. E você?']),
        ] },
      ],
    },
    mika_pergunta: {
      curriculo: [curriculo[1], curriculo[4]],
      lines: [
        l(['いいですね。お寺もいいですよ。', 'いいですね！京都はお寺もいいですよ。', 'いいですね！京都なら、お寺もおすすめですよ。'], 'Ii desu ne. Otera mo ii desu yo.', ['Legal. Templos também são bons.', 'Legal! Em Kyoto, os templos também são bons.', 'Legal! Em Kyoto, recomendo os templos também.']),
        l(['わたしにも聞いてください。', 'わたしにも聞いてください。', 'じゃあ、わたしにも聞いてください。'], 'Watashi ni mo kiite kudasai.', ['Agora pergunte para mim.', 'Agora pergunte para mim.', 'Então agora pergunte para mim.']),
      ],
      choices: [{ de: '日本で何がしたいですか。', pt: 'O que você quer fazer no Japão?', ok: true, producoes: ['日本で何がしたいですか。', '日本で何をしたいですか。', 'みかさんは何がしたいですか。'], next: 'mika_ryoko' }],
    },
    mika_ryoko: {
      curriculo: [curriculo[3], curriculo[8], curriculo[9], curriculo[10]],
      lines: [
        l(['また温泉へ行きたいです。', 'わたしは、また温泉へ行きたいです。', 'わたしは、また温泉へ行きたいんです。'], 'Mata onsen e ikitai desu.', ['Quero ir de novo a uma fonte termal.', 'Eu quero ir de novo a uma fonte termal.', 'Eu quero muito voltar a uma fonte termal.']),
        l(['初めて温泉に行きました。', '去年、初めて温泉に行きました。', '去年、初めて温泉に行ったんです。'], 'Hajimete onsen ni ikimashita.', ['Fui a uma fonte termal pela primeira vez.', 'Ano passado, fui a uma pela primeira vez.', 'Ano passado, fui a uma pela primeira vez.']),
        l(['そのあと、おちゃを飲みました。', '温泉に入りました。そのあと、おちゃを飲みました。', '温泉に入って…それから、おちゃを飲みました。'], 'Sono ato, ocha o nomimashita.', ['Depois disso, tomei chá.', 'Entrei na fonte. Depois, tomei chá.', 'Entrei na fonte… e depois tomei chá.']),
        l(['でも、時間がありませんでした。', 'よかったです。でも、時間がありませんでした。', 'すごくよかったです。でも、時間が全然ありませんでした。'], 'Demo, jikan ga arimasen deshita.', ['Mas não tive tempo.', 'Foi ótimo. Mas não tive tempo.', 'Foi ótimo. Mas não tive tempo nenhum.']),
        l(['温泉のあと、何をしましたか。', 'わたしは温泉のあと、何をしましたか。', 'さて、温泉のあと、わたしは何をしましたか。'], 'Onsen no ato, nani o shimashita ka.', ['Depois da fonte termal, o que eu fiz?', 'Depois da fonte termal, o que eu fiz?', 'Então: depois da fonte termal, o que eu fiz?']),
      ],
      choices: [
        { de: 'おちゃを飲みました。', pt: 'Tomou chá.', ok: true, producoes: ['おちゃを飲みました。', 'それから、おちゃを飲みました。', 'はじめて温泉に行きました。それから、おちゃを飲みました。'], next: 'mika_plano' },
        { de: '映画を見ました。', pt: 'Viu um filme.', ok: false, reply: [
          l(['いいえ、おちゃを飲みました。', 'いいえ。温泉に入りました。そのあと、おちゃを飲みました。', 'いえ、映画じゃないです。温泉に入って、それから、おちゃを飲みました。'], 'Iie, ocha o nomimashita.', ['Não, tomei chá.', 'Não. Entrei na fonte. Depois, tomei chá.', 'Não, filme não. Entrei na fonte e depois tomei chá.']),
        ] },
      ],
    },
    mika_plano: {
      curriculo: [curriculo[0], curriculo[4], curriculo[6], curriculo[7], curriculo[9], curriculo[10]],
      lines: [
        l(['今度の休みの予定は？', '今度の休みの予定は？', 'それで、今度の休みの予定は？'], 'Kondo no yasumi no yotei wa?', ['E o plano para a próxima folga?', 'E o plano para a próxima folga?', 'E aí, qual o plano para a próxima folga?']),
        l(['わたしは温泉へ行きます。', 'わたしは、また温泉へ行きます。', 'わたしは来週、また温泉へ行きます。'], 'Watashi wa onsen e ikimasu.', ['Eu vou a uma fonte termal.', 'Eu vou de novo a uma fonte termal.', 'Semana que vem eu vou de novo a uma fonte termal.']),
        l(['あと、だんごを食べたいです。', 'あと、おいしいだんごを食べたいです。', 'あと、近くのお店でだんごを食べたいです。'], 'Ato, dango o tabetai desu.', ['E também quero comer dango.', 'E também quero comer um dango gostoso.', 'E também quero comer dango numa loja ali perto.']),
        l(['それに、友だちに会います。', 'それに、友だちに会います。', 'それに、むこうで友だちに会うんです。'], 'Soreni, tomodachi ni aimasu.', ['Além disso, vou encontrar uma amiga.', 'Além disso, vou encontrar uma amiga.', 'Além disso, vou encontrar uma amiga lá.']),
        l(['いっしょに行きますか。', 'いっしょに行きませんか。', 'よかったら、いっしょに行きませんか。'], 'Issho ni ikimasu ka.', ['Vamos juntos?', 'Não quer ir junto?', 'Se quiser, vamos juntos?']),
      ],
      choices: [
        { de: 'はい、行きたいです！あと、おちゃも飲みたいです。', pt: 'Sim, quero ir! E também quero tomar chá.', ok: true, producoes: ['はい、いっしょに行きたいです。', 'はい、温泉へ行きます。あと、だんごを食べたいです。', '行きたいです。それに、友だちに会いたいです。'], set: ['mika:onsen'], next: 'mika_post' },
        { de: 'すみません、その日は予定があります。でも、どこかへ行きたいです。', pt: 'Desculpe, nesse dia tenho compromisso. Mas quero ir a algum lugar.', ok: true, producoes: ['すみません、その日は予定があります。', 'すみません、来週は予定があります。', '来週はだめです。でも、どこかへ行きたいです。'], next: 'mika_post' },
        { de: '温泉へ行きました。', pt: 'Fui à fonte termal.', ok: false, reply: [
          l(['今度の話です。', '今度の休みの話ですよ。', 'これは来週の予定ですよ。'], 'Kondo no hanashi desu.', ['É sobre a próxima folga.', 'É sobre a próxima folga.', 'É plano para semana que vem.']),
          l(['温泉へ行きたいですか。', 'いっしょに温泉へ行きたいですか。', 'いっしょに温泉へ行きたいですか。'], 'Onsen e ikitai desu ka.', ['Quer ir à fonte termal?', 'Quer ir comigo à fonte?', 'Quer ir comigo à fonte?']),
        ] },
      ],
    },
    mika_post: {
      curriculo: [curriculo[2], curriculo[8], curriculo[3]],
      lines: [
        l(['わたしは旅行の話を書きます。', 'わたしは旅行の話をよく書きます。', 'わたし、旅行の話をよく書くんです。'], 'Watashi wa ryokō no hanashi o kakimasu.', ['Eu escrevo sobre viagens.', 'Eu escrevo muito sobre viagens.', 'Eu escrevo muito sobre viagens.']),
        l(['あなたも書いてください。', 'あなたも休みの話を書いてください。', 'あなたも、休みの日の話を書いてみてください。'], 'Anata mo kaite kudasai.', ['Escreva você também.', 'Escreva também sobre a sua folga.', 'Experimente escrever sobre o seu dia de folga.']),
        l(['写真はお寺です。', '写真はお寺です。', '写真はお寺のにしましょう。'], 'Shashin wa otera desu.', ['A foto é do templo.', 'A foto é do templo.', 'A foto pode ser a do templo.']),
      ],
      choices: [{ de: 'お寺に行きました。それから、おちゃを飲みました。', pt: 'Publicar: fui ao templo. Depois, tomei chá.', ok: true, producoes: ['お寺に行きました。それから、おちゃを飲みました。', 'お寺に行きました。それから、だんごを食べました。楽しかったです。', 'はじめてお寺に行きました。それから、おちゃを飲みました。'], reply: [l(['いい話ですね。また明日！', 'いい話ですね。また明日！', 'いい話ですね！じゃあ、また明日。'], 'Ii hanashi desu ne. Mata ashita!', ['Que história boa. Até amanhã!', 'Que história boa. Até amanhã!', 'Que história boa! Então, até amanhã.'])], effect: 'fechar' }],
    },
    mika_volta: {
      curriculo: [curriculo[0], curriculo[4]],
      lines: [
        l(['こんにちは！今度は温泉ですね。', 'こんにちは！今度の休みは温泉ですね。', 'こんにちは！来週の温泉、楽しみですね。'], 'Konnichiwa! Kondo wa onsen desu ne.', ['Olá! Da próxima vez, fonte termal, hein.', 'Olá! Na próxima folga, fonte termal, hein.', 'Olá! Ansiosa pela fonte termal semana que vem.'], 'mika:onsen'),
        l(['こんにちは！今度の予定は？', 'こんにちは！今度の予定は？', 'こんにちは！今度の休みの予定は？'], 'Konnichiwa! Kondo no yotei wa?', ['Olá! Qual é o próximo plano?', 'Olá! Qual é o próximo plano?', 'Olá! E o plano para a próxima folga?'], '!mika:onsen'),
      ],
      choices: [
        { de: '日本語で話したいです。', pt: 'Quero falar em japonês. (sem tradução)', ok: true, producoes: ['日本語で話したいです。'], next: 'mika_semglosa' },
        { de: 'また今度。', pt: 'Fica para outra vez.', ok: true, producoes: ['ありがとう、また今度。'], effect: 'fechar' },
      ],
    },
    mika_semglosa: {
      curriculo: [curriculo[4], curriculo[7]],
      semGlosa: true,
      lines: [l(['休みはどこへ？', '休みはどこへ？', 'で、休みはどこへ？'], 'Yasumi wa doko e?', 'E na folga, aonde?')],
      choices: [{ de: 'お寺へ…。', pt: 'Vou ao templo.', ok: true, producoes: ['お寺へ行きます。', 'お寺へ行きたいです。', '温泉へ行きたいです。', 'どこかへ行きたいです。'], effect: 'fechar' }],
    },
  }
}

export const licao18: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-18',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{ id: 'mika', role: 'Viajante, amiga do Yamada-san', summary: 'Adora viajar e escreve sobre os passeios; curiosa, foi pela primeira vez a uma fonte termal e já planeja voltar, comer dango e rever uma amiga.', who: 'mika', at: { x: 9.5, z: -17.5 }, node: 'mika_oi', done: 'mika:c1', color: '#526e77', modelo: 'base_young', curriculo,
    capitulos: [{ node: 'mika_volta', if: 'mika:c1', done: 'mika:c2', outroDia: true }] }],
  speakers: { mika: 'Mika (みか)' },
}
