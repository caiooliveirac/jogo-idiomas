// Missão "A bola da rua" (fio `kora` do caderno; issue #975). Gancho: o Omar (omar_taksi, entrada sul do Suq al-Sagha
// perto da estação Masr) está com a bola de futebol (كورة) das crianças do bairro e pede ajuda para saber onde a turma
// combinou o jogo. O herói cumprimenta o Omar e pergunta pela bola na rua (إزيك! الكورة دي للعب في الشارع؟), pede à
// Sitt Zeinab em frente ao Sabil-Kuttab de Katkhuda o caminho de volta com a bola até a barraca da Hoda (أروح لهدى
// بالكورة إزاي؟ أمشي على طول؟), e fecha com a Hoda conversando sobre gostos de futebol, kushari e chá (بحب الكورة
// والكشري، ومابحبش الشاي.), onde a turma come depois do jogo.
// Fato real: o Omar fica na boca sul do Suq al-Sagha perto da estação Masr (x 20.3, z 21); a Zeinab fica na calçada
// oeste em frente ao sabil (x -3.2, z -43.5); voltando ao sul pela Shari' al-Muizz (+z), a barraca da Hoda (x 3.2,
// z 3) fica à esquerda (calçada leste), em frente à ahwa do ʿAmm Sayyid (calçada oeste).
// Paralela aos fios `fanus`, `dikka` e `roshitta`. Moradores com ficha autoral (hasan, sayyid, salma, nadia, karim,
// tarek) seguem de nó único: este fio passa por Omar → Zeinab → Hoda.
// Norte: Kallimni Bishweesh / jogo-cairo — fecha a lacuna `arz.lex.كورة` (era `só ouve`, vira `ouve e diz`) e reforça
// `arz.lex.شارع`, `arz.lex.سبيل`, `arz.lex.محطة`, `arz.can.falar-de-gostos`, `arz.gram.negacao-ma-sh`,
// `arz.can.perguntar-caminho`, `arz.gram.imperativo` e `arz.can.cumprimentar` (إزيك، آسف).
// Só dados (T-06). Flags `kora:*` ficam na memória da cidade. Masculino estrito no Omar; feminino na Zeinab e na Hoda.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Omar (entrada sul do Suq al-Sagha, perto da estação Masr): está com a bola das crianças do bairro.
  const omar_kora: DialogNode = {
    curriculo: ['arz.lex.كورة', 'arz.lex.شارع', 'arz.lex.محطة', 'arz.can.cumprimentar'],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! معايا كورة الولاد هنا.', '«Ahlan ya bāša! Maʿāya kōrit il-wilād hina.» Olá, chefe! Estou com a bola dos meninos aqui.'],
        A2: ['أهلا يا باشا! ولاد الحارة سابوا الكورة بتاعتهم معايا عند المحطة.', 'Olá, chefe! Os meninos do bairro deixaram a bola deles comigo perto da estação.'],
        B1: ['أهلا يا باشا! ولاد الحارة عدوا من عند محطة مصر وسابوا الكورة بتاعتهم معايا الصبح.', 'Olá, chefe! Os meninos do bairro passaram perto da estação Masr e deixaram a bola deles comigo de manhã.'],
      }),
      diz('omar', {
        A1: ['مش عارف حيلعبوا فين في الشارع النهارده!', '«Miš ʿārif ḥayilʿabu fēn fi š-šāriʿ in-naharda!» Não sei onde eles vão jogar na rua hoje!'],
        A2: ['بس مش عارف هما حيلعبوا فين في شارع المعز النهارده. إيه رأيك؟', 'Mas não sei onde eles vão jogar na rua al-Muizz hoje. O que você acha?'],
        B1: ['بس والله ما أعرفش اتفقوا يلعبوا فين في شارع المعز النهارده، والماتش بتاعهم قريب.', 'Mas sinceramente não sei onde combinaram de jogar na rua al-Muizz hoje, e o jogo deles é daqui a pouco.'],
      }),
      // eco do fio paralelo `roshitta` (flag própria, nunca flag antiga)
      diz('omar', {
        A1: ['سمعت ست زينب نسيت الروشتة عند هدى!', '«Simiʿt sitt Zēnab nisit ir-rōšitta ʿand Hoda!» Ouvi que a Sitt Zeinab esqueceu a receita na Hoda!'],
        A2: ['سمعت إن ست زينب نسيت الروشتة بتاعة الدوا عند هدى بتاعة الكشري!', 'Ouvi que a Sitt Zeinab esqueceu a receita do remédio lá na Hoda do kushari!'],
        B1: ['سمعت إن ست زينب نسيت الروشتة بتاعة الدوا عند هدى وإنك رايح تجيبها لها!', 'Ouvi que a Sitt Zeinab esqueceu a receita do remédio lá na Hoda e que você vai buscá-la para ela!'],
      }, 'roshitta:zeinab'),
    ],
    choices: [
      { // errada: pedir passagem de trem em vez de perguntar sobre a bola; o Omar reformula
        de: 'عايز تذكرة للقطر.',
        pt: por('«ʿĀyiz tazkara lil-ʾaṭr.» Quero uma passagem para o trem.', 'Quero uma passagem para o trem.', 'Quero uma passagem para o trem.'),
        ok: false,
        producoes: ['عايز تذكرة للقطر', 'تذكرة للقطر', 'تذكرة لو سمحت', 'ayez tazkara lel atr'],
        reply: [
          diz('omar', {
            A1: ['مش وقت قطر! دي كورة للعب في الشارع.', '«Miš waʾt ʾaṭr! Di kōra lil-liʿb fi š-šāriʿ.» Não é hora de trem! Isso é uma bola para jogar na rua.'],
            A2: ['التذكرة بعدين يا باشا! دلوقتي عندنا كورة الولاد اللي حيلعبوا بيها في الشارع.', 'A passagem fica para depois, chefe! Agora temos a bola dos meninos com a qual eles vão jogar na rua.'],
            B1: ['تذكرة القطر بعدين يا باشا! دلوقتي عايزين نعرف الولاد حيلعبوا بالكورة دي فين في الشارع.', 'A passagem de trem fica para depois, chefe! Agora precisamos saber onde os meninos vão jogar com essa bola na rua.'],
          }),
          diz('omar', {
            A1: ['قول: إزيك! الكورة دي للعب في الشارع؟', '«ʾŪl: izzayyak! Il-kōra di lil-liʿb fi š-šāriʿ?» Diga: tudo bem com você? Essa bola é para jogar na rua?'],
            A2: ['قول: إزيك! الكورة دي للعب في الشارع؟', 'Diga: tudo bem com você? Essa bola é para jogar na rua?'],
            B1: ['قول: إزيك! الكورة دي للعب في الشارع؟', 'Diga: tudo bem com você? Essa bola é para jogar na rua?'],
          }),
        ],
      },
      { // certa: cumprimenta com إزيك e pergunta sobre a bola na rua; fecha etapa 1 e manda à Zeinab
        de: 'إزيك! الكورة دي للعب في الشارع؟',
        pt: por('«Izzayyak! Il-kōra di lil-liʿb fi š-šāriʿ?» Tudo bem com você? Essa bola é para jogar na rua?', 'Tudo bem com você? Essa bola é para jogar na rua?', 'Tudo bem com você? Essa bola é para jogar na rua?'),
        ok: true,
        producoes: [
          'عامل إيه؟ ولاد الحارة حيلعبوا بالكورة هنا؟',
          'أخبارك إيه؟ الكورة بتاعة العيال في الحي؟',
          'إزيك، هما حيلعبوا كورة فين النهارده؟',
          'izzayyak el kora di lel le3b fel shari3',
        ],
        set: ['kora:omar'],
        rewardOnce: 'kora:omar:xp',
        reward: { xp: 10, friend: 'Omar', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['الحمد لله! أيوه، كورة الولاد. شكرا يا باشا!', '«Il-ḥamdu lillāh! Aywa, kōrit il-wilād. Šukran ya bāša!» Graças a Deus! Sim, a bola dos meninos. Obrigado, chefe!'],
            A2: ['الحمد لله يا باشا! أيوه، دي الكورة بتاعة ولاد الحي. شكرا إنك بتساعدني!', 'Graças a Deus, chefe! Sim, essa é a bola dos meninos do bairro. Obrigado por me ajudar!'],
            B1: ['الحمد لله بخير يا باشا! أيوه، دي الكورة اللي ولاد الحي بيلعبوا بيها كل يوم. شكرا على مساعدتك!', 'Graças a Deus tudo ótimo, chefe! Sim, essa é a bola com a qual os meninos do bairro jogam todo dia. Obrigado pela sua ajuda!'],
          }),
          diz('omar', {
            A1: ['خد الكورة لزينب عند السبيل! هي عارفة كل حاجة.', '«Xud il-kōra li-Zēnab ʿand is-sabīl! Hiyya ʿarfa kull ḥāga.» Leve a bola até a Zeinab no sabil! Ela sabe de tudo.'],
            A2: ['خد الكورة واسأل ست زينب قدام السبيل! هي عارفة الولاد بيتجمعوا فين.', 'Leve a bola e pergunte à Sitt Zeinab em frente ao sabil! Ela sabe onde os meninos se reúnem.'],
            B1: ['خد الكورة واطلع لست زينب قدام سبيل كتخدا! هي عارفة كل ركن في الشارع وحيدلوك الولاد فين.', 'Leve a bola e suba até a Sitt Zeinab em frente ao sabil de Katkhuda! Ela conhece cada canto da rua e vai dizer onde estão os meninos.'],
          }),
        ],
      },
      { // curiosidade: pergunta se achou a bola perto da estação Masr
        de: 'لقيت الكورة عند المحطة؟',
        pt: por('«Laʾēt il-kōra ʿand il-maḥaṭṭa?» Você achou a bola perto da estação?', 'Você achou a bola perto da estação?', 'Você achou a bola perto da estação?'),
        ok: true,
        info: true,
        producoes: ['لقيت الكورة عند المحطة', 'الكورة من عند المحطة', 'جبت الكورة من المحطة', 'la2et el kora and el mahatta'],
        reply: [diz('omar', {
          A1: ['أيوه! الولاد سابوها معايا جنب محطة مصر.', '«Aywa! Il-wilād sabūha maʿāya gamb maḥaṭṭit maṣr.» Sim! Os meninos deixaram-na comigo perto da estação Masr.'],
          A2: ['أيوه يا باشا! الولاد كانوا بيجروا جنب محطة مصر وسابوها معايا أمانة.', 'Sim, chefe! Os meninos estavam correndo perto da estação Masr e deixaram-na comigo de confiança.'],
          B1: ['أيوه يا باشا! الولاد عدوا بيجروا من عند محطة مصر وقالوا لي أشيلها لحد ما يبدأوا اللعب.', 'Sim, chefe! Os meninos passaram correndo perto da estação Masr e me pediram para guardar até começarem o jogo.'],
        })],
      },
    ],
  }

  // 2. Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda): indica o caminho de volta até a Hoda.
  const zeinab_kora: DialogNode = {
    curriculo: ['arz.lex.كورة', 'arz.lex.سبيل', 'arz.can.perguntar-caminho', 'arz.gram.imperativo'],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! إيه ده؟ دي كورة الولاد!', '«Ahlan ya ḥabībi! ʾĒ da? Di kōrit il-wilād!» Olá, meu querido! O que é isso? Essa é a bola dos meninos!'],
        A2: ['أهلا يا حبيبي! إيه ده اللي في إيدك؟ دي كورة الولاد اللي عمر بعتها!', 'Olá, meu querido! O que é isso na sua mão? Essa é a bola dos meninos que o Omar mandou!'],
        B1: ['أهلا يا حبيبي! إيه ده اللي معاك؟ دي كورة ولاد الحارة اللي عمر كان شايلها في سوق الصاغة!', 'Olá, meu querido! O que é isso com você? Essa é a bola dos meninos do bairro que o Omar estava guardando no Suq al-Sagha!'],
      }),
      diz('zeinab', {
        A1: ['الولاد خلصوا لعب عند السبيل وراحوا عند هدى.', '«Il-wilād xallaṣu liʿb ʿand is-sabīl w-rāḥu ʿand Hoda.» Os meninos terminaram de jogar perto do sabil e foram para a Hoda.'],
        A2: ['الولاد خلصوا لعب هنا عند السبيل، ودلوقتي رايحين عند هدى ياكلوا كشري.', 'Os meninos terminaram de jogar aqui perto do sabil, e agora estão indo à Hoda comer kushari.'],
        B1: ['الولاد لعبوا شوية هنا عند السبيل، ودلوقتي اتجمعوا عند هدى عشان ياكلوا كشري بعد الكورة.', 'Os meninos jogaram um pouco aqui perto do sabil, e agora se reuniram na Hoda para comer kushari depois do futebol.'],
      }),
      // eco do fio paralelo `roshitta` (flag própria)
      diz('zeinab', {
        A1: ['الحمد لله هدى لقت الروشتة! شكرا يا حبيبي!', '«Il-ḥamdu lillāh Hoda laʾit ir-rōšitta! Šukran ya ḥabībi!» Graças a Deus a Hoda achou a receita! Obrigada, meu querido!'],
        A2: ['الحمد لله إن هدى لقت الروشتة بتاعتي وبعتتك لأميرة! شكرا يا حبيبي!', 'Graças a Deus que a Hoda achou a minha receita e te mandou à Amira! Obrigada, meu querido!'],
        B1: ['الحمد لله إن هدى لقت الروشتة بتاعة الدوا وبعتتك لأميرة في ساحة الخان! شكرا أوي يا حبيبي!', 'Graças a Deus que a Hoda achou a receita do remédio e te mandou à Amira no Largo do Khan! Muito obrigada, meu querido!'],
      }, 'roshitta:hoda'),
    ],
    choices: [
      { // errada: perguntar o preço da bola das crianças; a Zeinab reformula com a pergunta do caminho
        de: 'بكام الكورة؟',
        pt: por('«Bikām il-kōra?» Quanto custa a bola?', 'Quanto custa a bola?', 'Quanto custa a bola?'),
        ok: false,
        producoes: ['بكام الكورة', 'الكورة بكام', 'سعر الكورة كام', 'bekam el kora'],
        reply: [
          diz('zeinab', {
            A1: ['مش للبيع يا حبيبي! دي كورة الولاد. اسألني!', '«Miš lil-bēʿ ya ḥabībi! Di kōrit il-wilād. Isʾalni!» Não está à venda, meu querido! É a bola dos meninos. Pergunte-me!'],
            A2: ['الكورة مش للبيع يا حبيبي! دي بتاعة الولاد، وإنت عايز توصلها لهدى.', 'A bola não está à venda, meu querido! Ela é dos meninos, e você quer levá-la para a Hoda.'],
            B1: ['الكورة مش للبيع يا حبيبي! دي كورة ولاد الحارة، والمفروض توصلها لهم عند هدى في شارع المعز.', 'A bola não está à venda, meu querido! É a bola dos meninos do bairro, e você deve levá-la para eles na Hoda na rua al-Muizz.'],
          }),
          diz('zeinab', {
            A1: ['اسأل: أروح لهدى بالكورة إزاي؟ أمشي على طول؟', '«Isʾal: arūḥ li-Hoda bil-kōra izzāy? Amši ʿala ṭūl?» Pergunte: como vou até a Hoda com a bola? Ando reto?'],
            A2: ['اسأل: أروح لهدى بالكورة إزاي؟ أمشي على طول؟', 'Pergunte: como vou até a Hoda com a bola? Ando reto?'],
            B1: ['اسأل: أروح لهدى بالكورة إزاي؟ أمشي على طول؟', 'Pergunte: como vou até a Hoda com a bola? Ando reto?'],
          }),
        ],
      },
      { // certa: pergunta o caminho de volta até a Hoda com a bola; fecha etapa 2
        de: 'أروح لهدى بالكورة إزاي؟ أمشي على طول؟',
        pt: por('«Arūḥ li-Hoda bil-kōra izzāy? Amši ʿala ṭūl?» Como vou até a Hoda com a bola? Ando reto?', 'Como vou até a Hoda com a bola? Ando reto?', 'Como vou até a Hoda com a bola? Ando reto?'),
        ok: true,
        producoes: [
          'إزاي أوصل لهدى بالكورة؟ الطريق على طول؟',
          'فين طريق هدى عشان أوصل الكورة؟',
          'أوصل الكورة لهدى إزاي من عند السبيل؟',
          'ezzay awsal le hoda bel kora ala tool',
        ],
        set: ['kora:zeinab'],
        rewardOnce: 'kora:zeinab:xp',
        reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['امشي على طول ورا! ماتلفش يمين، هدى على شمالك.', '«Imši ʿala ṭūl wara! Ma-tliffiš yimīn, Hoda ʿala šimālak.» Ande reto para trás! Não vire à direita, a Hoda fica à sua esquerda.'],
            A2: ['امشي على طول ورا في شارع المعز! ماتلفش يمين، حتلاقي هدى على شمالك قدام القهوة.', 'Ande reto de volta na rua al-Muizz! Não vire à direita, vai encontrar a Hoda à sua esquerda em frente à ahwa.'],
            B1: ['امشي على طول ورا ناحية الجنوب في شارع المعز! ماتلفش يمين خالص، حتلاقي عربية الكشري بتاعة هدى على شمالك قدام قهوة عم سيد.', 'Ande reto de volta para o sul na rua al-Muizz! Não vire à direita de jeito nenhum, vai encontrar a barraca de kushari da Hoda à sua esquerda em frente à ahwa do ʿAmm Sayyid.'],
          }),
          diz('zeinab', {
            A1: ['الولاد هناك بياكلوا كشري. شكرا يا حبيبي!', '«Il-wilād hināk biyaklu kušari. Šukran ya ḥabībi!» Os meninos estão lá comendo kushari. Obrigada, meu querido!'],
            A2: ['الولاد دايما بيتجمعوا هناك ياكلوا كشري بعد الكورة. شكرا يا حبيبي!', 'Os meninos sempre se reúnem lá para comer kushari depois do futebol. Obrigada, meu querido!'],
            B1: ['الولاد دايما بيتجمعوا عند هدى ياكلوا كشري بعد كل ماتش كورة. شكرا أوي يا حبيبي على تعبك!', 'Os meninos sempre se reúnem na Hoda para comer kushari depois de cada jogo de futebol. Muito obrigada, meu querido, pelo seu esforço!'],
          }),
        ],
      },
      { // curiosidade: pergunta se os meninos jogam perto do sabil
        de: 'الولاد بيلعبوا عند السبيل؟',
        pt: por('«Il-wilād biyilʿabu ʿand is-sabīl?» Os meninos jogam perto do sabil?', 'Os meninos jogam perto do sabil?', 'Os meninos jogam perto do sabil?'),
        ok: true,
        info: true,
        producoes: ['الولاد بيلعبوا عند السبيل', 'بيلعبوا عند السبيل', 'الولاد هنا عند السبيل', 'el welad beyelabo and el sabil'],
        reply: [diz('zeinab', {
          A1: ['أيوه! الصبح بدري عند السبيل، وبعدين كشري!', '«Aywa! Iṣ-ṣubḥ badri ʿand is-sabīl, w-baʿdēn kušari!» Sim! De manhã cedo perto do sabil, e depois kushari!'],
          A2: ['أيوه يا حبيبي! بيلعبوا الصبح بدري قبل الزحمة عند السبيل، وبعدين يجروا على الكشري.', 'Sim, meu querido! Eles jogam de manhã cedo antes do movimento perto do sabil, e depois correm para o kushari.'],
          B1: ['أيوه يا حبيبي! بيلعبوا الصبح بدري عند السبيل والشارع فاضي، وأول ما يجوعوا يجروا على كشري هدى.', 'Sim, meu querido! Eles jogam de manhã cedo perto do sabil com a rua vazia, e assim que sentem fome correm para o kushari da Hoda.'],
        })],
      },
    ],
  }

  // 3. Hoda (barraca de kushari em frente à ahwa): guarda a bola para a turma e conversa sobre gostos (بحب / مابحبش).
  const hoda_kora: DialogNode = {
    curriculo: ['arz.lex.كورة', 'arz.can.falar-de-gostos', 'arz.gram.negacao-ma-sh', 'arz.can.cumprimentar'],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! جبت الكورة من ست زينب؟', '«Ahlan ya ḥabībi! Gibt il-kōra min sitt Zēnab?» Olá, meu querido! Trouxe a bola da Sitt Zeinab?'],
        A2: ['أهلا يا حبيبي! جبت كورة الولاد اللي عمر وست زينب قالوا عليها؟', 'Olá, meu querido! Trouxe a bola dos meninos de que o Omar e a Sitt Zeinab falaram?'],
        B1: ['أهلا يا حبيبي! جبت كورة ولاد الحارة اللي عمر بعتها معاك من عند ست زينب؟ تسلم إيدك!', 'Olá, meu querido! Trouxe a bola dos meninos do bairro que o Omar mandou com você passando pela Sitt Zeinab? Valeu mesmo!'],
      }),
      diz('hoda', {
        A1: ['أنا بحب الكشري ومابحبش الشاي. وإنت بتحب إيه؟', '«Ana baḥibb il-kušari w-mabaḥibbiš iš-šāy. W-inta bitḥibb ʾē?» Eu gosto de kushari e não gosto de chá. E do que você gosta?'],
        A2: ['الولاد بيحبوا الكورة والكشري، وأنا مابحبش الشاي! وإنت يا حبيبي، بتحب إيه؟', 'Os meninos gostam de futebol e de kushari, e eu não gosto de chá! E você, meu querido, do que gosta?'],
        B1: ['الولاد هنا بيحبوا الكورة والكشري أوي، وأنا زي ما إنت عارف مابحبش الشاي خالص! قول لي، وإنت بتحب إيه؟', 'Os meninos aqui gostam muito de futebol e de kushari, e eu como você sabe não gosto nada de chá! Me diga, e você, do que gosta?'],
      }),
      // eco do fio paralelo `roshitta` (flag própria)
      diz('hoda', {
        A1: ['أميرة وصلت الروشتة والمية لزينب! تمام!', '«Amīra waṣṣalit ir-rōšitta wil-mayya li-Zēnab! Tamām!» A Amira levou a receita e a água para a Zeinab! Ótimo!'],
        A2: ['أميرة قالت لي إنها وصلت الروشتة والمية لست زينب عند السبيل!', 'A Amira me disse que levou a receita e a água para a Sitt Zeinab no sabil!'],
        B1: ['أميرة لسه قايلة لي إنها وصلت الروشتة والمية لست زينب عند السبيل عشان تجيب الدوا!', 'A Amira acabou de me dizer que levou a receita e a água para a Sitt Zeinab no sabil para pegar o remédio!'],
      }, 'roshitta:amira'),
    ],
    choices: [
      { // errada: pedir chá na barraca da Hoda (ela não serve nem gosta de chá!); ela reformula
        de: 'آسف، عايز شاي من هنا.',
        pt: por('«Āsif, ʿāyiz šāy min hina.» Desculpe, quero chá daqui.', 'Desculpe, quero chá daqui.', 'Desculpe, quero chá daqui.'),
        ok: false,
        producoes: ['آسف عايز شاي من هنا', 'عايز شاي من هنا', 'عايز شاي هنا', 'asef ayez shay men hena'],
        reply: [
          diz('hoda', {
            A1: ['لأ يا حبيبي! مابحبش الشاي. الشاي عند عم سيد!', '«Laʾ ya ḥabībi! Mabaḥibbiš iš-šāy. Iš-šāy ʿand ʿAmm Sayyid!» Não, meu querido! Não gosto de chá. O chá é com o ʿAmm Sayyid!'],
            A2: ['لأ يا حبيبي! أنا مابحبش الشاي هنا، الشاي عند عم سيد في القهوة قدام!', 'Não, meu querido! Eu não gosto de chá aqui, o chá é com o ʿAmm Sayyid na ahwa em frente!'],
            B1: ['لأ يا حبيبي! إنت نسيت إني مابحبش الشاي وما بعملوش هنا؟ الشاي بتاع عم سيد في القهوة اللي قدامنا!', 'Não, meu querido! Você esqueceu que eu não gosto de chá e não faço aqui? O chá é do ʿAmm Sayyid na ahwa bem em frente!'],
          }),
          diz('hoda', {
            A1: ['قول: بحب الكورة والكشري، ومابحبش الشاي.', '«ʾŪl: baḥibb il-kōra wil-kušari, w-mabaḥibbiš iš-šāy.» Diga: gosto de futebol e de kushari, e não gosto de chá.'],
            A2: ['قول: بحب الكورة والكشري، ومابحبش الشاي.', 'Diga: gosto de futebol e de kushari, e não gosto de chá.'],
            B1: ['قول: بحب الكورة والكشري، ومابحبش الشاي.', 'Diga: gosto de futebol e de kushari, e não gosto de chá.'],
          }),
        ],
      },
      { // certa: fala do que gosta e não gosta usando بحب، كورة، كشري e مابحبش; fecha o fio `kora`
        de: 'بحب الكورة والكشري، ومابحبش الشاي.',
        pt: por('«Baḥibb il-kōra wil-kušari, w-mabaḥibbiš iš-šāy.» Gosto de futebol e de kushari, e não gosto de chá.', 'Gosto de futebol e de kushari, e não gosto de chá.', 'Gosto de futebol e de kushari, e não gosto de chá.'),
        ok: true,
        producoes: [
          'أنا بحب الكورة أوي والكشري، بس مابشربش شاي',
          'الكورة والكشري حلوين أوي، ومابحبش الشاي',
          'بحب ألعب كورة وآكل كشري، وماليش في الشاي',
          'bahibb el kora wel koshari w mabahibbish el shay',
        ],
        set: ['kora:hoda'],
        rewardOnce: 'kora:hoda:xp',
        reward: { xp: 20, friend: 'Hoda', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['إنت زيي يا حبيبي! شكرا على الكورة!', '«Inta zayyi ya ḥabībi! Šukran ʿala l-kōra!» Você é igual a mim, meu querido! Obrigada pela bola!'],
            A2: ['إنت زيي بالظبط يا حبيبي! شكرا أوي إنك جبت الكورة للولاد!', 'Você é igualzinho a mim, meu querido! Muito obrigada por ter trazido a bola para os meninos!'],
            B1: ['إنت زيي بالظبط يا حبيبي، الكشري أحلى حاجة! شكرا أوي إنك وصلت الكورة للولاد لحد هنا!', 'Você é igualzinho a mim, meu querido, kushari é a melhor coisa! Muito obrigada por ter trazido a bola dos meninos até aqui!'],
          }),
          diz('hoda', {
            A1: ['الولاد حيفرحوا أوي! مع السلامة!', '«Il-wilād ḥayifraḥu ʾawi! Maʿa s-salāma!» Os meninos vão ficar muito felizes! Vá em paz!'],
            A2: ['الولاد حيفرحوا أوي لما يلاقوا الكورة هنا! نورت الشارع، مع السلامة!', 'Os meninos vão ficar muito felizes quando acharem a bola aqui! Que bom que você veio à rua, vá em paz!'],
            B1: ['الولاد حيفرحوا أوي لما يلاقوا الكورة جاهزة مع طبق الكشري! نورت شارع المعز يا حبيبي، مع السلامة!', 'Os meninos vão ficar muito felizes quando acharem a bola pronta junto com o prato de kushari! Que bom que você veio à rua al-Muizz, meu querido, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: pergunta quando os meninos chegam (com آسف para reforçar cumprimento/desculpa)
        de: 'آسف، الولاد حيجوا إمتى؟',
        pt: por('«Āsif, il-wilād ḥayīgu imta?» Desculpe, quando vêm os meninos?', 'Desculpe, quando vêm os meninos?', 'Desculpe, quando vêm os meninos?'),
        ok: true,
        info: true,
        producoes: ['آسف الولاد حيجوا إمتى', 'الولاد حيجوا إمتى', 'حيجوا إمتى', 'asef el welad hayigu emta'],
        reply: [diz('hoda', {
          A1: ['حالا يا حبيبي! دايما بيجوا بعد اللعب.', '«Ḥālan ya ḥabībi! Dayman biyīgu baʿd il-liʿb.» Já já, meu querido! Eles sempre vêm depois do jogo.'],
          A2: ['حالا يا حبيبي! دايما بيجوا هنا ياكلوا كشري بعد اللعب على طول.', 'Já já, meu querido! Eles sempre vêm aqui comer kushari logo depois do jogo.'],
          B1: ['حالا يا حبيبي، زمانهم على وصول! دايما بيجوا ياكلوا كشري سخن هنا بعد الماتش على طول.', 'Já já, meu querido, devem estar chegando! Eles sempre vêm comer kushari quente aqui logo depois da partida.'],
        })],
      },
    ],
  }

  return { omar_kora, zeinab_kora, hoda_kora }
}

export const KORA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já conversou com o Omar sobre táxi e rotina (omar:taksi). */
export const FIO_KORA: Fio = {
  id: 'kora',
  titulo: 'A bola da rua',
  abre: 'omar:taksi',
  etapas: [
    { feito: 'kora:omar', objetivo: 'Cumprimente o Omar e pergunte pela bola de futebol das crianças', onde: 'Omar, na entrada sul do Suq al-Sagha' },
    { feito: 'kora:zeinab', objetivo: 'Peça à Sitt Zeinab o caminho de volta com a bola até a Hoda', onde: 'Zeinab, na calçada oeste em frente ao Sabil-Kuttab de Katkhuda' },
    { feito: 'kora:hoda', objetivo: 'Entregue a bola à Hoda e conte do que você gosta e não gosta', onde: 'Hoda, na barraca de kushari em frente à ahwa do ʿAmm Sayyid' },
  ],
}
