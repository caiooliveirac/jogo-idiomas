// Lição 15 do Irodori Starter A1 em Kyoto: compras na loja de ferramentas do Sato-san.
// Onde comprar (どこで買えますか), guia de andares (1階/2階/3階), perguntar o andar (〜は何階ですか),
// comentar produtos (かわいい／かっこいいですね), exclamações (安い！), placas 押す・引く・入口・出口.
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
    // Entrada: cumprimentar, dizer o que precisa (がほしいんですが) e perguntar onde comprar.
    sato_loja: {
      curriculo: ['ja.can.perguntar-onde-comprar', 'ja.gram.ga-hoshii'],
      lines: [
        { who: 'sato', de: r(por('いらっしゃいませ！', 'いらっしゃいませ！ようこそ！', 'いらっしゃいませ。ようこそ！')), pt: pt('Irasshaimase!', 'Seja bem-vindo!') },
        { who: 'sato', de: r(por('わたしは、さとうです。', 'わたしは、さとうです。よろしく！', 'わたしは、さとうです。よろしくお願いします。')), pt: pt('Watashi wa, Satō desu.', 'Eu sou o Sato, dono da loja.') },
        { who: 'sato', de: r(por('はるとさんから、聞きました！', 'はるとさんから、あなたのことを聞きましたよ。', 'はるとさんから伺っています。ようこそ！')), pt: pt('Haruto-san kara, kikimashita!', 'O Haruto me falou de você!'), if: 'haruto:kyoto' },
      ],
      choices: [
        { de: 'Eine Säge, bitte!', pt: 'Um serrote, por favor (em alemão)', ok: false, reply: [{ who: 'sato', de: r(por('にほんごで、「のみがほしいんですが」！', '日本語で、「のみがほしいんですが」と言ってみましょう。', '日本語でどうぞ。「のみがほしいんですが」と言えますか。')), pt: pt('Nihongo de, "nomi ga hoshii n desu ga"!', 'Em japonês: "eu queria um formão…".') }] },
        { de: 'のみがほしいんですが…', pt: 'Eu queria um formão…', ok: true, producoes: ['のみがほしいんですが。', 'のみがほしいんですが、どこで買えますか？'], reply: [{ who: 'sato', de: r(por('のみですね！どうぞ。', 'のみですね！どうぞ。', 'のみですね。どうぞ。')), pt: pt('Nomi desu ne! Dōzo.', 'Um formão, certo! Vamos lá.') }], next: 'sato_andares' },
        { de: 'のみは、どこで買えますか？', pt: 'Onde posso comprar um formão?', ok: true, producoes: ['のみは、どこで買えますか？', 'どこで買えますか？'], reply: [{ who: 'sato', de: r(por('ここで、買えますよ！', 'ここで買えますよ！1階です。', 'ここで買えますよ。1階にございます。')), pt: pt('Koko de, kaemasu yo!', 'Pode comprar aqui!') }], next: 'sato_andares' },
      ],
    },
    // Guia de andares: ler 1階/2階/3階 e perguntar em que andar fica o produto.
    sato_andares: {
      curriculo: ['ja.can.ler-guia-de-andares', 'ja.can.perguntar-andar-do-produto'],
      lines: [
        { who: 'sato', de: r(por('あんないを、どうぞ。', '案内を、どうぞ。', '案内をどうぞ。')), pt: pt('Annai o, dōzo.', 'Aqui está o guia de andares.') },
        { who: 'sato', de: r(por('1階は、のみとかんなです。', '1階は、のみとかんなです。', '1階は、のみやかんなです。')), pt: pt('Ikkai wa, nomi to kanna desu.', '1º andar: formões e plainas.') },
        { who: 'sato', de: r(por('2階は、かばんと服です。', '2階は、かばんと服です。', '2階は、かばんや服です。')), pt: pt('Nikai wa, kaban to fuku desu.', '2º andar: bolsas e roupas.') },
        { who: 'sato', de: r(por('3階は、本です。', '3階は、本です。', '3階は、本です。')), pt: pt('Sangai wa, hon desu.', '3º andar: livros.') },
      ],
      choices: [
        { de: 'かばんは、1階ですか？', pt: 'A bolsa fica no 1º andar?', ok: false, reply: [{ who: 'sato', de: r(por('いいえ、かばんは2階です！', 'いいえ、かばんは2階ですよ。', 'いいえ、かばんは2階にございます。')), pt: pt('Iie, kaban wa nikai desu!', 'Não, a bolsa fica no 2º andar!') }] },
        { de: 'かばんは、何階ですか？', pt: 'Em que andar fica a bolsa?', ok: true, producoes: ['かばんは何階ですか？', 'かばんは、何階ですか。'], reply: [{ who: 'sato', de: r(por('2階です！どうぞ。', '2階です。どうぞ。', '2階にございます。どうぞ。')), pt: pt('Nikai desu! Dōzo.', 'No 2º andar! Vamos.') }], next: 'sato_kaimono' },
        { de: 'のみは、どこですか？', pt: 'Onde está o formão?', ok: true, info: true, reply: [{ who: 'sato', de: r(por('1階です！ここです！', '1階です。ここですよ。', '1階です。こちらです。')), pt: pt('Ikkai desu! Koko desu!', 'No 1º andar! Aqui!') }] },
      ],
    },
    // Comentar produtos com です・ね e exclamações; pedir o formão.
    sato_kaimono: {
      curriculo: ['ja.can.comentar-produtos', 'ja.gram.adjetivo-desu-ne', 'ja.gram.exclamacao-adjetivo', 'ja.esc.kanji-a1-l15'],
      lines: [
        { who: 'sato', de: r(por('このかばんは、どうですか？', 'このかばんは、どうですか？', 'このかばんは、いかがですか？')), pt: pt('Kono kaban wa, dō desu ka?', 'Que acha desta bolsa?') },
        { who: 'sato', de: r(por('かわいい？どう？', 'かわいいですか？かっこいいですか？', 'かわいいでしょう？かっこいいでしょう？')), pt: pt('Kawaii? Dō?', 'Fofa? Estilosa?') },
      ],
      choices: [
        { de: 'おいしいですね！', pt: 'Que gostoso!', ok: false, reply: [{ who: 'sato', de: r(por('おいしい？かばんですよ！かわいいですね！', 'おいしい？かばんです！かわいいですね！', 'おいしい？かばんですよ。かわいいですね。')), pt: pt('Oishii? Kaban desu yo! Kawaii desu ne!', 'Gostoso? É uma bolsa! Que fofa, né!') }] },
        { de: 'かわいいですね！', pt: 'Que fofa!', ok: true, producoes: ['かわいい！', 'かわいいですね', 'かっこいいですね！', 'かっこいい！', 'いいですね！'], reply: [{ who: 'sato', de: r(por('はい！いいかばんです。', 'はい！いいかばんですね。', 'ええ、いいかばんですよね。')), pt: pt('Hai! Ii kaban desu.', 'Pois é! É uma boa bolsa.') }], next: 'sato_placas' },
        { de: '安い！のみを、おねがいします。', pt: 'Barato! O formão, por favor.', ok: true, producoes: ['やすい！のみをください。', '安い！のみをおねがいします。', 'のみを、ください。', '安いですね！'], reply: [{ who: 'sato', de: r(por('はい、のみですね。どうぞ！', 'はい、のみですね。どうぞ。', 'はい、のみですね。どうぞ。')), pt: pt('Hai, nomi desu ne. Dōzo!', 'Aqui está o formão!') }], cost: 600, reward: { xp: 10, friend: 'Sato', stat: { leitura: 1 } }, rewardOnce: 'sato:comprou', set: ['sato:formao'], next: 'sato_placas' },
      ],
    },
    // Placas da porta: 押す・引く・入口・出口. Saída da loja.
    sato_placas: {
      curriculo: ['ja.can.ler-placas-de-loja', 'ja.esc.kanji-a1-l15'],
      lines: [
        { who: 'sato', de: r(por('でぐちは、あそこです。', 'でぐちは、あそこです。', '出口は、あそこです。')), pt: pt('Deguchi wa, asoko desu.', 'A saída é ali.') },
        { who: 'sato', de: r(por('かんじを、見てください。', 'ドアのかんじを、読んでください。', 'ドアの字を読んでみてください。')), pt: pt('Kanji o, mite kudasai.', 'Leia o que está escrito na porta.') },
        { who: 'sato_placa', de: '引く', pt: pt('Hiku', '(placa na porta de saída)') },
      ],
      choices: [
        { de: 'ドアを、押します！', pt: 'Empurro a porta!', ok: false, reply: [{ who: 'sato', de: r(por('いいえ、「引く」です！ひく！', 'いいえ、「引く」ですよ。ひく！', 'いいえ、「引く」です。引いてください。')), pt: pt('Iie, "hiku" desu! Hiku!', 'Não, é "puxar"! Puxe!') }] },
        { de: '引く、ですね。', pt: 'É "puxar", né?', ok: true, producoes: ['引きます。', 'ひくですね。', '引くですね。', 'ひきます！', '引く！'], reply: [{ who: 'sato', de: r(por('ありがとう！また、どうぞ！', 'ありがとう！また、どうぞ！', 'ありがとう。また、どうぞ。')), pt: pt('Arigatō! Mata, dōzo!', 'Obrigado! Volte sempre!') }], effect: 'fechar', reward: { xp: 8, friend: 'Sato', stat: { leitura: 1 } }, rewardOnce: 'sato:placas' },
        { de: '入口は、どこですか？', pt: 'Onde é a entrada?', ok: true, info: true, reply: [{ who: 'sato', de: r(por('あそこです！「押す」です。', 'あそこです。「押す」ですよ。', 'あそこです。「押す」です。')), pt: pt('Asoko desu! "Osu" desu.', 'Ali! É "empurrar".') }] },
      ],
    },
  }
}

const ITENS_15 = [
  'ja.can.perguntar-onde-comprar', 'ja.can.ler-guia-de-andares', 'ja.can.perguntar-andar-do-produto',
  'ja.can.comentar-produtos', 'ja.can.ler-placas-de-loja', 'ja.gram.ga-hoshii', 'ja.gram.adjetivo-desu-ne',
  'ja.gram.exclamacao-adjetivo', 'ja.esc.kanji-a1-l15',
]

const sato: NpcDef = {
  id: 'sato', role: 'Dono da loja de ferramentas', summary: 'Vende formões e plainas no 1º andar, bolsas e roupas no 2º e livros no 3º; vendedor entusiasmado, soube de você pelo Haruto.', curriculo: ITENS_15, who: 'sato', at: { x: 18.5, z: -3.5 }, node: 'sato_loja', done: 'sato:loja',
  color: '#4a5a3c', apron: '#8a6a4a', modelo: 'fig_trabalhador',
}

export const licao15: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-15',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [sato],
  speakers: { sato: 'Sato-san (さとう)', sato_placa: 'Placa (看板)' },
}
