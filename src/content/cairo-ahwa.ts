// Missão "Chá na ahwa do ʿAmm Sayyid" (vault specs/ahwa.md, não acessível no sandbox da #328).
// Gancho: o herói chega à Shari' al-Muizz e o dono da ahwa (o café de rua) oferece chá na porta.
// Fato real: a ahwa é o café popular egípcio; o garçom pergunta شاي ولا قهوة؟ e o ق do Cairo soa como hamza (ʾahwa).
// Norte: Kallimni Bishweesh, Módulo 1 · tópico 1 (cumprimentar e responder, ع/ح, ج = g e ق = ʾ).
// Só dados (T-06). Flags `sayyid:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
// A1: romanização entre «» no começo da glosa; A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })

  // السلام عليكم pede وعليكم السلام: o erro plausível (صباح النور) vem primeiro e é reformulado.
  const sayyid_ahwa: DialogNode = {
    curriculo: ['arz.can.cumprimentar', 'arz.pron.sons-faringais'],
    lines: [
      diz('sayyid', {
        A1: ['السلام عليكم! أهلا يا باشا!', '«Issalāmu ʿalēku! Ahlan ya bāša!» A paz esteja com vocês! Olá, chefe!'],
        A2: ['السلام عليكم! أهلا وسهلا يا باشا!', 'A paz esteja com vocês! Seja bem-vindo, chefe!'],
        B1: ['السلام عليكم يا باشا! أهلا وسهلا في القهوة!', 'A paz esteja com vocês, chefe! Seja bem-vindo à ahwa!'],
      }),
      diz('sayyid', {
        A1: ['إزيك؟', '«Izzayyak?» Tudo bem com você?'],
        A2: ['إزيك؟ عامل إيه؟', 'Tudo bem? Como vai?'],
        B1: ['إزيك يا باشا؟ عامل إيه النهارده؟', 'Tudo bem, chefe? Como vai hoje?'],
      }),
    ],
    choices: [
      { // errada: reformula, nunca trava (T-09)
        de: 'صباح النور!', pt: 'Bom dia! (resposta)', ok: false,
        reply: [diz('sayyid', {
          A1: ['صباح النور؟ لأ. السلام عليكم… وعليكم السلام!', '«Ṣabāḥ in-nūr? Laʾ. Issalāmu ʿalēku… wiʿalēku-ssalām!» Não: “a paz sobre vocês” se responde com “e sobre vocês a paz”!'],
          A2: ['صباح النور ده لـ صباح الخير. السلام عليكم… وعليكم السلام!', 'صباح النور responde a صباح الخير. “A paz sobre vocês” se responde com “e sobre vocês a paz”!'],
          B1: ['صباح النور بنقولها لـ صباح الخير. هنا: السلام عليكم… وعليكم السلام!', 'صباح النور a gente diz para صباح الخير. Aqui: “a paz sobre vocês”… “e sobre vocês a paz”!'],
        })],
      },
      { // certa
        de: 'وعليكم السلام! الحمد لله.', pt: 'E sobre vocês a paz! Tudo bem, graças a Deus.', ok: true,
        producoes: ['وعليكم السلام', 'الحمد لله', 'وعليكم السلام يا عم سيد', 'و عليكم السلام', 'و عليكم السلام يا عم سيد'],
        next: 'sayyid_ahwa_talab',
      },
    ],
  }

  // Pedido na ahwa: ق vira hamza no Cairo (قهوة = ʾahwa). Responder em alemão é o erro de quem chega de Freiburg.
  const sayyid_ahwa_talab: DialogNode = {
    curriculo: ['arz.pron.g-e-hamza-do-cairo'],
    lines: [
      diz('sayyid', {
        A1: ['شاي ولا قهوة؟', '«Šāy walla ʾahwa?» Chá ou café? (ق soa como uma paradinha: ʾahwa)'],
        A2: ['تشرب شاي ولا قهوة؟', 'Você bebe chá ou café?'],
        B1: ['تشرب إيه؟ شاي ولا قهوة؟ القهوة عندي حلوة.', 'O que você bebe? Chá ou café? O meu café é bom.'],
      }),
    ],
    choices: [
      {
        de: 'Kaffee, bitte.', pt: 'Café, por favor. (em alemão)', ok: false,
        reply: [diz('sayyid', {
          A1: ['قهوة؟ قول: قهوة، لو سمحت.', '«ʾAhwa? ʾŪl: ʾahwa, law samaḥt.» Café? Diga: ʾahwa, por favor.'],
          A2: ['آه، قهوة! قول: قهوة، لو سمحت.', 'Ah, café! Diga: café, por favor.'],
          B1: ['آه، عايز قهوة! هنا بنقول: قهوة، لو سمحت.', 'Ah, você quer café! Aqui a gente diz: café, por favor.'],
        })],
      },
      { de: 'شاي، لو سمحت.', pt: 'Chá, por favor.', ok: true, producoes: ['شاي لو سمحت', 'شاي'], next: 'sayyid_ahwa_shai' },
      { de: 'قهوة، لو سمحت.', pt: 'Café, por favor.', ok: true, producoes: ['قهوة لو سمحت', 'قهوة'], next: 'sayyid_ahwa_shai' },
    ],
  }

  // Fecha o dia: o Sayyid lembra o que o filho contou (hasan:minen) e serve. ح de حبيبي e ج de جميل na mesma boca.
  const sayyid_ahwa_shai: DialogNode = {
    curriculo: ['arz.pron.sons-faringais', 'arz.pron.g-e-hamza-do-cairo'],
    lines: [
      diz('sayyid', {
        A1: ['حسن قال: إنت برازيلي! جميل!', '«Ḥasan ʾāl: inta barazīli! Gamīl!» O Ḥasan disse: você é brasileiro! Que legal!'],
        A2: ['ابني حسن قال إنك برازيلي. جميل!', 'O meu filho Ḥasan disse que você é brasileiro. Que legal!'],
        B1: ['ابني حسن قالي إنك من البرازيل. جميل أوي!', 'O meu filho Ḥasan me contou que você é do Brasil. Que legal!'],
      }, 'hasan:minen'),
      diz('sayyid', {
        A1: ['اتفضل يا حبيبي!', '«Itfaḍḍal ya ḥabībi!» Aqui está, meu querido!'],
        A2: ['اتفضل يا حبيبي! بالهنا.', 'Aqui está, meu querido! Bom proveito.'],
        B1: ['اتفضل يا حبيبي، بالهنا والشفا.', 'Aqui está, meu querido. Bom proveito e saúde.'],
      }),
    ],
    choices: [
      { // certa: grava a flag que o Ḥasan lembra no reencontro (npm run consequencias)
        de: 'شكرا يا عم سيد!', pt: 'Obrigado, tio Sayyid!', ok: true, producoes: ['شكرا', 'شكرا يا عم سيد', 'متشكر', 'شكرا، جميل'],
        cost: 150, reward: { item: 'shai', xp: 10, friend: 'ʿAmm Sayyid' },
        set: ['sayyid:ahwa'], effect: 'fim',
      },
    ],
  }

  return { sayyid_ahwa, sayyid_ahwa_talab, sayyid_ahwa_shai }
}

export const AHWA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
