// Lição 16 do Irodori Starter A1 em Kyoto: preço, quantidade e caixa no konbini do Kenji.
// Perguntar/entender preço (これ・それ・あれ／この・その・あの＋いくらですか／〜円です), quantidade (ひとつずつ／〜グラムください),
// desconto (半額・割引), kanji dos números 一〜十 e as perguntas do caixa (ふくろ／あたためますか／おはし).
// Conteúdo original; as formas do currículo aparecem nas falas, escolhas e producoes. Régua: skill jogo-aprender.
// A1 traz romaji entre «» na glosa; A2/B1 só a tradução. Mesmos nós nos três níveis.
import type { Dialog, Level, NpcDef } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    // Entrada: perguntar o preço com これ／この e entender a resposta.
    kenji_konbini: {
      curriculo: ['ja.can.perguntar-preco', 'ja.gram.kore-ikura', 'ja.gram.kono-sono-ano', 'ja.lex.これ'],
      lines: [
        { who: 'kenji', de: r(por('いらっしゃいませ！', 'いらっしゃいませ！ようこそ！', 'いらっしゃいませ。ようこそ。')), pt: pt('Irasshaimase!', 'Seja bem-vindo!') },
        { who: 'kenji', de: r(por('わたしは、けんじです。', 'わたしは、けんじです。よろしく！', 'わたしは、けんじです。よろしくお願いします。')), pt: pt('Watashi wa, Kenji desu.', 'Eu sou o Kenji, do konbini.') },
        { who: 'kenji', de: r(por('のみを、かいましたね！', 'のみを、かいましたね！いいですね。', 'のみを買いましたね。いいですね。')), pt: pt('Nomi o, kaimashita ne!', 'Você comprou um formão, né!'), if: 'sato:loja' },
      ],
      choices: [
        { de: 'Was kostet das?', pt: 'Quanto custa? (em alemão)', ok: false, reply: [{ who: 'kenji', de: r(por('にほんごで！「これ、いくらですか」！', '日本語で！「これ、いくらですか」と言ってみましょう。', '日本語でどうぞ。「これ、いくらですか」と言えますか。')), pt: pt('Nihongo de! "Kore, ikura desu ka"!', 'Em japonês: "quanto custa isto?".') }] },
        { de: 'これ、いくらですか？', pt: 'Quanto custa isto?', ok: true, producoes: ['これ、いくらですか？', 'これは、いくらですか？'], reply: [{ who: 'kenji', de: r(por('それは、さんびゃく円です。', 'それは、さんびゃく円ですよ。', 'それは、さんびゃく円です。')), pt: pt('Sore wa, sanbyaku-en desu.', 'Aquilo custa 300 ienes.') }], next: 'kenji_preco' },
        { de: 'このパンは、いくらですか？', pt: 'Quanto custa este pão?', ok: true, producoes: ['このパンは、いくらですか？', 'そのだんごは、いくらですか？'], reply: [{ who: 'kenji', de: r(por('このパンは、にひゃく円です。', 'このパンは、にひゃく円です。', 'このパンは、にひゃく円です。')), pt: pt('Kono pan wa, nihyaku-en desu.', 'Este pão custa 200 ienes.') }], next: 'kenji_preco' },
        { de: 'あの水は、いくらですか？', pt: 'Quanto custa aquela água?', ok: true, info: true, reply: [{ who: 'kenji', de: r(por('あれは、ひゃく円です。', 'あれは、ひゃく円ですよ。', 'あれは、ひゃく円です。')), pt: pt('Are wa, hyaku-en desu.', 'Aquela custa 100 ienes.') }] },
      ],
    },
    // Entender o preço, ler o desconto (半額・割引) e os números em kanji.
    kenji_preco: {
      curriculo: ['ja.can.entender-preco', 'ja.can.ler-desconto', 'ja.esc.kanji-a1-l16'],
      lines: [
        { who: 'kenji', de: r(por('だんごは、十円です。', 'だんごは、十円です。やすい！', 'だんごは、十円です。安いですね。')), pt: pt('Dango wa, jū-en desu.', 'O dango custa 10 ienes.') },
        { who: 'kenji', de: r(por('はんがくです！やすい！', 'はんがくです！やすいですね！', 'はんがくです！安いですね！')), pt: pt('Hangaku desu! Yasui!', 'Meio preço! Barato!') },
        { who: 'kenji', de: r(por('わりびきです。', 'わりびきです。やすいですね。', '割引です。安いですね。')), pt: pt('Waribiki desu.', 'Está com desconto.') },
      ],
      choices: [
        { de: 'だんごは、千円ですか？', pt: 'O dango custa 1000 ienes?', ok: false, reply: [{ who: 'kenji', de: r(por('いいえ、十円です！', 'いいえ、十円ですよ。', 'いいえ、十円です。')), pt: pt('Iie, jū-en desu!', 'Não, custa 10 ienes!') }] },
        { de: '半額！やすい！', pt: 'Meio preço! Barato!', ok: true, producoes: ['半額ですね。', 'はんがく！やすい！', '割引ですね。'], reply: [{ who: 'kenji', de: r(por('ですね！やすい！', 'ですね！やすいですよ。', 'ですね。安いですね。')), pt: pt('Desu ne! Yasui!', 'Né! Barato!') }], next: 'kenji_kazu' },
        { de: '一、二、三、四、五！', pt: 'Um, dois, três, quatro, cinco!', ok: true, info: true, producoes: ['一、二、三、四、五、六、七、八、九、十！', 'いち、に、さん、し、ご！'], reply: [{ who: 'kenji', de: r(por('はい、いいですね！', 'はい、いいですね。', 'はい、いいですね。')), pt: pt('Hai, ii desu ne!', 'Isso aí, muito bem!') }] },
      ],
    },
    // Pedir quantidade: ひとつずつ (um de cada) e 〜グラムください.
    kenji_kazu: {
      curriculo: ['ja.can.pedir-quantidade', 'ja.gram.zutsu'],
      lines: [
        { who: 'kenji', de: r(por('いくつ、いりますか？', 'いくつ、いりますか？', 'いくつ、いりますか？')), pt: pt('Ikutsu, irimasu ka?', 'Quantos você quer?') },
        { who: 'kenji', de: r(por('このパンとこのだんご、どうぞ。', 'このパンとこのだんごを、どうぞ。', 'このパンとこのだんごを、どうぞ。')), pt: pt('Kono pan to kono dango, dōzo.', 'Este pão e este dango, aqui estão.') },
      ],
      choices: [
        { de: 'ぜんぶ、ください！', pt: 'Tudo, por favor!', ok: false, reply: [{ who: 'kenji', de: r(por('ぜんぶ？ひとつずつ、どうぞ！', 'ぜんぶ？ひとつずつ、どうぞ！', 'ぜんぶ？ひとつずつ、どうぞ。')), pt: pt('Zenbu? Hitotsu zutsu, dōzo!', 'Tudo? Um de cada, aqui!') }] },
        { de: 'ひとつずつ、ください。', pt: 'Um de cada, por favor.', ok: true, producoes: ['ひとつずつ、ください。', 'このパンとこのだんごを、ひとつずつください。'], reply: [{ who: 'kenji', de: r(por('はい、ひとつずつですね！', 'はい、ひとつずつですね。', 'はい、ひとつずつですね。')), pt: pt('Hai, hitotsu zutsu desu ne!', 'Certo, um de cada!') }], next: 'kenji_caixa' },
        { de: 'このおちゃを、にひゃくグラムください。', pt: 'Duzentos gramas deste chá, por favor.', ok: true, producoes: ['にひゃくグラム、ください。', 'おちゃを、にひゃくグラムください。'], reply: [{ who: 'kenji', de: r(por('はい、にひゃくですね。', 'はい、にひゃくですね。', 'はい、にひゃくですね。')), pt: pt('Hai, nihyaku desu ne.', 'Certo, duzentos gramas.') }], next: 'kenji_caixa' },
      ],
    },
    // Caixa do konbini: sacola, esquentar, hashi. Responder はい／いいえ.
    kenji_caixa: {
      curriculo: ['ja.can.responder-no-caixa', 'ja.can.entender-preco'],
      lines: [
        { who: 'kenji', de: r(por('ぜんぶで、さんびゃく円です。', 'ぜんぶで、さんびゃく円です。', 'ぜんぶで、さんびゃく円です。')), pt: pt('Zenbu de, sanbyaku-en desu.', 'Tudo dá 300 ienes.') },
        { who: 'kenji', de: r(por('ふくろは、いりますか？', 'ふくろは、いりますか？', 'ふくろは、いりますか？')), pt: pt('Fukuro wa, irimasu ka?', 'Precisa de sacola?') },
        { who: 'kenji', de: r(por('あたためますか？', 'おべんとう、あたためますか？', 'おべんとう、あたためますか？')), pt: pt('Atatamemasu ka?', 'Quer que esquente?') },
        { who: 'kenji', de: r(por('おはしは、いりますか？', 'おはしは、いりますか？', 'おはしは、いりますか？')), pt: pt('Ohashi wa, irimasu ka?', 'Precisa de hashi?') },
      ],
      choices: [
        { de: 'Eine Tüte, bitte!', pt: 'Uma sacola, por favor (em alemão)', ok: false, reply: [{ who: 'kenji', de: r(por('にほんごで！「はい、おねがいします」！', '日本語で！「はい、おねがいします」と言ってみましょう。', '日本語でどうぞ。「はい、おねがいします」と言えますか。')), pt: pt('Nihongo de! "Hai, onegai shimasu"!', 'Em japonês: "sim, por favor".') }] },
        { de: 'はい、おねがいします。', pt: 'Sim, por favor.', ok: true, producoes: ['はい、おねがいします。', 'おねがいします。'], reply: [{ who: 'kenji', de: r(por('はい、どうぞ！', 'はい、どうぞ。', 'はい、どうぞ。')), pt: pt('Hai, dōzo!', 'Aqui está!') }], cost: 400, reward: { xp: 10, friend: 'Kenji', stat: { cultura: 1 }, item: 'dango' }, rewardOnce: 'kenji:comprou', effect: 'fechar' },
        { de: 'いいえ、大丈夫です。', pt: 'Não, está tudo bem, obrigado.', ok: true, producoes: ['いいえ、大丈夫です。', 'だいじょうぶです。'], reply: [{ who: 'kenji', de: r(por('はい、わかりました！', 'はい、わかりました。', 'はい、わかりました。')), pt: pt('Hai, wakarimashita!', 'Certo, entendi!') }], effect: 'fechar' },
      ],
    },
  }
}

const ITENS_16 = [
  'ja.can.entender-preco', 'ja.can.perguntar-preco', 'ja.can.pedir-quantidade', 'ja.can.responder-no-caixa',
  'ja.can.ler-desconto', 'ja.gram.kore-ikura', 'ja.gram.kono-sono-ano', 'ja.gram.zutsu', 'ja.esc.kanji-a1-l16', 'ja.lex.これ',
]

const kenji: NpcDef = {
  id: 'kenji', curriculo: ITENS_16, who: 'kenji', at: { x: 18.5, z: -9.5 }, node: 'kenji_konbini', done: 'kenji:konbini',
  color: '#3c5a6a', apron: '#e0e0e0', modelo: 'fig_turista',
}

export const licao16: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-16',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [kenji],
  speakers: { kenji: 'Kenji (けんじ)' },
}
