// Medidas determinísticas das posições do lote #628, sem render ou navegador.
import { cairo } from '../../../src/content/cairo.ts'
import { cairoMapa as mapa } from '../../../src/content/cairo-mapa.ts'
import { buildingSolids } from '../../../src/core/entrada.ts'
import { furnishings } from '../../../src/core/ambiente.ts'
import { escala } from '../../../src/core/escala.ts'
import { dist, isBlocked, walkingRoute } from '../../../src/core/map.ts'
import { multidaoCairo } from '../../../src/content/multidao-cairo.ts'
import { ahwaSayyidInterior } from '../../../src/content/cairo-interiores.ts'

const r = escala.adulto.raioColisao
const solidos = [...mapa.boxes.flatMap(buildingSolids), ...furnishings(mapa), ...(mapa.extraSolids ?? [])]
  .filter(s => s.bottom < escala.adulto.altura && s.top > 0)
const arred = n => Number(n.toFixed(3))
const inicio = mapa.anchors.start
for (const npc of cairo.npcs.filter(n => n.id === 'omar' || n.id === 'amira')) {
  const p = npc.at
  const rota = walkingRoute(mapa, inicio, p)
  const folga = Math.min(...solidos.map(s => Math.hypot(
    Math.max(0, Math.abs(p.x - s.x) - s.w / 2 - r),
    Math.max(0, Math.abs(p.z - s.z) - s.d / 2 - r),
  )))
  console.log(JSON.stringify({
    npc: npc.id, posicao: p, bloqueado: isBlocked(mapa, p),
    folgaSolidosComRaio: arred(folga),
    propMaisProximoCentro: arred(Math.min(...mapa.props.map(o => dist(p, o)))),
    portal: arred(dist(p, ahwaSayyidInterior.portal.returnAt)),
    pontoMultidaoMaisProximo: arred(Math.min(...multidaoCairo.pontos.map(o => dist(p, o.at)))),
    rota, comprimentoRota: arred(rota.reduce((a, q, i) => a + dist(q, i ? rota[i - 1] : inicio), 0))
  }, null, 2))
}
