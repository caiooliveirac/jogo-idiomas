// Missão "O celular do Karim" (fio `tilifon` do caderno; issue #993). Gancho: depois que o herói deixa o número e
// combina o horário na bancada do Karim (`karim:raqam`, calçada oeste junto ao Sabil-Kuttab de Katkhuda), o Omar
// (entrada sul do Suq al-Sagha perto da estação Masr) precisa confirmar o número de telefone e o horário combinado com
// o Karim para a retirada do celular da Hoda (الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص.). Na calçada oeste em
// frente ao sabil, a Sitt Zeinab mostra o caderno de horários do Karim e confirma de quem é o celular pronto (إيه ده؟
// دي كراسة كريم، والتليفون بتاع مين؟), e na barraca de kushari em frente à ahwa o herói avisa a Hoda que o celular
// dela fica pronto com o Karim às três e meia (التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص.).
// Fato real: só o Karim conserta celular na Shari' al-Muizz (calçada oeste junto ao Sabil-Kuttab de Katkhuda, x -3.2,
// z -35, logo ao sul da Zeinab em x -3.2, z -43.5), pede o número (`رقم`) e marca horário exato (`الساعة تلاتة ونص`);
// a Hoda fica na calçada leste em frente à ahwa (x 3.2, z 3) e não gosta nem serve chá; o Omar fica na entrada sul do
// Suq al-Sagha (x 20.3, z 21).
// Paralela aos fios `fanus`, `dikka`, `roshitta`, `kora` e `balah`. Moradores com ficha autoral (hasan, sayyid, salma,
// nadia, karim, tarek) seguem de nó único: este fio passa por Omar → Zeinab → Hoda.
// Norte: Kallimni Bishweesh Módulos 2 e 3 / jogo-cairo — exercita `arz.lex.تليفون`, `arz.lex.ساعة`, `arz.lex.كراسة`,
// `arz.can.dar-numeros`, `arz.can.marcar-horario`, `arz.gram.kam`, `arz.can.nomear-objetos`, `arz.gram.da-di`,
// `arz.can.falar-de-pertences` e `arz.gram.bitaa`.
// Só dados (T-06). Flags `tilifon:*` ficam na memória da cidade. Masculino estrito no Omar; feminino na Zeinab e na Hoda.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Omar (entrada sul do Suq al-Sagha perto da estação Masr): anota o número e o horário combinados com o Karim.
  const omar_tilifon: DialogNode = {
    curriculo: ['arz.lex.تليفون', 'arz.lex.ساعة', 'arz.can.dar-numeros', 'arz.can.marcar-horario', 'arz.gram.kam'],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! كنت عند كريم جنب السبيل؟', '«Ahlan ya bāša! Kunt ʿand Karīm gamb is-sabīl?» Olá, chefe! Você esteve no Karim perto do sabil?'],
        A2: ['أهلا يا باشا! عرفت إنك كنت عند كريم اللي بيصلح تليفونات جنب السبيل.', 'Olá, chefe! Soube que você esteve no Karim que conserta celulares perto do sabil.'],
        B1: ['أهلا يا باشا! عرفت إنك لسه جاي من عند كريم اللي بيصلح تليفونات على الرصيف الغربي جنب السبيل.', 'Olá, chefe! Soube que você acabou de vir do Karim que conserta celulares na calçada oeste perto do sabil.'],
      }),
      diz('omar', {
        A1: ['أول تلات أرقام كام، والميعاد بكرة الساعة كام؟', '«Awwil talat arʾām kām, wil-miʿād bukra issāʿa kām?» Quais são os três primeiros dígitos, e a que horas é o combinado amanhã?'],
        A2: ['محتاج أسجل أول تلات أرقام وأعرف كريم قال الميعاد بكرة الساعة كام بالظبط.', 'Preciso anotar os três primeiros dígitos e saber a que horas exatamente o Karim marcou o horário amanhã.'],
        B1: ['محتاج أسجل أول تلات أرقام عندي وأعرف كريم قال التليفون حيخلص بكرة الساعة كام عشان نبلغ صاحبه في الميعاد.', 'Preciso anotar os três primeiros dígitos aqui e saber a que horas o Karim disse que o celular fica pronto amanhã para avisarmos o dono no horário.'],
      }),
      // eco exclusivo do fio paralelo `balah` (flag própria, nunca flag antiga)
      diz('omar', {
        A1: ['سمعت زينب عايزة بلح وموز من نادية!', '«Simiʿt Zēnab ʿayza balaḥ w-mōz min Nadya!» Ouvi que a Zeinab quer tâmaras e bananas da Nadia!'],
        A2: ['سمعت إن ست زينب عايزة كيلو بلح وموز من عند نادية عشان أميرة!', 'Ouvi que a Sitt Zeinab quer um quilo de tâmaras e bananas da Nadia para a Amira!'],
        B1: ['سمعت إن ست زينب بتجهز طلبية بلح وموز من عند نادية عشان تروح بيها لأميرة في ساحة الخان!', 'Ouvi que a Sitt Zeinab está preparando uma encomenda de tâmaras e bananas da Nadia para levar para a Amira no Largo do Khan!'],
      }, 'balah:zeinab'),
    ],
    choices: [
      { // errada: perguntar se o Omar conserta celular (só o Karim conserta celular!); ele corrige e reformula
        de: 'إنت بتصلح التليفون هنا؟',
        pt: por('«Inta bitṣallaḥ it-tilifōn hina?» Você conserta o celular aqui?', 'Você conserta o celular aqui?', 'Você conserta o celular aqui?'),
        ok: false,
        producoes: ['إنت بتصلح التليفون هنا', 'بتصلح التليفون هنا', 'صلح التليفون يا عمر', 'enta betsallah el tilifon hena'],
        reply: [
          diz('omar', {
            A1: ['لأ يا باشا! أنا سواق، كريم بس بيصلح تليفونات.', '«Laʾ ya bāša! Ana sawwāʾ, Karīm bass biyṣallaḥ tilifōnāt.» Não, chefe! Sou motorista, só o Karim conserta celulares.'],
            A2: ['لأ يا باشا! أنا بتاع التاكسي، كريم بس اللي بيصلح تليفونات جنب السبيل.', 'Não, chefe! Eu sou do táxi, só o Karim conserta celulares perto do sabil.'],
            B1: ['لأ يا باشا! أنا شغلي التاكسي والتذاكر، أما تصليح التليفونات فده شغل كريم بس جنب السبيل.', 'Não, chefe! Meu trabalho é táxi e passagens; já conserto de celulares é só com o Karim perto do sabil.'],
          }),
          diz('omar', {
            A1: ['قول: الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص.', '«ʾŪl: ir-raʾam biyibdaʾ bi-wāḥid itnēn talāta, wissāʿa talāta w-nuṣṣ.» Diga: o número do celular começa com um dois três, e às três e meia.'],
            A2: ['قول: الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص.', 'Diga: o número do celular começa com um dois três, e às três e meia.'],
            B1: ['قول: الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص.', 'Diga: o número do celular começa com um dois três, e às três e meia.'],
          }),
        ],
      },
      { // certa: passa o número (واحد اتنين تلاتة) e o horário (الساعة تلاتة ونص); fecha etapa 1
        de: 'الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص.',
        pt: por('«Ir-raʾam biyibdaʾ bi-wāḥid itnēn talāta, wissāʿa talāta w-nuṣṣ.» O número do celular começa com um dois três, e às três e meia.', 'O número do celular começa com um dois três, e às três e meia.', 'O número do celular começa com um dois três, e às três e meia.'),
        ok: true,
        producoes: [
          'أول تلات أرقام في التليفون واحد اتنين تلاتة والميعاد تلاتة ونص',
          'سجل أول تلات أرقام واحد اتنين تلاتة، والوقت الساعة تلاتة ونص',
          'أول الرقم واحد اتنين تلاتة، نروح لكريم الساعة تلاتة ونص',
          'saggel awel talat arqam wahid itnen talata wel mead talata w nuss',
        ],
        set: ['tilifon:omar'],
        rewardOnce: 'tilifon:omar:xp',
        reward: { xp: 10, friend: 'Omar', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['تمام يا باشا! كريم شاطر في الميعاد. شكرا!', '«Tamām ya bāša! Karīm šāṭir fi l-miʿād. Šukran!» Combinado, chefe! O Karim é pontual no horário. Obrigado!'],
            A2: ['تمام يا باشا، سجلت الرقم والميعاد! كريم شاطر وبيحترم الميعاد. شكرا!', 'Combinado, chefe, anotei o número e o horário! O Karim é habilidoso e cumpre o horário. Obrigado!'],
            B1: ['تمام يا باشا، سجلت الرقم والميعاد عندي! كريم شاطر أوي وما بيتأخرش عن الساعة تلاتة ونص. شكرا أوي!', 'Combinado, chefe, anotei o número e o horário aqui! O Karim é muito habilidoso e nunca atrasa depois das três e meia. Muito obrigado!'],
          }),
          diz('omar', {
            A1: ['اسأل ست زينب عند السبيل! معاها كراسة كريم.', '«Isʾal sitt Zēnab ʿand is-sabīl! Maʿāha karrāsit Karīm.» Pergunte à Sitt Zeinab no sabil! Ela está com o caderno do Karim.'],
            A2: ['اطلع لست زينب قدام السبيل، هي معاها كراسة كريم وحتقولك التليفون ده بتاع مين.', 'Suba até a Sitt Zeinab em frente ao sabil, ela está com o caderno do Karim e vai te dizer de quem é esse celular.'],
            B1: ['اطلع لست زينب على الرصيف الغربي قدام سبيل كتخدا، معاها كراسة مواعيد كريم وحتقولك التليفون ده بتاع مين في الشارع.', 'Suba até a Sitt Zeinab na calçada oeste em frente ao sabil de Katkhuda, ela está com o caderno de horários do Karim e vai te dizer de quem na rua é esse celular.'],
          }),
        ],
      },
      { // curiosidade: pergunta que horas são agora (الساعة كام دلوقتي)
        de: 'الساعة كام دلوقتي يا عمر؟',
        pt: por('«Issāʿa kām dilwaʾti ya ʿOmar?» Que horas são agora, Omar?', 'Que horas são agora, Omar?', 'Que horas são agora, Omar?'),
        ok: true,
        info: true,
        producoes: ['الساعة كام دلوقتي يا عمر', 'الساعة كام دلوقتي', 'الساعة كام عندك', 'el saa kam delwati ya omar'],
        reply: [diz('omar', {
          A1: ['مش عارف دلوقتي. بص على ساعتك!', '«Miš ʿārif dilwaʾti. Buṣṣ ʿala sāʿtak!» Não sei agora. Olhe no seu relógio!'],
          A2: ['مش عارف الساعة كام دلوقتي يا باشا، بص على ساعتك قبل ما تروح.', 'Não sei que horas são agora, chefe. Olhe no seu relógio antes de ir.'],
          B1: ['بص على ساعتك يا باشا، أنا مش عارف الساعة كام دلوقتي، بس الميعاد الساعة تلاتة ونص.', 'Olhe no seu relógio, chefe. Não sei que horas são agora, mas o combinado é às três e meia.'],
        })],
      },
    ],
  }

  // 2. Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda): mostra o caderno do Karim e confirma de quem é o celular.
  const zeinab_tilifon: DialogNode = {
    curriculo: ['arz.lex.تليفون', 'arz.lex.كراسة', 'arz.lex.ساعة', 'arz.can.nomear-objetos', 'arz.gram.da-di', 'arz.can.falar-de-pertences', 'arz.gram.bitaa'],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! كريم ساب معايا الكراسة دي.', '«Ahlan ya ḥabībi! Karīm sāb maʿāya l-karrāsa di.» Olá, meu querido! O Karim deixou este caderno comigo.'],
        A2: ['أهلا يا حبيبي! كريم اللي جنبنا ساب معايا الكراسة دي فيها مواعيد التليفونات.', 'Olá, meu querido! O Karim aqui do lado deixou este caderno comigo com os horários dos celulares.'],
        B1: ['أهلا يا حبيبي! كريم اللي على الرصيف الغربي جنبنا ساب معايا الكراسة دي فيها مواعيد كل التليفونات اللي بيصلحها.', 'Olá, meu querido! O Karim aqui do lado na calçada oeste deixou este caderno comigo com os horários de todos os celulares que ele conserta.'],
      }),
      diz('zeinab', {
        A1: ['فيه تليفون جاهز الساعة تلاتة ونص. تسألني؟', '«Fīh tilifōn gāhiz issāʿa talāta w-nuṣṣ. Tisʾalni?» Tem um celular pronto às três e meia. Vai me perguntar?'],
        A2: ['مكتوب هنا إن فيه تليفون جاهز الساعة تلاتة ونص! تعرف تسأل التليفون ده بتاع مين؟', 'Está escrito aqui que tem um celular pronto às três e meia! Sabe perguntar de quem é esse celular?'],
        B1: ['مكتوب في الكراسة إن فيه تليفون جاهز الساعة تلاتة ونص بالظبط! تعرف تقول إيه دي وتسأل التليفون ده بتاع مين؟', 'Está escrito no caderno que tem um celular pronto às três e meia em ponto! Sabe dizer o que é isto e perguntar de quem é esse celular?'],
      }),
      // eco exclusivo do fio paralelo `balah` (flag própria)
      diz('zeinab', {
        A1: ['أميرة جهزت الترابيزة للبلح! شكرا يا حبيبي!', '«Amīra gahhizit it-tarabēza lil-balaḥ! Šukran ya ḥabībi!» A Amira preparou a mesa para as tâmaras! Obrigada, meu querido!'],
        A2: ['أميرة قالت لي إنها جهزت الترابيزة للبلح والموز في ساحة الخان! شكرا يا حبيبي!', 'A Amira me disse que preparou a mesa para as tâmaras e bananas no Largo do Khan! Obrigada, meu querido!'],
        B1: ['أميرة بعتت لي خبر إنها جهزت الترابيزة والكتاب والبلح في ساحة الخان ومستنية عمر! شكرا أوي يا حبيبي!', 'A Amira me mandou recado que preparou a mesa, o livro e as tâmaras no Largo do Khan e está esperando o Omar! Muito obrigada, meu querido!'],
      }, 'balah:amira'),
    ],
    choices: [
      { // errada: confundir o caderno com uma bolsa; Zeinab corrige e reformula
        de: 'دي شنطة بتاعة كريم.',
        pt: por('«Di šanṭa bitāʿit Karīm.» Essa é uma bolsa do Karim.', 'Essa é uma bolsa do Karim.', 'Essa é uma bolsa do Karim.'),
        ok: false,
        producoes: ['دي شنطة بتاعة كريم', 'شنطة بتاعة كريم', 'دي شنطة', 'di shanta betaaet karim'],
        reply: [
          diz('zeinab', {
            A1: ['لأ يا حبيبي! دي كراسة كريم، مش شنطة.', '«Laʾ ya ḥabībi! Di karrāsit Karīm, miš šanṭa.» Não, meu querido! Este é o caderno do Karim, não uma bolsa.'],
            A2: ['لأ يا حبيبي! الشنطة كانت بتاعة عم سيد، أما دي كراسة المواعيد بتاعة كريم.', 'Não, meu querido! A bolsa era do Amm Sayyid; já este é o caderno de horários do Karim.'],
            B1: ['لأ يا حبيبي! الشنطة اللي سلمى لقيتها كانت بتاعة عم سيد، أما اللي في إيدي دي كراسة مواعيد كريم.', 'Não, meu querido! A bolsa que a Salma achou era do Amm Sayyid; já o que está na minha mão é o caderno de horários do Karim.'],
          }),
          diz('zeinab', {
            A1: ['اسأل: إيه ده؟ دي كراسة كريم، والتليفون بتاع مين؟', '«Isʾal: ʾē da? Di karrāsit Karīm, wit-tilifōn bitāʿ mīn?» Pergunte: o que é isso? Este é o caderno do Karim, e de quem é o celular?'],
            A2: ['اسأل: إيه ده؟ دي كراسة كريم، والتليفون بتاع مين؟', 'Pergunte: o que é isso? Este é o caderno do Karim, e de quem é o celular?'],
            B1: ['اسأل: إيه ده؟ دي كراسة كريم، والتليفون بتاع مين؟', 'Pergunte: o que é isso? Este é o caderno do Karim, e de quem é o celular?'],
          }),
        ],
      },
      { // certa: identifica o caderno do Karim e pergunta de quem é o celular; fecha etapa 2
        de: 'إيه ده؟ دي كراسة كريم، والتليفون بتاع مين؟',
        pt: por('«ʾĒ da? Di karrāsit Karīm, wit-tilifōn bitāʿ mīn?» O que é isso? Este é o caderno do Karim, e de quem é o celular?', 'O que é isso? Este é o caderno do Karim, e de quem é o celular?', 'O que é isso? Este é o caderno do Karim, e de quem é o celular?'),
        ok: true,
        producoes: [
          'دي كراسة المواعيد بتاعة كريم، بس التليفون اللي خلص بتاع مين؟',
          'هو إيه ده اللي معاكي؟ كراسة كريم؟ ولمين التليفون ده؟',
          'الكراسة دي بتاعة كريم، ومين صاحب التليفون ده؟',
          'el karrasa di betaaet karim w meen saheb el tilifon da',
        ],
        set: ['tilifon:zeinab'],
        rewardOnce: 'tilifon:zeinab:xp',
        reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['شاطر يا حبيبي! التليفون ده بتاع هدى. شكرا!', '«Šāṭir ya ḥabībi! It-tilifōn da bitāʿ Hoda. Šukran!» Muito bem, meu querido! Esse celular é da Hoda. Obrigada!'],
            A2: ['شاطر أوي يا حبيبي! التليفون ده بتاع هدى، صاحبة الكشري. شكرا إنك جيت تسأل!', 'Muito bem mesmo, meu querido! Esse celular é da Hoda, dona do kushari. Obrigada por ter vindo perguntar!'],
            B1: ['شاطر أوي يا حبيبي! التليفون ده بتاع هدى اللي عندها عربية الكشري قدام القهوة. شكرا أوي إنك بتساعدها!', 'Muito bem mesmo, meu querido! Esse celular é da Hoda que tem a barraca de kushari em frente à ahwa. Muito obrigada por ajudá-la!'],
          }),
          diz('zeinab', {
            A1: ['روح لهدى قدام القهوة وقول لها الساعة تلاتة ونص!', '«Rūḥ li-Hoda ʾuddām il-ʾahwa w-ʾūl laha issāʿa talāta w-nuṣṣ!» Vá até a Hoda em frente à ahwa e diga a ela que é às três e meia!'],
            A2: ['انزل لهدى قدام قهوة عم سيد وقول لها التليفون جاهز عند كريم الساعة تلاتة ونص.', 'Desça até a Hoda em frente à ahwa do Amm Sayyid e diga a ela que o celular está pronto no Karim às três e meia.'],
            B1: ['انزل ناحية الجنوب وعدي الشارع لهدى قدام قهوة عم سيد وبلغها إن تليفونها جاهز عند كريم الساعة تلاتة ونص.', 'Desça para o sul e atravesse a rua até a Hoda em frente à ahwa do Amm Sayyid e avise que o celular dela está pronto no Karim às três e meia.'],
          }),
        ],
      },
      { // curiosidade: pergunta onde fica o Karim em relação à Zeinab (mesma calçada oeste, logo ao sul)
        de: 'كريم فين من هنا؟',
        pt: por('«Karīm fēn min hina?» Onde fica o Karim daqui?', 'Onde fica o Karim daqui?', 'Onde fica o Karim daqui?'),
        ok: true,
        info: true,
        producoes: ['كريم فين من هنا', 'كريم فين', 'فين كريم دلوقتي', 'karim fen men hena'],
        reply: [diz('zeinab', {
          A1: ['جنبي هنا على الرصيف الغربي، ورا شوية.', '«Gambi hina ʿala r-raṣīf il-ġarbi, wara šwayya.» Aqui ao meu lado na calçada oeste, um pouco atrás.'],
          A2: ['قريب أوي يا حبيبي! على نفس الرصيف الغربي جنب السبيل، ورا شوية ناحية الجنوب.', 'Bem perto, meu querido! Na mesma calçada oeste perto do sabil, um pouco atrás rumo ao sul.'],
          B1: ['قريب أوي يا حبيبي! على نفس الرصيف الغربي جنب سبيل كتخدا، تمشي شوية ناحية الجنوب تلاقي ترابيزة كريم.', 'Bem perto, meu querido! Na mesma calçada oeste perto do sabil de Katkhuda, anda um pouco rumo ao sul e encontra a bancada do Karim.'],
        })],
      },
    ],
  }

  // 3. Hoda (barraca de kushari em frente à ahwa): recebe o recado do horário da retirada do celular no Karim.
  const hoda_tilifon: DialogNode = {
    curriculo: ['arz.lex.تليفون', 'arz.lex.ساعة', 'arz.can.marcar-horario', 'arz.gram.kam', 'arz.can.falar-de-pertences', 'arz.gram.bitaa'],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! فيه خبر عن التليفون بتاعي؟', '«Ahlan ya ḥabībi! Fīh xabar ʿan it-tilifōn bitāʿi?» Olá, meu querido! Tem notícia do meu celular?'],
        A2: ['أهلا يا حبيبي! جبت خبر عن التليفون بتاعي اللي سيبته عند كريم؟', 'Olá, meu querido! Trouxe notícia do meu celular que eu deixei com o Karim?'],
        B1: ['أهلا يا حبيبي! ست زينب بعتتك عشان التليفون بتاعي اللي سيبته يتصلح عند كريم جنب السبيل؟', 'Olá, meu querido! A Sitt Zeinab te mandou por causa do meu celular que eu deixei consertando com o Karim perto do sabil?'],
      }),
      diz('hoda', {
        A1: ['أروح لكريم بكرة الساعة كام؟ قول لي!', '«Arūḥ li-Karīm bukra issāʿa kām? ʾŪlli!» A que horas eu vou amanhã no Karim? Me diga!'],
        A2: ['أروح لكريم بكرة الساعة كام عشان أخده؟ أنا مستنية الخبر من الصبح.', 'A que horas eu vou amanhã no Karim para pegá-lo? Estou esperando a notícia desde de manhã.'],
        B1: ['قول لي أروح لكريم بكرة الساعة كام بالظبط عشان أسيب الكشري دقيقة وأجيب التليفون بتاعي في الميعاد.', 'Me diga a que horas exatamente eu vou amanhã no Karim para deixar o kushari um minutinho e pegar meu celular no horário.'],
      }),
      // eco exclusivo do fio paralelo `balah` (flag própria)
      diz('hoda', {
        A1: ['عمر عدى ببلح وموز من نادية لأميرة!', '«ʿOmar ʿadda bi-balaḥ w-mōz min Nadya li-Amīra!» O Omar passou com tâmaras e bananas da Nadia para a Amira!'],
        A2: ['عمر لسه معدي من قدامي ببلح وموز من عند نادية ورايح لساحة الخان!', 'O Omar acabou de passar na minha frente com tâmaras e bananas da Nadia indo para o Largo do Khan!'],
        B1: ['عمر لسه معدي من قدامي بكيلو الموز والبلح بتوع نادية ورايح يوصلهم لأميرة وست زينب في ساحة الخان!', 'O Omar acabou de passar na minha frente com o quilo de bananas e as tâmaras da Nadia indo levá-los para a Amira e a Sitt Zeinab no Largo do Khan!'],
      }, 'balah:omar'),
    ],
    choices: [
      { // errada: pedir chá na Hoda (ela não gosta nem serve chá!) e dizer que o celular sumiu; ela reformula
        de: 'عايز شاي، والتليفون ضاع.',
        pt: por('«ʿĀyiz šāy, wit-tilifōn ḍāʿ.» Quero chá, e o celular sumiu.', 'Quero chá, e o celular sumiu.', 'Quero chá, e o celular sumiu.'),
        ok: false,
        producoes: ['عايز شاي والتليفون ضاع', 'عايز شاي', 'التليفون ضاع', 'ayez shay wel tilifon daa'],
        reply: [
          diz('hoda', {
            A1: ['لأ يا حبيبي! مابحبش الشاي، وكريم أمين أوي.', '«Laʾ ya ḥabībi! Mabaḥibbiš iš-šāy, w-Karīm ʾamīn ʾawi.» Não, meu querido! Não gosto de chá, e o Karim é muito honesto.'],
            A2: ['لأ يا حبيبي! إنت عارف إني مابحبش الشاي، وكريم أمين وما يضيعش تليفون أبدا.', 'Não, meu querido! Você sabe que eu não gosto de chá, e o Karim é honesto e nunca perde um celular.'],
            B1: ['لأ يا حبيبي! الشاي عند عم سيد قدام، وأنا واثقة في كريم عشان هو أمين وشاطر وما بيضيعش تليفون حد أبدا.', 'Não, meu querido! O chá é com o Amm Sayyid em frente, e eu confio no Karim porque ele é honesto e habilidoso e nunca perde o celular de ninguém.'],
          }),
          diz('hoda', {
            A1: ['قول: التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص.', '«ʾŪl: it-tilifōn bitāʿik gāhiz ʿand Karīm issāʿa talāta w-nuṣṣ.» Diga: o seu celular está pronto no Karim às três e meia.'],
            A2: ['قول: التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص.', 'Diga: o seu celular está pronto no Karim às três e meia.'],
            B1: ['قول: التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص.', 'Diga: o seu celular está pronto no Karim às três e meia.'],
          }),
        ],
      },
      { // certa: avisa que o celular dela está pronto no Karim às 3h30; fecha o fio `tilifon`
        de: 'التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص.',
        pt: por('«It-tilifōn bitāʿik gāhiz ʿand Karīm issāʿa talāta w-nuṣṣ.» O seu celular está pronto no Karim às três e meia.', 'O seu celular está pronto no Karim às três e meia.', 'O seu celular está pronto no Karim às três e meia.'),
        ok: true,
        producoes: [
          'تليفونك خلص عند كريم وتقدري تاخديه الساعة تلاتة ونص',
          'كريم صلح التليفون بتاعك والميعاد الساعة تلاتة ونص',
          'تروحي لكريم جنب السبيل الساعة تلاتة ونص عشان تليفونك جاهز',
          'karim sallah el tilifon betaaek wel mead talata w nuss',
        ],
        set: ['tilifon:hoda'],
        rewardOnce: 'tilifon:hoda:xp',
        reward: { xp: 20, friend: 'Hoda', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['الحمد لله! شكرا يا حبيبي على الخبر ده!', '«Il-ḥamdu lillāh! Šukran ya ḥabībi ʿala l-xabar da!» Graças a Deus! Obrigada, meu querido, por essa notícia!'],
            A2: ['الحمد لله! طمنتني يا حبيبي، كريم فعلا شاطر. شكرا أوي!', 'Graças a Deus! Você me tranquilizou, meu querido, o Karim é mesmo habilidoso. Muito obrigada!'],
            B1: ['الحمد لله، طمنت قلبي يا حبيبي! كريم دايما شاطر وفي الميعاد بالظبط. شكرا أوي على تعبك معايا!', 'Graças a Deus, você acalmou meu coração, meu querido! O Karim é sempre habilidoso e pontualíssimo. Muito obrigada pelo seu cuidado comigo!'],
          }),
          diz('hoda', {
            A1: ['حروح لكريم الساعة تلاتة ونص. مع السلامة!', '«Ḥarūḥ li-Karīm issāʿa talāta w-nuṣṣ. Maʿa s-salāma!» Vou no Karim às três e meia. Vá em paz!'],
            A2: ['حطلع لكريم جنب السبيل الساعة تلاتة ونص بالظبط عشان أخده. مع السلامة!', 'Vou subir até o Karim perto do sabil às três e meia em ponto para pegá-lo. Vá em paz!'],
            B1: ['حطلع لكريم على الرصيف الغربي جنب السبيل الساعة تلاتة ونص بالظبط وأجيب التليفون بتاعي. نورت الشارع، مع السلامة!', 'Vou subir até o Karim na calçada oeste perto do sabil às três e meia em ponto e pegar meu celular. Que bom que você veio à rua, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: pergunta se o celular é da Hoda há muito tempo
        de: 'التليفون ده بتاعك من زمان؟',
        pt: por('«It-tilifōn da bitāʿik min zamān?» Esse celular é seu há muito tempo?', 'Esse celular é seu há muito tempo?', 'Esse celular é seu há muito tempo?'),
        ok: true,
        info: true,
        producoes: ['التليفون ده بتاعك من زمان', 'تليفونك من زمان', 'ده تليفونك القديم', 'el tilifon da betaaek men zaman'],
        reply: [diz('hoda', {
          A1: ['أيوه، بتاعي من زمان! بكلم بيه زينب ونادية.', '«Aywa, bitāʿi min zamān! Bakallim bīh Zēnab w-Nadya.» Sim, é meu há muito tempo! Falo com a Zeinab e a Nadia por ele.'],
          A2: ['أيوه يا حبيبي، بتاعي من زمان أوي وبكلم بيه ست زينب ونادية كل يوم.', 'Sim, meu querido, é meu há muito tempo mesmo e falo com a Sitt Zeinab e a Nadia todo dia por ele.'],
          B1: ['أيوه يا حبيبي، التليفون ده بتاعي من سنين وبكلم بيه ست زينب ونادية كل يوم، عشان كده ما بثقش غير في كريم يصلحه.', 'Sim, meu querido, esse celular é meu há anos e falo com a Sitt Zeinab e a Nadia todo dia por ele, por isso só confio no Karim para consertá-lo.'],
        })],
      },
    ],
  }

  return { omar_tilifon, zeinab_tilifon, hoda_tilifon }
}

export const TILIFON: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já deixou o número e marcou horário com o Karim (karim:raqam). */
export const FIO_TILIFON: Fio = {
  id: 'tilifon',
  titulo: 'O celular do Karim',
  abre: 'karim:raqam',
  etapas: [
    { feito: 'tilifon:omar', objetivo: 'Passe ao Omar os três primeiros dígitos do telefone e o horário combinados com o Karim', onde: 'Omar, na entrada sul do Suq al-Sagha' },
    { feito: 'tilifon:zeinab', objetivo: 'Confira com a Sitt Zeinab o caderno do Karim e de quem é o celular pronto', onde: 'Zeinab, na calçada oeste em frente ao Sabil-Kuttab de Katkhuda' },
    { feito: 'tilifon:hoda', objetivo: 'Avise a Hoda que o celular dela fica pronto no Karim às três e meia', onde: 'Hoda, na barraca de kushari em frente à ahwa do Amm Sayyid' },
  ],
}
