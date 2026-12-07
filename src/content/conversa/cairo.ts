// Cairo (árabe egípcio): exemplo de ficha e da primeira unidade para a conversa livre. Ids do currículo arz (src/content/curriculo/arz.ts).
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

export const UNIDADES_ARZ: Unidade[] = [
  { id: 'arz-a1-01', lang: 'arz', nivel: 'A1', ordem: 1, npc: 'sayyid', titulo: 'Ahlan, ya basha', objetivo: 'cumprimentar e se apresentar a quem atende na rua',
    can: ['arz.can.cumprimentar', 'arz.can.apresentar-se'], requer: [], alvos: ['arz.can.cumprimentar', 'arz.can.apresentar-se'],
    oportunidades: ['o balcão de chá da ahwa do ʿAmm Sayyid', 'o Ḥasan pergunta de onde o jogador é'],
    retorno: ['o Ḥasan responde ao السلام عليكم com وعليكم السلام', 'na volta, o ʿAmm Sayyid chama o jogador pelo nome'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 1 · objetivo do tópico' }, { fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 2 · objetivo do tópico' }] },
]

export const FICHAS_CAIRO: Record<string, Ficha> = { sayyid: AM_SAYYID }
export const PERCURSO_ARZ: Percurso = { lang: 'arz', unidades: UNIDADES_ARZ }
