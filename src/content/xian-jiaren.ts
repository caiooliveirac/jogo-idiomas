// Missão "A encomenda da mãe" (fio `jiaren` do caderno; issue #484). Gancho: a Sū Jìng (sujing_kuaidi) já
// procurava o Lǎo Bái ao telefone; agora tem outra encomenda, da mãe dele, e ele não atende. O herói deixa o
// recado (请他给我打电话), avisa o Lǎo Bái na barraca e a Yáng Āyí (irmã/姐姐 dele) na viela 化觉巷.
// Fato real: no bairro muçulmano de Xi'an as famílias vivem e trabalham nas mesmas ruas — a loja de 皮影 da
// Yáng Āyí fica na 化觉巷, a caminho da Grande Mesquita; 姐姐/弟弟 e 你家有几口人 são o jeito chinês de falar
// da família (Lição 5 do 体验汉语·生活篇). Paralela ao fio `meitian` (o tambor de cada dia).
// Só dados (T-06). Flags `jiaren:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sū Jìng (莲湖路): a encomenda da mãe do Lǎo Bái; o herói liga e deixa o recado.
  const sujing_jiaren: DialogNode = {
    curriculo: ['zh.can.telefonar', 'zh.can.deixar-recado'],
    lines: [
      diz('sujing', {
        A1: ['你好！又一个快递。', '«Nǐ hǎo! Yòu yí gè kuàidì!» Olá! Outra encomenda.'],
        A2: ['你好！你看，又一个快递。', 'Olá! Olha, outra encomenda.'],
        B1: ['你好！你看，我这儿还有一个快递，没送出去。', 'Olá! Olha, ainda tenho uma encomenda aqui que não consegui entregar.'],
      }),
      diz('sujing', {
        A1: ['这是老白的。他妈妈给的。', '«Zhè shì Lǎo Bái de. Tā māma gěi de.» É do Lǎo Bái. A mãe dele deu.'],
        A2: ['这是老白的快递，他妈妈给的。', 'Esta encomenda é do Lǎo Bái; a mãe dele mandou.'],
        B1: ['这是老白的快递，他妈妈给的，里面东西不少。', 'Esta encomenda é do Lǎo Bái; a mãe dele mandou, e tem bastante coisa dentro.'],
      }),
      diz('sujing', {
        A1: ['他不接电话。你打，好吗？', '«Tā bù jiē diànhuà. Nǐ dǎ, hǎo ma?» Ele não atende. Você liga, pode ser?'],
        A2: ['我打了，他不接电话。你用我的手机打，好吗？', 'Eu liguei, ele não atende. Liga do meu celular, pode ser?'],
        B1: ['我打了好几次，他都不接。你用我的手机打，好吗？', 'Liguei várias vezes e ele não atende. Liga do meu celular, pode ser?'],
      }),
      diz('sujing', {
        A1: ['我的手机，给你。', '«Wǒ de shǒujī, gěi nǐ.» Meu celular, para você.'],
        A2: ['给，我的手机。他的电话在这里。', 'Toma, meu celular. O número dele está aqui.'],
        B1: ['给，我的手机。他的电话在这儿，你打吧。', 'Toma, meu celular. O número dele está aqui; pode ligar.'],
      }),
    ],
    choices: [
      { // errada: ordem das palavras trocada (他给我请打电话); ela reformula com a forma certa
        de: por('他给我请打电话。', '他给我请打电话，谢谢。', '我想说：他给我请打电话。'),
        pt: por('«Tā gěi wǒ qǐng dǎ diànhuà.» Ele me por favor liga.', 'Ele me por favor liga, obrigado.', 'Quero dizer: ele me por favor liga.'), ok: false,
        reply: [diz('sujing', {
          A1: ['请？你说：请他给我打电话。', '«Qǐng? Nǐ shuō: qǐng tā gěi wǒ dǎ diànhuà.» "Por favor"? Diga: peça para ele me ligar.'],
          A2: ['不对，不对。你说：请他给我打电话。', 'Não, não. Diga: peça para ele me ligar.'],
          B1: ['还不对！我们说：请他给我打电话。', 'Ainda não! A gente diz: peça para ele me ligar.'],
        })],
      },
      { // curiosidade: onde está o Lǎo Bái (e a姐姐 dele); o herói diz 请等一下
        de: por('请等一下，老白在哪儿？', '请等一下，老白在哪儿？他的店呢？', '请等一下。老白在哪儿？他姐姐呢？'),
        pt: por('«Qǐng děng yíxià, Lǎo Bái zài nǎr?» Espere um pouco. Onde está o Lǎo Bái?', 'Espere um pouco. Onde está o Lǎo Bái? E a loja dele?', 'Espere um pouco. Onde está o Lǎo Bái? E a irmã dele?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['他在北院门。他姐姐在化觉巷。', '«Tā zài Běiyuànmén. Tā jiějie zài Huàjuéxiàng.» Ele está na Beiyuanmen. A irmã dele está na Huajuexiang.'],
          A2: ['他的店在北院门。他姐姐杨阿姨在化觉巷。', 'A loja dele fica na Beiyuanmen. A irmã dele, Yáng Āyí, fica na Huajuexiang.'],
          B1: ['他的店在北院门，肉夹馍那家。他姐姐杨阿姨在化觉巷，做皮影。', 'A loja dele fica na Beiyuanmen, a de 肉夹馍. A irmã dele, Yáng Āyí, fica na Huajuexiang e faz 皮影.'],
        })],
      },
      { // certa: o recado na boca do herói; grava a flag que abre o fio
        de: por('请他给我打电话。', '请他给我打电话，谢谢。', '老白，请他给我打电话，我今天再来。'),
        pt: por('«Qǐng tā gěi wǒ dǎ diànhuà.» Peça para ele me ligar.', 'Peça para ele me ligar, obrigado.', 'Lǎo Bái, peça para ele me ligar; eu volto hoje.'), ok: true,
        producoes: por(
          ['请他给我打电话。', '请他给我打电话，谢谢。', '老白，请他给我打电话。'],
          ['请他给我打电话。', '请他给我打电话，谢谢。', '老白，请他给我打电话，我再送来。'],
          ['请他给我打电话。', '老白，请他给我打电话。', '请他给我打电话，谢谢。'],
        ),
        set: ['jiaren:recado'], reward: { xp: 10, friend: 'Sū Jìng', stat: { cultura: 1 } }, rewardOnce: 'jiaren:recado:xp', effect: 'fechar',
        reply: [diz('sujing', {
          A1: ['好！你去北院门，告诉他！', '«Hǎo! Nǐ qù Běiyuànmén, gàosu tā!» Boa! Vá à Beiyuanmen e conte a ele!'],
          A2: ['好！你去北院门告诉他，我再送过去。', 'Boa! Vá à Beiyuanmen contar a ele; eu levo a encomenda depois.'],
          B1: ['好！麻烦你去北院门告诉他，我再送过去。', 'Boa! Por favor, vá à Beiyuanmen contar a ele; eu levo a encomenda depois.'],
        })],
      },
    ],
  }

  // 2. Lǎo Bái (barraca na Beiyuanmen): atendeu o telefone; a família dele (你家有几口人, 爸爸, 妈妈, 姐姐).
  const laobai_jiaren: DialogNode = {
    curriculo: ['zh.can.falar-da-familia', 'zh.gram.you-ter'],
    lines: [
      diz('laobai', {
        A1: ['你好！我的手机！', '«Nǐ hǎo! Wǒ de shǒujī!» Olá! Meu celular!'],
        A2: ['你好！我的手机在这里！', 'Olá! Meu celular está aqui!'],
        B1: ['你好！我的手机在这儿，我在忙。', 'Olá! Meu celular está aqui; eu estava ocupado.'],
      }),
      diz('laobai', {
        A1: ['苏静给我打电话了！', '«Sū Jìng gěi wǒ dǎ diànhuà le!» A Sū Jìng me ligou!'],
        A2: ['苏静给我打电话了，我收到了！', 'A Sū Jìng me ligou; eu recebi o recado!'],
        B1: ['苏静给我打电话了，我收到了。麻烦你过来！', 'A Sū Jìng me ligou; eu recebi o recado. Obrigado por vir até aqui!'],
      }),
      diz('laobai', {
        A1: ['快递？我妈妈给的！', '«Kuàidì? Wǒ māma gěi de!» Encomenda? Da minha mãe!'],
        A2: ['快递是我妈妈给的！她真好。', 'A encomenda é da minha mãe! Ela é ótima.'],
        B1: ['快递是我妈妈给的！她最好，什么都想着我们。', 'A encomenda é da minha mãe! Ela é a melhor; pensa em tudo para nós.'],
      }),
      diz('laobai', {
        A1: ['我家有四个人。', '«Wǒ jiā yǒu sì gè rén.» Minha família tem quatro pessoas.'],
        A2: ['我家有四个人：爸爸、妈妈、姐姐和我。', 'Minha família tem quatro pessoas: pai, mãe, irmã mais velha e eu.'],
        B1: ['我家有四个人：爸爸、妈妈、姐姐和我。姐姐最大，我最小。', 'Minha família tem quatro pessoas: pai, mãe, irmã mais velha e eu. A irmã é a mais velha; eu sou o mais novo.'],
      }),
      diz('laobai', {
        A1: ['爸爸、妈妈、姐姐和我。', '«Bàba, māma, jiějie hé wǒ.» Pai, mãe, irmã mais velha e eu.'],
        A2: ['姐姐在化觉巷，她做皮影。', 'Minha irmã fica na Huajuexiang; ela faz 皮影.'],
        B1: ['姐姐在化觉巷做皮影，你认识吧？', 'Minha irmã faz 皮影 na Huajuexiang; você a conhece, né?'],
      }),
      // eco do outro fio: o tambor de cada dia (flag própria, nunca as antigas)
      diz('laobai', {
        A1: ['阿强想每天打鼓？好！', '«Ā Qiáng xiǎng měitiān dǎ gǔ? Hǎo!» O Ā Qiáng quer tocar tambor todo dia? Boa!'],
        A2: ['阿强想每天早上打鼓？太好了！', 'O Ā Qiáng quer tocar tambor toda manhã? Que demais!'],
        B1: ['阿强想每天早上七点打鼓？太好了，鼓楼天天打鼓！', 'O Ā Qiáng quer tocar tambor às sete toda manhã? Que demais; a Torre do Tambor vai ter tambor todo dia!'],
      }, 'meitian:aqiang'),
    ],
    choices: [
      { // errada: o herói responde da própria família em vez de perguntar; ele reformula com a pergunta certa
        de: por('我家有四个人。', '我家也有四个人。', '我家也有四个人，爸爸、妈妈和我。'),
        pt: por('«Wǒ jiā yǒu sì gè rén.» Minha família tem quatro pessoas.', 'Minha família também tem quatro pessoas.', 'Minha família também tem quatro pessoas: pai, mãe e eu.'), ok: false,
        reply: [diz('laobai', {
          A1: ['问我家？你说：你家有几口人？', '«Wèn wǒ jiā? Nǐ shuō: nǐ jiā yǒu jǐ kǒu rén?» Pergunta da minha? Diga: quantas pessoas tem sua família?'],
          A2: ['你想问我家吧？你说：你家有几口人？', 'Você quer perguntar da minha, né? Diga: quantas pessoas tem sua família?'],
          B1: ['你是想问我家吧？我们这样问：你家有几口人？', 'Você quer perguntar da minha, né? A gente pergunta assim: quantas pessoas tem sua família?'],
        })],
      },
      { // curiosidade: 没有 na boca do herói (有/没有)
        de: por('你没有哥哥吗？', '你没有哥哥吗？姐姐最大？', '你没有哥哥吗？你姐姐最大，对不对？'),
        pt: por('«Nǐ méiyǒu gēge ma?» Você não tem irmão mais velho?', 'Você não tem irmão mais velho? A irmã é a mais velha?', 'Você não tem irmão mais velho? Sua irmã é a mais velha, certo?'), ok: true, info: true,
        reply: [diz('laobai', {
          A1: ['没有！姐姐最大，我最小。', '«Méiyǒu! Jiějie zuì dà, wǒ zuì xiǎo.» Não tenho! A irmã é a mais velha; eu sou o mais novo.'],
          A2: ['没有！姐姐最大，我最小。她做皮影。', 'Não tenho! A irmã é a mais velha; eu sou o mais novo. Ela faz 皮影.'],
          B1: ['没有！姐姐最大，我最小。她在化觉巷做皮影，做得很好。', 'Não tenho! A irmã é a mais velha; eu sou o mais novo. Ela faz 皮影 na Huajuexiang, e faz muito bem.'],
        })],
      },
      { // certa: a pergunta da família; grava a flag e manda à irmã
        de: por('你家有几口人？', '你家有几口人？都有谁？', '你家有几口人？爸爸妈妈都在西安吗？'),
        pt: por('«Nǐ jiā yǒu jǐ kǒu rén?» Quantas pessoas tem sua família?', 'Quantas pessoas tem sua família? Quem são?', 'Quantas pessoas tem sua família? Seu pai e sua mãe estão em Xi\'an?'), ok: true,
        producoes: por(
          ['你家有几口人？', '你家有几口人？都有谁？', '老白，你家有几口人？'],
          ['你家有几口人？', '你家有几口人？都有谁？', '老白，你家有几口人？爸爸妈妈呢？'],
          ['你家有几口人？', '老白，你家有几口人？', '你家有几口人？爸爸妈妈都在西安吗？'],
        ),
        set: ['jiaren:laobai'], reward: { xp: 10, friend: 'Lǎo Bái', stat: { cultura: 1 } }, rewardOnce: 'jiaren:laobai:xp', effect: 'fechar',
        reply: [diz('laobai', {
          A1: ['四个人！去化觉巷，告诉我姐姐！', '«Sì gè rén! Qù Huàjuéxiàng, gàosu wǒ jiějie!» Quatro pessoas! Vá à Huajuexiang e conte à minha irmã!'],
          A2: ['四个人！麻烦你去化觉巷，告诉我姐姐杨阿姨！', 'Quatro pessoas! Por favor, vá à Huajuexiang contar à minha irmã, Yáng Āyí!'],
          B1: ['四个人！麻烦你去化觉巷告诉我姐姐，妈妈给的快递，她也有份！', 'Quatro pessoas! Por favor, vá à Huajuexiang contar à minha irmã: a encomenda da mãe tem parte dela também!'],
        })],
      },
    ],
  }

  // 3. Yáng Āyí (loja de 皮影 na 化觉巷): a irmã espera a encomenda da mãe; família e fecho do fio.
  const yangayi_jiaren: DialogNode = {
    curriculo: ['zh.can.falar-da-familia', 'zh.gram.you-ter'],
    lines: [
      diz('yangayi', {
        A1: ['你好！来看看皮影！', '«Nǐ hǎo! Lái kànkan píyǐng!» Olá! Venha ver os 皮影!'],
        A2: ['你好！又来看皮影了？', 'Olá! Veio ver os 皮影 de novo?'],
        B1: ['你好！又来看皮影了？今天想看看什么？', 'Olá! Veio ver os 皮影 de novo? O que quer ver hoje?'],
      }),
      diz('yangayi', {
        A1: ['老白？我是他姐姐。', '«Lǎo Bái? Wǒ shì tā jiějie.» Lǎo Bái? Sou a irmã mais velha dele.'],
        A2: ['老白是我弟弟，我是他姐姐。', 'O Lǎo Bái é meu irmão mais novo; sou a irmã mais velha dele.'],
        B1: ['老白是我弟弟，我是他姐姐。你从北院门来？', 'O Lǎo Bái é meu irmão mais novo; sou a irmã mais velha dele. Você vem da Beiyuanmen?'],
      }),
      // eco do outro fio: a dor de cabeça do Ā Qiáng (flag própria)
      diz('yangayi', {
        A1: ['阿强头疼？多喝热水！', '«Ā Qiáng tóu téng? Duō hē rè shuǐ!» O Ā Qiáng está com dor de cabeça? Beba muita água quente!'],
        A2: ['阿强头疼？何姐说，多喝热水！', 'O Ā Qiáng está com dor de cabeça? A Hé Jiě disse: beba muita água quente!'],
        B1: ['阿强头疼？何姐给了他药，多喝热水！', 'O Ā Qiáng está com dor de cabeça? A Hé Jiě deu remédio a ele: beba muita água quente!'],
      }, 'meitian:hejie'),
      diz('yangayi', {
        A1: ['我妈妈给的快递，到了吗？', '«Wǒ māma gěi de kuàidì, dào le ma?» A encomenda que minha mãe mandou, chegou?'],
        A2: ['我妈妈给的快递到了吗？老白收到了吗？', 'A encomenda que minha mãe mandou chegou? O Lǎo Bái recebeu?'],
        B1: ['我妈妈给的快递到了吗？老白收到了吗？里面有什么？', 'A encomenda que minha mãe mandou chegou? O Lǎo Bái recebeu? O que tem dentro?'],
      }),
    ],
    choices: [
      { // errada: o pronome trocado (tua encomenda em vez da encomenda da mãe); ela reformula
        de: por('老白收到了你的快递。', '老白收到了你的快递，对吧？', '我想说：老白收到了你的快递。'),
        pt: por('«Lǎo Bái shōudào le nǐ de kuàidì.» O Lǎo Bái recebeu a sua encomenda.', 'O Lǎo Bái recebeu a sua encomenda, certo?', 'Quero dizer: o Lǎo Bái recebeu a sua encomenda.'), ok: false,
        reply: [
          diz('yangayi', {
            A1: ['我的？不，是妈妈给的。', '«Wǒ de? Bù, shì māma gěi de.» Minha? Não, foi a mãe que mandou.'],
            A2: ['我的？不对，是妈妈给的。', 'Minha? Não; foi a mãe que mandou.'],
            B1: ['我的？不对，是妈妈给的，我们俩的。', 'Minha? Não; foi a mãe que mandou, para nós dois.'],
          }),
          diz('yangayi', {
            A1: ['说：老白收到了你妈妈的快递。', '«Shuō: Lǎo Bái shōudào le nǐ māma de kuàidì.» Diga: o Lǎo Bái recebeu a encomenda da sua mãe.'],
            A2: ['你说：老白收到了你妈妈的快递。', 'Diga: o Lǎo Bái recebeu a encomenda da sua mãe.'],
            B1: ['你说：老白收到了你妈妈的快递。', 'Diga: o Lǎo Bái recebeu a encomenda da sua mãe.'],
          }),
        ],
      },
      { // curiosidade: a família dela (a mesma pergunta, noutra boca)
        de: por('你家有几口人？', '你家有几口人？都有谁？', '你家有几口人？老白是你弟弟吗？'),
        pt: por('«Nǐ jiā yǒu jǐ kǒu rén?» Quantas pessoas tem sua família?', 'Quantas pessoas tem sua família? Quem são?', 'Quantas pessoas tem sua família? O Lǎo Bái é seu irmão mais novo?'), ok: true, info: true,
        reply: [diz('yangayi', {
          A1: ['四个人：爸爸、妈妈、老白和我。', '«Sì gè rén: bàba, māma, Lǎo Bái hé wǒ.» Quatro pessoas: pai, mãe, Lǎo Bái e eu.'],
          A2: ['四个人：爸爸、妈妈、老白和我。我没有哥哥。', 'Quatro pessoas: pai, mãe, Lǎo Bái e eu. Não tenho irmão mais velho.'],
          B1: ['四个人：爸爸、妈妈、老白和我。我没有哥哥，老白最小。', 'Quatro pessoas: pai, mãe, Lǎo Bái e eu. Não tenho irmão mais velho; o Lǎo Bái é o mais novo.'],
        })],
      },
      { // certa: a encomenda chegou; grava a flag final do fio
        de: por('到了！老白收到了。', '老白收到了你妈妈的快递。', '你妈妈给的快递，老白收到了！'),
        pt: por('«Dào le! Lǎo Bái shōudào le.» Chegou! O Lǎo Bái recebeu.', 'O Lǎo Bái recebeu a encomenda da sua mãe.', 'A encomenda que sua mãe mandou, o Lǎo Bái recebeu!'), ok: true,
        producoes: por(
          ['到了！老白收到了。', '老白收到了你妈妈的快递。', '你妈妈给的快递，老白收到了！'],
          ['到了！老白收到了。', '老白收到了你妈妈的快递。', '你妈妈给的快递到了，老白收到了！'],
          ['到了！老白收到了。', '老白收到了你妈妈的快递。', '你妈妈给的快递，老白收到了，她也有份！'],
        ),
        set: ['jiaren:yangayi'], reward: { xp: 20, friend: 'Yáng Āyí', stat: { cultura: 1 } }, rewardOnce: 'jiaren:yangayi:xp', effect: 'fechar',
        reply: [diz('yangayi', {
          A1: ['太好了！我妈妈最好！', '«Tài hǎo le! Wǒ māma zuì hǎo!» Que demais! Minha mãe é a melhor!'],
          A2: ['太好了！我妈妈最好。老白是我弟弟，我没有哥哥。', 'Que demais! Minha mãe é a melhor. O Lǎo Bái é meu irmão mais novo; não tenho irmão mais velho.'],
          B1: ['太好了！我妈妈最好。老白是我弟弟，我没有哥哥。你呢？你家有几口人？', 'Que demais! Minha mãe é a melhor. O Lǎo Bái é meu irmão mais novo; não tenho irmão mais velho. E você? Quantas pessoas tem sua família?'],
        })],
      },
    ],
  }

  return { sujing_jiaren, laobai_jiaren, yangayi_jiaren }
}

export const JIAREN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando a Sū Jìng já entregou a encomenda do herói (sujing:kuaidi). */
export const FIO_JIAREN: Fio = {
  id: 'jiaren', titulo: 'A encomenda da mãe', abre: 'sujing:kuaidi',
  etapas: [
    { feito: 'jiaren:recado', objetivo: 'Ajude a Sū Jìng: deixe um recado para o Lǎo Bái', onde: 'Sū Jìng, na 莲湖路, atrás do largo norte da Torre do Tambor' },
    { feito: 'jiaren:laobai', objetivo: 'Conte ao Lǎo Bái que a Sū Jìng ligou e pergunte da família dele', onde: 'barraca do Lǎo Bái, na Beiyuanmen, junto à boca da viela 化觉巷' },
    { feito: 'jiaren:yangayi', objetivo: 'Avise a Yáng Āyí que a encomenda da mãe dela chegou', onde: 'loja de 皮影 da Yáng Āyí, na viela 化觉巷' },
  ],
}
