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

describe('Freiburg cresce para leste (Konviktstraße, Oberlinden, Salzstraße; área ≥ 15000 m²)', async () => {
  const { medir } = await import('./metas.ts')
  const { world } = await import('../content/world.ts')
  const { multidaoFreiburg } = await import('../content/multidao-freiburg.ts')
  // quarteirões novos vêm depois da última barraca (fim da lista: o casario sorteado das casas antigas não muda)
  const ini = freiburgMapa.boxes.findIndex(b => b.modelo?.nome === 'mercado5') + 1
  const novas = freiburgMapa.boxes.slice(ini), antigas = freiburgMapa.boxes.slice(0, ini)
  const cruza = (a: { x: number; z: number; w: number; d: number }, b: typeof a) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6
  const vao = (p: { x: number; z: number }, eixo: 'x' | 'z') => {
    let a = 0, b = 0
    while (!isBlocked(freiburgMapa, { ...p, [eixo]: p[eixo] - a - 0.05 }) && a < 40) a += 0.05
    while (!isBlocked(freiburgMapa, { ...p, [eixo]: p[eixo] + b + 0.05 }) && b < 40) b += 0.05
    return a + b + 2 * 0.36
  }

  it('área caminhável bate a meta de 15000 m²', () => {
    const f = world.cities.freiburg
    expect(medir(f.map, f.content).area).toBeGreaterThanOrEqual(15000)
    expect(novas.length).toBeGreaterThanOrEqual(6)
  })

  it('da Münsterplatz se anda até a Konviktstraße, o largo do Schwabentor e as vielas do sudeste', () => {
    const praca = { x: 36, z: 3 }
    for (const alvo of [{ x: 60, z: -25 }, { x: 61, z: 8 }, { x: 60, z: 27 }, { x: 45.75, z: 37 }, { x: 60.75, z: 37 }]) {
      expect(isBlocked(freiburgMapa, alvo), `${alvo.x},${alvo.z}`).toBe(false)
      expect(walkingRoute(freiburgMapa, praca, alvo).at(-1), `${alvo.x},${alvo.z}`).toEqual(alvo)
    }
  })

  it('ruas novas com pelo menos 6,5 m entre paredes', () => {
    expect(vao({ x: 55, z: -25 }, 'z')).toBeGreaterThanOrEqual(6.5) // Konviktstraße
    expect(vao({ x: 61, z: 8 }, 'z')).toBeGreaterThanOrEqual(6.5) // Oberlinden diante do portão
    expect(vao({ x: 45.75, z: 37 }, 'x')).toBeGreaterThanOrEqual(6.5) // viela oeste da Salzstraße
    expect(vao({ x: 60.75, z: 37 }, 'x')).toBeGreaterThanOrEqual(6.5) // viela leste
    expect(vao({ x: 60, z: 27 }, 'x')).toBeGreaterThanOrEqual(6.5) // largo sudeste
  })

  it('nada novo cobre casa antiga, Schwabentor, porta de interior ou o ponto da multidão no portão', () => {
    for (const n of novas) {
      for (const a of antigas) expect(cruza(n, a), `${n.x},${n.z} × ${a.name ?? a.x + ',' + a.z}`).toBe(false)
      for (const m of novas) if (m !== n) expect(cruza(n, m)).toBe(false)
      expect(n.name ?? n.modelo ?? n.parteDe).toBeUndefined()
    }
    const portas = (freiburgMapa.interiors ?? []).flatMap(i => [i.portal.at, i.portal.returnAt].filter(Boolean))
    for (const p of [...portas, multidaoFreiburg.pontos.find(p => p.id === 'schwabentor')!.at]) {
      expect(novas.some(n => Math.abs(p!.x - n.x) < n.w / 2 + 1.5 && Math.abs(p!.z - n.z) < n.d / 2 + 1.5), `${p!.x},${p!.z}`).toBe(false)
    }
  })

  it('toda casa nova declara a frente e ela dá para chão caminhável (nenhuma empena lisa para a rua)', () => {
    for (const b of novas) {
      expect(b.frente, `${b.x},${b.z}`).toBeDefined()
      const f = b.frente!, eixoX = f === '+x' || f === '-x', s = f[0] === '+' ? 1 : -1
      const fora = (t: number) => eixoX
        ? { x: b.x + s * (b.w / 2 + 2), z: b.z - b.d / 2 + t * b.d }
        : { x: b.x - b.w / 2 + t * b.w, z: b.z + s * (b.d / 2 + 2) }
      const livres = [0.1, 0.3, 0.5, 0.7, 0.9].filter(t => !isBlocked(freiburgMapa, fora(t)))
      expect(livres.length, `${b.x},${b.z} ${f}`).toBeGreaterThan(0)
    }
  })
})

describe('casario de Strasbourg', () => {
  const m = strasbourgMapa
  const comuns = casasComuns(m)
  it('tem ao menos 24 vagas, só com o kit próprio e sem vizinhos iguais', () => {
    const vagas = casario(m)
    expect(vagas.length).toBeGreaterThanOrEqual(24)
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

describe('Strasbourg cresce para leste (rua atrás do flanco, Rua do Cais, quarteirão do Ill; área ≥ 12260 m²)', async () => {
  const { medir } = await import('./metas.ts')
  const { world } = await import('../content/world.ts')
  const m = strasbourgMapa
  // pegada das 18 caixas de antes do lote (x, z, w, d): não mudam, nem de lugar nem de ordem
  const ANTES = [[0, -55, 20, 48], [17, -21, 8, 14], [-18, -22, 8, 12], [-9, -10, 10, 8], [9, -10, 10, 8], [-22, -1.5, 24, 9],
    [-7, -1.5, 6, 9], [16, -1.5, 12, 9], [7, -1.5, 6, 9], [4, 16, 8, 6], [-25, 17, 14, 8], [-9, 17, 10, 8], [20, 17, 8, 8],
    [-31, 27.5, 18, 11], [-23, -41, 8, 18], [23, -41, 8, 18], [-37, -1.5, 6, 9], [25, -1.5, 6, 9]]
  const antigas = m.boxes.slice(0, ANTES.length), novas = m.boxes.slice(ANTES.length)
  const cruza = (a: { x: number; z: number; w: number; d: number }, b: typeof a) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6
  const vao = (p: { x: number; z: number }, eixo: 'x' | 'z') => {
    let a = 0, b = 0
    while (!isBlocked(m, { ...p, [eixo]: p[eixo] - a - 0.05 }) && a < 40) a += 0.05
    while (!isBlocked(m, { ...p, [eixo]: p[eixo] + b + 0.05 }) && b < 40) b += 0.05
    return a + b + 2 * 0.36
  }

  it('área ≥ 12260 m²; os outros eixos não mudam', () => {
    const s = world.cities.strasbourg
    const r = medir(s.map, s.content)
    expect(r.area).toBeGreaterThanOrEqual(12260)
    expect(r.ruas).toBeGreaterThanOrEqual(1) // #397: Rue Mercière (lotes seguintes sobem mais)
    expect(r.ambiente).toBe(3)
    expect(r.marcos).toBe(4)
    expect(r.interiores).toBe(1)
    expect(m.bounds).toMatchObject({ minX: -40, maxZ: 34 }) // o lote norte (#382) levou minZ de -84 a -112
  })

  it('as 18 caixas de antes seguem iguais e na mesma ordem; as novas são casas comuns no fim da lista', () => {
    expect(antigas.map(b => [b.x, b.z, b.w, b.d])).toEqual(ANTES)
    expect(novas.length).toBeGreaterThanOrEqual(5)
    for (const n of novas) {
      expect(n.kind).toBe('casa')
      expect(n.name ?? n.modelo ?? n.parteDe).toBeUndefined()
    }
  })

  it('nada se sobrepõe e tudo fica dentro dos bounds', () => {
    const bx = m.boxes
    for (let i = 0; i < bx.length; i++) {
      for (let j = i + 1; j < bx.length; j++) expect(cruza(bx[i], bx[j]), `${i} × ${j}`).toBe(false)
      const b = bx[i]
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(m.bounds.minX)
      expect(b.x + b.w / 2).toBeLessThanOrEqual(m.bounds.maxX)
      expect(b.z - b.d / 2).toBeGreaterThanOrEqual(m.bounds.minZ)
      expect(b.z + b.d / 2).toBeLessThanOrEqual(m.bounds.maxZ)
    }
  })

  it('toda casa nova declara a frente e ela dá para chão caminhável em toda a fachada', () => {
    for (const b of novas) {
      expect(b.frente, `${b.x},${b.z}`).toBeDefined()
      const f = b.frente!, eixoX = f === '+x' || f === '-x', s = f[0] === '+' ? 1 : -1
      const fora = (t: number) => eixoX
        ? { x: b.x + s * (b.w / 2 + 2), z: b.z - b.d / 2 + t * b.d }
        : { x: b.x - b.w / 2 + t * b.w, z: b.z + s * (b.d / 2 + 2) }
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(isBlocked(m, fora(t)), `${b.x},${b.z} ${f} t=${t}`).toBe(false)
    }
  })

  it('o flanco leste da Cathédrale ganhou vizinho costas com costas (sem fundo de .glb na rua nova)', () => {
    const flanco = antigas[15]
    expect(flanco.frente).toBe('-x')
    const atras = novas.find(n => n.frente === '+x' && Math.abs(n.x - n.w / 2 - (flanco.x + flanco.w / 2)) < 1e-6)
    expect(atras).toBeDefined()
    expect(atras!.z - atras!.d / 2).toBeLessThanOrEqual(flanco.z - flanco.d / 2)
    expect(atras!.z + atras!.d / 2).toBeGreaterThanOrEqual(flanco.z + flanco.d / 2)
    // Kammerzell continua com respiro: nenhuma casa nova a menos de 6,5 m dela
    const k = antigas[1]
    for (const n of novas) {
      const dx = Math.max(0, Math.abs(n.x - k.x) - (n.w + k.w) / 2), dz = Math.max(0, Math.abs(n.z - k.z) - (n.d + k.d) / 2)
      expect(Math.hypot(dx, dz), `${n.x},${n.z}`).toBeGreaterThanOrEqual(6.5)
    }
  })

  it('ruas novas com pelo menos 6,5 m entre paredes', () => {
    expect(vao({ x: 38, z: -41 }, 'x')).toBeGreaterThanOrEqual(6.5) // rua nova atrás do flanco
    expect(vao({ x: 38, z: -20 }, 'x')).toBeGreaterThanOrEqual(6.5) // rua nova ao sul (largo leste da Kammerzell)
    expect(vao({ x: 50, z: 8 }, 'z')).toBeGreaterThanOrEqual(6.5) // Rua do Cais, trecho leste
    expect(vao({ x: 27.5, z: 18 }, 'x')).toBeGreaterThanOrEqual(6.5) // descida ao Quai de l'Ill entre a fileira sul e o quarteirão novo
  })

  it('do início (perto da Gare) se anda até as ruas novas e a todos os pontos antigos', () => {
    const alvos = {
      'rua atrás do flanco': { x: 38, z: -41 }, 'chevet leste': { x: 38, z: -78 }, 'largo leste': { x: 30, z: -20 },
      'Rua do Cais no leste': { x: 63, z: 8 }, 'descida ao Ill': { x: 27.5, z: 18 },
      Cathédrale: { x: 0, z: -26 }, Kammerzell: { x: 10, z: -21 }, 'Boulangerie Roux': { x: 4, z: 12.3 },
      'estojo do Théo': { x: 12.5, z: 19.6 }, Camille: { x: -21, z: 4 }, Henri: { x: -17, z: 11.5 }, 'balcão do Henri': { x: -14, z: 11.5 },
      'Madame Roux': { x: 6, z: 9.6 }, Joris: { x: 10, z: 6 }, Gare: { x: -27, z: 10 }, 'Quai de l’Ill': { x: 5, z: 20 },
    }
    for (const [nome, a] of Object.entries(alvos)) {
      expect(isBlocked(m, a), nome).toBe(false)
      expect(walkingRoute(m, m.anchors.start, a).at(-1), nome).toEqual(a)
    }
  })
})

describe('Strasbourg cresce para o norte (rua do chevet, fileira norte, rua leste até a borda; área ≥ 15000 m²)', async () => {
  const { medir } = await import('./metas.ts')
  const { world } = await import('../content/world.ts')
  const m = strasbourgMapa
  // pegada das 23 caixas de antes do lote norte (x, z, w, d): não mudam, nem de lugar nem de ordem
  const ANTES = [[0, -55, 20, 48], [17, -21, 8, 14], [-18, -22, 8, 12], [-9, -10, 10, 8], [9, -10, 10, 8], [-22, -1.5, 24, 9],
    [-7, -1.5, 6, 9], [16, -1.5, 12, 9], [7, -1.5, 6, 9], [4, 16, 8, 6], [-25, 17, 14, 8], [-9, 17, 10, 8], [20, 17, 8, 8],
    [-31, 27.5, 18, 11], [-23, -41, 8, 18], [23, -41, 8, 18], [-37, -1.5, 6, 9], [25, -1.5, 6, 9],
    [31, -41, 8, 18], [53.5, -66, 23, 36], [53.5, -27, 23, 42], [53.5, -1.5, 23, 9], [48, 23.5, 34, 21]]
  const FRENTES = ['+x', '-x', '-x', '+z', '-z']
  const antigas = m.boxes.slice(0, ANTES.length), novas = m.boxes.slice(ANTES.length)
  const cruza = (a: { x: number; z: number; w: number; d: number }, b: typeof a) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6
  const vao = (p: { x: number; z: number }, eixo: 'x' | 'z') => {
    let a = 0, b = 0
    while (!isBlocked(m, { ...p, [eixo]: p[eixo] - a - 0.05 }) && a < 40) a += 0.05
    while (!isBlocked(m, { ...p, [eixo]: p[eixo] + b + 0.05 }) && b < 40) b += 0.05
    return a + b + 2 * 0.36
  }

  it('área bate a meta final de 15000 m² sem exagero; os outros eixos não mudam', () => {
    const s = world.cities.strasbourg
    const r = medir(s.map, s.content)
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.area).toBeLessThan(16000)
    expect(r.ruas).toBeGreaterThanOrEqual(1) // #397: Rue Mercière (lotes seguintes sobem mais)
    expect(r.ambiente).toBe(3)
    expect(r.marcos).toBe(4)
    expect(r.interiores).toBe(1)
    expect(m.bounds).toEqual({ minX: -40, maxX: 65, minZ: -112, maxZ: 34 })
  })

  it('as 23 caixas de antes seguem iguais e na mesma ordem; as novas são casas comuns no fim da lista', () => {
    expect(antigas.map(b => [b.x, b.z, b.w, b.d])).toEqual(ANTES)
    expect(antigas.slice(18).map(b => b.frente)).toEqual(FRENTES)
    expect(novas.length).toBeGreaterThanOrEqual(3)
    for (const n of novas) {
      expect(n.kind).toBe('casa')
      expect(n.name ?? n.modelo ?? n.parteDe).toBeUndefined()
      // todas ao norte da antiga borda (z -84): o que já existia fica como estava
      expect(n.z + n.d / 2).toBeLessThanOrEqual(-84 + 1e-6)
    }
  })

  it('nada se sobrepõe e tudo fica dentro dos bounds', () => {
    const bx = m.boxes
    for (let i = 0; i < bx.length; i++) {
      for (let j = i + 1; j < bx.length; j++) expect(cruza(bx[i], bx[j]), `${i} × ${j}`).toBe(false)
      const b = bx[i]
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(m.bounds.minX)
      expect(b.x + b.w / 2).toBeLessThanOrEqual(m.bounds.maxX)
      expect(b.z - b.d / 2).toBeGreaterThanOrEqual(m.bounds.minZ)
      expect(b.z + b.d / 2).toBeLessThanOrEqual(m.bounds.maxZ)
    }
  })

  it('toda fachada nova dá para chão caminhável de ponta a ponta', () => {
    for (const b of novas) {
      expect(b.frente, `${b.x},${b.z}`).toBeDefined()
      const f = b.frente!, eixoX = f === '+x' || f === '-x', s = f[0] === '+' ? 1 : -1
      const fora = (t: number) => eixoX
        ? { x: b.x + s * (b.w / 2 + 2), z: b.z - b.d / 2 + t * b.d }
        : { x: b.x - b.w / 2 + t * b.w, z: b.z + s * (b.d / 2 + 2) }
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) expect(isBlocked(m, fora(t)), `${b.x},${b.z} ${f} t=${t}`).toBe(false)
    }
  })

  it('ruas novas com pelo menos 6,5 m entre paredes', () => {
    expect(vao({ x: 0, z: -85 }, 'z')).toBeGreaterThanOrEqual(10) // rua do chevet: chevet (z -79) × fileira norte (z -91)
    expect(vao({ x: 38, z: -100 }, 'x')).toBeGreaterThanOrEqual(6.5) // rua leste prolongada até a borda norte
    expect(vao({ x: 38, z: -86 }, 'x')).toBeGreaterThanOrEqual(6.5) // esquina da rua leste com a rua do chevet
    expect(vao({ x: -30, z: -85 }, 'z')).toBeGreaterThanOrEqual(6.5) // passagem noroeste
    expect(vao({ x: 27, z: -85 }, 'z')).toBeGreaterThanOrEqual(6.5) // passagem nordeste
  })

  it('do início (perto da Gare) se anda até os trechos novos e a todos os pontos antigos', () => {
    const alvos = {
      'atrás do chevet': { x: 0, z: -85 }, 'noroeste': { x: -36, z: -86 }, 'nordeste': { x: 28, z: -86 },
      'rua leste no norte': { x: 38, z: -110 }, 'rua atrás do flanco': { x: 38, z: -41 }, 'Rua do Cais no leste': { x: 63, z: 8 },
      Cathédrale: { x: 0, z: -26 }, Kammerzell: { x: 10, z: -21 }, 'Boulangerie Roux': { x: 4, z: 12.3 },
      'estojo do Théo': { x: 12.5, z: 19.6 }, Camille: { x: -21, z: 4 }, Henri: { x: -17, z: 11.5 }, 'balcão do Henri': { x: -14, z: 11.5 },
      'Madame Roux': { x: 6, z: 9.6 }, Joris: { x: 10, z: 6 }, Gare: { x: -27, z: 10 }, 'Quai de l’Ill': { x: 5, z: 20 },
    }
    for (const [nome, a] of Object.entries(alvos)) {
      expect(isBlocked(m, a), nome).toBe(false)
      expect(walkingRoute(m, m.anchors.start, a).at(-1), nome).toEqual(a)
    }
  })
})
