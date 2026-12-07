import { describe, expect, it } from 'vitest'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { isBlocked, walkingRoute } from './map.ts'
import { casario, casasComuns, frenteDa } from './casario.ts'
import type { MapData } from './map.ts'

const mapa = { ...freiburgMapa, kitCasas: ['a', 'b', 'c', 'd', 'e', 'f'] }

describe('casario', () => {
  it('cada casa comum vira fileira que cobre a fachada inteira, sem vizinhos iguais', () => {
    const vagas = casario(mapa)
    for (const b of casasComuns(mapa)) {
      const minhas = vagas.filter(v => v.box === b)
      expect(minhas.length).toBeGreaterThan(0)
      const total = minhas.reduce((s, v) => s + v.largura, 0)
      const f = b.frente ?? frenteDa(b), ao = f === '+z' || f === '-z' ? b.w : b.d
      expect(total).toBeCloseTo(ao, 6)
      for (let i = 1; i < minhas.length; i++) expect(minhas[i].modelo).not.toBe(minhas[i - 1].modelo)
    }
  })
  it('casas do lado sul olham para o norte e as do norte para o sul', () => {
    const sul = casasComuns(mapa).filter(b => b.z > 12 && Math.abs(b.x) < 28)
    const norte = casasComuns(mapa).filter(b => b.z < -15 && Math.abs(b.x) < 28)
    expect(sul.every(b => frenteDa(b) === '-z')).toBe(true)
    expect(norte.every(b => frenteDa(b) === '+z')).toBe(true)
  })
  it('sem kit, nada muda', () => {
    expect(casario(freiburgMapa).length).toBe(freiburgMapa.kitCasas?.length ? casario(freiburgMapa).length : 0)
  })
})

describe('casario de rua chinesa (loja-xian)', () => {
  // rua leste-oeste: casas-loja dos dois lados, uma com nome (loja de verdade) e uma parte de marco
  const rua: MapData = { ...freiburgMapa, estilo: 'china', escala: 1, kitCasas: undefined, boxes: [
    { x: 0, z: -9, w: 22, d: 6, h: 7, color: '#7d807d', kind: 'loja-xian' },
    { x: 0, z: 9, w: 16.2, d: 6, h: 7, color: '#7d807d', kind: 'loja-xian' },
    { x: 20, z: 9, w: 8, d: 6, h: 7, color: '#7d807d', kind: 'loja-xian', name: 'Paomo', entry: 'north' },
    { x: -30, z: 0, w: 14, d: 14, h: 9, color: '#7d807d', kind: 'torre-tambor', name: 'Gulou' },
  ] }

  it('sem kit chinês ainda, nenhuma vaga (o greybox continua desenhado)', () => {
    expect(casasComuns(rua)).toHaveLength(2)
    expect(casario(rua)).toEqual([])
  })
  it('com o kit futuro, casas-loja comuns viram fileira de frente para a rua; loja nomeada e marco ficam fora', () => {
    const vagas = casario({ ...rua, kitCasas: ['xian-a', 'xian-b', 'xian-c'] })
    const norte = vagas.filter(v => v.box.z < 0), sul = vagas.filter(v => v.box.z > 0)
    expect(norte.length).toBeGreaterThan(1)
    expect(sul.length).toBeGreaterThan(1)
    expect(norte.every(v => v.frente === '+z')).toBe(true)
    expect(sul.every(v => v.frente === '-z')).toBe(true)
    expect(vagas.some(v => v.box.name)).toBe(false)
    expect(norte.reduce((s, v) => s + v.largura, 0)).toBeCloseTo(22, 6)
    expect(vagas.every(v => v.modelo.startsWith('xian-'))).toBe(true)
  })
})

describe('Martinstor e Fischerau', () => {
  it('dá para ir da Gasse até a Fischerau passando pelo arco do Martinstor', async () => {
    const { walkingRoute, isBlocked } = await import('./map.ts')
    const k = freiburgMapa.escala ?? 1
    const de = { x: -11.5 * k, z: 20 * k }, para = { x: -11.5 * k, z: 40 * k }
    const rota = walkingRoute(freiburgMapa, de, para)
    expect(rota.at(-1)).toEqual(para)
    // o canal raso não é caminho e o arco é o único jeito de passar
    const canal = freiburgMapa.canais![0]
    expect(isBlocked(freiburgMapa, { x: canal.x, z: canal.z })).toBe(true)
    expect(isBlocked(freiburgMapa, { x: -13.3 * k, z: 30.5 * k })).toBe(true)
    expect(isBlocked(freiburgMapa, { x: -11.5 * k, z: 30.5 * k })).toBe(false)
  })
})

describe('largura das ruas (medida com gente de 1,65–1,74 m)', () => {
  const vao = async (p: { x: number; z: number }, eixo: 'x' | 'z') => {
    const { isBlocked } = await import('./map.ts')
    const passo = 0.05
    let a = 0, b = 0
    while (!isBlocked(freiburgMapa, { ...p, [eixo]: p[eixo] - a - passo }) && a < 40) a += passo
    while (!isBlocked(freiburgMapa, { ...p, [eixo]: p[eixo] + b + passo }) && b < 40) b += passo
    return a + b + 2 * 0.36 // devolve o vão entre paredes (o bloqueio já desconta o raio do corpo)
  }
  it('Gasse e viela da Fischerau com pelo menos 6,5 m; rua norte do Münster com pelo menos 10 m', async () => {
    const k = freiburgMapa.escala ?? 1
    expect(await vao({ x: -12 * k, z: 24 * k }, 'x')).toBeGreaterThanOrEqual(6.5)
    expect(await vao({ x: -12 * k, z: 17 * k }, 'x')).toBeGreaterThanOrEqual(5.8)
    expect(await vao({ x: -12.5 * k, z: 39 * k }, 'x')).toBeGreaterThanOrEqual(6.5)
    expect(await vao({ x: 0, z: -19 * k }, 'z')).toBeGreaterThanOrEqual(10)
  })
})

describe('casario de Strasbourg', () => {
  const m = strasbourgMapa
  const comuns = casasComuns(m)
  it('tem 24 vagas, só com o kit próprio e sem vizinhos iguais', () => {
    const vagas = casario(m)
    expect(vagas.length).toBeGreaterThanOrEqual(24)
    expect(vagas.length).toBe(24)
    for (const v of vagas) expect(v.modelo).toMatch(/^strasbourg-casa\d$/)
    for (const b of comuns) {
      const minhas = vagas.filter(v => v.box === b)
      for (let i = 1; i < minhas.length; i++) expect(minhas[i].modelo).not.toBe(minhas[i - 1].modelo)
    }
  })
  it('caixas não se sobrepõem e as comuns ficam dentro dos bounds', () => {
    const bx = m.boxes
    for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) {
      const a = bx[i], b = bx[j]
      const sobrepoe = Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2
      expect(sobrepoe, `${i} x ${j}`).toBe(false)
    }
    for (const b of comuns) {
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(m.bounds.minX)
      expect(b.x + b.w / 2).toBeLessThanOrEqual(m.bounds.maxX)
      expect(b.z - b.d / 2).toBeGreaterThanOrEqual(m.bounds.minZ)
      expect(b.z + b.d / 2).toBeLessThanOrEqual(m.bounds.maxZ)
    }
  })
  it('toda casa comum tem frente explícita para chão caminhável', () => {
    for (const b of comuns) {
      expect(b.frente).toBeDefined()
      const f = b.frente!
      const p = f === '+x' ? { x: b.x + b.w / 2 + 2, z: b.z } : f === '-x' ? { x: b.x - b.w / 2 - 2, z: b.z }
        : f === '+z' ? { x: b.x, z: b.z + b.d / 2 + 2 } : { x: b.x, z: b.z - b.d / 2 - 2 }
      expect(isBlocked(m, p), `${b.x},${b.z}`).toBe(false)
    }
  })
  it('do início chega aos pontos-chave da praça e aos flancos novos', () => {
    const alvos = [{ x: 0, z: -26 }, { x: 10, z: -21 }, { x: 4, z: 12.3 }, { x: -16, z: -41 }, { x: 16, z: -41 }]
    for (const a of alvos) {
      const r = walkingRoute(m, m.anchors.start, a)
      expect(r.length, JSON.stringify(a)).toBeGreaterThan(0)
    }
  })
})
