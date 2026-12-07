// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HORLOGE } from '../content/strasbourg-horloge.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { LEVELS } from './types.ts'

describe('missão horloge', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-horloge.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(HORLOGE.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(HORLOGE[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBeDefined()
        expect(HORLOGE[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = strasbourg.npcs.find(x => x.id === 'roux')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('roux_horloge')
  })
})

// ── Aceites da issue #427 (fio `horloge`): placa do relógio → Madame Roux (kougelhopf) → Théo (encontro às 12h30) ──
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, objectivePos, step, visibleChoices, walkTo, type Game } from './game.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import type { Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const PLACA = strasbourg.spots!.find(sp => sp.id === 'plaque-horloge')!
const LETTRE = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1']
const CARTA = [...LETTRE, 'henri:rdv', 'henri:c2']
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
/** Quem já mora ou tem placa na praça: a placa nova fica a mais de 4 m de todos. */
const OCUPADOS = [ROUX.at, HENRI.at, ESTOJO.at, { x: 10, z: 6 }, { x: -35, z: 19 }, { x: -6, z: -27 }, { x: -24, z: 8 }, { x: -27, z: 10 },
  { x: 4, z: 13.6 }, { x: -14, z: 11.5 }, { x: -21, z: 4 }, { x: 0, z: -26 }, { x: 10, z: -21 }, { x: 5, z: 20 }, { x: 10, z: -15 }]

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
const fio = (g: Game) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === 'horloge')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const errada = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => !c.ok)!); passos(g); expect(g.state.node).toBe(n) }
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, PLACA.at, 0)
  expect(g.state.node).toBe('placa_horloge')
  dizer(g, 'passent à midi') // meio-dia: a placa reformula com « midi et demi »
  expect(g.state.node).toBe('placa_horloge')
  expect(falas(g)).toMatch(/midi et demi/)
  info(g)
  expect(falas(g)).toMatch(/il est huit heures/)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('horloge:placa')
  expect(fio(g)?.atual?.objetivo).toMatch(/Madame Roux/)

  chegar(g, ROUX.at)
  expect(g.state.node).toBe('roux_horloge')
  errada(g) // « à midi », como o Théo: a Roux reformula
  expect(g.state.node).toBe('roux_horloge')
  expect(falas(g)).toMatch(/midi et demi/)
  info(g)
  expect(falas(g)).toMatch(/Neuf euros/)
  certa(g)
  expect(g.state.flags).toContain('horloge:roux')
  expect(g.state.hero.items['kougelhopf-theo']).toBe(1)
  expect(getItemProvenance(g.state.hero, 'kougelhopf-theo')[0]?.npc).toBe('Madame Roux')
  expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  expect(fio(g)?.atual?.objetivo).toMatch(/Théo/)

  chegar(g, ESTOJO.at, 0)
  expect(g.state.node).toBe('theo_horloge')
  errada(g) // « à midi »: o Théo se corrige com « midi et demi »
  expect(visibleChoices(g).find(c => !c.ok)?.de).toMatch(/midi(?! et demi)/)
  expect(g.state.node).toBe('theo_horloge')
  expect(falas(g)).toMatch(/midi et demi/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('horloge:theo')
  expect(g.state.hero.items['kougelhopf-theo'] ?? 0).toBe(0) // entregue
  expect(fio(g)?.fechado).toBe(true)
}

describe('fio horloge: placa e mapa', () => {
  it('placa em chão caminhável, longe de quem já mora ali, com rota a pé desde a chegada', () => {
    expect(isBlocked(strasbourgMapa, PLACA.at)).toBe(false)
    for (const p of OCUPADOS) expect(dist(PLACA.at, p), JSON.stringify(p)).toBeGreaterThan(4)
    const rota = walkingRoute(strasbourgMapa, strasbourgMapa.anchors.start, PLACA.at)
    expect(rota.length).toBeGreaterThan(0)
    expect(dist(rota[rota.length - 1], PLACA.at)).toBeLessThan(1.5)
    const g = jogo('A1', [...BIS, 'roux'])
    walkTo(g, PLACA.at)
    let n = 0
    for (; n < 3000 && g.state.phase === 'explorar'; n++) step(g, 1 / 30)
    expect(g.state.node).toBe('placa_horloge')
    expect(n).toBeLessThan(3000)
  })
  it('não disputa o objetivo do começo (theo-bis): Roux → estojo → Gare', () => {
    expect(objectivePos(jogo('B1', []))).toEqual(ROUX.at)
    expect(objectivePos(jogo('B1', ['roux']))).toEqual(ESTOJO.at)
    expect(objectivePos(jogo('B1', ['roux', 'theo:bis-concluido']))).toEqual(strasbourgMapa.stations![0].at)
  })
})

describe.each(['A1', 'A2', 'B1'] as const)('fio horloge jogado (%s)', level => {
  it('placa só abre depois de ouvir o Théo', () => {
    const g = jogo(level, ['roux', ...CARTA])
    chegar(g, PLACA.at, 0)
    expect(g.state.node).toBeNull()
  })

  it('percurso completo logo depois do primeiro encontro com o Théo, sem passar pelo Henri', () => {
    const g = jogo(level, ['theo', 'theo:ouviu', 'theo:estilo-valsa'])
    percurso(g)
  })

  it('depois do bis e com os outros fios abertos: o relógio não sequestra ponts, gravure nem fenetres', () => {
    const g = jogo(level, [...BIS, ...CARTA, 'ponts:placa', 'gravure:placa', 'fenetres:henri', 'horloge:placa'])
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_ponts')
    g.state.flags.push('ponts:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_baguette')
    g.state.flags.push('gravure:baguette')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_horloge')
    g.state.flags.push('horloge:roux')
    chegar(g, ESTOJO.at, 0)
    expect(g.state.node).toBe('theo_ponts') // o Théo segue a ordem do estojo: ponts, fenetres, horloge
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_gravure')
  })

  it('ecos: Madame Roux e o Henri lembram do encontro; a Roux devolve « horloge » e « kougelhopf » (rev:)', () => {
    const d = strasbourg.dialog[level]
    expect(d.roux_oi.lines.some(l => l.if === 'horloge:theo')).toBe(true)
    for (const no of ['henri_c2', 'henri_metier']) expect(d[no].lines.some(l => l.if === 'horloge:theo'), no).toBe(true)
    for (const r of ['rev:horloge', 'rev:kougelhopf']) expect(d.roux_oi.lines.some(l => l.if === r), r).toBe(true)
    const g = jogo(level, [...BIS, 'horloge:placa', 'horloge:roux', 'horloge:theo'])
    chegar(g, ROUX.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toMatch(/apôtres/)
    const h = jogo(level, [...BIS, ...CARTA, 'horloge:placa', 'horloge:roux', 'horloge:theo'])
    chegar(h, HENRI.at)
    expect(h.state.node).toBe('henri_metier')
    expect(falas(h)).toMatch(/apôtres/)
  })

  it('progresso e prêmios atravessam salvar + visita nova sem repetir nem reabrir cenas', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BIS, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['horloge:placa', 'horloge:roux', 'horloge:theo']))
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
    chegar(g2, PLACA.at, 0)
    expect(g2.state.node).toBeNull()
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).toBe('theo_pos_bis')
    expect(g2.state.hero.items['kougelhopf-theo'] ?? 0).toBe(0)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })

  it('visita nova no meio do fio: o kougelhopf guardado leva direto ao Théo, sem comprar outro', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BIS, mem)
    chegar(g1, PLACA.at, 0)
    certa(g1)
    chegar(g1, ROUX.at)
    certa(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
    expect(g2.state.hero.items['kougelhopf-theo']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).toBe('theo_horloge')
    certa(g2)
    expect(g2.state.hero.items['kougelhopf-theo'] ?? 0).toBe(0)
    expect(fio(g2)?.fechado).toBe(true)
  })
})

describe('Strasbourg: 7 fios e as duas missões novas convivendo', () => {
  it('exatamente 7 fios, os 5 antigos intactos', () => {
    expect(strasbourg.fios!.map(f => f.id).sort()).toEqual(['dedicace', 'fenetres', 'gravure', 'horloge', 'lettre', 'metier', 'ponts',
      // + 5 fios da missão #202 (Roux, Henri, Joris, Lucie, Bastien)
      'dimanche-place', 'metier-henri', 'route-joris', 'table-lucie', 'guide-bastien'].sort())
    expect(medir(strasbourgMapa, strasbourg).missoes).toBe(12)
  })
  it('as duas missões juntas: cartão e kougelhopf na mesma visita, o Théo atende um de cada vez', () => {
    const g = jogo('A2', [...BIS, ...CARTA, 'fenetres:placa', 'fenetres:henri', 'horloge:placa', 'horloge:roux'])
    chegar(g, ESTOJO.at, 0)
    expect(g.state.node).toBe('theo_fenetres')
    certa(g)
    chegar(g, ESTOJO.at, 0)
    expect(g.state.node).toBe('theo_horloge')
    certa(g)
    chegar(g, ESTOJO.at, 0)
    expect(g.state.node).toBe('theo_pos_bis')
  })
})
