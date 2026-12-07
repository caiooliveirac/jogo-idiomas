// Ronda de um morador pela cidade: percorre os pontos em laço, parando em cada um.
// Função pura do relógio (como `trabalho`): o mesmo instante dá a mesma posição, sem estado.
//
// Cada ponto pode dizer onde o morador está (`lugar`, ex.: 'barraca', 'fonte'), para onde ele olha
// enquanto espera (`olharPara`) e quanto tempo fica (`parada`: fixo ou faixa [mín, máx]). A faixa é
// sorteada por ciclo e por semente: o mesmo morador não para sempre o mesmo tanto, e dois moradores
// iguais não ficam em uníssono. Para continuar função pura do relógio, as durações se repetem a cada
// `CICLOS_VARIADOS` voltas (um "superciclo" de período fixo).
import type { Gesto } from './comportamento.ts'
import type { Vec } from './types.ts'

/** Ponto da ronda: compatível com `Vec` (quem só lê x/z continua funcionando). */
export interface PontoRonda extends Vec {
  /** Lugar onde o morador está ao parar aqui (escolhe a atividade em `comportamento`). */
  lugar?: string
  /** Para onde ele se vira enquanto espera (barraca, fonte, vitrine...). */
  olharPara?: Vec
  /** Segundos parado aqui: número fixo ou faixa [mín, máx] sorteada por ciclo; sem isso vale `Ronda.parada`. */
  parada?: number | [number, number]
  /** Gestos sugeridos enquanto espera aqui (a cena escolhe entre eles). */
  gestos?: Gesto[]
}

export interface Ronda {
  pontos: PontoRonda[]
  /** m/s andando */
  velocidade: number
  /** segundos parado em cada ponto (padrão de quem não declara a própria parada) */
  parada: number
}

/** Estado rico da rotina num instante: o núcleo, o HUD e a cena leem a mesma resposta. */
export interface EstadoRotina {
  pos: Vec
  /** m/s agora (0 parado; pico de 1,5 × velocidade no meio do trecho, saída e chegada suaves) */
  velocidade: number
  /** sentido do deslocamento (unitário); parado, o do último trecho */
  dir: Vec
  /** para onde está virado: no trecho, o passo; parado, `olharPara` (se houver) */
  olhar: Vec
  olharPara?: Vec
  lugar?: string
  gestos?: Gesto[]
  /** segundos parado neste ponto (0 andando) — mesmo sentido do `parado` antigo */
  parado: number
  /** quanto falta para sair do ponto (0 andando) */
  resta: number
  andando: boolean
  /** índice do ponto em que está parado ou de onde saiu */
  ponto: number
  /** próximo ponto do laço */
  destino: number
  /** fração do superciclo (0..1): fase da rotina */
  fase: number
}

/** Quantas voltas diferentes de pausas há antes de repetir. */
export const CICLOS_VARIADOS = 3

/** Hash inteiro pequeno e estável (sem Math.random: a mesma entrada dá a mesma rotina). */
export function misturar(...xs: number[]): number {
  let h = 2166136261
  for (const x of xs) {
    h = Math.imul(h ^ (Math.floor(x) >>> 0), 16777619)
    h ^= h >>> 13
  }
  return h >>> 0
}

const sorteio = (...xs: number[]) => (misturar(...xs) % 10_000) / 10_000

/** Duração da parada no ponto `i` na volta `volta` (0..CICLOS_VARIADOS-1). */
export function duracaoParada(r: Ronda, i: number, volta: number, semente = 0): number {
  const p = r.pontos[i]?.parada ?? r.parada
  if (typeof p === 'number') return Math.max(0, p)
  const [a, b] = p[0] <= p[1] ? p : [p[1], p[0]]
  return Math.max(0, a + (b - a) * sorteio(semente, i, volta))
}

const unit = (a: Vec, b: Vec): Vec => {
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1
  return { x: (b.x - a.x) / L, z: (b.z - a.z) / L }
}

interface Plano { trechos: { a: PontoRonda; b: PontoRonda; L: number; dur: number }[]; paradas: number[][]; voltas: number[]; total: number }
const planos = new WeakMap<Ronda, Map<number, Plano>>()

function plano(r: Ronda, semente: number): Plano {
  let porSemente = planos.get(r)
  if (!porSemente) planos.set(r, porSemente = new Map())
  const pronto = porSemente.get(semente)
  if (pronto) return pronto
  const n = r.pontos.length
  const v = r.velocidade > 0 ? r.velocidade : 1
  const trechos = r.pontos.map((a, i) => {
    const b = r.pontos[(i + 1) % n]
    const L = Math.hypot(b.x - a.x, b.z - a.z)
    return { a, b, L, dur: L / v }
  })
  // Sem faixa nenhuma, as voltas são todas iguais: 1 volta basta (e o período é o antigo).
  const variado = r.pontos.some(p => Array.isArray(p.parada))
  const nv = variado ? CICLOS_VARIADOS : 1
  const paradas = Array.from({ length: nv }, (_, volta) => r.pontos.map((_, i) => duracaoParada(r, i, volta, semente)))
  const andar = trechos.reduce((s, x) => s + x.dur, 0)
  const voltas = paradas.map(ps => ps.reduce((s, x) => s + x, 0) + andar)
  const p: Plano = { trechos, paradas, voltas, total: voltas.reduce((s, x) => s + x, 0) }
  porSemente.set(semente, p)
  return p
}

/** Período (s) do superciclo: depois dele a rotina se repete exatamente. */
export function periodoRonda(r: Ronda, semente = 0): number {
  return r.pontos.length < 2 ? 0 : plano(r, semente).total
}

/**
 * Estado da ronda no instante `t` do relógio de rotina. `semente` varia as pausas entre moradores;
 * a fase de entrada é um deslocamento de `t` (quem chama soma), então a mesma conta serve ao núcleo e à cena.
 */
export function rotinaRonda(r: Ronda, t: number, semente = 0): EstadoRotina {
  const n = r.pontos.length
  const p0 = r.pontos[0] ?? { x: 0, z: 0 }
  if (n < 2) {
    const olhar = p0.olharPara ? unit(p0, p0.olharPara) : { x: 0, z: 1 }
    return { pos: { x: p0.x, z: p0.z }, velocidade: 0, dir: { x: 0, z: 1 }, olhar, olharPara: p0.olharPara, lugar: p0.lugar, gestos: p0.gestos, parado: 0, resta: Infinity, andando: false, ponto: 0, destino: 0, fase: 0 }
  }
  const pl = plano(r, semente)
  if (!(pl.total > 0)) return rotinaRonda({ ...r, pontos: [p0] }, 0)
  let u = ((t % pl.total) + pl.total) % pl.total
  const fase = u / pl.total
  let volta = 0
  while (volta < pl.voltas.length - 1 && u >= pl.voltas[volta]) u -= pl.voltas[volta++]
  for (let i = 0; i < n; i++) {
    const { a, b, L, dur } = pl.trechos[i]
    const dir = unit(a, b)
    const parada = pl.paradas[volta][i]
    if (u < parada) {
      const olhar = a.olharPara ? unit(a, a.olharPara) : dir
      return { pos: { x: a.x, z: a.z }, velocidade: 0, dir, olhar, olharPara: a.olharPara, lugar: a.lugar, gestos: a.gestos, parado: u, resta: parada - u, andando: false, ponto: i, destino: (i + 1) % n, fase }
    }
    u -= parada
    if (u < dur) {
      // saída e chegada suaves (smoothstep), sem tranco
      const k = u / dur, s = k * k * (3 - 2 * k)
      return {
        pos: { x: a.x + (b.x - a.x) * s, z: a.z + (b.z - a.z) * s },
        velocidade: (6 * k * (1 - k) * L) / dur, dir, olhar: dir, parado: 0, resta: 0, andando: true, ponto: i, destino: (i + 1) % n, fase,
      }
    }
    u -= dur
  }
  const dir = pl.trechos[n - 1] ? unit(pl.trechos[n - 1].a, pl.trechos[n - 1].b) : { x: 0, z: 1 }
  return { pos: { x: p0.x, z: p0.z }, velocidade: 0, dir, olhar: dir, parado: 0, resta: 0, andando: false, ponto: 0, destino: 1 % n, fase: 0 }
}

/** Compatível com a assinatura antiga (cena e testes): posição, velocidade, sentido e tempo parado. */
export function ronda(r: Ronda, t: number): { pos: Vec; velocidade: number; dir: Vec; parado: number } {
  const e = rotinaRonda(r, t)
  return { pos: e.pos, velocidade: e.velocidade, dir: e.dir, parado: e.parado }
}

/** Amostra o trajeto inteiro da rotina (pontos e segmentos) para validar colisões e distâncias. */
export function trajetoRonda(r: Ronda, passo = 0.25): Vec[] {
  const out: Vec[] = []
  const n = r.pontos.length
  for (let i = 0; i < n; i++) {
    const a = r.pontos[i], b = r.pontos[(i + 1) % n]
    const L = n < 2 ? 0 : Math.hypot(b.x - a.x, b.z - a.z)
    const k = Math.max(1, Math.ceil(L / passo))
    for (let j = 0; j < k; j++) out.push({ x: a.x + (b.x - a.x) * j / k, z: a.z + (b.z - a.z) * j / k })
  }
  return out
}
