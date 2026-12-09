// Missão "O lanche de Xi'an" (fio `liangpi` do caderno; issue #832). Gancho: depois de comer 羊肉泡馍 na loja
// do Lǎo Mǎ (`laoma:paomo`), o herói encontra a Sū Jìng (sujing_kuaidi) na 莲湖路 levando 肉夹馍 e 凉皮 da
// barraca do Lǎo Bái — o herói pede com classificador e demonstrativo (`我要一个肉夹馍，一碗凉皮`, `这个`/`那个`,
// Lições 3 e 4); na praça da Torre do Tambor (鼓楼), o Lǎo Zhōu (laozhou_gulou), sem celular (`我没有手机`),
// aponta a Torre do Sino (`钟楼在对面`), comenta o frio (`太冷了`) e o `皮影` de `牛皮` cortado com `刻刀` pela
// Yáng Āyí; na 北广济街, a Fāng Lì (fangli_shouji) fecha a conta pelo Lǎo Zhōu e o herói agradece e pede `买单`.
// Fato real: em Xi'an, o trio clássico de comida de rua no bairro muçulmano reúne 羊肉泡馍 (caldo), 肉夹馍 (pão
// recheado de carne) e 凉皮 (macarrão frio), vendidos em barracas distintas na mesma rua.
// Paralela aos fios `jiaren`, `meitian`, `zhonglou`, `bangmang`, `lazi`, `ditu` e `qingzhensi`. O Lǎo Zhōu entra
// como etapa 2 (preservando a conversa livre dele quando o fio não está aberto).
// Só dados (T-06). Flags `liangpi:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sū Jìng (莲湖路): depois do paomo do Lǎo Mǎ, pedir 肉夹馍 e 凉皮 com classificador (一个) e 这/那.
  const sujing_liangpi: DialogNode = {
    curriculo: ['zh.can.pedir-comida', 'zh.can.comer-comida-de-xian', 'zh.lex.肉夹馍', 'zh.lex.凉皮', 'zh.gram.classificadores-basicos', 'zh.gram.zhe-na'],
    lines: [
      diz('sujing', {
        A1: ['你好！你吃了羊肉泡馍吗？', '«Nǐ hǎo! Nǐ chī le yángròu pàomó ma?» Olá! Você comeu paomo de carneiro?'],
        A2: ['你好！你刚在老马的店吃了羊肉泡馍吗？', 'Olá! Você acabou de comer paomo de carneiro na loja do Lǎo Mǎ?'],
        B1: ['你好！听说你刚在老马泡馍馆吃了羊肉泡馍，汤一定很好喝吧？', 'Olá! Ouvi dizer que você acabou de comer paomo de carneiro na loja do Lǎo Mǎ; o caldo estava bom, né?'],
      }),
      diz('sujing', {
        A1: ['这是肉夹馍，那是凉皮！', '«Zhè shì ròujiāmó, nà shì liángpí!» Isto é ròujiāmó, aquilo é liángpí!'],
        A2: ['我刚才去老白的店：这是肉夹馍，那是凉皮！', 'Acabei de ir à barraca do Lǎo Bái: isto é ròujiāmó, aquilo é liángpí!'],
        B1: ['我刚才去了老白的店：这是刚做好的肉夹馍，那是凉皮，都是西安名吃！', 'Passei agora na barraca do Lǎo Bái: este é o ròujiāmó fresquinho e aquilo é o liángpí; são pratos famosos de Xi\'an!'],
      }),
      diz('sujing', {
        A1: ['老白做肉夹馍和凉皮！', '«Lǎo Bái zuò ròujiāmó hé liángpí!» O Lǎo Bái faz ròujiāmó e liángpí!'],
        A2: ['老白卖肉夹馍和凉皮，一共二十块。', 'O Lǎo Bái vende ròujiāmó e liángpí, vinte yuan no total.'],
        B1: ['老马做羊肉泡馍，老白在化觉巷旁边卖肉夹馍和凉皮，一共二十块。', 'O Lǎo Mǎ faz paomo de carneiro; o Lǎo Bái vende ròujiāmó e liángpí ao lado da Huajuexiang, vinte yuan no total.'],
      }),
      diz('sujing', {
        A1: ['你要什么？带给老周吧！', '«Nǐ yào shénme? Dài gěi Lǎo Zhōu ba!» O que você quer? Leve para o Lǎo Zhōu!'],
        A2: ['我要送快递，你带给鼓楼的老周吧！你要什么？', 'Vou entregar encomendas; leve para o Lǎo Zhōu na Torre do Tambor! O que você vai pedir?'],
        B1: ['我要去送快递了，你帮我带给鼓楼下面的老周吧！你自己要吃什么？', 'Preciso entregar umas encomendas; leve isso para o Lǎo Zhōu embaixo da Torre do Tambor! E você, o que vai pedir?'],
      }),
      // eco do fio `ditu` (flag de fio)
      diz('sujing', {
        A1: ['老周在鼓楼看地图吗？', '«Lǎo Zhōu zài Gǔlóu kàn dìtú ma?» O Lǎo Zhōu está vendo o mapa na Torre do Tambor?'],
        A2: ['老周有围巾，在鼓楼看地图呢，他一定饿了！', 'O Lǎo Zhōu está de cachecol vendo o mapa na Torre; com certeza está com fome!'],
        B1: ['听说老周有围巾，在鼓楼下面看地图呢，带个肉夹馍给他正好！', 'Ouvi dizer que o Lǎo Zhōu está de cachecol vendo o mapa embaixo da Torre; levar um ròujiāmó para ele cai bem!'],
      }, 'ditu:laozhou'),
      // eco do fio `lazi` (flag de fio)
      diz('sujing', {
        A1: ['你还有辣子和牛肉！', '«Nǐ hái yǒu làzi hé niúròu!» Você ainda tem pimenta e carne de boi!'],
        A2: ['上次你买了辣子和牛肉，加在凉皮里很好吃！', 'Da outra vez você comprou pimenta e carne de boi; no liángpí fica uma delícia!'],
        B1: ['你上次买的辣子和牛肉还在吧？凉皮加一点儿西安辣子特别好吃！', 'Ainda tem aquela pimenta e carne de boi que comprou da outra vez? Liángpí com um pouco de pimenta de Xi\'an é ótimo!'],
      }, 'lazi:sujing'),
    ],
    choices: [
      { // errada: confunde os dois vizinhos e acha que o Lǎo Bái faz 羊肉泡馍 (sem sobrepor palavras-chave da certa)
        de: por('老白卖羊肉泡馍吗？', '老白也做羊肉泡馍吗？', '老白在店里也做羊肉泡馍吧？'),
        pt: por('«Lǎo Bái mài yángròu pàomó ma?» O Lǎo Bái vende paomo de carneiro?', 'O Lǎo Bái também faz paomo de carneiro?', 'O Lǎo Bái também faz paomo de carneiro na barraca dele, né?'), ok: false,
        // Recusas próximas: precedem o fuzzy match e não concluem a etapa.
        producoes: ['我不要肉夹馍和凉皮', '我要羊肉泡馍，不要凉皮'],
        reply: [
          diz('sujing', {
            A1: ['不是！老马做羊肉泡馍！你说：', '«Bú shì! Lǎo Mǎ zuò yángròu pàomó! Nǐ shuō:» Não! O Lǎo Mǎ faz paomo de carneiro! Diga:'],
            A2: ['哈哈，不是！羊肉泡馍是老马的，老白卖肉夹馍！', 'Haha, não! Paomo de carneiro é do Lǎo Mǎ; o Lǎo Bái vende ròujiāmó!'],
            B1: ['哈哈，可别搞错了！羊肉泡馍是老马做的，老白卖的是肉夹馍和凉皮！', 'Haha, não confunda! Quem faz paomo de carneiro é o Lǎo Mǎ; o que o Lǎo Bái vende é ròujiāmó e liángpí!'],
          }),
          diz('sujing', {
            A1: ['我要一个肉夹馍，一碗凉皮。', '«Wǒ yào yí gè ròujiāmó, yì wǎn liángpí.» Quero um ròujiāmó e uma tigela de liángpí.'],
            A2: ['你说：我要这个肉夹馍，再来一碗凉皮。', 'Diga: quero este ròujiāmó, e mais uma tigela de liángpí.'],
            B1: ['你说：我要一个肉夹馍，还要那个凉皮！', 'Diga: quero um ròujiāmó, e quero aquele liángpí também!'],
          }),
        ],
      },
      { // curiosidade 1: reuso de 太贵了 em linha de NPC e na boca do jogador
        de: por('二十块太贵了吗？', '二十块太贵了吗？便宜吗？', '两样一共二十块，太贵了吗？'),
        pt: por('«Èrshí kuài tài guì le ma?» Vinte yuan é caro demais?', 'Vinte yuan é caro demais? É barato?', 'Vinte yuan pelos dois juntos é caro demais?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['太贵了吗？不贵！一共二十块！', '«Tài guì le ma? Bú guì! Yígòng èrshí kuài!» Caro demais? Não é caro! Vinte yuan no total!'],
          A2: ['太贵了吗？不贵！这个和那个一共二十块。', 'Caro demais? Não é caro! Este e aquele dão vinte yuan no total.'],
          B1: ['太贵了吗？不贵！在北院门，这个肉夹馍加那个凉皮一共二十块，很便宜了。', 'Caro demais? Não é caro! Na Beiyuanmen, este ròujiāmó mais aquele liángpí por vinte yuan no total é bem barato.'],
        })],
      },
      { // curiosidade 2: reuso de 对面 em segunda voz (Sū Jìng)
        de: por('老白的店在对面吗？', '老白的店在老马店对面吗？', '老白的店就在北院门对面不远吗？'),
        pt: por('«Lǎo Bái de diàn zài duìmiàn ma?» A barraca do Lǎo Bái fica em frente?', 'A barraca do Lǎo Bái fica em frente à loja do Lǎo Mǎ?', 'A barraca do Lǎo Bái fica logo ali em frente na Beiyuanmen?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['对！在化觉巷旁边，对面不远！', '«Duì! Zài Huàjuéxiàng pángbiān, duìmiàn bù yuǎn!» Sim! Ao lado da Huajuexiang, ali em frente, perto!'],
          A2: ['对！就在化觉巷旁边，老马店对面不远！', 'Sim! Bem ao lado da Huajuexiang, ali em frente não longe da loja do Lǎo Mǎ!'],
          B1: ['对！就在化觉巷旁边，离老马店对面不远，他们做了很多年好朋友！', 'Sim! Bem ao lado da Huajuexiang, em frente não longe do Lǎo Mǎ; os dois são bons amigos há muitos anos!'],
        })],
      },
      { // certa: pedir comida de Xi'an com classificador e demonstrativo; manda ao Lǎo Zhōu na Torre do Tambor
        de: por('我要一个肉夹馍，一碗凉皮。', '我要这个肉夹馍，再来一碗凉皮。', '我要一个肉夹馍，还要那个凉皮！'),
        pt: por('«Wǒ yào yí gè ròujiāmó, yì wǎn liángpí.» Quero um ròujiāmó e uma tigela de liángpí.', 'Quero este ròujiāmó e mais uma tigela de liángpí.', 'Quero um ròujiāmó e quero aquele liángpí também!'), ok: true,
        producoes: por(
          ['来一个肉夹馍，一碗凉皮。', '我要肉夹馍一个，凉皮一碗。', '我要这个肉夹馍和那个凉皮。'],
          ['来一个肉夹馍，再来一碗凉皮。', '我要一个肉夹馍和一碗凉皮。', '我要这个肉夹馍，还要那个凉皮。'],
          ['来一个肉夹馍，还要那个凉皮！', '我要这个肉夹馍，再来一碗凉皮！', '请给我一个肉夹馍，还要一碗凉皮！'],
        ),
        set: ['liangpi:sujing'], reward: { xp: 10, friend: 'Sū Jìng', stat: { cultura: 1 } }, rewardOnce: 'liangpi:sujing:xp', effect: 'fechar',
        reply: [
          diz('sujing', {
            A1: ['好！给你肉夹馍和凉皮！', '«Hǎo! Gěi nǐ ròujiāmó hé liángpí!» Boa! Toma o ròujiāmó e o liángpí!'],
            A2: ['好！这个肉夹馍和那个凉皮都给你了！', 'Boa! Este ròujiāmó e aquele liángpí já estão contigo!'],
            B1: ['好！肉夹馍还很热，和凉皮一起打包好了，你快去鼓楼找老周吧！', 'Boa! O ròujiāmó ainda está bem quente, embalado junto com o liángpí; leve logo para o Lǎo Zhōu na Torre do Tambor!'],
          }),
          diz('sujing', {
            A1: ['你去鼓楼找老周！', '«Nǐ qù Gǔlóu zhǎo Lǎo Zhōu!» Vá procurar o Lǎo Zhōu na Torre do Tambor!'],
            A2: ['你去鼓楼下面找老周吧！', 'Vá procurar o Lǎo Zhōu embaixo da Torre do Tambor!'],
            B1: ['老周每天在鼓楼下面喝热茶。', 'O Lǎo Zhōu toma chá quente todo dia embaixo da Torre do Tambor.'],
          }),
        ],
      },
    ],
  }

  // 2. Lǎo Zhōu (鼓楼): sem celular (我没有手机), comenta 鼓楼 / 钟楼在对面, 太冷了 e 皮影 (牛皮 + 刻刀 em 2ª voz).
  const laozhou_liangpi: DialogNode = {
    curriculo: ['zh.lex.鼓楼', 'zh.lex.钟楼', 'zh.lex.皮影', 'zh.gram.hen-adjetivo', 'zh.gram.tai-le', 'zh.gram.zai-estar'],
    lines: [
      diz('laozhou', {
        A1: ['你好！你带了肉夹馍？', '«Nǐ hǎo! Nǐ dài le ròujiāmó?» Olá! Você trouxe ròujiāmó?'],
        A2: ['你好！苏静让你带了肉夹馍和凉皮？', 'Olá! A Sū Jìng pediu para você trazer ròujiāmó e liángpí?'],
        B1: ['你好！苏静托你带了老白的肉夹馍和凉皮来鼓楼？你真客气！', 'Olá! A Sū Jìng pediu para você trazer ròujiāmó e liángpí do Lǎo Bái até a Torre do Tambor? Que gentileza!'],
      }),
      diz('laozhou', {
        A1: ['今天太冷了！鼓楼风很大。', '«Jīntiān tài lěng le! Gǔlóu fēng hěn dà.» Hoje está frio demais! Na Torre do Tambor venta muito.'],
        A2: ['鼓楼下面今天太冷了，我吃肉夹馍，喝热茶！', 'Está frio demais embaixo da Torre do Tambor hoje; eu como ròujiāmó e tomo chá quente!'],
        B1: ['今天鼓楼下面风太大了，吃凉皮太冷，我还是吃热的肉夹馍、喝热茶！', 'Hoje venta demais embaixo da Torre do Tambor; comer liángpí é frio demais, prefiro ròujiāmó quente e chá quente!'],
      }),
      diz('laozhou', {
        A1: ['钟楼在鼓楼对面，很大！', '«Zhōnglóu zài Gǔlóu duìmiàn, hěn dà!» A Torre do Sino fica em frente à Torre do Tambor, é muito grande!'],
        A2: ['你看，钟楼就在对面，杨阿姨的店在化觉巷！', 'Olha, a Torre do Sino fica bem em frente, e a loja da Yáng Āyí fica na Huajuexiang!'],
        B1: ['你看，钟楼就在鼓楼对面。杨阿姨还在化觉巷用刻刀和牛皮做皮影呢！', 'Olha, a Torre do Sino fica bem em frente à Torre do Tambor. E a Yáng Āyí segue fazendo teatro de sombras com faca de entalhe e couro de boi na Huajuexiang!'],
      }),
      diz('laozhou', {
        A1: ['我没有手机，方丽帮我！', '«Wǒ méiyǒu shǒujī, Fāng Lì bāng wǒ!» Eu não tenho celular, a Fāng Lì me ajuda!'],
        A2: ['我没有手机，不能扫码，方丽帮我买单。', 'Eu não tenho celular e não posso escanear QR; a Fāng Lì acerta a conta para mim.'],
        B1: ['老习惯了，我没有手机，不能扫码买单，都是北广济街的方丽帮我算账！', 'Costume antigo: eu não tenho celular e não pago por QR; é sempre a Fāng Lì da 北广济街 que me ajuda com a conta!'],
      }),
      // eco do fio `zhonglou` (flag de fio)
      diz('laozhou', {
        A1: ['早上看钟楼，晚上打鼓！', '«Zǎoshang kàn Zhōnglóu, wǎnshang dǎ gǔ!» De manhã vê a Torre do Sino, à noite toca o tambor!'],
        A2: ['你记得钟楼吗？早上看钟楼，晚上鼓楼打鼓！', 'Lembra da Torre do Sino? De manhã a Torre do Sino, à noite o tambor na Torre do Tambor!'],
        B1: ['上次跟你说过钟楼和鼓楼：早上钟楼、晚上鼓楼，站在这里看最清楚！', 'Te contei da outra vez sobre a Torre do Sino e a do Tambor: Torre do Sino de manhã, Torre do Tambor à noite; daqui se vê tudo!'],
      }, 'zhonglou:laozhou'),
      // eco do fio `qingzhensi` (flag de fio)
      diz('laozhou', {
        A1: ['阿强说了清真寺？很好！', '«Ā Qiáng shuō le qīngzhēnsì? Hěn hǎo!» O Ā Qiáng falou da mesquita? Muito bom!'],
        A2: ['阿强跟你说清真寺了？大皮院清真寺很有名！', 'O Ā Qiáng te falou da mesquita? A mesquita do Dapiyuan é muito famosa!'],
        B1: ['听说阿强跟你聊了大皮院的清真寺？走完再来鼓楼喝热茶正好！', 'Ouvi dizer que o Ā Qiáng conversou contigo sobre a mesquita do Dapiyuan? Depois de andar, um chá quente aqui cai bem!'],
      }, 'qingzhensi:aqiang'),
    ],
    choices: [
      { // errada: manda o Lǎo Zhōu usar o celular (ele NÃO tem celular!) — sem sobrepor palavras-chave da certa
        de: por('老周，你用手机扫码吧！', '老周，用你的手机扫码吧！', '老周，你自己拿手机扫码买单吧！'),
        pt: por('«Lǎo Zhōu, nǐ yòng shǒujī sǎo mǎ ba!» Lǎo Zhōu, pague escaneando com o celular!', 'Lǎo Zhōu, escaneie o QR com o seu celular!', 'Lǎo Zhōu, pegue seu próprio celular e pague por QR!'), ok: false,
        producoes: ['今天不冷，钟楼不在对面', '钟楼不在对面，今天很热'],
        reply: [
          diz('laozhou', {
            A1: ['哈哈，我没有手机！你说：', '«Hāhā, wǒ méiyǒu shǒujī! Nǐ shuō:» Haha, eu não tenho celular! Diga:'],
            A2: ['哈哈，我说了，我没有手机，不能扫码！', 'Haha, eu já disse: não tenho celular, não posso pagar por QR!'],
            B1: ['哈哈，我可没有手机，怎么扫码呀！还是聊天气和钟楼吧！', 'Haha, eu não tenho celular, como vou escanear QR! Melhor falar do tempo e da Torre do Sino!'],
          }),
          diz('laozhou', {
            A1: ['今天太冷了！钟楼在对面。', '«Jīntiān tài lěng le! Zhōnglóu zài duìmiàn.» Hoje está frio demais! A Torre do Sino fica em frente.'],
            A2: ['你说：今天太冷了，鼓楼很大，钟楼就在对面！', 'Diga: hoje está frio demais, a Torre do Tambor é muito grande e a Torre do Sino fica bem em frente!'],
            B1: ['你说：鼓楼下面太冷了，钟楼就在对面，你快喝热茶吧！', 'Diga: está frio demais embaixo da Torre do Tambor, a Torre do Sino fica bem em frente, tome logo seu chá quente!'],
          }),
        ],
      },
      { // curiosidade 1: 皮影 + 刻刀 + 牛皮 (dá 2ª voz a 刻刀 e 牛皮!)
        de: por('杨阿姨用刻刀做皮影吗？', '杨阿姨用刻刀和牛皮做皮影吗？', '杨阿姨现在还用刻刀和牛皮做皮影吗？'),
        pt: por('«Yáng Āyí yòng kèdāo zuò píyǐng ma?» A Yáng Āyí usa faca de entalhe para fazer teatro de sombras?', 'A Yáng Āyí usa faca de entalhe e couro de boi para fazer teatro de sombras?', 'A Yáng Āyí ainda usa faca de entalhe e couro de boi para fazer teatro de sombras?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['对！她用刻刀和牛皮做皮影！', '«Duì! Tā yòng kèdāo hé niúpí zuò píyǐng!» Sim! Ela usa faca de entalhe e couro de boi para fazer teatro de sombras!'],
          A2: ['对！牛皮很好，杨阿姨用刻刀做皮影，非常好看！', 'Sim! O couro de boi é ótimo; a Yáng Āyí usa faca de entalhe nas sombras, fica lindo!'],
          B1: ['对！陕西皮影一定要用好牛皮，杨阿姨用刻刀一点一点做出来的！', 'Sim! O teatro de sombras de Shaanxi precisa de bom couro de boi; a Yáng Āyí faz tudo aos poucos com a faca de entalhe!'],
        })],
      },
      { // curiosidade 2: 凉皮 no frio
        de: por('凉皮很好吃吗？', '冷天你也吃凉皮吗？', '今天风这么大，你不吃凉皮吗？'),
        pt: por('«Liángpí hěn hǎochī ma?» O liángpí é muito gostoso?', 'Em dia frio você também come liángpí?', 'Com esse vento todo hoje, você não come liángpí?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['好吃！可是今天凉皮很冷！', '«Hǎochī! Kěshì jīntiān liángpí hěn lěng!» É gostoso! Mas hoje o liángpí está muito frio!'],
          A2: ['凉皮很好吃，可是太冷了，我吃肉夹馍、喝热茶！', 'Liángpí é muito gostoso, mas está frio demais; eu como ròujiāmó e tomo chá quente!'],
          B1: ['凉皮热天吃最舒服！今天风太大，我吃热的肉夹馍，凉皮给你吃！', 'Liángpí em dia quente é maravilhoso! Hoje venta demais, então fico com o ròujiāmó quente e dou o liángpí para você!'],
        })],
      },
      { // certa: 鼓楼, 钟楼, 很, 太…了, 在; manda à Fāng Lì na 北广济街 para 买单
        de: por('今天太冷了！钟楼在对面。', '今天太冷了，鼓楼很大，钟楼就在对面！', '鼓楼下面太冷了，钟楼就在对面，你快喝热茶吧！'),
        pt: por('«Jīntiān tài lěng le! Zhōnglóu zài duìmiàn.» Hoje está frio demais! A Torre do Sino fica em frente.', 'Hoje está frio demais, a Torre do Tambor é muito grande e a Torre do Sino fica bem em frente!', 'Está frio demais embaixo da Torre do Tambor, a Torre do Sino fica bem em frente; tome logo seu chá quente!'), ok: true,
        producoes: por(
          ['鼓楼很大，钟楼在对面，今天太冷了！', '钟楼就在鼓楼对面，今天太冷了！', '今天风太大了，钟楼在对面！'],
          ['鼓楼很大，今天太冷了，钟楼在对面！', '钟楼就在对面，今天太冷了！', '今天太冷了，鼓楼很大，钟楼在对面。'],
          ['今天鼓楼下面太冷了，钟楼在对面，多喝热茶吧！', '钟楼就在对面，今天太冷了，你多喝热茶！', '鼓楼下面太冷了，钟楼在对面，快喝热茶吧！'],
        ),
        set: ['liangpi:laozhou'], reward: { xp: 10, friend: 'Lǎo Zhōu', stat: { cultura: 1 } }, rewardOnce: 'liangpi:laozhou:xp', effect: 'fechar',
        reply: [
          diz('laozhou', {
            A1: ['对！谢谢你！你去找方丽！', '«Duì! Xièxie nǐ! Nǐ qù zhǎo Fāng Lì!» Isso! Obrigado! Vá procurar a Fāng Lì!'],
            A2: ['谢谢你！你去北广济街找方丽，她帮我买单！', 'Obrigado! Vá procurar a Fāng Lì na 北广济街; ela acerta a conta para mim!'],
            B1: ['谢谢你带来肉夹馍！你去北广济街找方丽，她有手机，帮我买单！', 'Obrigado por trazer o ròujiāmó! Vá falar com a Fāng Lì na 北广济街; ela tem celular e acerta a conta para mim!'],
          }),
          diz('laozhou', {
            A1: ['方丽有手机，可以买单！', '«Fāng Lì yǒu shǒujī, kěyǐ mǎidān!» A Fāng Lì tem celular e pode acertar a conta!'],
            A2: ['方丽在北广济街等你！', 'A Fāng Lì está esperando você na 北广济街!'],
            B1: ['她就在北广济街修手机的地方。', 'Ela está na banca de conserto de celular na 北广济街.'],
          }),
        ],
      },
    ],
  }

  // 3. Fāng Lì (北广济街): acertar a conta (买单) com 手机 pelo Lǎo Zhōu; pedir educadamente (请) e agradecer/desculpar (对不起 / 谢谢 / 不客气).
  const fangli_liangpi: DialogNode = {
    curriculo: ['zh.can.agradecer-e-desculpar', 'zh.can.pedir-a-conta', 'zh.lex.手机', 'zh.gram.qing', 'zh.gram.le-mudanca'],
    lines: [
      diz('fangli', {
        A1: ['你好！老周让你来了？', '«Nǐ hǎo! Lǎo Zhōu ràng nǐ lái le?» Olá! O Lǎo Zhōu pediu para você vir?'],
        A2: ['你好！老周让你来找我买单了吧？', 'Olá! O Lǎo Zhōu mandou você vir falar comigo para acertar a conta, né?'],
        B1: ['你好！老周让你过来找我买单了吧？我刚修完一部手机！', 'Olá! O Lǎo Zhōu mandou você passar aqui para acertar a conta, né? Acabei de consertar um celular!'],
      }),
      diz('fangli', {
        A1: ['老周没有手机，我帮他！', '«Lǎo Zhōu méiyǒu shǒujī, wǒ bāng tā!» O Lǎo Zhōu não tem celular, eu ajudo ele!'],
        A2: ['老周没有手机，我用手机帮他买单！', 'O Lǎo Zhōu não tem celular; eu pago a conta pelo celular para ele!'],
        B1: ['老周没有手机，买东西、买单都是我用手机帮他扫码，大家都是好朋友！', 'O Lǎo Zhōu não tem celular; sou eu quem escaneia e paga as contas pelo celular para ele, somos todos bons amigos!'],
      }),
      diz('fangli', {
        A1: ['肉夹馍和凉皮二十块，好了！', '«Ròujiāmó hé liángpí èrshí kuài, hǎo le!» O ròujiāmó e o liángpí são vinte yuan; pronto!'],
        A2: ['肉夹馍和凉皮一共二十块，我算好了。', 'O ròujiāmó e o liángpí dão vinte yuan no total; já conferi.'],
        B1: ['老白的肉夹馍和凉皮一共二十块，我的手机已经准备好二维码，可以买单了！', 'O ròujiāmó e o liángpí do Lǎo Bái dão vinte yuan no total; meu celular já está com o QR code pronto para pagar!'],
      }),
      // eco do fio `lazi` (flag de fio)
      diz('fangli', {
        A1: ['上次你打包了辣子！', '«Shàngcì nǐ dǎbāo le làzi!» Da outra vez você levou pimenta embalada!'],
        A2: ['上次你扫了二维码，打包了辣子和牛肉！', 'Da outra vez você escaneou o QR code e levou pimenta e carne de boi!'],
        B1: ['上次你刚用老白的新二维码买单打包了辣子和牛肉，现在很熟悉了吧？', 'Da outra vez você usou o QR novo do Lǎo Bái para pagar e levar pimenta e carne de boi; agora já está acostumado, né?'],
      }, 'lazi:fangli'),
      // eco do fio `qingzhensi` (flag de fio)
      diz('fangli', {
        A1: ['何姐说多喝热水！', '«Hé Jiě shuō duō hē rèshuǐ!» A Hé Jiě disse para beber muita água quente!'],
        A2: ['何姐在大皮院药店又让你多喝热水了吧？', 'A Hé Jiě na farmácia do Dapiyuan te mandou beber muita água quente de novo, né?'],
        B1: ['听说你去了大皮院清真寺旁边的药店？何姐一定又让你多喝热水了！', 'Ouvi dizer que você foi na farmácia ao lado da mesquita do Dapiyuan? A Hé Jiě com certeza te receitou água quente de novo!'],
      }, 'qingzhensi:hejie'),
    ],
    choices: [
      { // errada: recusa pagar dizendo que está caro demais (reusa 太贵了 e não sobrepõe 对不起/请/买单/谢谢)
        de: por('太贵了，我不买了！', '二十块太贵了，我不买了！', '二十块太贵了，今天我不买了！'),
        pt: por('«Tài guì le, wǒ bù mǎi le!» Está caro demais, não vou comprar!', 'Vinte yuan é caro demais, não vou comprar!', 'Vinte yuan é caro demais, hoje não vou comprar!'), ok: false,
        producoes: ['对不起，我不买单，谢谢', '今天不买单，我没有钱'],
        reply: [
          diz('fangli', {
            A1: ['太贵了吗？哈哈，不贵！', '«Tài guì le ma? Hāhā, bú guì!» Caro demais? Haha, não é caro!'],
            A2: ['哈哈，二十块不贵！老周都拿走了，要买单！', 'Haha, vinte yuan não é caro! O Lǎo Zhōu já pegou, precisa pagar a conta!'],
            B1: ['哈哈，二十块真的不贵！肉夹馍都送给老周了，可不能不买单呀！', 'Haha, vinte yuan não é caro mesmo! O ròujiāmó já foi para o Lǎo Zhōu, não dá para sair sem pagar!'],
          }),
          diz('fangli', {
            A1: ['你说：对不起，请买单，谢谢！', '«Nǐ shuō: duìbuqǐ, qǐng mǎidān, xièxie!» Diga: desculpe, a conta por favor, obrigado!'],
            A2: ['你说：对不起，请用手机帮我买单，谢谢方丽！', 'Diga: desculpe, por favor acerte a conta pelo celular para mim, obrigado Fāng Lì!'],
            B1: ['你说：对不起麻烦你了，请用手机帮我买单，谢谢方丽！', 'Diga: desculpe o incômodo, por favor acerte a conta pelo celular para mim, obrigado Fāng Lì!'],
          }),
        ],
      },
      { // curiosidade 1: 手机 na boca do jogador
        de: por('老周没有手机吗？', '老周真的没有手机吗？', '老周每天都不用手机吗？'),
        pt: por('«Lǎo Zhōu méiyǒu shǒujī ma?» O Lǎo Zhōu não tem celular?', 'O Lǎo Zhōu não tem celular mesmo?', 'O Lǎo Zhōu não usa celular no dia a dia?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['对，他没有手机！', '«Duì, tā méiyǒu shǒujī!» Sim, ele não tem celular!'],
          A2: ['对，他没有手机，可是附近大家都帮他！', 'Sim, ele não tem celular, mas todo mundo por perto ajuda ele!'],
          B1: ['对，他从来不用手机，看地图、问时间，我们这些朋友都愿意帮他！', 'Sim, ele nunca usa celular; olha mapa, pergunta as horas, e nós amigos ajudamos com prazer!'],
        })],
      },
      { // curiosidade 2: saber da família / cânone (filha única)
        de: por('你家有几口人？', '方丽，你家人也喜欢凉皮吗？', '方丽，你爸爸妈妈也喜欢吃肉夹馍和凉皮吗？'),
        pt: por('«Nǐ jiā yǒu jǐ kǒu rén?» Quantas pessoas há na sua família?', 'Fāng Lì, sua família também gosta de liángpí?', 'Fāng Lì, seu pai e sua mãe também gostam de ròujiāmó e liángpí?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['三个人！爸爸、妈妈和我！', '«Sān gè rén! Bàba, māma hé wǒ!» Três pessoas! Pai, mãe e eu!'],
          A2: ['我家三个人，爸爸、妈妈和我，都很喜欢凉皮！', 'Somos três em casa, pai, mãe e eu; todos adoramos liángpí!'],
          B1: ['我家就三个人，爸爸、妈妈和我，夏天常买老白的肉夹馍和凉皮回家吃！', 'Somos só três em casa, pai, mãe e eu; no verão sempre compramos ròujiāmó e liángpí do Lǎo Bái para levar!'],
        })],
      },
      { // certa: agradecer/desculpar + 请 + 买单 + 手机/了; fecha o fio `liangpi` (20 XP)
        de: por('对不起，请买单，谢谢！', '对不起，请用手机帮我买单，谢谢方丽！', '对不起麻烦你了，请用手机帮我买单，谢谢方丽！'),
        pt: por('«Duìbuqǐ, qǐng mǎidān, xièxie!» Desculpe, a conta por favor, obrigado!', 'Desculpe, por favor acerte a conta pelo celular para mim, obrigado Fāng Lì!', 'Desculpe o incômodo, por favor acerte a conta pelo celular para mim, obrigado Fāng Lì!'), ok: true,
        producoes: por(
          ['请买单，谢谢你！', '对不起，请帮我买单，谢谢！', '谢谢，请买单！'],
          ['请用手机买单，谢谢方丽！', '对不起，请帮我买单，谢谢你！', '谢谢方丽，请用手机买单！'],
          ['对不起，请用手机帮我买单，谢谢你！', '谢谢方丽，麻烦你用手机帮我买单！', '请用手机帮我买单，对不起麻烦你了，谢谢！'],
        ),
        set: ['liangpi:fangli'], reward: { xp: 20, friend: 'Fāng Lì', stat: { cultura: 1 } }, rewardOnce: 'liangpi:fangli:xp', effect: 'fechar',
        reply: [diz('fangli', {
          A1: ['没关系！不客气！买单好了！', '«Méi guānxi! Bú kèqi! Mǎidān hǎo le!» Não tem problema! De nada! A conta está paga!'],
          A2: ['没关系，不客气！用手机买单好了，再见！', 'Não tem problema, de nada! A conta foi paga pelo celular; até logo!'],
          B1: ['没关系，不客气！我已经用手机买单好了，有时间再来北广济街看看！', 'Não tem problema, de nada! Já paguei a conta pelo celular; quando tiver tempo passe de novo na 北广济街!'],
        })],
      },
    ],
  }

  return { sujing_liangpi, laozhou_liangpi, fangli_liangpi }
}

export const LIANGPI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre depois de comer paomo na loja do Lǎo Mǎ (laoma:paomo). */
export const FIO_LIANGPI: Fio = {
  id: 'liangpi', titulo: "O lanche de Xi'an", abre: 'laoma:paomo',
  etapas: [
    { feito: 'liangpi:sujing', objetivo: 'Peça um ròujiāmó e uma tigela de liángpí com a Sū Jìng para levar ao Lǎo Zhōu', onde: 'Sū Jìng, na 莲湖路, atrás do largo norte da Torre do Tambor' },
    { feito: 'liangpi:laozhou', objetivo: 'Entregue o lanche ao Lǎo Zhōu na Torre do Tambor e comente o frio e a Torre do Sino', onde: 'praça da Torre do Tambor (鼓楼), onde o Lǎo Zhōu fica de manhã' },
    { feito: 'liangpi:fangli', objetivo: 'Acerte a conta pelo celular com a Fāng Lì e agradeça com educação', onde: 'banca de conserto da Fāng Lì, na 北广济街' },
  ],
}
