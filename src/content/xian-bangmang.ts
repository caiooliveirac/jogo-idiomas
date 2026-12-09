// Missão "O QR da farmácia" (fio `bangmang` do caderno; issue #536). Gancho: a Fāng Lì (fangli_shouji) já
// consertou o celular do herói e o do Lǎo Bái; agora é o celular da Hé Jiě (hejie_yaodian) que quebrou e a
// farmácia do 大皮院 não consegue escanear o QR (扫码). O herói pergunta o que houve (怎么了, Lição 9 — agora
// na boca dele, não na da Hé Jiě), pergunta o ofício dela (你做什么工作, Lição 5: ela é dona da farmácia, não
// médica) e pede à Sū Jìng (sujing_kuaidi) que entregue a encomenda com o celular novo (请帮我…, Lição 12).
// Fato real: nas ruas tradicionais do bairro muçulmano de Xi'an, como o 大皮院 — ao lado da antiga mesquita
// Ming 大皮院清真寺 —, comerciantes veteranos que preferiam dinheiro (cânone da Hé Jiě) convivem com o
// pagamento por QR code (扫码) e contam com vizinhos da rua que consertam celulares (北广济街, Fāng Lì) e
// entregadores (快递, Sū Jìng). Paralela aos fios `jiaren` e `meitian` (não os substitui) e ao fio `zhonglou`.
// Moradores com ficha de conversa livre (laobai, laoma, xiaoyun, yangayi) ficam de nó único; a Hé Jiě entra
// como etapa 2 (a conversa livre dela segue intacta quando o fio não está aberto).
// Só dados (T-06). Flags `bangmang:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Fāng Lì (北广济街): o celular da Hé Jiě quebrou; o herói pergunta o que houve (怎么了) e se ela conserta (能修吗).
  const fangli_bangmang: DialogNode = {
    curriculo: ['zh.gram.zenme-le', 'zh.can.pedir-conserto'],
    lines: [
      diz('fangli', {
        A1: ['你好！我是方丽。', '«Nǐ hǎo! Wǒ shì Fāng Lì.» Olá! Sou a Fāng Lì.'],
        A2: ['你好！我是方丽，我修手机。', 'Olá! Sou a Fāng Lì; conserto celulares.'],
        B1: ['你好！我是方丽，在这条街修手机。你又来了？', 'Olá! Sou a Fāng Lì; conserto celulares nesta rua. Você voltou?'],
      }),
      diz('fangli', {
        A1: ['何姐要我帮她。', '«Hé Jiě yào wǒ bāng tā.» A Hé Jiě quer que eu a ajude.'],
        A2: ['何姐要我帮她，她不高兴。', 'A Hé Jiě quer que eu a ajude; ela não está contente.'],
        B1: ['何姐要我帮她。她说手机坏了，不能扫码。', 'A Hé Jiě quer que eu a ajude. Ela disse que o celular quebrou e não escaneia o QR.'],
      }),
      diz('fangli', {
        A1: ['药店在清真寺旁边。', '«Yàodiàn zài qīngzhēnsì pángbiān.» A farmácia fica ao lado da mesquita.'],
        A2: ['何姐的药店在大皮院，清真寺在旁边。', 'A farmácia da Hé Jiě fica no Dapiyuan; a mesquita fica ao lado.'],
        B1: ['何姐的药店在大皮院，清真寺在旁边。她的药店开了二十年了。', 'A farmácia da Hé Jiě fica no Dapiyuan, ao lado da mesquita. Ela tem a farmácia há vinte anos.'],
      }),
      diz('fangli', {
        A1: ['你去看看她。', '«Nǐ qù kànkan tā.» Vá dar uma olhada nela.'],
        A2: ['你去大皮院看看她。', 'Vá ao Dapiyuan dar uma olhada nela.'],
        B1: ['你去大皮院看看她，问她怎么了。', 'Vá ao Dapiyuan dar uma olhada nela e pergunte o que houve.'],
      }),
      // eco do outro fio novo: o tambor de cada dia e o fim de semana (flag própria, nunca as antigas)
      diz('fangli', {
        A1: ['阿强周末也打鼓？好！', '«Ā Qiáng zhōumò yě dǎ gǔ? Hǎo!» O Ā Qiáng toca tambor no fim de semana também? Boa!'],
        A2: ['阿强周末也打鼓？他真爱打鼓！', 'O Ā Qiáng toca tambor no fim de semana também? Ele ama mesmo o tambor!'],
        B1: ['阿强周末也打鼓？他真爱打鼓，每天都来！', 'O Ā Qiáng toca tambor no fim de semana também? Ele ama mesmo o tambor; vem todo dia!'],
      }, 'zhonglou:aqiang'),
    ],
    choices: [
      { // errada: o sujeito trocado (你怎么了 para a Fāng Lì, que está bem); ela reformula com a forma certa.
        // (#543) A errada antiga (何姐怎么？) só diferia da certa pelo 了, partícula que o casamento aproximado
        // descarta: "何姐怎么了？手机坏了吗？", digitado certo no A2, caía na errada.
        de: por('你怎么了？', '方丽，你怎么了？', '方丽，你怎么了？你不舒服吗？'),
        pt: por('«Nǐ zěnme le?» O que houve com você?', 'Fāng Lì, o que houve com você?', 'Fāng Lì, o que houve com você? Não está se sentindo bem?'), ok: false,
        reply: [diz('fangli', {
          A1: ['我？我很好！是何姐。', '«Wǒ? Wǒ hěn hǎo! Shì Hé Jiě.» Eu? Eu estou bem! É a Hé Jiě.'],
          A2: ['我？我很好。是何姐的手机坏了。', 'Eu? Eu estou bem. O celular da Hé Jiě é que quebrou.'],
          B1: ['我没事！不是我，是何姐。她的手机坏了。', 'Eu estou bem! Não sou eu, é a Hé Jiě. O celular dela quebrou.'],
        }),
        diz('fangli', {
          A1: ['你说：何姐怎么了？', '«Nǐ shuō: Hé Jiě zěnme le?» Diga: o que houve com a Hé Jiě?'],
          A2: ['你说：何姐怎么了？', 'Diga: o que houve com a Hé Jiě?'],
          B1: ['你说：何姐怎么了？', 'Diga: o que houve com a Hé Jiě?'],
        })],
      },
      { // curiosidade: o conserto na boca do herói (能修吗 — reencontro com a cena base dela)
        de: por('你能修吗？', '你能修吗？今天能修吗？', '她的手机不能扫码了，你能修吗？'),
        pt: por('«Nǐ néng xiū ma?» Você consegue consertar?', 'Você consegue consertar? Dá para consertar hoje?', 'O celular dela não escaneia mais o QR; você consegue consertar?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['能！我修手机。', '«Néng! Wǒ xiū shǒujī.» Consigo! Eu conserto celulares.'],
          A2: ['能！我修手机，可是要先看看。', 'Consigo! Eu conserto celulares, mas primeiro preciso olhar.'],
          B1: ['能！我修手机。可是她的手机太老了，要换新的。', 'Consigo! Eu conserto celulares. Mas o celular dela é velho demais; precisa de um novo.'],
        })],
      },
      { // curiosidade: o QR da farmácia (扫码 — semente reusada noutra boca)
        de: por('不能扫码了吗？', '不能扫码了吗？为什么？', '不能扫码了吗？那怎么收钱？'),
        pt: por('«Bù néng sǎo mǎ le ma?» Não dá mais para escanear o QR?', 'Não dá mais para escanear o QR? Por quê?', 'Não dá mais para escanear o QR? E como ela cobra?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['对！手机坏了。', '«Duì! Shǒujī huài le.» Isso! O celular quebrou.'],
          A2: ['对！手机坏了，不能扫码。', 'Isso! O celular quebrou; não dá para escanear o QR.'],
          B1: ['对！手机坏了，不能扫码。何姐不喜欢扫码，可是现在大家都扫码。', 'Isso! O celular quebrou; não dá para escanear o QR. A Hé Jiě não gosta de pagar por QR, mas hoje todo mundo paga assim.'],
        })],
      },
      { // certa: o que houve na boca do herói (怎么了); grava a flag que abre o fio
        de: por('何姐怎么了？', '何姐怎么了？手机坏了吗？', '何姐怎么了？她的手机坏了，不能扫码了吗？'),
        pt: por('«Hé Jiě zěnme le?» O que houve com a Hé Jiě?', 'O que houve com a Hé Jiě? O celular quebrou?', 'O que houve com a Hé Jiě? O celular dela quebrou e não escaneia mais o QR?'), ok: true,
        producoes: por(
          ['怎么了？何姐的手机怎么了？', '何姐怎么了？她不舒服吗？', '方丽，何姐怎么了？'],
          ['何姐怎么了？', '怎么了？何姐的手机坏了吗？', '何姐怎么了？她不舒服吗？'],
          ['何姐怎么了？', '何姐的手机怎么了？不能扫码了吗？', '何姐怎么了？她不舒服吗？我要去看看她。'],
        ),
        set: ['bangmang:fangli'], reward: { xp: 10, friend: 'Fāng Lì', stat: { cultura: 1 } }, rewardOnce: 'bangmang:fangli:xp', effect: 'fechar',
        reply: [diz('fangli', {
          A1: ['她的手机坏了。你去大皮院！', '«Tā de shǒujī huài le. Nǐ qù Dàpíyuàn!» O celular dela quebrou. Vá ao Dapiyuan!'],
          A2: ['她的手机坏了，不能扫码。你去大皮院看看她。', 'O celular dela quebrou; não dá para escanear o QR. Vá ao Dapiyuan dar uma olhada nela.'],
          B1: ['她的手机坏了，不能扫码。你去大皮院看看她，问她要不要我修。', 'O celular dela quebrou; não dá para escanear o QR. Vá ao Dapiyuan dar uma olhada nela e pergunte se ela quer que eu conserte.'],
        })],
      },
    ],
  }

  // 2. Hé Jiě (大皮院): o QR que não escaneia, o ofício dela (你做什么工作 — dona da farmácia, não médica) e a encomenda.
  const hejie_bangmang: DialogNode = {
    curriculo: ['zh.can.falar-do-trabalho', 'zh.gram.zenme-le', 'zh.can.pagar-com-celular'],
    lines: [
      diz('hejie', {
        A1: ['你好！这是药店。', '«Nǐ hǎo! Zhè shì yàodiàn.» Olá! Aqui é a farmácia.'],
        A2: ['你好！这是药店，我是何姐。', 'Olá! Aqui é a farmácia; sou a Hé Jiě.'],
        B1: ['你好！这是药店，我是何姐。这家药店我开了二十年了。', 'Olá! Aqui é a farmácia; sou a Hé Jiě. Tenho esta farmácia há vinte anos.'],
      }),
      diz('hejie', {
        A1: ['我的手机坏了。', '«Wǒ de shǒujī huài le.» Meu celular quebrou.'],
        A2: ['我的手机坏了，不能扫码。', 'Meu celular quebrou; não dá para escanear o QR.'],
        B1: ['我的手机坏了，不能扫码。方丽能修，可是她在北广济街。', 'Meu celular quebrou; não dá para escanear o QR. A Fāng Lì conserta, mas ela fica na 北广济街.'],
      }),
      diz('hejie', {
        A1: ['我不喜欢扫码。', '«Wǒ bù xǐhuan sǎo mǎ.» Eu não gosto de pagar por QR.'],
        A2: ['我不喜欢扫码，可是大家都扫码。', 'Eu não gosto de pagar por QR, mas todo mundo paga assim.'],
        B1: ['以前大家给钱，现在大家都扫码。我也要扫码。', 'Antes todo mundo pagava em dinheiro; hoje todo mundo paga por QR. Eu também preciso aceitar QR.'],
      }),
      diz('hejie', {
        A1: ['清真寺在旁边。', '«Qīngzhēnsì zài pángbiān.» A mesquita fica ao lado.'],
        A2: ['清真寺在旁边，很老很老。', 'A mesquita fica ao lado; é muito, muito antiga.'],
        B1: ['大皮院清真寺在旁边。我的药店在它旁边，二十年了。', 'A antiga mesquita do Dapiyuan fica ao lado. Minha farmácia fica ao lado dela, há vinte anos.'],
      }),
      diz('hejie', {
        A1: ['我有一个快递。', '«Wǒ yǒu yí gè kuàidì.» Eu tenho uma encomenda.'],
        A2: ['我有一个快递，是新手机。', 'Eu tenho uma encomenda: é um celular novo.'],
        B1: ['我有一个快递，是新手机。苏静今天送来。', 'Eu tenho uma encomenda: é um celular novo. A Sū Jìng entrega hoje.'],
      }),
      diz('hejie', {
        A1: ['你哪儿不舒服？', '«Nǐ nǎr bù shūfu?» O que você está sentindo?'],
        A2: ['你哪儿不舒服？要药吗？', 'O que você está sentindo? Quer remédio?'],
        B1: ['你哪儿不舒服？哦，你不是来买药的。', 'O que você está sentindo? Ah, você não veio comprar remédio.'],
      }),
      diz('hejie', {
        A1: ['少吃肉，多喝热水！', '«Shǎo chī ròu, duō hē rè shuǐ!» Coma menos carne e beba muita água quente!'],
        A2: ['还有：少吃肉，多喝热水！', 'E mais: coma menos carne e beba muita água quente!'],
        B1: ['还有，我的老话：少吃肉，多喝热水！', 'E mais, o meu dito de sempre: coma menos carne e beba muita água quente!'],
      }),
      // eco do outro fio: o remédio do Ā Qiáng (flag própria, nunca as antigas)
      diz('hejie', {
        A1: ['阿强的药？一天三次！', '«Ā Qiáng de yào? Yì tiān sān cì!» O remédio do Ā Qiáng? Três vezes por dia!'],
        A2: ['阿强的药，一天三次，多喝热水！', 'O remédio do Ā Qiáng: três vezes por dia, e beba muita água quente!'],
        B1: ['阿强的药，一天三次。告诉阿强：少吃肉，多喝热水！', 'O remédio do Ā Qiáng: três vezes por dia. Diga ao Ā Qiáng: coma menos carne e beba muita água quente!'],
      }, 'meitian:hejie'),
      // eco do outro fio novo: o chá quente do Lǎo Zhōu (flag própria)
      diz('hejie', {
        A1: ['老周喝热茶？好！', '«Lǎo Zhōu hē rèchá? Hǎo!» O Lǎo Zhōu toma chá quente? Boa!'],
        A2: ['老周说今天很冷？多喝热茶！', 'O Lǎo Zhōu disse que hoje está muito frio? Beba bastante chá quente!'],
        B1: ['老周说今天很冷，风很大？他喝热茶，我喝热水！', 'O Lǎo Zhōu disse que hoje está muito frio e venta muito? Ele toma chá quente; eu tomo água quente!'],
      }, 'zhonglou:laozhou'),
    ],
    choices: [
      { // errada: o pronome trocado (我是医生 em vez de perguntar o ofício dela); ela reformula com a pergunta certa
        de: por('我是医生。', '我是医生，我帮你。', '我是医生，我给你看看。'),
        pt: por('«Wǒ shì yīshēng.» Eu sou médico.', 'Eu sou médico; eu te ajudo.', 'Eu sou médico; deixe eu dar uma olhada em você.'), ok: false,
        reply: [diz('hejie', {
          A1: ['你是医生？不！你问：你做什么工作？', '«Nǐ shì yīshēng? Bù! Nǐ wèn: nǐ zuò shénme gōngzuò?» Você é médico? Não! Pergunte: qual é o seu trabalho?'],
          A2: ['你是医生？哈哈，不对。你问：你做什么工作？', 'Você é médico? Haha, não. Pergunte: qual é o seu trabalho?'],
          B1: ['你是医生？不，不。你问：你做什么工作？', 'Você é médico? Não, não. Pergunte: qual é o seu trabalho?'],
        })],
      },
      { // curiosidade: o que houve na boca do herói (怎么了 — o papel invertido da cena base dela)
        de: por('怎么了？手机坏了吗？', '怎么了？手机坏了吗？能修吗？', '怎么了？手机坏了，不能扫码了吗？'),
        pt: por('«Zěnme le? Shǒujī huài le ma?» O que houve? O celular quebrou?', 'O que houve? O celular quebrou? Dá para consertar?', 'O que houve? O celular quebrou e não escaneia mais o QR?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['坏了！不能扫码。', '«Huài le! Bù néng sǎo mǎ.» Quebrou! Não dá para escanear o QR.'],
          A2: ['坏了！不能扫码。方丽能修。', 'Quebrou! Não dá para escanear o QR. A Fāng Lì conserta.'],
          B1: ['坏了！不能扫码。方丽能修，可是我的新手机还在路上。', 'Quebrou! Não dá para escanear o QR. A Fāng Lì conserta, mas meu celular novo ainda está a caminho.'],
        })],
      },
      { // curiosidade: pagar por QR na farmácia (可以扫码吗 — reencontro com o paomo)
        de: por('可以扫码吗？', '可以扫码吗？还是给钱？', '可以扫码吗？还是给你钱？'),
        pt: por('«Kěyǐ sǎo mǎ ma?» Posso pagar escaneando o QR?', 'Posso pagar escaneando o QR? Ou dou dinheiro?', 'Posso pagar escaneando o QR? Ou te dou dinheiro?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['现在不能。手机坏了。', '«Xiànzài bù néng. Shǒujī huài le.» Agora não dá. O celular quebrou.'],
          A2: ['现在不能，手机坏了。给钱吧。', 'Agora não dá; o celular quebrou. Dê dinheiro.'],
          B1: ['现在不能，手机坏了。给钱吧，我还是喜欢给钱的客人。', 'Agora não dá; o celular quebrou. Pague em dinheiro: continuo gostando de cliente que paga em dinheiro.'],
        })],
      },
      { // certa: o ofício da Hé Jiě na boca do herói; grava a flag e manda à Sū Jìng
        de: por('你做什么工作？', '何姐，你做什么工作？', '何姐，你做什么工作？是医生吗？'),
        pt: por('«Nǐ zuò shénme gōngzuò?» Qual é o seu trabalho?', 'Hé Jiě, qual é o seu trabalho?', 'Hé Jiě, qual é o seu trabalho? Você é médica?'), ok: true,
        producoes: por(
          ['何姐，你做什么工作？', '你做什么工作？你是医生吗？', '何姐，你做什么工作？你是医生吗？'],
          ['你做什么工作？', '你做什么工作？你是医生吗？', '何姐，你做什么工作？你是医生吗？'],
          ['你做什么工作？', '何姐，你做什么工作？', '你做什么工作？你是医生，还是开药店的？'],
        ),
        set: ['bangmang:hejie'], reward: { xp: 10, friend: 'Hé Jiě', stat: { cultura: 1 } }, rewardOnce: 'bangmang:hejie:xp', effect: 'fechar',
        reply: [diz('hejie', {
          A1: ['我开药店，不是医生！', '«Wǒ kāi yàodiàn, bú shì yīshēng!» Eu tenho a farmácia, não sou médica!'],
          A2: ['我开药店，不是医生。苏静今天送新手机来。', 'Eu tenho a farmácia, não sou médica. A Sū Jìng entrega o celular novo hoje.'],
          B1: ['我开药店，不是医生。我的新手机是快递，苏静今天送来。你去莲湖路找她。', 'Eu tenho a farmácia, não sou médica. Meu celular novo vem por encomenda; a Sū Jìng entrega hoje. Vá procurá-la na 莲湖路.'],
        }),
        diz('hejie', {
          A1: ['你去找苏静！', '«Nǐ qù zhǎo Sū Jìng!» Vá procurar a Sū Jìng!'],
          A2: ['你去找她。', 'Vá procurá-la.'],
          B1: ['你去找她。', 'Vá procurá-la.'],
        })],
      },
    ],
  }

  // 3. Sū Jìng (莲湖路): a encomenda com o celular novo da Hé Jiě; o pedido de serviço (请帮我…, 麻烦你…).
  const sujing_bangmang: DialogNode = {
    curriculo: ['zh.can.pedir-servico', 'zh.can.falar-do-trabalho'],
    lines: [
      diz('sujing', {
        A1: ['你好！我是苏静。', '«Nǐ hǎo! Wǒ shì Sū Jìng.» Olá! Sou a Sū Jìng.'],
        A2: ['你好！我是苏静，我送快递。', 'Olá! Sou a Sū Jìng; entrego encomendas.'],
        B1: ['你好！我是苏静，每天送快递。你又来了？', 'Olá! Sou a Sū Jìng; entrego encomendas todo dia. Você voltou?'],
      }),
      diz('sujing', {
        A1: ['这是何姐的快递。', '«Zhè shì Hé Jiě de kuàidì.» Esta é a encomenda da Hé Jiě.'],
        A2: ['这是何姐的快递，是新手机。', 'Esta é a encomenda da Hé Jiě: é um celular novo.'],
        B1: ['这是何姐的快递，是新手机。她的手机坏了，不能扫码。', 'Esta é a encomenda da Hé Jiě: é um celular novo. O celular dela quebrou e não escaneia o QR.'],
      }),
      diz('sujing', {
        A1: ['药店在大皮院。', '«Yàodiàn zài Dàpíyuàn.» A farmácia fica no Dapiyuan.'],
        A2: ['何姐的药店在大皮院，清真寺在旁边。', 'A farmácia da Hé Jiě fica no Dapiyuan; a mesquita fica ao lado.'],
        B1: ['何姐的药店在大皮院，清真寺在旁边。我每天都去那儿。', 'A farmácia da Hé Jiě fica no Dapiyuan, ao lado da mesquita. Vou lá todo dia.'],
      }),
      diz('sujing', {
        A1: ['我去送快递。', '«Wǒ qù sòng kuàidì.» Vou entregar a encomenda.'],
        A2: ['麻烦你等一下，我现在送去大皮院。', 'Só um instante, por favor; agora eu levo ao Dapiyuan.'],
        B1: ['麻烦你等一下，我现在就把快递送去大皮院。', 'Só um instante, por favor; agora mesmo eu levo a encomenda ao Dapiyuan.'],
      }),
      // eco do outro fio novo: o tambor do fim de semana (flag própria, nunca as antigas)
      diz('sujing', {
        A1: ['阿强周末打鼓？好！', '«Ā Qiáng zhōumò dǎ gǔ? Hǎo!» O Ā Qiáng toca tambor no fim de semana? Boa!'],
        A2: ['阿强周末也打鼓？他真爱打鼓！', 'O Ā Qiáng toca tambor no fim de semana também? Ele ama mesmo o tambor!'],
        B1: ['阿强周末也打鼓？他真爱打鼓，我送快递都听见！', 'O Ā Qiáng toca tambor no fim de semana também? Ele ama mesmo o tambor; eu ouço até entregando encomendas!'],
      }, 'zhonglou:aqiang'),
      // eco do outro fio: a encomenda da mãe do Lǎo Bái (flag própria)
      diz('sujing', {
        A1: ['老白的快递？刘师傅送了！', '«Lǎo Bái de kuàidì? Liú Shīfu sòng le!» A encomenda do Lǎo Bái? O Liú Shīfu entregou!'],
        A2: ['老白的快递，刘师傅送了？真好！', 'A encomenda do Lǎo Bái, o Liú Shīfu entregou? Que bom!'],
        B1: ['老白的快递，刘师傅送了？他妈妈最好，什么都想着他！', 'A encomenda do Lǎo Bái, o Liú Shīfu entregou? A mãe dele é a melhor; pensa em tudo para ele!'],
      }, 'jiaren:liushifu'),
    ],
    choices: [
      { // errada: o destino trocado (去我家 em vez de 去药店); ela reformula com a forma certa
        de: por('请帮我，送快递去我家。', '请帮我，送快递去我家，好吗？', '请帮我，送快递去我家，谢谢。'),
        pt: por('«Qǐng bāng wǒ, sòng kuàidì qù wǒ jiā.» Por favor, leve a encomenda à minha casa.', 'Por favor, leve a encomenda à minha casa, pode ser?', 'Por favor, leve a encomenda à minha casa, obrigado.'), ok: false,
        reply: [
          diz('sujing', {
            A1: ['你家？不！是何姐的药店。', '«Nǐ jiā? Bù! Shì Hé Jiě de yàodiàn.» Sua casa? Não! É a farmácia da Hé Jiě.'],
            A2: ['你家？不对，是何姐的药店。', 'Sua casa? Não; é a farmácia da Hé Jiě.'],
            B1: ['你家？不，不。何姐的药店在大皮院。', 'Sua casa? Não, não. A farmácia da Hé Jiě fica no Dapiyuan.'],
          }),
          diz('sujing', {
            A1: ['你说：请帮我，送快递去药店。', '«Nǐ shuō: qǐng bāng wǒ, sòng kuàidì qù yàodiàn.» Diga: por favor, leve a encomenda à farmácia.'],
            A2: ['你说：麻烦你，送快递去大皮院。', 'Diga: por favor, leve a encomenda ao Dapiyuan.'],
            B1: ['你说：麻烦你，把快递送到大皮院的药店。', 'Diga: por favor, entregue a encomenda na farmácia do Dapiyuan.'],
          }),
        ],
      },
      { // curiosidade: o ofício da Sū Jìng (a mesma pergunta, noutra boca e com outra intenção)
        de: por('你做什么工作？', '你做什么工作？每天送快递吗？', '你做什么工作？每天都送快递吗？'),
        pt: por('«Nǐ zuò shénme gōngzuò?» Qual é o seu trabalho?', 'Qual é o seu trabalho? Você entrega encomendas todo dia?', 'Qual é o seu trabalho? Você entrega encomendas todo dia?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['我送快递！', '«Wǒ sòng kuàidì!» Eu entrego encomendas!'],
          A2: ['我送快递，每天！', 'Eu entrego encomendas, todo dia!'],
          B1: ['我送快递，每天！这条街我都认识。', 'Eu entrego encomendas, todo dia! Conheço cada rua daqui.'],
        })],
      },
      { // curiosidade: o caminho da farmácia (哪儿, 往前走, 清真寺 — sementes reusadas)
        de: por('药店在哪儿？', '药店在哪儿？远吗？', '何姐的药店在哪儿？远不远？'),
        pt: por('«Yàodiàn zài nǎr?» Onde fica a farmácia?', 'Onde fica a farmácia? É longe?', 'Onde fica a farmácia da Hé Jiě? É longe ou não?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['大皮院！往前走。', '«Dàpíyuàn! Wǎng qián zǒu.» No Dapiyuan! Siga em frente.'],
          A2: ['大皮院！往前走，清真寺在旁边。', 'No Dapiyuan! Siga em frente; a mesquita fica ao lado.'],
          B1: ['大皮院！往前走，清真寺在旁边，不远！', 'No Dapiyuan! Siga em frente; a mesquita fica ao lado, não é longe!'],
        })],
      },
      { // certa: o pedido de serviço (请帮我… / 麻烦你…); grava a flag final do fio
        de: por('请帮我，送快递去药店。', '麻烦你，送快递去大皮院。', '麻烦你，把快递送到大皮院的药店。'),
        pt: por('«Qǐng bāng wǒ, sòng kuàidì qù yàodiàn.» Por favor, leve a encomenda à farmácia.', 'Por favor, leve a encomenda ao Dapiyuan.', 'Por favor, entregue a encomenda na farmácia do Dapiyuan.'), ok: true,
        producoes: por(
          ['请帮我送快递去何姐的药店。', '请帮我，给何姐送快递。', '请帮我，送快递去大皮院。'],
          ['请帮我送快递去何姐的药店。', '麻烦你，送快递去大皮院的药店。', '请帮我，送快递去大皮院。'],
          ['请帮我，送快递去何姐的药店。', '麻烦你，送快递去大皮院，何姐等着呢。', '麻烦你，送快递去大皮院的药店。'],
        ),
        set: ['bangmang:sujing'], reward: { xp: 20, friend: 'Sū Jìng', stat: { cultura: 1 } }, rewardOnce: 'bangmang:sujing:xp', effect: 'fechar',
        reply: [diz('sujing', {
          A1: ['好！我送！何姐可以扫码了！', '«Hǎo! Wǒ sòng! Hé Jiě kěyǐ sǎo mǎ le!» Boa! Eu levo! A Hé Jiě já pode escanear o QR!'],
          A2: ['好！我送去大皮院。何姐有新手机了！', 'Boa! Eu levo ao Dapiyuan. A Hé Jiě vai ter celular novo!'],
          B1: ['好！我送去大皮院。何姐有新手机，可以扫码了！', 'Boa! Eu levo ao Dapiyuan. A Hé Jiě vai ter celular novo e já pode escanear o QR!'],
        })],
      },
    ],
  }

  return { fangli_bangmang, hejie_bangmang, sujing_bangmang }
}

export const BANGMANG: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando a Fāng Lì já consertou o celular do herói (fangli:shouji). */
export const FIO_BANGMANG: Fio = {
  id: 'bangmang', titulo: 'O QR da farmácia', abre: 'fangli:shouji',
  etapas: [
    { feito: 'bangmang:fangli', objetivo: 'Pergunte à Fāng Lì o que houve com o celular da Hé Jiě', onde: 'banca de conserto da Fāng Lì, na 北广济街' },
    { feito: 'bangmang:hejie', objetivo: 'Pergunte à Hé Jiě qual é o trabalho dela e descubra quem traz o celular novo', onde: 'farmácia (药店) da Hé Jiě, no 大皮院, calçada oeste' },
    { feito: 'bangmang:sujing', objetivo: 'Peça à Sū Jìng que entregue a encomenda com o celular novo da Hé Jiě', onde: 'Sū Jìng, na 莲湖路, atrás do largo norte da Torre do Tambor' },
  ],
}
