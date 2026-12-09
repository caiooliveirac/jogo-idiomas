// Instância de Freiburg da tarefa « comprar pão e conferir o troco » (molde neutro `padaria-troco-a1`).
// Só dados: o motor (`src/core/conversa/tarefa.ts`) lê este objeto; aqui não há regra de jogo.
// Preços da ficha da Frau Hug: Brezel 1,10 €, Nusszopf 2,20 €. Pago 5,00 € → total 4,40 € → troco certo 0,60 €.
import type { Fala } from '../core/conversa/tipos.ts'

const f = (orig: string, pt: string): Fala => ({ orig, rom: '', pt })

export type QualidadeTarefa = 'sozinho' | 'comAjuda' | 'semNotar'
export type RotaId = 'completa' | 'curta' | 'minima'

export interface ExpressaoEnsinada {
  /** Ids do currículo que esta frase pratica (têm de existir e de casar na frase). */
  itens: string[]
  papel: 'completa' | 'curta' | 'minima' | 'preco' | 'troco' | 'extra'
  fala: Fala
}

export interface FechamentoTarefa {
  /** O que o jogador disse, para o caderno. */
  disse: string
  /** O que um nativo diria. */
  nativo: Fala
  /** Outra forma que também serve. */
  tambem: Fala
}

export interface RotaTarefa {
  id: RotaId
  fala: Fala
  /** Rota mínima: apontar o produto e dizer uma palavra. O jogo completa o pedido. */
  apontar?: boolean
  /** Qualidade que esta rota demonstra quando chega ao fim (prêmio distinto). */
  qualidade: QualidadeTarefa
  fechamento: FechamentoTarefa
}

export interface PremioTarefa {
  qualidade: QualidadeTarefa
  /** Consequência em português, decidida pelo jogo. */
  texto: string
  fala: Fala
  /** Item de cortesia; só na rota sozinho. */
  item?: string
  /** Troco que fica na mão do jogador, em centavos. */
  trocoCentavos: number
  /** Morador que confere depois, quando o jogador não nota. */
  comenta?: string
}

export interface ReencontroTarefa {
  npc: string
  situacao: string
  fala: Fala
  /** Item do currículo que volta na boca deste morador. */
  expressao: string
}

export interface InstanciaTarefaFreiburg {
  id: string
  moldeId: 'padaria-troco-a1'
  unidadeId: string
  cidade: 'freiburg'
  nivel: 'A1'
  lugar: string
  mentor: string
  /** Quem tem o obstáculo (devolve o troco errado). */
  obstaculo: string
  /** Quem pede a compra no gancho. */
  ganchoNpc: string
  can: string[]
  objetivoObservavel: string
  pedido: {
    linhas: { item: string; qtd: number; precoCentavos: number }[]
    totalCentavos: number
    pagoCentavos: number
    trocoCertoCentavos: number
    trocoErradoCentavos: number
  }
  gancho: { npc: string; situacao: string; fala: Fala }
  mentorEnsina: { npc: string; expressoes: ExpressaoEnsinada[] }
  rotas: Record<RotaId, RotaTarefa>
  /** Reclamações de troco que contam, em alemão A1. */
  alternativasValidas: Fala[]
  fazer: { npc: string; fala: Fala }
  falasObstaculo: { abertura: Fala; respostaPreco: Fala; reformulaPedido: Fala; reformulaTroco: Fala }
  premios: Record<QualidadeTarefa, PremioTarefa>
  reencontro: ReencontroTarefa[]
}

const COMPLETA = 'Ich hätte gern zwei Brezeln und einen Nusszopf.'
const CURTA = 'Zwei Brezeln, bitte.'
const MINIMA = 'Zwei, bitte.'
const PRECO = 'Was kostet das?'
const TROCO = 'Das stimmt nicht.'

export const FREIBURG_PADARIA_TROCO_A1: InstanciaTarefaFreiburg = {
  id: 'freiburg-padaria-troco-a1',
  moldeId: 'padaria-troco-a1',
  unidadeId: 'de-a1-04',
  cidade: 'freiburg',
  nivel: 'A1',
  lugar: 'Bäckerei Hug, Münsterplatz',
  mentor: 'nico',
  obstaculo: 'hug',
  ganchoNpc: 'sommer',
  can: ['de.can.fazer-compras-de-alimentos', 'de.can.pedir-comida-e-bebida', 'de.can.pagar-e-pedir-a-conta'],
  objetivoObservavel: 'Pedir 2 Brezeln e 1 Nusszopf na Bäckerei Hug, entregar os 5,00 € da Frau Sommer e fazer a Frau Hug corrigir o troco de 0,20 € para 0,60 €.',
  pedido: {
    linhas: [
      { item: 'brezel', qtd: 2, precoCentavos: 110 },
      { item: 'nusszopf', qtd: 1, precoCentavos: 220 },
    ],
    totalCentavos: 440,
    pagoCentavos: 500,
    trocoCertoCentavos: 60,
    trocoErradoCentavos: 20,
  },
  gancho: {
    npc: 'sommer',
    situacao: 'Na oficina atrás do Münster, a Frau Sommer está com um relógio antigo aberto na bancada e não pode largar as peças. Ela pede para buscar 2 Brezeln e 1 Nusszopf na Bäckerei Hug (total 4,40 €) e entrega 5,00 € (troco certo: 0,60 €).',
    fala: f('Bitte: zwei Brezeln und einen Nusszopf. Hier sind fünf Euro.', 'Por favor: dois pretzels e uma trança de nozes. Aqui estão cinco euros.'),
  },
  mentorEnsina: {
    npc: 'nico',
    expressoes: [
      { papel: 'completa', itens: ['de.can.pedir-comida-e-bebida', 'de.lex.Brezel', 'de.lex.Nusszopf'], fala: f(COMPLETA, 'Eu gostaria de dois pretzels e uma trança de nozes.') },
      { papel: 'curta', itens: ['de.can.fazer-compras-de-alimentos', 'de.lex.Brezel'], fala: f(CURTA, 'Dois pretzels, por favor.') },
      { papel: 'minima', itens: ['de.can.fazer-compras-de-alimentos'], fala: f(MINIMA, 'Dois, por favor.') },
      { papel: 'preco', itens: ['de.can.fazer-compras-de-alimentos'], fala: f(PRECO, 'Quanto custa isso?') },
      { papel: 'troco', itens: ['de.can.pagar-e-pedir-a-conta'], fala: f(TROCO, 'Isso não está certo.') },
      { papel: 'extra', itens: ['de.can.fazer-compras-de-alimentos', 'de.lex.Nusszopf'], fala: f('Einen Nusszopf, bitte.', 'Uma trança de nozes, por favor.') },
      { papel: 'troco', itens: ['de.can.pagar-e-pedir-a-conta'], fala: f('Das ist nicht richtig.', 'Isso não está certo.') },
      { papel: 'preco', itens: ['de.can.fazer-compras-de-alimentos'], fala: f('Wie viel kostet das?', 'Quanto custa isso?') },
      { papel: 'troco', itens: ['de.can.marcar-compromisso-e-desculpar-se', 'de.can.pagar-e-pedir-a-conta'], fala: f('Entschuldigung, noch vierzig Cent, bitte.', 'Com licença, mais quarenta centavos, por favor.') },
      { papel: 'extra', itens: ['de.can.conversar-a-mesa'], fala: f('Danke schön!', 'Muito obrigado!') },
    ],
  },
  rotas: {
    completa: {
      id: 'completa',
      qualidade: 'sozinho',
      fala: f(COMPLETA, 'Eu gostaria de dois pretzels e uma trança de nozes.'),
      fechamento: {
        disse: COMPLETA,
        nativo: f(COMPLETA, 'Eu gostaria de dois pretzels e uma trança de nozes.'),
        tambem: f('Ich möchte zwei Brezeln und einen Nusszopf, bitte.', 'Eu quero dois pretzels e uma trança de nozes, por favor.'),
      },
    },
    curta: {
      id: 'curta',
      qualidade: 'comAjuda',
      fala: f(CURTA, 'Dois pretzels, por favor.'),
      fechamento: {
        disse: CURTA,
        nativo: f(COMPLETA, 'Eu gostaria de dois pretzels e uma trança de nozes.'),
        tambem: f('Zwei Brezeln und einen Nusszopf, bitte.', 'Dois pretzels e uma trança de nozes, por favor.'),
      },
    },
    minima: {
      id: 'minima',
      qualidade: 'semNotar',
      apontar: true,
      fala: f(MINIMA, 'Dois, por favor.'),
      fechamento: {
        disse: MINIMA,
        nativo: f(COMPLETA, 'Eu gostaria de dois pretzels e uma trança de nozes.'),
        tambem: f(CURTA, 'Dois pretzels, por favor.'),
      },
    },
  },
  alternativasValidas: [
    f(TROCO, 'Isso não está certo.'),
    f('Das ist nicht richtig.', 'Isso não está certo.'),
    f('Das ist falsch.', 'Isso está errado.'),
    f('Entschuldigung, das stimmt nicht.', 'Com licença, isso não está certo.'),
    f('Entschuldigung, noch vierzig Cent, bitte.', 'Com licença, mais quarenta centavos, por favor.'),
  ],
  fazer: {
    npc: 'hug',
    fala: f('Bitte schön! Und 0,20 € zurück.', 'Aqui está! E 0,20 € de troco.'),
  },
  falasObstaculo: {
    abertura: f('Guten Tag! Was möchten Sie?', 'Bom dia! O que deseja?'),
    respostaPreco: f('Das macht 4,40 €.', 'São 4,40 €.'),
    reformulaPedido: f('Zwei Brezeln und einen Nusszopf?', 'Dois pretzels e um pão de nozes?'),
    reformulaTroco: f('Stimmt das?', 'Está certo?'),
  },
  premios: {
    sozinho: {
      qualidade: 'sozinho',
      texto: 'A Frau Hug pede desculpas, devolve o troco certo (0,60 €) e oferece um biscoito artesanal da padaria.',
      fala: f('Entschuldigung! Hier sind 0,60 € zurück. Und ein Keks für Sie!', 'Desculpe! Aqui estão 0,60 € de troco. E um biscoito para o senhor!'),
      item: 'keks-hug',
      trocoCentavos: 60,
    },
    comAjuda: {
      qualidade: 'comAjuda',
      texto: 'A Frau Hug só corrige o troco para 0,60 €.',
      fala: f('Entschuldigung! Hier sind 0,60 € zurück.', 'Desculpe! Aqui estão 0,60 € de troco.'),
      trocoCentavos: 60,
    },
    semNotar: {
      qualidade: 'semNotar',
      texto: 'Na volta à oficina, a Frau Sommer confere as moedas e comenta com leveza que faltaram quarenta centavos.',
      fala: f('0,20 €? Das stimmt nicht. Es sind 0,60 €.', '0,20 €? Não está certo. São 0,60 €.'),
      comenta: 'sommer',
      trocoCentavos: 20,
    },
  },
  reencontro: [
    {
      npc: 'nico',
      situacao: 'Na bicicleta de café no meio da Münsterplatz, o Nico pergunta o preço do pão hoje.',
      fala: f('Hallo! Was kostet ein Brot heute?', 'Oi! Quanto custa um pão hoje?'),
      expressao: 'de.can.fazer-compras-de-alimentos',
    },
    {
      npc: 'yilmaz',
      situacao: 'Na banca do Münstermarkt, duas maçãs (1,20 €) e duas peras (1,40 €) dão 2,60 €, mas a Frau Yilmaz erra a conta e cobra 3,60 €.',
      fala: f('Zwei Äpfel und zwei Birnen. Was kostet das? Drei Euro sechzig.', 'Duas maçãs e duas peras. Quanto custa isso? Três euros e sessenta.'),
      expressao: 'de.can.fazer-compras-de-alimentos',
    },
    {
      npc: 'sommer',
      situacao: 'Na oficina atrás do Münster, a Frau Sommer pergunta o preço do pão e lembra de conferir o troco.',
      fala: f('Wie viel kostet das Brot? Das Geld zurück ist wichtig.', 'Quanto custa o pão? O troco é importante.'),
      expressao: 'de.can.fazer-compras-de-alimentos',
    },
  ],
}

export const TAREFAS_FREIBURG: InstanciaTarefaFreiburg[] = [FREIBURG_PADARIA_TROCO_A1]
