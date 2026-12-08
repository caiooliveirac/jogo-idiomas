// Pavilhões das cinco estações: volume dentro do mapa, sem invadir prédio, móvel, rua nomeada nem árvore,
// e sem bloquear o ponto da estação, a chegada, moradores, lugares, portas de interior nem as rotas a pé.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { escala } from './escala.ts'
import { buildingSolids } from './entrada.ts'
import { cameraSolids, furnishings } from './ambiente.ts'
import { PAVILHOES, giroEstacao, pavilhoes, stationCameraSolids, stationSolids } from './estacoes.ts'
import { isBlocked, walkingRoute } from './map.ts'
import { validarRuas } from './ruas.ts'
import type { Vec } from './types.ts'

const R = escala.adulto.raioColisao
const IDS = ['freiburg', 'strasbourg', 'kyoto', 'cairo', 'xian', 'dublin']
const cidades = IDS.map(id => ({ id, ...world.cities[id] }))
const dentro = (p: Vec, s: { x: number; z: number; w: number; d: number }, folga = 0) =>
  Math.abs(p.x - s.x) < s.w / 2 + folga && Math.abs(p.z - s.z) < s.d / 2 + folga
const toca = (a: { x: number; z: number; w: number; d: number }, b: { x: number; z: number; w: number; d: number }) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2

describe('pavilhões das estações', () => {
  it('cada uma das cinco cidades tem estação com pavilhão próprio e os mapas não mudaram de estação', () => {
    for (const c of cidades) {
      expect(c.map.stations?.map(s => s.id), c.id).toEqual([c.id])
      expect(pavilhoes(c.map).map(p => p.id), c.id).toEqual([c.id])
    }
    expect(Object.keys(PAVILHOES).sort()).toEqual([...IDS].sort())
  })

  it('escala de prédio para o herói de 1,74 m: corpo entre 2,4× e 4× a altura dele, pegada mínima', () => {
    for (const id of IDS) {
      const p = PAVILHOES[id]
      expect(p.h / escala.adulto.altura, id).toBeGreaterThan(2.4)
      expect(p.h / escala.adulto.altura, id).toBeLessThan(4)
      expect(p.topo, id).toBeGreaterThanOrEqual(p.h)
      expect(Math.max(p.w, p.d), id).toBeGreaterThanOrEqual(4)
    }
  })

  it('silhuetas distintas: nenhuma pegada/altura repetida', () => {
    const chaves = IDS.map(id => { const p = PAVILHOES[id]; return `${p.w}x${p.d}x${p.h}x${p.topo}` })
    expect(new Set(chaves).size).toBe(IDS.length)
  })

  it('a frente olha para o ponto da estação (o jogador chega pela fachada)', () => {
    for (const c of cidades) {
      const [{ at, pav }] = pavilhoes(c.map)
      const dx = at.x - pav.centro.x, dz = at.z - pav.centro.z
      const eixo = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? '+x' : '-x') : (dz > 0 ? '+z' : '-z')
      expect(pav.frente, c.id).toBe(eixo)
      expect(Number.isFinite(giroEstacao(pav.frente))).toBe(true)
    }
  })

  for (const c of cidades) {
    describe(c.id, () => {
      const m = c.map
      const [sol] = stationSolids(m)

      it('dentro dos limites do mapa', () => {
        expect(sol.x - sol.w / 2).toBeGreaterThanOrEqual(m.bounds.minX)
        expect(sol.x + sol.w / 2).toBeLessThanOrEqual(m.bounds.maxX)
        expect(sol.z - sol.d / 2).toBeGreaterThanOrEqual(m.bounds.minZ)
        expect(sol.z + sol.d / 2).toBeLessThanOrEqual(m.bounds.maxZ)
        expect(sol.bottom).toBe(0)
      })

      it('não invade prédio, móvel, canal, sólido extra, árvore nem fonte', () => {
        const outros = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...(m.extraSolids ?? [])].filter(s => s.top > 0)
        for (const o of outros) expect(toca(sol, o), JSON.stringify(o)).toBe(false)
        for (const p of m.props) if (p.kind === 'arvore' || p.kind === 'fonte') expect(dentro(p, sol, p.r ?? 0.6), JSON.stringify(p)).toBe(false)
      })

      it('nenhuma rua nomeada passa por dentro dela', () => {
        expect(validarRuas(m)).toEqual([])
      })

      it('ponto da estação, chegada, moradores, lugares, enfeites e portas continuam livres', () => {
        const pontos: [string, Vec][] = [
          ['estação', m.stations![0].at], ['start', m.anchors.start],
          ...c.content.npcs.map(n => [`npc ${n.id}`, n.at] as [string, Vec]),
          ...(c.content.spots ?? []).map(s => [`spot ${s.id}`, s.at] as [string, Vec]),
          ...(m.interiors ?? []).map(i => [`porta ${i.id}`, i.portal.at] as [string, Vec]),
        ]
        for (const [nome, p] of pontos) expect(dentro(p, sol, R), nome).toBe(false)
        // rótulos flutuantes podem ficar colados na fachada, nunca dentro do prédio
        for (const l of m.labels) expect(dentro(l.at, sol), `rótulo ${l.text}`).toBe(false)
        for (const e of m.enfeites ?? []) expect(dentro(e.at, sol, e.tamanho / 2), e.nome).toBe(false)
        expect(isBlocked(m, m.stations![0].at)).toBe(false)
        expect(isBlocked(m, m.anchors.start)).toBe(false)
      })

      it('a pé: da chegada até a estação e de cada morador até a estação', () => {
        const st = m.stations![0].at
        const chega = (de: Vec, nome: string) => {
          if (isBlocked(m, de)) return // morador atrás do balcão: o teste do mapa dele cuida
          const rota = walkingRoute(m, de, st)
          const fim = rota[rota.length - 1]
          expect(Math.hypot(fim.x - st.x, fim.z - st.z), nome).toBeLessThan(1e-6)
          for (const p of rota) expect(dentro(p, sol), nome).toBe(false)
        }
        chega(m.anchors.start, 'start')
        for (const n of c.content.npcs) chega(n.at, n.id)
      })

      it('câmera esbarra no pavilhão (cubo fixo antigo saiu)', () => {
        const cam = cameraSolids(m)
        for (const v of stationCameraSolids(m)) expect(cam).toContainEqual(v)
        const antigo = { x: m.stations![0].at.x - 1.2, z: m.stations![0].at.z, w: 2.2, d: 1.6, bottom: 0, top: 2.6 }
        expect(cam).not.toContainEqual(antigo)
      })
    })
  }
})
