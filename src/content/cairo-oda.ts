// Missão "A sala da Amira" (#628, parte t1 da #627). Gancho: a Amira (أميرة) é artesã de lanternas (فوانيس) com
// ateliê/sala na calçada norte do Largo do Khan (ساحة الخان). Ela procura o livro que deixou dentro da sala, e o
// herói diz onde está (الكتاب على الترابيزة في الأوضة); depois ela convida para entrar (اتفضل، نورت), pede
// desculpa por não ter café e oferece chá ou água (تشرب إيه؟), e o herói aceita com cortesia (مفيش مشكلة! اتفضلي
// الكتاب، وعايز شاي). Fato real: o Largo do Khan fecha o norte dos quarteirões leste do Cairo (z = -52..-37).
// Norte: Kallimni Bishweesh, Módulo 5 · tópico 2 (localizar na casa: على الترابيزة، في الأوضة), Módulo 8 · tópico 2
// (visitar e convidar: اتفضل، نورت) e Módulo 9 · tópico 1 (oferecer e aceitar: تشرب إيه، مفيش مشكلة). Só dados (T-06).
// Flags `amira:*` ficam na memória da cidade. A Amira lembra `zeinab:sabil` (a Sitt Zeinab mostrou o caminho) e
// `omar:taksi` (ciclo mútuo com o Omar do Suq al-Sagha); o Omar lembra `amira:oda`. Feminino estrito em árabe e na
// glosa em português ("Obrigada", nunca "Obrigado"). A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ،
// ش = š، خ = x، ص = ṣ، ط = ṭ، ض = ḍ); A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // Localizar objetos em casa/ateliê: o erro plausível é dizer que o livro está na rua (الكتاب في الشارع.); a Amira
  // reformula com a forma certa (الكتاب على الترابيزة في الأوضة.). A curiosidade pergunta pela lanterna (الفانوس).
  const amira_oda: DialogNode = {
    curriculo: ['arz.can.localizar-na-casa'],
    lines: [
      diz('amira', {
        A1: ['أهلا يا حبيبي! أنا أميرة.', '«Ahlan ya ḥabībi! Ana Amīra.» Olá, meu querido! Eu sou a Amira.'],
        A2: ['أهلا يا حبيبي! أنا أميرة، ساكنة هنا في ساحة الخان.', 'Olá, meu querido! Eu sou a Amira, moro aqui no Largo do Khan.'],
        B1: ['أهلا يا حبيبي! أنا أميرة، ساكنة هنا في ساحة الخان وعندي أوضة صغيرة للشغل.', 'Olá, meu querido! Eu sou a Amira, moro aqui no Largo do Khan e tenho uma salinha para o trabalho.'],
      }),
      diz('amira', {
        A1: ['نسيت الكتاب بتاعي. شفت الكتاب فين؟', '«Nisīt il-kitāb bitāʿi. Šuft il-kitāb fēn?» Esqueci o meu livro. Onde você viu o livro?'],
        A2: ['نسيت الكتاب بتاعي وأنا برتب الأوضة. شفت الكتاب فين؟', 'Esqueci o meu livro enquanto arrumava a sala. Onde você viu o livro?'],
        B1: ['نسيت الكتاب بتاعي وأنا برتب الأوضة قبل ما أفتح. شفت الكتاب فين يا حبيبي؟', 'Esqueci o meu livro enquanto arrumava a sala antes de abrir. Onde você viu o livro, meu querido?'],
      }),
      // consequência: a Sitt Zeinab (zeinab_sabil) mostrou o caminho ao herói.
      diz('amira', {
        A1: ['زينب قالت لك على الطريق؟ هي صاحبتي!', '«Zēnab ʾālit lak ʿala ṭ-ṭarīʾ? Hiyya ṣaḥbiti!» A Zeinab te mostrou o caminho? Ela é minha amiga!'],
        A2: ['زينب قالت لك على الطريق هنا؟ هي صاحبتي من زمان!', 'A Zeinab te mostrou o caminho até aqui? Ela é minha amiga há muito tempo!'],
        B1: ['زينب قالت لك على الطريق لحد ساحة الخان؟ هي صاحبتي من زمان وعارفة كل الشارع.', 'A Zeinab te mostrou o caminho até o Largo do Khan? Ela é minha amiga há muito tempo e conhece a rua toda.'],
      }, 'zeinab:sabil'),
      // consequência mútua: o Omar (omar_taksi) é motorista de táxi no Suq al-Sagha.
      diz('amira', {
        A1: ['كلمت عمر في سوق الصاغة؟ هو سواق شاطر!', '«Kallimt ʿOmar fi sūʾ iṣ-ṣāġa? Huwwa sawwāʾ šāṭir!» Você falou com o Omar no Suq al-Sagha? Ele é um motorista esperto!'],
        A2: ['كلمت عمر سواق التاكسي في سوق الصاغة؟ هو جاري وشاطر أوي.', 'Você falou com o Omar, motorista de táxi no Suq al-Sagha? Ele é meu vizinho e muito esperto.'],
        B1: ['كلمت عمر سواق التاكسي في سوق الصاغة؟ هو جاري، وكل يوم بيصحى بدري ويشتغل.', 'Você falou com o Omar, motorista de táxi no Suq al-Sagha? Ele é meu vizinho, todo dia acorda cedo e trabalha.'],
      }, 'omar:taksi'),
    ],
    choices: [
      { // errada: dizer que o livro está na rua; reformula com a forma certa (الكتاب على الترابيزة في الأوضة.)
        de: 'الكتاب في الشارع.', pt: por('«Il-kitāb fi š-šāriʿ.» O livro está na rua.', 'O livro está na rua.', 'O livro está na rua.'), ok: false,
        producoes: ['الكتاب في الشارع', 'في الشارع', 'الكتاب برا', 'الكتاب في السوق', 'el kitab fi el sharea', 'fel sharea'],
        reply: [
          diz('amira', {
            A1: ['لأ يا حبيبي، مش في الشارع! جوه.', '«Laʾ ya ḥabībi, miš fi š-šāriʿ! Guwwa.» Não, meu querido, não está na rua! Está lá dentro.'],
            A2: ['لأ يا حبيبي، الكتاب مش في الشارع! هو جوه هنا.', 'Não, meu querido, o livro não está na rua! Ele está aqui dentro.'],
            B1: ['لأ يا حبيبي، الكتاب مش في الشارع، أنا سيبته جوه عندي!', 'Não, meu querido, o livro não está na rua, eu deixei ele aqui dentro comigo!'],
          }),
          diz('amira', {
            A1: ['قول: الكتاب على الترابيزة في الأوضة.', '«ʾŪl: il-kitāb ʿala t-tarabēza fi l-ʾōḍa.» Diga: o livro está na mesa, na sala.'],
            A2: ['قول: الكتاب على الترابيزة في الأوضة.', 'Diga: o livro está na mesa, na sala.'],
            B1: ['قول: الكتاب على الترابيزة في الأوضة.', 'Diga: o livro está na mesa, na sala.'],
          }),
        ],
      },
      { // certa: localiza o livro (الكتاب على الترابيزة في الأوضة.); variantes com هو / جوه rendem produção própria
        de: 'الكتاب على الترابيزة في الأوضة.', pt: por('«Il-kitāb ʿala t-tarabēza fi l-ʾōḍa.» O livro está na mesa, na sala.', 'O livro está na mesa, na sala.', 'O livro está na mesa, na sala.'),
        ok: true,
        producoes: [
          'الكتاب على الترابيزة في الأوضة.',
          'الكتاب على الترابيزة في الأوضة',
          'على الترابيزة في الأوضة',
          'على الترابيزة',
          'في الأوضة',
          'الكتاب على الترابيزة',
          'الكتاب في الأوضة',
          'هو على الترابيزة',
          'هو على الترابيزة في الأوضة',
          'على الترابيزة جوه الأوضة',
          'على الترابيزة هنا في الأوضة',
          'الكتاب على الترابيزة يا أميرة',
          'el kitab ala el tarabeza fel oda', 'el kitab ala el tarabeza', 'ala el tarabeza', 'fel oda',
        ],
        next: 'amira_oda_diyafa',
        reply: [diz('amira', {
          A1: ['أيوه! شكرا يا حبيبي، لقيته على الترابيزة.', '«Aywa! Šukran ya ḥabībi, laʾētu ʿala t-tarabēza.» Sim! Obrigada, meu querido, achei na mesa.'],
          A2: ['أيوه، هو هناك! شكرا يا حبيبي، لقيته على الترابيزة جنب الشنطة.', 'Sim, está ali! Obrigada, meu querido, achei na mesa perto da bolsa.'],
          B1: ['أيوه، هو هناك فعلا! شكرا يا حبيبي، لقيته على الترابيزة جنب الشنطة والكراسة بتاعتي.', 'Sim, está ali mesmo! Obrigada, meu querido, achei na mesa perto da bolsa e do meu caderno.'],
        })],
      },
      { // curiosidade: as lanternas (فوانيس) que a Amira faz no Largo do Khan
        de: 'الفانوس ده بتاعك؟', pt: por('«Il-fānūs da bitāʿik?» Esta lanterna é sua?', 'Esta lanterna é sua?', 'Esta lanterna é sua?'), ok: true, info: true,
        producoes: ['الفانوس ده بتاعك', 'الفانوس ده بتاعك؟', 'إيه الفانوس ده', 'الفانوس ده إيه', 'el fanoos da betaek', 'eh el fanoos da'],
        reply: [diz('amira', {
          A1: ['أيوه! أنا بعمل فوانيس هنا في الخان.', '«Aywa! Ana baʿmil fawānīs hina fi l-xān.» Sim! Eu faço lanternas aqui no Khan.'],
          A2: ['أيوه، ده شغلي! أنا بعمل فوانيس نحاس هنا في ساحة الخان.', 'Sim, é o meu trabalho! Eu faço lanternas de cobre aqui no Largo do Khan.'],
          B1: ['أيوه، ده شغلي من زمان! أنا بعمل فوانيس نحاس ملونة هنا في ساحة الخان.', 'Sim, é o meu trabalho há muito tempo! Eu faço lanternas de cobre coloridas aqui no Largo do Khan.'],
        })],
      },
    ],
  }

  // Visitar, convidar, oferecer e aceitar: o erro plausível é pedir café (a Amira acabou de dizer que não tem café);
  // ela reformula com a forma certa (مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.). A curiosidade pergunta sobre a praça.
  const amira_oda_diyafa: DialogNode = {
    curriculo: ['arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar'],
    lines: [
      diz('amira', {
        A1: ['اتفضل يا حبيبي! نورت الأوضة.', '«Itfaḍḍal ya ḥabībi! Nawwart il-ʾōḍa.» Entre, meu querido! Que bom que você veio.'],
        A2: ['اتفضل يا حبيبي، اقعد! نورت الأوضة والله.', 'Entre, meu querido, sente-se! Que bom que você veio, de verdade.'],
        B1: ['اتفضل يا حبيبي، اقعد واستريح شوية! نورت الأوضة وساحة الخان كلها.', 'Entre, meu querido, sente-se e descanse um pouco! Que bom que você veio ao Largo do Khan.'],
      }),
      diz('amira', {
        A1: ['آسفة، مفيش قهوة. تشرب إيه؟ شاي ولا مية؟', '«Āsfa, mafīš ʾahwa. Tišrab ʾē? Šāy wala mayya?» Desculpe, não tem café. O que você bebe? Chá ou água?'],
        A2: ['آسفة يا حبيبي، مفيش قهوة النهارده. تشرب إيه؟ شاي ولا مية؟', 'Desculpe, meu querido, não tem café hoje. O que você bebe? Chá ou água?'],
        B1: ['آسفة يا حبيبي، القهوة خلصت النهارده. تشرب إيه؟ عندي شاي سخن ومية ساقعة.', 'Desculpe, meu querido, o café acabou hoje. O que você bebe? Tenho chá quente e água gelada.'],
      }),
    ],
    choices: [
      { // errada: pedir café depois de ela dizer que acabou; reformula com a forma certa
        de: 'عايز قهوة، لو سمحتي.', pt: por('«ʿĀyiz ʾahwa, law samaḥti.» Quero café, por favor.', 'Quero café, por favor.', 'Quero café, por favor.'), ok: false,
        producoes: ['عايز قهوة', 'عايزة قهوة', 'عاوز قهوة', 'عاوزة قهوة', 'قهوة لو سمحت', 'عايز قهوة لو سمحت', 'عايز قهوة، لو سمحتي', 'ayez ahwa', 'ayza ahwa', 'ahwa law samahti'],
        reply: [
          diz('amira', {
            A1: ['مفيش قهوة هنا يا حبيبي! عندي شاي ومية.', '«Mafīš ʾahwa hina ya ḥabībi! ʿAndi šāy w-mayya.» Não tem café aqui, meu querido! Tenho chá e água.'],
            A2: ['مفيش قهوة هنا يا حبيبي، القهوة عند عم سيد! عندي شاي ومية.', 'Não tem café aqui, meu querido, o café é com o ʿAmm Sayyid! Tenho chá e água.'],
            B1: ['مفيش قهوة هنا يا حبيبي، القهوة عند عم سيد في شارع المعز! أنا عندي شاي ومية بس.', 'Não tem café aqui, meu querido, o café é com o ʿAmm Sayyid na rua al-Muizz! Eu só tenho chá e água.'],
          }),
          diz('amira', {
            A1: ['قول: مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.', '«ʾŪl: mafīš muškila! Itfaḍḍali l-kitāb, w-ʿāyiz šāy.» Diga: sem problema! Aqui está o livro, e quero chá.'],
            A2: ['قول: مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.', 'Diga: sem problema! Aqui está o livro, e quero chá.'],
            B1: ['قول: مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.', 'Diga: sem problema! Aqui está o livro, e quero chá.'],
          }),
        ],
      },
      { // certa: aceita a desculpa e o chá (مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.); grava a flag, fecha com xp + amiga + cultura
        de: 'مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.', pt: por('«Mafīš muškila! Itfaḍḍali l-kitāb, w-ʿāyiz šāy.» Sem problema! Aqui está o livro, e quero chá.', 'Sem problema! Aqui está o livro, e quero chá.', 'Sem problema! Aqui está o livro, e quero chá.'),
        ok: true,
        producoes: [
          'مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.',
          'مفيش مشكلة! اتفضلي الكتاب وعايزة شاي',
          'مفيش مشكلة، شاي لو سمحتي',
          'مفيش مشكلة، شاي لو سمحت',
          'مفيش مشكلة شاي',
          'مفيش مشكلة، عايز شاي',
          'مفيش مشكلة، عايزة شاي',
          'مفيش مشكلة، مية لو سمحتي',
          'مفيش مشكلة عايز مية',
          'مفيش مشكلة',
          'اتفضلي الكتاب، عايز شاي',
          'شاي لو سمحتي',
          'شاي لو سمحت',
          'عايز شاي',
          'عايزة شاي',
          'عايز مية',
          'عايزة مية',
          'عايز مية لو سمحتي',
          'عايزة مية لو سمحتي',
          'مية لو سمحتي',
          'مية لو سمحت',
          'mafish moshkela', 'mafish moshkela shay law samahti', 'ayez shay', 'ayza shay',
          'ayez mayya', 'mayya law samahti',
        ],
        set: ['amira:oda'], rewardOnce: 'amira:oda', reward: { xp: 10, friend: 'Amira', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('amira', {
            A1: ['شكرا يا حبيبي! اتفضل.', '«Šukran ya ḥabībi! Itfaḍḍal.» Obrigada, meu querido! Fique à vontade.'],
            A2: ['شكرا يا حبيبي! أنا مبسوطة أوي، اتفضل يا حبيبي.', 'Obrigada, meu querido! Estou muito feliz, fique à vontade.'],
            B1: ['شكرا يا حبيبي! أنا مبسوطة أوي بزيارتك، اتفضل واستريح شوية.', 'Obrigada, meu querido! Estou muito feliz com a sua visita, fique à vontade e descanse um pouco.'],
          }),
          diz('amira', {
            A1: ['نورت الأوضة! تعالى تاني، مع السلامة!', '«Nawwart il-ʾōḍa! Taʿāla tāni, maʿa s-salāma!» Que bom que você veio! Venha de novo, vá em paz!'],
            A2: ['نورت الأوضة يا حبيبي! تعالى تاني أي وقت، مع السلامة!', 'Que bom que você veio, meu querido! Venha de novo qualquer hora, vá em paz!'],
            B1: ['نورت الأوضة وساحة الخان يا حبيبي! تعالى تاني أي وقت، باب الأوضة مفتوح، مع السلامة!', 'Que bom que você veio ao Largo do Khan, meu querido! Venha de novo qualquer hora, a porta da sala está aberta, vá em paz!'],
          }),
        ],
      },
      { // curiosidade: como é o movimento no Largo do Khan ao longo do dia
        de: 'ساحة الخان هادية؟', pt: por('«Sāḥit il-xān hadya?» O Largo do Khan é tranquilo?', 'O Largo do Khan é tranquilo?', 'O Largo do Khan é tranquilo?'), ok: true, info: true,
        producoes: ['ساحة الخان هادية', 'ساحة الخان هادية؟', 'الساحة هادية', 'المكان هادي', 'الخان هادي', 'sahet el khan hadya', 'el khan hadi'],
        reply: [diz('amira', {
          A1: ['الصبح هادية وجميلة. بالليل بتبقى زحمة شوية.', '«Iṣ-ṣubḥ hadya w-gamīla. Bil-lēl bitibʾa zaḥma šuwayya.» De manhã é tranquila e bonita. À noite fica um pouco movimentada.'],
          A2: ['الصبح ساحة الخان هادية وجميلة أوي. بالليل بتبقى زحمة شوية بالناس.', 'De manhã o Largo do Khan é tranquilo e muito bonito. À noite fica um pouco movimentado com gente.'],
          B1: ['الصبح ساحة الخان هادية وجميلة أوي، بنقعد فيها. بالليل بتبقى زحمة شوية بالناس والفوانيس.', 'De manhã o Largo do Khan é tranquilo e muito bonito, a gente senta lá. À noite fica um pouco movimentado com gente e lanternas.'],
        })],
      },
    ],
  }

  return { amira_oda, amira_oda_diyafa }
}

export const ODA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
