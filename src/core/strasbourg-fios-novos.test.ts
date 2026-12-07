// Revisão adversarial #386 (parte t2 da missão #371): regressões dos fios `ponts` e `gravure`.
// Cobre cada falha corrigida e os casos de borda entrelaçados (convivência entre fios, caminhabilidade
// real até as placas, save no meio do fio e conferência do norte curricular dos nós novos).
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { PONTS } from '../content/strasbourg-ponts.ts'
import { GRAVURE } from '../content/strasbourg-gravure.ts'
import { capituloAtual, choose, has, newGame, step, visibleChoices, walkTo, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import type { ItemCurriculo } from './curriculo.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import type { CityContent, Level } from './types.ts'

const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const PLACA_PONTS = strasbourg.spots!.find(sp => sp.id === 'plaque-ponts')!
const PLACA_CATH = strasbourg.spots!.find(sp => sp.id === 'plaque-cathedrale')!
const NOVOS = ['placa_ponts', 'roux_ponts', 'theo_ponts', 'placa_cathedrale', 'roux_baguette', 'henri_gravure'] as const
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
const CARTA = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1', 'henri:rdv', 'henri:c2']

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
const certa = (g: Game, pred: (c: ReturnType<typeof visibleChoices>[number]) => boolean = () => true) => {
  const c = visibleChoices(g).find(x => x.ok && !x.info && pred(x))
  expect(c, `escolha certa em ${g.state.node}`).toBeDefined()
  choose(g, c!); passos(g)
}

// ── 1. Norte curricular dos nós novos, pela régua de palavra inteira de origin/mission/260 ──────────────
// Formas espelhadas de origin/mission/260:src/content/curriculo/fr.ts (fr-2026.12.1). Quando o fr.ts entrar
// na base e Strasbourg for para NORTE_COBRADO, o `conferirNorte` real passa a cobrir isto automaticamente.
const FORMAS_FR: Record<string, { tipo: ItemCurriculo['tipo']; formas: string[] }> = {
  'fr.gram.il-y-a': { tipo: 'gram', formas: ['il y a', 'il n’y a pas'] },
  'fr.can.localizar': { tipo: 'can', formas: ['où est', 'où sont', 'près de la cathédrale', 'devant la cathédrale'] },
  'fr.gram.interrogacao': { tipo: 'gram', formas: ['est-ce que vous', 'quand est-ce que', 'qu’est-ce que'] },
  'fr.can.preferencias': { tipo: 'can', formas: ['je préfère', 'j’adore', 'vous aimez', 'tu aimes', 'j’aime les livres', 'je choisis une valse', 'tu penches plutôt pour'] },
  'fr.can.opiniao': { tipo: 'can', formas: ['c’est super', 'c’est très beau', 'c’est vraiment beau', 'ton toit est magnifique'] },
  'fr.can.descrever': { tipo: 'can', formas: ['un vieux livre', 'une vieille maison', 'très beau', 'magnifique'] },
  'fr.can.pedir-comida': { tipo: 'can', formas: ['s’il vous plaît', 'je voudrais un croissant', 'un croissant, merci'] },
  'fr.gram.querer': { tipo: 'gram', formas: ['je voudrais', 'je veux', 'tu veux'] },
  'fr.can.preco': { tipo: 'can', formas: ['combien ça coûte', 'un euro vingt', 'ça fait combien'] },
  'fr.can.falar-do-trabalho': { tipo: 'can', formas: ['je vends des livres', 'je suis musicien', 'je suis charpentier', 'mon travail', 'mon métier'] },
  'fr.can.perguntar': { tipo: 'can', formas: ['qu’est-ce que', 'vous vendez quoi', 'vous connaissez', 'qui joue'] },
}
const ITENS_FR = Object.entries(FORMAS_FR).map(([id, v]) => ({ id, tipo: v.tipo, formas: v.formas })) as ItemCurriculo[]
const POR_ID = new Map(ITENS_FR.map(i => [i.id, i]))
/** Mesma régua de `conferirNorte` (mission/260): cada fala separada, forma latina casa por palavra inteira. */
function norteDoNo(no: string): string[] {
  const erros: string[] = []
  const ids = new Set((['A1', 'A2', 'B1'] as const).flatMap(n => strasbourg.dialog[n]?.[no]?.curriculo ?? []))
  const cidadeSoNo = { ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' },
    dialog: Object.fromEntries((['A1', 'A2', 'B1'] as const).map(n => [n, { [no]: strasbourg.dialog[n][no] }])) } as unknown as CityContent
  const cmps = trechosDaCidade(cidadeSoNo).map(t => textoComparavel(t.texto))
  const texto = { junto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
  const contem = (f: string) => f.startsWith(' ') ? texto.palavras.includes(f) : texto.junto.includes(f)
  for (const id of ids) {
    const it = POR_ID.get(id)
    if (!it) { erros.push(`${no}: id fora do fixture de mission/260: ${id}`); continue }
    const frags = fragmentosDoItem(it)
    if (frags.length && !frags.some(contem)) erros.push(`${no}: declara ${id} mas nenhuma forma dele aparece na cena`)
  }
  return erros
}

describe('norte curricular dos nós novos (régua mission/260)', () => {
  it('todo id declarado existe em fr.ts e tem uma forma literal na cena', () => {
    const erros = NOVOS.flatMap(norteDoNo)
    expect(erros).toEqual([])
  })
  it('theo_ponts usa uma forma singular de fr.can.descrever (não só "magnifiques" plural)', () => {
    // Regressão da falha: "Elles sont magnifiques" (plural) não casa com a forma "magnifique".
    const b1 = PONTS.B1.theo_ponts.lines.map(l => l.de).join(' ')
    expect(b1).toMatch(/magnifique\b/)
    expect(norteDoNo('theo_ponts')).toEqual([])
  })
})

// ── 2. Correções de francês, pedagogia e dados ─────────────────────────────────────────────────────────
describe('correções da revisão #386', () => {
  it('roux_ponts A1 pergunta o que há NAS PONTES (não o ambíguo "qu’est-ce qu’il y a ?" solto)', () => {
    const a1 = PONTS.A1.roux_ponts.lines.map(l => l.de).join(' ')
    expect(a1).toMatch(/qu’est-ce qu’il y a aux ponts/)
  })
  it('henri_gravure B1 manda olhar a catedral daqui, não "pela janela" (a banca é ao ar livre)', () => {
    const b1 = GRAVURE.B1.henri_gravure.choices.flatMap(c => c.reply ?? []).map(l => l.de).join(' ')
    expect(b1).toMatch(/Regarde la cathédrale d’ici/)
    expect(b1).not.toMatch(/fenêtre/)
  })
  it('o eco da gravura na Roux concorda no feminino (Très belle), como o PT "Muito bonita"', () => {
    const linha = strasbourg.dialog.A1.roux_oi.lines.find(l => l.if === 'gravure:henri')
    expect(linha?.de).toMatch(/Très belle/)
  })
  it('producoes da explicação do Théo não aceitam um "C’est super !" que não responde por que "couverts"', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) {
      const prod = PONTS[n].theo_ponts.choices.find(c => c.ok && !c.info)!.producoes ?? []
      expect(prod).not.toContain('C’est super !')
      expect(prod.length).toBeGreaterThan(0)
    }
  })
  it('producoes da placa da catedral não aceitam um "C’est très beau !" que não conta as flechas', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) {
      const prod = GRAVURE[n].placa_cathedrale.choices.find(c => c.ok && !c.info)!.producoes ?? []
      expect(prod).not.toContain('C’est très beau !')
      expect(prod.length).toBeGreaterThan(0)
    }
  })
  it('a baguete do Henri é comida, não bilhete', () => {
    expect(rpg.items.find(i => i.id === 'baguette-henri')?.kind).toBe('comida')
  })
})

// ── 3. Convivência entre fios: nenhum capítulo novo sequestra ou tranca os antigos ──────────────────────
describe.each(['A1', 'A2', 'B1'] as const)('prioridade de nós entre fios (%s)', level => {
  it('dedicace da Roux passa na frente de ponts e de gravure; depois deles, os fios novos abrem', () => {
    const g = jogo(level, ['theo:dedicatoria:roux', 'ponts:placa', 'gravure:placa'])
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_dedicace')
    g.state.flags.push('theo:roux:recu') // dedicatória recebida
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_ponts')
    g.state.flags.push('ponts:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_baguette')
    g.state.flags.push('gravure:baguette')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  })
  it('no estojo, a surpresa do Théo passa na frente do fio ponts', () => {
    const g = jogo(level, ['theo:roux:surprise', 'ponts:roux'])
    chegar(g, ESTOJO.at, 0)
    expect(g.state.node).toBe('theo_surprise')
  })
  it('com o ofício do Henri já fechado, a gravura ainda abre e não reabre o ofício', () => {
    const g = jogo(level, [...CARTA, 'henri:apprenti', 'gravure:placa', 'gravure:baguette'])
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_gravure')
    g.state.flags.push('gravure:henri')
    expect(capituloAtual(g.state, HENRI)).toBeNull()
  })
})

// ── 4. Caminhabilidade real (sem teleporte) da saída até as duas placas ─────────────────────────────────
describe.each(['A1', 'A2', 'B1'] as const)('caminhabilidade real até as placas (%s)', level => {
  it('plaque-ponts: chão livre, rota a pé desde anchors.start e a cena abre andando', () => {
    expect(isBlocked(strasbourgMapa, PLACA_PONTS.at)).toBe(false)
    const rota = walkingRoute(strasbourgMapa, strasbourgMapa.anchors.start, PLACA_PONTS.at)
    expect(rota.length).toBeGreaterThan(0)
    expect(dist(rota[rota.length - 1], PLACA_PONTS.at)).toBeLessThan(3)
    const g = jogo(level, ['theo:ouviu'])
    walkTo(g, PLACA_PONTS.at)
    let i = 0; for (; i < 3000 && !g.state.node; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('placa_ponts')
  })
  it('plaque-cathedrale: chão livre, rota a pé desde anchors.start e a cena abre andando', () => {
    expect(isBlocked(strasbourgMapa, PLACA_CATH.at)).toBe(false)
    const rota = walkingRoute(strasbourgMapa, strasbourgMapa.anchors.start, PLACA_CATH.at)
    expect(rota.length).toBeGreaterThan(0)
    expect(dist(rota[rota.length - 1], PLACA_CATH.at)).toBeLessThan(3)
    const g = jogo(level, ['henri:lettre'])
    walkTo(g, PLACA_CATH.at)
    let i = 0; for (; i < 3000 && !g.state.node; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('placa_cathedrale')
  })
})

// ── 5. Save no meio do fio ponts: a placa lida e a Roux ouvida sobrevivem à visita nova ─────────────────
describe.each(['A1', 'A2', 'B1'] as const)('save no meio do fio ponts (%s)', level => {
  it('depois da placa (antes da Roux): a placa não reabre e a Roux oferece o fio', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BIS, mem)
    chegar(g1, PLACA_PONTS.at, 0)
    certa(g1, c => Boolean(c.set?.includes('ponts:vu-toit')))
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['ponts:placa', 'ponts:vu-toit']))
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_ponts')
    chegar(g2, PLACA_PONTS.at, 0)
    expect(g2.state.node).toBeNull()
  })
  it('depois da Roux (antes do Théo): o estojo oferece theo_ponts, sem repetir prêmio', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BIS, mem)
    chegar(g1, PLACA_PONTS.at, 0)
    certa(g1, c => Boolean(c.set?.includes('ponts:vu-toit')))
    chegar(g1, ROUX.at)
    certa(g1)
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['ponts:placa', 'ponts:roux']))
    chegar(g2, ESTOJO.at, 0)
    expect(g2.state.node).toBe('theo_ponts')
    const xp = g2.state.hero.xp
    certa(g2)
    expect(g2.state.flags).toContain('ponts:theo')
    expect(g2.state.hero.items['partition-ponts']).toBe(1)
    expect(g2.state.hero.xp).toBeGreaterThan(xp)
  })
})
