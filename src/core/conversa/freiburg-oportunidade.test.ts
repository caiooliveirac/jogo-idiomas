// Freiburg · oportunidade do Nico ("Pedir uma bebida"): o conteúdo real segue o contrato do motor
// (vault specs/oportunidade). Conta nova ouve a pergunta fechada; quem já pede sozinho, a aberta.
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { linhasDeObjetivos } from './consulta.ts'
import { situacoesPara } from './fontes.ts'
import { PEDIR_UMA_BEBIDA } from './oportunidade-exemplo.ts'
import type { PedidoTurno } from './tipos.ts'
import { partidaVazia, processarTurno } from './turno.ts'

const ITENS = CURRICULOS.de.itens
const T0 = Date.UTC(2026, 11, 1, 9)
const DIA = 86_400_000
const deps = (agora: number) => ({ fichas: FICHAS.freiburg, percurso: PERCURSOS.de, itens: ITENS, agora, modelo: async () => null })
const ped = (turno: string, entrada: string): PedidoTurno => ({
  turno, cidade: 'freiburg', npc: 'nico', entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [],
})

describe('Freiburg · oportunidade do Nico', () => {
  it('a ficha declara "Pedir uma bebida" com objetivo e expressões do currículo, igual ao exemplo do motor', () => {
    const ops = FICHAS.freiburg.nico.oportunidades ?? []
    expect(ops).toEqual([PEDIR_UMA_BEBIDA])
    const ids = new Set(ITENS.map(i => i.id))
    for (const op of ops) for (const id of [op.objetivo, ...op.expressoes]) expect(ids.has(id), id).toBe(true)
    // a pergunta fechada não entrega a expressão que o jogador ainda vai produzir
    expect(ops[0].fechada.orig).not.toMatch(/ohne/i)
  })

  it('conta nova ouve "Mit Milch?"; depois de pedir sozinho, ouve "Wie trinkst du deinen Kaffee?"; "Schwarz, bitte" também resolve', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-fb-00001', ''), deps(T0))
    expect(abre.resposta.fala.map(f => f.orig)).toEqual(['Hallo! Einen Kaffee?', 'Mit Milch?'])
    const pede = await processarTurno(p, ped('t-fb-00002', 'Ohne Milch, bitte'), deps(T0 + 60_000))
    expect(pede.evidencias.find(e => e.item === 'de.gram.preposicao-ohne-acusativo')).toMatchObject({ modo: 'autonoma', canal: 'escrita', objetivo: 'de.can.pedir-comida-e-bebida', resolveu: true })
    expect(pede.venda).toMatchObject({ item: 'kaffee' })
    const volta = await processarTurno(p, ped('t-fb-00003', ''), deps(T0 + 2 * DIA))
    expect(volta.resposta.fala.map(f => f.orig)).toContain('Wie trinkst du deinen Kaffee?')
    const preto = await processarTurno(p, ped('t-fb-00004', 'Schwarz, bitte'), deps(T0 + 2 * DIA + 60_000))
    expect(preto.evidencias.map(e => e.item)).toContain('x:de:schwarz bitte')
    expect(preto.evidencias.some(e => e.item === 'de.gram.preposicao-ohne-acusativo' && e.iniciativa === 'jogador')).toBe(false)
  })

  it('o Caderno mostra a situação com o Nico e a prática "em outra situação" usa a cena real do café', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-fb-00011', ''), deps(T0))
    await processarTurno(p, ped('t-fb-00012', 'Ohne Milch, bitte'), deps(T0 + 60_000))
    const linhas = linhasDeObjetivos(p.registro.indice!.de, ITENS, { lang: 'de', fichas: FICHAS.freiburg, city: freiburg })
    expect(linhas[0]).toMatchObject({ rotulo: 'Pedir uma bebida', npc: 'nico', grau: 'recuperacao' })
    const alvo = ITENS.find(i => i.id === 'de.gram.preposicao-ohne-acusativo')!
    const sits = situacoesPara(alvo, { lang: 'de', city: freiburg, nivel: 'A1', fichas: FICHAS.freiburg, nomeIdioma: 'alemão' })
    expect(sits.find(s => s.tipo === 'cena')).toMatchObject({ npc: 'nico', deixa: { orig: 'Mit Milch oder ohne?' } })
    expect(sits.find(s => s.tipo === 'oportunidade')).toMatchObject({ npc: 'nico', deixa: { orig: 'Mit Milch?' } })
  })
})
