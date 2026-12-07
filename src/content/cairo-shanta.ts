// Missão "A bolsa do ʿAmm Sayyid" (vault specs/shanta.md, não acessível no sandbox da #483).
// Gancho: a Salma achou uma bolsa no banco ao norte da ahwa e quer devolver ao dono; o herói ajuda a dizer de quem é.
// Fato real: a posse em egípcio se diz com بتاع / بتاعة (+ sufixos: بتاعي = meu, بتاعتك = teu); o livro e o caderno
// dentro da bolsa são do ʿAmm Sayyid, o dono da ahwa. norte: Kallimni Bishweesh, Módulo 2 (nomear objetos إيه ده / ده كتاب,
// demonstrativos ده / دي, pertences بتاع مين / بتاعي, posse بتاع / بتاعة).
// Só dados (T-06). Flags `salma:*` ficam na memória da cidade; o Karim lembra `salma:shanta`.
// A Salma lembra `nadia:souk` (a Nadia contou das bananas) e `sayyid:ahwa` (o chá que o herói tomou com o Sayyid).
// A1: romanização entre «» no começo da glosa; A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // De quem é a bolsa? O erro plausível é ficar com ela (آه، بتاعي); a Salma reformula com مش بتاعي.
  const salma_shanta: DialogNode = {
    curriculo: ['arz.can.falar-de-pertences', 'arz.gram.bitaa'],
    lines: [
      diz('salma', {
        A1: ['لو سمحت يا حبيبي! الشنطة دي بتاعتك؟', '«Law samaḥt ya ḥabībi! Iš-šanṭa di bitāʿtak?» Desculpa, meu querido! Esta bolsa é sua?'],
        A2: ['لو سمحت يا حبيبي! الشنطة دي بتاعتك ولا لأ؟', 'Desculpa, meu querido! Esta bolsa é sua ou não?'],
        B1: ['لو سمحت يا حبيبي! الشنطة دي بتاعتك ولا بتاعة حد تاني؟', 'Desculpa, meu querido! Esta bolsa é sua ou de outra pessoa?'],
      }),
      diz('salma', {
        A1: ['لقيتها جنب القهوة.', '«Laʾētha gamb il-ʾahwa.» Achei ela perto da ahwa.'],
        A2: ['لقيتها جنب القهوة، على الدكة.', 'Achei ela perto da ahwa, no banco.'],
        B1: ['لقيتها جنب القهوة، على الدكة اللي هناك.', 'Achei ela perto da ahwa, no banco ali.'],
      }),
      // consequência: a Nadia (nadia_souk) contou que o herói comprou bananas dela
      diz('salma', {
        A1: ['نادية قالت إنك عايز موز. جميل!', '«Nadia ʾālit innak ʿāyiz mōz. Gamīl!» A Nadia disse que você quer bananas. Que legal!'],
        A2: ['نادية قالتلي إنك عايز موز. هي عندها موز جميل!', 'A Nadia me disse que você quer bananas. Ela tem bananas boas!'],
        B1: ['نادية قالتلي إنك اشتريت موز منها. الموز بتاعها جميل أوي!', 'A Nadia me disse que você comprou bananas dela. As bananas dela são ótimas!'],
      }, 'nadia:souk'),
    ],
    choices: [
      { // errada: ficar com a bolsa; reformula com a forma certa (مش بتاعي)
        de: 'آه، بتاعي.', pt: por('«Āh, bitāʿi.» Sim, é minha.', 'Sim, é minha.', 'Sim, é minha.'), ok: false,
        reply: [
          diz('salma', {
            A1: ['بتاعك؟ لأ، دي بتاعة عم سيد.', '«Bitāʿak? Laʾ, di bitāʿit ʿAmm Sayyid.» Sua? Não, é do ʿAmm Sayyid.'],
            A2: ['بتاعك؟ لأ يا حبيبي، دي بتاعة عم سيد، صاحب القهوة.', 'Sua? Não, meu querido, é do ʿAmm Sayyid, o dono da ahwa.'],
            B1: ['بتاعك؟ لأ يا حبيبي، دي بتاعة عم سيد، صاحب القهوة من زمان.', 'Sua? Não, meu querido, é do ʿAmm Sayyid, dono da ahwa há muito tempo.'],
          }),
          diz('salma', {
            A1: ['قول: لأ، مش بتاعي.', '«ʾŪl: laʾ, miš bitāʿi.» Diga: não, não é minha.'],
            A2: ['قول: لأ، مش بتاعي. بتاعة مين؟', 'Diga: não, não é minha. De quem é?'],
            B1: ['قول: لأ، مش بتاعي. بتاعة مين؟', 'Diga: não, não é minha. De quem é?'],
          }),
        ],
      },
      { // certa: devolve a pergunta; grava nada aqui (o done vem no fim do kitab)
        de: 'لأ، مش بتاعي. بتاعة مين؟', pt: por('«Laʾ, miš bitāʿi. Bitāʿit mīn?» Não, não é minha. De quem é?', 'Não, não é minha. De quem é?', 'Não, não é minha. De quem é?'),
        ok: true, producoes: ['مش بتاعي', 'دي مش بتاعي', 'لأ مش بتاعي', 'مش بتاعي بتاعة مين'], next: 'salma_shanta_kitab',
      },
      { // curiosidade: o que tem dentro da bolsa (إيه ده, reencontro com a Nadia)
        de: 'إيه ده جوه؟', pt: por('«ʾĒ da guwwa?» O que tem dentro?', 'O que tem dentro?', 'O que tem dentro?'), ok: true, info: true,
        reply: [diz('salma', {
          A1: ['فيه كتاب وكراسة. بص!', '«Fī kitāb wi karrāsa. Buṣṣ!» Tem um livro e um caderno. Olha!'],
          A2: ['فيه كتاب وكراسة جوه الشنطة.', 'Tem um livro e um caderno dentro da bolsa.'],
          B1: ['فيه كتاب وكراسة جوه الشنطة. تعالى بص!', 'Tem um livro e um caderno dentro da bolsa. Venha ver!'],
        })],
      },
    ],
  }

  // Nomear o que tem dentro: إيه ده؟ ده كتاب! و دي كراسة. O livro é do Sayyid; o herói diz de quem é.
  const salma_shanta_kitab: DialogNode = {
    curriculo: ['arz.can.nomear-objetos', 'arz.gram.da-di', 'arz.can.falar-de-pertences', 'arz.gram.bitaa'],
    lines: [
      diz('salma', {
        A1: ['بص! إيه ده؟ ده كتاب!', '«Buṣṣ! ʾĒ da? Da kitāb!» Olha! O que é isso? É um livro!'],
        A2: ['بص! إيه ده؟ ده كتاب قديم.', 'Olha! O que é isso? É um livro velho.'],
        B1: ['بص! إيه ده؟ ده كتاب قديم، مكتوب بالعربي.', 'Olha! O que é isso? É um livro velho, escrito em árabe.'],
      }),
      diz('salma', {
        A1: ['ودي كراسة. الكتاب ده بتاع مين؟', '«Wi di karrāsa. Il-kitāb da bitāʿ mīn?» E este é um caderno. De quem é este livro?'],
        A2: ['ودي كراسة صغيرة. الكتاب ده بتاع مين؟', 'E este é um caderno pequeno. De quem é este livro?'],
        B1: ['ودي كراسة كمان. الكتاب ده بتاع مين؟', 'E este é um caderno também. De quem é este livro?'],
      }),
      // consequência: o ʿAmm Sayyid (sayyid_ahwa) contou que o herói sentou na ahwa e o cumprimentou em árabe.
      // (#500) Nada de "brasileiro" nem "chá": o herói pode pedir قهوة e só vira "brasileiro" para o Sayyid com hasan:minen.
      // O que sayyid:ahwa garante: passou pela ahwa e respondeu وعليكم السلام.
      diz('salma', {
        A1: ['عم سيد قالي إنك كنت في القهوة. جميل!', '«ʿAmm Sayyid ʾalli innak kunt fil-ʾahwa. Gamīl!» O ʿAmm Sayyid me disse que você esteve na ahwa. Que legal!'],
        A2: ['عم سيد قالي إنك قعدت عنده في القهوة. جميل!', 'O ʿAmm Sayyid me disse que você sentou na ahwa dele. Que legal!'],
        B1: ['عم سيد قالي إنك قعدت عنده في القهوة وسلمت عليه بالعربي.', 'O ʿAmm Sayyid me disse que você sentou na ahwa dele e o cumprimentou em árabe.'],
      }, 'sayyid:ahwa'),
    ],
    choices: [
      { // errada: ficar com o livro; reformula com a forma certa (ده كتاب بتاع عم سيد)
        de: 'ده بتاعي!', pt: por('«Da bitāʿi!» É meu!', 'É meu!', 'É meu!'), ok: false,
        reply: [
          diz('salma', {
            A1: ['بتاعك؟ لأ يا حبيبي!', '«Bitāʿak? Laʾ ya ḥabībi!» Seu? Não, meu querido!'],
            A2: ['بتاعك؟ لأ يا حبيبي، ده كتاب عم سيد.', 'Seu? Não, meu querido, é um livro do ʿAmm Sayyid.'],
            B1: ['بتاعك؟ لأ يا حبيبي، ده كتاب عم سيد، صاحب القهوة.', 'Seu? Não, meu querido, é um livro do ʿAmm Sayyid, o dono da ahwa.'],
          }),
          diz('salma', {
            A1: ['قول: ده كتاب بتاع عم سيد.', '«ʾŪl: da kitāb bitāʿ ʿAmm Sayyid.» Diga: é um livro do ʿAmm Sayyid.'],
            A2: ['قول: ده كتاب بتاع عم سيد.', 'Diga: é um livro do ʿAmm Sayyid.'],
            B1: ['قول: ده كتاب بتاع عم سيد.', 'Diga: é um livro do ʿAmm Sayyid.'],
          }),
        ],
      },
      { // certa: diz de quem é o livro; grava a flag que o Karim lembra, fecha com xp + amiga + cultura
        de: 'ده كتاب بتاع عم سيد.', pt: por('«Da kitāb bitāʿ ʿAmm Sayyid.» É um livro do ʿAmm Sayyid.', 'É um livro do ʿAmm Sayyid.', 'É um livro do ʿAmm Sayyid.'),
        ok: true, producoes: ['ده كتاب بتاع عم سيد', 'الكتاب ده بتاع عم سيد', 'ده كتاب عم سيد', 'كتاب بتاع عم سيد',
          // (#500) sem كتاب e/ou sem عم: o prefixo بتاع puxava para a errada ده بتاعي! no matchChoice
          'ده بتاع عم سيد', 'بتاع عم سيد', 'ده بتاع سيد', 'بتاع سيد', 'ده كتاب سيد'],
        set: ['salma:shanta'], reward: { xp: 10, friend: 'Salma', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [diz('salma', {
          A1: ['جميل! شكرا يا حبيبي. يلا نرجعها لعم سيد.', '«Gamīl! Šukran ya ḥabībi. Yalla nraggaʿha li-ʿAmm Sayyid.» Que legal! Obrigada, meu querido. Vamos devolver para o ʿAmm Sayyid.'],
          A2: ['جميل! شكرا يا حبيبي. يلا نرجع الشنطة لعم سيد.', 'Que legal! Obrigada, meu querido. Vamos devolver a bolsa para o ʿAmm Sayyid.'],
          B1: ['جميل أوي! شكرا يا حبيبي. يلا نرجع الشنطة لعم سيد في القهوة.', 'Muito legal! Obrigada, meu querido. Vamos devolver a bolsa para o ʿAmm Sayyid na ahwa.'],
        })],
      },
      { // curiosidade: de quem é o caderno (بتاعة, reencontro)
        de: 'الكراسة دي بتاعة مين؟', pt: por('«Il-karrāsa di bitāʿit mīn?» De quem é este caderno?', 'De quem é este caderno?', 'De quem é este caderno?'), ok: true, info: true,
        reply: [diz('salma', {
          A1: ['دي بتاعة عم سيد برضه.', '«Di bitāʿit ʿAmm Sayyid barḍu.» É do ʿAmm Sayyid também.'],
          A2: ['دي بتاعة عم سيد برضه. هو بيكتب فيها.', 'É do ʿAmm Sayyid também. Ele escreve nela.'],
          B1: ['دي بتاعة عم سيد برضه. بيكتب فيها كل يوم.', 'É do ʿAmm Sayyid também. Ele escreve nela todo dia.'],
        })],
      },
    ],
  }

  return { salma_shanta, salma_shanta_kitab }
}

export const SHANTA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
