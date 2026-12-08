import { describe, expect, it } from 'vitest'
import { memoriaVazia } from './motor.ts'
import { juntarPartidas, partidaVazia, type ResumoConversa } from './turno.ts'

describe('mescla offline da relação e do resumo de conversa', () => {
  it('preserva a relação recente, promessa cumprida e progresso de ambas as instalações, sem duplicar na repetição', () => {
    const a = partidaVazia(), b = partidaVazia()
    const lembranca = { id: 'm1', tipo: 'prometeu' as const, texto: 'Trazer pão', importancia: 2 as const, privada: true, quem: 'jogador' as const, t: 10, tJogo: 20, mencionadaEm: 1 }
    a.relacoes['freiburg:nico'] = { ...memoriaVazia(), visitas: 1, turnos: 1, ultimoTurno: 10, lembrancas: [{ ...lembranca, estado: 'aberta' }] }
    b.relacoes['freiburg:nico'] = { ...memoriaVazia(), visitas: 2, turnos: 4, ultimoTurno: 30, ultimaVisita: 25, apelido: 'amigo', resumo: 'Voltou com o pão', improvisos: ['Faz pão'], assuntos: ['padaria'], recentes: [{ quem: 'jogador', texto: 'Guten Morgen' }], lembrancas: [{ ...lembranca, estado: 'cumprida', mencionadaEm: 4 }] }
    const base: ResumoConversa = { id: 'nico-1', cidade: 'freiburg', npc: 'nico', inicio: 10, fim: 11, turnos: 1, custoUsd: 0, turnosLocais: 1, progresso: ['de.lex.Brot'], revisar: ['de.lex.Kaffee'], resumo: '' }
    a.conversas = [base]
    b.conversas = [{ ...base, fim: 30, turnos: 3, turnosLocais: 3, progresso: ['de.lex.Kaffee'], revisar: ['de.lex.Milch'] }]
    juntarPartidas(a, b)
    expect(a.relacoes['freiburg:nico']).toMatchObject({ visitas: 2, turnos: 4, ultimoTurno: 30, ultimaVisita: 25, apelido: 'amigo', resumo: 'Voltou com o pão', improvisos: ['Faz pão'], assuntos: ['padaria'], lembrancas: [{ estado: 'cumprida', privada: true, mencionadaEm: 4 }] })
    expect(a.conversas).toMatchObject([{ fim: 30, turnos: 3, progresso: ['de.lex.Brot', 'de.lex.Kaffee'], revisar: ['de.lex.Milch'] }])
    const anterior = structuredClone(a)
    juntarPartidas(a, b)
    expect(a).toEqual(anterior)
  })
})
