// Xi'an (mandarim): exemplo de ficha e da primeira unidade para a conversa livre. Ids do currículo zh (src/content/curriculo/zh.ts).
// Ficha original do jogo; o Lǎo Mǎ é o morador `laoma` do quiosque em src/content/xian.ts (mesmo id; xian.test.ts confere).
import type { Ficha, Percurso, Unidade } from '../../core/conversa/tipos.ts'

export const LAO_MA: Ficha = {
  id: 'laoma', nome: 'Lǎo Mǎ (老马)', cidade: 'xian', lang: 'zh',
  quem: 'Mestre de macarrão puxado à mão, 58 anos, com uma portinha de 面 perto da Torre do Tambor.',
  personalidade: 'Barulhento, generoso, orgulhoso da massa. Testa o freguês com perguntas e ri alto quando acerta.',
  jeitoDeFalar: 'Frases curtíssimas, imperativas, com 吧 e 啊. Bate a massa no balcão quando quer dar ênfase. Repete devagar quando o outro trava.',
  cadencia: 'perguntador',
  humor: 'Faz piada com quem tem medo de pimenta.',
  gostos: ['massa bem esticada', 'ópera de Shaanxi no rádio', 'freguês que come tudo'],
  opinioes: ['面 de Xi\'an é o melhor da China', 'pimenta é tempero, não castigo'],
  relacoes: ['a neta Xiǎo Yún faz a conta no celular', 'o vizinho do 肉夹馍 é rival e amigo'],
  fatos: ['Puxa a massa na frente do freguês desde os 16 anos.', 'Cardápio: 面 (macarrão), 肉夹馍 (sanduíche de carne), 凉皮 (massa fria).', 'Uma tigela custa 15 块.'],
  improvisavel: ['o que a neta aprontou', 'quantas tigelas já vendeu hoje', 'o tempo seco de Xi\'an'],
  desconhece: ['o Brasil (só sabe que tem futebol)', 'português'],
  curiosidades: ['se no Brasil tem macarrão assim', 'se o jogador aguenta pimenta'],
  motivo: 'Todo freguês novo é uma chance de provar que o 面 dele é o melhor do mundo.',
  rotina: { manha: 'sovando a massa e cortando cebolinha', tarde: 'puxando macarrão sem parar para a fila do almoço', noite: 'limpando o balcão e ouvindo ópera no rádio' },
  objetos: [
    { orig: '面', rom: 'miàn', pt: 'macarrão', nota: 'Puxado à mão na hora.' },
    { orig: '碗', rom: 'wǎn', pt: 'tigela', nota: '一碗面 = uma tigela de macarrão.' },
    { orig: '辣子', rom: 'làzi', pt: 'pimenta (óleo de pimenta)', nota: 'Em Xi\'an se diz 辣子.' },
  ],
  encontros: [],
  oferece: [{ item: 'miàn', preco: 15, pt: 'tigela de 面', exige: ['zh.can.pedir-comida'] }],
  local: {
    saudacao: [{ orig: '你好！吃面吗？', rom: 'Nǐ hǎo! Chī miàn ma?', pt: 'Olá! Vai um macarrão?' }],
    retorno: [{ orig: '啊，你又来了！', rom: 'A, nǐ yòu lái le!', pt: 'Ah, você voltou!' }],
    obrigado: [{ orig: '不客气！', rom: 'Bú kèqi!', pt: 'De nada!' }],
    naoEntendi: [{ orig: '慢慢说。面，miàn。', rom: 'Mànmàn shuō. Miàn, miàn.', pt: 'Fala devagar. Macarrão, miàn.' }],
    outro: [{ orig: '好，好！', rom: 'Hǎo, hǎo!', pt: 'Tá bom, tá bom!' }],
    despedida: [{ orig: '再见！明天再来吧！', rom: 'Zàijiàn! Míngtiān zài lái ba!', pt: 'Tchau! Volta amanhã!' }],
    pergunta: [{ orig: '你要辣子吗？', rom: 'Nǐ yào làzi ma?', pt: 'Quer pimenta?' }],
  },
}

export const UNIDADES_ZH: Unidade[] = [
  { id: 'zh-a1-01', lang: 'zh', nivel: 'A1', ordem: 1, npc: 'laoma', titulo: 'Uma tigela, por favor', objetivo: 'cumprimentar e pedir comida num balcão',
    can: ['zh.can.cumprimentar', 'zh.can.pedir-comida'], requer: [], alvos: ['zh.can.cumprimentar', 'zh.can.pedir-comida'],
    oportunidades: ['a fila do almoço no balcão do Lǎo Mǎ', 'a neta pergunta se é para viagem (打包)'],
    retorno: ['o vizinho do 肉夹馍 espera o mesmo 我要… e devolve com outro classificador', 'na volta, o Lǎo Mǎ já pergunta 还是一碗面吗？'],
    fontes: [{ fonte: 'tiyan-shenghuo', secao: 'Lição 1 (Hello)' }, { fonte: 'tiyan-shenghuo', secao: 'Lição 4 (I\'d like a fried diced chicken with peanuts)' }] },
]

export const FICHAS_XIAN: Record<string, Ficha> = { laoma: LAO_MA }
export const PERCURSO_ZH: Percurso = { lang: 'zh', unidades: UNIDADES_ZH }
