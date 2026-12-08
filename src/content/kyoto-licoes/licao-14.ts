// Lição 14: prática textual original; não representa horários ou itinerários reais.
// Revisão #274: a resposta da Naoko depende do que o jogador pergunta ou lê (banheiro, placa da loja); toda forma
// certa reformulada também está em `producoes`, com variante em kana.
import type { Dialog, Level, Line } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

function dialogo(n: Level): Dialog {
  const l = (de: string, romaji: string, sentido: string, cond?: string): Line =>
    ({ who: 'naoko', de, pt: n === 'A1' ? `«${romaji}» ${sentido}` : sentido, ...(cond ? { if: cond } : {}) })
  /** Mesma fala em três registros: A1 curto (é o que o romaji transcreve), A2 e B1 mais naturais. */
  const v = (a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
  return {
    kyoto_l14_banheiro: {
      curriculo: ['ja.can.perguntar-onde-fica-o-banheiro', 'ja.gram.ni-arimasu-ka-lugar', 'ja.lex.ATM'],
      lines: [
        l('こんにちは。', 'Konnichiwa.', 'Olá.'),
        l('駅の出口がわかりましたね。', 'Eki no deguchi ga wakarimashita ne.', 'Você já descobriu onde é a saída da estação, não é?', 'kyoto:l13-praticada'),
        l(v('どうしましたか？', 'どうしましたか？何か探していますか？', 'どうしたんですか？何か探していますか？'), 'Dō shimashita ka?', 'O que foi?'),
      ],
      choices: [
        { de: 'トイレはどこにいますか？', pt: 'Onde está o banheiro? (verbo para seres vivos)', ok: false, reply: [l('トイレは「あります」ですよ。', 'Toire wa “arimasu” desu yo.', 'Para coisas e lugares, use arimasu.'), l('「トイレは駅の中にありますか？」', '“Toire wa eki no naka ni arimasu ka?”', 'A forma é “O banheiro fica dentro da estação?”.')] },
        { de: 'トイレは駅の中にありますか？', pt: 'O banheiro fica dentro da estação?', ok: true,
          producoes: ['すみません、トイレは駅の中にありますか？', 'トイレは駅の中にありますか？', '駅の中にトイレはありますか？', 'トイレはえきのなかにありますか？', 'トイレはどこですか？', 'トイレはどこにありますか？', 'すみません、トイレはどこですか？', 'ATMはありますか？', '駅の中にATMはありますか？'],
          reply: [
            l(v('はい、トイレは駅の中にあります。', 'はい、トイレは駅の中にありますよ。', 'ええ、トイレは駅の中、改札の横にありますよ。'), 'Hai, toire wa eki no naka ni arimasu.', 'Sim, o banheiro fica dentro da estação.'),
            l(v('ATMは駅の横にあります。', 'ATMは駅の横にあります。', 'ATMなら、駅の横にもありますよ。'), 'Ētīemu wa eki no yoko ni arimasu.', 'O caixa eletrônico fica ao lado da estação.'),
          ], next: 'kyoto_l14_telefone' },
      ],
    },
    kyoto_l14_telefone: {
      semGlosa: true,
      curriculo: ['ja.can.dizer-onde-esta-ao-telefone', 'ja.gram.no-mae-ni-imasu', 'ja.lex.もしもし'],
      lines: [
        l(v('電話の練習です。', '電話の練習をしましょう。', '電話で会う場所を言う練習をしましょう。'), 'Denwa no renshū desu.', 'Ensaio de telefonema.'),
        l('もしもし、いまどこですか？', 'Moshi moshi, ima doko desu ka?', 'Alô, onde você está agora?'),
        l('お寺の前ですか？', 'Otera no mae desu ka?', 'Na frente do templo?'),
        l('後ろですか？ 横ですか？', 'Ushiro desu ka? Yoko desu ka?', 'Atrás? Ao lado?'),
      ],
      choices: [
        { de: 'いま、お寺の前にあります。', pt: 'Estou na frente do templo (verbo para coisas).', ok: false, reply: [l('人は「います」ですよ。', 'Hito wa “imasu” desu yo.', 'Para pessoas, use imasu.'), l('お寺の前にいます、ですね。', 'Otera no mae ni imasu, desu ne.', 'A forma é “estou na frente do templo”.')] },
        { de: 'いま、お寺の前にいます。', pt: 'Estou agora na frente do templo.', ok: true,
          producoes: ['もしもし、いま、お寺の前にいます。', 'いま、お寺の前にいます。', 'お寺の前にいます。', 'いま、おてらのまえにいます。', 'おてらのまえにいます。'],
          reply: [l(v('わかりました。すぐ行きます。', 'わかりました。すぐ行きますね。', 'わかりました。じゃあ、お寺の前で会いましょう。'), 'Wakarimashita. Sugu ikimasu.', 'Entendi. Já vou.')], next: 'kyoto_l14_cidade' },
      ],
    },
    kyoto_l14_cidade: {
      curriculo: ['ja.can.comentar-a-cidade', 'ja.gram.adjetivo-mais-substantivo', 'ja.esc.kanji-a1-l14', 'ja.lex.にぎやか'],
      lines: [
        l(v('大きいビルですね。', '大きいビルですね。', 'あれは大きいビルですね。'), 'Ōkii biru desu ne.', 'Que prédio grande, não é?'),
        l('小さいお寺ですね。', 'Chiisai otera desu ne.', 'Que templo pequeno, não é?'),
        l('高いビルと低いビル。', 'Takai biru to hikui biru.', 'Prédio alto e prédio baixo.'),
        l('前、後ろ、横を見てください。', 'Mae, ushiro, yoko o mite kudasai.', 'Olhe à frente, atrás e ao lado.'),
        l('にぎやかな町ですね。', 'Nigiyaka na machi desu ne.', 'Que cidade animada, não é?'),
        l(v('京都はどうですか？', '京都の町はどうですか？', '京都の町、どう思いますか？'), 'Kyōto wa dō desu ka?', 'O que acha de Kyoto?'),
      ],
      choices: [
        { de: 'にぎやかい町ですね。', pt: 'Que cidade animada (adjetivo na flexão incorreta).', ok: false, reply: [l('にぎやかな町、ですね。', 'Nigiyaka na machi, desu ne.', 'Nigiyaka leva na antes do substantivo.')] },
        { de: '大きいなビルですね。', pt: 'Que prédio grande (adjetivo na flexão incorreta).', ok: false, reply: [l('大きいビル、ですね。', 'Ōkii biru, desu ne.', 'Ōkii já termina em i: sem na.')] },
        { de: '大きいビルですね。にぎやかな町ですね。', pt: 'Que prédio grande. Que cidade animada!', ok: true,
          producoes: ['にぎやかな町ですね。大きいビルですね。', '大きいビルですね。にぎやかな町ですね。', 'にぎやかな町ですね。', '大きいビルですね。', 'にぎやかな町。', '大きいビル。', '小さいお寺ですね。にぎやかですね。', 'にぎやかですね。', 'にぎやかなまちですね。', 'おおきいビルですね。'],
          reply: [l(v('はい、にぎやかですね。', 'ええ、にぎやかですね。', 'ええ、昼はにぎやかな町ですよ。'), 'Hai, nigiyaka desu ne.', 'Sim, é animada.')], next: 'kyoto_l14_loja' },
      ],
    },
    kyoto_l14_loja: {
      curriculo: ['ja.can.ler-horario-de-funcionamento', 'ja.lex.営業中', 'ja.lex.準備中', 'ja.lex.定休日'],
      lines: [
        l(v('おちゃはどうですか？', 'おちゃを飲みませんか？', 'よかったら、おちゃを飲みませんか？'), 'Ocha wa dō desu ka?', 'Que tal um chá?'),
        l('「営業中」は、いま入れます。', '“Eigyōchū” wa, ima hairemasu.', '“Aberto”: pode entrar agora.'),
        l('「準備中」は、まだ入れません。', '“Junbichū” wa, mada hairemasen.', '“Em preparação”: ainda não dá para entrar.'),
        l('「定休日」は休みです。', '“Teikyūbi” wa yasumi desu.', '“Folga regular”: fechado o dia todo.'),
        l(v('おちゃの店は「準備中」です。', 'あ、おちゃの店は「準備中」ですね。', 'あ、おちゃの店のドアに「準備中」とあります。'), 'Ocha no mise wa “junbichū” desu.', 'A placa da loja de chá diz “em preparação”.'),
      ],
      choices: [
        { de: 'いま入ります。', pt: 'Entro agora.', ok: false, reply: [l('「準備中」は、まだ入れません。', '“Junbichū” wa, mada hairemasen.', '“Em preparação”: ainda não dá para entrar.'), l('待ちます、ですね。', 'Machimasu, desu ne.', 'Então a resposta é “espero”.')] },
        { de: '定休日ですね。', pt: 'É folga regular.', ok: false, reply: [l('いいえ、定休日は休みです。', 'Iie, teikyūbi wa yasumi desu.', 'Não: folga regular é dia fechado.'), l('いまは準備中ですよ。', 'Ima wa junbichū desu yo.', 'Agora está em preparação.')] },
        { de: '準備中ですね。待ちます。', pt: 'Está em preparação. Vou esperar.', ok: true,
          producoes: ['準備中ですか？待ちます。', '準備中ですね。待ちます。', '準備中ですね。', 'じゅんびちゅうですね。まちます。'],
          reply: [l(v('あ、いま「営業中」です。', 'あ、いま「営業中」になりましたよ。', 'あ、ちょうど「営業中」になりましたよ。入りましょう。'), 'A, ima “eigyōchū” desu.', 'Ah, agora está “aberto”.')], effect: 'fechar' },
      ],
    },
  }
}

export const licao14: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-14',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{
    // Ao norte da machiya leste, na alameda da Ninenzaka (#485): o Sato da lição 15 ficou em (18,5; −3,5)
    // e a posição original (18; −4) sobreporia os dois (0,71 m < TALK_RADIUS). Aqui todos os moradores ficam a > 4 m.
    id: 'naoko', role: 'Vizinha do bairro', summary: 'Sabe onde fica tudo (banheiro, caixa eletrônico, loja de chá); observadora, acha Kyoto animada e ensina a ler as placas de aberto e fechado.', who: 'naoko', at: { x: 18, z: -16 }, node: 'kyoto_l14_banheiro',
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
