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
    // Entrada: perguntar o preço com これ／この／あの e entender a resposta (これ→それ, あの→あれ).
    kenji_konbini: {
      curriculo: ['ja.can.perguntar-preco', 'ja.gram.kore-ikura', 'ja.gram.kono-sono-ano', 'ja.lex.これ'],
      lines: [
        { who: 'kenji', de: r(por('いらっしゃいませ！', 'いらっしゃいませ！ようこそ！', 'いらっしゃいませ。ようこそ。')), pt: pt('Irasshaimase!', 'Seja bem-vindo!') },
        { who: 'kenji', de: r(por('わたしは、けんじです。', 'わたしは、けんじです。よろしく！', 'わたしは、けんじです。よろしくお願いします。')), pt: pt('Watashi wa, Kenji desu.', 'Eu sou o Kenji, do konbini.') },
        { who: 'kenji', de: r(por('のみを、かいましたね！', 'のみを、かいましたね！いいですね。', 'のみを買いましたね。いいですね。')), pt: pt('Nomi o, kaimashita ne!', 'Você comprou um formão, né!'), if: 'sato:formao' },
        { who: 'kenji', de: r(por('のみの店に、行きましたね！', 'のみの店に、行きましたね。', 'のみの店に行きましたね。')), pt: pt('Nomi no mise ni, ikimashita ne!', 'Você foi à loja de ferramentas do Sato, né!'), if: ['sato:loja', '!sato:formao'] },
      ],
      choices: [
        { de: 'Was kostet das?', pt: 'Quanto custa? (em alemão)', ok: false, reply: [{ who: 'kenji', de: r(por('にほんごで！「これ、いくらですか」！', '日本語で！「これ、いくらですか」と言ってみましょう。', '日本語でどうぞ。「これ、いくらですか」と言えますか。')), pt: pt('Nihongo de! "Kore, ikura desu ka"!', 'Em japonês: "quanto custa isto?".') }] },
        { de: 'これ、いくらですか？', pt: 'Quanto custa isto? (apontando a marmita)', ok: true, producoes: ['これ、いくらですか？', 'これは、いくらですか？', 'これはいくらですか', 'いくらですか？'], reply: [{ who: 'kenji', de: r(por('それは、ごひゃく円です。', 'それは、ごひゃく円ですよ。', 'それは、ごひゃく円です。')), pt: pt('Sore wa, gohyaku-en desu.', 'Essa custa 500 ienes.') }], next: 'kenji_preco' },
        { de: 'このおべんとうは、いくらですか？', pt: 'Quanto custa esta marmita?', ok: true, producoes: ['このおべんとうは、いくらですか？', 'このべんとう、いくらですか？', 'そのおべんとうは、いくらですか？'], reply: [{ who: 'kenji', de: r(por('はい、ごひゃく円です。', 'そのおべんとうは、ごひゃく円です。', 'そのおべんとうは、ごひゃく円です。')), pt: pt('Hai, gohyaku-en desu.', 'Essa marmita custa 500 ienes.') }], next: 'kenji_preco' },
        { de: 'あの水は、いくらですか？', pt: 'Quanto custa aquela água?', ok: true, info: true, producoes: ['あの水は、いくらですか？', 'あれは、いくらですか？'], reply: [{ who: 'kenji', de: r(por('あれは、百円です。', 'あれは、百円ですよ。', 'あれは、百円です。')), pt: pt('Are wa, hyaku-en desu.', 'Aquela custa 100 ienes.') }] },
      ],
    },
    // Desconto: o preço cheio é にひゃく, mas hoje é はんがく. Quem entende escolhe 百円 (o kanji 半額 aparece na escolha).
    kenji_preco: {
      curriculo: ['ja.can.entender-preco', 'ja.can.ler-desconto', 'ja.esc.kanji-a1-l16'],
      lines: [
        { who: 'kenji', de: r(por('だんご！にひゃく円です。', 'このだんごは、にひゃく円です。', 'このだんごは、にひゃく円です。')), pt: pt('Dango! Nihyaku-en desu.', 'Este dango custa 200 ienes.') },
        { who: 'kenji', de: r(por('でも、きょうは、わりびき！', 'でも、きょうは、わりびきです。', 'でも、今日は割引です。')), pt: pt('Demo, kyō wa, waribiki!', 'Mas hoje está com desconto.') },
        { who: 'kenji', de: r(por('だんごは、はんがくです。', 'だんごは、はんがくですよ。', 'だんごは、はんがくですよ。')), pt: pt('Dango wa, hangaku desu.', 'O dango está pela metade do preço.') },
      ],
      choices: [
        { de: '二百円ですね。', pt: 'São 200 ienes, né?', ok: false, reply: [{ who: 'kenji', de: r(por('いいえ、はんがくです！百円！', 'いいえ、「はんがく」ですよ。百円です！', 'いいえ、はんがくですよ。百円です。')), pt: pt('Iie, hangaku desu! Hyaku-en!', 'Não, é meio preço! Sai por 100 ienes!') }] },
        { de: '半額！百円ですね！', pt: 'Meio preço! Sai por 100 ienes!', ok: true, producoes: ['半額ですね。', 'はんがく！百円ですね。', '半額、やすい！', '割引ですね！百円ですね。'], reply: [{ who: 'kenji', de: r(por('はい！百円です。やすい！', 'はい、百円です。やすいですよ！', 'はい、百円です。安いですね。')), pt: pt('Hai! Hyaku-en desu. Yasui!', 'Isso! 100 ienes. Barato!') }], next: 'kenji_kazu' },
        { de: '一、二、三…このだんご、いくつですか？', pt: 'Um, dois, três… quantas bolinhas tem este dango?', ok: true, info: true, producoes: ['一、二、三、四、五！', 'いち、に、さん！'], reply: [{ who: 'kenji', de: r(por('みっつです！一、二、三。', 'みっつですよ。一、二、三。', 'みっつです。一、二、三。')), pt: pt('Mittsu desu! Ichi, ni, san.', 'São três! Um, dois, três.') }] },
      ],
    },
    // Pedir quantidade: ひとつずつ (um de cada) e 〜グラムください. O erro de contador (ひとり) reformula.
    kenji_kazu: {
      curriculo: ['ja.can.pedir-quantidade', 'ja.gram.zutsu'],
      lines: [
        { who: 'kenji', de: r(por('おべんとうと、だんご。', 'おべんとうと、だんごですね。', 'おべんとうと、だんごですね。')), pt: pt('Obentō to, dango.', 'Marmita e dango, certo?') },
        { who: 'kenji', de: r(por('いくつですか？', 'いくつにしますか？', 'いくつにしますか？')), pt: pt('Ikutsu desu ka?', 'Quantos de cada?') },
      ],
      choices: [
        { de: 'ひとりずつ、ください。', pt: '«Hitori» de cada, por favor.', ok: false, reply: [{ who: 'kenji', de: r(por('ひとり？「ひとつずつ」ですね！', 'ひとり？人じゃないですよ。「ひとつずつ」ですね！', 'ひとり？人ではありませんよ。「ひとつずつ」ですね。')), pt: pt('Hitori? "Hitotsu zutsu" desu ne!', '"Hitori" é para gente! Você quer dizer "um de cada".') }] },
        { de: 'ひとつずつ、ください。', pt: 'Um de cada, por favor.', ok: true, producoes: ['ひとつずつ、ください。', 'ひとつずつください', 'ひとつずつ、おねがいします。', 'おべんとうとだんごを、ひとつずつください。'], reply: [{ who: 'kenji', de: r(por('はい、ひとつずつですね！', 'はい、ひとつずつですね。', 'はい、ひとつずつですね。')), pt: pt('Hai, hitotsu zutsu desu ne!', 'Certo, um de cada!') }], next: 'kenji_caixa' },
        { de: 'このおちゃも、にひゃくグラムください。', pt: 'E duzentos gramas deste chá a granel, por favor.', ok: true, info: true, producoes: ['にひゃくグラム、ください。', 'おちゃを、にひゃくグラムください。'], reply: [{ who: 'kenji', de: r(por('はい、おちゃ、にひゃくですね。', 'はい、おちゃを、にひゃくですね。', 'はい、おちゃをにひゃくですね。')), pt: pt('Hai, ocha, nihyaku desu ne.', 'Certo, 200 gramas de chá.') }] },
      ],
    },
    // Caixa: o total e a sacola. Cada pergunta do caixa é uma cena curta: a resposta decide o que vem.
    kenji_caixa: {
      curriculo: ['ja.can.responder-no-caixa', 'ja.can.entender-preco'],
      lines: [
        { who: 'kenji', de: r(por('ぜんぶで、ろっぴゃく円です。', 'ぜんぶで、ろっぴゃく円です。', 'ぜんぶで、ろっぴゃく円です。')), pt: pt('Zenbu de, roppyaku-en desu.', 'Tudo dá 600 ienes.') },
        { who: 'kenji', de: r(por('ふくろは、いりますか？', 'ふくろは、いりますか？', 'ふくろは、いりますか？')), pt: pt('Fukuro wa, irimasu ka?', 'Precisa de sacola?') },
      ],
      choices: [
        { de: 'Eine Tüte, bitte!', pt: 'Uma sacola, por favor (em alemão)', ok: false, reply: [{ who: 'kenji', de: r(por('にほんごで！「はい、おねがいします」！', '日本語で！「はい、おねがいします」と言ってみましょう。', '日本語でどうぞ。「はい、おねがいします」と言えますか。')), pt: pt('Nihongo de! "Hai, onegai shimasu"!', 'Em japonês: "sim, por favor".') }] },
        { de: 'はい、おねがいします。', pt: 'Sim, por favor.', ok: true, producoes: ['はい、おねがいします。', 'おねがいします。', 'はい、ふくろ、おねがいします。'], reply: [{ who: 'kenji', de: r(por('はい、ふくろ、どうぞ！', 'はい、ふくろに入れますね。', 'はい、ふくろにお入れしますね。')), pt: pt('Hai, fukuro, dōzo!', 'Certo, vou pôr na sacola.') }], next: 'kenji_atatame' },
        { de: 'いいえ、大丈夫です。', pt: 'Não, não precisa, obrigado.', ok: true, producoes: ['いいえ、大丈夫です。', 'だいじょうぶです。', 'いいえ、だいじょうぶです。'], reply: [{ who: 'kenji', de: r(por('はい、わかりました！', 'はい、わかりました。', 'はい、かしこまりました。')), pt: pt('Hai, wakarimashita!', 'Certo, entendi!') }], next: 'kenji_atatame' },
      ],
    },
    // Esquentar a marmita: o erro típico é responder com o verbo dele (あたためます = "eu esquento").
    kenji_atatame: {
      curriculo: ['ja.can.responder-no-caixa'],
      lines: [
        { who: 'kenji', de: r(por('おべんとう、あたためますか？', 'おべんとう、あたためますか？', 'おべんとうは、あたためますか？')), pt: pt('Obentō, atatamemasu ka?', 'Quer que eu esquente a marmita?') },
      ],
      choices: [
        { de: 'はい、あたためます。', pt: 'Sim, (eu) esquento.', ok: false, reply: [{ who: 'kenji', de: r(por('ははは！「はい、おねがいします」ですよ。', 'ははは！わたしが、あたためます。「はい、おねがいします」ですよ。', 'ははは、わたしが、あたためますよ。「はい、おねがいします」ですよ。')), pt: pt('Hahaha! "Hai, onegai shimasu" desu yo.', 'Haha! Quem esquenta sou eu. Diga "sim, por favor".') }] },
        { de: 'はい、おねがいします。', pt: 'Sim, por favor.', ok: true, producoes: ['はい、おねがいします。', 'おねがいします。', 'あたためてください。'], reply: [{ who: 'kenji', de: r(por('はい、どうぞ！', 'はい、どうぞ。すこし、まってください。', 'はい、少しお待ちください。')), pt: pt('Hai, dōzo!', 'Certo! Só um momento.') }], next: 'kenji_hashi' },
        { de: 'いいえ、大丈夫です。', pt: 'Não, não precisa.', ok: true, producoes: ['いいえ、大丈夫です。', 'だいじょうぶです。'], reply: [{ who: 'kenji', de: r(por('はい、わかりました！', 'はい、わかりました。', 'はい、かしこまりました。')), pt: pt('Hai, wakarimashita!', 'Certo, entendi!') }], next: 'kenji_hashi' },
      ],
    },
    // Hashi e o fim da compra: paga e sai (fechar, nunca fim).
    kenji_hashi: {
      curriculo: ['ja.can.responder-no-caixa'],
      lines: [
        { who: 'kenji', de: r(por('おはしは、いりますか？', 'おはしは、いりますか？', 'おはしは、おつけしますか？')), pt: pt('Ohashi wa, irimasu ka?', 'Precisa de hashi?') },
      ],
      choices: [
        { de: 'はい、おねがいします。', pt: 'Sim, por favor.', ok: true, producoes: ['はい、おねがいします。', 'おはし、おねがいします。'], reply: [{ who: 'kenji', de: r(por('はい、おはし、どうぞ。ありがとう！', 'おはし、どうぞ。ありがとうございました！', 'おはしをどうぞ。ありがとうございました。')), pt: pt('Hai, ohashi, dōzo. Arigatō!', 'Aqui o hashi. Obrigado!') }], cost: 600, reward: { xp: 10, friend: 'Kenji', stat: { cultura: 1 }, item: 'dango' }, rewardOnce: 'kenji:comprou', effect: 'fechar' },
        { de: 'いいえ、大丈夫です。', pt: 'Não, não precisa, obrigado.', ok: true, producoes: ['いいえ、大丈夫です。', 'だいじょうぶです。', 'いいえ、だいじょうぶです。'], reply: [{ who: 'kenji', de: r(por('はい。ありがとう！', 'はい。ありがとうございました！', 'かしこまりました。ありがとうございました。')), pt: pt('Hai. Arigatō!', 'Certo. Obrigado!') }], cost: 600, reward: { xp: 10, friend: 'Kenji', stat: { cultura: 1 }, item: 'dango' }, rewardOnce: 'kenji:comprou', effect: 'fechar' },
      ],
    },
  }
}

const ITENS_16 = [
  'ja.can.entender-preco', 'ja.can.perguntar-preco', 'ja.can.pedir-quantidade', 'ja.can.responder-no-caixa',
  'ja.can.ler-desconto', 'ja.gram.kore-ikura', 'ja.gram.kono-sono-ano', 'ja.gram.zutsu', 'ja.esc.kanji-a1-l16', 'ja.lex.これ',
]

const kenji: NpcDef = {
  id: 'kenji', role: 'Atendente do konbini', summary: 'Trabalha no caixa da loja de conveniência: preço, desconto, sacola, hashi e marmita esquentada; brincalhão, anuncia o dango pela metade do preço.', curriculo: ITENS_16, who: 'kenji', at: { x: 18.5, z: -9.5 }, node: 'kenji_konbini', done: 'kenji:konbini',
  color: '#3c5a6a', apron: '#e0e0e0', modelo: 'fig_turista',
}

export const licao16: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-16',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [kenji],
  speakers: { kenji: 'Kenji (けんじ)' },
}
