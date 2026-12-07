import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

const curriculo = [
  'ja.can.dizer-o-que-fez', 'ja.can.contar-impressoes', 'ja.can.ler-post-de-passeio',
  'ja.can.ler-tabela-de-precos', 'ja.can.mandar-mensagem-depois-do-passeio',
  'ja.gram.mashita', 'ja.gram.nanimo-dokonimo', 'ja.gram.adjetivo-passado',
  'ja.gram.deshita', 'ja.gram.passado-negativo', 'ja.esc.kanji-a1-l17',
]

function dialogo(level: Level): Dialog {
  const l = (de: string, ro: string, pt: string, cond?: string): Line =>
    ({ who: 'sato', de, pt: level === 'A1' ? `«${ro}» ${pt}` : pt, ...(cond ? { if: cond } : {}) })
  return {
    sato_oi: {
      curriculo: [curriculo[0], curriculo[5], curriculo[6]],
      lines: [
        l('こんにちは。さとうです。', 'Konnichiwa. Satō desu.', 'Olá, sou Sato.'),
        l('こうぼうへ行きましたね。', 'Kōbō e ikimashita ne.', 'Você foi à oficina, né?', 'haruto:kyoto'),
        l('お寺はあそこです。', 'Otera wa asoko desu.', 'O templo fica ali.', '!haruto:kyoto'),
        l(level === 'A1' ? '休みの日は何をしましたか。' : '週末は何をしましたか。', 'Yasumi no hi wa nani o shimashita ka.', 'O que fez na folga?'),
      ],
      choices: [
        { de: 'お寺に行きました。', pt: 'Fui ao templo.', ok: true, producoes: ['こうぼうに行きました。', 'お寺に行きました。', '映画を見ました。', '日本語を勉強しました。'], next: 'sato_post' },
        { de: 'どこにも行きませんでした。', pt: 'Não fui a lugar nenhum.', ok: true, producoes: ['何もしませんでした。', 'どこにも行きませんでした。'], next: 'sato_post' },
        { de: '明日行きます。', pt: 'Vou amanhã.', ok: false, reply: [l('昨日の話です。', 'Kinō no hanashi desu.', 'Estamos falando de ontem.'), l('お寺に行きましたか。', 'Otera ni ikimashita ka.', 'Foi ao templo?')] },
      ],
    },
    sato_post: {
      curriculo: [curriculo[1], curriculo[2], curriculo[7], curriculo[8], curriculo[9]],
      lines: [
        l('この写真を見てください。', 'Kono shashin o mite kudasai.', 'Veja esta foto.'),
        l('お寺とおちゃの写真です。', 'Otera to ocha no shashin desu.', 'É uma foto do templo e do chá.'),
        l('「昨日は休みでした。', 'Kinō wa yasumi deshita.', '“Ontem era dia de folga.'),
        l('お寺に行きました。', 'Otera ni ikimashita.', 'Fui ao templo.'),
        l(level === 'A1' ? '楽しかったです。' : '静かでした。でも、楽しかったです。', 'Tanoshikatta desu.', level === 'A1' ? 'Foi divertido.' : 'Estava tranquilo, mas foi divertido.'),
        l('雨じゃなかったです。', 'Ame ja nakatta desu.', 'Não era um dia de chuva.'),
        l('おちゃは高くなかったです。', 'Ocha wa takaku nakatta desu.', 'O chá não era caro.'),
        l('おちゃはおいしかったです。」', 'Ocha wa oishikatta desu.', 'O chá estava delicioso.”'),
        l('おちゃはどうでしたか。', 'Ocha wa dō deshita ka.', 'Como estava o chá?'),
      ],
      choices: [
        { de: 'おいしかったです。', pt: 'Estava delicioso.', ok: true, producoes: ['おちゃはおいしかったです。', 'おちゃはとてもおいしかったです。'], next: 'sato_ame' },
        { de: 'おいしくなかったです。', pt: 'Não estava gostoso.', ok: false, reply: [l('「おいしかったです」とあります。', 'Oishikatta desu to arimasu.', 'Está escrito “estava delicioso”.')] },
      ],
    },
    sato_ame: {
      curriculo: [curriculo[9], curriculo[8]],
      lines: [l('お寺の写真です。', 'Otera no shashin desu.', 'É uma foto do templo.'), l('昨日は雨でしたか。', 'Kinō wa ame deshita ka.', 'Ontem choveu?')],
      choices: [
        { de: '雨じゃなかったです。', pt: 'Não foi um dia de chuva.', ok: true, producoes: ['昨日は雨じゃなかったです。', '雨じゃありませんでした。', '雨じゃなかったです。おちゃは高くなかったです。'], next: 'sato_preco' },
        { de: '雨でした。', pt: 'Foi um dia de chuva.', ok: false, reply: [l('雨じゃなかったです。', 'Ame ja nakatta desu.', 'Não foi um dia de chuva.')] },
      ],
    },
    sato_preco: {
      curriculo: [curriculo[3]],
      lines: [
        l('お寺に入りますか。', 'Otera ni hairimasu ka.', 'Quer entrar no templo?'),
        l('ここを見てください。', 'Koko o mite kudasai.', 'Leia a tabela aqui.'),
        l(level === 'A1' ? '大人：百円。' : '料金：大人、百円。', 'Otona: hyaku en.', 'Tarifa de adulto: 100 ienes.'),
        l('子ども：無料。', 'Kodomo: muryō.', 'Criança: grátis.'),
        l('大人ですか。', 'Otona desu ka.', 'É adulto?'),
      ],
      choices: [
        { de: '大人は百円ですね。', pt: 'Adulto paga 100 ienes, certo?', ok: true, producoes: ['大人の料金は百円です。', '子どもは無料ですが、大人は百円です。'], next: 'sato_mensagem', reply: [l('はい、どうぞ。', 'Hai, dōzo.', 'Isso mesmo, pode entrar.')] },
        { de: '無料ですね。', pt: 'É grátis, certo?', ok: false, reply: [l('子どもは無料です。', 'Kodomo wa muryō desu.', 'Crianças não pagam.'), l('大人は百円です。', 'Otona wa hyaku en desu.', 'Adulto paga 100 ienes.')] },
      ],
    },
    sato_mensagem: {
      curriculo: [curriculo[4], curriculo[1], curriculo[5], curriculo[10]],
      lines: [
        l('ゆきさんに書きますか。', 'Yuki-san ni kakimasu ka.', 'Vamos escrever para Yuki?'),
        l('お寺の話を書いてください。', 'Otera no hanashi o kaite kudasai.', 'Escreva sobre o passeio ao templo.'),
        l('日本語で書きます。', 'Nihongo de kakimasu.', 'Vamos escrever em japonês.'),
      ],
      choices: [
        { de: 'お寺に行きました。楽しかったです。', pt: 'Enviar: fui ao templo. Foi divertido.', ok: true, producoes: ['お寺に行きました。楽しかったです。', 'おちゃを飲みました。おいしかったです。', '休みでした。お寺はよかったです。', 'お寺に行きました。明日も日本語を勉強します。'], set: ['sato:mensagem'], reply: [l('ありがとう。また明日！', 'Arigatō. Mata ashita!', 'Obrigado. Até amanhã!')], effect: 'fechar' },
      ],
    },
    sato_volta: {
      curriculo: ['ja.can.cumprimentar'],
      lines: [l('こんにちは。またお寺へ！', 'Konnichiwa. Mata otera e!', 'Olá! De volta ao templo!'), l('昨日の話をしますか。', 'Kinō no hanashi o shimasu ka.', 'Quer tentar contar sobre ontem?')],
      choices: [
        { de: 'はい、お願いします。', pt: 'Sim, quero tentar sem tradução.', ok: true, producoes: ['はい、おねがいします。'], next: 'sato_semglosa' },
        { de: 'また今度。', pt: 'Outra vez.', ok: true, producoes: ['ありがとう、また今度。'], effect: 'fechar' },
      ],
    },
    sato_semglosa: {
      curriculo: [curriculo[0], curriculo[5]],
      semGlosa: true,
      lines: [l('昨日はどこへ？', 'Kinō wa doko e?', 'Onde foi ontem?')],
      choices: [{ de: 'お寺に…。', pt: 'Fui ao templo.', ok: true, producoes: ['お寺に行きました。'], effect: 'fechar' }],
    },
  }
}

export const licao17: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-17',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{ id: 'sato', who: 'sato', at: { x: 6, z: -3.5 }, node: 'sato_oi', done: 'sato:c1', color: '#665d49', modelo: 'base_old', curriculo,
    capitulos: [{ node: 'sato_volta', if: 'sato:c1', done: 'sato:c2', outroDia: true }] }],
  speakers: { sato: 'Sato-san' },
}
