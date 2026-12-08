import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { aceitarConvite, encerrarConversa, newGame, npcPos, step, type Game } from './game.ts'

const jogo = (convite = true) => newGame(freiburg, freiburgMapa, 'A2', { now: Date.UTC(2026, 11, 7, 10), convite }, rpg)
const sommer = freiburg.npcs.find(n => n.id === 'sommer')!
const passos = (g: Game, n = 5) => { for (let i = 0; i < n; i++) step(g, 0.1) }
const perto = (g: Game, at = sommer.at) => { g.state.player = { x: at.x + 1.2, z: at.z } }

describe('conversa por convite (o jogador decide)', () => {
  it('parar perto de um morador só convida; a conversa abre quando o jogador aceita', () => {
    const g = jogo()
    perto(g); passos(g)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.convite).toMatchObject({ quem: 'sommer', node: sommer.node })
    expect(aceitarConvite(g)).toBe(true)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.node).toBe(sommer.node)
    expect(g.state.convite).toBeNull()
  })

  it('ir até o morador (tocar nele, no chamado ou no mapa) é intenção clara: abre direto', () => {
    const g = jogo()
    perto(g)
    g.state.target = { ...sommer.at }
    step(g, 0.05)
    expect(g.state.phase).toBe('dialogo')
  })

  it('quem passa a caminho de outro lugar não recebe convite nem conversa', () => {
    const g = jogo()
    perto(g)
    g.state.target = { x: sommer.at.x - 30, z: sommer.at.z }
    step(g, 0.05)
    expect(g.state.convite ?? null).toBeNull()
    expect(g.state.phase).toBe('explorar')
  })

  it('sair a qualquer momento: o morador se despede no idioma, o capítulo continua e o convite volta depois de se afastar', () => {
    const g = jogo()
    perto(g); passos(g); aceitarConvite(g)
    expect(encerrarConversa(g)).toBe(true)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.bubble?.line.de).toBe(freiburg.helpers.bye)
    expect(g.state.flags).not.toContain(sommer.done)
    passos(g)
    expect(g.state.convite ?? null).toBeNull() // não insiste logo em seguida
    g.state.player = { x: sommer.at.x + 12, z: sommer.at.z }; passos(g)
    perto(g); passos(g)
    expect(g.state.convite?.quem).toBe('sommer')
  })

  it('sair da Lena na fuga do barco desfaz o "já conversou": o convite dela volta', () => {
    const g = jogo()
    g.state.player = { ...npcPos(g, 'lena') }
    for (let i = 0; i < 80 && !g.state.convite; i++) { g.state.player = { ...npcPos(g, 'lena') }; step(g, 0.1) }
    expect(g.state.convite?.quem).toBe('lena')
    aceitarConvite(g)
    expect(g.state.flags).toContain('falou_lena')
    encerrarConversa(g)
    expect(g.state.flags).not.toContain('falou_lena')
  })

  it('sem o modo convite (testes e robô) tudo continua abrindo sozinho', () => {
    const g = jogo(false)
    perto(g); passos(g)
    expect(g.state.phase).toBe('dialogo')
  })

  it('toda cidade tem despedida no próprio idioma', () => {
    expect(freiburg.helpers.bye).toMatch(/Tschüss/)
  })
})
