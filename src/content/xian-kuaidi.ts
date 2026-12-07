// Missão "Kuaidi: a Sū Jìng e a encomenda" (莲湖路, rua nova ao norte da Torre do Tambor).
// Gancho: a Sū Jìng entrega encomendas (快递) no bairro de scooter. Está ao telefone procurando o Lǎo Bái, que não
// atende na barraca (deixa recado: 请他给我打电话), e tem nas mãos uma encomenda "de um brasileiro". Sabe pela
// Xiǎo Yún (`xiaoyun:oi`) que o herói é brasileiro e, pela Fāng Lì (`fangli:shouji`), que o celular dele voltou a
// funcionar. Para entregar, precisa saber onde ele mora: 我住在…附近. Erro plausível: 我是鼓楼附近 (是 no lugar de 住在).
// Grava `sujing:kuaidi` (a Fāng Lì lembra). Fato real: 北院门 se chama assim porque, na dinastia Qing, o palácio do
// governador da província de Shaanxi ficava aqui e era chamado de 北院 ("pátio do norte").
// Currículo: Lição 8 (dizer onde mora: 我住在…、附近) e Lição 6 (telefonar: 喂、…在吗、请等一下; deixar recado:
// 请他给我打电话) do 体验汉语·生活篇.
// Só dados (T-06). Flags `sujing:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const sujing_kuaidi: DialogNode = {
    curriculo: ['zh.can.descrever-onde-mora', 'zh.can.telefonar', 'zh.can.deixar-recado'],
    lines: [
      // ao telefone com a barraca do Lǎo Bái
      diz('sujing', {
        A1: ['喂？老白在吗？', '«Wéi? Lǎo Bái zài ma?» Alô? O Lǎo Bái está?'],
        A2: ['喂？老白在吗？我是送快递的。', 'Alô? O Lǎo Bái está? Sou da entrega.'],
        B1: ['喂？老白在吗？我是送快递的，这儿有他的快递。', 'Alô? O Lǎo Bái está? Sou da entrega, tenho uma encomenda dele aqui.'],
      }),
      diz('sujing', {
        A1: ['不在？好，请他给我打电话。', '«Bú zài? Hǎo, qǐng tā gěi wǒ dǎ diànhuà.» Não está? Tudo bem, peça para ele me ligar.'],
        A2: ['不在？那请他给我打电话，谢谢。', 'Não está? Então peça para ele me ligar, obrigada.'],
        B1: ['不在啊？那麻烦你请他给我打电话，我下午再送过去。', 'Não está? Então, por favor, peça para ele me ligar; eu levo à tarde.'],
      }),
      diz('sujing', {
        A1: ['你好！我是苏静，我送快递。', '«Nǐ hǎo! Wǒ shì Sū Jìng, wǒ sòng kuàidì.» Olá! Sou a Sū Jìng, eu entrego encomendas.'],
        A2: ['你好！我叫苏静，在这几条街送快递。', 'Olá! Me chamo Sū Jìng, entrego encomendas nestas ruas.'],
        B1: ['你好！我叫苏静，这几条街的快递都是我送的，每个人我都认识。', 'Olá! Me chamo Sū Jìng; as encomendas destas ruas sou eu que entrego, conheço todo mundo.'],
      }),
      // consequência: a Xiǎo Yún (xiaoyun_beiyuanmen) contou que chegou um brasileiro
      diz('sujing', {
        A1: ['小云说，你是巴西人！', '«Xiǎo Yún shuō, nǐ shì Bāxī rén!» A Xiǎo Yún disse que você é brasileiro(a)!'],
        A2: ['小云说来了一个巴西人，就是你吧？', 'A Xiǎo Yún disse que chegou um brasileiro: é você, né?'],
        B1: ['小云跟我说，北院门来了一个会说中文的巴西人，就是你吧？', 'A Xiǎo Yún me contou que chegou à Beiyuanmen um brasileiro que fala chinês: é você, né?'],
      }, 'xiaoyun:oi'),
      // consequência: a Fāng Lì (fangli_shouji) contou que consertou o celular do herói
      diz('sujing', {
        A1: ['方丽说，你的手机好了！', '«Fāng Lì shuō, nǐ de shǒujī hǎo le!» A Fāng Lì disse que o seu celular ficou bom!'],
        A2: ['方丽说你的手机好了，我能给你打电话了！', 'A Fāng Lì disse que consertou o seu celular: agora posso te ligar!'],
        B1: ['方丽说你的手机已经好了，以后有你的快递，我就直接给你打电话。', 'A Fāng Lì disse que o seu celular já está consertado; quando chegar encomenda sua, eu te ligo direto.'],
      }, 'fangli:shouji'),
      diz('sujing', {
        A1: ['这是巴西人的快递。你住在哪儿？', '«Zhè shì Bāxī rén de kuàidì. Nǐ zhù zài nǎr?» Esta encomenda é de um brasileiro. Onde você mora?'],
        A2: ['我这里有一个巴西人的快递。你住在哪儿？', 'Tenho aqui uma encomenda de um brasileiro. Onde você mora?'],
        B1: ['我这里正好有一个巴西人的快递，可是地址写得不清楚。你住在哪儿？', 'Por acaso tenho aqui uma encomenda de um brasileiro, mas o endereço está ilegível. Onde você mora?'],
      }),
    ],
    choices: [
      { // errada: 是 no lugar de 住在 ("eu sou perto da Torre"); ela corrige com a forma certa
        de: por('我是鼓楼附近。', '我是在鼓楼附近。', '我是鼓楼附近的，离北院门不远。'),
        pt: por('«Wǒ shì Gǔlóu fùjìn.» Eu sou perto da Torre do Tambor.', 'Eu sou em perto da Torre do Tambor.', 'Eu sou de perto da Torre, não longe da Beiyuanmen.'), ok: false,
        reply: [diz('sujing', {
          A1: ['是？你是说住吧？', '«Shì? Nǐ shì shuō zhù ba?» "Sou"? Você quer dizer "moro", né?'],
          A2: ['是在？你是想说住在吧？', '"Sou em"? Você quer dizer "moro em", né?'],
          B1: ['“我是鼓楼附近的”？你是想说你住在那儿吧？', '"Sou de perto da Torre"? Você quer dizer que mora lá, né?'],
        }), diz('sujing', {
          A1: ['你说：我住在鼓楼附近。', '«Nǐ shuō: wǒ zhù zài Gǔlóu fùjìn.» Diga: eu moro perto da Torre do Tambor.'],
          A2: ['你说：我住在鼓楼附近。', 'Diga: eu moro perto da Torre do Tambor.'],
          B1: ['说家在哪儿，我们说：我住在鼓楼附近。', 'Para dizer onde é a casa, a gente diz: eu moro perto da Torre do Tambor.'],
        })],
      },
      { // certa: diz onde mora; ela acha a encomenda e grava a flag
        de: por('我住在鼓楼附近。', '我住在鼓楼附近，北院门那儿。', '我住在鼓楼附近，离北院门不远。'),
        pt: por('«Wǒ zhù zài Gǔlóu fùjìn.» Eu moro perto da Torre do Tambor.', 'Moro perto da Torre do Tambor, lá na Beiyuanmen.', 'Moro perto da Torre do Tambor, não longe da Beiyuanmen.'),
        ok: true,
        producoes: por(
          ['我住在鼓楼附近。', '我住鼓楼附近。', '我住在鼓楼旁边。', '我住在北院门附近。'],
          ['我住在鼓楼附近。', '我住在北院门附近。', '我就住在鼓楼旁边。'],
          ['我住在鼓楼附近。', '我就住在鼓楼旁边，北院门那儿。', '我住在北院门附近。'],
        ),
        set: ['sujing:kuaidi'], reward: { xp: 10, friend: 'Sū Jìng', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('sujing', {
            A1: ['对！请等一下，我找找。', '«Duì! Qǐng děng yíxià, wǒ zhǎozhao.» Isso! Espere um pouco, vou procurar.'],
            A2: ['对，就是你！请等一下，我找找。', 'Isso, é você! Espere um pouco, vou procurar.'],
            B1: ['对，就是你！请等一下，我在车上找找。', 'Isso, é você! Espere um pouco, vou procurar na scooter.'],
          }),
          diz('sujing', {
            A1: ['找到了！这是你的快递！', '«Zhǎo dào le! Zhè shì nǐ de kuàidì!» Achei! Esta é a sua encomenda!'],
            A2: ['找到了！这是你的快递，从巴西来的！', 'Achei! Esta é a sua encomenda, veio do Brasil!'],
            B1: ['找到了！这是你的快递，从巴西寄过来的，路上走了一个月呢。', 'Achei! Esta é a sua encomenda, mandada do Brasil; levou um mês no caminho.'],
          }),
        ],
      },
      { // curiosidade: por que a rua se chama 北院门 (reencontro com 住在 na boca dela)
        de: '这里为什么叫北院门？', pt: por('«Zhèlǐ wèi shénme jiào Běiyuànmén?» Por que aqui se chama Beiyuanmen?', 'Por que aqui se chama Beiyuanmen?', 'Por que aqui se chama Beiyuanmen?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['以前大官住在这里，叫北院。', '«Yǐqián dà guān zhù zài zhèlǐ, jiào Běiyuàn.» Antigamente um grande oficial morava aqui; chamavam de Běiyuàn.'],
          A2: ['以前，陕西的大官住在这里，叫北院。', 'Antigamente (na dinastia Qing), o governador de Shaanxi morava aqui; chamavam de Běiyuàn.'],
          B1: ['以前陕西最大的官住在这里，人们叫它北院。这条街在北院门口，所以叫北院门。', 'Antigamente (na dinastia Qing), a maior autoridade de Shaanxi morava aqui, e o povo chamava o lugar de Běiyuàn. A rua fica na porta dele, por isso Beiyuanmen.'],
        })],
      },
    ],
  }

  return { sujing_kuaidi }
}

export const KUAIDI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
