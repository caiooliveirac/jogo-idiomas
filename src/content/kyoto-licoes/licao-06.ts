// Lição 6 do Irodori Starter A1 em Kyoto (`ja.licao.irodori-a1-06`): cardápio, escolher o prato, comer aqui ou levar,
// quantidade e pedir prato/chá. Daiki (だいき) tem uma barraca de comida rápida no largo sul da rua do templo.
// Lembra da Fumiko (`fumiko:l05`), do Kenji (`kenji:konbini`) e do Haruto (`haruto:oi`); quem fecha o pedido fica
// marcado (`daiki:l06`).
import type { Dialog, Level, NpcDef } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto e o suporte mudam. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

const ITENS_06 = [
  'ja.can.ler-cardapio-fast-food',
  'ja.can.pedir-em-lanchonete',
  'ja.can.escolher-prato',
  'ja.can.pedir-comida',
  'ja.can.ler-letreiros-de-restaurante',
  'ja.gram.onegaishimasu-kudasai',
  'ja.gram.ni-shimasu',
  'ja.gram.contar-no-pedido',
  'ja.gram.arimasu-ka',
  'ja.esc.kanji-a1-l06',
]

// Matriz de pedidos do nó `daiki_tennai`: lugar (comer aqui / levar) × quantidade × forma de pedir.
// O `sayFree` casa por igualdade exata (answerKey) antes do fuzzy; sem a variante, o fuzzy empata
// com o erro `いち、店内で。` (partículas は/を/に/で são filtradas) e corrige quem já acertou.
// Kanji e hiragana são chaves distintas: os dois entram. Glosa/romaji não se aplicam a `producoes`.
const LUGARES = [['店内で', 'てんないで'], ['持ち帰りで', 'もちかえりで']] as const
const QUANTIDADES = ['ひとつ', 'ふたつ', 'みっつ'] as const
const PEDIDOS = ['おねがいします', 'ください'] as const
const PEDIR_TENNAI = LUGARES.flatMap(([k, h]) => QUANTIDADES.flatMap(q => [
  ...PEDIDOS.flatMap(p => [`${k}、${q}${p}。`, `${h}、${q}${p}`]),
  `${k}、${q}。`, `${h}、${q}`,
]))

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    // (a) Cardápio e letreiro: o que tem (〜はありますか) e escolher (〜にします). Kanji 魚・肉・好き.
    daiki_menu: {
      curriculo: [
        'ja.can.ler-cardapio-fast-food',
        'ja.can.ler-letreiros-de-restaurante',
        'ja.can.escolher-prato',
        'ja.gram.ni-shimasu',
        'ja.gram.arimasu-ka',
        'ja.esc.kanji-a1-l06',
      ],
      lines: [
        {
          who: 'daiki',
          de: r(por(
            'いらっしゃいませ！だいきです。',
            'いらっしゃいませ！ようこそ、だいきの店へ。',
            'いらっしゃいませ、ようこそ！お寺に来た人の、ごはんの店です。',
          )),
          pt: pt('Irasshaimase! Daiki desu.', 'Bem-vindo! Sou o Daiki, da barraca de comida.'),
        },
        {
          who: 'daiki',
          if: 'fumiko:l05',
          de: r(por(
            'ふみこさんの魚、食べましたね！',
            'ふみこさんの家で、魚を食べましたね。',
            'ふみこさんの家で魚を食べたんですね。うちの魚もおいしいですよ。',
          )),
          pt: pt('Fumiko-san no sakana, tabemashita ne!', 'Você comeu o peixe da Fumiko-san! (O daqui também é bom.)'),
        },
        {
          who: 'daiki',
          de: r(por(
            '今日は、魚と肉とだんご。',
            '今日は、魚と肉と、だんごがあります。',
            'あそこのメニューを見てください。今日は魚と肉、それからだんごがあります。',
          )),
          pt: pt('Kyō wa, sakana to niku to dango.', 'Hoje tem peixe, carne e dango (está no cardápio).'),
        },
        {
          who: 'daiki',
          de: r(por(
            '何にしますか？',
            'さあ、何にしますか？',
            'さあ、どれにしますか？ゆっくり決めてください。',
          )),
          pt: pt('Nani ni shimasu ka?', 'O que vai querer?'),
        },
      ],
      choices: [
        {
          de: '魚をします。',
          pt: 'Faço peixe. (partícula errada)',
          ok: false,
          reply: [{
            who: 'daiki',
            de: r(por(
              'あ、「魚にします」ですね！',
              'あ、「魚にします」ですね。「を」じゃなくて「に」です。',
              'あ、「魚にします」と言いたいんですね。えらぶときは「を」じゃなくて「に」ですよ。',
            )),
            pt: pt('A, "sakana ni shimasu" desu ne!', 'Ah, "sakana NI shimasu" (escolho peixe): para escolher é "ni", não "o".'),
          }],
        },
        {
          de: 'うどんはありますか？',
          pt: 'Tem udon?',
          ok: true,
          info: true,
          reply: [{
            who: 'daiki',
            de: r(por(
              'うどんはありません。すみません！',
              'すみません、うどんはありません。魚か肉はどうですか？',
              'すみません、うどんはないんです。魚か肉なら、すぐできますよ。',
            )),
            pt: pt('Udon wa arimasen. Sumimasen!', 'Udon não tem, desculpe! (Peixe ou carne?)'),
          }],
        },
        {
          de: 'だいきさんは、何が好きですか？',
          pt: 'E você, do que gosta?',
          ok: true,
          info: true,
          reply: [{
            who: 'daiki',
            de: r(por(
              'わたしは肉が好きです！',
              'わたしは肉が好きです。でも、魚もおいしいですよ。',
              'わたしは肉が好きですね。でも、ここの魚もとてもおいしいですよ。',
            )),
            pt: pt('Watashi wa niku ga suki desu!', 'Eu gosto de carne! (Mas o peixe também é bom.)'),
          }],
        },
        {
          de: '魚にします。',
          pt: 'Vou de peixe.',
          ok: true,
          producoes: [
            '魚にします。',
            'さかなにします',
            '肉にします。',
            'にくにします',
            'だんごにします！',
            'じゃあ、肉にします。',
            'じゃあ、にくにします',
            '魚が好きです。魚にします。',
            // Com pedido junto: sem estas, o fuzzy empata com o erro `魚をします。` (を/に filtradas)
            // e o Daiki "corrige" a partícula que o jogador já usou certa (#403).
            '魚にします、おねがいします。',
            'さかなにします、おねがいします',
            '肉にします、おねがいします。',
            'にくにします、おねがいします',
          ],
          // Neutro: serve para peixe, carne ou dango.
          reply: [{
            who: 'daiki',
            de: r(por(
              'はい、わかりました！',
              'はい、わかりました！いいですね。',
              'はい、かしこまりました。いいですね。',
            )),
            pt: pt('Hai, wakarimashita!', 'Certo, entendi! Boa escolha.'),
          }],
          next: 'daiki_tennai',
        },
      ],
    },
    // (b) Comer aqui ou levar (店内で / 持ち帰りで) e quantos (ひとつ・ふたつ・みっつ).
    daiki_tennai: {
      curriculo: [
        'ja.can.pedir-em-lanchonete',
        'ja.gram.contar-no-pedido',
        'ja.gram.onegaishimasu-kudasai',
        'ja.gram.arimasu-ka',
      ],
      lines: [
        {
          who: 'daiki',
          de: r(por(
            '店内で？持ち帰りで？',
            '店内で食べますか？お持ち帰りですか？',
            '店内で食べていきますか？それとも、持ち帰りにしますか？',
          )),
          pt: pt('Tennai de? Mochikaeri de?', 'Vai comer aqui ou é para levar?'),
        },
        {
          who: 'daiki',
          de: r(por(
            'いくつですか？ひとつ？ふたつ？',
            'いくつにしますか？ひとつ、ふたつ、みっつ？',
            'いくつ作りましょうか？ひとつでも、ふたつでも、みっつでもいいですよ。',
          )),
          pt: pt('Ikutsu desu ka? Hitotsu? Futatsu?', 'Quantos? Um? Dois? (Três?)'),
        },
        {
          who: 'daiki',
          if: 'kenji:konbini',
          de: r(por(
            'けんじさんに、会いましたね！',
            'けんじさんの店にも行きましたね。',
            'けんじさんの店にも行ったんですね。でも、うちのごはんもおいしいですよ。',
          )),
          pt: pt('Kenji-san ni, aimashita ne!', 'Você foi à loja de conveniência do Kenji! (A comida daqui também é boa.)'),
        },
      ],
      choices: [
        {
          de: 'いち、店内で。',
          pt: 'Um (número "ichi"), para comer aqui.',
          ok: false,
          reply: [{
            who: 'daiki',
            de: r(por(
              '「ひとつ」ですね！店内で、ひとつ。',
              'あ、たべものは「ひとつ、ふたつ」です。「店内で、ひとつ」ですね。',
              'あ、たのむときは「いち」じゃなくて「ひとつ、ふたつ」と言いますよ。「店内で、ひとつ」ですね。',
            )),
            pt: pt('"Hitotsu" desu ne! Tennai de, hitotsu.', 'Ao pedir, conta-se "hitotsu, futatsu": "tennai de, hitotsu".'),
          }],
        },
        {
          de: 'いすは、ありますか？',
          pt: 'Tem cadeira?',
          ok: true,
          info: true,
          reply: [{
            who: 'daiki',
            de: r(por(
              'はい、あそこにあります。',
              'はい、いすはあそこにあります。',
              'はい、あそこにいすとテーブルがありますよ。',
            )),
            pt: pt('Hai, asoko ni arimasu.', 'Tem, sim, ali (cadeiras e mesa).'),
          }],
        },
        {
          de: '店内で、ひとつおねがいします。',
          pt: 'Para comer aqui, um, por favor.',
          ok: true,
          producoes: [
            // lugar × quantidade × pedido, em kanji e hiragana (matriz completa acima)
            ...PEDIR_TENNAI,
            // Só o lugar: responde à 1ª pergunta; o reply neutro não presume quantidade (#403).
            '店内で。',
            'てんないで',
            '持ち帰りで。',
            'もちかえりで',
            // Só a quantidade (simétrico ao lugar só; o reply neutro não presume o lugar).
            'ひとつ、おねがいします。',
            'ふたつ、おねがいします。',
            'みっつ、おねがいします',
            'ひとつください',
            'ふたつください',
            'みっつください',
          ],
          // Neutro: vale para comer aqui ou levar, e para qualquer quantidade.
          reply: [{
            who: 'daiki',
            de: r(por(
              'はい、わかりました！',
              'はい、わかりました。すぐ作ります！',
              'はい、かしこまりました。すぐに作りますね。',
            )),
            pt: pt('Hai, wakarimashita!', 'Certo! Já vou preparar.'),
          }],
          next: 'daiki_sara',
        },
      ],
    },
    // (c) Pedir comida e prato/chá a mais (〜をください / 〜、おねがいします / おさら、ください). Fecha sem `fim`.
    daiki_sara: {
      curriculo: [
        'ja.can.pedir-comida',
        'ja.gram.onegaishimasu-kudasai',
        'ja.gram.arimasu-ka',
      ],
      lines: [
        {
          who: 'daiki',
          de: r(por(
            'はい、おまたせしました！',
            'はい、おまたせしました。どうぞ！',
            'はい、おまたせしました。あついので、気をつけてくださいね。',
          )),
          pt: pt('Hai, omatase shimashita!', 'Aqui está, desculpe a demora!'),
        },
        {
          who: 'daiki',
          if: 'haruto:oi',
          de: r(por(
            'はるとさんも、ここが好きです。',
            'はるとさんも、よくここで食べますよ。',
            'はるとさんも、しごとのあとによくここで食べるんですよ。',
          )),
          pt: pt('Haruto-san mo, koko ga suki desu.', 'O Haruto-san também gosta daqui (come aqui depois do trabalho).'),
        },
        {
          who: 'daiki',
          de: r(por(
            'ほかに、何かいりますか？',
            'ほかに、何かいりますか？おちゃもありますよ。',
            'ほかに何かいりますか？おさらやおちゃも、言ってくださいね。',
          )),
          pt: pt('Hoka ni, nanika irimasu ka?', 'Precisa de mais alguma coisa? (Tem chá também.)'),
        },
      ],
      choices: [
        {
          de: 'おさらがください。',
          pt: 'Prato (partícula errada), por favor.',
          ok: false,
          reply: [{
            who: 'daiki',
            de: r(por(
              '「おさら、ください」ですね！',
              '「おさら、ください」か「おさらをください」ですね。',
              '「おさらをください」か、みじかく「おさら、ください」ですね。「が」は使いませんよ。',
            )),
            pt: pt('"Osara, kudasai" desu ne!', 'Diga "osara, kudasai" ou "osara o kudasai" (sem "ga").'),
          }],
        },
        {
          de: 'おちゃは、ありますか？',
          pt: 'Tem chá?',
          ok: true,
          info: true,
          reply: [{
            who: 'daiki',
            de: r(por(
              'はい、おちゃ、あります。',
              'はい、あついおちゃがありますよ。',
              'はい、たなかさんの店と同じ、あついおちゃがありますよ。',
            )),
            pt: pt('Hai, ocha, arimasu.', 'Tem chá quente, sim.'),
          }],
        },
        {
          de: 'おさら、ください。',
          pt: 'Um prato, por favor.',
          ok: true,
          producoes: [
            'おさら、ください。',
            'おさらをください',
            'おさら、おねがいします。',
            'おちゃをください。',
            'おちゃ、おねがいします',
            'おはし、ください。',
            'おさらとおちゃ、おねがいします。',
            // Variantes naturais que o fuzzy empataba com o erro `おさらがください。` ou não
            // reconhecia: o reply do erro falaria de prato para quem pediu chá/hashi (#403).
            'おさらください',
            'おはしをください',
            'おはしください',
            'おはし、おねがいします',
            'おちゃ、ください',
            'おちゃください',
            'おさらとおちゃをください',
            'おさらとおちゃ、ください',
          ],
          // Neutro: entrega o que foi pedido (prato, chá ou hashi) sem nomear.
          reply: [{
            who: 'daiki',
            de: r(por(
              'はい、どうぞ！ありがとうございました！',
              'はい、どうぞ。ありがとうございました！また来てね！',
              'はい、どうぞ。ありがとうございました。また来てくださいね。',
            )),
            pt: pt('Hai, dōzo! Arigatō gozaimashita!', 'Aqui está! Muito obrigado, volte sempre!'),
          }],
          set: ['daiki:l06'],
          reward: { xp: 15, friend: 'Daiki', stat: { cultura: 1 } },
          rewardOnce: 'daiki:l06:premio',
          effect: 'fechar',
        },
      ],
    },
  }
}

const daiki: NpcDef = {
  id: 'daiki', role: 'Dono da barraca de comida', summary: 'Serve peixe, carne e dango na barraca do largo sul; falante, prefere carne e conhece os fregueses, como o Haruto, que come ali depois do trabalho.',
  curriculo: ITENS_06,
  who: 'daiki',
  // Largo sul, entre a oficina do Haruto e a casa de chá da Tanaka.
  at: { x: 4, z: 10 },
  node: 'daiki_menu',
  done: 'daiki:l06',
  color: '#2f5a4a',
  apron: '#f0ece0',
  modelo: 'fig_estudante',
}

export const licao06: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-06',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [daiki],
  speakers: { daiki: 'Daiki (だいき)' },
}
