import { describe, expect, it } from 'vitest'
import { DISCOVERIES } from '../content/descobertas/index.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { discoveryPointPosition, discoveryTargetPosition, walkToDiscovery } from './descobertas.ts'
import { orderPointPosition } from './encomendas.ts'
import { newGame, npcPos, step, TALK_RADIUS } from './game.ts'
import { dist, distToPath, isBlocked, walkingRoute } from './map.ts'
import { ronda } from './ronda.ts'
import type { Vec } from './types.ts'

describe('convivência de descobertas após merge', () => {
  for (const def of DISCOVERIES) it(def.id + ': ciclo integral e percursos físicos', () => {
    const { content, map } = world.cities[def.sourcePoint.cityId]
    const source = discoveryPointPosition(def.sourcePoint, content, map)
    const targets = def.targets.map(t => discoveryTargetPosition(t, map))
    const patrols = content.npcs.flatMap(n => {
      const r = n.ronda
      if (!r) return []
      const period = r.pontos.reduce((sum, p, i) => sum + r.parada + dist(p, r.pontos[(i+1)%r.pontos.length])/r.velocidade, 0)
      const samples = Math.ceil(period / 0.05)
      const positions = Array.from({length: samples+1}, (_, i) => ronda(r, i*period/samples).pos)
      return [{ id: n.id, ronda: r, cycle: [...r.pontos, r.pontos[0]], clearance: n.node ? TALK_RADIUS + 0.4 : 1.2, period, positions }]
    })
    if (content.id === 'freiburg') {
      expect(content.npcs.map(n => n.id)).toEqual(expect.arrayContaining(['mia','hoffmann','yilmaz','meier','joris','nico','selin','ana','vogt']))
      expect(patrols.map(p => p.id)).toEqual(expect.arrayContaining(['joris', 'nico', 'ana']))
    }
    // Distância da placa/estação de referência (não só coordenadas absolutas).
    const landmarks = content.id === 'freiburg'
      ? [def.sourcePoint.mapAnchor!.label, ...def.targets.map(t => t.mapAnchor!.label)]
      : ['Gare', 'Cathédrale', 'Maison Kammerzell', 'Quai de l’Ill · ~ l’Ill ~']
    for (const [i, at] of [source, ...targets].entries()) {
      const landmark = [...map.labels, ...(map.stations ?? []).map(st => ({ text: st.label, at: st.at }))]
        .find(l => l.text === landmarks[i])
      expect(landmark, landmarks[i]).toBeDefined()
      expect(dist(at, landmark!.at)).toBeLessThan(content.id === 'freiburg' ? 4 : 10)
    }
    const orderPoints = ORDERS.flatMap(o => [o.cluePoint, o.counterPoint]).filter(p => p.cityId === content.id).map(p => orderPointPosition(p, content, map))
    for (const at of [source, ...targets]) {
      expect(isBlocked(map, at)).toBe(false)
      for (const n of content.npcs) expect(dist(at, n.at), n.id).toBeGreaterThan(TALK_RADIUS+1)
      for(const p of orderPoints) expect(dist(at,p)).toBeGreaterThan(TALK_RADIUS+1)
      for (const patrol of patrols) {
        const min = Math.min(...patrol.positions.map(p => dist(at,p)))
        console.log(def.id, at, patrol.id, 'periodo', patrol.period, 'amostras', patrol.positions.length, 'distancia', min)
        expect(min).toBeGreaterThan(TALK_RADIUS+1)
      }
    }
    for (const target of targets) {
      const g = newGame(content,map,'B1',{now:1000},rpg)
      for (const at of [source, target, ...targets.filter(t => t !== target), source]) {
        const from = { ...g.state.player }
        const route = walkingRoute(map, from, at)
        expect(route.at(-1)).toEqual(at)
        const nonEnclosingPatrols = patrols.filter(patrol => {
          const box = patrol.cycle.reduce((b, q) => ({ minX: Math.min(b.minX, q.x), maxX: Math.max(b.maxX, q.x), minZ: Math.min(b.minZ, q.z), maxZ: Math.max(b.maxZ, q.z) }),
            { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity })
          const r = walkingRoute(map, from, at, p =>
            p.x >= box.minX - patrol.clearance && p.x <= box.maxX + patrol.clearance
            && p.z >= box.minZ - patrol.clearance && p.z <= box.maxZ + patrol.clearance
            && distToPath(p, patrol.cycle) < patrol.clearance)
          const end = r.at(-1) ?? from
          return dist(end, at) <= 0.2
        })
        if (content.id === 'freiburg') {
          expect(nonEnclosingPatrols.map(p => p.id)).toContain('joris')
        }
        walkToDiscovery(g,at)
        const minima: Record<string,number> = {}
        let steps=0
        for (; g.state.target && steps<3000; steps++) {
          const before: Vec = {...g.state.player}
          step(g,0.05)
          expect(g.state.phase, String(g.state.node)).toBe('explorar')
          expect(isBlocked(map,g.state.player)).toBe(false)
          expect(dist(before,g.state.player)).toBeLessThanOrEqual(4.5*0.05+1e-8)
          for (const n of content.npcs) minima[n.id] = Math.min(minima[n.id]??Infinity,dist(g.state.player,n.at))
          for (const patrol of nonEnclosingPatrols) {
            let cur = minima[patrol.id+'-ciclo']??Infinity
            // todas as amostras pertencem à polilinha do ciclo: se ela está longe, nenhuma melhora o mínimo
            if (distToPath(g.state.player, patrol.cycle) < cur) {
              for (const p of patrol.positions) cur = Math.min(cur, dist(g.state.player, p))
            }
            minima[patrol.id+'-ciclo'] = cur
          }
          for (const patrol of patrols) {
            minima[patrol.id+'-vivo'] = Math.min(minima[patrol.id+'-vivo']??Infinity, dist(g.state.player, npcPos(g, patrol.id)))
          }
        }
        expect(steps).toBeLessThan(3000)
        expect(dist(g.state.player,at)).toBeLessThan(0.2)
        console.log(def.id,'rota',at,'passos',steps,'minimas', minima)
        for (const [id, minimum] of Object.entries(minima)) expect(minimum, id).toBeGreaterThan(0.9)
      }
    }
  })
})
