// Ruas nomeadas (MapData.ruas): geometria pura e validação. Sem DOM nem three.js: o render
// (render/ruas.ts) e o mapa (ui/minimapa.ts) desenham a partir destes mesmos números.
import { furnishings } from './ambiente.ts'
import { buildingSolids, type Solid } from './entrada.ts'
import { isBlocked, type MapData } from './map.ts'
import type { Vec } from './types.ts'

export type Rua = NonNullable<MapData['ruas']>[number]

export interface GeometriaRua {
  centro: Vec
  comprimento: number
  largura: number
  /** eixo unitário de `de` para `ate` */
  ux: number
  uz: number
  /** normal unitária (eixo girado 90°) */
  nx: number
  nz: number
  /** giro em Y (convenção three.js de waterStrip): +x local aponta de `de` para `ate` */
  anguloY: number
}

/** Comprimento mínimo (m) de uma rua nomeada. */
export const RUA_COMPRIMENTO_MIN = 4
/** Largura mínima (m) de uma rua nomeada. */
export const RUA_LARGURA_MIN = 2

export function geometriaRua(r: Rua): GeometriaRua {
  const dx = r.ate.x - r.de.x, dz = r.ate.z - r.de.z
  const comprimento = Math.hypot(dx, dz)
  const ux = comprimento > 0 ? dx / comprimento : 1, uz = comprimento > 0 ? dz / comprimento : 0
  return {
    centro: { x: (r.de.x + r.ate.x) / 2, z: (r.de.z + r.ate.z) / 2 },
    comprimento,
    largura: r.largura,
    ux, uz,
    nx: -uz, nz: ux,
    anguloY: -Math.atan2(dz, dx),
  }
}

/** Os 4 cantos do retângulo da rua no plano XZ, em ordem (de+n, ate+n, ate−n, de−n). */
export function cantosRua(r: Rua): [Vec, Vec, Vec, Vec] {
  const g = geometriaRua(r), h = r.largura / 2
  const o = (p: Vec, s: number): Vec => ({ x: p.x + g.nx * h * s, z: p.z + g.nz * h * s })
  return [o(r.de, 1), o(r.ate, 1), o(r.ate, -1), o(r.de, -1)]
}

/** Pontos da faixa: `passo` m ao longo do eixo, em frações transversais de −½ a +½ da largura. */
export function amostrasRua(r: Rua, passo = 0.5, fracoes = [-0.5, -0.25, 0, 0.25, 0.5]): Vec[] {
  const g = geometriaRua(r)
  const n = Math.max(1, Math.ceil(g.comprimento / passo))
  const pts: Vec[] = []
  for (let i = 0; i <= n; i++) {
    const s = i / n
    const ex = r.de.x + (r.ate.x - r.de.x) * s, ez = r.de.z + (r.ate.z - r.de.z) * s
    for (const f of fracoes) pts.push({ x: ex + g.nx * r.largura * f, z: ez + g.nz * r.largura * f })
  }
  return pts
}

export interface ProblemaRua { rua: string; code: string; message: string }

const dentro = (p: Vec, s: { x: number; z: number; w: number; d: number }) =>
  Math.abs(p.x - s.x) <= s.w / 2 && Math.abs(p.z - s.z) <= s.d / 2

/** Valida todas as ruas do mapa: nome, números, tamanho, limites, caminhabilidade e sobreposição. */
export function validarRuas(map: MapData): ProblemaRua[] {
  const erros: ProblemaRua[] = []
  const vistos = new Set<string>()
  let solidos: Solid[] | null = null
  for (const r of map.ruas ?? []) {
    const nome = (r.nome ?? '').trim()
    const rua = nome || '(sem nome)'
    const add = (code: string, message: string) => erros.push({ rua, code, message: `rua "${rua}": ${message}` })
    if (!nome) add('rua-sem-nome', 'nome vazio')
    else {
      const k = nome.toLocaleLowerCase('de')
      if (vistos.has(k)) add('rua-duplicada', 'nome repetido na cidade')
      vistos.add(k)
    }
    const nums = [r.de?.x, r.de?.z, r.ate?.x, r.ate?.z, r.largura]
    if (!nums.every(v => typeof v === 'number' && Number.isFinite(v))) { add('rua-numero', 'coordenada ou largura não é número finito'); continue }
    const g = geometriaRua(r)
    if (g.comprimento < RUA_COMPRIMENTO_MIN) { add('rua-curta', `comprimento ${g.comprimento.toFixed(2)} m < ${RUA_COMPRIMENTO_MIN} m`); continue }
    if (r.largura < RUA_LARGURA_MIN) { add('rua-estreita', `largura ${r.largura} m < ${RUA_LARGURA_MIN} m`); continue }
    const b = map.bounds
    if (cantosRua(r).some(c => c.x < b.minX || c.x > b.maxX || c.z < b.minZ || c.z > b.maxZ)) add('rua-fora', 'canto fora dos limites do mapa')
    const pts = amostrasRua(r)
    const bloqueado = pts.find(p => isBlocked(map, p))
    if (bloqueado) add('rua-bloqueada', `ponto (${bloqueado.x.toFixed(1)}, ${bloqueado.z.toFixed(1)}) não é caminhável`)
    solidos ??= [...map.boxes.flatMap(buildingSolids), ...furnishings(map), ...(map.extraSolids ?? [])].filter(s => s.top > 0)
    const solido = pts.find(p => solidos!.some(s => dentro(p, s)))
    if (solido) add('rua-sobre-solido', `faixa passa por dentro de prédio ou móvel em (${solido.x.toFixed(1)}, ${solido.z.toFixed(1)})`)
    const verde = pts.find(p => map.props.some(o => (o.kind === 'arvore' || o.kind === 'fonte') && Math.hypot(p.x - o.x, p.z - o.z) < (o.r ?? 0.6)))
    if (verde) add('rua-sobre-prop', `faixa passa por árvore ou fonte em (${verde.x.toFixed(1)}, ${verde.z.toFixed(1)})`)
    const canal = pts.find(p => (map.canais ?? []).some(c => dentro(p, c)))
    if (canal) add('rua-sobre-canal', `faixa passa por canal em (${canal.x.toFixed(1)}, ${canal.z.toFixed(1)})`)
  }
  return erros
}
