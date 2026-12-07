// Missão "As bananas da Nadia" (vault specs/souk.md, não acessível no sandbox da #483).
// Gancho: a Nadia tem uma banca de frutas na calçada leste, em frente ao Complexo de Qalawun; o herói compra um quilo
// de bananas e pergunta o preço. Fato real: no Cairo o preço se pergunta com بكام e a moeda é o جنيه (libra egípcia);
// querer se diz com عايز (mulher: عايزة). Norte: Kallimni Bishweesh, Módulo 4 (perguntar preço بكام / غالي / جنيه,
// comprar no mercado عايز… / كيلو, querer عايز / عايزة).
// Só dados (T-06). Flags `nadia:*` ficam na memória da cidade; a Salma lembra `nadia:souk`.
// A Nadia lembra `karim:raqam` (o Karim contou que o herói vai voltar lá amanhã).
// A1: romanização entre «» no começo da glosa; A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // O que o herói quer? O erro plausível é pedir chá (شاي) como na ahwa; a Nadia reformula com عايز كيلو موز.
  const nadia_souk: DialogNode = {
    curriculo: ['arz.can.fazer-compras-no-mercado', 'arz.gram.aayiz'],
    lines: [
      diz('nadia', {
        A1: ['أهلا يا حبيبي! عايز إيه؟', '«Ahlan ya ḥabībi! ʿĀyiz ʾē?» Bem-vindo, meu querido! O que você quer?'],
        A2: ['أهلا يا حبيبي! عايز إيه؟ عندي موز وبلح.', 'Bem-vindo, meu querido! O que você quer? Tenho bananas e tâmaras.'],
        B1: ['أهلا يا حبيبي! عايز إيه؟ عندي موز وبلح جميل أوي.', 'Bem-vindo, meu querido! O que você quer? Tenho bananas e tâmaras ótimas.'],
      }),
      // consequência: o Karim (karim_raqam) contou que o herói vai voltar lá amanhã
      diz('nadia', {
        A1: ['كريم قالي إنك حترجع له بكرة.', '«Karīm ʾalli innak ḥatirgaʿlu bukra.» O Karim me disse que você vai voltar lá amanhã.'],
        A2: ['كريم قالي إنك حترجع له بكرة. هو شاطر!', 'O Karim me disse que você vai voltar lá amanhã. Ele é bom!'],
        B1: ['كريم قالي إنك حترجع له بكرة عشان التليفون. هو شاطر أوي!', 'O Karim me disse que você vai voltar lá amanhã por causa do celular. Ele é muito bom!'],
      }, 'karim:raqam'),
    ],
    choices: [
      { // errada: pedir chá como na ahwa; reformula com a forma certa (عايز كيلو موز)
        de: 'شاي، لو سمحت.', pt: por('«Šāy, law samaḥt.» Chá, por favor.', 'Chá, por favor.', 'Chá, por favor.'), ok: false,
        reply: [
          diz('nadia', {
            A1: ['شاي؟ دي مش قهوة يا حبيبي!', '«Šāy? Di miš ʾahwa ya ḥabībi!» Chá? Aqui não é a ahwa, meu querido!'],
            A2: ['شاي؟ دي مش قهوة يا حبيبي! أنا عندي موز وبلح.', 'Chá? Aqui não é a ahwa, meu querido! Eu tenho bananas e tâmaras.'],
            B1: ['شاي؟ دي مش قهوة يا حبيبي! أنا عندي موز وبلح هنا.', 'Chá? Aqui não é a ahwa, meu querido! Eu tenho bananas e tâmaras aqui.'],
          }),
          diz('nadia', {
            A1: ['عندي موز وبلح. قول: عايز كيلو موز.', '«ʿAndi mōz wi balaḥ. ʾŪl: ʿāyiz kīlu mōz.» Tenho bananas e tâmaras. Diga: quero um quilo de bananas.'],
            A2: ['قول: عايز كيلو موز، لو سمحت.', 'Diga: quero um quilo de bananas, por favor.'],
            B1: ['قول: عايز كيلو موز، لو سمحت.', 'Diga: quero um quilo de bananas, por favor.'],
          }),
        ],
      },
      { // certa: diz o que quer (عايز كيلو موز); a variante عايزة (mulher) dá produção própria
        de: 'عايز كيلو موز، لو سمحت.', pt: por('«ʿĀyiz kīlu mōz, law samaḥt.» Quero um quilo de bananas, por favor.', 'Quero um quilo de bananas, por favor.', 'Quero um quilo de bananas, por favor.'),
        ok: true, producoes: ['عايز كيلو موز', 'كيلو موز لو سمحت', 'عايزة كيلو موز', 'عايز كيلو موز لو سمحت'], next: 'nadia_souk_hisab',
      },
      { // curiosidade: o que é o بلح (إيه ده, reencontro com a Salma)
        de: 'إيه ده؟ بلح؟', pt: por('«ʾĒ da? Balaḥ?» O que é isso? Tâmaras?', 'O que é isso? Tâmaras?', 'O que é isso? Tâmaras?'), ok: true, info: true,
        reply: [diz('nadia', {
          A1: ['آه، ده بلح مصري. جميل!', '«Āh, da balaḥ maṣri. Gamīl!» Sim, são tâmaras egípcias. Que legal!'],
          A2: ['آه، ده بلح مصري. بلح حلو أوي.', 'Sim, são tâmaras egípcias. Tâmaras muito doces.'],
          B1: ['آه، ده بلح مصري من عندنا. بلح حلو أوي.', 'Sim, são tâmaras egípcias daqui. Tâmaras muito doces.'],
        })],
      },
    ],
  }

  // Quanto custa? O erro plausível é reclamar caro (غالي) antes de ouvir o preço; a Nadia reformula com بكام الكيلو.
  const nadia_souk_hisab: DialogNode = {
    curriculo: ['arz.can.perguntar-preco'],
    lines: [
      diz('nadia', {
        A1: ['الموز جميل أوي النهارده!', '«Il-mōz gamīl ʾawi innaharda!» As bananas estão ótimas hoje!'],
        A2: ['الموز جميل أوي النهارده! خد يا حبيبي.', 'As bananas estão ótimas hoje! Pegue, meu querido.'],
        B1: ['الموز جميل أوي النهارده! خد يا حبيبي، كيلو موز جميل.', 'As bananas estão ótimas hoje! Pegue, meu querido, um quilo de bananas boas.'],
      }),
      diz('nadia', {
        A1: ['كل حاجة بالجنيه هنا.', '«Kull ḥāga bil-ginēh hina.» Tudo aqui é em libras.'],
        A2: ['كل حاجة بالجنيه هنا، مش بالدولار.', 'Tudo aqui é em libras, não em dólares.'],
        B1: ['كل حاجة بالجنيه هنا يا حبيبي، مش بالدولار.', 'Tudo aqui é em libras, meu querido, não em dólares.'],
      }),
    ],
    choices: [
      { // errada: reclamar caro antes de ouvir o preço; reformula com a forma certa (بكام الكيلو)
        de: 'غالي أوي!', pt: por('«Ġāli ʾawi!» Caro demais!', 'Caro demais!', 'Caro demais!'), ok: false,
        reply: [diz('nadia', {
          A1: ['غالي؟ لسه ما سمعتش السعر! اسأل: بكام الكيلو؟', '«Ġāli? Lissa ma-smiʿtiš is-siʿr! Isʾal: bikām il-kīlu?» Caro? Você ainda não ouviu o preço! Pergunte: quanto é o quilo?'],
          A2: ['غالي؟ لسه ما سمعتش السعر! اسأل: بكام الكيلو؟', 'Caro? Você ainda não ouviu o preço! Pergunte: quanto é o quilo?'],
          B1: ['غالي؟ لسه ما سمعتش السعر يا حبيبي! اسأل: بكام الكيلو؟', 'Caro? Você ainda não ouviu o preço, meu querido! Pergunte: quanto é o quilo?'],
        })],
      },
      { // certa: pergunta o preço (بكام الكيلو); ela responde e fecha a venda com xp + amiga + cultura
        de: 'بكام الكيلو؟', pt: por('«Bikām il-kīlu?» Quanto é o quilo?', 'Quanto é o quilo?', 'Quanto é o quilo?'),
        ok: true, producoes: ['بكام الكيلو', 'بكام', 'الكيلو بكام', 'بكام الكيلو يا نادية'],
        set: ['nadia:souk'], reward: { xp: 10, friend: 'Nadia', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('nadia', {
            A1: ['الكيلو بعشرين جنيه. مش غالي!', '«Il-kīlu bi-ʿišrīn ginēh. Miš ġāli!» O quilo é vinte libras. Não é caro!'],
            A2: ['الكيلو بعشرين جنيه بس. مش غالي!', 'O quilo é só vinte libras. Não é caro!'],
            B1: ['الكيلو بعشرين جنيه بس يا حبيبي. مش غالي!', 'O quilo é só vinte libras, meu querido. Não é caro!'],
          }),
          diz('nadia', {
            A1: ['خد يا حبيبي. عشرين جنيه. شكرا!', '«Xud ya ḥabībi. ʿIšrīn ginēh. Šukran!» Pegue, meu querido. São vinte libras. Obrigada!'],
            A2: ['خد الموز يا حبيبي. عشرين جنيه. شكرا!', 'Pegue as bananas, meu querido. São vinte libras. Obrigada!'],
            B1: ['خد الموز يا حبيبي. عشرين جنيه. شكرا، وتعالى تاني!', 'Pegue as bananas, meu querido. São vinte libras. Obrigada, e volte sempre!'],
          }),
        ],
      },
      { // curiosidade: as bananas são daqui? (reencontro com مصري e جميل)
        de: 'الموز ده مصري؟', pt: por('«Il-mōz da maṣri?» Estas bananas são egípcias?', 'Estas bananas são egípcias?', 'Estas bananas são egípcias?'), ok: true, info: true,
        reply: [diz('nadia', {
          A1: ['آه، موز مصري. جميل!', '«Āh, mōz maṣri. Gamīl!» Sim, bananas egípcias. Que legal!'],
          A2: ['آه، موز مصري من عندنا. جميل!', 'Sim, bananas egípcias daqui. Que legal!'],
          B1: ['آه، موز مصري من عندنا. بلح وموز، كله مصري!', 'Sim, bananas egípcias daqui. Tâmaras e bananas, tudo egípcio!'],
        })],
      },
    ],
  }

  return { nadia_souk, nadia_souk_hisab }
}

export const SOUK: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
