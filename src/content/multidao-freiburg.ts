// Quem anda pela Münsterplatz sem falar com o jogador: onde para, o que faz e quantos por hora.
// Dados puros; o motor é src/core/multidao.ts. Feira = seg–sáb 7–14h (src/core/relogio.ts).
import type { ConteudoMultidao } from '../core/multidao.ts'

export const multidaoFreiburg: ConteudoMultidao = {
  pontos: [
    // feira: freguês olhando, escolhendo, pagando — `olharPara` é a barraca de verdade (freiburg-mapa.ts)
    { id: 'barraca1', at: { x: -30, z: 3 }, feira: true, lugar: 'barraca', olharPara: { x: -30, z: 0 }, serve: { cliente: ['olhar', 'pegar', 'cobrar'], passante: ['olhar'] } },
    { id: 'barraca2', at: { x: -21, z: 6 }, feira: true, lugar: 'barraca', olharPara: { x: -21, z: 3 }, serve: { cliente: ['olhar', 'pegar', 'cobrar'] } },
    { id: 'barraca3', at: { x: 9, z: 7.5 }, feira: true, lugar: 'barraca', olharPara: { x: 9, z: 4.5 }, serve: { cliente: ['ouvir', 'cobrar', 'beber'] } },
    { id: 'barraca4', at: { x: 16.5, z: 7.5 }, feira: true, lugar: 'barraca', olharPara: { x: 16.5, z: 4.5 }, serve: { cliente: ['pegar', 'cobrar', 'olhar'] } },
    { id: 'barraca6', at: { x: -12, z: 6.5 }, feira: true, lugar: 'barraca', olharPara: { x: -12, z: 3.75 }, serve: { cliente: ['olhar', 'falar'], passante: ['olhar'] } },
    // praça e Fischbrunnen: crianças brincam, pombos e quem joga milho olham para a fonte (27, 6)
    { id: 'fonte', at: { x: 27, z: 9.5 }, lugar: 'fonte', olharPara: { x: 27, z: 6 }, serve: { brincando: ['pularCorda', 'brincar', 'chutar'], pombos: ['pegar', 'olhar'], passante: ['olhar', 'beber'] } },
    { id: 'praca-oeste', at: { x: -34, z: 10 }, lugar: 'praca', olharPara: { x: -30, z: 0 }, serve: { brincando: ['chutar', 'brincar'], pombos: ['pegar'], passante: ['telefone', 'olhar'] } },
    // Bächle (água em z 16.5), portas e marcos: gente de passagem, foto, telefone, conversa
    { id: 'baechle', at: { x: 6, z: 14 }, lugar: 'baechle', olharPara: { x: 6, z: 16.5 }, serve: { passante: ['olhar', 'telefone'], brincando: ['agachar', 'brincar'] } },
    { id: 'padaria', at: { x: -6, z: 21 }, lugar: 'padaria', olharPara: { x: -6, z: 22.5 }, serve: { passante: ['olhar'], cliente: ['ouvir', 'cobrar'] } },
    { id: 'muenster', at: { x: 3, z: -2 }, lugar: 'marco', olharPara: { x: 3, z: -3.75 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'kaufhaus', at: { x: -31.5, z: 18.5 }, lugar: 'marco', olharPara: { x: -31.5, z: 21 }, serve: { passante: ['olhar', 'telefone', 'beber'] } },
    { id: 'weinstube', at: { x: -14, z: 30.7 }, lugar: 'weinstube', olharPara: { x: -9, z: 31.75 }, serve: { passante: ['beber', 'falar'] } },
    { id: 'martinstor', at: { x: -17, z: 42 }, lugar: 'marco', olharPara: { x: -17.25, z: 45.75 }, serve: { passante: ['olhar'] } },
    { id: 'schwabentor', at: { x: 56, z: 16.5 }, lugar: 'marco', olharPara: { x: 63, z: 16.5 }, serve: { passante: ['olhar', 'telefone'] } },
    { id: 'kornhaus', at: { x: -12, z: -35 }, lugar: 'marco', olharPara: { x: -12, z: -37.5 }, serve: { passante: ['olhar'] } },
  ],
  // pela frente da feira (z −2,5) e de volta junto ao Bächle (z 11), virando nas pontas da praça
  voltaCiclistas: [{ x: -45, z: -2.5 }, { x: 0, z: -2.5 }, { x: 42, z: -2.5 }, { x: 46, z: 4 }, { x: 42, z: 11 }, { x: 0, z: 11 }, { x: -42, z: 11 }, { x: -47, z: 4 }],
  //          0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23
  porHora: [1, 1, 0, 0, 0, 1, 2, 5, 7, 8, 9, 10, 10, 9, 8, 8, 9, 10, 9, 7, 6, 4, 3, 2],
  extraFeira: 4,
  domingo: 0.6,
  ciclistas: 2,
  teto: 14,
}
