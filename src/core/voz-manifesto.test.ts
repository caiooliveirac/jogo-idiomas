// Manifesto de vozes por cidade (zonas, 07/12/2026): juntar e separar não perdem nada e são estáveis.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { juntar, lerPartes, separar } from '../../scripts/voz-manifesto.mjs'

const clip = (id: string, city: string, extra: Record<string, unknown> = {}) =>
  ({ id, file: `${id}.mp3`, voice: 'v', scene: 'A1 x', city, lang: city === 'kyoto' ? 'ja' : 'de', de: id, pt: id, ...extra })
const manifesto = () => ({
  v: 1, lang: 'de', langs: ['de', 'ja'], model: 'eleven_v4', flow_id: 'f', made: '2026-12-07',
  voices: { v: { id: 'abc', name: 'A', role: 'r' } },
  clips: [clip('a', 'freiburg'), clip('b', 'kyoto'), clip('c', 'freiburg', { bytes: 10, sha256: 'x' })],
})
let dirs: string[] = []
const tmp = () => { const d = mkdtempSync(join(tmpdir(), 'voz-')); dirs.push(d); return d }
afterEach(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); dirs = [] })
const ler = (d: string) => JSON.parse(readFileSync(join(d, 'manifest.json'), 'utf8'))

describe('manifesto de vozes por cidade', () => {
  it('separar e juntar devolve o mesmo manifesto, na ordem do mundo', () => {
    const d = tmp()
    separar(d, manifesto())
    const partes = lerPartes(d, ['freiburg', 'kyoto'])!
    expect(Object.keys(partes.cidades)).toEqual(['freiburg', 'kyoto'])
    const m = juntar(d, ['freiburg', 'kyoto'])
    const { made: _a, ...semData } = m
    const { made: _b, ...esperado } = manifesto()
    expect({ ...semData, clips: [...m.clips].sort((x, y) => x.id.localeCompare(y.id)) })
      .toEqual({ ...esperado, clips: [...esperado.clips].sort((x, y) => x.id.localeCompare(y.id)) })
    expect(ler(d).clips.map((c: { id: string }) => c.id)).toEqual(['a', 'c', 'b'])
  })

  it('cada cidade só tem os próprios clipes', () => {
    const d = tmp()
    separar(d, manifesto())
    const fr = JSON.parse(readFileSync(join(d, 'manifest', 'freiburg.json'), 'utf8'))
    expect(fr.clips.map((c: { id: string }) => c.id)).toEqual(['a', 'c'])
    expect(JSON.parse(readFileSync(join(d, 'manifest', '_base.json'), 'utf8')).voices.v.id).toBe('abc')
  })

  it('mp3 gerado e esquecido no manifest.json não se perde ao juntar (vai para a parte da cidade)', () => {
    const d = tmp()
    separar(d, manifesto())
    juntar(d, ['freiburg', 'kyoto'])
    const m = ler(d)
    m.clips.find((c: { id: string }) => c.id === 'b').sha256 = 'novo'
    m.clips.find((c: { id: string }) => c.id === 'b').bytes = 99
    writeFileSync(join(d, 'manifest.json'), JSON.stringify(m))
    juntar(d, ['freiburg', 'kyoto'])
    const ky = JSON.parse(readFileSync(join(d, 'manifest', 'kyoto.json'), 'utf8'))
    expect(ky.clips[0]).toMatchObject({ id: 'b', sha256: 'novo', bytes: 99 })
  })

  it('sem partes, o primeiro juntar separa o manifest.json que existir', () => {
    const d = tmp()
    writeFileSync(join(d, 'manifest.json'), JSON.stringify(manifesto()))
    const m = juntar(d, ['freiburg', 'kyoto'])
    expect(m.clips).toHaveLength(3)
    expect(lerPartes(d, [])).not.toBeNull()
  })
})
