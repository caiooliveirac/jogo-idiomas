// Missão "A bolsa no banco" (fio `dikka` do caderno; issue #934). Gancho: um cliente saiu apressado da barraca de
// kushari da Hoda (hoda_kushari) e esqueceu a bolsa (شنطة) no banco de madeira da calçada (دكة — em contraste com
// بنك, banco de dinheiro). O herói localiza a bolsa (الشنطة على الدكة، جنب الكشري), leva notícia ao Omar na entrada
// sul do Suq al-Sagha (صباح الخير! عندي الشنطة من على الدكة), que conta que o dono já embarcou no trem mas é amigo
// da Amira, e fecha na sala da Amira no Largo do Khan deixando a bolsa segura na mesa (مفيش مشكلة! الشنطة على
// الترابيزة في الأوضة).
// Fato real: há um banco de madeira na calçada leste da Shari' al-Muizz logo ao norte da barraca da Hoda; o Omar
// fica na boca sul do Suq al-Sagha perto da estação Masr; a Amira abre cedo na calçada norte do Largo do Khan.
// Paralela ao fio `fanus` (A lanterna da mesquita).
// Moradores com ficha de conversa livre (hasan, sayyid, salma, nadia, karim, tarek) ficam de nó único: por isso o fio
// passa por Hoda → Omar → Amira, que não têm ficha autoral.
// Norte: Kallimni Bishweesh / jogo-cairo — fecha as lacunas `arz.lex.شنطة`, `arz.lex.دكة`,
// `arz.gram.preposicoes-de-lugar` e `arz.can.cumprimentar` (eram `só ouve`, viram `ouve e diz`), além de
// `arz.can.falar-de-habitos`, `arz.can.localizar-na-casa`, `arz.can.visitar-e-convidar` e `arz.can.oferecer-e-aceitar`.
// Só dados (T-06). Flags `dikka:*` ficam na memória da cidade. Feminino estrito na Hoda e na Amira; masculino no Omar.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Hoda (barraca de kushari em frente à ahwa): cliente esqueceu a bolsa (شنطة) no banco de madeira (دكة).
  const hoda_dikka: DialogNode = {
    curriculo: ['arz.lex.شنطة', 'arz.lex.دكة', 'arz.gram.preposicoes-de-lugar'],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! زبون نسي شنطة هنا.', '«Ahlan ya ḥabībi! Zibūn nisi šanṭa hina.» Olá, meu querido! Um cliente esqueceu uma bolsa aqui.'],
        A2: ['أهلا يا حبيبي! فيه زبون كل كشري ومشي بسرعة، ونسي شنطة هنا.', 'Olá, meu querido! Teve um cliente que comeu kushari e saiu depressa, e esqueceu uma bolsa aqui.'],
        B1: ['أهلا يا حبيبي! فيه زبون كل كشري ومشي بسرعة ناحية السوق، ونسي الشنطة بتاعته بره هنا.', 'Olá, meu querido! Teve um cliente que comeu kushari e saiu depressa em direção ao mercado, e esqueceu a bolsa dele aqui fora.'],
      }),
      diz('hoda', {
        A1: ['إنت شايف الشنطة فين؟ على الدكة؟', '«Inta šāyif iš-šanṭa fēn? ʿAla d-dikka?» Onde você está vendo a bolsa? No banco?'],
        A2: ['إنت شايف الشنطة فين يا حبيبي؟ على الدكة الخشب اللي جنبنا؟', 'Onde você está vendo a bolsa, meu querido? No banco de madeira ao nosso lado?'],
        B1: ['إنت شايف الشنطة فين يا حبيبي؟ عشان مش قادرة أسيب الكشري، هي على الدكة الخشب اللي جنبنا؟', 'Onde você está vendo a bolsa, meu querido? Porque não posso largar o kushari — ela está no banco de madeira ao nosso lado?'],
      }),
      // eco do fio paralelo `fanus` (flag própria, nunca flag antiga)
      diz('hoda', {
        A1: ['فانوس أميرة للجامع جميل أوي!', '«Fānūs Amīra lil-gāmiʿ gamīl ʾawi!» A lanterna da Amira para a mesquita é muito bonita!'],
        A2: ['سمعت إنك فاصلت أميرة على الفانوس! الفانوس بتاع الجامع جميل أوي.', 'Ouvi que você pechinchou a lanterna com a Amira! A lanterna da mesquita é muito bonita.'],
        B1: ['سمعت إنك فاصلت أميرة في خان الخليلي على الفانوس! الفانوس بتاع جامع قلاوون حينور الشارع.', 'Ouvi que você pechinchou a lanterna com a Amira no Khan el-Khalili! A lanterna da mesquita de Qalawun vai iluminar a rua.'],
      }, 'fanus:amira'),
    ],
    choices: [
      { // errada: confundir دكة (banco de sentar) com بنك (banco de dinheiro); ela reformula com a forma certa
        de: 'الشنطة في البنك.',
        pt: por('«Iš-šanṭa fi l-bank.» A bolsa está no banco (de dinheiro).', 'A bolsa está no banco (de dinheiro).', 'A bolsa está no banco (de dinheiro).'),
        ok: false,
        producoes: ['الشنطة في البنك', 'في البنك', 'el shanta fel bank', 'fel bank'],
        reply: [
          diz('hoda', {
            A1: ['لأ يا حبيبي! البنك للفلوس. اللي هنا دكة!', '«Laʾ ya ḥabībi! Il-bank lil-fulūs. Illi hina dikka!» Não, meu querido! Banco é para dinheiro. O daqui é um banco de madeira!'],
            A2: ['لأ يا حبيبي! البنك بتاع الفلوس. الكرسي الخشب في الشارع اسمه دكة!', 'Não, meu querido! Banco é o de dinheiro. O assento de madeira na rua se chama dikka!'],
            B1: ['لأ يا حبيبي، البنك ده بتاع الفلوس! لكن الكرسي الخشب اللي في الشارع ده اسمه دكة!', 'Não, meu querido, banco é o de dinheiro! Já esse banco de madeira aqui na rua se chama dikka!'],
          }),
          diz('hoda', {
            A1: ['قول: الشنطة على الدكة، جنب الكشري.', '«ʾŪl: iš-šanṭa ʿala d-dikka, gamb il-kušari.» Diga: a bolsa está no banco, ao lado do kushari.'],
            A2: ['قول: الشنطة على الدكة، جنب الكشري.', 'Diga: a bolsa está no banco, ao lado do kushari.'],
            B1: ['قول: الشنطة على الدكة، جنب الكشري.', 'Diga: a bolsa está no banco, ao lado do kushari.'],
          }),
        ],
      },
      { // certa: confirma a bolsa no banco de madeira ao lado do kushari; grava etapa 1 e manda ao Omar
        de: 'الشنطة على الدكة، جنب الكشري.',
        pt: por('«Iš-šanṭa ʿala d-dikka, gamb il-kušari.» A bolsa está no banco, ao lado do kushari.', 'A bolsa está no banco, ao lado do kushari.', 'A bolsa está no banco, ao lado do kushari.'),
        ok: true,
        producoes: [
          'الشنطة على الدكة، جنب الكشري.',
          'الشنطة على الدكة جنب الكشري',
          'الشنطة فوق الدكة يا هدى',
          'هي على الدكة جنب الشارع',
          'الشنطة على الدكة قدام القهوة',
          'على الدكة جنب الكشري يا هدى',
          'على الدكة جنب الكشري',
          'الشنطة فوق الدكة',
          'الشنطة على الدكة يا هدى',
          'الشنطة على الدكة',
          'على الدكة',
          'el shanta ala el dikka gamb el koshari',
          'el shanta ala el dikka',
          'ala el dikka',
        ],
        set: ['dikka:hoda'],
        rewardOnce: 'dikka:hoda:xp',
        reward: { xp: 10, friend: 'Hoda', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['أيوه، هي دي! شكرا يا حبيبي!', '«Aywa, hiyya di! Šukran ya ḥabībi!» Sim, é essa! Obrigada, meu querido!'],
            A2: ['أيوه، هي دي الشنطة! شكرا أوي يا حبيبي!', 'Sim, é essa a bolsa! Muito obrigada, meu querido!'],
            B1: ['أيوه، هي دي الشنطة اللي نسيها! شكرا أوي يا حبيبي إنك شفتها!', 'Sim, é essa a bolsa que ele esqueceu! Muito obrigada, meu querido, por ter visto!'],
          }),
          diz('hoda', {
            A1: ['الزبون راح لعمر في سوق الصاغة. خد الشنطة لعمر!', '«Iz-zibūn rāḥ li-ʿOmar fi sūʾ iṣ-ṣāġa. Xud iš-šanṭa li-ʿOmar!» O cliente foi falar com o Omar no Suq al-Sagha. Leve a bolsa ao Omar!'],
            A2: ['الزبون قال إنه رايح لعمر سواق التاكسي في سوق الصاغة. خد الشنطة لعمر بسرعة!', 'O cliente disse que ia falar com o Omar, motorista de táxi no Suq al-Sagha. Leve a bolsa ao Omar rápido!'],
            B1: ['الزبون قال وهو ماشي إنه رايح لعمر سواق التاكسي في أول سوق الصاغة. ممكن تاخد الشنطة لعمر قبل ما يمشي؟', 'O cliente disse ao sair que ia falar com o Omar, motorista de táxi no começo do Suq al-Sagha. Pode levar a bolsa ao Omar antes de ele ir embora?'],
          }),
        ],
      },
      { // curiosidade: de quem é a bolsa
        de: 'الشنطة دي بتاعة مين؟',
        pt: por('«Iš-šanṭa di bitāʿit mīn?» De quem é esta bolsa?', 'De quem é esta bolsa?', 'De quem é esta bolsa?'),
        ok: true,
        info: true,
        producoes: ['الشنطة دي بتاعة مين', 'بتاعة مين الشنطة دي', 'الشنطة بتاعة مين', 'el shanta di betaet min'],
        reply: [diz('hoda', {
          A1: ['بتاعة زبون كل كشري هنا. رايح المحطة مع عمر.', '«Bitāʿit zibūn kal kušari hina. Rāyiḥ il-maḥaṭṭa maʿa ʿOmar.» É de um cliente que comeu kushari aqui. Ele está indo para a estação com o Omar.'],
          A2: ['بتاعة زبون طيب كل طبق كشري هنا، وقال إنه رايح المحطة مع عمر.', 'É de um cliente simpático que comeu um prato de kushari aqui, e disse que ia para a estação com o Omar.'],
          B1: ['بتاعة زبون طيب كل طبق كشري عندي، وقال إنه مستعجل عشان يلحق القطر مع عمر في سوق الصاغة.', 'É de um cliente simpático que comeu um prato de kushari comigo, e disse que estava com pressa para pegar o trem com o Omar no Suq al-Sagha.'],
        })],
      },
    ],
  }

  // 2. Omar (entrada sul do Suq al-Sagha): cumprimento matinal + bolsa do banco; manda à Amira (que abre cedo todo dia).
  const omar_dikka: DialogNode = {
    curriculo: ['arz.can.cumprimentar', 'arz.lex.شنطة', 'arz.lex.دكة', 'arz.can.falar-de-habitos'],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! إزيك؟ إيه في إيدك؟', '«Ahlan ya bāša! Izzayyak? ʾĒ fi īdak?» Olá, chefe! Tudo bem? O que há na sua mão?'],
        A2: ['أهلا يا باشا! إزيك النهارده؟ إيه الشنطة اللي في إيدك دي؟', 'Olá, chefe! Tudo bem hoje? Que bolsa é essa na sua mão?'],
        B1: ['أهلا يا باشا! إزيك النهارده؟ شايفك جاي بسرعة ومعاك شنطة، خير؟', 'Olá, chefe! Tudo bem hoje? Estou te vendo vir depressa com uma bolsa, tudo certo?'],
      }),
      // eco do fio paralelo `fanus` (flag própria)
      diz('omar', {
        A1: ['أميرة عملت فانوس لجامع قلاوون!', '«Amīra ʿamalit fānūs li-gāmiʿ ʾAlāwūn!» A Amira fez uma lanterna para a mesquita de Qalawun!'],
        A2: ['أميرة عملت فانوس كبير لجامع قلاوون في شارع المعز!', 'A Amira fez uma lanterna grande para a mesquita de Qalawun na rua al-Muizz!'],
        B1: ['أميرة عملت فانوس نحاس كبير لجامع قلاوون في شارع المعز، شغلها حلو أوي!', 'A Amira fez uma lanterna grande de cobre para a mesquita de Qalawun na rua al-Muizz, o trabalho dela é muito bom!'],
      }, 'fanus:amira'),
    ],
    choices: [
      { // errada: despedir-se ao chegar e pedir passagem; o Omar reformula com cumprimento + bolsa do banco
        de: 'مع السلامة! عايز تذكرة.',
        pt: por('«Maʿa s-salāma! ʿĀyiz tazkara.» Tchau! Quero uma passagem.', 'Tchau! Quero uma passagem.', 'Tchau! Quero uma passagem.'),
        ok: false,
        producoes: ['مع السلامة عايز تذكرة', 'عايز تذكرة', 'تذكرة لو سمحت', 'ma3a salama ayez tazkara'],
        reply: [
          diz('omar', {
            A1: ['إنت لسه جاي يا باشا! ودي شنطة، مش تذكرة.', '«Inta lissa gayy ya bāša! W-di šanṭa, miš tazkara.» Você acabou de chegar, chefe! E isso é uma bolsa, não uma passagem.'],
            A2: ['سلم الأول يا باشا! وإنت جايب شنطة من عند هدى، مش عايز تذكرة.', 'Cumprimente primeiro, chefe! E você está trazendo uma bolsa lá da Hoda, não quer uma passagem.'],
            B1: ['سلم الأول يا باشا قبل ما تقول مع السلامة! دي الشنطة اللي الزبون نسيها عند هدى، مش تذكرة قطر.', 'Cumprimente primeiro, chefe, antes de dizer tchau! Essa é a bolsa que o cliente esqueceu na Hoda, não uma passagem de trem.'],
          }),
          diz('omar', {
            A1: ['قول: صباح الخير! عندي الشنطة من على الدكة.', '«ʾŪl: ṣabāḥ il-xēr! ʿAndi š-šanṭa min ʿala d-dikka.» Diga: bom dia! Estou com a bolsa lá do banco.'],
            A2: ['قول: صباح الخير! عندي الشنطة من على الدكة.', 'Diga: bom dia! Estou com a bolsa lá do banco.'],
            B1: ['قول: صباح الخير! عندي الشنطة من على الدكة.', 'Diga: bom dia! Estou com a bolsa lá do banco.'],
          }),
        ],
      },
      { // certa: cumprimenta e avisa da bolsa achada no banco; grava etapa 2 e manda à Amira
        de: 'صباح الخير! عندي الشنطة من على الدكة.',
        pt: por('«Ṣabāḥ il-xēr! ʿAndi š-šanṭa min ʿala d-dikka.» Bom dia! Estou com a bolsa lá do banco.', 'Bom dia! Estou com a bolsa lá do banco.', 'Bom dia! Estou com a bolsa lá do banco.'),
        ok: true,
        producoes: [
          'صباح الخير! عندي الشنطة من على الدكة.',
          'صباح الخير عندي الشنطة من على الدكة',
          'صباح الخير يا عمر، لقينا الشنطة على الدكة',
          'إزيك يا عمر! دي الشنطة من عند هدى',
          'السلام عليكم يا عمر، عندي الشنطة من الدكة',
          'صباح الخير! الشنطة دي من عند هدى',
          'صباح الخير! الشنطة على الدكة',
          'صباح الخير يا عمر، عندي الشنطة',
          'عندي شنطة من عند هدى',
          'عندي الشنطة من على الدكة',
          'sabah el kheir andi el shanta men ala el dikka',
          'sabah el kheir el shanta ala el dikka',
          'izzayyak ya omar andi el shanta',
        ],
        set: ['dikka:omar'],
        rewardOnce: 'dikka:omar:xp',
        reward: { xp: 10, friend: 'Omar', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['صباح النور! صاحبها ركب القطر. بس هو صاحب أميرة!', '«Ṣabāḥ in-nūr! Ṣāḥibha rikib il-ʾaṭr. Bass huwwa ṣāḥib Amīra!» Bom dia! O dono pegou o trem. Mas ele é amigo da Amira!'],
            A2: ['صباح النور يا باشا! الزبون ركب القطر خلاص، بس هو صاحب أميرة في ساحة الخان.', 'Bom dia, chefe! O cliente já pegou o trem, mas ele é amigo da Amira no Largo do Khan.'],
            B1: ['صباح النور يا باشا! الزبون لحق القطر في محطة مصر خلاص، بس هو صاحب أميرة وبيجي لها كتير.', 'Bom dia, chefe! O cliente já pegou o trem na estação Masr, mas ele é amigo da Amira e passa lá muitas vezes.'],
          }),
          diz('omar', {
            A1: ['هي كل يوم بتفتح بدري. سيب الشنطة عند أميرة!', '«Hiyya kull yōm bitiftaḥ badri. Sīb iš-šanṭa ʿand Amīra!» Ela abre cedo todo dia. Deixe a bolsa com a Amira!'],
            A2: ['أميرة كل يوم بتفتح بدري في ساحة الخان. خد الشنطة لها وهي حتشيلها!', 'A Amira abre cedo todo dia no Largo do Khan. Leve a bolsa para ela e ela vai guardar!'],
            B1: ['أميرة كل يوم بتفتح الأوضة بتاعتها بدري في ساحة الخان. خد الشنطة لها، وهو حيجي ياخدها منها بكرة.', 'A Amira abre a sala dela cedo todo dia no Largo do Khan. Leve a bolsa para ela, e ele vai vir buscá-la amanhã.'],
          }),
        ],
      },
      { // curiosidade: onde foi o dono da bolsa
        de: 'صاحب الشنطة فين؟',
        pt: por('«Ṣāḥib iš-šanṭa fēn?» Onde está o dono da bolsa?', 'Onde está o dono da bolsa?', 'Onde está o dono da bolsa?'),
        ok: true,
        info: true,
        producoes: ['صاحب الشنطة فين', 'فين صاحب الشنطة', 'الزبون فين', 'saheb el shanta fein', 'fein saheb el shanta'],
        reply: [diz('omar', {
          A1: ['ركب القطر من محطة مصر. حيرجع بكرة!', '«Rikib il-ʾaṭr min maḥaṭṭit maṣr. Ḥayirgaʿ bukra!» Pegou o trem na estação Masr. Ele vai voltar amanhã!'],
          A2: ['ركب القطر من محطة مصر الصبح بدري، وحيرجع القاهرة بكرة ياخدها.', 'Pegou o trem na estação Masr de manhã cedo, e vai voltar ao Cairo amanhã para pegá-la.'],
          B1: ['ركب القطر من محطة مصر الصبح بدري رايح شغل، وحيرجع القاهرة بكرة ياخد الشنطة من أميرة.', 'Pegou o trem na estação Masr de manhã cedo a trabalho, e vai voltar ao Cairo amanhã para pegar a bolsa com a Amira.'],
        })],
      },
    ],
  }

  // 3. Amira (Largo do Khan): recebe a bolsa do amigo e o herói a deixa segura sobre a mesa na sala.
  const amira_dikka: DialogNode = {
    curriculo: ['arz.lex.شنطة', 'arz.can.localizar-na-casa', 'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar'],
    lines: [
      diz('amira', {
        A1: ['اتفضل يا حبيبي! نورت الأوضة. دي شنطة صاحبي!', '«Itfaḍḍal ya ḥabībi! Nawwart il-ʾōḍa. Di šanṭit ṣaḥbi!» Entre, meu querido! Que bom que você veio. Essa é a bolsa do meu amigo!'],
        A2: ['اتفضل يا حبيبي! نورت الأوضة. عمر كلمني، دي شنطة صاحبي النحاس!', 'Entre, meu querido! Que bom que você veio. O Omar me avisou, essa é a bolsa do meu amigo artesão de cobre!'],
        B1: ['اتفضل يا حبيبي! نورت الأوضة وساحة الخان. عمر كلمني، دي فعلا شنطة صاحبي اللي بيشتغل في النحاس!', 'Entre, meu querido! Que bom que você veio ao Largo do Khan. O Omar me avisou, essa é mesmo a bolsa do meu amigo que trabalha com cobre!'],
      }),
      diz('amira', {
        A1: ['آسفة على التعب! نحط الشنطة فين؟', '«Āsfa ʿala t-taʿab! Niḥuṭṭ iš-šanṭa fēn?» Desculpe pelo trabalho! Onde colocamos a bolsa?'],
        A2: ['آسفة على التعب يا حبيبي! تشرب إيه؟ ونحط الشنطة فين في الأوضة؟', 'Desculpe pelo trabalho, meu querido! O que você bebe? E onde colocamos a bolsa na sala?'],
        B1: ['آسفة على التعب يا حبيبي! تشرب إيه شاي ولا مية؟ وقولي نحط الشنطة فين عشان تبقى في أمان.', 'Desculpe pelo trabalho, meu querido! O que você bebe, chá ou água? E me diga onde colocar a bolsa para ficar segura.'],
      }),
      // eco do fio paralelo `fanus` (flag própria)
      diz('amira', {
        A1: ['عمر وصل الفانوس للجامع! شكرا يا حبيبي!', '«ʿOmar waṣṣal il-fānūs lil-gāmiʿ! Šukran ya ḥabībi!» O Omar levou a lanterna para a mesquita! Obrigada, meu querido!'],
        A2: ['عمر وصل الفانوس الكبير لجامع قلاوون! شكرا أوي يا حبيبي!', 'O Omar levou a lanterna grande para a mesquita de Qalawun! Muito obrigada, meu querido!'],
        B1: ['عمر لسه قايلي إنه وصل الفانوس النحاس لباب جامع قلاوون! شكرا أوي على مساعدتك يا حبيبي!', 'O Omar acabou de me dizer que levou a lanterna de cobre até a porta da mesquita de Qalawun! Muito obrigada pela sua ajuda, meu querido!'],
      }, 'fanus:omar'),
    ],
    choices: [
      { // errada: deixar a bolsa de novo no banco da rua; a Amira reformula para deixar na mesa da sala
        de: 'الشنطة على الدكة في الشارع.',
        pt: por('«Iš-šanṭa ʿala d-dikka fi š-šāriʿ.» A bolsa está no banco na rua.', 'A bolsa está no banco na rua.', 'A bolsa está no banco na rua.'),
        ok: false,
        producoes: ['الشنطة على الدكة في الشارع', 'على الدكة في الشارع', 'في الشارع', 'el shanta ala el dikka fel sharea'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي! مش في الشارع. جوه في الأوضة!', '«Laʾ ya ḥabībi! Miš fi š-šāriʿ. Guwwa fi l-ʾōḍa!» Não, meu querido! Na rua não. Lá dentro na sala!'],
            A2: ['لأ يا حبيبي، مش بره على الدكة! جوه في الأوضة أحسن وفي أمان أكتر.', 'Não, meu querido, fora no banco não! Aqui dentro na sala é melhor e mais seguro.'],
            B1: ['لأ يا حبيبي، مش حنسيبها تاني بره على الدكة في الشارع! جوه الأوضة أحسن وفي أمان أكتر.', 'Não, meu querido, não vamos deixá-la de novo fora no banco na rua! Dentro da sala é melhor e mais seguro.'],
          }),
          diz('amira', {
            A1: ['قول: مفيش مشكلة! الشنطة على الترابيزة في الأوضة.', '«ʾŪl: mafīš muškila! Iš-šanṭa ʿala t-tarabēza fi l-ʾōḍa.» Diga: sem problema! A bolsa está na mesa, na sala.'],
            A2: ['قول: مفيش مشكلة! الشنطة على الترابيزة في الأوضة.', 'Diga: sem problema! A bolsa está na mesa, na sala.'],
            B1: ['قول: مفيش مشكلة! الشنطة على الترابيزة في الأوضة.', 'Diga: sem problema! A bolsa está na mesa, na sala.'],
          }),
        ],
      },
      { // certa: deixa a bolsa na mesa da sala sem problema; fecha o fio `dikka`
        de: 'مفيش مشكلة! الشنطة على الترابيزة في الأوضة.',
        pt: por('«Mafīš muškila! Iš-šanṭa ʿala t-tarabēza fi l-ʾōḍa.» Sem problema! A bolsa está na mesa, na sala.', 'Sem problema! A bolsa está na mesa, na sala.', 'Sem problema! A bolsa está na mesa, na sala.'),
        ok: true,
        producoes: [
          'مفيش مشكلة! الشنطة على الترابيزة في الأوضة.',
          'مفيش مشكلة الشنطة على الترابيزة في الأوضة',
          'مفيش مشكلة يا أميرة، الشنطة على الترابيزة',
          'اتفضلي الشنطة، حطيتها على الترابيزة',
          'مفيش مشكلة، هي في الأوضة على الترابيزة',
          'الشنطة على الترابيزة يا أميرة',
          'مفيش مشكلة يا أميرة',
          'على الترابيزة في الأوضة',
          'الشنطة في الأوضة',
          'مفيش مشكلة، الشنطة في الأوضة',
          'الشنطة على الترابيزة',
          'mafish moshkela el shanta ala el tarabeza fel oda',
          'mafish moshkela el shanta ala el tarabeza',
          'el shanta ala el tarabeza fel oda',
        ],
        set: ['dikka:amira'],
        rewardOnce: 'dikka:amira:xp',
        reward: { xp: 20, friend: 'Amira', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['شكرا يا حبيبي! أنا مبسوطة أوي. الشنطة في أمان!', '«Šukran ya ḥabībi! Ana mabsūṭa ʾawi. Iš-šanṭa fi amān!» Obrigada, meu querido! Estou muito feliz. A bolsa está segura!'],
            A2: ['شكرا أوي يا حبيبي! أنا مبسوطة بجد، الشنطة هنا في أمان.', 'Muito obrigada, meu querido! Estou feliz de verdade, a bolsa fica segura aqui.'],
            B1: ['شكرا أوي يا حبيبي! أنا مبسوطة بجد، الشنطة على الترابيزة في أمان لحد ما صاحبي يرجع بكرة.', 'Muito obrigada, meu querido! Estou feliz de verdade, a bolsa fica segura na mesa até o meu amigo voltar amanhã.'],
          }),
          diz('amira', {
            A1: ['نورت ساحة الخان! مع السلامة!', '«Nawwart sāḥit il-xān! Maʿa s-salāma!» Que bom que você veio ao Largo do Khan! Vá em paz!'],
            A2: ['نورت ساحة الخان يا حبيبي! تعالى تاني أي وقت، مع السلامة!', 'Que bom que você veio ao Largo do Khan, meu querido! Venha de novo qualquer hora, vá em paz!'],
            B1: ['نورت ساحة الخان والأوضة يا حبيبي! هدى وعمر حيفرحوا إن الشنطة وصلت، مع السلامة!', 'Que bom que você veio ao Largo do Khan e à sala, meu querido! A Hoda e o Omar vão ficar felizes que a bolsa chegou, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: quando o amigo vem buscar a bolsa
        de: 'صاحبك حيجي إمتى؟',
        pt: por('«Ṣaḥbik ḥayīgi imta?» Quando vem o seu amigo?', 'Quando vem o seu amigo?', 'Quando vem o seu amigo?'),
        ok: true,
        info: true,
        producoes: ['صاحبك حيجي إمتى', 'صاحب الشنطة حيجي إمتى', 'حيجي إمتى', 'sahebk hayigi emta', 'hayigi emta'],
        reply: [diz('amira', {
          A1: ['بكرة الصبح بدري. حيفرح أوي!', '«Bukra ṣ-ṣubḥ badri. Ḥayifraḥ ʾawi!» Amanhã de manhã cedo. Ele vai ficar muito feliz!'],
          A2: ['بكرة الصبح بدري، قبل ما السوق يتزحم. حيفرح أوي بالشنطة!', 'Amanhã de manhã cedo, antes de o mercado ficar cheio. Ele vai ficar muito feliz com a bolsa!'],
          B1: ['بكرة الصبح بدري، أول ما يرجع من المحطة. حيفرح أوي لما يلاقي الشنطة جاهزة على الترابيزة!', 'Amanhã de manhã cedo, assim que voltar da estação. Ele vai ficar muito feliz quando encontrar a bolsa pronta na mesa!'],
        })],
      },
    ],
  }

  return { hoda_dikka, omar_dikka, amira_dikka }
}

export const DIKKA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já provou o kushari da Hoda (hoda:kushari). */
export const FIO_DIKKA: Fio = {
  id: 'dikka',
  titulo: 'A bolsa no banco',
  abre: 'hoda:kushari',
  etapas: [
    { feito: 'dikka:hoda', objetivo: 'Ajude a Hoda a localizar a bolsa esquecida no banco da rua', onde: 'Hoda, na barraca de kushari em frente à ahwa do ʿAmm Sayyid' },
    { feito: 'dikka:omar', objetivo: 'Cumprimente o Omar e conte da bolsa achada no banco', onde: 'Omar, na entrada sul do Suq al-Sagha' },
    { feito: 'dikka:amira', objetivo: 'Deixe a bolsa na mesa da sala da Amira para o dono buscar', onde: 'Amira, na calçada norte do Largo do Khan' },
  ],
}
