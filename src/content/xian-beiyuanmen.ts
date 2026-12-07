// Missão "Beiyuanmen: a neta do Lǎo Mǎ" (1º encontro em Xi'an). Gancho: a Xiǎo Yún recebe o herói no sul da
// rua e o manda à loja de paomo do avô, que vai lembrar que foi ela quem mandou (`xiaoyun:beiyuanmen`).
// Fato real: o 羊肉泡馍 (pão partido no caldo de carneiro) é o prato do bairro muçulmano, na Beiyuanmen.
// Só dados (T-06). Flags `xiaoyun:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Currículo: Lição 1 (cumprimentar, apresentar-se, 叫) e Lição 7 (perguntar o caminho, 哪儿, 往) do 体验汉语·生活篇.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const xiaoyun_beiyuanmen: DialogNode = {
    curriculo: ['zh.can.cumprimentar', 'zh.can.apresentar-se', 'zh.gram.jiao-nome', 'zh.gram.shi', 'zh.gram.ma-pergunta'],
    lines: [
      diz('xiaoyun', {
        A1: ['早上好！欢迎来西安！', '«Zǎoshang hǎo! Huānyíng lái Xī\'ān!» Bom dia! Bem-vindo(a) a Xi\'an!'],
        A2: ['早上好！欢迎来西安，这里是北院门。', 'Bom dia! Bem-vindo(a) a Xi\'an, aqui é a Beiyuanmen.'],
        B1: ['早上好！欢迎来西安！这里是北院门，前面就是鼓楼。', 'Bom dia! Bem-vindo(a) a Xi\'an! Aqui é a Beiyuanmen; lá na frente fica a Torre do Tambor.'],
      }),
      diz('xiaoyun', {
        A1: ['我叫小云。你叫什么名字？', '«Wǒ jiào Xiǎo Yún. Nǐ jiào shénme míngzi?» Eu me chamo Xiǎo Yún. Como você se chama?'],
        A2: ['我叫小云，我家在这里。你叫什么名字？', 'Eu me chamo Xiǎo Yún, minha família mora aqui. Como você se chama?'],
        B1: ['我叫小云，我家就在这条街上。你叫什么名字，从哪儿来？', 'Eu me chamo Xiǎo Yún, minha família mora nesta rua. Como você se chama e de onde vem?'],
      }),
    ],
    choices: [
      { // errada: troca 我 por 你 (erro de quem começa); ela reformula com a forma certa
        de: '我叫什么名字？', pt: por('«Wǒ jiào shénme míngzi?» Como EU me chamo?', 'Como EU me chamo?', 'Como EU me chamo?'), ok: false,
        reply: [diz('xiaoyun', {
          A1: ['哈哈，不是“我”！你说：我叫…', '«Hāha, bú shì "wǒ"! Nǐ shuō: wǒ jiào…» Haha, não é "eu"! Você diz: eu me chamo…'],
          A2: ['哈哈，我问的是你！你说：我叫…，我是…人。', 'Haha, eu perguntei de você! Diga: eu me chamo…, eu sou…'],
          B1: ['哈哈，你问的是你自己的名字吗？你可以说：我叫…，我是…人。', 'Haha, você está perguntando o seu próprio nome? Pode dizer: eu me chamo…, eu sou…'],
        })],
      },
      { // certa: apresenta-se; a conversa segue para o caminho até o avô
        de: por('你好！我是巴西人。', '你好，小云！我是巴西人。', '你好，小云！我是巴西人，第一次来西安。'),
        pt: por('«Nǐ hǎo! Wǒ shì Bāxī rén.» Olá! Eu sou brasileiro(a).', 'Olá, Xiǎo Yún! Eu sou brasileiro(a).', 'Olá, Xiǎo Yún! Sou brasileiro(a), é minha primeira vez em Xi\'an.'),
        ok: true, producoes: ['你好，我是巴西人。', '你好，小云！', '我是巴西人。'],
        set: ['xiaoyun:oi'], next: 'xiaoyun_caminho',
      },
      { // curiosidade: quem é ela
        de: '你叫小云吗？', pt: por('«Nǐ jiào Xiǎo Yún ma?» Você se chama Xiǎo Yún?', 'Você se chama Xiǎo Yún?', 'Você se chama Xiǎo Yún?'), ok: true, info: true,
        reply: [diz('xiaoyun', {
          A1: ['对！老马是我爷爷。', '«Duì! Lǎo Mǎ shì wǒ yéye.» Isso! O Lǎo Mǎ é meu avô.'],
          A2: ['对！我叫小云，老马是我爷爷。', 'Isso! Eu me chamo Xiǎo Yún; o Lǎo Mǎ é meu avô.'],
          B1: ['对，我叫小云！老马是我爷爷，这条街的人都认识他。', 'Isso, eu me chamo Xiǎo Yún! O Lǎo Mǎ é meu avô; todo mundo nesta rua conhece ele.'],
        })],
      },
    ],
  }

  const xiaoyun_caminho: DialogNode = {
    curriculo: ['zh.can.perguntar-caminho', 'zh.gram.nar-onde', 'zh.gram.wang-direcao', 'zh.can.agradecer-e-desculpar'],
    lines: [
      diz('xiaoyun', {
        A1: ['巴西人！你吃羊肉泡馍吗？', '«Bāxī rén! Nǐ chī yángròu pàomó ma?» Do Brasil! Você come paomo de carneiro?'],
        A2: ['巴西人！太好了！你吃过羊肉泡馍吗？', 'Do Brasil! Que ótimo! Já comeu paomo de carneiro?'],
        B1: ['巴西人！太好了！来西安一定要吃羊肉泡馍。', 'Do Brasil! Que ótimo! Quem vem a Xi\'an tem de comer paomo de carneiro.'],
      }),
      diz('xiaoyun', {
        A1: ['我爷爷做羊肉泡馍，很好吃！', '«Wǒ yéye zuò yángròu pàomó, hěn hǎochī!» Meu avô faz paomo de carneiro, é muito gostoso!'],
        A2: ['我爷爷老马做的羊肉泡馍很好吃！', 'O paomo de carneiro do meu avô, o Lǎo Mǎ, é muito gostoso!'],
        B1: ['我爷爷老马做的羊肉泡馍是北院门最好吃的！', 'O paomo de carneiro do meu avô, o Lǎo Mǎ, é o mais gostoso da Beiyuanmen!'],
      }),
    ],
    choices: [
      { // errada: "de nada" no lugar de pedir o caminho; ela reformula com 在哪儿
        de: '不客气！', pt: por('«Bú kèqi!» De nada!', 'De nada!', 'De nada!'), ok: false,
        reply: [
          diz('xiaoyun', {
            A1: ['哈哈，我没说谢谢！', '«Hāha, wǒ méi shuō xièxie!» Haha, eu não disse obrigado!'],
            A2: ['哈哈，我没说谢谢呀！', 'Haha, eu não agradeci!'],
            B1: ['哈哈，“不客气”是回答“谢谢”的！', 'Haha, "de nada" responde a "obrigado"!'],
          }),
          diz('xiaoyun', {
            A1: ['你问：老马在哪儿？', '«Nǐ wèn: Lǎo Mǎ zài nǎr?» Pergunte: onde está o Lǎo Mǎ?'],
            A2: ['你想去的话，问我：老马在哪儿？', 'Se quiser ir, me pergunte: onde está o Lǎo Mǎ?'],
            B1: ['你想吃的话，就问我：老马在哪儿？', 'Se quiser comer, me pergunte: onde está o Lǎo Mǎ?'],
          }),
        ],
      },
      { // certa: pergunta o caminho; grava a flag que o Lǎo Mǎ lembra (npm run consequencias)
        de: por('谢谢！老马在哪儿？', '谢谢！你爷爷在哪儿？怎么走？', '谢谢你！请问，你爷爷在哪儿？怎么走？'),
        pt: por('«Xièxie! Lǎo Mǎ zài nǎr?» Obrigado(a)! Onde está o Lǎo Mǎ?', 'Obrigado(a)! Onde está o seu avô? Como chego lá?', 'Obrigado(a)! Por favor, onde está o seu avô? Como chego lá?'),
        ok: true, producoes: ['老马在哪儿？', '你爷爷在哪儿？', '请问，怎么走？'],
        set: ['xiaoyun:beiyuanmen'], reward: { xp: 10, friend: 'Xiǎo Yún', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('xiaoyun', {
            A1: ['不客气！一直往前走！', '«Bú kèqi! Yìzhí wǎng qián zǒu!» De nada! Siga sempre em frente!'],
            A2: ['不客气！一直往前走，门上有“老马”两个字。', 'De nada! Siga sempre em frente; na porta tem escrito "Lǎo Mǎ".'],
            B1: ['不客气！一直往前走，不用拐，门上有“老马”两个字。', 'De nada! Siga sempre em frente, sem virar; na porta tem escrito "Lǎo Mǎ".'],
          }),
          diz('xiaoyun', {
            A1: ['你说：你是小云的朋友！', '«Nǐ shuō: nǐ shì Xiǎo Yún de péngyou!» Diga: você é amigo(a) da Xiǎo Yún!'],
            A2: ['你跟我爷爷说，你是小云的朋友！', 'Diga ao meu avô que você é amigo(a) da Xiǎo Yún!'],
            B1: ['跟我爷爷说你是小云的朋友，他会给你很多肉！', 'Diga ao meu avô que é amigo(a) da Xiǎo Yún: ele vai pôr muita carne para você!'],
          }),
        ],
      },
      { // curiosidade: a Torre do Tambor
        de: '鼓楼在哪儿？', pt: por('«Gǔlóu zài nǎr?» Onde fica a Torre do Tambor?', 'Onde fica a Torre do Tambor?', 'Onde fica a Torre do Tambor?'), ok: true, info: true,
        reply: [diz('xiaoyun', {
          A1: ['鼓楼？一直往前走！', '«Gǔlóu? Yìzhí wǎng qián zǒu!» A Torre do Tambor? Siga sempre em frente!'],
          A2: ['鼓楼？一直往前走，就在前面。', 'A Torre do Tambor? Siga sempre em frente, fica logo ali.'],
          B1: ['鼓楼就在前面，一直往前走就看见了，很大！', 'A Torre do Tambor fica logo ali: siga em frente e você vê. É enorme!'],
        })],
      },
    ],
  }

  return { xiaoyun_beiyuanmen, xiaoyun_caminho }
}

export const BEIYUANMEN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
