// Xi'an (07/12): 4ª cidade, mandarim (zh), greybox mínima com arquitetura chinesa e currículo cobrado.
// Moradores coerentes com a conversa livre (src/content/conversa/xian.ts): Lǎo Mǎ (laoma) no quiosque de 面/肉夹馍,
// sua neta Xiǎo Yún (xiaoyun) para a Lição 1 (Hello) e Chén Lǎoshī (chen) diante da Torre do Tambor para a unidade de pronúncia.
// Mandarim sem espaço entre palavras: régua e resposta livre segmentam com Intl.Segmenter('zh') (core/segmentar.ts).
// A1 traz o pinyin com tons entre «» na glosa em português; A2/B1 não (pinyin é ajuda que some).
import type { CityContent, Dialog, Level } from '../core/types.ts'
import { LICOES_XIAN } from './xian-licoes/index.ts'

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto muda. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (pinyin: string, sentido: string) => (n === 'A1' ? `«${pinyin}» ${sentido}` : sentido)
  return {
    xiaoyun_oi: {
      curriculo: ['zh.can.cumprimentar', 'zh.can.apresentar-se', 'zh.gram.shi', 'zh.gram.jiao-nome'],
      lines: [
        { who: 'xiaoyun', de: r(por('早上好！欢迎来西安！', '早上好！欢迎来西安，这里是鼓楼。', '早上好！欢迎来西安！你是第一次来鼓楼这个地方吗？')), pt: pt('Zǎoshang hǎo! Huānyíng lái Xī\'ān!', 'Bom dia! Bem-vindo a Xi\'an!') },
        { who: 'xiaoyun', de: r(por('我叫小云。你叫什么名字？', '我叫小云，在这里工作。你叫什么名字？', '我叫小云，我在这里帮老马工作。你叫什么名字，从哪里来？')), pt: pt('Wǒ jiào Xiǎoyún. Nǐ jiào shénme míngzi?', 'Eu me chamo Xiǎo Yún. Qual é o seu nome?') },
      ],
      choices: [
        {
          de: 'Guten Tag!',
          pt: 'Bom dia! (em alemão)',
          ok: false,
          reply: [{ who: 'xiaoyun', de: r(por('那是德语！中文说：早上好！', '那是德语！这里用中文说：早上好，或者你好！', '哈哈，那是德语吧！在西安见面，早上我们说早上好或者你好。')), pt: pt('Nà shì Déyǔ! Zhōngwén shuō: zǎoshang hǎo!', 'Isso é alemão! Em chinês se diz: bom dia!') }],
        },
        {
          de: '早上好！我是巴西人。',
          pt: pt('Zǎoshang hǎo! Wǒ shì Bāxī rén.', 'Bom dia! Eu sou brasileiro(a).'),
          ok: true,
          producoes: ['你好，我是巴西人。', '早上好，小云！', '我是巴西人。'],
          set: ['xiaoyun:oi'],
          next: 'xiaoyun_cortesia',
        },
        {
          de: '你好！你叫小云吗？',
          pt: pt('Nǐ hǎo! Nǐ jiào Xiǎoyún ma?', 'Olá! Você se chama Xiǎo Yún?'),
          ok: true,
          info: true,
          reply: [{ who: 'xiaoyun', de: r(por('对，我叫小云！', '对，我叫小云，老马是我爷爷。', '对，我叫小云，老马是我爷爷，他的面馆就在前面。')), pt: pt('Duì, wǒ jiào Xiǎoyún!', 'Sim, eu me chamo Xiǎo Yún!') }],
        },
      ],
    },
    xiaoyun_cortesia: {
      curriculo: ['zh.can.agradecer-e-desculpar', 'zh.gram.ma-pergunta'],
      lines: [
        { who: 'xiaoyun', de: r(por('巴西人！太好了！你吃面吗？', '巴西人！老马的面和肉夹馍很好吃，你想吃吗？', '原来你是巴西人！前面老马的面和肉夹馍都很好吃，你想去吃吗？')), pt: pt('Bāxī rén! Tài hǎo le! Nǐ chī miàn ma?', 'Do Brasil! Que ótimo! Você come macarrão?') },
      ],
      choices: [
        {
          de: '不客气，小云！',
          pt: pt('Bú kèqi, Xiǎoyún!', 'De nada, Xiǎo Yún!'),
          ok: false,
          reply: [{ who: 'xiaoyun', de: r(por('哈哈，“不客气”是我说的！你说：谢谢！', '哈哈，“不客气”是我说的话！我请你吃面，你说：谢谢！', '哈哈，说反了！别人帮你的时候说“谢谢”，“不客气”是回答“谢谢”的话。')), pt: pt('Hāha, "bú kèqi" shì wǒ shuō de! Nǐ shuō: xièxie!', 'Haha, "de nada" quem diz sou eu! Você diz: obrigado(a)!') }],
        },
        {
          de: '对不起，请慢慢说。',
          pt: pt('Duìbuqǐ, qǐng mànmàn shuō.', 'Desculpe, por favor fale devagar.'),
          ok: true,
          info: true,
          reply: [{ who: 'xiaoyun', de: r(por('没关系！慢慢说：老马做面！', '没关系！我慢慢说：前面老马做面和肉夹馍。', '没关系，慢慢来！我说的是前面老马那里有好吃的面和肉夹馍。')), pt: pt('Méi guānxi! Mànmàn shuō: Lǎo Mǎ zuò miàn!', 'Tudo bem! Falo devagar: o Lǎo Mǎ faz macarrão!') }],
        },
        {
          de: '谢谢小云！再见！',
          pt: pt('Xièxie Xiǎoyún! Zàijiàn!', 'Obrigado(a), Xiǎo Yún! Até logo!'),
          ok: true,
          producoes: ['谢谢！', '谢谢你！', '非常感谢！'],
          set: ['xiaoyun:feito'],
          reward: { xp: 10, friend: 'Xiǎo Yún', stat: { cultura: 1 } },
          reply: [{ who: 'xiaoyun', de: r(por('不客气！再见！', '不客气！去鼓楼前面看看吧，再见！', '不客气！你先去鼓楼前面找陈老师，再去老马那里吃面吧！')), pt: pt('Bú kèqi! Zàijiàn!', 'De nada! Até logo!') }],
          effect: 'fechar',
        },
      ],
    },
    chen_oi: {
      curriculo: ['zh.pron.pinyin', 'zh.pron.quatro-tons', 'zh.can.cumprimentar'],
      lines: [
        { who: 'chen', de: r(por('早上好！看拼音：妈、麻、马、骂！', '早上好！我在鼓楼前教拼音：妈、麻、马、骂，四个声调。', '早上好！欢迎来鼓楼！中文的拼音有四个声调：妈、麻、马、骂，声音不同，意思就不同。')), pt: pt('Zǎoshang hǎo! Kàn pīnyīn: mā, má, mǎ, mà!', 'Bom dia! Veja o pinyin: mā (mãe), má (cânhamo), mǎ (cavalo), mà (bronca)!') },
        { who: 'chen', de: r(por('“马”是第几声？', '老马的“马”是第一声还是第三声？', '老马的“马”和“妈”听起来很像。“马”是第几声？')), pt: pt('"Mǎ" shì dì jǐ shēng?', '"Mǎ" (cavalo) é qual tom?') },
      ],
      choices: [
        {
          de: '第一声！',
          pt: pt('Dì yī shēng!', 'Primeiro tom!'),
          ok: false,
          reply: [{ who: 'chen', de: r(por('不对！“妈”是第一声。“马”是第三声！', '不对！“妈”是第一声，高高的；“马”是第三声。', '哈哈，不对！“妈”是第一声，又高又平；老马的“马”才是第三声！')), pt: pt('Bú duì! "Mā" shì dì yī shēng. "Mǎ" shì dì sān shēng!', 'Não! "Mā" é o 1º tom. "Mǎ" é o 3º tom!') }],
        },
        {
          de: '第三声！',
          pt: pt('Dì sān shēng!', 'Terceiro tom!'),
          ok: true,
          producoes: ['是第三声。', '马是第三声！', '“马”是第三声。'],
          set: ['chen:tons'],
          next: 'chen_tons',
        },
        {
          de: '拼音有几个声调？',
          pt: pt('Pīnyīn yǒu jǐ gè shēngdiào?', 'Quantos tons tem o pinyin?'),
          ok: true,
          info: true,
          reply: [{ who: 'chen', de: r(por('四个声调：妈、麻、马、骂！', '四个声调：妈、麻、马、骂，还有轻的“吗”。', '有四个基本声调：妈、麻、马、骂，再加上轻的声音，比如“吗”和“的”。')), pt: pt('Sì gè shēngdiào: mā, má, mǎ, mà!', 'Quatro tons: mā, má, mǎ, mà!') }],
        },
      ],
    },
    chen_tons: {
      curriculo: ['zh.pron.mudanca-de-tom', 'zh.can.agradecer-e-desculpar'],
      lines: [
        { who: 'chen', de: r(por('对！听声调：你好、不是、一个。', '对了！注意声调会变：“你好”、“不是”、“一个”。', '对了！还有一个秘密：“不”、“一”和两个第三声在一起时声调会变，比如“你好”、“不是”、“一个”。')), pt: pt('Duì! Tīng shēngdiào: ní hǎo, bú shì, yí gè.', 'Certo! Ouça a mudança de tom: ní hǎo, bú shì, yí gè.') },
        { who: 'chen', de: r(por('“你好”的“你”是第几声？', '“你好”里的“你”，现在是第几声？', '我问你：“你”本来是第三声，在“好”前面变成第几声？')), pt: pt('"Ní hǎo" de "ní" shì dì jǐ shēng?', 'Em "ní hǎo", o "ní" está em qual tom?') },
      ],
      choices: [
        {
          de: '第三声！',
          pt: pt('Dì sān shēng!', 'Terceiro tom!'),
          ok: false,
          reply: [{ who: 'chen', de: r(por('不对！“你”是第二声：你好！', '不对！两个第三声在一起，第一个变成第二声：你好！', '不对！“你”本来是第三声，可是两个第三声在一起，第一个要变成第二声：你好！')), pt: pt('Bú duì! "Nǐ" shì dì èr shēng: ní hǎo!', 'Não! O "nǐ" vira 2º tom: ní hǎo!') }],
        },
        {
          de: '对不起，请再说一次。',
          pt: pt('Duìbuqǐ, qǐng zài shuō yí cì.', 'Desculpe, pode repetir?'),
          ok: true,
          info: true,
          reply: [{ who: 'chen', de: r(por('没关系！慢慢说：你好、不是、一个！', '没关系！我们一起慢慢说一次：你好、不是、一个！', '没关系，听多了就自然知道区别了：你好、不是、一个！')), pt: pt('Méi guānxi! Mànmàn shuō: ní hǎo, bú shì, yí gè!', 'Tudo bem! Devagar: ní hǎo, bú shì, yí gè!') }],
        },
        {
          de: '第二声！',
          pt: pt('Dì èr shēng!', 'Segundo tom!'),
          ok: true,
          producoes: ['是第二声。', '变成第二声。', '“你”是第二声。'],
          set: ['chen:feito'],
          reward: { xp: 10, friend: 'Chén Lǎoshī', stat: { escuta: 1 } },
          reply: [{ who: 'chen', de: r(por('对！去吃一个肉夹馍吧！', '对了！前面就是老马那里，去吃一个肉夹馍吧！', '完全正确！学得真快，前面就是老马的面馆，去吃一个肉夹馍吧！')), pt: pt('Duì! Qù chī yí gè ròujiāmó ba!', 'Isso! Agora vá comer um ròujiāmó!') }],
          effect: 'fechar',
        },
      ],
    },
    laoma_oi: {
      curriculo: ['zh.can.comer-comida-de-xian', 'zh.can.pedir-comida', 'zh.gram.yao-querer', 'zh.gram.bu-negacao'],
      lines: [
        { who: 'laoma', de: r(por('你好！吃面吗？', '你好！欢迎来老马这里！', '你好！欢迎来西安吃面！')), pt: pt('Nǐ hǎo! Chī miàn ma?', 'Olá! Vai um macarrão?') },
        { who: 'laoma', de: r(por('有肉夹馍和凉皮！', '这里有面、肉夹馍，还有凉皮。', '今天的肉夹馍、面和凉皮都很香，你想来哪一个？')), pt: pt('Yǒu ròujiāmó hé liángpí!', 'Tem ròujiāmó e liángpí!') },
      ],
      choices: [
        {
          de: 'Ein Brezel, bitte!',
          pt: 'Um pretzel, por favor! (em alemão)',
          ok: false,
          reply: [{ who: 'laoma', de: r(por('没有！有肉夹馍和凉皮！', '哈哈，这里不是德国！我们有肉夹馍、凉皮和面。', '哈哈，那是德国面包吧！来西安当然要吃肉夹馍、凉皮或者面！')), pt: pt('Méiyǒu! Yǒu ròujiāmó hé liángpí!', 'Não tem! Tem ròujiāmó e liángpí!') }],
        },
        {
          de: '来一个肉夹馍！',
          pt: pt('Lái yí gè ròujiāmó!', 'Me vê um ròujiāmó!'),
          ok: true,
          producoes: ['我要一个肉夹馍！', '一个肉夹馍，谢谢！', '老板，来一个肉夹馍。'],
          set: ['laoma:pediu'],
          next: 'laoma_pago',
        },
        {
          de: '有凉皮和辣子吗？',
          pt: pt('Yǒu liángpí hé làzi ma?', 'Tem liángpí e pimenta (làzi)?'),
          ok: true,
          info: true,
          reply: [{ who: 'laoma', de: r(por('有！凉皮和辣子都好吃！', '有！凉皮加一点儿辣子，非常好吃！', '当然有！西安的凉皮和面加一点儿辣子最香，不要辣也可以。')), pt: pt('Yǒu! Liángpí hé làzi dōu hǎochī!', 'Tem! Liángpí e pimenta são deliciosos!') }],
        },
      ],
    },
    laoma_pago: {
      curriculo: ['zh.can.pagar-com-celular', 'zh.can.agradecer-e-desculpar', 'zh.can.comer-comida-de-xian'],
      lines: [
        { who: 'laoma', de: r(por('好！一个肉夹馍！', '好！一个热肉夹馍！', '好！一个刚做好的肉夹馍，非常好吃！')), pt: pt('Hǎo! Yí gè ròujiāmó!', 'Ótimo! Um ròujiāmó!') },
        { who: 'laoma', de: r(por('微信、支付宝都可以。', '微信、支付宝都可以扫码。', '我们微信、支付宝都可以扫码，很方便。')), pt: pt('Wēixìn, Zhīfùbǎo dōu kěyǐ.', 'WeChat e Alipay servem.') },
      ],
      choices: [
        {
          de: '可以扫码吗？谢谢老马！',
          pt: pt('Kěyǐ sǎo mǎ ma? Xièxie Lǎo Mǎ!', 'Posso pagar por QR code? Obrigado(a), Lǎo Mǎ!'),
          ok: true,
          producoes: ['可以扫码吗？', '微信可以吗？谢谢！', '谢谢老马！'],
          cost: 150,
          set: ['laoma'],
          reward: { item: 'roujiamo', xp: 10, friend: 'Lǎo Mǎ' },
          reply: [{ who: 'laoma', de: r(por('可以！不客气！明天再来吃面！', '可以扫码！不客气，明天再来吃面吧！', '当然可以！不客气！吃完去鼓楼那边走走，明天再来吃面吧！')), pt: pt('Kěyǐ! Bú kèqi! Míngtiān zài lái chī miàn!', 'Pode sim! De nada! Volta amanhã para comer macarrão!') }],
          effect: 'fim',
        },
        {
          de: '不要辣子可以吗？',
          pt: pt('Bú yào làzi kěyǐ ma?', 'Pode ser sem pimenta?'),
          ok: true,
          info: true,
          reply: [{ who: 'laoma', de: r(por('可以！不要辣子也好吃！', '可以！不放辣子，肉夹馍也很好吃！', '当然可以，很多朋友不要辣子，不放辣子也一样好吃！')), pt: pt('Kěyǐ! Bú yào làzi yě hǎochī!', 'Pode! Sem pimenta também é delicioso!') }],
        },
      ],
    },
  }
}

const bark = { wie_bitte: { who: 'laoma' as const, de: '对不起，请再慢慢说一次。', pt: 'Desculpe, por favor diga de novo, devagar.' } }

export const xian: CityContent = {
  id: 'xian',
  name: "Xi'an · Torre do Tambor",
  lang: 'zh',
  intro: "Xi'an! Agora a língua é mandarim. A Xiǎo Yún recebe você perto da casa de chá, o professor Chén ensina os quatro tons diante da Torre do Tambor, e o Lǎo Mǎ serve macarrão e 肉夹馍 no quiosque.",
  npcs: [
    { id: 'xiaoyun', curriculo: ['zh.can.cumprimentar', 'zh.can.apresentar-se', 'zh.can.agradecer-e-desculpar', 'zh.can.falar-da-familia', 'zh.can.falar-de-gostos'], who: 'xiaoyun', at: { x: -13, z: 5.5 }, node: 'xiaoyun_oi', done: 'xiaoyun:feito', color: '#8f3b32', modelo: 'fig_turista' },
    { id: 'chen', curriculo: ['zh.pron.pinyin', 'zh.pron.quatro-tons', 'zh.pron.mudanca-de-tom', 'zh.can.dizer-o-que-sabe-fazer', 'zh.can.perguntar-caminho'], who: 'chen', at: { x: 0, z: 1.2 }, node: 'chen_oi', done: 'chen:feito', color: '#3b4a59', modelo: 'fig_estudante' },
    { id: 'laoma', curriculo: ['zh.can.comer-comida-de-xian', 'zh.can.pedir-comida', 'zh.can.pagar-com-celular', 'zh.can.dizer-restricao-alimentar', 'zh.can.perguntar-preco'], who: 'laoma', at: { x: 15, z: 6.8 }, node: 'laoma_oi', done: 'laoma', color: '#5c3c2d', apron: '#e6dcc8', work: true, modelo: 'fig_trabalhador' },
    ...LICOES_XIAN.flatMap(l => l.npcs ?? []),
  ],
  speakers: { xiaoyun: 'Xiǎo Yún', chen: 'Chén Lǎoshī', laoma: 'Lǎo Mǎ', ...Object.assign({}, ...LICOES_XIAN.map(l => l.speakers ?? {})) },
  memoria: ['xiaoyun:', 'chen:', 'laoma:'],
  dialog: Object.fromEntries((['A1', 'A2', 'B1'] as Level[]).map(n => [n, Object.assign(dialogo(n), ...LICOES_XIAN.map(l => l.dialog[n]))])) as Record<Level, Dialog>,
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { boatSpeed: 1.3, headStart: 3, boatVisible: Infinity, marker: true, lenaWait: 3, gloss: 'sempre' },
    A2: { boatSpeed: 1.7, headStart: 6, boatVisible: Infinity, marker: false, lenaWait: 2.6, gloss: 'toque' },
    B1: { boatSpeed: 2.3, headStart: 16, boatVisible: 7, marker: false, lenaWait: 2, gloss: 'ajuda' },
  },
  // Sem \b: em mandarim não há fronteira de palavra para a regex.
  lexicon: [
    { de: '你好', pt: 'olá (nǐ hǎo)', re: '你好' },
    { de: '早上好', pt: 'bom dia (zǎoshang hǎo)', re: '早上好' },
    { de: '谢谢', pt: 'obrigado (xièxie)', re: '谢谢' },
    { de: '不客气', pt: 'de nada (bú kèqi)', re: '不客气' },
    { de: '对不起', pt: 'desculpe (duìbuqǐ)', re: '对不起' },
    { de: '没关系', pt: 'tudo bem, não tem problema (méi guānxi)', re: '没关系' },
    { de: '再见', pt: 'tchau, até logo (zàijiàn)', re: '再见' },
    { de: '名字', pt: 'nome (míngzi)', re: '名字' },
    { de: '是', pt: 'ser (shì)', re: '是' },
    { de: '拼音', pt: 'pinyin, escrita fonética (pīnyīn)', re: '拼音' },
    { de: '声调', pt: 'tom vocal (shēngdiào)', re: '声调' },
    { de: '鼓楼', pt: 'Torre do Tambor (Gǔlóu)', re: '鼓楼' },
    { de: '肉夹馍', pt: 'ròujiāmó (pão achatado com carne, típico de Xi\'an)', re: '肉夹馍' },
    { de: '凉皮', pt: 'liángpí (massa fria temperada de Xi\'an)', re: '凉皮' },
    { de: '面', pt: 'macarrão (miàn)', re: '面' },
    { de: '辣子', pt: 'óleo de pimenta de Xi\'an (làzi)', re: '辣子' },
    { de: '扫码', pt: 'pagar escaneando QR code (sǎo mǎ)', re: '扫码' },
    { de: '微信', pt: 'WeChat (Wēixìn)', re: '微信' },
    { de: '支付宝', pt: 'Alipay (Zhīfùbǎo)', re: '支付宝' },
    { de: '好吃', pt: 'gostoso, delicioso (hǎochī)', re: '好吃' },
    { de: '慢慢', pt: 'devagar (mànmàn)', re: '慢慢' },
    { de: '第三声', pt: '3º tom (dì sān shēng); 第一声, 第二声: 1º, 2º tom; 第几声: qual tom?', re: '第[一二三四几]声' },
    { de: '德语', pt: 'alemão, a língua (Déyǔ)', re: '德语' },
    { de: '爷爷', pt: 'avô, por parte de pai (yéye)', re: '爷爷' },
    ...LICOES_XIAN.flatMap(l => l.lexicon ?? []),
  ],
  helpers: { repeat: '请再说一次。', slow: '请慢慢说。', bye: '再见！', byePt: 'Tchau!' },
}
