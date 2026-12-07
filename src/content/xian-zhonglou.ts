// Missão "O sino e o tambor" (fio `zhonglou` do caderno; issue #536). Gancho: o Liú Shīfu (liushifu_chuzuche)
// já levou a encomenda da mãe do Lǎo Bái; agora o herói quer ver as duas torres do centro e o taxista comenta
// o frio seco de Xi'an (今天很冷, Lição 11). O herói diz o destino (师傅，去鼓楼, Lição 7) e comenta o tempo;
// o Lǎo Zhōu (laozhou_gulou), que não tem celular e pergunta a hora a quem passa, conta o costume das torres
// e aconselha 热茶; o Ā Qiáng (aqiang_dagu) fecha com o que o herói gosta de fazer no fim de semana (周末).
// Fato real: 晨钟暮鼓 — a Torre do Sino (钟楼, 1384) e a Torre do Tambor (鼓楼, 1380) ficam frente a frente
// no centro de Xi'an; de manhã tocava-se o sino, à noite o tambor, para marcar as horas. No inverno frio e
// seco venta muito embaixo das torres (鼓楼下面风很大) e o costume do Lǎo Zhōu é tomar 热茶 (chá quente).
// Paralela aos fios `jiaren` e `meitian` (não os substitui) e ao fio `bangmang` (o QR da farmácia).
// Moradores com ficha de conversa livre (laobai, laoma, xiaoyun, yangayi) ficam de nó único: por isso o fio
// passa pelo Liú Shīfu, pelo Lǎo Zhōu e pelo Ā Qiáng. Lǎo Zhōu e Ā Qiáng entram como etapa 2 e 3 (a conversa
// livre deles segue intacta quando o fio não está aberto).
// Só dados (T-06). Flags `zhonglou:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Liú Shīfu (站前街): o frio seco de Xi'an, o destino (师傅，去鼓楼) e as duas torres frente a frente.
  const liushifu_zhonglou: DialogNode = {
    curriculo: ['zh.can.falar-do-tempo', 'zh.can.pegar-taxi-ou-metro'],
    lines: [
      diz('liushifu', {
        A1: ['你好！今天很冷！', '«Nǐ hǎo! Jīntiān hěn lěng!» Olá! Hoje está muito frio!'],
        A2: ['你好！今天很冷，风很大。', 'Olá! Hoje está muito frio e venta muito.'],
        B1: ['你好！今天很冷，风很大。冬天的西安就是这样。', 'Olá! Hoje está muito frio e venta muito. Xi\'an no inverno é assim.'],
      }),
      diz('liushifu', {
        A1: ['你去哪儿？', '«Nǐ qù nǎr?» Aonde você vai?'],
        A2: ['你要去哪儿？坐地铁吗？', 'Aonde você quer ir? Vai de metrô?'],
        B1: ['你要去哪儿？坐地铁还是坐我的车？', 'Aonde você quer ir? De metrô ou no meu carro?'],
      }),
      diz('liushifu', {
        A1: ['鼓楼？老周在鼓楼。', '«Gǔlóu? Lǎo Zhōu zài Gǔlóu.» Torre do Tambor? O Lǎo Zhōu está na Torre do Tambor.'],
        A2: ['去鼓楼？老周每天都在鼓楼。', 'À Torre do Tambor? O Lǎo Zhōu fica lá todo dia.'],
        B1: ['去鼓楼？老周每天都在那儿，他喜欢在那儿喝热茶。', 'À Torre do Tambor? O Lǎo Zhōu fica lá todo dia; gosta de tomar chá quente lá.'],
      }),
      diz('liushifu', {
        A1: ['钟楼在鼓楼旁边。', '«Zhōnglóu zài Gǔlóu pángbiān.» A Torre do Sino fica ao lado da Torre do Tambor.'],
        A2: ['钟楼在鼓楼旁边，两个都很老。', 'A Torre do Sino fica ao lado da Torre do Tambor; as duas são muito antigas.'],
        B1: ['钟楼在鼓楼对面。以前早上听钟，晚上听鼓。', 'A Torre do Sino fica em frente à Torre do Tambor. Antigamente se ouvia o sino de manhã e o tambor à noite.'],
      }),
      diz('liushifu', {
        A1: ['告诉老周：多喝热茶！', '«Gàosu Lǎo Zhōu: duō hē rèchá!» Diga ao Lǎo Zhōu: beba bastante chá quente!'],
        A2: ['告诉老周：今天很冷，多喝热茶！', 'Diga ao Lǎo Zhōu: hoje está muito frio, beba bastante chá quente!'],
        B1: ['告诉老周：今天很冷，多喝热茶，晚上六点听打鼓！', 'Diga ao Lǎo Zhōu: hoje está muito frio, beba bastante chá quente e às seis da noite venha ouvir o tambor!'],
      }),
      // eco do outro fio novo: o celular da Hé Jiě (flag própria, nunca as antigas)
      diz('liushifu', {
        A1: ['何姐的手机坏了？', '«Hé Jiě de shǒujī huài le?» O celular da Hé Jiě quebrou?'],
        A2: ['何姐的手机坏了？方丽能修。', 'O celular da Hé Jiě quebrou? A Fāng Lì conserta.'],
        B1: ['何姐的手机坏了，不能扫码？方丽能修！', 'O celular da Hé Jiě quebrou e não escaneia o QR? A Fāng Lì conserta!'],
      }, 'bangmang:hejie'),
    ],
    choices: [
      { // errada: 在 no lugar de 去 (o herói diz onde está, não para onde vai); ele reformula com a forma certa.
        // (#543) A errada antiga só trocava a ordem (鼓楼，去师傅): mesmas palavras da certa, e o casamento
        // aproximado de sayFree mandava a certa digitada ("师傅去鼓楼") para a errada.
        de: por('师傅，在鼓楼。', '师傅，在鼓楼，谢谢。', '师傅，我在鼓楼，谢谢。'),
        pt: por('«Shīfu, zài Gǔlóu.» Motorista, (estou) na Torre do Tambor.', 'Motorista, (estou) na Torre do Tambor, obrigado.', 'Motorista, eu estou na Torre do Tambor, obrigado.'), ok: false,
        reply: [diz('liushifu', {
          A1: ['在？不对！你说：师傅，去鼓楼。', '«Zài? Bú duì! Nǐ shuō: shīfu, qù Gǔlóu.» “Zài” (estar em)? Não! Diga: motorista, à Torre do Tambor.'],
          A2: ['在鼓楼？你在这里！你说：师傅，去鼓楼。', 'Na Torre do Tambor? Você está aqui! Diga: motorista, à Torre do Tambor.'],
          B1: ['你在鼓楼？不，你在我的车旁边！我们说：师傅，去鼓楼。', 'Você está na Torre do Tambor? Não, você está do lado do meu carro! A gente diz: motorista, à Torre do Tambor.'],
        })],
      },
      { // curiosidade: o tempo na boca do herói (今天很冷, Lição 11); ele confirma e aconselha 热茶
        de: por('今天很冷！', '今天很冷，风很大！', '今天很冷，风很大。冬天真冷！'),
        pt: por('«Jīntiān hěn lěng!» Hoje está muito frio!', 'Hoje está muito frio e venta muito!', 'Hoje está muito frio e venta muito. O inverno é frio mesmo!'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['对！今天很冷。多喝热茶！', '«Duì! Jīntiān hěn lěng. Duō hē rèchá!» Isso! Hoje está muito frio. Beba bastante chá quente!'],
          A2: ['对！今天很冷，风很大。多喝热茶！', 'Isso! Hoje está muito frio e venta muito. Beba bastante chá quente!'],
          B1: ['对！今天很冷，风很大。老周也这么说：多喝热茶！', 'Isso! Hoje está muito frio e venta muito. O Lǎo Zhōu também diz: beba bastante chá quente!'],
        })],
      },
      { // curiosidade: onde fica a Torre do Sino (哪儿, 旁边); as duas torres frente a frente
        de: por('钟楼在哪儿？', '钟楼在哪儿？远吗？', '钟楼在哪儿？我想去看钟楼。'),
        pt: por('«Zhōnglóu zài nǎr?» Onde fica a Torre do Sino?', 'Onde fica a Torre do Sino? É longe?', 'Onde fica a Torre do Sino? Quero ir ver a Torre do Sino.'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['钟楼在鼓楼旁边。', '«Zhōnglóu zài Gǔlóu pángbiān.» A Torre do Sino fica ao lado da Torre do Tambor.'],
          A2: ['钟楼在鼓楼旁边，不远。', 'A Torre do Sino fica ao lado da Torre do Tambor; não é longe.'],
          B1: ['钟楼在鼓楼对面，不远。以前早上听钟，晚上听鼓！', 'A Torre do Sino fica em frente à Torre do Tambor; não é longe. Antigamente: sino de manhã, tambor à noite!'],
        })],
      },
      { // certa: o destino ao taxista (师傅，去…); grava a flag que abre o fio
        de: por('师傅，去鼓楼。', '师傅，去鼓楼，谢谢。', '师傅，去鼓楼。今天很冷，我想去看钟楼。'),
        pt: por('«Shīfu, qù Gǔlóu.» Motorista, à Torre do Tambor.', 'Motorista, à Torre do Tambor, obrigado.', 'Motorista, à Torre do Tambor. Hoje está muito frio; quero ir ver a Torre do Sino.'), ok: true,
        producoes: por(
          ['师傅，去鼓楼。', '师傅，我去鼓楼。', '师傅，去鼓楼，谢谢。'],
          ['师傅，去鼓楼。', '师傅，我去鼓楼，谢谢。', '师傅，去鼓楼。今天很冷。'],
          ['师傅，去鼓楼。', '师傅，我去鼓楼。', '师傅，去鼓楼。今天很冷，我想去看钟楼。', '师傅，去鼓楼，谢谢。'],
        ),
        set: ['zhonglou:liushifu'], reward: { xp: 10, friend: 'Liú Shīfu', stat: { cultura: 1 } }, rewardOnce: 'zhonglou:liushifu:xp', effect: 'fechar',
        reply: [diz('liushifu', {
          A1: ['好！上车！老周在鼓楼。', '«Hǎo! Shàng chē! Lǎo Zhōu zài Gǔlóu.» Boa! Entre! O Lǎo Zhōu está na Torre do Tambor.'],
          A2: ['好！上车。老周每天都在鼓楼，你问他钟楼的事。', 'Boa! Entre. O Lǎo Zhōu fica na Torre todo dia; pergunte a ele sobre a Torre do Sino.'],
          B1: ['好！上车。老周每天都在鼓楼，他知道钟楼的事。', 'Boa! Entre. O Lǎo Zhōu fica na Torre todo dia; ele sabe tudo sobre a Torre do Sino.'],
        })],
      },
    ],
  }

  // 2. Lǎo Zhōu (鼓楼): o frio e o vento embaixo da torre, o 热茶 e o costume 晨钟暮鼓 (sino de manhã, tambor à noite).
  const laozhou_zhonglou: DialogNode = {
    curriculo: ['zh.can.falar-do-tempo', 'zh.lex.热茶', 'zh.can.contar-a-rotina'],
    lines: [
      diz('laozhou', {
        A1: ['你好！今天很冷！', '«Nǐ hǎo! Jīntiān hěn lěng!» Olá! Hoje está muito frio!'],
        A2: ['你好！今天很冷，鼓楼下面风很大。', 'Olá! Hoje está muito frio; embaixo da Torre venta muito.'],
        B1: ['你好！今天很冷，鼓楼下面风很大。刘师傅送你来的？', 'Olá! Hoje está muito frio; embaixo da Torre venta muito. O Liú Shīfu trouxe você?'],
      }),
      diz('laozhou', {
        A1: ['我喝热茶。你也喝！', '«Wǒ hē rèchá. Nǐ yě hē!» Eu tomo chá quente. Beba você também!'],
        A2: ['我喝热茶。今天很冷，你也喝热茶！', 'Eu tomo chá quente. Hoje está muito frio; tome chá quente você também!'],
        B1: ['我喝热茶。今天很冷，你也喝热茶，别喝冷的。', 'Eu tomo chá quente. Hoje está muito frio; tome chá quente você também, não beba coisa fria.'],
      }),
      diz('laozhou', {
        A1: ['钟楼在鼓楼旁边。', '«Zhōnglóu zài Gǔlóu pángbiān.» A Torre do Sino fica ao lado da Torre do Tambor.'],
        A2: ['钟楼在鼓楼旁边，都很老了。', 'A Torre do Sino fica ao lado da Torre do Tambor; as duas são muito antigas.'],
        B1: ['钟楼在鼓楼对面。鼓楼比钟楼老四年。', 'A Torre do Sino fica em frente à Torre do Tambor. A Torre do Tambor (1380) é quatro anos mais velha que a Torre do Sino (1384).'],
      }),
      diz('laozhou', {
        A1: ['早上听钟，晚上听鼓。', '«Zǎoshang tīng zhōng, wǎnshang tīng gǔ.» De manhã se ouve o sino, à noite se ouve o tambor.'],
        A2: ['以前早上听钟，晚上听鼓。', 'Antigamente se ouvia o sino de manhã e o tambor à noite.'],
        B1: ['以前早上钟楼有声音，晚上鼓楼打鼓，现在六点打鼓。', 'Antigamente a Torre do Sino soava de manhã e a Torre do Tambor tocava à noite; hoje o tambor é às seis.'],
      }),
      diz('laozhou', {
        A1: ['我七点起床，每天！', '«Wǒ qī diǎn qǐchuáng, měitiān!» Eu levanto às sete, todo dia!'],
        A2: ['我每天早上七点起床，七点到这里。', 'Eu levanto às sete toda manhã e chego aqui às sete.'],
        B1: ['我每天早上七点起床，七点就到鼓楼下面，每天！', 'Eu levanto às sete toda manhã e às sete já estou embaixo da Torre, todo dia!'],
      }),
      diz('laozhou', {
        A1: ['阿强在东广场打鼓。', '«Ā Qiáng zài dōng guǎngchǎng dǎ gǔ.» O Ā Qiáng toca tambor na praça leste.'],
        A2: ['阿强在鼓楼东广场打鼓，你去看看！', 'O Ā Qiáng toca tambor na praça leste da Torre; vá ver!'],
        B1: ['阿强在鼓楼东广场打鼓。他们每天早上打鼓，你去看看！', 'O Ā Qiáng toca tambor na praça leste da Torre. Eles tocam toda manhã; vá ver!'],
      }),
      // eco do outro fio novo: a Hé Jiě é dona da farmácia, não médica (flag própria)
      diz('laozhou', {
        A1: ['何姐不是医生？对！', '«Hé Jiě bú shì yīshēng? Duì!» A Hé Jiě não é médica? Isso!'],
        A2: ['何姐是开药店的，不是医生。', 'A Hé Jiě é dona da farmácia, não é médica.'],
        B1: ['何姐是开药店的，不是医生。她的手机坏了，不能扫码。', 'A Hé Jiě é dona da farmácia, não é médica. O celular dela quebrou e não escaneia o QR.'],
      }, 'bangmang:hejie'),
    ],
    choices: [
      { // errada: 太热了 no lugar de 很冷 (o tempo trocado); ele reformula com a forma certa
        de: por('今天太热了，多喝热茶！', '今天太热了，你多喝热茶！', '今天太热了，多喝热茶，对吗？'),
        pt: por('«Jīntiān tài rè le, duō hē rèchá!» Hoje está quente demais, beba bastante chá quente!', 'Hoje está quente demais, beba bastante chá quente!', 'Hoje está quente demais, beba bastante chá quente, certo?'), ok: false,
        reply: [
          diz('laozhou', {
            A1: ['太热了？不！今天很冷。', '«Tài rè le? Bù! Jīntiān hěn lěng.» Quente demais? Não! Hoje está muito frio.'],
            A2: ['太热了？不！今天很冷，风很大。', 'Quente demais? Não! Hoje está muito frio e venta muito.'],
            B1: ['太热了？你看，风这么大！今天很冷。', 'Quente demais? Olha o tamanho deste vento! Hoje está muito frio.'],
          }),
          diz('laozhou', {
            A1: ['你说：今天很冷，多喝热茶！', '«Nǐ shuō: jīntiān hěn lěng, duō hē rèchá!» Diga: hoje está muito frio, beba bastante chá quente!'],
            A2: ['你说：今天很冷，多喝热茶！', 'Diga: hoje está muito frio, beba bastante chá quente!'],
            B1: ['你说：今天很冷，多喝热茶！', 'Diga: hoje está muito frio, beba bastante chá quente!'],
          }),
        ],
      },
      { // curiosidade: a rotina dele (我七点起床, 每天 — reencontro com o fio meitian)
        de: por('你每天几点起床？', '你每天几点起床？也七点吗？', '你每天几点起床？也是早上七点吗？'),
        pt: por('«Nǐ měitiān jǐ diǎn qǐchuáng?» Que horas você levanta todo dia?', 'Que horas você levanta todo dia? Também às sete?', 'Que horas você levanta todo dia? Também às sete da manhã?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['我七点起床，每天！', '«Wǒ qī diǎn qǐchuáng, měitiān!» Eu levanto às sete, todo dia!'],
          A2: ['我七点起床，每天！起床以后喝热茶。', 'Eu levanto às sete, todo dia! Depois de levantar, tomo chá quente.'],
          B1: ['我七点起床，每天！起床以后喝热茶，再来鼓楼。', 'Eu levanto às sete, todo dia! Depois de levantar, tomo chá quente e depois venho à Torre.'],
        })],
      },
      { // curiosidade: o chá quente de todo dia (热茶 na boca do herói)
        de: por('你每天喝热茶吗？', '你每天都喝热茶吗？', '你每天都喝热茶吗？冬天也喝？'),
        pt: por('«Nǐ měitiān hē rèchá ma?» Você toma chá quente todo dia?', 'Você toma chá quente todo dia?', 'Você toma chá quente todo dia? No inverno também?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['每天！多喝热茶！', '«Měitiān! Duō hē rèchá!» Todo dia! Beba bastante chá quente!'],
          A2: ['每天！今天很冷，多喝热茶！', 'Todo dia! Hoje está muito frio, beba bastante chá quente!'],
          B1: ['每天！冬天很冷，多喝热茶，不喝冷的。', 'Todo dia! No inverno faz muito frio: beba bastante chá quente, não beba coisa fria.'],
        })],
      },
      { // certa: o tempo e o conselho do chá quente na boca do herói; grava a flag e manda ao Ā Qiáng
        de: por('今天很冷，多喝热茶！', '今天很冷，你多喝热茶！', '今天很冷，风很大。你多喝热茶！'),
        pt: por('«Jīntiān hěn lěng, duō hē rèchá!» Hoje está muito frio, beba bastante chá quente!', 'Hoje está muito frio, beba bastante chá quente!', 'Hoje está muito frio e venta muito. Beba bastante chá quente!'), ok: true,
        producoes: por(
          ['今天很冷，多喝热茶！', '今天很冷。你喝热茶！', '风很大，今天很冷。多喝热茶！'],
          ['今天很冷，多喝热茶！', '今天很冷，你多喝热茶！', '今天很冷，风很大。多喝热茶！'],
          ['今天很冷，多喝热茶！', '今天很冷，你多喝热茶，别喝冷的。', '风很大，今天很冷。你多喝热茶！'],
        ),
        set: ['zhonglou:laozhou'], reward: { xp: 10, friend: 'Lǎo Zhōu', stat: { cultura: 1 } }, rewardOnce: 'zhonglou:laozhou:xp', effect: 'fechar',
        reply: [diz('laozhou', {
          A1: ['好！你去找阿强！', '«Hǎo! Nǐ qù zhǎo Ā Qiáng!» Boa! Vá procurar o Ā Qiáng!'],
          A2: ['好！阿强在鼓楼东广场打鼓，你去看看！', 'Boa! O Ā Qiáng toca tambor na praça leste da Torre; vá ver!'],
          B1: ['好！阿强在鼓楼东广场打鼓。他们每天早上打鼓，你去看看！', 'Boa! O Ā Qiáng toca tambor na praça leste da Torre. Eles tocam toda manhã; vá ver!'],
        })],
      },
    ],
  }

  // 3. Ā Qiáng (鼓楼东广场): o tambor de cada manhã e o que o herói gosta de fazer no fim de semana (周末).
  const aqiang_zhonglou: DialogNode = {
    curriculo: ['zh.can.falar-de-hobbies', 'zh.can.dizer-as-horas'],
    lines: [
      diz('aqiang', {
        A1: ['你好！我来打鼓。', '«Nǐ hǎo! Wǒ lái dǎ gǔ.» Olá! Vim tocar tambor.'],
        A2: ['你好！我们每天早上打鼓。', 'Olá! A gente toca tambor toda manhã.'],
        B1: ['你好！我们每天早上七点在鼓楼东广场打鼓。', 'Olá! A gente toca tambor às sete toda manhã na praça leste da Torre do Tambor.'],
      }),
      diz('aqiang', {
        A1: ['鼓楼晚上打鼓。', '«Gǔlóu wǎnshang dǎ gǔ.» A Torre do Tambor toca à noite.'],
        A2: ['鼓楼晚上六点打鼓，我们早上打鼓。', 'A Torre toca tambor às seis da noite; a gente toca de manhã.'],
        B1: ['鼓楼晚上六点打鼓，我们早上七点打鼓，每天都来！', 'A Torre toca tambor às seis da noite; a gente toca às sete da manhã e vem todo dia!'],
      }),
      diz('aqiang', {
        A1: ['我喜欢打鼓。', '«Wǒ xǐhuan dǎ gǔ.» Eu gosto de tocar tambor.'],
        A2: ['我喜欢打鼓，周末也打鼓。', 'Eu gosto de tocar tambor; no fim de semana também toco.'],
        B1: ['我喜欢打鼓，周末也打鼓。打鼓的时候，什么都不想。', 'Eu gosto de tocar tambor; no fim de semana também toco. Quando toco, não penso em nada.'],
      }),
      diz('aqiang', {
        A1: ['你呢？你喜欢什么？', '«Nǐ ne? Nǐ xǐhuan shénme?» E você? Do que você gosta?'],
        A2: ['你呢？你周末喜欢做什么？', 'E você? O que gosta de fazer no fim de semana?'],
        B1: ['你呢？你周末喜欢做什么？跟我说说！', 'E você? O que gosta de fazer no fim de semana? Me conta!'],
      }),
      // eco do outro fio: a encomenda da mãe do Lǎo Bái (flag própria, nunca as antigas)
      diz('aqiang', {
        A1: ['刘师傅送了快递？真好！', '«Liú Shīfu sòng le kuàidì? Zhēn hǎo!» O Liú Shīfu entregou a encomenda? Que bom!'],
        A2: ['刘师傅送了老白的快递？真好！', 'O Liú Shīfu entregou a encomenda do Lǎo Bái? Que bom!'],
        B1: ['刘师傅送了老白的快递？他妈妈最好，什么都想着他！', 'O Liú Shīfu entregou a encomenda do Lǎo Bái? A mãe dele é a melhor; pensa em tudo para ele!'],
      }, 'jiaren:liushifu'),
    ],
    choices: [
      { // errada: 会 no lugar de 喜欢 (o herói diz que sabe tocar, e ainda não sabe: 我不会打鼓 na cena dele).
        // (#543) A errada antiga (我喜欢周末打鼓吗) só diferia da certa pela partícula 吗, que o casamento
        // aproximado descarta: "我喜欢周末打鼓", digitado certo, caía na errada.
        de: por('我周末会打鼓。', '我周末会打鼓，你呢？', '你问我？我周末会打鼓！'),
        pt: por('«Wǒ zhōumò huì dǎ gǔ.» No fim de semana eu sei tocar tambor.', 'No fim de semana eu sei tocar tambor; e você?', 'Você me pergunta? No fim de semana eu sei tocar tambor!'), ok: false,
        reply: [diz('aqiang', {
          A1: ['会？你不会！你说：我周末喜欢打鼓。', '«Huì? Nǐ bú huì! Nǐ shuō: wǒ zhōumò xǐhuan dǎ gǔ.» Sabe? Você não sabe! Diga: eu gosto de tocar tambor no fim de semana.'],
          A2: ['会？你还不会打鼓！你说：我周末喜欢打鼓。', 'Sabe? Você ainda não sabe tocar tambor! Diga: eu gosto de tocar tambor no fim de semana.'],
          B1: ['你会打鼓？你还不会呢！我问你喜欢什么。我们说：我周末喜欢打鼓。', 'Você sabe tocar tambor? Ainda não sabe! Perguntei do que você gosta. A gente diz: eu gosto de tocar tambor no fim de semana.'],
        })],
      },
      { // curiosidade: as horas (现在几点 — reencontro com o fio meitian, noutra boca)
        de: por('现在几点？', '现在几点？打鼓了吗？', '现在几点？你们每天几点打鼓？'),
        pt: por('«Xiànzài jǐ diǎn?» Que horas são agora?', 'Que horas são agora? Já tocaram tambor?', 'Que horas são agora? Que horas vocês tocam todo dia?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['现在七点！打鼓！', '«Xiànzài qī diǎn! Dǎ gǔ!» Agora são sete! Tambor!'],
          A2: ['现在七点。我们每天早上七点打鼓！', 'Agora são sete. A gente toca às sete toda manhã!'],
          B1: ['现在七点。我们每天早上七点打鼓，鼓楼晚上六点打鼓！', 'Agora são sete. A gente toca às sete toda manhã; a Torre toca às seis da noite!'],
        })],
      },
      { // curiosidade: 我不会 na boca do herói (hui/neng); ele se oferece para ensinar
        de: por('我不会打鼓。', '我不会打鼓，你会吗？', '我不会打鼓。你教我，好吗？'),
        pt: por('«Wǒ bú huì dǎ gǔ.» Eu não sei tocar tambor.', 'Eu não sei tocar tambor; você sabe?', 'Eu não sei tocar tambor. Me ensina, pode ser?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['好！我教你！', '«Hǎo! Wǒ jiāo nǐ!» Boa! Eu te ensino!'],
          A2: ['好！我教你，打鼓不难。', 'Boa! Eu te ensino; tocar tambor não é difícil.'],
          B1: ['没关系！我教你。打鼓的时候，什么都不想！', 'Sem problema! Eu te ensino. Quando se toca tambor, não se pensa em nada!'],
        })],
      },
      { // certa: o hobby do herói (周末); grava a flag final do fio
        de: por('我周末喜欢打鼓。', '我周末喜欢打鼓，你教我！', '我周末喜欢打鼓。我七点起床，坐地铁来打鼓！'),
        pt: por('«Wǒ zhōumò xǐhuan dǎ gǔ.» Eu gosto de tocar tambor no fim de semana.', 'Eu gosto de tocar tambor no fim de semana; me ensina!', 'Eu gosto de tocar tambor no fim de semana. Levanto às sete e venho de metrô tocar tambor!'), ok: true,
        producoes: por(
          ['我周末喜欢打鼓。', '我喜欢打鼓，周末也打鼓。', '我周末打鼓，每天七点起床。', '我喜欢周末打鼓。'],
          ['我周末喜欢打鼓。', '我喜欢打鼓，周末你教我。', '我周末喜欢打鼓，也喜欢听鼓。', '我喜欢周末打鼓。'],
          ['我周末喜欢打鼓。', '我周末喜欢打鼓，你每天早上教我！', '我喜欢打鼓。我七点起床，坐地铁来打鼓！', '我喜欢周末打鼓。'],
        ),
        set: ['zhonglou:aqiang'], reward: { xp: 20, friend: 'Ā Qiáng', stat: { cultura: 1 } }, rewardOnce: 'zhonglou:aqiang:xp', effect: 'fechar',
        reply: [diz('aqiang', {
          A1: ['好！周末见！', '«Hǎo! Zhōumò jiàn!» Boa! Até o fim de semana!'],
          A2: ['好！周末见，每天早上七点，鼓楼见！', 'Boa! Até o fim de semana; toda manhã às sete, a gente se vê na Torre!'],
          B1: ['好！周末见！早上听钟，晚上听鼓，我们天天打鼓！', 'Boa! Até o fim de semana! Sino de manhã, tambor à noite: a gente toca todo dia!'],
        })],
      },
    ],
  }

  return { liushifu_zhonglou, laozhou_zhonglou, aqiang_zhonglou }
}

export const ZHONGLOU: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Liú Shīfu já atendeu o herói no táxi (liushifu:chuzuche). */
export const FIO_ZHONGLOU: Fio = {
  id: 'zhonglou', titulo: 'O sino e o tambor', abre: 'liushifu:chuzuche',
  etapas: [
    { feito: 'zhonglou:liushifu', objetivo: 'Diga ao Liú Shīfu que vai à Torre do Tambor e comente o tempo frio', onde: 'Liú Shīfu, no 站前街, junto à saída do 西安站' },
    { feito: 'zhonglou:laozhou', objetivo: 'Comente o tempo e tome chá quente com o Lǎo Zhōu embaixo da Torre', onde: 'praça da Torre do Tambor (鼓楼), onde o Lǎo Zhōu fica de manhã' },
    { feito: 'zhonglou:aqiang', objetivo: 'Conte ao Ā Qiáng o que você gosta de fazer no fim de semana', onde: 'Ā Qiáng, no 鼓楼东广场, entre a árvore oeste e o 1º quiosque' },
  ],
}
