// Lição 13: prática textual original; não representa horários ou itinerários reais.
import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

function dialogo(n: Level): Dialog {
  const l = (de: string, romaji: string, sentido: string, cond?: string): Line =>
    ({ who: 'sota', de, pt: n === 'A1' ? `«${romaji}» ${sentido}` : sentido, ...(cond ? { if: cond } : {}) })
  return {
    kyoto_l13_trem: {
      curriculo: ['ja.can.perguntar-se-o-trem-vai', 'ja.gram.kono-ikimasu-ka'],
      lines: [
        l('こんにちは。', 'Konnichiwa.', 'Olá.'),
        l('電車の練習をしましょう。', 'Densha no renshū o shimashō.', 'Vamos ensaiar uma viagem de trem.'),
        l('電車のことなら、聞いてください。', 'Densha no koto nara, kiite kudasai.', 'Pode me perguntar sobre os trens.'),
        l('こうぼうに行きましたね。', 'Kōbō ni ikimashita ne.', 'Você passou pela oficina do Haruto, não é?', 'haruto:kyoto'),
        l('嵐山ですか？', 'Arashiyama desu ka?', 'Vai a Arashiyama?'),
        l('電車はあそこです。', 'Densha wa asoko desu.', 'O trem está ali.'),
        l('二番線です。', 'Nibansen desu.', 'Plataforma 2 (exemplo).'),
        l('何番線ですか？', 'Nanbansen desu ka?', 'Como perguntar a plataforma: qual plataforma?'),
        ...(n !== 'A1' ? [l('電車で行きたいんですね。', 'Densha de ikitai n desu ne.', 'Quer ir de trem, não é?')] : []),
      ],
      choices: [
        { de: 'この電車はバスですか？', pt: 'Este trem é um ônibus?', ok: false, reply: [l('この電車は嵐山に行きますよ。', 'Kono densha wa Arashiyama ni ikimasu yo.', 'Este trem vai a Arashiyama.')] },
        { de: 'この電車は嵐山に行きますか？', pt: 'Este trem vai a Arashiyama?', ok: true, producoes: ['すみません、この電車は嵐山に行きますか？', '嵐山まで何番線ですか？'], reply: [l('はい、行きますよ。', 'Hai, ikimasu yo.', 'Sim, vai.')], next: 'kyoto_l13_anuncio' },
      ],
    },
    kyoto_l13_anuncio: {
      semGlosa: true,
      curriculo: ['ja.can.entender-anuncio-da-estacao', 'ja.gram.koko-wa-desu-ka'],
      lines: [
        l('二番線です。', 'Nibansen desu.', 'Plataforma 2 (exemplo).'),
        l('次は、電車の中です。', 'Tsugi wa, densha no naka desu.', 'Agora imagine que estamos no trem.'),
        l('「嵐山、嵐山です。」', '“Arashiyama, Arashiyama desu.”', 'Texto do anúncio: “Arashiyama, Arashiyama.”'),
        l('ここはどこですか？', 'Koko wa doko desu ka?', 'Onde estamos?'),
        ...(n !== 'A1' ? [l('電車の中では、よく聞いてくださいね。', 'Densha no naka de wa, yoku kiite kudasai ne.', 'Dentro do trem, preste atenção ao anúncio.')] : []),
      ],
      choices: [
        { de: 'ここは会社ですか？', pt: 'Aqui é uma empresa?', ok: false, reply: [l('はい、ここは嵐山です。', 'Hai, koko wa Arashiyama desu.', 'Sim, aqui é Arashiyama.')] },
        { de: 'ここは嵐山ですか？', pt: 'Aqui é Arashiyama?', ok: true, producoes: ['すみません、ここは嵐山ですか？'], reply: [l('はい、ここは嵐山です。', 'Hai, koko wa Arashiyama desu.', 'Sim, aqui é Arashiyama.')], next: 'kyoto_l13_trajeto' },
      ],
    },
    kyoto_l13_trajeto: {
      curriculo: ['ja.can.dizer-como-vai-e-quanto-demora', 'ja.gram.de-meio-de-transporte', 'ja.gram.kakarimasu'],
      lines: [
        l('会社へは電車で来ます。', 'Kaisha e wa densha de kimasu.', 'Venho à empresa de trem.'),
        l('改札はあそこです。', 'Kaisatsu wa asoko desu.', 'A catraca está ali.'),
        l('一時間ぐらいかかります。', 'Ichijikan gurai kakarimasu.', 'Leva cerca de uma hora.'),
        l('お寺まで、どうやって行きますか？', 'Otera made, dō yatte ikimasu ka?', 'Como você vai até o templo?'),
        ...(n !== 'A1' ? [l('時間も教えてくださいね。', 'Jikan mo oshiete kudasai ne.', 'Diga também quanto tempo leva.')] : []),
      ],
      choices: [
        { de: '電車に来ます。', pt: 'Venho no trem (partícula incorreta).', ok: false, reply: [l('電車で行きます、ですね。', 'Densha de ikimasu, desu ne.', 'A forma é “vou de trem”, certo?')] },
        { de: '電車で行きます。一時間ぐらいかかります。', pt: 'Vou de trem. Leva cerca de uma hora.', ok: true, producoes: ['お寺まで電車で行きます。一時間ぐらいかかります。'], next: 'kyoto_l13_caminho' },
      ],
    },
    kyoto_l13_caminho: {
      curriculo: ['ja.can.perguntar-caminho', 'ja.gram.noru-oriru', 'ja.gram.kara-made-lugar'],
      lines: [
        l('お寺はどこですか？', 'Otera wa doko desu ka?', 'Como perguntar: onde fica o templo?'),
        l('乗り換えはありません。', 'Norikae wa arimasen.', 'Não há baldeação (neste exemplo).'),
        l('駅で電車に乗ります。', 'Eki de densha ni norimasu.', 'Embarque no trem na estação.'),
        l('嵐山で電車を降ります。', 'Arashiyama de densha o orimasu.', 'Desça do trem em Arashiyama.'),
        l('駅からお寺まで歩きます。', 'Eki kara otera made arukimasu.', 'Da estação ao templo, vá a pé.'),
        ...(n !== 'A1' ? [l('道がわからないときは聞いてください。', 'Michi ga wakaranai toki wa kiite kudasai.', 'Quando não souber o caminho, pergunte.')] : []),
      ],
      choices: [
        { de: '駅で電車を乗ります。', pt: 'Embarco no trem (partícula incorreta).', ok: false, reply: [l('駅で電車に乗りますよ。', 'Eki de densha ni norimasu yo.', 'Embarque no trem na estação.')] },
        { de: '駅からお寺まで、どうやって行きますか？', pt: 'Como vou da estação ao templo?', ok: true, producoes: ['すみません、駅からお寺まで、どうやって行きますか？', '駅で電車に乗りますか？嵐山で電車を降りますか？'], next: 'kyoto_l13_placas' },
      ],
    },
    kyoto_l13_placas: {
      curriculo: ['ja.can.ler-placas-da-estacao', 'ja.esc.kanji-a1-l13'],
      lines: [
        l('ここは改札です。', 'Koko wa kaisatsu desu.', 'Aqui é a catraca.'),
        l('改札は出口の前です。', 'Kaisatsu wa deguchi no mae desu.', 'A catraca fica antes da saída.'),
        l('出口はあそこです。', 'Deguchi wa asoko desu.', 'A saída está ali.'),
        l('「乗り換え」はあそこです。', 'Norikae wa asoko desu.', 'A placa “baldeação” está ali.'),
        l('改札、出口、乗り換え。', 'Kaisatsu, deguchi, norikae.', 'Catraca, saída, baldeação.'),
        l('東、西、南、北。', 'Higashi, nishi, minami, kita.', 'Leste, oeste, sul, norte.'),
        l('会社から来ます。', 'Kaisha kara kimasu.', 'Venho da empresa.'),
        l('西へ行きます。', 'Nishi e ikimasu.', 'Vou para oeste.'),
        l('電車に乗ります。', 'Densha ni norimasu.', 'Embarco no trem.'),
        l('出口は西です。', 'Deguchi wa nishi desu.', 'A saída é a oeste.'),
        ...(n !== 'A1' ? [l('改札を出てください。', 'Kaisatsu o dete kudasai.', 'Saia pela catraca.')] : []),
        ...(n === 'B1' ? [l('出口を間違えたら、もう一度聞いてください。', 'Deguchi o machigaetara, mō ichido kiite kudasai.', 'Se errar a saída, pergunte novamente.')] : []),
      ],
      choices: [
        { de: '乗り換えは出口です。', pt: 'Baldeação é saída.', ok: false, reply: [l('乗り換えと出口は違います。', 'Norikae to deguchi wa chigaimasu.', 'Baldeação e saída são diferentes.'), l('西の出口です。', 'Nishi no deguchi desu.', 'É a saída oeste.')] },
        { de: '西の出口はどこですか？', pt: 'Onde fica a saída oeste?', ok: true, producoes: ['すみません、西の出口はどこですか？', '乗り換えはどこですか？', '改札はどこですか？'], reply: [l('西の出口はあそこです。', 'Nishi no deguchi wa asoko desu.', 'A saída oeste está ali.')], set: ['kyoto:l13-praticada'], effect: 'fechar' },
      ],
    },
  }
}

export const licao13: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-13',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{
    id: 'sota', who: 'sota', at: { x: -21, z: -3.5 }, node: 'kyoto_l13_trem', done: 'kyoto:l13-praticada',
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
