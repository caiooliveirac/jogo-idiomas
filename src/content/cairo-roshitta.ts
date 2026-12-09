// Missão "A receita da Sitt Zeinab" (fio `roshitta` do caderno; issue #975). Gancho: a Sitt Zeinab (zeinab_sabil,
// calçada oeste em frente ao Sabil-Kuttab de Katkhuda) percebe que deixou sua receita médica (روشتة, para a farmácia
// do Dr. Tarek na calçada leste antes do sabil) ao passar pela barraca de kushari da Hoda. O herói se oferece para
// buscá-la (آسف! حجيب الروشتة من عند هدى.), confirma com a Hoda na Shari' al-Muizz e pede o caminho até a Amira
// (فين الروشتة؟ وأروح لأميرة إزاي؟), e entrega a receita à Amira no Largo do Khan aceitando água (اتفضلي الروشتة!
// ومفيش مشكلة، عايز مية.), que atravessa até o sabil com a receita e água para a amiga.
// Fato real: a farmácia do Dr. Tarek fica na calçada leste antes do sabil (x 3.2, z -32); o sabil fica em x 8, z -44;
// a Hoda fica na calçada leste em frente à ahwa (x 3.2, z 3); a Amira fica na calçada norte do Largo do Khan (x 34,
// z -49.5), acessível seguindo reto ao norte pela al-Muizz e virando à direita depois do sabil.
// Paralela aos fios `fanus`, `dikka` e `kora`. Moradores com ficha autoral (hasan, sayyid, salma, nadia, karim, tarek)
// seguem de nó único: este fio passa por Zeinab → Hoda → Amira.
// Norte: Kallimni Bishweesh / jogo-cairo — fecha a lacuna `arz.lex.روشتة` (era `só ouve`, vira `ouve e diz`) e reforça
// `arz.lex.صيدلية`, `arz.lex.دوا`, `arz.lex.مية`, `arz.can.perguntar-por-servicos`, `arz.gram.fih`,
// `arz.can.perguntar-caminho`, `arz.gram.imperativo`, `arz.can.visitar-e-convidar`, `arz.can.oferecer-e-aceitar` e
// `arz.can.cumprimentar` (آسف).
// Só dados (T-06). Flags `roshitta:*` ficam na memória da cidade. Feminino estrito na Zeinab, na Hoda e na Amira.
// A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ، ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ، غ = ġ); A2/B1 sem «».
import type { Dialog, DialogNode, Fio, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // 1. Zeinab (calçada oeste em frente ao Sabil-Kuttab de Katkhuda): esqueceu a receita médica na barraca da Hoda.
  const zeinab_roshitta: DialogNode = {
    curriculo: ['arz.lex.روشتة', 'arz.lex.صيدلية', 'arz.lex.دوا', 'arz.can.perguntar-por-servicos', 'arz.gram.fih', 'arz.can.cumprimentar'],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! نسيت الروشتة عند هدى.', '«Ahlan ya ḥabībi! Nisīt ir-rōšitta ʿand Hoda.» Olá, meu querido! Esqueci a receita na barraca da Hoda.'],
        A2: ['أهلا يا حبيبي! نسيت الروشتة بتاعة الدوا عند هدى بتاعة الكشري.', 'Olá, meu querido! Esqueci a receita do remédio lá na Hoda do kushari.'],
        B1: ['أهلا يا حبيبي! لما عديت على هدى الصبح نسيت الروشتة بتاعة الدوا هناك عندها.', 'Olá, meu querido! Quando passei pela Hoda de manhã, esqueci a receita do remédio lá com ela.'],
      }),
      diz('zeinab', {
        A1: ['محتاجة الروشتة لصيدلية الدكتور طارق. تساعدني؟', '«Miḥtāga r-rōšitta li-ṣaydaliyyit id-doktōr Ṭāriʾ. Tisaʿidni?» Preciso da receita para a farmácia do Dr. Tarek. Você me ajuda?'],
        A2: ['محتاجة الروشتة دي عشان أجيب الدوا من صيدلية الدكتور طارق. ممكن تساعدني؟', 'Preciso dessa receita para pegar o remédio na farmácia do Dr. Tarek. Pode me ajudar?'],
        B1: ['محتاجة الروشتة دي ضروري عشان أجيب الدوا من صيدلية الدكتور طارق قبل السبيل. ممكن تساعدني؟', 'Preciso muito dessa receita para pegar o remédio na farmácia do Dr. Tarek antes do sabil. Pode me ajudar?'],
      }),
      // eco do fio paralelo `kora` (flag própria, nunca flag antiga)
      diz('zeinab', {
        A1: ['سمعت إن عمر كان معاه كورة الولاد!', '«Simiʿt inn ʿOmar kān maʿāh kōrit il-wilād!» Ouvi que o Omar estava com a bola dos meninos!'],
        A2: ['سمعت إن عمر كان معاه كورة الولاد بتوع الشارع في سوق الصاغة!', 'Ouvi que o Omar estava com a bola dos meninos da rua no Suq al-Sagha!'],
        B1: ['سمعت إن عمر كان معاه كورة الولاد في سوق الصاغة وكان بيسأل حيلعبوا فين النهارده!', 'Ouvi que o Omar estava com a bola dos meninos no Suq al-Sagha e estava perguntando onde eles iam jogar hoje!'],
      }, 'kora:omar'),
    ],
    choices: [
      { // errada: confundir farmácia com banco de dinheiro; ela corrige e reformula com a forma certa
        de: 'عايز دوا من البنك.',
        pt: por('«ʿĀyiz dawa min il-bank.» Quero remédio do banco.', 'Quero remédio do banco.', 'Quero remédio do banco.'),
        ok: false,
        producoes: ['عايز دوا من البنك', 'دوا من البنك', 'في البنك دوا', 'ayez dawa men el bank'],
        reply: [
          diz('zeinab', {
            A1: ['لأ يا حبيبي! الدوا من الصيدلية بالروشتة، مش البنك.', '«Laʾ ya ḥabībi! Id-dawa min iṣ-ṣaydaliyya bir-rōšitta, miš il-bank.» Não, meu querido! O remédio é da farmácia com receita, não do banco.'],
            A2: ['لأ يا حبيبي! البنك للفلوس، والدوا من صيدلية الدكتور طارق بالروشتة.', 'Não, meu querido! Banco é para dinheiro, e o remédio é da farmácia do Dr. Tarek com a receita.'],
            B1: ['لأ يا حبيبي! البنك بتاع الفلوس، لكن الدوا بنجيبه من صيدلية الدكتور طارق ولازم الروشتة من عند هدى.', 'Não, meu querido! Banco é de dinheiro, mas o remédio a gente pega na farmácia do Dr. Tarek e precisa da receita lá da Hoda.'],
          }),
          diz('zeinab', {
            A1: ['قول: آسف! حجيب الروشتة من عند هدى.', '«ʾŪl: āsif! Ḥagīb ir-rōšitta min ʿand Hoda.» Diga: desculpe! Vou buscar a receita com a Hoda.'],
            A2: ['قول: آسف! حجيب الروشتة من عند هدى.', 'Diga: desculpe! Vou buscar a receita com a Hoda.'],
            B1: ['قول: آسف! حجيب الروشتة من عند هدى.', 'Diga: desculpe! Vou buscar a receita com a Hoda.'],
          }),
        ],
      },
      { // certa: pede desculpas e se oferece para buscar a receita na Hoda; fecha etapa 1
        de: 'آسف! حجيب الروشتة من عند هدى.',
        pt: por('«Āsif! Ḥagīb ir-rōšitta min ʿand Hoda.» Desculpe! Vou buscar a receita com a Hoda.', 'Desculpe! Vou buscar a receita com a Hoda.', 'Desculpe! Vou buscar a receita com a Hoda.'),
        ok: true,
        producoes: [
          'معلش، حروح لهدى أجيب الروشتة',
          'ماتقلقيش، حرجعلك بالروشتة من عند هدى',
          'حروح عند هدى أدور على الروشتة',
          'harouh le hoda ageeb el roshitta',
        ],
        set: ['roshitta:zeinab'],
        rewardOnce: 'roshitta:zeinab:xp',
        reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['شكرا يا حبيبي! هدى قدام القهوة.', '«Šukran ya ḥabībi! Hoda ʾuddām il-ʾahwa.» Obrigada, meu querido! A Hoda fica em frente à ahwa.'],
            A2: ['شكرا أوي يا حبيبي! هدى في شارع المعز، قدام قهوة عم سيد.', 'Muito obrigada, meu querido! A Hoda fica na rua al-Muizz, em frente à ahwa do ʿAmm Sayyid.'],
            B1: ['شكرا أوي يا حبيبي! هدى على الرصيف الشرقي في شارع المعز، قدام قهوة عم سيد على طول.', 'Muito obrigada, meu querido! A Hoda fica na calçada leste da rua al-Muizz, bem em frente à ahwa do ʿAmm Sayyid.'],
          }),
          diz('zeinab', {
            A1: ['اسأل هدى عن الروشتة واديها لأميرة!', '«Isʾal Hoda ʿan ir-rōšitta w-iddīha li-Amīra!» Pergunte à Hoda pela receita e entregue-a para a Amira!'],
            A2: ['خد الروشتة من هدى واديها لصاحبتي أميرة، وهي حتجيبها لي هنا.', 'Pegue a receita com a Hoda e entregue-a para a minha amiga Amira, e ela vai trazê-la para mim aqui.'],
            B1: ['خد الروشتة من هدى ووصلها لصاحبتي أميرة في ساحة الخان، وهي حتعدي بيها عليا هنا عند السبيل.', 'Pegue a receita com a Hoda e leve-a para a minha amiga Amira no Largo do Khan, e ela vai passar com ela por aqui no sabil.'],
          }),
        ],
      },
      { // curiosidade: pergunta pela farmácia do Dr. Tarek (cobre فيه صيدلية هنا e دوا)
        de: 'فيه صيدلية هنا للدوا؟',
        pt: por('«Fī ṣaydaliyya hina lid-dawa?» Tem uma farmácia aqui para o remédio?', 'Tem uma farmácia aqui para o remédio?', 'Tem uma farmácia aqui para o remédio?'),
        ok: true,
        info: true,
        producoes: ['فيه صيدلية هنا للدوا', 'فيه صيدلية هنا', 'صيدلية الدكتور طارق فين', 'fi saydaliyya hena lel dawa'],
        reply: [diz('zeinab', {
          A1: ['أيوه! صيدلية الدكتور طارق ورا، قبل السبيل.', '«Aywa! Ṣaydaliyyit id-doktōr Ṭāriʾ wara, ʾabl is-sabīl.» Sim! A farmácia do Dr. Tarek fica ali atrás, antes do sabil.'],
          A2: ['أيوه يا حبيبي! صيدلية الدكتور طارق ورا على الرصيف الشرقي، قبل السبيل.', 'Sim, meu querido! A farmácia do Dr. Tarek fica ali atrás na calçada leste, antes do sabil.'],
          B1: ['أيوه يا حبيبي! صيدلية الدكتور طارق ورا شوية على الرصيف الشرقي قبل السبيل، وهو عارف الدوا بتاعي بس لازم الروشتة.', 'Sim, meu querido! A farmácia do Dr. Tarek fica um pouco atrás na calçada leste antes do sabil, e ele conhece meu remédio mas precisa da receita.'],
        })],
      },
    ],
  }

  // 2. Hoda (barraca de kushari em frente à ahwa): confirma a receita da Zeinab e ensina o caminho até a Amira.
  const hoda_roshitta: DialogNode = {
    curriculo: ['arz.lex.روشتة', 'arz.can.perguntar-caminho', 'arz.gram.imperativo'],
    lines: [
      diz('hoda', {
        A1: ['أهلا يا حبيبي! ست زينب بعتتك عشان الروشتة؟', '«Ahlan ya ḥabībi! Sitt Zēnab baʿatitak ʿašān ir-rōšitta?» Olá, meu querido! A Sitt Zeinab te mandou por causa da receita?'],
        A2: ['أهلا يا حبيبي! ست زينب بعتتك عشان الروشتة اللي نسيتها هنا؟', 'Olá, meu querido! A Sitt Zeinab te mandou por causa da receita que ela esqueceu aqui?'],
        B1: ['أهلا يا حبيبي! ست زينب بعتتك من عند السبيل عشان الروشتة اللي نسيتها عندي الصبح؟', 'Olá, meu querido! A Sitt Zeinab te mandou lá do sabil por causa da receita que ela esqueceu comigo de manhã?'],
      }),
      diz('hoda', {
        A1: ['الروشتة معايا في أمان. اسألني على طريق أميرة!', '«Ir-rōšitta maʿāya fi ʾamān. Isʾalni ʿala ṭarīʾ Amīra!» A receita está comigo em segurança. Pergunte-me o caminho até a Amira!'],
        A2: ['الروشتة معايا، شايلاها في أمان! اسألني عنها وعن الطريق لأميرة.', 'Estou guardando a receita em segurança! Pergunte-me por ela e pelo caminho até a Amira.'],
        B1: ['الروشتة معايا، شايلاها في أمان عشان ما تضيعش! اسألني عنها وعن الطريق لأميرة في ساحة الخان.', 'Estou guardando a receita em segurança para não se perder! Pergunte-me por ela e pelo caminho até a Amira no Largo do Khan.'],
      }),
      // eco do fio paralelo `kora` (flag própria)
      diz('hoda', {
        A1: ['ست زينب قالت الولاد جايين بالكورة!', '«Sitt Zēnab ʾālit il-wilād gayyīn bil-kōra!» A Sitt Zeinab disse que os meninos vêm com a bola!'],
        A2: ['ست زينب بعتت لي خبر إن الولاد جايين بالكورة ياكلوا كشري!', 'A Sitt Zeinab me mandou recado que os meninos vêm com a bola comer kushari!'],
        B1: ['ست زينب بعتت لي خبر إنك جايب الكورة وإن الولاد جايين ياكلوا كشري بعد اللعب!', 'A Sitt Zeinab me mandou recado que você está trazendo a bola e que os meninos vêm comer kushari depois do jogo!'],
      }, 'kora:zeinab'),
    ],
    choices: [
      { // errada: pedir só kushari e esquecer a receita; a Hoda reformula com a pergunta certa
        de: 'عايز طبق كشري بس.',
        pt: por('«ʿĀyiz ṭabaʾ kušari bass.» Quero só um prato de kushari.', 'Quero só um prato de kushari.', 'Quero só um prato de kushari.'),
        ok: false,
        producoes: ['عايز طبق كشري بس', 'طبق كشري بس', 'عايز كشري بس', 'ayez taba koshari bass'],
        reply: [
          diz('hoda', {
            A1: ['الكشري بعدين يا حبيبي! الأول روشتة ست زينب.', '«Il-kušari baʿdēn ya ḥabībi! Il-ʾawwil rōšittit sitt Zēnab.» O kushari fica para depois, meu querido! Primeiro a receita da Sitt Zeinab.'],
            A2: ['الكشري بعدين يا حبيبي! الأول لازم ناخد الروشتة بتاعة ست زينب لأميرة.', 'O kushari fica para depois, meu querido! Primeiro precisamos levar a receita da Sitt Zeinab para a Amira.'],
            B1: ['الكشري موجود أي وقت يا حبيبي! بس الأول لازم توصل الروشتة بتاعة ست زينب لأميرة عشان الدوا.', 'Kushari tem a qualquer hora, meu querido! Mas primeiro você precisa levar a receita da Sitt Zeinab para a Amira por causa do remédio.'],
          }),
          diz('hoda', {
            A1: ['اسأل: فين الروشتة؟ وأروح لأميرة إزاي؟', '«Isʾal: fēn ir-rōšitta? W-arūḥ li-Amīra izzāy?» Pergunte: onde está a receita? E como vou até a Amira?'],
            A2: ['اسأل: فين الروشتة؟ وأروح لأميرة إزاي؟', 'Pergunte: onde está a receita? E como vou até a Amira?'],
            B1: ['اسأل: فين الروشتة؟ وأروح لأميرة إزاي؟', 'Pergunte: onde está a receita? E como vou até a Amira?'],
          }),
        ],
      },
      { // certa: pede a receita e o caminho até a Amira; fecha etapa 2
        de: 'فين الروشتة؟ وأروح لأميرة إزاي؟',
        pt: por('«Fēn ir-rōšitta? W-arūḥ li-Amīra izzāy?» Onde está a receita? E como vou até a Amira?', 'Onde está a receita? E como vou até a Amira?', 'Onde está a receita? E como vou até a Amira?'),
        ok: true,
        producoes: [
          'الروشتة معاكي؟ إزاي أوصل لأميرة؟',
          'عندك روشتة زينب؟ والطريق لأميرة منين؟',
          'ممكن تديني الروشتة وتقولي طريق أميرة؟',
          'el roshitta maaki w ezzay arooh le amira',
        ],
        set: ['roshitta:hoda'],
        rewardOnce: 'roshitta:hoda:xp',
        reward: { xp: 10, friend: 'Hoda', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('hoda', {
            A1: ['اتفضل الروشتة! شكرا يا حبيبي.', '«Itfaḍḍal ir-rōšitta! Šukran ya ḥabībi.» Aqui está a receita! Obrigada, meu querido.'],
            A2: ['اتفضل الروشتة بتاعة ست زينب! شكرا أوي يا حبيبي على تعبك.', 'Aqui está a receita da Sitt Zeinab! Muito obrigada, meu querido, pelo seu cuidado.'],
            B1: ['اتفضل الروشتة بتاعة ست زينب في إيدك أهي! شكرا أوي يا حبيبي إنك جيت تاخدها.', 'Aqui está a receita da Sitt Zeinab em suas mãos! Muito obrigada, meu querido, por ter vindo buscá-la.'],
          }),
          diz('hoda', {
            A1: ['امشي على طول، وبعد السبيل لف يمين لساحة الخان!', '«Imši ʿala ṭūl, w-baʿd is-sabīl liff yimīn li-sāḥit il-xān!» Ande reto, e depois do sabil vire à direita para o Largo do Khan!'],
            A2: ['امشي على طول في شارع المعز، وبعد السبيل لف يمين حتلاقي أميرة في ساحة الخان.', 'Ande reto na rua al-Muizz, e depois do sabil vire à direita que você encontra a Amira no Largo do Khan.'],
            B1: ['امشي على طول ناحية الشمال في شارع المعز، وبعد سبيل كتخدا لف يمين حتدخل ساحة الخان وتلاقي أميرة هناك.', 'Ande reto para o norte na rua al-Muizz, e depois do sabil de Katkhuda vire à direita para entrar no Largo do Khan e encontrar a Amira lá.'],
          }),
        ],
      },
      { // curiosidade: relação da Zeinab com a barraca e a Amira
        de: 'ست زينب بتحب الكشري؟',
        pt: por('«Sitt Zēnab bitḥibb il-kušari?» A Sitt Zeinab gosta de kushari?', 'A Sitt Zeinab gosta de kushari?', 'A Sitt Zeinab gosta de kushari?'),
        ok: true,
        info: true,
        producoes: ['ست زينب بتحب الكشري', 'زينب بتحب الكشري', 'هي زينب بتحب الكشري', 'sitt zeinab bethibb el koshari'],
        reply: [diz('hoda', {
          A1: ['أيوه! وهي وأميرة صحاب من زمان.', '«Aywa! W-hiyya w-Amīra ṣuḥāb min zamān.» Sim! E ela e a Amira são amigas há muito tempo.'],
          A2: ['أيوه يا حبيبي! بتعدي عليا كتير، وهي وأميرة صحاب من زمان أوي.', 'Sim, meu querido! Ela passa muito por aqui, e ela e a Amira são amigas há muito tempo.'],
          B1: ['أيوه يا حبيبي! ست زينب بتعدي على الكشري كتير، وهي وأميرة صحاب من أيام زمان وبيسألوا على بعض كل يوم.', 'Sim, meu querido! A Sitt Zeinab passa muito no kushari, e ela e a Amira são amigas de longa data e perguntam uma pela outra todo dia.'],
        })],
      },
    ],
  }

  // 3. Amira (calçada norte do Largo do Khan): recebe a receita, oferece água e leva tudo para a Sitt Zeinab no sabil.
  const amira_roshitta: DialogNode = {
    curriculo: ['arz.lex.روشتة', 'arz.lex.مية', 'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar'],
    lines: [
      diz('amira', {
        A1: ['اتفضل يا حبيبي! نورت! جبت روشتة ست زينب؟', '«Itfaḍḍal ya ḥabībi! Nawwart! Gibt rōšittit sitt Zēnab?» Entre, meu querido! Que bom que você veio! Trouxe a receita da Sitt Zeinab?'],
        A2: ['اتفضل يا حبيبي! نورت ساحة الخان! جبت الروشتة بتاعة ست زينب من عند هدى؟', 'Entre, meu querido! Que bom que você veio ao Largo do Khan! Trouxe a receita da Sitt Zeinab lá da Hoda?'],
        B1: ['اتفضل يا حبيبي! نورت ساحة الخان! هدى بعتت لي خبر إنك جايب الروشتة بتاعة ست زينب.', 'Entre, meu querido! Que bom que você veio ao Largo do Khan! A Hoda me mandou recado que você está trazendo a receita da Sitt Zeinab.'],
      }),
      diz('amira', {
        A1: ['تشرب إيه؟ عندي مية وشاي.', '«Tišrab ʾē? ʿAndi mayya w-šāy.» O que você bebe? Tenho água e chá.'],
        A2: ['تشرب إيه يا حبيبي بعد المشي ده؟ عندي مية ساقعة وشاي.', 'O que você bebe, meu querido, depois dessa caminhada? Tenho água fresca e chá.'],
        B1: ['تشرب إيه يا حبيبي بعد المشوار ده كله؟ عندي مية ساقعة وشاي، مفيش قهوة هنا.', 'O que você bebe, meu querido, depois dessa volta toda? Tenho água fresca e chá, café não tem aqui.'],
      }),
      // eco do fio paralelo `kora` (flag própria)
      diz('amira', {
        A1: ['سمعت الولاد فرحانين بالكورة عند هدى!', '«Simiʿt il-wilād farḥānīn bil-kōra ʿand Hoda!» Ouvi que os meninos estão felizes com a bola na Hoda!'],
        A2: ['سمعت إنك وصلت الكورة لهدى وإن الولاد فرحانين أوي!', 'Ouvi que você levou a bola para a Hoda e que os meninos estão muito felizes!'],
        B1: ['سمعت إنك وصلت الكورة بتاعة الولاد لهدى وإنهم فرحانين أوي بعد اللعب!', 'Ouvi que você levou a bola dos meninos para a Hoda e que eles estão muito felizes depois do jogo!'],
      }, 'kora:hoda'),
    ],
    choices: [
      { // errada: pedir café (a Amira não serve café!) e dizer que não há receita; ela reformula
        de: 'عايز قهوة، مفيش روشتة.',
        pt: por('«ʿĀyiz ʾahwa, mafīš rōšitta.» Quero café, não tem receita.', 'Quero café, não tem receita.', 'Quero café, não tem receita.'),
        ok: false,
        producoes: ['عايز قهوة مفيش روشتة', 'عايز قهوة', 'مفيش روشتة', 'ayez ahwa mafish roshitta'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي! القهوة عند عم سيد. والروشتة مهمة!', '«Laʾ ya ḥabībi! Il-ʾahwa ʿand ʿAmm Sayyid. Wir-rōšitta muhimma!» Não, meu querido! O café é com o ʿAmm Sayyid. E a receita é importante!'],
            A2: ['لأ يا حبيبي! هنا مية وشاي، والقهوة عند عم سيد. وروشتة زينب مهمة للدوا!', 'Não, meu querido! Aqui tem água e chá, o café é com o ʿAmm Sayyid. E a receita da Zeinab é importante para o remédio!'],
            B1: ['لأ يا حبيبي! أنا ما بعملش قهوة هنا، القهوة عند عم سيد في شارع المعز. وروشتة ست زينب مهمة أوي عشان الدوا!', 'Não, meu querido! Eu não faço café aqui, o café é com o ʿAmm Sayyid na rua al-Muizz. E a receita da Sitt Zeinab é muito importante para o remédio!'],
          }),
          diz('amira', {
            A1: ['قول: اتفضلي الروشتة! ومفيش مشكلة، عايز مية.', '«ʾŪl: itfaḍḍali r-rōšitta! W-mafīš muškila, ʿāyiz mayya.» Diga: aqui está a receita! E sem problema, quero água.'],
            A2: ['قول: اتفضلي الروشتة! ومفيش مشكلة، عايز مية.', 'Diga: aqui está a receita! E sem problema, quero água.'],
            B1: ['قول: اتفضلي الروشتة! ومفيش مشكلة، عايز مية.', 'Diga: aqui está a receita! E sem problema, quero água.'],
          }),
        ],
      },
      { // certa: entrega a receita e aceita água sem problema; fecha o fio `roshitta`
        de: 'اتفضلي الروشتة! ومفيش مشكلة، عايز مية.',
        pt: por('«Itfaḍḍali r-rōšitta! W-mafīš muškila, ʿāyiz mayya.» Aqui está a receita! E sem problema, quero água.', 'Aqui está a receita! E sem problema, quero água.', 'Aqui está a receita! E sem problema, quero água.'),
        ok: true,
        producoes: [
          'خدي روشتة ست زينب، وممكن كوباية مية',
          'جبتلك روشتة زينب، وشوية مية لو سمحتي',
          'الروشتة معايا عشان زينب، وعايز أشرب مية',
          'khodi el roshitta w momken mayya',
        ],
        set: ['roshitta:amira'],
        rewardOnce: 'roshitta:amira:xp',
        reward: { xp: 20, friend: 'Amira', stat: { cultura: 1 } },
        effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['شكرا يا حبيبي! اتفضل المية. أنا مبسوطة أوي!', '«Šukran ya ḥabībi! Itfaḍḍal il-mayya. Ana mabsūṭa ʾawi!» Obrigada, meu querido! Aqui está a água. Estou muito feliz!'],
            A2: ['شكرا أوي يا حبيبي! اتفضل المية الساقعة. أنا مبسوطة بجد إنك جبت الروشتة!', 'Muito obrigada, meu querido! Aqui está a água fresca. Estou feliz de verdade por você ter trazido a receita!'],
            B1: ['شكرا أوي يا حبيبي! اتفضل كوباية المية الساقعة. أنا مبسوطة بجد إن الروشتة وصلت في أمان!', 'Muito obrigada, meu querido! Aqui está o copo de água fresca. Estou feliz de verdade que a receita chegou em segurança!'],
          }),
          diz('amira', {
            A1: ['حروح للسبيل بالروشتة والمية لزينب. مع السلامة!', '«Ḥarūḥ lis-sabīl bir-rōšitta wil-mayya li-Zēnab. Maʿa s-salāma!» Vou até o sabil com a receita e água para a Zeinab. Vá em paz!'],
            A2: ['حاخد الروشتة والمية وأعدي على ست زينب عند السبيل وصيدلية الدكتور طارق. مع السلامة!', 'Vou pegar a receita e a água e passar na Sitt Zeinab no sabil e na farmácia do Dr. Tarek. Vá em paz!'],
            B1: ['حالا حاخد الروشتة والمية وأعدي على ست زينب عند السبيل، وبعدين نجيب الدوا من صيدلية الدكتور طارق. مع السلامة!', 'Agora mesmo vou pegar a receita e a água e passar na Sitt Zeinab no sabil, e depois buscamos o remédio na farmácia do Dr. Tarek. Vá em paz!'],
          }),
        ],
      },
      { // curiosidade: amizade antiga entre Amira e Zeinab
        de: 'ست زينب صاحبتك من زمان؟',
        pt: por('«Sitt Zēnab ṣaḥbitik min zamān?» A Sitt Zeinab é sua amiga há muito tempo?', 'A Sitt Zeinab é sua amiga há muito tempo?', 'A Sitt Zeinab é sua amiga há muito tempo?'),
        ok: true,
        info: true,
        producoes: ['ست زينب صاحبتك من زمان', 'زينب صاحبتك من زمان', 'هي زينب صاحبتك', 'sitt zeinab sahbetek men zaman'],
        reply: [diz('amira', {
          A1: ['أيوه! صاحبتي من زمان. دايما بنساعد بعض.', '«Aywa! Ṣaḥbiti min zamān. Dayman binsāʿid baʿḍ.» Sim! Minha amiga há muito tempo. Sempre nos ajudamos.'],
          A2: ['أيوه يا حبيبي! صاحبتي من زمان أوي، ودايما بنساعد بعض في الشارع.', 'Sim, meu querido! Minha amiga há muito tempo mesmo, e sempre nos ajudamos na rua.'],
          B1: ['أيوه يا حبيبي! ست زينب صاحبتي من زمان أوي، وهي اللي عرفتني كل ركن في شارع المعز لما جيت هنا.', 'Sim, meu querido! A Sitt Zeinab é minha amiga há muito tempo mesmo, e foi ela quem me mostrou cada canto da rua al-Muizz quando cheguei aqui.'],
        })],
      },
    ],
  }

  return { zeinab_roshitta, hoda_roshitta, amira_roshitta }
}

export const ROSHITTA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }

/** Fio do caderno: abre quando o herói já conversou com a Sitt Zeinab sobre o caminho (zeinab:sabil). */
export const FIO_ROSHITTA: Fio = {
  id: 'roshitta',
  titulo: 'A receita da Sitt Zeinab',
  abre: 'zeinab:sabil',
  etapas: [
    { feito: 'roshitta:zeinab', objetivo: 'Ofereça-se à Sitt Zeinab para buscar a receita médica na Hoda', onde: 'Zeinab, na calçada oeste em frente ao Sabil-Kuttab de Katkhuda' },
    { feito: 'roshitta:hoda', objetivo: 'Pegue a receita com a Hoda e peça o caminho até a Amira', onde: 'Hoda, na barraca de kushari em frente à ahwa do ʿAmm Sayyid' },
    { feito: 'roshitta:amira', objetivo: 'Entregue a receita à Amira no Largo do Khan e aceite um copo de água', onde: 'Amira, na calçada norte do Largo do Khan' },
  ],
}
