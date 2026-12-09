// Currículo de mandarim (Xi'an). Programa oficial: 《国际中文教育中文水平等级标准》 GF0025-2021 (base do HSK 3.0)
// e o 考试大纲 HSK 3.0 de 2025 (HSK1 = 300 palavras; prova HSK1 = 听力 + 阅读, sem fala nem escrita).
// Vida cotidiana: 体验汉语·生活篇 (Experiencing Chinese: Living in China), 12 lições + unidade de pronúncia.
// O padrão não amarra tópicos a lições de livro: toda ligação lição ↔ nível HSK é leitura nossa (`interpretacao: true`).
// Fontes conferidas na web em 07/12/2026. Títulos em português e exemplos são nossos.
import type { CurriculoIdioma, RefExame } from '../../core/curriculo.ts'
import type { Skill } from '../../core/pedagogia.ts'
import { item, montar, type Licao } from './_montar.ts'

const hsk = (nivel: '1' | '2', secao: string, nota?: string): RefExame => ({ exame: 'HSK', nivel: `HSK ${nivel} (3.0)`, secao, interpretacao: true, ...(nota ? { nota } : {}) })
const exameCan = (h: Skill[]): RefExame[] => {
  const r: RefExame[] = []
  if (h.includes('escuta')) r.push(hsk('1', '听力'))
  if (h.includes('leitura')) r.push(hsk('1', '阅读'))
  return r.length ? r : [hsk('1', '—', 'HSK 1 não avalia fala nem escrita: conta para a viagem')]
}

// 体验汉语·生活篇: títulos das lições conforme o sumário da edição ISBN 978-7-04-049526-3.
const vida: Licao[] = [
  { secao: 'Lição 1 (Hello)', can: [
    ['cumprimentar', 'fe', 'Cumprimentar e responder a um cumprimento', ['你好', '您好', '早上好'], ['nǐ hǎo', 'nín hǎo', 'zǎoshang hǎo'], true],
    ['apresentar-se', 'fe', 'Dizer o nome e de onde vem, e perguntar o do outro', ['我叫…', '你叫什么名字', '我是巴西人'], ['wǒ jiào…', 'nǐ jiào shénme míngzi', 'wǒ shì Bāxī rén'], true],
    ['agradecer-e-desculpar', 'fe', 'Agradecer, pedir desculpas e responder', ['谢谢', '不客气', '对不起', '没关系'], ['xièxie', 'bú kèqi', 'duìbuqǐ', 'méi guānxi'], true],
  ], gram: [
    ['shi', '是: "ser" entre substantivos', ['是'], ['shì']],
    ['ma-pergunta', '吗: pergunta de sim ou não', ['吗'], ['ma']],
    ['jiao-nome', '叫 + nome: chamar-se', ['叫'], ['jiào']],
  ] },
  { secao: 'Lição 2 (What time is it now)', can: [
    ['dizer-as-horas', 'fe', 'Perguntar e dizer as horas', ['现在几点', '三点半', '差五分'], ['xiànzài jǐ diǎn', 'sān diǎn bàn', 'chà wǔ fēn'], true],
    ['dizer-datas', 'fe', 'Dizer dia da semana e data', ['今天星期几', '几月几号'], ['jīntiān xīngqī jǐ', 'jǐ yuè jǐ hào'], true],
  ], gram: [
    ['ji-quantos', '几 + classificador: quantos (até ~10), hora', ['几'], ['jǐ']],
    ['tempo-antes-do-verbo', 'Tempo vem antes do verbo (我八点上课)', [], []],
  ] },
  { secao: 'Lição 3 (How much does the sweater cost)', can: [
    ['perguntar-preco', 'fe', 'Perguntar o preço e entender a resposta', ['多少钱', '这个多少钱', '…块'], ['duōshao qián', 'zhège duōshao qián', '… kuài'], true],
    ['pechinchar', 'fe', 'Achar caro e pedir desconto', ['太贵了', '便宜一点儿吧'], ['tài guì le', 'piányi yìdiǎnr ba'], true],
  ], gram: [
    ['duoshao', '多少: quanto (quantidade, preço)', ['多少'], ['duōshao']],
    ['classificadores-basicos', 'Número + classificador + substantivo (一个、一件、一杯)', ['个', '件', '杯'], ['gè', 'jiàn', 'bēi']],
    ['zhe-na', '这 / 那 (这个、那个): este, aquele', ['这', '那'], ['zhè', 'nà']],
  ] },
  { secao: 'Lição 4 (I\'d like a fried diced chicken with peanuts)', can: [
    ['pedir-comida', 'fe', 'Pedir comida num restaurante', ['我要…', '来一个…', '来一碗…', '服务员'], ['wǒ yào…', 'lái yí gè…', 'lái yì wǎn…', 'fúwùyuán'], true],
    ['dizer-restricao-alimentar', 'fe', 'Dizer o que não come ou pedir sem pimenta', ['不要辣的', '我不吃肉'], ['bú yào là de', 'wǒ bù chī ròu'], true],
    ['pedir-a-conta', 'fe', 'Pedir a conta ou para levar', ['买单', '打包'], ['mǎidān', 'dǎbāo'], true],
  ], gram: [
    ['yao-querer', '要 / 想要: querer, pedir', ['要', '想'], ['yào', 'xiǎng']],
    ['bu-negacao', '不: negação do presente e do hábito', ['不'], ['bù']],
  ] },
  { secao: 'Lição 5 (What do you do)', can: [
    ['falar-do-trabalho', 'fe', 'Perguntar e dizer a profissão', ['你做什么工作', '我是医生'], ['nǐ zuò shénme gōngzuò', 'wǒ shì yīshēng']],
    ['falar-da-familia', 'fe', 'Falar da família', ['你家有几口人', '爸爸', '妈妈'], ['nǐ jiā yǒu jǐ kǒu rén', 'bàba', 'māma']],
  ], gram: [
    ['shenme', '什么: o quê, que tipo', ['什么'], ['shénme']],
    ['de-posse', '的: posse e modificador (我的、中国的)', ['的'], ['de']],
    ['you-ter', '有 / 没有: ter, não ter, haver', ['有', '没有'], ['yǒu', 'méiyǒu']],
  ] },
  { secao: 'Lição 6 (Is Jenny in)', can: [
    ['telefonar', 'fe', 'Telefonar e perguntar por alguém', ['喂', '…在吗', '请等一下'], ['wéi', '… zài ma', 'qǐng děng yíxià']],
    ['deixar-recado', 'fe', 'Deixar recado ou pedir para ligar de volta', ['请他给我打电话'], ['qǐng tā gěi wǒ dǎ diànhuà']],
  ], gram: [
    ['zai-estar', '在: estar (em um lugar)', ['在'], ['zài']],
    ['qing', '请 + verbo: pedido educado', ['请'], ['qǐng']],
  ] },
  { secao: 'Lição 7 (Go straight ahead)', can: [
    ['perguntar-caminho', 'fe', 'Perguntar o caminho e entender a resposta', ['…在哪儿', '怎么走', '一直往前走', '往左拐'], ['… zài nǎr', 'zěnme zǒu', 'yìzhí wǎng qián zǒu', 'wǎng zuǒ guǎi'], true],
    ['pegar-taxi-ou-metro', 'fe', 'Dizer o destino ao taxista ou achar a linha do metrô', ['师傅，去…', '地铁', '几号线'], ['shīfu, qù …', 'dìtiě', 'jǐ hào xiàn'], true],
  ], gram: [
    ['nar-onde', '哪儿 / 在哪儿: onde', ['哪儿'], ['nǎr']],
    ['wang-direcao', '往 + direção + verbo (往前走)', ['往'], ['wǎng']],
    ['zenme', '怎么 + verbo: como (fazer)', ['怎么'], ['zěnme']],
  ] },
  { secao: 'Lição 8 (Where is your new house)', can: [
    ['descrever-onde-mora', 'fe', 'Dizer onde mora e como é a casa', ['我住在…', '附近'], ['wǒ zhù zài…', 'fùjìn']],
    // #469: além dos modelos com … (cujo fragmento 旁边/对面/里 tem 2 caracteres, abaixo do piso de 3 do motor),
    // formas nativas de 3 caracteres para o jogador evidenciar o localizador em hanzi ("清真寺在旁边").
    ['localizar-coisas', 'fe', 'Dizer onde fica algo em relação a outra coisa', ['…旁边', '…对面', '…里', '在旁边', '在对面', '在里面'], ['… pángbiān', '… duìmiàn', '… lǐ', 'zài pángbiān', 'zài duìmiàn', 'zài lǐmiàn'], true],
  ], gram: [
    ['localizadores', 'Localizadores: 上、下、里、旁边、对面', ['上', '下', '里', '旁边', '对面'], ['shàng', 'xià', 'lǐ', 'pángbiān', 'duìmiàn']],
  ] },
  { secao: 'Lição 9 (What\'s the matter with you)', can: [
    ['explicar-sintomas', 'fe', 'Dizer o que sente ao médico ou na farmácia', ['我头疼', '我发烧了', '哪儿不舒服'], ['wǒ tóu téng', 'wǒ fāshāo le', 'nǎr bù shūfu'], true],
    ['comprar-remedio', 'fe', 'Pedir remédio e entender como tomar', ['药店', '一天三次'], ['yàodiàn', 'yì tiān sān cì'], true],
  ], gram: [
    ['zenme-le', '怎么了: o que houve', ['怎么了'], ['zěnme le']],
    ['le-mudanca', '了: algo aconteceu ou mudou', ['了'], ['le']],
  ] },
  { secao: 'Lição 10 (Can you repair a computer)', can: [
    ['pedir-conserto', 'fe', 'Pedir conserto e perguntar se alguém sabe fazer', ['…坏了', '能修吗'], ['… huài le', 'néng xiū ma']],
    ['dizer-o-que-sabe-fazer', 'fe', 'Dizer o que sabe ou consegue fazer', ['我会说一点儿中文', '我不会'], ['wǒ huì shuō yìdiǎnr Zhōngwén', 'wǒ bú huì']],
  ], gram: [
    ['hui-neng', '会 / 能: saber fazer, poder', ['会', '能'], ['huì', 'néng']],
  ] },
  { secao: 'Lição 11 (It\'s too cold)', can: [
    ['falar-do-tempo', 'fe', 'Comentar o tempo e a temperatura', ['今天很冷', '太热了', '下雨了'], ['jīntiān hěn lěng', 'tài rè le', 'xià yǔ le'], true],
  ], gram: [
    ['tai-le', '太…了: demais', ['太', '了'], ['tài', 'le']],
    ['hen-adjetivo', '很 + adjetivo como predicado (今天很冷)', ['很'], ['hěn']],
  ] },
  { secao: 'Lição 12 (Please clean the table)', can: [
    ['pedir-servico', 'fe', 'Pedir um serviço (limpar a mesa, trocar a toalha) com educação', ['请帮我…', '麻烦你…'], ['qǐng bāng wǒ…', 'máfan nǐ…'], true],
  ], gram: [
    ['bang', '帮 + pessoa + verbo: ajudar a fazer', ['帮'], ['bāng']],
  ] },
]

// Tópicos de comunicação do nível 1 do padrão (个人信息、日常起居、饮食、交通、兴趣爱好…), em itens próprios.
const topicosNivel1: [string, string, string, string[], string[]][] = [
  ['falar-de-gostos', 'fe', 'Dizer do que gosta (comida, atividade) e perguntar ao outro', ['我喜欢…', '你喜欢什么'], ['wǒ xǐhuan…', 'nǐ xǐhuan shénme']],
  ['contar-a-rotina', 'fe', 'Contar a rotina do dia (acordar, comer, trabalhar)', ['我七点起床', '每天'], ['wǒ qī diǎn qǐchuáng', 'měitiān']],
  ['falar-de-hobbies', 'fe', 'Falar de hobbies e do fim de semana', ['周末', '爱好'], ['zhōumò', 'àihào']],
]

/** Objetos à vista na conversa livre de Xi'an (src/content/conversa/xian.ts), amarrados ao currículo (#461).
 *  Seção sem números: todos caem na lição `zh.licao.jogo-xian-00`. Pinyin com < 6 letras vai junto e separado
 *  (o motor só casa pinyin colado a partir de 6 letras). */
const lexXian: [string, string[], string, number, string][] = [
  ['手机', ['shǒujī', 'shǒu jī'], 'celular', 1, 'conversa livre · entrada sul com a Xiǎo Yún'],
  ['二维码', ['èrwéimǎ', 'èr wéi mǎ'], 'QR code', 2, 'conversa livre · entrada sul com a Xiǎo Yún'],
  ['鼓楼', ['gǔlóu', 'gǔ lóu'], 'Torre do Tambor', 3, 'conversa livre · entrada sul com a Xiǎo Yún'],
  ['地图', ['dìtú', 'dì tú'], 'mapa', 4, 'conversa livre · entrada sul com a Xiǎo Yún'],
  ['肉夹馍', ['ròujiāmó', 'ròu jiā mó'], 'pão recheado de carne (ròujiāmó)', 5, 'conversa livre · barraca do Lǎo Bái'],
  ['凉皮', ['liángpí', 'liáng pí'], 'macarrão frio (liángpí)', 6, 'conversa livre · barraca do Lǎo Bái'],
  ['牛肉', ['niúròu', 'niú ròu'], 'carne de boi', 7, 'conversa livre · barraca do Lǎo Bái'],
  ['辣子', ['làzi', 'là zi'], 'pimenta (óleo de pimenta de Xi\'an)', 8, 'conversa livre · barraca do Lǎo Bái'],
  ['皮影', ['píyǐng', 'pí yǐng'], 'teatro de sombras (figura de couro)', 9, 'conversa livre · loja de 皮影 da Yáng Āyí'],
  ['牛皮', ['niúpí', 'niú pí'], 'couro de boi', 10, 'conversa livre · loja de 皮影 da Yáng Āyí'],
  ['刻刀', ['kèdāo', 'kè dāo'], 'faca de entalhe', 11, 'conversa livre · loja de 皮影 da Yáng Āyí'],
  ['清真寺', ['qīngzhēnsì', 'qīng zhēn sì'], 'mesquita', 12, 'conversa livre · loja de 皮影 da Yáng Āyí'],
  // #519: objetos à vista do Lǎo Zhōu (praça da Torre do Tambor) e da Hé Jiě (farmácia no 大皮院).
  ['大鼓', ['dàgǔ', 'dà gǔ'], 'tambor grande', 13, 'conversa livre · praça da Torre do Tambor com o Lǎo Zhōu'],
  ['热茶', ['rèchá', 'rè chá'], 'chá quente', 14, 'conversa livre · praça da Torre do Tambor com o Lǎo Zhōu'],
  ['围巾', ['wéijīn', 'wéi jīn'], 'cachecol', 15, 'conversa livre · praça da Torre do Tambor com o Lǎo Zhōu'],
  ['钟楼', ['zhōnglóu', 'zhōng lóu'], 'Torre do Sino', 16, 'conversa livre · praça da Torre do Tambor com o Lǎo Zhōu'],
  ['药店', ['yàodiàn', 'yào diàn'], 'farmácia', 17, 'conversa livre · farmácia da Hé Jiě no 大皮院'],
  ['热水', ['rèshuǐ', 'rè shuǐ'], 'água quente', 18, 'conversa livre · farmácia da Hé Jiě no 大皮院'],
  ['感冒药', ['gǎnmàoyào', 'gǎn mào yào'], 'remédio para resfriado', 19, 'conversa livre · farmácia da Hé Jiě no 大皮院'],
  ['体温计', ['tǐwēnjì', 'tǐ wēn jì'], 'termômetro', 20, 'conversa livre · farmácia da Hé Jiě no 大皮院'],
  ['泡馍', ['pàomó', 'pào mó'], 'pão partido no caldo (pàomó)', 21, 'conversa livre · loja do Lǎo Mǎ'],
]

export const curriculoZh: CurriculoIdioma = {
  lang: 'zh',
  versao: 'zh-2026.12.5',
  cidade: 'xian',
  fontes: [
    { id: 'gf0025-2021', obra: '国际中文教育中文水平等级标准 (Chinese Proficiency Grading Standards for International Chinese Language Education)', edicao: 'GF0025-2021, em vigor desde 01/07/2021', editora: '教育部 / 国家语言文字工作委员会', ano: 2021, url: 'https://www.bjnews.com.cn/detail/161717372515395.html', papel: 'programa oficial: 三等九级; nível 1 = 269 sílabas, 300 hanzi, 500 palavras, 48 pontos de gramática, 100 hanzi de escrita à mão' },
    { id: 'hsk30-2025', obra: 'HSK 3.0 考试大纲 (syllabus do novo HSK)', edicao: 'lançado em 15/11/2025, em vigor em 18/11/2025; HSK1 = 300 palavras', editora: '中外语言交流合作中心 (CLEC) / 汉考国际', ano: 2025, url: 'https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi', papel: 'exame: HSK1 = 听力 (20 itens, ~12 min) + 阅读 (20 itens, 20 min); prova-piloto em 31/01/2026' },
    { id: 'tiyan-shenghuo', obra: '体验汉语·生活篇 (Experiencing Chinese: Living in China)', edicao: 'ISBN 978-7-04-049526-3; unidade de pronúncia + 12 lições, 40–50 h (ano da edição não confirmado na web)', editora: '高等教育出版社 (Higher Education Press)', url: 'https://www.chinasprout.com/shop/BLO041', papel: 'vida cotidiana na China: sequência de situações (compras, comida, transporte, saúde, serviços)' },
    { id: 'jogo-xian', obra: 'Conteúdo original do jogo para Xi\'an', edicao: 'planejado (cidade ainda não existe)', editora: 'jogo-idiomas', ano: 2026, papel: 'situações locais que as fontes não cobrem' },
  ],
  itens: [
    item('zh', 'pron', 'pinyin', { titulo: 'Ler pinyin: iniciais, finais e a sílaba', nivel: 'A1', ordem: 10, habilidades: ['escuta', 'leitura'], fontes: [{ fonte: 'tiyan-shenghuo', secao: 'Unidade de pronúncia' }, { fonte: 'gf0025-2021', secao: '一级 · 音节 (269)' }], exames: [hsk('1', '听力')] }),
    item('zh', 'pron', 'quatro-tons', { titulo: 'Ouvir e dizer os quatro tons e o tom neutro', nivel: 'A1', ordem: 11, habilidades: ['escuta', 'fala'], fontes: [{ fonte: 'tiyan-shenghuo', secao: 'Unidade de pronúncia' }], exames: [hsk('1', '听力')], formas: ['妈', '麻', '马', '骂'], romanizacao: ['mā', 'má', 'mǎ', 'mà'], viagem: true }),
    item('zh', 'pron', 'mudanca-de-tom', { titulo: 'Mudanças de tom em 不 e 一 e entre dois terceiros tons', nivel: 'A1', ordem: 12, habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'tiyan-shenghuo', secao: 'Unidade de pronúncia', nota: 'leitura nossa: a unidade cobre a pronúncia básica; o detalhe de sandhi é nosso' }], formas: ['不是', '一个', '你好'], romanizacao: ['bú shì', 'yí gè', 'ní hǎo'] }),
    ...montar({ lang: 'zh', fonte: 'tiyan-shenghuo', nivel: 'A1', base: 0, rotuloCan: i => `objetivo ${i} (desdobrado por nós a partir do título da lição)`, exameCan, exameGram: [hsk('1', '阅读', 'gramática não é seção própria; aparece em 阅读')] }, vida),
    ...topicosNivel1.map(([slug, hb, titulo, formas, rom], i) => item('zh', 'can', slug, { titulo, nivel: 'A1', ordem: 1500 + i, habilidades: hb === 'fe' ? ['fala', 'escuta'] : ['fala'], fontes: [{ fonte: 'gf0025-2021', secao: '一级 · 话题任务 (个人信息、日常起居、饮食、交通、兴趣爱好)' }], exames: exameCan(['fala', 'escuta']), formas, romanizacao: rom })),
    item('zh', 'esc', 'hanzi-nivel-1', { titulo: 'Reconhecer os 300 hanzi do nível 1', nivel: 'A1', ordem: 1600, habilidades: ['leitura'], fontes: [{ fonte: 'gf0025-2021', secao: '一级 · 汉字 (300)' }], exames: [{ exame: 'HSK', nivel: 'HSK 1 (3.0)', secao: '阅读', interpretacao: false }] }),
    item('zh', 'esc', 'hanzi-escrita-100', { titulo: 'Escrever à mão os 100 hanzi do nível 1', nivel: 'A1', ordem: 1601, habilidades: ['escrita'], fontes: [{ fonte: 'gf0025-2021', secao: '一级 · 手写汉字 (100)' }], foraDoChat: true }),
    item('zh', 'voc', 'nivel-1', { titulo: 'As 300 palavras do HSK 1 (3.0, 2025)', nivel: 'A1', ordem: 1700, habilidades: ['vocabulario'], fontes: [{ fonte: 'hsk30-2025', secao: 'HSK1 词汇 (300)' }, { fonte: 'gf0025-2021', secao: '一级 · 词汇 (500, versão 2021)' }], exames: [{ exame: 'HSK', nivel: 'HSK 1 (3.0)', secao: '听力 + 阅读', interpretacao: false }] }),
    item('zh', 'voc', 'nivel-2', { titulo: 'As 200 palavras novas do HSK 2 (3.0, 2025)', nivel: 'A2', ordem: 2700, habilidades: ['vocabulario'], fontes: [{ fonte: 'hsk30-2025', secao: 'HSK2 词汇 (+200, total 500)' }] }),
    item('zh', 'can', 'pagar-com-celular', { titulo: 'Pagar com o celular pelo QR code (扫码) e responder ao caixa', nivel: 'A1', ordem: 3001, habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'jogo-xian', secao: 'loja e quiosque (planejado)' }], formas: ['可以扫码吗', '微信', '支付宝'], romanizacao: ['kěyǐ sǎo mǎ ma', 'Wēixìn', 'Zhīfùbǎo'], viagem: true }),
    item('zh', 'can', 'comer-comida-de-xian', { titulo: 'Pedir comida típica de Xi\'an (肉夹馍、凉皮、面) num quiosque de rua', nivel: 'A1', ordem: 3000, habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'jogo-xian', secao: 'mercado do bairro muçulmano (planejado)' }], formas: ['肉夹馍', '凉皮', '面'], romanizacao: ['ròujiāmó', 'liángpí', 'miàn'], viagem: true }),
    item('zh', 'hab', 'escuta-sem-legenda', { titulo: 'Entender fala curta sem pinyin nem legenda (balcão, metrô, preço)', nivel: 'A1', ordem: 5000, habilidades: ['escuta'], fontes: [{ fonte: 'hsk30-2025', secao: 'HSK1 · 听力' }], exames: [{ exame: 'HSK', nivel: 'HSK 1 (3.0)', secao: '听力', interpretacao: false }], viagem: true, foraDoChat: true }),
    item('zh', 'hab', 'digitar-pinyin', { titulo: 'Digitar chinês no celular por pinyin e escolher o hanzi certo', nivel: 'A1', ordem: 5001, habilidades: ['escrita'], fontes: [{ fonte: 'gf0025-2021', secao: '一级 · 汉字 (300)', nota: 'leitura nossa: reconhecer o hanzi é o que permite escolher no teclado' }], viagem: true, foraDoChat: true }),
    item('zh', 'hab', 'apps-do-dia-a-dia', { titulo: 'Usar os apps do dia a dia (pagamento por QR, mapa, delivery) lendo o essencial em chinês', nivel: 'A2', ordem: 5002, habilidades: ['leitura'], fontes: [{ fonte: 'tiyan-shenghuo', secao: 'Lição 3 (How much does the sweater cost)', nota: 'leitura nossa: a lição trata de compras; o pagamento por QR é atualização nossa' }], viagem: true, foraDoChat: true }),
    ...lexXian.map(([lema, rom, pt, n, secao]) => item('zh', 'lex', lema, { titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'], fontes: [{ fonte: 'jogo-xian', secao }], formas: [lema], romanizacao: rom, pt })),
  ],
}
