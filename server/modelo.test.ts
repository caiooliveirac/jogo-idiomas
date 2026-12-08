// Chamada ao modelo (07/12): o prefixo estável vai em dois blocos com cache. O primeiro (regras do idioma) é
// idêntico para todos os moradores, então o cache dele vale de um morador para o outro; o segundo é a ficha.
import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import { fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { PRECO_HAIKU_55 } from '../src/core/conversa/resposta.ts'
import type { Contexto } from '../src/core/conversa/tipos.ts'
import type { ChamadaModelo } from '../src/core/conversa/turno.ts'
import { criarModelo, sistema } from './modelo.ts'

const contexto: Contexto = {
  hora: 10, periodo: 'manha', nivel: 'A1',
  repertorio: { estagio: 'recem-chegado', horas: 0, domina: [], conhece: [], novidadesPorFala: 1, palavrasPorFala: 6 },
  relacao: { visitas: 1, primeiraVez: true, apelido: '', resumo: '', improvisos: [], assuntos: [], perfil: [], desde: '' },
  lembrancas: [], missao: '', unidade: null, revisar: [], erros: [],
}
const chamada = (npc: string): ChamadaModelo => ({ ficha: FICHAS.freiburg[npc], historico: [], contexto, entrada: 'Hallo' })

describe('prompt em dois blocos estáveis', () => {
  it('regras comuns primeiro, ficha depois, um ponto de cache em cada; o primeiro bloco é igual entre moradores', () => {
    const nico = sistema(chamada('nico')), hug = sistema(chamada('hug'))
    expect(nico).toHaveLength(2)
    expect(nico.every(b => b.type === 'text' && b.cache_control?.type === 'ephemeral')).toBe(true)
    expect(nico[0].text).toBe(regrasComuns('de'))
    expect(nico[0].text).toBe(hug[0].text)
    expect(nico[1].text).toBe(fichaDoMorador(FICHAS.freiburg.nico))
    expect(nico[1].text).not.toBe(hug[1].text)
    // nada do morador vaza para o bloco comum (senão o cache deixaria de valer entre eles)
    for (const f of Object.values(FICHAS.freiburg)) expect(nico[0].text).not.toContain(f.quem)
  })

  it('a chamada manda os dois blocos e pede "resolveu" no formato; resposta sem o campo continua válida', async () => {
    const pedidos: Anthropic.MessageCreateParamsNonStreaming[] = []
    const cliente = { messages: { create: async (p: Anthropic.MessageCreateParamsNonStreaming) => {
      pedidos.push(p)
      return { model: 'teste', stop_reason: 'end_turn', content: [{ type: 'text', text: '{"fala":[{"orig":"Hallo!","rom":"","pt":"Oi!"}],"resolveu":["de.can.cumprimentar"]}' }], usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 3000 } }
    } } } as unknown as Anthropic
    const modelo = criarModelo({ modelo: 'claude-opus-5-5', raciocinio: false, pensamento: 'omitir', maxTokens: 1200, precos: PRECO_HAIKU_55, registrar: () => undefined, podeGastar: () => true, gastou: () => undefined }, cliente)
    const r = await modelo(chamada('nico'))
    expect(r!.r.resolveu).toEqual(['de.can.cumprimentar'])
    expect(r!.m).toMatchObject({ origem: 'api', cacheLeitura: 3000 })
    const p = pedidos[0]
    expect(Array.isArray(p.system) && p.system.length).toBe(2)
    expect((p.output_config as unknown as { format: { schema: { required: string[] } } }).format.schema.required).toContain('resolveu')
    expect('thinking' in p).toBe(false) // Opus 5.5 não aceita desligar o raciocínio: o parâmetro é omitido
  })
})
