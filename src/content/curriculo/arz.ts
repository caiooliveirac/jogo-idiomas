// Currículo de árabe egípcio falado (Cairo) e percurso para o árabe padrão (fuṣḥā).
// Falado: Kallimni 'Arabi Bishweesh (AUC Press), 10 módulos × 2 tópicos, feito segundo as diretrizes ACTFL.
// Padrão: Alif Baa 3ª ed. (escrita) → Al-Kitaab fii Ta'allum al-'Arabiyya, Parte 1, 3ª ed. (Georgetown), que
// ensinam egípcio e fuṣḥā juntos: o jogador fala egípcio e reconhece o padrão. Referência oral: ACTFL
// Proficiency Guidelines 2024, Speaking. A ligação tópico ↔ subnível ACTFL é leitura nossa (`interpretacao: true`).
// Fontes conferidas na web em 07/12/2026. Títulos em português e exemplos são nossos.
import type { CurriculoIdioma, RefExame } from '../../core/curriculo.ts'
import { item, montar, type Licao } from './_montar.ts'

const actfl = (nivel: string, nota?: string): RefExame => ({ exame: 'ACTFL', nivel, secao: 'Speaking', interpretacao: true, ...(nota ? { nota } : {}) })

const modulo = (n: number, t: 1 | 2) => `Módulo ${n} · tópico ${t}`
const bishweesh: Licao[] = [
  { secao: modulo(1, 1), can: [['cumprimentar', 'fe', 'Cumprimentar, responder e pedir desculpas', ['السلام عليكم', 'صباح الخير', 'إزيك', 'آسف'], ['issalāmu ʿalēku', 'ṣabāḥ il-xēr', 'izzayyak', 'āsif'], true]] },
  { secao: modulo(1, 2), can: [['apresentar-se', 'fe', 'Dizer o nome e a nacionalidade', ['اسمي…', 'أنا من البرازيل', 'أنا برازيلي'], ['ismi…', 'ana min il-barazīl', 'ana barazīli'], true]],
    gram: [['nisba', 'Nacionalidade com -i / -iyya (برازيلي / برازيلية)', ['ي', 'ية'], ['-i', '-iyya']], ['pronomes', 'Pronomes pessoais (أنا، إنت، إنتي، هو، هي)', ['أنا', 'إنت', 'إنتي', 'هو', 'هي'], ['ana', 'inta', 'inti', 'huwwa', 'hiyya']]] },
  { secao: modulo(2, 1), can: [['nomear-objetos', 'fe', 'Perguntar e dizer o que é um objeto', ['إيه ده', 'ده كتاب'], ['ʾē da', 'da kitāb']]],
    gram: [['da-di', 'Demonstrativos depois do nome (الكتاب ده، الشنطة دي)', ['ده', 'دي'], ['da', 'di']]] },
  { secao: modulo(2, 2), can: [['falar-de-pertences', 'fe', 'Perguntar de quem é algo e falar dos seus objetos', ['بتاع مين', 'بتاعي'], ['bitāʿ mīn', 'bitāʿi', 'bitaa min', 'bitaai']]],
    gram: [['bitaa', 'Posse com بتاع / بتاعة (e sufixos -i, -ak)', ['بتاع', 'بتاعة'], ['bitāʿ', 'bitāʿit']]] },
  { secao: modulo(3, 1), can: [['dar-numeros', 'fe', 'Dar e entender números de telefone, passaporte, quarto', ['رقم', 'واحد اتنين تلاتة'], ['raʾam', 'wāḥid itnēn talāta'], true]] },
  { secao: modulo(3, 2), can: [['marcar-horario', 'fe', 'Perguntar as horas e marcar compromisso', ['الساعة كام', 'الساعة تلاتة ونص'], ['issāʿa kām', 'issāʿa talāta w nuṣṣ', 'issaa kam', 'issaa talata w nuss'], true]],
    gram: [['kam', 'كام: quanto, quantos (preço, hora)', ['كام'], ['kām']]] },
  { secao: modulo(4, 1), can: [['perguntar-preco', 'fe', 'Perguntar o preço e falar de dinheiro', ['بكام', 'غالي', 'جنيه'], ['bikām', 'ġāli', 'ginēh'], true]] },
  { secao: modulo(4, 2), can: [['fazer-compras-no-mercado', 'fe', 'Comprar no supermercado (quantidade, embalagem)', ['عايز…', 'كيلو'], ['ʿāyiz…', 'kīlu'], true]],
    gram: [['aayiz', 'عايز / عايزة + nome ou verbo: querer', ['عايز', 'عايزة'], ['ʿāyiz', 'ʿayza']]] },
  { secao: modulo(5, 1), can: [['perguntar-onde-fica', 'fe', 'Perguntar onde fica uma coisa', ['فين', '… فين'], ['fēn', '… fēn', 'fein', 'feen'], true]],
    gram: [['fen', 'فين: onde (no fim da frase)', ['فين'], ['fēn']], ['preposicoes-de-lugar', 'Preposições de lugar (جنب، قدام، ورا، فوق، تحت)', ['جنب', 'قدام', 'ورا', 'فوق', 'تحت'], ['gamb', 'ʾuddām', 'wara', 'fōʾ', 'taḥt']]] },
  { secao: modulo(5, 2), can: [['localizar-na-casa', 'fe', 'Dizer onde estão as coisas em casa ou no escritório', ['على الترابيزة', 'في الأوضة'], ['ʿala-ttarabēza', 'fi-l-ʾōḍa']]] },
  { secao: modulo(6, 1), can: [['perguntar-caminho', 'fe', 'Perguntar e entender direções', ['أروح … إزاي', 'على طول', 'يمين', 'شمال'], ['arūḥ … izzāy', 'ʿala ṭūl', 'yimīn', 'šimāl', 'aruh izzay', 'ala tul', 'yimin', 'shimal', 'ala tool', 'yemin', 'shemal'], true]],
    gram: [['imperativo', 'Imperativo para direções (امشي، خش، لف)', ['امشي', 'لف'], ['imši', 'liff']]] },
  { secao: modulo(6, 2), can: [['perguntar-por-servicos', 'fe', 'Perguntar por lugares e serviços (banco, farmácia, correio)', ['فيه صيدلية هنا', 'البنك'], ['fī ṣaydaliyya hina', 'il-bank', 'fi saydaliyya hina', 'il bank', 'fi saidalia hena', 'fi saydaleya hena', 'fih saydaliyya hena', 'el bank'], true]],
    gram: [['fih', 'فيه / مفيش: há, não há', ['فيه', 'مفيش'], ['fī', 'mafīš']]] },
  { secao: modulo(7, 1), can: [['falar-de-habitos', 'fe', 'Falar de hábitos e rotina', ['كل يوم', 'باصحى', 'بشرب'], ['kull yōm', 'baṣḥa', 'bašrab']]],
    gram: [['bi-presente', 'بـ + presente: hábito e ação em curso', ['ب'], ['bi-']]] },
  { secao: modulo(7, 2), can: [['contar-o-dia', 'fe', 'Contar o programa do dia'],],
    gram: [['negacao-ma-sh', 'Negação ما…ش do verbo (مابشربش)', ['ما', 'ش'], ['ma-', '-š']]] },
  { secao: modulo(8, 1), can: [['falar-do-trabalho', 'fe', 'Perguntar e dizer a profissão', ['بتشتغل إيه', 'أنا دكتور'], ['bitištaġal ʾē', 'ana doktōr', 'bitishtagal eh', 'ana doktor', 'bitishtaghal eh', 'betshtaghal eh', 'btishtaghal eh', 'bteshtaghal eh', 'ana daktor']]] },
  { secao: modulo(8, 2), can: [['visitar-e-convidar', 'fe', 'Fazer e receber visitas e convites', ['اتفضل', 'نورت'], ['itfaḍḍal', 'nawwart']]] },
  { secao: modulo(9, 1), can: [['oferecer-e-aceitar', 'fe', 'Oferecer, convidar, aceitar desculpas e sugerir presente', ['تشرب إيه', 'مفيش مشكلة'], ['tišrab ʾē', 'mafīš muškila']]] },
  { secao: modulo(9, 2), can: [['falar-de-gostos', 'fe', 'Dar presentes e dizer do que gosta ou não', ['بحب…', 'مابحبش…'], ['baḥibb…', 'mabaḥibbiš…']]] },
  { secao: modulo(10, 1), can: [['pedir-servico', 'fe', 'Pedir serviço: táxi, reserva de trem', ['عايز أروح…', 'تذكرة'], ['ʿāyiz arūḥ…', 'tazkara'], true]],
    gram: [['futuro-ha', 'حـ + presente: futuro (حروح)', ['ح'], ['ḥa-']]] },
  { secao: modulo(10, 2), can: [['pedir-comida', 'fe', 'Pedir comida no restaurante',
    ['عايز طبق كشري', 'الحساب لو سمحت', 'عايز شاي', 'عايزة شاي', '… لو سمحت'],
    ['ʿāyiz ṭabaʾ kušari', 'il-ḥisāb law samaḥt', 'ʿāyiz šāy', 'ayiz shay', 'ayiz shai', 'aayiz shay', 'aayiz shai', 'ayza shay', 'ayza shai', '… law samaḥt', '… law samaht', '… law sama7t'], true]] },
]

// Alif Baa 3ª ed.: letras por unidade, conforme o sumário.
const alifBaa: [number, string, string[]][] = [
  [2, 'alif, bāʾ, tāʾ, thāʾ, vogais longas e curtas', ['ا', 'ب', 'ت', 'ث', 'و', 'ي']],
  [3, 'jīm (g no Cairo), ḥāʾ, khāʾ, sukūn', ['ج', 'ح', 'خ']],
  [4, 'hamza, dāl, dhāl, rāʾ, zāy e algarismos', ['ء', 'د', 'ذ', 'ر', 'ز']],
  [5, 'shadda, sīn, shīn, ṣād, ḍād', ['س', 'ش', 'ص', 'ض']],
  [6, 'tāʾ marbūṭa, ṭāʾ, ẓāʾ, ʿayn, ghayn', ['ة', 'ط', 'ظ', 'ع', 'غ']],
  [7, 'fāʾ, qāf, kāf, lām, lām-alif', ['ف', 'ق', 'ك', 'ل', 'لا']],
  [8, 'mīm, nūn, hāʾ e formas da hamza', ['م', 'ن', 'ه']],
  [9, 'artigo definido e hamzat al-waṣl', ['ال']],
  [10, 'alif maqṣūra e alif curto', ['ى']],
]

// Al-Kitaab Parte 1, 3ª ed.: tema e gramática de cada lição (sumário da editora).
const alKitaab: [number, string, string, string][] = [
  [1, 'dizer-onde-mora', 'Dizer onde mora e de onde é', 'gênero, nisba, interrogativos, artigo definido'],
  [2, 'falar-de-si-e-da-casa', 'Falar de si e das tarefas de casa', 'pronomes, conjugação no plural, plurais'],
  [3, 'descrever-a-familia', 'Descrever a família', 'iḍāfa, pronomes possessivos, plurais femininos'],
  [4, 'falar-da-rotina-de-estudo', 'Falar do que faz e estuda', 'presente e negação, pronomes objeto, frase nominal e verbal'],
  [5, 'falar-do-clima', 'Falar do clima e da cidade', 'definido/indefinido, هذا/هذه, números 11–100'],
  [6, 'falar-de-hobbies', 'Falar de passatempos e trabalho', 'dual, maṣdar, لماذا'],
  [7, 'falar-de-perdas-e-lembrancas', 'Falar de alguém que se foi e de lembranças', 'superlativo, predicado anteposto'],
  [8, 'contar-o-passado', 'Contar o que aconteceu', 'passado e negação, raiz e padrão, usar dicionário'],
  [9, 'contar-a-rotina-diaria', 'Contar a rotina diária', 'presente com بـ (falado), ordinais'],
  [10, 'descrever-a-casa-da-familia', 'Descrever a casa da família', 'إذا/لو, comparativo, subjuntivo'],
  [11, 'falar-de-amizades', 'Falar de amizades e sentimentos', 'قال/يقول falado, oração adjetiva'],
  [12, 'falar-de-decisoes', 'Falar de uma decisão difícil e do futuro', 'futuro e negação, acusativo'],
  [13, 'explicar-escolhas', 'Explicar por que decidiu algo', 'أنّ/إنّ, negação com لم'],
]

// Objetos à vista na conversa livre do Cairo (src/content/conversa/cairo.ts: Salma, Nadia, Karim), amarrados ao
// currículo (#517). Seção sem números: todos caem na lição `arz.licao.jogo-cairo-00`. A transliteração latina
// realista (shanta, kitab, mooz…) vai junto da forma cairotina com diacríticos: o motor casa latim por palavra
// inteira e `latim()` troca ʿ/ʾ por espaço — sem a variante simples, "kitab" não casava "kitāb". Variantes que
// normalizariam para palavra portuguesa (šanṭa → "santa") ficam de fora: sem falso positivo em português.
const lexCairo: [string, string[], string, number, string][] = [
  ['شنطة', ['shanta', 'shanṭa'], 'bolsa', 1, 'conversa livre · banco ao norte da ahwa com a Salma'],
  ['كتاب', ['kitāb', 'kitab'], 'livro', 2, 'conversa livre · banco ao norte da ahwa com a Salma'],
  ['كراسة', ['karrāsa', 'karrasa'], 'caderno', 3, 'conversa livre · banco ao norte da ahwa com a Salma'],
  ['دكة', ['dikka'], 'banco (de madeira, na rua)', 4, 'conversa livre · banco ao norte da ahwa com a Salma'],
  ['موز', ['mōz', 'mooz'], 'bananas', 5, 'conversa livre · banca de frutas da Nadia em frente ao Qalawun'],
  ['بلح', ['balaḥ', 'balah'], 'tâmaras', 6, 'conversa livre · banca de frutas da Nadia em frente ao Qalawun'],
  ['كيلو', ['kīlu', 'kilu'], 'quilo', 7, 'conversa livre · banca de frutas da Nadia em frente ao Qalawun'],
  ['جنيه', ['ginēh', 'gineh', 'geneh'], 'libra egípcia', 8, 'conversa livre · banca de frutas da Nadia em frente ao Qalawun'],
  ['تليفون', ['tilifōn', 'tilifon'], 'celular', 9, 'conversa livre · bancada do Karim junto ao Sabil-Kuttab de Katkhuda'],
  ['ساعة', ['sāʿa', 'saa3a'], 'relógio, hora', 10, 'conversa livre · bancada do Karim junto ao Sabil-Kuttab de Katkhuda'],
  ['سبيل', ['sabīl', 'sabil'], 'sabil (fonte pública de água)', 11, 'conversa livre · bancada do Karim junto ao Sabil-Kuttab de Katkhuda'],
  // #544: objetos à vista do Ḥasan (estação, rua, bola, mesquita) e do Dr. Tarek (farmácia, remédio, receita, água).
  // A transliteração latina realista (mahatta, shari3, kora, gami3, saydaliyya, dawa, roshitta, mayya) casa por
  // palavra inteira; variantes que normalizariam para palavra portuguesa ficam de fora (sem falso positivo).
  // #552: 'game3' saiu de جامع (o latim tira o dígito e virava "game", palavra que o brasileiro usa).
  ['محطة', ['maḥaṭṭa', 'mahatta'], 'estação', 12, 'conversa livre · calçada da ahwa com o Ḥasan, perto da estação'],
  ['شارع', ['šāriʿ', 'shari3', 'shari'], 'rua', 13, 'conversa livre · calçada da ahwa com o Ḥasan, perto da estação'],
  ['كورة', ['kōra', 'kora', 'koora'], 'bola (futebol)', 14, 'conversa livre · calçada da ahwa com o Ḥasan, perto da estação'],
  ['جامع', ['gāmiʿ', 'gami3', 'gami', 'gamee3'], 'mesquita', 15, 'conversa livre · calçada da ahwa com o Ḥasan, perto da estação'],
  ['صيدلية', ['ṣaydaliyya', 'saydaliyya', 'saydaliya', 'saidalia', 'saydaleya', 'saidaliya'], 'farmácia', 16, 'conversa livre · farmácia do Dr. Tarek na calçada leste'],
  ['دوا', ['dawa'], 'remédio', 17, 'conversa livre · farmácia do Dr. Tarek na calçada leste'],
  ['روشتة', ['rōšitta', 'roshitta', 'roshetta', 'rosheta', 'roshita'], 'receita', 18, 'conversa livre · farmácia do Dr. Tarek na calçada leste'],
  ['مية', ['mayya', 'maiya'], 'água', 19, 'conversa livre · farmácia do Dr. Tarek na calçada leste'],
  // #790: chá vendido na ahwa do ʿAmm Sayyid. 'šāy' normaliza para 'say' (3 letras, descartado pelo piso 4 do motor);
  // 'shay' e 'shai' (4 letras) cobrem a transliteração realista sem colisão com palavras portuguesas ou inglesas.
  ['شاي', ['šāy', 'shay', 'shai'], 'chá', 20, 'conversa livre · ahwa do ʿAmm Sayyid'],
]

export const curriculoArz: CurriculoIdioma = {
  lang: 'arz',
  versao: 'arz-2026.12.5',
  cidade: 'cairo',
  fontes: [
    { id: 'kallimni-bishweesh', obra: "Kallimni 'Arabi Bishweesh: A Beginners' Course in Spoken Egyptian Arabic 1 (Samia Louis)", edicao: 'ISBN 978-977-416-220-6, fev. 2011 (página da editora)', editora: 'The American University in Cairo Press', ano: 2011, url: 'https://aucpress.com/9789774162206/kallimni-arabi-bishweesh/', papel: 'progressão do egípcio falado: 10 módulos × 2 tópicos; série segue para Kallimni ʿArabi e níveis acima' },
    { id: 'actfl-2024', obra: 'ACTFL Proficiency Guidelines 2024 · Speaking', edicao: '4ª edição, 2024 (pp. 15–18: Novice e Intermediate)', editora: 'ACTFL, Inc.', ano: 2024, url: 'https://www.isbe.net/Documents/ACTFL-Proficiency-Guidelines-2024.pdf', papel: 'referência explícita de proficiência oral (base do OPI)' },
    { id: 'jogo-cairo', obra: 'Conteúdo original do jogo para o Cairo', edicao: "Shari' al-Muizz (Bayn al-Qasrayn) com a ahwa do ʿAmm Sayyid, greybox de 07/12/2026 (src/content/cairo.ts)", editora: 'jogo-idiomas', ano: 2026, papel: 'situações locais que as fontes não cobrem' },
  ],
  itens: [
    ...montar({ lang: 'arz', fonte: 'kallimni-bishweesh', nivel: 'A1', base: 0, rotuloCan: () => 'objetivo do tópico',
      exameCan: () => undefined }, bishweesh).map(it => it.tipo === 'can' ? { ...it, exames: [actfl(it.ordem <= 1000 ? 'Novice Mid' : 'Novice High')] } : it),
    item('arz', 'pron', 'sons-faringais', { titulo: 'Ouvir e dizer ʿayn (ع) e ḥāʾ (ح)', nivel: 'A1', ordem: 10, habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 1', nota: 'leitura nossa: os sons aparecem desde o primeiro cumprimento' }], formas: ['ع', 'ح'], romanizacao: ['ʿ', 'ḥ'] }),
    item('arz', 'pron', 'g-e-hamza-do-cairo', { titulo: 'Pronúncia do Cairo: ج = g e ق = hamza (ʾ)', nivel: 'A1', ordem: 11, habilidades: ['escuta', 'fala'], fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 1', nota: 'leitura nossa' }], formas: ['جميل', 'قهوة'], romanizacao: ['gamīl', 'ʾahwa'], viagem: true }),
    item('arz', 'can', 'conversa-simples-sobre-si', { titulo: 'Sustentar conversa curta sobre si, família e necessidades do dia, criando frases próprias', nivel: 'A2', ordem: 2100, habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'actfl-2024', secao: 'Speaking · Intermediate Low (p. 17)' }], exames: [{ exame: 'ACTFL', nivel: 'Intermediate Low', secao: 'Speaking', interpretacao: false }] }),
    item('arz', 'can', 'negociar-no-khan', { titulo: 'Pechinchar com bom humor no Khan el-Khalili', nivel: 'A2', ordem: 3000, habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'jogo-cairo', secao: 'mercado (planejado)' }], exames: [actfl('Intermediate Low')], formas: ['غالي أوي', 'آخر كلام'], romanizacao: ['ġāli ʾawi', 'āxir kalām'], viagem: true }),
    item('arz', 'hab', 'escuta-sem-legenda', { titulo: 'Entender fala egípcia natural sem legenda nem transliteração (táxi, balcão, vizinho)', nivel: 'A1', ordem: 5000, habilidades: ['escuta'], fontes: [{ fonte: 'actfl-2024', secao: 'Listening · Novice/Intermediate' }], viagem: true, foraDoChat: true }),
    item('arz', 'hab', 'entrevista-oral', { titulo: 'Fazer uma entrevista oral cronometrada no formato OPI (aquecimento, sondagem, fechamento)', nivel: 'A2', ordem: 5001, habilidades: ['fala'], fontes: [{ fonte: 'actfl-2024', secao: 'Speaking' }], exames: [{ exame: 'ACTFL', nivel: 'Novice High → Intermediate Low', secao: 'OPI', interpretacao: false }], foraDoChat: true }),
    ...lexCairo.map(([lema, rom, pt, n, secao]) => item('arz', 'lex', lema, { titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'], fontes: [{ fonte: 'jogo-cairo', secao }], formas: [lema], romanizacao: rom, pt })),
  ],
}

export const curriculoAr: CurriculoIdioma = {
  lang: 'ar',
  versao: 'ar-2026.12.1',
  cidade: 'cairo',
  fontes: [
    { id: 'alif-baa-3', obra: 'Alif Baa: Introduction to Arabic Letters and Sounds (Brustad, Al-Batal, Al-Tonsi)', edicao: '3ª ed., 2010; reimpressão com site ISBN 978-1-64712-185-3', editora: 'Georgetown University Press', ano: 2010, url: 'https://press.georgetown.edu/files/materials/9781647121853_AB3e-TOC.pdf', papel: 'escrita árabe por unidade, com egípcio, levantino e fuṣḥā lado a lado' },
    { id: 'al-kitaab-1-3', obra: "Al-Kitaab fii Ta'allum al-'Arabiyya, Part One (Brustad, Al-Batal, Al-Tonsi)", edicao: '3ª ed. com site, ago. 2021, ISBN 978-1-64712-187-7', editora: 'Georgetown University Press', ano: 2021, url: 'https://press.georgetown.edu/Book/Al-Kitaab-Part-One-with-Website', papel: 'percurso para o árabe padrão: 13 lições com a história em fuṣḥā e em egípcio' },
    { id: 'actfl-2024', obra: 'ACTFL Proficiency Guidelines 2024 · Speaking', edicao: '4ª edição, 2024', editora: 'ACTFL, Inc.', ano: 2024, url: 'https://www.isbe.net/Documents/ACTFL-Proficiency-Guidelines-2024.pdf', papel: 'referência oral' },
  ],
  itens: [
    item('ar', 'esc', 'alfabeto-visao-geral', { titulo: 'Como funciona a escrita árabe (direita para a esquerda, letras ligadas, falado × formal)', nivel: 'A1', ordem: 100, habilidades: ['leitura'], fontes: [{ fonte: 'alif-baa-3', secao: 'Unidade 1' }] }),
    ...alifBaa.map(([u, titulo, formas]) => item('ar', 'esc', `alif-baa-u${String(u).padStart(2, '0')}`, { titulo: `Ler e escrever: ${titulo}`, nivel: 'A1', ordem: 100 + u, habilidades: ['leitura', 'escrita'], fontes: [{ fonte: 'alif-baa-3', secao: `Unidade ${u}` }], formas })),
    ...alKitaab.map(([l, slug, titulo, gram]) => item('ar', 'can', slug, { titulo: `${titulo} (fuṣḥā, reconhecendo o egípcio)`, nivel: l <= 7 ? 'A1' : 'A2', ordem: 1000 + l * 10, habilidades: ['leitura', 'escuta', 'fala'], fontes: [{ fonte: 'al-kitaab-1-3', secao: `Lição ${l} · tema (gramática: ${gram})` }], exames: [actfl(l <= 6 ? 'Novice High' : 'Intermediate Low', 'Al-Kitaab mira "intermediário sólido" ao fim de um ano; o subnível por lição é nosso')] })),
    item('ar', 'gram', 'genero-e-nisba', { titulo: 'Gênero do substantivo e adjetivo de origem (nisba)', nivel: 'A1', ordem: 1015, habilidades: ['gramatica'], fontes: [{ fonte: 'al-kitaab-1-3', secao: 'Lição 1 · gramática' }], serve: ['ar.can.dizer-onde-mora'] }),
    item('ar', 'gram', 'idafa', { titulo: 'Iḍāfa e pronomes possessivos', nivel: 'A1', ordem: 1035, habilidades: ['gramatica'], fontes: [{ fonte: 'al-kitaab-1-3', secao: 'Lição 3 · gramática' }], serve: ['ar.can.descrever-a-familia'] }),
    item('ar', 'gram', 'presente-e-negacao', { titulo: 'Presente do verbo e negação com لا', nivel: 'A1', ordem: 1045, habilidades: ['gramatica'], fontes: [{ fonte: 'al-kitaab-1-3', secao: 'Lição 4 · gramática' }], serve: ['ar.can.falar-da-rotina-de-estudo'] }),
    item('ar', 'gram', 'raiz-e-padrao', { titulo: 'Raiz e padrão; achar a palavra no dicionário', nivel: 'A2', ordem: 1085, habilidades: ['gramatica', 'vocabulario'], fontes: [{ fonte: 'al-kitaab-1-3', secao: 'Lição 8 · gramática' }], serve: ['ar.can.contar-o-passado'] }),
    item('ar', 'gram', 'passado-e-negacao', { titulo: 'Passado e negação com ما / لم', nivel: 'A2', ordem: 1086, habilidades: ['gramatica'], fontes: [{ fonte: 'al-kitaab-1-3', secao: 'Lição 8 · gramática' }, { fonte: 'al-kitaab-1-3', secao: 'Lição 13 · gramática' }], serve: ['ar.can.contar-o-passado'] }),
    item('ar', 'gram', 'futuro', { titulo: 'Futuro com سـ / سوف e negação', nivel: 'A2', ordem: 1125, habilidades: ['gramatica'], fontes: [{ fonte: 'al-kitaab-1-3', secao: 'Lição 12 · gramática' }], serve: ['ar.can.falar-de-decisoes'] }),
    item('ar', 'hab', 'ler-placas-do-cairo', { titulo: 'Ler placas, cardápios e nomes de estação do metrô do Cairo em árabe', nivel: 'A1', ordem: 5000, habilidades: ['leitura'], fontes: [{ fonte: 'alif-baa-3', secao: 'Unidades 2–10' }], viagem: true, foraDoChat: true }),
  ],
}
