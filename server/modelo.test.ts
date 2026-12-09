// Chamada ao modelo (07/12): o prefixo estável vai em dois blocos com cache. O primeiro (regras do idioma) é
// idêntico para todos os moradores, então o cache dele vale de um morador para o outro; o segundo é a ficha.
import type Anthropic from '@anthropic-ai/sdk'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import { fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { PRECO_HAIKU_55 } from '../src/core/conversa/resposta.ts'
import type { Contexto } from '../src/core/conversa/tipos.ts'
import type { ChamadaModelo } from '../src/core/conversa/turno.ts'
import {
  criarAssistenteModelo, criarControleOrcamento, criarModelo,
  ESFORCO_PADRAO_ASSISTENTE, ESFORCO_PADRAO_CONVERSA,
  gastoNoLog, resolverEsforco, resolverTetoUsd, sistema,
  TETO_PADRAO_ASSISTENTE_USD_DIA, TETO_PADRAO_CONVERSA_USD_DIA,
  type ConfigModelo, type PedidoAssistenteLlm,
} from './modelo.ts'
import { subir } from './teste-api.ts'
import type { FalhaModelo } from '../src/core/conversa/turno.ts'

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

const temps: string[] = []
afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true })
})

const pedidoAssistenteTraduzir = (): PedidoAssistenteLlm => ({
  acao: 'traduzir',
  texto: 'bom dia, um café por favor',
  langAlvo: 'de',
  nivel: 'A1',
  idiomaOrigem: 'pt',
  simplificar: false,
  contexto: { ficha: FICHAS.freiburg.nico, npcId: 'nico', npcNome: FICHAS.freiburg.nico.nome, cidade: 'freiburg', itens: [] },
})

describe('orçamento e esforço separados entre conversa e assistente (#833)', () => {
  it('resolve padrões distintos (conversa: medium / US$ 10; assistente: low / US$ 3) e aceita overrides por env', () => {
    expect(ESFORCO_PADRAO_CONVERSA).toBe('medium')
    expect(ESFORCO_PADRAO_ASSISTENTE).toBe('low')
    expect(TETO_PADRAO_CONVERSA_USD_DIA).toBe(10)
    expect(TETO_PADRAO_ASSISTENTE_USD_DIA).toBe(3)

    expect(resolverEsforco(undefined, ESFORCO_PADRAO_CONVERSA)).toBe('medium')
    expect(resolverEsforco('high', ESFORCO_PADRAO_CONVERSA)).toBe('high')
    expect(resolverEsforco('invalido', ESFORCO_PADRAO_ASSISTENTE)).toBe('low')

    expect(resolverTetoUsd(undefined, TETO_PADRAO_CONVERSA_USD_DIA)).toBe(10)
    expect(resolverTetoUsd('', TETO_PADRAO_ASSISTENTE_USD_DIA)).toBe(3)
    expect(resolverTetoUsd('15.5', TETO_PADRAO_CONVERSA_USD_DIA)).toBe(15.5)
    expect(resolverTetoUsd('0', TETO_PADRAO_ASSISTENTE_USD_DIA)).toBe(0)
    expect(resolverTetoUsd('-2', TETO_PADRAO_CONVERSA_USD_DIA)).toBe(10)
    expect(resolverTetoUsd('NaN', TETO_PADRAO_ASSISTENTE_USD_DIA)).toBe(3)
  })

  it('lê gastoNoLog separadamente por escopo no JSONL ignorando áudio/TTS/STT e linhas inválidas', () => {
    const dir = mkdtempSync(join(tmpdir(), 'jogo-orcamento-'))
    temps.push(dir)
    const dia = '2026-12-08'
    writeFileSync(join(dir, `${dia}.jsonl`), [
      JSON.stringify({ t: 1, npc: 'hug', custoUsd: 0.45, ok: true }),
      JSON.stringify({ t: 2, npc: 'nico', custoUsd: 0.55, ok: true }),
      JSON.stringify({ t: 3, assistente: 'traduzir', npc: 'hug', custoUsd: 1.2, ok: true }),
      JSON.stringify({ t: 4, assistente: 'ideias', npc: 'nico', custoUsd: 2.1, ok: true }),
      JSON.stringify({ t: 5, tipo: 'tts', voiceId: 'v1', chars: 50, custoUsd: 99, ok: true }),
      JSON.stringify({ t: 6, tipo: 'stt', modelo: 'scribe_v1', custoUsd: 99, ok: true }),
      JSON.stringify({ t: 7, voz: 'v1', vozCaracteres: 20, custoUsd: 99 }),
      'linha-corrompida',
    ].join('\n') + '\n')

    expect(gastoNoLog(dir, dia, 'conversa')).toBeCloseTo(1.0, 6)
    expect(gastoNoLog(dir, dia, 'assistente')).toBeCloseTo(3.3, 6)
    expect(gastoNoLog(dir, '2026-12-09', 'conversa')).toBe(0)
  })

  it('estourar ASSISTENTE_TETO_USD_DIA não bloqueia criarModelo; estourar CONVERSA_TETO_USD_DIA bloqueia apenas a conversa', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'jogo-teto-isolado-'))
    temps.push(dir)
    const dia = '2026-12-08'
    // Assistente já estourou US$ 3,00 no log do dia; conversa gastou só US$ 0,50 (teto US$ 10,00).
    writeFileSync(join(dir, `${dia}.jsonl`), [
      JSON.stringify({ t: 1, npc: 'nico', custoUsd: 0.5, ok: true }),
      JSON.stringify({ t: 2, assistente: 'traduzir', npc: 'nico', custoUsd: 3.1, ok: true }),
    ].join('\n') + '\n')

    let diaAtual = dia
    const hoje = () => diaAtual
    const orcConversa = criarControleOrcamento({
      tetoUsdDia: TETO_PADRAO_CONVERSA_USD_DIA,
      diaInicial: diaAtual,
      gastoInicial: gastoNoLog(dir, diaAtual, 'conversa'),
      hoje,
    })
    const orcAssistente = criarControleOrcamento({
      tetoUsdDia: TETO_PADRAO_ASSISTENTE_USD_DIA,
      diaInicial: diaAtual,
      gastoInicial: gastoNoLog(dir, diaAtual, 'assistente'),
      hoje,
    })

    const logs: Record<string, unknown>[] = []
    const esforcosEnviados: string[] = []
    const cliente = {
      messages: {
        create: async (p: Anthropic.MessageCreateParamsNonStreaming) => {
          esforcosEnviados.push((p.output_config as { effort?: string } | undefined)?.effort ?? '')
          const ehAssistente = Array.isArray(p.system) && p.system.length === 1
          const text = ehAssistente
            ? JSON.stringify({ fala: { orig: 'Guten Morgen, einen Kaffee bitte.', rom: '', pt: 'Bom dia, um café por favor.' }, notas: [] })
            : JSON.stringify({ fala: [{ orig: 'Guten Morgen!', rom: '', pt: 'Bom dia!' }] })
          return {
            model: 'claude-opus-5-5',
            stop_reason: 'end_turn',
            content: [{ type: 'text', text }],
            usage: { input_tokens: 100, output_tokens: 40, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
          }
        },
      },
    } as unknown as Anthropic

    const modelo = criarModelo({
      modelo: 'claude-opus-5-5', raciocinio: false, maxTokens: 1200, precos: PRECO_HAIKU_55,
      registrar: l => logs.push(l),
      podeGastar: () => orcConversa.podeGastar(),
      gastou: u => orcConversa.gastou(u),
    }, cliente)
    const assistente = criarAssistenteModelo({
      modelo: 'claude-opus-5-5', raciocinio: false, maxTokens: 1200, precos: PRECO_HAIKU_55,
      registrar: l => logs.push(l),
      podeGastar: () => orcAssistente.podeGastar(),
      gastou: u => orcAssistente.gastou(u),
    }, cliente)

    // 1. Assistente está acima do teto -> devolve null com teto-diario; conversa segue indo à API com effort='medium'.
    expect(await assistente(pedidoAssistenteTraduzir())).toBeNull()
    expect(logs.at(-1)).toMatchObject({ assistente: 'traduzir', erro: 'teto-diario', esforco: 'low' })

    const rConv = await modelo(chamada('nico'))
    expect(rConv).not.toBeNull()
    expect(esforcosEnviados).toEqual(['medium'])
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', ok: true, esforco: 'medium' })

    // 2. Ao virar o dia, o assistente volta a funcionar com effort='low'.
    diaAtual = '2026-12-09'
    const rAss = await assistente(pedidoAssistenteTraduzir())
    expect(rAss).not.toBeNull()
    expect(esforcosEnviados).toEqual(['medium', 'low'])
    expect(logs.at(-1)).toMatchObject({ assistente: 'traduzir', ok: true, esforco: 'low' })

    // 3. Estourar CONVERSA_TETO_USD_DIA bloqueia apenas a conversa (assistente continua livre).
    orcConversa.gastou(TETO_PADRAO_CONVERSA_USD_DIA)
    expect(await modelo(chamada('nico'))).toBeNull()
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', erro: 'teto-diario', esforco: 'medium' })
    expect(logs.at(-1)).not.toHaveProperty('assistente')

    const rAssLivre = await assistente(pedidoAssistenteTraduzir())
    expect(rAssLivre).not.toBeNull()
    expect(logs.at(-1)).toMatchObject({ assistente: 'traduzir', ok: true, esforco: 'low' })
  })
})

describe('motivo estruturado do modo local no provedor e POST /conversa/turno (#876)', () => {
  const cfgBase = (logs: Record<string, unknown>[], over: Partial<ConfigModelo> = {}): ConfigModelo => ({
    modelo: 'claude-opus-5-5',
    raciocinio: false,
    maxTokens: 1200,
    precos: PRECO_HAIKU_55,
    registrar: l => logs.push(l),
    podeGastar: () => true,
    gastou: () => undefined,
    ...over,
  })

  it('criarModelo propaga motivoLocal="provedor" e detalheLocal seguro para sem-chave, teto-diario, erro-api, resposta-invalida e abortado', async () => {
    const logs: Record<string, unknown>[] = []
    const capturar = async (m: ReturnType<typeof criarModelo>, signal?: AbortSignal) => {
      let falha: FalhaModelo | undefined
      const r = await m({ ...chamada('nico'), ...(signal ? { signal } : {}), aoFalhar: f => { falha = f } })
      return { r, falha }
    }

    // 1. sem-chave (cliente null)
    const mSemChave = criarModelo(cfgBase(logs), null)
    const rSemChave = await capturar(mSemChave)
    expect(rSemChave.r).toBeNull()
    expect(rSemChave.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', erro: 'sem-chave', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })

    // 2. teto-diario
    const mTeto = criarModelo(cfgBase(logs, { podeGastar: () => false }), {} as Anthropic)
    const rTeto = await capturar(mTeto)
    expect(rTeto.r).toBeNull()
    expect(rTeto.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'teto-diario' })
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', erro: 'teto-diario', motivoLocal: 'provedor', detalheLocal: 'teto-diario' })

    // 3. erro-api (nunca vaza chave/segredo no detalheLocal nem no log, inclusive tokens terminados em = ou /)
    const clienteErro = {
      messages: { create: async () => { throw new Error('500 upstream error Bearer tok.abc/123= sk-ant-segredo-123456789') } },
    } as unknown as Anthropic
    const mErro = criarModelo(cfgBase(logs), clienteErro)
    const rErro = await capturar(mErro)
    expect(rErro.r).toBeNull()
    expect(rErro.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'erro-api' })
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
    expect(String(logs.at(-1)?.erro)).not.toContain('sk-ant-segredo-123456789')
    expect(String(logs.at(-1)?.erro)).not.toContain('tok.abc/123=')

    // 4. resposta-invalida (JSON inválido e refusal)
    const clienteInvalido = {
      messages: {
        create: async () => ({
          model: 'claude-opus-5-5',
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: 'nao eh json valido' }],
          usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
        }),
      },
    } as unknown as Anthropic
    const mInvalido = criarModelo(cfgBase(logs), clienteInvalido)
    const rInvalido = await capturar(mInvalido)
    expect(rInvalido.r).toBeNull()
    expect(rInvalido.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'resposta-invalida' })
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', ok: false, motivoLocal: 'provedor', detalheLocal: 'resposta-invalida' })
    expect(logs.at(-1)).not.toHaveProperty('erro')

    const clienteRecusa = {
      messages: {
        create: async () => ({
          model: 'claude-opus-5-5',
          stop_reason: 'refusal',
          content: [{ type: 'text', text: '{"fala":[{"orig":"Hallo!","rom":"","pt":"Oi!"}]}' }],
          usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
        }),
      },
    } as unknown as Anthropic
    const rRecusa = await capturar(criarModelo(cfgBase(logs), clienteRecusa))
    expect(rRecusa.r).toBeNull()
    expect(rRecusa.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'resposta-invalida' })

    // 5. abortado (antes da chamada e durante chamada em voo)
    const ac = new AbortController()
    ac.abort()
    const rAbort = await capturar(mSemChave, ac.signal)
    expect(rAbort.r).toBeNull()
    expect(rAbort.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'abortado' })
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', erro: 'abortado', motivoLocal: 'provedor', detalheLocal: 'abortado' })

    const clienteAbortVoo = {
      messages: { create: async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e } },
    } as unknown as Anthropic
    const rAbortVoo = await capturar(criarModelo(cfgBase(logs), clienteAbortVoo))
    expect(rAbortVoo.r).toBeNull()
    expect(rAbortVoo.falha).toEqual({ motivoLocal: 'provedor', detalheLocal: 'abortado' })
    expect(logs.at(-1)).toMatchObject({ npc: 'nico', erro: 'abortado', motivoLocal: 'provedor', detalheLocal: 'abortado' })
  })

  const casosTurnoProvedor: {
    nome: 'sem-chave' | 'teto-diario' | 'erro-api' | 'resposta-invalida'
    montar: (logsModelo: Record<string, unknown>[]) => ReturnType<typeof criarModelo>
  }[] = [
    { nome: 'sem-chave', montar: l => criarModelo(cfgBase(l), null) },
    { nome: 'teto-diario', montar: l => criarModelo(cfgBase(l, { podeGastar: () => false }), {} as Anthropic) },
    {
      nome: 'erro-api',
      montar: l => criarModelo(cfgBase(l), {
        messages: { create: async () => { throw new Error('503 overloaded api_key=sk-ant-segredo-xyz999') } },
      } as unknown as Anthropic),
    },
    {
      nome: 'resposta-invalida',
      montar: l => criarModelo(cfgBase(l), {
        messages: {
          create: async () => ({
            model: 'claude-opus-5-5',
            stop_reason: 'end_turn',
            content: [{ type: 'text', text: '{quebrado' }],
            usage: { input_tokens: 12, output_tokens: 4, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
          }),
        },
      } as unknown as Anthropic),
    },
  ]

  it.each(casosTurnoProvedor)('POST /conversa/turno propaga motivoLocal="provedor" e detalheLocal="$nome" com log seguro', async caso => {
    const logsModelo: Record<string, unknown>[] = []
    const logsApp: Record<string, unknown>[] = []
    const ap = (await subir({ modelo: caso.montar(logsModelo), registrar: l => logsApp.push(l) }))()
    expect((await ap('POST', '/conta', { aparelho: 'mac' })).status).toBe(200)
    const r = await ap('POST', '/conversa/turno', {
      turno: `t-prov-${caso.nome}`,
      cidade: 'dublin',
      npc: 'maeve',
      entrada: 'Yes, I love it! What can you tell me about these monks?',
      nivel: 'A1',
      hora: 10,
      tJogo: 1,
      dinheiro: 1000,
    })
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas).toMatchObject({
      origem: 'local',
      motivoLocal: 'provedor',
      detalheLocal: caso.nome,
    })
    expect(r.corpo.resultado.resposta.limiteLocal).toBe(true)
    const sugTxt = (r.corpo.resultado.resposta.sugestoes as { orig: string }[]).map(s => s.orig).join(' ')
    expect(sugTxt).toMatch(/manuscript|Book of Kells|library|beautiful/i)
    expect(sugTxt).not.toMatch(/my name is|i am from/i)
    expect(logsApp.at(-1)).toMatchObject({
      tipo: 'turno-local',
      cidade: 'dublin',
      morador: 'maeve',
      motivoLocal: 'provedor',
      detalheLocal: caso.nome,
      limiteLocal: true,
    })
    expect(JSON.stringify(r.corpo)).not.toContain('sk-ant-segredo')
    expect(JSON.stringify(logsApp)).not.toContain('sk-ant-segredo')
    expect(JSON.stringify(logsModelo)).not.toContain('sk-ant-segredo')
  })

  it('POST /conversa/turno mantém 100% retrocompatibilidade com mock modelo: async () => null', async () => {
    const logsApp: Record<string, unknown>[] = []
    const ap = (await subir({ modelo: async () => null, info: { apiConfigurada: false }, registrar: l => logsApp.push(l) }))()
    await ap('POST', '/conta', {})
    const r = await ap('POST', '/conversa/turno', {
      turno: 't-compat-null', cidade: 'kyoto', npc: 'haruto', entrada: 'konnichiwa', nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500,
    })
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
    expect(logsApp.at(-1)).toMatchObject({ tipo: 'turno-local', cidade: 'kyoto', morador: 'haruto', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
  })
})
