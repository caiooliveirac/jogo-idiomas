// Missão "O táxi do Omar" (#628, parte t1 da #627). Gancho: o Omar (عمر) é motorista de táxi e despachante de
// passagens de trem na entrada sul do Suq al-Sagha (سوق الصاغة), logo depois do arco sul, a poucos passos da
// estação Masr (محطة مصر). O herói pede serviço (عايز أروح المحطة، وتذكرة لو سمحت) ouvindo o futuro com حـ
// (حتروح / حروح) e depois troca rotina diária (كل يوم باصحى بدري وبشرب شاي — بـ + presente habitual).
// Fato real: o Suq al-Sagha fica nos quarteirões leste (x = 18,5..25,5), ligado pela faixa sul à estação Masr;
// de lá saem trens diários para Alexandria e Luxor.
// Norte: Kallimni Bishweesh, Módulo 10 · tópico 1 (pedir serviço: عايز أروح…، تذكرة + futuro com حـ) e Módulo 7 ·
// tópico 1 (falar de hábitos: كل يوم، باصحى، بشرب + بـ presente). Só dados (T-06).
// Flags `omar:*` ficam na memória da cidade. O Omar lembra `hoda:kushari` (o herói comeu o kushari da Hoda) e
// `amira:oda` (ciclo mútuo com a Amira do Largo do Khan); a Amira lembra `omar:taksi`. A1: romanização cairotina
// entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ); A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // Pedir serviço (táxi e passagem de trem) + futuro com حـ: o erro plausível é pedir um prato de kushari a um
  // motorista de táxi; o Omar reformula com a forma certa (عايز أروح المحطة، وتذكرة لو سمحت.). A curiosidade pergunta
  // quanto custa a passagem.
  const omar_taksi: DialogNode = {
    curriculo: ['arz.can.pedir-servico', 'arz.gram.futuro-ha'],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! أنا عمر، سواق تاكسي.', '«Ahlan ya bāša! Ana ʿOmar, sawwāʾ taksi.» Olá, chefe! Eu sou o Omar, motorista de táxi.'],
        A2: ['أهلا يا باشا! أنا عمر، سواق تاكسي هنا في سوق الصاغة.', 'Olá, chefe! Eu sou o Omar, motorista de táxi aqui no Suq al-Sagha.'],
        B1: ['أهلا يا باشا! أنا عمر، سواق تاكسي هنا في سوق الصاغة وبحجز تذاكر القطر كمان.', 'Olá, chefe! Eu sou o Omar, motorista de táxi aqui no Suq al-Sagha e também reservo passagens de trem.'],
      }),
      diz('omar', {
        A1: ['حتروح فين؟ عندي تاكسي وتذكرة قطر.', '«Ḥatirūḥ fēn? ʿAndi taksi w-tazkarit ʾaṭr.» Para onde você vai? Tenho táxi e passagem de trem.'],
        A2: ['حتروح فين النهارده؟ عندي تاكسي وتذكرة قطر لو عايز.', 'Para onde você vai hoje? Tenho táxi e passagem de trem se quiser.'],
        B1: ['حتروح فين النهارده يا باشا؟ لو رايح المحطة أو القطر، عندي تاكسي وتذكرة جاهزة.', 'Para onde você vai hoje, chefe? Se estiver indo para a estação ou para o trem, tenho táxi e passagem pronta.'],
      }),
      // consequência: a Hoda (hoda_kushari) serve kushari quente na Shari' al-Muizz.
      diz('omar', {
        A1: ['كلت كشري عند هدى؟ الكشري بتاعها سخن وجميل!', '«Kalt kušari ʿand Hoda? Il-kušari bitāʿha suxun w-gamīl!» Você comeu kushari na Hoda? O kushari dela é quente e ótimo!'],
        A2: ['كلت كشري عند هدى؟ الكشري بتاعها سخن وجميل، باكل عندها كتير.', 'Você comeu kushari na Hoda? O kushari dela é quente e ótimo, como lá muitas vezes.'],
        B1: ['كلت كشري عند هدى في شارع المعز؟ الكشري بتاعها سخن وجميل، دايما باكل عندها بعد الشغل.', 'Você comeu kushari na Hoda na rua al-Muizz? O kushari dela é quente e ótimo, sempre como lá depois do trabalho.'],
      }, 'hoda:kushari'),
      // consequência mútua: a Amira (amira_oda) tem a sala/ateliê no Largo do Khan, ao norte do mercado.
      diz('omar', {
        A1: ['زرت أميرة في ساحة الخان؟ الأوضة بتاعتها جميلة!', '«Zurt Amīra fi sāḥit il-xān? Il-ʾōḍa bitāʿitha gamīla!» Você visitou a Amira no Largo do Khan? A sala dela é bonita!'],
        A2: ['زرت أميرة في ساحة الخان؟ الأوضة بتاعتها جميلة، عندها شاي حلو.', 'Você visitou a Amira no Largo do Khan? A sala dela é bonita, ela tem um chá bom.'],
        B1: ['زرت أميرة في ساحة الخان شمال السوق؟ الأوضة بتاعتها جميلة، وكل حاجة على الترابيزة منظمة.', 'Você visitou a Amira no Largo do Khan ao norte do mercado? A sala dela é bonita, e tudo na mesa é organizado.'],
      }, 'amira:oda'),
    ],
    choices: [
      { // errada: pedir comida a um motorista de táxi (o kushari é com a Hoda); reformula com a forma certa
        de: 'عايز طبق كشري، لو سمحت.', pt: por('«ʿĀyiz ṭabaʾ kušari, law samaḥt.» Quero um prato de kushari, por favor.', 'Quero um prato de kushari, por favor.', 'Quero um prato de kushari, por favor.'), ok: false,
        producoes: ['عايز طبق كشري', 'عايزة طبق كشري', 'عايز كشري', 'عايز شاي', 'طبق كشري لو سمحت', 'كشري لو سمحت', 'ayez taba koshari', 'ayez koshari', 'koshari law samaht'],
        reply: [
          diz('omar', {
            A1: ['أنا سواق تاكسي يا باشا! الكشري عند هدى.', '«Ana sawwāʾ taksi ya bāša! Il-kušari ʿand Hoda.» Eu sou motorista de táxi, chefe! O kushari é com a Hoda.'],
            A2: ['أنا سواق تاكسي يا باشا، مش مطعم! الكشري عند هدى.', 'Eu sou motorista de táxi, chefe, não um restaurante! O kushari é com a Hoda.'],
            B1: ['أنا سواق تاكسي يا باشا، مش مطعم! الكشري عند هدى في شارع المعز.', 'Eu sou motorista de táxi, chefe, não um restaurante! O kushari é com a Hoda na rua al-Muizz.'],
          }),
          diz('omar', {
            A1: ['قول: عايز أروح المحطة، وتذكرة لو سمحت.', '«ʾŪl: ʿāyiz arūḥ il-maḥaṭṭa, w-tazkara law samaḥt.» Diga: quero ir à estação, e uma passagem, por favor.'],
            A2: ['قول: عايز أروح المحطة، وتذكرة لو سمحت.', 'Diga: quero ir à estação, e uma passagem, por favor.'],
            B1: ['قول: عايز أروح المحطة، وتذكرة لو سمحت.', 'Diga: quero ir à estação, e uma passagem, por favor.'],
          }),
        ],
      },
      { // certa: pede serviço (عايز أروح المحطة، وتذكرة لو سمحت.); variantes com عايزة / حروح / تاكسي rendem produção própria
        de: 'عايز أروح المحطة، وتذكرة لو سمحت.', pt: por('«ʿĀyiz arūḥ il-maḥaṭṭa, w-tazkara law samaḥt.» Quero ir à estação, e uma passagem, por favor.', 'Quero ir à estação, e uma passagem, por favor.', 'Quero ir à estação, e uma passagem, por favor.'),
        ok: true,
        producoes: [
          'عايز أروح المحطة، وتذكرة لو سمحت.',
          'عايز أروح المحطة وتذكرة',
          'عايزة أروح المحطة وتذكرة',
          'عايز أروح المحطة',
          'عايزة أروح المحطة',
          'عاوز أروح المحطة',
          'عايز تذكرة',
          'عايزة تذكرة',
          'عايز تذكرة قطر',
          'عايزة تذكرة قطر',
          'تذكرة قطر لو سمحت',
          'عايز تذكرة للمحطة',
          'عايزة تذكرة للمحطة',
          'تذكرة لو سمحت',
          'حروح المحطة',
          'عايز تاكسي للمحطة',
          'عايزة تاكسي للمحطة',
          'عايز تاكسي',
          'عايزة تاكسي',
          'لو سمحت، عايز أروح المحطة',
          'عايز أروح المحطة يا عمر',
          'ayez arooh el mahatta', 'ayza arooh el mahatta', 'ayez arooh el mahatta we tazkara law samaht',
          'ayez tazkara', 'ayez taxi', 'harooh el mahatta',
        ],
        next: 'omar_taksi_yom',
        reply: [diz('omar', {
          A1: ['حاضر! حروح معاك المحطة، والتذكرة جاهزة.', '«Ḥāḍir! Ḥarūḥ maʿāk il-maḥaṭṭa, wit-tazkara gāhza.» Pois não! Vou com você à estação, e a passagem está pronta.'],
          A2: ['حاضر يا باشا! حروح معاك المحطة بالتاكسي، والتذكرة جاهزة عندي.', 'Pois não, chefe! Vou com você à estação de táxi, e a passagem está pronta comigo.'],
          B1: ['حاضر يا باشا! حروح معاك المحطة بالتاكسي حالا، والتذكرة بتاعة القطر جاهزة عندي.', 'Pois não, chefe! Vou com você à estação de táxi já, e a passagem de trem está pronta comigo.'],
        })],
      },
      { // curiosidade: quanto custa a passagem e o táxi para a estação
        de: 'التذكرة بكام؟', pt: por('«It-tazkara bikām?» Quanto custa a passagem?', 'Quanto custa a passagem?', 'Quanto custa a passagem?'), ok: true, info: true,
        producoes: ['التذكرة بكام', 'التذكرة بكام؟', 'بكام التذكرة', 'بكام التاكسي', 'التاكسي بكام', 'el tazkara bekam', 'bekam el tazkara'],
        reply: [diz('omar', {
          A1: ['التذكرة بخمسين جنيه. والتاكسي للمحطة رخيص.', '«It-tazkara bi-xamsīn ginēh. Wit-taksi lil-maḥaṭṭa raxīṣ.» A passagem custa cinquenta libras. E o táxi para a estação é barato.'],
          A2: ['التذكرة بخمسين جنيه بس، والتاكسي للمحطة قريب ورخيص.', 'A passagem custa só cinquenta libras, e o táxi para a estação é perto e barato.'],
          B1: ['التذكرة بخمسين جنيه بس، والتاكسي للمحطة قريب أوي، مش بعيد ولا غالي.', 'A passagem custa só cinquenta libras, e o táxi para a estação é bem perto, não é longe nem caro.'],
        })],
      },
    ],
  }

  // Falar de hábitos e rotina (كل يوم، باصحى، بشرب + بـ presente): o erro plausível é perguntar as horas em vez de
  // contar a rotina; o Omar reformula com a forma certa. A curiosidade pergunta para onde vai o trem.
  const omar_taksi_yom: DialogNode = {
    curriculo: ['arz.can.falar-de-habitos', 'arz.gram.bi-presente'],
    lines: [
      diz('omar', {
        A1: ['أنا كل يوم باصحى بدري وبشرب قهوة.', '«Ana kull yōm baṣḥa badri w-bašrab ʾahwa.» Eu todo dia acordo cedo e tomo café.'],
        A2: ['أنا كل يوم باصحى بدري الساعة ستة وبشرب قهوة في السوق.', 'Eu todo dia acordo cedo às seis horas e tomo café no mercado.'],
        B1: ['أنا كل يوم باصحى بدري الساعة ستة، بشرب قهوة في السوق وبشتغل طول اليوم بالتاكسي.', 'Eu todo dia acordo cedo às seis horas, tomo café no mercado e trabalho o dia inteiro de táxi.'],
      }),
      diz('omar', {
        A1: ['وإنت؟ بتعمل إيه كل يوم؟', '«W-inta? Bitiʿmil ʾē kull yōm?» E você? O que você faz todo dia?'],
        A2: ['وإنت يا باشا؟ بتصحى بدري وبتعمل إيه كل يوم؟', 'E você, chefe? Acorda cedo e o que faz todo dia?'],
        B1: ['وإنت يا باشا؟ بتصحى بدري زيي وبتشرب شاي ولا قهوة كل يوم؟', 'E você, chefe? Acorda cedo como eu e toma chá ou café todo dia?'],
      }),
    ],
    choices: [
      { // errada: perguntar as horas em vez de falar da rotina; reformula com a forma certa
        de: 'الساعة كام دلوقتي؟', pt: por('«Is-sāʿa kām dilwaʾti?» Que horas são agora?', 'Que horas são agora?', 'Que horas são agora?'), ok: false,
        producoes: ['الساعة كام', 'الساعة كام دلوقتي', 'كام الساعة', 'دلوقتي الساعة كام', 'el saa kam', 'el saa kam delwaati'],
        reply: [
          diz('omar', {
            A1: ['بسألك عن يومك يا باشا، مش الساعة!', '«Basʾalak ʿan yōmak ya bāša, miš is-sāʿa!» Estou te perguntando sobre o seu dia, chefe, não as horas!'],
            A2: ['بسألك بتعمل إيه كل يوم يا باشا، مش الساعة كام!', 'Estou te perguntando o que você faz todo dia, chefe, não que horas são!'],
            B1: ['بسألك بتعمل إيه كل يوم في حياتك يا باشا، مش الساعة كام دلوقتي!', 'Estou te perguntando o que você faz todo dia na sua vida, chefe, não que horas são agora!'],
          }),
          diz('omar', {
            A1: ['قول: كل يوم باصحى بدري وبشرب شاي.', '«ʾŪl: kull yōm baṣḥa badri w-bašrab šāy.» Diga: todo dia eu acordo cedo e tomo chá.'],
            A2: ['قول: كل يوم باصحى بدري وبشرب شاي.', 'Diga: todo dia eu acordo cedo e tomo chá.'],
            B1: ['قول: كل يوم باصحى بدري وبشرب شاي.', 'Diga: todo dia eu acordo cedo e tomo chá.'],
          }),
        ],
      },
      { // certa: conta a rotina usando كل يوم، باصحى، بشرب; grava a flag, fecha com xp + amigo + cultura e sem item
        de: 'كل يوم باصحى بدري وبشرب شاي.', pt: por('«Kull yōm baṣḥa badri w-bašrab šāy.» Todo dia eu acordo cedo e tomo chá.', 'Todo dia eu acordo cedo e tomo chá.', 'Todo dia eu acordo cedo e tomo chá.'),
        ok: true,
        producoes: [
          'كل يوم باصحى بدري وبشرب شاي.',
          'كل يوم باصحى بدري وبشرب قهوة',
          'كل يوم باصحى بدري',
          'كل يوم بصحى بدري',
          'بصحى بدري كل يوم وبشرب شاي',
          'بصحى بدري كل يوم وبشرب قهوة',
          'باصحى بدري وبشرب شاي',
          'باصحى بدري وبشرب قهوة',
          'بصحى بدري وبشرب شاي',
          'بصحى بدري وبشرب قهوة',
          'بشرب شاي كل يوم',
          'بشرب قهوة كل يوم',
          'كل يوم بشرب شاي',
          'كل يوم بشرب قهوة',
          'أنا كل يوم بشرب شاي',
          'أنا كل يوم بشرب قهوة',
          'أنا كل يوم باصحى بدري',
          'باصحى بدري',
          'kol yom bas-ha badri', 'kol yom bashrab shay', 'kol yom bas-ha badri we bashrab shay',
          'kol yom bas7a badri', 'bashrab shay kol yom',
        ],
        set: ['omar:taksi'], rewardOnce: 'omar:taksi', reward: { xp: 10, friend: 'Omar', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['جميل! الصبح بدري أحلى وقت في القاهرة.', '«Gamīl! Iṣ-ṣubḥ badri ʾaḥla waʾt fi l-ʾāhira.» Legal! De manhã cedo é a melhor hora no Cairo.'],
            A2: ['جميل أوي! الصبح بدري أحلى وقت في القاهرة قبل الزحمة.', 'Muito legal! De manhã cedo é a melhor hora no Cairo antes do movimento.'],
            B1: ['جميل أوي! الصبح بدري أحلى وقت في القاهرة، الشارع بيكون فاضي قبل الزحمة.', 'Muito legal! De manhã cedo é a melhor hora no Cairo, a rua fica vazia antes do movimento.'],
          }),
          diz('omar', {
            A1: ['حشوفك تاني يا باشا! مع السلامة!', '«Ḥašūfak tāni ya bāša! Maʿa s-salāma!» Te vejo de novo, chefe! Vá em paz!'],
            A2: ['حشوفك تاني في السوق يا باشا! مع السلامة!', 'Te vejo de novo no mercado, chefe! Vá em paz!'],
            B1: ['حشوفك تاني في سوق الصاغة أي وقت تحتاج تاكسي يا باشا! مع السلامة!', 'Te vejo de novo no Suq al-Sagha qualquer hora que precisar de táxi, chefe! Vá em paz!'],
          }),
        ],
      },
      { // curiosidade: para onde vai o trem que sai da estação Masr
        de: 'القطر بيروح فين؟', pt: por('«Il-ʾaṭr birūḥ fēn?» Para onde vai o trem?', 'Para onde vai o trem?', 'Para onde vai o trem?'), ok: true, info: true,
        producoes: ['القطر بيروح فين', 'القطر بيروح فين؟', 'فين القطر', 'القطر رايح فين', 'بتروح فين بالتاكسي', 'el atr biyrooh fein', 'el atr rayeh fein'],
        reply: [diz('omar', {
          A1: ['بيروح إسكندرية والأقصر كل يوم من المحطة.', '«Birūḥ Iskindiriyya wil-ʾuʾṣur kull yōm min il-maḥaṭṭa.» Vai para Alexandria e Luxor todo dia a partir da estação.'],
          A2: ['القطر بيروح إسكندرية والأقصر كل يوم الصبح من محطة مصر.', 'O trem vai para Alexandria e Luxor todo dia de manhã a partir da estação Masr.'],
          B1: ['القطر بيروح إسكندرية والأقصر وأسوان كل يوم الصبح وبالليل من محطة مصر.', 'O trem vai para Alexandria, Luxor e Assuã todo dia de manhã e à noite a partir da estação Masr.'],
        })],
      },
    ],
  }

  return { omar_taksi, omar_taksi_yom }
}

export const TAKSI: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
