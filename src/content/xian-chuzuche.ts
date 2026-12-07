// Missão "Chuzuche: o Liú Shīfu e o caminho até o 大雁塔" (rua da Estação, 站前街, diante do 西安站).
// Gancho: o Liú Shīfu, taxista que espera passageiro na saída da estação, é vizinho da Xiǎo Yún (`xiaoyun:beiyuanmen`)
// e soube da farmácia da Hé Jiě (`hejie:yaodian`). O herói diz o destino ("师傅，去…") e ele, honesto, manda de metrô.
// Grava `liushifu:chuzuche` (o Ā Qiáng lembra).
// Fato real: em chinês se chama o taxista de 师傅; o 大雁塔 (Grande Pagode do Ganso Selvagem, séc. VII) fica ao sul
// da muralha e tem estação própria de metrô (linhas 3 e 4); a linha 4 também passa pela estação de trem.
// Currículo: Lição 7 (táxi e metrô) e Lição 2 (datas) do 体验汉语·生活篇.
// Só dados (T-06). Flags `liushifu:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const liushifu_chuzuche: DialogNode = {
    curriculo: ['zh.can.pegar-taxi-ou-metro', 'zh.can.dizer-datas'],
    lines: [
      diz('liushifu', {
        A1: ['你好！去哪儿？上车吧！', '«Nǐ hǎo! Qù nǎr? Shàng chē ba!» Olá! Vai para onde? Pode entrar!'],
        A2: ['你好！要打车吗？你去哪儿？', 'Olá! Quer um táxi? Para onde você vai?'],
        B1: ['你好！刚下火车吧？要打车吗？你去哪儿？', 'Olá! Acabou de descer do trem, né? Quer um táxi? Para onde você vai?'],
      }),
      // consequência: a Xiǎo Yún (xiaoyun_beiyuanmen) é vizinha dele
      diz('liushifu', {
        A1: ['小云说，你是巴西人！', '«Xiǎo Yún shuō, nǐ shì Bāxī rén!» A Xiǎo Yún disse que você é brasileiro(a)!'],
        A2: ['小云跟我说，有个巴西人来找她爷爷。', 'A Xiǎo Yún me contou que um(a) brasileiro(a) veio procurar o avô dela.'],
        B1: ['小云是我邻居，她说有个巴西人来北院门找她爷爷，就是你吧？', 'A Xiǎo Yún é minha vizinha; ela disse que um(a) brasileiro(a) foi à Beiyuanmen procurar o avô dela. É você, né?'],
      }, 'xiaoyun:beiyuanmen'),
      // consequência: a Hé Jiě (hejie_yaodian) contou da dor de cabeça
      diz('liushifu', {
        A1: ['何姐说你不舒服？多喝热水！', '«Hé Jiě shuō nǐ bù shūfu? Duō hē rè shuǐ!» A Hé Jiě disse que você não está bem? Beba muita água quente!'],
        A2: ['何姐说你头疼，去她药店买了药。多喝热水！', 'A Hé Jiě disse que você estava com dor de cabeça e comprou remédio na farmácia dela. Beba muita água quente!'],
        B1: ['何姐说你头疼，还去她药店买了药。我也跟你说：多喝热水！', 'A Hé Jiě disse que você estava com dor de cabeça e até comprou remédio com ela. Eu também digo: beba muita água quente!'],
      }, 'hejie:yaodian'),
    ],
    choices: [
      { // errada: troca o sujeito ("você vai"); ele ri e dá a frase do táxi
        de: '你去大雁塔。', pt: por('«Nǐ qù Dàyàntǎ.» Você vai ao Dàyàntǎ.', 'Você vai ao Grande Pagode do Ganso Selvagem.', 'Você vai ao Grande Pagode do Ganso Selvagem.'), ok: false,
        reply: [diz('liushifu', {
          A1: ['我去？哈哈，是你去吧！', '«Wǒ qù? Hāha, shì nǐ qù ba!» Eu vou? Haha, quem vai é você, né!'],
          A2: ['我去大雁塔？哈哈，是你要去吧！', 'Eu vou ao Pagode? Haha, quem quer ir é você, né!'],
          B1: ['我去大雁塔？哈哈，我天天去！是你想去吧？', 'Eu vou ao Pagode? Haha, eu vou todo dia! Quem quer ir é você, né?'],
        }), diz('liushifu', {
          A1: ['你说：师傅，去大雁塔。', '«Nǐ shuō: shīfu, qù Dàyàntǎ.» Diga: motorista, para o Dàyàntǎ.'],
          A2: ['打车的时候说：师傅，去大雁塔。', 'No táxi se diz: motorista, para o Pagode.'],
          B1: ['打车的时候，你就说：师傅，去大雁塔。', 'Quando pegar um táxi, é só dizer: motorista, para o Pagode.'],
        })],
      },
      { // certa: diz o destino ao taxista; ele, honesto, manda de metrô
        de: '师傅，去大雁塔。', pt: por('«Shīfu, qù Dàyàntǎ.» Motorista, para o Dàyàntǎ (Grande Pagode do Ganso Selvagem).', 'Motorista, para o Grande Pagode do Ganso Selvagem.', 'Motorista, para o Grande Pagode do Ganso Selvagem.'),
        ok: true, producoes: ['师傅，去大雁塔。', '去大雁塔。', '师傅，我去大雁塔。'],
        set: ['liushifu:chuzuche'], reward: { xp: 10, friend: 'Liú Shīfu', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('liushifu', {
            A1: ['大雁塔？今天人很多，坐地铁吧！', '«Dàyàntǎ? Jīntiān rén hěn duō, zuò dìtiě ba!» O Dàyàntǎ? Hoje tem muita gente; vá de metrô!'],
            A2: ['大雁塔？今天车很多，打车不快，坐地铁吧！', 'O Pagode? Hoje tem muito carro; de táxi não é rápido. Vá de metrô!'],
            B1: ['大雁塔？今天路上车太多，打车会慢。你还是坐地铁吧，又快又便宜。', 'O Pagode? Hoje tem carro demais na rua; de táxi vai demorar. Melhor ir de metrô: é rápido e barato.'],
          }),
          diz('liushifu', {
            A1: ['坐地铁四号线，很快！', '«Zuò dìtiě sì hào xiàn, hěn kuài!» Pegue a linha 4 do metrô, é rapidinho!'],
            A2: ['坐四号线，在大雁塔下车。不客气！', 'Pegue a linha 4 e desça na estação Dàyàntǎ. De nada!'],
            B1: ['你坐四号线，二十分钟就到大雁塔站。不客气，下次再打我的车！', 'Pegue a linha 4: em vinte minutos você chega na estação Dàyàntǎ. De nada; da próxima vez, vá no meu táxi!'],
          }),
        ],
      },
      { // curiosidade: que dia é hoje (e por que tem tanta gente)
        de: '今天星期几？', pt: por('«Jīntiān xīngqī jǐ?» Que dia da semana é hoje?', 'Que dia da semana é hoje?', 'Que dia da semana é hoje?'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['今天是周末，大雁塔人很多！', '«Jīntiān shì zhōumò, Dàyàntǎ rén hěn duō!» Hoje é fim de semana; o Dàyàntǎ fica lotado!'],
          A2: ['今天是周末！周末大雁塔人很多。', 'Hoje é fim de semana! No fim de semana o Pagode fica lotado.'],
          B1: ['今天是周末。一到周末，大雁塔那儿的人就特别多。', 'Hoje é fim de semana. É só chegar o fim de semana que o Pagode fica lotado.'],
        })],
      },
    ],
  }

  return { liushifu_chuzuche }
}

export const CHUZUCHE: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
