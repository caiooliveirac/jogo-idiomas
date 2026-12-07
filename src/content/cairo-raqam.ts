// Missão "O número do Karim" (vault specs/raqam.md, não acessível no sandbox da #483).
// Gancho: o Karim conserta celulares na calçada oeste, rumo ao Sabil-Kuttab de Katkhuda; o herói deixa o celular para
// conserto, dá o número do telefone e marca a hora de voltar. Fato real: os números se dizem واحد اتنين تلاتة… e a hora
// se pergunta com الساعة كام؛ cam (كام) serve para número, hora e preço. Norte: Kallimni Bishweesh, Módulo 3
// (dar números رقم / واحد اتنين تلاتة, marcar horário الساعة كام / الساعة تلاتة ونص, كام).
// Só dados (T-06). Flags `karim:*` ficam na memória da cidade; a Nadia lembra `karim:raqam`.
// O Karim lembra `salma:shanta` (a Salma contou que o herói a ajudou com a bolsa).
// A1: romanização entre «» no começo da glosa; A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // O número do telefone: o erro plausível é responder com a hora (الساعة تلاتة ونص); o Karim reformula com رقمي واحد اتنين تلاتة.
  const karim_raqam: DialogNode = {
    curriculo: ['arz.can.dar-numeros', 'arz.gram.kam'],
    lines: [
      diz('karim', {
        A1: ['أهلا يا حبيبي! أنا كريم، بصلح تليفونات.', '«Ahlan ya ḥabībi! Ana Karīm, baṣallaḥ tilifōnāt.» Bem-vindo, meu querido! Eu sou o Karim, conserto celulares.'],
        A2: ['أهلا يا حبيبي! أنا كريم، بصلح تليفونات هنا.', 'Bem-vindo, meu querido! Eu sou o Karim, conserto celulares aqui.'],
        B1: ['أهلا يا حبيبي! أنا كريم، بصلح تليفونات هنا جنب السبيل.', 'Bem-vindo, meu querido! Eu sou o Karim, conserto celulares aqui perto do sabil.'],
      }),
      diz('karim', {
        A1: ['رقم تليفونك كام، لو سمحت؟', '«Raʾam tilifōnak kām, law samaḥt?» Qual é o número do seu celular, por favor?'],
        A2: ['رقم تليفونك كام، لو سمحت؟ عشان أكلمك.', 'Qual é o número do seu celular, por favor? Para eu te ligar.'],
        B1: ['رقم تليفونك كام، لو سمحت؟ عشان أكلمك لما يخلص.', 'Qual é o número do seu celular, por favor? Para eu te ligar quando ficar pronto.'],
      }),
      // consequência: a Salma (salma_shanta) contou que o herói a ajudou com a bolsa
      diz('karim', {
        A1: ['سلمى قالت إنك ساعدتها. شكرا!', '«Salma ʾālit innak sāʿidtaha. Šukran!» A Salma disse que você a ajudou. Obrigado!'],
        A2: ['سلمى قالت إنك ساعدتها في الشنطة. شكرا!', 'A Salma disse que você a ajudou com a bolsa. Obrigado!'],
        B1: ['سلمى قالت إنك ساعدتها ترجع الشنطة لعم سيد. شكرا!', 'A Salma disse que você a ajudou a devolver a bolsa para o ʿAmm Sayyid. Obrigado!'],
      }, 'salma:shanta'),
    ],
    choices: [
      { // errada: responder com a hora em vez do número; reformula com a forma certa (رقمي واحد اتنين تلاتة)
        de: 'الساعة تلاتة ونص.', pt: por('«Issāʿa talāta w nuṣṣ.» Às três e meia.', 'Às três e meia.', 'Às três e meia.'), ok: false,
        reply: [
          diz('karim', {
            A1: ['ده وقت، مش رقم!', '«Da waʾt, miš raʾam!» Isso é uma hora, não um número!'],
            A2: ['ده وقت، مش رقم! أنا عايز رقم تليفونك.', 'Isso é uma hora, não um número! Eu quero o número do seu celular.'],
            B1: ['ده وقت، مش رقم! أنا عايز رقم تليفونك عشان أكلمك.', 'Isso é uma hora, não um número! Eu quero o número do seu celular para te ligar.'],
          }),
          diz('karim', {
            A1: ['قول: رقمي واحد اتنين تلاتة.', '«ʾŪl: raʾami wāḥid itnēn talāta.» Diga: meu número é um dois três.'],
            A2: ['قول: رقمي واحد اتنين تلاتة.', 'Diga: meu número é um dois três.'],
            B1: ['قول: رقمي واحد اتنين تلاتة.', 'Diga: meu número é um dois três.'],
          }),
        ],
      },
      { // certa: dá o número (رقمي واحد اتنين تلاتة…); a variante رقمي هو… dá produção própria
        de: 'رقمي واحد اتنين تلاتة أربعة خمسة.', pt: por('«Raʾami wāḥid itnēn talāta arbaʿa xamsa.» Meu número é um dois três quatro cinco.', 'Meu número é um dois três quatro cinco.', 'Meu número é um dois três quatro cinco.'),
        ok: true, producoes: ['رقمي واحد اتنين تلاتة', 'واحد اتنين تلاتة', 'رقمي هو واحد اتنين تلاتة', 'رقمي واحد اتنين تلاتة أربعة خمسة'], next: 'karim_raqam_waqt',
      },
      { // curiosidade: quando o celular fica pronto (preview do horário)
        de: 'التليفون جاهز إمتى؟', pt: por('«It-tilifōn gāhiz ʾimta?» Quando o celular fica pronto?', 'Quando o celular fica pronto?', 'Quando o celular fica pronto?'), ok: true, info: true,
        reply: [diz('karim', {
          A1: ['بكرة بعد الظهر. تعالى!', '«Bukra baʿd iḍ-ḍuhr. Taʿāla!» Amanhã à tarde. Venha!'],
          A2: ['بكرة بعد الظهر. تعالى في الميعاد.', 'Amanhã à tarde. Venha no horário.'],
          B1: ['بكرة بعد الظهر. تعالى في الميعاد، لو سمحت.', 'Amanhã à tarde. Venha no horário, por favor.'],
        })],
      },
    ],
  }

  // Marcar a hora de voltar: o erro plausível é responder com o número (واحد اتنين تلاتة); o Karim reformula com الساعة تلاتة ونص.
  const karim_raqam_waqt: DialogNode = {
    curriculo: ['arz.can.marcar-horario', 'arz.gram.kam'],
    lines: [
      diz('karim', {
        A1: ['كويس، رقمك عندي.', '«Kwayyis, raʾamak ʿandi.» Bom, seu número está comigo.'],
        A2: ['كويس، رقمك عندي. حأكلمك لما يخلص.', 'Bom, seu número está comigo. Vou te ligar quando ficar pronto.'],
        B1: ['كويس، رقمك عندي. حأكلمك لما التليفون يخلص.', 'Bom, seu número está comigo. Vou te ligar quando o celular ficar pronto.'],
      }),
      diz('karim', {
        A1: ['تيجي بكرة الساعة كام؟', '«Tīgi bukra issāʿa kām?» Você vem amanhã a que horas?'],
        A2: ['تيجي بكرة الساعة كام؟ عشان أبقى مستنيك.', 'Você vem amanhã a que horas? Para eu te esperar.'],
        B1: ['تيجي بكرة الساعة كام؟ عشان أبقى مستنيك هنا.', 'Você vem amanhã a que horas? Para eu te esperar aqui.'],
      }),
    ],
    choices: [
      { // errada: responder com o número em vez da hora; reformula com a forma certa (الساعة تلاتة ونص)
        de: 'واحد اتنين تلاتة.', pt: por('«Wāḥid itnēn talāta.» Um dois três.', 'Um dois três.', 'Um dois três.'), ok: false,
        reply: [diz('karim', {
          A1: ['ده رقم، مش وقت! قول: الساعة تلاتة ونص.', '«Da raʾam, miš waʾt! ʾŪl: issāʿa talāta w nuṣṣ.» Isso é um número, não uma hora! Diga: às três e meia.'],
          A2: ['ده رقم، مش وقت! قول: الساعة تلاتة ونص.', 'Isso é um número, não uma hora! Diga: às três e meia.'],
          B1: ['ده رقم، مش وقت يا حبيبي! قول: الساعة تلاتة ونص.', 'Isso é um número, não uma hora, meu querido! Diga: às três e meia.'],
        })],
      },
      { // certa: marca a hora (الساعة تلاتة ونص); grava a flag que a Nadia lembra, fecha com xp + amigo + cultura
        de: 'الساعة تلاتة ونص.', pt: por('«Issāʿa talāta w nuṣṣ.» Às três e meia.', 'Às três e meia.', 'Às três e meia.'),
        ok: true, producoes: ['الساعة تلاتة ونص', 'تلاتة ونص', 'حأجي الساعة تلاتة ونص', 'الساعة تلاتة ونص يا كريم'],
        set: ['karim:raqam'], reward: { xp: 10, friend: 'Karim', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [diz('karim', {
          A1: ['تمام يا حبيبي! شكرا. سلام!', '«Tamām ya ḥabībi! Šukran. Salām!» Combinado, meu querido! Obrigado. Tchau!'],
          A2: ['تمام يا حبيبي! شكرا. أبقى مستنيك.', 'Combinado, meu querido! Obrigado. Vou te esperar.'],
          B1: ['تمام يا حبيبي! شكرا. أبقى مستنيك هنا بكرة.', 'Combinado, meu querido! Obrigado. Vou te esperar aqui amanhã.'],
        })],
      },
      { // curiosidade: que horas são agora (الساعة كام, reencontro)
        de: 'الساعة كام دلوقتي؟', pt: por('«Issāʿa kām dilwaʾti?» Que horas são agora?', 'Que horas são agora?', 'Que horas são agora?'), ok: true, info: true,
        reply: [diz('karim', {
          A1: ['الساعة اتنين ونص.', '«Issāʿa itnēn w nuṣṣ.» São duas e meia.'],
          A2: ['الساعة اتنين ونص. لسه بدري.', 'São duas e meia. Ainda é cedo.'],
          B1: ['الساعة اتنين ونص. والتليفون يخلص بكرة.', 'São duas e meia. E o celular fica pronto amanhã.'],
        })],
      },
    ],
  }

  return { karim_raqam, karim_raqam_waqt }
}

export const RAQAM: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
