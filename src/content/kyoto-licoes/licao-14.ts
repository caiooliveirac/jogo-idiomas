// Lição 14: prática textual original; não representa horários ou itinerários reais.
import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

function dialogo(n: Level): Dialog {
  const l = (de: string, romaji: string, sentido: string, cond?: string): Line =>
    ({ who: 'naoko', de, pt: n === 'A1' ? `«${romaji}» ${sentido}` : sentido, ...(cond ? { if: cond } : {}) })
  return {
    kyoto_l14_banheiro: {
      curriculo: ['ja.can.perguntar-onde-fica-o-banheiro', 'ja.gram.ni-arimasu-ka-lugar'],
      lines: [
        l('こんにちは。', 'Konnichiwa.', 'Olá.'),
        l('駅の出口がわかりましたね。', 'Eki no deguchi ga wakarimashita ne.', 'Você já descobriu onde é a saída da estação, não é?', 'kyoto:l13-praticada'),
        l('トイレは駅の中にあります。', 'Toire wa eki no naka ni arimasu.', 'O banheiro fica dentro da estação.'),
        l('ATMは駅の横にあります。', 'Ētīemu wa eki no yoko ni arimasu.', 'O caixa eletrônico fica ao lado da estação.'),
        l('ATMはあそこです。', 'Ētīemu wa asoko desu.', 'O caixa eletrônico está ali.'),
        ...(n !== 'A1' ? [l('駅の中なら、雨の日もいいですね。', 'Eki no naka nara, ame no hi mo ii desu ne.', 'Dentro da estação é bom até em dia de chuva.')] : []),
      ],
      choices: [
        { de: 'トイレはどこにいますか？', pt: 'Onde está o banheiro? (verbo para seres vivos).', ok: false, reply: [l('トイレはどこですか、ですね。', 'Toire wa doko desu ka, desu ne.', 'A forma é “Onde fica o banheiro?”, certo?')] },
        { de: 'トイレは駅の中にありますか？ ATMはありますか？', pt: 'O banheiro fica dentro da estação? Há caixa eletrônico?', ok: true, producoes: ['トイレはどこですか？ ATMは駅の横にありますか？'], reply: [l('はい、ありますよ。', 'Hai, arimasu yo.', 'Sim, tem.')], next: 'kyoto_l14_telefone' },
      ],
    },
    kyoto_l14_telefone: {
      semGlosa: true,
      curriculo: ['ja.can.dizer-onde-esta-ao-telefone', 'ja.gram.no-mae-ni-imasu'],
      lines: [
        l('もしもし。', 'Moshi moshi.', 'Alô.'),
        l('もしもし、いまどこですか？', 'Moshi moshi, ima doko desu ka?', 'Alô, onde está agora? (ensaio de telefonema)'),
        l('お寺の前ですか？', 'Otera no mae desu ka?', 'Na frente do templo?'),
        l('後ろですか？ 横ですか？', 'Ushiro desu ka? Yoko desu ka?', 'Atrás? Ao lado?'),
        ...(n !== 'A1' ? [l('そこならすぐ会えますね。', 'Soko nara sugu aemasu ne.', 'Se for ali, podemos nos encontrar logo.')] : []),
      ],
      choices: [
        { de: 'いま、お寺の前にあります。', pt: 'Estou na frente do templo (verbo para coisas).', ok: false, reply: [l('人は「います」ですよ。', 'Hito wa “imasu” desu yo.', 'Para pessoas, use imasu.'), l('お寺の前にいます、ですね。', 'Otera no mae ni imasu, desu ne.', 'A forma é “estou na frente do templo”.')] },
        { de: 'いま、お寺の前にいます。', pt: 'Estou agora na frente do templo.', ok: true, producoes: ['もしもし、いま、お寺の前にいます。'], reply: [l('わかりました。ありがとう。', 'Wakarimashita. Arigatō.', 'Entendi, obrigado.')], next: 'kyoto_l14_cidade' },
      ],
    },
    kyoto_l14_cidade: {
      curriculo: ['ja.can.comentar-a-cidade', 'ja.gram.adjetivo-mais-substantivo', 'ja.esc.kanji-a1-l14'],
      lines: [
        l('大きいビルですね。', 'Ōkii biru desu ne.', 'Que prédio grande, não é?'),
        l('小さいお寺ですね。', 'Chiisai otera desu ne.', 'Que templo pequeno, não é?'),
        l('高いビルと低いビル。', 'Takai biru to hikui biru.', 'Prédio alto e prédio baixo.'),
        l('前、後ろ、横を見てください。', 'Mae, ushiro, yoko o mite kudasai.', 'Olhe à frente, atrás e ao lado.'),
        l('にぎやかな町ですね。', 'Nigiyaka na machi desu ne.', 'Que cidade animada, não é?'),
        l('にぎやかですね。', 'Nigiyaka desu ne.', 'É animada, não é?'),
        ...(n !== 'A1' ? [l('小さい店も見てくださいね。', 'Chiisai mise mo mite kudasai ne.', 'Veja também as lojinhas.')] : []),
      ],
      choices: [
        { de: 'にぎやかい町ですね。', pt: 'Que cidade animada (adjetivo na flexão incorreta).', ok: false, reply: [l('にぎやかな町、ですね。', 'Nigiyaka na machi, desu ne.', 'A forma é “cidade animada”, certo?')] },
        { de: '大きいビルですね。にぎやかな町ですね。', pt: 'Que prédio grande. Que cidade animada!', ok: true, producoes: ['にぎやかな町ですね。大きいビルですね。', '小さいお寺ですね。にぎやかですね。'], next: 'kyoto_l14_loja' },
      ],
    },
    kyoto_l14_loja: {
      curriculo: ['ja.can.ler-horario-de-funcionamento'],
      lines: [
        l('おちゃはどうですか？', 'Ocha wa dō desu ka?', 'Que tal um chá?'),
        l('「準備中」はまだです。', 'Junbichū wa mada desu.', '“Em preparação”: ainda não abriu.'),
        l('準備中は待ちます。', 'Junbichū wa machimasu.', 'Se estiver em preparação, esperamos.'),
        l('「定休日」は休みです。', 'Teikyūbi wa yasumi desu.', '“Folga regular”: está fechado.'),
        l('「営業中」は今、入れます。', 'Eigyōchū wa ima, hairemasu.', '“Aberto”: pode entrar agora.'),
        l('あそこは営業中です。', 'Asoko wa eigyōchū desu.', 'Ali está aberto.'),
        ...(n !== 'A1' ? [l('おちゃの店は、また明日でもいいですよ。', 'Ocha no mise wa, mata ashita demo ii desu yo.', 'Também pode voltar à loja de chá amanhã.')] : []),
        ...(n === 'B1' ? [l('店が開くまで、町を見て歩きましょう。', 'Mise ga aku made, machi o mite arukimashō.', 'Até a loja abrir, vamos passear pela cidade.')] : []),
      ],
      choices: [
        { de: '定休日の店に入ります。', pt: 'Entro na loja em folga regular.', ok: false, reply: [l('定休日は休みです。', 'Teikyūbi wa yasumi desu.', 'Na folga está fechado.'), l('営業中に行きます。', 'Eigyōchū ni ikimasu.', 'Vá quando estiver aberto.')] },
        { de: '準備中は待ちます。営業中の店に行きます。', pt: 'Espero se estiver em preparação. Vou à loja aberta.', ok: true, producoes: ['準備中は待ちます。営業中の店でおちゃをおねがいします。'], reply: [l('はい、おちゃの店はあそこです。', 'Hai, ocha no mise wa asoko desu.', 'Sim, a loja de chá está ali.')], effect: 'fechar' },
      ],
    },
  }
}

export const licao14: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-14',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{
    id: 'naoko', who: 'naoko', at: { x: 18, z: -4 }, node: 'kyoto_l14_banheiro',
    color: '#586e75', modelo: 'fig_senhora',
    curriculo: ['ja.can.perguntar-onde-fica-o-banheiro', 'ja.gram.ni-arimasu-ka-lugar', 'ja.can.dizer-onde-esta-ao-telefone', 'ja.gram.no-mae-ni-imasu', 'ja.can.comentar-a-cidade', 'ja.gram.adjetivo-mais-substantivo', 'ja.esc.kanji-a1-l14', 'ja.can.ler-horario-de-funcionamento'],
  }],
  speakers: { naoko: 'Naoko · vizinha' },
  lexicon: [
    { de: 'もしもし', pt: 'alô (moshi moshi)', re: 'もしもし' },
    { de: 'ATM', pt: 'caixa eletrônico (ētīemu)', re: 'ATM' },
    { de: 'にぎやか', pt: 'animado (nigiyaka)', re: 'にぎやか' },
    { de: '営業中', pt: 'aberto (eigyōchū)', re: '営業中' },
    { de: '準備中', pt: 'em preparação (junbichū)', re: '準備中' },
    { de: '定休日', pt: 'folga regular (teikyūbi)', re: '定休日' },
  ],
}
