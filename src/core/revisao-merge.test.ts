import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { runBot, type BotOptions } from './bot.ts'
import { LEVELS } from './types.ts'
import { choose, newGame, nudge, setNpcFocus, step, visibleChoices } from './game.ts'
import { cityOrderProps } from './encomendas.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

describe('revisão independente do merge', () => {
  // Todas as combinações dos cinco booleanos e erros 0/1, não só opções isoladas.
  const variants: BotOptions[] = Array.from({ length: 64 }, (_, mask) => ({
    ignorar: !!(mask & 1), padariaPrimeiro: !!(mask & 2), textoLivre: !!(mask & 4),
    erros: mask & 8 ? 1 : 0, bracoErrado: !!(mask & 16), perguntar: !!(mask & 32),
  }))
  for (const { content, map } of Object.values(world.cities)) {
    // Robô de ponta a ponta: só as cidades do enredo com fim fechado (barquinho em Freiburg, croissant em Strasbourg);
    // Kyoto e Xi'an (main) têm o próprio robô em seus testes. As rotas abaixo seguem cobrindo as 4 cidades.
    if (content.id === 'freiburg' || content.id === 'strasbourg') for (const level of LEVELS) {
      for (const opt of variants) {
        it(`robô ${content.id}/${level}/${JSON.stringify(opt)}`, () => {
          const s = runBot(newGame(content, map, level, { now: 1000 }, rpg), step, opt)
          expect(s.phase).toBe('fim')
          expect(s.t).toBeLessThan(600)
          const temCorrenteza = Boolean(content.atividades?.some(a => a.tipo === 'correnteza'))
          if (!opt.erros) expect(s.stats.mistakes).toBe(temCorrenteza && opt.bracoErrado ? 1 : 0)
          expect(s.flags).toContain(temCorrenteza ? 'devolvido' : 'roux')
          if (temCorrenteza) {
            expect(s.flags).toContain('padaria')
            expect(s.flags.some(f => f === 'venceu' || f === 'perdeu')).toBe(true)
            if (opt.bracoErrado) expect(s.stats.wrongBranch).toBe(true)
          }
        })
      }
    }
    it(`rotas reais e móveis: ${content.id}`, () => {
      const ancorasAtividade = (content.atividades ?? []).flatMap(a =>
        [a.anchorInicio, a.anchorEspera, ...(a.ancoraParceira ? [a.ancoraParceira] : [])]
          .flatMap(k => map.anchors[k] ? [{ id: k, at: map.anchors[k]! }] : []),
      )
      const targets = [...content.npcs.map(n => ({ id: n.id, at: n.at })),
        ...cityOrderProps(ORDERS, content, map).map(p => ({ id: p.key, at: p.renderAt })),
        ...(content.spots ?? []).map(sp => ({ id: sp.id, at: sp.at })),
        ...ancorasAtividade]
      for (const { id, at } of targets) {
        expect(isBlocked(map, at), id).toBe(false)
        const route = walkingRoute(map, map.anchors.start, at)
        expect(route.at(-1), id).toEqual(at)
        let from = map.anchors.start
        for (const to of route) {
          const count = Math.max(1, Math.ceil(dist(from, to) / 0.05))
          for (let i = 1; i <= count; i++) {
            expect(isBlocked(map, { x: from.x + (to.x - from.x) * i / count, z: from.z + (to.z - from.z) * i / count }), id).toBe(false)
          }
          from = to
        }
      }
    })
  }
  it('teclado cancela destino, rota e foco manual', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', { freeExplore: true }, rpg)
    setNpcFocus(g, 'opa', true)
    expect(g.state.target).not.toBeNull()
    nudge(g, { x: 1, z: 0 }, 1 / 30)
    expect(g.state.target).toBeNull()
    expect(g.state.route).toEqual([])
    expect(g.state.activeNpcFocus).toBeNull()
  })
  it('Théo: recarregar no meio da escolha e mudar de ideia não toca os dois estilos', () => {
    const { content, map } = world.cities.strasbourg
    const mem = loadSavedMemory(null, 1000)
    const first = newGame(content, map, 'A1', { freeExplore: true }, rpg)
    setNpcFocus(first, 'theo', false)
    first.state.player = { ...content.npcs.find(n => n.id === 'theo')!.at }
    step(first, 0.1)
    choose(first, visibleChoices(first).find(c => c.set?.includes('theo:estilo-valsa'))!)
    captureMemory(mem, first)
    const g = newGame(content, map, 'A1', { ...loadSavedMemory(serializeSavedMemory(mem), 1000), freeExplore: true }, rpg)
    setNpcFocus(g, 'theo', false)
    g.state.player = { ...first.state.player }
    step(g, 0.1)
    choose(g, visibleChoices(g).find(c => c.set?.includes('theo:estilo-alegre'))!)
    expect(g.state.flags).toContain('theo:estilo-alegre')
    expect(g.state.flags).not.toContain('theo:estilo-valsa')
  })
})

it('save #47 somente com orders restaura guardas e pistas antes de abrir qualquer cidade, sem crédito novo', () => {
  const mem = loadSavedMemory(JSON.stringify({
    v: 3, hero: { xp: 70, items: { 'carta-weber': 1, 'livro-alsacia': 1, 'stempelkarte-hug': 1 } },
    orders: {
      'weber-alsacia': { variantId: 'pedido-ponte', stage: 'concluida' },
      'hug-padaria': { variantId: 'pedido-levar', stage: 'concluida' },
    },
  }), 1000)
  expect(mem.progresso.freiburg.flags).toEqual(expect.arrayContaining(['weber:feito', 'weber:entregue', 'hug-encomenda:concluida']))
  expect(mem.progresso.strasbourg.flags).toContain('henri')
  for (const { content, map } of Object.values(world.cities)) {
    const g = newGame(content, map, 'B1', { ...mem, freeExplore: true }, rpg)
    expect(g.state.flags).toContain('pista:strasbourg-livro')
    expect(g.state.flags).toContain('pista:freiburg-recado-henri')
    expect(g.state.evidence).toEqual([])
    expect(g.state.hero.xp).toBe(70)
  }
  expect(loadSavedMemory(serializeSavedMemory(mem), 1000)).toEqual(mem)
})

it('save #48 repartido entre formatos mantém dedicatória concluída e chave canônica sem inventar evidência', () => {
  const mem = loadSavedMemory(JSON.stringify({
    v: 3,
    progresso: { strasbourg: { flags: ['theo', 'theo:bis-concluido'] } },
    world: { ' Strasbourg ': { flags: ['theo:estilo-alegre', 'theo:bis-tocou-alegre', 'theo:dedicatoria:melodia'] } },
  }), 1000)
  const flags = ['theo', 'theo:bis-concluido', 'theo:estilo-alegre', 'theo:bis-tocou-alegre', 'theo:dedicatoria:melodia']
  expect(mem.progresso.strasbourg.flags).toEqual(expect.arrayContaining(flags))
  expect(mem.world?.strasbourg.flags).toEqual(expect.arrayContaining(flags))
  expect(mem.progresso.strasbourg.evidence).toEqual([])
  expect(loadSavedMemory(serializeSavedMemory(mem), 1000)).toEqual(mem)
})
