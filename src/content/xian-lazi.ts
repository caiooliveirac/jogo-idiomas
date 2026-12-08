// Missão "A pimenta de Xi'an" (fio `lazi` do caderno; issue #631). Gancho: ao sair da barraca do Lǎo Bái
// (`laobai:roujiamo`), o herói encontra a Sū Jìng (sujing_kuaidi) com uma encomenda de 辣子 (óleo de pimenta)
// e 牛肉 (carne de boi) — o herói pergunta o preço e pechincha (`太贵了`, `便宜一点儿吧`, Lição 3); na farmácia
// do 大皮院, a Hé Jiě (hejie_yaodian) ri do exagero, mostra 感冒药 e 体温计 e ouve a restrição alimentar do
// herói (`不要辣的`, `我不吃肉`, Lição 4); a Fāng Lì (fangli_shouji) acerta o 二维码 e o herói pede 买单 / 打包.
// Fato real: um dos 陕西八大怪 (oito costumes típicos de Shaanxi) é "油泼辣子一道菜" — em Xi'an, o óleo de
// pimenta (辣子) é tratado como prato à parte, e no bairro muçulmano a carne tradicional é 牛肉 (boi) ou carneiro.
// Paralela aos fios `jiaren`, `meitian`, `zhonglou`, `bangmang` e `ditu`. A Hé Jiě entra como etapa 2
// (preservando a conversa livre dela quando o fio não está aberto).
// Só dados (T-06). Flags `lazi:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: pinyin exato entre «» na glosa (sandhi de 不/一, tons neutros); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Sū Jìng (莲湖路): encomenda de 辣子 e 牛肉; perguntar o preço (多少钱) e pechinchar (太贵了，便宜一点儿吧).
  const sujing_lazi: DialogNode = {
    curriculo: ['zh.can.pechinchar', 'zh.can.perguntar-preco', 'zh.lex.辣子', 'zh.lex.牛肉'],
    lines: [
      diz('sujing', {
        A1: ['你好！我是苏静。', '«Nǐ hǎo! Wǒ shì Sū Jìng.» Olá! Sou a Sū Jìng.'],
        A2: ['你好！我是苏静，刚从老白的店回来。', 'Olá! Sou a Sū Jìng; acabei de voltar da barraca do Lǎo Bái.'],
        B1: ['你好！我是苏静，刚从老白的店回来，手里有个大快递。', 'Olá! Sou a Sū Jìng; acabei de voltar da barraca do Lǎo Bái com uma encomenda grande.'],
      }),
      diz('sujing', {
        A1: ['这是辣子和牛肉。', '«Zhè shì làzi hé niúròu.» Isto é pimenta e carne de boi.'],
        A2: ['这是西安的辣子和牛肉，给朋友买的。', 'Isto é pimenta de Xi\'an e carne de boi, para comprar para os amigos.'],
        B1: ['这是给朋友买的辣子和牛肉。在西安，辣子就像菜一样！', 'Isto é a pimenta e a carne de boi para comprar para os amigos. Em Xi\'an, o óleo de pimenta é como um prato à parte!'],
      }),
      diz('sujing', {
        A1: ['西安人很喜欢辣子！', '«Xī\'ān rén hěn xǐhuan làzi!» O pessoal de Xi\'an gosta muito de pimenta!'],
        A2: ['西安人都喜欢吃辣子，也喜欢牛肉。', 'O pessoal de Xi\'an todo gosta de pimenta, e de carne de boi também.'],
        B1: ['西安人吃面、吃肉夹馍都要辣子，也爱吃牛肉。', 'Em Xi\'an, todo mundo põe pimenta no macarrão e no ròujiāmó, e também adora carne de boi.'],
      }),
      diz('sujing', {
        A1: ['这个二十块！', '«Zhège èrshí kuài!» Isto custa vinte yuan!'],
        A2: ['辣子和牛肉一共二十块，你觉得贵吗？', 'A pimenta e a carne dão vinte yuan no total; você acha caro?'],
        B1: ['这些辣子和牛肉一共二十块。你觉得太贵了吗？', 'Esta pimenta e carne de boi dão vinte yuan no total. Você achou caro demais?'],
      }),
      // eco do fio `ditu` (flag de fio, nunca as antigas)
      diz('sujing', {
        A1: ['阿强有地图？真好！', '«Ā Qiáng yǒu dìtú? Zhēn hǎo!» O Ā Qiáng tem um mapa? Que bom!'],
        A2: ['阿强画了西安的地图？我送快递也用地图！', 'O Ā Qiáng desenhou um mapa de Xi\'an? Eu também uso mapa entregando encomendas!'],
        B1: ['阿强画了西安的地图？我每天送快递，也喜欢看地图！', 'O Ā Qiáng desenhou um mapa de Xi\'an? Eu entrego encomendas todo dia e também gosto de ver mapa!'],
      }, 'ditu:aqiang'),
      // eco do fio `bangmang` (flag de fio)
      diz('sujing', {
        A1: ['何姐有新手机了！', '«Hé Jiě yǒu xīn shǒujī le!» A Hé Jiě já tem celular novo!'],
        A2: ['何姐的新手机我送去了，她很高兴！', 'Eu entreguei o celular novo da Hé Jiě; ela ficou muito contente!'],
        B1: ['何姐的新手机我送去大皮院了，现在她也能扫码了！', 'Eu entreguei o celular novo da Hé Jiě no Dapiyuan; agora ela também já pode aceitar QR!'],
      }, 'bangmang:sujing'),
    ],
    choices: [
      { // errada: aceita pagar vinte yuan sem pechinchar (palavras bem distintas da certa)
        de: por('不贵！我给你二十块。', '不贵，辣子和牛肉给你二十块。', '二十块不贵，我马上给你二十块。'),
        pt: por('«Bú guì! Wǒ gěi nǐ èrshí kuài.» Não está caro! Eu te dou vinte yuan.', 'Não está caro; te dou vinte yuan pela pimenta e pela carne.', 'Vinte yuan não está caro; já te pago vinte yuan agora.'), ok: false,
        reply: [
          diz('sujing', {
            A1: ['二十块？哈哈，太多了！', '«Èrshí kuài? Hāhā, tài duō le!» Vinte yuan? Haha, é demais!'],
            A2: ['二十块？哈哈，太贵了，买东西要便宜一点儿！', 'Vinte yuan? Haha, está caro demais; ao comprar, peça mais barato!'],
            B1: ['二十块？哈哈，太多了！在街上买东西可以便宜一点儿。', 'Vinte yuan? Haha, é demais! Na rua dá para pedir mais barato.'],
          }),
          diz('sujing', {
            A1: ['你说：太贵了，便宜一点儿吧！', '«Nǐ shuō: tài guì le, piányi yìdiǎnr ba!» Diga: está caro demais, faz um pouco mais barato!'],
            A2: ['你说：辣子和牛肉太贵了，便宜一点儿吧！', 'Diga: a pimenta e a carne estão caras demais, faz um pouco mais barato!'],
            B1: ['你说：这辣子和牛肉太贵了，便宜一点儿吧！', 'Diga: esta pimenta e carne de boi estão caras demais, faz um pouco mais barato!'],
          }),
        ],
      },
      { // curiosidade 1: perguntar o preço com 辣子 e 牛肉
        de: por('辣子和牛肉多少钱？', '这个多少钱？辣子和牛肉多少钱？', '请问，这些辣子和牛肉一共多少钱？'),
        pt: por('«Làzi hé niúròu duōshao qián?» Quanto custam a pimenta e a carne de boi?', 'Quanto custa isto? Quanto custam a pimenta e a carne de boi?', 'Por favor, quanto custam esta pimenta e carne de boi no total?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['二十块！很多辣子和牛肉！', '«Èrshí kuài! Hěn duō làzi hé niúròu!» Vinte yuan! Muita pimenta e carne de boi!'],
          A2: ['一共二十块，辣子和牛肉都很多！', 'Vinte yuan no total; tem bastante pimenta e carne de boi!'],
          B1: ['一共二十块，辣子和牛肉都很新鲜，可是老白说太贵了。', 'Vinte yuan no total; a pimenta e a carne são bem frescas, mas o Lǎo Bái disse que está caro demais.'],
        })],
      },
      { // curiosidade 2: costume local do óleo de pimenta de Xi'an
        de: por('西安人喜欢辣子吗？', '西安人每天都吃辣子吗？', '西安人吃牛肉和面都加辣子吗？'),
        pt: por('«Xī\'ān rén xǐhuan làzi ma?» O pessoal de Xi\'an gosta de pimenta?', 'O pessoal de Xi\'an come pimenta todo dia?', 'O pessoal de Xi\'an põe pimenta na carne de boi e no macarrão?'), ok: true, info: true,
        reply: [diz('sujing', {
          A1: ['对！西安人很喜欢辣子！', '«Duì! Xī\'ān rén hěn xǐhuan làzi!» Sim! O pessoal de Xi\'an gosta muito de pimenta!'],
          A2: ['对！西安人吃面都喜欢辣子！', 'Sim! O pessoal de Xi\'an adora pimenta no macarrão!'],
          B1: ['对！西安人很喜欢辣子，吃牛肉、吃面都少不了它！', 'Sim! O pessoal de Xi\'an adora pimenta; na carne de boi e no macarrão não pode faltar!'],
        })],
      },
      { // certa: pechinchar (太贵了，便宜一点儿吧); grava a flag e manda à Hé Jiě no 大皮院
        de: por('太贵了，便宜一点儿吧！', '辣子和牛肉太贵了，便宜一点儿吧！', '这辣子和牛肉太贵了，便宜一点儿吧！'),
        pt: por('«Tài guì le, piányi yìdiǎnr ba!» Está caro demais, faz um pouco mais barato!', 'A pimenta e a carne estão caras demais, faz um pouco mais barato!', 'Esta pimenta e carne de boi estão caras demais, faz um pouco mais barato!'), ok: true,
        producoes: por(
          ['太贵了，能不能便宜一点儿？', '太贵了！可以便宜一点儿吗？', '这个太贵了，便宜一点儿！'],
          ['辣子和牛肉太贵了，请便宜一点儿！', '二十块太贵了，可以便宜一点儿吗？', '太贵了，请给我便宜一点儿！'],
          ['这辣子和牛肉太贵了，能少一点儿吗？', '二十块太贵了，可以便宜一点儿吗？', '太贵了，给我便宜一点儿吧！'],
        ),
        set: ['lazi:sujing'], reward: { xp: 10, friend: 'Sū Jìng', stat: { cultura: 1 } }, rewardOnce: 'lazi:sujing:xp', effect: 'fechar',
        reply: [
          diz('sujing', {
            A1: ['好！十块！便宜一点儿！', '«Hǎo! Shí kuài! Piányi yìdiǎnr!» Boa! Dez yuan! Um pouco mais barato!'],
            A2: ['好！给你便宜一点儿，一共十块！', 'Boa! Faço um pouco mais barato: dez yuan no total!'],
            B1: ['好！给你便宜一点儿，十块！你去大皮院药店看看何姐，她总说少吃辣子！', 'Boa! Faço mais barato: dez yuan! Passe na farmácia da Hé Jiě no Dapiyuan; ela sempre diz para comer menos pimenta!'],
          }),
          diz('sujing', {
            A1: ['你去药店找何姐！', '«Nǐ qù yàodiàn zhǎo Hé Jiě!» Vá procurar a Hé Jiě na farmácia!'],
            A2: ['你去大皮院药店找何姐！', 'Vá procurar a Hé Jiě na farmácia do Dapiyuan!'],
            B1: ['她在大皮院药店等你。', 'Ela está esperando você na farmácia do Dapiyuan.'],
          }),
        ],
      },
    ],
  }

  // 2. Hé Jiě (大皮院): ri do exagero com 辣子/牛肉, mostra 感冒药 e 体温计; o herói diz a restrição alimentar (不要辣的 / 我不吃肉).
  const hejie_lazi: DialogNode = {
    curriculo: ['zh.can.dizer-restricao-alimentar', 'zh.lex.感冒药', 'zh.lex.体温计', 'zh.lex.辣子', 'zh.lex.牛肉'],
    lines: [
      diz('hejie', {
        A1: ['你好！你买了辣子？', '«Nǐ hǎo! Nǐ mǎi le làzi?» Olá! Você comprou pimenta?'],
        A2: ['你好！苏静说你买了辣子和牛肉！', 'Olá! A Sū Jìng contou que você comprou pimenta e carne de boi!'],
        B1: ['你好！听说你在苏静那儿买了好多辣子和牛肉？', 'Olá! Ouvi dizer que você comprou um monte de pimenta e carne de boi com a Sū Jìng?'],
      }),
      diz('hejie', {
        A1: ['哈哈！少吃肉，少吃辣子！', '«Hāhā! Shǎo chī ròu, shǎo chī làzi!» Haha! Coma menos carne e menos pimenta!'],
        A2: ['哈哈，吃太多牛肉和辣子会不舒服！', 'Haha, comer carne de boi e pimenta demais faz mal!'],
        B1: ['哈哈，西安人爱吃辣子和牛肉，可是吃太多会不舒服。多喝热水！', 'Haha, o pessoal de Xi\'an adora pimenta e carne de boi, mas exagerar faz mal. Beba muita água quente!'],
      }),
      diz('hejie', {
        A1: ['药店有感冒药。', '«Yàodiàn yǒu gǎnmàoyào.» A farmácia tem remédio para resfriado.'],
        A2: ['药店有感冒药，也有体温计。', 'A farmácia tem remédio para resfriado e termômetro também.'],
        B1: ['冬天风大，我的药店准备了很多感冒药，也有体温计。', 'No inverno venta muito; minha farmácia preparou bastante remédio para resfriado e termômetro também.'],
      }),
      diz('hejie', {
        A1: ['药店也有体温计！', '«Yàodiàn yě yǒu tǐwēnjì!» A farmácia também tem termômetro!'],
        A2: ['不舒服就来药店，感冒药和体温计都在这里。', 'Se não se sentir bem, venha à farmácia: o remédio para resfriado e o termômetro ficam aqui.'],
        B1: ['要是头疼或者不舒服，来找我拿感冒药，也可以用体温计看一看。', 'Se tiver dor de cabeça ou mal-estar, venha pegar remédio para resfriado ou medir com o termômetro.'],
      }),
      diz('hejie', {
        A1: ['你吃牛肉和辣子吗？', '«Nǐ chī niúròu hé làzi ma?» Você come carne de boi e pimenta?'],
        A2: ['对了，你吃牛肉和辣子吗？还是不要辣的？', 'Aliás, você come carne de boi e pimenta? Ou prefere sem pimenta?'],
        B1: ['对了，你自己吃牛肉和辣子吗？还是有不能吃的？', 'Aliás, você mesmo come carne de boi e pimenta? Ou há algo que não come?'],
      }),
      // eco do fio `ditu` (flag de fio)
      diz('hejie', {
        A1: ['老周有围巾？真好！', '«Lǎo Zhōu yǒu wéijīn? Zhēn hǎo!» O Lǎo Zhōu está de cachecol? Que bom!'],
        A2: ['老周今天有围巾，风大就不冷了！', 'O Lǎo Zhōu está de cachecol hoje; com vento forte não passa frio!'],
        B1: ['老周今天有围巾，还看了地图？这样冬天就不会不舒服了！', 'O Lǎo Zhōu está de cachecol hoje e ainda viu o mapa? Assim não passa mal no inverno!'],
      }, 'ditu:laozhou'),
      // eco do fio `zhonglou` (flag de fio)
      diz('hejie', {
        A1: ['老周喝热茶，我喝热水！', '«Lǎo Zhōu hē rèchá, wǒ hē rèshuǐ!» O Lǎo Zhōu toma chá quente; eu tomo água quente!'],
        A2: ['老周说今天很冷，多喝热茶，我也多喝热水！', 'O Lǎo Zhōu disse que hoje está muito frio e toma chá quente; eu também bebo muita água quente!'],
        B1: ['老周说鼓楼下面风很大，每天多喝热茶，我还是多喝热水！', 'O Lǎo Zhōu disse que venta muito embaixo da Torre e toma chá quente; eu continuo na água quente!'],
      }, 'zhonglou:laozhou'),
    ],
    choices: [
      { // errada: pede muita pimenta e carne em vez de dizer a restrição alimentar
        de: por('我要辣子，也要牛肉！', '我要很多辣子，也要牛肉！', '我很喜欢吃，我要很多辣子和牛肉！'),
        pt: por('«Wǒ yào làzi, yě yào niúròu!» Eu quero pimenta, e também quero carne de boi!', 'Eu quero muita pimenta, e quero carne de boi também!', 'Eu gosto muito; quero bastante pimenta e carne de boi!'), ok: false,
        reply: [
          diz('hejie', {
            A1: ['哈哈，吃太多不舒服！', '«Hāhā, chī tài duō bù shūfu!» Haha, comer demais faz mal!'],
            A2: ['哈哈，少吃肉，少吃辣子！多喝热水！', 'Haha, coma menos carne e menos pimenta! Beba muita água quente!'],
            B1: ['哈哈，吃太多辣子和牛肉会不舒服，要说自己不吃什么！', 'Haha, exagerar na pimenta e na carne faz mal; diga o que você não come!'],
          }),
          diz('hejie', {
            A1: ['你说：不要辣的，我不吃肉。', '«Nǐ shuō: bú yào là de, wǒ bù chī ròu.» Diga: não quero apimentado, eu não como carne.'],
            A2: ['你说：我不吃肉，也不要辣的。', 'Diga: eu não como carne, e também não quero apimentado.'],
            B1: ['你说：谢谢何姐，我不吃肉，也不要辣的。', 'Diga: obrigado Hé Jiě, eu não como carne e também não quero apimentado.'],
          }),
        ],
      },
      { // curiosidade 1: 感冒药 na boca do jogador
        de: por('药店有感冒药吗？', '这里有感冒药吗？多少钱？', '冬天冷，药店有感冒药吗？'),
        pt: por('«Yàodiàn yǒu gǎnmàoyào ma?» A farmácia tem remédio para resfriado?', 'Aqui tem remédio para resfriado? Quanto custa?', 'O inverno é frio; a farmácia tem remédio para resfriado?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['有！感冒药二十块。', '«Yǒu! Gǎnmàoyào èrshí kuài.» Tem! O remédio para resfriado custa vinte yuan.'],
          A2: ['有！感冒药二十块，一天三次，多喝热水。', 'Tem! O remédio para resfriado custa vinte yuan: três vezes ao dia e bastante água quente.'],
          B1: ['有！感冒药一共二十块，一天三次，以后多喝热水！', 'Tem! O remédio para resfriado custa vinte yuan no total: três vezes ao dia, e bastante água quente depois!'],
        })],
      },
      { // curiosidade 2: 体温计 na boca do jogador
        de: por('你有体温计吗？', '药店有体温计吗？', '如果不舒服，药店有体温计吗？'),
        pt: por('«Nǐ yǒu tǐwēnjì ma?» Você tem termômetro?', 'A farmácia tem termômetro?', 'Se alguém não se sentir bem, a farmácia tem termômetro?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['有！体温计在这里。', '«Yǒu! Tǐwēnjì zài zhèlǐ.» Tem! O termômetro está aqui.'],
          A2: ['有！体温计在这里，感冒药也在旁边。', 'Tem! O termômetro está aqui, e o remédio para resfriado ao lado.'],
          B1: ['有！体温计就在我旁边，谁头疼不舒服都能用！', 'Tem! O termômetro fica logo ao meu lado; quem tiver dor de cabeça ou mal-estar pode usar!'],
        })],
      },
      { // certa: restrição alimentar (不要辣的, 我不吃肉); manda à Fāng Lì na 北广济街
        de: por('不要辣的，我不吃肉。', '我不吃肉，也不要辣的。', '谢谢何姐，我不吃肉，也不要辣的。'),
        pt: por('«Bú yào là de, wǒ bù chī ròu.» Não quero apimentado, eu não como carne.', 'Eu não como carne, e também não quero apimentado.', 'Obrigado Hé Jiě, eu não como carne e também não quero apimentado.'), ok: true,
        producoes: por(
          ['我不吃肉，请不要辣的。', '我不吃肉，不要辣子。', '我不能吃辣的，也不吃肉。'],
          ['我不吃肉，辣子也不要。', '不要辣的，我不吃牛肉。', '我不吃肉，也不能吃辣子！'],
          ['何姐，我不吃肉，也不能吃辣的。', '我不吃牛肉，也不要辣子。', '不要辣的，我不吃肉，也不能吃辣子！'],
        ),
        set: ['lazi:hejie'], reward: { xp: 10, friend: 'Hé Jiě', stat: { cultura: 1 } }, rewardOnce: 'lazi:hejie:xp', effect: 'fechar',
        reply: [
          diz('hejie', {
            A1: ['好！你去找方丽！', '«Hǎo! Nǐ qù zhǎo Fāng Lì!» Boa! Vá procurar a Fāng Lì!'],
            A2: ['好！多喝热水！你去北广济街找方丽。', 'Boa! Beba bastante água quente! Vá procurar a Fāng Lì na 北广济街.'],
            B1: ['好，这才对！你去北广济街找方丽，她把二维码做好了，可以直接扫码买单！', 'Boa, isso mesmo! Vá procurar a Fāng Lì na 北广济街; ela deixou o QR code pronto e já dá para escanear e pagar!'],
          }),
          diz('hejie', {
            A1: ['她有二维码！', '«Tā yǒu èrwéimǎ!» Ela tem o QR code!'],
            A2: ['她有新的二维码！', 'Ela tem o QR code novo!'],
            B1: ['她就在北广济街。', 'Ela está logo ali na 北广济街.'],
          }),
        ],
      },
    ],
  }

  // 3. Fāng Lì (北广济街): acertar o 二维码 e pedir 买单 / 打包 (fecho da missão, 20 XP).
  const fangli_lazi: DialogNode = {
    curriculo: ['zh.can.pedir-a-conta', 'zh.lex.二维码', 'zh.can.pagar-com-celular'],
    lines: [
      diz('fangli', {
        A1: ['你好！这是二维码。', '«Nǐ hǎo! Zhè shì èrwéimǎ.» Olá! Este é o QR code.'],
        A2: ['你好！这是老白的新二维码。', 'Olá! Este é o QR code novo do Lǎo Bái.'],
        B1: ['你好！我刚给老白做好了新的二维码，你来得正好！', 'Olá! Acabei de deixar pronto o QR code novo do Lǎo Bái; você chegou na hora certa!'],
      }),
      diz('fangli', {
        A1: ['这个二维码可以扫码！', '«Zhège èrwéimǎ kěyǐ sǎo mǎ!» Dá para pagar escaneando este QR code!'],
        A2: ['现在扫这个二维码，就可以买单。', 'Agora basta escanear este QR code para pagar a conta.'],
        B1: ['现在扫这个二维码，用微信就能直接买单，非常方便。', 'Agora é só escanear este QR code e pagar direto pelo WeChat; muito prático.'],
      }),
      diz('fangli', {
        A1: ['辣子和牛肉都好了。', '«Làzi hé niúròu dōu hǎo le.» A pimenta e a carne de boi estão prontas.'],
        A2: ['辣子和牛肉都好了，你要打包吗？', 'A pimenta e a carne de boi estão prontas; você quer para levar?'],
        B1: ['苏静送来的辣子和牛肉都准备好了。你要在这里吃，还是打包？', 'A pimenta e a carne de boi que a Sū Jìng trouxe estão prontas. Vai comer aqui ou quer para levar?'],
      }),
      // eco do fio `ditu` (flag de fio)
      diz('fangli', {
        A1: ['星期六有大鼓？好！', '«Xīngqīliù yǒu dàgǔ? Hǎo!» Sábado tem tambor grande? Boa!'],
        A2: ['刘师傅说星期六有大鼓？我也想去鼓楼看！', 'O Liú Shīfu disse que sábado tem tambor grande? Eu também quero ir ver na Torre!'],
        B1: ['刘师傅说星期六鼓楼有大鼓？我也住在附近，到时候一定去看！', 'O Liú Shīfu disse que sábado tem tambor grande na Torre? Também moro por perto; com certeza vou ver!'],
      }, 'ditu:liushifu'),
      // eco do fio `jiaren` (flag de fio)
      diz('fangli', {
        A1: ['老白的快递到了？真好！', '«Lǎo Bái de kuàidì dào le? Zhēn hǎo!» A encomenda do Lǎo Bái chegou? Que bom!'],
        A2: ['老白妈妈的快递到了？一家人真好！', 'A encomenda da mãe do Lǎo Bái chegou? Família boa assim é ótimo!'],
        B1: ['老白妈妈的快递已经送到老白手里了？这一家人感情真好！', 'A encomenda da mãe do Lǎo Bái já chegou às mãos dele? Essa família é muito unida!'],
      }, 'jiaren:liushifu'),
    ],
    choices: [
      { // errada: recusa o QR dizendo que o celular quebrou (contrasta com 买单 / 打包)
        de: por('我的手机坏了，不要扫码。', '我的手机坏了，我不要二维码。', '我的手机坏了，今天不扫码。'),
        pt: por('«Wǒ de shǒujī huài le, bú yào sǎo mǎ.» Meu celular quebrou, não quero escanear o QR.', 'Meu celular quebrou, não quero o QR code.', 'Meu celular quebrou; hoje não vou pagar escaneando o QR code.'), ok: false,
        reply: [
          diz('fangli', {
            A1: ['你可以给我十块！', '«Nǐ kěyǐ gěi wǒ shí kuài!» Você pode me dar dez yuan!'],
            A2: ['手机坏了也可以用现金。要是能扫码，就扫码吧！', 'Se o celular quebrou, pode pagar em dinheiro. Se der para escanear, escaneie!'],
            B1: ['手机坏了也没关系，可以用现金。要是能扫码，扫二维码很快！', 'Não tem problema se o celular quebrou: pode pagar em dinheiro. Se der, escanear o QR é rápido!'],
          }),
          diz('fangli', {
            A1: ['你说：买单！我要打包。', '«Nǐ shuō: mǎidān! Wǒ yào dǎbāo.» Diga: a conta! Eu quero para levar.'],
            A2: ['你说：可以扫码吗？买单，我要打包！', 'Diga: posso pagar por QR? A conta, eu quero para levar!'],
            B1: ['你说：扫码买单，我要打包！', 'Diga: eu escaneio este QR code! A conta, eu quero para levar!'],
          }),
        ],
      },
      { // curiosidade 1: 二维码 + 可以扫码吗 na boca do jogador
        de: por('这个二维码可以扫码吗？', '这个二维码可以扫码吗？用微信吗？', '这个新二维码可以扫码吗？用微信可以吗？'),
        pt: por('«Zhège èrwéimǎ kěyǐ sǎo mǎ ma?» Dá para pagar escaneando este QR code?', 'Dá para pagar escaneando este QR code? Com WeChat?', 'Dá para pagar escaneando este QR code novo? Com WeChat serve?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['可以！用微信扫码！', '«Kěyǐ! Yòng Wēixìn sǎo mǎ!» Pode! Pague escaneando com WeChat!'],
          A2: ['可以！用微信扫二维码就行了。', 'Pode! É só escanear o QR code com o WeChat.'],
          B1: ['可以！微信、支付宝都能扫这个二维码。', 'Pode! Tanto WeChat quanto Alipay escaneiam este QR code.'],
        })],
      },
      { // curiosidade 2: reencontro com 辣子, 牛肉 e preço com desconto combinado com a Sū Jìng
        de: por('一共十块吗？', '便宜一点儿了，一共十块吗？', '苏静给我便宜一点儿了，一共十块吗？'),
        pt: por('«Yígòng shí kuài ma?» São dez yuan no total?', 'Ficou um pouco mais barato: são dez yuan no total?', 'A Sū Jìng fez um pouco mais barato; são dez yuan no total?'), ok: true, info: true,
        reply: [diz('fangli', {
          A1: ['对！十块，便宜！', '«Duì! Shí kuài, piányi!» Isso! Dez yuan, barato!'],
          A2: ['对！十块，辣子和牛肉都有！', 'Isso! Dez yuan, com a pimenta e a carne de boi!'],
          B1: ['对！一共十块，比二十块便宜多了！', 'Isso! Dez yuan no total, bem mais barato que vinte!'],
        })],
      },
      { // certa: pedir a conta / para levar (买单, 打包); fecha o fio `lazi` (20 XP)
        de: por('买单！我要打包。', '可以扫码吗？买单，我要打包！', '扫码买单，我要打包！'),
        pt: por('«Mǎidān! Wǒ yào dǎbāo.» A conta! Eu quero para levar.', 'Posso pagar por QR? A conta, eu quero para levar!', 'Pago por QR code e quero para levar!'), ok: true,
        producoes: por(
          ['请买单，我要打包，谢谢！', '买单，打包，谢谢！', '可以扫码吗？买单，还要打包！'],
          ['我想扫码买单，请帮我打包！', '买单，请打包，谢谢！', '我扫二维码，买单打包！'],
          ['我想买单，请帮我打包，可以扫码吗？', '可以扫码吗？买单，请给我打包！', '我用微信扫码，买单打包！'],
        ),
        set: ['lazi:fangli'], reward: { xp: 20, friend: 'Fāng Lì', stat: { cultura: 1 } }, rewardOnce: 'lazi:fangli:xp', effect: 'fechar',
        reply: [diz('fangli', {
          A1: ['好！扫码了！给你打包！', '«Hǎo! Sǎo mǎ le! Gěi nǐ dǎbāo!» Boa! QR escaneado! Embalei para você levar!'],
          A2: ['好！二维码扫好了！辣子和牛肉都打包好了！', 'Boa! QR code escaneado! A pimenta e a carne de boi já estão embaladas para viagem!'],
          B1: ['好！二维码扫好了！辣子和牛肉我都帮你打包好了，再见！', 'Boa! QR code escaneado! Já embalei a pimenta e a carne de boi para você; até logo!'],
        })],
      },
    ],
  }

  return { sujing_lazi, hejie_lazi, fangli_lazi }
}

export const LAZI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre depois de visitar a barraca do Lǎo Bái (laobai:roujiamo). */
export const FIO_LAZI: Fio = {
  id: 'lazi', titulo: "A pimenta de Xi'an", abre: 'laobai:roujiamo',
  etapas: [
    { feito: 'lazi:sujing', objetivo: 'Pergunte o preço e pechinche a pimenta e a carne com a Sū Jìng', onde: 'Sū Jìng, na 莲湖路, atrás do largo norte da Torre do Tambor' },
    { feito: 'lazi:hejie', objetivo: 'Converse com a Hé Jiě na farmácia e diga sua restrição alimentar', onde: 'farmácia (药店) da Hé Jiě, no 大皮院, calçada oeste' },
    { feito: 'lazi:fangli', objetivo: 'Confira o QR code com a Fāng Lì e peça a conta para levar', onde: 'banca de conserto da Fāng Lì, na 北广济街' },
  ],
}
