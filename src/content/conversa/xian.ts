// Xi'an (mandarim): exemplo de ficha e da primeira unidade para a conversa livre. Ids do currículo zh (src/content/curriculo/zh.ts).
// Ficha original do jogo. Xi'an já é jogável (xian.ts): o Lǎo Mǎ atende na loja de paomo da Beiyuanmen (xian-interiores.ts).
import type { Ficha, Percurso, Unidade } from '../../core/conversa/tipos.ts'

export const LAO_MA: Ficha = {
  id: 'laoma', nome: 'Lǎo Mǎ (老马)', cidade: 'xian', lang: 'zh',
  quem: 'Dono do 老马泡馍馆, 58 anos: serve 羊肉泡馍 na rua Beiyuanmen, no bairro muçulmano, a caminho da Torre do Tambor.',
  personalidade: 'Barulhento, generoso, orgulhoso do caldo. Testa o freguês com perguntas e ri alto quando acerta.',
  jeitoDeFalar: 'Frases curtíssimas, imperativas, com 吧 e 啊. Bate a concha no caldeirão quando quer dar ênfase. Repete devagar quando o outro trava.',
  cadencia: 'perguntador',
  humor: 'Faz piada com quem tem medo de pimenta.',
  gostos: ['pão partido bem miudinho', 'ópera de Shaanxi no rádio', 'freguês que come tudo'],
  opinioes: ['o 羊肉泡馍 da Beiyuanmen é o melhor da China', 'ròujiāmó é coisa do vizinho', 'pimenta é tempero, não castigo'],
  relacoes: ['a neta Xiǎo Yún faz a conta no celular', 'o vizinho do 肉夹馍 é rival e amigo'],
  fatos: ['Ferve o caldo de carneiro desde as cinco da manhã, há mais de 40 anos.', 'Cardápio: 羊肉泡馍 (paomo de carneiro), 牛肉泡馍 (de boi), 糖蒜 (alho doce).', 'Uma tigela custa 20 块; paga-se escaneando o QR (扫码).', 'O freguês parte o pão 馍 com os dedos (掰馍) antes do caldo.'],
  improvisavel: ['o que a neta aprontou', 'quantas tigelas de paomo já vendeu hoje', 'o tempo seco de Xi\'an'],
  desconhece: ['o Brasil (só sabe que tem futebol)', 'português'],
  curiosidades: ['se no Brasil tem pão no caldo assim', 'se o jogador aguenta pimenta'],
  motivo: 'Todo freguês novo é uma chance de provar que o paomo dele é o melhor do mundo.',
  rotina: { manha: 'acendendo o caldeirão e assando os 馍', tarde: 'pondo caldo nas tigelas sem parar para a fila do almoço', noite: 'limpando o balcão e ouvindo ópera no rádio' },
  objetos: [
    { orig: '泡馍', rom: 'pàomó', pt: 'pão partido no caldo', nota: '羊肉泡馍 = de carneiro.' },
    { orig: '碗', rom: 'wǎn', pt: 'tigela', nota: '一碗泡馍 = uma tigela de paomo.' },
    { orig: '辣子', rom: 'làzi', pt: 'pimenta (óleo de pimenta)', nota: 'Em Xi\'an se diz 辣子.' },
  ],
  encontros: [],
  // preco na carteira do herói (o mesmo cost da cena laoma_pago); o preço falado (20 块) está nos fatos.
  oferece: [{ item: 'paomo', preco: 300, pt: 'tigela de 羊肉泡馍', exige: ['zh.can.pedir-comida'] }],
  local: {
    saudacao: [{ orig: '你好！吃羊肉泡馍吗？', rom: 'Nǐ hǎo! Chī yángròu pàomó ma?', pt: 'Olá! Vai um paomo de carneiro?' }],
    retorno: [{ orig: '啊，你又来了！', rom: 'A, nǐ yòu lái le!', pt: 'Ah, você voltou!' }],
    obrigado: [{ orig: '不客气！', rom: 'Bú kèqi!', pt: 'De nada!' }],
    naoEntendi: [{ orig: '慢慢说。泡馍，pàomó。', rom: 'Mànmàn shuō. Pàomó, pàomó.', pt: 'Fala devagar. Paomo, pàomó.' }],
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
