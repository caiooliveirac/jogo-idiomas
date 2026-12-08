// Lição 13: prática textual original; não representa horários ou itinerários reais.
// Revisão #274: distrator que só troca a partícula não pode "roubar" a forma certa digitada (o casamento livre
// ignora partículas), então toda forma certa reformulada também está em `producoes`, com variante em kana.
import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

function dialogo(n: Level): Dialog {
  const l = (de: string, romaji: string, sentido: string, cond?: string): Line =>
    ({ who: 'sota', de, pt: n === 'A1' ? `«${romaji}» ${sentido}` : sentido, ...(cond ? { if: cond } : {}) })
  /** Mesma fala em três registros: A1 curto (é o que o romaji transcreve), A2 e B1 mais naturais. */
  const v = (a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
  return {
    kyoto_l13_trem: {
      curriculo: ['ja.can.perguntar-se-o-trem-vai', 'ja.gram.kono-ikimasu-ka', 'ja.lex.番線'],
      lines: [
        l('こんにちは。', 'Konnichiwa.', 'Olá.'),
        l(v('電車の練習をしましょう。', '電車に乗る練習をしましょう。', '今日は、電車に乗る練習をしましょうか。'), 'Densha no renshū o shimashō.', 'Vamos ensaiar uma viagem de trem.'),
        l('電車のことなら、聞いてください。', 'Densha no koto nara, kiite kudasai.', 'Pode me perguntar sobre os trens.'),
        l('こうぼうに行きましたね。', 'Kōbō ni ikimashita ne.', 'Você passou pela oficina do Haruto, não é?', 'haruto:kyoto'),
        l(v('嵐山ですか？', '嵐山に行きたいんですか？', '嵐山に行きたいんですね。'), 'Arashiyama desu ka?', 'Vai a Arashiyama?'),
        l('電車はあそこです。', 'Densha wa asoko desu.', 'O trem está ali.'),
        l(v('二番線です。', '二番線ですよ。', '二番線から出ますよ。'), 'Nibansen desu.', 'Plataforma 2 (exemplo).'),
        l('何番線ですか？', 'Nanbansen desu ka?', 'Como perguntar a plataforma: qual plataforma?'),
        ...(n !== 'A1' ? [l(v('', '乗る前に、駅の人に聞いてくださいね。', '乗る前に、この電車でいいか聞いてくださいね。'), '', 'Antes de embarcar, confirme com alguém da estação.')] : []),
      ],
      choices: [
        { de: 'この電車は嵐山に来ますか？', pt: 'Este trem vem a Arashiyama? (verbo de quem já está lá)', ok: false, reply: [l('嵐山に行きますか、ですね。', 'Arashiyama ni ikimasu ka, desu ne.', 'Daqui para lá, use ikimasu: “vai a Arashiyama?”.')] },
        { de: 'この電車は嵐山に行きますか？', pt: 'Este trem vai a Arashiyama?', ok: true,
          producoes: ['すみません、この電車は嵐山に行きますか？', 'この電車は嵐山に行きますか？', 'このでんしゃはあらしやまにいきますか？', '嵐山まで何番線ですか？', 'あらしやままでなんばんせんですか？'],
          reply: [l(v('はい、行きますよ。', 'はい、行きますよ。二番線です。', 'ええ、行きますよ。二番線の電車です。'), 'Hai, ikimasu yo.', 'Sim, vai.')], next: 'kyoto_l13_anuncio' },
      ],
    },
    kyoto_l13_anuncio: {
      semGlosa: true,
      curriculo: ['ja.can.entender-anuncio-da-estacao', 'ja.gram.koko-wa-desu-ka'],
      lines: [
        l(v('電車に乗りました。', '電車に乗りましたね。', 'さあ、電車に乗りましたよ。'), 'Densha ni norimashita.', 'Agora estamos no trem (ensaio).'),
        l(v('よく聞いてください。', '次の駅の名前をよく聞いてください。', '次の駅の名前を、よく聞いてくださいね。'), 'Yoku kiite kudasai.', 'Preste atenção.'),
        l('「次は嵐山、嵐山です。」', '“Tsugi wa Arashiyama, Arashiyama desu.”', 'Texto do anúncio: “Próxima: Arashiyama, Arashiyama.”'),
        l(v('降りますか？', '降りますか？', 'どうしますか？降りますか？'), 'Orimasu ka?', 'Vamos descer?'),
      ],
      choices: [
        { de: 'ここは二番線ですか？', pt: 'Aqui é a plataforma 2?', ok: false, reply: [l('いいえ、ここは嵐山です。', 'Iie, koko wa Arashiyama desu.', 'Não, aqui é Arashiyama.'), l('「ここは嵐山ですか？」', '“Koko wa Arashiyama desu ka?”', 'Pergunte: “aqui é Arashiyama?”.')] },
        { de: 'ここは嵐山ですか？', pt: 'Aqui é Arashiyama?', ok: true,
          producoes: ['すみません、ここは嵐山ですか？', 'ここは嵐山ですか？', 'ここはあらしやまですか？'],
          reply: [l(v('はい、ここは嵐山です。降りましょう。', 'はい、ここは嵐山です。降りましょう。', 'ええ、ここが嵐山です。降りましょう。'), 'Hai, koko wa Arashiyama desu. Orimashō.', 'Sim, aqui é Arashiyama. Vamos descer.')], next: 'kyoto_l13_trajeto' },
      ],
    },
    kyoto_l13_trajeto: {
      curriculo: ['ja.can.dizer-como-vai-e-quanto-demora', 'ja.gram.de-meio-de-transporte', 'ja.gram.kakarimasu'],
      lines: [
        l(v('会社へは電車で来ます。', '私は、会社へは電車で来ます。', '私は毎日、会社へは電車で来ます。'), 'Kaisha e wa densha de kimasu.', 'Venho à empresa de trem.'),
        l(v('一時間ぐらいかかります。', '一時間ぐらいかかります。', '一時間ぐらいかかりますけど、楽ですよ。'), 'Ichijikan gurai kakarimasu.', 'Leva cerca de uma hora.'),
        l(v('こうぼうまで、どうやって来ますか？', 'こうぼうまで、どうやって来ますか？', 'こうぼうまでは、どうやって来ますか？'), 'Kōbō made, dōyatte kimasu ka?', 'E você, como vem até a oficina?'),
        ...(n !== 'A1' ? [l(v('', '時間も教えてくださいね。', 'どのぐらいかかるかも教えてくださいね。'), '', 'Diga também quanto tempo leva.')] : []),
      ],
      choices: [
        { de: '電車に来ます。', pt: 'Venho ao trem (partícula incorreta).', ok: false, reply: [l('電車で来ます、ですね。', 'Densha de kimasu, desu ne.', 'Meio de transporte leva de: “venho de trem”.')] },
        { de: '電車で来ます。一時間ぐらいかかります。', pt: 'Venho de trem. Leva cerca de uma hora.', ok: true,
          producoes: ['こうぼうまで電車で来ます。一時間ぐらいかかります。', '電車で来ます。一時間ぐらいかかります。', '電車で来ます。', 'でんしゃできます。いちじかんぐらいかかります。', 'でんしゃできます。'],
          reply: [l(v('電車で一時間ですね。', '電車で一時間ぐらいですね。', 'じゃあ、電車で一時間ぐらいですね。'), 'Densha de ichijikan desu ne.', 'Uma hora de trem, então.')], next: 'kyoto_l13_caminho' },
      ],
    },
    kyoto_l13_caminho: {
      curriculo: ['ja.can.perguntar-caminho', 'ja.gram.noru-oriru', 'ja.gram.kara-made-lugar'],
      lines: [
        l(v('乗り換えはありません。', '乗り換えはありません。', '乗り換えはないので、楽ですよ。'), 'Norikae wa arimasen.', 'Não há baldeação (neste exemplo).'),
        l('駅で電車に乗ります。', 'Eki de densha ni norimasu.', 'Embarque no trem na estação.'),
        l('嵐山で電車を降ります。', 'Arashiyama de densha o orimasu.', 'Desça do trem em Arashiyama.'),
        ...(n !== 'A1' ? [l(v('', '道がわからないときは聞いてください。', '降りてから道がわからないときは、聞いてください。'), '', 'Quando não souber o caminho, pergunte.')] : []),
      ],
      choices: [
        { de: '嵐山で電車に降ります。', pt: 'Desço no trem em Arashiyama (partícula incorreta).', ok: false, reply: [l('電車を降ります、ですね。', 'Densha o orimasu, desu ne.', 'Descer do trem é o orimasu.'), l('電車に乗ります。電車を降ります。', 'Densha ni norimasu. Densha o orimasu.', 'Embarco: ni norimasu. Desço: o orimasu.')] },
        { de: '嵐山で電車を降ります。駅からお寺まで、どうやって行きますか？', pt: 'Desço em Arashiyama. Da estação até o templo, como eu vou?', ok: true,
          producoes: ['嵐山で降ります。駅からお寺まで、どうやって行きますか？', '嵐山で電車を降ります。駅からお寺まで、どうやって行きますか？', '嵐山で電車を降ります。', '嵐山で降ります。', '電車を降ります。', '駅で電車に乗ります。嵐山で電車を降ります。', '駅からお寺まで、どうやって行きますか？', 'すみません、駅からお寺まで、どうやって行きますか？', 'あらしやまででんしゃをおります。', 'えきからおてらまで、どうやっていきますか？'],
          reply: [l(v('駅からお寺まで歩きます。', '駅からお寺までは歩きます。', '駅からお寺までは、歩いて行けますよ。'), 'Eki kara otera made arukimasu.', 'Da estação até o templo, vá a pé.')], next: 'kyoto_l13_placas' },
      ],
    },
    kyoto_l13_placas: {
      curriculo: ['ja.can.ler-placas-da-estacao', 'ja.esc.kanji-a1-l13', 'ja.lex.出口', 'ja.lex.改札', 'ja.lex.乗り換え'],
      lines: [
        l('ここは改札です。', 'Koko wa kaisatsu desu.', 'Aqui é a catraca.'),
        l('改札は出口の前です。', 'Kaisatsu wa deguchi no mae desu.', 'A catraca fica antes da saída.'),
        l('「乗り換え」はあそこです。', '“Norikae” wa asoko desu.', 'A placa “baldeação” está ali.'),
        l('改札、出口、乗り換え。', 'Kaisatsu, deguchi, norikae.', 'Catraca, saída, baldeação.'),
        l('東、西、南、北。', 'Higashi, nishi, minami, kita.', 'Leste, oeste, sul, norte.'),
        l(v('出口は東と西です。', '出口は東と西にあります。', '出口は東と西で、北と南にはありません。'), 'Deguchi wa higashi to nishi desu.', 'As saídas são a leste e a oeste.'),
        l(v('お寺は西です。西へ行きます。', 'お寺は西にあります。西へ行きます。', 'お寺は駅の西にあるので、西へ行きます。'), 'Otera wa nishi desu. Nishi e ikimasu.', 'O templo fica a oeste. Vamos para oeste.'),
        ...(n === 'B1' ? [l('出口を間違えたら、もう一度聞いてください。', '', 'Se errar a saída, pergunte novamente.')] : []),
      ],
      choices: [
        { de: '東の出口はどこですか？', pt: 'Onde fica a saída leste?', ok: false, reply: [l('お寺は西ですよ。', 'Otera wa nishi desu yo.', 'O templo fica a oeste.'), l('西の出口はどこですか、ですね。', 'Nishi no deguchi wa doko desu ka, desu ne.', 'Pergunte pela saída oeste.')] },
        { de: '乗り換えは出口です。', pt: 'Baldeação é saída.', ok: false, reply: [l('乗り換えと出口は違います。', 'Norikae to deguchi wa chigaimasu.', 'Baldeação e saída são diferentes.'), l('西の出口はどこですか、ですね。', 'Nishi no deguchi wa doko desu ka, desu ne.', 'Pergunte pela saída oeste.')] },
        { de: '西の出口はどこですか？', pt: 'Onde fica a saída oeste?', ok: true,
          producoes: ['すみません、西の出口はどこですか？', '西の出口はどこですか？', 'にしのでぐちはどこですか？'],
          reply: [l(v('西の出口はあそこです。', '西の出口はあそこですよ。', '西の出口は、あそこの改札の先ですよ。'), 'Nishi no deguchi wa asoko desu.', 'A saída oeste está ali.')], set: ['kyoto:l13-praticada'], effect: 'fechar' },
      ],
    },
  }
}

export const licao13: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-13',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{
    id: 'sota', role: 'Ajuda com os trens · estação', summary: 'Fica na estação e tira dúvidas de plataforma, anúncio, placas e baldeação; prestativo, vem trabalhar de trem (uma hora) e ensaia a ida a Arashiyama.', who: 'sota', at: { x: -21, z: -3.5 }, node: 'kyoto_l13_trem', done: 'kyoto:l13-praticada',
    color: '#586e75', modelo: 'fig_trabalhador',
    curriculo: ['ja.can.perguntar-se-o-trem-vai', 'ja.gram.kono-ikimasu-ka', 'ja.can.entender-anuncio-da-estacao', 'ja.gram.koko-wa-desu-ka', 'ja.can.dizer-como-vai-e-quanto-demora', 'ja.gram.de-meio-de-transporte', 'ja.gram.kakarimasu', 'ja.can.perguntar-caminho', 'ja.gram.noru-oriru', 'ja.gram.kara-made-lugar', 'ja.can.ler-placas-da-estacao', 'ja.esc.kanji-a1-l13'],
  }],
  speakers: { sota: 'Sota · estação' },
  lexicon: [
    { de: '番線', pt: 'plataforma (bansen)', re: '番線' },
    { de: '出口', pt: 'saída (deguchi)', re: '出口' },
    { de: '改札', pt: 'catraca (kaisatsu)', re: '改札' },
    { de: '乗り換え', pt: 'baldeação (norikae)', re: '乗り換え' },
  ],
}
