// Missão "Gulou: o Lǎo Zhōu e a hora do tambor" (praça diante da Torre do Tambor, 鼓楼, no fim da Beiyuanmen).
// Gancho: o Lǎo Mǎ manda o herói "往前走，去看鼓楼" (laoma_pago); o Lǎo Zhōu, aposentado que passa a tarde na
// praça, lembra disso (`laoma:paomo`) e da loja da viela (`yangayi:piying`). Sem celular, pede a hora ao herói.
// Grava `laozhou:gulou`.
// Fato real: a Torre do Tambor de Xi'an (1380) tocava o tambor ao entardecer para marcar as horas (晨钟暮鼓: sino de
// manhã, tambor ao anoitecer); hoje há toques de tambor para o público. Inverno em Xi'an é frio e seco.
// Só dados (T-06). Flags `laozhou:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Currículo: Lição 2 (dizer as horas, 几) e Lição 11 (falar do tempo) do 体验汉语·生活篇.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const laozhou_gulou: DialogNode = {
    curriculo: ['zh.can.dizer-as-horas', 'zh.gram.ji-quantos', 'zh.can.falar-do-tempo'],
    lines: [
      diz('laozhou', {
        A1: ['你好！今天很冷！', '«Nǐ hǎo! Jīntiān hěn lěng!» Olá! Hoje está muito frio!'],
        A2: ['你好！今天很冷吧？鼓楼下面风很大。', 'Olá! Hoje está frio, né? Aqui embaixo da Torre do Tambor venta muito.'],
        B1: ['你好！今天很冷吧？冬天的西安就是这样，你要多喝热茶！', 'Olá! Hoje está frio, né? Xi\'an no inverno é assim; tome bastante chá quente!'],
      }),
      // consequência: o Lǎo Mǎ mandou seguir até a Torre do Tambor (laoma_pago)
      diz('laozhou', {
        A1: ['老马叫你来鼓楼吧？', '«Lǎo Mǎ jiào nǐ lái Gǔlóu ba?» Foi o Lǎo Mǎ que mandou você à Torre do Tambor, né?'],
        A2: ['老马叫你往前走，来看鼓楼吧？', 'O Lǎo Mǎ mandou você seguir em frente e vir ver a Torre do Tambor, né?'],
        B1: ['是老马叫你吃完往前走，来看鼓楼的吧？他天天这么说！', 'Foi o Lǎo Mǎ que mandou você seguir em frente depois de comer para ver a Torre do Tambor, né? Ele diz isso todo dia!'],
      }, 'laoma:paomo'),
      // consequência: a Yáng Āyí (yangayi_piying) já contou que o herói é estudante
      diz('laozhou', {
        A1: ['杨阿姨说，你是学生！', '«Yáng āyí shuō, nǐ shì xuésheng!» A Yáng Āyí disse que você é estudante!'],
        A2: ['杨阿姨说，有个巴西学生喜欢皮影！', 'A Yáng Āyí contou que tem um(a) estudante brasileiro(a) que gosta de teatro de sombras!'],
        B1: ['杨阿姨刚才跟我说，有个巴西学生来她店里看皮影了！', 'A Yáng Āyí acabou de me contar que um(a) estudante brasileiro(a) foi ver o teatro de sombras na loja dela!'],
      }, 'yangayi:piying'),
      diz('laozhou', {
        A1: ['现在几点？我没有手机。', '«Xiànzài jǐ diǎn? Wǒ méiyǒu shǒujī.» Que horas são? Eu não tenho celular.'],
        A2: ['我没有手机，你看看，现在几点？', 'Eu não tenho celular; dá uma olhada: que horas são?'],
        B1: ['我老了，不用手机。你帮我看看，现在几点了？', 'Eu sou velho, não uso celular. Me ajuda a ver: que horas são agora?'],
      }),
    ],
    choices: [
      { // errada: responde com preço (二十块) em vez da hora; ele reformula com 现在…点
        de: '二十块！', pt: por('«Èrshí kuài!» 20 yuan!', '20 yuan!', '20 yuan!'), ok: false,
        reply: [diz('laozhou', {
          A1: ['二十块？我问几点！', '«Èrshí kuài? Wǒ wèn jǐ diǎn!» 20 yuan? Eu perguntei as horas!'],
          A2: ['二十块？哈哈，我不买东西！我问几点。', '20 yuan? Haha, não estou comprando nada! Perguntei as horas.'],
          B1: ['二十块？哈哈，我不是问钱，是问几点！', '20 yuan? Haha, não perguntei de dinheiro, perguntei as horas!'],
        }), diz('laozhou', {
          A1: ['你说：现在五点半。', '«Nǐ shuō: xiànzài wǔ diǎn bàn.» Diga: agora são cinco e meia.'],
          A2: ['你看手机，说：现在五点半。', 'Olhe o celular e diga: agora são cinco e meia.'],
          B1: ['你看看手机，再说：现在五点半。', 'Olhe o celular e diga: agora são cinco e meia.'],
        })],
      },
      { // certa: diz a hora; ele conta do tambor e grava a flag
        de: por('现在五点半。', '现在是五点半。', '我看看……现在是五点半。'),
        pt: por('«Xiànzài wǔ diǎn bàn.» São cinco e meia.', 'Agora são cinco e meia.', 'Deixa eu ver… agora são cinco e meia.'),
        ok: true, producoes: ['现在五点半。', '五点半。', '现在是五点半。'],
        set: ['laozhou:gulou'], reward: { xp: 10, friend: 'Lǎo Zhōu', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('laozhou', {
            A1: ['五点半？好！六点打鼓！', '«Wǔ diǎn bàn? Hǎo! Liù diǎn dǎ gǔ!» Cinco e meia? Ótimo! Às seis tocam o tambor!'],
            A2: ['五点半？太好了！六点鼓楼上面打鼓。', 'Cinco e meia? Que ótimo! Às seis tocam o tambor lá em cima da torre.'],
            B1: ['五点半？太好了！以前鼓楼每天晚上打鼓，告诉大家时间。', 'Cinco e meia? Que ótimo! Antigamente a torre tocava o tambor toda noite, para avisar a hora a todos.'],
          }),
          diz('laozhou', {
            A1: ['谢谢你！明天也打鼓！', '«Xièxie nǐ! Míngtiān yě dǎ gǔ!» Obrigado! Amanhã tem tambor de novo!'],
            A2: ['谢谢你！打鼓的时候，你在下面听！', 'Obrigado! Quando tocarem o tambor, escute aqui de baixo!'],
            B1: ['谢谢你！打鼓的时候，你就在鼓楼下面听，很响的！', 'Obrigado! Quando tocarem o tambor, escute aqui embaixo da torre: é bem alto!'],
          }),
        ],
      },
      { // curiosidade: onde fica o tambor
        de: '鼓在哪儿？', pt: por('«Gǔ zài nǎr?» Onde fica o tambor?', 'Onde fica o tambor?', 'Onde fica o tambor?'), ok: true, info: true,
        reply: [diz('laozhou', {
          A1: ['鼓在哪儿？在鼓楼上面！', '«Gǔ zài nǎr? Zài Gǔlóu shàngmian!» Onde fica o tambor? Em cima da torre!'],
          A2: ['鼓在哪儿？在鼓楼上面，很大！', 'Onde fica o tambor? Em cima da torre, e é enorme!'],
          B1: ['鼓在哪儿？就在鼓楼上面，有很多个，最大的那个很响！', 'Onde ficam os tambores? Em cima da torre; são muitos, e o maior é bem alto!'],
        })],
      },
    ],
  }

  return { laozhou_gulou }
}

export const GULOU: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
