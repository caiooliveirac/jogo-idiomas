// Missão "A encomenda da mãe" (fio `jiaren` do caderno; issue #484). Gancho: a Sū Jìng (sujing_kuaidi) já
// procurava o Lǎo Bái ao telefone; agora tem outra encomenda, da mãe dele, e ele não atende. Quem atende é a
// irmã dele e o herói deixa o recado (请他给我打电话, Lição 6); depois procura a Fāng Lì (fangli_shouji, que
// consertou o celular do Lǎo Bái e tem o número) e fecha com o Liú Shīfu (liushifu_chuzuche, que conhece a mãe do Lǎo Bái e leva a encomenda).
// Fato real: no bairro muçulmano de Xi'an todo mundo se conhece — a Fāng Lì conserta celulares na 北广济街 e o
// Liú Shīfu espera passageiro no 站前街, junto à saída do 西安站. 你家有几口人 / 爸爸 / 妈妈 / 没有哥哥 são o
// jeito chinês de falar da família (Lição 5 do 体验汉语·生活篇). Paralela ao fio `meitian` (o tambor de cada dia).
// Moradores com ficha de conversa livre (laobai, laoma, xiaoyun, yangayi) ficam de nó único: por isso o fio
// passa pela Sū Jìng, pela Fāng Lì e pelo Liú Shīfu, que não têm ficha.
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
        A1: ['你好！又一个快递。', '«Nǐ hǎo! Yòu yí gè kuàidì.» Olá! Outra encomenda.'],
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
        A1: ['我的手机，给你。他姐姐接电话了！', '«Wǒ de shǒujī, gěi nǐ. Tā jiějie jiē diànhuà le!» Meu celular, para você. A irmã dele atendeu!'],
        A2: ['给，我的手机。他姐姐接电话了，你说吧。', 'Toma, meu celular. A irmã dele atendeu; fale você.'],
        B1: ['给，我的手机。是他姐姐接的，你跟她说吧。', 'Toma, meu celular. Quem atendeu foi a irmã dele; fale com ela.'],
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
      { // curiosidade: ao telefone com a irmã, o herói pede um instante e pergunta por ele (请等一下、喂、…在吗); ela diz onde procurar
        de: por('请等一下。喂，老白在吗？', '请等一下。喂，你好！老白在吗？', '请等一下。喂，你好！请问老白在吗？'),
        pt: por('«Qǐng děng yíxià. Wéi, Lǎo Bái zài ma?» Espere um pouco. Alô, o Lǎo Bái está?', 'Espere um pouco. Alô, olá! O Lǎo Bái está?', 'Espere um pouco. Alô, olá! Por favor, o Lǎo Bái está?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['不在。他姐姐说：问方丽！', '«Bú zài. Tā jiějie shuō: wèn Fāng Lì!» Não está. A irmã dele diz: pergunte à Fāng Lì!'],
          A2: ['不在。他姐姐说：老白的手机是方丽修的，问她！', 'Não está. A irmã dele diz: quem consertou o celular do Lǎo Bái foi a Fāng Lì; pergunte a ela!'],
          B1: ['不在。他姐姐说：老白的手机是方丽修的，你去北广济街问她。', 'Não está. A irmã dele diz: quem consertou o celular do Lǎo Bái foi a Fāng Lì; vá perguntar a ela na 北广济街.'],
        })],
      },
      { // certa: o recado na boca do herói; grava a flag que abre o fio
        de: por('请他给我打电话。', '请他给我打电话，谢谢。', '他不在吗？那请他给我打电话，谢谢。'),
        pt: por('«Qǐng tā gěi wǒ dǎ diànhuà.» Peça para ele me ligar.', 'Peça para ele me ligar, obrigado.', 'Ele não está? Então peça para ele me ligar, obrigado.'), ok: true,
        producoes: por(
          ['请他给我打电话，谢谢。', '喂，请他给我打电话。', '你好，请他给我打电话。'],
          ['请他给我打电话。', '喂，请他给我打电话。', '喂，请他给我打电话，谢谢。'],
          ['请他给我打电话。', '喂，请他给我打电话。', '那请他给我打电话。'],
        ),
        set: ['jiaren:recado'], reward: { xp: 10, friend: 'Sū Jìng', stat: { cultura: 1 } }, rewardOnce: 'jiaren:recado:xp', effect: 'fechar',
        reply: [diz('sujing', {
          A1: ['好！你去找方丽！', '«Hǎo! Nǐ qù zhǎo Fāng Lì!» Boa! Vá procurar a Fāng Lì!'],
          A2: ['好！老白的手机是方丽修的，你去问她。', 'Boa! Quem consertou o celular do Lǎo Bái foi a Fāng Lì; vá perguntar a ela.'],
          B1: ['好！麻烦你去北广济街找方丽，老白的手机是她修的，她有他的电话。', 'Boa! Por favor, vá à 北广济街 procurar a Fāng Lì; o celular do Lǎo Bái foi ela que consertou e ela tem o número dele.'],
        })],
      },
    ],
  }

  // 2. Fāng Lì (北广济街): consertou o celular do Lǎo Bái; a família dela (你家有几口人, 爸爸, 妈妈, 没有).
  const fangli_jiaren: DialogNode = {
    curriculo: ['zh.can.falar-da-familia', 'zh.gram.you-ter'],
    lines: [
      diz('fangli', {
        A1: ['你好！我是方丽。', '«Nǐ hǎo! Wǒ shì Fāng Lì.» Olá! Sou a Fāng Lì.'],
        A2: ['你好！我是方丽，我修手机。', 'Olá! Sou a Fāng Lì; conserto celulares.'],
        B1: ['你好！我是方丽，在这条街修手机。你修手机吗？', 'Olá! Sou a Fāng Lì; conserto celulares nesta rua. Você quer consertar um celular?'],
      }),
      diz('fangli', {
        A1: ['老白的手机？我修的！', '«Lǎo Bái de shǒujī? Wǒ xiū de!» O celular do Lǎo Bái? Fui eu que consertei!'],
        A2: ['老白的手机是我修的，他的电话我有。', 'O celular do Lǎo Bái fui eu que consertei; tenho o número dele.'],
        B1: ['老白的手机是我修的。他的电话我有，我给他打电话。', 'O celular do Lǎo Bái fui eu que consertei. Tenho o número dele; eu ligo para ele.'],
      }),
      diz('fangli', {
        A1: ['快递？他妈妈给的！', '«Kuàidì? Tā māma gěi de!» Encomenda? Da mãe dele!'],
        A2: ['快递是他妈妈给的！他妈妈真好。', 'A encomenda é da mãe dele! A mãe dele é ótima.'],
        B1: ['快递是他妈妈给的！他妈妈最好，什么都想着他。', 'A encomenda é da mãe dele! A mãe dele é a melhor; pensa em tudo para ele.'],
      }),
      diz('fangli', {
        A1: ['我家有三个人。', '«Wǒ jiā yǒu sān gè rén.» Minha família tem três pessoas.'],
        A2: ['我家有三个人：爸爸、妈妈和我。', 'Minha família tem três pessoas: pai, mãe e eu.'],
        B1: ['我家有三个人：爸爸、妈妈和我。我没有哥哥，也没有姐姐。', 'Minha família tem três pessoas: pai, mãe e eu. Não tenho irmão mais velho nem irmã mais velha.'],
      }),
      diz('fangli', {
        A1: ['爸爸、妈妈和我。', '«Bàba, māma hé wǒ.» Pai, mãe e eu.'],
        A2: ['我没有哥哥，也没有姐姐。', 'Não tenho irmão mais velho nem irmã mais velha.'],
        B1: ['爸爸、妈妈和我。刘师傅认识老白的妈妈。', 'Pai, mãe e eu. O Liú Shīfu conhece a mãe do Lǎo Bái.'],
      }),
      // eco do outro fio: o tambor de cada dia (flag própria, nunca as antigas)
      diz('fangli', {
        A1: ['阿强想每天打鼓？好！', '«Ā Qiáng xiǎng měitiān dǎ gǔ? Hǎo!» O Ā Qiáng quer tocar tambor todo dia? Boa!'],
        A2: ['阿强想每天早上打鼓？太好了！', 'O Ā Qiáng quer tocar tambor toda manhã? Que demais!'],
        B1: ['阿强想每天早上七点打鼓？太好了，鼓楼天天打鼓！', 'O Ā Qiáng quer tocar tambor às sete toda manhã? Que demais; a Torre do Tambor vai ter tambor todo dia!'],
      }, 'meitian:aqiang'),
    ],
    choices: [
      { // errada: o herói responde da própria família em vez de perguntar; ela reformula com a pergunta certa
        de: por('我家有三个人。', '我家也有三个人。', '我家也有三个人，爸爸、妈妈和我。'),
        pt: por('«Wǒ jiā yǒu sān gè rén.» Minha família tem três pessoas.', 'Minha família também tem três pessoas.', 'Minha família também tem três pessoas: pai, mãe e eu.'), ok: false,
        reply: [diz('fangli', {
          A1: ['问我家？你说：你家有几口人？', '«Wèn wǒ jiā? Nǐ shuō: nǐ jiā yǒu jǐ kǒu rén?» Pergunta da minha? Diga: quantas pessoas tem sua família?'],
          A2: ['你想问我家吧？你说：你家有几口人？', 'Você quer perguntar da minha, né? Diga: quantas pessoas tem sua família?'],
          B1: ['你是想问我家吧？我们这样问：你家有几口人？', 'Você quer perguntar da minha, né? A gente pergunta assim: quantas pessoas tem sua família?'],
        })],
      },
      { // curiosidade: 没有 na boca do herói (有/没有)
        de: por('你没有哥哥吗？', '你没有哥哥吗？也没有姐姐？', '你没有哥哥吗？你姐姐也没有，对不对？'),
        pt: por('«Nǐ méiyǒu gēge ma?» Você não tem irmão mais velho?', 'Você não tem irmão mais velho? Nem irmã mais velha?', 'Você não tem irmão mais velho? Nem irmã mais velha, certo?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['没有！爸爸、妈妈和我。', '«Méiyǒu! Bàba, māma hé wǒ.» Não tenho! Pai, mãe e eu.'],
          A2: ['没有！我家三个人：爸爸、妈妈和我。', 'Não tenho! Minha família tem três pessoas: pai, mãe e eu.'],
          B1: ['没有！我家三个人：爸爸、妈妈和我。老白家不一样，他姐姐在化觉巷。', 'Não tenho! Minha família tem três pessoas: pai, mãe e eu. A família do Lǎo Bái é diferente; a irmã dele fica na 化觉巷.'],
        })],
      },
      { // certa: a pergunta da família; grava a flag e manda ao Liú Shīfu
        de: por('你家有几口人？', '你家有几口人？都有谁？', '你家有几口人？爸爸妈妈都在西安吗？'),
        pt: por('«Nǐ jiā yǒu jǐ kǒu rén?» Quantas pessoas tem sua família?', 'Quantas pessoas tem sua família? Quem são?', 'Quantas pessoas tem sua família? Seu pai e sua mãe estão em Xi\'an?'), ok: true,
        producoes: por(
          ['你家有几口人？都有谁？', '方丽，你家有几口人？', '请问，你家有几口人？'],
          ['你家有几口人？', '方丽，你家有几口人？', '方丽，你家有几口人？爸爸妈妈呢？'],
          ['你家有几口人？', '方丽，你家有几口人？', '你家有几口人？都有谁？'],
        ),
        set: ['jiaren:fangli'], reward: { xp: 10, friend: 'Fāng Lì', stat: { cultura: 1 } }, rewardOnce: 'jiaren:fangli:xp', effect: 'fechar',
        reply: [diz('fangli', {
          A1: ['三个人！你去找刘师傅！', '«Sān gè rén! Nǐ qù zhǎo Liú Shīfu!» Três pessoas! Vá procurar o Liú Shīfu!'],
          A2: ['三个人！刘师傅认识老白的妈妈，他去送快递。', 'Três pessoas! O Liú Shīfu conhece a mãe do Lǎo Bái; ele leva a encomenda.'],
          B1: ['三个人！麻烦你去找刘师傅，他认识老白的妈妈，他送快递去。', 'Três pessoas! Por favor, vá procurar o Liú Shīfu; ele conhece a mãe do Lǎo Bái e leva a encomenda.'],
        })],
      },
    ],
  }

  // 3. Liú Shīfu (站前街): conhece a mãe do Lǎo Bái e leva a encomenda; a família do Lǎo Bái e a do herói.
  const liushifu_jiaren: DialogNode = {
    curriculo: ['zh.can.falar-da-familia'],
    lines: [
      diz('liushifu', {
        A1: ['你好！我是刘师傅。', '«Nǐ hǎo! Wǒ shì Liú Shīfu.» Olá! Sou o Liú Shīfu.'],
        A2: ['你好！我是刘师傅，我开车。', 'Olá! Sou o Liú Shīfu; dirijo.'],
        B1: ['你好！我是刘师傅，在火车站这儿开车。你去哪儿？', 'Olá! Sou o Liú Shīfu; dirijo aqui na estação. Aonde você vai?'],
      }),
      diz('liushifu', {
        A1: ['老白的妈妈？好朋友！', '«Lǎo Bái de māma? Hǎo péngyou!» A mãe do Lǎo Bái? Boa amiga!'],
        A2: ['老白的妈妈我认识，她人很好。', 'Conheço a mãe do Lǎo Bái; ela é muito boa.'],
        B1: ['老白的妈妈我认识，她人很好。快递给我，我送过去！', 'Conheço a mãe do Lǎo Bái; ela é muito boa. Me dê a encomenda; eu levo!'],
      }),
      diz('liushifu', {
        A1: ['老白家：爸爸、妈妈、姐姐、老白。', '«Lǎo Bái jiā: bàba, māma, jiějie, Lǎo Bái.» A família do Lǎo Bái: pai, mãe, irmã mais velha, Lǎo Bái.'],
        A2: ['老白家四个人：爸爸、妈妈、姐姐和老白。', 'A família do Lǎo Bái tem quatro pessoas: pai, mãe, irmã mais velha e Lǎo Bái.'],
        B1: ['老白家四个人：爸爸、妈妈、姐姐和老白。姐姐在化觉巷做皮影。', 'A família do Lǎo Bái tem quatro pessoas: pai, mãe, irmã mais velha e Lǎo Bái. A irmã faz 皮影 na 化觉巷.'],
      }),
      // eco do outro fio: a dor de cabeça do Ā Qiáng (flag própria)
      diz('liushifu', {
        A1: ['阿强头疼？多喝热水！', '«Ā Qiáng tóu téng? Duō hē rè shuǐ!» O Ā Qiáng está com dor de cabeça? Beba muita água quente!'],
        A2: ['阿强头疼？何姐说，多喝热水！', 'O Ā Qiáng está com dor de cabeça? A Hé Jiě disse: beba muita água quente!'],
        B1: ['阿强头疼？何姐给了他药，多喝热水！', 'O Ā Qiáng está com dor de cabeça? A Hé Jiě deu remédio a ele: beba muita água quente!'],
      }, 'meitian:hejie'),
    ],
    choices: [
      { // errada: o pronome trocado (minha encomenda em vez da do Lǎo Bái); ele reformula
        de: por('这是我的快递。', '这是我的快递，对吧？', '我想说：这是我的快递。'),
        pt: por('«Zhè shì wǒ de kuàidì.» Esta é a minha encomenda.', 'Esta é a minha encomenda, certo?', 'Quero dizer: esta é a minha encomenda.'), ok: false,
        reply: [
          diz('liushifu', {
            A1: ['你的？不，是老白的。', '«Nǐ de? Bù, shì Lǎo Bái de.» Sua? Não, é do Lǎo Bái.'],
            A2: ['你的？不对，是老白的快递。', 'Sua? Não; é a encomenda do Lǎo Bái.'],
            B1: ['你的？不对，是老白的快递，他妈妈给的。', 'Sua? Não; é a encomenda do Lǎo Bái, que a mãe dele mandou.'],
          }),
          diz('liushifu', {
            A1: ['说：这是老白的快递。', '«Shuō: zhè shì Lǎo Bái de kuàidì.» Diga: esta é a encomenda do Lǎo Bái.'],
            A2: ['你说：这是老白的快递。', 'Diga: esta é a encomenda do Lǎo Bái.'],
            B1: ['你说：这是老白的快递。', 'Diga: esta é a encomenda do Lǎo Bái.'],
          }),
        ],
      },
      { // curiosidade: a família dele (a mesma pergunta, noutra boca)
        de: por('你家有几口人？', '你家有几口人？都有谁？', '你家有几口人？你爸爸妈妈也在西安吗？'),
        pt: por('«Nǐ jiā yǒu jǐ kǒu rén?» Quantas pessoas tem sua família?', 'Quantas pessoas tem sua família? Quem são?', 'Quantas pessoas tem sua família? Seu pai e sua mãe também estão em Xi\'an?'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['我家有四个人。', '«Wǒ jiā yǒu sì gè rén.» Minha família tem quatro pessoas.'],
          A2: ['我家有四个人：爸爸、妈妈、哥哥和我。', 'Minha família tem quatro pessoas: pai, mãe, irmão mais velho e eu.'],
          B1: ['我家有四个人：爸爸、妈妈、哥哥和我。我没有姐姐。', 'Minha família tem quatro pessoas: pai, mãe, irmão mais velho e eu. Não tenho irmã mais velha.'],
        })],
      },
      { // certa: a encomenda do Lǎo Bái; grava a flag final do fio
        de: por('这是老白的快递。', '这是老白的快递，他妈妈给的。', '这是老白的快递，他妈妈给的，麻烦你送过去。'),
        pt: por('«Zhè shì Lǎo Bái de kuàidì.» Esta é a encomenda do Lǎo Bái.', 'Esta é a encomenda do Lǎo Bái; a mãe dele mandou.', 'Esta é a encomenda do Lǎo Bái, que a mãe dele mandou; por favor, leve.'), ok: true,
        producoes: por(
          ['老白的快递，他妈妈给的。', '这是老白的快递，麻烦你送过去。', '这是老白的快递，谢谢！'],
          ['这是老白的快递。', '老白的快递，他妈妈给的。', '这是老白的快递，他妈妈给的，麻烦你送。'],
          ['这是老白的快递。', '老白的快递，他妈妈给的。', '这是老白的快递，麻烦你送过去，谢谢。'],
        ),
        set: ['jiaren:liushifu'], reward: { xp: 20, friend: 'Liú Shīfu', stat: { cultura: 1 } }, rewardOnce: 'jiaren:liushifu:xp', effect: 'fechar',
        reply: [diz('liushifu', {
          A1: ['好！我送！他妈妈最好！', '«Hǎo! Wǒ sòng! Tā māma zuì hǎo!» Boa! Eu levo! A mãe dele é a melhor!'],
          A2: ['好！我送过去。老白的妈妈最好，什么都想着他。', 'Boa! Eu levo. A mãe do Lǎo Bái é a melhor; pensa em tudo para ele.'],
          B1: ['好！我送过去。老白的妈妈最好。你呢？你家有几口人？', 'Boa! Eu levo. A mãe do Lǎo Bái é a melhor. E você? Quantas pessoas tem sua família?'],
        })],
      },
    ],
  }

  return { sujing_jiaren, fangli_jiaren, liushifu_jiaren }
}

export const JIAREN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando a Sū Jìng já entregou a encomenda do herói (sujing:kuaidi). */
export const FIO_JIAREN: Fio = {
  id: 'jiaren', titulo: 'A encomenda da mãe', abre: 'sujing:kuaidi',
  etapas: [
    { feito: 'jiaren:recado', objetivo: 'Ajude a Sū Jìng: deixe um recado para o Lǎo Bái', onde: 'Sū Jìng, na 莲湖路, atrás do largo norte da Torre do Tambor' },
    { feito: 'jiaren:fangli', objetivo: 'Procure a Fāng Lì, que consertou o celular do Lǎo Bái, e pergunte da família dela', onde: 'banca de conserto da Fāng Lì, na 北广济街' },
    { feito: 'jiaren:liushifu', objetivo: 'Entregue a encomenda ao Liú Shīfu, que conhece a mãe do Lǎo Bái', onde: 'Liú Shīfu, no 站前街, junto à saída do 西安站' },
  ],
}
