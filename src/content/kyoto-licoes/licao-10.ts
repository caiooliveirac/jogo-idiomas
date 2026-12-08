// Kyoto · Irodori Starter A1, Lesson 10 (instruções, bilhete, lista, pedir emprestado): Ren, da loja de ferramentas.
// O Haruto deixou um bilhete na loja: pegar emprestadas duas plainas e levar ao templo. O jogador lê o bilhete
// para saber o que pedir, confirma a instrução de devolução, confere a caixa contra a lista e a hora de entrega.
// Só dados (T-06). Nada bloqueia: errar reformula com a forma certa e as escolhas ficam.
// Leitura de verdade: no A1 bilhete e lista vêm só com romaji (sem português); a resposta sai do que está escrito.
// Palavras que voltam de propósito: かんな (conversa livre do Haruto), 時, 朝, 日曜日, そうじ, お寺 (lição 9).
import type { Dialog, Level } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
/** A1 traz o romaji entre «» antes do sentido; A2/B1 só o sentido (romaji é ajuda que some). */
const g = (n: Level, romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
/** Texto escrito (bilhete, lista): no A1 só o romaji (ler é o objetivo); no A2/B1 o sentido fica no toque. */
const lido = (n: Level, romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}»` : sentido)

function dialogo(n: Level): Dialog {
  return {
    ren_oi: {
      curriculo: ['ja.can.ler-bilhete', 'ja.can.pedir-emprestado', 'ja.gram.pedir-emprestado', 'ja.gram.te-kudasai'],
      lines: [
        { who: 'ren', de: p(n, 'いらっしゃい！はるとさんから、メモです。', 'いらっしゃい！はるとさんから、あなたにメモがあります。', 'いらっしゃい。ちょうどよかった、はるとさんからあなたにメモがあります。'), pt: g(n, 'Irasshai! Haruto-san kara, memo desu.', 'Bem-vindo! Tem um bilhete do Haruto para você.') },
        { who: 'memo', de: p(n, 'かんなをふたつ、かりてください。', 'この店で、かんなをふたつかりてください。', 'この店でかんなをふたつかりて、お寺に持ってきてください。'), pt: lido(n, 'Kanna o futatsu, karite kudasai.', 'Pegue duas plainas emprestadas (nesta loja).') },
        { who: 'memo', de: p(n, 'お寺に、持ってきてください。', 'そして、お寺に持ってきてください。', '日曜日のそうじにも使います。はると'), pt: lido(n, 'Otera ni, motte kite kudasai.', 'Depois, traga ao templo. (Haruto)') },
        { who: 'ren', de: p(n, '何がいりますか？', 'メモには、何がいると書いてありますか？', 'それで、メモには何をかりると書いてありますか？'), pt: g(n, 'Nani ga irimasu ka?', 'Do que você precisa (segundo o bilhete)?') },
      ],
      choices: [
        { de: 'くぎを、かしてください。', pt: 'Me empresta pregos, por favor.', ok: false, reply: [
          { who: 'ren', de: p(n, 'くぎ？メモは、かんなですよ。', 'くぎ？はるとさんは、くぎを使いませんよ。', 'くぎ？はるとさんの仕事に、くぎは使いませんよ。'), pt: g(n, 'Kugi? Memo wa, kanna desu yo.', 'Pregos? O bilhete fala de plaina (o Haruto não usa prego).') },
          { who: 'ren', de: p(n, 'メモを見てください。', 'もういちど、メモを見てください。', 'もういちど、メモを読んでみてください。'), pt: g(n, 'Memo o mite kudasai.', 'Olhe o bilhete de novo.') },
        ] },
        { de: 'おちゃを、ください。', pt: 'Um chá, por favor.', ok: false, reply: [
          { who: 'ren', de: p(n, 'おちゃは、たなかさんの店です！', 'おちゃは、むこうのたなかさんの店ですよ。', 'おちゃなら、むこうのたなかさんの店ですよ。'), pt: g(n, 'Ocha wa, Tanaka-san no mise desu!', 'Chá é na loja da Tanaka, ali em frente!') },
          { who: 'ren', de: p(n, 'メモを見てください。', 'ここは道具の店です。メモを見てください。', 'ここは道具の店です。メモをよく見てください。'), pt: g(n, 'Memo o mite kudasai.', 'Olhe o bilhete.') },
        ] },
        { de: 'かんなを、かしてください。', pt: 'Me empresta as plainas, por favor.', ok: true,
          producoes: ['かんなをかしてください。', 'かんなをふたつかしてください。', 'かんなをかりてもいいですか？', 'かんなをふたつかりてもいいですか？', 'かんな、かしてください。', 'すみません、かんなをかしてください。'],
          next: 'ren_kazu',
          reply: [{ who: 'ren', de: p(n, 'かんなですね。いいですよ。', 'かんなですね。はい、いいですよ。', 'かんなですね。はるとさんなら、もちろんいいですよ。'), pt: g(n, 'Kanna desu ne. Ii desu yo.', 'Plaina, certo. Pode, sim.') }] },
      ],
    },
    ren_kazu: {
      curriculo: ['ja.can.entender-instrucoes-curtas', 'ja.can.confirmar-instrucao', 'ja.gram.desu-ne-confirmar', 'ja.gram.te-kudasai', 'ja.esc.kanji-a1-l10'],
      lines: [
        { who: 'ren', de: p(n, 'はい、どうぞ。', 'はい、どうぞ。大事に使ってください。', 'はい、どうぞ。よく切れるので、気をつけて使ってください。'), pt: g(n, 'Hai, dōzo.', 'Aqui está. (Use com cuidado.)') },
        { who: 'ren', de: p(n, 'あした、9時にかえしてください。', 'あしたの朝9時に、かえしてください。', 'あしたは店が朝9時にあきます。そのとき、かえしてください。'), pt: g(n, 'Ashita, ku-ji ni kaeshite kudasai.', 'Devolva amanhã às 9 da manhã.') },
        { who: 'ren', de: p(n, '朝の9時です。', 'お店は、朝9時からです。', 'おそくなるときは、電話してください。'), pt: g(n, 'Asa no ku-ji desu.', n === 'B1' ? 'Se for atrasar, ligue.' : 'Às 9 da manhã (a loja abre às 9).') },
        { who: 'ren', de: p(n, 'いいですか？', 'わかりましたか？', 'いいですか？'), pt: g(n, 'Ii desu ka?', 'Entendeu?') },
      ],
      choices: [
        { de: 'あしたの夜ですね。', pt: 'Amanhã à noite, certo?', ok: false, reply: [
          { who: 'ren', de: p(n, '夜？いいえ、朝です。', '夜はしまっています。朝ですよ。', 'いえ、夜は店がしまっています。朝ですよ。'), pt: g(n, 'Yoru? Iie, asa desu.', 'À noite? Não, de manhã.') },
          { who: 'ren', de: p(n, 'あしたの朝、9時です。', 'あしたの朝9時に、かえしてください。', 'あしたの朝9時に、かえしてくださいね。'), pt: g(n, 'Ashita no asa, ku-ji desu.', 'Amanhã, às 9 da manhã.') },
        ] },
        { de: 'あしたの朝、7時ですね。', pt: 'Amanhã às 7, certo?', ok: false, reply: [
          { who: 'ren', de: p(n, '7時？いいえ、9時です。', '7時じゃありません。9時です。', '7時じゃなくて、9時です。'), pt: g(n, 'Shichi-ji? Iie, ku-ji desu.', 'Às 7? Não, às 9.') },
          { who: 'ren', de: p(n, 'あしたの朝、9時です。', '朝9時に、かえしてください。', '朝9時に、かえしてくださいね。'), pt: g(n, 'Ashita no asa, ku-ji desu.', 'Amanhã, às 9 da manhã.') },
        ] },
        { de: 'いくつですか？', pt: 'Quantas são?', ok: true, info: true,
          reply: [{ who: 'ren', de: p(n, 'かんなは、ふたつです。', 'かんなはふたつです。メモのとおりです。', 'かんなはふたつ。メモのとおりですよ。'), pt: g(n, 'Kanna wa, futatsu desu.', 'São duas plainas.') }] },
        { de: 'もういちど、言ってください。', pt: 'Pode repetir, por favor?', ok: true, info: true,
          reply: [{ who: 'ren', de: p(n, 'あしたの朝、9時です。', 'あしたの朝9時に、かえしてください。', 'あしたの朝9時に、ここにかえしてください。'), pt: g(n, 'Ashita no asa, ku-ji desu.', 'Amanhã, às 9 da manhã.') }] },
        { de: 'あしたの朝、9時ですね。', pt: 'Amanhã às 9 da manhã, certo?', ok: true,
          producoes: ['あしたの朝9時ですね。', '朝9時ですね。', '9時ですね。', 'あしたの9時ですね。', '朝の9時ですね。', 'わかりました。あしたの朝9時ですね。'],
          next: 'ren_lista',
          reply: [{ who: 'ren', de: p(n, 'はい、9時です。', 'はい、そうです。9時です。', 'はい、そのとおりです。'), pt: g(n, 'Hai, ku-ji desu.', 'Isso, às 9.') }] },
      ],
    },
    ren_lista: {
      curriculo: ['ja.can.conferir-lista', 'ja.can.ler-bilhete', 'ja.esc.kanji-a1-l10'],
      lines: [
        { who: 'ren', de: p(n, 'はるとさんのリストも、あります。', 'はるとさんのリストもあります。見てください。', 'はるとさんのリストもあるので、いっしょに見てください。'), pt: g(n, 'Haruto-san no risuto mo, arimasu.', 'Tem também a lista do Haruto.') },
        { who: 'risuto', de: p(n, 'かんな：ふたつ　紙：三枚', 'かんな：ふたつ　紙：三枚', 'かんな：ふたつ　紙：三枚'), pt: lido(n, 'Kanna: futatsu. Kami: san-mai.', 'Plaina: 2. Papel: 3 folhas.') },
        { who: 'ren', de: p(n, 'はこに、かんなふたつと紙二枚。', 'はこの中は、かんなふたつと紙二枚です。', 'はこの中は、かんなふたつと、紙が二枚です。'), pt: g(n, 'Hako ni, kanna futatsu to kami ni-mai.', 'Na caixa: duas plainas e duas folhas de papel.') },
        { who: 'ren', de: p(n, 'これで、ぜんぶですか？', 'これで、ぜんぶですか？', 'リストとくらべて、これでぜんぶですか？'), pt: g(n, 'Kore de, zenbu desu ka?', 'Está tudo aí?') },
      ],
      choices: [
        { de: 'はい、ぜんぶあります。', pt: 'Sim, está tudo.', ok: false, reply: [
          { who: 'ren', de: p(n, 'そうですか？リストは、紙三枚ですね。', 'あれ？リストは紙が三枚ですね。', 'あれ、リストでは紙は三枚ですね。'), pt: g(n, 'Sō desu ka? Risuto wa, kami san-mai desu ne.', 'Será? A lista diz três folhas de papel.') },
          { who: 'ren', de: p(n, 'はこの紙は、二枚です。', 'はこの紙は、二枚です。', 'はこには二枚しかありません。'), pt: g(n, 'Hako no kami wa, ni-mai desu.', 'Na caixa há só duas folhas.') },
        ] },
        { de: 'かんなが、ありません。', pt: 'Falta plaina.', ok: false, reply: [
          { who: 'ren', de: p(n, 'かんなは、ふたつありますよ。', 'かんなはふたつ、ありますよ。', 'かんなはちゃんとふたつありますよ。'), pt: g(n, 'Kanna wa, futatsu arimasu yo.', 'As plainas estão aí, as duas.') },
          { who: 'ren', de: p(n, '紙は？リストを見てください。', '紙は？リストを見てください。', '紙はどうですか？リストを見てください。'), pt: g(n, 'Kami wa? Risuto o mite kudasai.', 'E o papel? Olhe a lista.') },
        ] },
        { de: '紙が一枚、ありません。', pt: 'Falta uma folha de papel.', ok: true,
          producoes: ['紙が一枚ありません。', '紙をもう一枚ください。', '紙は三枚ですね。', 'もう一枚ください。', '紙が一枚たりません。'],
          next: 'ren_fim',
          reply: [{ who: 'ren', de: p(n, 'あ、すみません！もう一枚。', 'あ、すみません！はい、もう一枚どうぞ。', 'あ、すみません、気がつきませんでした。もう一枚どうぞ。'), pt: g(n, 'A, sumimasen! Mō ichi-mai.', 'Ah, desculpe! Mais uma folha.') }] },
      ],
    },
    ren_fim: {
      curriculo: ['ja.can.conferir-lista', 'ja.can.confirmar-instrucao', 'ja.gram.desu-ne-confirmar', 'ja.esc.kanji-a1-l10'],
      lines: [
        { who: 'risuto', de: p(n, 'お寺へ：1時半', 'お寺へ：1時半', 'お寺へ：1時半（門の前で）'), pt: lido(n, 'Otera e: ichi-ji han.', 'Ao templo: 13h30.') },
        // Consequência da lição 9: quem combinou o domingo com o Kōsei ouve o Ren lembrar (só em `lines`: a fala de saída é uma só).
        { who: 'ren', de: p(n, '日曜日のそうじにも、使いますね。', '日曜日のそうじにも、使いますね。', 'お坊さんと、日曜日のそうじをするんですね。'), pt: g(n, 'Nichiyōbi no sōji ni mo, tsukaimasu ne.', 'Vão usar na limpeza de domingo também, né?'), if: 'kosei:oi' },
        { who: 'ren', de: p(n, 'お寺は、何時ですか？', 'お寺には、何時に行きますか？', 'リストでは、お寺には何時に行けばいいですか？'), pt: g(n, 'Otera wa, nan-ji desu ka?', 'A que horas é para ir ao templo?') },
      ],
      choices: [
        { de: '1時ですね。', pt: 'À uma, certo?', ok: false, reply: [
          { who: 'ren', de: p(n, '1時？リストは、1時半ですよ。', '1時じゃなくて、1時半ですよ。', 'リストには1時半と書いてありますよ。'), pt: g(n, 'Ichi-ji? Risuto wa, ichi-ji han desu yo.', 'À uma? A lista diz 13h30.') }] },
        { de: '7時半ですね。', pt: 'Às 7h30, certo?', ok: false, reply: [
          { who: 'ren', de: p(n, '7時半？いいえ、1時半です。', '7時半じゃありません。1時半です。', '7時半じゃなくて、1時半ですよ。'), pt: g(n, 'Shichi-ji han? Iie, ichi-ji han desu.', 'Sete e meia? Não, uma e meia.') }] },
        { de: '1時半ですね。', pt: 'À uma e meia, certo?', ok: true,
          producoes: ['1時半ですね。', 'お昼の1時半ですね。', '1時半に行きます。', 'お寺は1時半ですね。'],
          set: ['ren:kanna'], reward: { xp: 10, friend: 'Ren', stat: { cultura: 1 } }, effect: 'fechar',
          reply: [{ who: 'ren', de: p(n, 'はい。はるとさんに、よろしく！', 'そうです。はるとさんに、よろしく！', 'そうです。はるとさんによろしく伝えてください。'), pt: g(n, 'Hai. Haruto-san ni, yoroshiku!', 'Isso. Mande um abraço ao Haruto!') }] },
      ],
    },
  }
}

export const licao10: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-10',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{
    id: 'ren', role: 'Loja de ferramentas (道具屋)', summary: 'Empresta as plainas que o Haruto pediu por bilhete e confere a caixa pela lista; faz questão de hora e quantidade certas: devolução às 9 da manhã.', who: 'ren', at: { x: 26, z: 4 }, node: 'ren_oi', done: 'ren:kanna', color: '#3f5a4a', apron: '#8a6a44', modelo: 'fig_estudante',
    curriculo: ['ja.can.entender-instrucoes-curtas', 'ja.can.confirmar-instrucao', 'ja.can.ler-bilhete', 'ja.can.pedir-emprestado', 'ja.can.conferir-lista'],
  }],
  speakers: { ren: 'Ren (道具屋)', memo: 'メモ · bilhete', risuto: 'リスト · lista' },
  lexicon: [
    { de: 'かんな', pt: 'plaina (kanna)', re: 'かんな' },
    { de: '時', pt: 'hora, horas (ji)', re: '時' },
    { de: '枚', pt: 'contador de coisas finas, folhas (mai)', re: '枚' },
  ],
}
