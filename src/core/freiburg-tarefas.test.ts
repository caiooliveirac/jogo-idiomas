// Prova da instância só-de-dados usando o motor e o gate reais (sem navegador nem modelo).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import listaJson from '../content/lista-alvo/de-a1.json'
import { curriculoDe } from '../content/curriculo/index.ts'
import { FICHAS_FREIBURG, UNIDADES_DE, PERCURSO_DE } from '../content/conversa/freiburg.ts'
import { TAREFAS_FREIBURG } from '../content/freiburg-tarefas.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { newGame } from './game.ts'
import { scoreEvidence } from './pedagogia.ts'
import { cleanTerm, dueWords } from './vocab.ts'
import type { ListaAlvo } from './lista-alvo.ts'
import { validateContentPurity } from './validar-conteudo.ts'
import { tarefasDaCidade, validarInstanciaTarefa } from './conversa/tarefa-estado.ts'
import { rodarPipelineLocal } from './conversa/tarefa-pipeline-test-utils.ts'

const { content: city, map } = world.cities.freiburg
const curriculo = curriculoDe('de')!
const raw = TAREFAS_FREIBURG[0]
const inst = tarefasDaCidade(city)[0]
const ctx = { city, fichas: FICHAS_FREIBURG, curriculo, listaAlvo: listaJson as ListaAlvo, rpg }
const agora = Date.UTC(2026, 11, 9, 10)

describe('freiburg · padaria A1 no pipeline real', () => {
  it('vincula a unidade de-a1-04 sem lógica de cidade e passa pelo gate real', () => {
    expect(city.tarefas?.map(t => t.id)).toEqual([raw.id])
    expect(UNIDADES_DE.find(u => u.id === 'de-a1-04')?.tarefaId).toBe(raw.id)
    expect(validarInstanciaTarefa(raw, ctx)).toEqual([])
    expect(validateContentPurity('freiburg-tarefas.ts', readFileSync(new URL('../content/freiburg-tarefas.ts', import.meta.url), 'utf8'))).toEqual([])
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
    ['completa', true, 'sozinho', 60, 1],
    ['curta', true, 'comAjuda', 60, 0],
    ['minima', true, 'comAjuda', 60, 0],
    ['minima', false, 'semNotar', 20, 0],
  ] as const)('rota %s · notar=%s → %s, prêmio, evidência, caderno e 3 reencontros', async (rota, notar, qualidade, dinheiro, biscoito) => {
    const g = newGame(city, map, 'A1', { now: agora }, rpg)
    const saldo = g.state.hero.money
    const { abertura, pedido, avPedido, troco, avTroco, conclusao, premio, reencontros } = await rodarPipelineLocal(
      g, inst, rota, { fichas: FICHAS_FREIBURG, percurso: PERCURSO_DE, itens: curriculo.itens, agora }, notar,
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
    expect(g.state.hero.items['keks-hug'] ?? 0).toBe(biscoito)
    if (!notar) {
      expect(conclusao?.premio.comenta).toBe('sommer')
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
    expect(dueWords(g.state.vocab, { lang: 'de', now: agora }).length).toBeGreaterThan(0)
    expect(new Set(reencontros.map(r => r.re.npc)).size).toBe(3)
    for (const r of reencontros) {
      expect(r.re.npc).not.toBe('hug')
      expect(r.abriu.tarefa?.evento).toBe('reencontro_disparado')
      expect(r.abriu.resposta.fala.some(f => f.orig === r.re.fala.orig)).toBe(true)
      expect(r.hesitou.tarefa?.evento).not.toBe('reencontro_consumido')
      expect(r.reagiu.tarefa?.evento).toBe('reencontro_consumido')
    }
    expect(g.state.tarefas!.reencontros.every(r => r.cumprido)).toBe(true)
    expect(g.state.tarefas!.porId[inst.id].fase).toBe('concluida')
  })
})
