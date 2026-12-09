// Missão "As tâmaras da Nadia" (fio `balah` do caderno; issue #993). Gancho: depois que o herói compra frutas na
// banca da Nadia (`nadia:souk`, calçada leste em frente ao Complexo de Qalawun, onde o quilo de bananas custa 20 libras
// — عشرين جنيه — e as tâmaras egípcias بلح مصري são famosas), a Sitt Zeinab (calçada oeste em frente ao Sabil-Kuttab
// de Katkhuda) pede ajuda para encomendar um quilo de tâmaras e bananas da Nadia para uma visita na salinha da Amira
// (عايز كيلو بلح وموز. بكام الكيلو؟). No Largo do Khan, a Amira mostra o livro dela na mesa e as tâmaras da Nadia
// (إيه ده؟ ده كتاب، والبلح ده بتاع مين؟), e na entrada sul do Suq al-Sagha o Omar confirma a quantidade e o preço em
// libras para levar as frutas até o largo (عايز كيلو موز بعشرين جنيه وكيلو بلح.).
// Fato real: a banca da Nadia fica na calçada leste em frente ao Qalawun (x 3.2, z -21), vende bananas a 20 libras o
// quilo (عشرين جنيه) e tâmaras egípcias em جنيه (nunca dólar); a Zeinab fica em frente ao sabil (x -3.2, z -43.5);
// a Amira fica na calçada norte do Largo do Khan (x 34, z -49.5) e oferece chá ou água, nunca café; o Omar fica na
// entrada sul do Suq al-Sagha (x 20.3, z 21) perto da estação Masr.
// Paralela aos fios `fanus`, `dikka`, `roshitta`, `kora` e `tilifon`. Moradores com ficha autoral (hasan, sayyid,
// salma, nadia, karim, tarek) seguem de nó único: este fio passa por Zeinab → Amira → Omar.
// Norte: Kallimni Bishweesh Módulos 2 e 4 / jogo-cairo — exercita `arz.lex.بلح`, `arz.lex.موز`, `arz.lex.كيلو`,
// `arz.lex.جنيه`, `arz.lex.كتاب`, `arz.can.fazer-compras-no-mercado`, `arz.gram.aayiz`, `arz.can.perguntar-preco`,
// `arz.gram.kam`, `arz.can.nomear-objetos`, `arz.gram.da-di`, `arz.can.falar-de-pertences` e `arz.gram.bitaa`.
// Só dados (T-06). Flags `balah:*` ficam na memória da cidade. Feminino estrito na Zeinab e na Amira; masculino no Omar.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda): encomenda de tâmaras e bananas da Nadia.
  const zeinab_balah: DialogNode = {
    curriculo: ['arz.lex.بلح', 'arz.lex.موز', 'arz.lex.كيلو', 'arz.lex.جنيه', 'arz.can.fazer-compras-no-mercado', 'arz.gram.aayiz', 'arz.can.perguntar-preco', 'arz.gram.kam'],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! رحت عند نادية؟', '«Ahlan ya ḥabībi! Ruḥt ʿand Nadya?» Olá, meu querido! Você foi à banca da Nadia?'],
        A2: ['أهلا يا حبيبي! شفتك راجع من عند نادية اللي قدام قلاوون.', 'Olá, meu querido! Vi você voltando da banca da Nadia em frente ao Qalawun.'],
        B1: ['أهلا يا حبيبي! شفتك راجع من عند نادية اللي على الرصيف الشرقي قدام قلاوون، والبلح بتاعها حلو أوي.', 'Olá, meu querido! Vi você voltando da banca da Nadia na calçada leste em frente ao Qalawun, e as tâmaras dela são muito doces.'],
      }),
      diz('zeinab', {
        A1: ['عايزة كيلو بلح وموز لأميرة. السعر بالجنيه!', '«ʿAyza kīlu balaḥ w-mōz li-Amīra. Is-siʿr bil-ginēh!» Quero um quilo de tâmaras e bananas para a Amira. O preço é em libras!'],
        A2: ['أنا عايزة كيلو بلح مصري وكيلو موز عشان زيارة أميرة، وكل حاجة بالجنيه.', 'Eu quero um quilo de tâmaras egípcias e um quilo de bananas para a visita à Amira, e tudo é em libras.'],
        B1: ['أنا عايزة نطلب من نادية كيلو بلح مصري وكيلو موز عشان القعدة عند أميرة، وكله بالجنيه زي العادة.', 'Eu quero encomendar da Nadia um quilo de tâmaras egípcias e um quilo de bananas para o encontro na Amira, tudo em libras como de costume.'],
      }),
      // eco exclusivo do fio paralelo `tilifon` (flag própria, nunca flag antiga)
      diz('zeinab', {
        A1: ['سمعت عمر بيسأل على تليفون عند كريم!', '«Simiʿt ʿOmar biyisʾal ʿala tilifōn ʿand Karīm!» Ouvi que o Omar está perguntando por um celular no Karim!'],
        A2: ['سمعت إن عمر بيسأل على ميعاد التليفون اللي بيتصلح عند كريم جنب السبيل!', 'Ouvi que o Omar está perguntando pelo horário do celular que está no conserto com o Karim perto do sabil!'],
        B1: ['سمعت إن عمر بيسأل على رقم وميعاد التليفون اللي بيتصلح عند كريم على الرصيف الغربي جنب السبيل!', 'Ouvi que o Omar está perguntando pelo número e horário do celular que está no conserto com o Karim na calçada oeste perto do sabil!'],
      }, 'tilifon:omar'),
    ],
    choices: [
      { // errada: pedir chá em dólar na banca de frutas; Zeinab corrige e reformula com a forma certa
        de: 'عايز شاي بالدولار.',
        pt: por('«ʿĀyiz šāy bid-dolār.» Quero chá em dólar.', 'Quero chá em dólar.', 'Quero chá em dólar.'),
        ok: false,
        producoes: ['عايز شاي بالدولار', 'شاي بالدولار', 'عايز شاي من عند نادية', 'ayez shay bel dolar'],
        reply: [
          diz('zeinab', {
            A1: ['لأ يا حبيبي! نادية بتبيع بلح وموز بالجنيه بس.', '«Laʾ ya ḥabībi! Nadya bitbīʿ balaḥ w-mōz bil-ginēh bass.» Não, meu querido! A Nadia só vende tâmaras e bananas em libras.'],
            A2: ['لأ يا حبيبي! الشاي عند عم سيد، ونادية بتبيع بلح وموز بالجنيه مش بالدولار.', 'Não, meu querido! O chá é com o ʿAmm Sayyid, e a Nadia vende tâmaras e bananas em libras, não em dólares.'],
            B1: ['لأ يا حبيبي! الشاي في قهوة عم سيد، أما نادية فبتبيع بلح وموز بس وكل حاجة عندها بالجنيه المصري.', 'Não, meu querido! O chá é na ahwa do ʿAmm Sayyid; já a Nadia só vende tâmaras e bananas e tudo com ela é em libras egípcias.'],
          }),
          diz('zeinab', {
            A1: ['قول: عايز كيلو بلح وموز. بكام الكيلو؟', '«ʾŪl: ʿāyiz kīlu balaḥ w-mōz. Bikām il-kīlu?» Diga: quero um quilo de tâmaras e bananas. Quanto custa o quilo?'],
            A2: ['قول: عايز كيلو بلح وموز. بكام الكيلو؟', 'Diga: quero um quilo de tâmaras e bananas. Quanto custa o quilo?'],
            B1: ['قول: عايز كيلو بلح وموز. بكام الكيلو؟', 'Diga: quero um quilo de tâmaras e bananas. Quanto custa o quilo?'],
          }),
        ],
      },
      { // certa: pede um quilo de tâmaras e bananas e pergunta o preço do quilo; fecha etapa 1
        de: 'عايز كيلو بلح وموز. بكام الكيلو؟',
        pt: por('«ʿĀyiz kīlu balaḥ w-mōz. Bikām il-kīlu?» Quero um quilo de tâmaras e bananas. Quanto custa o quilo?', 'Quero um quilo de tâmaras e bananas. Quanto custa o quilo?', 'Quero um quilo de tâmaras e bananas. Quanto custa o quilo?'),
        ok: true,
        producoes: [
          'محتاج كيلو بلح مصري مع موز، سعر الكيلو كام جنيه؟',
          'عايزة أخد كيلو بلح وموز، أدفع كام جنيه للكيلو؟',
          'ممكن كيلو بلح وموز من السوق؟ الكيلو بكام؟',
          'ayez kilu balah w mooz bekam el kilu',
        ],
        set: ['balah:zeinab'],
        rewardOnce: 'balah:zeinab:xp',
        reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['شاطر يا حبيبي! الموز بعشرين جنيه. شكرا!', '«Šāṭir ya ḥabībi! Il-mōz bi-ʿišrīn ginēh. Šukran!» Muito bem, meu querido! As bananas custam vinte libras. Obrigada!'],
            A2: ['شاطر أوي يا حبيبي! كيلو الموز عند نادية بعشرين جنيه، مش غالي. شكرا!', 'Muito bem mesmo, meu querido! O quilo de bananas na Nadia custa vinte libras, não é caro. Obrigada!'],
            B1: ['شاطر أوي يا حبيبي! كيلو الموز عند نادية بعشرين جنيه بس، سعر الحي ومش غالي خالص. شكرا أوي!', 'Muito bem mesmo, meu querido! O quilo de bananas na Nadia custa só vinte libras, preço de bairro e nada caro. Muito obrigada!'],
          }),
          diz('zeinab', {
            A1: ['روح لأميرة في ساحة الخان! هي مستنية البلح.', '«Rūḥ li-Amīra fi sāḥit il-xān! Hiyya mistanniyya l-balaḥ.» Vá até a Amira no Largo do Khan! Ela está esperando as tâmaras.'],
            A2: ['عدي على أميرة في ساحة الخان عشان تجهز الترابيزة للبلح والموز!', 'Passe na Amira no Largo do Khan para ela preparar a mesa para as tâmaras e bananas!'],
            B1: ['عدي على أميرة على الرصيف الشمالي في ساحة الخان عشان تجهز الترابيزة للبلح والموز قبل ما عمر يجيبهم!', 'Passe na Amira na calçada norte do Largo do Khan para ela preparar a mesa para as tâmaras e bananas antes que o Omar traga tudo!'],
          }),
        ],
      },
      { // curiosidade: confirma o preço canônico das bananas na banca da Nadia (20 libras)
        de: 'الموز بعشرين جنيه عند نادية؟',
        pt: por('«Il-mōz bi-ʿišrīn ginēh ʿand Nadya?» As bananas custam vinte libras na Nadia?', 'As bananas custam vinte libras na Nadia?', 'As bananas custam vinte libras na Nadia?'),
        ok: true,
        info: true,
        producoes: ['الموز بعشرين جنيه عند نادية', 'الكيلو موز بعشرين جنيه', 'الموز عند نادية بعشرين جنيه', 'el mooz be eshrin gineh and nadia'],
        reply: [diz('zeinab', {
          A1: ['أيوه! عشرين جنيه للكيلو، والبلح حلو أوي.', '«Aywa! ʿIšrīn ginēh lil-kīlu, wil-balaḥ ḥilw ʾawi.» Sim! Vinte libras o quilo, e as tâmaras são muito doces.'],
          A2: ['أيوه يا حبيبي! كيلو الموز بعشرين جنيه قدام قلاوون، والبلح المصري بتاعها حلو أوي.', 'Sim, meu querido! O quilo de bananas custa vinte libras em frente ao Qalawun, e as tâmaras egípcias dela são muito doces.'],
          B1: ['أيوه يا حبيبي! كيلو الموز بعشرين جنيه على الرصيف الشرقي قدام قلاوون، والبلح المصري بتاع نادية ملوش زي.', 'Sim, meu querido! O quilo de bananas custa vinte libras na calçada leste em frente ao Qalawun, e as tâmaras egípcias da Nadia são incomparáveis.'],
        })],
      },
    ],
  }

  // 2. Amira (calçada norte do Largo do Khan): mostra o livro na mesa e as tâmaras da Nadia (nomear objetos e pertences).
  const amira_balah: DialogNode = {
    curriculo: ['arz.lex.بلح', 'arz.lex.كتاب', 'arz.can.nomear-objetos', 'arz.gram.da-di', 'arz.can.falar-de-pertences', 'arz.gram.bitaa'],
    lines: [
      diz('amira', {
        A1: ['أهلا يا حبيبي! بص على الترابيزة دي.', '«Ahlan ya ḥabībi! Buṣṣ ʿala t-tarabēza di.» Olá, meu querido! Olhe para esta mesa.'],
        A2: ['أهلا يا حبيبي! نورت ساحة الخان! بص على الحاجة اللي على الترابيزة دي.', 'Olá, meu querido! Que bom que você veio ao Largo do Khan! Olhe para o que está nesta mesa.'],
        B1: ['أهلا يا حبيبي! نورت ساحة الخان! ست زينب قالت لي إنك جاي، بص على الحاجة اللي جهزتها على الترابيزة دي.', 'Olá, meu querido! Que bom que você veio ao Largo do Khan! A Sitt Zeinab me disse que você vinha, olhe para o que preparei nesta mesa.'],
      }),
      diz('amira', {
        A1: ['هنا كتاب وشوية بلح. تسألني عنهم؟', '«Hina kitāb w-šwayyit balaḥ. Tisʾalni ʿanhum?» Aqui tem um livro e umas tâmaras. Vai me perguntar sobre eles?'],
        A2: ['حطيت كتاب في الأوضة ومعاه بلح قبل ما عمر يجيب الباقي. تعرف تسأل بتاع مين؟', 'Coloquei um livro na salinha junto com tâmaras antes do Omar trazer o resto. Sabe perguntar de quem são?'],
        B1: ['حطيت كتاب بتاعي في الأوضة ومعاه شوية بلح مصري قبل ما عمر يجيب الطلبية كلها. تعرف تسمي الحاجة وتسأل بتاع مين؟', 'Coloquei um livro meu na salinha junto com umas tâmaras egípcias antes do Omar trazer a encomenda toda. Sabe nomear o objeto e perguntar de quem é?'],
      }),
      // eco exclusivo do fio paralelo `tilifon` (flag própria)
      diz('amira', {
        A1: ['ست زينب قالت تليفون هدى جاهز عند كريم!', '«Sitt Zēnab ʾālit tilifōn Hoda gāhiz ʿand Karīm!» A Sitt Zeinab disse que o celular da Hoda está pronto no Karim!'],
        A2: ['ست زينب بعتت خبر إن تليفون هدى خلص عند كريم وميعاده الساعة تلاتة ونص!', 'A Sitt Zeinab mandou recado que o celular da Hoda ficou pronto no Karim e o horário é às três e meia!'],
        B1: ['ست زينب لسه قايلة لي إن كراسة كريم فيها ميعاد تليفون هدى وإنه جاهز الساعة تلاتة ونص!', 'A Sitt Zeinab acabou de me contar que o caderno do Karim tem o horário do celular da Hoda e que ele fica pronto às três e meia!'],
      }, 'tilifon:zeinab'),
    ],
    choices: [
      { // errada: dizer que é café da Amira (ela não serve café!); ela corrige e reformula
        de: 'دي قهوة بتاعة أميرة.',
        pt: por('«Di ʾahwa bitāʿit Amīra.» Isso é café da Amira.', 'Isso é café da Amira.', 'Isso é café da Amira.'),
        ok: false,
        producoes: ['دي قهوة بتاعة أميرة', 'القهوة دي بتاعة أميرة', 'دي قهوة هنا', 'di ahwa betaaet amira'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي! مفيش قهوة هنا، ده كتاب وبلح.', '«Laʾ ya ḥabībi! Mafīš ʾahwa hina, da kitāb w-balaḥ.» Não, meu querido! Não tem café aqui, isso é um livro e tâmaras.'],
            A2: ['لأ يا حبيبي! مابعملش قهوة هنا، القهوة عند عم سيد! ده كتاب وده بلح.', 'Não, meu querido! Não faço café aqui, o café é com o ʿAmm Sayyid! Isso é um livro e isso são tâmaras.'],
            B1: ['لأ يا حبيبي! إنت عارف إني بقدم شاي ومية بس، مفيش قهوة هنا! اللي على الترابيزة ده كتاب وده بلح من عند نادية.', 'Não, meu querido! Você sabe que eu só sirvo chá e água, não tem café aqui! O que está na mesa é um livro e tâmaras lá da Nadia.'],
          }),
          diz('amira', {
            A1: ['اسأل: إيه ده؟ ده كتاب، والبلح ده بتاع مين؟', '«Isʾal: ʾē da? Da kitāb, wil-balaḥ da bitāʿ mīn?» Pergunte: o que é isso? É um livro, e de quem são essas tâmaras?'],
            A2: ['اسأل: إيه ده؟ ده كتاب، والبلح ده بتاع مين؟', 'Pergunte: o que é isso? É um livro, e de quem são essas tâmaras?'],
            B1: ['اسأل: إيه ده؟ ده كتاب، والبلح ده بتاع مين؟', 'Pergunte: o que é isso? É um livro, e de quem são essas tâmaras?'],
          }),
        ],
      },
      { // certa: nomeia o livro com إيه ده / ده كتاب e pergunta a posse das tâmaras com بتاع مين; fecha etapa 2
        de: 'إيه ده؟ ده كتاب، والبلح ده بتاع مين؟',
        pt: por('«ʾĒ da? Da kitāb, wil-balaḥ da bitāʿ mīn?» O que é isso? É um livro, e de quem são essas tâmaras?', 'O que é isso? É um livro, e de quem são essas tâmaras?', 'O que é isso? É um livro, e de quem são essas tâmaras?'),
        ok: true,
        producoes: [
          'قوليلي إيه الحاجة دي؟ الكتاب ده بتاعي ولا البلح بتاع نادية؟',
          'ده كتاب فوق الترابيزة، والبلح المصري ده بتاع مين بالظبط؟',
          'هو إيه ده؟ كتاب؟ ولمين البلح اللي عندك؟',
          'eh da da kitab wel balah da betaa min',
        ],
        set: ['balah:amira'],
        rewardOnce: 'balah:amira:xp',
        reward: { xp: 10, friend: 'Amira', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['الكتاب ده بتاعي، والبلح من نادية. شكرا!', '«Il-kitāb da bitāʿi, wil-balaḥ min Nadya. Šukran!» Esse livro é meu, e as tâmaras são da Nadia. Obrigada!'],
            A2: ['برافو يا حبيبي! الكتاب ده بتاعي في الأوضة، والبلح من نادية عشان زينب. شكرا!', 'Muito bem, meu querido! Esse livro é meu na salinha, e as tâmaras são da Nadia para a Zeinab. Obrigada!'],
            B1: ['برافو أوي يا حبيبي! الكتاب ده بتاعي على الترابيزة في الأوضة، والبلح ده من نادية عشان قعدتنا مع ست زينب. شكرا أوي!', 'Muito bem mesmo, meu querido! Esse livro é meu na mesa da salinha, e essas tâmaras são da Nadia para o nosso encontro com a Sitt Zeinab. Muito obrigada!'],
          }),
          diz('amira', {
            A1: ['روح لعمر في سوق الصاغة عشان الموز والبلح!', '«Rūḥ li-ʿOmar fi sūʾ iṣ-ṣāġa ʿašān il-mōz wil-balaḥ!» Vá até o Omar no Suq al-Sagha por causa das bananas e tâmaras!'],
            A2: ['روح لعمر عند مدخل سوق الصاغة وأكد معاه كيلو الموز والبلح بالجنيه.', 'Vá até o Omar na entrada do Suq al-Sagha e confirme com ele o quilo de bananas e as tâmaras em libras.'],
            B1: ['انزل لعمر عند مدخل سوق الصاغة قريب من محطة مصر وأكد معاه طلبية الموز والبلح بالجنيه عشان يجيبها لنا هنا.', 'Desça até o Omar na entrada do Suq al-Sagha perto da estação Masr e confirme com ele a encomenda de bananas e tâmaras em libras para ele trazer aqui para nós.'],
          }),
        ],
      },
      { // curiosidade: pergunta se o livro é da Amira
        de: 'الكتاب ده بتاعك؟',
        pt: por('«Il-kitāb da bitāʿik?» Esse livro é seu?', 'Esse livro é seu?', 'Esse livro é seu?'),
        ok: true,
        info: true,
        producoes: ['الكتاب ده بتاعك', 'ده كتابك يا أميرة', 'الكتاب ده بتاعك إنتي', 'el kitab da betaaek'],
        reply: [diz('amira', {
          A1: ['أيوه، بتاعي! فيه رسم الفوانيس بتاعتي.', '«Aywa, bitāʿi! Fīh rasm il-fawānīs bitāʿti.» Sim, é meu! Tem os desenhos das minhas lanternas.'],
          A2: ['أيوه يا حبيبي، الكتاب ده بتاعي، بكتب فيه أفكار الفوانيس وبسيبه على الترابيزة.', 'Sim, meu querido, esse livro é meu, anoto nele ideias das lanternas e deixo sobre a mesa.'],
          B1: ['أيوه يا حبيبي، الكتاب ده بتاعي من زمان، بكتب فيه رسومات الفوانيس وأسماء صحابي في الشارع وبسيبه في الأوضة.', 'Sim, meu querido, esse livro é meu há muito tempo, anoto nele desenhos das lanternas e nomes dos amigos da rua e deixo na salinha.'],
        })],
      },
    ],
  }

  // 3. Omar (entrada sul do Suq al-Sagha perto da estação Masr): confirma o pedido de bananas a 20 libras e tâmaras.
  const omar_balah: DialogNode = {
    curriculo: ['arz.lex.بلح', 'arz.lex.موز', 'arz.lex.كيلو', 'arz.lex.جنيه', 'arz.can.perguntar-preco', 'arz.can.fazer-compras-no-mercado', 'arz.gram.aayiz', 'arz.gram.kam'],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! أميرة بعتتك عشان نادية؟', '«Ahlan ya bāša! Amīra baʿatitak ʿašān Nadya?» Olá, chefe! A Amira te mandou por causa da Nadia?'],
        A2: ['أهلا يا باشا! أميرة وست زينب بعتوك عشان طلبية الموز والبلح من نادية؟', 'Olá, chefe! A Amira e a Sitt Zeinab te mandaram por causa da encomenda de bananas e tâmaras da Nadia?'],
        B1: ['أهلا يا باشا! أنا مستنيك جنب سوق الصاغة، أميرة وست زينب بعتوك عشان نأكد طلبية الموز والبلح من عند نادية؟', 'Olá, chefe! Eu estava te esperando perto do Suq al-Sagha, a Amira e a Sitt Zeinab te mandaram para confirmarmos a encomenda de bananas e tâmaras na Nadia?'],
      }),
      diz('omar', {
        A1: ['ناخد كام كيلو من نادية؟ الموز بكام جنيه؟', '«Nāxud kām kīlu min Nadya? Il-mōz bikām ginēh?» Quantos quilos pegamos na Nadia? Quanto custam as bananas em libras?'],
        A2: ['قول لي قبل ما أتحرك: عايزين كام كيلو، وكيلو الموز بكام جنيه عند نادية؟', 'Me diga antes de eu sair: quantos quilos queremos, e quanto custa o quilo de bananas em libras na Nadia?'],
        B1: ['قول لي بسرعة قبل ما أتحرك بالعربية: عايزين كام كيلو من عند نادية، والموز بكام جنيه عشان أحاسبها بالظبط؟', 'Me diga rápido antes de eu sair com o carro: quantos quilos queremos da Nadia, e quanto custam as bananas em libras para eu pagar certinho?'],
      }),
      // eco exclusivo do fio paralelo `tilifon` (flag própria)
      diz('omar', {
        A1: ['هدى فرحت إن تليفونها جاهز عند كريم!', '«Hoda firḥit inn tilifōnha gāhiz ʿand Karīm!» A Hoda ficou feliz que o celular dela está pronto no Karim!'],
        A2: ['هدى قالت لي إنك وصلت لها ميعاد التليفون عند كريم وفرحت أوي!', 'A Hoda me contou que você levou a ela o horário do celular no Karim e ela ficou muito feliz!'],
        B1: ['هدى لسه قايلة لي إنك وصلت لها ميعاد التليفون عند كريم الساعة تلاتة ونص وفرحت أوي بمساعدتك!', 'A Hoda acabou de me contar que você levou a ela o horário do celular no Karim às três e meia e ficou muito feliz com a sua ajuda!'],
      }, 'tilifon:hoda'),
    ],
    choices: [
      { // errada: reclamar caro demais e recusar as bananas; o Omar corrige e reformula com o preço real
        de: 'غالي أوي! مش عايز موز.',
        pt: por('«Ġāli ʾawi! Miš ʿāyiz mōz.» Caro demais! Não quero bananas.', 'Caro demais! Não quero bananas.', 'Caro demais! Não quero bananas.'),
        ok: false,
        producoes: ['غالي أوي مش عايز موز', 'غالي أوي', 'مش عايز موز', 'ghali awi mesh ayez mooz'],
        reply: [
          diz('omar', {
            A1: ['لأ يا باشا! عشرين جنيه مش غالي خالص.', '«Laʾ ya bāša! ʿIšrīn ginēh miš ġāli xāliṣ.» Não, chefe! Vinte libras não é nada caro.'],
            A2: ['لأ يا باشا! عشرين جنيه للكيلو عند نادية مش غالي، وزينب مستنية الموز والبلح.', 'Não, chefe! Vinte libras o quilo na Nadia não é caro, e a Zeinab está esperando as bananas e as tâmaras.'],
            B1: ['لأ يا باشا! عشرين جنيه لكيلو الموز عند نادية مش غالي خالص، وست زينب وأميرة مستنيين الموز والبلح النهارده.', 'Não, chefe! Vinte libras pelo quilo de bananas na Nadia não é nada caro, e a Sitt Zeinab e a Amira estão esperando as bananas e as tâmaras hoje.'],
          }),
          diz('omar', {
            A1: ['قول: عايز كيلو موز بعشرين جنيه وكيلو بلح.', '«ʾŪl: ʿāyiz kīlu mōz bi-ʿišrīn ginēh w-kīlu balaḥ.» Diga: quero um quilo de bananas por vinte libras e um quilo de tâmaras.'],
            A2: ['قول: عايز كيلو موز بعشرين جنيه وكيلو بلح.', 'Diga: quero um quilo de bananas por vinte libras e um quilo de tâmaras.'],
            B1: ['قول: عايز كيلو موز بعشرين جنيه وكيلو بلح.', 'Diga: quero um quilo de bananas por vinte libras e um quilo de tâmaras.'],
          }),
        ],
      },
      { // certa: confirma o quilo de bananas a 20 libras e o quilo de tâmaras; fecha o fio `balah`
        de: 'عايز كيلو موز بعشرين جنيه وكيلو بلح.',
        pt: por('«ʿĀyiz kīlu mōz bi-ʿišrīn ginēh w-kīlu balaḥ.» Quero um quilo de bananas por vinte libras e um quilo de tâmaras.', 'Quero um quilo de bananas por vinte libras e um quilo de tâmaras.', 'Quero um quilo de bananas por vinte libras e um quilo de tâmaras.'),
        ok: true,
        producoes: [
          'هات كيلو موز بسعر عشرين جنيه ومعاه كيلو بلح مصري',
          'محتاجين كيلو موز بعشرين جنيه وكيلو بلح من عند نادية',
          'عايز أخد كيلو موز بعشرين جنيه وكيلو بلح للزيارة',
          'ayez kilu mooz be eshrin gineh w kilu balah',
        ],
        set: ['balah:omar'],
        rewardOnce: 'balah:omar:xp',
        reward: { xp: 20, friend: 'Omar', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['تمام يا باشا! حروح لنادية حالا. شكرا!', '«Tamām ya bāša! Ḥarūḥ li-Nadya ḥālan. Šukran!» Combinado, chefe! Vou na Nadia agora mesmo. Obrigado!'],
            A2: ['تمام يا باشا! حعدي على نادية قدام قلاوون وأجيب الموز والبلح. شكرا على مساعدتك!', 'Combinado, chefe! Vou passar na Nadia em frente ao Qalawun e buscar as bananas e as tâmaras. Obrigado pela sua ajuda!'],
            B1: ['تمام يا باشا، كده الحساب واضح! حعدي على نادية قدام قلاوون وأجيب كيلو الموز وكيلو البلح. شكرا أوي على مساعدتك!', 'Combinado, chefe, assim a conta está clara! Vou passar na Nadia em frente ao Qalawun e buscar o quilo de bananas e o quilo de tâmaras. Muito obrigado pela sua ajuda!'],
          }),
          diz('omar', {
            A1: ['حوصل الفاكهة لأميرة وزينب. مع السلامة!', '«Ḥawaṣṣal il-fakha li-Amīra w-Zēnab. Maʿa s-salāma!» Vou levar as frutas para a Amira e a Zeinab. Vá em paz!'],
            A2: ['حوصل الموز والبلح لأميرة في ساحة الخان عشان قعدتهم مع ست زينب. مع السلامة!', 'Vou levar as bananas e as tâmaras para a Amira no Largo do Khan para o encontro delas com a Sitt Zeinab. Vá em paz!'],
            B1: ['حوصل الموز والبلح الطازة لأميرة في ساحة الخان عشان يلحقوا قعدتهم مع ست زينب. نورت سوق الصاغة، مع السلامة!', 'Vou levar as bananas e as tâmaras frescas para a Amira no Largo do Khan para aproveitarem o encontro com a Sitt Zeinab. Que bom que você veio ao Suq al-Sagha, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: pergunta o preço das tâmaras na banca da Nadia
        de: 'البلح عند نادية بكام؟',
        pt: por('«Il-balaḥ ʿand Nadya bikām?» Quanto custam as tâmaras na Nadia?', 'Quanto custam as tâmaras na Nadia?', 'Quanto custam as tâmaras na Nadia?'),
        ok: true,
        info: true,
        producoes: ['البلح عند نادية بكام', 'سعر البلح عند نادية كام', 'البلح المصري بكام عند نادية', 'el balah and nadia bekam'],
        reply: [diz('omar', {
          A1: ['سعره حلو بالجنيه، مش غالي خالص!', '«Siʿru ḥilw bil-ginēh, miš ġāli xāliṣ!» O preço é bom em libras, nada caro!'],
          A2: ['سعر البلح المصري عند نادية حلو بالجنيه، عمرها ما بتغلي على أهل الشارع.', 'O preço das tâmaras egípcias na Nadia é bom em libras, ela nunca cobra caro do pessoal da rua.'],
          B1: ['سعر البلح المصري عند نادية دايما حلو بالجنيه، سعر الحي زي الموز وما بتغليش على أهل شارع المعز أبدا.', 'O preço das tâmaras egípcias na Nadia é sempre bom em libras, preço de bairro como as bananas e ela nunca cobra caro do pessoal da rua al-Muizz.'],
        })],
      },
    ],
  }

  return { zeinab_balah, amira_balah, omar_balah }
}

export const BALAH: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já comprou frutas com a Nadia (nadia:souk). */
export const FIO_BALAH: Fio = {
  id: 'balah',
  titulo: 'As tâmaras da Nadia',
  abre: 'nadia:souk',
  etapas: [
    { feito: 'balah:zeinab', objetivo: 'Combine com a Sitt Zeinab a encomenda de tâmaras e bananas da Nadia', onde: 'Zeinab, na calçada oeste em frente ao Sabil-Kuttab de Katkhuda' },
    { feito: 'balah:amira', objetivo: 'Identifique o livro na mesa e de quem são as tâmaras na salinha da Amira', onde: 'Amira, na calçada norte do Largo do Khan' },
    { feito: 'balah:omar', objetivo: 'Confirme com o Omar o quilo de bananas a vinte libras e as tâmaras', onde: 'Omar, na entrada sul do Suq al-Sagha' },
  ],
}
