// Chamada ao modelo (07/12): o prefixo estável vai em dois blocos com cache. O primeiro (regras do idioma) é
// idêntico para todos os moradores, então o cache dele vale de um morador para o outro; o segundo é a ficha.
import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import { fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { PRECO_HAIKU_55 } from '../src/core/conversa/resposta.ts'
import type { Contexto } from '../src/core/conversa/tipos.ts'
import type { ChamadaModelo } from '../src/core/conversa/turno.ts'
import { criarModelo, sistema, somarCustoPorCenaNoLog } from './modelo.ts'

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

  it('registra pauta e fase no log JSONL quando presentes no contexto e omite quando ausentes', async () => {
    const linhas: Record<string, unknown>[] = []
    const cliente = { messages: { create: async () => ({
      model: 'claude-opus-5-5', stop_reason: 'end_turn',
      content: [{ type: 'text', text: '{"fala":[{"orig":"Can I help?","rom":"","pt":"Posso ajudar?"}]}' }],
      usage: { input_tokens: 120, output_tokens: 45, cache_creation_input_tokens: 0, cache_read_input_tokens: 2000 },
    }) } } as unknown as Anthropic
    const modelo = criarModelo({
      modelo: 'claude-opus-5-5', raciocinio: false, pensamento: 'omitir', maxTokens: 1200, precos: PRECO_HAIKU_55,
      registrar: l => { linhas.push(l) }, podeGastar: () => true, gastou: () => undefined,
    }, cliente)

    // Sem pauta: não acrescenta `pauta` nem `fase`
    await modelo(chamada('nico'))
    expect('pauta' in linhas[0]).toBe(false)
    expect('fase' in linhas[0]).toBe(false)

    // Com pauta e fase no contexto: registra ambos ao lado de `npc` e `custoUsd`
    await modelo({
      ...chamada('nico'),
      contexto: { ...contexto, pauta: { id: 'dublin-mala-ciaran', funcao: 'mala perdida' }, fase: 2 },
    })
    expect(linhas[1]).toMatchObject({ npc: 'nico', pauta: 'dublin-mala-ciaran', fase: 2, ok: true })
    expect(typeof linhas[1].custoUsd).toBe('number')
  })

  it('somarCustoPorCenaNoLog soma custoUsd por cena (pauta → conversa → npc) e ignora ruído do JSONL', () => {
    const linhas = [
      '',
      '{invalido',
      JSON.stringify({ t: 1, npc: 'ciaran', vozCaracteres: 42 }),
      JSON.stringify({ t: 2, npc: 'ciaran', pauta: 'dublin-mala', fase: 1, erro: 'teto-diario' }),
      JSON.stringify({ t: 3, npc: 'ciaran', pauta: 'dublin-mala', fase: 1, entrada: 200, saida: 80, cacheLeitura: 1000, cacheEscrita: 0, custoUsd: 0.0015 }),
      JSON.stringify({ t: 4, npc: 'ciaran', pauta: 'dublin-mala', fase: 2, entrada: 240, saida: 110, cacheLeitura: 1200, cacheEscrita: 0, custoUsd: 0.0020 }),
      JSON.stringify({ t: 5, npc: 'ciaran', pauta: 'dublin-mala', fase: 5, entrada: 260, saida: 140, cacheLeitura: 1500, cacheEscrita: 0, custoUsd: 0.0025 }),
      JSON.stringify({ t: 6, npc: 'haruto', conversa: 'haruto-1', entrada: 100, saida: 50, cacheLeitura: 500, cacheEscrita: 0, custoUsd: 0.0008 }),
      JSON.stringify({ t: 7, npc: 'hug', entrada: 90, saida: 40, cacheLeitura: 400, cacheEscrita: 0, custoUsd: 0.0004 }),
    ]
    const res = somarCustoPorCenaNoLog(linhas)
    expect(res.totalTurnos).toBe(5)
    expect(res.totalUsd).toBe(0.0072)
    expect(res.porCena['dublin-mala']).toEqual({
      cena: 'dublin-mala',
      pauta: 'dublin-mala',
      npc: 'ciaran',
      turnos: 3,
      custoUsd: 0.006,
      entrada: 700,
      saida: 330,
      cacheLeitura: 3700,
      cacheEscrita: 0,
      fases: [1, 2, 5],
    })
    expect(res.porCena['haruto-1']).toMatchObject({ cena: 'haruto-1', conversa: 'haruto-1', npc: 'haruto', turnos: 1, custoUsd: 0.0008 })
    expect(res.porCena.hug).toMatchObject({ cena: 'hug', npc: 'hug', turnos: 1, custoUsd: 0.0004 })
    expect(res.cenas.map(c => c.cena)).toEqual(['dublin-mala', 'haruto-1', 'hug'])
  })
})
