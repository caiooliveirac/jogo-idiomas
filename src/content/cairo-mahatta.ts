// Missão "Da estação Masr ao Largo do Khan" (fio `mahatta` do caderno; issue #1006). Gancho: depois que o herói
// chega por `محطة مصر` e se apresenta ao Hasan (`hasan:minen`, filho do Amm Sayyid na entrada sul da Shari'
// al-Muizz), a Sitt Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda) pergunta de onde ele veio e ensina
// o caminho até o Omar perto da estação (أنا من البرازيل. عمر فين وأروح له إزاي؟). Na entrada sul do Suq al-Sagha,
// o Omar conta sua rotina diária (acorda às 6h e toma café no mercado) e combina táxi até a estação Masr e passagem
// de trem para Alexandria a 50 libras (عايز أروح المحطة بالتاكسي وتذكرة قطر. حروح بدري!). No Largo do Khan, a
// Amira recebe o viajante com carinho e fecha uma pechincha bem-humorada de lanterna de cobre antes do trem (غالي
// أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!).
// Fato real: Hasan fica em x 2, z 13 (sul da al-Muizz perto de محطة مصر); Zeinab fica em x -3.2, z -43.5 em frente
// ao sabil (x 8, z -44); descendo para o sul (+z) pela al-Muizz, Suq al-Sagha e Omar (x 20.3, z 21) ficam à esquerda
// (شمال, leste +x); a passagem de trem no Omar custa 50 libras (خمسين جنيه) para Alexandria/Luxor/Assuã, e ele acorda
// às 6h (باصحى الساعة ستة) e toma café no mercado; Amira fica na calçada norte do Largo do Khan (x 34, z -49.5) e
// oferece chá ou água, nunca café.
// Paralela aos fios `fanus`, `dikka`, `roshitta`, `kora`, `balah`, `tilifon` e `dawa`. Moradores com ficha autoral
// (hasan, sayyid, salma, nadia, karim, tarek) seguem de nó único: este fio passa por Zeinab → Omar → Amira.
// Norte: Kallimni Bishweesh Módulos 1.2, 5.1, 6.1, 7.1, 10.1, 8.2, 9.1 e `negociar-no-khan` / jogo-cairo — exercita
// `arz.lex.محطة`, `arz.lex.شارع`, `arz.lex.سبيل`, `arz.can.apresentar-se`, `arz.gram.nisba`, `arz.gram.pronomes`,
// `arz.can.perguntar-onde-fica`, `arz.gram.fen`, `arz.gram.preposicoes-de-lugar`, `arz.can.perguntar-caminho`,
// `arz.gram.imperativo`, `arz.can.falar-de-habitos`, `arz.gram.bi-presente`, `arz.can.pedir-servico`,
// `arz.gram.futuro-ha`, `arz.can.visitar-e-convidar`, `arz.can.oferecer-e-aceitar` e `arz.can.negociar-no-khan`.
// Só dados (T-06). Flags `mahatta:*` ficam na memória da cidade. Feminino estrito na Zeinab e na Amira; masculino no Omar.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda): acolhe quem chegou por محطة مصر e indica o Omar.
  const zeinab_mahatta: DialogNode = {
    curriculo: [
      'arz.lex.محطة', 'arz.lex.شارع', 'arz.lex.سبيل',
      'arz.can.apresentar-se', 'arz.gram.nisba', 'arz.gram.pronomes',
      'arz.can.perguntar-onde-fica', 'arz.gram.fen', 'arz.gram.preposicoes-de-lugar',
      'arz.can.perguntar-caminho', 'arz.gram.imperativo',
    ],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! حسن قال جيت من محطة مصر!', '«Ahlan ya ḥabībi! Ḥasan ʾāl gīt min maḥaṭṭit Maṣr!» Olá, meu querido! O Hasan disse que você veio da estação Masr!'],
        A2: ['أهلا يا حبيبي! حسن قال إنك جيت من محطة مصر ومشيت في شارع المعز!', 'Olá, meu querido! O Hasan disse que você chegou da estação Masr e andou pela rua al-Muizz!'],
        B1: ['أهلا يا حبيبي! حسن ابن عم سيد قال لي إنك وصلت من محطة مصر ومشيت في شارع المعز كله لحد السبيل هنا!', 'Olá, meu querido! O Hasan filho do Amm Sayyid me disse que você chegou da estação Masr e andou pela rua al-Muizz inteira até o sabil aqui!'],
      }),
      diz('zeinab', {
        A1: ['إنت منين؟ السبيل قدامك، تسأل على عمر؟', '«Inta minēn? Is-sabīl ʾuddāmak, tisʾal ʿala ʿOmar?» De onde você é? O sabil está à sua frente, vai perguntar pelo Omar?'],
        A2: ['قول لي إنت منين، ولو عايز قطر اسألني عمر فين من السبيل!', 'Me diga de onde você é, e se quiser trem me pergunte onde fica o Omar a partir do sabil!'],
        B1: ['احكي لي إنت منين يا حبيبي، ولو ناوي تسافر بالقطر من محطة مصر اسألني عمر فين في سوق الصاغة وأنا أقولك الطريق!', 'Me conte de onde você é, meu querido, e se pretende viajar de trem pela estação Masr me pergunte onde fica o Omar no Suq al-Sagha que eu te ensino o caminho!'],
      }),
      // eco exclusivo do fio paralelo `dawa` (flag própria, nunca flag antiga)
      diz('zeinab', {
        A1: ['أميرة قالت أدتك مية وشاي عشان دوا طارق!', '«Amīra ʾālit idditak mayya w-šāy ʿašān dawa Ṭāriʾ!» A Amira disse que te deu água e chá para o remédio do Tarek!'],
        A2: ['أميرة بعتت خبر إنها أدتك مية وشاي في ساحة الخان عشان دوا الدكتور طارق!', 'A Amira mandou recado que te deu água e chá no Largo do Khan para o remédio do Dr. Tarek!'],
        B1: ['أميرة لسه باعتة لي خبر إنها ضيفتك بمية ساقعة وشاي في ساحة الخان عشان تاخد دوا الدكتور طارق!', 'A Amira acabou de me mandar recado que te recebeu com água fresca e chá no Largo do Khan para você tomar o remédio do Dr. Tarek!'],
      }, 'dawa:amira'),
    ],
    choices: [
      { // errada: dizer que é egípcio e achar que o sabil fica dentro da estação Masr
        de: 'أنا مصري، والسبيل في المحطة؟',
        pt: por('«Ana maṣri, wis-sabīl fi l-maḥaṭṭa?» Eu sou egípcio, e o sabil fica na estação?', 'Eu sou egípcio, e o sabil fica na estação?', 'Eu sou egípcio, e o sabil fica na estação?'),
        ok: false,
        producoes: ['أنا مصري والسبيل في المحطة', 'أنا مصري', 'السبيل في المحطة', 'ana masri wel sabil fel mahatta'],
        reply: [
          diz('zeinab', {
            A1: ['لأ! إنت من البرازيل، والسبيل في شارع المعز.', '«Laʾ! Inta min il-barazīl, wis-sabīl fi šāriʿ il-Muʿizz.» Não! Você é do Brasil, e o sabil fica na rua al-Muizz.'],
            A2: ['لأ يا حبيبي! إنت من البرازيل مش مصري، والسبيل هنا في شارع المعز مش المحطة.', 'Não, meu querido! Você é do Brasil, não egípcio, e o sabil fica aqui na rua al-Muizz, não na estação.'],
            B1: ['لأ يا حبيبي! حسن قال إنك برازيلي من البرازيل مش مصري، والسبيل قدامك هنا في شارع المعز أما محطة مصر في الجنوب.', 'Não, meu querido! O Hasan disse que você é brasileiro do Brasil, não egípcio, e o sabil está à sua frente aqui na rua al-Muizz, já a estação Masr fica ao sul.'],
          }),
          diz('zeinab', {
            A1: ['قول: أنا من البرازيل. عمر فين وأروح له إزاي؟', '«ʾŪl: ana min il-barazīl. ʿOmar fēn w-arūḥ lu izzāy?» Diga: eu sou do Brasil. Onde fica o Omar e como vou até ele?'],
            A2: ['قول: أنا من البرازيل. عمر فين وأروح له إزاي؟', 'Diga: eu sou do Brasil. Onde fica o Omar e como vou até ele?'],
            B1: ['قول: أنا من البرازيل. عمر فين وأروح له إزاي؟', 'Diga: eu sou do Brasil. Onde fica o Omar e como vou até ele?'],
          }),
        ],
      },
      { // certa: apresenta origem (Brasil) e pergunta onde fica e como ir até o Omar; fecha etapa 1
        de: 'أنا من البرازيل. عمر فين وأروح له إزاي؟',
        pt: por('«Ana min il-barazīl. ʿOmar fēn w-arūḥ lu izzāy?» Eu sou do Brasil. Onde fica o Omar e como vou até ele?', 'Eu sou do Brasil. Onde fica o Omar e como vou até ele?', 'Eu sou do Brasil. Onde fica o Omar e como vou até ele?'),
        ok: true,
        producoes: [
          'جيت من البرازيل، أنا برازيلي. ممكن أعرف مكان عمر وطريقه إزاي؟',
          'بلدي البرازيل، أنا برازيلية. أوصل لعمر فين ومن أنهي شارع؟',
          'أنا جاي من البرازيل، قوليلي عمر مكانه فين وأمشي له إزاي؟',
          'geet men el barazil ana barazili awsal le omar men anhi tariq',
        ],
        set: ['mahatta:zeinab'],
        rewardOnce: 'mahatta:zeinab:xp',
        reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['أهلا يا برازيلي! عمر جنب محطة مصر. شكرا!', '«Ahlan ya barazīli! ʿOmar gamb maḥaṭṭit Maṣr. Šukran!» Bem-vindo, brasileiro! O Omar fica perto da estação Masr. Obrigada!'],
            A2: ['أهلا يا برازيلي! عمر واقف عند مدخل سوق الصاغة جنب محطة مصر. شكرا!', 'Bem-vindo, brasileiro! O Omar fica na entrada do Suq al-Sagha perto da estação Masr. Obrigada!'],
            B1: ['أهلا بالبرازيل وأهلها الطيبين! عمر واقف عند المدخل الجنوبي لسوق الصاغة قريب من محطة مصر. شكرا أوي يا حبيبي!', 'Bem-vindo o Brasil e seu povo querido! O Omar fica na entrada sul do Suq al-Sagha perto da estação Masr. Muito obrigada, meu querido!'],
          }),
          diz('zeinab', {
            A1: ['امشي على طول في الشارع، وبعد القهوة لف شمال!', '«Imši ʿala ṭūl fi š-šāriʿ, w-baʿd il-ʾahwa liff šimāl!» Ande reto na rua, e depois da ahwa vire à esquerda!'],
            A2: ['امشي على طول جنوب في شارع المعز، وبعد القهوة لف شمال لسوق الصاغة تلاقي عمر!', 'Ande reto ao sul na rua al-Muizz, e depois da ahwa vire à esquerda para o Suq al-Sagha e acha o Omar!'],
            B1: ['امشي على طول ناحية الجنوب في شارع المعز، وبعد قهوة عم سيد وعربية هدى لف شمال ناحية سوق الصاغة تلاقي عمر قدامك!', 'Ande reto para o sul na rua al-Muizz, e depois da ahwa do Amm Sayyid e da barraca da Hoda vire à esquerda rumo ao Suq al-Sagha que você encontra o Omar à sua frente!'],
          }),
        ],
      },
      { // curiosidade: confirma a distância entre o sabil (norte) e محطة مصر (sul) na شارع المعز
        de: 'السبيل ده ورا المحطة ولا في آخر شارع المعز؟',
        pt: por('«Is-sabīl da wara l-maḥaṭṭa wala fi ʾāxir šāriʿ il-Muʿizz?» Esse sabil fica atrás da estação ou no fim da rua al-Muizz?', 'Esse sabil fica atrás da estação ou no fim da rua al-Muizz?', 'Esse sabil fica atrás da estação ou no fim da rua al-Muizz?'),
        ok: true,
        info: true,
        producoes: ['السبيل في آخر شارع المعز', 'السبيل قريب من محطة مصر', 'فين السبيل من محطة مصر', 'el sabil fe akher shari el muizz'],
        reply: [diz('zeinab', {
          A1: ['السبيل هنا، ومحطة مصر في آخر الشارع جنوب.', '«Is-sabīl hina, w-maḥaṭṭit Maṣr fi ʾāxir iš-šāriʿ ganūb.» O sabil fica aqui, e a estação Masr no fim sul da rua.'],
          A2: ['السبيل هنا في شمال شارع المعز، ومحطة مصر في آخر الشارع جنوب عند حسن.', 'O sabil fica aqui ao norte da rua al-Muizz, e a estação Masr no fim sul da rua perto do Hasan.'],
          B1: ['سبيل كتخدا هنا قدامك في شمال شارع المعز جنب القوس، أما محطة مصر ففي آخر الشارع جنوب مكان ما حسن بيستقبل الناس.', 'O sabil de Katkhuda fica aqui à sua frente ao norte da rua al-Muizz perto do arco; já a estação Masr fica no fim sul da rua, onde o Hasan recebe quem chega.'],
        })],
      },
    ],
  }

  // 2. Omar (entrada sul do Suq al-Sagha perto da estação Masr): rotina diária, táxi e passagem de trem (50 libras).
  const omar_mahatta: DialogNode = {
    curriculo: [
      'arz.lex.محطة', 'arz.lex.شارع',
      'arz.can.pedir-servico', 'arz.gram.futuro-ha',
      'arz.can.falar-de-habitos', 'arz.gram.bi-presente',
    ],
    lines: [
      diz('omar', {
        A1: ['أهلا يا باشا! ست زينب بعتتك من شارع المعز؟', '«Ahlan ya bāša! Sitt Zēnab baʿatitak min šāriʿ il-Muʿizz?» Olá, chefe! A Sitt Zeinab te mandou da rua al-Muizz?'],
        A2: ['أهلا يا باشا! ست زينب بعتتك من شارع المعز عشان التاكسي وتذكرة القطر!', 'Olá, chefe! A Sitt Zeinab te mandou da rua al-Muizz por causa do táxi e da passagem de trem!'],
        B1: ['أهلا يا باشا! ست زينب بعتتك من عند السبيل في شارع المعز عشان نرتب التاكسي لمحطة مصر وتذكرة القطر!', 'Olá, chefe! A Sitt Zeinab te mandou lá do sabil na rua al-Muizz para combinarmos o táxi até a estação Masr e a passagem de trem!'],
      }),
      diz('omar', {
        A1: ['كل يوم باصحى ستة وبشرب قهوة. عايز تاكسي وتذكرة؟', '«Kull yōm baṣḥa sitta w-bašrab ʾahwa. ʿĀyiz taksi w-tazkara?» Todo dia acordo às seis e bebo café. Quer táxi e passagem?'],
        A2: ['كل يوم باصحى الساعة ستة، بشرب قهوة وبشتغل بالتاكسي. عايز تروح محطة مصر وتذكرة لإسكندرية؟', 'Todo dia acordo às seis, bebo café e trabalho de táxi. Quer ir à estação Masr e passagem para Alexandria?'],
        B1: ['أنا كل يوم باصحى الساعة ستة الصبح، بشرب قهوة في السوق وبشتغل بالتاكسي. عايز تروح محطة مصر وتذكرة قطر لإسكندرية بخمسين جنيه؟', 'Eu todo dia acordo às seis da manhã, bebo café no mercado e trabalho de táxi. Quer ir à estação Masr e passagem de trem para Alexandria por cinquenta libras?'],
      }),
      // eco exclusivo do fio paralelo `dawa` (flag própria)
      diz('omar', {
        A1: ['ست زينب قالت ورتك طريق هدى عشان الدوا!', '«Sitt Zēnab ʾālit warritak ṭarīʾ Hoda ʿašān id-dawa!» A Sitt Zeinab disse que te mostrou o caminho da Hoda por causa do remédio!'],
        A2: ['ست زينب حكت لي إنها ورتك الطريق لهدى عشان تاكل قبل دوا الدكتور طارق!', 'A Sitt Zeinab me contou que te mostrou o caminho até a Hoda para comer antes do remédio do Dr. Tarek!'],
        B1: ['ست زينب لسه قايلة لي إنها راجعت معاك الطريق لهدى قدام القهوة عشان تاكل كشري قبل دوا الدكتور طارق!', 'A Sitt Zeinab acabou de me contar que revisou com você o caminho até a Hoda em frente à ahwa para você comer kushari antes do remédio do Dr. Tarek!'],
      }, 'dawa:zeinab'),
    ],
    choices: [
      { // errada: pedir comida ao Omar (ele não serve comida — só táxi e passagens de trem!)
        de: 'عايز طبق كشري من القطر دلوقتي.',
        pt: por('«ʿĀyiz ṭabaʾ kušari min il-ʾaṭr dilwaʾti.» Quero um prato de kushari do trem agora.', 'Quero um prato de kushari do trem agora.', 'Quero um prato de kushari do trem agora.'),
        ok: false,
        producoes: ['عايز طبق كشري من القطر', 'عايز كشري هنا', 'طبق كشري يا عمر', 'ayez taba koshari ya omar'],
        reply: [
          diz('omar', {
            A1: ['لأ يا باشا! الكشري عند هدى، هنا تاكسي وقطر.', '«Laʾ ya bāša! Il-kušari ʿand Hoda, hina taksi w-ʾaṭr.» Não, chefe! O kushari é com a Hoda, aqui é táxi e trem.'],
            A2: ['لأ يا باشا! مابقدمش أكل، الكشري عند هدى؛ أنا بتاع التاكسي وتذاكر القطر بس.', 'Não, chefe! Não sirvo comida, o kushari é com a Hoda; eu sou só do táxi e das passagens de trem.'],
            B1: ['لأ يا باشا! أنا سواق تاكسي وما بقدمش أكل، الكشري عند هدى في شارع المعز؛ عندي تاكسي لمحطة مصر وتذاكر قطر بس.', 'Não, chefe! Eu sou motorista de táxi e não sirvo comida, o kushari é com a Hoda na rua al-Muizz; tenho só táxi para a estação Masr e passagens de trem.'],
          }),
          diz('omar', {
            A1: ['قول: عايز أروح المحطة بالتاكسي وتذكرة قطر. حروح بدري!', '«ʾŪl: ʿāyiz arūḥ il-maḥaṭṭa bit-taksi w-tazkarit ʾaṭr. Ḥarūḥ badri!» Diga: quero ir à estação de táxi e uma passagem de trem. Vou cedo!'],
            A2: ['قول: عايز أروح المحطة بالتاكسي وتذكرة قطر. حروح بدري!', 'Diga: quero ir à estação de táxi e uma passagem de trem. Vou cedo!'],
            B1: ['قول: عايز أروح المحطة بالتاكسي وتذكرة قطر. حروح بدري!', 'Diga: quero ir à estação de táxi e uma passagem de trem. Vou cedo!'],
          }),
        ],
      },
      { // certa: pede táxi para a estação + passagem de trem e futuro حروح; fecha etapa 2
        de: 'عايز أروح المحطة بالتاكسي وتذكرة قطر. حروح بدري!',
        pt: por('«ʿĀyiz arūḥ il-maḥaṭṭa bit-taksi w-tazkarit ʾaṭr. Ḥarūḥ badri!» Quero ir à estação de táxi e uma passagem de trem. Vou cedo!', 'Quero ir à estação de táxi e uma passagem de trem. Vou cedo!', 'Quero ir à estação de táxi e uma passagem de trem. Vou cedo!'),
        ok: true,
        producoes: [
          'محتاج تاكسي يوصلني محطة مصر وأحجز تذكرة قطر إسكندرية بخمسين جنيه، حنزل الصبح بدري',
          'أطلع محطة مصر في التاكسي بتاعك وعايز تذكرة للقطر بخمسين جنيه، حسافر بدري',
          'يا ريت تاكسي لمحطة مصر مع تذكرة قطر إسكندرية بخمسين جنيه، حتحرك بدري',
          'mehtag taksi lel mahatta w tazkara lel atr be khamsin gineh hasafer badri',
        ],
        set: ['mahatta:omar'],
        rewardOnce: 'mahatta:omar:xp',
        reward: { xp: 10, friend: 'Omar', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('omar', {
            A1: ['تمام يا باشا! التذكرة بخمسين جنيه بس. شكرا!', '«Tamām ya bāša! It-tazkara bi-xamsīn ginēh bass. Šukran!» Combinado, chefe! A passagem custa só cinquenta libras. Obrigado!'],
            A2: ['تمام يا باشا! التذكرة بخمسين جنيه، وأنا كل يوم باصحى بدري عشان الميعاد. شكرا!', 'Combinado, chefe! A passagem custa cinquenta libras, e todo dia eu acordo cedo para o horário. Obrigado!'],
            B1: ['تمام يا باشا، كده حجزت لك التذكرة بخمسين جنيه بس، وأنا كل يوم باصحى الساعة ستة عشان أستناك بالتاكسي. شكرا أوي!', 'Combinado, chefe, assim reservei sua passagem por só cinquenta libras, e todo dia eu acordo às seis para te esperar com o táxi. Muito obrigado!'],
          }),
          diz('omar', {
            A1: ['قبل السفر عدي على أميرة في ساحة الخان!', '«ʾAbl is-safar ʿaddi ʿala Amīra fi sāḥit il-xān!» Antes de viajar, passe na Amira no Largo do Khan!'],
            A2: ['قبل ما تسافر عدي على أميرة في ساحة الخان، عندها فوانيس نحاس جميلة للذكرى!', 'Antes de viajar, passe na Amira no Largo do Khan, ela tem lanternas de cobre bonitas de lembrança!'],
            B1: ['قبل ما تسافر من محطة مصر عدي على أميرة على الرصيف الشمالي في ساحة الخان، بتعمل فوانيس نحاس حلوة وبتحب تتعرف على المسافرين!', 'Antes de viajar da estação Masr, passe na Amira na calçada norte do Largo do Khan, ela faz lanternas de cobre bonitas e adora conhecer viajantes!'],
          }),
        ],
      },
      { // curiosidade: jogador fala do próprio hábito (كل يوم باصحى وبشرب) e pergunta os destinos do trem
        de: 'يا حبيبي، أنا كمان كل يوم باصحى بدري وبشرب شاي! القطر بيروح فين غير إسكندرية؟',
        pt: por('«Ya ḥabībi, ana kamān kull yōm baṣḥa badri w-bašrab šāy! Il-ʾaṭr biyrūḥ fēn ġēr Iskandariyya?» Meu querido, eu também acordo cedo todo dia e bebo chá! Para onde o trem vai além de Alexandria?', 'Meu querido, eu também acordo cedo todo dia e bebo chá! Para onde o trem vai além de Alexandria?', 'Meu querido, eu também acordo cedo todo dia e bebo chá! Para onde o trem vai além de Alexandria?'),
        ok: true,
        info: true,
        producoes: ['القطر بيروح فين غير إسكندرية', 'كل يوم باصحى بدري وبشرب شاي', 'القطر بيروح الأقصر وأسوان', 'el atr berouh fen gher iskandariya'],
        reply: [diz('omar', {
          A1: ['بيروح إسكندرية والأقصر وأسوان كل يوم من المحطة!', '«Biyrūḥ Iskandariyya wil-ʾUʾṣur w-Aswān kull yōm min il-maḥaṭṭa!» Vai para Alexandria, Luxor e Assuã todo dia a partir da estação!'],
          A2: ['القطر بيطلع كل يوم من محطة مصر لإسكندرية والأقصر وأسوان بخمسين جنيه.', 'O trem sai todo dia da estação Masr para Alexandria, Luxor e Assuã por cinquenta libras.'],
          B1: ['أحسن حاجة الصحيان بدري يا باشا! القطر بيطلع كل يوم من محطة مصر لإسكندرية والأقصر وأسوان، والتذكرة بخمسين جنيه بس.', 'Acordar cedo é a melhor coisa, chefe! O trem sai todo dia da estação Masr para Alexandria, Luxor e Assuã, e a passagem custa só cinquenta libras.'],
        })],
      },
    ],
  }

  // 3. Amira (calçada norte do Largo do Khan): recebe o viajante de محطة مصر com acolhimento e pechincha no Khan.
  const amira_mahatta: DialogNode = {
    curriculo: [
      'arz.lex.محطة', 'arz.lex.شارع',
      'arz.can.apresentar-se', 'arz.gram.nisba',
      'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar', 'arz.can.negociar-no-khan',
    ],
    lines: [
      diz('amira', {
        A1: ['اتفضل يا حبيبي! نورت! جيت من محطة مصر؟', '«Itfaḍḍal ya ḥabībi! Nawwart! Gīt min maḥaṭṭit Maṣr?» Entre, meu querido! Bem-vindo! Você veio da estação Masr?'],
        A2: ['اتفضل يا حبيبي! نورت ساحة الخان! عمر قال إنك جيت من محطة مصر في الشارع.', 'Entre, meu querido! Bem-vindo ao Largo do Khan! O Omar disse que você veio da estação Masr pela rua.'],
        B1: ['اتفضل يا حبيبي! نورت ساحة الخان! عمر قال إنك جيت من محطة مصر وقطعت شارع المعز كله قبل ما تحجز قطر إسكندرية.', 'Entre, meu querido! Bem-vindo ao Largo do Khan! O Omar disse que você veio da estação Masr e percorreu a rua al-Muizz inteira antes de reservar o trem para Alexandria.'],
      }),
      diz('amira', {
        A1: ['إنت منين، وتشرب إيه؟ الفانوس النحاس بميتين جنيه!', '«Inta minēn, w-tišrab ʾē? Il-fānūs in-naḥās bi-mītēn ginēh!» De onde você é, e o que você bebe? A lanterna de cobre custa duzentas libras!'],
        A2: ['إنت منين وتشرب إيه، شاي ولا مية؟ بص الفانوس النحاس ده بميتين جنيه!', 'De onde você é e o que você bebe, chá ou água? Veja esta lanterna de cobre por duzentas libras!'],
        B1: ['قول لي إنت منين وتشرب إيه من عندي، شاي ولا مية؟ وشوف الفانوس النحاس الملون ده، بميتين جنيه عشان تاخده ذكرى معاك!', 'Me diga de onde você é e o que você bebe aqui comigo, chá ou água? E veja esta lanterna de cobre colorida, por duzentas libras para levar de lembrança com você!'],
      }),
      // eco exclusivo do fio paralelo `dawa` (flag própria)
      diz('amira', {
        A1: ['هدى قالت كلت كشري سخن وخدت الدوا بالمية!', '«Hoda ʾālit kalt kušari suxun w-xadt id-dawa bil-mayya!» A Hoda disse que você comeu kushari quente e tomou o remédio com água!'],
        A2: ['هدى بعتت خبر إنك كلت طبق كشري سخن عندها وخدت دوا الدكتور طارق بالمية!', 'A Hoda mandou recado que você comeu um prato de kushari quente lá com ela e tomou o remédio do Dr. Tarek com água!'],
        B1: ['هدى لسه حاكية لي إنك كلت طبق كشري سخن عندها قدام القهوة وخدت دوا الدكتور طارق بالمية اللي أديتهالك!', 'A Hoda acabou de me contar que você comeu um prato de kushari quente lá com ela em frente à ahwa e tomou o remédio do Dr. Tarek com a água que te dei!'],
      }, 'dawa:hoda'),
    ],
    choices: [
      { // errada: pedir café na Amira (ela não serve café!) e exigir a lanterna de graça
        de: 'عايز قهوة، وهاخد الفانوس ببلاش.',
        pt: por('«ʿĀyiz ʾahwa, w-hāxud il-fānūs bablāš.» Quero café, e vou levar a lanterna de graça.', 'Quero café, e vou levar a lanterna de graça.', 'Quero café, e vou levar a lanterna de graça.'),
        ok: false,
        producoes: ['عايز قهوة وهاخد الفانوس ببلاش', 'الفانوس ببلاش', 'عايز قهوة وفانوس ببلاش', 'ayez ahwa wel fanoos bablash'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي! مفيش قهوة، والفانوس مش ببلاش!', '«Laʾ ya ḥabībi! Mafīš ʾahwa, wil-fānūs miš bablāš!» Não, meu querido! Não tem café, e a lanterna não é de graça!'],
            A2: ['لأ يا حبيبي! القهوة عند عم سيد، والفانوس مش ببلاش، في الخان نتكلم بضحكة!', 'Não, meu querido! O café é com o Amm Sayyid, e a lanterna não é de graça, no Khan a gente negocia com um sorriso!'],
            B1: ['لأ يا حبيبي! أنا بقدم شاي ومية بس ومفيش قهوة هنا، والفانوس النحاس شغل إيدي مش ببلاش، لكن في الخان بنفاصل بروح حلوة!', 'Não, meu querido! Eu sirvo só chá e água e não tem café aqui, e a lanterna de cobre é feita à mão, não é de graça, mas no Khan a gente pechincha com bom humor!'],
          }),
          diz('amira', {
            A1: ['قول: غالي أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!', '«ʾŪl: ġāli ʾawi! Āxir kalām kām? Mafīš muškila, nawwarti!» Diga: caro demais! Qual é a última palavra? Sem problema, você iluminou o lugar!'],
            A2: ['قول: غالي أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!', 'Diga: caro demais! Qual é a última palavra? Sem problema, você iluminou o lugar!'],
            B1: ['قول: غالي أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!', 'Diga: caro demais! Qual é a última palavra? Sem problema, você iluminou o lugar!'],
          }),
        ],
      },
      { // certa: pechincha bem-humorada no Khan com غالي أوي / آخر كلام / مفيش مشكلة / نورتي; fecha o fio `mahatta`
        de: 'غالي أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!',
        pt: por('«Ġāli ʾawi! Āxir kalām kām? Mafīš muškila, nawwarti!» Caro demais! Qual é a última palavra? Sem problema, você iluminou o lugar!', 'Caro demais! Qual é a última palavra? Sem problema, você iluminou o lugar!', 'Caro demais! Qual é a última palavra? Sem problema, você iluminou o lugar!'),
        ok: true,
        producoes: [
          'السعر ده عالي خالص، تنزلي شوية وتقولي سعر نهائي؟ عادي، الخان منور بيكي',
          'ميتين جنيه كتير أوي، كام السعر النهائي؟ ولا يهمك، الخان حلو بيكي',
          'كده كتير أوي على الفانوس، أخر سعر كام عشان المسافر؟ عادي خالص، المكان منور بيكي',
          'meten gineh ktir awi kam es sear en nehayi adi el khan mnawwar biki',
        ],
        set: ['mahatta:amira'],
        rewardOnce: 'mahatta:amira:xp',
        reward: { xp: 20, friend: 'Amira', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['ضحكتني يا حبيبي! آخر كلام مية جنيه. شكرا!', '«Ḍaḥḥaktini ya ḥabībi! Āxir kalām miyya ginēh. Šukran!» Você me fez rir, meu querido! Última palavra cem libras. Obrigada!'],
            A2: ['ضحكتني أوي! عشانك ضيف غالي، آخر كلام مية جنيه، واتفضل شاي أو مية! شكرا!', 'Você me fez rir muito! Porque você é hóspede querido, última palavra cem libras, aceite chá ou água! Obrigada!'],
            B1: ['ضحكتني بجد يا حبيبي! إنت بقيت شاطر في الفصال في الخان، عشانك آخر كلام مية جنيه بس، واتفضل كوباية شاي أو مية! شكرا أوي!', 'Você me fez rir de verdade, meu querido! Você ficou craque na pechincha do Khan, para você a última palavra são só cem libras, e aceite um copo de chá ou água! Muito obrigada!'],
          }),
          diz('amira', {
            A1: ['رحلة حلوة من محطة مصر بالشارع. مع السلامة!', '«Riḥla ḥilwa min maḥaṭṭit Maṣr biš-šāriʿ. Maʿa s-salāma!» Boa viagem desde a estação Masr pela rua. Vá em paz!'],
            A2: ['رحلة سعيدة من محطة مصر، وطول ما إنت في شارع المعز المكان منور. مع السلامة!', 'Boa viagem desde a estação Masr, e sempre que estiver na rua al-Muizz o lugar se ilumina. Vá em paz!'],
            B1: ['رحلة سعيدة بالقطر من محطة مصر، وخلي الفانوس النحاس يفكرك بشارع المعز وبصحابك هنا في ساحة الخان. مع السلامة!', 'Boa viagem de trem desde a estação Masr, e que a lanterna de cobre faça você lembrar da rua al-Muizz e dos seus amigos aqui no Largo do Khan. Vá em paz!'],
          }),
        ],
      },
      { // curiosidade: apresenta origem brasileira e pergunta se a lanterna de cobre aguenta a viagem de trem
        de: 'أنا من البرازيل، أنا برازيلي. الفانوس ده ينفع للقطر من محطة مصر؟',
        pt: por('«Ana min il-barazīl, ana barazīli. Il-fānūs da yinfaʿ lil-ʾaṭr min maḥaṭṭit Maṣr?» Eu sou do Brasil, sou brasileiro. Essa lanterna serve para o trem da estação Masr?', 'Eu sou do Brasil, sou brasileiro. Essa lanterna serve para o trem da estação Masr?', 'Eu sou do Brasil, sou brasileiro. Essa lanterna serve para o trem da estação Masr?'),
        ok: true,
        info: true,
        producoes: ['أنا من البرازيل أنا برازيلي', 'الفانوس ينفع للقطر من محطة مصر', 'أنا برازيلي الفانوس ينفع للسفر', 'ana men el barazil el fanoos yenfa lel safar'],
        reply: [diz('amira', {
          A1: ['أيوه يا برازيلي! النحاس قوي وينفع في القطر!', '«Aywa ya barazīli! In-naḥās ʾawi w-yinfaʿ fi l-ʾaṭr!» Sim, brasileiro! O cobre é forte e vai bem no trem!'],
          A2: ['أهلا بالبرازيل! الفانوس النحاس قوي ويتشال في الشنطة في القطر من محطة مصر!', 'Bem-vindo o Brasil! A lanterna de cobre é resistente e vai na bolsa no trem saindo da estação Masr!'],
          B1: ['أهلا بالبرازيل وبأهلها! أيوه طبعا، فوانيس النحاس بتاعتي قوية وبتتلف كويس في الشنطة وتسافر معاك في القطر من محطة مصر من غير قلق!', 'Bem-vindo o Brasil e seu povo! Sim, claro, as minhas lanternas de cobre são resistentes, vão bem embrulhadas na bolsa e viajam com você no trem da estação Masr sem preocupação!'],
        })],
      },
    ],
  }

  return { zeinab_mahatta, omar_mahatta, amira_mahatta }
}

export const MAHATTA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já chegou da estação e conversou com o Hasan (hasan:minen). */
export const FIO_MAHATTA: Fio = {
  id: 'mahatta',
  titulo: 'Da estação Masr ao Largo do Khan',
  abre: 'hasan:minen',
  etapas: [
    { feito: 'mahatta:zeinab', objetivo: 'Apresente-se à Sitt Zeinab e peça o caminho do sabil até o Omar perto da estação', onde: 'Zeinab, na calçada oeste em frente ao Sabil-Kuttab de Katkhuda' },
    { feito: 'mahatta:omar', objetivo: 'Combine com o Omar o táxi para a estação Masr e a passagem de trem a cinquenta libras', onde: 'Omar, na entrada sul do Suq al-Sagha' },
    { feito: 'mahatta:amira', objetivo: 'Visite a Amira no Largo do Khan e pechinche uma lanterna de cobre com bom humor', onde: 'Amira, na calçada norte do Largo do Khan' },
  ],
}
