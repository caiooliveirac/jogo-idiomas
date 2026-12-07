// Revisão adversarial #386 (parte t2 da missão #371): regressões dos fios `ponts` e `gravure`.
// Cobre cada falha corrigida e os casos de borda entrelaçados (convivência entre fios, caminhabilidade
// real até as placas, save no meio do fio e conferência do norte curricular dos nós novos).
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { PONTS } from '../content/strasbourg-ponts.ts'
import { GRAVURE } from '../content/strasbourg-gravure.ts'
import { FENETRES } from '../content/strasbourg-fenetres.ts'
import { HORLOGE } from '../content/strasbourg-horloge.ts'
import CAMILLE from '../content/descobertas/camille-orientacao-gare.json'
import WEBER from '../content/encomendas/weber-alsacia.json'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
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
  // Itens usados pelos fios `fenetres` e `horloge` (issue #427), espelhados de mission/260:fr.ts (fr-2026.12.1).
  'fr.gram.adjetivos': { tipo: 'gram', formas: ['une vieille maison', 'un vieux livre', 'une musique joyeuse'] },
  'fr.can.posse': { tipo: 'can', formas: ['c’est à moi', 'ce livre est à vous', 'ton cahier'] },
  'fr.can.musica': { tipo: 'can', formas: ['une valse calme', 'une musique joyeuse', 'livre de musique', 'avec la musique'] },
  'fr.can.horas': { tipo: 'can', formas: ['quelle heure est-il', 'il est huit heures'] },
  'fr.can.rotina': { tipo: 'can', formas: ['chaque matin', 'chaque soir', 'je me lève'] },
  'fr.can.marcar-encontro': { tipo: 'can', formas: ['samedi matin', 'samedi, devant', 'quand est-ce que', 'à quelle heure'] },
  'fr.can.agradecer': { tipo: 'can', formas: ['merci pour la valse', 'merci pour la musique', 'merci beaucoup', 'bravo Théo', 'merci Théo', 'merci pour cette chanson'] },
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

// ── 6. Revisão adversarial #435 (t2 da #421): fios `fenetres` e `horloge` ──────────────────────────────
const NOVOS_435 = ['placa_kammerzell', 'henri_fenetres', 'theo_fenetres', 'placa_horloge', 'roux_horloge', 'theo_horloge'] as const
const PLACA_FEN = strasbourg.spots!.find(sp => sp.id === 'plaque-kammerzell')!
const PLACA_HOR = strasbourg.spots!.find(sp => sp.id === 'plaque-horloge')!
const BIS_435 = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
const CARTA_435 = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1', 'henri:rdv', 'henri:c2']
const LETTRE_435 = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1']
const correta = (no: string, n: Level) => strasbourg.dialog[n][no].choices.find(c => c.ok && !c.info)!

describe('norte curricular dos 6 nós novos (régua de palavra inteira de mission/260)', () => {
  it('todo id declarado existe em fr.ts e tem uma forma literal na cena (0 erros)', () => {
    expect(NOVOS_435.flatMap(norteDoNo)).toEqual([])
  })
})

describe('correções da revisão #435', () => {
  it('horloge: o desfile é às midi et demi (depois do meio-dia); quem diz « à midi » chega CEDO, não tarde', () => {
    // Regressão da falha: "trop tard" contradizia o fato da placa (desfile às 12h30 oficial, relógio solar atrasado).
    for (const n of ['A1', 'A2', 'B1'] as const) {
      const roux = HORLOGE[n].roux_horloge.lines.map(l => l.de).join(' ')
      expect(roux, n).toMatch(/trop tôt/)
      expect(roux, n).not.toMatch(/trop tard/)
      expect(HORLOGE[n].placa_horloge.lines.map(l => l.de).join(' '), n).toMatch(/midi et demi/)
    }
  })
  it('horloge: o fecho do Théo e os ecos falam em esperar, não em « enfin vu » (ele chegava cedo e esperava)', () => {
    const b1 = correta('theo_horloge', 'B1').reply!.map(l => l.de).join(' ')
    expect(b1).toMatch(/je n’attends pas trente minutes/)
    expect(b1).not.toMatch(/je vais voir les apôtres/)
    for (const n of ['A2', 'B1'] as const) {
      const eco = strasbourg.dialog[n].roux_oi.lines.find(l => l.if === 'horloge:theo')!
      expect(eco.de, n).toMatch(/sans attendre/)
      expect(eco.de, n).not.toMatch(/enfin vu/)
    }
  })
  it('horloge: a info da placa não manda olhar um relógio que está dentro da catedral (nem « de la tour »)', () => {
    // Regressão da falha: a placa ao ar livre mandava "Regardez l’horloge"/"l’horloge de la tour", mas o relógio
    // astronômico fica à l’intérieur (a própria placa diz). A hora passa a ser texto da placa; a forma do currículo fica.
    for (const n of ['A1', 'A2', 'B1'] as const) {
      const de = HORLOGE[n].placa_horloge.choices.find(c => c.info)!.reply!.map(l => l.de).join(' ')
      expect(de, n).toMatch(/Sur la plaque/)
      expect(de, n).toMatch(/il est huit heures/)
      expect(de, n).not.toMatch(/Regardez l’horloge/)
      expect(de, n).not.toMatch(/de la tour/)
    }
  })
  it('fenetres: toda producao da placa responde quantas janelas (75 ou soixante-quinze), não só uma descrição', () => {
    // Regressão da falha: "Une vieille maison avec des musiciens." não respondia à contagem pedida pela placa.
    for (const n of ['A1', 'A2', 'B1'] as const) {
      const prod = correta('placa_kammerzell', n).producoes ?? []
      expect(prod.length, n).toBeGreaterThan(0)
      for (const p of prod) expect(p, `${n}: "${p}"`).toMatch(/75|soixante-quinze/i)
    }
  })
})

/** Abre um nó novo com as flags mínimas, andando até o ponto (sem teleporte para dentro da cena). */
function abrirNo(level: Level, no: string): Game {
  const flags: Record<string, string[]> = {
    placa_kammerzell: LETTRE_435,
    henri_fenetres: [...CARTA_435, 'fenetres:placa'],
    theo_fenetres: [...BIS_435, ...CARTA_435, 'fenetres:placa', 'fenetres:henri'],
    placa_horloge: ['theo', 'theo:ouviu'],
    roux_horloge: ['theo', 'theo:ouviu', 'horloge:placa'],
    theo_horloge: [...BIS_435, 'horloge:placa', 'horloge:roux'],
  }
  const g = jogo(level, flags[no] ?? [])
  const alvo = no === 'placa_kammerzell' ? PLACA_FEN.at : no === 'placa_horloge' ? PLACA_HOR.at
    : no.startsWith('henri') ? HENRI.at : no.startsWith('roux') ? ROUX.at : ESTOJO.at
  chegar(g, alvo, no.startsWith('placa') ? 0 : 1.2)
  expect(g.state.node, `${level}/${no}`).toBe(no)
  return g
}

describe.each(['A1', 'A2', 'B1'] as const)('sayFree aceita as producoes dos nós novos sem evidência falsa de escuta (%s)', level => {
  for (const no of NOVOS_435) {
    it(`${no}: cada producao casa com a escolha certa e não registra escuta`, () => {
      const prod = correta(no, level).producoes ?? []
      expect(prod.length).toBeGreaterThan(0)
      for (const p of prod) {
        const g = abrirNo(level, no)
        const c = sayFree(g, p, 'fala')
        expect(c, `${level}/${no}: producao "${p}"`).not.toBeNull()
        expect(c!.ok).toBe(true)
        expect(g.state.profile.fr.escuta.demonstrado).toBe(0)
        expect(g.state.profile.fr.escuta.exposicao).toBe(0)
        expect(g.state.evidence.filter(e => e.skill === 'escuta')).toEqual([])
      }
    })
  }
})

describe.each(['A1', 'A2', 'B1'] as const)('convivência: os fios antigos passam na frente dos novos (%s)', level => {
  it('Roux: dedicace > ponts > gravure > horloge; depois de todos, volta ao roux_oi sem reabrir nada', () => {
    const g = jogo(level, ['theo:dedicatoria:roux', 'ponts:placa', 'gravure:placa', 'horloge:placa'])
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_dedicace')
    g.state.flags.push('theo:roux:recu')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_ponts')
    g.state.flags.push('ponts:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_baguette')
    g.state.flags.push('gravure:baguette')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_horloge')
    g.state.flags.push('horloge:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  })
  it('estojo: surpresa do Théo > fenetres > horloge (os novos não sequestram a surpresa nem o pós-bis)', () => {
    const base = [...BIS_435, 'fenetres:henri', 'horloge:roux']
    const g1 = jogo(level, ['theo:roux:surprise', ...base])
    chegar(g1, ESTOJO.at, 0); expect(g1.state.node).toBe('theo_surprise')
    const g2 = jogo(level, base)
    chegar(g2, ESTOJO.at, 0); expect(g2.state.node).toBe('theo_fenetres')
    const g3 = jogo(level, [...BIS_435, 'horloge:roux'])
    chegar(g3, ESTOJO.at, 0); expect(g3.state.node).toBe('theo_horloge')
    const g4 = jogo(level, BIS_435)
    chegar(g4, ESTOJO.at, 0); expect(g4.state.node).toBe('theo_pos_bis')
  })
  it('Henri: gravura > fenetres > ofício; com o recado por fazer, o fenetres vem primeiro e o recado continua de pé', () => {
    const g = jogo(level, [...CARTA_435, 'gravure:baguette', 'fenetres:placa'])
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_gravure')
    g.state.flags.push('gravure:henri')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_fenetres')
    g.state.flags.push('fenetres:henri')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_metier')
    g.state.flags.push('henri:apprenti')
    expect(capituloAtual(g.state, HENRI)).toBeNull() // nada reabre depois de fechado
    const recado = jogo(level, [...LETTRE_435, 'fenetres:placa'])
    expect(capituloAtual(recado.state, HENRI)?.node).toBe('henri_fenetres')
    recado.state.flags.push('fenetres:henri')
    expect(capituloAtual(recado.state, HENRI)?.node).toBe('henri_c2')
  })
  it('objectivePos: com o bis em curso (theo:ouviu), o objetivo segue o estojo, não as placas novas', () => {
    expect(objectivePos(jogo(level, ['roux', 'theo:ouviu']))).toEqual(ESTOJO.at)
    expect(objectivePos(jogo(level, ['roux']))).toEqual(ESTOJO.at)
    expect(objectivePos(jogo(level, ['roux', 'theo:bis-concluido']))).toEqual(strasbourgMapa.stations![0].at)
  })
})

describe('distância das placas novas a tudo o que já existe (> 4 m, sem ponto copiado à mão)', () => {
  const alvos = (id: string) => [
    ...strasbourg.npcs.map(n => n.at),
    ...strasbourg.spots!.filter(sp => sp.id !== id).map(sp => sp.at),
    ...strasbourgMapa.stations!.map(s => s.at),
    strasbourgMapa.anchors.start,
    ...strasbourgMapa.labels!.map(l => l.at),
    ...strasbourgMapa.interiors!.map(i => i.portal.at),
    (WEBER.counterPoint as { at: { x: number; z: number } }).at,
    (CAMILLE.sourcePoint as { at: { x: number; z: number } }).at,
    ...(CAMILLE.targets as Array<{ at: { x: number; z: number } }>).map(t => t.at),
  ]
  for (const [nome, placa] of [['plaque-kammerzell', PLACA_FEN], ['plaque-horloge', PLACA_HOR]] as const) {
    it(`${nome}: chão livre e > 4 m de cada marco/NPC/spot/portal/descoberta`, () => {
      expect(isBlocked(strasbourgMapa, placa.at)).toBe(false)
      for (const p of alvos(nome)) expect(dist(placa.at, p), JSON.stringify(p)).toBeGreaterThan(4)
    })
  }
  it('as duas placas novas ficam a > 4 m uma da outra', () => {
    expect(dist(PLACA_FEN.at, PLACA_HOR.at)).toBeGreaterThan(4)
  })
})

// ── Revisão adversarial #488 (parte t2 da missão #472): fio `fournee` (8º fio, Mathis → Roux → Mathis) ─────────
// Defeitos corrigidos: (1) fato real invertido — a tarte flambée ia ao forno a lenha ANTES do pão (forno no
// máximo, 2–3 min, bordas tostadas pelas chamas), não depois; (2) premissa contraditória — « les familles n’avaient
// pas de four » enquanto o próprio Mathis assa no fogo a lenha (ECOS_MATHIS B1); (3) ecos com sujeito errado — o
// Henri, que RECEBEU a parte, dizia « tu as partagé … avec lui » / « Mathis m’a raconté »; a Roux B1 dizia « moi
// aussi je viens » e depois ouvia o almoço contado; (4) Théo « sur la place » (o estojo é à beira do Ill);
// (5) cópias literais entre níveis (info da Roux e do Mathis, produções A2 = B1) e info que perguntava o que o
// Mathis acabara de dizer (« Henri vient à midi ? » logo após « il mange ici à midi »).
const NOS_488 = ['mathis_fournee', 'roux_fournee', 'mathis_fournee_partage'] as const
for (const [id, formas] of Object.entries({
  'fr.can.comprar-alimentos': ['des croissants', 'un café', 'une pomme', 'un verre d’eau'],
  'fr.can.transporte': ['en train', 'en autobus', 'à pied'],
  'fr.can.relacoes': ['mon ami', 'mon amie', 'une amie'],
  'fr.can.contar-passado': ['elle a dansé', 'elle a même dansé', 'elle est venue', 'Madame Roux est venue', 'il a joué', 'il a aimé', 'Théo a lu'],
})) if (!POR_ID.has(id)) POR_ID.set(id, { id, tipo: 'can', formas } as ItemCurriculo)
const MATHIS_488 = strasbourg.npcs.find(n => n.id === 'mathis')!
const WINSTUB_488 = ['mathis:winstub']
const FLAGS_488: Record<(typeof NOS_488)[number], string[]> = {
  mathis_fournee: WINSTUB_488,
  roux_fournee: [...WINSTUB_488, 'fournee:mathis'],
  mathis_fournee_partage: [...WINSTUB_488, 'fournee:mathis', 'fournee:roux'],
}
const ALVO_488 = { mathis_fournee: MATHIS_488.at, roux_fournee: ROUX.at, mathis_fournee_partage: MATHIS_488.at }
/** Todo texto francês de um nó num nível: falas, escolhas, réplicas e produções. */
const textosDoNo = (no: string, n: Level) => {
  const d = strasbourg.dialog[n][no]
  return [...d.lines.map(l => l.de), ...d.choices.flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(l => l.de)])]
}

describe('norte curricular dos 3 nós do fournee (régua de palavra inteira de mission/260)', () => {
  it('todo id declarado existe no fixture de fr.ts e tem uma forma literal na cena (0 erros)', () => {
    expect(NOS_488.flatMap(norteDoNo)).toEqual([])
  })
  it('cada nível sozinho também usa uma forma de cada item declarado', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) for (const no of NOS_488) {
      const node = strasbourg.dialog[n][no]
      const cmps = trechosDaCidade({ ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' }, dialog: { [n]: { [no]: node } } } as unknown as CityContent).map(t => textoComparavel(t.texto))
      const texto = { junto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
      for (const id of node.curriculo ?? []) {
        const frags = fragmentosDoItem(POR_ID.get(id)!)
        expect(frags.some(f => f.startsWith(' ') ? texto.palavras.includes(f) : texto.junto.includes(f)), `${n}/${no}: ${id}`).toBe(true)
      }
    }
  })
})

describe('correções da revisão #488 (fio fournee)', () => {
  it('fato real: a tarte flambée vai ao forno ANTES do pão; « après le pain » só aparece como erro reformulado', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) {
      // a saída certa de cada nó do caminho diz « avant le pain » (Mathis e Roux)
      for (const no of ['mathis_fournee', 'roux_fournee']) {
        expect(correta(no, n).de, `${n}/${no}`).toMatch(/avant le pain/i)
        expect(correta(no, n).de).not.toMatch(/après le pain/i)
        for (const p of correta(no, n).producoes ?? []) expect(p, `${n}/${no}`).not.toMatch(/après le pain/i)
      }
      // « après le pain » só existe na escolha errada da Roux, e a réplica dela devolve « avant le pain »
      const roux = strasbourg.dialog[n].roux_fournee
      const errada = roux.choices.find(c => !c.ok)!
      expect(errada.de).toMatch(/après le pain/i)
      expect(errada.reply!.map(l => l.de).join(' ')).toMatch(/avant le pain/i)
      for (const no of NOS_488) {
        const fora = strasbourg.dialog[n][no].choices.filter(c => c !== errada).flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(l => l.de)])
        for (const t of [...strasbourg.dialog[n][no].lines.map(l => l.de), ...fora]) expect(t, `${n}/${no}`).not.toMatch(/après le pain/i)
      }
      // física coerente: forno « moins chaud » nunca é o motivo certo; a info explica o calor do começo da queima
      const info = strasbourg.dialog[n].mathis_fournee.choices.find(c => c.info)!
      expect(info.reply!.map(l => l.de).join(' ')).toMatch(/très chaud|trop chaud/)
      expect(info.reply!.map(l => l.de).join(' ')).toMatch(/deux/)
      for (const t of [...textosDoNo('mathis_fournee', n), ...textosDoNo('mathis_fournee_partage', n), ...correta('roux_fournee', n).reply!.map(l => l.de)]) {
        expect(t, `${n}: ${t}`).not.toMatch(/moins chaud/)
      }
    }
    // os textos em português que o jogador lê fora do diálogo também dizem « antes do pão »
    expect(rpg.items.find(i => i.id === 'tarte-fournee')!.pt).toMatch(/antes do pão/)
    expect(strasbourg.fios!.find(f => f.id === 'fournee')!.etapas[0].objetivo).toMatch(/antes do pão/)
    const VOLTA = strasbourg.dialog.A1.roux_oi.lines.find(l => l.if === 'rev:four')!
    expect(VOLTA.de).toMatch(/Avant le pain/)
    expect(VOLTA.pt).toMatch(/Antes do pão/)
  })
  it('a premissa não contradiz o fogo a lenha do Mathis: nada de « les familles n’avaient pas de four »', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) for (const no of NOS_488) {
      for (const t of textosDoNo(no, n)) expect(t, `${n}/${no}`).not.toMatch(/n’avaient pas de four|pas de four à la maison/)
    }
  })
  it('jogado: nenhuma forma de « après le pain » digitada vale como certa; toda forma curta de « avant le pain » vale', () => {
    // Regressão: no A1, « Après le pain, s’il vous plaît. » casava por semelhança com a certa (5 de 6 palavras em
    // comum) e gravava fournee:roux; no B1, « Avant le pain, s’il vous plaît. » caía na errada.
    const ERRADAS = ['Après le pain.', 'Après le pain !', 'Après le pain, s’il vous plaît.', 'Après le pain, quand le four est moins chaud.']
    const CERTAS = ['Avant le pain.', 'Avant le pain !', 'Avant le pain, s’il vous plaît.', 'Avant le pain, quand le four est très chaud.']
    for (const n of ['A1', 'A2', 'B1'] as const) {
      for (const t of ERRADAS) {
        const g = jogo(n, FLAGS_488.roux_fournee)
        chegar(g, ROUX.at)
        expect(g.state.node).toBe('roux_fournee')
        const c = sayFree(g, t)
        expect(c?.ok ?? false, `${n}: « ${t} » não pode valer como certa`).toBe(false)
        passos(g)
        expect(g.state.node).toBe('roux_fournee')
        expect(g.state.flags).not.toContain('fournee:roux')
        if (c) expect(g.state.shown.map(l => l.de).join(' ')).toMatch(/avant le pain/i) // reformula
      }
      for (const t of CERTAS) {
        const g = jogo(n, FLAGS_488.roux_fournee)
        chegar(g, ROUX.at)
        const c = sayFree(g, t)
        expect(c?.ok && !c.info, `${n}: « ${t} » deve valer como certa`).toBe(true)
        passos(g)
        expect(g.state.flags).toContain('fournee:roux')
      }
    }
  })
  it('ecos: o Henri agradece a parte que RECEBEU (« avec moi », tu); a Roux agradece a dela (vous); Théo em tu', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) {
      const d = strasbourg.dialog[n]
      const eco = (no: string) => d[no].lines.find(l => l.if === 'fournee:partage')!
      for (const no of ['henri_c2', 'henri_metier']) {
        const h = eco(no)
        expect(h.who).toBe('henri')
        expect(h.de, `${n}/${no}`).not.toMatch(/avec lui|Mathis m’a raconté|Mathis dit|\bvous\b/)
        expect(h.de).toMatch(/Merci|avec moi/)
      }
      const r = eco('roux_oi')
      expect(r.who).toBe('roux')
      expect(r.de).not.toMatch(/\btu\b|\bton\b|\bta\b/)
      expect(r.de).toMatch(/part/)
      const t = eco('theo_pos_bis')
      expect(t.who).toBe('theo')
      expect(t.de).not.toMatch(/\bvous\b/)
      expect(t.de).toMatch(/\btu\b/)
    }
    // a Roux não diz que vai ao almoço (fica com o pão do meio-dia) e recebe a parte guardada
    for (const n of ['A1', 'A2', 'B1'] as const) expect(textosDoNo('roux_fournee', n).join(' ')).not.toMatch(/moi aussi je viens/)
  })
  it('registro: Mathis e Roux tratam o herói por vous, e o herói responde por vous (nada de tu/ton/ta/tes)', () => {
    const TU = /(?<!\p{L})(tu|ton|tes|toi|t’)(?!\p{L})/iu
    for (const n of ['A1', 'A2', 'B1'] as const) for (const no of NOS_488) {
      for (const t of textosDoNo(no, n)) expect(t, `${n}/${no}: ${t}`).not.toMatch(TU)
    }
  })
  it('espaço: o Théo toca à beira do Ill (estojo), não « sur la place »', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) for (const no of NOS_488) {
      for (const t of textosDoNo(no, n)) expect(t, `${n}/${no}`).not.toMatch(/Théo[^.!?]*sur la place/)
    }
  })
  it('tipografia: apóstrofo tipográfico (’) e nenhum apóstrofo reto no francês dos nós novos e dos ecos', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) {
      for (const no of NOS_488) for (const t of textosDoNo(no, n)) expect(t, `${n}/${no}`).not.toContain("'")
      for (const no of ['roux_oi', 'henri_c2', 'henri_metier', 'theo_pos_bis']) {
        for (const l of strasbourg.dialog[n][no].lines.filter(l => l.if === 'fournee:partage' || l.if === 'rev:four')) expect(l.de).not.toContain("'")
      }
    }
  })
  it('pedagogia: sem cópia literal entre níveis nas perguntas info, nas escolhas e nas listas de produções', () => {
    for (const no of NOS_488) {
      const porNivel = (['A1', 'A2', 'B1'] as const).map(n => strasbourg.dialog[n][no])
      for (let i = 0; i < porNivel[0].choices.length; i++) {
        expect(new Set(porNivel.map(d => d.choices[i].de)).size, `${no} escolha ${i}`).toBe(3)
      }
      const prods = porNivel.map(d => JSON.stringify(d.choices.find(c => c.ok && !c.info)!.producoes))
      expect(new Set(prods).size, `${no}: produções iguais entre níveis`).toBe(3)
    }
  })
  it('pedagogia: a info não repete uma fala que o morador acabou de dizer no mesmo nó', () => {
    for (const n of ['A1', 'A2', 'B1'] as const) for (const no of NOS_488) {
      const d = strasbourg.dialog[n][no]
      const ditas = new Set(d.lines.map(l => l.de))
      for (const c of d.choices.filter(c => c.info)) for (const l of c.reply ?? []) expect(ditas.has(l.de), `${n}/${no}: ${l.de}`).toBe(false)
    }
    // e a pergunta info do midi não pergunta o que o Mathis acabou de afirmar (« il mange ici à midi »)
    for (const n of ['A1', 'A2', 'B1'] as const) {
      expect(strasbourg.dialog[n].mathis_fournee_partage.choices.find(c => c.info)!.de).not.toMatch(/vient à midi|à quelle heure/)
    }
  })
  it('toda escolha errada reformula com a forma da saída certa, sem fechar nem gravar flag', () => {
    const forma: Record<(typeof NOS_488)[number], RegExp> = {
      mathis_fournee: /\bfour\b/i, roux_fournee: /avant le pain/i, mathis_fournee_partage: /on partage/i,
    }
    for (const n of ['A1', 'A2', 'B1'] as const) for (const no of NOS_488) {
      const e = strasbourg.dialog[n][no].choices.find(c => !c.ok)!
      expect(e.effect, `${n}/${no}`).toBeUndefined()
      expect(e.set).toBeUndefined()
      expect(e.reply!.map(l => l.de).join(' '), `${n}/${no}`).toMatch(forma[no])
    }
  })
})

describe.each(['A1', 'A2', 'B1'] as const)('fournee: produção livre e erro digitado (%s)', level => {
  it('cada produção casa com a saída certa, sem evidência falsa de escuta; ao menos uma rende producaoPropria', () => {
    for (const no of NOS_488) {
      const prods = correta(no, level).producoes ?? []
      expect(prods.length).toBeGreaterThanOrEqual(3)
      let propria = 0
      for (const p of prods) {
        const g = jogo(level, FLAGS_488[no])
        chegar(g, ALVO_488[no])
        expect(g.state.node).toBe(no)
        const antes = g.state.evidence.length
        const c = sayFree(g, p)
        expect(c?.ok && !c.info, `${level}/${no}: "${p}"`).toBe(true)
        const novas = g.state.evidence.slice(antes)
        expect(novas.some(e => e.skill === 'escuta')).toBe(false)
        expect(g.state.profile.fr.escuta.demonstrado).toBe(0)
        if (novas.some(e => e.producaoPropria)) propria++
      }
      expect(propria, `${level}/${no}`).toBeGreaterThan(0)
    }
  })
  it('uma variante NÃO exibida na tela (fora da escolha) também é aceita como produção própria', () => {
    const chave = (t: string) => t.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
    for (const no of NOS_488) {
      const d = strasbourg.dialog[level][no]
      const exibidos = [...d.lines.map(l => l.de), ...d.choices.map(c => c.de)].map(chave)
      // « não exibida »: não é cópia nem trecho de nenhuma fala/escolha do nó (a régua de escolher() em game.ts)
      const escondida = (correta(no, level).producoes ?? []).find(p => !exibidos.some(t => t.includes(chave(p))))
      expect(escondida, `${level}/${no}: nenhuma produção fora do texto exibido`).toBeDefined()
      const g = jogo(level, FLAGS_488[no])
      chegar(g, ALVO_488[no])
      const antes = g.state.evidence.length
      expect(sayFree(g, escondida!)?.ok).toBe(true)
      expect(g.state.evidence.slice(antes).some(e => e.producaoPropria)).toBe(true)
    }
  })
  it('digitar a escolha errada cai na errada (não é aceita por semelhança com a certa)', () => {
    for (const no of NOS_488) {
      const e = strasbourg.dialog[level][no].choices.find(c => !c.ok)!
      const g = jogo(level, FLAGS_488[no])
      chegar(g, ALVO_488[no])
      const flags = [...g.state.flags]
      expect(sayFree(g, e.de)?.ok, `${level}/${no}: "${e.de}"`).toBe(false)
      passos(g)
      expect(g.state.node).toBe(no)
      expect(g.state.flags).toEqual(flags)
    }
  })
})

describe.each(['A1', 'A2', 'B1'] as const)('fournee convivendo com os 7 fios antigos (%s)', level => {
  const ABERTOS = ['theo:dedicatoria:roux', 'ponts:placa', 'gravure:placa', 'horloge:placa', 'fenetres:placa', 'mathis:winstub', 'fournee:mathis']
  it('com todos os fios abertos ao mesmo tempo, a Roux atende o fournee por último e a seta inicial não muda', () => {
    const g = jogo(level, ABERTOS)
    const fila: string[] = []
    for (let i = 0; i < 8; i++) {
      const c = capituloAtual(g.state, ROUX)
      if (!c || c.node === 'roux_oi') break
      fila.push(c.node)
      g.state.flags.push(c.done!)
    }
    expect(fila[fila.length - 1]).toBe('roux_fournee')
    expect(fila).toEqual(expect.arrayContaining(['roux_dedicace', 'roux_ponts', 'roux_baguette', 'roux_horloge']))
    expect(objectivePos(jogo(level, ABERTOS))).toEqual(ROUX.at)
    expect(objectivePos(jogo(level, ['mathis:winstub', 'fournee:mathis', 'fournee:roux']))).toEqual(ROUX.at)
  })
  it('save no meio (tarte na mochila) com outro fio também no meio: nada duplica, nada reabre', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, ['mathis:winstub', 'horloge:placa'], mem)
    chegar(g1, MATHIS_488.at); expect(g1.state.node).toBe('mathis_fournee'); certa(g1)
    expect(g1.state.hero.items['tarte-fournee']).toBe(1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.hero.items['tarte-fournee']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    // o horloge (abertura anterior) vem primeiro na Roux; o fournee espera, sem perder a tarte
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_horloge')
    expect(capituloAtual(g2.state, MATHIS_488)).toBeNull()
    g2.state.flags.push('horloge:roux')
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_fournee')
    // voltar ao Mathis com a tarte ainda crua não reabre a 1ª cena nem dá outra tarte
    chegar(g2, MATHIS_488.at)
    expect(g2.state.node).not.toBe('mathis_fournee')
    expect(g2.state.hero.items['tarte-fournee']).toBe(1)
  })
})
