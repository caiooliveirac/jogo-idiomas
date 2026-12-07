// Quem anda pela Beiyuanmen (北院门) sem falar com o jogador: clientes nas lojas, gente a caminho da Mesquita e
// da Torre do Tambor. Dados puros; o motor é src/core/multidao.ts (mesmos corpos e rigs dos figurantes de Freiburg).
// Sem ciclistas: a rua é de pedestres. Sem feira: `feira` é a de Freiburg (seg–sáb); aqui a rua é cheia todo dia.
import type { ConteudoMultidao } from '../core/multidao.ts'

export const multidaoXian: ConteudoMultidao = {
  pontos: [
    // balcões das lojas: freguês olha, aponta, paga pelo celular
    { id: 'paomo', at: { x: 2.6, z: 2.2 }, serve: { cliente: ['olhar', 'cobrar', 'ouvir'], passante: ['olhar'] } },
    { id: 'loja-oeste-1', at: { x: -2.8, z: 18.5 }, serve: { cliente: ['olhar', 'pegar', 'cobrar'] } },
    { id: 'loja-oeste-2', at: { x: -2.8, z: 4.5 }, serve: { cliente: ['pegar', 'cobrar'], passante: ['olhar'] } },
    { id: 'loja-leste-1', at: { x: 2.8, z: 18.5 }, serve: { cliente: ['olhar', 'cobrar'] } },
    { id: 'loja-leste-2', at: { x: 2.8, z: -9.5 }, serve: { cliente: ['olhar', 'pegar'], passante: ['telefone'] } },
    // rua: passagem, foto, telefone
    { id: 'rua-sul', at: { x: 1, z: 26 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'rua-meio', at: { x: -1, z: 10 }, serve: { passante: ['olhar', 'beber'], brincando: ['brincar'] } },
    { id: 'rua-norte', at: { x: 1.5, z: -4 }, serve: { passante: ['telefone', 'falar'] } },
    // viela 化觉巷 e portal da Mesquita
    { id: 'viela', at: { x: -10, z: -8 }, serve: { passante: ['olhar', 'falar'] } },
    { id: 'mesquita', at: { x: -16.5, z: -7.5 }, serve: { passante: ['olhar'] } },
    // diante da Torre do Tambor
    { id: 'gulou-oeste', at: { x: -2.5, z: -21 }, serve: { passante: ['olhar', 'telefone'], brincando: ['chutar', 'brincar'] } },
    { id: 'gulou-leste', at: { x: 2.5, z: -21.5 }, serve: { passante: ['olhar'], pombos: ['pegar', 'olhar'] } },
    // banco do sul da rua: o velho que dá migalha aos pardais enquanto espera
    { id: 'banco-sul', at: { x: -2.6, z: 24 }, serve: { pombos: ['pegar'], passante: ['olhar'] } },
  ],
  voltaCiclistas: [],
  //          0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23
  porHora: [1, 0, 0, 0, 0, 1, 2, 4, 6, 7, 8, 9, 10, 9, 8, 8, 9, 10, 11, 11, 10, 8, 5, 3],
  extraFeira: 0,
  domingo: 1,
  ciclistas: 0,
  teto: 12,
}
