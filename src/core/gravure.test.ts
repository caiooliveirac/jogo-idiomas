// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GRAVURE } from '../content/strasbourg-gravure.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { LEVELS } from './types.ts'

describe('missão gravure', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-gravure.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(GRAVURE.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(GRAVURE[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBeDefined()
        expect(GRAVURE[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = strasbourg.npcs.find(x => x.id === 'henri')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('henri_gravure')
  })
})

// ── Aceites da issue #377 (fio `gravure`): placa → Madame Roux (baguete) → Henri (gravura), ecos e memória ──
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, objectivePos, step, visibleChoices, type Game } from './game.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { dist, isBlocked } from './map.ts'
import type { Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const PLACA = strasbourg.spots!.find(sp => sp.id === 'plaque-cathedrale')!
const LETTRE = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1']
const CARTA = [...LETTRE, 'henri:rdv', 'henri:c2']
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']

const jogo = (level: Level, flags: string[], mem?: SavedState) => {
  const g = newGame(strasbourg, strasbourgMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'strasbourg' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.strasbourg, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + dx, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
  passos(g)
}
const fio = (g: Game) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === 'gravure')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, PLACA.at, 0)
  expect(g.state.node).toBe('placa_cathedrale')
  dizer(g, 'deux flèches') // duas torres: a placa reformula com a forma certa
  expect(g.state.node).toBe('placa_cathedrale')
  expect(falas(g)).toMatch(/une seule flèche/i)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('gravure:placa')
  expect(fio(g)?.atual?.objetivo).toMatch(/Madame Roux/)

  chegar(g, ROUX.at)
  expect(g.state.node).toBe('roux_baguette')
  dizer(g, 'croissant')
  expect(g.state.node).toBe('roux_baguette')
  expect(falas(g)).toMatch(/baguette bien cuite/)
  dizer(g, 'eux baguettes')
  expect(g.state.node).toBe('roux_baguette')
  expect(falas(g)).toMatch(/une seule/)
  dizer(g, 'Combien')
  certa(g)
  expect(g.state.flags).toContain('gravure:baguette')
  expect(g.state.hero.items['baguette-henri']).toBe(1)
  expect(getItemProvenance(g.state.hero, 'baguette-henri')[0]?.npc).toBe('Madame Roux')
  expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  expect(fio(g)?.atual?.objetivo).toMatch(/Henri/)

  chegar(g, HENRI.at)
  expect(g.state.node).toBe('henri_gravure')
  dizer(g, 'deux flèches')
  expect(g.state.node).toBe('henri_gravure')
  expect(falas(g)).toMatch(/une seule flèche/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('gravure:henri')
  expect(g.state.hero.items['baguette-henri'] ?? 0).toBe(0) // entregue
  expect(g.state.hero.items['gravure-cathedrale']).toBe(1)
  expect(getItemProvenance(g.state.hero, 'gravure-cathedrale')[0]?.npc).toBe('Henri')
  expect(fio(g)?.fechado).toBe(true)
}

describe.each(['A1', 'A2', 'B1'] as const)('fio gravure jogado (%s)', level => {
  it('placa só abre depois da carta ao Henri e fica em chão caminhável, longe de quem já mora ali', () => {
    expect(isBlocked(strasbourgMapa, PLACA.at)).toBe(false)
    for (const p of [ROUX.at, HENRI.at, ESTOJO.at, { x: 10, z: 6 }, { x: -27, z: 10 }, { x: -24, z: 8 }, { x: -14, z: 11.5 }, { x: -21, z: 4 }, { x: 0, z: -26 }, { x: 10, z: -21 }, { x: 4, z: 13.6 }]) {
      expect(dist(PLACA.at, p)).toBeGreaterThan(4)
    }
    const g = jogo(level, ['pista:strassburg'])
    chegar(g, PLACA.at, 0)
    expect(g.state.node).toBeNull()
    expect(objectivePos(jogo(level, ['roux', 'theo:bis-concluido']))).toEqual(strasbourgMapa.stations![0].at)
  })

  it('paralela ao recado e ao ofício: logo depois da carta, antes do henri_c2', () => {
    const g = jogo(level, LETTRE)
    percurso(g)
    // o fio da carta segue de onde estava: agora o Henri conta o recado do Joris
    expect(g.state.flags).not.toContain('henri:c2')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_c2')
  })

  it('depois do recado e com o aprendiz pendente: gravura primeiro, ofício continua de pé', () => {
    const g = jogo(level, CARTA)
    percurso(g)
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_metier')
  })

  it('com o Joris visto no telhado, o Henri comenta; sem ele, não', () => {
    const com = jogo(level, [...CARTA, 'joris:strasbourg', 'gravure:placa', 'gravure:baguette'])
    chegar(com, HENRI.at)
    expect(com.state.node).toBe('henri_gravure')
    expect(falas(com)).toMatch(/Joris/)
    const sem = jogo(level, [...CARTA, 'gravure:placa', 'gravure:baguette'])
    chegar(sem, HENRI.at)
    expect(falas(sem)).not.toMatch(/Joris/)
  })

  it('ecos: Madame Roux e Théo lembram da gravura', () => {
    const d = strasbourg.dialog[level]
    for (const no of ['roux_oi', 'theo_pos_bis']) expect(d[no].lines.some(l => l.if === 'gravure:henri'), no).toBe(true)
    const g = jogo(level, [...BIS, ...CARTA, 'gravure:placa', 'gravure:baguette', 'gravure:henri'])
    chegar(g, ROUX.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toMatch(/gravure/)
    const t = jogo(level, [...BIS, ...CARTA, 'gravure:placa', 'gravure:baguette', 'gravure:henri'])
    chegar(t, ESTOJO.at, 0)
    expect(t.state.node).toBe('theo_pos_bis')
    expect(falas(t)).toMatch(/gravure/)
  })

  it('progresso e prêmios atravessam salvar + visita nova sem repetir nem reabrir cenas', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, CARTA, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['gravure:placa', 'gravure:baguette', 'gravure:henri']))
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
    expect(capituloAtual(g2.state, HENRI)?.node).toBe('henri_metier')
    chegar(g2, PLACA.at, 0)
    expect(g2.state.node).toBeNull()
    expect(g2.state.hero.items['gravure-cathedrale']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
  })

  it('visita nova no meio do fio: a baguete guardada leva direto ao Henri, sem pedir de novo', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, CARTA, mem)
    chegar(g1, PLACA.at, 0)
    certa(g1)
    chegar(g1, ROUX.at)
    certa(g1)
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
    expect(capituloAtual(g2.state, HENRI)?.node).toBe('henri_gravure')
    expect(g2.state.hero.items['baguette-henri']).toBe(1)
  })
})
