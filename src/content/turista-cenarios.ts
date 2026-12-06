// Cenários curados da `main` para o simulador do turista do primeiro botão (issue #49 / #50).
// Só dados: toda a execução e o isolamento de gabarito vivem em `src/core/turista.ts`.
import type { CenarioCuradoDados } from '../core/turista.ts'

export const CENARIOS_CURADOS: readonly CenarioCuradoDados[] = [
  {
    id: 'curado-freiburg-lena',
    titulo: 'Freiburg · Lena (resgate seguindo pista sem gabarito)',
    cidade: 'freiburg',
    npc: 'lena',
    nomeNpc: 'Lena',
    flagsConclusao: ['devolvido'],
    flagsInicio: ['ajudando'],
    dependeDePista: false,
    descricao: 'Lê a pista da Lena, escolhe ajudar pelo texto visível, segue rumo à placa Martinstor e resgata o barco em movimento.',
    regrasDialogo: [
      { quandoFalaContem: ['Ich bin Lena', 'neu hier'], escolherTextoContem: 'gerade angekommen' },
      { quandoFalaContem: ['Ich bin Lena'], escolherTextoContem: 'Hallo, Lena' },
      { quandoFalaContem: ['Ich heiße Lena'], escolherTextoContem: 'Freut mich, Lena' },
      { quandoFalaContem: ['Boot'], escolherTextoContem: 'Ich hole es' },
      { quandoFalaContem: ['Schiffle'], escolherTextoContem: 'laufe hinterher' },
    ],
    exploracao: {
      tipo: 'resgatar-barco-em-movimento',
      placaDestino: 'Martinstor',
      pistasDirecao: ['Martinstor', 'Kaufhaus', 'links'],
    },
  },
  {
    id: 'curado-freiburg-hug',
    titulo: 'Freiburg · Frau Hug (produção livre lendo disponibilidade no balcão)',
    cidade: 'freiburg',
    npc: 'hug',
    nomeNpc: 'Frau Hug',
    flagsConclusao: ['padaria'],
    flagsInicio: [],
    dependeDePista: false,
    descricao: 'Lê a fala visível do balcão (estoque de Brezel/Laugenstangen em B1, Tüte/Beutel e preço) e responde por produção própria.',
    regrasDialogo: [
      { quandoFalaContem: ['Beutel'], dizerTexto: 'Ich hätte gern eine Tüte.', entrada: 'escrita' },
      { quandoFalaContem: ['Möchten Sie eine Tüte'], dizerTexto: 'Ja, eine Tüte bitte.', entrada: 'escrita' },
      { quandoFalaContem: ['Ein Euro, bitte'], dizerTexto: 'Das ist ein Euro.', entrada: 'escrita' },
      { quandoFalaContem: ['gratis'], dizerTexto: 'Vielen Dank!', entrada: 'escrita' },
      { quandoFalaContem: ['Laugenstangen'], dizerTexto: 'Ich hätte gern eine Laugenstange.', entrada: 'escrita' },
      { quandoFalaContem: ['Eine Brezel'], dizerTexto: 'Ich möchte eine Brezel.', entrada: 'escrita' },
      { quandoFalaContem: ['Was darf'], dizerTexto: 'Ich möchte eine Brezel.', entrada: 'escrita' },
    ],
  },
]
