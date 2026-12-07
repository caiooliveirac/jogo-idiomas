// Gerado por `npm run novo` e completado para a issue #473: 8º fio de Strasbourg (`fournee`), a fornada
// compartilhada da Alsácia. Mathis (vous) → Madame Roux (vous, « avant le pain »; fato corrigido na revisão #488) → Mathis (vous, partilha do midi).
// Cobre paridade A1/A2/B1, percurso completo, erro que reformula sem fechar, info, sayFree com produção própria sem
// escuta falsa, provenance do item, caderno, ecos e rev:, persistência (save completo e no meio do fio),
// caminhabilidade real, convivência/prioridade com os 7 fios antigos, norte curricular e a meta 8/8.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FOURNEE } from '../content/strasbourg-fournee.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { LEVELS, type CityContent, type Level } from './types.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { fragmentosDoItem, textoComparavel, trechosDaCidade, type ItemCurriculo } from './curriculo.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const MATHIS = strasbourg.npcs.find(n => n.id === 'mathis')!
const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const GARE = strasbourgMapa.stations![0]
const NOS = ['mathis_fournee', 'roux_fournee', 'mathis_fournee_partage'] as const
const WINSTUB = ['mathis:winstub']
const PEDIDO = [...WINSTUB, 'fournee:mathis']
const FORNO = [...PEDIDO, 'fournee:roux']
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
  for (let i = 0; i < 8 && !g.state.node; i++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
const fio = (g: Game) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === 'fournee')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const errada = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => !c.ok)!); passos(g); expect(g.state.node).toBe(n) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const correta = (no: string, n: Level) => strasbourg.dialog[n][no].choices.find(c => c.ok && !c.info)!

describe('missão fournee (esqueleto do gerador)', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-fournee.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(FOURNEE.A1).sort()
    expect(ids).toEqual([...NOS].sort())
    for (const n of LEVELS) {
      expect(Object.keys(FOURNEE[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBe(FOURNEE[n][id])
        expect(FOURNEE[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(FOURNEE[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('o morador abre o nó (Mathis, preservando os moradores da praça)', () => {
    expect(strasbourg.npcs.map(n => n.id).slice(0, 6)).toEqual(['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien'])
    expect([MATHIS.node, ...(MATHIS.capitulos ?? []).map(c => c.node)]).toContain('mathis_fournee')
    expect([ROUX.node, ...(ROUX.capitulos ?? []).map(c => c.node)]).toContain('roux_fournee')
  })
})

// ── Norte curricular: formas reais de origin/mission/260:src/content/curriculo/fr.ts (fr-2026.12.1) ──
const FORMAS_FR: Record<string, { tipo: ItemCurriculo['tipo']; formas: string[] }> = {
  'fr.can.rotina': { tipo: 'can', formas: ['chaque matin', 'chaque soir', 'je me lève'] },
  'fr.can.comprar-alimentos': { tipo: 'can', formas: ['des croissants', 'un café', 'une pomme', 'un verre d’eau'] },
  'fr.can.transporte': { tipo: 'can', formas: ['en train', 'en autobus', 'à pied'] },
  'fr.can.preco': { tipo: 'can', formas: ['combien ça coûte', 'un euro vingt', 'ça fait combien'] },
  'fr.can.relacoes': { tipo: 'can', formas: ['mon ami', 'mon amie', 'une amie'] },
  'fr.can.contar-passado': { tipo: 'can', formas: ['elle a dansé', 'elle a même dansé', 'elle est venue', 'Madame Roux est venue', 'il a joué', 'il a aimé', 'Théo a lu'] },
}
const POR_ID = new Map(Object.entries(FORMAS_FR).map(([id, v]) => [id, { id, tipo: v.tipo, formas: v.formas } as ItemCurriculo]))
function norteDoNo(no: string): string[] {
  const erros: string[] = []
  const ids = new Set(LEVELS.flatMap(n => strasbourg.dialog[n]?.[no]?.curriculo ?? []))
  const cidadeSoNo = { ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' },
    dialog: Object.fromEntries(LEVELS.map(n => [n, { [no]: strasbourg.dialog[n][no] }])) } as unknown as CityContent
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
describe('norte curricular dos 3 nós novos (régua de palavra inteira de mission/260)', () => {
  it('todo id declarado existe em fr.ts e tem uma forma literal na cena (0 erros)', () => {
    expect(NOS.flatMap(norteDoNo)).toEqual([])
  })
  it('cada nível usa ao menos uma forma de cada item que declara (não só a união dos níveis)', () => {
    for (const n of LEVELS) for (const no of NOS) {
      const node = strasbourg.dialog[n][no]
      const cmps = trechosDaCidade({ ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' }, dialog: { [n]: { [no]: node } } } as unknown as CityContent).map(t => textoComparavel(t.texto))
      const texto = { junto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
      const contem = (f: string) => f.startsWith(' ') ? texto.palavras.includes(f) : texto.junto.includes(f)
      for (const id of node.curriculo ?? []) {
        const frags = fragmentosDoItem(POR_ID.get(id)!)
        expect(frags.some(contem), `${n}/${no}: ${id} sem forma neste nível`).toBe(true)
      }
    }
  })
})

function percurso(g: Game) {
  chegar(g, MATHIS.at)
  expect(g.state.node).toBe('mathis_fournee')
  errada(g) // quer comer a tarte crua agora; o Mathis reformula com « au four … avant le pain »
  expect(falas(g)).toMatch(/avant le pain/i)
  info(g) // o fato real: na fazenda, a tarte testava o forno a lenha antes do pão
  expect(falas(g)).toMatch(/ferme/)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('fournee:mathis')
  expect(g.state.hero.items['tarte-fournee']).toBe(1)
  expect(getItemProvenance(g.state.hero, 'tarte-fournee')[0]?.npc).toBe('Mathis')
  expect(fio(g)?.atual?.objetivo).toMatch(/Madame Roux/)

  chegar(g, ROUX.at)
  expect(g.state.node).toBe('roux_fournee')
  errada(g) // « après le pain »: a Roux reformula com « avant le pain »
  expect(falas(g)).toMatch(/avant le pain/i)
  info(g) // preço da fornada: nada, vizinhos partilham
  expect(falas(g)).toMatch(/Rien/)
  certa(g)
  expect(g.state.flags).toContain('fournee:roux')
  expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  expect(fio(g)?.atual?.objetivo).toMatch(/Mathis/)

  chegar(g, MATHIS.at)
  expect(g.state.node).toBe('mathis_fournee_partage')
  errada(g) // quer a tarte só para si; o Mathis reformula com a partilha e « mon ami »
  expect(falas(g)).toMatch(/mon ami/)
  info(g) // o Henri ao midi (passado: « il a aimé »)
  expect(falas(g)).toMatch(/il a aimé/)
  certa(g)
  expect(g.state.flags).toContain('fournee:partage')
  expect(g.state.hero.items['tarte-fournee'] ?? 0).toBe(0) // entregue
  expect(fio(g)?.fechado).toBe(true)
}

describe.each(LEVELS)('fio fournee jogado (%s)', level => {
  it('percurso completo a partir do prato do dia na winstub, sem passar pelo Henri nem pelo Théo', () => {
    percurso(jogo(level, WINSTUB))
  })
  it('a errada não conclui nem grava a flag; a info responde e some sem fechar', () => {
    const g = jogo(level, WINSTUB)
    chegar(g, MATHIS.at)
    const antes = g.state.flags.length
    errada(g)
    expect(g.state.flags.length).toBe(antes)
    expect(g.state.flags).not.toContain('fournee:mathis')
    info(g)
    expect(g.state.node).toBe('mathis_fournee')
    expect(visibleChoices(g).some(c => c.info)).toBe(false) // a info some da lista
  })
  it('produção própria nos 3 nós: cada producao casa com a certa, sem escuta falsa, e ao menos uma rende producaoPropria', () => {
    const flagsPorNo: Record<string, string[]> = { mathis_fournee: WINSTUB, roux_fournee: PEDIDO, mathis_fournee_partage: FORNO }
    const alvoPorNo: Record<string, { x: number; z: number }> = { mathis_fournee: MATHIS.at, roux_fournee: ROUX.at, mathis_fournee_partage: MATHIS.at }
    for (const no of NOS) {
      const prod = correta(no, level).producoes ?? []
      expect(prod.length).toBeGreaterThanOrEqual(2)
      let livres = 0
      for (const p of prod) {
        const g = jogo(level, flagsPorNo[no])
        chegar(g, alvoPorNo[no])
        expect(g.state.node).toBe(no)
        const antes = g.state.evidence.length
        const c = sayFree(g, p)
        expect(c, `${level}/${no}: "${p}"`).not.toBeNull()
        expect(c!.ok).toBe(true)
        const novas = g.state.evidence.slice(antes)
        expect(novas.some(e => e.skill === 'escuta'), `${level}/${no}: "${p}" não é escuta`).toBe(false)
        expect(g.state.profile.fr.escuta.demonstrado).toBe(0)
        if (novas[novas.length - 1]?.producaoPropria) livres++
      }
      expect(livres, `${level}/${no}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
    }
  })
  it('sem cópia literal entre níveis: a fala de abertura e a resposta certa diferem em A1/A2/B1', () => {
    for (const no of NOS) {
      const aberturas = LEVELS.map(n => FOURNEE[n][no].lines[0].de)
      expect(new Set(aberturas).size).toBe(3)
      const certas = LEVELS.map(n => correta(no, n).de)
      expect(new Set(certas).size).toBe(3)
    }
  })
  it('ecos: Roux, Henri e Théo lembram da partilha; a Roux devolve « four » (rev:)', () => {
    const d = strasbourg.dialog[level]
    for (const no of ['roux_oi', 'henri_c2', 'henri_metier', 'theo_pos_bis']) expect(d[no].lines.some(l => l.if === 'fournee:partage'), no).toBe(true)
    expect(d.roux_oi.lines.some(l => l.if === 'rev:four')).toBe(true)
    const g = jogo(level, [...FORNO, 'fournee:partage'])
    chegar(g, ROUX.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toMatch(/tarte flambée/)
    const h = jogo(level, [...CARTA, ...FORNO, 'fournee:partage'])
    chegar(h, HENRI.at)
    expect(h.state.node).toBe('henri_metier')
    expect(falas(h)).toMatch(/tarte flambée/)
  })
  it('a última linha da Roux continua sendo o eco do Mathis (mathis:winstub), não o do fournee', () => {
    const linhas = strasbourg.dialog[level].roux_oi.lines
    expect(linhas[linhas.length - 1].if).toBe('mathis:winstub')
  })
})

describe.each(LEVELS)('convivência: o fournee não sequestra os 7 fios antigos (%s)', level => {
  it('Roux: dedicace > ponts > gravure > horloge > fournee; depois de todos, volta ao roux_oi', () => {
    const g = jogo(level, ['theo:dedicatoria:roux', 'ponts:placa', 'gravure:placa', 'horloge:placa', 'fournee:mathis'])
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_dedicace')
    g.state.flags.push('theo:roux:recu')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_ponts')
    g.state.flags.push('ponts:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_baguette')
    g.state.flags.push('gravure:baguette')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_horloge')
    g.state.flags.push('horloge:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_fournee')
    g.state.flags.push('fournee:roux')
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  })
  it('estojo: o fournee não acrescenta entrada; surpresa > fenetres > horloge > pós-bis seguem intactos', () => {
    const base = [...BIS, 'fenetres:henri', 'horloge:roux', 'fournee:partage']
    const g1 = jogo(level, ['theo:roux:surprise', ...base])
    chegar(g1, ESTOJO.at, 0); expect(g1.state.node).toBe('theo_surprise')
    const g2 = jogo(level, base)
    chegar(g2, ESTOJO.at, 0); expect(g2.state.node).toBe('theo_fenetres')
    const g3 = jogo(level, [...BIS, 'horloge:roux', 'fournee:partage'])
    chegar(g3, ESTOJO.at, 0); expect(g3.state.node).toBe('theo_horloge')
    const g4 = jogo(level, [...BIS, 'fournee:partage'])
    chegar(g4, ESTOJO.at, 0); expect(g4.state.node).toBe('theo_pos_bis')
  })
  it('Henri: gravura > fenetres > ofício; o fournee não acrescenta capítulo nem reabre o ofício', () => {
    const g = jogo(level, [...CARTA, 'gravure:baguette', 'fenetres:placa', 'fournee:partage'])
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_gravure')
    g.state.flags.push('gravure:henri')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_fenetres')
    g.state.flags.push('fenetres:henri')
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_metier')
    g.state.flags.push('henri:apprenti')
    expect(capituloAtual(g.state, HENRI)).toBeNull()
  })
  it('objectivePos inicial intacto (Roux → Estojo → Gare); Mathis segue opcional, nunca objetivo', () => {
    expect(objectivePos(jogo(level, []))).toEqual(ROUX.at)
    expect(objectivePos(jogo(level, ['roux']))).toEqual(ESTOJO.at)
    expect(objectivePos(jogo(level, ['roux', 'theo:bis-concluido']))).toEqual(GARE.at)
    expect(objectivePos(jogo(level, WINSTUB))).toEqual(ROUX.at)
    expect(objectivePos(jogo(level, FORNO))).toEqual(ROUX.at)
  })
})

describe.each(LEVELS)('persistência do fio fournee (%s)', level => {
  it('save completo + visita nova: flags e item sobrevivem, cenas não reabrem, prêmio não repete', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, WINSTUB, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['fournee:mathis', 'fournee:roux', 'fournee:partage']))
    expect(capituloAtual(g2.state, MATHIS)).toBeNull()
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
    expect(g2.state.hero.items['tarte-fournee'] ?? 0).toBe(0)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('visita nova no meio do fio: a tarte guardada leva direto ao Mathis, sem comprar outra nem repetir prêmio', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, WINSTUB, mem)
    chegar(g1, MATHIS.at); certa(g1)
    chegar(g1, ROUX.at); certa(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['fournee:mathis', 'fournee:roux']))
    expect(g2.state.hero.items['tarte-fournee']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    expect(capituloAtual(g2.state, MATHIS)?.node).toBe('mathis_fournee_partage')
    chegar(g2, MATHIS.at)
    expect(g2.state.node).toBe('mathis_fournee_partage')
    certa(g2)
    expect(g2.state.hero.items['tarte-fournee'] ?? 0).toBe(0)
    expect(fio(g2)?.fechado).toBe(true)
  })
})

describe('fio fournee: mapa, caderno e meta', () => {
  it('caminhabilidade real até o Mathis e a Roux (sem spot novo), e a cena abre andando', () => {
    for (const p of [MATHIS.at, ROUX.at]) {
      expect(isBlocked(strasbourgMapa, p)).toBe(false)
      const rota = walkingRoute(strasbourgMapa, strasbourgMapa.anchors.start, p)
      expect(rota.length).toBeGreaterThan(0)
      expect(dist(rota[rota.length - 1], p)).toBeLessThan(3)
    }
    const g = jogo('A1', WINSTUB)
    walkTo(g, MATHIS.at)
    let i = 0; for (; i < 3000 && !g.state.node; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('mathis_fournee')
    expect(i).toBeLessThan(3000)
  })
  it('caderno: abre com fournee:mathis, avança com fournee:roux, fecha com fournee:partage', () => {
    expect(fio(jogo('A1', WINSTUB))).toBeUndefined()
    const g1 = jogo('A1', PEDIDO)
    expect(fio(g1)?.atual?.objetivo).toMatch(/Madame Roux/)
    expect(fio(g1)?.fechado).toBe(false)
    const g2 = jogo('A1', FORNO)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Mathis/)
    const g3 = jogo('A1', [...FORNO, 'fournee:partage'])
    expect(fio(g3)?.fechado).toBe(true)
  })
  it('meta 8/8 + 5 fios da missão #202: 13 fios no caderno, os 8 da main intactos e ≥ 6 moradores', () => {
    expect(strasbourg.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['dedicace', 'metier', 'lettre', 'ponts', 'gravure', 'fenetres', 'horloge', 'fournee', 'dimanche-place', 'metier-henri', 'route-joris', 'table-lucie', 'guide-bastien']))
    expect(strasbourg.fios!.length).toBe(13)
    expect(medir(strasbourgMapa, strasbourg).missoes).toBe(13)
    // #505: ≥ 6 moradores (os 6 anteriores intactos; o lote de 3 novos tem teste próprio).
    expect(strasbourg.npcs.length).toBeGreaterThanOrEqual(6)
    expect(strasbourg.memoria).toContain('fournee:')
    expect(rpg.items.find(i => i.id === 'tarte-fournee')?.kind).toBe('comida')
  })
})
