// Missão "Piying: a loja da Yáng Āyí na viela" (化觉巷, a caminho da Grande Mesquita 省心楼).
// Gancho: o Lǎo Bái manda o herói à viela, onde a irmã mais velha dele faz teatro de sombras (皮影). Ela lembra o
// pedido no irmão (`laobai:roujiamo`) e quem recebeu o herói (`xiaoyun:beiyuanmen`). Grava `yangayi:piying`, que o
// Lǎo Zhōu lembra na Torre do Tambor (xian-gulou.ts).
// Fato real: a viela Huajuexiang é cheia de lojinhas de lembranças (皮影 de couro pintado, arte de Shaanxi) e leva
// à Grande Mesquita de Xi'an (清真寺), com o pavilhão 省心楼.
// Só dados (T-06). Flags `yangayi:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Currículo: Lição 3 (trabalho), Lição 11 (localizadores 旁边/对面/里) e gostos (我喜欢) do 体验汉语·生活篇.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const yangayi_piying: DialogNode = {
    curriculo: ['zh.can.falar-do-trabalho', 'zh.can.localizar-coisas', 'zh.gram.localizadores', 'zh.can.falar-de-gostos'],
    lines: [
      diz('yangayi', {
        A1: ['你好！来看看皮影！', '«Nǐ hǎo! Lái kànkan píyǐng!» Olá! Venha ver o teatro de sombras!'],
        A2: ['你好！来看看皮影，都是我做的！', 'Olá! Venha ver o teatro de sombras, fui eu que fiz tudo!'],
        B1: ['你好！进来看看，这些皮影都是我自己做的，是西安的老东西！', 'Olá! Entre para ver: fui eu mesma que fiz estas figuras; é coisa antiga de Xi\'an!'],
      }),
      // consequência: o irmão (laobai_dabao) contou do pedido sem pimenta
      diz('yangayi', {
        A1: ['老白说，你不要辣的！', '«Lǎo Bái shuō, nǐ bú yào là de!» O Lǎo Bái disse que você não quer pimenta!'],
        A2: ['哈哈，老白说了，你买了肉夹馍，不要辣的！', 'Haha, o Lǎo Bái contou: você comprou ròujiāmó sem pimenta!'],
        B1: ['哈哈，老白是我弟弟，他刚才说有个巴西人买肉夹馍，不要辣的！', 'Haha, o Lǎo Bái é o meu irmão mais novo; ele acabou de contar que um(a) brasileiro(a) comprou ròujiāmó sem pimenta!'],
      }, 'laobai:roujiamo'),
      // consequência: a Xiǎo Yún (xiaoyun_caminho) espalhou que chegou um(a) amigo(a) do Brasil
      diz('yangayi', {
        A1: ['你是小云的朋友吧？', '«Nǐ shì Xiǎo Yún de péngyou ba?» Você é amigo(a) da Xiǎo Yún, né?'],
        A2: ['你是小云的巴西朋友吧？她爷爷是老马。', 'Você é o(a) amigo(a) brasileiro(a) da Xiǎo Yún, né? O avô dela é o Lǎo Mǎ.'],
        B1: ['你就是小云说的巴西朋友吧？这条街上的人都知道了！', 'Você é o(a) amigo(a) brasileiro(a) de quem a Xiǎo Yún falou, né? A rua inteira já sabe!'],
      }, 'xiaoyun:beiyuanmen'),
      diz('yangayi', {
        A1: ['我做皮影。你做什么工作？', '«Wǒ zuò píyǐng. Nǐ zuò shénme gōngzuò?» Eu faço teatro de sombras. E você, trabalha com quê?'],
        A2: ['我做皮影，你呢？你做什么工作？', 'Eu faço teatro de sombras, e você? Trabalha com quê?'],
        B1: ['我做皮影很多年了。你呢，你做什么工作？', 'Faço teatro de sombras há muitos anos. E você, trabalha com quê?'],
      }),
    ],
    choices: [
      { // errada: responde onde está, não o trabalho; ela reformula com 我是…
        de: '我在西安。', pt: por('«Wǒ zài Xī\'ān.» Estou em Xi\'an.', 'Estou em Xi\'an.', 'Estou em Xi\'an.'), ok: false,
        reply: [diz('yangayi', {
          A1: ['我问工作！你说：我是学生。', '«Wǒ wèn gōngzuò! Nǐ shuō: wǒ shì xuésheng.» Perguntei do trabalho! Diga: eu sou estudante.'],
          A2: ['我知道你在西安！我问工作，你说：我是学生。', 'Eu sei que você está em Xi\'an! Perguntei do trabalho; diga: eu sou estudante.'],
          B1: ['哈哈，我知道你在西安！我问的是工作，你可以说：我是学生。', 'Haha, eu sei que você está em Xi\'an! Perguntei do trabalho; você pode dizer: eu sou estudante.'],
        })],
      },
      { // certa: diz o que faz e pede o caminho com 往前走; grava a flag que o Lǎo Zhōu lembra
        de: por('我是学生。去清真寺往前走吗？', '我是学生。请问，去清真寺往前走吗？', '我是学生，来西安学中文。请问，去清真寺往前走吗？'),
        pt: por('«Wǒ shì xuésheng. Qù qīngzhēnsì wǎng qián zǒu ma?» Sou estudante. Para ir à mesquita, é seguir em frente?', 'Sou estudante. Por favor, para ir à mesquita, é seguir em frente?', 'Sou estudante, vim a Xi\'an aprender chinês. Por favor, para ir à mesquita, é seguir em frente?'),
        ok: true, producoes: ['我是学生。', '去清真寺往前走吗？', '清真寺在旁边吗？', '清真寺在哪儿？'],
        set: ['yangayi:piying'], reward: { xp: 10, friend: 'Yáng Āyí', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('yangayi', {
            A1: ['对，往前走！清真寺在旁边。', '«Duì, wǎng qián zǒu! Qīngzhēnsì zài pángbiān.» Isso, siga em frente! A mesquita fica do lado.'],
            A2: ['对，往前走！清真寺就在我的店旁边。', 'Isso, siga em frente! A mesquita fica bem do lado da minha loja.'],
            B1: ['对，一直往前走！清真寺就在我的店旁边，省心楼在里面。', 'Isso, siga sempre em frente! A mesquita fica bem do lado da minha loja; o pavilhão Shengxinlou fica lá dentro.'],
          }),
          diz('yangayi', {
            A1: ['你喜欢什么？明天再来！', '«Nǐ xǐhuan shénme? Míngtiān zài lái!» Do que você gosta? Volte amanhã!'],
            A2: ['你喜欢什么皮影？明天再来看！', 'De que figura você gosta? Volte amanhã para ver!'],
            B1: ['你喜欢什么样的皮影？明天再来，我给你看我的老皮影！', 'De que tipo de figura você gosta? Volte amanhã que eu mostro as minhas figuras antigas!'],
          }),
        ],
      },
      { // curiosidade: gosto; ela mostra onde ficam as figuras
        de: '我喜欢皮影！', pt: por('«Wǒ xǐhuan píyǐng!» Eu gosto de teatro de sombras!', 'Eu gosto de teatro de sombras!', 'Eu gosto de teatro de sombras!'), ok: true, info: true,
        reply: [diz('yangayi', {
          A1: ['谢谢！皮影在店里，看看！', '«Xièxie! Píyǐng zài diàn lǐ, kànkan!» Obrigada! As figuras estão dentro da loja, olhe!'],
          A2: ['谢谢！店里的皮影都可以看。', 'Obrigada! Pode olhar todas as figuras dentro da loja.'],
          B1: ['谢谢你！店里的皮影都可以看，大的在对面。', 'Obrigada! Pode olhar todas as figuras da loja; as grandes ficam do outro lado, em frente.'],
        })],
      },
    ],
  }

  return { yangayi_piying }
}

export const PIYING: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
