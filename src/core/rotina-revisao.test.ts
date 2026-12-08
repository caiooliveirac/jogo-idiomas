// Revisão adversarial (#610) das rotinas vivas: pausa/retomada na conversa livre (conversaCom),
// relógio de trabalho congelado no diálogo, comerciantes com `work` noutras cidades (Strasbourg/Kyoto)
// e a regra de que quem só passa de ronda não rouba a conversa de quem o jogador foi encontrar.
// Tudo determinístico, sem navegador: a prova é sobre posição, relógio e fase.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { leaveConversation, newGame, npcPos, npcRotina, setNpcFocus, setTarget, step, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { trabalho } from './trabalho.ts'

const DT = 1 / 30
const entrar = (now: number, extra: Record<string, unknown> = {}) =>
  newGame(freiburg, freiburgMapa, 'A2', { now, freeExplore: true, ...extra }, rpg)

/** Uma entrada em que o morador de ronda já esteja a caminho no quadro inicial. */
function entradaComAndando(id: string, base = 5_000): Game {
  for (let k = 0; k < 60; k++) {
    const g = entrar(base + k * 977_000)
    if (npcRotina(g, id)?.andando) return g
  }
  throw new Error(`nenhuma entrada com ${id} andando`)
}

describe('conversa livre (conversaCom) para o morador e retoma do mesmo ponto', () => {
  it('morador de ronda andando congela durante a conversa livre e retoma sem salto', () => {
    const g = entradaComAndando('haruto')
    g.state.player = { x: -50, z: -40 } // longe de todos: isola a pausa (a pausa não depende da distância)
    const antes = npcPos(g, 'haruto')
    g.state.conversaCom = 'haruto'
    for (let k = 0; k < 30 * 12; k++) step(g, DT)
    expect(dist(npcPos(g, 'haruto'), antes)).toBeLessThan(1e-6) // não saiu do lugar
    expect(g.state.npcPausa?.haruto).toBeGreaterThan(11) // o relógio dele descontou a conversa
    g.state.conversaCom = null
    let prev = npcPos(g, 'haruto'), andou = 0
    for (let k = 0; k < 30 * 20; k++) {
      step(g, DT)
      const p = npcPos(g, 'haruto')
      expect(dist(prev, p)).toBeLessThanOrEqual(1.5 * 0.72 * DT + 1e-6) // sem teleporte
      andou += dist(prev, p)
      prev = p
    }
    expect(andou).toBeGreaterThan(0.5) // voltou a andar
  })

  it('a conversa livre também congela o relógio de trabalho (workClock) e retoma sem salto', () => {
    const g = entrar(3_000)
    g.state.conversaCom = 'hug'
    const w0 = g.state.workClock
    for (let k = 0; k < 30 * 8; k++) step(g, DT)
    expect(g.state.workClock).toBe(w0) // Hug da rua não salta ao fechar a conversa
    g.state.conversaCom = null
    for (let k = 0; k < 30 * 2; k++) step(g, DT)
    expect(g.state.workClock).toBeGreaterThan(w0)
  })

  it('Frau Hug dentro da padaria: conversa livre congela a posição e retoma do mesmo ponto', () => {
    const g = entrar(3_000)
    g.state.interior = { id: 'padaria-hug', returnAt: { ...freiburgMapa.anchors.hug }, returnHeading: 0 }
    // anda um pouco até estar num trecho (não numa pausa)
    for (let k = 0; k < 30 * 3; k++) step(g, DT)
    const antes = npcPos(g, 'hug')
    g.state.conversaCom = 'hug'
    const w0 = g.state.workClock
    for (let k = 0; k < 30 * 10; k++) step(g, DT)
    expect(g.state.workClock).toBe(w0)
    expect(dist(npcPos(g, 'hug'), antes)).toBeLessThan(1e-6)
    g.state.conversaCom = null
    let prev = npcPos(g, 'hug')
    for (let k = 0; k < 30 * 6; k++) {
      step(g, DT)
      const p = npcPos(g, 'hug')
      expect(dist(prev, p)).toBeLessThanOrEqual(1.5 * DT + 1e-6) // retomada suave
      prev = p
    }
  })
})

describe('comerciantes com work noutras cidades continuam corretos (#610, eixo 4)', () => {
  const casos: [string, string][] = [['strasbourg', 'roux'], ['strasbourg', 'lucie'], ['kyoto', 'tanaka']]
  for (const [cidade, id] of casos) {
    it(`${cidade}/${id}: trajeto do trabalho caminhável, com pausas, e congela no diálogo sem saltar`, () => {
      const c = world.cities[cidade]
      const n = c.content.npcs.find(x => x.id === id)!
      expect(n.work).toBeTruthy()
      // o trajeto do vai e vem do trabalho (ciclo novo com pausa no meio) não atravessa obstáculo
      let pausas = 0, andando = 0
      for (let t = 0; t < 13; t += 0.05) {
        const w = trabalho(n.at, t)
        expect(isBlocked(c.map, w.pos), `${cidade}/${id} em t=${t.toFixed(2)}`).toBe(false)
        if (w.sentido === 0) pausas++; else andando++
      }
      expect(pausas).toBeGreaterThan(0)
      expect(andando).toBeGreaterThan(0)
      // no diálogo de cena o relógio de trabalho congela: a posição não salta ao abrir nem ao fechar
      const g = newGame(c.content, c.map, 'A1', { now: 3_000, freeExplore: true }, rpg)
      for (let k = 0; k < 30 * 2; k++) step(g, DT)
      const posAntes = trabalho(n.at, g.state.workClock).pos
      g.state.phase = 'dialogo'
      g.state.talking = id
      const w0 = g.state.workClock
      for (let k = 0; k < 30 * 8; k++) step(g, DT)
      expect(g.state.workClock).toBe(w0)
      expect(dist(trabalho(n.at, g.state.workClock).pos, posAntes)).toBeLessThan(1e-6)
      leaveConversation(g)
      let prev = trabalho(n.at, g.state.workClock).pos
      for (let k = 0; k < 30 * 4; k++) {
        step(g, DT)
        const p = trabalho(n.at, g.state.workClock).pos
        expect(dist(prev, p)).toBeLessThanOrEqual(1.5 * DT + 1e-6)
        prev = p
      }
    })
  }
})

describe('quem só passa de ronda não rouba a conversa (#610, eixo 3)', () => {
  it('morador de ronda perto do jogador, mas longe do destino, não abre conversa; o destino escolhido abre', () => {
    const g = entradaComAndando('haruto', 9_000)
    // jogador em cima do Haruto que anda, mas indo até a Sommer (longe): ele não pode ser parado
    g.state.player = { ...npcPos(g, 'haruto') }
    const sommer = freiburg.npcs.find(n => n.id === 'sommer')!
    setTarget(g, sommer.at)
    for (let k = 0; k < 30 * 3; k++) step(g, DT)
    expect(g.state.phase).toBe('explorar') // Haruto cruzando não roubou a vez
    expect(g.state.talking).toBeNull()
    // agora o jogador escolhe o Haruto: a perseguição suave alcança e abre a conversa
    setNpcFocus(g, 'haruto')
    let i = 0
    for (; i < 30 * 60 && g.state.phase !== 'dialogo'; i++) step(g, DT)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.talking).toBe('haruto')
  })
})

describe('determinismo e save (#610, eixo 1)', () => {
  it('a mesma entrada reproduz a mesma rotina; entradas diferentes diferem', () => {
    const a = entrar(42_000), b = entrar(42_000), c = entrar(86_400_000 + 7_777_000)
    for (const id of ['joris', 'haruto', 'yilmaz', 'hug']) {
      expect(npcPos(a, id)).toEqual(npcPos(b, id)) // mesma entrada = mesma posição
    }
    let dif = 0
    for (const id of ['joris', 'haruto', 'yilmaz', 'meier', 'passant']) {
      if (dist(npcPos(a, id), npcPos(c, id)) > 0.5) dif++
    }
    expect(dif).toBeGreaterThanOrEqual(3)
  })

  it('rotinaFase e npcPausa não vazam para a memória salva (são por entrada, fora do save)', () => {
    const mem: Record<string, unknown> = { now: 42_000, freeExplore: true }
    const g = newGame(freiburg, freiburgMapa, 'A2', mem, rpg)
    g.state.conversaCom = 'haruto'
    for (let k = 0; k < 30; k++) step(g, DT)
    expect(g.state.rotinaFase).toBeGreaterThan(0)
    expect(mem.rotinaFase).toBeUndefined()
    expect(mem.npcPausa).toBeUndefined()
    expect(mem.conversaCom).toBeUndefined()
  })
})
