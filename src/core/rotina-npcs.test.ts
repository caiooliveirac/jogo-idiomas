// Rotinas vivas dos moradores (#591): o núcleo é a fonte única da posição, pausa e retomada.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { choose, leaveConversation, newGame, npcPerseguido, npcPos, npcRotina, setNpcFocus, setTarget, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { periodoRonda, ronda, rotinaRonda, trajetoRonda, type Ronda } from './ronda.ts'
import { rondaDoTrabalho, trabalho, trabalhoRotina } from './trabalho.ts'
import { validarRotinas } from './validar-conteudo.ts'

const DT = 1 / 30
const PRACA = ['joris', 'nico', 'haruto', 'mia', 'hoffmann', 'yilmaz', 'meier', 'passant', 'hug']
const entrar = (now: number, extra: Record<string, unknown> = {}) =>
  newGame(freiburg, freiburgMapa, 'A2', { now, freeExplore: true, ...extra }, rpg)
const def = (id: string) => freiburg.npcs.find(n => n.id === id)!

describe('motor de rotina (ronda.ts / trabalho.ts)', () => {
  it('ronda antiga continua igual: mesmo período e mesma posição de `ronda(r, t)`', () => {
    const r: Ronda = { pontos: [{ x: 0, z: 0 }, { x: 10, z: 0 }], velocidade: 1, parada: 3 }
    expect(periodoRonda(r)).toBeCloseTo(26, 6)
    expect(ronda(r, 1).pos).toEqual({ x: 0, z: 0 })
    expect(ronda(r, 1).parado).toBeCloseTo(1, 6)
    expect(ronda(r, 8).pos.x).toBeCloseTo(5, 6) // meio do trecho (smoothstep simétrico)
    expect(ronda(r, 8).velocidade).toBeCloseTo(1.5, 6)
  })

  it('pausas por ponto variam entre voltas, com lugar e olhar ao parar e sem saltos', () => {
    const r = def('joris').ronda!
    const sem = 12345
    const T = periodoRonda(r, sem)
    const paradas: Record<number, number[]> = {}
    let antes = rotinaRonda(r, 0, sem), inicio = antes.andando ? -1 : 0
    for (let t = DT; t <= T + DT; t += DT) {
      const e = rotinaRonda(r, t, sem)
      expect(dist(antes.pos, e.pos)).toBeLessThanOrEqual(1.5 * r.velocidade * DT + 1e-9)
      expect(e.velocidade).toBeLessThanOrEqual(1.5 * r.velocidade + 1e-9)
      if (!e.andando) {
        expect(e.lugar, `ponto ${e.ponto}`).toBeTruthy()
        if (e.olharPara) expect(Math.hypot(e.olhar.x, e.olhar.z)).toBeCloseTo(1, 6)
      }
      if (antes.andando && !e.andando) inicio = t
      if (!antes.andando && e.andando && inicio >= 0) (paradas[antes.ponto] ??= []).push(t - inicio)
      antes = e
    }
    // mais de uma volta no superciclo, e as paradas do mesmo ponto não são todas iguais
    const variadas = Object.values(paradas).filter(ds => ds.length > 1 && Math.max(...ds) - Math.min(...ds) > 0.5)
    expect(variadas.length).toBeGreaterThan(0)
  })

  it('trabalho(at, t) segue igual e a circulação por postos usa o mesmo motor', () => {
    expect(trabalho({ x: 0, z: 0 }, 0).pos).toEqual({ x: -1.2, z: 0 })
    const rt = def('hug').rotinaTrabalho!
    const r = rondaDoTrabalho(rt)
    expect(r.pontos.length).toBe(4) // vaivem: estante → balcão → vitrine → balcão
    const lugares = new Set<string>()
    for (let t = 0; t < periodoRonda(r, 7); t += 0.1) {
      const e = trabalhoRotina(rt, t, 7)
      if (!e.andando && e.lugar) lugares.add(e.lugar)
    }
    expect([...lugares].sort()).toEqual(['balcao', 'estante', 'vitrine'])
  })
})

describe('rotinas vivas na praça de Freiburg', () => {
  it('(a) entradas distintas põem moradores em pontos e fases diferentes, alguns já andando', () => {
    const a = entrar(1_000), b = entrar(86_400_000 + 7_777_000)
    expect(a.state.rotinaFase).not.toBe(b.state.rotinaFase)
    let diferentes = 0, andandoA = 0, andandoB = 0
    for (const id of PRACA) {
      const ra = npcRotina(a, id)!, rb = npcRotina(b, id)!
      expect(ra, id).toBeTruthy()
      if (dist(ra.pos, rb.pos) > 0.5 || Math.abs(ra.fase - rb.fase) > 0.02) diferentes++
      if (ra.andando) andandoA++
      if (rb.andando) andandoB++
    }
    expect(diferentes).toBeGreaterThanOrEqual(5)
    expect(andandoA + andandoB).toBeGreaterThanOrEqual(1)
    // e varrendo várias entradas, sempre há quem já esteja a caminho no quadro inicial
    const comAndando = Array.from({ length: 10 }, (_, k) => entrar(1_000 + k * 3_600_000))
      .filter(g => PRACA.some(id => npcRotina(g, id)!.andando)).length
    expect(comAndando).toBeGreaterThanOrEqual(8)
    // vizinhos não andam em uníssono: na mesma entrada as fases são distintas
    const fases = PRACA.map(id => npcRotina(a, id)!.fase.toFixed(2))
    expect(new Set(fases).size).toBeGreaterThanOrEqual(PRACA.length - 1)
  })

  it('(b) parado sem mexer o jogador: pausa com lugar/olhar → caminhada → outro ponto, com durações variadas', () => {
    const g = entrar(42_000)
    g.state.player = { x: -50, z: -40 } // longe de todo mundo: ninguém para por causa do jogador
    for (const id of ['haruto', 'yilmaz', 'meier', 'joris']) {
      const visitados = new Set<number>()
      const duracoes: number[] = []
      const olhares = new Set<string>()
      let antes = npcRotina(g, id)!, inicio = -1, caminhou = false
      const g2 = entrar(42_000)
      g2.state.player = { x: -50, z: -40 }
      for (let i = 0; i < 30 * 240; i++) {
        step(g2, DT)
        const e = npcRotina(g2, id)!
        expect(dist(antes.pos, e.pos), id).toBeLessThanOrEqual(1.5 * (def(id).ronda?.velocidade ?? 1) * DT + 1e-6)
        if (!e.andando) { visitados.add(e.ponto); if (e.lugar) olhares.add(`${e.lugar}`) }
        if (e.andando) caminhou = true
        if (antes.andando && !e.andando) inicio = g2.state.t
        if (!antes.andando && e.andando && inicio >= 0) duracoes.push(g2.state.t - inicio)
        antes = e
      }
      expect(caminhou, id).toBe(true)
      expect(visitados.size, id).toBeGreaterThanOrEqual(2)
      expect(olhares.size, id).toBeGreaterThanOrEqual(1)
      expect(duracoes.length, id).toBeGreaterThanOrEqual(2)
      expect(Math.max(...duracoes) - Math.min(...duracoes), id).toBeGreaterThan(0.5)
    }
    void g
  })

  it('(c) abordar um morador andando pausa a rotina dele, conclui a conversa e retoma do mesmo ponto', () => {
    for (const modoConvite of [false, true]) {
      // procura uma entrada em que o Haruto (história liberada) já esteja a caminho
      let g: Game | null = null
      for (let k = 0; k < 40 && !g; k++) {
        const c = entrar(5_000 + k * 977_000, { convite: modoConvite })
        c.state.flags.push('haruto:vogt')
        if (npcRotina(c, 'haruto')!.andando) g = c
      }
      expect(g, 'entrada com Haruto andando').not.toBeNull()
      g = g!
      expect(g.state.modoConvite).toBe(modoConvite)
      g.state.player = { x: 22, z: 9.5 }
      setNpcFocus(g, 'haruto')
      let i = 0
      for (; i < 30 * 60 && g.state.phase !== 'dialogo'; i++) step(g, DT)
      expect(g.state.phase, `modoConvite=${modoConvite}`).toBe('dialogo')
      expect(g.state.talking).toBe('haruto')
      const parado = npcPos(g, 'haruto')
      expect(dist(g.state.player, parado)).toBeLessThan(2.6)
      // conversando por um bom tempo: ele não sai do lugar
      for (let k = 0; k < 30 * 10; k++) step(g, DT)
      expect(dist(npcPos(g, 'haruto'), parado)).toBeLessThan(1e-6)
      expect(g.state.npcPausa?.haruto).toBeGreaterThan(9)
      // conclui a cena (escolhe respostas certas até fechar)
      for (let k = 0; k < 20 && g.state.phase === 'dialogo'; k++) {
        const ok = visibleChoices(g).find(c => c.ok && !c.info) ?? visibleChoices(g)[0]
        if (!ok) { leaveConversation(g); break }
        choose(g, ok)
        for (let j = 0; j < 30 && g.state.node === null && g.state.phase === 'dialogo'; j++) step(g, DT)
      }
      if (g.state.phase === 'dialogo') leaveConversation(g)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags.some(f => f.startsWith('haruto:'))).toBe(true)
      // retoma sem salto, do ponto onde parou
      const antes = npcPos(g, 'haruto')
      expect(dist(antes, parado)).toBeLessThan(1e-6)
      let prev = antes, andou = 0
      for (let k = 0; k < 30 * 20; k++) {
        step(g, DT)
        const p = npcPos(g, 'haruto')
        expect(dist(prev, p)).toBeLessThanOrEqual(1.5 * def('haruto').ronda!.velocidade * DT + 1e-6)
        andou += dist(prev, p)
        prev = p
      }
      expect(andou).toBeGreaterThan(0.5)
      expect(npcPerseguido(g)).toBeNull()
    }
  })

  it('(c2) tocar no chão onde o morador anda (sem foco) também alcança quem está a caminho', () => {
    let g: Game | null = null
    for (let k = 0; k < 40 && !g; k++) {
      const c = entrar(9_000 + k * 1_311_000, { freeExplore: false })
      c.state.flags.push('pao:gemessen')
      const e = npcRotina(c, 'yilmaz')!
      if (e.andando) g = c
    }
    g = g!
    g.state.player = { x: 12, z: 1.5 }
    setTarget(g, npcPos(g, 'yilmaz'))
    for (let i = 0; i < 30 * 40 && g.state.phase !== 'dialogo'; i++) step(g, DT)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.talking).toBe('yilmaz')
  })

  it('(d) Frau Hug circula pelo trabalho na rua e no interior, sem colidir', () => {
    const g = entrar(3_000)
    const lugares = new Set<string>()
    let prev = npcPos(g, 'hug')
    g.state.player = { x: -50, z: -40 }
    for (let i = 0; i < 30 * 120; i++) {
      step(g, DT)
      const e = npcRotina(g, 'hug')!
      expect(isBlocked(freiburgMapa, e.pos)).toBe(false)
      expect(dist(prev, e.pos)).toBeLessThanOrEqual(1.5 * DT + 1e-6)
      expect(dist(e.pos, def('hug').at)).toBeLessThan(2.6) // continua alcançável de quem chega à âncora dela
      if (!e.andando && e.lugar) lugares.add(e.lugar)
      prev = e.pos
    }
    expect(lugares.size).toBe(3)
    // dentro da padaria o núcleo devolve a rotina interna (estante ↔ balcão), sem colidir com os móveis
    const g2 = entrar(3_000)
    g2.state.interior = { id: 'padaria-hug', returnAt: { ...freiburgMapa.anchors.hug }, returnHeading: 0 }
    const interiorLugares = new Set<string>()
    for (let i = 0; i < 30 * 30; i++) {
      step(g2, DT)
      const e = npcRotina(g2, 'hug')!
      expect(e).toBeTruthy()
      expect(npcPos(g2, 'hug')).toEqual(e.pos)
      if (e.lugar && !e.andando) interiorLugares.add(e.lugar)
    }
    expect(interiorLugares.size).toBeGreaterThanOrEqual(2)
  })

  it('(e) todos os trajetos de todas as cidades são caminháveis e longe das descobertas', () => {
    for (const [id, c] of Object.entries(world.cities)) expect(validarRotinas(c.content, c.map), id).toEqual([])
    for (const n of freiburg.npcs) {
      const r = n.ronda ?? (n.rotinaTrabalho ? rondaDoTrabalho(n.rotinaTrabalho) : null)
      if (!r) continue
      for (const p of trajetoRonda(r)) expect(isBlocked(freiburgMapa, p), `${n.id} (${p.x}, ${p.z})`).toBe(false)
    }
  })
})
