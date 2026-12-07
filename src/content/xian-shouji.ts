// Missão "Shouji: a Fāng Lì conserta o celular" (北广济街, rua a oeste do 大学习巷).
// Gancho: o celular do herói quebrou e não escaneia mais (sem 扫码 não se paga nada em Xi'an). A Fāng Lì tem uma
// banca de conserto de celular no 北广济街; sabe pelo Lǎo Mǎ (`laoma:pediu`) que o herói comeu o 泡馍 dele e, pela
// Sū Jìng (`sujing:kuaidi`), onde ele mora. Erro plausível: trocar 好了 (ficou bom) por 坏了 (quebrou).
// Grava `fangli:shouji` (a Sū Jìng lembra). Fato real: o código de área de Xi'an é 029; para ligar de fora para um
// telefone fixo da cidade, disca-se 029 antes do número.
// Currículo: Lição 10 (pedir conserto: …坏了、能修吗), Lição 12 (pedir serviço: 请帮我…、麻烦你…; 帮 + pessoa + verbo)
// e Lição 6 (请等一下) do 体验汉语·生活篇.
// Só dados (T-06). Flags `fangli:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const fangli_shouji: DialogNode = {
    curriculo: ['zh.can.pedir-conserto', 'zh.can.pedir-servico', 'zh.gram.bang', 'zh.can.telefonar'],
    lines: [
      diz('fangli', {
        A1: ['你好！我是方丽，我会修手机。', '«Nǐ hǎo! Wǒ shì Fāng Lì, wǒ huì xiū shǒujī.» Olá! Sou a Fāng Lì, eu sei consertar celular.'],
        A2: ['你好！我叫方丽，在北广济街修手机。', 'Olá! Me chamo Fāng Lì, conserto celular aqui no Běiguǎngjì Jiē.'],
        B1: ['你好！我叫方丽，在北广济街修手机已经十年了，什么手机都会修。', 'Olá! Me chamo Fāng Lì, conserto celular no Běiguǎngjì Jiē há dez anos; sei consertar qualquer celular.'],
      }),
      // consequência: o Lǎo Mǎ (laoma_paomo) contou que o herói pediu o 泡馍 dele
      diz('fangli', {
        A1: ['老马说，你吃了他的泡馍！', '«Lǎo Mǎ shuō, nǐ chī le tā de pàomó!» O Lǎo Mǎ disse que você comeu o paomo dele!'],
        A2: ['老马说你吃了他的羊肉泡馍，好吃吧？', 'O Lǎo Mǎ disse que você comeu o paomo de carneiro dele. Gostoso, né?'],
        B1: ['老马跟我说，你在他店里吃了很多羊肉泡馍，我们这条街的人都知道了！', 'O Lǎo Mǎ me contou que você comeu muito paomo de carneiro na loja dele; a rua inteira já sabe!'],
      }, 'laoma:pediu'),
      // consequência: a Sū Jìng (sujing_kuaidi) contou onde o herói mora
      diz('fangli', {
        A1: ['苏静说，她给你送了快递！', '«Sū Jìng shuō, tā gěi nǐ sòng le kuàidì!» A Sū Jìng disse que levou uma encomenda para você!'],
        A2: ['苏静说她给你送了快递，你住在鼓楼附近吧？', 'A Sū Jìng disse que entregou uma encomenda para você. Você mora perto da Torre, né?'],
        B1: ['苏静刚才说，她把快递送到你那儿了。你住在鼓楼附近，离我这儿不远嘛！', 'A Sū Jìng acabou de dizer que levou a encomenda até você. Você mora perto da Torre, pertinho daqui!'],
      }, 'sujing:kuaidi'),
      diz('fangli', {
        A1: ['你的手机怎么了？', '«Nǐ de shǒujī zěnme le?» O que houve com o seu celular?'],
        A2: ['你的手机怎么了？', 'O que houve com o seu celular?'],
        B1: ['你的手机怎么了？哪儿坏了？', 'O que houve com o seu celular? O que quebrou?'],
      }),
    ],
    choices: [
      { // errada: 好了 (ficou bom) no lugar de 坏了 (quebrou); ela corrige com a forma certa
        de: por('我的手机好了。', '我的手机好了，能修吗？', '我的手机好了，不能扫码了，能修吗？'),
        pt: por('«Wǒ de shǒujī hǎo le.» Meu celular ficou bom.', 'Meu celular ficou bom, dá para consertar?', 'Meu celular ficou bom, não escaneia mais; dá para consertar?'), ok: false,
        reply: [diz('fangli', {
          A1: ['好了？你是说坏了吧？', '«Hǎo le? Nǐ shì shuō huài le ba?» Ficou bom? Você quer dizer que quebrou, né?'],
          A2: ['好了还修什么？你是说坏了吧？', 'Se ficou bom, consertar o quê? Você quer dizer que quebrou, né?'],
          B1: ['好了还要修？哈哈，好了是没问题，坏了才是有问题。', 'Ficou bom e quer consertar? Haha, 好了 é que está tudo certo; 坏了 é que tem problema.'],
        }), diz('fangli', {
          A1: ['你说：我的手机坏了，能修吗？', '«Nǐ shuō: wǒ de shǒujī huài le, néng xiū ma?» Diga: meu celular quebrou, dá para consertar?'],
          A2: ['你说：我的手机坏了，能修吗？', 'Diga: meu celular quebrou, dá para consertar?'],
          B1: ['手机有问题，我们说：我的手机坏了，能修吗？', 'Quando o celular tem problema, a gente diz: meu celular quebrou, dá para consertar?'],
        })],
      },
      { // certa: diz o que quebrou e pede o conserto; ela conserta e grava a flag
        de: por('我的手机坏了，能修吗？', '我的手机坏了，不能扫码了，能修吗？', '麻烦你帮我看看，我的手机坏了，不能扫码了，能修吗？'),
        pt: por('«Wǒ de shǒujī huài le, néng xiū ma?» Meu celular quebrou, dá para consertar?', 'Meu celular quebrou, não escaneia mais. Dá para consertar?', 'Você poderia dar uma olhada? Meu celular quebrou, não escaneia mais. Dá para consertar?'),
        ok: true,
        producoes: por(
          ['我的手机坏了，能修吗？', '手机坏了，能修吗？', '请帮我修一下手机。', '我手机坏了，你能修吗？'],
          ['我的手机坏了，能修吗？', '请帮我修一下手机，不能扫码了。', '我手机坏了，你能修吗？'],
          ['我的手机坏了，能修吗？', '麻烦你帮我修一下手机。', '请帮我看看手机，它坏了，能修吗？'],
        ),
        set: ['fangli:shouji'], reward: { xp: 10, friend: 'Fāng Lì', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('fangli', {
            A1: ['能修！请等一下。', '«Néng xiū! Qǐng děng yíxià.» Dá, sim! Espere um pouco, por favor.'],
            A2: ['能修，小问题。请等一下，一会儿就好。', 'Dá, é coisa pequena. Espere um pouco, já fica pronto.'],
            B1: ['能修，是小问题。请等一下，很快就好，你先坐一会儿。', 'Dá, é coisa pequena. Espere um pouco, logo fica pronto; sente-se um pouquinho.'],
          }),
          diz('fangli', {
            A1: ['好了！你的手机好了。', '«Hǎo le! Nǐ de shǒujī hǎo le.» Pronto! Seu celular ficou bom.'],
            A2: ['好了！你扫码试试，没问题了吧？', 'Pronto! Experimente escanear: sem problema agora, né?'],
            B1: ['好了！你扫码试试。以后手机再坏了，就来北广济街找我。', 'Pronto! Experimente escanear. Se o celular quebrar de novo, venha me procurar no Běiguǎngjì Jiē.'],
          }),
        ],
      },
      { // curiosidade: o código de área de Xi'an (telefone, reencontro com 是多少)
        de: '西安的区号是多少？', pt: por('«Xī\'ān de qūhào shì duōshao?» Qual é o código de área de Xi\'an?', 'Qual é o código de área de Xi\'an?', 'Qual é o código de área de Xi\'an?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['是零二九！', '«Shì líng èr jiǔ!» É zero-dois-nove!'],
          A2: ['是零二九。从外地给西安打电话，要先打零二九。', 'É 029. Para ligar de outra cidade para Xi\'an, primeiro se disca 029.'],
          B1: ['是零二九。从外地给西安的电话打过来，前面要先加零二九，西安人都记得很清楚。', 'É 029. Para ligar de outra cidade para um telefone de Xi\'an, põe-se 029 na frente; todo xi\'anês sabe de cor.'],
        })],
      },
    ],
  }

  return { fangli_shouji }
}

export const SHOUJI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
