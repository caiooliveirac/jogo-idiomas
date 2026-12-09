// Prova da instância só-de-dados usando o motor e o gate reais (sem navegador nem modelo).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import listaJson from '../content/lista-alvo/fr-a1.json'
import { curriculoDe } from '../content/curriculo/index.ts'
import { FICHAS_STRASBOURG, UNIDADES_FR, PERCURSO_FR } from '../content/conversa/strasbourg.ts'
import { TAREFAS_STRASBOURG } from '../content/strasbourg-tarefas.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { newGame } from './game.ts'
import { scoreEvidence } from './pedagogia.ts'
import { cleanTerm, dueWords } from './vocab.ts'
import type { ListaAlvo } from './lista-alvo.ts'
import { validateContentPurity } from './validar-conteudo.ts'
import { tarefasDaCidade, validarInstanciaTarefa } from './conversa/tarefa-estado.ts'
import { rodarPipelineLocal } from './conversa/tarefa-pipeline-test-utils.ts'

const { content: city, map } = world.cities.strasbourg
const curriculo = curriculoDe('fr')!
const raw = TAREFAS_STRASBOURG[0]
const inst = tarefasDaCidade(city)[0]
const ctx = { city, fichas: FICHAS_STRASBOURG, curriculo, listaAlvo: listaJson as ListaAlvo, rpg }
const agora = Date.UTC(2026, 11, 9, 10)

describe('strasbourg · padaria A1 no pipeline real', () => {
  it('vincula a unidade fr-a1-03 sem lógica de cidade e passa pelo gate real', () => {
    expect(city.tarefas?.map(t => t.id)).toEqual([raw.id])
    expect(UNIDADES_FR.find(u => u.id === 'fr-a1-03')?.tarefaId).toBe(raw.id)
    expect(validarInstanciaTarefa(raw, ctx)).toEqual([])
    expect(validateContentPurity('strasbourg-tarefas.ts', readFileSync(new URL('../content/strasbourg-tarefas.ts', import.meta.url), 'utf8'))).toEqual([])
  })

  it('o gate real rejeita instância incompleta (sem apontar, sem reencontro e fora da lista-alvo)', () => {
    const invalida = {
      ...raw, rotas: { ...raw.rotas, minima: { ...raw.rotas.minima, apontar: false } },
      reencontro: raw.reencontro.slice(0, 1),
      alternativasValidas: [{ orig: 'xyzzy', rom: '', pt: 'Uma palavra fictícia.' }],
    }
    const erros = validarInstanciaTarefa(invalida, ctx)
    expect(erros.some(e => e.includes('apontar: true'))).toBe(true)
    expect(erros.some(e => e.includes('pelo menos 2 moradores'))).toBe(true)
    expect(erros.some(e => e.includes('fora da lista-alvo'))).toBe(true)
  })

  it.each([
    ['completa', true, 'sozinho', 110, 1],
    ['curta', true, 'comAjuda', 110, 0],
    ['minima', true, 'comAjuda', 110, 0],
    ['minima', false, 'semNotar', 60, 0],
  ] as const)('rota %s · notar=%s → %s, prêmio, evidência, caderno e 3 reencontros', async (rota, notar, qualidade, dinheiro, biscoito) => {
    const g = newGame(city, map, 'A1', { now: agora }, rpg)
    const saldo = g.state.hero.money
    const { abertura, pedido, avPedido, troco, avTroco, conclusao, premio, reencontros } = await rodarPipelineLocal(
      g, inst, rota, { fichas: FICHAS_STRASBOURG, percurso: PERCURSO_FR, itens: curriculo.itens, agora }, notar,
    )
    expect([abertura, pedido, troco].every(r => r.metricas.origem === 'local')).toBe(true)
    expect(pedido.tarefa?.evento).toBe('pedido_aceito')
    expect(pedido.tarefa?.rotaDetectada).toBe(rota)
    expect(avPedido.status).toBe('troco')
    expect(pedido.resposta.fala[0].orig).toBe(raw.fazer.fala.orig)
    expect(troco.tarefa?.evento).toBe(notar ? 'troco_corrigido' : 'sem_notar')
    expect(avTroco.status).toBe('concluida')
    expect(conclusao?.qualidade).toBe(qualidade)
    expect(premio?.aplicada).toBe(true)
    expect(premio?.autonoma).toBe(qualidade === 'sozinho')
    expect(g.state.hero.money).toBe(saldo + dinheiro)
    expect(g.state.hero.items['bredele-roux'] ?? 0).toBe(biscoito)
    if (!notar) {
      expect(conclusao?.premio.comenta).toBe('bastien')
      expect(troco.resposta.fala[0].orig).not.toBe(raw.premios.semNotar.fala.orig)
    }
    expect(troco.resposta.fala.every(f => !/\berrad[oa]\b/i.test(f.orig + ' ' + f.pt))).toBe(true)
    const ev = g.state.evidence.find(e => e.challengeId === `tarefa:${inst.id}`)!
    expect(scoreEvidence(ev).demonstrado).toBe(qualidade === 'sozinho' ? 1 : 0)
    expect(scoreEvidence(ev).nivel).toBe(qualidade === 'sozinho' ? 'recuperacao-plena' : 'reconhecimento-assistido')
    const fechamento = g.state.tarefas!.porId[inst.id].fechamento!
    expect(fechamento.voceDisse).toContain(raw.rotas[rota].fala.orig)
    expect(fechamento.gravadoNoCaderno).toBe(true)
    const termos = Object.values(g.state.vocab.entries).map(e => e.termo)
    for (const forma of [fechamento.nativoDiria.orig, fechamento.tambemDaParaDizer.orig, ...fechamento.expressoesFaltantes.map(e => e.termo)]) {
      expect(termos).toContain(cleanTerm(forma))
    }
    expect(dueWords(g.state.vocab, { lang: 'fr', now: agora }).length).toBeGreaterThan(0)
    expect(new Set(reencontros.map(r => r.re.npc)).size).toBe(3)
    for (const r of reencontros) {
      expect(r.re.npc).not.toBe('roux')
      expect(r.abriu.tarefa?.evento).toBe('reencontro_disparado')
      expect(r.abriu.resposta.fala.some(f => f.orig === r.re.fala.orig)).toBe(true)
      expect(r.hesitou.tarefa?.evento).not.toBe('reencontro_consumido')
      expect(r.reagiu.tarefa?.evento).toBe('reencontro_consumido')
    }
    expect(g.state.tarefas!.reencontros.every(r => r.cumprido)).toBe(true)
    expect(g.state.tarefas!.porId[inst.id].fase).toBe('concluida')
  })
})
