// Cairo (07/12, missão #262): 4ª cidade, árabe egípcio falado (arz), greybox mínima.
// Cenas do Kallimni ʿArabi Bishweesh, Módulo 1 (arz.licao.kallimni-bishweesh-01-01 e -01-02):
// cumprimentar e pedir desculpas, ouvir ع/ح, ج = g e ق = hamza do Cairo; dizer de onde é, nisba (-i / -iyya), pronomes.
// A placa do portão treina a Unidade 2 do Alif Baa (ar.esc.alif-baa-u02: ا ب ت ث و ي) no currículo padrão (ar).
// A1 traz a romanização entre «» na glosa; A2/B1 não (é ajuda que some, como o romaji de Kyoto).
// O ʿAmm Sayyid é o mesmo da conversa livre (src/content/conversa/cairo.ts, id 'sayyid').
import type { CityContent, Dialog, Level } from '../core/types.ts'

type T = Record<Level, string>
/** Mesmo nó nos três níveis: só o texto muda. */
const por = (a1: string, a2: string, b1: string): T => ({ A1: a1, A2: a2, B1: b1 })

function dialogo(n: Level): Dialog {
  const r = (t: T) => t[n]
  const pt = (rom: string, sentido: string) => (n === 'A1' ? `«${rom}» ${sentido}` : sentido)
  return {
    // Módulo 1 · tópico 1: cumprimentar e responder; ع e ح desde o primeiro "salām".
    sayyid_oi: {
      curriculo: ['arz.can.cumprimentar', 'arz.pron.sons-faringais'],
      lines: [
        { who: 'sayyid', de: r(por('السلام عليكم! أهلا يا باشا!', 'السلام عليكم! أهلا وسهلا يا باشا!', 'السلام عليكم يا باشا! أهلا وسهلا في الحتة!')), pt: pt('Issalāmu ʿalēku! Ahlan ya bāša!', 'A paz esteja com vocês! Olá, chefe!') },
        { who: 'sayyid', de: r(por('إزيك؟', 'إزيك؟ عامل إيه؟', 'إزيك يا باشا؟ عامل إيه النهارده؟')), pt: pt('Izzayyak?', 'Tudo bem com você?') },
      ],
      choices: [
        { de: 'صباح النور!', pt: 'Bom dia! (resposta)', ok: false, reply: [{ who: 'sayyid', de: r(por('صباح النور؟ لأ. السلام عليكم… وعليكم السلام!', 'صباح النور ده لـ صباح الخير. السلام عليكم… وعليكم السلام!', 'صباح النور بنقولها لـ صباح الخير. هنا: السلام عليكم… وعليكم السلام!')), pt: pt('Ṣabāḥ in-nūr? Laʾ. Issalāmu ʿalēku… wiʿalēku-ssalām!', 'Ṣabāḥ in-nūr responde a ṣabāḥ il-xēr. A “paz sobre vocês” se responde com “e sobre vocês a paz”!') }] },
        { de: 'وعليكم السلام! الحمد لله.', pt: 'E sobre vocês a paz! Tudo bem, graças a Deus.', ok: true, producoes: ['وعليكم السلام', 'الحمد لله، كويس.', 'وعليكم السلام يا عم سيد'], set: ['sayyid:oi'], next: 'sayyid_shai' },
      ],
    },
    // ق vira hamza no Cairo: قهوة = ʾahwa. Erro reformula com a forma certa na boca do Sayyid.
    sayyid_shai: {
      curriculo: ['arz.pron.g-e-hamza-do-cairo'],
      lines: [
        { who: 'sayyid', de: r(por('شاي ولا قهوة؟', 'تشرب شاي ولا قهوة؟', 'تشرب إيه؟ شاي ولا قهوة؟ القهوة عندي حلوة.')), pt: pt('Šāy walla ʾahwa? (ق soa como uma paradinha: ʾahwa)', 'Chá ou café?') },
      ],
      choices: [
        { de: 'Kaffee, bitte.', pt: 'Café, por favor. (em alemão)', ok: false, reply: [{ who: 'sayyid', de: r(por('قهوة؟ قول: قهوة، لو سمحت.', 'آه، قهوة! قول: قهوة، لو سمحت.', 'آه، عايز قهوة! هنا بنقول: قهوة، لو سمحت.')), pt: pt('ʾAhwa? ʾŪl: ʾahwa, law samaḥt.', 'Ah, café! Diga: ʾahwa, por favor.') }] },
        { de: 'شاي، لو سمحت.', pt: 'Chá, por favor.', ok: true, producoes: ['شاي لو سمحت', 'قهوة لو سمحت', 'شاي'], next: 'sayyid_pago' },
        { de: 'قهوة، لو سمحت.', pt: 'Café, por favor.', ok: true, producoes: ['قهوة لو سمحت', 'قهوة'], next: 'sayyid_pago' },
      ],
    },
    sayyid_pago: {
      curriculo: ['arz.pron.sons-faringais'],
      lines: [{ who: 'sayyid', de: r(por('اتفضل يا حبيبي!', 'اتفضل يا حبيبي! بالهنا.', 'اتفضل يا حبيبي، بالهنا والشفا.')), pt: pt('Itfaḍḍal ya ḥabībi!', 'Aqui está, meu querido! Bom proveito.') }],
      choices: [{ de: 'شكرا يا عم سيد!', pt: 'Obrigado, tio Sayyid!', ok: true, producoes: ['شكرا', 'شكرا يا عم سيد', 'متشكر'], cost: 150, reward: { item: 'shai', xp: 10, friend: 'ʿAmm Sayyid' }, effect: 'fim' }],
    },
    // Módulo 1 · tópico 2: dizer o nome e a nacionalidade; nisba -i/-iyya; pronomes أنا، إنت، هو، هي.
    hasan_oi: {
      curriculo: ['arz.can.apresentar-se', 'arz.gram.pronomes', 'arz.gram.nisba'],
      lines: [
        { who: 'hasan', de: r(por('أهلا! أنا حسن. أنا مصري.', 'أهلا! أنا حسن، أنا مصري من القاهرة.', 'أهلا وسهلا! أنا حسن، مصري، من هنا من القاهرة.')), pt: pt('Ahlan! Ana Ḥasan. Ana maṣri.', 'Olá! Eu sou o Hasan. Sou egípcio (do Cairo).') },
        { who: 'hasan', de: r(por('وإنت؟ إنت منين؟', 'وإنت منين؟', 'وإنت بقى، منين؟')), pt: pt('W inta? Inta minēn?', 'E você? De onde você é?') },
      ],
      choices: [
        { de: 'أنا مصري.', pt: 'Eu sou egípcio.', ok: false, reply: [{ who: 'hasan', de: r(por('مصري؟ لأ! إنت من البرازيل. قول: أنا برازيلي.', 'مصري؟ لأ، أنا المصري! قول: أنا برازيلي.', 'مصري؟ ههه، المصري هو أنا. إنت تقول: أنا برازيلي.')), pt: pt('Maṣri? Laʾ! Inta min il-barazīl. ʾŪl: ana barazīli.', 'Egípcio? Não, o egípcio sou eu! Diga: ana barazīli (sou brasileiro).') }] },
        { de: 'أنا من البرازيل. أنا برازيلي.', pt: 'Eu sou do Brasil. Sou brasileiro.', ok: true, producoes: ['أنا برازيلي', 'أنا من البرازيل', 'أنا برازيلي من البرازيل'], set: ['hasan:oi'], next: 'hasan_mona' },
        { de: 'أنا من البرازيل. أنا برازيلية.', pt: 'Eu sou do Brasil. Sou brasileira.', ok: true, producoes: ['أنا برازيلية', 'أنا من البرازيل'], set: ['hasan:oi'], next: 'hasan_mona' },
      ],
    },
    hasan_mona: {
      curriculo: ['arz.gram.pronomes', 'arz.gram.nisba', 'arz.pron.g-e-hamza-do-cairo'],
      lines: [
        { who: 'hasan', de: r(por('البرازيل؟ جميل!', 'من البرازيل؟ جميل أوي!', 'من البرازيل؟ جميل أوي، بلد الكورة!')), pt: pt('Il-barazīl? Gamīl! (ج soa g no Cairo)', 'Do Brasil? Que legal!') },
        { who: 'hasan', de: r(por('هو أبويا، عم سيد.', 'هو أبويا، عم سيد، بتاع الكشري.', 'اللي هناك ده أبويا، عم سيد، بتاع الكشري.')), pt: pt('Huwwa abūya, ʿAmm Sayyid.', 'Ele é o meu pai, o ʿAmm Sayyid (o do kušari).') },
        { who: 'hasan', de: r(por('وهي منى. هي مصرية.', 'وهي منى، جارتنا. هي مصرية من هنا.', 'وهي منى، جارتنا بتاعة العيش. مصرية من الحتة.')), pt: pt('W hiyya Mona. Hiyya maṣriyya.', 'E ela é a Mona, nossa vizinha. É egípcia (daqui).') },
      ],
      choices: [
        { de: 'هي برازيلية؟', pt: 'Ela é brasileira?', ok: false, reply: [{ who: 'hasan', de: r(por('لأ، هي مصرية. وإنت برازيلي.', 'لأ، هي مصرية. إنت اللي برازيلي!', 'لأ يا عم، هي مصرية. البرازيلي هنا إنت!')), pt: pt('Laʾ, hiyya maṣriyya. W inta barazīli.', 'Não, ela é egípcia. Brasileiro aqui é você!') }] },
        { de: 'أهلا يا حسن! تشرفنا.', pt: 'Olá, Hasan! Muito prazer.', ok: true, producoes: ['تشرفنا', 'أهلا يا حسن', 'تشرفنا يا حسن'], set: ['hasan:mona'], reward: { xp: 10, friend: 'Ḥasan' }, effect: 'fechar' },
      ],
    },
    // Módulo 1 · tópico 1 de novo, na boca de outra moradora: صباح الخير e pedir desculpas (آسف / آسفة).
    mona_oi: {
      curriculo: ['arz.can.cumprimentar', 'arz.pron.sons-faringais'],
      lines: [
        { who: 'mona', de: r(por('صباح الخير!', 'صباح الخير يا حبيبي!', 'صباح الخير! على مهلك يا حبيبي.')), pt: pt('Ṣabāḥ il-xēr!', 'Bom dia!') },
        { who: 'mona', de: r(por('حاسب! العيش!', 'حاسب! العيش هيقع!', 'حاسب، حاسب! العيش هيقع على الأرض!')), pt: pt('Ḥāsib! Il-ʿēš!', 'Cuidado! O pão (vai cair)!') },
      ],
      choices: [
        { de: 'شكرا!', pt: 'Obrigado!', ok: false, reply: [{ who: 'mona', de: r(por('شكرا؟ لأ… قول: آسف!', 'شكرا؟ لأ يا حبيبي، قول: آسف!', 'شكرا على إيه؟ هنا بنقول: آسف!')), pt: pt('Šukran? Laʾ… ʾŪl: āsif!', 'Obrigado? Não… diga: desculpa!') }] },
        { de: 'آسف! صباح النور.', pt: 'Desculpa! Bom dia (resposta).', ok: true, producoes: ['آسف', 'آسفة', 'صباح النور', 'آسف، صباح النور'], set: ['mona:oi'], next: 'mona_aish' },
        { de: 'آسفة! صباح النور.', pt: 'Desculpa (dita por mulher)! Bom dia (resposta).', ok: true, producoes: ['آسفة', 'صباح النور'], set: ['mona:oi'], next: 'mona_aish' },
      ],
    },
    // Reencontro: o منين do Hasan volta na boca da Mona; o jogador já sabe responder.
    mona_aish: {
      curriculo: ['arz.can.apresentar-se', 'arz.gram.nisba'],
      lines: [
        { who: 'mona', de: r(por('مش مشكلة. إنت منين؟', 'مش مشكلة يا حبيبي. إنت منين؟', 'ولا يهمك. إنت مش مصري… منين؟')), pt: pt('Miš muškila. Inta minēn?', 'Sem problema. De onde você é?') },
      ],
      choices: [
        { de: 'أنا من البرازيل.', pt: 'Sou do Brasil.', ok: true, producoes: ['أنا من البرازيل', 'أنا برازيلي', 'أنا برازيلية'],
          reply: [{ who: 'mona', de: r(por('برازيلي! أهلا بيك. خد عيش!', 'برازيلي؟ أهلا بيك في مصر! خد عيش سخن.', 'من البرازيل؟ أهلا بيك في مصر! خد عيش سخن من الفرن.')), pt: pt('Barazīli! Ahlan bīk. Xud ʿēš!', 'Brasileiro? Bem-vindo ao Egito! Pegue um pão (quentinho).') }],
          set: ['mona:aish'], reward: { xp: 5, friend: 'Mona' }, effect: 'fechar' },
      ],
    },
    // Placa do portão: Alif Baa, Unidade 2 (ا ب ت ث و ي). Ler alto; o erro mostra o ponto que muda a letra.
    placa_alifbaa: {
      curriculo: ['ar.esc.alif-baa-u02'],
      lines: [
        { who: 'placa', de: 'باب', pt: pt('bāb', 'portão (ب b + ا ā + ب b)') },
        { who: 'placa', de: 'قهوة بيت التوت', pt: pt('ʾahwit bēt it-tūt', 'café “Casa da Amora”: قهوة é também o café-lugar (ي ē, ت t, و ū)') },
        { who: 'placa', de: 'ثوب', pt: pt('tōb', 'roupa, tecido (ث: no Cairo, muitas vezes soa t)') },
      ],
      choices: [
        { de: 'بات', pt: 'Ler alto: «bāt»', ok: false, reply: [{ who: 'placa', de: 'باب: ب … ا … ب', pt: pt('bāb: b … ā … b', 'um ponto embaixo é ب (b); dois em cima, ت (t); três em cima, ث') }] },
        { de: 'باب', pt: 'Ler alto: «bāb», portão', ok: true, producoes: ['باب', 'بيت', 'توت'], set: ['placa:alifbaa'], reward: { xp: 5, stat: { cultura: 1 } }, effect: 'fechar' },
      ],
    },
  }
}

const bark = { wie_bitte: { who: 'sayyid' as const, de: 'إيه؟ تاني، لو سمحت.', pt: 'Hã? De novo, por favor.' } }

export const cairo: CityContent = {
  id: 'cairo',
  name: 'Cairo · rua de Sayyida Zeinab',
  lang: 'arz',
  intro: 'Cairo! Agora a língua é o árabe egípcio, escrito da direita para a esquerda. O ʿAmm Sayyid tem a barraca de kušari perto da estação; o filho dele, Ḥasan, está na rua, e a Mona vende pão do outro lado. Leia também a placa no portão.',
  npcs: [
    { id: 'hasan', curriculo: ['arz.can.dar-numeros', 'arz.can.falar-do-trabalho', 'arz.can.falar-de-gostos'], who: 'hasan', at: { x: -1, z: 4 }, node: 'hasan_oi', done: 'hasan:mona', color: '#3f5a6a', modelo: 'fig_estudante' },
    { id: 'mona', curriculo: ['arz.can.fazer-compras-no-mercado', 'arz.can.perguntar-preco', 'arz.can.perguntar-onde-fica'], who: 'mona', at: { x: 16, z: 6 }, node: 'mona_oi', done: 'mona:aish', color: '#6a3d4a', apron: '#efe6d6', work: true, modelo: 'fig_senhora' },
    { id: 'sayyid', curriculo: ['arz.can.pedir-comida', 'arz.can.perguntar-preco', 'arz.can.oferecer-e-aceitar'], who: 'sayyid', at: { x: -16, z: 6 }, node: 'sayyid_oi', done: 'sayyid', color: '#5a4a3a', apron: '#efe6d6', modelo: 'fig_trabalhador' },
  ],
  spots: [{ id: 'placa-alifbaa', at: { x: -10.5, z: 0 }, label: 'باب · placa do portão', kind: 'placa', speaker: 'placa',
    entries: [{ node: 'placa_alifbaa', if: '!placa:alifbaa' }], doneFlag: 'placa:alifbaa' }],
  speakers: { sayyid: 'ʿAmm Sayyid', hasan: 'Ḥasan', mona: 'Mona', placa: 'placa' },
  memoria: ['sayyid:', 'hasan:', 'mona:', 'placa:'],
  dialog: Object.fromEntries((['A1', 'A2', 'B1'] as Level[]).map(n => [n, dialogo(n)])) as Record<Level, Dialog>,
  barks: { A1: bark, A2: bark, B1: bark },
  tuning: {
    A1: { boatSpeed: 1.3, headStart: 3, boatVisible: Infinity, marker: true, lenaWait: 3, gloss: 'sempre' },
    A2: { boatSpeed: 1.7, headStart: 6, boatVisible: Infinity, marker: false, lenaWait: 2.6, gloss: 'toque' },
    B1: { boatSpeed: 2.3, headStart: 16, boatVisible: 7, marker: false, lenaWait: 2, gloss: 'ajuda' },
  },
  // Sem \b: em árabe o artigo e as partículas (ال، و، بـ) colam na palavra.
  lexicon: [
    { de: 'السلام عليكم', pt: 'a paz esteja com vocês (issalāmu ʿalēku), cumprimento', re: 'السلام' },
    { de: 'أهلا', pt: 'olá, bem-vindo (ahlan)', re: 'أهلا' },
    { de: 'إزيك', pt: 'tudo bem com você? (izzayyak)', re: 'إزيك' },
    { de: 'صباح الخير', pt: 'bom dia (ṣabāḥ il-xēr); resposta: صباح النور', re: 'صباح' },
    { de: 'آسف', pt: 'desculpa (āsif; mulher: āsfa)', re: 'آسف' },
    { de: 'شاي', pt: 'chá (šāy)', re: 'شاي' },
    { de: 'قهوة', pt: 'café (ʾahwa: no Cairo ق vira hamza)', re: 'قهوة' },
    { de: 'لو سمحت', pt: 'por favor (law samaḥt)', re: 'لو سمحت' },
    { de: 'شكرا', pt: 'obrigado (šukran)', re: 'شكرا' },
    { de: 'منين', pt: 'de onde (minēn)', re: 'منين' },
    { de: 'برازيلي', pt: 'brasileiro (barazīli; mulher: barazīliyya)', re: 'برازيلي' },
    { de: 'مصري', pt: 'egípcio (maṣri; mulher: maṣriyya)', re: 'مصري' },
    { de: 'جميل', pt: 'bonito, que legal (gamīl: no Cairo ج soa g)', re: 'جميل' },
    { de: 'عيش', pt: 'pão (ʿēš; literalmente "vida")', re: 'عيش' },
    { de: 'حبيبي', pt: 'meu querido (ḥabībi), carinho de rua', re: 'حبيبي' },
    { de: 'باب', pt: 'portão, porta (bāb)', re: 'باب' },
  ],
  helpers: { repeat: 'تاني، لو سمحت.', slow: 'شوية شوية، لو سمحت.', bye: 'مع السلامة!', byePt: 'Tchau! (vai em paz)' },
}
