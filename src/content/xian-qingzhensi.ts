// Missão "A Grande Mesquita" (fio `qingzhensi` do caderno; issue #832). Gancho: depois que a Xiǎo Yún recebe o
// herói na entrada sul da Beiyuanmen (`xiaoyun:beiyuanmen`), o Ā Qiáng (aqiang_dagu) no 鼓楼东广场 ouve a
// apresentação do herói (`我是巴西人`) e indica o caminho da Grande Mesquita (`清真寺怎么走`, `一直往前走`,
// Lições 1 e 7); na farmácia do 大皮院, bem ao lado da antiga mesquita do Dapiyuan, a Hé Jiě (hejie_yaodian)
// pergunta o que o herói sente (`你怎么了？哪儿不舒服？`), ouve o sintoma (`我头疼`) e oferece `热水`; na saída
// do 西安站, o Liú Shīfu (liushifu_chuzuche), vizinho da Xiǎo Yún, orienta a linha de `地铁` (`师傅，去清真寺坐
// 地铁几号线？`) e reforça `感冒药`/`体温计`/`多喝热水`.
// Fato real: o bairro muçulmano de Xi'an abriga tanto a Grande Mesquita de Huajuexiang (化觉巷清真大寺) quanto
// a mesquita histórica de Dapiyuan (大皮院清真寺, dinastia Ming), ambas a poucos minutos a pé da Torre do Tambor.
// Paralela aos fios `jiaren`, `meitian`, `zhonglou`, `bangmang`, `lazi`, `ditu` e `liangpi`. A Hé Jiě entra
// como etapa 2 (preservando a conversa livre dela quando o fio não está aberto).
// Só dados (T-06). Flags `qingzhensi:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Ā Qiáng (鼓楼东广场): depois de falar com a Xiǎo Yún, apresentar-se (我是巴西人, 叫, 是) e perguntar o caminho da 清真寺.
  const aqiang_qingzhensi: DialogNode = {
    curriculo: ['zh.can.apresentar-se', 'zh.can.perguntar-caminho', 'zh.lex.清真寺', 'zh.gram.jiao-nome', 'zh.gram.shi'],
    lines: [
      diz('aqiang', {
        A1: ['你好！我叫阿强！', '«Nǐ hǎo! Wǒ jiào Ā Qiáng!» Olá! Eu me chamo Ā Qiáng!'],
        A2: ['你好！我叫阿强，小云说你是她的朋友！', 'Olá! Eu me chamo Ā Qiáng; a Xiǎo Yún disse que você é amigo(a) dela!'],
        B1: ['你好！我叫阿强，刚听小云说北院门来了个新朋友！', 'Olá! Eu me chamo Ā Qiáng; acabei de ouvir da Xiǎo Yún que chegou um(a) amigo(a) novo(a) na Beiyuanmen!'],
      }),
      diz('aqiang', {
        A1: ['你是哪国人？', '«Nǐ shì nǎ guó rén?» De que país você é?'],
        A2: ['你是从哪儿来的？', 'De onde você vem?'],
        B1: ['你是从哪儿来西安玩的？', 'De onde você veio visitar Xi\'an?'],
      }),
      diz('aqiang', {
        A1: ['化觉巷有清真寺，很美！', '«Huàjuéxiàng yǒu qīngzhēnsì, hěn měi!» Na Huajuexiang tem a mesquita, é muito bonita!'],
        A2: ['化觉巷有清真寺，大皮院也有，在药店旁边！', 'Na Huajuexiang tem uma mesquita; no Dapiyuan também tem uma, ao lado da farmácia!'],
        B1: ['化觉巷和大皮院都有老清真寺，大皮院清真寺在何姐药店旁边，对面也很大！', 'Tanto na Huajuexiang quanto no Dapiyuan há mesquitas antigas; a do Dapiyuan fica ao lado da farmácia da Hé Jiě, e em frente é bem amplo!'],
      }),
      // eco do fio `liangpi` (flag de fio)
      diz('aqiang', {
        A1: ['你买了肉夹馍和凉皮？', '«Nǐ mǎi le ròujiāmó hé liángpí?» Você comprou ròujiāmó e liángpí?'],
        A2: ['苏静说你给老周带了肉夹馍和凉皮！', 'A Sū Jìng contou que você levou ròujiāmó e liángpí para o Lǎo Zhōu!'],
        B1: ['苏静说你买了老白的肉夹馍和凉皮带给老周？老周肯定很高兴！', 'A Sū Jìng contou que você pegou ròujiāmó e liángpí do Lǎo Bái para o Lǎo Zhōu? Ele com certeza ficou feliz!'],
      }, 'liangpi:sujing'),
      // eco do fio `meitian` (flag de fio)
      diz('aqiang', {
        A1: ['我每天七点起床打鼓！', '«Wǒ měitiān qī diǎn qǐchuáng dǎ gǔ!» Eu levanto às sete todo dia para tocar tambor!'],
        A2: ['你还记得吗？我想每天七点起床打鼓！', 'Você lembra? Eu quero levantar às sete todo dia para tocar tambor!'],
        B1: ['上次跟你说过，我现在还是每天七点起床，打完鼓再逛北院门！', 'Como te contei da outra vez, continuo levantando às sete todo dia para tocar tambor antes de passear pela Beiyuanmen!'],
      }, 'meitian:aqiang'),
    ],
    choices: [
      { // errada: diz que não conhece a Xiǎo Yún e vai dormir (sem sobrepor 我是巴西人 / 清真寺 / 怎么走)
        de: por('我不认识小云，我要睡觉。', '我不认识小云，我现在要回家睡觉。', '我不认识小云，今天太累了，我要睡觉。'),
        pt: por('«Wǒ bú rènshi Xiǎo Yún, wǒ yào shuìjiào.» Eu não conheço a Xiǎo Yún, eu quero dormir.', 'Eu não conheço a Xiǎo Yún, agora quero ir para casa dormir.', 'Eu não conheço a Xiǎo Yún; estou cansado demais hoje, quero dormir.'), ok: false,
        // Recusas/confusões próximas: reconhecidas como erro antes do fuzzy match.
        producoes: ['我不是巴西人，不去清真寺', '我是巴西人，我要去西安站'],
        reply: [
          diz('aqiang', {
            A1: ['哈哈，小云说你是她的朋友！', '«Hāhā, Xiǎo Yún shuō nǐ shì tā de péngyou!» Haha, a Xiǎo Yún disse que você é amigo(a) dela!'],
            A2: ['哈哈，别开玩笑了！小云说你是巴西人！', 'Haha, sem brincadeira! A Xiǎo Yún disse que você é do Brasil!'],
            B1: ['哈哈，别逗了！小云刚才还说她见到一位巴西朋友！', 'Haha, não brinca! A Xiǎo Yún acabou de dizer que encontrou um(a) amigo(a) brasileiro(a)!'],
          }),
          diz('aqiang', {
            A1: ['你说：我是巴西人。清真寺怎么走？', '«Nǐ shuō: wǒ shì Bāxī rén. Qīngzhēnsì zěnme zǒu?» Diga: eu sou brasileiro(a). Como vou para a mesquita?'],
            A2: ['你说：你好，我是巴西人！请问，去清真寺怎么走？', 'Diga: olá, eu sou brasileiro(a)! Por favor, como vou para a mesquita?'],
            B1: ['你说：你好阿强，我是巴西人，请问去清真寺怎么走？', 'Diga: olá Ā Qiáng, eu sou brasileiro(a); por favor, como chego à mesquita?'],
          }),
        ],
      },
      { // curiosidade 1: perguntar o nome e confirmar a mesquita no Dapiyuan (reusa 对面 na boca do Ā Qiáng!)
        de: por('你叫阿强吗？药店对面大吗？', '你叫阿强吗？大皮院也有清真寺吗？', '你叫阿强吗？大皮院药店旁边也有清真寺吗？'),
        pt: por('«Nǐ jiào Ā Qiáng ma? Yàodiàn duìmiàn dà ma?» Você se chama Ā Qiáng? Em frente à farmácia é grande?', 'Você se chama Ā Qiáng? No Dapiyuan também tem mesquita?', 'Você se chama Ā Qiáng? Ao lado da farmácia no Dapiyuan também há uma mesquita?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['对！我叫阿强！药店对面很好看！', '«Duì! Wǒ jiào Ā Qiáng! Yàodiàn duìmiàn hěn hǎokàn!» Sim! Me chamo Ā Qiáng! Em frente à farmácia é muito bonito!'],
          A2: ['对，我叫阿强！清真寺在药店旁边，对面很好看！', 'Sim, me chamo Ā Qiáng! A mesquita fica ao lado da farmácia, e em frente é bem bonito!'],
          B1: ['对，我叫阿强！大皮院清真寺就在何姐药店旁边，对面有很多店，非常好看！', 'Sim, me chamo Ā Qiáng! A mesquita do Dapiyuan fica ao lado da farmácia da Hé Jiě, com várias lojas em frente, muito bonito!'],
        })],
      },
      { // curiosidade 2: conexão com a Yáng Āyí na Huajuexiang
        de: por('杨阿姨的店也在化觉巷吗？', '杨阿姨的皮影店就在化觉巷旁边吗？', '化觉巷清真寺旁边就是杨阿姨的皮影店吗？'),
        pt: por('«Yáng Āyí de diàn yě zài Huàjuéxiàng ma?» A loja da Yáng Āyí também fica na Huajuexiang?', 'A loja de teatro de sombras da Yáng Āyí fica bem na Huajuexiang?', 'A loja de teatro de sombras da Yáng Āyí fica logo ao lado da mesquita da Huajuexiang?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['对！她做皮影，店在旁边！', '«Duì! Tā zuò píyǐng, diàn zài pángbiān!» Sim! Ela faz teatro de sombras, a loja fica ao lado!'],
          A2: ['对！杨阿姨用刻刀和牛皮做皮影，在清真寺旁边！', 'Sim! A Yáng Āyí usa faca de entalhe e couro de boi no teatro de sombras, ao lado da mesquita!'],
          B1: ['对！杨阿姨在化觉巷用刻刀和牛皮做皮影，走过去也能看清真寺！', 'Sim! A Yáng Āyí faz teatro de sombras com faca de entalhe e couro de boi na Huajuexiang; passando lá dá para ver a mesquita!'],
        })],
      },
      { // certa: apresentar-se (我是巴西人) e perguntar o caminho da 清真寺; manda à Hé Jiě no 大皮院
        de: por('我是巴西人。清真寺怎么走？', '你好，我是巴西人！请问，去清真寺怎么走？', '你好阿强，我是巴西人，请问去清真寺怎么走？'),
        pt: por('«Wǒ shì Bāxī rén. Qīngzhēnsì zěnme zǒu?» Eu sou brasileiro(a). Como vou para a mesquita?', 'Olá, eu sou brasileiro(a)! Por favor, como vou para a mesquita?', 'Olá Ā Qiáng, eu sou brasileiro(a); por favor, como chego à mesquita?'), ok: true,
        producoes: por(
          ['我是巴西人，请问清真寺在哪儿？', '清真寺怎么走？我是巴西人。', '我是巴西人，去清真寺怎么走？'],
          ['我是巴西人！清真寺在哪儿，怎么走？', '你好，我是巴西人，清真寺怎么走？', '请问，去清真寺怎么走？我是巴西人！'],
          ['我是巴西人，请问清真寺在哪儿，怎么走？', '你好阿强，我是巴西人，清真寺怎么走？', '阿强你好，我是巴西人，请问清真寺怎么走？'],
        ),
        set: ['qingzhensi:aqiang'], reward: { xp: 10, friend: 'Ā Qiáng', stat: { cultura: 1 } }, rewardOnce: 'qingzhensi:aqiang:xp', effect: 'fechar',
        reply: [
          diz('aqiang', {
            A1: ['一直往前走！不远！', '«Yìzhí wǎng qián zǒu! Bù yuǎn!» Siga sempre em frente! Não é longe!'],
            A2: ['巴西朋友！一直往前走！先去大皮院药店找何姐！', 'Amigo(a) do Brasil! Siga sempre em frente! Passe antes na farmácia da Hé Jiě no Dapiyuan!'],
            B1: ['欢迎巴西朋友！一直往前走就能到大皮院，何姐的药店就在清真寺旁边！', 'Bem-vindo(a), amigo(a) do Brasil! Siga sempre em frente até o Dapiyuan; a farmácia da Hé Jiě fica ao lado da mesquita!'],
          }),
          diz('aqiang', {
            A1: ['大皮院药店在清真寺旁边！', '«Dàpíyuàn yàodiàn zài qīngzhēnsì pángbiān!» A farmácia do Dapiyuan fica ao lado da mesquita!'],
            A2: ['大皮院清真寺就在何姐药店旁边。', 'A mesquita do Dapiyuan fica logo ao lado da farmácia da Hé Jiě.'],
            B1: ['今天风大，去何姐那里多喝热水再看清真寺！', 'Hoje venta muito; beba bastante água quente com a Hé Jiě antes de visitar a mesquita!'],
          }),
        ],
      },
    ],
  }

  // 2. Hé Jiě (大皮院 药店): ao lado da 大皮院清真寺; perguntar o que houve (怎么了), ouvir sintoma (我头疼) e oferecer 热水.
  const hejie_qingzhensi: DialogNode = {
    curriculo: ['zh.lex.药店', 'zh.lex.热水', 'zh.lex.清真寺', 'zh.gram.zenme-le', 'zh.can.explicar-sintomas'],
    lines: [
      diz('hejie', {
        A1: ['你好！这里是大皮院药店。', '«Nǐ hǎo! Zhèlǐ shì Dàpíyuàn yàodiàn.» Olá! Aqui é a farmácia do Dapiyuan.'],
        A2: ['你好！阿强让你来大皮院看清真寺了吧？', 'Olá! O Ā Qiáng te mandou vir ao Dapiyuan ver a mesquita, né?'],
        B1: ['你好！阿强说你要来逛大皮院清真寺？它就在我药店旁边！', 'Olá! O Ā Qiáng disse que você vinha visitar a mesquita do Dapiyuan? Ela fica bem ao lado da minha farmácia!'],
      }),
      diz('hejie', {
        A1: ['你怎么了？哪儿不舒服？', '«Nǐ zěnme le? Nǎr bù shūfu?» O que houve com você? O que está sentindo?'],
        A2: ['今天风很大，你怎么了？哪儿不舒服？', 'Hoje venta muito; o que houve com você? O que está sentindo?'],
        B1: ['你在外面走了这么久，风又大，你怎么了？哪儿不舒服吗？', 'Você andou tanto lá fora com esse vento; o que houve? Está sentindo algum mal-estar?'],
      }),
      diz('hejie', {
        A1: ['药店有热水！多喝热水！', '«Yàodiàn yǒu rèshuǐ! Duō hē rèshuǐ!» A farmácia tem água quente! Beba muita água quente!'],
        A2: ['进药店坐一下吧，这里有热水，多喝热水就不冷了！', 'Entre na farmácia e sente um pouco; aqui tem água quente, beber muita água quente tira o frio!'],
        B1: ['快进药店休息一下，我这里一直有热水，喝热水以后再去看旁边的清真寺！', 'Entre logo na farmácia para descansar um pouco; sempre tenho água quente aqui, e depois você vai ver a mesquita ao lado!'],
      }),
      // eco do fio `liangpi` (flag de fio)
      diz('hejie', {
        A1: ['老周吃了肉夹馍？真好！', '«Lǎo Zhōu chī le ròujiāmó? Zhēn hǎo!» O Lǎo Zhōu comeu ròujiāmó? Que bom!'],
        A2: ['老周吃了肉夹馍，也喝热茶？这样就不冷了！', 'O Lǎo Zhōu comeu ròujiāmó e tomou chá quente? Assim não passa frio!'],
        B1: ['听说你给老周送了肉夹馍？他喝热茶、吃热的，今天一定很舒服！', 'Ouvi dizer que você levou ròujiāmó para o Lǎo Zhōu? Comendo quentinho com chá quente, hoje ele deve estar ótimo!'],
      }, 'liangpi:laozhou'),
      // eco do fio `bangmang` (flag de fio)
      diz('hejie', {
        A1: ['我有新手机了！谢谢！', '«Wǒ yǒu xīn shǒujī le! Xièxie!» Já tenho celular novo! Obrigada!'],
        A2: ['上次方丽帮我选的新手机真好用，谢谢你们！', 'O celular novo que a Fāng Lì me ajudou a escolher da outra vez é ótimo, obrigada!'],
        B1: ['感谢上次你和方丽帮我买了新手机，现在药店联系老朋友方便多了！', 'Obrigada por você e a Fāng Lì me ajudarem a comprar o celular novo; agora falo muito mais fácil com os velhos amigos!'],
      }, 'bangmang:sujing'),
    ],
    choices: [
      { // errada: pede um tambor grande na farmácia (sem sobrepor 我头疼 / 药店 / 热水 / 清真寺)
        de: por('我要买一个大鼓！', '我想在这里买一个大鼓！', '何姐，我想买一个大鼓带回家！'),
        pt: por('«Wǒ yào mǎi yí gè dàgǔ!» Eu quero comprar um tambor grande!', 'Eu quero comprar um tambor grande aqui!', 'Hé Jiě, quero comprar um tambor grande para levar para casa!'), ok: false,
        producoes: ['我不头疼，不要热水', '我肚子疼，不要热水'],
        reply: [
          diz('hejie', {
            A1: ['哈哈，这里是药店，没有大鼓！', '«Hāhā, zhèlǐ shì yàodiàn, méiyǒu dàgǔ!» Haha, aqui é uma farmácia, não tem tambor grande!'],
            A2: ['哈哈，大鼓在鼓楼，我这里是药店！', 'Haha, tambor grande fica na Torre do Tambor; aqui é uma farmácia!'],
            B1: ['哈哈，我开了二十年药店，从来不卖大鼓！今天风大，你头疼了吧？', 'Haha, faz vinte anos que tenho esta farmácia e nunca vendo tambor grande! Hoje venta muito, você ficou com dor de cabeça, né?'],
          }),
          diz('hejie', {
            A1: ['你说：我头疼，药店有热水吗？', '«Nǐ shuō: wǒ tóu téng, yàodiàn yǒu rèshuǐ ma?» Diga: estou com dor de cabeça, a farmácia tem água quente?'],
            A2: ['你说：风大，我头疼，药店有热水吗？', 'Diga: o vento está forte, estou com dor de cabeça; a farmácia tem água quente?'],
            B1: ['你说：今天风大，我头疼，药店有热水吗？然后我去看清真寺！', 'Diga: hoje venta muito, estou com dor de cabeça; a farmácia tem água quente? Depois vou ver a mesquita!'],
          }),
        ],
      },
      { // curiosidade 1: 大皮院清真寺 ao lado da farmácia
        de: por('清真寺在旁边吗？', '大皮院清真寺就在旁边吗？', '大皮院清真寺就在这家药店旁边吗？'),
        pt: por('«Qīngzhēnsì zài pángbiān ma?» A mesquita fica ao lado?', 'A mesquita do Dapiyuan fica bem ao lado?', 'A mesquita do Dapiyuan fica logo ao lado desta farmácia?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['对！清真寺就在旁边！', '«Duì! Qīngzhēnsì jiù zài pángbiān!» Sim! A mesquita fica bem ao lado!'],
          A2: ['对！大皮院清真寺就在我药店旁边，很好看！', 'Sim! A mesquita do Dapiyuan fica bem ao lado da minha farmácia; é muito bonita!'],
          B1: ['对！大皮院清真寺是很老的寺，就在我药店旁边，里面特别好看！', 'Sim! A mesquita do Dapiyuan é um templo muito antigo, bem ao lado da farmácia; lá dentro é super bonito!'],
        })],
      },
      { // curiosidade 2: preço canônico do 感冒药 (二十块)
        de: por('感冒药二十块吗？', '何姐，感冒药还是二十块吗？', '何姐，店里的感冒药还是一共二十块吗？'),
        pt: por('«Gǎnmàoyào èrshí kuài ma?» O remédio para resfriado custa vinte yuan?', 'Hé Jiě, o remédio para resfriado continua vinte yuan?', 'Hé Jiě, o remédio para resfriado da loja continua vinte yuan no total?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['对！感冒药二十块，一天三次！', '«Duì! Gǎnmàoyào èrshí kuài, yì tiān sān cì!» Sim! O remédio para resfriado custa vinte yuan, três vezes ao dia!'],
          A2: ['对！感冒药二十块，一天三次，多喝热水！', 'Sim! O remédio para resfriado custa vinte yuan, três vezes ao dia, e muita água quente!'],
          B1: ['对，一直都是二十块！一天三次，吃饭以后吃，最重要的是多喝热水！', 'Sim, sempre foi vinte yuan! Três vezes ao dia, depois de comer, e o mais importante é beber muita água quente!'],
        })],
      },
      { // certa: explicar sintoma (我头疼) e pedir 热水 na 药店; manda ao Liú Shīfu no 西安站
        de: por('我头疼，药店有热水吗？', '风大，我头疼，药店有热水吗？', '今天风大，我头疼，药店有热水吗？然后我去看清真寺！'),
        pt: por('«Wǒ tóu téng, yàodiàn yǒu rèshuǐ ma?» Estou com dor de cabeça, a farmácia tem água quente?', 'O vento está forte, estou com dor de cabeça; a farmácia tem água quente?', 'Hoje venta muito, estou com dor de cabeça; a farmácia tem água quente? Depois vou ver a mesquita!'), ok: true,
        producoes: por(
          ['我头疼，请问有热水吗？', '何姐，我头疼，药店有热水吗？', '我有点儿头疼，有热水吗？'],
          ['我头疼，请问药店有热水吗？', '今天风大，我头疼，有热水吗？', '何姐，我头疼，给我一点儿热水吧！'],
          ['我头疼，药店有热水吗？然后我去旁边看清真寺！', '风太大了，我头疼，请问药店有热水吗？', '何姐，我头疼，请给我热水，然后我去看清真寺！'],
        ),
        set: ['qingzhensi:hejie'], reward: { xp: 10, friend: 'Hé Jiě', stat: { cultura: 1 } }, rewardOnce: 'qingzhensi:hejie:xp', effect: 'fechar',
        reply: [
          diz('hejie', {
            A1: ['有！给你热水！多喝热水！', '«Yǒu! Gěi nǐ rèshuǐ! Duō hē rèshuǐ!» Tem! Toma água quente! Beba muita água quente!'],
            A2: ['有！快喝热水！以后去西安站找刘师傅！', 'Tem! Beba logo água quente! Depois vá falar com o Liú Shīfu na Estação de Xi\'an!'],
            B1: ['当然有！多喝热水，休息一下。你去西安站找刘师傅，问问坐地铁怎么方便！', 'Claro que tem! Beba água quente e descanse um pouco. Passe na Estação de Xi\'an falar com o Liú Shīfu sobre o metrô!'],
          }),
          diz('hejie', {
            A1: ['你去西安站找刘师傅！', '«Nǐ qù Xī\'ān Zhàn zhǎo Liú Shīfu!» Vá procurar o Liú Shīfu na Estação de Xi\'an!'],
            A2: ['刘师傅在西安站外面，很懂地铁！', 'O Liú Shīfu fica fora da Estação de Xi\'an e conhece bem o metrô!'],
            B1: ['刘师傅很实在，坐地铁快的时候他就让你坐地铁！', 'O Liú Shīfu é muito honesto: quando o metrô é mais rápido, ele mesmo manda ir de metrô!'],
          }),
        ],
      },
    ],
  }

  // 3. Liú Shīfu (站前街 / 西安站): orientar metrô/táxi até a 清真寺 (师傅，去… / 地铁 / 几号线 / 怎么), agradecer e dar 2ª voz a 感冒药 e 体温计.
  const liushifu_qingzhensi: DialogNode = {
    curriculo: ['zh.can.pegar-taxi-ou-metro', 'zh.can.agradecer-e-desculpar', 'zh.lex.热水', 'zh.lex.清真寺', 'zh.gram.zenme'],
    lines: [
      diz('liushifu', {
        A1: ['你好！你是小云的朋友！', '«Nǐ hǎo! Nǐ shì Xiǎo Yún de péngyou!» Olá! Você é amigo(a) da Xiǎo Yún!'],
        A2: ['你好！你是小云的朋友吧？何姐让你来的？', 'Olá! Você é amigo(a) da Xiǎo Yún, né? A Hé Jiě mandou você vir?'],
        B1: ['你好！小云的巴西朋友！何姐说你在大皮院喝热水，现在要去清真寺吗？', 'Olá! O(a) amigo(a) brasileiro(a) da Xiǎo Yún! A Hé Jiě disse que você tomou água quente no Dapiyuan; agora vai à mesquita?'],
      }),
      diz('liushifu', {
        A1: ['去清真寺，怎么去好？', '«Qù qīngzhēnsì, zěnme qù hǎo?» Para ir à mesquita, qual é o melhor jeito?'],
        A2: ['去清真寺不远，今天路堵，坐地铁更快！', 'A mesquita não é longe; hoje tem trânsito, ir de metrô é mais rápido!'],
        B1: ['真的，去北院门和清真寺这一带，今天开车堵，坐地铁更快、更省钱！', 'De verdade, para ir à região da Beiyuanmen e da mesquita, de carro hoje pega trânsito; ir de metrô é mais rápido e mais barato!'],
      }),
      diz('liushifu', {
        A1: ['感冒药和体温计在何姐药店！', '«Gǎnmàoyào hé tǐwēnjì zài Hé Jiě yàodiàn!» O remédio para resfriado e o termômetro ficam na farmácia da Hé Jiě!'],
        A2: ['风大容易不舒服，何姐药店有感冒药和体温计！', 'Com vento forte é fácil passar mal; na farmácia da Hé Jiě tem remédio para resfriado e termômetro!'],
        B1: ['风大，要是不舒服，何姐药店有感冒药和体温计，不过多喝热水最有用！', 'Venta muito; se passar mal, a farmácia da Hé Jiě tem remédio e termômetro, mas beber muita água quente é o mais útil!'],
      }),
      // eco do fio `liangpi` (flag de fio)
      diz('liushifu', {
        A1: ['方丽帮老周买单了？好！', '«Fāng Lì bāng Lǎo Zhōu mǎidān le? Hǎo!» A Fāng Lì pagou a conta para o Lǎo Zhōu? Boa!'],
        A2: ['方丽用手机帮老周买单了？还好有她！', 'A Fāng Lì pagou a conta pelo celular para o Lǎo Zhōu? Ainda bem que temos ela!'],
        B1: ['方丽帮老周买单了？老周没手机，附近的朋友们都很愿意帮他！', 'A Fāng Lì acertou a conta para o Lǎo Zhōu? Como ele não tem celular, os amigos por perto ajudam com gosto!'],
      }, 'liangpi:fangli'),
      // eco do fio `ditu` (flag de fio)
      diz('liushifu', {
        A1: ['你住在鼓楼附近，很近！', '«Nǐ zhù zài Gǔlóu fùjìn, hěn jìn!» Você mora perto da Torre do Tambor, é bem perto!'],
        A2: ['你住在鼓楼附近，星期六看大鼓走路就能到！', 'Você mora perto da Torre do Tambor; no sábado dá para ir a pé ver o tambor grande!'],
        B1: ['你住在鼓楼附近真方便，看完清真寺走路回去，星期六还能直接看大鼓！', 'Morar perto da Torre do Tambor é ótimo: depois da mesquita volta a pé e no sábado ainda vê o tambor grande!'],
      }, 'ditu:liushifu'),
    ],
    choices: [
      { // errada: pede comida de rua ao taxista (sem sobrepor 师傅 / 去清真寺 / 地铁 / 几号线 / 谢谢)
        de: por('我要买肉夹馍和凉皮！', '我要在这里买肉夹馍和凉皮！', '我要买两个肉夹馍和凉皮带走！'),
        pt: por('«Wǒ yào mǎi ròujiāmó hé liángpí!» Eu quero comprar ròujiāmó e liángpí!', 'Eu quero comprar ròujiāmó e liángpí aqui!', 'Eu quero comprar dois ròujiāmó e liángpí para levar!'), ok: false,
        producoes: ['师傅，我不去清真寺，不坐地铁', '师傅，去西安站坐地铁几号线'],
        reply: [
          diz('liushifu', {
            A1: ['哈哈，我开车，不卖吃的！你说：', '«Hāhā, wǒ kāi chē, bú mài chī de! Nǐ shuō:» Haha, eu dirijo, não vendo comida! Diga:'],
            A2: ['哈哈，我是司机，不卖肉夹馍和凉皮！', 'Haha, eu sou motorista, não vendo ròujiāmó nem liángpí!'],
            B1: ['哈哈，我是司机，不卖吃的！吃肉夹馍要去老白那里，找我要问坐车！', 'Haha, eu sou motorista, não vendo comida! Ròujiāmó é com o Lǎo Bái; comigo você pergunta de transporte!'],
          }),
          diz('liushifu', {
            A1: ['师傅，去清真寺坐地铁几号线？谢谢！', '«Shīfu, qù qīngzhēnsì zuò dìtiě jǐ hào xiàn? Xièxie!» Motorista, para ir à mesquita pego qual linha de metrô? Obrigado!'],
            A2: ['你说：师傅，请问去清真寺怎么坐地铁？几号线？谢谢！', 'Diga: motorista, por favor, como vou de metrô até a mesquita? Qual linha? Obrigado!'],
            B1: ['你说：师傅，请问去清真寺坐地铁几号线比较方便？谢谢你！', 'Diga: motorista, por favor, qual linha de metrô pego para ir à mesquita? Obrigado!'],
          }),
        ],
      },
      { // curiosidade 1: cânone — Liú Shīfu é vizinho da Xiǎo Yún
        de: por('你认识小云吗？', '师傅，你和小云住得很近吗？', '师傅，听说你和小云一家住得很近吗？'),
        pt: por('«Nǐ rènshi Xiǎo Yún ma?» Você conhece a Xiǎo Yún?', 'Motorista, você e a Xiǎo Yún moram bem perto?', 'Motorista, ouvi dizer que você mora bem perto da família da Xiǎo Yún?'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['认识！我住小云旁边！', '«Rènshi! Wǒ zhù Xiǎo Yún pángbiān!» Conheço! Eu moro ao lado da Xiǎo Yún!'],
          A2: ['认识！我住在小云旁边，常吃老马的泡馍！', 'Conheço! Moro ao lado da Xiǎo Yún e sempre como o paomo do Lǎo Mǎ!'],
          B1: ['认识，老朋友了！小云在北院门长大，她爷爷老马的泡馍我也经常去吃！', 'Conheço, velhos amigos! A Xiǎo Yún cresceu na Beiyuanmen, e eu também vou sempre comer o paomo do avô dela, o Lǎo Mǎ!'],
        })],
      },
      { // curiosidade 2: reforça 感冒药, 体温计 e 热水 na boca do jogador e do Liú Shīfu (2ª voz!)
        de: por('何姐有感冒药和体温计吗？', '药店有感冒药和体温计吗？也要多喝热水吗？', '何姐药店有感冒药和体温计，可是你也让我多喝热水吗？'),
        pt: por('«Hé Jiě yǒu gǎnmàoyào hé tǐwēnjì ma?» A Hé Jiě tem remédio para resfriado e termômetro?', 'A farmácia tem remédio para resfriado e termômetro? E também é para beber muita água quente?', 'A farmácia da Hé Jiě tem remédio e termômetro, mas você também manda beber muita água quente?'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['有感冒药和体温计，多喝热水！', '«Yǒu gǎnmàoyào hé tǐwēnjì, duō hē rèshuǐ!» Tem remédio para resfriado e termômetro; beba muita água quente!'],
          A2: ['有！何姐药店有感冒药和体温计，多喝热水最好！', 'Tem! A farmácia da Hé Jiě tem remédio para resfriado e termômetro; beber muita água quente é o melhor!'],
          B1: ['有！何姐药店感冒药和体温计都有，不过在外面玩，多喝热水真的很有用！', 'Tem! Na farmácia da Hé Jiě tem remédio e termômetro, mas passeando fora de casa, beber muita água quente ajuda muito!'],
        })],
      },
      { // certa: perguntar linha de metrô (师傅，去… / 地铁 / 几号线 / 怎么) + 谢谢; fecha o fio `qingzhensi` (20 XP)
        de: por('师傅，去清真寺坐地铁几号线？谢谢！', '师傅，请问去清真寺怎么坐地铁？几号线？谢谢！', '师傅，请问去清真寺坐地铁几号线比较方便？谢谢你！'),
        pt: por('«Shīfu, qù qīngzhēnsì zuò dìtiě jǐ hào xiàn? Xièxie!» Motorista, para ir à mesquita pego qual linha de metrô? Obrigado!', 'Motorista, por favor, como vou de metrô até a mesquita? Qual linha? Obrigado!', 'Motorista, por favor, qual linha de metrô pego para ir à mesquita? Obrigado!'), ok: true,
        producoes: por(
          ['请问，坐地铁去清真寺是几号线？', '请问师傅，去清真寺坐地铁几号线？', '去清真寺坐地铁几号线？谢谢师傅！'],
          ['师傅，去清真寺怎么坐地铁？谢谢！', '请问去清真寺坐地铁几号线？谢谢师傅！', '师傅，去清真寺坐地铁几号线？谢谢你！'],
          ['师傅，请问去清真寺坐地铁几号线？谢谢！', '请问去清真寺怎么坐地铁，几号线？谢谢师傅！', '师傅，去清真寺怎么坐地铁？几号线？谢谢你！'],
        ),
        set: ['qingzhensi:liushifu'], reward: { xp: 20, friend: 'Liú Shīfu', stat: { cultura: 1 } }, rewardOnce: 'qingzhensi:liushifu:xp', effect: 'fechar',
        reply: [diz('liushifu', {
          A1: ['不客气！坐四号线，再坐六号线！', '«Bú kèqi! Zuò sì hào xiàn, zài zuò liù hào xiàn!» De nada! Pegue a linha 4 e depois a linha 6!'],
          A2: ['不客气！坐地铁四号线，在大差市换六号线！', 'De nada! Pegue a linha 4 do metrô e troque para a linha 6 em Dachaishi!'],
          B1: ['不客气！坐四号线到大差市，换六号线，在广济街下车，走路去清真寺！', 'De nada! Pegue a linha 4 até Dachaishi, troque para a linha 6, desça em Guangjijie e caminhe até a mesquita!'],
        })],
      },
    ],
  }

  return { aqiang_qingzhensi, hejie_qingzhensi, liushifu_qingzhensi }
}

export const QINGZHENSI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre depois de falar com a Xiǎo Yún na entrada sul da Beiyuanmen (xiaoyun:beiyuanmen). */
export const FIO_QINGZHENSI: Fio = {
  id: 'qingzhensi', titulo: 'A Grande Mesquita', abre: 'xiaoyun:beiyuanmen',
  etapas: [
    { feito: 'qingzhensi:aqiang', objetivo: 'Apresente-se ao Ā Qiáng e pergunte o caminho da Grande Mesquita', onde: 'Ā Qiáng, no 鼓楼东广场, entre a árvore oeste e o 1º quiosque' },
    { feito: 'qingzhensi:hejie', objetivo: 'Conte o que sente à Hé Jiě na farmácia ao lado da mesquita e peça água quente', onde: 'farmácia (药店) da Hé Jiě, no 大皮院, calçada oeste' },
    { feito: 'qingzhensi:liushifu', objetivo: 'Pergunte ao Liú Shīfu qual linha de metrô pegar para a mesquita e agradeça', onde: 'Liú Shīfu, no 站前街, junto à saída do 西安站' },
  ],
}
