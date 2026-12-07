// Missão "Roujiamo: a barraca do Lǎo Bái" (trecho norte da Beiyuanmen, lado oeste, junto à boca da viela 化觉巷).
// Gancho: o Lǎo Mǎ citou o 肉夹馍 "da outra loja" (laoma_paomo); o Lǎo Bái é o rival e amigo dele de trinta anos e
// lembra se o herói já comeu o paomo (`laoma:paomo` / `!laoma:paomo`). Grava `laobai:roujiamo` (sem pimenta, para
// levar), que a Yáng Āyí lembra na viela (xian-piying.ts).
// Fato real: 肉夹馍 (pão assado recheado de carne picada) e 凉皮 (macarrão frio) são a dupla de rua de Xi'an; no
// bairro muçulmano o recheio é de boi ou carneiro, e se paga escaneando o QR code (扫码).
// Só dados (T-06). Flags `laobai:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// Currículo: Lição 5 (perguntar preço, 多少) e Lição 8 (restrição alimentar, para levar) do 体验汉语·生活篇.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const laobai_roujiamo: DialogNode = {
    curriculo: ['zh.can.comer-comida-de-xian', 'zh.can.perguntar-preco', 'zh.gram.duoshao'],
    lines: [
      diz('laobai', {
        A1: ['你好！肉夹馍，凉皮！', '«Nǐ hǎo! Ròujiāmó, liángpí!» Olá! Ròujiāmó, liángpí!'],
        A2: ['你好！来看看，肉夹馍，凉皮，都很好吃！', 'Olá! Venha ver: ròujiāmó, liángpí, tudo muito gostoso!'],
        B1: ['你好！来看看，我老白的肉夹馍和凉皮，北院门最有名！', 'Olá! Venha ver: o ròujiāmó e o liángpí do Lǎo Bái são os mais famosos da Beiyuanmen!'],
      }),
      // consequência: lembra se o herói já comeu na loja do rival e amigo (laoma_pago)
      diz('laobai', {
        A1: ['老马的泡馍好吃吗？', '«Lǎo Mǎ de pàomó hǎochī ma?» O paomo do Lǎo Mǎ estava gostoso?'],
        A2: ['你吃了老马的泡馍？他是我的老朋友！', 'Você comeu o paomo do Lǎo Mǎ? Ele é meu velho amigo!'],
        B1: ['你吃过老马的泡馍了？哈哈，我们是很多年的老朋友！', 'Já comeu o paomo do Lǎo Mǎ? Haha, somos amigos há muitos anos!'],
      }, 'laoma:paomo'),
      diz('laobai', {
        A1: ['还没吃泡馍？老马在后面！', '«Hái méi chī pàomó? Lǎo Mǎ zài hòumian!» Ainda não comeu paomo? O Lǎo Mǎ fica lá atrás!'],
        A2: ['你还没吃泡馍？老马的店在后面，不远。', 'Ainda não comeu paomo? A loja do Lǎo Mǎ fica lá atrás, não é longe.'],
        B1: ['你还没吃老马的泡馍？他的店就在后面，吃完再来我这儿！', 'Ainda não comeu o paomo do Lǎo Mǎ? A loja dele fica logo atrás; depois de comer, volte aqui!'],
      }, '!laoma:paomo'),
      // consequência: o herói voltou da Torre do Tambor, onde o Lǎo Zhōu pediu a hora (laozhou_gulou)
      diz('laobai', {
        A1: ['老周问你几点了吧？', '«Lǎo Zhōu wèn nǐ jǐ diǎn le ba?» O Lǎo Zhōu perguntou as horas para você, né?'],
        A2: ['老周又问你几点了吧？他没有手机！', 'O Lǎo Zhōu perguntou as horas de novo, né? Ele não tem celular!'],
        B1: ['老周是不是又问你几点了？他一直不用手机，天天问别人！', 'O Lǎo Zhōu perguntou as horas de novo, né? Ele nunca usou celular, pergunta para os outros todo dia!'],
      }, 'laozhou:gulou'),
    ],
    choices: [
      { // errada: pergunta a hora no lugar do preço; ele reformula com 多少钱
        de: '肉夹馍几点？', pt: por('«Ròujiāmó jǐ diǎn?» Ròujiāmó, que horas?', 'Ròujiāmó, que horas?', 'Ròujiāmó, que horas?'), ok: false,
        reply: [diz('laobai', {
          A1: ['几点？哈哈，你问：多少钱？', '«Jǐ diǎn? Hāha, nǐ wèn: duōshao qián?» Que horas? Haha, pergunte: quanto custa?'],
          A2: ['几点？哈哈，你是问钱吧？你说：多少钱？', 'Que horas? Haha, você quer saber de dinheiro, né? Diga: quanto custa?'],
          B1: ['几点？哈哈，我天天都在！你想问钱的话，就说：多少钱？', 'Que horas? Haha, eu estou aqui todo dia! Para saber o preço, diga: quanto custa?'],
        })],
      },
      { // certa: pergunta o preço com 多少钱; segue para o pedido
        de: por('肉夹馍多少钱？', '老板，一个肉夹馍多少钱？', '老板你好！一个肉夹馍多少钱？'),
        pt: por('«Ròujiāmó duōshao qián?» Quanto custa o ròujiāmó?', 'Patrão, quanto custa um ròujiāmó?', 'Olá, patrão! Quanto custa um ròujiāmó?'),
        ok: true, producoes: ['多少钱？', '肉夹馍多少钱？', '这个多少钱？'],
        next: 'laobai_dabao',
      },
      { // curiosidade: o que é 凉皮
        de: '凉皮是什么？', pt: por('«Liángpí shì shénme?» O que é liángpí?', 'O que é liángpí?', 'O que é liángpí?'), ok: true, info: true,
        reply: [diz('laobai', {
          A1: ['凉皮是凉的面！很好吃。', '«Liángpí shì liáng de miàn! Hěn hǎochī.» Liángpí é um macarrão frio! Muito gostoso.'],
          A2: ['凉皮是凉的面，夏天吃最好！', 'Liángpí é um macarrão frio; o melhor é comer no verão!'],
          B1: ['凉皮是凉的面，西安人夏天天天吃！', 'Liángpí é um macarrão frio; em Xi\'an se come todo dia no verão!'],
        })],
      },
    ],
  }

  const laobai_dabao: DialogNode = {
    curriculo: ['zh.can.dizer-restricao-alimentar', 'zh.can.pedir-a-conta', 'zh.can.pagar-com-celular'],
    lines: [
      diz('laobai', {
        A1: ['肉夹馍和凉皮，二十块！', '«Ròujiāmó hé liángpí, èrshí kuài!» Ròujiāmó e liángpí: 20 yuan!'],
        A2: ['一个肉夹馍，一个凉皮，二十块！', 'Um ròujiāmó e um liángpí: 20 yuan!'],
        B1: ['一个肉夹馍加一个凉皮，一共二十块，很便宜！', 'Um ròujiāmó mais um liángpí: 20 yuan no total, bem barato!'],
      }),
      diz('laobai', {
        A1: ['要辣的吗？', '«Yào là de ma?» Quer apimentado?'],
        A2: ['西安人都吃辣的！你要辣的吗？', 'Em Xi\'an todo mundo come apimentado! Você quer apimentado?'],
        B1: ['西安人都喜欢吃辣的，我的辣的最好吃！你要辣的吗？', 'Em Xi\'an todo mundo gosta de apimentado, e o meu é o melhor! Você quer apimentado?'],
      }),
    ],
    choices: [
      { // errada: devolve a pergunta (erro de quem começa); ele reformula com 不要辣的
        de: '要辣的吗？', pt: por('«Yào là de ma?» Quer apimentado?', 'Quer apimentado?', 'Quer apimentado?'), ok: false,
        reply: [diz('laobai', {
          A1: ['哈哈，我问你！你说：不要辣的。', '«Hāha, wǒ wèn nǐ! Nǐ shuō: bú yào là de.» Haha, eu perguntei a você! Diga: sem pimenta.'],
          A2: ['哈哈，是我问你！不吃辣就说：不要辣的。', 'Haha, sou eu que pergunto! Se não come pimenta, diga: sem pimenta.'],
          B1: ['哈哈，是我问你呀！不能吃辣的话，你就说：不要辣的。', 'Haha, sou eu que pergunto! Se não aguenta pimenta, diga: sem pimenta.'],
        })],
      },
      { // certa: sem pimenta, para levar, paga pelo QR; grava a flag que a Yáng Āyí lembra
        de: por('不要辣的，打包，谢谢！', '不要辣的，谢谢。打包，可以扫码吗？', '不要辣的，谢谢！我要打包，可以扫码吗？'),
        pt: por('«Bú yào là de, dǎbāo, xièxie!» Sem pimenta, para levar, obrigado(a)!', 'Sem pimenta, obrigado(a). Para levar; posso pagar pelo QR code?', 'Sem pimenta, obrigado(a)! Quero para levar; posso pagar pelo QR code?'),
        ok: true, producoes: ['不要辣的。', '打包，谢谢！', '可以扫码吗？'],
        cost: 300, set: ['laobai:roujiamo'], reward: { xp: 10, friend: 'Lǎo Bái', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [diz('laobai', {
          A1: ['不客气！你扫码吧。', '«Bú kèqi! Nǐ sǎo mǎ ba.» De nada! Pode escanear o QR.'],
          A2: ['可以扫码，不客气！', 'Pode pagar pelo QR, de nada!'],
          B1: ['当然可以扫码，不客气！', 'Claro que pode pagar pelo QR, de nada!'],
        }),
        diz('laobai', {
          A1: ['化觉巷在旁边，去清真寺看看！', '«Huàjuéxiàng zài pángbiān, qù qīngzhēnsì kànkan!» A viela Huajuexiang fica do lado: vá ver a mesquita!'],
          A2: ['化觉巷就在旁边，我姐姐在清真寺旁边做皮影。', 'A viela Huajuexiang fica do lado; minha irmã mais velha faz teatro de sombras ao lado da mesquita.'],
          B1: ['化觉巷就在旁边，我姐姐在清真寺旁边做皮影，你去看看！', 'A viela Huajuexiang fica do lado; minha irmã mais velha faz teatro de sombras ao lado da mesquita, vá ver!'],
        })],
      },
      { // curiosidade: restrição alimentar mais forte; ele oferece o que não tem carne
        de: '我不吃肉。', pt: por('«Wǒ bù chī ròu.» Eu não como carne.', 'Eu não como carne.', 'Eu não como carne.'), ok: true, info: true,
        reply: [diz('laobai', {
          A1: ['不吃肉？那你吃凉皮吧！', '«Bù chī ròu? Nà nǐ chī liángpí ba!» Não come carne? Então come o liángpí!'],
          A2: ['不吃肉？没问题，凉皮里没有肉！', 'Não come carne? Sem problema: o liángpí não tem carne!'],
          B1: ['不吃肉也没问题，凉皮里没有肉，你吃凉皮吧！', 'Não comer carne não é problema: o liángpí não leva carne, coma o liángpí!'],
        })],
      },
    ],
  }

  return { laobai_roujiamo, laobai_dabao }
}

export const ROUJIAMO: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
