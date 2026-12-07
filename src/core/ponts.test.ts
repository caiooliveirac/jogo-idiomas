// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PONTS } from '../content/strasbourg-ponts.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { LEVELS } from './types.ts'

describe('missão ponts', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-ponts.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(PONTS.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(PONTS[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBeDefined()
        expect(PONTS[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = strasbourg.npcs.find(x => x.id === 'roux')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('roux_ponts')
  })
})

// ── Aceites da issue #377 (fio `ponts`): placa → Madame Roux → Théo, ecos, caderno e memória ─────────────
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, objectivePos, step, visibleChoices, type Game } from './game.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { dist, isBlocked } from './map.ts'
import { medir } from './metas.ts'
import type { Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const PLACA = strasbourg.spots!.find(sp => sp.id === 'plaque-ponts')!
const OUVIU = ['theo', 'theo:ouviu', 'theo:estilo-valsa']
const BIS = [...OUVIU, 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']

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
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
}
/** Escolha errada (ok: false): reformula sem fechar nem sair do nó. */
function errar(g: Game) {
  const no = g.state.node
  const c = visibleChoices(g).find(x => !x.ok)
  expect(c, `escolha errada em ${no}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
  expect(g.state.node).toBe(no)
}
/** Pergunta de curiosidade: responde e continua no nó. */
function curiosidade(g: Game) {
  const no = g.state.node
  const c = visibleChoices(g).find(x => x.info)
  expect(c, `escolha info em ${no}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
  expect(g.state.node).toBe(no)
}
const acertar = (g: Game, pred: (c: ReturnType<typeof visibleChoices>[number]) => boolean = () => true) => {
  const c = visibleChoices(g).find(x => x.ok && !x.info && pred(x))
  expect(c, `escolha certa em ${g.state.node}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
}
const fio = (g: Game) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === 'ponts')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')

/** Percurso completo; `detalhe` escolhe o que o herói viu na placa. */
function percurso(g: Game, detalhe: 'ponts:vu-toit' | 'ponts:vu-tours') {
  chegar(g, PLACA.at, 0)
  expect(g.state.node).toBe('placa_ponts')
  errar(g)
  curiosidade(g)
  acertar(g, c => Boolean(c.set?.includes(detalhe)))
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toEqual(expect.arrayContaining(['ponts:placa', detalhe]))
  expect(fio(g)?.atual?.objetivo).toMatch(/Madame Roux/)

  chegar(g, ROUX.at)
  expect(g.state.node).toBe('roux_ponts')
  errar(g)
  expect(falas(g)).toMatch(/pas de toit/)
  curiosidade(g)
  acertar(g)
  expect(g.state.flags).toContain('ponts:roux')
  expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  expect(fio(g)?.atual?.objetivo).toMatch(/Théo/)

  chegar(g, ESTOJO.at, 0)
  expect(g.state.node).toBe('theo_ponts')
  expect(falas(g)).toMatch(detalhe === 'ponts:vu-toit' ? /Pas de toit/ : /tours/)
  errar(g)
  curiosidade(g)
  acertar(g)
  expect(g.state.flags).toContain('ponts:theo')
}

describe.each(['A1', 'A2', 'B1'] as const)('fio ponts jogado (%s)', level => {
  it('placa só abre depois de ouvir o Théo e fica em chão caminhável, longe de quem já mora ali', () => {
    expect(isBlocked(strasbourgMapa, PLACA.at)).toBe(false)
    for (const p of [ROUX.at, HENRI.at, ESTOJO.at, { x: 10, z: 6 }, { x: -27, z: 10 }, { x: -24, z: 8 }, { x: -14, z: 11.5 }, { x: -21, z: 4 }, { x: 4, z: 13.6 }]) {
      expect(dist(PLACA.at, p)).toBeGreaterThan(4)
    }
    const g = jogo(level, [])
    chegar(g, PLACA.at, 0)
    expect(g.state.node).toBeNull()
    // save do teste theo-bis: Roux comprada e bis concluído, sem `theo:ouviu`: a placa não é objetivo
    const g2 = jogo(level, ['roux', 'theo:bis-concluido'])
    expect(objectivePos(g2)).toEqual(strasbourgMapa.stations![0].at)
  })

  it('percurso completo vendo o telhado: Roux, Théo, partitura com procedência e fio fechado', () => {
    const g = jogo(level, BIS)
    percurso(g, 'ponts:vu-toit')
    expect(g.state.hero.items['partition-ponts']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'partition-ponts')[0]?.npc).toBe('Théo')
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.atual).toBeUndefined()
  })

  it('percurso vendo as torres: o Théo reage ao outro detalhe; funciona antes do bis', () => {
    const g = jogo(level, OUVIU)
    percurso(g, 'ponts:vu-tours')
    expect(falas(g)).not.toMatch(/Pas de toit, le ciel/)
    expect(g.state.hero.items['partition-ponts']).toBe(1)
  })

  it('ecos: Roux, Théo e Henri passam a lembrar das pontes', () => {
    const d = strasbourg.dialog[level]
    for (const no of ['roux_oi', 'theo_pos_bis', 'henri_c2', 'henri_gravure']) {
      expect(d[no].lines.some(l => l.if === 'ponts:theo' || (Array.isArray(l.if) && l.if.includes('ponts:theo'))), no).toBe(true)
    }
    const g = jogo(level, [...BIS, 'ponts:placa', 'ponts:vu-toit', 'ponts:roux', 'ponts:theo'])
    chegar(g, ROUX.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toMatch(/toit/)
    const g2 = jogo(level, [...BIS, 'ponts:placa', 'ponts:vu-toit', 'ponts:roux', 'ponts:theo'])
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).toBe('theo_pos_bis')
    expect(falas(g2)).toMatch(/toit en bois/)
  })

  it('progresso e prêmio atravessam salvar + visita nova sem repetir nem reabrir cenas', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BIS, mem)
    percurso(g1, 'ponts:vu-toit')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['ponts:placa', 'ponts:vu-toit', 'ponts:roux', 'ponts:theo']))
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
    chegar(g2, PLACA.at, 0)
    expect(g2.state.node).toBeNull()
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).toBe('theo_pos_bis')
    expect(g2.state.hero.items['partition-ponts']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
})

describe('Strasbourg: 5 fios no caderno', () => {
  it('preserva dedicace, metier e lettre e soma ponts e gravure', () => {
    expect(strasbourg.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['dedicace', 'metier', 'lettre', 'ponts', 'gravure']))
    expect(strasbourg.fios!.length).toBeGreaterThanOrEqual(5)
    expect(medir(strasbourgMapa, strasbourg).missoes).toBeGreaterThanOrEqual(5)
  })
  it('memória da cidade guarda ponts: e gravure:', () => {
    expect(strasbourg.memoria).toEqual(expect.arrayContaining(['ponts:', 'gravure:', 'henri:', 'joris:']))
  })
})
