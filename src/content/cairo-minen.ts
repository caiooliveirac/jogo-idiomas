// Missão "Inta minēn? — o Ḥasan na calçada da al-Muizz" (vault specs/minen.md, não acessível no sandbox da #328).
// Gancho: o filho do dono da ahwa vê o estrangeiro chegar da estação e quer saber de onde ele é; apresenta o pai.
// Fato real: no Cairo a nacionalidade se diz com nisba (مصري / مصرية, برازيلي / برازيلية) e ج soa g (جميل = gamīl).
// Norte: Kallimni Bishweesh, Módulo 1 · tópico 2 (nome e nacionalidade, nisba -i/-iyya, pronomes أنا، إنت، هو).
// Só dados (T-06). Flags `hasan:*` ficam na memória da cidade; o ʿAmm Sayyid lembra `hasan:minen` na ahwa.
// A1: romanização entre «» no começo da glosa; A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })

  // Dizer de onde é: o erro plausível é repetir o que ouviu (أنا مصري).
  const hasan_minen: DialogNode = {
    curriculo: ['arz.can.apresentar-se', 'arz.gram.pronomes', 'arz.gram.nisba', 'arz.can.cumprimentar'],
    lines: [
      diz('hasan', {
        A1: ['السلام عليكم! إزيك؟ أنا حسن. أنا مصري.', '«Issalāmu ʿalēku! Izzayyak? Ana Ḥasan. Ana maṣri.» Olá! Tudo bem? Eu sou o Ḥasan. Sou egípcio.'],
        A2: ['السلام عليكم! إزيك؟ أنا حسن، أنا مصري من القاهرة.', 'Olá! Tudo bem? Eu sou o Ḥasan, sou egípcio, do Cairo.'],
        B1: ['السلام عليكم! إزيك؟ أنا حسن، مصري، من هنا من القاهرة.', 'Olá! Tudo bem? Eu sou o Ḥasan, egípcio, daqui mesmo do Cairo.'],
      }),
      diz('hasan', {
        A1: ['وإنت؟ إنت منين؟', '«W inta? Inta minēn?» E você? De onde você é?'],
        A2: ['وإنت منين؟', 'E você, de onde é?'],
        B1: ['وإنت بقى، منين؟', 'E você, então, de onde é?'],
      }),
    ],
    choices: [
      { // errada: reformula, nunca trava (T-09)
        de: 'أنا مصري.', pt: 'Eu sou egípcio.', ok: false,
        reply: [diz('hasan', {
          A1: ['مصري؟ لأ! إنت من البرازيل. قول: أنا برازيلي.', '«Maṣri? Laʾ! Inta min il-barazīl. ʾŪl: ana barazīli.» Egípcio? Não! Você é do Brasil. Diga: sou brasileiro.'],
          A2: ['مصري؟ لأ، أنا المصري! قول: أنا برازيلي.', 'Egípcio? Não, o egípcio sou eu! Diga: ana barazīli (sou brasileiro).'],
          B1: ['مصري؟ ههه، المصري هو أنا. إنت تقول: أنا برازيلي.', 'Egípcio? Haha, o egípcio sou eu. Você diz: ana barazīli.'],
        })],
      },
      {
        de: 'أنا من البرازيل. أنا برازيلي.', pt: 'Eu sou do Brasil. Sou brasileiro.', ok: true,
        producoes: ['أنا برازيلي', 'أنا من البرازيل', 'أنا برازيلي من البرازيل'], next: 'hasan_minen_abuya',
      },
      {
        de: 'أنا من البرازيل. أنا برازيلية.', pt: 'Eu sou do Brasil. Sou brasileira.', ok: true,
        producoes: ['أنا برازيلية', 'أنا من البرازيل يا حسن'], next: 'hasan_minen_abuya',
      },
    ],
  }

  // هو: o Ḥasan aponta o pai na porta da ahwa. جميل treina o ج = g; قهوة (o lugar) prepara a cena do Sayyid.
  const hasan_minen_abuya: DialogNode = {
    curriculo: ['arz.gram.pronomes', 'arz.gram.nisba', 'arz.pron.g-e-hamza-do-cairo'],
    lines: [
      diz('hasan', {
        A1: ['البرازيل؟ جميل!', '«Il-barazīl? Gamīl!» Do Brasil? Que legal! (ج soa g no Cairo)'],
        A2: ['من البرازيل؟ جميل أوي!', 'Do Brasil? Que legal!'],
        B1: ['من البرازيل؟ جميل أوي، بلد الكورة!', 'Do Brasil? Que legal, o país do futebol!'],
      }),
      diz('hasan', {
        A1: ['هو أبويا، عم سيد. هو في القهوة.', '«Huwwa abūya, ʿAmm Sayyid. Huwwa fi-l-ʾahwa.» Ele é o meu pai, o ʿAmm Sayyid. Ele está na ahwa.'],
        A2: ['هو أبويا، عم سيد، صاحب القهوة.', 'Ele é o meu pai, o ʿAmm Sayyid, o dono da ahwa.'],
        B1: ['اللي هناك ده أبويا، عم سيد، صاحب القهوة من زمان.', 'Aquele ali é o meu pai, o ʿAmm Sayyid, dono da ahwa há muito tempo.'],
      }),
    ],
    choices: [
      {
        de: 'هو برازيلي؟', pt: 'Ele é brasileiro?', ok: false,
        reply: [diz('hasan', {
          A1: ['لأ، هو مصري. وإنت برازيلي.', '«Laʾ, huwwa maṣri. W inta barazīli.» Não, ele é egípcio. E você é brasileiro.'],
          A2: ['لأ، هو مصري، وأمي مصرية. إنت اللي برازيلي!', 'Não, ele é egípcio, e a minha mãe é egípcia. Brasileiro é você!'],
          B1: ['لأ يا عم، هو مصري وأمي مصرية. البرازيلي هنا إنت!', 'Não, cara, ele é egípcio e a minha mãe é egípcia. O brasileiro aqui é você!'],
        })],
      },
      { // certa: grava a flag que o Sayyid lembra na ahwa (npm run consequencias)
        de: 'أهلا يا حسن! تشرفنا.', pt: 'Olá, Ḥasan! Muito prazer.', ok: true, producoes: ['تشرفنا', 'أهلا يا حسن', 'تشرفنا يا حسن'],
        set: ['hasan:minen'], reward: { xp: 10, friend: 'Ḥasan' }, effect: 'fechar',
        reply: [diz('hasan', {
          A1: ['أهلا بيك! يلا، شاي عند أبويا!', '«Ahlan bīk! Yalla, šāy ʿand abūya!» Bem-vindo! Vamos, chá com o meu pai!'],
          A2: ['أهلا بيك في مصر! يلا، اشرب شاي عند أبويا.', 'Bem-vindo ao Egito! Vamos, tome um chá com o meu pai.'],
          B1: ['أهلا بيك في مصر! يلا، أبويا عامل شاي حلو في القهوة.', 'Bem-vindo ao Egito! Vamos, meu pai faz um chá gostoso na ahwa.'],
        })],
      },
    ],
  }

  return { hasan_minen, hasan_minen_abuya }
}

export const MINEN: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
