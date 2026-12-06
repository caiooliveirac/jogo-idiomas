// Luz pela hora do aparelho (a mesma que o relógio da cidade usa): sol, céu, névoa e lampiões.
// Puro e testável; o render (render/ambiente.ts) só aplica. Valores de Freiburg no inverno,
// arredondados: o sol nasce ~8h, fica baixo ao meio-dia (~20–25°) e se põe ~16h30.
export interface Luz {
  /** Elevação do sol em graus (negativo = abaixo do horizonte). */
  elevacao: number
  /** Azimute em graus (leste 90, sul 180, oeste 270). */
  azimute: number
  corSol: string
  intensidadeSol: number
  ceuHemi: string
  chaoHemi: string
  intensidadeHemi: number
  exposicao: number
  corNevoa: string
  densidadeNevoa: number
  /** 0 = dia claro, 1 = noite: acende lampiões e o brilho das luzes. */
  noite: number
}

type Chave = [number, Luz]
const L = (elevacao: number, azimute: number, corSol: string, intensidadeSol: number, ceuHemi: string, chaoHemi: string, intensidadeHemi: number,
  exposicao: number, corNevoa: string, densidadeNevoa: number, noite: number): Luz =>
  ({ elevacao, azimute, corSol, intensidadeSol, ceuHemi, chaoHemi, intensidadeHemi, exposicao, corNevoa, densidadeNevoa, noite })

// hora → luz (interpolada entre as chaves); 24 fecha o ciclo com o mesmo valor da 0
const CHAVES: Chave[] = [
  [0, L(-25, 0, '#a9bcff', 2.0, '#6a84c0', '#3a3446', 4.0, 1.25, '#26304a', 0.010, 1)],
  [6.5, L(-6, 120, '#ff9f6b', 1.8, '#7a8ab0', '#4a3e34', 3.2, 1.15, '#6d6a78', 0.009, 0.8)],
  [8, L(4, 130, '#ffb37a', 1.5, '#a9c0d8', '#6a5040', 0.7, 0.9, '#d9c4b0', 0.007, 0.25)],
  [10, L(15, 150, '#ffe2bd', 2.1, '#bfd8e8', '#8a6a50', 0.55, 0.88, '#e4dccd', 0.005, 0)],
  [12.5, L(21, 180, '#fff1db', 2.2, '#c6dcec', '#8a6a50', 0.5, 0.86, '#e6e0d4', 0.0045, 0)],
  [15, L(14, 215, '#ffd9a0', 2.3, '#bfd8e8', '#8a6a50', 0.55, 0.88, '#e6d6bd', 0.005, 0)],
  [16.5, L(3, 235, '#ff9d5c', 1.6, '#b8a8b0', '#6a4c3c', 0.8, 0.92, '#d8b49a', 0.006, 0.35)],
  [17.5, L(-5, 245, '#ff8a5a', 1.8, '#7a7aa0', '#4a3a3a', 3.2, 1.15, '#6a6070', 0.008, 0.8)],
  [19, L(-15, 260, '#a9bcff', 2.0, '#6a84c0', '#3a3446', 4.0, 1.25, '#26304a', 0.010, 1)],
  [24, L(-25, 0, '#a9bcff', 2.0, '#6a84c0', '#3a3446', 4.0, 1.25, '#26304a', 0.010, 1)],
]

const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function luzDaHora(hora: number): Luz {
  const h = ((hora % 24) + 24) % 24
  let i = 0
  while (i < CHAVES.length - 2 && CHAVES[i + 1][0] <= h) i++
  const [h0, a] = CHAVES[i], [h1, b] = CHAVES[i + 1]
  const t = (h - h0) / (h1 - h0 || 1)
  const s = t * t * (3 - 2 * t) // passagem suave entre as chaves
  return {
    elevacao: lerp(a.elevacao, b.elevacao, s), azimute: lerp(a.azimute, b.azimute, s), corSol: mix(a.corSol, b.corSol, s),
    intensidadeSol: lerp(a.intensidadeSol, b.intensidadeSol, s), ceuHemi: mix(a.ceuHemi, b.ceuHemi, s), chaoHemi: mix(a.chaoHemi, b.chaoHemi, s),
    intensidadeHemi: lerp(a.intensidadeHemi, b.intensidadeHemi, s), exposicao: lerp(a.exposicao, b.exposicao, s), corNevoa: mix(a.corNevoa, b.corNevoa, s),
    densidadeNevoa: lerp(a.densidadeNevoa, b.densidadeNevoa, s), noite: lerp(a.noite, b.noite, s),
  }
}

/** Hora decimal do aparelho, ou a de `?hora=HH[.m]` (para ver noite/manhã sem esperar). */
export function horaAtual(agora: number, busca = ''): number {
  const forcada = Number(new URLSearchParams(busca).get('hora'))
  if (busca.includes('hora=') && Number.isFinite(forcada)) return forcada
  const d = new Date(agora)
  return d.getHours() + d.getMinutes() / 60
}
