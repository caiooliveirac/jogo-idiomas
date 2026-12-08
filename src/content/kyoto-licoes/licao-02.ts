// Sakura, na rua do templo: não entendi, que línguas fala, como se diz e a placa em katakana.
// Corpo reusado de `base_young` (o motor liga altura e gestos pelo modelo; não entra no elenco).
import type { Dialog, Level, NpcDef } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

type T = Record<Level, string>
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
  return {
    sakura_oi: {
      curriculo: ['ja.can.pedir-para-repetir'],
      lines: [
        { who: 'sakura', de: r(por('こんにちは。さくらです。', 'こんにちは。わたしは、さくらです。', 'こんにちは。さくらです。どうぞ。')), pt: pt('Konnichiwa. Sakura desu.', r(por('Olá. Eu sou a Sakura.', 'Olá. Eu sou a Sakura.', 'Olá. Eu sou a Sakura. Pode vir.'))) },
        { who: 'sakura', de: r(por('お寺のまえ、コーヒーです。', 'お寺のまえ、コーヒーです。どうぞ。', 'お寺のまえです。コーヒーも、どうぞ。')), pt: pt('Otera no mae, kōhī desu.', r(por('Na frente do templo, é café.', 'Na frente do templo, é café. Pode vir.', 'É em frente ao templo. Café também. Pode vir.'))) },
      ],
      choices: [
        { de: 'コーヒー、ください。', pt: 'Um café, por favor.', ok: false, reply: [{ who: 'sakura', de: r(por('すみません。もういちど、おねがいします。', 'すみません、わかりません。もういちど、おねがいします。', 'ゆっくり、おねがいします。もういちど、おねがいします。')), pt: pt('Sumimasen. Mō ichido, onegai shimasu.', r(por('Desculpe. Mais uma vez, por favor.', 'Desculpe, não entendi. Mais uma vez, por favor.', 'Devagar, por favor. Mais uma vez, por favor.'))) }] },
        { de: 'もういちど、おねがいします。', pt: 'Mais uma vez, por favor.', ok: true, producoes: ['ゆっくり、おねがいします', 'すみません、わかりません', 'もういちど、おねがいします'], next: 'sakura_lingua' },
      ],
    },
    sakura_lingua: {
      curriculo: ['ja.can.dizer-que-linguas-fala'],
      lines: [
        { who: 'sakura', de: r(por('はい。日本語、できますか。', 'もういちど。日本語、できますか。', 'もういちど、ゆっくりです。日本語、できますか。')), pt: pt('Hai. Nihongo, dekimasu ka.', r(por('Sim. Você fala japonês?', 'De novo. Você fala japonês?', 'Mais uma vez, devagar. Você fala japonês?'))) },
        { who: 'sakura', de: r(por('ドイツ語は？英語は？', 'ドイツ語、できますか。英語は？', 'ドイツ語も、英語も、できますか。')), pt: pt('Doitsugo wa? Eigo wa?', r(por('E alemão? E inglês?', 'Você fala alemão? E inglês?', 'Alemão e inglês, você fala?'))) },
      ],
      choices: [
        { de: 'はい、ドイツ語です。', pt: 'Sim, é alemão.', ok: false, reply: [{ who: 'sakura', de: r(por('わたしは、すこしできます。', 'すこしできます。日本語、できますか。', '英語は、すこしできますか。')), pt: pt('Watashi wa, sukoshi dekimasu.', r(por('Eu consigo um pouco.', 'Consigo um pouco. Você fala japonês?', 'E inglês, você consegue um pouco?'))) }] },
        { de: 'すこしできます。', pt: 'Consigo um pouco.', ok: true, producoes: ['ポルトガル語', 'ポルトガル語も、すこしできます', 'すこしできます'], next: 'sakura_kana' },
      ],
    },
    sakura_kana: {
      curriculo: ['ja.can.perguntar-como-se-diz', 'ja.esc.katakana'],
      lines: [
        { who: 'sakura', de: r(por('ここ、みて。', 'ここを、みてください。', 'お寺のまえです。みてください。')), pt: pt('Koko, mite.', r(por('Olhe aqui.', 'Olhe aqui, por favor.', 'É em frente ao templo. Olhe, por favor.'))) },
        { who: 'sakura', de: r(por('おちゃは、あそこです。', 'おちゃも、だんごも、あそこです。', 'おちゃとだんごは、あそこです。')), pt: pt('Ocha wa, asoko desu.', r(por('O chá é ali.', 'Chá e dango também são ali.', 'Chá e dango são ali.'))) },
        { who: 'sakura', de: r(por('だんごも、あそこ。', 'だんごも、あそこです。', 'だんごも、どうぞ。')), pt: pt('Dango mo, asoko.', r(por('Dango também, ali.', 'Dango também é ali.', 'Dango também. Sirva-se.'))) },
      ],
      choices: [
        { de: 'おちゃをください。', pt: 'Um chá, por favor.', ok: false, reply: [{ who: 'sakura', de: r(por('コーヒーです。おちゃは、あそこ。', 'コーヒーです。おちゃは、あそこです。', 'コーヒーです。おちゃとだんごは、あそこです。')), pt: pt('Kōhī desu. Ocha wa, asoko.', r(por('É café. O chá é ali.', 'É café. O chá é ali.', 'É café. Chá e dango são ali.'))) }] },
        { de: 'アイウエオ。カキクケコ。', pt: 'Ler a placa: a, i, u, e, o.', ok: true, info: true, producoes: ['アイウエオ', 'カキクケコ'], reply: [{ who: 'sakura', de: r(por('はい。コーヒーです。', 'はい、コーヒーです。', 'どうぞ。コーヒーです。')), pt: pt('Hai. Kōhī desu.', r(por('Sim. É café.', 'Sim, é café.', 'Pode vir. É café.'))) }] },
        { de: '日本語で何と言いますか。', pt: 'Como se diz em japonês?', ok: true, producoes: ['日本語で何と言いますか', 'コーヒーは、日本語で何と言いますか', 'ブラジルは、日本語で何と言いますか'], reply: [{ who: 'sakura', de: r(por('コーヒーです。', 'はい、コーヒーです。', 'コーヒーです。どうぞ。')), pt: pt('Kōhī desu.', r(por('É café.', 'Sim, é café.', 'É café. Pode vir.'))) }], reward: { xp: 8, friend: 'Sakura' }, effect: 'fechar' },
      ],
    },
  }
}

const sakura: NpcDef = {
  id: 'sakura', role: 'Moradora da rua do templo', summary: 'Paciente com quem está começando: repete devagar, pergunta que línguas você fala e mostra a placa de café (コーヒー) em frente ao templo.',
  curriculo: ['ja.can.pedir-para-repetir', 'ja.can.dizer-que-linguas-fala', 'ja.can.perguntar-como-se-diz', 'ja.esc.katakana'],
  who: 'sakura',
  at: { x: -10, z: -2 },
  node: 'sakura_oi',
  done: 'sakura:l02',
  color: '#c45b78',
  modelo: 'base_young',
}

export const licao02: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-02',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [sakura],
  speakers: { sakura: 'Sakura' },
}
