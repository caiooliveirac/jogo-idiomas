// Missão "Yaodian: a Hé Jiě e a dor de cabeça" (farmácia no 大皮院, rua a leste do 西羊市, no bairro muçulmano).
// Gancho: o herói passou a tarde no frio da praça da Torre do Tambor (`laozhou:gulou`) e chega com dor de cabeça; o
// Ā Qiáng (`aqiang:dagu`) já contou que vai ensinar o herói a tocar tambor no fim de semana. A Hé Jiě pergunta 怎么了,
// o herói diz o que sente e sai com o remédio e o "多喝热水". Grava `hejie:yaodian` (o Liú Shīfu lembra).
// Fato real: "多喝热水" é o conselho mais repetido do país; o 大皮院 tem uma das mesquitas antigas do bairro
// (大皮院清真寺, da dinastia Ming). Currículo: Lição 9 do 体验汉语·生活篇 (sintomas, remédio, 怎么了).
// Só dados (T-06). Flags `hejie:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const hejie_yaodian: DialogNode = {
    curriculo: ['zh.can.explicar-sintomas', 'zh.can.comprar-remedio', 'zh.gram.zenme-le'],
    lines: [
      diz('hejie', {
        A1: ['你好！这是药店。你怎么了？', '«Nǐ hǎo! Zhè shì yàodiàn. Nǐ zěnme le?» Olá! Aqui é a farmácia. O que houve?'],
        A2: ['你好！我是何姐，这是我的药店。你怎么了？', 'Olá! Sou a Hé Jiě, esta farmácia é minha. O que houve?'],
        B1: ['你好！我是何姐，这家药店我开了二十年了。你怎么了？哪儿不舒服？', 'Olá! Sou a Hé Jiě; tenho esta farmácia há vinte anos. O que houve? O que você está sentindo?'],
      }),
      // consequência: a tarde no frio da praça com o Lǎo Zhōu (laozhou_gulou)
      diz('hejie', {
        A1: ['老周说你在鼓楼，很冷吧？', '«Lǎo Zhōu shuō nǐ zài Gǔlóu, hěn lěng ba?» O Lǎo Zhōu disse que você estava na Torre do Tambor. Frio, né?'],
        A2: ['老周说你在鼓楼下面等打鼓。今天很冷吧？', 'O Lǎo Zhōu disse que você ficou embaixo da Torre esperando o tambor. Hoje está frio, né?'],
        B1: ['老周说你在鼓楼下面等打鼓，等了一下午。今天这么冷，所以不舒服了吧！', 'O Lǎo Zhōu disse que você passou a tarde embaixo da Torre esperando o tambor. Com esse frio, por isso está mal, né!'],
      }, 'laozhou:gulou'),
      // consequência: o Ā Qiáng (aqiang_dagu) prometeu ensinar o tambor no fim de semana
      diz('hejie', {
        A1: ['阿强说，周末你去打鼓！', '«Ā Qiáng shuō, zhōumò nǐ qù dǎ gǔ!» O Ā Qiáng disse que no fim de semana você vai tocar tambor!'],
        A2: ['阿强说周末要教你打鼓，你要快点好！', 'O Ā Qiáng disse que vai te ensinar tambor no fim de semana; você tem que melhorar logo!'],
        B1: ['阿强说周末要教你打鼓。你要是一直不舒服，就打不了鼓了！', 'O Ā Qiáng disse que vai te ensinar tambor no fim de semana. Se continuar mal, não vai conseguir tocar!'],
      }, 'aqiang:dagu'),
    ],
    choices: [
      { // errada: pede "remédio" sem dizer o que sente; ela pergunta e dá a frase pronta
        de: '我要药。', pt: por('«Wǒ yào yào.» Eu quero remédio.', 'Eu quero remédio.', 'Eu quero remédio.'), ok: false,
        reply: [diz('hejie', {
          A1: ['什么药？你哪儿不舒服？', '«Shénme yào? Nǐ nǎr bù shūfu?» Que remédio? O que você está sentindo?'],
          A2: ['要什么药？你先说说，哪儿不舒服？', 'Que remédio? Primeiro me diga: o que você está sentindo?'],
          B1: ['药有很多种，你得先告诉我哪儿不舒服。', 'Remédio tem de vários tipos; primeiro você precisa me dizer o que está sentindo.'],
        }), diz('hejie', {
          A1: ['头疼吗？你说：我头疼。', '«Tóu téng ma? Nǐ shuō: wǒ tóu téng.» Dor de cabeça? Diga: estou com dor de cabeça.'],
          A2: ['是头疼吗？你说：我头疼。', 'É dor de cabeça? Diga: estou com dor de cabeça.'],
          B1: ['是不是头疼？那你可以说：我头疼。', 'É dor de cabeça? Então você pode dizer: estou com dor de cabeça.'],
        })],
      },
      { // certa: diz o sintoma; ela dá o remédio, "一天三次" e o conselho de sempre
        de: por('我头疼。', '我头疼，很不舒服。', '我头疼，觉得很不舒服。'),
        pt: por('«Wǒ tóu téng.» Estou com dor de cabeça.', 'Estou com dor de cabeça, me sinto muito mal.', 'Estou com dor de cabeça, estou me sentindo muito mal.'),
        ok: true, producoes: ['我头疼。', '头疼。', '我头疼，很不舒服。', '我头很疼。'],
        set: ['hejie:yaodian'], reward: { xp: 10, friend: 'Hé Jiě', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('hejie', {
            A1: ['头疼？吃这个药，一天三次。', '«Tóu téng? Chī zhège yào, yì tiān sān cì.» Dor de cabeça? Tome este remédio, três vezes por dia.'],
            A2: ['头疼？这个药一天三次，吃饭以后吃。', 'Dor de cabeça? Este remédio é três vezes por dia, depois de comer.'],
            B1: ['头疼？那你吃这个药，一天三次，吃完饭再吃。一共二十块。', 'Dor de cabeça? Então tome este remédio: três vezes por dia, depois de comer. São 20 yuan ao todo.'],
          }),
          diz('hejie', {
            A1: ['少吃肉，多喝热水！', '«Shǎo chī ròu, duō hē rè shuǐ!» Coma menos carne e beba muita água quente!'],
            A2: ['这两天少吃肉，多喝热水！', 'Nesses dias coma menos carne e beba muita água quente!'],
            B1: ['这两天少吃肉，多喝热水。明天还不舒服，就去医院看看。', 'Nesses dias coma menos carne e beba muita água quente. Se amanhã ainda estiver mal, vá ao hospital.'],
          }),
        ],
      },
      { // curiosidade: a mesquita do 大皮院 (reencontro com 清真寺, 往前走 e 旁边; 有 na boca do jogador)
        de: '大皮院有清真寺吗？', pt: por('«Dàpíyuàn yǒu qīngzhēnsì ma?» Tem mesquita no Dàpíyuàn?', 'Tem mesquita no Dàpíyuàn?', 'Tem mesquita no Dàpíyuàn?'), ok: true, info: true,
        reply: [diz('hejie', {
          A1: ['有！往前走，在药店旁边。', '«Yǒu! Wǎng qián zǒu, zài yàodiàn pángbiān.» Tem! Siga em frente; fica ao lado da farmácia.'],
          A2: ['有！往前走，就在药店旁边，很老了。', 'Tem! Siga em frente: fica logo ao lado da farmácia, e é bem antiga.'],
          B1: ['有啊！往前走，就在药店旁边，是很老很老的清真寺。', 'Tem, sim! Siga em frente: fica logo ao lado da farmácia; é uma mesquita muito, muito antiga.'],
        })],
      },
    ],
  }

  return { hejie_yaodian }
}

export const YAODIAN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
