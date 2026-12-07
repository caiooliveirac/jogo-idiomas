// Missão "O caminho da Sitt Zeinab" (#561, parte t1 da #559). Gancho: a Sitt Zeinab (زينب), senhora que mora
// na Shari' al-Muizz desde menina, fica na calçada oeste em frente ao Sabil-Kuttab de Katkhuda e conhece cada
// canto da rua. O herói pergunta onde fica uma coisa (فين + جنب/قدام/ورا) e como chegar à estação (أروح … إزاي،
// امشي على طول، يمين/شمال). Fato real: o sabil de Katkhuda fica a leste, o arco pontudo logo adiante e a estação
// Masr no fim sul da rua; a farmácia do Dr. Tarek fica ao sul (atrás) do sabil, na calçada leste.
// Norte: Kallimni Bishweesh, Módulo 5 · tópico 1 (perguntar onde fica: فين، جنب، قدام، ورا) e Módulo 6 · tópico 1
// (perguntar o caminho: أروح … إزاي، على طول، يمين، شمال + imperativo امشي/لف). Só dados (T-06).
// Flags `zeinab:*` ficam na memória da cidade. A Zeinab lembra `tarek:saydaliyya` (o herói visitou a farmácia do
// Dr. Tarek, que tem remédio para o resfriado) e `hoda:kushari` (o herói comeu o kushari da Hoda); a Hoda lembra
// `zeinab:sabil` (a Zeinab mostrou o caminho). A1: romanização cairotina entre «» (ج = g، ق = ʾ، ع = ʿ، ح = ḥ،
// ش = š، خ = x، ص = ṣ، ط = ṭ); A2/B1 sem romanização.
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  // Perguntar onde fica: o erro plausível é pedir o preço (بكام) de uma fonte pública de graça; a Zeinab reformula
  // com a forma certa (السبيل فين؟). A curiosidade pergunta pela farmácia do Dr. Tarek (ورا السبيل).
  const zeinab_sabil: DialogNode = {
    curriculo: ['arz.can.perguntar-onde-fica', 'arz.gram.fen', 'arz.gram.preposicoes-de-lugar'],
    lines: [
      diz('zeinab', {
        A1: ['أهلا يا حبيبي! أنا زينب.', '«Ahlan ya ḥabībi! Ana Zēnab.» Olá, meu querido! Eu sou a Zeinab.'],
        A2: ['أهلا يا حبيبي! أنا زينب، ست الشارع.', 'Olá, meu querido! Eu sou a Zeinab, a senhora da rua.'],
        B1: ['أهلا يا حبيبي! أنا زينب، ساكنة هنا من زمان.', 'Olá, meu querido! Eu sou a Zeinab, moro aqui há muito tempo.'],
      }),
      diz('zeinab', {
        A1: ['بعرف الشارع كله. عايز تعرف فين حاجة؟', '«Baʿraf iš-šāriʿ kullu. ʿĀyiz tiʿraf fēn ḥāga?» Conheço a rua toda. Quer saber onde fica algo?'],
        A2: ['بعرف الشارع كله، كل حتة فيه. عايز تعرف فين حاجة؟', 'Conheço a rua toda, cada canto dela. Quer saber onde fica algo?'],
        B1: ['أنا ساكنة هنا من زمان وبعرف كل حتة في الشارع. عايز تعرف فين أي حاجة؟', 'Moro aqui há muito tempo e conheço cada canto da rua. Quer saber onde fica qualquer coisa?'],
      }),
      // consequência: o Dr. Tarek (tarek_saydaliyya) atende na farmácia e tem remédio para o resfriado.
      diz('zeinab', {
        A1: ['سمعت إنك زرت الدكتور طارق. عنده دوا للبرد.', '«Simiʿt innak zurt id-doktōr Ṭāriʾ. ʿAndu dawa lil-bard.» Ouvi que você visitou o Dr. Tarek. Ele tem remédio para o resfriado.'],
        A2: ['سمعت إنك زرت الدكتور طارق في الصيدلية. عنده دوا للبرد.', 'Ouvi que você visitou o Dr. Tarek na farmácia. Ele tem remédio para o resfriado.'],
        B1: ['سمعت إنك زرت الدكتور طارق في الصيدلية اللي هناك. عنده دوا للبرد ومية.', 'Ouvi que você visitou o Dr. Tarek na farmácia ali. Ele tem remédio para o resfriado e água.'],
      }, 'tarek:saydaliyya'),
      // consequência mútua: a Hoda (hoda_kushari) serve o kushari que o herói comeu.
      diz('zeinab', {
        A1: ['كلت كشري عند هدى؟ الكشري بتاعها جميل!', '«Kalt kušari ʿand Hoda? Il-kušari bitāʿha gamīl!» Você comeu kushari na Hoda? O kushari dela é ótimo!'],
        A2: ['كلت كشري عند هدى؟ الكشري بتاعها جميل أوي!', 'Você comeu kushari na Hoda? O kushari dela é muito bom!'],
        B1: ['كلت كشري عند هدى؟ الكشري بتاعها جميل أوي، أحسن كشري في الشارع!', 'Você comeu kushari na Hoda? O kushari dela é muito bom, o melhor kushari da rua!'],
      }, 'hoda:kushari'),
    ],
    choices: [
      { // errada: pedir o preço de uma fonte pública (de graça); reformula com a forma certa (السبيل فين؟)
        de: 'بكام السبيل؟', pt: por('«Bikām is-sabīl?» Quanto custa o sabil?', 'Quanto custa o sabil?', 'Quanto custa o sabil?'), ok: false,
        reply: [
          diz('zeinab', {
            A1: ['السبيل ببلاش يا حبيبي! مش بفلوس.', '«Is-sabīl bablāš ya ḥabībi! Miš bi-fulūs.» O sabil é de graça, meu querido! Não se paga.'],
            A2: ['السبيل ببلاش يا حبيبي! مش عايز فلوس.', 'O sabil é de graça, meu querido! Não quer dinheiro.'],
            B1: ['السبيل ببلاش يا حبيبي! المية فيه مش بفلوس.', 'O sabil é de graça, meu querido! A água dele não é por dinheiro.'],
          }),
          diz('zeinab', {
            A1: ['اسأل: السبيل فين؟', '«Isʾal: is-sabīl fēn?» Pergunte: onde fica o sabil?'],
            A2: ['اسأل: السبيل فين؟', 'Pergunte: onde fica o sabil?'],
            B1: ['اسأل: السبيل فين؟', 'Pergunte: onde fica o sabil?'],
          }),
        ],
      },
      { // certa: pergunta onde fica o sabil (السبيل فين؟); a variante com لو سمحت / يا ست زينب dá produção própria
        de: 'السبيل فين؟', pt: por('«Is-sabīl fēn?» Onde fica o sabil?', 'Onde fica o sabil?', 'Onde fica o sabil?'),
        ok: true, producoes: ['السبيل فين', 'السبيل فين؟', 'فين السبيل', 'لو سمحت، السبيل فين', 'السبيل فين يا ست زينب', 'إنتي عارفة السبيل فين'], next: 'zeinab_sabil_tariq',
        reply: [diz('zeinab', {
          A1: ['السبيل قدامك على يمينك، جنب القوس.', '«Is-sabīl ʾuddāmak ʿala yimīnak, gamb il-ʾōs.» O sabil está à sua frente, à sua direita, perto do arco.'],
          A2: ['السبيل قدامك على يمينك، جنب القوس الكبير.', 'O sabil está à sua frente, à sua direita, perto do arco grande.'],
          B1: ['السبيل قدامك على يمينك، جنب القوس الكبير في آخر الشارع.', 'O sabil está à sua frente, à sua direita, perto do arco grande no fim da rua.'],
        })],
      },
      { // curiosidade: a farmácia do Dr. Tarek fica lá atrás (ورا, ao sul), antes do sabil (قبل السبيل), na mesma calçada leste.
        // #572: antes "ورا السبيل" (atrás do prédio do sabil, a leste), o que o mapa desmente; "فيه صيدلية هنا؟" (a forma
        // que o Dr. Tarek ensina) caía em erro e agora é curiosidade
        de: 'الصيدلية فين؟', pt: por('«Iṣ-ṣaydaliyya fēn?» Onde fica a farmácia?', 'Onde fica a farmácia?', 'Onde fica a farmácia?'), ok: true, info: true,
        producoes: ['الصيدلية فين', 'فين الصيدلية', 'لو سمحت، الصيدلية فين', 'فيه صيدلية هنا', 'فيه صيدلية هنا؟'],
        reply: [diz('zeinab', {
          A1: ['الصيدلية ورا، قبل السبيل، بتاعة الدكتور طارق.', '«Iṣ-ṣaydaliyya wara, ʾabl is-sabīl, bitāʿit id-doktōr Ṭāriʾ.» A farmácia fica lá atrás, antes do sabil, é do Dr. Tarek.'],
          A2: ['الصيدلية ورا، قبل السبيل، بتاعة الدكتور طارق. مش بعيدة.', 'A farmácia fica lá atrás, antes do sabil, é do Dr. Tarek. Não é longe.'],
          B1: ['الصيدلية ورا، قبل السبيل، بتاعة الدكتور طارق. مش بعيدة، على نفس الرصيف بتاع السبيل.', 'A farmácia fica lá atrás, antes do sabil, é do Dr. Tarek. Não é longe, na mesma calçada do sabil.'],
        })],
      },
    ],
  }

  // Perguntar o caminho: o erro plausível é perguntar onde (المحطة فين؟) em vez de como (أروح … إزاي؟); a Zeinab
  // reformula com a forma certa. A curiosidade pergunta se a estação é longe.
  const zeinab_sabil_tariq: DialogNode = {
    curriculo: ['arz.can.perguntar-caminho', 'arz.gram.imperativo'],
    lines: [
      diz('zeinab', {
        A1: ['عايز تروح فين؟ اسألني على الطريق.', '«ʿĀyiz tirūḥ fēn? Isʾalni ʿala ṭ-ṭarīʾ.» Quer ir aonde? Pergunte-me sobre o caminho.'],
        A2: ['عايز تروح فين؟ اسألني على الطريق، أنا عارفة.', 'Quer ir aonde? Pergunte-me sobre o caminho, eu sei.'],
        B1: ['عايز تروح فين؟ اسألني على الطريق وأنا أقولك تمشي إزاي.', 'Quer ir aonde? Pergunte-me sobre o caminho e eu te digo como andar.'],
      }),
      diz('zeinab', {
        A1: ['المحطة بعيدة شوية. بس سهلة.', '«Il-maḥaṭṭa baʿīda šuwayya. Bass sahla.» A estação é um pouco longe. Mas é fácil.'],
        A2: ['المحطة بعيدة شوية، بس الطريق سهل.', 'A estação é um pouco longe, mas o caminho é fácil.'],
        B1: ['المحطة بعيدة شوية، بس الطريق سهل وما فيهش لفات.', 'A estação é um pouco longe, mas o caminho é fácil e não tem voltas.'],
      }),
    ],
    choices: [
      { // errada: perguntar onde em vez de como; reformula com a forma certa (أروح المحطة إزاي؟)
        de: 'المحطة فين؟', pt: por('«Il-maḥaṭṭa fēn?» Onde fica a estação?', 'Onde fica a estação?', 'Onde fica a estação?'), ok: false,
        reply: [
          diz('zeinab', {
            A1: ['إنت عايز الطريق، مش المكان يا حبيبي.', '«Inta ʿāyiz iṭ-ṭarīʾ, miš il-makān ya ḥabībi.» Você quer o caminho, não o lugar, meu querido.'],
            A2: ['إنت عايز تعرف الطريق، مش المكان يا حبيبي.', 'Você quer saber o caminho, não o lugar, meu querido.'],
            B1: ['إنت عايز تعرف الطريق تمشي إزاي، مش المكان يا حبيبي.', 'Você quer saber o caminho, como andar, não o lugar, meu querido.'],
          }),
          diz('zeinab', {
            A1: ['اسأل: أروح المحطة إزاي؟', '«Isʾal: arūḥ il-maḥaṭṭa izzāy?» Pergunte: como vou à estação?'],
            A2: ['اسأل: أروح المحطة إزاي؟', 'Pergunte: como vou à estação?'],
            B1: ['اسأل: أروح المحطة إزاي؟', 'Pergunte: como vou à estação?'],
          }),
        ],
      },
      { // certa: pergunta como chegar (أروح المحطة إزاي؟); grava a flag, fecha com xp + amiga + cultura e sem item
        de: 'أروح المحطة إزاي؟', pt: por('«Arūḥ il-maḥaṭṭa izzāy?» Como vou à estação?', 'Como vou à estação?', 'Como vou à estação?'),
        ok: true, producoes: ['أروح المحطة إزاي', 'أروح المحطة إزاي؟', 'إزاي أروح المحطة', 'لو سمحت، أروح المحطة إزاي', 'أروح المحطة إزاي يا ست زينب', 'الطريق للمحطة إزاي'],
        set: ['zeinab:sabil'], reward: { xp: 10, friend: 'Zeinab', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('zeinab', {
            A1: ['امشي على طول، وماتلفش يمين ولا شمال.', '«Imši ʿala ṭūl, w-ma-tliffiš yimīn wala šimāl.» Ande reto, e não vire à direita nem à esquerda.'],
            A2: ['امشي على طول في الشارع، وماتلفش يمين ولا شمال.', 'Ande reto na rua, e não vire à direita nem à esquerda.'],
            B1: ['امشي على طول في شارع المعز، وماتلفش يمين ولا شمال خالص.', 'Ande reto na rua al-Muizz, e não vire à direita nem à esquerda de jeito nenhum.'],
          }),
          diz('zeinab', {
            A1: ['المحطة قدامك، في آخر الشارع.', '«Il-maḥaṭṭa ʾuddāmak, fi āxir iš-šāriʿ.» A estação está à sua frente, no fim da rua.'],
            A2: ['المحطة قدامك، في آخر الشارع على طول.', 'A estação está à sua frente, no fim da rua, reto.'],
            B1: ['المحطة قدامك، في آخر الشارع. هتلاقيها قدامك على طول.', 'A estação está à sua frente, no fim da rua. Você vai encontrá-la bem à sua frente.'],
          }),
          diz('zeinab', {
            A1: ['مع السلامة يا حبيبي!', '«Maʿa s-salāma ya ḥabībi!» Vá em paz, meu querido!'],
            A2: ['مع السلامة يا حبيبي، تعالى تاني!', 'Vá em paz, meu querido, venha de novo!'],
            B1: ['مع السلامة يا حبيبي، تعالى تاني أي وقت!', 'Vá em paz, meu querido, venha de novo qualquer hora!'],
          }),
        ],
      },
      { // curiosidade: a estação é um pouco longe, mas o caminho é reto e fácil
        de: 'المحطة بعيدة؟', pt: por('«Il-maḥaṭṭa baʿīda?» A estação é longe?', 'A estação é longe?', 'A estação é longe?'), ok: true, info: true,
        producoes: ['المحطة بعيدة', 'المحطة بعيدة؟', 'هي المحطة بعيدة', 'المحطة قريبة', 'المحطة قريبة؟'],
        reply: [diz('zeinab', {
          A1: ['شوية بعيدة، بس على طول. سهلة!', '«Šuwayya baʿīda, bass ʿala ṭūl. Sahla!» Um pouco longe, mas reto. Fácil!'],
          A2: ['شوية بعيدة، بس على طول. الطريق سهل!', 'Um pouco longe, mas reto. O caminho é fácil!'],
          B1: ['شوية بعيدة، بس على طول. الطريق سهل وما فيهش مشكلة!', 'Um pouco longe, mas reto. O caminho é fácil e não tem problema!'],
        })],
      },
    ],
  }

  return { zeinab_sabil, zeinab_sabil_tariq }
}

export const SABIL: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
