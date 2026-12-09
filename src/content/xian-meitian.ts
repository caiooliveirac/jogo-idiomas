// Missão "O tambor de cada dia" (fio `meitian` do caderno; issue #484). Gancho: o Ā Qiáng (aqiang_dagu) já
// tocava tambor no fim de semana; agora quer tocar toda manhã às sete na Torre do Tambor. O herói conta a
// própria rotina (我七点起床, 每天), pergunta as horas ao Lǎo Zhōu (laozhou_gulou) e compra remédio na farmácia
// da Hé Jiě (hejie_yaodian) no 大皮院 — a noite de tambor deixou o Ā Qiáng (e o herói) com dor de cabeça.
// Fato real: a Torre do Tambor (鼓楼) marca o centro do bairro muçulmano; 多喝热水 é o conselho mais repetido
// da China para qualquer mal-estar. Rotina é tópico do nível 1 do GF0025-2021 (日常起居); horas e remédio são
// Lições 2 e 9 do 体验汉语·生活篇. Paralela ao fio `jiaren` (a encomenda da mãe).
// Só dados (T-06). Flags `meitian:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Ā Qiáng (鼓楼东广场): tambor todo dia de manhã; a rotina do herói (我七点起床, 每天, 早上好).
  const aqiang_meitian: DialogNode = {
    curriculo: ['zh.can.contar-a-rotina', 'zh.can.cumprimentar'],
    lines: [
      diz('aqiang', {
        A1: ['你好！我想每天打鼓。', '«Nǐ hǎo! Wǒ xiǎng měitiān dǎ gǔ.» Olá! Quero tocar tambor todo dia.'],
        A2: ['你好！我想每天早上打鼓，在鼓楼。', 'Olá! Quero tocar tambor toda manhã, na Torre do Tambor.'],
        B1: ['你好！我想每天早上七点在鼓楼打鼓，每天都来！', 'Olá! Quero tocar tambor às sete toda manhã na Torre do Tambor; vir todo dia!'],
      }),
      diz('aqiang', {
        A1: ['以前周末打鼓。', '«Yǐqián zhōumò dǎ gǔ.» Antes a gente tocava no fim de semana.'],
        A2: ['以前我们周末打鼓，现在我想每天打鼓。', 'Antes a gente tocava no fim de semana; agora quero tocar todo dia.'],
        B1: ['以前我们周末打鼓。现在我想每天打鼓，早上七点！', 'Antes a gente tocava no fim de semana. Agora quero tocar todo dia, às sete da manhã!'],
      }),
      diz('aqiang', {
        A1: ['你呢？你每天几点起床？', '«Nǐ ne? Nǐ měitiān jǐ diǎn qǐchuáng?» E você? Que horas você levanta todo dia?'],
        A2: ['你呢？你每天几点起床？几点睡觉？', 'E você? Que horas levanta todo dia? Que horas dorme?'],
        B1: ['你呢？你每天几点起床？几点睡觉？跟我说说！', 'E você? Que horas levanta todo dia? Que horas dorme? Me conta!'],
      }),
      // eco do outro fio: a família do Lǎo Bái (flag própria, nunca as antigas)
      diz('aqiang', {
        A1: ['老白家四个人？真好！', '«Lǎo Bái jiā sì gè rén? Zhēn hǎo!» A família do Lǎo Bái tem quatro pessoas? Que bom!'],
        A2: ['老白家四个人？他姐姐做皮影，真好！', 'A família do Lǎo Bái tem quatro pessoas? A irmã dele faz 皮影, que bom!'],
        B1: ['老白家四个人？他姐姐杨阿姨做皮影，做得真好！', 'A família do Lǎo Bái tem quatro pessoas? A irmã dele, Yáng Āyí, faz 皮影, e faz muito bem!'],
      }, 'jiaren:liushifu'),
    ],
    choices: [
      { // errada: 睡觉 no lugar de 起床 (dorme às sete em vez de levantar); ele reformula com a forma certa
        de: por('我七点睡觉。', '我七点睡觉，每天。', '我七点睡觉，早上七点！'),
        pt: por('«Wǒ qī diǎn shuìjiào.» Eu durmo às sete.', 'Eu durmo às sete, todo dia.', 'Eu durmo às sete, sete da manhã!'), ok: false,
        reply: [diz('aqiang', {
          A1: ['晚上？不！你说：我七点起床。', '«Wǎnshang? Bù! Nǐ shuō: wǒ qī diǎn qǐchuáng.» De noite? Não! Diga: eu levanto às sete.'],
          A2: ['睡觉？那是晚上！你说：我七点起床。', 'Dormir? Isso é de noite! Diga: eu levanto às sete.'],
          B1: ['睡觉？那是晚上的事！我们说：我七点起床。', 'Dormir? Isso é coisa da noite! A gente diz: eu levanto às sete.'],
        })],
      },
      { // curiosidade: o herói cumprimenta (早上好) e pergunta a hora do tambor
        de: por('早上好！你们几点打鼓？', '早上好！你们现在几点打鼓？', '早上好！你们每天早上几点打鼓？'),
        pt: por('«Zǎoshang hǎo! Nǐmen jǐ diǎn dǎ gǔ?» Bom dia! Que horas vocês tocam tambor?', 'Bom dia! Que horas vocês tocam tambor agora?', 'Bom dia! Que horas vocês tocam tambor toda manhã?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['早上好！早上七点，每天！', '«Zǎoshang hǎo! Zǎoshang qī diǎn, měitiān!» Bom dia! Sete da manhã, todo dia!'],
          A2: ['早上好！以前周末三点半，现在每天早上七点！', 'Bom dia! Antes era três e meia no fim de semana; agora é sete da manhã, todo dia!'],
          B1: ['早上好！以前周末三点半。现在每天早上七点，鼓楼见！', 'Bom dia! Antes era três e meia no fim de semana. Agora é sete da manhã, todo dia; a gente se vê na Torre!'],
        })],
      },
      { // certa: a rotina do herói; grava a flag e manda ao Lǎo Zhōu
        de: por('我七点起床。', '我每天七点起床。', '我七点起床，每天坐地铁来打鼓！'),
        pt: por('«Wǒ qī diǎn qǐchuáng.» Eu levanto às sete.', 'Eu levanto às sete todo dia.', 'Eu levanto às sete e venho de metrô todo dia tocar tambor!'), ok: true,
        producoes: por(
          ['我每天七点起床。', '我早上七点起床。', '我七点起床，坐地铁来打鼓。'],
          ['我七点起床。', '我早上七点起床。', '我早上七点起床，坐地铁来。'],
          ['我七点起床。', '我每天七点起床，坐地铁来打鼓。', '我早上七点起床。'],
        ),
        set: ['meitian:aqiang'], reward: { xp: 10, friend: 'Ā Qiáng', stat: { cultura: 1 } }, rewardOnce: 'meitian:aqiang:xp', effect: 'fechar',
        reply: [
          diz('aqiang', {
            A1: ['好！老周在鼓楼。', '«Hǎo! Lǎo Zhōu zài Gǔlóu.» Boa! O Lǎo Zhōu está na Torre do Tambor.'],
            A2: ['好！老周在鼓楼，他每天都在。', 'Boa! O Lǎo Zhōu está na Torre do Tambor; ele fica lá todo dia.'],
            B1: ['好！老周在鼓楼，他每天早上都在。你去问他！', 'Boa! O Lǎo Zhōu está na Torre do Tambor; ele fica lá toda manhã. Vá perguntar a ele!'],
          }),
          diz('aqiang', {
            A1: ['你去问他！', '«Nǐ qù wèn tā!» Vá perguntar a ele!'],
            A2: ['你去问他，鼓楼几点开门？', 'Vá perguntar a ele: que horas a Torre abre?'],
            B1: ['你去问他：鼓楼几点开门？我们每天在那儿打鼓！', 'Vá perguntar a ele: que horas a Torre abre? A gente toca tambor lá todo dia!'],
          }),
        ],
      },
    ],
  }

  // 2. Lǎo Zhōu (praça da Torre do Tambor): as horas, a rotina dele e o caminho da farmácia.
  const laozhou_meitian: DialogNode = {
    curriculo: ['zh.can.dizer-as-horas', 'zh.can.contar-a-rotina', 'zh.can.explicar-sintomas'],
    lines: [
      diz('laozhou', {
        A1: ['你好！今天很冷！', '«Nǐ hǎo! Jīntiān hěn lěng!» Olá! Hoje está frio!'],
        A2: ['你好！阿强想每天打鼓？好！', 'Olá! O Ā Qiáng quer tocar tambor todo dia? Boa!'],
        B1: ['你好！阿强想每天早上打鼓？太好了，鼓楼天天打鼓！', 'Olá! O Ā Qiáng quer tocar tambor toda manhã? Que demais; a Torre vai ter tambor todo dia!'],
      }),
      diz('laozhou', {
        A1: ['我每天早上七点在这里。', '«Wǒ měitiān zǎoshang qī diǎn zài zhèlǐ.» Eu fico aqui às sete toda manhã.'],
        A2: ['我每天早上七点在这里，每天！', 'Eu fico aqui às sete toda manhã, todo dia!'],
        B1: ['我每天早上七点在这儿，每天！', 'Eu fico aqui às sete toda manhã, todo dia!'],
      }),
      diz('laozhou', {
        A1: ['阿强晚上打鼓了。', '«Ā Qiáng wǎnshang dǎ gǔ le.» O Ā Qiáng tocou tambor de noite.'],
        A2: ['阿强晚上打鼓了，打了一晚上！', 'O Ā Qiáng tocou tambor de noite; tocou a noite inteira!'],
        B1: ['阿强晚上打鼓了，打了一晚上，没睡觉！', 'O Ā Qiáng tocou tambor de noite; tocou a noite inteira e não dormiu!'],
      }),
      diz('laozhou', {
        A1: ['他说：我头疼。', '«Tā shuō: wǒ tóu téng.» Ele disse: estou com dor de cabeça.'],
        A2: ['他说：我头疼。你也没睡吧？', 'Ele disse: estou com dor de cabeça. Você também não dormiu, né?'],
        B1: ['他说：我头疼。你也没睡吧？', 'Ele disse: estou com dor de cabeça. Você também não dormiu, né?'],
      }),
      diz('laozhou', {
        A1: ['大皮院有药店。', '«Dàpíyuàn yǒu yàodiàn.» No Dapiyuan tem farmácia.'],
        A2: ['大皮院有药店，何姐的店。', 'No Dapiyuan tem farmácia, a loja da Hé Jiě.'],
        B1: ['大皮院有药店，何姐的店。你去买药，好吗？', 'No Dapiyuan tem farmácia, a loja da Hé Jiě. Vá comprar remédio, pode ser?'],
      }),
      diz('laozhou', {
        A1: ['告诉阿强：多喝热水！', '«Gàosu Ā Qiáng: duō hē rè shuǐ!» Diga ao Ā Qiáng: beba muita água quente!'],
        A2: ['告诉阿强：多喝热水，少打鼓！', 'Diga ao Ā Qiáng: beba muita água quente e toque menos tambor!'],
        B1: ['告诉阿强：多喝热水，这两天少打鼓！', 'Diga ao Ā Qiáng: beba muita água quente e toque menos tambor nestes dias!'],
      }),
    ],
    choices: [
      { // errada: dinheiro no lugar das horas (二十块 por 几点); ele reformula com a pergunta certa
        de: por('现在二十块！', '现在二十块，不对，几点？', '现在二十块！哦，不对，现在几点？'),
        pt: por('«Xiànzài èrshí kuài!» Agora são vinte yuan!', 'Agora são vinte yuan; não, que horas?', 'Agora são vinte yuan! Ah, não, que horas são agora?'), ok: false,
        reply: [diz('laozhou', {
          A1: ['二十块？那是钱！你说：现在几点？', '«Èrshí kuài? Nà shì qián! Nǐ shuō: xiànzài jǐ diǎn?» Vinte yuan? Isso é dinheiro! Diga: que horas são agora?'],
          A2: ['二十块？那是钱，不是时间！你说：现在几点？', 'Vinte yuan? Isso é dinheiro, não hora! Diga: que horas são agora?'],
          B1: ['二十块？那是钱！问时间，我们说：现在几点？', 'Vinte yuan? Isso é dinheiro! Para perguntar a hora, a gente diz: que horas são agora?'],
        })],
      },
      { // curiosidade: a rotina dele (我七点起床, 每天)
        de: por('你每天几点起床？', '你每天几点起床？也七点吗？', '你每天几点起床？也是早上七点吗？'),
        pt: por('«Nǐ měitiān jǐ diǎn qǐchuáng?» Que horas você levanta todo dia?', 'Que horas você levanta todo dia? Também às sete?', 'Que horas você levanta todo dia? Também às sete da manhã?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['我七点起床，每天！', '«Wǒ qī diǎn qǐchuáng, měitiān!» Eu levanto às sete, todo dia!'],
          A2: ['我七点起床，每天！老了，睡不多。', 'Eu levanto às sete, todo dia! Já estou velho; não durmo muito.'],
          B1: ['我七点起床，每天！老了，睡不多，起得早！', 'Eu levanto às sete, todo dia! Já estou velho; não durmo muito e levanto cedo!'],
        })],
      },
      { // curiosidade: o caminho da farmácia (药店 na boca do herói)
        de: por('药店在哪儿？', '药店在哪儿？远吗？', '大皮院的药店在哪儿？远不远？'),
        pt: por('«Yàodiàn zài nǎr?» Onde fica a farmácia?', 'Onde fica a farmácia? É longe?', 'Onde fica a farmácia do Dapiyuan? É longe ou não?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['大皮院！往前走。', '«Dàpíyuàn! Wǎng qián zǒu.» No Dapiyuan! Siga em frente.'],
          A2: ['大皮院！往前走，旁边有药店。', 'No Dapiyuan! Siga em frente; tem farmácia ao lado.'],
          B1: ['大皮院！往前走，药店就在旁边，不远！', 'No Dapiyuan! Siga em frente; a farmácia fica logo ao lado, não é longe!'],
        })],
      },
      { // certa: pergunta as horas; grava a flag e manda à farmácia
        de: por('现在几点？', '现在几点？我要去药店。', '现在几点？我得去大皮院买药。'),
        pt: por('«Xiànzài jǐ diǎn?» Que horas são agora?', 'Que horas são agora? Preciso ir à farmácia.', 'Que horas são agora? Tenho de ir ao Dapiyuan comprar remédio.'), ok: true,
        producoes: por(
          ['现在几点了？', '老周，现在几点？', '请问，现在几点？'],
          ['现在几点？', '现在几点了？', '老周，现在几点？我要去药店。'],
          ['现在几点？', '老周，现在几点？', '老周，现在几点了？我要去买药。'],
        ),
        set: ['meitian:laozhou'], reward: { xp: 10, friend: 'Lǎo Zhōu', stat: { cultura: 1 } }, rewardOnce: 'meitian:laozhou:xp', effect: 'fechar',
        reply: [
          diz('laozhou', {
            A1: ['现在七点半。', '«Xiànzài qī diǎn bàn.» Agora são sete e meia.'],
            A2: ['现在七点半。药店不远，往前走！', 'Agora são sete e meia. A farmácia não é longe; siga em frente!'],
            B1: ['现在七点半。药店不远，往前走，旁边就是！', 'Agora são sete e meia. A farmácia não é longe; siga em frente, fica logo ao lado!'],
          }),
          diz('laozhou', {
            A1: ['药店不远，往前走！', '«Yàodiàn bù yuǎn, wǎng qián zǒu!» A farmácia não é longe; siga em frente!'],
            A2: ['买药以后，告诉阿强：多喝热水！', 'Depois de comprar o remédio, diga ao Ā Qiáng: beba muita água quente!'],
            B1: ['买药以后，告诉阿强：多喝热水，这两天少打鼓！', 'Depois de comprar o remédio, diga ao Ā Qiáng: beba muita água quente e toque menos tambor nestes dias!'],
          }),
        ],
      },
    ],
  }

  // 3. Hé Jiě (farmácia no 大皮院): o remédio, 一天三次 e o conselho de sempre (多喝热水).
  const hejie_meitian: DialogNode = {
    curriculo: ['zh.can.comprar-remedio', 'zh.can.explicar-sintomas', 'zh.gram.zenme-le'],
    lines: [
      diz('hejie', {
        A1: ['你好！你怎么了？', '«Nǐ hǎo! Nǐ zěnme le?» Olá! O que houve?'],
        A2: ['你好！你怎么了？哪儿不舒服？', 'Olá! O que houve? O que você está sentindo?'],
        B1: ['你好！你怎么了？哪儿不舒服？你看起来很累！', 'Olá! O que houve? O que você está sentindo? Você parece cansado!'],
      }),
      diz('hejie', {
        A1: ['阿强也头疼？', '«Ā Qiáng yě tóu téng?» O Ā Qiáng também está com dor de cabeça?'],
        A2: ['阿强也头疼？他晚上打鼓了！', 'O Ā Qiáng também está com dor de cabeça? Ele tocou tambor de noite!'],
        B1: ['阿强也头疼？他晚上打鼓，打了一晚上！', 'O Ā Qiáng também está com dor de cabeça? Ele tocou tambor de noite, a noite inteira!'],
      }),
      // eco do outro fio: a encomenda da mãe (flag própria)
      diz('hejie', {
        A1: ['老白妈妈给的快递？真好！', '«Lǎo Bái māma gěi de kuàidì? Zhēn hǎo!» A encomenda da mãe do Lǎo Bái? Que bom!'],
        A2: ['老白妈妈给的快递到了？他妈妈真好！', 'A encomenda da mãe do Lǎo Bái chegou? A mãe dele é ótima!'],
        B1: ['老白妈妈给的快递到了？他妈妈最好，什么都想着他们！', 'A encomenda da mãe do Lǎo Bái chegou? A mãe dele é a melhor; pensa em tudo para eles!'],
      }, 'jiaren:liushifu'),
    ],
    choices: [
      { // errada: pede água em vez de remédio; ela reformula com a forma certa
        de: por('我要热水。', '我要热水，不要药。', '我要热水，不要药，谢谢。'),
        pt: por('«Wǒ yào rè shuǐ.» Eu quero água quente.', 'Eu quero água quente, não remédio.', 'Eu quero água quente, não remédio, obrigado.'), ok: false,
        reply: [
          diz('hejie', {
            A1: ['热水？好！可是你要药。', '«Rè shuǐ? Hǎo! Kěshì nǐ yào yào.» Água quente? Boa! Mas você precisa de remédio.'],
            A2: ['热水？好！可是你头疼，要药。', 'Água quente? Boa! Mas você está com dor de cabeça; precisa de remédio.'],
            B1: ['热水？好！可是你头疼，得吃药。', 'Água quente? Boa! Mas você está com dor de cabeça; tem de tomar remédio.'],
          }),
          diz('hejie', {
            A1: ['你说：我头疼，有药吗？', '«Nǐ shuō: wǒ tóu téng, yǒu yào ma?» Diga: estou com dor de cabeça, tem remédio?'],
            A2: ['你说：我头疼，有药吗？', 'Diga: estou com dor de cabeça, tem remédio?'],
            B1: ['你说：我头疼，有药吗？', 'Diga: estou com dor de cabeça, tem remédio?'],
          }),
        ],
      },
      { // curiosidade: a dose (一天三次 na boca do herói)
        de: por('一天三次？', '这个药一天三次？', '这个药一天三次，对吗？'),
        pt: por('«Yì tiān sān cì?» Três vezes por dia?', 'Este remédio é três vezes por dia?', 'Este remédio é três vezes por dia, certo?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['对！一天三次，多喝热水！', '«Duì! Yì tiān sān cì, duō hē rè shuǐ!» Isso! Três vezes por dia, e beba muita água quente!'],
          A2: ['对！一天三次，吃饭以后吃，多喝热水！', 'Isso! Três vezes por dia, depois de comer; e beba muita água quente!'],
          B1: ['对！一天三次，吃饭以后吃。还有，多喝热水！', 'Isso! Três vezes por dia, depois de comer. E também: beba muita água quente!'],
        })],
      },
      { // curiosidade: o conselho de sempre (多喝热水 na boca do herói)
        de: por('多喝热水？', '多喝热水，好吗？', '多喝热水就行了吗？'),
        pt: por('«Duō hē rè shuǐ?» Beber muita água quente?', 'Beber muita água quente, faz bem?', 'Só beber muita água quente já resolve?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['对！多喝热水，每天！', '«Duì! Duō hē rè shuǐ, měitiān!» Isso! Beba muita água quente, todo dia!'],
          A2: ['对！多喝热水，这两天少打鼓！', 'Isso! Beba muita água quente e toque menos tambor nestes dias!'],
          B1: ['对！多喝热水，这两天少打鼓，多睡觉！', 'Isso! Beba muita água quente, toque menos tambor nestes dias e durma mais!'],
        })],
      },
      { // certa: o sintoma e o pedido do remédio; grava a flag final do fio
        de: por('我头疼，有药吗？', '我头疼，有药吗？', '我头疼，一晚上没睡。有药吗？'),
        pt: por('«Wǒ tóu téng, yǒu yào ma?» Estou com dor de cabeça, tem remédio?', 'Estou com dor de cabeça, tem remédio?', 'Estou com dor de cabeça; não dormi a noite inteira. Tem remédio?'), ok: true,
        producoes: por(
          ['我头疼。', '我头很疼，有药吗？', '何姐，我头疼，有药吗？'],
          ['我头疼。', '我头很疼，有药吗？', '何姐，我头疼，有药吗？'],
          ['我头疼。', '我头疼，有药吗？', '我头很疼，有药吗？', '我头很疼，一晚上没睡。'],
        ),
        set: ['meitian:hejie'], reward: { xp: 20, friend: 'Hé Jiě', stat: { cultura: 1 } }, rewardOnce: 'meitian:hejie:xp', effect: 'fechar',
        reply: [
          diz('hejie', {
            A1: ['有！这个药，一天三次。', '«Yǒu! Zhège yào, yì tiān sān cì.» Tem! Este remédio, três vezes por dia.'],
            A2: ['有！这个药一天三次，吃饭以后吃。', 'Tem! Este remédio é três vezes por dia, depois de comer.'],
            B1: ['有！这个药一天三次，吃饭以后吃。明天还不舒服，就再来！', 'Tem! Este remédio é três vezes por dia, depois de comer. Se amanhã ainda estiver mal, volte!'],
          }),
          diz('hejie', {
            A1: ['也告诉阿强：多喝热水！', '«Yě gàosu Ā Qiáng: duō hē rè shuǐ!» Diga ao Ā Qiáng também: beba muita água quente!'],
            A2: ['也告诉阿强：多喝热水，少打鼓！', 'Diga ao Ā Qiáng também: beba muita água quente e toque menos tambor!'],
            B1: ['也告诉阿强：多喝热水，这两天少打鼓！', 'Diga ao Ā Qiáng também: beba muita água quente e toque menos tambor nestes dias!'],
          }),
        ],
      },
    ],
  }

  return { aqiang_meitian, laozhou_meitian, hejie_meitian }
}

export const MEITIAN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o Ā Qiáng já mostrou o tambor (aqiang:dagu). */
export const FIO_MEITIAN: Fio = {
  id: 'meitian', titulo: 'O tambor de cada dia', abre: 'aqiang:dagu',
  etapas: [
    { feito: 'meitian:aqiang', objetivo: 'Conte ao Ā Qiáng a que horas você levanta todo dia', onde: 'Ā Qiáng, no 鼓楼东广场, entre a árvore oeste e o 1º quiosque' },
    { feito: 'meitian:laozhou', objetivo: 'Pergunte as horas ao Lǎo Zhōu e o caminho da farmácia', onde: 'praça da Torre do Tambor (鼓楼), onde o Lǎo Zhōu fica de manhã' },
    { feito: 'meitian:hejie', objetivo: 'Compre remédio para a dor de cabeça e ouça o conselho da Hé Jiě', onde: 'farmácia (药店) da Hé Jiě, no 大皮院, calçada oeste' },
  ],
}
