// Liga o motor de comportamento (gestos abstratos) aos clipes de cada modelo.
import type { Atividade, Gesto, Perfil } from '../core/comportamento.ts'
import { corposFigurantes } from '../content/elenco.ts'
import type { Ator } from './modelo.ts'

const LOCOMOVE: Gesto[] = ['andar', 'apressado', 'correr', 'saltitar', 'carregar']
/** Quando o modelo não tem o gesto pedido, usa o parente mais próximo. */
const RESERVA: Partial<Record<Gesto, Gesto>> = {
  apressado: 'andar', saltitar: 'correr', correr: 'andar',
  olhar: 'ocioso', espreguicar: 'olhar', cocar: 'olhar', balancar: 'ocioso',
  concordar: 'falar', ombros: 'falar', negar: 'falar', cintura: 'falar', ouvir: 'ocioso', falar: 'acenar',
  comemorar: 'acenar', socorro: 'acenar', pular: 'comemorar', brincar: 'pular', birra: 'negar',
  arrumar: 'pegar', pegar: 'ocioso', cobrar: 'falar', virarEsq: 'ocioso', virarDir: 'ocioso', acenar: 'ocioso',
  telefone: 'falar', beber: 'ocioso', brindar: 'comemorar', inspecionar: 'olhar', apregoar: 'falar', carregar: 'andar',
  cansado: 'ocioso', sentarChao: 'ocioso', pularCorda: 'brincar', chutar: 'brincar', agachar: 'pegar',
  pularCorrendo: 'pular', rolar: 'pular', reverencia: 'concordar', dancar: 'comemorar', joinha: 'concordar',
}

export type Animar = (g: Gesto, velocidade: number) => string | undefined

const MIN = 0.6, MAX = 1.6

/**
 * Atividades por lugar (PontoCidade.lugar): o que um figurante faz parado em cada ponto da cidade.
 * Só entram no perfil os gestos que o corpo tem clipe para fazer (o resto é filtrado).
 */
const POR_LUGAR: Record<string, [Gesto, [number, number], number][]> = {
  barraca: [['pegar', [3, 6], 3], ['arrumar', [3, 6], 3], ['cobrar', [2, 4], 2], ['inspecionar', [3, 5], 2], ['olhar', [3, 5], 2], ['falar', [2, 4], 1]],
  fonte: [['pegar', [3, 5], 2], ['olhar', [3, 6], 3], ['beber', [3, 5], 1], ['brincar', [3, 5], 2]],
  praca: [['olhar', [3, 6], 3], ['telefone', [3, 6], 2], ['beber', [3, 5], 1], ['falar', [2, 4], 1]],
  padaria: [['cobrar', [2, 4], 2], ['ouvir', [3, 5], 2], ['olhar', [3, 5], 2], ['falar', [2, 4], 1]],
  weinstube: [['beber', [3, 6], 3], ['falar', [2, 4], 2], ['brindar', [2, 3], 1], ['ouvir', [3, 5], 1]],
  baechle: [['olhar', [3, 6], 3], ['agachar', [3, 5], 2], ['brincar', [3, 5], 2], ['telefone', [3, 5], 1]],
  marco: [['olhar', [4, 7], 4], ['telefone', [3, 5], 1], ['cocar', [2, 3], 1]],
}

/**
 * Perfil de comportamento de um figurante (#592): ociosos variados, atividades do lugar onde parou
 * e dois jeitos de andar em rodízio. Sem conversa e sem notar o jogador (quem reage ao herói é
 * src/core/multidao.ts › reagir); a semente extra varia a fase inicial entre vizinhos.
 * `ritmo` (0,85–1,15, da Aparencia) estica ou encurta a duração das atividades: cada um no seu tempo.
 */
export function perfilFigurante(corpo: keyof typeof corposFigurantes, ritmo = 1): Perfil {
  const g = corposFigurantes[corpo].gestos as Partial<Record<Gesto, readonly string[]>>
  const tem = (x: Gesto) => !!g[x]?.length
  const ocioso: Atividade[] = []
  const add = (gesto: Gesto, dur: [number, number], peso: number, lugar?: string) => {
    if (tem(gesto)) ocioso.push({ gesto, dur: [dur[0] * ritmo, dur[1] * ritmo], peso, lugar })
  }
  add('ocioso', [4, 8], 5)
  add('olhar', [3, 6], 2)
  add('telefone', [3, 6], 1)
  add('beber', [3, 5], 1)
  add('cintura', [2, 4], 1)
  add('cocar', [2, 3], 1)
  add('ombros', [2, 3], 1)
  add('cansado', [2, 4], 1)
  for (const [lugar, acts] of Object.entries(POR_LUGAR)) for (const [gesto, dur, peso] of acts) add(gesto, dur, peso, lugar)
  const andar = (['andar', 'apressado', 'saltitar'] as Gesto[]).filter(tem)
  return {
    ocioso,
    conversa: [],
    cumprimento: tem('acenar') ? ['acenar'] : [],
    andar: andar.length ? andar : ['andar'],
    raioNotar: 0,
    intervaloCumprimento: 999,
  }
}

export function animador(a: Ator, gestos: Partial<Record<Gesto, string[]>>, semente = 0): Animar {
  let ultimo: Gesto | undefined, clipe: string | undefined, vez = semente
  /** Clipe de locomoção que cobre a velocidade sem o pé patinar (ritmo entre 0,6 e 1,6); prefere os do gesto pedido. */
  const locomover = (g: Gesto, v: number): string | undefined => {
    const doGesto = (gestos[g] ?? []).filter(c => a.tem(c))
    const todos = [...new Set(LOCOMOVE.flatMap(x => gestos[x] ?? []))].filter(c => a.tem(c))
    const erro = (c: string) => { const n = a.passo(c); return n ? Math.abs(Math.log(v / n)) : 9 }
    const cabe = (c: string) => { const n = a.passo(c); return !!n && v / n >= MIN && v / n <= MAX }
    const ok = doGesto.filter(cabe)
    if (ok.length) return ok.includes(clipe ?? '') ? clipe : ok[vez++ % ok.length]
    return [...doGesto, ...todos].sort((x, y) => erro(x) - erro(y))[0]
  }
  const achar = (g: Gesto): string | undefined => {
    for (let x: Gesto | undefined = g, i = 0; x && i < 6; x = RESERVA[x], i++) {
      const ok = (gestos[x] ?? []).filter(c => a.tem(c))
      // variantes em rodízio: o mesmo gesto pedido de novo sai com outro clipe
      if (ok.length) return ok[vez++ % ok.length]
    }
    return undefined
  }
  return (g, v) => {
    if (LOCOMOVE.includes(g)) clipe = locomover(g, v) ?? achar(g) ?? clipe
    else if (g !== ultimo) clipe = achar(g) ?? clipe
    ultimo = g
    if (!clipe) return undefined
    let ritmo = 1
    if (LOCOMOVE.includes(g)) {
      const natural = a.passo(clipe)
      if (natural && natural > 0.1) ritmo = Math.min(MAX, Math.max(MIN, v / natural))
    }
    a.gesto(clipe, ritmo)
    return clipe
  }
}
