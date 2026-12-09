// Instância A1 da Boulangerie Roux (molde padaria-troco-a1): só dados, três rotas sem modelo.
// O validador do motor (`src/core/conversa/tarefa.ts`) ainda não está nesta branch; a função abaixo
// aplica o contrato pedido (lista-alvo real, fichas, currículo, rpg) para a prova do pipeline.
import { describe, expect, it } from 'vitest'
import listaJson from '../content/lista-alvo/fr-a1.json'
import { curriculoDe } from '../content/curriculo/index.ts'
import { FICHAS_STRASBOURG, UNIDADES_FR } from '../content/conversa/strasbourg.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import {
  TAREFAS_STRASBOURG,
  type InstanciaTarefaStrasbourg,
  type RotaId,
} from '../content/strasbourg-tarefas.ts'
import type { ListaAlvo } from './lista-alvo.ts'
import { respostaLocal } from './conversa/local.ts'
import { acharItens, memoriaVazia, observarTurno, registroVazio, type ObservarTurno } from './conversa/motor.ts'
import type { Fala } from './conversa/tipos.ts'
import { cleanTerm, emptyVocabStore, paraReencontrar, saveWord } from './vocab.ts'

const lista = listaJson as ListaAlvo
const curriculo = curriculoDe('fr')!
const ITENS = curriculo.itens
const F = FICHAS_STRASBOURG
const TAREFA = TAREFAS_STRASBOURG[0]

const normPecas = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
function indiceLista(alvos: ListaAlvo) {
  const out = new Set<string>()
  for (const p of alvos.palavras) for (const forma of [p.l, ...(p.alt ?? []), ...(p.f ?? [])]) for (const w of normPecas(forma)) out.add(w)
  return out
}
/** Clíticos da elisão (s’il, n’est, c’est): a lista guarda a palavra de apoio, não a letra solta. */
const CLITICO = new Set(['c', 'd', 'j', 'l', 'm', 'n', 'qu', 's', 't'])
/** Objeto da padaria que a lista A1 não traz; o biscoito é o prêmio, não vocabulário-alvo. */
const LOCAL = new Set(['croissant', 'croissants', 'bredele'])

function palavrasFora(frase: string, idx: Set<string>): string[] {
  return normPecas(frase).filter(w => !/^\d+$/.test(w) && !idx.has(w) && !CLITICO.has(w) && !LOCAL.has(w))
}

export interface ContextoInstancia {
  lista: ListaAlvo
  fichas: typeof FICHAS_STRASBOURG
  curriculo: NonNullable<ReturnType<typeof curriculoDe>>
  rpg: typeof rpg
}

/** Regras da instância de cidade. Devolve mensagens; vazio = aceita. */
export function validarInstanciaTarefa(instancia: InstanciaTarefaStrasbourg, ctx: ContextoInstancia): string[] {
  const erros: string[] = []
  const er = (m: string) => erros.push(m)
  const ids = new Set(ctx.curriculo.itens.map(i => i.id))
  const idx = indiceLista(ctx.lista)
  const unidade = UNIDADES_FR.find(u => u.id === instancia.unidadeId) as { id: string; npc: string; tarefaId?: string } | undefined
  if (instancia.moldeId !== 'padaria-troco-a1') er(`molde ${instancia.moldeId}`)
  if (instancia.unidadeId !== 'fr-a1-03') er(`unidade ${instancia.unidadeId}`)
  if (!unidade) er('unidade ausente no percurso')
  else {
    if (unidade.npc !== 'roux') er(`fr-a1-03 é da ${unidade.npc}`)
    if (unidade.tarefaId !== instancia.id) er(`tarefaId da unidade: ${unidade.tarefaId}`)
  }
  if (UNIDADES_FR.slice(0, 10).map(u => u.id).join() !== 'fr-a1-01,fr-a1-02,fr-a1-03,fr-a1-04,fr-a1-05,fr-a1-06,fr-a1-07,fr-a2-01,fr-a2-02,fr-a2-03') er('ordem das 10 primeiras unidades mudou')
  for (const id of [instancia.ganchoNpc, instancia.mentor, instancia.obstaculo, ...instancia.reencontro.map(r => r.npc)]) {
    if (!ctx.fichas[id]) er(`ficha ausente: ${id}`)
  }
  if (instancia.mentor !== 'lucie') er('mentor não é a Lucie')
  if (instancia.obstaculo !== 'roux') er('obstáculo não é a Roux')
  if (instancia.ganchoNpc !== 'bastien' && instancia.ganchoNpc !== 'etienne') er('gancho fora de Bastien/Étienne')
  if (instancia.gancho.npc !== instancia.ganchoNpc) er('gancho.npc diverge')
  const soma = instancia.pedido.linhas.reduce((s, l) => s + l.qtd * l.precoCentavos, 0)
  if (soma !== instancia.pedido.totalCentavos) er(`total ${soma} ≠ ${instancia.pedido.totalCentavos}`)
  if (instancia.pedido.pagoCentavos - soma !== instancia.pedido.trocoCertoCentavos) er('troco certo não fecha a conta')
  if (instancia.pedido.trocoErradoCentavos >= instancia.pedido.trocoCertoCentavos) er('troco errado não é menor')
  const croissant = instancia.pedido.linhas.find(l => l.item === 'croissant')
  const pain = instancia.pedido.linhas.find(l => l.item === 'pain')
  if (!croissant || croissant.qtd !== 2 || croissant.precoCentavos !== 120) er('croissant não é 2 × 1,20 €')
  if (!pain || pain.qtd !== 1 || pain.precoCentavos !== 150) er('pain não é 1 × 1,50 €')
  if (instancia.pedido.pagoCentavos !== 500 || instancia.pedido.trocoCertoCentavos !== 110) er('pago/troco fora de 5,00 € / 1,10 €')
  const n = instancia.mentorEnsina.expressoes.length
  if (n < 6 || n > 10) er(`${n} expressões (precisa 6–10)`)
  if (instancia.mentorEnsina.npc !== 'lucie') er('quem ensina não é a Lucie')
  for (const papel of ['completa', 'curta', 'minima'] as const) {
    if (instancia.mentorEnsina.expressoes.filter(e => e.papel === papel).length !== 1) er(`papel ${papel} não é único`)
  }
  const fora = (onde: string, frase: string) => {
    const faltam = palavrasFora(frase, idx)
    if (faltam.length) er(`${onde} fora da lista A1: ${faltam.join(', ')}`)
  }
  for (const e of instancia.mentorEnsina.expressoes) {
    fora(e.papel, e.fala.orig)
    for (const id of e.itens) {
      if (!ids.has(id)) er(`item inexistente ${id}`)
      else if (!acharItens('fr', ctx.curriculo.itens, e.fala.orig).includes(id)) er(`${e.fala.orig} não casa ${id}`)
    }
  }
  if (!instancia.rotas.minima.apontar) er('rota mínima sem apontar')
  for (const id of ['completa', 'curta', 'minima'] as const) {
    const rota = instancia.rotas[id]
    if (rota.id !== id) er(`rota ${id} com id ${rota.id}`)
    fora(id, rota.fala.orig)
    fora(`${id}.nativo`, rota.fechamento.nativo.orig)
    fora(`${id}.tambem`, rota.fechamento.tambem.orig)
    if (rota.fechamento.disse !== rota.fala.orig) er(`${id}: fechamento não repete o que foi dito`)
    if (rota.fechamento.nativo.orig === rota.fechamento.tambem.orig) er(`${id}: nativo e também são a mesma frase`)
  }
  if (instancia.rotas.completa.fala.orig !== 'Je voudrais deux croissants et un pain, s’il vous plaît.') er('frase completa')
  if (instancia.rotas.curta.fala.orig !== 'Deux croissants, s’il vous plaît.') er('frase curta')
  if (instancia.rotas.minima.fala.orig !== 'Deux, s’il vous plaît.') er('frase mínima')
  if (!instancia.alternativasValidas.some(a => a.orig === 'Ce n’est pas juste.')) er('falta Ce n’est pas juste.')
  for (const a of instancia.alternativasValidas) {
    fora('alternativa', a.orig)
    if (!acharItens('fr', ctx.curriculo.itens, a.orig).includes('fr.can.preco')) er(`alternativa sem preço/conferência: ${a.orig}`)
  }
  const qualidades = (['sozinho', 'comAjuda', 'semNotar'] as const)
  if (qualidades.map(q => instancia.rotas[q === 'sozinho' ? 'completa' : q === 'comAjuda' ? 'curta' : 'minima'].qualidade).join() !== qualidades.join()) er('rota sem a qualidade prevista')
  if (instancia.premios.sozinho.item !== 'bredele-roux' || instancia.premios.sozinho.trocoCentavos !== 110) er('prêmio sozinho')
  if (instancia.premios.comAjuda.item || instancia.premios.comAjuda.trocoCentavos !== 110) er('prêmio com ajuda')
  if (instancia.premios.semNotar.item || instancia.premios.semNotar.comenta !== instancia.ganchoNpc || instancia.premios.semNotar.trocoCentavos !== 60) er('prêmio sem notar')
  const assinaturas = qualidades.map(q => `${instancia.premios[q].item ?? ''}|${instancia.premios[q].trocoCentavos}|${instancia.premios[q].comenta ?? ''}`)
  if (new Set(assinaturas).size !== 3) er('prêmios não são distintos')
  const bredele = ctx.rpg.items.find(i => i.id === 'bredele-roux')
  if (!bredele || bredele.kind !== 'comida') er('bredele-roux ausente do rpg')
  if (instancia.reencontro.length !== 3) er('reencontro precisa de 3 moradores')
  const npcsRe = instancia.reencontro.map(r => r.npc)
  if (new Set(npcsRe).size !== 3) er('reencontro repete morador')
  if (!npcsRe.includes('lucie') || !npcsRe.includes('colette')) er('reencontro sem Lucie ou Colette')
  for (const r of instancia.reencontro) {
    fora(`reencontro ${r.npc}`, r.fala.orig)
    if (!ids.has(r.expressao)) er(`reencontro item ${r.expressao}`)
    else if (!acharItens('fr', ctx.curriculo.itens, r.fala.orig).includes(r.expressao)) er(`${r.npc} não devolve ${r.expressao}`)
  }
  for (const id of instancia.can) if (!ids.has(id)) er(`can inexistente ${id}`)
  return erros
}

function evidencias(entrada: string, sugestoes: Fala[], anteriores: Fala[]) {
  const reg = registroVazio()
  const pedido: ObservarTurno = {
    lang: 'fr', itens: ITENS, conversa: TAREFA.id, npc: 'roux', assunto: 'padaria', t: 1,
    entrada, falasAnteriores: anteriores, sugestoesMostradas: sugestoes,
    camadas: { rom: false, pt: false }, entendeu: true, emPortugues: false, falasNovas: [],
  }
  return observarTurno(reg, pedido).filter(e => e.iniciativa === 'jogador')
}

const saudacao: Fala = { orig: 'Bonjour ! Vous désirez ?', rom: '', pt: 'Bom dia! O que deseja?' }

function rodarRota(rotaId: RotaId) {
  const rota = TAREFA.rotas[rotaId]
  const ajuda = rota.qualidade === 'comAjuda'
  const sugestao = ajuda ? TAREFA.mentorEnsina.expressoes.map(e => e.fala) : []
  const evPedido = evidencias(rota.fala.orig, sugestao, [saudacao])
  const venda = respostaLocal({ ficha: F.roux, memoria: memoriaVazia(), entrada: rota.fala.orig, turno: 1, sugestoes: [], itens: ITENS })
  const queixa = TAREFA.alternativasValidas[0]
  const evTroco = rota.qualidade === 'semNotar' ? [] : evidencias(queixa.orig, ajuda ? [queixa] : [], [TAREFA.fazer.fala])
  const respostaTroco = rota.qualidade === 'semNotar'
    ? ''
    : respostaLocal({ ficha: F.roux, memoria: memoriaVazia(), entrada: queixa.orig, turno: 2, sugestoes: [], itens: ITENS }).fala.map(x => x.orig).join(' ')
  const premio = TAREFA.premios[rota.qualidade]
  const store = emptyVocabStore()
  const now = Date.UTC(2026, 11, 9, 9)
  for (const [termo, pt] of [
    [rota.fechamento.disse, 'o que você disse'],
    [rota.fechamento.nativo.orig, rota.fechamento.nativo.pt],
    [rota.fechamento.tambem.orig, rota.fechamento.tambem.pt],
  ] as const) saveWord(store, { lang: 'fr', termo, pt, contexto: TAREFA.id, fonte: 'quest', now })
  return {
    rota, premio, evPedido, evTroco, respostaTroco, store,
    entregue: venda.acao === 'oferecer_item' || rota.apontar === true,
    venda,
    reencontra: paraReencontrar(store, { lang: 'fr', now: now + 1, limit: 8 }),
  }
}

describe('Strasbourg · padaria-troco-a1 só com dados', () => {
  const ctx: ContextoInstancia = { lista, fichas: F, curriculo, rpg }

  it('a cidade e a unidade fr-a1-03 apontam para a instância, sem reordenar o percurso', () => {
    const cidade = strasbourg as typeof strasbourg & { tarefas?: InstanciaTarefaStrasbourg[] }
    expect(cidade.tarefas?.map(t => t.id)).toEqual(['strasbourg-padaria-troco-a1'])
    expect((UNIDADES_FR.find(u => u.id === 'fr-a1-03') as { tarefaId?: string }).tarefaId).toBe('strasbourg-padaria-troco-a1')
    expect(validarInstanciaTarefa(TAREFA, ctx)).toEqual([])
  })

  it('as três rotas terminam, com prêmio distinto, evidência honesta e fechamento no caderno', () => {
    const rotas = (['completa', 'curta', 'minima'] as const).map(rodarRota)
    expect(rotas.every(r => r.entregue)).toBe(true)
    expect(rotas.map(r => r.premio.qualidade)).toEqual(['sozinho', 'comAjuda', 'semNotar'])
    expect(new Set(rotas.map(r => `${r.premio.item ?? ''}|${r.premio.trocoCentavos}|${r.premio.comenta ?? ''}`)).size).toBe(3)

    const sozinho = rotas[0]
    expect(sozinho.venda.acao).toBe('oferecer_item')
    expect(sozinho.venda.item).toBe('croissant')
    expect(sozinho.premio.item).toBe('bredele-roux')
    expect(sozinho.evPedido.find(e => e.item === 'fr.lex.croissant')?.modo).toBe('autonoma')
    expect(sozinho.evPedido.find(e => e.item === 'fr.lex.pain')?.modo).toBe('autonoma')
    expect(sozinho.evTroco.find(e => e.item === 'fr.can.preco')?.modo).toBe('autonoma')
    expect(sozinho.respostaTroco.toLowerCase()).not.toMatch(/errado|faux|incorrect/)

    const ajuda = rotas[1]
    expect(ajuda.evPedido.find(e => e.item === 'fr.can.pedir-comida')?.modo).toBe('assistida')
    expect(ajuda.evPedido.find(e => e.item === 'fr.can.pedir-comida')?.apoios).toContain('sugestao')
    expect(ajuda.evTroco.find(e => e.item === 'fr.can.preco')?.modo).toBe('assistida')
    expect(ajuda.premio.item).toBeUndefined()
    expect(ajuda.premio.trocoCentavos).toBe(110)

    const sem = rotas[2]
    expect(sem.venda.acao).not.toBe('oferecer_item')
    expect(sem.rota.apontar).toBe(true)
    expect(sem.evTroco).toEqual([])
    expect(sem.evPedido.some(e => e.item === 'fr.can.preco')).toBe(false)
    expect(sem.premio.comenta).toBe('bastien')
    expect(sem.premio.trocoCentavos).toBe(TAREFA.pedido.trocoErradoCentavos)

    for (const r of rotas) {
      const termos = Object.values(r.store.entries).map(e => e.termo)
      expect(termos).toContain(cleanTerm(r.rota.fechamento.disse))
      expect(termos).toContain(cleanTerm(r.rota.fechamento.nativo.orig))
      expect(termos).toContain(cleanTerm(r.rota.fechamento.tambem.orig))
      expect(r.reencontra.some(e => e.termo === cleanTerm(r.rota.fechamento.nativo.orig))).toBe(true)
    }
  })

  it('o reencontro fala pela Lucie e pela Colette, e o modo local não trava', () => {
    const lucie = TAREFA.reencontro.find(r => r.npc === 'lucie')!
    const colette = TAREFA.reencontro.find(r => r.npc === 'colette')!
    const etienne = TAREFA.reencontro.find(r => r.npc === 'etienne')!
    expect(acharItens('fr', ITENS, lucie.fala.orig)).toContain('fr.can.preco')
    expect(acharItens('fr', ITENS, colette.fala.orig)).toContain('fr.can.preco')
    expect(acharItens('fr', ITENS, etienne.fala.orig)).toContain('fr.can.preco')
    for (const [npc, entrada] of [
      ['lucie', 'Combien ça coûte ?'],
      ['colette', 'Ce n’est pas juste.'],
      ['roux', TAREFA.rotas.completa.fala.orig],
    ] as const) {
      const resp = respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno: 1, sugestoes: [], itens: ITENS })
      expect(resp.fala.length, npc).toBeGreaterThan(0)
      expect(resp.fala.map(x => x.orig).join(' ').toLowerCase()).not.toMatch(/errado/)
    }
  })
})
