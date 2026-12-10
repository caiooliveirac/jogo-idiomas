// Missão "O remédio do Dr. Tarek" (fio `dawa` do caderno; issue #1006). Gancho: depois que o herói visita a
// farmácia do Dr. Tarek (`tarek:saydaliyya`, calçada leste entre a Nadia e o Sabil-Kuttab de Katkhuda, onde o
// farmacêutico explica que o remédio دوا se toma com água مية depois de comer, que البنك é o banco de dinheiro e
// que o Hasan traz chá às 10h), a Amira (calçada norte do Largo do Khan) acolhe o visitante com água e chá — sem
// café — para acompanhar o remédio (مفيش مشكلة! عايز مية للدوا وشاي.). Na calçada oeste em frente ao Sabil-Kuttab
// de Katkhuda, a Sitt Zeinab confirma o caminho reto passando atrás da farmácia até a barraca da Hoda (أروح لهدى
// إزاي؟ امشي ورا، يمين ولا شمال؟), e na barraca de kushari em frente à ahwa a Hoda serve um prato quente a 20
// libras (sem chá!) antes do remédio (عايز طبق كشري، بحب الكشري. الحساب لو سمحت.).
// Fato real: Dr. Tarek fica na calçada leste (x 3.2, z -32) entre Nadia (z -21) e Katkhuda (z -44); Zeinab fica na
// calçada oeste em frente ao sabil (x -3.2, z -43.5); Amira fica na calçada norte do Largo do Khan (x 34, z -49.5)
// e oferece chá ou água, nunca café; Hoda fica na calçada leste em frente à ahwa (x 3.2, z 3), prato a 20 libras e
// não gosta nem serve chá.
// Paralela aos fios `fanus`, `dikka`, `roshitta`, `kora`, `balah`, `tilifon` e `mahatta`. Moradores com ficha
// autoral (hasan, sayyid, salma, nadia, karim, tarek) seguem de nó único: este fio passa por Amira → Zeinab → Hoda.
// Norte: Kallimni Bishweesh Módulos 6.2, 8.1, 8.2, 9.1, 6.1, 10.2 e 9.2 / jogo-cairo — exercita `arz.lex.صيدلية`,
// `arz.lex.دوا`, `arz.lex.مية`, `arz.lex.شاي`, `arz.can.perguntar-por-servicos`, `arz.gram.fih`,
// `arz.can.falar-do-trabalho`, `arz.can.visitar-e-convidar`, `arz.can.oferecer-e-aceitar`,
// `arz.can.perguntar-caminho`, `arz.gram.imperativo`, `arz.gram.preposicoes-de-lugar`, `arz.can.pedir-comida`,
// `arz.can.falar-de-gostos` e `arz.gram.negacao-ma-sh`.
// Só dados (T-06). Flags `dawa:*` ficam na memória da cidade. Feminino estrito na Amira, na Zeinab e na Hoda.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Amira (calçada norte do Largo do Khan): acolhe quem veio da farmácia do Dr. Tarek com água e chá (sem café).
  const amira_dawa: DialogNode = {
    curriculo: [
      'arz.lex.صيدلية', 'arz.lex.دوا', 'arz.lex.مية', 'arz.lex.شاي',
      'arz.can.perguntar-por-servicos', 'arz.gram.fih', 'arz.can.falar-do-trabalho',
      'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar',
    ],
    lines: [
      diz('amira', {
        A1: ['اتفضل يا حبيبي! نورت! جيت من صيدلية طارق؟', '«Itfaḍḍal ya ḥabībi! Nawwart! Gīt min ṣaydaliyyit Ṭāriʾ?» Entre, meu querido! Bem-vindo! Você veio da farmácia do Tarek?'],
        A2: ['اتفضل يا حبيبي! نورت ساحة الخان! سمعت إنك كنت في صيدلية الدكتور طارق.', 'Entre, meu querido! Bem-vindo ao Largo do Khan! Ouvi que você esteve na farmácia do Dr. Tarek.'],
        B1: ['اتفضل يا حبيبي! نورت ساحة الخان! سمعت إنك لسه جاي من صيدلية الدكتور طارق على الرصيف الشرقي ومعاك دوا.', 'Entre, meu querido! Bem-vindo ao Largo do Khan! Ouvi que você acabou de vir da farmácia do Dr. Tarek na calçada leste com remédio.'],
      }),
      diz('amira', {
        A1: ['الدوا مع مية. تشرب إيه؟ عندي شاي ومية.', '«Id-dawa maʿa mayya. Tišrab ʾē? ʿAndi šāy w-mayya.» O remédio vai com água. O que você bebe? Tenho chá e água.'],
        A2: ['الدوا يتاخد مع مية! تشرب إيه؟ عندي شاي ومية، مفيش قهوة هنا.', 'O remédio se toma com água! O que você bebe? Tenho chá e água, não tem café aqui.'],
        B1: ['دكتور طارق دايما يقول الدوا يتاخد مع مية بعد الأكل! تشرب إيه يا حبيبي؟ عندي شاي ومية ساقعة، مفيش قهوة هنا.', 'O Dr. Tarek sempre diz que o remédio se toma com água depois da comida! O que você bebe, meu querido? Tenho chá e água fresca, não tem café aqui.'],
      }),
      // eco exclusivo do fio paralelo `mahatta` (flag própria, nunca flag antiga)
      diz('amira', {
        A1: ['سمعت ست زينب علمتك الطريق من محطة مصر!', '«Simiʿt sitt Zēnab ʿallimitak iṭ-ṭarīʾ min maḥaṭṭit Maṣr!» Ouvi que a Sitt Zeinab te ensinou o caminho desde a estação Masr!'],
        A2: ['سمعت إن ست زينب علمتك الطريق من محطة مصر لعمر في سوق الصاغة!', 'Ouvi que a Sitt Zeinab te ensinou o caminho da estação Masr até o Omar no Suq al-Sagha!'],
        B1: ['سمعت إن ست زينب وقفت معاك عند السبيل وعلمتك الطريق من محطة مصر لحد عمر في سوق الصاغة!', 'Ouvi que a Sitt Zeinab parou com você no sabil e te ensinou o caminho da estação Masr até o Omar no Suq al-Sagha!'],
      }, 'mahatta:zeinab'),
    ],
    choices: [
      { // errada: pedir café no banco de dinheiro (Amira não serve café e البنك é banco de dinheiro!)
        de: 'عايز قهوة من البنك، مفيش دوا.',
        pt: por('«ʿĀyiz ʾahwa min il-bank, mafīš dawa.» Quero café do banco, não tem remédio.', 'Quero café do banco, não tem remédio.', 'Quero café do banco, não tem remédio.'),
        ok: false,
        producoes: ['عايز قهوة من البنك مفيش دوا', 'عايز قهوة من البنك', 'قهوة من البنك', 'ayez ahwa men el bank'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي! البنك للفلوس والقهوة عند عم سيد.', '«Laʾ ya ḥabībi! Il-bank lil-fulūs wil-ʾahwa ʿand ʿAmm Sayyid.» Não, meu querido! O banco é para dinheiro e o café é com o Amm Sayyid.'],
            A2: ['لأ يا حبيبي! البنك للفلوس والقهوة عند عم سيد، هنا عندي مية وشاي للدوا.', 'Não, meu querido! O banco é para dinheiro e o café é com o Amm Sayyid, aqui tenho água e chá para o remédio.'],
            B1: ['لأ يا حبيبي! البنك بعيد وبتاع الفلوس ومش الدكة، والقهوة عند عم سيد؛ هنا عندي مية ساقعة وشاي عشان دوا دكتور طارق.', 'Não, meu querido! O banco é longe e de dinheiro, não o banco de madeira, e o café é com o Amm Sayyid; aqui tenho água fresca e chá para o remédio do Dr. Tarek.'],
          }),
          diz('amira', {
            A1: ['قول: مفيش مشكلة! عايز مية للدوا وشاي.', '«ʾŪl: mafīš muškila! ʿĀyiz mayya lid-dawa w-šāy.» Diga: sem problema! Quero água para o remédio e chá.'],
            A2: ['قول: مفيش مشكلة! عايز مية للدوا وشاي.', 'Diga: sem problema! Quero água para o remédio e chá.'],
            B1: ['قول: مفيش مشكلة! عايز مية للدوا وشاي.', 'Diga: sem problema! Quero água para o remédio e chá.'],
          }),
        ],
      },
      { // certa: aceita água para o remédio e chá sem problema; fecha etapa 1
        de: 'مفيش مشكلة! عايز مية للدوا وشاي.',
        pt: por('«Mafīš muškila! ʿĀyiz mayya lid-dawa w-šāy.» Sem problema! Quero água para o remédio e chá.', 'Sem problema! Quero água para o remédio e chá.', 'Sem problema! Quero água para o remédio e chá.'),
        ok: true,
        producoes: [
          'عادي خالص، ممكن كوباية مية عشان الدوا وكوباية شاي',
          'ولا يهمك، هاتي لي مية أشرب بيها الدوا وشوية شاي',
          'مش مهم القهوة، أديني مية للدوا وشاي سخن',
          'adi khales hatili kubayet mayya lil dawa w shay',
        ],
        set: ['dawa:amira'],
        rewardOnce: 'dawa:amira:xp',
        reward: { xp: 10, friend: 'Amira', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['اتفضل المية والشاي! شكرا يا حبيبي!', '«Itfaḍḍal il-mayya wiš-šāy! Šukran ya ḥabībi!» Aqui está a água e o chá! Obrigada, meu querido!'],
            A2: ['اتفضل كوباية المية الساقعة والشاي الحلو! شكرا أوي يا حبيبي على زيارتك!', 'Aqui está o copo de água fresca e o chá gostoso! Muito obrigada, meu querido, pela visita!'],
            B1: ['اتفضل كوباية المية الساقعة وكوباية الشاي السخن، خد المية معاك عشان الدوا! شكرا أوي يا حبيبي على القعدة الحلوة دي!', 'Aqui está o copo de água fresca e o copo de chá quente, leve a água com você para o remédio! Muito obrigada, meu querido, por essa conversa boa!'],
          }),
          diz('amira', {
            A1: ['روح لست زينب عند السبيل عشان طريق هدى!', '«Rūḥ li-sitt Zēnab ʿand is-sabīl ʿašān ṭarīʾ Hoda!» Vá até a Sitt Zeinab no sabil para o caminho da Hoda!'],
            A2: ['عدي على ست زينب قدام السبيل تسألها على طريق هدى عشان تاكل قبل الدوا!', 'Passe na Sitt Zeinab em frente ao sabil para perguntar o caminho da Hoda e comer antes do remédio!'],
            B1: ['عدي على ست زينب على الرصيف الغربي قدام السبيل، وهي حتقولك الطريق المباشر لهدى عشان تاكل كشري سخن قبل الدوا!', 'Passe na Sitt Zeinab na calçada oeste em frente ao sabil, e ela vai te dizer o caminho direto até a Hoda para comer kushari quente antes do remédio!'],
          }),
        ],
      },
      { // curiosidade: confirma que o Dr. Tarek é o único farmacêutico na rua e que o Hasan leva chá às 10h
        de: 'دكتور طارق بيقول أنا دكتور، فيه صيدلية هنا غيره؟',
        pt: por('«Doktōr Ṭāriʾ biyʾūl ana doktōr, fī ṣaydaliyya hina ġēru?» O Dr. Tarek diz "eu sou doutor"; tem farmácia aqui além da dele?', 'O Dr. Tarek diz "eu sou doutor"; tem farmácia aqui além da dele?', 'O Dr. Tarek diz "eu sou doutor"; tem farmácia aqui além da dele?'),
        ok: true,
        info: true,
        producoes: ['فيه صيدلية هنا غير دكتور طارق', 'دكتور طارق بيقول أنا دكتور', 'فيه صيدلية تانية هنا', 'fi saydaliyya tanya gher tarek'],
        reply: [diz('amira', {
          A1: ['لأ، هو صيدلي قديم، وحسن يجيب شاي عشرة.', '«Laʾ, huwwa ṣaydali ʾadīm, w-Ḥasan yigīb šāy ʿašara.» Não, ele é farmacêutico antigo, e o Hasan leva chá às dez.'],
          A2: ['لأ يا حبيبي، هو الصيدلي الوحيد بين نادية والسبيل، وحسن يجيب شاي الساعة عشرة.', 'Não, meu querido, ele é o único farmacêutico entre a Nadia e o sabil, e o Hasan leva chá às dez.'],
          B1: ['لأ يا حبيبي، دكتور طارق الصيدلي الوحيد على الرصيف الشرقي بين نادية والسبيل، وكل يوم حسن بيجيب له شاي الساعة عشرة الصبح.', 'Não, meu querido, o Dr. Tarek é o único farmacêutico na calçada leste entre a Nadia e o sabil, e todo dia o Hasan leva chá para ele às dez da manhã.'],
        })],
      },
    ],
  }

  // 2. Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda): confirma o caminho reto sul até a Hoda.
  const zeinab_dawa: DialogNode = {
    curriculo: [
      'arz.lex.صيدلية', 'arz.lex.دوا', 'arz.lex.مية',
      'arz.can.perguntar-caminho', 'arz.gram.imperativo', 'arz.gram.preposicoes-de-lugar',
    ],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! أميرة أدتك مية للدوا؟', '«Ahlan ya ḥabībi! Amīra idditak mayya lid-dawa?» Olá, meu querido! A Amira te deu água para o remédio?'],
        A2: ['أهلا يا حبيبي! أميرة بعتتك من ساحة الخان بالمية عشان دوا الدكتور طارق؟', 'Olá, meu querido! A Amira te mandou do Largo do Khan com a água para o remédio do Dr. Tarek?'],
        B1: ['أهلا يا حبيبي! أميرة بعتت لي خبر إنك خدت منها مية وشاي عشان دوا الدكتور طارق ورايح تاكل عند هدى.', 'Olá, meu querido! A Amira me mandou recado que você pegou água e chá com ela para o remédio do Dr. Tarek e está indo comer na Hoda.'],
      }),
      diz('zeinab', {
        A1: ['هدى قدام القهوة ورا الصيدلية. تسأل على الطريق؟', '«Hoda ʾuddām il-ʾahwa wara ṣ-ṣaydaliyya. Tisʾal ʿala ṭ-ṭarīʾ?» A Hoda fica em frente à ahwa depois da farmácia. Vai perguntar o caminho?'],
        A2: ['هدى قدام قهوة عم سيد ورا صيدلية الدكتور طارق في الجنوب. تسألني على الطريق؟', 'A Hoda fica em frente à ahwa do Amm Sayyid depois da farmácia do Dr. Tarek ao sul. Vai me perguntar o caminho?'],
        B1: ['عربية الكشري بتاعة هدى قدام قهوة عم سيد، ورا صيدلية الدكتور طارق على الرصيف الشرقي. تعرف تراجع معايا الطريق بالاتجاهات؟', 'A barraca de kushari da Hoda fica em frente à ahwa do Amm Sayyid, depois da farmácia do Dr. Tarek na calçada leste. Sabe revisar comigo o caminho com as direções?'],
      }),
      // eco exclusivo do fio paralelo `mahatta` (flag própria)
      diz('zeinab', {
        A1: ['عمر جهزلك تذكرة قطر لإسكندرية بخمسين جنيه!', '«ʿOmar gahhizlak tazkarit ʾaṭr li-Iskandariyya bi-xamsīn ginēh!» O Omar preparou sua passagem de trem para Alexandria por cinquenta libras!'],
        A2: ['عمر بعت خبر إنك حجزت معاه تاكسي وتذكرة القطر لإسكندرية بخمسين جنيه!', 'O Omar mandou recado que você combinou táxi e passagem de trem para Alexandria por cinquenta libras com ele!'],
        B1: ['عمر بعت لي خبر من سوق الصاغة إنك اتفقت معاه على تاكسي لمحطة مصر وتذكرة القطر لإسكندرية بخمسين جنيه!', 'O Omar me mandou recado do Suq al-Sagha que você combinou com ele táxi para a estação Masr e passagem de trem para Alexandria por cinquenta libras!'],
      }, 'mahatta:omar'),
    ],
    choices: [
      { // errada: virar à direita no banco (não tem banco aqui e o caminho para Hoda é reto ao sul)
        de: 'ألف يمين عند البنك عشان الكشري.',
        pt: por('«Aliff yimīn ʿand il-bank ʿašān il-kušari.» Viro à direita no banco para o kushari.', 'Viro à direita no banco para o kushari.', 'Viro à direita no banco para o kushari.'),
        ok: false,
        producoes: ['ألف يمين عند البنك عشان الكشري', 'ألف يمين عند البنك', 'البنك يمين عشان الكشري', 'alef yemin and el bank ashan el koshari'],
        reply: [
          diz('zeinab', {
            A1: ['لأ يا حبيبي! مفيش بنك، هدى ورا الصيدلية.', '«Laʾ ya ḥabībi! Mafīš bank, Hoda wara ṣ-ṣaydaliyya.» Não, meu querido! Não tem banco, a Hoda fica depois da farmácia.'],
            A2: ['لأ يا حبيبي! البنك بعيد ومش هنا، هدى على طول ورا صيدلية الدكتور طارق.', 'Não, meu querido! O banco é longe e não fica aqui, a Hoda fica reto depois da farmácia do Dr. Tarek.'],
            B1: ['لأ يا حبيبي! البنك بعيد خالص عن شارع المعز، أما هدى فعلى طول ناحية الجنوب ورا صيدلية الدكتور طارق قدام القهوة.', 'Não, meu querido! O banco fica bem longe da rua al-Muizz; já a Hoda fica reto para o sul depois da farmácia do Dr. Tarek em frente à ahwa.'],
          }),
          diz('zeinab', {
            A1: ['اسأل: أروح لهدى إزاي؟ امشي ورا، يمين ولا شمال؟', '«Isʾal: arūḥ li-Hoda izzāy? Imši wara, yimīn wala šimāl?» Pergunte: como vou até a Hoda? Ande para trás, direita ou esquerda?'],
            A2: ['اسأل: أروح لهدى إزاي؟ امشي ورا، يمين ولا شمال؟', 'Pergunte: como vou até a Hoda? Ande para trás, direita ou esquerda?'],
            B1: ['اسأل: أروح لهدى إزاي؟ امشي ورا، يمين ولا شمال؟', 'Pergunte: como vou até a Hoda? Ande para trás, direita ou esquerda?'],
          }),
        ],
      },
      { // certa: confirma o caminho reto passando pela farmácia (يمين/شمال/امشي/ورا); fecha etapa 2
        de: 'أروح لهدى إزاي؟ امشي ورا، يمين ولا شمال؟',
        pt: por('«Arūḥ li-Hoda izzāy? Imši wara, yimīn wala šimāl?» Como vou até a Hoda? Ande para trás, direita ou esquerda?', 'Como vou até a Hoda? Ande para trás, direita ou esquerda?', 'Como vou até a Hoda? Ande para trás, direita ou esquerda?'),
        ok: true,
        producoes: [
          'الطريق لهدى إزاي؟ أفضل ماشي طوالي بعد الصيدلية من غير لفة؟',
          'أوصل لهدى إزاي؟ أنزل طوالي ورا دكتور طارق من غير يمين أو شمال؟',
          'إزاي أوصل لعربية هدى؟ أنزل على طول بعد الصيدلية دوغري؟',
          'ezzay awsal le hoda anzel tawali baad tarek men gher laffa',
        ],
        set: ['dawa:zeinab'],
        rewardOnce: 'dawa:zeinab:xp',
        reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['شاطر يا حبيبي! امشي على طول ورا الصيدلية. شكرا!', '«Šāṭir ya ḥabībi! Imši ʿala ṭūl wara ṣ-ṣaydaliyya. Šukran!» Muito bem, meu querido! Ande reto depois da farmácia. Obrigada!'],
            A2: ['شاطر أوي! امشي على طول جنوب ورا صيدلية طارق تلاقي هدى قدام القهوة. شكرا!', 'Muito bem! Ande reto ao sul depois da farmácia do Tarek e acha a Hoda em frente à ahwa. Obrigada!'],
            B1: ['شاطر أوي يا حبيبي! امشي على طول جنوب من غير ما تلف، ورا صيدلية طارق تلاقي هدى قدام قهوة عم سيد. شكرا أوي!', 'Muito bem mesmo, meu querido! Ande reto ao sul sem virar, depois da farmácia do Tarek você acha a Hoda em frente à ahwa do Amm Sayyid. Muito obrigada!'],
          }),
          diz('zeinab', {
            A1: ['كل كشري عند هدى، وبعدين خد الدوا بالمية!', '«Kul kušari ʿand Hoda, w-baʿdēn xud id-dawa bil-mayya!» Coma kushari na Hoda, e depois tome o remédio com água!'],
            A2: ['روح لهدى كل طبق كشري سخن الأول، وبعد الأكل خد الدوا مع المية!', 'Vá até a Hoda comer um prato de kushari quente primeiro, e depois de comer tome o remédio com a água!'],
            B1: ['انزل لهدى دلوقتي اطلب طبق كشري سخن ومغذي، وبعد الأكل خد دوا الدكتور طارق مع مية أميرة عشان تخف بسرعة!', 'Desça até a Hoda agora e peça um prato de kushari quente e nutritivo, e depois da comida tome o remédio do Dr. Tarek com a água da Amira para melhorar logo!'],
          }),
        ],
      },
      { // curiosidade: confirma que o remédio do Dr. Tarek se toma com água depois da comida
        de: 'الدوا ده يتاخد مع مية بعد الأكل؟',
        pt: por('«Id-dawa da yittāxid maʿa mayya baʿd il-ʾakl?» Esse remédio se toma com água depois da comida?', 'Esse remédio se toma com água depois da comida?', 'Esse remédio se toma com água depois da comida?'),
        ok: true,
        info: true,
        producoes: ['الدوا يتاخد مع مية بعد الأكل', 'أخد الدوا بعد الأكل', 'الدوا بعد الأكل مع مية', 'el dawa baad el akl maa mayya'],
        reply: [diz('zeinab', {
          A1: ['أيوه! دكتور طارق يقول الدوا مع مية بعد الأكل.', '«Aywa! Doktōr Ṭāriʾ yʾūl id-dawa maʿa mayya baʿd il-ʾakl.» Sim! O Dr. Tarek diz: remédio com água depois da comida.'],
          A2: ['أيوه يا حبيبي! دكتور طارق ينبه إن الدوا مع مية بعد الأكل، والكشري دافي وحلو.', 'Sim, meu querido! O Dr. Tarek avisa que o remédio é com água depois da comida, e o kushari é quentinho e bom.'],
          B1: ['أيوه يا حبيبي! دكتور طارق صيدلي فاهم ودايما يقول الدوا يتاخد مع مية بعد الأكل، ومفيش أحلى من كشري هدى قبل الدوا.', 'Sim, meu querido! O Dr. Tarek é um farmacêutico experiente e sempre diz que o remédio se toma com água depois da comida, e não há nada melhor que o kushari da Hoda antes do remédio.'],
        })],
      },
    ],
  }

  // 3. Hoda (barraca de kushari em frente à ahwa): serve prato de kushari a 20 libras (sem chá!) antes do remédio.
  const hoda_dawa: DialogNode = {
    curriculo: [
      'arz.lex.دوا', 'arz.lex.مية', 'arz.lex.شاي',
      'arz.can.pedir-comida', 'arz.can.falar-de-gostos', 'arz.gram.negacao-ma-sh',
    ],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! ست زينب قالت عندك دوا ومية؟', '«Ahlan ya ḥabībi! Sitt Zēnab ʾālit ʿandak dawa w-mayya?» Olá, meu querido! A Sitt Zeinab disse que você está com remédio e água?'],
        A2: ['أهلا يا حبيبي! ست زينب بعتتك عشان تاكل كشري سخن قبل دوا الدكتور طارق!', 'Olá, meu querido! A Sitt Zeinab te mandou para comer kushari quente antes do remédio do Dr. Tarek!'],
        B1: ['أهلا يا حبيبي! ست زينب بعتتك من عند السبيل عشان تاكل طبق كشري سخن قبل ما تاخد دوا الدكتور طارق مع المية!', 'Olá, meu querido! A Sitt Zeinab te mandou do sabil para você comer um prato de kushari quente antes de tomar o remédio do Dr. Tarek com a água!'],
      }),
      diz('hoda', {
        A1: ['أنا بحب الكشري ومابحبش الشاي. عايز إيه؟', '«Ana baḥibb il-kušari w-mabaḥibbiš iš-šāy. ʿĀyiz ʾē?» Eu gosto de kushari e não gosto de chá. O que você quer?'],
        A2: ['أنا بحب الكشري السخن أوي ومابحبش الشاي خالص. تطلب إيه قبل الدوا؟', 'Eu gosto muito de kushari quente e não gosto nada de chá. O que vai pedir antes do remédio?'],
        B1: ['أنا بحب الكشري بتاعي أوي ومابحبش الشاي، والشاي عند عم سيد قدام. قول لي تطلب إيه عشان تاكل وتاخد الدوا؟', 'Eu gosto muito do meu kushari e não gosto de chá, o chá é com o Amm Sayyid em frente. Me diga o que vai pedir para comer e tomar o remédio?'],
      }),
      // eco exclusivo do fio paralelo `mahatta` (flag própria)
      diz('hoda', {
        A1: ['أميرة قالت فرحت بيك أوي في ساحة الخان!', '«Amīra ʾālit firḥit bīk ʾawi fi sāḥit il-xān!» A Amira disse que ficou muito feliz com você no Largo do Khan!'],
        A2: ['أميرة حكت لي إنك فاصلتها بضحكة في ساحة الخان وفرحت بزيارتك أوي!', 'A Amira me contou que você pechinchou com bom humor no Largo do Khan e ela ficou muito feliz com sua visita!'],
        B1: ['أميرة لسه حاكية لي إنك فاصلتها بضحكة حلوة على الفانوس النحاس في ساحة الخان قبل سفرك من محطة مصر!', 'A Amira acabou de me contar que você pechinchou com bom humor pela lanterna de cobre no Largo do Khan antes da sua viagem pela estação Masr!'],
      }, 'mahatta:amira'),
    ],
    choices: [
      { // errada: pedir só chá e dizer que não gosta de kushari (Hoda não serve chá!)
        de: 'عايز شاي بس، مابحبش الكشري.',
        pt: por('«ʿĀyiz šāy bass, mabaḥibbiš il-kušari.» Quero só chá, não gosto de kushari.', 'Quero só chá, não gosto de kushari.', 'Quero só chá, não gosto de kushari.'),
        ok: false,
        producoes: ['عايز شاي بس مابحبش الكشري', 'عايز شاي بس', 'مابحبش الكشري عايز شاي', 'ayez shay bass mabahibbesh el koshari'],
        reply: [
          diz('hoda', {
            A1: ['لأ يا حبيبي! مابحبش الشاي، الشاي عند عم سيد.', '«Laʾ ya ḥabībi! Mabaḥibbiš iš-šāy, iš-šāy ʿand ʿAmm Sayyid.» Não, meu querido! Não gosto de chá, o chá é com o Amm Sayyid.'],
            A2: ['لأ يا حبيبي! مابحبش الشاي، الشاي عند عم سيد قدام، هنا كشري قبل الدوا.', 'Não, meu querido! Não gosto de chá, o chá é com o Amm Sayyid em frente, aqui é kushari antes do remédio.'],
            B1: ['لأ يا حبيبي! إنت عارف إني مابحبش الشاي، الشاي عند عم سيد في القهوة قدام؛ هنا كشري سخن عشان تاكل قبل دوا طارق.', 'Não, meu querido! Você sabe que eu não gosto de chá, o chá é com o Amm Sayyid na ahwa em frente; aqui é kushari quente para comer antes do remédio do Tarek.'],
          }),
          diz('hoda', {
            A1: ['قول: عايز طبق كشري، بحب الكشري. الحساب لو سمحت.', '«ʾŪl: ʿāyiz ṭabaʾ kušari, baḥibb il-kušari. Il-ḥisāb law samaḥt.» Diga: quero um prato de kushari, gosto de kushari. A conta, por favor.'],
            A2: ['قول: عايز طبق كشري، بحب الكشري. الحساب لو سمحت.', 'Diga: quero um prato de kushari, gosto de kushari. A conta, por favor.'],
            B1: ['قول: عايز طبق كشري، بحب الكشري. الحساب لو سمحت.', 'Diga: quero um prato de kushari, gosto de kushari. A conta, por favor.'],
          }),
        ],
      },
      { // certa: pede prato de kushari, diz que gosta e pede a conta; fecha o fio `dawa`
        de: 'عايز طبق كشري، بحب الكشري. الحساب لو سمحت.',
        pt: por('«ʿĀyiz ṭabaʾ kušari, baḥibb il-kušari. Il-ḥisāb law samaḥt.» Quero um prato de kushari, gosto de kushari. A conta, por favor.', 'Quero um prato de kushari, gosto de kushari. A conta, por favor.', 'Quero um prato de kushari, gosto de kushari. A conta, por favor.'),
        ok: true,
        producoes: [
          'هاتي لي طبق كشري سخن عشان بحبه، وبعدين أدفع الحساب',
          'ممكن طبق كشري عشان أكل قبل الدوا، والكشري جميل وبحبه',
          'أكل طبق كشري سخن الأول، بحبه أوي، وبعدين أحاسبك على الحساب',
          'hatili tabaa koshari sukhn ashan bahibbu w baden adfa el hisab',
        ],
        set: ['dawa:hoda'],
        rewardOnce: 'dawa:hoda:xp',
        reward: { xp: 20, friend: 'Hoda', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['اتفضل طبق كشري سخن! الحساب عشرين جنيه. شكرا!', '«Itfaḍḍal ṭabaʾ kušari suxun! Il-ḥisāb ʿišrīn ginēh. Šukran!» Aqui está um prato de kushari quente! A conta são vinte libras. Obrigada!'],
            A2: ['اتفضل أحلى طبق كشري سخن! الحساب عشرين جنيه بس، بالعافية! شكرا يا حبيبي!', 'Aqui está o melhor prato de kushari quente! A conta são só vinte libras, bom apetite! Obrigada, meu querido!'],
            B1: ['اتفضل أحلى طبق كشري سخن بالصلصة والبصل! الحساب عشرين جنيه بس زي العادة، بالعافية عليك! شكرا أوي يا حبيبي!', 'Aqui está o melhor prato de kushari quente com molho e cebola! A conta são só vinte libras como de costume, bom apetite! Muito obrigada, meu querido!'],
          }),
          diz('hoda', {
            A1: ['خد الدوا مع المية بعد الأكل. مع السلامة!', '«Xud id-dawa maʿa l-mayya baʿd il-ʾakl. Maʿa s-salāma!» Tome o remédio com a água depois da comida. Vá em paz!'],
            A2: ['بالعافية يا حبيبي، وبعد الأكل خد دوا دكتور طارق مع المية. مع السلامة!', 'Bom apetite, meu querido, e depois de comer tome o remédio do Dr. Tarek com a água. Vá em paz!'],
            B1: ['بالعافية عليك يا حبيبي، وبعد ما تخلص الطبق خد دوا الدكتور طارق مع مية أميرة عشان تخف بسرعة. نورت الشارع، مع السلامة!', 'Bom apetite, meu querido, e depois de terminar o prato tome o remédio do Dr. Tarek com a água da Amira para melhorar rápido. Que bom que você veio à rua, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: confirma o preço canônico do prato de kushari (20 libras)
        de: 'الحساب عشرين جنيه للطبق؟',
        pt: por('«Il-ḥisāb ʿišrīn ginēh liṭ-ṭabaʾ?» A conta são vinte libras pelo prato?', 'A conta são vinte libras pelo prato?', 'A conta são vinte libras pelo prato?'),
        ok: true,
        info: true,
        producoes: ['الحساب عشرين جنيه للطبق', 'طبق الكشري بعشرين جنيه', 'بكام طبق الكشري', 'el hisab eshrin gineh lel tabaa'],
        reply: [diz('hoda', {
          A1: ['أيوه! عشرين جنيه بس، رز وعدس ومكرونة وبصل.', '«Aywa! ʿIšrīn ginēh bass, ruzz w-ʿadas w-makrūna w-baṣal.» Sim! Só vinte libras, arroz, lentilha, macarrão e cebola.'],
          A2: ['أيوه يا حبيبي! عشرين جنيه بس للطبق، رز وعدس ومكرونة وبصل، مش غالي خالص.', 'Sim, meu querido! Só vinte libras pelo prato, arroz, lentilha, macarrão e cebola, nada caro.'],
          B1: ['أيوه يا حبيبي! عشرين جنيه بس لطبق الكشري السخن بالرز والعدس والمكرونة والبصل، سعر الحي ومغذي أوي قبل الدوا.', 'Sim, meu querido! Só vinte libras pelo prato de kushari quente com arroz, lentilha, macarrão e cebola, preço de bairro e bem nutritivo antes do remédio.'],
        })],
      },
    ],
  }

  return { amira_dawa, zeinab_dawa, hoda_dawa }
}

export const DAWA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já visitou a farmácia do Dr. Tarek (tarek:saydaliyya). */
export const FIO_DAWA: Fio = {
  id: 'dawa',
  titulo: 'O remédio do Dr. Tarek',
  abre: 'tarek:saydaliyya',
  etapas: [
    { feito: 'dawa:amira', objetivo: 'Aceite água e chá na salinha da Amira para acompanhar o remédio do Dr. Tarek', onde: 'Amira, na calçada norte do Largo do Khan' },
    { feito: 'dawa:zeinab', objetivo: 'Confirme com a Sitt Zeinab o caminho do sabil até a barraca de kushari da Hoda', onde: 'Zeinab, na calçada oeste em frente ao Sabil-Kuttab de Katkhuda' },
    { feito: 'dawa:hoda', objetivo: 'Peça um prato de kushari e a conta na Hoda para tomar o remédio depois de comer', onde: 'Hoda, na barraca de kushari em frente à ahwa do Amm Sayyid' },
  ],
}
