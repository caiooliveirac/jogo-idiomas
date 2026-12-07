// Quem anda pela Shari' al-Muizz sem falar com o jogador: onde para, o que faz e quantos por hora.
// Dados puros; o motor é src/core/multidao.ts (mesmos corpos e clipes do acervo, nada de modelo novo).
// Sem feira de Freiburg, sem ciclistas (rua de pedestres) e teto leve para o celular.
// Pontos na calçada (|x| ≤ 4), fora das portas e a mais de 2,6 m dos moradores (Ḥasan e ʿAmm Sayyid).
import type { ConteudoMultidao } from '../core/multidao.ts'

export const multidaoCairo: ConteudoMultidao = {
  pontos: [
    // estação e começo da rua: quem chega olha, telefona
    { id: 'estacao', at: { x: -2.5, z: 25 }, serve: { passante: ['olhar', 'telefone'] } },
    // calçada da ahwa: freguês de pé tomando chá, conversa
    { id: 'ahwa-calcada', at: { x: -3.6, z: 0.4 }, serve: { cliente: ['beber', 'ouvir', 'falar'], passante: ['beber'] } },
    { id: 'lojas-leste', at: { x: 3.6, z: 8 }, serve: { cliente: ['olhar', 'pegar', 'cobrar'], passante: ['olhar'] } },
    // Bayn al-Qasrayn: diante do Complexo de Qalawun, foto e olhar para cima
    { id: 'qalawun', at: { x: -3.8, z: -16 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'qalawun-norte', at: { x: -3.8, z: -26 }, serve: { passante: ['olhar'] } },
    { id: 'meio-da-rua', at: { x: 1.5, z: -12 }, serve: { passante: ['telefone', 'olhar'], brincando: ['chutar', 'brincar'] } },
    // sabil-kuttab de Katkhuda e o arco no fim do trecho
    { id: 'katkhuda', at: { x: 3.4, z: -40 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'arco', at: { x: -1.5, z: -48 }, serve: { passante: ['olhar'] } },
  ],
  voltaCiclistas: [],
  //          0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23
  porHora: [2, 1, 1, 0, 0, 0, 1, 2, 3, 4, 5, 5, 5, 5, 4, 4, 5, 6, 7, 8, 8, 7, 5, 3],
  extraFeira: 0,
  domingo: 0.9,
  ciclistas: 0,
  teto: 8,
}
