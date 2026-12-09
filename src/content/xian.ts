// Xi'an (07/12): 4ª cidade, mandarim (zh), greybox da rua Beiyuanmen (北院门) até a Torre do Tambor (鼓楼).
// Moradores coerentes com a conversa livre (src/content/conversa/xian.ts): a Xiǎo Yún (xiaoyun) recebe o herói
// no sul da rua e manda ao avô; o Lǎo Mǎ (laoma) serve 羊肉泡馍 na loja dele (interior em xian-interiores.ts).
// Cenas criadas com `npm run novo` (xian-beiyuanmen.ts, xian-paomo.ts). Mandarim sem espaço entre palavras:
// régua e resposta livre segmentam com Intl.Segmenter('zh'). A1 traz o pinyin entre «» na glosa; A2/B1 não.
import type { CityContent } from '../core/types.ts'
import { loadStoryletPack, type StoryletPackJson } from '../core/storylets.ts'
import { BEIYUANMEN } from './xian-beiyuanmen.ts'
import { PAOMO } from './xian-paomo.ts'
import { ROUJIAMO } from './xian-roujiamo.ts'
import { PIYING } from './xian-piying.ts'
import { GULOU } from './xian-gulou.ts'
import { YAODIAN } from './xian-yaodian.ts'
import { CHUZUCHE } from './xian-chuzuche.ts'
import { DAGU } from './xian-dagu.ts'
import { SHOUJI } from './xian-shouji.ts'
import { KUAIDI } from './xian-kuaidi.ts'
import { FIO_JIAREN, JIAREN } from './xian-jiaren.ts'
import { FIO_MEITIAN, MEITIAN } from './xian-meitian.ts'
import { FIO_ZHONGLOU, ZHONGLOU } from './xian-zhonglou.ts'
import { FIO_BANGMANG, BANGMANG } from './xian-bangmang.ts'
import { FIO_LAZI, LAZI } from './xian-lazi.ts'
import { FIO_DITU, DITU } from './xian-ditu.ts'
import { FIO_LIANGPI, LIANGPI } from './xian-liangpi.ts'
import { FIO_QINGZHENSI, QINGZHENSI } from './xian-qingzhensi.ts'
import { DESAFIOS_XIAN } from './xian-desafios.ts'
import xianPack from './xian-storylets.json' with { type: 'json' }

const bark = { wie_bitte: { who: 'laoma' as const, de: '对不起，请再说一次。', pt: 'Desculpe, diga de novo, por favor.' } }

const base: CityContent = {
  id: 'xian',
  name: "Xi'an · Beiyuanmen",
  lang: 'zh',
  // Pacote de cidade (#620): metadados fiéis ao que já existe, sem conteúdo novo.
  pacote: {
    idioma: { nomeIdioma: 'mandarim', escrita: 'hanzi', direcao: 'ltr', subtituloInicio: "Uma manhã perto da Torre do Tambor, em mandarim." },
    marcos: [
      { nome: '鼓楼 · Torre do Tambor', at: { x: 0, z: -30 } },
      { nome: '化觉巷 省心楼 · Grande Mesquita', at: { x: -24, z: -8 } },
      { nome: '老马泡馍馆 · Loja de Paomo', at: { x: 8.5, z: 4.5 } },
    ],
    conexoes: { ligacoes: ['freiburg'] },
    recursos: ['public/modelos/', 'public/voz/', 'public/texturas/chao_xian.jpg'],
  },
  intro: "Xi'an! Agora a língua é mandarim. Você desce na estação, no sul da rua Beiyuanmen, no bairro muçulmano. A Xiǎo Yún está na rua; o avô dela, o Lǎo Mǎ, serve 羊肉泡馍 na loja de paomo. Lá no fim, a Torre do Tambor.",
  npcs: [
    { id: 'xiaoyun', who: 'xiaoyun', curriculo: ['zh.can.cumprimentar', 'zh.can.apresentar-se', 'zh.can.perguntar-caminho', 'zh.can.falar-da-familia'], at: { x: -2.2, z: 21 }, node: 'xiaoyun_beiyuanmen', done: 'xiaoyun:beiyuanmen', color: '#8f3b32', modelo: 'fig_turista' },
    // na porta da loja (o mesmo morador atende lá dentro: xian-interiores.ts)
    { id: 'laoma', who: 'laoma', curriculo: ['zh.can.pedir-comida', 'zh.can.comer-comida-de-xian', 'zh.can.pagar-com-celular', 'zh.can.agradecer-e-desculpar'], at: { x: 2.9, z: 6.2 }, node: 'laoma_paomo', done: 'laoma:paomo', color: '#5c3c2d', apron: '#e6dcc8', modelo: 'fig_trabalhador' },
    // (#349) três moradores novos, sempre DEPOIS do Lǎo Mǎ e fora da reta estação → Xiǎo Yún → Lǎo Mǎ (runBot)
    // barraca de 肉夹馍 e 凉皮 do Lǎo Bái, rival e amigo do Lǎo Mǎ, no lado oeste junto à boca da viela 化觉巷
    { id: 'laobai', who: 'laobai', curriculo: ['zh.can.comer-comida-de-xian', 'zh.can.perguntar-preco', 'zh.can.dizer-restricao-alimentar', 'zh.can.pedir-a-conta'], at: { x: -2.8, z: -2.5 }, node: 'laobai_roujiamo', done: 'laobai:roujiamo', color: '#3f5a6e', apron: '#e6dcc8', modelo: 'base_m' },
    // loja de 皮影 da Yáng Āyí (irmã do Lǎo Bái) na viela 化觉巷, junto à parede sul, a caminho da Mesquita
    { id: 'yangayi', who: 'yangayi', curriculo: ['zh.can.falar-do-trabalho', 'zh.can.localizar-coisas', 'zh.gram.localizadores', 'zh.can.falar-de-gostos'], at: { x: -13, z: -7.4 }, node: 'yangayi_piying', done: 'yangayi:piying', color: '#7a3b5c', modelo: 'fig_senhora' },
    // Lǎo Zhōu, aposentado na praça da Torre do Tambor (longe das árvores)
    { id: 'laozhou', who: 'laozhou', curriculo: ['zh.can.dizer-as-horas', 'zh.gram.ji-quantos', 'zh.can.falar-do-tempo'], at: { x: 2.4, z: -19.5 }, node: 'laozhou_gulou', done: 'laozhou:gulou', capitulos: [{ node: 'laozhou_meitian', if: 'meitian:aqiang', done: 'meitian:laozhou' }, { node: 'laozhou_zhonglou', if: 'zhonglou:liushifu', done: 'zhonglou:laozhou' }, { node: 'laozhou_ditu', if: 'ditu:aqiang', done: 'ditu:laozhou' }, { node: 'laozhou_liangpi', if: 'liangpi:sujing', done: 'liangpi:laozhou' }], color: '#3d4a3a', modelo: 'base_old' },
    // (#384) mais três, nas ruas novas a leste e ao sul (fora da reta estação → Xiǎo Yún → Lǎo Mǎ do runBot)
    // farmácia (药店) da Hé Jiě no 大皮院, calçada oeste
    { id: 'hejie', who: 'hejie', curriculo: ['zh.can.explicar-sintomas', 'zh.can.comprar-remedio', 'zh.gram.zenme-le'], at: { x: 44.5, z: 14 }, node: 'hejie_yaodian', done: 'hejie:yaodian', capitulos: [{ node: 'hejie_meitian', if: 'meitian:laozhou', done: 'meitian:hejie' }, { node: 'hejie_bangmang', if: 'bangmang:fangli', done: 'bangmang:hejie' }, { node: 'hejie_lazi', if: 'lazi:sujing', done: 'lazi:hejie' }, { node: 'hejie_qingzhensi', if: 'qingzhensi:aqiang', done: 'qingzhensi:hejie' }], color: '#2f6b5e', apron: '#eef0ea', modelo: 'keller' },
    // Liú Shīfu, taxista à espera de passageiro no 站前街, a leste da saída do 西安站
    { id: 'liushifu', role: 'Taxista da saída da estação', summary: 'Espera passageiro diante da estação; honesto, manda você de metrô quando compensa, receita água quente para tudo e é vizinho da Xiǎo Yún.', who: 'liushifu', curriculo: ['zh.can.pegar-taxi-ou-metro', 'zh.can.dizer-datas'], at: { x: 12, z: 33.5 }, node: 'liushifu_chuzuche', done: 'liushifu:chuzuche', capitulos: [{ node: 'liushifu_jiaren', if: 'jiaren:fangli', done: 'jiaren:liushifu' }, { node: 'liushifu_zhonglou', if: 'liushifu:chuzuche', done: 'zhonglou:liushifu' }, { node: 'liushifu_ditu', if: 'ditu:laozhou', done: 'ditu:liushifu' }, { node: 'liushifu_qingzhensi', if: 'qingzhensi:hejie', done: 'qingzhensi:liushifu' }], color: '#4a4f6a', modelo: 'player_m' },
    // Ā Qiáng, estudante do grupo de tambores, no 鼓楼东广场 (entre a árvore oeste e o 1º quiosque)
    { id: 'aqiang', role: 'Estudante, tambor da Torre do Tambor', summary: 'Toca no grupo de tambores da Torre nos fins de semana, como o avô lhe ensinou; entusiasmado, quer tocar todo dia e se oferece para ensinar.', who: 'aqiang', curriculo: ['zh.can.dizer-o-que-sabe-fazer', 'zh.gram.hui-neng', 'zh.can.falar-de-hobbies'], at: { x: 24, z: -29 }, node: 'aqiang_dagu', done: 'aqiang:dagu', capitulos: [{ node: 'aqiang_meitian', if: 'aqiang:dagu', done: 'meitian:aqiang' }, { node: 'aqiang_zhonglou', if: 'zhonglou:laozhou', done: 'zhonglou:aqiang' }, { node: 'aqiang_ditu', if: 'yangayi:piying', done: 'ditu:aqiang' }, { node: 'aqiang_qingzhensi', if: 'xiaoyun:beiyuanmen', done: 'qingzhensi:aqiang' }], color: '#9a3a2a', modelo: 'fig_estudante' },
    // (#437) mais duas, nas regiões oeste e norte, que ainda não tinham morador (fora da reta do runBot)
    // banca de conserto de celular da Fāng Lì no 北广济街, entre o 牌坊 e o 光明巷
    { id: 'fangli', role: 'Conserto de celular · Běiguǎngjì Jiē', summary: 'Conserta celulares numa banca do bairro; direta e segura do que faz, é filha única (pai, mãe e ela) e ajuda os vizinhos, como a Hé Jiě.', who: 'fangli', curriculo: ['zh.can.pedir-conserto', 'zh.can.pedir-servico', 'zh.gram.bang', 'zh.can.telefonar'], at: { x: -45.5, z: 4 }, node: 'fangli_shouji', done: 'fangli:shouji', capitulos: [{ node: 'fangli_jiaren', if: 'jiaren:recado', done: 'jiaren:fangli' }, { node: 'fangli_bangmang', if: 'fangli:shouji', done: 'bangmang:fangli' }, { node: 'fangli_lazi', if: 'lazi:hejie', done: 'lazi:fangli' }, { node: 'fangli_liangpi', if: 'liangpi:laozhou', done: 'liangpi:fangli' }], color: '#3f5f8a', modelo: 'player_f' },
    // Sū Jìng, entregadora de encomendas (快递), no 莲湖路 atrás do largo norte da Torre
    { id: 'sujing', role: 'Entregadora de encomendas (快递)', summary: 'Roda o bairro de scooter entregando encomendas e vive ao telefone atrás de quem não atende; prática, pede ajuda sem cerimônia.', who: 'sujing', curriculo: ['zh.can.descrever-onde-mora', 'zh.can.telefonar', 'zh.can.deixar-recado'], at: { x: -20, z: -52 }, node: 'sujing_kuaidi', done: 'sujing:kuaidi', capitulos: [{ node: 'sujing_jiaren', if: 'sujing:kuaidi', done: 'jiaren:recado' }, { node: 'sujing_bangmang', if: 'bangmang:hejie', done: 'bangmang:sujing' }, { node: 'sujing_lazi', if: 'laobai:roujiamo', done: 'lazi:sujing' }, { node: 'sujing_liangpi', if: 'laoma:paomo', done: 'liangpi:sujing' }], color: '#c7682a', modelo: 'base_young' },
  ],
  speakers: { xiaoyun: 'Xiǎo Yún', laoma: 'Lǎo Mǎ', laobai: 'Lǎo Bái', yangayi: 'Yáng Āyí', laozhou: 'Lǎo Zhōu', hejie: 'Hé Jiě', liushifu: 'Liú Shīfu', aqiang: 'Ā Qiáng', fangli: 'Fāng Lì', sujing: 'Sū Jìng' },
  memoria: ['qingzhensi:', 'liangpi:', 'meitian:', 'jiaren:', 'zhonglou:', 'bangmang:', 'lazi:', 'ditu:', 'laoma:', 'xiaoyun:', 'laobai:', 'yangayi:', 'laozhou:', 'hejie:', 'liushifu:', 'aqiang:', 'fangli:', 'sujing:'],
  fios: [FIO_JIAREN, FIO_MEITIAN, FIO_ZHONGLOU, FIO_BANGMANG, FIO_LAZI, FIO_DITU, FIO_LIANGPI, FIO_QINGZHENSI],
  challenges: DESAFIOS_XIAN,
  dialog: { A1: { ...BEIYUANMEN.A1, ...PAOMO.A1, ...ROUJIAMO.A1, ...PIYING.A1, ...GULOU.A1, ...YAODIAN.A1, ...CHUZUCHE.A1, ...DAGU.A1, ...SHOUJI.A1, ...KUAIDI.A1, ...JIAREN.A1, ...MEITIAN.A1, ...ZHONGLOU.A1, ...BANGMANG.A1, ...LAZI.A1, ...DITU.A1, ...LIANGPI.A1, ...QINGZHENSI.A1 }, A2: { ...BEIYUANMEN.A2, ...PAOMO.A2, ...ROUJIAMO.A2, ...PIYING.A2, ...GULOU.A2, ...YAODIAN.A2, ...CHUZUCHE.A2, ...DAGU.A2, ...SHOUJI.A2, ...KUAIDI.A2, ...JIAREN.A2, ...MEITIAN.A2, ...ZHONGLOU.A2, ...BANGMANG.A2, ...LAZI.A2, ...DITU.A2, ...LIANGPI.A2, ...QINGZHENSI.A2 }, B1: { ...BEIYUANMEN.B1, ...PAOMO.B1, ...ROUJIAMO.B1, ...PIYING.B1, ...GULOU.B1, ...YAODIAN.B1, ...CHUZUCHE.B1, ...DAGU.B1, ...SHOUJI.B1, ...KUAIDI.B1, ...JIAREN.B1, ...MEITIAN.B1, ...ZHONGLOU.B1, ...BANGMANG.B1, ...LAZI.B1, ...DITU.B1, ...LIANGPI.B1, ...QINGZHENSI.B1 } },
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  // Sem \b: em mandarim não há fronteira de palavra para a regex.
  lexicon: [
    { de: '羊肉泡馍', pt: 'paomo de carneiro: pão partido no caldo de carneiro (yángròu pàomó)', re: '(?:羊肉)?泡馍' },
    { de: '爷爷', pt: 'avô, por parte de pai (yéye)', re: '爷爷' },
    { de: '扫码', pt: 'pagar escaneando o QR code (sǎo mǎ)', re: '扫码' },
    { de: '哪儿', pt: 'onde (nǎr); 在哪儿: onde fica, onde está', re: '哪儿' },
    { de: '往前走', pt: 'seguir em frente (wǎng qián zǒu); 一直往前走: siga sempre em frente', re: '往前走' },
    { de: '二十块', pt: '20 yuan (èrshí kuài); 块 é "yuan" na fala do dia a dia', re: '二十块?' },
    { de: '不客气', pt: 'de nada (bú kèqi)', re: '不客气' },
    { de: '几点', pt: 'que horas (jǐ diǎn); 现在几点？: que horas são agora?', re: '几点' },
    { de: '旁边', pt: 'ao lado (pángbiān); 在旁边: fica do lado', re: '旁边' },
    { de: '清真寺', pt: 'mesquita (qīngzhēnsì); a Grande Mesquita de Xi\'an fica no fim da viela 化觉巷', re: '清真寺' },
    { de: '打鼓', pt: 'tocar o tambor (dǎ gǔ); 鼓 é tambor, 鼓楼 é a Torre do Tambor', re: '打鼓' },
    { de: '不吃肉', pt: 'não comer carne (bù chī ròu); 我不吃肉: eu não como carne', re: '吃肉' },
    // (#384) farmácia, táxi/metrô e fim de semana: cada uma em ao menos dois moradores novos
    { de: '药店', pt: 'farmácia (yàodiàn)', re: '药店' },
    { de: '头疼', pt: 'dor de cabeça (tóu téng); 我头疼: estou com dor de cabeça', re: '头疼' },
    { de: '不舒服', pt: 'não se sentir bem (bù shūfu); 哪儿不舒服？: o que você está sentindo?', re: '舒服' },
    { de: '多喝热水', pt: 'beba muita água quente (duō hē rè shuǐ): o conselho de todo chinês para qualquer mal-estar', re: '热水' },
    { de: '地铁', pt: 'metrô (dìtiě); 坐地铁: ir de metrô; 四号线: linha 4', re: '地铁' },
    { de: '六号线', pt: 'linha 6 do metrô (liù hào xiàn)', re: '六号线' },
    { de: '周末', pt: 'fim de semana (zhōumò)', re: '周末' },
    // (#437) conserto de celular e encomenda: nas duas moradoras novas (Fāng Lì e Sū Jìng)
    { de: '快递', pt: 'encomenda, entrega (kuàidì); 送快递: entregar encomendas', re: '快递' },
    // (#484) rotina do dia: o tambor de cada dia pede 起床 ao jogador (我七点起床, 每天)
    { de: '起床', pt: 'levantar-se (qǐchuáng); 我七点起床: eu levanto às sete', re: '起床' },
    // (#631) fios lazi e ditu: mercado/pimenta, farmácia, pagamento, teatro de sombras, tambor e bairro
    { de: '辣子', pt: "óleo de pimenta típico de Xi'an (làzi)", re: '辣子' },
    { de: '牛肉', pt: 'carne de boi (niúròu)', re: '牛肉' },
    { de: '太贵了', pt: 'caro demais (tài guì le)', re: '太贵了' },
    { de: '便宜一点儿', pt: 'um pouco mais barato (piányi yìdiǎnr); 便宜: barato', re: '便宜(?:一点儿)?' },
    { de: '感冒药', pt: 'remédio para resfriado (gǎnmàoyào)', re: '感冒药' },
    { de: '体温计', pt: 'termômetro (tǐwēnjì)', re: '体温计' },
    { de: '买单', pt: 'pedir a conta (mǎidān)', re: '买单' },
    { de: '打包', pt: 'embalar para levar (dǎbāo)', re: '打包' },
    { de: '大鼓', pt: 'tambor grande (dàgǔ)', re: '大鼓' },
    { de: '牛皮', pt: 'couro de boi (niúpí)', re: '牛皮' },
    { de: '刻刀', pt: 'faca de entalhe do teatro de sombras (kèdāo)', re: '刻刀' },
    { de: '围巾', pt: 'cachecol (wéijīn)', re: '围巾' },
    { de: '对面', pt: 'em frente, do outro lado (duìmiàn); 在对面: fica em frente', re: '对面' },
    { de: '星期', pt: 'semana (xīngqī); 星期几: que dia da semana; 星期六: sábado', re: '星期[几一二三四五六天日]?' },
    { de: '十块', pt: '10 yuan (shí kuài)', re: '(?<![二三四五六七八九])十块' },
    // (#832) fios liangpi e qingzhensi: comida de rua típica de Xi'an
    { de: '肉夹馍', pt: 'pão recheado de carne típico de Xi\'an (ròujiāmó)', re: '肉夹馍' },
    { de: '一碗', pt: 'uma tigela (yì wǎn); classificador de uma porção servida numa tigela', re: '一碗' },
    { de: '凉皮', pt: 'macarrão frio típico de Xi\'an, sem carne (liángpí)', re: '凉皮' },
    // (#953) fio jiaren: recado ao telefone e família
    { de: '手机', pt: 'celular (shǒujī)', re: '手机' },
    { de: '打电话', pt: 'fazer uma ligação, telefonar (dǎ diànhuà)', re: '打电话' },
    { de: '妈妈', pt: 'mãe (māma)', re: '妈妈' },
    { de: '爸爸', pt: 'pai (bàba)', re: '爸爸' },
    { de: '姐姐', pt: 'irmã mais velha (jiějie)', re: '姐姐' },
    { de: '几口人', pt: 'quantas pessoas na família (jǐ kǒu rén)', re: '几口人' },
  ],
  helpers: { repeat: '请再说一次。', slow: '请慢慢说。', bye: '再见！', byePt: 'Tchau!' },
}

export const xian: CityContent = loadStoryletPack(base, xianPack as StoryletPackJson)
