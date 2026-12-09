// Enredo de Freiburg, capítulo 1 (vault roteiro/enredo-freiburg.md): moradores que se lembram uns dos outros.
import { describe, expect, it } from 'vitest'
import { choose, has, newGame, npcPos, openDialogNode, setTarget, step, visibleChoices, type Game } from './game.ts'
import { enterInterior, executeInteriorAction, exitInterior, interiorNpcPosition, nearbyInteriorAction, activeInterior } from './interiores.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import type { Vec } from './types.ts'

const novo = () => newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
const at = (id: string) => freiburg.npcs.find(n => n.id === id)!.at
function irAte(g: Game, p: Vec) {
  setTarget(g, p)
  for (let i = 0; i < 3000 && g.state.target && !g.state.node; i++) step(g, 1 / 30)
}
/** Chega ao lado do morador (sem cruzar a Lena do barquinho, que tem prioridade no motor). */
function chegar(g: Game, id: string) {
  // quem faz ronda ou circula no trabalho está onde a rotina viva diz (núcleo), não na âncora `at`
  const p = npcPos(g, id)
  g.state.player = { x: p.x + 1.2, z: p.z }
  g.state.target = null
  g.state.closedNear = null // como quem se afastou e voltou
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
function conversar(g: Game, id: string, escolha: (de: string) => boolean) {
  chegar(g, id)
  expect(g.state.node?.startsWith(`${id}_`)).toBe(true)
  choose(g, visibleChoices(g).find(c => escolha(c.de))!)
  for (let i = 0; i < 300 && g.state.node; i++) step(g, 1 / 30)
}
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
/** Entra num interior e fala com o morador de lá (os capítulos seguintes de quem mora num interior acontecem dentro). */
function dentro(g: Game, interiorId: string, npcId: string) {
  enterInterior(g, interiorId)
  const npc = activeInterior(g)!.npcs.find(n => n.id === npcId)!
  const p = interiorNpcPosition(npc, g.state.workClock).pos
  g.state.player = { x: p.x, z: p.z + 0.8 }
  const acao = nearbyInteriorAction(g)
  if (acao?.targetId !== npcId) return
  executeInteriorAction(g, acao, {
    openDialog: req => { openDialogNode(g, req.node, req.speakerId) },
    openOrder: () => {}, openInspect: () => {}, exit: () => { exitInterior(g) },
  })
}
const noBalcao = (g: Game) => dentro(g, 'padaria-hug', 'hug')
/** Fala com o morador dentro do interior, escolhe e sai (como `conversar`, mas lá dentro). */
function conversarDentro(g: Game, interiorId: string, npcId: string, escolha: (de: string) => boolean) {
  dentro(g, interiorId, npcId)
  expect(g.state.node?.startsWith(`${npcId}_`)).toBe(true)
  choose(g, visibleChoices(g).find(c => escolha(c.de))!)
  for (let i = 0; i < 300 && g.state.node; i++) step(g, 1 / 30)
  exitInterior(g)
}

describe('moradores do capítulo 1', () => {
  it('quem só passa pela feira não é parado; quem vai até o morador conversa', () => {
    const g = novo()
    g.state.player = { x: 36, z: -6 }
    irAte(g, { x: -14, z: 11.5 }) // atravessa a feira entre Yilmaz e Meier
    expect(g.state.node).toBeNull()
    irAte(g, at('meier'))
    expect(g.state.node).toBe('meier_oi')
  })

  it('o Wanderbuch do Joris aparece na fala do Meier e o boato da Yilmaz abre pergunta no Meier', () => {
    const g = novo()
    conversar(g, 'joris', de => de.startsWith('Ja, ich bin hier'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['wanderbuch', 'joris:sucht', 'joris:c1']))
    expect(g.state.hero.items.wanderbuch).toBe(1)

    conversar(g, 'yilmaz', de => de.startsWith('Ich nehme zwei'))
    expect(g.state.flags).toContain('pao:boato')

    chegar(g, 'meier')
    expect(falas(g)).toContain('Wanderbuch')
    expect(visibleChoices(g).some(c => c.de.includes('Brezeln kleiner'))).toBe(true)
  })

  it('a Lena falou em Jonas: o Herr Hoffmann confessa o Schieber', () => {
    const g = novo()
    g.state.flags.push('pista:jonas')
    chegar(g, 'hoffmann')
    expect(g.state.node).toBe('hoffmann_oi')
    choose(g, visibleChoices(g).find(c => c.de.includes('geschubst'))!)
    expect(g.state.flags).toContain('pista:schieber')
  })
})

describe('capítulo 2 e relógio da cidade', () => {
  const quinta20h = new Date(2026, 11, 10, 20, 0).getTime() // quinta-feira, 20h (hora do aparelho)
  const segunda9h = new Date(2026, 11, 7, 9, 0).getTime()

  it('relógio: dia da semana, período e feira viram condições', async () => {
    const { relogio } = await import('./relogio.ts')
    expect(relogio(quinta20h)).toEqual(['dia:qui', 'periodo:noite', 'semana:par', 'semana:2'])
    expect(relogio(segunda9h)).toEqual(['dia:seg', 'periodo:manha', 'feira', 'semana:par', 'semana:2'])
  })

  it('o morador volta a falar: Joris abre o capítulo 2 quando a Frau Sommer tem lugar', () => {
    const g = novo()
    conversar(g, 'joris', de => de.startsWith('Ja, ich bin hier'))
    chegar(g, 'joris')
    expect(g.state.node).toBeNull() // capítulo 1 encerrado e o 2 ainda sem condição
    conversar(g, 'sommer', de => de.startsWith('Joris, der Zimmermann'))
    expect(g.state.flags).toContain('sommer:platz')
    conversar(g, 'joris', de => de.startsWith('Frau Sommer hat Platz'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['joris:werkstatt', 'pista:strassburg', 'joris:c2']))
    chegar(g, 'mia')
    expect(g.state.node).toBe('mia_oi') // a Mia ainda está no capítulo 1
  })

  it('o Stammtisch só acontece na quinta; nos outros dias a Seidel diz quando é', () => {
    for (const [now, abre] of [[quinta20h, true], [segunda9h, false]] as const) {
      const g = newGame(freiburg, freiburgMapa, 'A2', { now }, rpg)
      g.state.flags.push('stammtisch:convite')
      chegar(g, 'seidel')
      expect(g.state.node).toBe('seidel_oi')
      expect(visibleChoices(g).some(c => c.set?.includes('stammtisch:dabei'))).toBe(abre)
      expect(falas(g)).toContain(abre ? 'Heute ist Donnerstag' : 'immer am Donnerstag')
    }
  })

  it('o pão medido no Münster destrava a confissão da kleine Brezel no Hoffmann', () => {
    const g = novo()
    g.state.flags.push('pao:boato', 'hoffmann:c1')
    conversar(g, 'lenz', de => de.startsWith('Können wir eine Brezel'))
    expect(g.state.flags).toContain('pao:gemessen')
    conversar(g, 'hoffmann', de => de.startsWith('Die Brezel von Frau Hug'))
    expect(g.state.flags).toContain('pao:aufgeklaert')
  })
})

it('integra capítulos, quadro livre e save durável sem gravar o relógio virtual', async () => {
  const { captureMemory, cityNpcStatuses, loadSavedMemory, serializeSavedMemory } = await import('../ui/pedagogia-bridge.ts')
  const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000, freeExplore: true }, rpg)
  conversar(g, 'joris', de => de.startsWith('Ja, ich bin hier'))
  // #847: Joris tem perfil no Guia — disponível para conversa livre logo após o c1 (npcHasKnowledge).
  expect(cityNpcStatuses(g).find(n => n.npcId === 'joris')?.available).toBe(true)
  conversar(g, 'sommer', de => de.startsWith('Joris, der Zimmermann'))
  expect(cityNpcStatuses(g).find(n => n.npcId === 'joris')?.available).toBe(true)
  const mem = loadSavedMemory(null, 1000)
  captureMemory(mem, g)
  const loaded = loadSavedMemory(serializeSavedMemory(mem), 1000)
  const resumed = newGame(freiburg, freiburgMapa, 'A2', { ...loaded, now: 1000, freeExplore: true }, rpg)
  conversar(resumed, 'joris', de => de.startsWith('Frau Sommer hat Platz'))
  expect(resumed.state.flags).toEqual(expect.arrayContaining(['joris:c1', 'joris:c2', 'sommer:c1']))
  expect(resumed.state.flags.some(f => f.startsWith('dia:') || f.startsWith('periodo:'))).toBe(false)
  expect(resumed.state.boat).toBe('antes')
  expect(cityNpcStatuses(resumed).find(n => n.npcId === 'hanna')?.available).toBe(true)
})

it('o sub-passo do núcleo não caminha por cima da física da bicicleta nem consome a rota do quadro', () => {
  const g = novo()
  g.state.target = { x: g.state.player.x + 10, z: g.state.player.z }
  g.state.route = [{ x: g.state.player.x + 20, z: g.state.player.z }]
  const before = { ...g.state.player }
  g.state.pilotando = true
  step(g, 0.1)
  expect(g.state.player).toEqual(before)
  expect(g.state.route).toHaveLength(1)
  expect(g.state.target).not.toBeNull()
})

describe('capítulo 3, caderno de viagem e ritual da manhã', () => {
  const sabado10h = new Date(2026, 11, 12, 10, 0).getTime()
  const seg = new Date(2026, 11, 7, 8, 0).getTime()
  const ter = new Date(2026, 11, 8, 8, 0).getTime()

  it('caderno: fio em ordem mostra só o passo atual; a dica do HUD aponta o que é hoje', async () => {
    const { lerCaderno, proximoObjetivo } = await import('./caderno.ts')
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: sabado10h }, rpg)
    g.state.flags.push('mia:holz', 'joris:werkstatt', 'rennen:zusage', 'pao:boato')
    const fios = lerCaderno(freiburg.fios!, c => has(g.state, c))
    const corrida = fios.find(f => f.id === 'corrida')!
    expect(corrida.etapas.map(e => e.feita)).toEqual([true, true, false]) // a despedida do Joris ainda é surpresa
    expect(corrida.atual!.hoje).toBe(true)
    expect(proximoObjetivo(freiburg.fios!, c => has(g.state, c))).toMatch(/^A corrida de sábado: Torça pela Mia/)
    expect(fios.some(f => f.id === 'quinta')).toBe(false) // sem convite, o fio da quinta nem aparece
  })

  it('o ritual do balcão volta no dia seguinte, só lá dentro, e a novidade muda com o dia', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: seg }, rpg)
    g.state.flags.push('padaria')
    chegar(g, 'hug')
    expect(g.state.node).toBeNull() // na rua a Frau Hug não puxa o ritual: ele é no balcão
    noBalcao(g)
    expect(g.state.node).toBe('hug_dia')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Eine Brezel'))!)
    for (let i = 0; i < 300 && g.state.node; i++) step(g, 1 / 30)
    expect(g.state.flags).toContain('hug:stammkunde')
    exitInterior(g)
    noBalcao(g)
    expect(g.state.node).not.toBe('hug_dia') // hoje já passou no balcão

    const amanha = newGame(freiburg, freiburgMapa, 'A2', { now: ter }, rpg)
    amanha.state.flags.push(...g.state.flags)
    noBalcao(amanha)
    expect(amanha.state.node).toBe('hug_dia')
    expect(falas(amanha)).toContain('Wie immer?')
    expect(falas(amanha)).toContain('Herr Meier hat einen neuen Käse')
  })

  it('a cena sem tradução é parte do ritual: fechar por ela também encerra o balcão do dia', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: seg }, rpg)
    g.state.flags.push('padaria')
    noBalcao(g)
    expect(g.state.node).toBe('hug_dia')
    choose(g, visibleChoices(g).find(c => c.next === 'hug_ohne')!)
    expect(g.state.node).toBe('hug_ohne')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Ich weiß'))!)
    for (let i = 0; i < 300 && g.state.node; i++) step(g, 1 / 30)
    expect(g.state.flags).toContain('hug:stammkunde')
    exitInterior(g)
    noBalcao(g)
    expect(g.state.node).toBeNull() // hoje já passou no balcão, pela cena sem ajuda
  })

  it('a verdade sobre o barco chega à família da Lena antes do ritual', () => {
    const g = novo()
    g.state.flags.push('padaria', 'pista:schieber')
    noBalcao(g)
    expect(g.state.node).toBe('hug_lena')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Jonas war es nicht'))!)
    expect(g.state.flags).toContain('lena:verdade')
  })

  it('sábado: com o truque do Opa Vogt a Mia ganha, e o Joris deixa a carta para Estrasburgo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: sabado10h }, rpg)
    g.state.flags.push('segredo:vogt', 'rennen:zusage', 'mia:c1', 'mia:c2', 'joris:c1', 'joris:c2')
    conversar(g, 'vogt', de => de.startsWith('Können Sie Mia'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['vogt:hilft', 'vogt:conheceu']))
    conversar(g, 'mia', de => de.startsWith('Los, Freitag'))
    expect(g.state.flags).toContain('rennen:mia')
    conversar(g, 'joris', de => de.startsWith('Gute Reise'))
    expect(g.state.hero.items['brief-joris']).toBe(1)
    expect(g.state.flags).toContain('pista:strassburg')
  })
})

describe('capítulo 4: gente nova e o fim da temporada', () => {
  const qua9h = new Date(2026, 11, 9, 9, 0).getTime()
  const qui9h = new Date(2026, 11, 10, 9, 0).getTime()

  it('turno no café: o herói ouve o pedido, recebe 4 € e o turno volta no dia seguinte com outro pedido', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: qua9h }, rpg)
    conversar(g, 'selin', de => de.startsWith('Ja, gern'))
    chegar(g, 'selin')
    expect(g.state.node).toBeNull() // "volte amanhã"
    const amanha = newGame(freiburg, freiburgMapa, 'A2', { now: qui9h }, rpg)
    amanha.state.flags.push(...g.state.flags)
    const antes = amanha.state.hero.money
    chegar(amanha, 'selin')
    expect(amanha.state.node).toBe('selin_dia')
    expect(falas(amanha)).toContain('Tee mit Milch') // quinta: o outro cardápio
    choose(amanha, visibleChoices(amanha).find(c => c.de.startsWith('Einen Tee'))!)
    expect(amanha.state.hero.money - antes).toBe(400)
  })

  it('o Nico pergunta o caminho e depois precisa da oficina da Sommer', () => {
    const g = novo()
    conversar(g, 'nico', de => de.startsWith('Im Süden'))
    conversar(g, 'nico', de => de.startsWith('Frau Sommer hat'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['nico:weg', 'nico:sommer']))
  })

  it('fim da temporada: a recém-chegada só aparece depois do Joris partir; o herói conta a lenda e a Hug oferece o du', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: qua9h }, rpg)
    chegar(g, 'ana')
    expect(g.state.node).toBeNull()
    g.state.flags.push('joris:abschied', 'padaria')
    conversar(g, 'ana', de => de.startsWith('Die Bäckerei Hug'))
    conversar(g, 'ana', de => de.startsWith('Wer ins Bächle'))
    expect(g.state.flags).toContain('temporada:anfitriao')
    expect(g.state.hero.items['karte-ana']).toBe(1)
    noBalcao(g)
    expect(g.state.node).toBe('hug_du')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Ja, sehr gern'))!)
    expect(g.state.flags).toContain('hug:du')
  })
})

describe('capítulo 6: o que volta toda semana e o que se constrói em dias', () => {
  const dia = (d: number, h = 9) => new Date(2026, 11, d, h, 0).getTime()
  /** Continua a partida num outro momento do aparelho (mesmas flags e herói). */
  const outroMomento = (g: Game, now: number) => {
    const h = newGame(freiburg, freiburgMapa, 'A2', { now }, rpg)
    h.state.flags = [...g.state.flags]
    h.state.hero = g.state.hero
    return h
  }

  it('o seu barco: medir, serrar e pintar, um passo por dia na oficina da Sommer', () => {
    let g = newGame(freiburg, freiburgMapa, 'A2', { now: dia(7) }, rpg)
    g.state.flags.push('sommer:c1', 'sommer:lektion')
    conversarDentro(g, 'werkstatt-sommer', 'sommer', de => de.startsWith('Erst messen'))
    dentro(g, 'werkstatt-sommer', 'sommer')
    expect(g.state.node).toBeNull() // o próximo passo é amanhã
    exitInterior(g)
    g = outroMomento(g, dia(8))
    conversarDentro(g, 'werkstatt-sommer', 'sommer', de => de.startsWith('Ich säge langsam'))
    g = outroMomento(g, dia(9))
    conversarDentro(g, 'werkstatt-sommer', 'sommer', de => de.startsWith('Blau'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['boot:fertig', 'boot:blau']))
    expect(g.state.hero.items['mein-schiffle']).toBe(1)
  })

  it('Stammtisch: toda quinta à noite, com quatro assuntos que giram pelas semanas', () => {
    const q1 = newGame(freiburg, freiburgMapa, 'A2', { now: dia(10, 20) }, rpg) // semana 50 (par)
    q1.state.flags.push('seidel:c1', 'stammtisch:dabei')
    dentro(q1, 'weinstube-seidel', 'seidel')
    expect(q1.state.node).toBe('seidel_qui')
    expect(falas(q1)).toContain('Rätsel') // semana 50: 50 % 4 = 2, a adivinha
    const q2 = newGame(freiburg, freiburgMapa, 'A2', { now: dia(17, 20) }, rpg) // semana 51 (ímpar)
    q2.state.flags.push('seidel:c1', 'stammtisch:dabei')
    dentro(q2, 'weinstube-seidel', 'seidel')
    expect(falas(q2)).toContain('Schauinsland') // semana 51: 3, o domingo no morro
    const q3 = newGame(freiburg, freiburgMapa, 'A2', { now: dia(24, 20) }, rpg) // semana 52: 0, futebol
    q3.state.flags.push('seidel:c1', 'stammtisch:dabei')
    dentro(q3, 'weinstube-seidel', 'seidel')
    expect(falas(q3)).toContain('SC Freiburg')
    const sexta = newGame(freiburg, freiburgMapa, 'A2', { now: dia(11, 20) }, rpg)
    sexta.state.flags.push('seidel:c1', 'stammtisch:dabei')
    dentro(sexta, 'weinstube-seidel', 'seidel')
    expect(sexta.state.node).not.toBe('seidel_qui')
  })

  it('bicicleta de café: Sommer conserta, Vogt faz a caixa, e o Nico vende café todo dia', () => {
    let g = newGame(freiburg, freiburgMapa, 'A2', { now: dia(7) }, rpg)
    g.state.flags.push('nico:c1', 'nico:weg', 'nico:c2', 'nico:sommer', 'vogt:c1', 'vogt:conheceu', 'segredo:vogt')
    conversar(g, 'nico', de => de.startsWith('Herr Vogt macht'))
    conversar(g, 'vogt', de => de.startsWith('Ja, eine Kiste'))
    g = outroMomento(g, dia(8))
    conversar(g, 'nico', de => de.startsWith('Toll'))
    expect(g.state.flags).toContain('nico:kaffeerad')
    g = outroMomento(g, dia(9))
    chegar(g, 'nico')
    expect(g.state.node).toBe('nico_dia')
    expect(visibleChoices(g).map(c => c.de)).toEqual(expect.arrayContaining(['Mit Milch, bitte.', 'Ohne Milch, bitte.']))
  })
})

describe('capítulo 7: cartão de carimbos, boas-vindas e presente lembrado', () => {
  const dia = (d: number, h = 9) => new Date(2026, 11, d, h, 0).getTime()

  it('cartão da padaria: começa com 2, cada dia no balcão carimba e o 10º dá um Nusszopf', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: dia(7), relogio: dia(7) }, rpg)
    g.state.flags.push('padaria', 'hug:stammkunde')
    noBalcao(g)
    expect(falas(g)).toContain('Zwei Stempel sind schon drauf')
    exitInterior(g)
    for (let d = 1; d <= 8; d++) g.state.flags.push(`hug:dia@2026-11-${String(d).padStart(2, '0')}`)
    const antes = g.state.hero.items.nusszopf ?? 0
    noBalcao(g)
    expect(g.state.node).toBe('hug_karte')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Vielen Dank'))!)
    expect(g.state.hero.items.nusszopf).toBe(antes + 1)
    expect(g.state.hero.collection).toContain('medalha-stempelkarte')
  })

  it('boas-vindas de quem sumiu dias reais (não do relógio do jogo), sem cobrança', () => {
    const volta = newGame(freiburg, freiburgMapa, 'A2', { now: dia(12), relogio: dia(7), ultimaSessao: dia(7) }, rpg)
    expect(volta.state.ausenciaDias).toBe(5)
    expect(has(volta.state, 'ausente:3')).toBe(true)
    const seguida = newGame(freiburg, freiburgMapa, 'A2', { now: dia(7, 11), relogio: dia(9), ultimaSessao: dia(7) }, rpg)
    expect(has(seguida.state, 'ausente:3')).toBe(false)
  })

  it('presente lembrado: a Mia disse que ama maçã; levar uma, outro dia, sai do inventário e ela lembra', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: dia(8, 15) }, rpg) // à tarde, sem feira (o pai não chama)
    g.state.flags.push('mia:c1', 'hoffmann:c1')
    chegar(g, 'mia')
    expect(g.state.node).toBeNull() // sem maçã, nada
    g.state.hero.items.apfel = 1
    conversar(g, 'mia', de => de.startsWith('Ich habe einen Apfel'))
    expect(g.state.hero.items.apfel).toBe(0)
    expect(g.state.flags).toContain('mia:apfel')
  })
})

describe('capítulo 8: a feira de cada dia', () => {
  const quando = (d: number, h: number) => new Date(2026, 11, d, h, 0).getTime()

  it('na terça de manhã a Yilmaz oferece pera; à tarde, sem feira, não há ritual', () => {
    const terca = newGame(freiburg, freiburgMapa, 'A2', { now: quando(8, 9), relogio: quando(8, 9) }, rpg)
    terca.state.flags.push('yilmaz:c1')
    chegar(terca, 'yilmaz')
    expect(terca.state.node).toBe('yilmaz_dia')
    expect(visibleChoices(terca).map(c => c.de)).toContain('Ich nehme zwei Birnen.')
    expect(visibleChoices(terca).map(c => c.de)).not.toContain('Ich nehme zwei Äpfel.')
    const tarde = newGame(freiburg, freiburgMapa, 'A2', { now: quando(8, 16), relogio: quando(8, 16) }, rpg)
    tarde.state.flags.push('yilmaz:c1')
    chegar(tarde, 'yilmaz')
    expect(tarde.state.node).toBeNull()
  })

  it('o Bergkäse do Meier vira o presente do Opa Vogt', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: quando(9, 9), relogio: quando(9, 9) }, rpg)
    g.state.flags.push('meier:c1', 'segredo:vogt', 'vogt:c1')
    conversar(g, 'meier', de => de.startsWith('Ein Stück Bergkäse'))
    expect(g.state.hero.items.bergkaese).toBe(1)
    const amanha = newGame(freiburg, freiburgMapa, 'A2', { now: quando(10, 9), relogio: quando(10, 9) }, rpg)
    amanha.state.flags = [...g.state.flags]
    amanha.state.hero = g.state.hero
    conversar(amanha, 'vogt', de => de.startsWith('Ich habe Bergkäse'))
    expect(amanha.state.flags).toContain('vogt:kaese')
    expect(amanha.state.hero.items.bergkaese).toBe(0)
  })
})

describe('capítulo 9: tarde, noite e domingo', () => {
  const quando = (d: number, h: number) => new Date(2026, 11, d, h, 0).getTime()
  it('à noite a Martina conta a novidade do dia; na quinta é Stammtisch; domingo o Lenz pergunta de 1120', () => {
    const ter = newGame(freiburg, freiburgMapa, 'A2', { now: quando(8, 21), relogio: quando(8, 21) }, rpg)
    ter.state.flags.push('seidel:c1')
    dentro(ter, 'weinstube-seidel', 'seidel')
    expect(ter.state.node).toBe('seidel_abend')
    expect(falas(ter)).toContain('Nico hat heute viel Kaffee verkauft!')
    const dom = newGame(freiburg, freiburgMapa, 'A2', { now: quando(13, 10), relogio: quando(13, 10) }, rpg)
    dom.state.flags.push('lenz:c1')
    conversarDentro(dom, 'stadtarchiv', 'lenz', de => de.startsWith('Seit 1120'))
    expect(dom.state.flags).toContain('lenz:1120')
  })

  it('à tarde a Sommer paga um conserto: primeiro abrir, depois olhar', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: quando(9, 15), relogio: quando(9, 15) }, rpg)
    g.state.flags.push('sommer:c1', 'sommer:lektion', 'sommer:c2', 'boot:gemessen', 'sommer:c3', 'boot:gesaegt', 'sommer:c4', 'boot:fertig')
    const antes = g.state.hero.money
    conversarDentro(g, 'werkstatt-sommer', 'sommer', de => de.startsWith('Erst öffnen'))
    expect(g.state.hero.money - antes).toBe(300)
  })
})

describe('o Japão entra na trama: Haruto, carpinteiro de Kyoto', () => {
  const quando = (d: number, h: number) => new Date(2026, 11, d, h, 0).getTime()
  const dia = (d: number, flags: string[]) => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: quando(d, 10), relogio: quando(d, 10) }, rpg)
    g.state.flags.push(...flags)
    return g
  }
  it('três conversas em dias diferentes: Vogt, a oficina da Sommer e o cartão com o convite para Kyoto', async () => {
    const g = dia(8, ['vogt:conheceu'])
    conversar(g, 'haruto', de => de.startsWith('Herr Vogt sitzt'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['haruto:c1', 'haruto:vogt']))
    chegar(g, 'haruto') // mesmo dia: o capítulo 2 espera o dia seguinte
    expect(g.state.node).not.toBe('haruto_c2')

    const g2 = dia(9, ['haruto:c1', 'haruto:vogt'])
    conversar(g2, 'haruto', de => de.startsWith('Frau Sommer'))
    expect(g2.state.flags).toContain('haruto:sommer')

    const g3 = dia(10, ['haruto:c1', 'haruto:vogt', 'haruto:c2', 'haruto:sommer', 'sommer:c1'])
    conversar(g3, 'haruto', de => de.startsWith('Arigatō'))
    expect(g3.state.flags).toEqual(expect.arrayContaining(['haruto:abschied', 'pista:kyoto']))
    expect(g3.state.hero.items['karte-haruto']).toBe(1)

    const { lerCaderno } = await import('./caderno.ts')
    const kyoto = lerCaderno(freiburg.fios!, c => has(g3.state, c)).find(f => f.id === 'kyoto')
    expect(kyoto?.fechado).toBe(true)
  })

  it('sem a oficina da Sommer conhecida, o Haruto não chega ao capítulo 3; quem erra Kyoto/China não ganha o cartão', () => {
    const g = dia(10, ['haruto:c1', 'haruto:vogt', 'haruto:c2', 'haruto:sommer'])
    chegar(g, 'haruto')
    expect(g.state.node).not.toBe('haruto_c3')
    const g2 = dia(10, ['haruto:c1', 'haruto:vogt', 'haruto:c2', 'haruto:sommer', 'sommer:c1'])
    chegar(g2, 'haruto')
    expect(g2.state.node).toBe('haruto_c3')
    choose(g2, visibleChoices(g2).find(c => c.de.includes('China'))!)
    expect(g2.state.flags).not.toContain('pista:kyoto')
  })
})
