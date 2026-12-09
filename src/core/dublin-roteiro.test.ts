// Issue #820: 8º fio do caderno em Dublin (`dublin-roteiro` — Um roteiro a pé por Dublin).
// Aceites: paridade A1/A2/B1, pureza e ausência de marcadores incompletos, `producoes` preservadas por `semCopia`,
// produção própria via `sayFree` (antes e depois de errar) com rejeição de distratores, execução ponta a ponta nos
// dois sentidos não lineares (Aisling → Rónán e Rónán → Aisling), ecos condicionais, evolução de `lerCaderno` e
// `proximoObjetivo`, persistência em `captureMemory`/`loadSavedMemory`/`resetCityVisit` (meio e fim, sem duplicar XP),
// coexistência com os 7 fios existentes e fichas derivadas, `conferirNorte`, régua léxica e `medir`/`faltas` (8/8).
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS_DUBLIN } from '../content/conversa/dublin.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { itensDublin } from '../content/dublin-itens.ts'
import { dublinMapa } from '../content/dublin-mapa.ts'
import { CAPS_ROTEIRO, FIO_ROTEIRO, ROTEIRO, ROTEIRO_DUBLIN } from '../content/dublin-roteiro.ts'
import { curriculoEnDublin, dublin } from '../content/dublin.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { fichaDerivada, fichasDaCidade } from './conversa/ficha-derivada.ts'
import { conferirNorte, contemFragmento, fragmentosDoItem } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, npcPos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { duplicadas, estreiasCurtas, lerFreq, regua, type Base } from './lexico.ts'
import { faltas, medir } from './metas.ts'
import { revSemPalavra } from './rev.ts'
import { resolveNpcNode } from './storylets.ts'
import { LEVELS, type DialogNode, type Level } from './types.ts'
import { validateContentPurity } from './validar-conteudo.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'

const RPG = { ...rpg, items: [...rpg.items, ...itensDublin] }
const NPC = (id: string) => dublin.npcs.find(n => n.id === id)!
const NOS_ROTEIRO: [no: string, npc: string, abre: string[]][] = [
  ['siobhan_roteiro', 'siobhan', ['siobhan:ponte']],
  ['aisling_roteiro', 'aisling', ['siobhan:ponte', ROTEIRO.siobhan]],
  ['ronan_roteiro', 'ronan', ['siobhan:ponte', ROTEIRO.siobhan]],
  ['colin_roteiro', 'colin', ['siobhan:ponte', ROTEIRO.siobhan, ROTEIRO.aisling, ROTEIRO.ronan]],
]

const jogo = (level: Level, flags: string[] = [], mem?: SavedState): Game => {
  const g = newGame(dublin, dublinMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'dublin' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.dublin, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, RPG)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}

function falar(g: Game, npc: string) {
  // Se outro morador em ronda (ex.: Fiona no parque) estiver sobreposto ao alvo, avança em ponto neutro até liberar.
  for (let i = 0; i < 120; i++) {
    const p = npcPos(g, npc)
    const sobreposto = dublin.npcs.some(n => n.id !== npc && Math.hypot(npcPos(g, n.id).x - p.x, npcPos(g, n.id).z - p.z) < 2.2)
    if (!sobreposto) break
    g.state.player = { x: -35, z: -10.5 }
    step(g, 0.2)
  }
  g.state.player = { ...npcPos(g, npc) }
  step(g, 0.05)
  expect(g.state.phase, `abrir ${npc}`).toBe('dialogo')
  expect(g.state.talking).toBe(npc)
}

function sair(g: Game) {
  // ponto neutro fora das rondas (Colin pedala em z = -10.5 entre x = -24 e 38)
  g.state.player = { x: -35, z: -10.5 }
  for (let i = 0; i < 40; i++) step(g, 0.1)
}

const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
const fio = (g: Game) => lerCaderno(dublin.fios!, c => has(g.state, c)).find(f => f.id === 'dublin-roteiro')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const errada = (g: Game) => {
  const n = g.state.node
  const c = visibleChoices(g)[0]
  expect(c?.ok, `1ª opção de ${n}`).toBe(false)
  choose(g, c)
  passos(g)
  expect(g.state.node).toBe(n)
}
const info = (g: Game) => {
  const n = g.state.node
  const c = visibleChoices(g).find(x => x.ok && x.info)
  expect(c, `curiosidade em ${n}`).toBeDefined()
  choose(g, c!)
  passos(g)
  expect(g.state.node).toBe(n)
}
const certa = (g: Game) => {
  const c = visibleChoices(g).find(x => x.ok && !x.info)
  expect(c, `escolha certa em ${g.state.node}`).toBeDefined()
  choose(g, c!)
}

const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])

describe('dublin-roteiro: estrutura, pureza, semCopia e norte do currículo', () => {
  it('não contém marcadores incompletos e passa na pureza de conteúdo', () => {
    const src = readFileSync(new URL('../content/dublin-roteiro.ts', import.meta.url), 'utf8')
    expect(src).not.toMatch(/\b(PREENCHER|TODO|FIXME|TBD)\b/)
    expect(validateContentPurity('dublin-roteiro.ts', src)).toEqual([])
  })

  it('tem paridade A1/A2/B1, primeiro botão ok:false, curiosidade, fechar, rewardOnce e producoes preservadas por semCopia', () => {
    const ids = Object.keys(ROTEIRO_DUBLIN.A1).sort()
    expect(ids).toEqual(['aisling_roteiro', 'colin_roteiro', 'ronan_roteiro', 'siobhan_roteiro'])
    expect(FIO_ROTEIRO.id).toBe('dublin-roteiro')
    expect(CAPS_ROTEIRO.siobhan[0]).not.toHaveProperty('antes', true)
    expect(CAPS_ROTEIRO.aisling[0].antes).toBe(true)
    expect(CAPS_ROTEIRO.ronan[0].antes).toBe(true)
    expect(CAPS_ROTEIRO.colin[0].antes).toBe(true)

    for (const lv of LEVELS) {
      expect(Object.keys(ROTEIRO_DUBLIN[lv]).sort()).toEqual(ids)
      for (const id of ids) {
        const bruto = ROTEIRO_DUBLIN[lv][id]
        const registrado = dublin.dialog[lv][id]
        expect(registrado, `${lv}/${id} registrado em dublin.dialog`).toBeDefined()
        expect(registrado.curriculo?.length, `${lv}/${id} curriculo`).toBeGreaterThan(0)
        expect(registrado.choices[0].ok, `${lv}/${id} primeiro botão ok:false`).toBe(false)
        expect(registrado.choices[0].reply?.length, `${lv}/${id} reply da errada`).toBeGreaterThan(0)
        expect(registrado.choices.some(c => c.ok && c.info), `${lv}/${id} info`).toBe(true)

        const okBruta = bruto.choices.find(c => c.ok && !c.info)!
        const okReg = registrado.choices.find(c => c.ok && !c.info)!
        expect(okReg.effect, `${lv}/${id} effect`).toBe('fechar')
        expect(okReg.set?.length, `${lv}/${id} set`).toBeGreaterThan(0)
        expect(okReg.rewardOnce, `${lv}/${id} rewardOnce`).toMatch(/^roteiro:.*:xp$/)
        expect(okReg.consequences, `${lv}/${id} consequences`).toBeDefined()

        // Nenhuma produção foi descartada nem esvaziada por semCopia
        expect(okReg.producoes?.length, `${lv}/${id} producoes pós-semCopia`).toBeGreaterThan(0)
        expect(okReg.producoes, `${lv}/${id} todas producoes sobrevivem a semCopia`).toEqual(okBruta.producoes)
      }
    }
  })

  it('passa em conferirNorte e coloca os itens novos de currículo na boca do jogador (ouve e diz)', () => {
    expect(conferirNorte(dublin, curriculoEn, [curriculoEnDublin])).toEqual([])

    const alvoPorCena: Record<string, string[]> = {
      siobhan_roteiro: ['en.can.pedir-recomendacao', 'en.gram.relative-clauses', 'en.can.rotina'],
      aisling_roteiro: ['en.can.musica-evento', 'en.gram.conditionals-b1', 'en.lex.fiddle', 'en.can.convite-estudo'],
      ronan_roteiro: ['en.can.orientar-parque', 'en.can.mediar-mal-entendido'],
      colin_roteiro: ['en.can.transporte', 'en.can.planejar-viagem', 'en.lex.timetable'],
    }
    const porId = new Map(curriculoEn.itens.map(i => [i.id, i]))

    for (const [no, itens] of Object.entries(alvoPorCena)) {
      const falasJogador = LEVELS.flatMap(lv => doJogador(dublin.dialog[lv][no])).join('\n')
      for (const id of itens) {
        const item = porId.get(id)
        expect(item, `item ${id} existe em curriculoEn`).toBeDefined()
        const frags = fragmentosDoItem(item!)
        expect(frags.some(f => contemFragmento(falasJogador, f)), `${no} jogador diz ${id}`).toBe(true)
      }
    }
  })

  it('passa na régua léxica de Dublin sem achados bloqueantes, duplicadas, rev órfão nem estreias curtas', () => {
    const base = lerRegua() as Base
    const freqArq = new URL('../../scripts/dados/freq-en.txt', import.meta.url)
    const freq = existsSync(freqArq) ? lerFreq(readFileSync(freqArq, 'utf8')) : undefined
    const b: Base = { ...base, palavrasAntigas: { ...(base.palavrasAntigas ?? {}), dublin: [] } }
    expect(regua([dublin], freq ? { en: freq } : {}, b, false)).toEqual([])
    expect(duplicadas(dublin)).toEqual([])
    expect(revSemPalavra(dublin)).toEqual([])
    expect(estreiasCurtas([dublin], b)).toEqual([])
  })
})

describe.each(LEVELS)('dublin-roteiro jogado (%s)', level => {
  const DISTRATORES: Record<string, string[]> = {
    siobhan_roteiro: ['Only the bridge?', 'No thanks, I hate walking around.'],
    aisling_roteiro: ['If it rains, go home?', 'I never listen to music at all.'],
    ronan_roteiro: ['Meet inside the pond?', 'The lake is closed forever.'],
    colin_roteiro: ['Go by plane from the bridge?', 'I want to swim to Belfast today.'],
  }

  function rodarPercurso(ordem: ['aisling', 'ronan'] | ['ronan', 'aisling']) {
    const g = jogo(level, ['siobhan:ponte'])
    expect(fio(g)?.atual?.objetivo).toMatch(/Siobhán/)
    expect(resolveNpcNode(g.state, dublin, 'siobhan')).toBe('siobhan_roteiro')

    // 1) Siobhán
    falar(g, 'siobhan')
    expect(g.state.node).toBe('siobhan_roteiro')
    errada(g)
    info(g)
    certa(g)
    expect(g.state.node).toBeNull()
    expect(g.state.flags).toContain(ROTEIRO.siobhan)
    expect(fio(g)?.atual?.objetivo).toMatch(/Aisling.*Rónán/)
    expect(proximoObjetivo([FIO_ROTEIRO], c => has(g.state, c))).toMatch(/Aisling.*Rónán/)
    sair(g)

    // 2) Primeiro morador do meio não linear
    const [primeiro, segundo] = ordem
    expect(resolveNpcNode(g.state, dublin, primeiro)).toBe(`${primeiro}_roteiro`)
    expect(resolveNpcNode(g.state, dublin, segundo)).toBe(`${segundo}_roteiro`)
    expect(resolveNpcNode(g.state, dublin, 'colin')).toBe('colin_quays')

    falar(g, primeiro)
    expect(g.state.node).toBe(`${primeiro}_roteiro`)
    errada(g)
    info(g)
    certa(g)
    expect(g.state.flags).toContain(`roteiro:${primeiro}`)
    // Só um dos dois feitos → etapa 2 ainda aberta e Colin ainda não abre colin_roteiro
    expect(fio(g)?.atual?.objetivo).toMatch(/Aisling.*Rónán/)
    expect(resolveNpcNode(g.state, dublin, 'colin')).toBe('colin_quays')
    sair(g)

    // 3) Segundo morador do meio não linear
    falar(g, segundo)
    expect(g.state.node).toBe(`${segundo}_roteiro`)
    errada(g)
    info(g)
    certa(g)
    expect(g.state.flags).toContain(`roteiro:${segundo}`)
    expect(fio(g)?.atual?.objetivo).toMatch(/Colin/)
    expect(proximoObjetivo([FIO_ROTEIRO], c => has(g.state, c))).toMatch(/Colin/)
    expect(resolveNpcNode(g.state, dublin, 'colin')).toBe('colin_roteiro')
    sair(g)

    // 4) Colin fecha o roteiro lembrando Aisling e Rónán
    falar(g, 'colin')
    expect(g.state.node).toBe('colin_roteiro')
    expect(falas(g)).toMatch(/Aisling/)
    expect(falas(g)).toMatch(/Rónán/)
    errada(g)
    info(g)
    certa(g)
    expect(g.state.flags).toContain(ROTEIRO.colin)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
    expect(proximoObjetivo([FIO_ROTEIRO], c => has(g.state, c))).toBeNull()
    expect(resolveNpcNode(g.state, dublin, 'colin')).toBe('colin_quays')
    sair(g)
  }

  it('percurso completo no sentido Aisling → Rónán com caderno e proximoObjetivo', () => {
    rodarPercurso(['aisling', 'ronan'])
  })

  it('percurso completo no sentido inverso Rónán → Aisling com caderno e proximoObjetivo', () => {
    rodarPercurso(['ronan', 'aisling'])
  })

  it('sayFree aceita variações naturais com producaoPropria (direto e após erro) e rejeita distratores', () => {
    for (const [id, npc, abre] of NOS_ROTEIRO) {
      const okChoice = dublin.dialog[level][id].choices.find(x => x.ok && !x.info)!
      for (const errarAntes of [false, true]) {
        let proprias = 0
        for (const p of okChoice.producoes ?? []) {
          const g = jogo(level, abre)
          falar(g, npc)
          expect(g.state.node, `${level}/${id}`).toBe(id)
          if (errarAntes) errada(g)
          expect(sayFree(g, p), `${level}/${id} "${p}"`).toBe(okChoice)
          if (g.state.evidence.at(-1)?.producaoPropria) proprias++
        }
        expect(proprias, `${level}/${id} errarAntes=${errarAntes}`).toBeGreaterThan(0)
      }

      for (const dist of DISTRATORES[id]) {
        const g = jogo(level, abre)
        falar(g, npc)
        expect(sayFree(g, dist) === okChoice, `${level}/${id} distrator "${dist}"`).toBe(false)
        expect(g.state.flags.some(f => okChoice.set?.includes(f)), `${level}/${id} flag com distrator`).toBe(false)
      }
    }
  })

  it('mostra ecos condicionais opcionais quando outros fios já foram vividos', () => {
    const gA = jogo(level, ['siobhan:ponte', ROTEIRO.siobhan, 'sessao:tocou'])
    falar(gA, 'aisling')
    expect(falas(gA)).toMatch(/Lantern/)

    const gR = jogo(level, ['siobhan:ponte', ROTEIRO.siobhan, 'green:coleira-achada'])
    falar(gR, 'ronan')
    expect(falas(gR)).toMatch(/Biscuit/)

    const gC = jogo(level, ['siobhan:ponte', ROTEIRO.siobhan, ROTEIRO.aisling, ROTEIRO.ronan, 'merrion:viagem-gratis', 'trinity:passe'])
    falar(gC, 'colin')
    expect(falas(gC)).toMatch(/free|on me/i)
    expect(falas(gC)).toMatch(/Trinity/)
  })

  it('persiste no meio e no fim com captureMemory + loadSavedMemory + resetCityVisit sem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, ['siobhan:ponte'], mem)
    falar(g1, 'siobhan'); certa(g1); sair(g1)
    falar(g1, 'aisling'); certa(g1); sair(g1)
    const xpMeio = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'dublin')

    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['siobhan:ponte', ROTEIRO.siobhan, ROTEIRO.aisling]))
    expect(g2.state.hero.xp).toBe(xpMeio)
    expect(capituloAtual(g2.state, NPC('siobhan'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('aisling'))?.node).toBe('aisling_grafton')
    expect(capituloAtual(g2.state, NPC('ronan'))?.node).toBe('ronan_roteiro')
    expect(capituloAtual(g2.state, NPC('colin'))?.node).toBe('colin_quays')

    falar(g2, 'ronan'); certa(g2); sair(g2)
    falar(g2, 'colin'); certa(g2); sair(g2)
    const xpFim = g2.state.hero.xp
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'dublin')

    const g3 = jogo(level, [], mem)
    expect(g3.state.flags).toEqual(expect.arrayContaining([ROTEIRO.siobhan, ROTEIRO.aisling, ROTEIRO.ronan, ROTEIRO.colin]))
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(fio(g3)?.fechado).toBe(true)
    expect(capituloAtual(g3.state, NPC('colin'))?.node).toBe('colin_quays')

    // rewardOnce: mesmo removendo a flag de conclusão, repetir não duplica XP
    g3.state.flags = g3.state.flags.filter(f => f !== ROTEIRO.colin)
    falar(g3, 'colin'); expect(g3.state.node).toBe('colin_roteiro'); certa(g3)
    expect(g3.state.hero.xp).toBe(xpFim)
  })
})

describe('Dublin: coexistência com os 7 fios, fichas derivadas, memória e metas 8/8', () => {
  it('mantém os 7 fios existentes intocados e não atropela aberturas iniciais nem a mala', () => {
    expect(dublin.fios!.map(f => f.id)).toEqual([
      'dublin-mala', 'dublin-jantar', 'dublin-sessao', 'dublin-medalhao',
      'dublin-green', 'dublin-trinity', 'dublin-merrion', 'dublin-roteiro',
    ])

    // Sem flags: todos abrem suas cenas iniciais originais
    const g0 = jogo('A1', [])
    expect(resolveNpcNode(g0.state, dublin, 'siobhan')).toBe('siobhan_ponte')
    expect(resolveNpcNode(g0.state, dublin, 'aisling')).toBe('aisling_grafton')
    expect(resolveNpcNode(g0.state, dublin, 'ronan')).toBe('ronan_green')
    expect(resolveNpcNode(g0.state, dublin, 'colin')).toBe('colin_quays')

    // Rota A da mala ativa (mesmo depois de siobhan:ponte): siobhan_mala (antes: true) tem prioridade
    const gMala = jogo('A1', ['siobhan:ponte', 'mala:investigar'])
    expect(resolveNpcNode(gMala.state, dublin, 'siobhan')).toBe('siobhan_mala')
  })

  it('mantém as 6 fichas autorais intactas e fichas derivadas saudáveis para Siobhán, Aisling, Rónán e Colin', () => {
    expect(Object.keys(FICHAS_DUBLIN).sort()).toEqual(['aoife', 'ciaran', 'maeve', 'niamh', 'orla', 'seamus'])
    const todas = fichasDaCidade(dublin, FICHAS_DUBLIN)
    for (const id of ['siobhan', 'aisling', 'ronan', 'colin']) {
      const f = fichaDerivada(dublin, NPC(id))
      expect(f, `fichaDerivada(${id})`).not.toBeNull()
      expect(f!.derivada).toBe(true)
      expect(f!.lang).toBe('en')
      expect(f!.local.saudacao.length).toBeGreaterThan(0)
      expect(todas[id]).toBeDefined()
    }
  })

  it('declara roteiro: em memoria e em preservarEmNovaVisita.flags', () => {
    expect(dublin.memoria).toContain('roteiro:')
    expect(dublin.pacote?.preservarEmNovaVisita?.flags).toContain('roteiro:')
  })

  it('medir reporta missoes = 8 sem regredir nenhum eixo e faltas não reemite dublin-missoes-8', () => {
    const m = medir(dublinMapa, dublin, Object.keys(FICHAS_DUBLIN).length)
    expect(m.missoes).toBe(8)
    expect(m.npcs).toBe(14)
    expect(m.conversa).toBe(6)
    expect(m.ruas).toBe(5)
    expect(m.area).toBe(15000)
    expect(m.ambiente).toBe(3)
    expect(m.interiores).toBe(3)
    const fila = faltas('dublin', dublin.name, m)
    expect(fila.some(x => x.id === 'dublin-missoes-8' || x.eixo === 'missoes')).toBe(false)
  })
})
