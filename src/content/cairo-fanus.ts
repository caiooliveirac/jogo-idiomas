// Missão "A lanterna da mesquita" (fio `fanus` do caderno; issue #934). Gancho: a Amira (amira_oda) terminou uma
// lanterna de cobre grande (فانوس) para a porta do Complexo/Mesquita de Qalawun (جامع قلاوون) na Shari' al-Muizz.
// O herói pechincha com bom humor uma lanterna pequena no Khan (غالي أوي! آخر كلام مية جنيه), pergunta à Hoda na
// Shari' al-Muizz onde fica a mesquita perto da ahwa (الجامع فين؟ جنب القهوة؟) e cumprimenta o Omar no Suq al-Sagha
// para combinar a corrida de táxi até a mesquita (السلام عليكم! عايز أروح الجامع).
// Fato real: o Complexo de Qalawun (مجموعة قلاوون) fica na calçada oeste da Shari' al-Muizz, logo adiante da ahwa
// do ʿAmm Sayyid (em frente à barraca da Hoda). Paralela ao fio `dikka` (A bolsa no banco).
// Moradores com ficha de conversa livre (hasan, sayyid, salma, nadia, karim, tarek) ficam de nó único, e a Zeinab
// permanece sem capítulos como moradora de ficha derivada de cena simples: por isso os 2 fios passam por Amira, Hoda
// e Omar.
// Norte: Kallimni Bishweesh / jogo-cairo — fecha as lacunas `arz.lex.جامع` (era `falta`), `arz.lex.جنيه`,
// `arz.gram.preposicoes-de-lugar` e `arz.can.cumprimentar` (eram `só ouve`, viram `ouve e diz`), além de
// `arz.can.negociar-no-khan`, `arz.can.perguntar-onde-fica`, `arz.can.pedir-servico` e `arz.gram.futuro-ha`.
// Só dados (T-06). Flags `fanus:*` ficam na memória da cidade. Feminino estrito na Amira e na Hoda; masculino no Omar.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Amira (Largo do Khan): lanterna de cobre para a mesquita de Qalawun + pechincha bem-humorada no Khan em libras.
  const amira_fanus: DialogNode = {
    curriculo: ['arz.can.negociar-no-khan', 'arz.lex.جنيه', 'arz.lex.جامع'],
    lines: [
      diz('amira', {
        A1: ['أهلا يا حبيبي! عملت فانوس لجامع قلاوون.', '«Ahlan ya ḥabībi! ʿAmalt fānūs li-gāmiʿ ʾAlāwūn.» Olá, meu querido! Fiz uma lanterna para a mesquita de Qalawun.'],
        A2: ['أهلا يا حبيبي! عملت فانوس كبير لجامع قلاوون في شارع المعز.', 'Olá, meu querido! Fiz uma lanterna grande para a mesquita de Qalawun na rua al-Muizz.'],
        B1: ['أهلا يا حبيبي! خلصت فانوس نحاس كبير لجامع قلاوون في شارع المعز.', 'Olá, meu querido! Terminei uma lanterna grande de cobre para a mesquita de Qalawun na rua al-Muizz.'],
      }),
      diz('amira', {
        A1: ['وعندي فانوس صغير ليك. بميتين جنيه!', '«W-ʿandi fānūs ṣuġayyar līk. Bi-mitēn ginēh!» E tenho uma lanterna pequena para você. Por duzentas libras!'],
        A2: ['وعندي فانوس صغير ليك كمان. السعر في الخان ميتين جنيه!', 'E tenho uma lanterna pequena para você também. O preço no Khan é duzentas libras!'],
        B1: ['وعندي فانوس صغير زيه ليك هدية للرحلة. السعر في الخان ميتين جنيه!', 'E tenho uma lanterna pequena igual para você de lembrança da viagem. O preço no Khan é duzentas libras!'],
      }),
      // eco do fio paralelo `dikka` (flag própria, nunca flag antiga)
      diz('amira', {
        A1: ['سمعت إن هدى لقت شنطة على الدكة!', '«Simiʿt inn Hoda laʾit šanṭa ʿala d-dikka!» Ouvi que a Hoda achou uma bolsa no banco!'],
        A2: ['سمعت إن هدى لقت شنطة على الدكة جنب الكشري!', 'Ouvi que a Hoda achou uma bolsa no banco ao lado do kushari!'],
        B1: ['سمعت إن هدى لقت شنطة على الدكة جنب الكشري بتاعها وبعتتك لعمر!', 'Ouvi que a Hoda achou uma bolsa no banco ao lado do kushari dela e te mandou falar com o Omar!'],
      }, 'dikka:hoda'),
    ],
    choices: [
      { // errada: pagar em dólar em vez de pechinchar em libras egípcias; ela reformula com a forma certa
        de: 'ميتين دولار، لو سمحتي.',
        pt: por('«Mitēn dolār, law samaḥti.» Duzentos dólares, por favor.', 'Duzentos dólares, por favor.', 'Duzentos dólares, por favor.'),
        ok: false,
        producoes: ['ميتين دولار', 'مية دولار', 'دولار لو سمحتي', 'دولار لو سمحت', 'miten dolar', 'dolar law samahti'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي! هنا بالجنيه، مش بالدولار.', '«Laʾ ya ḥabībi! Hina bil-ginēh, miš bid-dolār.» Não, meu querido! Aqui é em libras, não em dólares.'],
            A2: ['لأ يا حبيبي! في الخان بالجنيه المصري، مش بالدولار. لازم تفاصل!', 'Não, meu querido! No Khan é em libra egípcia, não em dólar. Tem que pechinchar!'],
            B1: ['لأ يا حبيبي! في خان الخليلي بنتعامل بالجنيه المصري، مش بالدولار. ولازم تفاصل بشطارة!', 'Não, meu querido! No Khan el-Khalili a gente usa libra egípcia, não dólar. E tem que pechinchar com jeito!'],
          }),
          diz('amira', {
            A1: ['قول: غالي أوي! آخر كلام مية جنيه.', '«ʾŪl: ġāli ʾawi! Āxir kalām mīt ginēh.» Diga: caro demais! Preço final cem libras.'],
            A2: ['قول: غالي أوي! آخر كلام مية جنيه.', 'Diga: caro demais! Preço final cem libras.'],
            B1: ['قول: غالي أوي! آخر كلام مية جنيه.', 'Diga: caro demais! Preço final cem libras.'],
          }),
        ],
      },
      { // certa: pechincha no Khan em libras (غالي أوي! آخر كلام مية جنيه.); grava a etapa 1 e manda à Hoda
        de: 'غالي أوي! آخر كلام مية جنيه.',
        pt: por('«Ġāli ʾawi! Āxir kalām mīt ginēh.» Caro demais! Preço final cem libras.', 'Caro demais! Preço final cem libras.', 'Caro demais! Preço final cem libras.'),
        ok: true,
        producoes: [
          'غالي أوي! آخر كلام مية جنيه.',
          'غالي أوي! آخر كلام مية جنيه',
          'غالي أوي يا أميرة، مية جنيه',
          'مية جنيه آخر كلام',
          'آخر كلام مية جنيه لو سمحتي',
          'غالي أوي، مية جنيه بس',
          'غالي أوي يا أميرة',
          'مية جنيه لو سمحتي',
          'مية جنيه يا أميرة',
          'مية جنيه بس',
          'مية جنيه',
          'غالي أوي',
          'آخر كلام مية جنيه',
          'ghali awi akher kalam mit gineh',
          'ghali awi mit gineh',
          'akher kalam mit gineh',
        ],
        set: ['fanus:amira'],
        rewardOnce: 'fanus:amira:xp',
        reward: { xp: 10, friend: 'Amira', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['شاطر يا حبيبي! خلاص، مية جنيه. شكرا!', '«Šāṭir ya ḥabībi! Xalāṣ, mīt ginēh. Šukran!» Esperto, meu querido! Fechado, cem libras. Obrigada!'],
            A2: ['شاطر أوي يا حبيبي! خلاص، اتفقنا على مية جنيه. شكرا!', 'Muito esperto, meu querido! Fechado, combinamos cem libras. Obrigada!'],
            B1: ['شاطر أوي في الفصال يا حبيبي! خلاص، اتفقنا على مية جنيه عشانك. شكرا!', 'Muito esperto para pechinchar, meu querido! Fechado, combinamos cem libras para você. Obrigada!'],
          }),
          diz('amira', {
            A1: ['اسأل هدى عند الكشري عن جامع قلاوون!', '«Isʾal Hoda ʿand il-kušari ʿan gāmiʿ ʾAlāwūn!» Pergunte à Hoda perto do kushari sobre a mesquita de Qalawun!'],
            A2: ['ممكن تسأل هدى عند الكشري في شارع المعز عن مكان جامع قلاوون؟', 'Pode perguntar à Hoda perto do kushari na rua al-Muizz sobre o lugar da mesquita de Qalawun?'],
            B1: ['ممكن تسأل هدى بتاعة الكشري في شارع المعز عن مكان جامع قلاوون عشان نبعت الفانوس الكبير؟', 'Pode perguntar à Hoda do kushari na rua al-Muizz sobre o lugar da mesquita de Qalawun para a gente mandar a lanterna grande?'],
          }),
        ],
      },
      { // curiosidade: pergunta pela lanterna da mesquita (coloca جامع na boca do jogador)
        de: 'الفانوس الكبير للجامع؟',
        pt: por('«Il-fānūs il-kibīr lil-gāmiʿ?» A lanterna grande é para a mesquita?', 'A lanterna grande é para a mesquita?', 'A lanterna grande é para a mesquita?'),
        ok: true,
        info: true,
        producoes: ['الفانوس الكبير للجامع', 'الفانوس للجامع', 'الفانوس ده للجامع', 'el fanoos lel gami3'],
        reply: [diz('amira', {
          A1: ['أيوه! لجامع قلاوون في شارع المعز.', '«Aywa! Li-gāmiʿ ʾAlāwūn fi šāriʿ il-muʿizz.» Sim! Para a mesquita de Qalawun na rua al-Muizz.'],
          A2: ['أيوه يا حبيبي! لجامع قلاوون الكبير في شارع المعز.', 'Sim, meu querido! Para a grande mesquita de Qalawun na rua al-Muizz.'],
          B1: ['أيوه يا حبيبي! لجامع قلاوون في شارع المعز، هدية لباب الجامع بالليل.', 'Sim, meu querido! Para a mesquita de Qalawun na rua al-Muizz, um presente para a porta da mesquita à noite.'],
        })],
      },
    ],
  }

  // 2. Hoda (barraca de kushari na Shari' al-Muizz, em frente à ahwa): localiza a mesquita de Qalawun com فين e جنب/قدام.
  const hoda_fanus: DialogNode = {
    curriculo: ['arz.lex.جامع', 'arz.gram.preposicoes-de-lugar', 'arz.can.perguntar-onde-fica'],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! أميرة بعتتك عشان الفانوس؟', '«Ahlan ya ḥabībi! Amīra baʿatitak ʿašān il-fānūs?» Olá, meu querido! A Amira te mandou por causa da lanterna?'],
        A2: ['أهلا يا حبيبي! أميرة بعتتك عشان الفانوس الكبير بتاع الجامع؟', 'Olá, meu querido! A Amira te mandou por causa da lanterna grande da mesquita?'],
        B1: ['أهلا يا حبيبي! أميرة بعتتك من ساحة الخان عشان الفانوس النحاس بتاع جامع قلاوون؟', 'Olá, meu querido! A Amira te mandou do Largo do Khan por causa da lanterna de cobre da mesquita de Qalawun?'],
      }),
      diz('hoda', {
        A1: ['عايز تعرف مكان جامع قلاوون؟ اسألني!', '«ʿĀyiz tiʿraf makān gāmiʿ ʾAlāwūn? Isʾalni!» Quer saber o lugar da mesquita de Qalawun? Pergunte-me!'],
        A2: ['عايز تعرف فين جامع قلاوون بالظبط؟ اسألني يا حبيبي!', 'Quer saber exatamente onde fica a mesquita de Qalawun? Pergunte-me, meu querido!'],
        B1: ['عايز تعرف جامع قلاوون فين بالظبط في شارع المعز؟ اسألني وأنا أوصفلك من هنا!', 'Quer saber exatamente onde fica a mesquita de Qalawun na rua al-Muizz? Pergunte-me e eu te explico daqui!'],
      }),
      // eco do fio paralelo `dikka` (flag própria)
      diz('hoda', {
        A1: ['شكرا تاني على الشنطة اللي على الدكة!', '«Šukran tāni ʿala š-šanṭa illi ʿala d-dikka!» Obrigada de novo pela bolsa que estava no banco!'],
        A2: ['شكرا تاني يا حبيبي إنك ساعدتني في الشنطة اللي على الدكة!', 'Obrigada de novo, meu querido, por ter me ajudado com a bolsa que estava no banco!'],
        B1: ['شكرا تاني يا حبيبي إنك ساعدتني في الشنطة اللي لقيناها على الدكة جنب الكشري!', 'Obrigada de novo, meu querido, por ter me ajudado com a bolsa que achamos no banco ao lado do kushari!'],
      }, 'dikka:hoda'),
    ],
    choices: [
      { // errada: achar que a mesquita fica na estação; a Hoda reformula com a pergunta certa
        de: 'الجامع في المحطة؟',
        pt: por('«Il-gāmiʿ fi l-maḥaṭṭa?» A mesquita fica na estação?', 'A mesquita fica na estação?', 'A mesquita fica na estação?'),
        ok: false,
        producoes: ['الجامع في المحطة', 'جامع قلاوون في المحطة', 'في المحطة', 'el gami3 fel mahatta'],
        reply: [
          diz('hoda', {
            A1: ['لأ يا حبيبي! المحطة ورا في آخر الشارع.', '«Laʾ ya ḥabībi! Il-maḥaṭṭa wara fi āxir iš-šāriʿ.» Não, meu querido! A estação fica lá atrás, no fim da rua.'],
            A2: ['لأ يا حبيبي! المحطة في آخر الشارع جنوب، مش عند الجامع.', 'Não, meu querido! A estação fica no fim da rua ao sul, não na mesquita.'],
            B1: ['لأ يا حبيبي! محطة مصر ورا في آخر الشارع خالص، لكن جامع قلاوون قريب مننا هنا.', 'Não, meu querido! A estação Masr fica lá atrás no fim da rua, mas a mesquita de Qalawun é perto de nós aqui.'],
          }),
          diz('hoda', {
            A1: ['اسأل: الجامع فين؟ جنب القهوة؟', '«Isʾal: il-gāmiʿ fēn? Gamb il-ʾahwa?» Pergunte: onde fica a mesquita? Perto da ahwa?'],
            A2: ['اسأل: الجامع فين؟ جنب القهوة؟', 'Pergunte: onde fica a mesquita? Perto da ahwa?'],
            B1: ['اسأل: الجامع فين؟ جنب القهوة؟', 'Pergunte: onde fica a mesquita? Perto da ahwa?'],
          }),
        ],
      },
      { // certa: pergunta onde fica a mesquita usando فين e جنب; grava etapa 2 e manda ao Omar
        de: 'الجامع فين؟ جنب القهوة؟',
        pt: por('«Il-gāmiʿ fēn? Gamb il-ʾahwa?» Onde fica a mesquita? Perto da ahwa?', 'Onde fica a mesquita? Perto da ahwa?', 'Onde fica a mesquita? Perto da ahwa?'),
        ok: true,
        producoes: [
          'الجامع فين؟ جنب القهوة؟',
          'الجامع فين جنب القهوة',
          'فين الجامع؟ جنب القهوة؟',
          'جامع قلاوون فين؟ قدام القهوة؟',
          'فين جامع قلاوون يا هدى',
          'الجامع قدام القهوة ولا جنبها',
          'الجامع فين يا هدى',
          'جامع قلاوون فين',
          'فين جامع قلاوون',
          'الجامع جنب القهوة',
          'الجامع فين',
          'فين الجامع',
          'el gami3 fein gamb el ahwa',
          'fein el gami3',
          'gami3 qalawun fein',
        ],
        set: ['fanus:hoda'],
        rewardOnce: 'fanus:hoda:xp',
        reward: { xp: 10, friend: 'Hoda', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['الجامع قدامك على شمالك، جنب القهوة.', '«Il-gāmiʿ ʾuddāmak ʿala šimālak, gamb il-ʾahwa.» A mesquita fica adiante à sua esquerda, perto da ahwa.'],
            A2: ['جامع قلاوون قدامك شوية على شمالك، بعد القهوة على شارع المعز.', 'A mesquita de Qalawun fica um pouco adiante à sua esquerda, depois da ahwa na rua al-Muizz.'],
            B1: ['جامع قلاوون قدامك شوية على شمالك، بعد قهوة عم سيد وعلى نفس الرصيف الغربي من شارع المعز.', 'A mesquita de Qalawun fica um pouco adiante à sua esquerda, depois da ahwa do ʿAmm Sayyid e na mesma calçada oeste da rua al-Muizz.'],
          }),
          diz('hoda', {
            A1: ['روح لعمر في سوق الصاغة! هو حيوصل الفانوس.', '«Rūḥ li-ʿOmar fi sūʾ iṣ-ṣāġa! Huwwa ḥaywaṣṣal il-fānūs.» Vá falar com o Omar no Suq al-Sagha! Ele vai levar a lanterna.'],
            A2: ['روح لعمر سواق التاكسي في سوق الصاغة! الفانوس تقيل، وهو حيوصله للجامع.', 'Vá falar com o Omar, motorista de táxi no Suq al-Sagha! A lanterna é pesada, e ele vai levá-la até a mesquita.'],
            B1: ['روح لعمر سواق التاكسي في أول سوق الصاغة! الفانوس النحاس تقيل أوي، وعمر حيوصله بالتاكسي لحد باب الجامع.', 'Vá falar com o Omar, motorista de táxi no começo do Suq al-Sagha! A lanterna de cobre é muito pesada, e o Omar vai levá-la de táxi até a porta da mesquita.'],
          }),
        ],
      },
      { // curiosidade: história da mesquita de Qalawun
        de: 'جامع قلاوون قديم؟',
        pt: por('«Gāmiʿ ʾAlāwūn ʾadīm?» A mesquita de Qalawun é antiga?', 'A mesquita de Qalawun é antiga?', 'A mesquita de Qalawun é antiga?'),
        ok: true,
        info: true,
        producoes: ['جامع قلاوون قديم', 'الجامع قديم', 'هو الجامع قديم', 'gami3 qalawun adim', 'el gami3 adim'],
        reply: [diz('hoda', {
          A1: ['أيوه، قديم أوي وجميل! قلب شارع المعز.', '«Aywa, ʾadīm ʾawi w-gamīl! ʾAlb šāriʿ il-muʿizz.» Sim, muito antiga e bonita! O coração da rua al-Muizz.'],
          A2: ['أيوه يا حبيبي، قديم أوي وجميل! الناس بتيجي تشوفه كل يوم.', 'Sim, meu querido, muito antiga e bonita! As pessoas vêm vê-la todo dia.'],
          B1: ['أيوه يا حبيبي، قديم أوي من أيام السلاطين، وجميل! الناس من كل حتة بتيجي تشوفه كل يوم.', 'Sim, meu querido, muito antiga dos tempos dos sultões, e linda! Gente de todo canto vem vê-la todo dia.'],
        })],
      },
    ],
  }

  // 3. Omar (entrada sul do Suq al-Sagha): cumprimento + pedir corrida até a mesquita de Qalawun + futuro com حـ.
  const omar_fanus: DialogNode = {
    curriculo: ['arz.can.cumprimentar', 'arz.can.pedir-servico', 'arz.gram.futuro-ha', 'arz.lex.جامع'],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! هدى قالت لي على الفانوس.', '«Ahlan ya bāša! Hoda ʾālit li ʿala l-fānūs.» Olá, chefe! A Hoda me contou sobre a lanterna.'],
        A2: ['أهلا يا باشا! هدى بعتت لي خبر على الفانوس بتاع أميرة.', 'Olá, chefe! A Hoda me mandou recado sobre a lanterna da Amira.'],
        B1: ['أهلا يا باشا! هدى بتاعة الكشري بعتت لي خبر على الفانوس الكبير اللي أميرة عملته.', 'Olá, chefe! A Hoda do kushari me mandou recado sobre a lanterna grande que a Amira fez.'],
      }),
      diz('omar', {
        A1: ['التاكسي جاهز. حنروح فين؟', '«It-taksi gāhiz. Ḥanrūḥ fēn?» O táxi está pronto. Para onde vamos?'],
        A2: ['التاكسي جاهز هنا في السوق. سلم وقولي حنروح فين!', 'O táxi está pronto aqui no mercado. Cumprimente e me diga para onde vamos!'],
        B1: ['التاكسي جاهز هنا في أول سوق الصاغة. سلم الأول يا باشا وقولي حنروح فين بالفانوس!', 'O táxi está pronto aqui no começo do Suq al-Sagha. Cumprimente primeiro, chefe, e me diga para onde vamos com a lanterna!'],
      }),
      // eco do fio paralelo `dikka` (flag própria)
      diz('omar', {
        A1: ['أميرة قالت لي الشنطة في الأوضة. تمام!', '«Amīra ʾālit li š-šanṭa fi l-ʾōḍa. Tamām!» A Amira me disse que a bolsa está na sala. Ótimo!'],
        A2: ['أميرة قالت لي إنك وصلت الشنطة للأوضة بتاعتها. تسلم إيدك!', 'A Amira me disse que você levou a bolsa para a sala dela. Valeu mesmo!'],
        B1: ['أميرة قالت لي إنك وصلت الشنطة بتاعة صاحبنا للأوضة بتاعتها في ساحة الخان. تسلم إيدك يا باشا!', 'A Amira me disse que você levou a bolsa do nosso amigo para a sala dela no Largo do Khan. Valeu mesmo, chefe!'],
      }, 'dikka:amira'),
    ],
    choices: [
      { // errada: despedir-se ao chegar e pedir chá; o Omar reformula com cumprimento + destino
        de: 'مع السلامة! عايز شاي.',
        pt: por('«Maʿa s-salāma! ʿĀyiz šāy.» Tchau! Quero chá.', 'Tchau! Quero chá.', 'Tchau! Quero chá.'),
        ok: false,
        producoes: ['مع السلامة عايز شاي', 'مع السلامة', 'عايز شاي', 'ma3a salama ayez shay'],
        reply: [
          diz('omar', {
            A1: ['مع السلامة وإنت لسه جاي يا باشا؟', '«Maʿa s-salāma w-inta lissa gayy ya bāša?» Tchau e você acabou de chegar, chefe?'],
            A2: ['مع السلامة ده لما تمشي يا باشا! والشاي عند عم سيد.', 'Tchau é quando você vai embora, chefe! E o chá é com o ʿAmm Sayyid.'],
            B1: ['مع السلامة بنقولها لما نمشي يا باشا، مش لما نوصل! والشاي عند عم سيد في القهوة.', 'Tchau a gente diz quando vai embora, chefe, não quando chega! E o chá é com o ʿAmm Sayyid na ahwa.'],
          }),
          diz('omar', {
            A1: ['قول: السلام عليكم! عايز أروح الجامع.', '«ʾŪl: issalāmu ʿalēku! ʿĀyiz arūḥ il-gāmiʿ.» Diga: a paz esteja com vocês! Quero ir à mesquita.'],
            A2: ['قول: السلام عليكم! عايز أروح الجامع.', 'Diga: a paz esteja com vocês! Quero ir à mesquita.'],
            B1: ['قول: السلام عليكم! عايز أروح الجامع.', 'Diga: a paz esteja com vocês! Quero ir à mesquita.'],
          }),
        ],
      },
      { // certa: cumprimenta e pede a corrida até a mesquita; fecha o fio `fanus`
        de: 'السلام عليكم! عايز أروح الجامع.',
        pt: por('«Issalāmu ʿalēku! ʿĀyiz arūḥ il-gāmiʿ.» A paz esteja com vocês! Quero ir à mesquita.', 'A paz esteja com vocês! Quero ir à mesquita.', 'A paz esteja com vocês! Quero ir à mesquita.'),
        ok: true,
        producoes: [
          'السلام عليكم! عايز أروح الجامع.',
          'السلام عليكم عايز أروح الجامع',
          'السلام عليكم يا عمر، عايز أروح جامع قلاوون',
          'السلام عليكم! عايزة أروح الجامع',
          'صباح الخير! عايز أروح جامع قلاوون',
          'السلام عليكم، حروح الجامع',
          'سلام عليكم، عايز أروح الجامع',
          'وعليكم السلام، عايز أروح الجامع',
          'عايز أروح جامع قلاوون',
          'عايزة أروح جامع قلاوون',
          'عايز أروح الجامع',
          'حروح جامع قلاوون',
          'salam aleikum ayez arooh el gami3',
          'issalamu aleku ayez arooh el gami3',
          'ayez arooh gami3 qalawun',
        ],
        set: ['fanus:omar'],
        rewardOnce: 'fanus:omar:xp',
        reward: { xp: 20, friend: 'Omar', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['وعليكم السلام! حاضر، حروح معاك للجامع.', '«W-ʿalēku s-salām! Ḥāḍir, ḥarūḥ maʿāk lil-gāmiʿ.» E a paz esteja com você! Pois não, vou com você até a mesquita.'],
            A2: ['وعليكم السلام يا باشا! حاضر، حروح معاك بالتاكسي لحد جامع قلاوون.', 'E a paz esteja com você, chefe! Pois não, vou com você de táxi até a mesquita de Qalawun.'],
            B1: ['وعليكم السلام يا باشا! حاضر، حروح معاك بالتاكسي حالا ونوصل فانوس أميرة لباب جامع قلاوون.', 'E a paz esteja com você, chefe! Pois não, vou com você de táxi agora mesmo e entregamos a lanterna da Amira na porta da mesquita de Qalawun.'],
          }),
          diz('omar', {
            A1: ['الفانوس حينور الشارع! مع السلامة!', '«Il-fānūs ḥaynawwar iš-šāriʿ! Maʿa s-salāma!» A lanterna vai iluminar a rua! Vá em paz!'],
            A2: ['الفانوس حينور شارع المعز بالليل! شكرا يا باشا، مع السلامة!', 'A lanterna vai iluminar a rua al-Muizz à noite! Obrigado, chefe, vá em paz!'],
            B1: ['الفانوس النحاس حينور شارع المعز كله بالليل! شكرا على مساعدتك يا باشا، مع السلامة!', 'A lanterna de cobre vai iluminar a rua al-Muizz inteira à noite! Obrigado pela sua ajuda, chefe, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: preço da corrida entre vizinhos
        de: 'التاكسي للجامع بكام؟',
        pt: por('«It-taksi lil-gāmiʿ bikām?» Quanto custa o táxi até a mesquita?', 'Quanto custa o táxi até a mesquita?', 'Quanto custa o táxi até a mesquita?'),
        ok: true,
        info: true,
        producoes: ['التاكسي للجامع بكام', 'بكام التاكسي للجامع', 'بكام للجامع', 'el taxi lel gami3 bekam'],
        reply: [diz('omar', {
          A1: ['ببلاش يا باشا! أميرة وهدى جيراني.', '«Bablāš ya bāša! Amīra w-Hoda gīrāni.» De graça, chefe! A Amira e a Hoda são minhas vizinhas.'],
          A2: ['ببلاش يا باشا، مفيش فلوس! أميرة وهدى جيراني في الشارع.', 'De graça, chefe, sem dinheiro! A Amira e a Hoda são minhas vizinhas na rua.'],
          B1: ['ببلاش يا باشا، مفيش فلوس بين الجيران! أميرة وهدى جيراني من زمان.', 'De graça, chefe, não tem dinheiro entre vizinhos! A Amira e a Hoda são minhas vizinhas há muito tempo.'],
        })],
      },
    ],
  }

  return { amira_fanus, hoda_fanus, omar_fanus }
}

export const FANUS: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já conheceu a sala da Amira (amira:oda). */
export const FIO_FANUS: Fio = {
  id: 'fanus',
  titulo: 'A lanterna da mesquita',
  abre: 'amira:oda',
  etapas: [
    { feito: 'fanus:amira', objetivo: 'Negocie a lanterna com a Amira no Largo do Khan', onde: 'Amira, na calçada norte do Largo do Khan' },
    { feito: 'fanus:hoda', objetivo: 'Pergunte à Hoda onde fica a mesquita de Qalawun', onde: 'Hoda, na barraca de kushari em frente à ahwa do ʿAmm Sayyid' },
    { feito: 'fanus:omar', objetivo: 'Cumprimente o Omar e combine a corrida até a mesquita de Qalawun', onde: 'Omar, na entrada sul do Suq al-Sagha' },
  ],
}
