import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame } from './game.ts'
import { agendaSemana, barras, carimbos, chamados, marcasDoMapa, relogioPainel, rumoNaTela } from './painel.ts'

const jogo = (level: 'A1' | 'A2' | 'B1' = 'A1') => newGame(freiburg, freiburgMapa, level, { now: Date.UTC(2026, 11, 7, 10) }, rpg)

describe('caderno de viagem (painel do herói)', () => {
  it('carimbos: um por capítulo escrito; começa sem nenhum e ninguém conhecido', () => {
    const g = jogo()
    const cs = carimbos(g)
    expect(cs.map(c => c.id)).toEqual(expect.arrayContaining(['lena', 'hug', 'mia', 'sommer', 'seidel']))
    expect(cs.every(c => c.feitos === 0 && !c.conhecido)).toBe(true)
    const mia = freiburg.npcs.find(n => n.id === 'mia')!
    expect(cs.find(c => c.id === 'mia')!.total).toBe(1 + (mia.capitulos?.length ?? 0))
  })

  it('carimbo cai quando o capítulo fecha, e nunca passa do total', () => {
    const g = jogo()
    g.state.flags.push('mia:c1', 'padaria', 'devolvido')
    const cs = carimbos(g)
    expect(cs.find(c => c.id === 'mia')).toMatchObject({ feitos: 1, conhecido: true })
    expect(cs.find(c => c.id === 'hug')).toMatchObject({ feitos: 1, conhecido: true })
    expect(cs.find(c => c.id === 'lena')).toMatchObject({ feitos: 1, conhecido: true })
    for (const c of cs) expect(c.feitos).toBeLessThanOrEqual(c.total)
    const b = barras(g)
    expect(b.carimbos.feitos).toBe(3)
    expect(b.carimbos.total).toBe(cs.reduce((a, c) => a + c.total, 0))
  })

  it('fios abertos: no máximo 3, do mais perto ao mais longe, com distância em metros', () => {
    const g = jogo('A1')
    const fios = chamados(g)
    expect(fios.length).toBeGreaterThan(0)
    expect(fios.length).toBeLessThanOrEqual(3)
    for (let i = 1; i < fios.length; i++) expect(fios[i].dist).toBeGreaterThanOrEqual(fios[i - 1].dist)
    expect(fios.every(f => f.novo)).toBe(true)
  })

  it('morador desconhecido só aparece onde o nível tem seta (A1); conhecido aparece em todos', () => {
    const b1 = jogo('B1')
    expect(chamados(b1, 99).filter(f => f.tipo === 'morador')).toEqual([])
    expect(marcasDoMapa(b1).filter(m => m.tipo === 'novo' || m.tipo === 'aberto' || m.tipo === 'morador')).toEqual([])
    b1.state.flags.push('joris:c1', 'sommer:platz')
    const fios = chamados(b1, 99)
    expect(fios.map(f => f.id)).toContain('joris')
    expect(fios.find(f => f.id === 'joris')!.novo).toBe(false)
    expect(marcasDoMapa(b1).some(m => m.tipo === 'aberto' && m.nome === 'Joris')).toBe(true)
    const a1 = jogo('A1')
    expect(marcasDoMapa(a1).some(m => m.tipo === 'novo')).toBe(true)
  })

  it('fio fechado some da lista', () => {
    const g = jogo('A1')
    const antes = chamados(g, 99).map(f => f.id)
    expect(antes).toContain('sommer')
    g.state.flags.push('sommer:c1')
    expect(chamados(g, 99).map(f => f.id)).not.toContain('sommer')
  })

  it('agenda: o dia de um morador só aparece depois que o herói o conhece', () => {
    const g = jogo('A1')
    expect(agendaSemana(g)).toEqual([])
    g.state.flags.push('seidel:c1', 'mia:c1')
    const ag = agendaSemana(g)
    expect(ag.find(a => a.dia === 'qui')?.quem.map(q => q.nome)).toContain('Martina Seidel')
  })

  it('barras: XP entre 0 e 1; palavras ditas nunca passam das ouvidas nem do total', () => {
    const g = jogo()
    g.state.lex['das Boot'] = { heard: 2, understood: 1, said: 1, last: 0 }
    g.state.lex['rot'] = { heard: 1, understood: 0, said: 0, last: 0 }
    const b = barras(g)
    expect(b.xp).toBeGreaterThanOrEqual(0)
    expect(b.xp).toBeLessThanOrEqual(1)
    expect(b.palavras).toMatchObject({ ouvidas: 2, ditas: 1, total: freiburg.lexicon.length })
  })

  it('seta do fio: alvo à frente da câmera aponta para cima; à direita, 90° horário', () => {
    const frente = { x: 0, z: -1 }
    expect(rumoNaTela({ x: 0, z: 0 }, { x: 0, z: -10 }, frente)).toBeCloseTo(0)
    expect(rumoNaTela({ x: 0, z: 0 }, { x: 10, z: 0 }, frente)).toBeCloseTo(Math.PI / 2)
    expect(Math.abs(rumoNaTela({ x: 0, z: 0 }, { x: 0, z: 10 }, frente))).toBeCloseTo(Math.PI)
  })

  it('relógio do painel segue as regras da feira (seg a sáb, 7h às 14h)', () => {
    const em = (dia: number, h: number) => relogioPainel(new Date(2026, 11, dia, h, 5).getTime())
    expect(em(7, 10)).toMatchObject({ dia: 'seg', hora: '10:05', noite: false, feira: true })
    expect(em(6, 10).feira).toBe(false)
    expect(em(7, 15).feira).toBe(false)
    expect(em(7, 21).noite).toBe(true)
  })
})
