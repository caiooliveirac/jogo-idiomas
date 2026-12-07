// Missão "A farmácia do Dr. Tarek" (#544, parte t1 da #541). Gancho: o Dr. Tarek (طارق), farmacêutico veterano,
// atende na calçada leste da Shari' al-Muizz, entre a banca da Nadia e o Sabil-Kuttab de Katkhuda. O herói pergunta
// por um serviço (farmácia × banco) e pela profissão dele. Fato real: no Cairo Banco (البنك) é o banco de dinheiro;
// o banco de sentar da Salma é دكة. Norte: Kallimni Bishweesh, Módulo 6 · tópico 2 (perguntar por serviços:
// فيه صيدلية هنا / البنك, فيه / مفيش) e Módulo 8 · tópico 1 (falar do trabalho: بتشتغل إيه / أنا دكتور).
// Só dados (T-06). Flags `tarek:*` ficam na memória da cidade. O Dr. Tarek lembra `hasan:minen` (o Ḥasan contou
// que o herói é brasileiro; os dois se encontram às dez, quando o Ḥasan leva chá da ahwa à farmácia).
// A1: romanização cairotina entre «» no começo da glosa (ج = g, ق = ʾ, ع = ʿ, ح = ḥ, ش = š, خ = x); A2/B1 sem.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // Perguntar por serviços: o erro plausível é pedir fruta (a banca da Nadia é logo ao sul); o Dr. Tarek reformula
  // com a forma certa (فيه صيدلية هنا؟). A curiosidade pergunta pelo banco (البنك), que não é aqui.
  const tarek_saydaliyya: DialogNode = {
    curriculo: ['arz.can.perguntar-por-servicos', 'arz.gram.fih'],
    lines: [
      diz('tarek', {
        A1: ['أهلا يا حبيبي! أنا طارق.', '«Ahlan ya ḥabībi! Ana Ṭāriʾ.» Olá, meu querido! Eu sou o Tarek.'],
        A2: ['أهلا يا حبيبي! أنا طارق، صيدلي.', 'Olá, meu querido! Eu sou o Tarek, farmacêutico.'],
        B1: ['أهلا يا حبيبي! أنا طارق، صيدلي من زمان.', 'Olá, meu querido! Eu sou o Tarek, farmacêutico há muito tempo.'],
      }),
      // consequência: o Ḥasan (hasan_minen) contou que o herói é brasileiro; o Dr. Tarek encontra o Ḥasan às dez.
      diz('tarek', {
        A1: ['حسن قال إنك برازيلي. جميل!', '«Ḥasan ʾāl innak barazīli. Gamīl!» O Ḥasan disse que você é brasileiro. Que legal!'],
        A2: ['حسن قال إنك برازيلي. أهلا يا برازيلي!', 'O Ḥasan disse que você é brasileiro. Bem-vindo, brasileiro!'],
        B1: ['حسن قال إنك برازيلي من بلد الكورة. أهلا!', 'O Ḥasan disse que você é brasileiro, do país do futebol. Bem-vindo!'],
      }, 'hasan:minen'),
      diz('tarek', {
        A1: ['عايز إيه؟', '«ʿĀyiz ʾē?» O que você quer?'],
        A2: ['عايز إيه؟ اسألني!', 'O que você quer? Pergunte!'],
        B1: ['عايز إيه؟ اسألني عن أي حاجة!', 'O que você quer? Pergunte sobre qualquer coisa!'],
      }),
      diz('tarek', {
        A1: ['مفيش بنك هنا. فيه دوا.', '«Mafīš bank hina. Fī dawa.» Não tem banco aqui. Tem remédio.'],
        A2: ['مفيش بنك هنا يا حبيبي. فيه دوا.', 'Não tem banco aqui, meu querido. Tem remédio.'],
        B1: ['مفيش بنك هنا يا حبيبي. فيه دوا ومية.', 'Não tem banco aqui, meu querido. Tem remédio e água.'],
      }),
    ],
    choices: [
      { // errada: perguntar por fruta na farmácia (a banca da Nadia é logo ao sul); reformula com a forma certa.
        // #552: com فيه … هنا؟ (antes عايز كيلو موز), para que "فيه موز هنا؟" digitado caia aqui e não na certa.
        de: 'فيه موز هنا؟', pt: por('«Fī mōz hina?» Tem banana aqui?', 'Tem banana aqui?', 'Tem banana aqui?'), ok: false,
        reply: [
          diz('tarek', {
            A1: ['لأ يا حبيبي! الموز عند نادية.', '«Laʾ ya ḥabībi! Il-mōz ʿand Nādia.» Não, meu querido! As bananas são com a Nadia.'],
            A2: ['لأ يا حبيبي! الموز عند نادية، مش هنا.', 'Não, meu querido! As bananas são com a Nadia, não aqui.'],
            B1: ['لأ يا حبيبي! الموز عند نادية قدام قلاوون.', 'Não, meu querido! As bananas são com a Nadia, em frente ao Qalawun.'],
          }),
          diz('tarek', {
            A1: ['قول: فيه صيدلية هنا؟', '«ʾŪl: fī ṣaydaliyya hina?» Diga: tem uma farmácia aqui?'],
            A2: ['قول: فيه صيدلية هنا؟', 'Diga: tem uma farmácia aqui?'],
            B1: ['قول: فيه صيدلية هنا؟', 'Diga: tem uma farmácia aqui?'],
          }),
        ],
      },
      { // certa: pergunta pelo serviço (فيه صيدلية هنا؟); a variante com لو سمحت / يا دكتور dá produção própria
        de: 'فيه صيدلية هنا؟', pt: por('«Fī ṣaydaliyya hina?» Tem uma farmácia aqui?', 'Tem uma farmácia aqui?', 'Tem uma farmácia aqui?'),
        ok: true, producoes: ['فيه صيدلية هنا', 'فيه صيدلية هنا؟', 'لو سمحت، فيه صيدلية هنا', 'فيه صيدلية هنا يا دكتور', 'فيه دوا هنا', 'فيه دوا هنا؟'], next: 'tarek_saydaliyya_shughl',
        reply: [diz('tarek', {
          A1: ['آه! دي صيدلية. تعالى، خش!', '«ʾĀh! Di ṣaydaliyya. Taʿāla, xušš!» Sim! Isto é uma farmácia. Venha, entre!'],
          A2: ['آه! دي صيدلية. تعالى، خش يا حبيبي!', 'Sim! Isto é uma farmácia. Venha, entre, meu querido!'],
          B1: ['آه! دي صيدلية. تعالى، خش يا حبيبي، الصيدلية مفتوحة.', 'Sim! Isto é uma farmácia. Venha, entre, meu querido, a farmácia está aberta.'],
        })],
      },
      { // curiosidade: o banco (البنك) — o Dr. Tarek distingue o banco de dinheiro da دكة (banco de sentar) da Salma
        // #552: "فيه بنك هنا؟" digitado empatava com a certa e o Dr. Tarek respondia "sim, é uma farmácia".
        de: 'البنك هنا؟', pt: por('«Il-bank hina?» O banco é aqui?', 'O banco é aqui?', 'O banco é aqui?'), ok: true, info: true,
        producoes: ['فيه بنك هنا', 'فيه بنك هنا؟', 'في بنك هنا', 'البنك فين', 'فين البنك'],
        reply: [diz('tarek', {
          A1: ['لأ، البنك مش هنا. البنك بعيد.', '«Laʾ, il-bank miš hina. Il-bank baʿīd.» Não, o banco não é aqui. O banco é longe.'],
          A2: ['لأ، البنك مش هنا. البنك بعيد يا حبيبي.', 'Não, o banco não é aqui. O banco é longe, meu querido.'],
          B1: ['لأ، البنك مش هنا. البنك بعيد؛ الدكة بتاعة سلمى مش بنك.', 'Não, o banco não é aqui. O banco é longe; o banco de madeira da Salma não é um banco.'],
        })],
      },
    ],
  }

  // Falar do trabalho: o erro plausível é responder com a origem (أنا من البرازيل) em vez de perguntar a profissão;
  // o Dr. Tarek reformula com a forma certa (بتشتغل إيه؟). A curiosidade pergunta pelo remédio (الدوا).
  const tarek_saydaliyya_shughl: DialogNode = {
    curriculo: ['arz.can.falar-do-trabalho'],
    lines: [
      diz('tarek', {
        A1: ['الصيدلية دي بتاعتي. أنا شغال هنا.', '«Iṣ-ṣaydaliyya di bitāʿti. Ana šaġġāl hina.» Esta farmácia é minha. Eu trabalho aqui.'],
        A2: ['الصيدلية دي بتاعتي. أنا شغال هنا من زمان.', 'Esta farmácia é minha. Eu trabalho aqui há muito tempo.'],
        B1: ['الصيدلية دي بتاعتي. أنا شغال هنا من زمان. الناس كلها بتعرفني.', 'Esta farmácia é minha. Eu trabalho aqui há muito tempo. Todo mundo me conhece.'],
      }),
      diz('tarek', {
        A1: ['عايز تعرف عن شغلي؟ اسألني!', '«ʿĀyiz tiʿraf ʿan šuġli? Isʾalni!» Quer saber sobre o meu trabalho? Pergunte!'],
        A2: ['عايز تعرف عن شغلي؟ اسألني يا حبيبي!', 'Quer saber sobre o meu trabalho? Pergunte, meu querido!'],
        B1: ['عايز تعرف عن شغلي؟ اسألني يا حبيبي، أنا بحب أحكي!', 'Quer saber sobre o meu trabalho? Pergunte, meu querido, eu gosto de contar!'],
      }),
    ],
    choices: [
      { // errada: responder com a origem em vez de perguntar a profissão; reformula com a forma certa (بتشتغل إيه؟)
        de: 'أنا من البرازيل.', pt: por('«Ana min il-barazīl.» Eu sou do Brasil.', 'Eu sou do Brasil.', 'Eu sou do Brasil.'), ok: false,
        reply: [
          diz('tarek', {
            A1: ['ده بلدك، مش شغلك يا حبيبي!', '«Da baladak, miš šuġlak ya ḥabībi!» Isso é o seu país, não o seu trabalho, meu querido!'],
            A2: ['ده بلدك، مش شغلك! اسألني عن شغلي.', 'Isso é o seu país, não o seu trabalho! Pergunte sobre o meu trabalho.'],
            B1: ['ده بلدك، مش شغلك يا حبيبي! اسألني عن شغلي أنا في الصيدلية.', 'Isso é o seu país, não o seu trabalho, meu querido! Pergunte sobre o meu trabalho aqui na farmácia.'],
          }),
          diz('tarek', {
            A1: ['اسأل: بتشتغل إيه؟', '«Isʾal: bitištaġal ʾē?» Pergunte: você trabalha com o quê?'],
            A2: ['اسأل: بتشتغل إيه؟', 'Pergunte: você trabalha com o quê?'],
            B1: ['اسأل: بتشتغل إيه؟', 'Pergunte: você trabalha com o quê?'],
          }),
        ],
      },
      { // certa: pergunta a profissão (بتشتغل إيه؟); grava a flag, fecha com xp + amigo + cultura e sem item
        de: 'بتشتغل إيه؟', pt: por('«Bitištaġal ʾē?» Você trabalha com o quê?', 'Você trabalha com o quê?', 'Você trabalha com o quê?'),
        ok: true, producoes: ['بتشتغل إيه', 'بتشتغل إيه؟', 'إنت بتشتغل إيه', 'بتشتغل إيه يا دكتور'],
        set: ['tarek:saydaliyya'], reward: { xp: 10, friend: 'Dr. Tarek', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('tarek', {
            A1: ['أنا دكتور، صيدلي. الدوا عندي.', '«Ana doktōr, ṣaydali. Id-dawa ʿandi.» Eu sou doutor, farmacêutico. O remédio está comigo.'],
            A2: ['أنا دكتور، صيدلي. الدوا والروشتة عندي.', 'Eu sou doutor, farmacêutico. O remédio e a receita estão comigo.'],
            B1: ['أنا دكتور، صيدلي. الدوا والروشتة عندي، والمية كمان.', 'Eu sou doutor, farmacêutico. O remédio e a receita estão comigo, e a água também.'],
          }),
          diz('tarek', {
            A1: ['تعالى تاني يا حبيبي! سلام!', '«Taʿāla tāni ya ḥabībi! Salām!» Venha de novo, meu querido! Tchau!'],
            A2: ['تعالى تاني يا حبيبي! أنا مستنيك.', 'Venha de novo, meu querido! Eu te espero.'],
            B1: ['تعالى تاني يا حبيبي! أنا مستنيك هنا كل يوم.', 'Venha de novo, meu querido! Eu te espero aqui todo dia.'],
          }),
        ],
      },
      { // curiosidade: o remédio (الدوا) — o Dr. Tarek explica e diz para tomar com água (مية)
        de: 'الدوا ده إيه؟', pt: por('«Id-dawa da ʾē?» O que é este remédio?', 'O que é este remédio?', 'O que é este remédio?'), ok: true, info: true,
        reply: [diz('tarek', {
          A1: ['ده دوا للبرد. خده مع مية.', '«Da dawa lil-bard. Xudu maʿa mayya.» Este é um remédio para o resfriado. Tome com água.'],
          A2: ['ده دوا للبرد. خده مع مية بعد الأكل.', 'Este é um remédio para o resfriado. Tome com água depois da comida.'],
          B1: ['ده دوا للبرد. خده مع مية بعد الأكل، ولو تعبان تعالى بكرة.', 'Este é um remédio para o resfriado. Tome com água depois da comida, e se estiver mal venha amanhã.'],
        })],
      },
    ],
  }

  return { tarek_saydaliyya, tarek_saydaliyya_shughl }
}

export const SAYDALIYYA: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
