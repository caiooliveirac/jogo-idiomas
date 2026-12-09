// Instância de Strasbourg da tarefa « comprar pão e conferir o troco » (molde neutro `padaria-troco-a1`).
// Só dados: o motor (src/core/conversa/tarefa.ts) lê este objeto; aqui não há regra de jogo.
// Preços da ficha da Madame Roux: croissant 1,20 €, pain de campagne 1,50 €. Pago 5,00 € → troco certo 1,10 €.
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

export interface InstanciaTarefaStrasbourg {
  id: string
  moldeId: 'padaria-troco-a1'
  unidadeId: string
  cidade: 'strasbourg'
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
  /** Reclamações de troco que contam, em francês A1. */
  alternativasValidas: Fala[]
  fazer: { npc: string; fala: Fala }
  falasObstaculo: { abertura: Fala; respostaPreco: Fala; reformulaPedido: Fala; reformulaTroco: Fala }
  premios: Record<QualidadeTarefa, PremioTarefa>
  reencontro: ReencontroTarefa[]
}

const COMPLETA = 'Je voudrais deux croissants et un pain, s’il vous plaît.'
const CURTA = 'Deux croissants, s’il vous plaît.'
const MINIMA = 'Deux, s’il vous plaît.'
const PRECO = 'Combien ça coûte ?'
const TROCO = 'Ce n’est pas juste.'

export const STRASBOURG_PADARIA_TROCO_A1: InstanciaTarefaStrasbourg = {
  id: 'strasbourg-padaria-troco-a1',
  moldeId: 'padaria-troco-a1',
  unidadeId: 'fr-a1-03',
  cidade: 'strasbourg',
  nivel: 'A1',
  lugar: 'Boulangerie Roux, Place de la Cathédrale',
  mentor: 'lucie',
  obstaculo: 'roux',
  ganchoNpc: 'bastien',
  can: ['fr.can.pedir-comida', 'fr.can.preco', 'fr.can.comprar-alimentos'],
  objetivoObservavel: 'Pedir 2 croissants e 1 pain de campagne, entregar os 5 € do Bastien e fazer a Madame Roux corrigir o troco de 0,60 € para 1,10 €.',
  pedido: {
    linhas: [
      { item: 'croissant', qtd: 2, precoCentavos: 120 },
      { item: 'pain', qtd: 1, precoCentavos: 150 },
    ],
    totalCentavos: 390,
    pagoCentavos: 500,
    trocoCertoCentavos: 110,
    trocoErradoCentavos: 60,
  },
  gancho: {
    npc: 'bastien',
    situacao: 'O Bastien passa cedo na padaria, a caminho dos apóstolos ao meio-dia e meia, e pede para comprar no lugar dele: 2 croissants e 1 pain de campagne. Entrega 5 €.',
    fala: f('Deux croissants et un pain, s’il vous plaît. C’est cinq.', 'Dois croissants e um pão, por favor. São cinco euros.'),
  },
  mentorEnsina: {
    npc: 'lucie',
    expressoes: [
      { papel: 'completa', itens: ['fr.can.pedir-comida', 'fr.lex.croissant', 'fr.lex.pain', 'fr.gram.querer'], fala: f(COMPLETA, 'Eu queria dois croissants e um pão, por favor.') },
      { papel: 'curta', itens: ['fr.can.pedir-comida', 'fr.lex.croissant'], fala: f(CURTA, 'Dois croissants, por favor.') },
      { papel: 'minima', itens: ['fr.can.pedir-comida'], fala: f(MINIMA, 'Dois, por favor.') },
      { papel: 'preco', itens: ['fr.can.preco'], fala: f(PRECO, 'Quanto custa?') },
      { papel: 'troco', itens: ['fr.can.preco'], fala: f(TROCO, 'Não está certo.') },
      { papel: 'extra', itens: ['fr.can.pedir-comida', 'fr.lex.pain'], fala: f('Un pain, s’il vous plaît.', 'Um pão, por favor.') },
      { papel: 'troco', itens: ['fr.can.preco'], fala: f('Ce n’est pas bon.', 'Não está bom.') },
      { papel: 'preco', itens: ['fr.can.preco'], fala: f('Ça fait combien ?', 'Quanto dá?') },
      { papel: 'extra', itens: ['fr.can.pedir-comida', 'fr.lex.pain'], fala: f('Et un pain, s’il vous plaît.', 'E um pão, por favor.') },
    ],
  },
  rotas: {
    completa: {
      id: 'completa',
      qualidade: 'sozinho',
      fala: f(COMPLETA, 'Eu queria dois croissants e um pão, por favor.'),
      fechamento: {
        disse: COMPLETA,
        nativo: f(COMPLETA, 'Eu queria dois croissants e um pão, por favor.'),
        tambem: f('Deux croissants et un pain, s’il vous plaît.', 'Dois croissants e um pão, por favor.'),
      },
    },
    curta: {
      id: 'curta',
      qualidade: 'comAjuda',
      fala: f(CURTA, 'Dois croissants, por favor.'),
      fechamento: {
        disse: CURTA,
        nativo: f(COMPLETA, 'Eu queria dois croissants e um pão, por favor.'),
        tambem: f('Un pain et deux croissants, s’il vous plaît.', 'Um pão e dois croissants, por favor.'),
      },
    },
    minima: {
      id: 'minima',
      qualidade: 'semNotar',
      apontar: true,
      fala: f(MINIMA, 'Dois, por favor.'),
      fechamento: {
        disse: MINIMA,
        nativo: f(COMPLETA, 'Eu queria dois croissants e um pão, por favor.'),
        tambem: f(CURTA, 'Dois croissants, por favor.'),
      },
    },
  },
  alternativasValidas: [
    f(TROCO, 'Não está certo.'),
    f('Ce n’est pas bon.', 'Não está bom.'),
    f('Non, ce n’est pas juste.', 'Não, não está certo.'),
    f('Ce n’est pas ça.', 'Não é isso.'),
  ],
  fazer: {
    npc: 'roux',
    fala: f('Voilà. 0,60 €.', 'Aqui. 0,60 €.'),
  },
  falasObstaculo: {
    abertura: f('Bonjour ! Vous désirez ?', 'Bom dia! O que deseja?'),
    respostaPreco: f('Ça fait 3,90 €.', 'São 3,90 €.'),
    reformulaPedido: f('Deux croissants et un pain ?', 'Dois croissants e um pão?'),
    reformulaTroco: f('C’est juste ?', 'Está certo?'),
  },
  premios: {
    sozinho: {
      qualidade: 'sozinho',
      texto: 'A Madame Roux pede desculpas, devolve o troco certo (1,10 €) e oferece um bredele.',
      fala: f('Pardon ! Voilà : 1,10 €. Et un bredele.', 'Desculpe! Aqui: 1,10 €. E um bredele.'),
      item: 'bredele-roux',
      trocoCentavos: 110,
    },
    comAjuda: {
      qualidade: 'comAjuda',
      texto: 'A Madame Roux só corrige o troco para 1,10 €.',
      fala: f('Pardon ! Voilà : 1,10 €.', 'Desculpe! Aqui: 1,10 €.'),
      trocoCentavos: 110,
    },
    semNotar: {
      qualidade: 'semNotar',
      texto: 'O Bastien confere as moedas depois e comenta que o troco não está certo.',
      fala: f('Ce n’est pas juste. C’est 1,10.', 'Não está certo. É 1,10 €.'),
      comenta: 'bastien',
      trocoCentavos: 60,
    },
  },
  reencontro: [
    {
      npc: 'lucie',
      situacao: 'Na winstub em frente à padaria, a Lucie pergunta o preço do pão da Madame Roux.',
      fala: f('Combien ça coûte, un pain ?', 'Quanto custa um pão?'),
      expressao: 'fr.can.preco',
    },
    {
      npc: 'colette',
      situacao: 'Na banca de frutas, dois quilos a 2 € dariam 4 €; a Colette diz cinco.',
      fala: f('Deux kilos de pommes. Ça fait combien ? Cinq.', 'Dois quilos de maçãs. Quanto dá? Cinco.'),
      expressao: 'fr.can.preco',
    },
    {
      npc: 'etienne',
      situacao: 'O Étienne, a caminho da banca da Colette, pergunta quanto custa o pão da praça.',
      fala: f('Ça fait combien, un pain ?', 'Quanto dá um pão?'),
      expressao: 'fr.can.preco',
    },
  ],
}

export const TAREFAS_STRASBOURG: InstanciaTarefaStrasbourg[] = [STRASBOURG_PADARIA_TROCO_A1]
