// Falas soltas ao passar perto de um morador: tocam o mp3 já pago do acervo, sem abrir diálogo.
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { AMBIENT_GAP, TALK_RADIUS, ambientStep, newGame, npcPos } from './game.ts'
import { clipId } from './clip.ts'

describe('aoPassar', () => {
  it('cada fala tem mp3 no manifesto, idêntico ao do acervo', () => {
    const mf = JSON.parse(readFileSync('public/voz/manifest.json', 'utf8'))
    const ac = JSON.parse(readFileSync('acervo/legado-idiomas/manifesto.json', 'utf8')).itens
    for (const l of freiburg.aoPassar ?? []) {
      const c = mf.clips.find((x: { id: string }) => x.id === clipId(l))
      expect(c?.de, l.de).toBe(l.de)
      expect(existsSync(`public/voz/${c.file}`)).toBe(true)
      expect(ac.some((a: { sha256?: string; texto?: string }) => a.sha256 === c.sha256 && a.texto === l.de)).toBe(true)
      expect(mf.voices[l.who]?.id, l.who).toBeTruthy()
    }
  })

  it('perto da Frau Yilmaz ouve uma fala e só ouve outra depois do intervalo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1')
    const p = npcPos(g, 'yilmaz')
    g.state.player = { x: p.x + TALK_RADIUS + 1.5, z: p.z }
    g.state.phase = 'explorar'
    expect(ambientStep(g)).toBe(true)
    expect(g.state.bubble?.line.who).toBe('yilmaz')
    g.state.bubble = null
    g.state.t += AMBIENT_GAP / 2
    expect(ambientStep(g)).toBe(false)
    g.state.t += AMBIENT_GAP
    expect(ambientStep(g)).toBe(true)
  })

  it('longe de todos não fala nada', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1')
    g.state.player = { x: 500, z: 500 }
    g.state.phase = 'explorar'
    expect(ambientStep(g)).toBe(false)
  })
})
