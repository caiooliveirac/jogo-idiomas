// Cairo (árabe egípcio): exemplo de ficha e da primeira unidade para a conversa livre. Ids do currículo arz (src/content/curriculo/arz.ts).
// Ficha original do jogo; o ʿAmm Sayyid é o morador 'sayyid' de src/content/cairo.ts (barraca de kušari perto da estação).
import type { Ficha, Percurso, Unidade } from '../../core/conversa/tipos.ts'

export const AM_SAYYID: Ficha = {
  id: 'sayyid', nome: 'ʿAmm Sayyid (عم سيد)', cidade: 'cairo', lang: 'arz',
  quem: 'Dono de uma barraca de كشري (kušari) numa esquina do bairro de Sayyida Zeinab, 63 anos.',
  personalidade: 'Contador de histórias, caloroso, chama todo mundo de "ya basha". Lento para cobrar, rápido para oferecer mais.',
  jeitoDeFalar: 'Egípcio do Cairo (ج = g, ق = hamza). Frases longas que ele corta ao meio quando vê que o outro se perdeu. Muito يا باشا e والله.',
  cadencia: 'contador',
  humor: 'Diz que o kušari dele cura saudade.',
  gostos: ['futebol do Al Ahly', 'contar do Nilo de antigamente', 'chá bem doce'],
  opinioes: ['kušari se come com muito molho de alho (دقة)', 'turista que pechincha é amigo'],
  relacoes: ['o filho Ḥasan ajuda na barraca à noite', 'a vizinha do pão (عيش) guarda lugar para ele'],
  fatos: ['A barraca é do pai dele.', 'Um prato de كشري custa 30 جنيه.', 'Fecha na sexta ao meio-dia para a oração.'],
  improvisavel: ['o jogo do Al Ahly de ontem', 'o calor do dia', 'o que o Ḥasan quebrou'],
  desconhece: ['português', 'o Brasil além do futebol'],
  curiosidades: ['se no Brasil se come arroz com lentilha', 'para que time o jogador torce'],
  motivo: 'Gosta de ver estrangeiro provar o prato do pai dele e voltar.',
  rotina: { manha: 'cozinhando lentilha e arroz', tarde: 'servindo a fila do almoço', noite: 'tomando chá com o Ḥasan e contando o dinheiro' },
  objetos: [
    { orig: 'كشري', rom: 'kušari', pt: 'prato de arroz, lentilha e massa', nota: 'O prato de rua do Cairo.' },
    { orig: 'دقة', rom: 'daʾʾa', pt: 'molho de alho e vinagre', nota: 'ق vira hamza no Cairo.' },
    { orig: 'شاي', rom: 'šāy', pt: 'chá', nota: 'Bem doce.' },
  ],
  encontros: [],
  oferece: [{ item: 'kušari', preco: 30, pt: 'prato de kušari', exige: ['arz.can.pedir-comida'] }],
  local: {
    saudacao: [{ orig: 'أهلا يا باشا!', rom: 'Ahlan ya bāša!', pt: 'Olá, chefe!' }],
    retorno: [{ orig: 'إنت رجعت! أهلا أهلا!', rom: 'Inta rigiʿt! Ahlan ahlan!', pt: 'Você voltou! Seja bem-vindo!' }],
    obrigado: [{ orig: 'العفو يا باشا.', rom: 'Il-ʿafw ya bāša.', pt: 'De nada, chefe.' }],
    naoEntendi: [{ orig: 'شوية شوية… كشري. كُ-شَ-ري.', rom: 'Šwayya šwayya… kušari. Ku-ša-ri.', pt: 'Devagarzinho… kušari. Ku-sha-ri.' }],
    outro: [{ orig: 'ماشي، ماشي.', rom: 'Māši, māši.', pt: 'Tá bom, tá bom.' }],
    despedida: [{ orig: 'مع السلامة! تعالى تاني!', rom: 'Maʿa s-salāma! Taʿāla tāni!', pt: 'Vai com Deus! Volta de novo!' }],
    pergunta: [{ orig: 'عايز كشري؟', rom: 'ʿĀyiz kušari?', pt: 'Quer kušari?' }],
  },
}

export const UNIDADES_ARZ: Unidade[] = [
  { id: 'arz-a1-01', lang: 'arz', nivel: 'A1', ordem: 1, npc: 'sayyid', titulo: 'Ahlan, ya basha', objetivo: 'cumprimentar e se apresentar a quem atende na rua',
    can: ['arz.can.cumprimentar', 'arz.can.apresentar-se'], requer: [], alvos: ['arz.can.cumprimentar', 'arz.can.apresentar-se'],
    oportunidades: ['a fila do kušari do ʿAmm Sayyid', 'o Ḥasan pergunta de onde o jogador é'],
    retorno: ['a vizinha do pão responde ao السلام عليكم com وعليكم السلام', 'na volta, o ʿAmm Sayyid chama o jogador pelo nome'],
    fontes: [{ fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 1 · objetivo do tópico' }, { fonte: 'kallimni-bishweesh', secao: 'Módulo 1 · tópico 2 · objetivo do tópico' }] },
]

export const FICHAS_CAIRO: Record<string, Ficha> = { sayyid: AM_SAYYID }
export const PERCURSO_ARZ: Percurso = { lang: 'arz', unidades: UNIDADES_ARZ }
