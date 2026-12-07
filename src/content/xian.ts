// Xi'an (07/12): 4ª cidade, mandarim (zh), greybox da rua Beiyuanmen (北院门) até a Torre do Tambor (鼓楼).
// Moradores coerentes com a conversa livre (src/content/conversa/xian.ts): a Xiǎo Yún (xiaoyun) recebe o herói
// no sul da rua e manda ao avô; o Lǎo Mǎ (laoma) serve 羊肉泡馍 na loja dele (interior em xian-interiores.ts).
// Cenas criadas com `npm run novo` (xian-beiyuanmen.ts, xian-paomo.ts). Mandarim sem espaço entre palavras:
// régua e resposta livre segmentam com Intl.Segmenter('zh'). A1 traz o pinyin entre «» na glosa; A2/B1 não.
import type { CityContent } from '../core/types.ts'
import { BEIYUANMEN } from './xian-beiyuanmen.ts'
import { PAOMO } from './xian-paomo.ts'

const bark = { wie_bitte: { who: 'laoma' as const, de: '对不起，请再说一次。', pt: 'Desculpe, diga de novo, por favor.' } }

export const xian: CityContent = {
  id: 'xian',
  name: "Xi'an · Beiyuanmen",
  lang: 'zh',
  intro: "Xi'an! Agora a língua é mandarim. Você desce na estação, no sul da rua Beiyuanmen, no bairro muçulmano. A Xiǎo Yún está na rua; o avô dela, o Lǎo Mǎ, serve 羊肉泡馍 na loja de paomo. Lá no fim, a Torre do Tambor.",
  npcs: [
    { id: 'xiaoyun', who: 'xiaoyun', curriculo: ['zh.can.cumprimentar', 'zh.can.apresentar-se', 'zh.can.perguntar-caminho', 'zh.can.falar-da-familia'], at: { x: -2.2, z: 21 }, node: 'xiaoyun_beiyuanmen', done: 'xiaoyun:beiyuanmen', color: '#8f3b32', modelo: 'fig_turista' },
    // na porta da loja (o mesmo morador atende lá dentro: xian-interiores.ts)
    { id: 'laoma', who: 'laoma', curriculo: ['zh.can.pedir-comida', 'zh.can.comer-comida-de-xian', 'zh.can.pagar-com-celular', 'zh.can.agradecer-e-desculpar'], at: { x: 2.9, z: 6.2 }, node: 'laoma_paomo', done: 'laoma:paomo', color: '#5c3c2d', apron: '#e6dcc8', modelo: 'fig_trabalhador' },
  ],
  speakers: { xiaoyun: 'Xiǎo Yún', laoma: 'Lǎo Mǎ' },
  memoria: ['laoma:', 'xiaoyun:'],
  dialog: { A1: { ...BEIYUANMEN.A1, ...PAOMO.A1 }, A2: { ...BEIYUANMEN.A2, ...PAOMO.A2 }, B1: { ...BEIYUANMEN.B1, ...PAOMO.B1 } },
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { boatSpeed: 1.3, headStart: 3, boatVisible: Infinity, marker: true, lenaWait: 3, gloss: 'sempre' },
    A2: { boatSpeed: 1.7, headStart: 6, boatVisible: Infinity, marker: false, lenaWait: 2.6, gloss: 'toque' },
    B1: { boatSpeed: 2.3, headStart: 16, boatVisible: 7, marker: false, lenaWait: 2, gloss: 'ajuda' },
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
  ],
  helpers: { repeat: '请再说一次。', slow: '请慢慢说。', bye: '再见！', byePt: 'Tchau!' },
}
