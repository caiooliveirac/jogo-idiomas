import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { freiburgMapa } from '../content/freiburg-mapa.ts'

const modelos = [...freiburgMapa.boxes.flatMap(b => b.modelo ? [b.modelo.nome] : []), ...freiburgMapa.props.flatMap(p => p.modelo ? [p.modelo.nome] : [])]

describe('marcos pintados de Freiburg', () => {
  it('os cinco marcos têm modelo, arquivo em public/modelos e crédito registrado', () => {
    expect(modelos.sort()).toEqual(['fischbrunnen', 'kaufhaus', 'kornhaus', 'martinstor', 'mercado1', 'mercado2', 'mercado3', 'mercado4', 'mercado5', 'mercado6', 'muenster', 'schwabentor', 'weinstube', 'werkstatt', 'archiv'].sort())
    const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
    for (const m of modelos) {
      expect(existsSync(`public/modelos/${m}.glb`), m).toBe(true)
      expect(creditos, m).toContain(`${m}.glb`)
    }
  })
  it('partes do Münster apontam para um prédio com nome', () => {
    const nomes = new Set(freiburgMapa.boxes.map(b => b.name))
    for (const b of freiburgMapa.boxes) if (b.parteDe) expect(nomes.has(b.parteDe)).toBe(true)
  })
})

describe('enfeites e casas com kit próprio', () => {
  it('todo enfeite e toda casa de kit próprio têm arquivo e crédito', () => {
    const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
    const nomes = [...(freiburgMapa.enfeites ?? []).map(e => e.nome), ...freiburgMapa.boxes.flatMap(b => b.kit ?? [])]
    expect(nomes.length).toBeGreaterThan(5)
    for (const n of nomes) { expect(existsSync(`public/modelos/${n}.glb`), n).toBe(true); expect(creditos, n).toContain(`${n}.glb`) }
  })
})

// Cidades do motor visual (skill jogo-cidade-visual): todo modelo tem arquivo e crédito; marco domina a rua.
describe('marcos de Strasbourg (motor visual)', async () => {
  const { strasbourgMapa } = await import('../content/strasbourg-mapa.ts')
  // @ts-expect-error script .mjs sem tipos
  const { frente } = await import('../../scripts/frente.mjs')
  const altura = async (b: (typeof strasbourgMapa.boxes)[number]) => {
    const s: number[] = (await frente(`public/modelos/${b.modelo!.nome}.glb`)).tamanho
    const a = b.modelo!.area ?? b, deitado = Math.abs(Math.sin(b.modelo!.giro ?? 0)) > 0.5
    return s[1] * Math.min(a.w / (deitado ? s[2] : s[0]), a.d / (deitado ? s[0] : s[2]))
  }
  it('Cathédrale e Kammerzell têm modelo, arquivo e crédito', () => {
    const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
    const nomes = strasbourgMapa.boxes.flatMap(b => b.modelo ? [b.modelo.nome] : [])
    expect(nomes).toEqual(expect.arrayContaining(['strasbourg-cathedrale', 'strasbourg-kammerzell', 'strasbourg-ponts-couverts']))
    for (const n of nomes) { expect(existsSync(`public/modelos/${n}.glb`), n).toBe(true); expect(creditos, n).toContain(`${n}.glb`) }
  })
  it('a Cathédrale passa de 40 m e a Kammerzell fica entre 14 e 24 m', async () => {
    const por = (n: string) => strasbourgMapa.boxes.find(b => b.name === n)!
    expect(await altura(por('Cathédrale'))).toBeGreaterThan(40)
    const k = await altura(por('Maison Kammerzell'))
    expect(k).toBeGreaterThan(14); expect(k).toBeLessThan(24)
  }, 240_000)
})
