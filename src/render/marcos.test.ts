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
