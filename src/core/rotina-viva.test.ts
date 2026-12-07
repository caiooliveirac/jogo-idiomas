// Rotina viva dos moradores (issue #593): pura, sincronizável, caminhável e diferente a cada entrada.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { isBlocked } from './map.ts'
import { cicloRonda } from './ronda.ts'
import { faseDaEntrada, rondaDoMorador, rotinaViva } from './rotina-viva.ts'
import { comportamento, GESTO_DO_LUGAR } from './comportamento.ts'
import { elenco } from '../content/elenco.ts'

const comRonda = freiburg.npcs.filter(n => n.ronda)

describe('rotina viva', () => {
  it('todo trecho de ronda de Freiburg é caminhável (amostra a cada 10 cm) e cada `paradas` casa com os pontos', () => {
    expect(comRonda.map(n => n.id).sort()).toEqual(['ana', 'joris', 'nico', 'passant'])
    for (const n of comRonda) {
      const p = n.ronda!.pontos
      if (n.ronda!.paradas) expect(n.ronda!.paradas.length, n.id).toBe(p.length)
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b.x - a.x, b.z - a.z)
        for (let k = 0; k <= L * 10; k++) {
          const q = { x: a.x + (b.x - a.x) * k / (L * 10 || 1), z: a.z + (b.z - a.z) * k / (L * 10 || 1) }
          expect(isBlocked(freiburgMapa, q), `${n.id} trecho ${i} em ${q.x.toFixed(1)},${q.z.toFixed(1)}`).toBe(false)
        }
      }
    }
  })
  it('semente 0 = fase canônica (cada um no primeiro ponto); outras sementes espalham as fases pelo ciclo', () => {
    for (const n of comRonda) expect(rotinaViva(n, 0, 0, 0).pos).toEqual(n.ronda!.pontos[0])
    const joris = comRonda.find(n => n.id === 'joris')!
    const ciclo = cicloRonda(rondaDoMorador(joris)!)
    const fases = Array.from({ length: 40 }, (_, i) => faseDaEntrada('joris', i + 1, ciclo))
    expect(Math.min(...fases)).toBeLessThan(ciclo * 0.2)
    expect(Math.max(...fases)).toBeGreaterThan(ciclo * 0.8)
  })
  it('paradas com duração própria por morador, lugar e olhar; pausa (conversa) congela a posição', () => {
    const ana = comRonda.find(n => n.id === 'ana')!
    const r = rondaDoMorador(ana)!
    const durs = r.paradas!.map(p => p.dur!)
    expect(new Set(durs.map(d => d.toFixed(2))).size).toBeGreaterThan(2)
    const lugares = new Set<string>()
    for (let t = 0; t < cicloRonda(r); t += 0.5) { const v = rotinaViva(ana, t, 0, 0); if (v.lugar) { lugares.add(v.lugar); expect(v.andando).toBe(false); if (v.lugar === 'barraca') expect(v.olharPara).toBeDefined() } }
    expect([...lugares]).toEqual(expect.arrayContaining(['barraca']))
    // 5 s de conversa: relógio da cena andou 5 s, a pausa também, a posição é a mesma
    const antes = rotinaViva(ana, 20, 0, 7).pos
    expect(rotinaViva(ana, 25, 5, 7).pos).toEqual(antes)
  })
  it('o gesto do lugar entra quando o perfil não tem um próprio, e a semente da entrada muda a sequência', () => {
    const perfil = elenco.joris.perfil
    const m = comportamento('joris', perfil, 0)
    const gestos = new Set<string>()
    for (let t = 0; t < 60; t += 0.25) gestos.add(m.decidir({ t, velocidade: 0, conversando: false, distJogador: Infinity, lugar: 'barraca' }).gesto)
    expect(gestos.has(GESTO_DO_LUGAR.barraca!)).toBe(true)
    const seq = (sem: number) => { const c = comportamento('joris', perfil, sem); return Array.from({ length: 120 }, (_, i) => c.decidir({ t: i * 0.5, velocidade: 0, conversando: false, distJogador: Infinity }).gesto).join() }
    expect(seq(1)).not.toBe(seq(2))
    expect(seq(3)).toBe(seq(3))
  })
})
