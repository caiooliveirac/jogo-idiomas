// Missão "Paomo: uma tigela no Lǎo Mǎ" (loja de paomo na Beiyuanmen, com interior). Gancho: a Xiǎo Yún mandou o
// herói ao avô; o Lǎo Mǎ lembra disso (`xiaoyun:beiyuanmen`) e grava `laoma:paomo`, que o interior lembra.
// Fato real: em Xi'an o 羊肉泡馍 se paga escaneando o QR code (扫码) do balcão; quase ninguém usa dinheiro.
// Só dados (T-06). Flags `laoma:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Currículo: Lição 4 (pedir comida, 要, 不) e Lição 1 (agradecer) do 体验汉语·生活篇 + comida de Xi'an e pagar com o celular.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const laoma_paomo: DialogNode = {
    curriculo: ['zh.can.cumprimentar', 'zh.can.pedir-comida', 'zh.gram.yao-querer', 'zh.can.comer-comida-de-xian', 'zh.gram.you-ter'],
    lines: [
      diz('laoma', {
        A1: ['你好！吃羊肉泡馍吗？', '«Nǐ hǎo! Chī yángròu pàomó ma?» Olá! Vai um paomo de carneiro?'],
        A2: ['你好！欢迎！今天吃羊肉泡馍吗？', 'Olá! Bem-vindo(a)! Vai um paomo de carneiro hoje?'],
        B1: ['你好，欢迎欢迎！今天的汤很好，吃羊肉泡馍吗？', 'Olá, bem-vindo(a)! O caldo hoje está bom: vai um paomo de carneiro?'],
      }),
      // consequência: lembra quem mandou o herói (xiaoyun_caminho)
      diz('laoma', {
        A1: ['小云说，你是她的朋友！', '«Xiǎo Yún shuō, nǐ shì tā de péngyou!» A Xiǎo Yún disse que você é amigo(a) dela!'],
        A2: ['哈哈，小云说了，你是她的巴西朋友！', 'Haha, a Xiǎo Yún contou: você é o(a) amigo(a) brasileiro(a) dela!'],
        B1: ['哈哈，我的小云刚才说了，有一个巴西朋友要来吃泡馍！', 'Haha, a minha Xiǎo Yún acabou de avisar que vinha um(a) amigo(a) brasileiro(a) comer paomo!'],
      }, 'xiaoyun:beiyuanmen'),
      diz('laoma', {
        A1: ['第一次来吗？欢迎！', '«Dì yī cì lái ma? Huānyíng!» Primeira vez aqui? Bem-vindo(a)!'],
        A2: ['你是第一次来北院门吗？欢迎！', 'É a sua primeira vez na Beiyuanmen? Bem-vindo(a)!'],
        B1: ['你是第一次来北院门吧？欢迎欢迎！', 'É a sua primeira vez na Beiyuanmen, né? Bem-vindo(a)!'],
      }, '!xiaoyun:beiyuanmen'),
    ],
    choices: [
      { // errada: pede o sanduíche da rua; ele reformula com o que tem
        de: '我要一个肉夹馍！', pt: por('«Wǒ yào yí gè ròujiāmó!» Quero um ròujiāmó!', 'Quero um ròujiāmó!', 'Quero um ròujiāmó!'), ok: false,
        reply: [diz('laoma', {
          A1: ['没有肉夹馍！我们有羊肉泡馍。', '«Méiyǒu ròujiāmó! Wǒmen yǒu yángròu pàomó.» Ròujiāmó não tem! Temos paomo de carneiro.'],
          A2: ['我这里没有肉夹馍！你说：我要一个羊肉泡馍。', 'Aqui não tem ròujiāmó! Diga: quero um paomo de carneiro.'],
          B1: ['肉夹馍在别的店！我老马只做羊肉泡馍，你说：我要一个羊肉泡馍。', 'Ròujiāmó é em outra loja! Eu, o Lǎo Mǎ, só faço paomo de carneiro. Diga: quero um paomo de carneiro.'],
        })],
      },
      { // certa: pede com 我要 + classificador
        de: por('我要一个羊肉泡馍！', '我要一个羊肉泡馍，谢谢！', '老板，我要一个羊肉泡馍，谢谢！'),
        pt: por('«Wǒ yào yí gè yángròu pàomó!» Quero um paomo de carneiro!', 'Quero um paomo de carneiro, obrigado(a)!', 'Patrão, quero um paomo de carneiro, obrigado(a)!'),
        ok: true, producoes: ['我要一个羊肉泡馍。', '来一个羊肉泡馍！', '我要羊肉泡馍，谢谢！'],
        set: ['laoma:pediu'], next: 'laoma_pago',
      },
      { // curiosidade: o que é paomo
        de: '泡馍是什么？', pt: por('«Pàomó shì shénme?» O que é paomo?', 'O que é paomo?', 'O que é paomo?'), ok: true, info: true,
        reply: [diz('laoma', {
          A1: ['馍在汤里！很好吃！', '«Mó zài tāng lǐ! Hěn hǎochī!» O pão vai no caldo! É muito gostoso!'],
          A2: ['你先把馍掰小，我再放汤，很好吃！', 'Você parte o pão em pedacinhos, depois eu ponho o caldo. Muito gostoso!'],
          B1: ['你先自己把馍掰成小块，我再放热的汤，这就是西安的羊肉泡馍！', 'Primeiro você mesmo parte o pão em pedacinhos, depois eu ponho o caldo quente: esse é o paomo de Xi\'an!'],
        })],
      },
    ],
  }

  const laoma_pago: DialogNode = {
    curriculo: ['zh.can.pagar-com-celular', 'zh.can.agradecer-e-desculpar', 'zh.gram.bu-negacao'],
    lines: [
      diz('laoma', {
        A1: ['好！一个羊肉泡馍，二十块。', '«Hǎo! Yí gè yángròu pàomó, èrshí kuài.» Certo! Um paomo de carneiro, 20 yuan.'],
        A2: ['好！一个羊肉泡馍，二十块。可以扫码。', 'Certo! Um paomo de carneiro, 20 yuan. Pode pagar pelo QR code.'],
        B1: ['好嘞！一个羊肉泡馍，一共二十块，扫码就可以。', 'Beleza! Um paomo de carneiro, 20 yuan no total; é só escanear o QR code.'],
      }),
    ],
    choices: [
      { // errada: acha caro sem motivo; ele reformula mostrando o QR
        de: '太贵了！', pt: por('«Tài guì le!» Caro demais!', 'Caro demais!', 'Caro demais!'), ok: false,
        reply: [diz('laoma', {
          A1: ['不贵！二十块。你扫码吧！', '«Bú guì! Èrshíwǔ kuài. Nǐ sǎo mǎ ba!» Não é caro! 20 yuan. Escaneia o QR!'],
          A2: ['不贵不贵！肉很多，二十块。你扫码吧！', 'Não é caro, não! Tem muita carne, 20 yuan. Escaneia o QR!'],
          B1: ['哈哈，不贵！肉多，汤也好，二十块很便宜了。你扫码吧！', 'Haha, não é caro! Muita carne, caldo bom: 20 yuan é barato. Escaneia o QR!'],
        })],
      },
      { // certa: paga pelo celular e agradece; fim do dia em Xi'an
        de: por('二十块，可以扫码吗？谢谢！', '二十块，可以扫码吗？谢谢老马！', '好，二十块，我扫码，可以吗？谢谢老马！'),
        pt: por('«Èrshí kuài, kěyǐ sǎo mǎ ma? Xièxie!» 20 yuan, posso pagar pelo QR code? Obrigado(a)!', '20 yuan, posso pagar pelo QR code? Obrigado(a), Lǎo Mǎ!', 'Certo, 20 yuan; pago pelo QR code, pode ser? Obrigado(a), Lǎo Mǎ!'),
        ok: true, producoes: ['可以扫码吗？', '谢谢老马！', '我扫码，谢谢！'],
        cost: 300, set: ['laoma:paomo'], reward: { item: 'paomo', xp: 10, friend: 'Lǎo Mǎ', stat: { cultura: 1 } }, effect: 'fim',
        reply: [diz('laoma', {
          A1: ['可以！不客气！往前走，去看鼓楼！', '«Kěyǐ! Bú kèqi! Wǎng qián zǒu, qù kàn Gǔlóu!» Pode! De nada! Siga em frente e vá ver a Torre do Tambor!'],
          A2: ['可以！不客气！吃完往前走，去看鼓楼！', 'Pode! De nada! Depois de comer, siga em frente e vá ver a Torre do Tambor!'],
          B1: ['当然可以！不客气！吃完往前走，去鼓楼看看，明天再来！', 'Claro que pode! De nada! Depois de comer, siga em frente, vá ver a Torre do Tambor e volte amanhã!'],
        })],
      },
    ],
  }

  return { laoma_paomo, laoma_pago }
}

export const PAOMO: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
