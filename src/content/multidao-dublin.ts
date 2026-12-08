// Multidão de ambientação de Dublin (missão #674, t2): 3 figurantes leves para celular,
// usando corpos já existentes no acervo (`fig_estudante`, `fig_senhora`, `fig_turista`) em
// rotas caminháveis livres atravessando o Centro, a Ha'penny Bridge e a margem do Liffey.
import type { ConteudoMultidao } from '../core/multidao.ts'
import type { Vec } from '../core/types.ts'

export interface FiguranteDublinDef {
  id: string
  modelo: 'fig_estudante' | 'fig_senhora' | 'fig_turista'
  papel: 'passante' | 'cliente'
  rota: Vec[]
}

/** Os 3 figurantes de ambientação de Dublin (modelos já existentes em public/modelos/, zero 404). */
export const FIGURANTES_DUBLIN: readonly FiguranteDublinDef[] = [
  {
    id: 'dublin-fig-estudante',
    modelo: 'fig_estudante',
    papel: 'passante',
    rota: [{ x: 24, z: 24 }, { x: 6, z: 24 }, { x: 0, z: 0 }, { x: 0, z: -10.5 }, { x: 24, z: -38 }],
  },
  {
    id: 'dublin-fig-senhora',
    modelo: 'fig_senhora',
    papel: 'cliente',
    rota: [{ x: -18, z: -38 }, { x: -18, z: -16 }, { x: 0, z: -10.5 }, { x: 0, z: 11.5 }, { x: -12, z: 11.5 }],
  },
  {
    id: 'dublin-fig-turista',
    modelo: 'fig_turista',
    papel: 'passante',
    rota: [{ x: 6, z: 42 }, { x: 26, z: 45 }, { x: 42, z: 45 }, { x: 6, z: 32 }, { x: 0, z: 0 }],
  },
]

export const multidaoDublin: ConteudoMultidao = {
  pontos: [
    // Norte do Liffey: Connolly Station, Moore Street e Bachelors Walk
    { id: 'connolly-praca', at: { x: 22, z: -38 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'moore-norte', at: { x: -18, z: -38 }, serve: { cliente: ['olhar', 'pegar', 'cobrar'], passante: ['olhar'] } },
    { id: 'moore-sul', at: { x: -18, z: -18 }, serve: { cliente: ['olhar', 'cobrar'], passante: ['telefone'] } },
    { id: 'bachelors-walk', at: { x: 10, z: -10.5 }, serve: { passante: ['olhar', 'telefone'] } },
    // Travessia do Liffey pela Ha'penny Bridge
    { id: 'hapenny-norte', at: { x: 0, z: -8 }, serve: { passante: ['olhar'] } },
    { id: 'hapenny-sul', at: { x: 0, z: 8.5 }, serve: { passante: ['olhar', 'telefone'] } },
    // Sul do Liffey: Temple Bar, Trinity College, Grafton Street, St Stephen's Green e Merrion Square
    { id: 'temple-bar-rua', at: { x: -10, z: 11.5 }, serve: { cliente: ['beber', 'falar', 'ouvir'], passante: ['olhar'] } },
    { id: 'trinity-praca', at: { x: 24, z: 24 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'grafton-meio', at: { x: 6, z: 28 }, serve: { cliente: ['olhar', 'pegar'], passante: ['telefone', 'olhar'] } },
    { id: 'arcade-praca', at: { x: -1, z: 36 }, serve: { cliente: ['olhar', 'cobrar'], passante: ['olhar'] } },
    { id: 'stephens-green', at: { x: 2, z: 51 }, serve: { passante: ['olhar'], pombos: ['pegar', 'olhar'] } },
    { id: 'merrion-square', at: { x: 34, z: 45 }, serve: { passante: ['olhar', 'telefone'] } },
  ],
  voltaCiclistas: [],
  //          0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23
  porHora: [1, 0, 0, 0, 0, 0, 1, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 1, 1],
  extraFeira: 0,
  domingo: 0.85,
  ciclistas: 0,
  teto: 3,
}
