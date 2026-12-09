// Missão "O kushari da Hoda" (#561, parte t1 da #559). Gancho: a Hoda (هدى) tem uma barraca de kushari na calçada
// leste da Shari' al-Muizz, em frente à ahwa do ʿAmm Sayyid. O ʿAmm Sayyid serve só chá e café; o kushari é da Hoda.
// O herói pede um prato (عايز طبق كشري، لو سمحت), diz do que gosta (بحب… / مابحبش…) e pede a conta (الحساب لو سمحت).
// Fato real: kushari é arroz, lentilha, macarrão e cebola, prato popular do Egito; a ahwa fica em frente, a oeste.
// Norte: Kallimni Bishweesh, Módulo 10 · tópico 2 (pedir comida: عايز طبق كشري، الحساب لو سمحت), Módulo 9 · tópico 2
// (falar de gostos: بحب… / مابحبش…) e Módulo 7 · tópico 2 (negação ما…ش: مابحبش). Só dados (T-06).
// Flags `hoda:*` ficam na memória da cidade. A Hoda lembra `zeinab:sabil` (a Sitt Zeinab mostrou o caminho ao herói);
// a Zeinab lembra `hoda:kushari`. A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x،
// ص = ṣ، ط = ṭ، ض = ḍ); A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // Pedir comida: o erro plausível é pedir chá (a ahwa do ʿAmm Sayyid fica em frente); a Hoda reformula com a forma
  // certa (عايز طبق كشري، لو سمحت). A curiosidade pergunta o que é o kushari (os ingredientes).
  const hoda_kushari: DialogNode = {
    curriculo: ['arz.can.pedir-comida'],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! أنا هدى.', '«Ahlan ya ḥabībi! Ana Hoda.» Olá, meu querido! Eu sou a Hoda.'],
        A2: ['أهلا يا حبيبي! أنا هدى، صاحبة الكشري.', 'Olá, meu querido! Eu sou a Hoda, a dona do kushari.'],
        B1: ['أهلا يا حبيبي! أنا هدى، بعمل كشري هنا من زمان.', 'Olá, meu querido! Eu sou a Hoda, faço kushari aqui há muito tempo.'],
      }),
      diz('hoda', {
        A1: ['الكشري بتاعي جاهز. عايز إيه؟', '«Il-kušari bitāʿi gāhiz. ʿĀyiz ʾē?» O meu kushari está pronto. O que você quer?'],
        A2: ['الكشري بتاعي جاهز وسخن. عايز إيه؟', 'O meu kushari está pronto e quente. O que você quer?'],
        B1: ['الكشري بتاعي جاهز وسخن، معمول على الأصول. عايز إيه؟', 'O meu kushari está pronto e quente, feito como manda a tradição. O que você quer?'],
      }),
      // consequência mútua: a Sitt Zeinab (zeinab_sabil) mostrou o caminho ao herói.
      diz('hoda', {
        A1: ['زينب قالت لك على الطريق؟ هي عارفة كل حاجة.', '«Zēnab ʾālit lak ʿala ṭ-ṭarīʾ? Hiyya ʿārfa kull ḥāga.» A Zeinab te mostrou o caminho? Ela sabe tudo.'],
        A2: ['زينب قالت لك على الطريق؟ هي عارفة كل حتة هنا.', 'A Zeinab te mostrou o caminho? Ela sabe cada canto aqui.'],
        B1: ['زينب قالت لك على الطريق؟ هي عارفة كل حتة في الشارع، من زمان.', 'A Zeinab te mostrou o caminho? Ela sabe cada canto da rua, há muito tempo.'],
      }, 'zeinab:sabil'),
    ],
    choices: [
      { // errada: pedir chá na barraca de kushari (a ahwa fica em frente); reformula com a forma certa
        de: 'عايز شاي، لو سمحت.', pt: por('«ʿĀyiz šāy, law samaḥt.» Quero chá, por favor.', 'Quero chá, por favor.', 'Quero chá, por favor.'), ok: false,
        reply: [
          diz('hoda', {
            A1: ['الشاي عند عم سيد قدام. أنا عندي كشري!', '«Iš-šāy ʿand ʿAmm Sayyid ʾuddām. Ana ʿandi kušari!» O chá é com o ʿAmm Sayyid, em frente. Eu tenho kushari!'],
            A2: ['الشاي عند عم سيد قدام، في القهوة. أنا عندي كشري!', 'O chá é com o ʿAmm Sayyid, em frente, na ahwa. Eu tenho kushari!'],
            B1: ['الشاي عند عم سيد قدام، في القهوة بتاعته. أنا عندي كشري بس!', 'O chá é com o ʿAmm Sayyid, em frente, na ahwa dele. Eu só tenho kushari!'],
          }),
          diz('hoda', {
            A1: ['قول: عايز طبق كشري، لو سمحت.', '«ʾŪl: ʿāyiz ṭabaʾ kušari, law samaḥt.» Diga: quero um prato de kushari, por favor.'],
            A2: ['قول: عايز طبق كشري، لو سمحت.', 'Diga: quero um prato de kushari, por favor.'],
            B1: ['قول: عايز طبق كشري، لو سمحت.', 'Diga: quero um prato de kushari, por favor.'],
          }),
        ],
      },
      { // certa: pede um prato de kushari (عايز طبق كشري، لو سمحت); a variante feminina عايزة dá produção própria
        de: 'عايز طبق كشري، لو سمحت.', pt: por('«ʿĀyiz ṭabaʾ kušari, law samaḥt.» Quero um prato de kushari, por favor.', 'Quero um prato de kushari, por favor.', 'Quero um prato de kushari, por favor.'),
        ok: true, producoes: ['عايز طبق كشري، لو سمحت.', 'عايز طبق كشري', 'عايزة طبق كشري', 'طبق كشري لو سمحت', 'عايز طبق كشري يا هدى', 'لو سمحت، عايز طبق كشري', 'كشري لو سمحت', 'واحد كشري لو سمحت', 'عايز كشري لو سمحت'], next: 'hoda_kushari_hisab',
        reply: [diz('hoda', {
          A1: ['اتفضل! طبق كشري سخن. بالعافية!', '«Itfaḍḍal! Ṭabaʾ kušari suxun. Bil-ʿāfya!» Aqui está! Um prato de kushari quente. Bom apetite!'],
          A2: ['اتفضل يا حبيبي! طبق كشري سخن. بالعافية!', 'Aqui está, meu querido! Um prato de kushari quente. Bom apetite!'],
          B1: ['اتفضل يا حبيبي! طبق كشري سخن، معمول على الأصول. بالعافية!', 'Aqui está, meu querido! Um prato de kushari quente, feito como manda a tradição. Bom apetite!'],
        })],
      },
      { // curiosidade: o que é o kushari — arroz, lentilha, macarrão e cebola, prato egípcio
        de: 'الكشري ده إيه؟', pt: por('«Il-kušari da ʾē?» O que é este kushari?', 'O que é este kushari?', 'O que é este kushari?'), ok: true, info: true,
        producoes: ['الكشري ده إيه', 'الكشري ده إيه؟', 'إيه الكشري ده', 'يعني إيه كشري', 'يعني إيه الكشري'],
        reply: [diz('hoda', {
          A1: ['رز وعدس ومكرونة وبصل. طبق مصري!', '«Ruzz w-ʿadas w-makrūna w-baṣal. Ṭabaʾ maṣri!» Arroz, lentilha, macarrão e cebola. Um prato egípcio!'],
          A2: ['رز وعدس ومكرونة وبصل. طبق مصري مشهور!', 'Arroz, lentilha, macarrão e cebola. Um prato egípcio famoso!'],
          B1: ['رز وعدس ومكرونة وبصل، وعليه صلصة. طبق مصري مشهور!', 'Arroz, lentilha, macarrão e cebola, com molho por cima. Um prato egípcio famoso!'],
        })],
      },
    ],
  }

  // Falar de gostos + pedir a conta: o erro plausível é dizer que gosta de chá (fora do assunto); a Hoda reformula
  // com a forma certa (بحب الكشري. الحساب لو سمحت). A cena aceita tanto gostar quanto a resposta honesta com negação
  // (مابحبش الكشري), reagindo com naturalidade e seguindo até a conta sem punir (#645). A curiosidade pergunta se é picante.
  const hoda_kushari_hisab: DialogNode = {
    curriculo: ['arz.can.falar-de-gostos', 'arz.gram.negacao-ma-sh', 'arz.can.pedir-comida'],
    lines: [
      diz('hoda', {
        A1: ['أنا بحب الكشري. مابحبش الشاي.', '«Ana baḥibb il-kušari. Mabaḥibbiš iš-šāy.» Eu gosto de kushari. Não gosto de chá.'],
        A2: ['أنا بحب الكشري أوي. مابحبش الشاي.', 'Eu gosto muito de kushari. Não gosto de chá.'],
        B1: ['أنا بحب الكشري أوي، باكله كل يوم. مابحبش الشاي.', 'Eu gosto muito de kushari, como todo dia. Não gosto de chá.'],
      }),
      diz('hoda', {
        A1: ['وإنت؟ بتحب الكشري؟', '«W-inta? Bitḥibb il-kušari?» E você? Gosta de kushari?'],
        A2: ['وإنت يا حبيبي؟ بتحب الكشري؟', 'E você, meu querido? Gosta de kushari?'],
        B1: ['وإنت يا حبيبي؟ بتحب الكشري ولا لأ؟', 'E você, meu querido? Gosta de kushari ou não?'],
      }),
    ],
    choices: [
      { // errada: dizer que gosta de chá (a Hoda perguntou do kushari); reformula com a forma certa
        de: 'بحب شاي.', pt: por('«Baḥibb šāy.» Gosto de chá.', 'Gosto de chá.', 'Gosto de chá.'), ok: false,
        // #572: «بحب الشاي. الحساب لو سمحت» sequestrava a certa (2 de 3 palavras) e «أنا بحب الشاي» não casava com nada
        producoes: ['بحب الشاي', 'أنا بحب الشاي', 'بحب الشاي. الحساب لو سمحت', 'بحب شاي. الحساب لو سمحت'],
        reply: [
          diz('hoda', {
            A1: ['الشاي عند عم سيد! هنا كشري يا حبيبي.', '«Iš-šāy ʿand ʿAmm Sayyid! Hina kušari ya ḥabībi.» O chá é com o ʿAmm Sayyid! Aqui é kushari, meu querido.'],
            A2: ['الشاي عند عم سيد قدام! هنا كشري يا حبيبي.', 'O chá é com o ʿAmm Sayyid, em frente! Aqui é kushari, meu querido.'],
            B1: ['الشاي عند عم سيد قدام في القهوة! هنا كشري يا حبيبي.', 'O chá é com o ʿAmm Sayyid, em frente na ahwa! Aqui é kushari, meu querido.'],
          }),
          diz('hoda', {
            A1: ['قول: بحب الكشري. الحساب لو سمحت.', '«ʾŪl: baḥibb il-kušari. Il-ḥisāb law samaḥt.» Diga: gosto de kushari. A conta, por favor.'],
            A2: ['قول: بحب الكشري. الحساب لو سمحت.', 'Diga: gosto de kushari. A conta, por favor.'],
            B1: ['قول: بحب الكشري. الحساب لو سمحت.', 'Diga: gosto de kushari. A conta, por favor.'],
          }),
        ],
      },
      { // certa: diz que gosta e pede a conta (بحب الكشري. الحساب لو سمحت); grava a flag, fecha com xp + amiga + cultura
        de: 'بحب الكشري. الحساب لو سمحت.', pt: por('«Baḥibb il-kušari. Il-ḥisāb law samaḥt.» Gosto de kushari. A conta, por favor.', 'Gosto de kushari. A conta, por favor.', 'Gosto de kushari. A conta, por favor.'),
        ok: true, producoes: ['بحب الكشري. الحساب لو سمحت.', 'بحب الكشري', 'الحساب لو سمحت', 'أنا بحب الكشري. الحساب لو سمحت', 'بحب الكشري يا هدى. الحساب لو سمحت',
          // #572: a resposta natural a «بتحب الكشري؟» é «أيوه، بحبه» — antes caía na errada do chá (o prefixo بحب)
          'بحبه', 'أيوه بحبه', 'آه بحبه', 'بحبه أوي', 'أيوه بحبه أوي', 'آه بحبه أوي', 'أيوه بحب', 'آه بحب', 'أيوه بحب الكشري', 'الكشري حلو', 'الكشري حلو أوي', 'الحساب كام', 'كام الحساب', 'الحساب كام لو سمحت'],
        set: ['hoda:kushari'], reward: { xp: 10, friend: 'Hoda', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['الحساب عشرين جنيه. شكرا يا حبيبي!', '«Il-ḥisāb ʿišrīn ginēh. Šukran ya ḥabībi!» A conta são vinte libras. Obrigada, meu querido!'],
            A2: ['الحساب عشرين جنيه بس. شكرا يا حبيبي!', 'A conta são só vinte libras. Obrigada, meu querido!'],
            B1: ['الحساب عشرين جنيه بس، رخيص! شكرا يا حبيبي!', 'A conta são só vinte libras, barato! Obrigada, meu querido!'],
          }),
          diz('hoda', {
            A1: ['تعالى تاني! الكشري مستنيك.', '«Taʿāla tāni! Il-kušari mistannīk.» Venha de novo! O kushari te espera.'],
            A2: ['تعالى تاني يا حبيبي! الكشري مستنيك.', 'Venha de novo, meu querido! O kushari te espera.'],
            B1: ['تعالى تاني يا حبيبي! الكشري مستنيك كل يوم.', 'Venha de novo, meu querido! O kushari te espera todo dia.'],
          }),
        ],
      },
      { // certa (honesta, #645): diz que não gosta com a negação مابحبش e segue até a conta, sem punir
        de: 'مابحبش الكشري. الحساب لو سمحت.', pt: por('«Mabaḥibbiš il-kušari. Il-ḥisāb law samaḥt.» Não gosto de kushari. A conta, por favor.', 'Não gosto de kushari. A conta, por favor.', 'Não gosto de kushari. A conta, por favor.'),
        ok: true, producoes: [
          'مابحبش الكشري. الحساب لو سمحت.', 'مابحبش الكشري. الحساب لو سمحت', 'مابحبش الكشري',
          'أنا مابحبش الكشري', 'أنا مابحبش الكشري. الحساب لو سمحت', 'أنا مابحبش الكشري. الحساب لو سمحت.',
          'مابحبش الكشري أوي', 'مابحبش الكشري. الحساب كام', 'لأ، مابحبش الكشري', 'لأ، أنا مابحبش الكشري', 'لأ، مابحبش الكشري. الحساب لو سمحت',
          'ما بحبش الكشري', 'أنا ما بحبش الكشري', 'ما بحبش الكشري. الحساب لو سمحت', 'أنا ما بحبش الكشري. الحساب لو سمحت',
          'مابحبهوش', 'لأ، مابحبهوش', 'أنا مابحبهوش', 'مابحبهوش. الحساب لو سمحت', 'لأ، مابحبهوش. الحساب لو سمحت',
          'مش بحب الكشري', 'أنا مش بحب الكشري', 'مش بحب الكشري. الحساب لو سمحت', 'أنا مش بحب الكشري. الحساب لو سمحت',
        ],
        set: ['hoda:kushari'], reward: { xp: 10, friend: 'Hoda', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['عادي يا حبيبي! الحساب عشرين جنيه. شكرا!', '«ʿĀdi ya ḥabībi! Il-ḥisāb ʿišrīn ginēh. Šukran!» Tudo bem, meu querido! A conta são vinte libras. Obrigada!'],
            A2: ['عادي يا حبيبي، مفيش مشكلة! الحساب عشرين جنيه بس. شكرا!', 'Tudo bem, meu querido, sem problema! A conta são só vinte libras. Obrigada!'],
            B1: ['عادي يا حبيبي، مفيش مشكلة خالص! كل واحد وذوقه. الحساب عشرين جنيه بس، شكرا!', 'Tudo bem, meu querido, sem problema nenhum! Cada um tem o seu gosto. A conta são só vinte libras, obrigada!'],
          }),
          diz('hoda', {
            A1: ['مش كل الناس بتحبه. الشاي عند عم سيد!', '«Miš kull in-nās bitḥibbu. Iš-šāy ʿand ʿAmm Sayyid!» Nem todo mundo gosta dele. O chá é com o ʿAmm Sayyid!'],
            A2: ['مش كل الناس بتحب الكشري. الشاي عند عم سيد قدام، مع السلامة!', 'Nem todo mundo gosta de kushari. O chá está com o ʿAmm Sayyid em frente, tchau!'],
            B1: ['مش كل الناس بتحب الكشري. جرب الشاي عند عم سيد قدام في القهوة، مع السلامة!', 'Nem todo mundo gosta de kushari. Experimente o chá com o ʿAmm Sayyid em frente na ahwa, tchau!'],
          }),
        ],
      },
      { // curiosidade: o kushari é um pouco picante, mas não muito
        de: 'الكشري ده حار؟', pt: por('«Il-kušari da ḥārr?» Este kushari é picante?', 'Este kushari é picante?', 'Este kushari é picante?'), ok: true, info: true,
        producoes: ['الكشري ده حار', 'الكشري ده حار؟', 'الكشري حار'],
        reply: [diz('hoda', {
          A1: ['شوية حار، بس جميل! مش حار أوي.', '«Šuwayya ḥārr, bass gamīl! Miš ḥārr ʾawi.» Um pouco picante, mas gostoso! Não é muito picante.'],
          A2: ['شوية حار، بس جميل! مش حار أوي يا حبيبي.', 'Um pouco picante, mas gostoso! Não é muito picante, meu querido.'],
          B1: ['شوية حار، بس جميل! مش حار أوي، تقدر تاكله.', 'Um pouco picante, mas gostoso! Não é muito picante, você consegue comer.'],
        })],
      },
    ],
  }

  return { hoda_kushari, hoda_kushari_hisab }
}

export const KUSHARI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
