// Missão "O mapa do bairro" (fio `ditu` do caderno; issue #631). Gancho: ao sair da loja de 皮影 da Yáng Āyí
// (`yangayi:piying`), o herói encontra o Ā Qiáng (aqiang_dagu) no 鼓楼东广场 falando do couro de boi (牛皮)
// compartilhado entre o teatro de sombras (皮影, cortado com 刻刀) e o tambor grande (大鼓), e de um 地图 do
// bairro — o herói diz o que sabe fazer e do que gosta (`我会说一点儿中文`, `我喜欢…`); o Lǎo Zhōu
// (laozhou_gulou), de 围巾 contra o vento embaixo da Torre, lê o 地图 sem celular enquanto o herói localiza
// pontos e pergunta o caminho (`在对面`, `在旁边`, `怎么走`); o Liú Shīfu (liushifu_chuzuche), na saída do
// 西安站, combina a data da apresentação e ouve onde o herói fica perto da Torre (`今天星期几`, `几月几号`, `我住在…附近`).
// Fato real: tanto o 陕西皮影 (teatro de sombras de Shaanxi) quanto os tambores tradicionais (大鼓) da Torre do
// Tambor usam 牛皮 (couro de boi), trabalhado com faca de entalhe (刻刀) no caso das figuras de sombra.
// Paralela aos fios `jiaren`, `meitian`, `zhonglou`, `bangmang` e `lazi`. O Lǎo Zhōu entra como etapa 2
// (preservando a conversa livre dele quando o fio não está aberto).
// Só dados (T-06). Flags `ditu:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Ā Qiáng (鼓楼东广场): 牛皮 do 皮影 (刻刀) e do 大鼓, mais o 地图 do bairro; dizer o que sabe fazer e do que gosta.
  const aqiang_ditu: DialogNode = {
    curriculo: ['zh.can.dizer-o-que-sabe-fazer', 'zh.can.falar-de-gostos', 'zh.lex.大鼓', 'zh.lex.牛皮', 'zh.lex.刻刀', 'zh.lex.地图'],
    lines: [
      diz('aqiang', {
        A1: ['你好！你看这个大鼓！', '«Nǐ hǎo! Nǐ kàn zhège dàgǔ!» Olá! Olhe este tambor grande!'],
        A2: ['你好！你看我们的大鼓，是用牛皮做的！', 'Olá! Olhe o nosso tambor grande: é feito de couro de boi!'],
        B1: ['你好！你刚从杨阿姨的店来吧？你看，我们的大鼓也是用牛皮做的！', 'Olá! Você acabou de vir da loja da Yáng Āyí, não é? Olha, o nosso tambor grande também é feito de couro de boi!'],
      }),
      diz('aqiang', {
        A1: ['皮影和牛皮一样老！', '«Píyǐng hé niúpí yíyàng lǎo!» As sombras e o couro são igualmente antigos!'],
        A2: ['杨阿姨用刻刀做皮影，也是牛皮！', 'A Yáng Āyí usa faca de entalhe para fazer sombras; é couro de boi também!'],
        B1: ['杨阿姨在化觉巷用刻刀做皮影，用的也是牛皮，和我们的大鼓一样！', 'A Yáng Āyí usa faca de entalhe na Huajuexiang para fazer sombras, também de couro de boi, igual ao nosso tambor grande!'],
      }),
      diz('aqiang', {
        A1: ['杨阿姨用刻刀。', '«Yáng Āyí yòng kèdāo.» A Yáng Āyí usa faca de entalhe.'],
        A2: ['刻刀很难用，我不会用刻刀。', 'A faca de entalhe é difícil de usar; eu não sei usar faca de entalhe.'],
        B1: ['用刻刀很不容易，我不会用刻刀，只会打大鼓！', 'Usar faca de entalhe não é fácil; eu não sei usar faca de entalhe, só sei tocar tambor grande!'],
      }),
      diz('aqiang', {
        A1: ['这是地图，给老周！', '«Zhè shì dìtú, gěi Lǎo Zhōu!» Este é o mapa, para o Lǎo Zhōu!'],
        A2: ['我画了地图，给老周看。你喜欢什么？', 'Eu desenhei um mapa para o Lǎo Zhōu ver. Do que você gosta?'],
        B1: ['我画了一张西安地图，请你带给老周。你呢，你会什么，喜欢什么？', 'Desenhei um mapa de Xi\'an para você levar ao Lǎo Zhōu. E você, o que sabe fazer e do que gosta?'],
      }),
      // eco do fio `lazi` (flag de fio, nunca as antigas)
      diz('aqiang', {
        A1: ['你买了辣子？真好！', '«Nǐ mǎi le làzi? Zhēn hǎo!» Você comprou pimenta? Que bom!'],
        A2: ['苏静说你买了辣子和牛肉？西安的辣子最好！', 'A Sū Jìng disse que você comprou pimenta e carne de boi? A pimenta de Xi\'an é a melhor!'],
        B1: ['听说你从苏静那儿买了辣子和牛肉？打完大鼓吃面加辣子，最舒服！', 'Ouvi dizer que você comprou pimenta e carne de boi com a Sū Jìng? Depois de tocar o tambor grande, comer macarrão com pimenta é ótimo!'],
      }, 'lazi:sujing'),
      // eco do fio `zhonglou` (flag de fio)
      diz('aqiang', {
        A1: ['周末我们一起打鼓！', '«Zhōumò wǒmen yìqǐ dǎ gǔ!» No fim de semana vamos tocar tambor juntos!'],
        A2: ['周末我们一起在鼓楼打大鼓！', 'No fim de semana vamos tocar o tambor grande juntos na Torre!'],
        B1: ['记住，周末我们一起在鼓楼东广场打大鼓！', 'Lembre-se: no fim de semana vamos tocar o tambor grande juntos na praça leste da Torre!'],
      }, 'zhonglou:aqiang'),
    ],
    choices: [
      { // errada: afirma que sabe usar a faca de entalhe e fazer o tambor (contrasta com 我会说一点儿中文 / 我喜欢…)
        de: por('我会用刻刀，做大鼓！', '我会用刻刀，也会做大鼓！', '我会用刻刀做皮影，也会做大鼓！'),
        pt: por('«Wǒ huì yòng kèdāo, zuò dàgǔ!» Eu sei usar faca de entalhe e fazer tambor grande!', 'Eu sei usar faca de entalhe e também sei fazer tambor grande!', 'Eu sei usar faca de entalhe para fazer sombras e também sei fazer tambor grande!'), ok: false,
        reply: [
          diz('aqiang', {
            A1: ['哈哈，真的吗？很难！你说：', '«Hāhā, zhēn de ma? Hěn nán! Nǐ shuō:» Haha, sério? É muito difícil! Diga:'],
            A2: ['哈哈，真的吗？用刻刀和做大鼓都很难！', 'Haha, sério? Usar faca de entalhe e fazer tambor grande é muito difícil!'],
            B1: ['哈哈，真的吗？刻刀和牛皮大鼓都要学很多年！', 'Haha, sério? Faca de entalhe e tambor de couro de boi levam muitos anos para aprender!'],
          }),
          diz('aqiang', {
            A1: ['我会说一点儿中文，我喜欢大鼓。', '«Wǒ huì shuō yìdiǎnr Zhōngwén, wǒ xǐhuan dàgǔ.» Eu sei falar um pouco de chinês e gosto do tambor grande.'],
            A2: ['你说：我不会做大鼓，我会说一点儿中文，我喜欢皮影。', 'Diga: eu não sei fazer tambor grande, sei falar um pouco de chinês e gosto de teatro de sombras.'],
            B1: ['你说：我不会用刻刀，可是我会说一点儿中文，我喜欢大鼓。', 'Diga: eu não sei usar faca de entalhe, mas sei falar um pouco de chinês e gosto do tambor grande.'],
          }),
        ],
      },
      { // curiosidade 1: 大鼓 e 牛皮 na boca do jogador
        de: por('大鼓是牛皮吗？', '大鼓和皮影都是牛皮吗？', '大鼓和杨阿姨的皮影都是牛皮做的吗？'),
        pt: por('«Dàgǔ shì niúpí ma?» O tambor grande é de couro de boi?', 'O tambor grande e o teatro de sombras são ambos de couro de boi?', 'O tambor grande e o teatro de sombras da Yáng Āyí são ambos feitos de couro de boi?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['对！大鼓是牛皮！', '«Duì! Dàgǔ shì niúpí!» Sim! O tambor grande é de couro de boi!'],
          A2: ['对！大鼓是牛皮，皮影也是牛皮！', 'Sim! O tambor grande é de couro de boi, e o teatro de sombras também!'],
          B1: ['对！牛皮声音大，做大鼓好，杨阿姨拿它做皮影也很好！', 'Sim! O couro de boi tem som forte, é ótimo para o tambor grande e também para as sombras da Yáng Āyí!'],
        })],
      },
      { // curiosidade 2: 刻刀 e 地图 na boca do jogador
        de: por('她用刻刀？这是地图吗？', '杨阿姨用刻刀？这是西安地图吗？', '杨阿姨用刻刀做皮影？你画的是西安地图吗？'),
        pt: por('«Tā yòng kèdāo? Zhè shì dìtú ma?» Ela usa faca de entalhe? Isto é um mapa?', 'A Yáng Āyí usa faca de entalhe? Isto é um mapa de Xi\'an?', 'A Yáng Āyí usa faca de entalhe para fazer sombras? O que você desenhou é um mapa de Xi\'an?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['对！她用刻刀，这是地图！', '«Duì! Tā yòng kèdāo, zhè shì dìtú!» Sim! Ela usa faca de entalhe, e isto é um mapa!'],
          A2: ['对！她用刻刀做皮影，这地图是给老周的。', 'Sim! Ela usa faca de entalhe nas sombras; este mapa é para o Lǎo Zhōu.'],
          B1: ['对！她用刻刀做皮影。老周没有手机，我画地图给他看！', 'Sim! Ela usa faca de entalhe nas sombras. O Lǎo Zhōu não tem celular, então desenhei o mapa para ele!'],
        })],
      },
      { // certa: dizer o que sabe fazer e do que gosta; grava a flag e manda ao Lǎo Zhōu
        de: por('我会说一点儿中文，我喜欢大鼓。', '我不会做大鼓，我会说一点儿中文，我喜欢皮影。', '我不会用刻刀，可是我会说一点儿中文，我喜欢大鼓。'),
        pt: por('«Wǒ huì shuō yìdiǎnr Zhōngwén, wǒ xǐhuan dàgǔ.» Eu sei falar um pouco de chinês e gosto do tambor grande.', 'Eu não sei fazer tambor grande, sei falar um pouco de chinês e gosto de teatro de sombras.', 'Eu não sei usar faca de entalhe, mas sei falar um pouco de chinês e gosto do tambor grande.'), ok: true,
        producoes: por(
          ['我会说一点儿中文，我喜欢大鼓。', '我不会打鼓，可是我喜欢大鼓。', '我会说一点儿中文，也喜欢皮影。'],
          ['我不会做大鼓，我会说一点儿中文，我喜欢皮影。', '我不会打鼓，我会说一点儿中文，喜欢大鼓。', '我会说一点儿中文，我喜欢大鼓和皮影。'],
          ['我不会用刻刀，可是我会说一点儿中文，我喜欢大鼓。', '我不会做皮影，我会说一点儿中文，很喜欢大鼓。', '我会说一点儿中文，大鼓和皮影我都喜欢！'],
        ),
        set: ['ditu:aqiang'], reward: { xp: 10, friend: 'Ā Qiáng', stat: { cultura: 1 } }, rewardOnce: 'ditu:aqiang:xp', effect: 'fechar',
        reply: [diz('aqiang', {
          A1: ['好！你把地图给老周！', '«Hǎo! Nǐ bǎ dìtú gěi Lǎo Zhōu!» Boa! Leve o mapa para o Lǎo Zhōu!'],
          A2: ['真好！老周在鼓楼下面，你把地图给他！', 'Que bom! O Lǎo Zhōu está embaixo da Torre do Tambor; leve o mapa para ele!'],
          B1: ['太好了！老周现在在鼓楼下面，你把地图带给他，他一定很喜欢！', 'Ótimo! O Lǎo Zhōu está embaixo da Torre do Tambor agora; leve o mapa para ele, com certeza vai gostar!'],
        })],
      },
    ],
  }

  // 2. Lǎo Zhōu (鼓楼): 围巾 contra o vento e o 地图 sem celular; localizar pontos (在对面/在旁边) e perguntar o caminho (怎么走).
  const laozhou_ditu: DialogNode = {
    curriculo: ['zh.can.localizar-coisas', 'zh.can.perguntar-caminho', 'zh.lex.围巾', 'zh.lex.地图'],
    lines: [
      diz('laozhou', {
        A1: ['你好！今天风很大！', '«Nǐ hǎo! Jīntiān fēng hěn dà!» Olá! Hoje venta muito!'],
        A2: ['你好！鼓楼下面风很大，我有围巾！', 'Olá! Venta muito embaixo da Torre do Tambor; estou com meu cachecol!'],
        B1: ['你好！鼓楼下面风很大，今天我有这条围巾就不冷！', 'Olá! Venta muito embaixo da Torre do Tambor; hoje com este cachecol não passo frio!'],
      }),
      diz('laozhou', {
        A1: ['我的围巾很好！', '«Wǒ de wéijīn hěn hǎo!» Meu cachecol é muito bom!'],
        A2: ['阿强给我画了地图？我喜欢看地图！', 'O Ā Qiáng desenhou um mapa para mim? Eu gosto de ver mapa!'],
        B1: ['阿强给我画了地图？我没有手机，最喜欢看这种纸地图！', 'O Ā Qiáng desenhou um mapa para mim? Eu não tenho celular; gosto muito de mapa de papel assim!'],
      }),
      diz('laozhou', {
        A1: ['我没有手机，我看地图。', '«Wǒ méiyǒu shǒujī, wǒ kàn dìtú.» Eu não tenho celular, olho o mapa.'],
        A2: ['你看地图：清真寺在旁边，钟楼在对面。', 'Olhe no mapa: a mesquita fica ao lado, e a Torre do Sino fica em frente.'],
        B1: ['你看地图：大皮院清真寺在旁边，钟楼在鼓楼对面，都画得很清楚。', 'Olhe no mapa: a mesquita do Dapiyuan fica ao lado, a Torre do Sino fica em frente à Torre do Tambor; tudo bem desenhado.'],
      }),
      diz('laozhou', {
        A1: ['清真寺在旁边，钟楼在对面。', '«Qīngzhēnsì zài pángbiān, Zhōnglóu zài duìmiàn.» A mesquita fica ao lado e a Torre do Sino em frente.'],
        A2: ['去西安站找刘师傅，一直往前走！', 'Para ir à Estação de Xi\'an encontrar o Liú Shīfu, siga sempre em frente!'],
        B1: ['刘师傅在西安站等你，你问问怎么走，别走错了！', 'O Liú Shīfu está te esperando na Estação de Xi\'an; pergunte o caminho para não errar!'],
      }),
      // eco do fio `lazi` (flag de fio)
      diz('laozhou', {
        A1: ['何姐又说少吃肉？哈哈！', '«Hé Jiě yòu shuō shǎo chī ròu? Hāhā!» A Hé Jiě disse de novo para comer menos carne? Haha!'],
        A2: ['何姐又说不要吃太多辣子？她每天都这么说！', 'A Hé Jiě disse de novo para não comer pimenta demais? Ela diz isso todo dia!'],
        B1: ['何姐又让你少吃肉、不要辣的？哈哈，她开了二十年药店，最爱这样告诉大家！', 'A Hé Jiě te falou de novo para comer menos carne e sem pimenta? Haha, com vinte anos de farmácia, ela adora repetir isso!'],
      }, 'lazi:hejie'),
      // eco do fio `meitian` (flag de fio)
      diz('laozhou', {
        A1: ['你每天七点起床吗？', '«Nǐ měitiān qī diǎn qǐchuáng ma?» Você levanta às sete todo dia?'],
        A2: ['你今天也是七点起床吗？每天七点起床真好！', 'Você levantou às sete hoje também? Levantar às sete todo dia faz bem!'],
        B1: ['你现在也每天七点起床吗？早上在鼓楼看地图、喝热茶，最舒服！', 'Você agora também levanta às sete todo dia? Ver o mapa e tomar chá quente na Torre de manhã é ótimo!'],
      }, 'meitian:laozhou'),
    ],
    choices: [
      { // errada: recusa o mapa dizendo que olha no celular (o Lǎo Zhōu não tem celular!)
        de: por('我用手机看，不要地图。', '我有手机，不要看地图。', '我有手机，用手机看就行，不要地图。'),
        pt: por('«Wǒ yòng shǒujī kàn, bú yào dìtú.» Eu olho no celular, não quero mapa.', 'Eu tenho celular, não quero ver mapa.', 'Eu tenho celular; olhar no celular já basta, não quero mapa.'), ok: false,
        reply: [
          diz('laozhou', {
            A1: ['哈哈，我没有手机！地图很好！', '«Hāhā, wǒ méiyǒu shǒujī! Dìtú hěn hǎo!» Haha, eu não tenho celular! O mapa é ótimo!'],
            A2: ['哈哈，我没有手机！看地图最方便！', 'Haha, eu não tenho celular! Ver o mapa é muito mais prático!'],
            B1: ['哈哈，我没有手机，纸地图打开一看全明白！', 'Haha, eu não tenho celular; abre o mapa de papel e entende tudo!'],
          }),
          diz('laozhou', {
            A1: ['你说：钟楼在对面。西安站怎么走？', '«Nǐ shuō: Zhōnglóu zài duìmiàn. Xī\'ān Zhàn zěnme zǒu?» Diga: a Torre do Sino fica em frente. Como vou para a Estação de Xi\'an?'],
            A2: ['你说：看地图，钟楼在对面，西安站怎么走？', 'Diga: olhando o mapa, a Torre do Sino fica em frente; como vou para a Estação de Xi\'an?'],
            B1: ['你说：地图上清真寺在旁边，钟楼在对面，西安站怎么走？', 'Diga: no mapa a mesquita fica ao lado e a Torre do Sino em frente; como vou para a Estação de Xi\'an?'],
          }),
        ],
      },
      { // curiosidade 1: 围巾 na boca do jogador
        de: por('你的围巾很好看！', '今天风大，你的围巾很好看！', '鼓楼下面风这么大，你的围巾真好看！'),
        pt: por('«Nǐ de wéijīn hěn hǎokàn!» Seu cachecol é muito bonito!', 'Hoje venta muito; seu cachecol é muito bonito!', 'Venta tanto embaixo da Torre do Tambor; seu cachecol é bonito mesmo!'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['谢谢！风大，我有围巾！', '«Xièxie! Fēng dà, wǒ yǒu wéijīn!» Obrigado! Com vento forte, tenho meu cachecol!'],
          A2: ['谢谢！今天很冷，有围巾就不冷！', 'Obrigado! Hoje está muito frio; com cachecol não passo frio!'],
          B1: ['谢谢！冬天的西安风很大，出门一定要有围巾！', 'Obrigado! Em Xi\'an venta muito no inverno; para sair de casa não pode faltar cachecol!'],
        })],
      },
      { // curiosidade 2: 地图 + 旁边 / 哪儿 na boca do jogador
        de: por('地图上，清真寺在哪儿？', '地图上，清真寺在旁边吗？', '老周，地图上清真寺就在旁边吗？'),
        pt: por('«Dìtú shàng, qīngzhēnsì zài nǎr?» No mapa, onde fica a mesquita?', 'No mapa, a mesquita fica ao lado?', 'Lǎo Zhōu, no mapa a mesquita fica bem ao lado?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['在旁边！大鼓在鼓楼上面！', '«Zài pángbiān! Dàgǔ zài Gǔlóu shàngmiàn!» Fica ao lado! O tambor grande fica lá em cima da Torre!'],
          A2: ['对！清真寺在旁边，钟楼在对面！', 'Sim! A mesquita fica ao lado e a Torre do Sino em frente!'],
          B1: ['对！清真寺在旁边，钟楼在对面，鼓楼上面还有大鼓！', 'Sim! A mesquita fica ao lado, a Torre do Sino em frente, e lá em cima da Torre há o tambor grande!'],
        })],
      },
      { // certa: localizar pontos (在对面 / 在旁边) e perguntar o caminho (怎么走); manda ao Liú Shīfu
        de: por('钟楼在对面。西安站怎么走？', '看地图，钟楼在对面，西安站怎么走？', '地图上清真寺在旁边，钟楼在对面，西安站怎么走？'),
        pt: por('«Zhōnglóu zài duìmiàn. Xī\'ān Zhàn zěnme zǒu?» A Torre do Sino fica em frente. Como vou para a Estação de Xi\'an?', 'Olhando o mapa, a Torre do Sino fica em frente; como vou para a Estação de Xi\'an?', 'No mapa a mesquita fica ao lado e a Torre do Sino em frente; como vou para a Estação de Xi\'an?'), ok: true,
        producoes: por(
          ['钟楼在对面。西安站怎么走？', '清真寺在旁边，西安站怎么走？', '西安站在哪儿？钟楼在对面。'],
          ['看地图，钟楼在对面，西安站怎么走？', '清真寺在旁边，去西安站怎么走？', '钟楼在对面，西安站在哪儿？'],
          ['地图上清真寺在旁边，钟楼在对面，西安站怎么走？', '看地图，清真寺在旁边，去西安站怎么走？', '钟楼在对面，请问西安站在哪儿，怎么走？'],
        ),
        set: ['ditu:laozhou'], reward: { xp: 10, friend: 'Lǎo Zhōu', stat: { cultura: 1 } }, rewardOnce: 'ditu:laozhou:xp', effect: 'fechar',
        reply: [diz('laozhou', {
          A1: ['一直往前走！刘师傅在西安站！', '«Yìzhí wǎng qián zǒu! Liú Shīfu zài Xī\'ān Zhàn!» Siga sempre em frente! O Liú Shīfu está na Estação de Xi\'an!'],
          A2: ['一直往前走，不远！刘师傅在西安站等你！', 'Siga sempre em frente, não é longe! O Liú Shīfu está esperando você na Estação de Xi\'an!'],
          B1: ['一直往前走，不远就是西安站！刘师傅在那儿等你呢！', 'Siga sempre em frente, logo ali fica a Estação de Xi\'an! O Liú Shīfu está te esperando lá!'],
        })],
      },
    ],
  }

  // 3. Liú Shīfu (站前街): combina a data da apresentação do 大鼓 (今天星期几 / 几月几号) e ouve onde o herói mora (我住在…附近).
  const liushifu_ditu: DialogNode = {
    curriculo: ['zh.can.dizer-datas', 'zh.can.descrever-onde-mora'],
    lines: [
      diz('liushifu', {
        A1: ['你好！你有地图！', '«Nǐ hǎo! Nǐ yǒu dìtú!» Olá! Você tem o mapa!'],
        A2: ['你好！老周让你带着地图来西安站？', 'Olá! O Lǎo Zhōu pediu para você vir à Estação de Xi\'an com o mapa?'],
        B1: ['你好！老周让你拿着地图来西安站找我？听说他今天围着围巾呢！', 'Olá! O Lǎo Zhōu mandou você vir à Estação de Xi\'an com o mapa? Ouvi dizer que hoje ele está de cachecol!'],
      }),
      diz('liushifu', {
        A1: ['星期六有大鼓！', '«Xīngqīliù yǒu dàgǔ!» No sábado tem tambor grande!'],
        A2: ['星期六，十号，鼓楼有大鼓！', 'No sábado, dia dez, tem tambor grande na Torre!'],
        B1: ['阿强他们星期六、十号在鼓楼有大鼓表演，我开车送朋友去看！', 'O grupo do Ā Qiáng tem apresentação de tambor grande no sábado, dia dez, na Torre; vou levar uns amigos de carro!'],
      }),
      diz('liushifu', {
        A1: ['你住在鼓楼附近吗？', '«Nǐ zhù zài Gǔlóu fùjìn ma?» Você mora perto da Torre do Tambor?'],
        A2: ['你现在住在西安哪儿？在鼓楼附近吗？', 'Onde você está ficando em Xi\'an agora? Perto da Torre do Tambor?'],
        B1: ['对了，你来西安住在什么地方？在鼓楼附近吗？', 'Aliás, onde você está hospedado aqui em Xi\'an? Perto da Torre do Tambor?'],
      }),
      // eco do fio `lazi` (flag de fio)
      diz('liushifu', {
        A1: ['方丽打包了辣子？好！', '«Fāng Lì dǎbāo le làzi? Hǎo!» A Fāng Lì embalou a pimenta para levar? Boa!'],
        A2: ['方丽帮你打包了辣子和牛肉？西安的辣子真好！', 'A Fāng Lì embalou a pimenta e a carne de boi para você? A pimenta de Xi\'an é ótima!'],
        B1: ['方丽已经帮你扫码买单、打包好辣子了？带回去给朋友吃！', 'A Fāng Lì já escaneou o QR e embalou a pimenta para você? Leve para os amigos comerem!'],
      }, 'lazi:fangli'),
      // eco do fio `bangmang` (flag de fio)
      diz('liushifu', {
        A1: ['何姐的新手机到了？好！', '«Hé Jiě de xīn shǒujī dào le? Hǎo!» O celular novo da Hé Jiě chegou? Boa!'],
        A2: ['苏静把新手机送到药店了？何姐高兴了吧！', 'A Sū Jìng entregou o celular novo na farmácia? A Hé Jiě deve estar contente!'],
        B1: ['苏静把新手机送到大皮院药店了？那何姐以后也能扫码了！', 'A Sū Jìng entregou o celular novo na farmácia do Dapiyuan? Então a Hé Jiě também já pode receber por QR!'],
      }, 'bangmang:sujing'),
    ],
    choices: [
      { // errada: responde a hora em vez da data e de onde mora
        de: por('现在七点半，我睡觉了。', '现在七点半，我要回家睡觉。', '现在七点半了，我要回家睡觉。'),
        pt: por('«Xiànzài qī diǎn bàn, wǒ shuìjiào le.» Agora são sete e meia, vou dormir.', 'Agora são sete e meia; quero voltar para casa e dormir.', 'Já são sete e meia; quero voltar para casa e dormir.'), ok: false,
        reply: [
          diz('liushifu', {
            A1: ['哈哈，不是问几点！你说：', '«Hāhā, bú shì wèn jǐ diǎn! Nǐ shuō:» Haha, não estou perguntando que horas são! Diga:'],
            A2: ['哈哈，不是几点，是星期几和住在哪儿！', 'Haha, não são as horas; é o dia da semana e onde você mora!'],
            B1: ['哈哈，我不是问现在几点，是问大鼓哪天和你住在哪儿！', 'Haha, não perguntei que horas são agora, mas em que dia é o tambor e onde você fica!'],
          }),
          diz('liushifu', {
            A1: ['今天星期几？我住在鼓楼附近。', '«Jīntiān xīngqī jǐ? Wǒ zhù zài Gǔlóu fùjìn.» Que dia da semana é hoje? Eu moro perto da Torre do Tambor.'],
            A2: ['你说：今天星期几？几月几号？我住在鼓楼附近。', 'Diga: que dia da semana é hoje? Que dia e mês? Eu moro perto da Torre do Tambor.'],
            B1: ['你说：大鼓几月几号？我住在鼓楼附近，走路很近！', 'Diga: em que dia e mês é o tambor grande? Eu moro perto da Torre do Tambor, é bem perto a pé!'],
          }),
        ],
      },
      { // curiosidade 1: perguntar a data da apresentação (几月几号)
        de: por('大鼓几月几号？', '阿强的大鼓几月几号？', '阿强的大鼓表演星期几，几月几号？'),
        pt: por('«Dàgǔ jǐ yuè jǐ hào?» Em que dia e mês é o tambor grande?', 'Em que dia e mês é o tambor grande do Ā Qiáng?', 'Em que dia da semana e data é a apresentação de tambor grande do Ā Qiáng?'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['星期六，十号！', '«Xīngqīliù, shí hào!» Sábado, dia dez!'],
          A2: ['星期六，十号，晚上六点！', 'Sábado, dia dez, às seis da noite!'],
          B1: ['星期六，五月十号，晚上六点就在鼓楼东广场！', 'Sábado, dez de maio, às seis da noite, bem na praça leste da Torre!'],
        })],
      },
      { // curiosidade 2: onde o Liú Shīfu mora (附近) + reuso de 围巾 / 地图
        de: por('你住在附近吗？', '师傅，你住在西安站附近吗？', '师傅，你也住在西安站附近吗？老周有围巾了！'),
        pt: por('«Nǐ zhù zài fùjìn ma?» Você mora por perto?', 'Motorista, você mora perto da Estação de Xi\'an?', 'Motorista, você também mora perto da Estação de Xi\'an? O Lǎo Zhōu está de cachecol!'), ok: true, info: true,
        reply: [diz('liushifu', {
          A1: ['对！我住在西安站附近。', '«Duì! Wǒ zhù zài Xī\'ān Zhàn fùjìn.» Sim! Eu moro perto da Estação de Xi\'an.'],
          A2: ['对！我住在西安站附近，每天七点出车！', 'Sim! Eu moro perto da Estação de Xi\'an e saio às sete com o táxi todo dia!'],
          B1: ['对！我住在西安站附近，很近。老周冬天有围巾和热茶就高兴！', 'Sim! Eu moro perto da Estação de Xi\'an, bem pertinho. No inverno, com cachecol e chá quente o Lǎo Zhōu fica feliz!'],
        })],
      },
      { // certa: perguntar a data e dizer onde mora perto da Torre; fecha o fio `ditu` (20 XP)
        de: por('今天星期几？我住在鼓楼附近。', '今天星期几？几月几号？我住在鼓楼附近。', '大鼓几月几号？我住在鼓楼附近，走路很近！'),
        pt: por('«Jīntiān xīngqī jǐ? Wǒ zhù zài Gǔlóu fùjìn.» Que dia da semana é hoje? Eu moro perto da Torre do Tambor.', 'Que dia da semana é hoje? Que dia e mês? Eu moro perto da Torre do Tambor.', 'Em que dia e mês é o tambor grande? Eu moro perto da Torre do Tambor, é bem perto a pé!'), ok: true,
        producoes: por(
          ['今天星期几？我住在鼓楼附近。', '几月几号？我住在鼓楼附近。', '我住在鼓楼附近，今天星期几？'],
          ['今天星期几？几月几号？我住在鼓楼附近。', '我住在鼓楼附近，大鼓几月几号？', '几月几号？我住在北院门附近。'],
          ['大鼓几月几号？我住在鼓楼附近，走路很近！', '今天星期几？我住在鼓楼附近，每天走路来。', '几月几号？我住在北院门附近，坐地铁很近！'],
        ),
        set: ['ditu:liushifu'], reward: { xp: 20, friend: 'Liú Shīfu', stat: { cultura: 1 } }, rewardOnce: 'ditu:liushifu:xp', effect: 'fechar',
        reply: [diz('liushifu', {
          A1: ['今天星期五！星期六鼓楼见！', '«Jīntiān xīngqīwǔ! Xīngqīliù Gǔlóu jiàn!» Hoje é sexta! Sábado a gente se vê na Torre!'],
          A2: ['今天星期五，九号！明天星期六在鼓楼见！', 'Hoje é sexta, dia nove! Amanhã, sábado, a gente se vê na Torre!'],
          B1: ['今天星期五，五月九号！住在鼓楼附近真方便，明天星期六我们鼓楼见！', 'Hoje é sexta, nove de maio! Morar perto da Torre é muito prático; amanhã, sábado, a gente se vê lá!'],
        })],
      },
    ],
  }

  return { aqiang_ditu, laozhou_ditu, liushifu_ditu }
}

export const DITU: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre depois de visitar a loja de 皮影 da Yáng Āyí (yangayi:piying). */
export const FIO_DITU: Fio = {
  id: 'ditu', titulo: 'O mapa do bairro', abre: 'yangayi:piying',
  etapas: [
    { feito: 'ditu:aqiang', objetivo: 'Converse com o Ā Qiáng sobre o couro do tambor e diga o que sabe fazer e do que gosta', onde: 'Ā Qiáng, no 鼓楼东广场, entre a árvore oeste e o 1º quiosque' },
    { feito: 'ditu:laozhou', objetivo: 'Veja o mapa com o Lǎo Zhōu embaixo da Torre, localize os pontos e pergunte o caminho', onde: 'praça da Torre do Tambor (鼓楼), onde o Lǎo Zhōu fica de manhã' },
    { feito: 'ditu:liushifu', objetivo: 'Combine a data com o Liú Shīfu e diga onde você mora perto da Torre', onde: 'Liú Shīfu, no 站前街, junto à saída do 西安站' },
  ],
}
