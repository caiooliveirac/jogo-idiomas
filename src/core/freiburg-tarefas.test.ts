// Instância A1 da Bäckerei Hug (molde padaria-troco-a1): só dados em Freiburg, três rotas sem modelo.
// O motor das 5 fases (`src/core/conversa/tarefa.ts`) entra pela t1 na branch de integração; o validador abaixo
// aplica o contrato com a lista-alvo real (`de-a1.json`), `FICHAS_FREIBURG`, `curriculoDe('de')` e `rpg`.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import listaJson from '../content/lista-alvo/de-a1.json'
import { curriculoDe } from '../content/curriculo/index.ts'
import { FICHAS_FREIBURG, UNIDADES_DE } from '../content/conversa/freiburg.ts'
import { freiburg } from '../content/freiburg.ts'
import { rpg } from '../content/rpg.ts'
import {
  TAREFAS_FREIBURG,
  type InstanciaTarefaFreiburg,
  type RotaId,
} from '../content/freiburg-tarefas.ts'
import type { ListaAlvo } from './lista-alvo.ts'
import { validateContentPurity } from './validar-conteudo.ts'
import { respostaLocal } from './conversa/local.ts'
import { acharItens, memoriaVazia, observarTurno, registroVazio, type ObservarTurno } from './conversa/motor.ts'
import type { Fala } from './conversa/tipos.ts'
import { cleanTerm, emptyVocabStore, paraReencontrar, saveWord } from './vocab.ts'

const lista = listaJson as ListaAlvo
const curriculo = curriculoDe('de')!
const ITENS = curriculo.itens
const F = FICHAS_FREIBURG
const TAREFA = TAREFAS_FREIBURG[0]

const normPecas = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9ß]+/).filter(Boolean)
function indiceLista(alvos: ListaAlvo) {
  const out = new Set<string>()
  for (const p of alvos.palavras) {
    for (const forma of [p.l, ...(p.alt ?? []), ...(p.f ?? [])]) {
      for (const w of normPecas(forma)) out.add(w)
    }
  }
  return out
}
/** Objetos locais da Bäckerei Hug (além do lema singular Brezel da lista A1) e o chunk fixo da tarefa ("Das stimmt nicht."). */
const LOCAL = new Set(['brezel', 'brezeln', 'nusszopf', 'keks', 'stimmt'])

function palavrasFora(frase: string, idx: Set<string>): string[] {
  return normPecas(frase).filter(w => !/^\d+$/.test(w) && !idx.has(w) && !LOCAL.has(w))
}

export interface ContextoInstanciaFreiburg {
  lista: ListaAlvo
  fichas: typeof FICHAS_FREIBURG
  curriculo: NonNullable<ReturnType<typeof curriculoDe>>
  rpg: typeof rpg
}

/** Valida uma instância de tarefa de Freiburg. Devolve lista de erros (vazia = válida). */
export function validarInstanciaTarefa(instancia: InstanciaTarefaFreiburg, ctx: ContextoInstanciaFreiburg): string[] {
  const erros: string[] = []
  const er = (m: string) => erros.push(m)
  const ids = new Set(ctx.curriculo.itens.map(i => i.id))
  const idx = indiceLista(ctx.lista)
  const unidade = UNIDADES_DE.find(u => u.id === instancia.unidadeId) as { id: string; npc: string; tarefaId?: string } | undefined

  if (instancia.moldeId !== 'padaria-troco-a1') er(`molde ${instancia.moldeId}`)
  if (instancia.unidadeId !== 'de-a1-04') er(`unidade ${instancia.unidadeId}`)
  if (!unidade) er('unidade ausente no percurso')
  else {
    if (unidade.npc !== 'hug') er(`de-a1-04 pertence a ${unidade.npc}`)
    if (unidade.tarefaId !== instancia.id) er(`tarefaId da unidade: ${unidade.tarefaId}`)
  }
  if (UNIDADES_DE.slice(0, 10).map(u => u.id).join() !== 'de-a1-01,de-a1-02,de-a1-03,de-a1-04,de-a1-05,de-a1-06,de-a1-07,de-a2-01,de-a2-02,de-a2-03') {
    er('ordem das 10 primeiras unidades mudou')
  }

  for (const id of [instancia.ganchoNpc, instancia.mentor, instancia.obstaculo, ...instancia.reencontro.map(r => r.npc)]) {
    if (!ctx.fichas[id]) er(`ficha ausente: ${id}`)
  }
  if (instancia.ganchoNpc !== 'sommer') er('gancho não é da Frau Sommer')
  if (instancia.gancho.npc !== instancia.ganchoNpc) er('gancho.npc diverge')
  if (instancia.mentor !== 'nico') er('mentor não é o Nico')
  if (instancia.mentorEnsina.npc !== 'nico') er('quem ensina não é o Nico')
  if (instancia.obstaculo !== 'hug') er('obstáculo não é a Frau Hug')
  if (instancia.fazer.npc !== 'hug') er('fazer.npc não é a Frau Hug')

  const soma = instancia.pedido.linhas.reduce((s, l) => s + l.qtd * l.precoCentavos, 0)
  if (soma !== instancia.pedido.totalCentavos) er(`total ${soma} ≠ ${instancia.pedido.totalCentavos}`)
  if (instancia.pedido.pagoCentavos - soma !== instancia.pedido.trocoCertoCentavos) er('troco certo não fecha a conta')
  if (instancia.pedido.trocoErradoCentavos >= instancia.pedido.trocoCertoCentavos) er('troco errado não é menor que o certo')
  const brezel = instancia.pedido.linhas.find(l => l.item === 'brezel')
  const nusszopf = instancia.pedido.linhas.find(l => l.item === 'nusszopf')
  if (!brezel || brezel.qtd !== 2 || brezel.precoCentavos !== 110) er('brezel não é 2 × 1,10 €')
  if (!nusszopf || nusszopf.qtd !== 1 || nusszopf.precoCentavos !== 220) er('nusszopf não é 1 × 2,20 €')
  if (instancia.pedido.pagoCentavos !== 500 || instancia.pedido.totalCentavos !== 440 || instancia.pedido.trocoCertoCentavos !== 60) {
    er('conta fora de 4,40 € / pago 5,00 € / troco 0,60 €')
  }

  const n = instancia.mentorEnsina.expressoes.length
  if (n < 6 || n > 10) er(`${n} expressões (precisa 6–10)`)
  for (const papel of ['completa', 'curta', 'minima'] as const) {
    if (instancia.mentorEnsina.expressoes.filter(e => e.papel === papel).length !== 1) er(`papel ${papel} não é único`)
  }
  const falasMentor = instancia.mentorEnsina.expressoes.map(e => e.fala.orig)
  if (!falasMentor.includes('Was kostet das?')) er('mentor não ensina Was kostet das?')
  if (!falasMentor.includes('Das stimmt nicht.')) er('mentor não ensina Das stimmt nicht.')

  const fora = (onde: string, frase: string) => {
    const faltam = palavrasFora(frase, idx)
    if (faltam.length) er(`${onde} fora da lista A1: ${faltam.join(', ')}`)
  }
  fora('gancho', instancia.gancho.fala.orig)
  fora('fazer', instancia.fazer.fala.orig)
  for (const e of instancia.mentorEnsina.expressoes) {
    fora(`mentor:${e.papel}`, e.fala.orig)
    for (const id of e.itens) {
      if (!ids.has(id)) er(`item inexistente ${id}`)
      else if (!acharItens('de', ctx.curriculo.itens, e.fala.orig).includes(id)) er(`${e.fala.orig} não casa ${id}`)
    }
  }

  if (!instancia.rotas.minima.apontar) er('rota mínima sem apontar')
  for (const id of ['completa', 'curta', 'minima'] as const) {
    const rota = instancia.rotas[id]
    if (!rota || rota.id !== id) { er(`rota ${id} inválida`); continue }
    fora(`rota:${id}`, rota.fala.orig)
    fora(`rota:${id}.nativo`, rota.fechamento.nativo.orig)
    fora(`rota:${id}.tambem`, rota.fechamento.tambem.orig)
    if (rota.fechamento.disse !== rota.fala.orig) er(`${id}: fechamento não repete o que foi dito`)
    if (rota.fechamento.nativo.orig === rota.fechamento.tambem.orig) er(`${id}: nativo e também são idênticos`)
  }
  if (instancia.rotas.completa.fala.orig !== 'Ich hätte gern zwei Brezeln und einen Nusszopf.') er('frase completa diverge')
  if (instancia.rotas.curta.fala.orig !== 'Zwei Brezeln, bitte.') er('frase curta diverge')
  if (instancia.rotas.minima.fala.orig !== 'Zwei, bitte.') er('frase mínima diverge')

  if (instancia.alternativasValidas.length < 2) er('poucas alternativas válidas de reclamação')
  if (!instancia.alternativasValidas.some(a => a.orig === 'Das stimmt nicht.')) er('falta Das stimmt nicht.')
  for (const a of instancia.alternativasValidas) {
    fora('alternativa', a.orig)
    if (!acharItens('de', ctx.curriculo.itens, a.orig).includes('de.can.pagar-e-pedir-a-conta')) {
      er(`alternativa sem evidência de conferência/pagamento: ${a.orig}`)
    }
  }

  const qualidades = ['sozinho', 'comAjuda', 'semNotar'] as const
  if (qualidades.map(q => instancia.rotas[q === 'sozinho' ? 'completa' : q === 'comAjuda' ? 'curta' : 'minima'].qualidade).join() !== qualidades.join()) {
    er('rota sem a qualidade prevista')
  }
  for (const q of qualidades) fora(`premio:${q}`, instancia.premios[q].fala.orig)
  if (instancia.premios.sozinho.item !== 'keks-hug' || instancia.premios.sozinho.trocoCentavos !== 60) er('prêmio sozinho')
  if (instancia.premios.comAjuda.item || instancia.premios.comAjuda.trocoCentavos !== 60) er('prêmio com ajuda')
  if (instancia.premios.semNotar.item || instancia.premios.semNotar.comenta !== 'sommer' || instancia.premios.semNotar.trocoCentavos !== 20) er('prêmio sem notar')
  const assinaturas = qualidades.map(q => `${instancia.premios[q].item ?? ''}|${instancia.premios[q].trocoCentavos}|${instancia.premios[q].comenta ?? ''}`)
  if (new Set(assinaturas).size !== 3) er('prêmios não são distintos')

  const keks = ctx.rpg.items.find(i => i.id === 'keks-hug')
  if (!keks || keks.kind !== 'comida') er('keks-hug ausente do rpg')

  if (instancia.reencontro.length !== 3) er('reencontro precisa de 3 moradores')
  const npcsRe = instancia.reencontro.map(r => r.npc)
  if (new Set(npcsRe).size !== 3) er('reencontro repete morador')
  if (!npcsRe.includes('nico') || !npcsRe.includes('yilmaz')) er('reencontro sem Nico ou Frau Yilmaz')
  for (const r of instancia.reencontro) {
    fora(`reencontro:${r.npc}`, r.fala.orig)
    if (!ids.has(r.expressao)) er(`reencontro item inexistente ${r.expressao}`)
    else if (!acharItens('de', ctx.curriculo.itens, r.fala.orig).includes(r.expressao)) er(`${r.npc} não devolve ${r.expressao}`)
  }
  for (const id of instancia.can) if (!ids.has(id)) er(`can inexistente ${id}`)

  return erros
}

function evidencias(entrada: string, sugestoes: Fala[], anteriores: Fala[]) {
  const reg = registroVazio()
  const pedido: ObservarTurno = {
    lang: 'de', itens: ITENS, conversa: TAREFA.id, npc: 'hug', assunto: 'padaria', t: 1,
    entrada, falasAnteriores: anteriores, sugestoesMostradas: sugestoes,
    camadas: { rom: false, pt: false }, entendeu: true, emPortugues: false, falasNovas: [],
  }
  return observarTurno(reg, pedido).filter(e => e.iniciativa === 'jogador')
}

const saudacaoHug: Fala = { orig: 'Guten Morgen! Was darf’s sein?', rom: '', pt: 'Bom dia! O que vai ser?' }

function rodarRota(rotaId: RotaId) {
  const rota = TAREFA.rotas[rotaId]
  const ajuda = rota.qualidade === 'comAjuda'
  const sugestao = ajuda ? TAREFA.mentorEnsina.expressoes.map(e => e.fala) : []
  const evPedido = evidencias(rota.fala.orig, sugestao, [saudacaoHug])
  const venda = respostaLocal({ ficha: F.hug, memoria: memoriaVazia(), entrada: rota.fala.orig, turno: 1, sugestoes: [], itens: ITENS })
  const queixa = TAREFA.alternativasValidas[0]
  const evTroco = rota.qualidade === 'semNotar' ? [] : evidencias(queixa.orig, ajuda ? [queixa] : [], [TAREFA.fazer.fala])
  const respostaTroco = rota.qualidade === 'semNotar'
    ? ''
    : respostaLocal({ ficha: F.hug, memoria: memoriaVazia(), entrada: queixa.orig, turno: 2, sugestoes: [], itens: ITENS }).fala.map(x => x.orig).join(' ')
  const premio = TAREFA.premios[rota.qualidade]
  const store = emptyVocabStore()
  const now = Date.UTC(2026, 11, 9, 9)
  for (const [termo, pt] of [
    [rota.fechamento.disse, 'o que você disse'],
    [rota.fechamento.nativo.orig, rota.fechamento.nativo.pt],
    [rota.fechamento.tambem.orig, rota.fechamento.tambem.pt],
  ] as const) {
    saveWord(store, { lang: 'de', termo, pt, contexto: TAREFA.id, fonte: 'quest', now })
  }
  return {
    rota, premio, evPedido, evTroco, respostaTroco, store,
    entregue: venda.acao === 'oferecer_item' || rota.apontar === true,
    venda,
    reencontra: paraReencontrar(store, { lang: 'de', now: now + 1, limit: 8 }),
  }
}

describe('Freiburg · padaria-troco-a1 (Bäckerei Hug)', () => {
  const ctx: ContextoInstanciaFreiburg = { lista, fichas: F, curriculo, rpg }

  it('valida instância com de-a1.json real, FICHAS_FREIBURG, curriculoDe("de"), rpg e pureza de src/content', () => {
    const cidade = freiburg as typeof freiburg & { tarefas?: InstanciaTarefaFreiburg[] }
    expect(cidade.tarefas?.map(t => t.id)).toEqual(['freiburg-padaria-troco-a1'])
    expect((UNIDADES_DE.find(u => u.id === 'de-a1-04') as { tarefaId?: string }).tarefaId).toBe('freiburg-padaria-troco-a1')
    expect(validarInstanciaTarefa(TAREFA, ctx)).toEqual([])
    expect(validateContentPurity('freiburg-tarefas.ts', readFileSync(join(process.cwd(), 'src/content/freiburg-tarefas.ts'), 'utf8'))).toEqual([])
    expect(validateContentPurity('freiburg-itens.ts', readFileSync(join(process.cwd(), 'src/content/freiburg-itens.ts'), 'utf8'))).toEqual([])
  })

  it('validador reprova instância incompleta (sem apontar, sem reencontro ou palavra fora da lista A1)', () => {
    const quebrada: InstanciaTarefaFreiburg = {
      ...TAREFA,
      rotas: { ...TAREFA.rotas, minima: { ...TAREFA.rotas.minima, apontar: false } },
      reencontro: TAREFA.reencontro.slice(0, 1),
      alternativasValidas: [{ orig: 'Das Wechselgeld stimmt überhaupt nicht.', rom: '', pt: 'O troco não está certo.' }],
    }
    const erros = validarInstanciaTarefa(quebrada, ctx)
    expect(erros.some(e => e.includes('rota mínima sem apontar'))).toBe(true)
    expect(erros.some(e => e.includes('reencontro precisa de 3 moradores'))).toBe(true)
    expect(erros.some(e => e.includes('fora da lista A1'))).toBe(true)
  })

  it('executa as 3 rotas ponta-a-ponta sem modelo, com prêmios distintos, evidência honesta e fechamento no vocab.ts', () => {
    const rotas = (['completa', 'curta', 'minima'] as const).map(rodarRota)
    expect(rotas.every(r => r.entregue)).toBe(true)
    expect(rotas.map(r => r.premio.qualidade)).toEqual(['sozinho', 'comAjuda', 'semNotar'])
    expect(new Set(rotas.map(r => `${r.premio.item ?? ''}|${r.premio.trocoCentavos}|${r.premio.comenta ?? ''}`)).size).toBe(3)

    // Rota completa → sozinho: Frau Hug pede desculpas, devolve 0,60 € e dá keks-hug; evidência autônoma.
    const sozinho = rotas[0]
    expect(sozinho.venda.acao).toBe('oferecer_item')
    expect(sozinho.venda.item).toBe('brezel')
    expect(sozinho.premio.item).toBe('keks-hug')
    expect(sozinho.premio.trocoCentavos).toBe(60)
    expect(sozinho.evPedido.find(e => e.item === 'de.can.pedir-comida-e-bebida')?.modo).toBe('autonoma')
    expect(sozinho.evPedido.find(e => e.item === 'de.lex.Brezel')?.modo).toBe('autonoma')
    expect(sozinho.evPedido.find(e => e.item === 'de.lex.Nusszopf')?.modo).toBe('autonoma')
    expect(sozinho.evTroco.find(e => e.item === 'de.can.pagar-e-pedir-a-conta')?.modo).toBe('autonoma')
    expect(sozinho.respostaTroco.toLowerCase()).not.toMatch(/errado|falsch|incorrect/)

    // Rota curta → comAjuda: só corrige o troco para 0,60 €, sem keks-hug; evidência assistida por sugestão.
    const ajuda = rotas[1]
    expect(ajuda.venda.acao).toBe('oferecer_item')
    expect(ajuda.venda.item).toBe('brezel')
    expect(ajuda.evPedido.find(e => e.item === 'de.can.fazer-compras-de-alimentos')?.modo).toBe('assistida')
    expect(ajuda.evPedido.find(e => e.item === 'de.can.fazer-compras-de-alimentos')?.apoios).toContain('sugestao')
    expect(ajuda.evTroco.find(e => e.item === 'de.can.pagar-e-pedir-a-conta')?.modo).toBe('assistida')
    expect(ajuda.premio.item).toBeUndefined()
    expect(ajuda.premio.trocoCentavos).toBe(60)

    // Rota mínima → semNotar: conclui via apontar sem travar; Frau Sommer confere e comenta na volta.
    const sem = rotas[2]
    expect(sem.venda.acao).not.toBe('oferecer_item')
    expect(sem.rota.apontar).toBe(true)
    expect(sem.evTroco).toEqual([])
    expect(sem.evPedido.some(e => e.item === 'de.can.pagar-e-pedir-a-conta')).toBe(false)
    expect(sem.premio.item).toBeUndefined()
    expect(sem.premio.comenta).toBe('sommer')
    expect(sem.premio.trocoCentavos).toBe(TAREFA.pedido.trocoErradoCentavos)

    // Fechamento gravado no vocab.ts (disse, nativo, também) e pronto para reencontro.
    for (const r of rotas) {
      const termos = Object.values(r.store.entries).map(e => e.termo)
      expect(termos).toContain(cleanTerm(r.rota.fechamento.disse))
      expect(termos).toContain(cleanTerm(r.rota.fechamento.nativo.orig))
      expect(termos).toContain(cleanTerm(r.rota.fechamento.tambem.orig))
      expect(r.reencontra.some(e => e.termo === cleanTerm(r.rota.fechamento.nativo.orig))).toBe(true)
    }
  })

  it('reencontro com Nico, Frau Yilmaz e Frau Sommer devolve itens do currículo e modo local nunca trava', () => {
    const nico = TAREFA.reencontro.find(r => r.npc === 'nico')!
    const yilmaz = TAREFA.reencontro.find(r => r.npc === 'yilmaz')!
    const sommer = TAREFA.reencontro.find(r => r.npc === 'sommer')!
    expect(acharItens('de', ITENS, nico.fala.orig)).toContain('de.can.fazer-compras-de-alimentos')
    expect(acharItens('de', ITENS, yilmaz.fala.orig)).toContain('de.can.fazer-compras-de-alimentos')
    expect(acharItens('de', ITENS, sommer.fala.orig)).toContain('de.can.fazer-compras-de-alimentos')

    // Alternativas válidas de reclamação todas disparam evidência de pagamento/conferência.
    for (const alt of TAREFA.alternativasValidas) {
      expect(acharItens('de', ITENS, alt.orig), alt.orig).toContain('de.can.pagar-e-pedir-a-conta')
      const resp = respostaLocal({ ficha: F.hug, memoria: memoriaVazia(), entrada: alt.orig, turno: 2, sugestoes: [], itens: ITENS })
      expect(resp.fala.length, alt.orig).toBeGreaterThan(0)
      expect(resp.fala.map(x => x.orig).join(' ').toLowerCase()).not.toMatch(/errado|falsch/)
    }

    // Reencontros no modo local (Nico pergunta preço, Frau Yilmaz erra a conta, Frau Sommer comenta preço/troco).
    for (const [npc, entrada] of [
      ['nico', 'Was kostet ein Brot?'],
      ['yilmaz', 'Das stimmt nicht.'],
      ['sommer', 'Wie viel kostet das Brot?'],
      ['hug', TAREFA.rotas.completa.fala.orig],
    ] as const) {
      const resp = respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno: 1, sugestoes: [], itens: ITENS })
      expect(resp.fala.length, npc).toBeGreaterThan(0)
      expect(resp.fala.map(x => x.orig).join(' ').toLowerCase()).not.toMatch(/errado/)
    }
  })
})
