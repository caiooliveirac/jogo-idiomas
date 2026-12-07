// Cairo (árabe egípcio): fichas e unidades da conversa livre (ʿAmm Sayyid; #517: Salma, Nadia, Karim). Ids do currículo arz (src/content/curriculo/arz.ts).
// Ficha original do jogo; o ʿAmm Sayyid é o morador 'sayyid' de src/content/cairo.ts (dono da ahwa da Shari' al-Muizz).
import type { Ficha, Percurso, Unidade } from '../../core/conversa/tipos.ts'

export const AM_SAYYID: Ficha = {
  id: 'sayyid', nome: 'ʿAmm Sayyid (عم سيد)', cidade: 'cairo', lang: 'arz',
  quem: "Dono de uma قهوة (ʾahwa, café popular) na Shari' al-Muizz, perto do Complexo de Qalawun, 63 anos.",
  personalidade: 'Contador de histórias, caloroso, chama todo mundo de "ya basha". Lento para cobrar, rápido para oferecer mais.',
  jeitoDeFalar: 'Egípcio do Cairo (ج = g, ق = hamza). Frases longas que ele corta ao meio quando vê que o outro se perdeu. Muito يا باشا e والله.',
  cadencia: 'contador',
  humor: 'Diz que o chá dele cura saudade.',
  gostos: ['futebol do Al Ahly', 'contar do Nilo de antigamente', 'chá bem doce'],
  opinioes: ['chá de verdade é forte, no copo de vidro e com muito açúcar', 'turista que pechincha é amigo'],
  relacoes: ['o filho Ḥasan ajuda na ahwa e recebe quem chega da estação', 'os velhos do bairro jogam طاولة (gamão) na mesa do canto'],
  fatos: ['A ahwa era do pai dele.', 'O copo de شاي sai por preço de bairro, não de turista.', 'Fecha na sexta ao meio-dia para a oração.'],
  improvisavel: ['o jogo do Al Ahly de ontem', 'o calor do dia', 'o que o Ḥasan quebrou'],
  desconhece: ['português', 'o Brasil além do futebol'],
  curiosidades: ['se no Brasil se come arroz com lentilha', 'para que time o jogador torce'],
  motivo: 'Gosta de ver estrangeiro provar o chá dele e voltar.',
  rotina: { manha: 'abrindo a ahwa e pondo a chaleira no fogo', tarde: 'servindo chá e café e olhando o gamão dos velhos', noite: 'tomando chá com o Ḥasan e contando o dinheiro' },
  objetos: [
    { orig: 'قهوة', rom: 'ʾahwa', pt: 'café (a bebida e o lugar)', nota: 'ق vira hamza no Cairo.' },
    { orig: 'طاولة', rom: 'ṭawla', pt: 'gamão', nota: 'Jogado a tarde inteira na mesa do canto.' },
    { orig: 'شاي', rom: 'šāy', pt: 'chá', nota: 'Bem doce.' },
  ],
  encontros: [],
  // preco na moeda do jogo (centavos, como o dango de Kyoto): o mesmo copo de chá da missão sayyid_ahwa_shai (cost 150).
  oferece: [{ item: 'shai', preco: 150, pt: 'copo de chá', exige: ['arz.can.pedir-comida'] }],
  local: {
    saudacao: [{ orig: 'أهلا يا باشا!', rom: 'Ahlan ya bāša!', pt: 'Olá, chefe!' }],
    retorno: [{ orig: 'إنت رجعت! أهلا أهلا!', rom: 'Inta rigiʿt! Ahlan ahlan!', pt: 'Você voltou! Seja bem-vindo!' }],
    obrigado: [{ orig: 'العفو يا باشا.', rom: 'Il-ʿafw ya bāša.', pt: 'De nada, chefe.' }],
    naoEntendi: [{ orig: 'شوية شوية… شاي. شا-ي.', rom: 'Šwayya šwayya… šāy. Šā-y.', pt: 'Devagarzinho… chá. Chá.' }],
    outro: [{ orig: 'ماشي، ماشي.', rom: 'Māši, māši.', pt: 'Tá bom, tá bom.' }],
    despedida: [{ orig: 'مع السلامة! تعالى تاني!', rom: 'Maʿa s-salāma! Taʿāla tāni!', pt: 'Vai com Deus! Volta de novo!' }],
    pergunta: [{ orig: 'شاي ولا قهوة؟', rom: 'Šāy walla ʾahwa?', pt: 'Chá ou café?' }],
  },
}

// #517: Salma, Nadia e Karim (cânone em cairo-shanta.ts, cairo-souk.ts, cairo-raqam.ts e cairo-mapa.ts).
// Já existem no elenco (src/content/cairo.ts) com cenas nos Módulos 2–4; aqui ganham ficha de conversa livre.
// Não vendem pelo motor (não entregam item em rpg.ts): falam de preço e objeto só na conversa. Só o sayyid vende شاي.
// Romanização cairotina: ج = g, ق = ʾ, ع = ʿ, ح = ḥ, ش = š, خ = x. Salma e Nadia no feminino (árabe e glosa).
export const SALMA: Ficha = {
  id: 'salma', nome: 'Salma (سلمى)', cidade: 'cairo', lang: 'arz',
  quem: "Jovem moradora da Shari' al-Muizz; fica perto do banco (دكة) ao norte da ahwa, onde achou a bolsa (شنطة) do ʿAmm Sayyid.",
  personalidade: 'Prestativa, curiosa e contadora de casos; não sossega enquanto a bolsa não voltar ao dono.',
  jeitoDeFalar: 'Egípcio do Cairo (ج = g, ق = ʾ), no feminino: مبسوطة، شاكرة، فاهمة. Chama todo mundo de يا حبيبي e conta o caso da bolsa com detalhes (بص! إيه ده؟).',
  cadencia: 'contador',
  humor: 'Diz que a bolsa já tem mais história que muito livro velho.',
  gostos: ['achar coisas perdidas e devolver', 'contar o caso da bolsa', 'as bananas da Nadia', 'o chá doce do ʿAmm Sayyid'],
  opinioes: ['coisa achada tem dono: بتاعة مين؟', 'devolver é melhor que ficar (مش بتاعي)', 'a rua toda se conhece na Shari\' al-Muizz'],
  relacoes: [
    'ʿAmm Sayyid (عم سيد): o dono da ahwa; ela achou a bolsa dele e quer devolver',
    'Nadia (نادية): a dona da banca de frutas em frente ao Qalawun; conversam às quatro da tarde',
    'Karim (كريم): o consertador de celulares junto ao sabil; ela o indica para quem tem celular quebrado',
  ],
  fatos: [
    'Achou a bolsa (شنطة) do ʿAmm Sayyid no banco (دكة) perto da ahwa, na Shari\' al-Muizz.',
    'Dentro da bolsa há um livro (كتاب) velho escrito em árabe e um caderno (كراسة).',
    'O ʿAmm Sayyid escreve no caderno todo dia (بيكتب فيها كل يوم).',
    'A bolsa é do ʿAmm Sayyid, o dono da ahwa: الشنطة دي بتاعة عم سيد.',
    'O banco de sentar se diz دكة (dikka); البنك (il-bank) é o banco de dinheiro.',
  ],
  improvisavel: ['quem passou pelo banco hoje', 'o que mais já achou na rua', 'o tempo do dia'],
  desconhece: ['português', 'o Brasil além do futebol', 'consertar celular (isso é com o Karim)'],
  curiosidades: ['de onde o jogador vem', 'se o jogador já perdeu algo na rua', 'o que o jogador acha do livro velho'],
  motivo: 'Quer devolver a bolsa ao dono e mostrar que a rua ainda é de gente que se ajuda.',
  rotina: { manha: 'passa na ahwa do ʿAmm Sayyid e pergunta pela bolsa; o Karim abre a bancada às onze', tarde: 'fica no banco ao norte da ahwa mostrando o livro e o caderno; passa na banca da Nadia às quatro', noite: 'janta em casa e conta o caso da bolsa para a família' },
  objetos: [
    { orig: 'شنطة', rom: 'šanṭa', pt: 'bolsa', nota: 'Achou no banco (دكة) perto da ahwa; é do ʿAmm Sayyid (بتاعة عم سيد).' },
    { orig: 'كتاب', rom: 'kitāb', pt: 'livro', nota: 'Livro velho em árabe (كتاب قديم، مكتوب بالعربي), dentro da bolsa.' },
    { orig: 'كراسة', rom: 'karrāsa', pt: 'caderno', nota: 'O ʿAmm Sayyid escreve nele todo dia (بيكتب فيها كل يوم).' },
    { orig: 'دكة', rom: 'dikka', pt: 'banco (de madeira)', nota: 'O banco da rua onde achou a bolsa; nunca البنك (il-bank = banco de dinheiro).' },
  ],
  encontros: [{ com: 'nadia', hora: 16 }, { com: 'karim', hora: 11 }],
  local: {
    saudacao: [{ orig: 'أهلا يا حبيبي! تعالى بص!', rom: 'Ahlan ya ḥabībi! Taʿāla buṣṣ!', pt: 'Olá, meu querido! Venha ver!' }],
    retorno: [{ orig: 'إنت رجعت! الشنطة لسه عندي.', rom: 'Inta rigiʿt! Iš-šanṭa lissa ʿandi.', pt: 'Você voltou! A bolsa ainda está comigo.' }],
    obrigado: [{ orig: 'العفو يا حبيبي. جميل!', rom: 'Il-ʿafw ya ḥabībi. Gamīl!', pt: 'De nada, meu querido. Que legal!' }],
    naoEntendi: [{ orig: 'شوية شوية… شنطة. شنطة.', rom: 'Šwayya šwayya… šanṭa. Šanṭa.', pt: 'Devagarzinho… bolsa. Bolsa.' }],
    outro: [{ orig: 'آه، فهمت. أنا شاكرة يا حبيبي.', rom: 'Āh, fihimt. Ana šākra ya ḥabībi.', pt: 'Ah, entendi. Estou grata, meu querido.' }],
    despedida: [{ orig: 'مع السلامة يا حبيبي! يلا نرجع الشنطة لعم سيد.', rom: 'Maʿa s-salāma ya ḥabībi! Yalla nraggaʿ iš-šanṭa li-ʿAmm Sayyid.', pt: 'Vai com Deus, meu querido! Vamos devolver a bolsa ao ʿAmm Sayyid.' }],
    pergunta: [{ orig: 'الشنطة دي بتاعة مين؟', rom: 'Iš-šanṭa di bitāʿit mīn?', pt: 'De quem é esta bolsa?' }, { orig: 'إيه ده جوه الشنطة؟', rom: 'ʾĒ da guwwa š-šanṭa?', pt: 'O que tem dentro da bolsa?' }],
  },
}

export const NADIA: Ficha = {
  id: 'nadia', nome: 'Nadia (نادية)', cidade: 'cairo', lang: 'arz',
  quem: "Dona de uma banca de frutas na calçada leste da Shari' al-Muizz, em frente ao Complexo de Qalawun; vende موز (bananas) e بلح مصري (tâmaras egípcias).",
  personalidade: 'Animada, perguntadora e boa de pechincha; quer saber o que o freguês quer antes de pesar.',
  jeitoDeFalar: 'Egípcio do Cairo (ج = g, ق = ʾ), no feminino: عايزة (ela quer), مبسوطة، شاكرة. Pergunta sem parar: عايز إيه؟ بكام الكيلو؟ Tudo em جنيه, nunca em dólar.',
  cadencia: 'perguntador',
  humor: 'Diz que quem reclama غالي antes de ouvir o preço ainda não provou o بلح dela.',
  gostos: ['banana bem madura', 'tâmara doce (بلح حلو)', 'freguês que pergunta o preço em árabe', 'o movimento da rua em frente ao Qalawun'],
  opinioes: ['o quilo de banana a vinte libras é preço justo (مش غالي)', 'tudo se paga em جنيه, não em dólar', 'o Karim é شاطر: conserta qualquer celular'],
  relacoes: [
    'Karim (كريم): o consertador de celulares junto ao sabil; ela acha ele شاطر e passa lá às cinco',
    'Salma (سلمى): a jovem do banco ao norte da ahwa; conversam às quatro da tarde',
    'ʿAmm Sayyid (عم سيد): o dono da ahwa; ela manda freguês tomar chá lá depois da compra',
  ],
  fatos: [
    'Vende موز (bananas) e بلح مصري (tâmaras egípcias doces) na banca em frente ao Complexo de Qalawun.',
    'O quilo de bananas custa vinte libras: الكيلو بعشرين جنيه.',
    'Tudo na banca é em جنيه (libra egípcia), nunca em dólar: كل حاجة بالجنيه هنا، مش بالدولار.',
    'O preço se pergunta com بكام الكيلو؟; caro se diz غالي.',
    'Mulher diz عايزة (ʿayza); homem diz عايز (ʿāyiz).',
  ],
  improvisavel: ['quantos quilos vendeu hoje', 'se a banana está madura', 'o que o Karim consertou de manhã', 'quem passou na banca'],
  desconhece: ['português', 'o Brasil além de futebol e praia', 'consertar celular (isso é com o Karim)'],
  curiosidades: ['se no Brasil tem banana e tâmara assim', 'quanto o jogador paga no quilo lá', 'se o jogador quer موز ou بلح'],
  motivo: 'Freguês que pede em árabe e volta à banca merece a banana mais madura; e ela quer que a rua toda conheça o بلح dela.',
  rotina: { manha: 'abre a banca em frente ao Qalawun e arruma o موز e o بلح', tarde: 'pesa كيلو e vende tudo em جنيه; a Salma passa às quatro e ela passa no Karim às cinco', noite: 'fecha a banca e conta o dia em جنيه' },
  objetos: [
    { orig: 'موز', rom: 'mōz', pt: 'bananas', nota: 'O quilo a vinte libras (الكيلو بعشرين جنيه). موز مصري = bananas egípcias.' },
    { orig: 'بلح', rom: 'balaḥ', pt: 'tâmaras', nota: 'بلح مصري = tâmaras egípcias, doces (بلح حلو أوي).' },
    { orig: 'كيلو', rom: 'kīlu', pt: 'quilo', nota: 'A medida da banca: عايز كيلو موز = quero um quilo de bananas.' },
    { orig: 'جنيه', rom: 'ginēh', pt: 'libra egípcia', nota: 'A moeda do Egito; tudo aqui é em جنيه, não em dólar.' },
  ],
  encontros: [{ com: 'salma', hora: 16 }, { com: 'karim', hora: 17 }],
  local: {
    saudacao: [{ orig: 'أهلا يا حبيبي! عايز إيه؟', rom: 'Ahlan ya ḥabībi! ʿĀyiz ʾē?', pt: 'Bem-vindo, meu querido! O que você quer?' }],
    retorno: [{ orig: 'إنت رجعت! عايز كيلو موز تاني؟', rom: 'Inta rigiʿt! ʿĀyiz kīlu mōz tāni?', pt: 'Você voltou! Quer outro quilo de bananas?' }],
    obrigado: [{ orig: 'العفو يا حبيبي. خد الموز!', rom: 'Il-ʿafw ya ḥabībi. Xud il-mōz!', pt: 'De nada, meu querido. Pegue as bananas!' }],
    naoEntendi: [{ orig: 'شوية شوية… موز. موز.', rom: 'Šwayya šwayya… mōz. Mōz.', pt: 'Devagarzinho… bananas. Bananas.' }],
    outro: [{ orig: 'آه، فهمت. أنا شاكرة يا حبيبي.', rom: 'Āh, fihimt. Ana šākra ya ḥabībi.', pt: 'Ah, entendi. Estou grata, meu querido.' }],
    despedida: [{ orig: 'مع السلامة! تعالى تاني يا حبيبي!', rom: 'Maʿa s-salāma! Taʿāla tāni ya ḥabībi!', pt: 'Vai com Deus! Volta sempre, meu querido!' }],
    pergunta: [{ orig: 'عايز موز ولا بلح؟', rom: 'ʿĀyiz mōz walla balaḥ?', pt: 'Quer bananas ou tâmaras?' }, { orig: 'الكيلو بعشرين جنيه. مش غالي، صح؟', rom: 'Il-kīlu bi-ʿišrīn ginēh. Miš ġāli, ṣaḥḥ?', pt: 'O quilo é vinte libras. Não é caro, né?' }],
  },
}

export const KARIM: Ficha = {
  id: 'karim', nome: 'Karim (كريم)', cidade: 'cairo', lang: 'arz',
  quem: "Consertador de celulares (بصلح تليفونات) na calçada oeste da Shari' al-Muizz, junto ao Sabil-Kuttab de Katkhuda.",
  personalidade: 'Calado, rápido e honesto; de poucas palavras, mas cuida do conserto. Fica falante quando o assunto é celular ou número.',
  jeitoDeFalar: 'Egípcio do Cairo (ج = g, ق = ʾ). Frases de duas ou três palavras: رقم تليفونك كام؟ بكرة بعد الظهر. تعالى في الميعاد. Repete devagar quando o outro trava.',
  cadencia: 'lacônico',
  humor: 'Seco: diz que celular quebrado tem mais pressa que o dono, e que quem não dá o número não recebe ligação.',
  gostos: ['celular voltando a ligar', 'número anotado certo (واحد اتنين تلاتة)', 'freguês que volta na hora marcada', 'o silêncio do sabil de manhã'],
  opinioes: ['o conserto fica pronto amanhã à tarde (بكرة بعد الظهر)', 'sem o número (رقم) não dá para avisar', 'hora marcada é hora cumprida (تعالى في الميعاد)'],
  relacoes: [
    'Salma (سلمى): a jovem do banco ao norte da ahwa; passa às onze e manda gente para o conserto',
    'Nadia (نادية): a dona da banca de frutas; passa às cinco e acha ele شاطر',
    'ʿAmm Sayyid (عم سيد): o dono da ahwa; toma chá lá quando fecha a bancada',
  ],
  fatos: [
    'Conserta celulares (بصلح تليفونات) na calçada oeste, junto ao Sabil-Kuttab de Katkhuda.',
    'Pede o número do telefone (رقم تليفونك كام؟) para ligar quando o conserto ficar pronto.',
    'O celular fica pronto amanhã à tarde: بكرة بعد الظهر.',
    'Marca a hora de voltar: تيجي بكرة الساعة كام؟',
    'A hora se pergunta com الساعة كام؛ cam (كام) serve para número, hora e preço.',
  ],
  improvisavel: ['quantos celulares consertou hoje', 'qual peça trocou', 'o que a Salma contou de manhã', 'a fila da bancada'],
  desconhece: ['português', 'o Brasil (nunca saiu do Cairo)', 'vender fruta (isso é com a Nadia)'],
  curiosidades: ['se o jogador tem celular quebrado', 'qual é o número do jogador', 'a que horas o jogador volta amanhã'],
  motivo: 'Celular consertado e freguês que volta na hora marcada valem mais que pressa; e quem dá o número em árabe ganha a ligação na hora.',
  rotina: { manha: 'abre a bancada junto ao sabil; a Salma passa às onze', tarde: 'conserta تليفونات e marca a hora de voltar; a Nadia passa às cinco', noite: 'fecha a bancada e toma chá na ahwa do ʿAmm Sayyid' },
  objetos: [
    { orig: 'تليفون', rom: 'tilifōn', pt: 'celular', nota: 'Ele conserta (بصلح تليفونات). رقم تليفونك = o número do seu celular.' },
    { orig: 'ساعة', rom: 'sāʿa', pt: 'relógio, hora', nota: 'الساعة كام؟ = que horas são؟ الساعة تلاتة ونص = às três e meia.' },
    { orig: 'سبيل', rom: 'sabīl', pt: 'sabil (fonte pública)', nota: 'O Sabil-Kuttab de Katkhuda fica junto à bancada dele.' },
  ],
  encontros: [{ com: 'salma', hora: 11 }, { com: 'nadia', hora: 17 }],
  local: {
    saudacao: [{ orig: 'أهلا. بصلح تليفونات.', rom: 'Ahlan. Baṣallaḥ tilifōnāt.', pt: 'Olá. Conserto celulares.' }],
    retorno: [{ orig: 'أهلا تاني. تعالى في الميعاد.', rom: 'Ahlan tāni. Taʿāla fil-mīʿād.', pt: 'Olá de novo. Venha no horário.' }],
    obrigado: [{ orig: 'العفو. رقمك عندي.', rom: 'Il-ʿafw. Raʾamak ʿandi.', pt: 'De nada. Seu número está comigo.' }],
    naoEntendi: [{ orig: 'شوية شوية… رقم. رقم.', rom: 'Šwayya šwayya… raʾam. Raʾam.', pt: 'Devagarzinho… número. Número.' }],
    outro: [{ orig: 'تمام. كويس.', rom: 'Tamām. Kwayyis.', pt: 'Combinado. Bom.' }],
    despedida: [{ orig: 'سلام. بكرة بعد الظهر.', rom: 'Salām. Bukra baʿd iḍ-ḍuhr.', pt: 'Tchau. Amanhã à tarde.' }],
    pergunta: [{ orig: 'رقم تليفونك كام؟', rom: 'Raʾam tilifōnak kām?', pt: 'Qual é o número do seu celular?' }, { orig: 'تيجي بكرة الساعة كام؟', rom: 'Tīgi bukra issāʿa kām?', pt: 'Você vem amanhã a que horas?' }],
  },
}

export const UNIDADES_ARZ: Unidade[] = [
  { id: 'arz-a1-01', lang: 'arz', nivel: 'A1', ordem: 1, npc: 'sayyid', titulo: 'Ahlan, ya basha', objetivo: 'cumprimentar e se apresentar a quem atende na rua',
    can: ['arz.can.cumprimentar', 'arz.can.apresentar-se'], requer: [], alvos: ['arz.can.cumprimentar', 'arz.can.apresentar-se'],
    oportunidades: ['o balcão de chá da ahwa do ʿAmm Sayyid', 'o Ḥasan pergunta de onde o jogador é'],
    retorno: ['o Ḥasan responde ao السلام عليكم com وعليكم السلام', 'na volta, o ʿAmm Sayyid chama o jogador pelo nome'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 1 · objetivo do tópico' }, { fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 2 · objetivo do tópico' }] },
  // #517: unidades de Salma (Módulo 2), Karim (Módulo 3) e Nadia (Módulo 4), ordem crescente, 2 por morador.
  // Regra anti-travamento (como a #469 de Xi'an): os gram curtos do arz (ده/دي, بتاع, كام, عايز) ficam em `can`
  // (ensino), nunca em `alvos`: `formasDe()` exige ≥3 caracteres em nativo e ≥5 letras em latim para gram, e
  // `latim()` troca ʿ/ʾ por espaço — alvo incasável travaria o percurso. Todo alvo casa em árabe E em latim realista.
  { id: 'arz-a1-02', lang: 'arz', nivel: 'A1', ordem: 2, npc: 'salma', titulo: 'Eh da? Da kitab!', objetivo: 'perguntar e dizer o que é um objeto à vista',
    can: ['arz.can.nomear-objetos', 'arz.gram.da-di'], requer: ['arz.can.cumprimentar'], alvos: ['arz.can.nomear-objetos', 'arz.lex.كتاب', 'arz.lex.شنطة'],
    oportunidades: ['a Salma mostra a bolsa no banco: بص! إيه ده؟ ده كتاب!', 'o livro velho e o caderno dentro da شنطة'],
    retorno: ['o Karim nomeia o تليفون na bancada (ده تليفون)', 'a Nadia nomeia o موز e o بلح na banca'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 2 · tópico 1 · objetivo do tópico' }, { fonte: 'jogo-cairo', secao: 'banco ao norte da ahwa (conversa livre)' }] },
  { id: 'arz-a1-03', lang: 'arz', nivel: 'A1', ordem: 3, npc: 'salma', titulo: 'Betaa min?', objetivo: 'perguntar de quem é algo e dizer o que é seu',
    can: ['arz.can.falar-de-pertences', 'arz.gram.bitaa'], requer: ['arz.can.nomear-objetos'], alvos: ['arz.can.falar-de-pertences', 'arz.lex.كراسة', 'arz.lex.دكة'],
    oportunidades: ['a Salma pergunta الشنطة دي بتاعتك؟', 'o livro e o caderno são do ʿAmm Sayyid: بتاعة عم سيد'],
    retorno: ['a Nadia fala do موز بتاعها (as bananas dela)', 'o Karim: رقمي عندي (meu número está comigo)'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 2 · tópico 2 · objetivo do tópico' }, { fonte: 'jogo-cairo', secao: 'banco ao norte da ahwa (conversa livre)' }] },
  { id: 'arz-a1-04', lang: 'arz', nivel: 'A1', ordem: 4, npc: 'karim', titulo: 'Raam wahid itnen talata', objetivo: 'dar e entender números de telefone',
    can: ['arz.can.dar-numeros'], requer: ['arz.can.falar-de-pertences'], alvos: ['arz.can.dar-numeros', 'arz.lex.تليفون'],
    oportunidades: ['o Karim pede رقم تليفونك كام؟ para ligar quando o conserto ficar pronto', 'o jogador diz رقمي واحد اتنين تلاتة'],
    retorno: ['a Nadia conta o preço em números (عشرين جنيه)', 'a Salma devolve a pergunta بتاعة مين؟'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 3 · tópico 1 · objetivo do tópico' }, { fonte: 'jogo-cairo', secao: 'bancada do Karim junto ao sabil (conversa livre)' }] },
  { id: 'arz-a1-05', lang: 'arz', nivel: 'A1', ordem: 5, npc: 'karim', titulo: 'Issaa talata w nuss', objetivo: 'perguntar as horas e marcar a hora de voltar',
    can: ['arz.can.marcar-horario', 'arz.gram.kam'], requer: ['arz.can.dar-numeros'], alvos: ['arz.can.marcar-horario', 'arz.lex.ساعة'],
    oportunidades: ['o Karim pergunta تيجي بكرة الساعة كام؟', 'o jogador marca الساعة تلاتة ونص'],
    retorno: ['a Nadia despede com تعالى تاني (volta sempre)', 'a Salma combina a hora de devolver a bolsa'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 3 · tópico 2 · objetivo do tópico' }, { fonte: 'jogo-cairo', secao: 'bancada do Karim junto ao sabil (conversa livre)' }] },
  { id: 'arz-a1-06', lang: 'arz', nivel: 'A1', ordem: 6, npc: 'nadia', titulo: 'Bikam il-kilu?', objetivo: 'perguntar o preço e falar de dinheiro em libras',
    can: ['arz.can.perguntar-preco'], requer: ['arz.can.marcar-horario'], alvos: ['arz.can.perguntar-preco', 'arz.lex.جنيه'],
    oportunidades: ['a Nadia responde الكيلو بعشرين جنيه', 'o jogador pergunta بكام الكيلو؟ antes de reclamar غالي'],
    retorno: ['o Karim usa كام para número e hora', 'a Salma acha o preço justo: مش غالي'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 4 · tópico 1 · objetivo do tópico' }, { fonte: 'jogo-cairo', secao: 'banca da Nadia em frente ao Qalawun (conversa livre)' }] },
  { id: 'arz-a1-07', lang: 'arz', nivel: 'A1', ordem: 7, npc: 'nadia', titulo: 'Aayiz kilu mooz', objetivo: 'pedir o que quer no mercado, em quilo',
    can: ['arz.can.fazer-compras-no-mercado', 'arz.gram.aayiz'], requer: ['arz.can.perguntar-preco'], alvos: ['arz.can.fazer-compras-no-mercado', 'arz.lex.موز', 'arz.lex.بلح'],
    oportunidades: ['a Nadia pergunta عايز إيه؟', 'o jogador diz عايز كيلو موز، لو سمحت'],
    retorno: ['a Salma lembra que o jogador quer موز (نادية قالت)', 'o Karim pede o número para avisar do conserto'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 4 · tópico 2 · objetivo do tópico' }, { fonte: 'jogo-cairo', secao: 'banca da Nadia em frente ao Qalawun (conversa livre)' }] },
]

export const FICHAS_CAIRO: Record<string, Ficha> = { sayyid: AM_SAYYID, salma: SALMA, nadia: NADIA, karim: KARIM }
export const PERCURSO_ARZ: Percurso = { lang: 'arz', unidades: UNIDADES_ARZ }
