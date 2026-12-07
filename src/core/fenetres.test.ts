// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FENETRES } from '../content/strasbourg-fenetres.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { LEVELS } from './types.ts'

describe('missão fenetres', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-fenetres.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(FENETRES.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(FENETRES[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBeDefined()
        expect(FENETRES[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = strasbourg.npcs.find(x => x.id === 'henri')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('henri_fenetres')
  })
})

// ── Aceites da issue #427 (fio `fenetres`): placa da Maison Kammerzell → Henri (cartão) → Théo (valsa), ecos e memória ──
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
const PLACA = strasbourg.spots!.find(sp => sp.id === 'plaque-kammerzell')!
const LETTRE = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1']
const CARTA = [...LETTRE, 'henri:rdv', 'henri:c2']
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
/** Quem já mora ou tem placa na praça: a placa nova fica a mais de 4 m de todos. */
const OCUPADOS = [ROUX.at, HENRI.at, ESTOJO.at, { x: 10, z: 6 }, { x: -35, z: 19 }, { x: -6, z: -27 }, { x: -24, z: 8 }, { x: -27, z: 10 },
  { x: 4, z: 13.6 }, { x: -14, z: 11.5 }, { x: -21, z: 4 }, { x: 0, z: -26 }, { x: 10, z: -21 }, { x: 5, z: 20 }, { x: -10, z: -20 }]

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
const fio = (g: Game) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === 'fenetres')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, PLACA.at, 0)
  expect(g.state.node).toBe('placa_kammerzell')
  dizer(g, 'cinq fenêtres') // cinco são os sentidos: a placa reformula com 75
  expect(g.state.node).toBe('placa_kammerzell')
  expect(falas(g)).toMatch(/75 fenêtres/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('fenetres:placa')
  expect(fio(g)?.atual?.objetivo).toMatch(/Henri/)

  chegar(g, HENRI.at)
  expect(g.state.node).toBe('henri_fenetres')
  dizer(g, 'livre')
  expect(g.state.node).toBe('henri_fenetres')
  expect(falas(g)).toMatch(/carte/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('fenetres:henri')
  expect(g.state.hero.items['carte-kammerzell']).toBe(1)
  expect(getItemProvenance(g.state.hero, 'carte-kammerzell')[0]?.npc).toBe('Henri')
  expect(fio(g)?.atual?.objetivo).toMatch(/Théo/)

  chegar(g, ESTOJO.at, 0)
  expect(g.state.node).toBe('theo_fenetres')
  dizer(g, 'cinq fenêtres')
  expect(g.state.node).toBe('theo_fenetres')
  expect(falas(g)).toMatch(/75 fenêtres/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('fenetres:theo')
  expect(g.state.hero.items['carte-kammerzell']).toBe(1) // o cartão é do herói: fica no caderno
  expect(fio(g)?.fechado).toBe(true)
}

describe('fio fenetres: placa e mapa', () => {
  it('placa em chão caminhável, longe de quem já mora ali, com rota a pé desde a chegada', () => {
    expect(isBlocked(strasbourgMapa, PLACA.at)).toBe(false)
    for (const p of OCUPADOS) expect(dist(PLACA.at, p), JSON.stringify(p)).toBeGreaterThan(4)
    const rota = walkingRoute(strasbourgMapa, strasbourgMapa.anchors.start, PLACA.at)
    expect(rota.length).toBeGreaterThan(0)
    expect(dist(rota[rota.length - 1], PLACA.at)).toBeLessThan(1.5)
    // andar de verdade (walkTo + step) desde a chegada abre a placa
    const g = jogo('A1', [...CARTA, 'roux', 'henri:apprenti'])
    walkTo(g, PLACA.at)
    let n = 0
    for (; n < 3000 && g.state.phase === 'explorar'; n++) step(g, 1 / 30)
    expect(g.state.node).toBe('placa_kammerzell')
    expect(n).toBeLessThan(3000)
  })
  it('não disputa o objetivo do começo (theo-bis): Roux → estojo → Gare', () => {
    expect(objectivePos(jogo('A2', []))).toEqual(ROUX.at)
    expect(objectivePos(jogo('A2', ['roux']))).toEqual(ESTOJO.at)
    expect(objectivePos(jogo('A2', ['roux', 'theo:bis-concluido']))).toEqual(strasbourgMapa.stations![0].at)
  })
})

describe.each(['A1', 'A2', 'B1'] as const)('fio fenetres jogado (%s)', level => {
  it('placa só abre depois da carta ao Henri', () => {
    const g = jogo(level, ['pista:strassburg', ...BIS])
    chegar(g, PLACA.at, 0)
    expect(g.state.node).toBeNull()
  })

  it('paralela ao recado: logo depois da carta, o recado (henri_c2) continua de pé', () => {
    const g = jogo(level, LETTRE)
    percurso(g)
    expect(g.state.flags).not.toContain('henri:c2')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_c2')
  })

  it('convive com a gravura: com a baguete na mão, a gravura vem antes; o cartão depois, e o Henri lembra dela', () => {
    const g = jogo(level, [...CARTA, 'gravure:placa', 'gravure:baguette', 'fenetres:placa'])
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_gravure')
    g.state.flags.push('gravure:henri')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_fenetres')
    chegar(g, HENRI.at)
    expect(falas(g)).toMatch(/gravure/)
    const sem = jogo(level, [...CARTA, 'fenetres:placa'])
    chegar(sem, HENRI.at)
    expect(sem.state.node).toBe('henri_fenetres')
    expect(falas(sem)).not.toMatch(/gravure/)
  })

  it('depois do recado e com o aprendiz pendente: cartão primeiro, ofício continua de pé', () => {
    const g = jogo(level, CARTA)
    percurso(g)
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_metier')
  })

  it('ecos: Madame Roux e o Henri lembram da valsa das janelas; o Théo devolve « fenêtre » (rev:)', () => {
    const d = strasbourg.dialog[level]
    expect(d.roux_oi.lines.some(l => l.if === 'fenetres:theo')).toBe(true)
    for (const no of ['henri_c2', 'henri_metier']) expect(d[no].lines.some(l => l.if === 'fenetres:theo'), no).toBe(true)
    expect(d.theo_pos_bis.lines.some(l => l.if === 'rev:fenêtre')).toBe(true)
    const g = jogo(level, [...BIS, ...LETTRE, 'fenetres:placa', 'fenetres:henri', 'fenetres:theo'])
    chegar(g, ROUX.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toMatch(/fenêtre/)
    const h = jogo(level, [...BIS, ...LETTRE, 'fenetres:placa', 'fenetres:henri', 'fenetres:theo'])
    chegar(h, HENRI.at)
    expect(h.state.node).toBe('henri_c2')
    expect(falas(h)).toMatch(/valse/)
  })

  it('progresso e prêmios atravessam salvar + visita nova sem repetir nem reabrir cenas', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, [...BIS, ...CARTA], mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['fenetres:placa', 'fenetres:henri', 'fenetres:theo']))
    expect(capituloAtual(g2.state, HENRI)?.node).toBe('henri_metier')
    chegar(g2, PLACA.at, 0)
    expect(g2.state.node).toBeNull()
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).not.toBe('theo_fenetres')
    expect(g2.state.hero.items['carte-kammerzell']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })

  it('visita nova no meio do fio: o cartão guardado leva direto ao Théo, sem pedir de novo nem ganhar outro', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, [...BIS, ...CARTA], mem)
    chegar(g1, PLACA.at, 0)
    certa(g1)
    chegar(g1, HENRI.at)
    certa(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, HENRI)?.node).toBe('henri_metier')
    expect(g2.state.hero.items['carte-kammerzell']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Théo/)
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).toBe('theo_fenetres')
  })
})

describe('Strasbourg: 7 fios no caderno', () => {
  it('preserva os 5 fios antigos e soma fenetres e horloge', () => {
    expect(strasbourg.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['dedicace', 'metier', 'lettre', 'ponts', 'gravure', 'fenetres', 'horloge']))
    // + 5 fios da missão #202: dimanche-place, metier-henri, route-joris, table-lucie, guide-bastien
    expect(strasbourg.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['dimanche-place', 'metier-henri', 'route-joris', 'table-lucie', 'guide-bastien']))
    expect(strasbourg.fios!.length).toBe(12)
    expect(medir(strasbourgMapa, strasbourg).missoes).toBe(12)
  })
  it('memória da cidade guarda fenetres: e horloge:', () => {
    expect(strasbourg.memoria).toEqual(expect.arrayContaining(['fenetres:', 'horloge:', 'gravure:', 'ponts:', 'henri:', 'joris:']))
  })
})
