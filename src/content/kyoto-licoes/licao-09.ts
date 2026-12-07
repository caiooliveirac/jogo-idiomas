// Kyoto · Irodori Starter A1, Lesson 9 (horários e agenda): o monge da rua do templo (Kōsei).
// Quem chega à rua do templo ouve a rotina dele (acorda às 5, limpeza das 6 às 7), lê o quadro de limpeza
// da semana e combina o único dia livre. Só dados (T-06). Nada bloqueia: errar reformula e as escolhas ficam.
// Leitura de verdade: no A1 o quadro vem só com romaji (sem português), para o dia livre sair da leitura.
// Palavras que voltam de propósito: 時, 起きます, 寝ます, 曜日, そうじ, お寺 (também em mei_oi e na lição 10).
import type { Dialog, Level } from '../../core/types.ts'
import type { LicaoKyoto } from './index.ts'

const p = (n: Level, a1: string, a2: string, b1: string) => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)
/** A1 traz o romaji entre «» antes do sentido; A2/B1 só o sentido (romaji é ajuda que some). */
const g = (n: Level, romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}» ${sentido}` : sentido)
/** Texto escrito no quadro: no A1 só o romaji (ler é o objetivo); no A2/B1 o sentido fica no toque. */
const lido = (n: Level, romaji: string, sentido: string) => (n === 'A1' ? `«${romaji}»` : sentido)

function dialogo(n: Level): Dialog {
  return {
    kosei_oi: {
      curriculo: ['ja.can.falar-horario-de-dormir-e-acordar', 'ja.can.entender-agenda-do-dia', 'ja.gram.ni-tempo'],
      lines: [
        { who: 'kosei', de: p(n, 'お寺の朝は、はやいですよ！', 'おはようございます。お寺の朝は、はやいですよ。', 'おはようございます。お寺の朝は、とてもはやいんですよ。'), pt: g(n, 'Otera no asa wa, hayai desu yo!', 'A manhã no templo começa cedo!') },
        { who: 'kosei', de: p(n, 'わたしは、5時に起きます。', 'わたしはいつも、5時に起きます。', 'わたしはいつも5時に起きて、すぐにお寺に行きます。'), pt: g(n, 'Watashi wa, go-ji ni okimasu.', 'Eu acordo às 5 horas.') },
        { who: 'kosei', de: p(n, '夜は、9時ごろに寝ます。', '夜は9時ごろに寝ます。はやいでしょう？', 'だから夜は、9時ごろにはもう寝ます。'), pt: g(n, 'Yoru wa, ku-ji goro ni nemasu.', 'À noite, durmo lá pelas 9.') },
        { who: 'kosei', de: p(n, 'かんな、ありがとう！', 'はるとさんのかんな、ありがとう。', 'はるとさんのかんなを持ってきてくれて、ありがとう。'), pt: g(n, 'Kanna, arigatō!', 'Obrigado pela plaina (do Haruto)!'), if: 'ren:kanna' },
        { who: 'kosei', de: p(n, '何時に起きますか？', 'あなたは、何時に起きますか？', 'あなたは、ふだん何時に起きますか？'), pt: g(n, 'Nan-ji ni okimasu ka?', 'A que horas você acorda?') },
      ],
      choices: [
        { de: '日曜日です。', pt: 'É domingo.', ok: false, reply: [
          { who: 'kosei', de: p(n, 'それは曜日ですね。何時ですか？', '日曜日は曜日ですね。何時に起きますか？', 'それは曜日ですね。わたしが聞いたのは、起きる時間ですよ。'), pt: g(n, 'Sore wa yōbi desu ne. Nan-ji desu ka?', 'Isso é dia da semana. Que horas?') },
          { who: 'kosei', de: p(n, 'わたしは、5時に起きます。', 'わたしは、5時に起きます。あなたは？', 'たとえば、わたしは5時に起きます。あなたは何時に起きますか？'), pt: g(n, 'Watashi wa, go-ji ni okimasu.', 'Eu acordo às 5. E você?') },
        ] },
        { de: '7時に起きます。', pt: 'Acordo às 7.', ok: true,
          producoes: ['7時に起きます。', '6時に起きます。', '8時に起きます。', '7時ごろ起きます。', '6時半に起きます。', 'わたしは7時に起きます。', 'わたしは8時ごろ起きます。'],
          next: 'kosei_agenda',
          reply: [{ who: 'kosei', de: p(n, 'そうですか！', 'そうですか。わたしは5時です！', 'そうですか。わたしは5時に起きます。はやいでしょう？'), pt: g(n, 'Sō desu ka!', 'Ah, é? Eu acordo às 5!') }] },
      ],
    },
    kosei_agenda: {
      curriculo: ['ja.can.entender-agenda-do-dia', 'ja.gram.kara-made-tempo', 'ja.gram.ni-tempo'],
      lines: [
        { who: 'kosei', de: p(n, 'いっしょに、そうじをしませんか？', 'こんど、いっしょにお寺のそうじをしませんか？', 'よかったら、こんどいっしょにお寺のそうじをしませんか？'), pt: g(n, 'Issho ni, sōji o shimasen ka?', 'Quer limpar o templo comigo (um dia desses)?') },
        { who: 'kosei', de: p(n, 'そうじは、6時から7時まで。', 'そうじは、朝6時から7時までです。', 'そうじは朝6時から7時まで、1時間だけです。'), pt: g(n, 'Sōji wa, roku-ji kara shichi-ji made desu.', 'A limpeza é das 6 às 7.') },
        { who: 'kosei', de: p(n, '7時から、朝ごはんです。', '7時からは、みんなで朝ごはんです。', 'そのあと7時から、みんなで朝ごはんを食べます。'), pt: g(n, 'Shichi-ji kara, asagohan desu.', 'Às 7 é o café da manhã.') },
        { who: 'kosei', de: p(n, '何時に来ますか？', 'あなたは、何時に来ますか？', 'では、あなたは何時に来ますか？'), pt: g(n, 'Nan-ji ni kimasu ka?', 'A que horas você vem?') },
      ],
      // Erradas primeiro: com o mesmo número de palavras em comum, o casamento livre fica com a primeira (reformula, não premia).
      choices: [
        { de: '7時に来ます。', pt: 'Venho às 7.', ok: false, reply: [
          { who: 'kosei', de: p(n, '7時は、朝ごはんです！', '7時は、もう朝ごはんですよ！', '7時には、もう朝ごはんの時間なんです。'), pt: g(n, 'Shichi-ji wa, asagohan desu!', 'Às 7 já é o café!') },
          { who: 'kosei', de: p(n, 'そうじは、6時から7時まで。', 'そうじは6時から7時まで。6時に来てください。', 'そうじは6時から7時まで。だから、6時に来てください。'), pt: g(n, 'Sōji wa, roku-ji kara shichi-ji made.', 'A limpeza é das 6 às 7. Venha às 6.') },
        ] },
        { de: '9時に来ます。', pt: 'Venho às 9.', ok: false, reply: [
          { who: 'kosei', de: p(n, '9時？そうじは、7時までです。', '9時？そうじは7時までですよ。', '9時だと、そうじはもう終わっています。7時までなんです。'), pt: g(n, 'Ku-ji? Sōji wa, shichi-ji made desu.', 'Às 9? A limpeza vai só até as 7.') },
          { who: 'kosei', de: p(n, '6時から、そうじです。', '6時から、そうじです。', 'そうじは6時からですよ。'), pt: g(n, 'Roku-ji kara, sōji desu.', 'A limpeza começa às 6.') },
        ] },
        { de: '6時に来ます。', pt: 'Venho às 6.', ok: true,
          producoes: ['6時に来ます。', '6時に行きます。', '6時からですね。', '6時から7時までですね。', '6時ごろ行きます。', '朝6時に来ます。'],
          next: 'kosei_quadro',
          reply: [{ who: 'kosei', de: p(n, 'はい、6時からです！', 'はい、6時から7時までです。', 'はい、6時から7時まで、よろしくおねがいします。'), pt: g(n, 'Hai, roku-ji kara desu!', 'Isso, das 6 às 7!') }] },
      ],
    },
    kosei_quadro: {
      curriculo: ['ja.can.ler-quadro-de-agenda', 'ja.can.combinar-dia', 'ja.gram.ga-ii-desu', 'ja.esc.kanji-a1-l09'],
      lines: [
        { who: 'kosei', de: p(n, 'これは、そうじのよていです。', 'これは、そうじのよていです。見てください。', 'これがそうじのよていです。ちょっと見てください。'), pt: g(n, 'Kore wa, sōji no yotei desu.', 'Este é o quadro da limpeza.') },
        { who: 'keiji', de: p(n, '月曜日：メイ　水曜日：はると', '月曜日：メイ　水曜日：はると　金曜日：たなか', '月曜日・土曜日：メイ　水曜日：はると　金曜日：たなか'), pt: lido(n, 'Getsuyōbi: Mei. Suiyōbi: Haruto.', 'Segunda: Mei. Quarta: Haruto. Sexta: Tanaka.') },
        { who: 'keiji', de: p(n, '金曜日：たなか　日曜日：――', '土曜日：メイ　日曜日：――', '日曜日：――（6時〜7時）'), pt: lido(n, 'Kin\'yōbi: Tanaka. Nichiyōbi: ――', 'Sábado: Mei. Domingo: ninguém.') },
        { who: 'kosei', de: p(n, '何曜日がいいですか？', 'だれもいない日がいいです。何曜日がいいですか？', 'だれもいない日に入ってもらえると助かります。何曜日がいいですか？'), pt: g(n, 'Nan-yōbi ga ii desu ka?', 'Que dia da semana é bom para você?') },
      ],
      choices: [
        { de: '月曜日がいいです。', pt: 'Segunda é bom.', ok: false, reply: [
          { who: 'kosei', de: p(n, '月曜日は、メイさんです。', '月曜日は、メイさんがいます。', '月曜日はメイさんが入っています。'), pt: g(n, 'Getsuyōbi wa, Mei-san desu.', 'Segunda é a Mei.') },
          { who: 'kosei', de: p(n, 'よていを見てください。', 'だれもいない曜日は？', 'よていを見て、だれもいない曜日をさがしてください。'), pt: g(n, 'Yotei o mite kudasai.', 'Olhe o quadro: que dia está sem ninguém?') },
        ] },
        { de: '水曜日がいいです。', pt: 'Quarta é bom.', ok: false, reply: [
          { who: 'kosei', de: p(n, '水曜日は、はるとさんです。', '水曜日は、はるとさんがいます。', '水曜日ははるとさんが入っています。'), pt: g(n, 'Suiyōbi wa, Haruto-san desu.', 'Quarta é o Haruto.') },
          { who: 'kosei', de: p(n, 'よていを見てください。', 'だれもいない曜日は？', 'よていを見て、だれもいない曜日をさがしてください。'), pt: g(n, 'Yotei o mite kudasai.', 'Olhe o quadro: que dia está sem ninguém?') },
        ] },
        { de: '日曜日がいいです。', pt: 'Domingo é bom.', ok: true,
          producoes: ['日曜日がいいです。', '日曜日がいいですね。', '日曜日の朝がいいです。', '日曜日にします。', '日曜日、おねがいします。'],
          next: 'kosei_neru',
          reply: [{ who: 'kosei', de: p(n, 'はい、日曜日！ありがとう。', '日曜日ですね。ありがとうございます！', 'では日曜日におねがいします。とても助かります。'), pt: g(n, 'Hai, nichiyōbi! Arigatō.', 'Domingo, então! Obrigado.') }] },
      ],
    },
    kosei_neru: {
      curriculo: ['ja.can.falar-horario-de-dormir-e-acordar', 'ja.gram.ni-tempo'],
      lines: [
        { who: 'kosei', de: p(n, '日曜日の朝、6時からです。', '日曜日の朝6時から、おねがいします。', '日曜日の朝6時からです。だから、はやく寝てくださいね。'), pt: g(n, 'Nichiyōbi no asa, roku-ji kara desu.', 'Domingo, a partir das 6 da manhã.') },
        { who: 'kosei', de: p(n, '土曜日は、何時に寝ますか？', '土曜日の夜は、何時に寝ますか？', '土曜日の夜は、何時ごろに寝ますか？'), pt: g(n, 'Doyōbi wa, nan-ji ni nemasu ka?', 'No sábado, a que horas você dorme?') },
      ],
      choices: [
        { de: 'はい、寝ます。', pt: 'Sim, durmo.', ok: false, reply: [
          { who: 'kosei', de: p(n, '何時ですか？', '何時ごろですか？', 'いえ、時間を聞いているんです。何時ごろですか？'), pt: g(n, 'Nan-ji desu ka?', 'Que horas?') },
          { who: 'kosei', de: p(n, 'わたしは、9時に寝ます。', 'わたしは、9時ごろに寝ます。', 'わたしはいつも9時ごろに寝ます。'), pt: g(n, 'Watashi wa, ku-ji ni nemasu.', 'Eu durmo às 9.') },
        ] },
        { de: '10時に寝ます。', pt: 'Durmo às 10.', ok: true,
          producoes: ['10時に寝ます。', '9時に寝ます。', '11時に寝ます。', '10時ごろ寝ます。', '9時ごろ寝ます。', '土曜日は10時に寝ます。', 'はやく寝ます。'],
          set: ['kosei:oi'], reward: { xp: 10, friend: 'Kōsei', stat: { cultura: 1 } }, effect: 'fechar',
          reply: [{ who: 'kosei', de: p(n, 'いいですね。日曜日に！', 'いいですね。では、日曜日の6時に！', 'いいですね。では日曜日の6時に、門の前で会いましょう。'), pt: g(n, 'Ii desu ne. Nichiyōbi ni!', 'Ótimo. Até domingo, às 6!') }] },
      ],
    },
  }
}

export const licao09: LicaoKyoto = {
  licao: 'ja.licao.irodori-a1-09',
  dialog: { A1: dialogo('A1'), A2: dialogo('A2'), B1: dialogo('B1') },
  npcs: [{
    id: 'kosei', who: 'kosei', at: { x: -11.5, z: -12 }, node: 'kosei_oi', done: 'kosei:oi', color: '#4a3f36', apron: '#2f2a26', modelo: 'fig_trabalhador',
    curriculo: ['ja.can.falar-horario-de-dormir-e-acordar', 'ja.can.entender-agenda-do-dia', 'ja.can.ler-quadro-de-agenda', 'ja.can.combinar-dia'],
  }],
  speakers: { kosei: 'Kōsei (お坊さん)', keiji: '掲示板 · quadro' },
  lexicon: [{ de: '曜日', pt: 'dia da semana (yōbi)', re: '曜日' }],
}
