// Liga o motor de comportamento (gestos abstratos) aos clipes de cada modelo.
import type { Gesto } from '../core/comportamento.ts'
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
