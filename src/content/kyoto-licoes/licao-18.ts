import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

const curriculo = [
  'ja.can.falar-de-planos', 'ja.can.dizer-o-que-quer-fazer-no-japao',
  'ja.can.escrever-post-de-passeio', 'ja.can.contar-viagem',
  'ja.gram.tai-desu', 'ja.gram.dokoka', 'ja.gram.ato-conector',
  'ja.gram.e-ikimasu', 'ja.gram.sorekara', 'ja.gram.soreni-demo', 'ja.esc.kanji-a1-l18',
]

function dialogo(level: Level): Dialog {
  const l = (de: string, ro: string, pt: string, cond?: string): Line =>
    ({ who: 'yuki', de, pt: level === 'A1' ? `«${ro}» ${pt}` : pt, ...(cond ? { if: cond } : {}) })
  return {
    yuki_oi: {
      curriculo: [curriculo[0], curriculo[1], curriculo[4], curriculo[5]],
      lines: [
        l('こんにちは、ゆきです。', 'Konnichiwa, Yuki desu.', 'Olá, sou Yuki.'),
        l('お寺の話、ありがとう！', 'Otera no hanashi, arigatō!', 'Obrigada pela mensagem sobre o templo!', 'sato:mensagem'),
        l('お寺は好きですか。', 'Otera wa suki desu ka.', 'Você gosta de templos?', '!sato:mensagem'),
        l('めいさんに会いましたね。', 'Mei-san ni aimashita ne.', 'Você encontrou a Mei, né?', 'mei:oi'),
        l('めいさんはあそこです。', 'Mei-san wa asoko desu.', 'A Mei está ali.', '!mei:oi'),
        l('日本で何がしたいですか。', 'Nihon de nani ga shitai desu ka.', 'O que quer fazer no Japão?'),
      ],
      choices: [
        { de: 'どこかへ旅行したいです。', pt: 'Quero viajar para algum lugar.', ok: true, producoes: ['どこかへ行きたいです。お寺に行きたいです。'], next: 'yuki_pergunta' },
        { de: '昨日行きました。', pt: 'Fui ontem.', ok: false, reply: [l('今度はどこへ行きたいですか。', 'Kondo wa doko e ikitai desu ka.', 'Aonde quer ir da próxima vez?')] },
      ],
    },
    yuki_pergunta: {
      curriculo: [curriculo[1], curriculo[4]],
      lines: [l('わたしにも聞いてください。', 'Watashi ni mo kiite kudasai.', 'Pergunte a mim também.'), l('日本の話です。お寺もいいですね。', 'Nihon no hanashi desu. Otera mo ii desu ne.', 'Estamos falando do Japão. Templos também são bons.')],
      choices: [{ de: '日本で何がしたいですか。', pt: 'O que você quer fazer no Japão?', ok: true, producoes: ['日本で何がしたいですか。', '日本で何をしたいですか。'], next: 'yuki_ryoko' }],
    },
    yuki_ryoko: {
      curriculo: [curriculo[3], curriculo[8], curriculo[9], curriculo[10]],
      lines: [
        l('初めて温泉に行きました。', 'Hajimete onsen ni ikimashita.', 'Fui a uma fonte termal pela primeira vez.'),
        l(level === 'B1' ? 'それから、おちゃを飲みました。' : 'あと、おちゃを飲みました。', 'Ato, ocha o nomimashita.', 'Depois tomei chá.'),
        l('でも、時間がありませんでした。', 'Demo, jikan ga arimasen deshita.', 'Mas não tinha tempo.'),
        l('何をしましたか。', 'Nani o shimashita ka.', 'O que fiz?'),
      ],
      choices: [
        { de: 'はじめて温泉に行きました。', pt: 'Foi a uma fonte termal pela primeira vez.', ok: true, producoes: ['それから、おちゃを飲みました。', 'はじめて温泉に行きました。でも、時間がありませんでした。'], next: 'yuki_plano' },
        { de: '映画を見ました。', pt: 'Viu um filme.', ok: false, reply: [l('温泉に行きました。', 'Onsen ni ikimashita.', 'Fui à fonte termal.')] },
      ],
    },
    yuki_plano: {
      curriculo: [curriculo[0], curriculo[4], curriculo[6], curriculo[7], curriculo[9], curriculo[10]],
      lines: [
        l('今度の休みの予定は？', 'Kondo no yasumi no yotei wa?', 'Qual o plano para a próxima folga?'),
        l(level === 'B1' ? '来週、温泉へ行きます。' : '温泉へ行きます。', 'Onsen e ikimasu.', level === 'B1' ? 'Na semana que vem vou à fonte termal.' : 'Vou à fonte termal.'),
        l('あと、おちゃを飲みたいです。', 'Ato, ocha o nomitai desu.', 'E quero tomar chá.'),
        l('それに、友だちに会います。', 'Soreni, tomodachi ni aimasu.', 'Além disso, vou encontrar amigos.'),
        l('一緒に行きますか。', 'Issho ni ikimasu ka.', 'Vamos juntos?'),
      ],
      choices: [
        { de: '温泉へ行きます。あと、だんごを食べたいです。', pt: 'Vou à fonte termal. E quero comer dango.', ok: true, producoes: ['来週、温泉へ行きます。', '温泉へ行きます。あと、友だちに会います。', '温泉に入ります。それに、おちゃを飲みたいです。', '来週、旅行します。温泉へ行きます。'], next: 'yuki_post' },
      ],
    },
    yuki_post: {
      curriculo: [curriculo[2], curriculo[8], curriculo[3]],
      lines: [l('休みの日は何をしましたか。', 'Yasumi no hi wa nani o shimashita ka.', 'O que fez na folga?'), l('休みの話を書いてください。', 'Yasumi no hanashi o kaite kudasai.', 'Escreva um post sobre a folga.'), l('写真はお寺です。', 'Shashin wa otera desu.', 'A foto é do templo.')],
      choices: [{ de: 'お寺に行きました。それから、おちゃを飲みました。', pt: 'Publicar: fui ao templo. Depois tomei chá.', ok: true, producoes: ['お寺に行きました。それから、おちゃを飲みました。', 'お寺に行きました。それから、だんごを食べました。楽しかったです。'], reply: [l('ありがとう。また明日！', 'Arigatō. Mata ashita!', 'Obrigada. Até amanhã!')], effect: 'fechar' }],
    },
    yuki_volta: {
      curriculo: [curriculo[0], curriculo[4]],
      lines: [l('こんにちは！今度の予定は？', 'Konnichiwa! Kondo no yotei wa?', 'Olá! Qual é o próximo plano?')],
      choices: [
        { de: '日本語で話したいです。', pt: 'Quero tentar em japonês, sem tradução.', ok: true, producoes: ['日本語で話したいです。'], next: 'yuki_semglosa' },
        { de: 'また今度。', pt: 'Outra vez.', ok: true, producoes: ['ありがとう、また今度。'], effect: 'fechar' },
      ],
    },
    yuki_semglosa: {
      curriculo: [curriculo[4], curriculo[7]],
      semGlosa: true,
      lines: [l('休みはどこへ？', 'Yasumi wa doko e?', 'Aonde vai na folga?')],
      choices: [{ de: 'お寺へ…。', pt: 'Vou ao templo.', ok: true, producoes: ['お寺へ行きます。', 'お寺へ行きたいです。'], effect: 'fechar' }],
    },
  }
}

export const licao18: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-18',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{ id: 'yuki', who: 'yuki', at: { x: -6, z: -3.5 }, node: 'yuki_oi', done: 'yuki:c1', color: '#526e77', modelo: 'base_young', curriculo,
    capitulos: [{ node: 'yuki_volta', if: 'yuki:c1', done: 'yuki:c2', outroDia: true }] }],
  speakers: { yuki: 'Yuki' },
}
