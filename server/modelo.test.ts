// Chamada ao modelo (07/12): o prefixo estável vai em dois blocos com cache. O primeiro (regras do idioma) é
// idêntico para todos os moradores, então o cache dele vale de um morador para o outro; o segundo é a ficha.
import type Anthropic from '@anthropic-ai/sdk'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { PRECO_HAIKU_55 } from '../src/core/conversa/resposta.ts'
import type { Contexto, PedidoTurno } from '../src/core/conversa/tipos.ts'
import { partidaVazia, processarTurno, sanitizarDetalheLocal, type ChamadaModelo, type FalhaModelo } from '../src/core/conversa/turno.ts'
import {
  criarAssistenteModelo, criarControleOrcamento, criarModelo,
  ESFORCO_PADRAO_ASSISTENTE, ESFORCO_PADRAO_CONVERSA,
  gastoNoLog, resolverEsforco, resolverTetoUsd, sistema, somarCustoPorCenaNoLog,
  TETO_PADRAO_ASSISTENTE_USD_DIA, TETO_PADRAO_CONVERSA_USD_DIA,
  type PedidoAssistenteLlm,
} from './modelo.ts'
import { subir } from './teste-api.ts'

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

  it('com aoFala usa streaming e avisa a cada balão novo, sem repetir (#1050)', async () => {
    const texto = '{"analise":"quer cumprimentar","fala":[{"orig":"Hallo!","rom":"","pt":"Oi!"},{"orig":"Na?","rom":"","pt":"E aí?"}],"sentido":"cumprimentou","resolveu":[]}'
    const cliente = { messages: { stream: () => {
      const ouvintes: ((d: string, s: string) => void)[] = []
      return {
        on(ev: string, fn: (d: string, s: string) => void) { if (ev === 'text') ouvintes.push(fn); return this },
        async finalMessage() {
          let snap = ''
          for (let i = 0; i < texto.length; i += 7) { const d = texto.slice(i, i + 7); snap += d; ouvintes.forEach(f => f(d, snap)) }
          return { model: 'teste', stop_reason: 'end_turn', content: [{ type: 'text', text: texto }], usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }
        },
      }
    } } } as unknown as Anthropic
    const modelo = criarModelo({ modelo: 'claude-opus-5-5', raciocinio: false, pensamento: 'omitir', maxTokens: 1200, precos: PRECO_HAIKU_55, registrar: () => undefined, podeGastar: () => true, gastou: () => undefined }, cliente)
    const avisos: unknown[] = []
    const r = await modelo(chamada('nico'), { aoFala: f => avisos.push(f) })
    expect(avisos).toEqual([[{ orig: 'Hallo!', rom: '', pt: 'Oi!' }], [{ orig: 'Hallo!', rom: '', pt: 'Oi!' }, { orig: 'Na?', rom: '', pt: 'E aí?' }]])
    expect(r!.r.fala[0].orig).toBe('Hallo!')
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
      JSON.stringify({ t: 8, vozCaracteres: 20, custoUsd: 99 }),
      JSON.stringify({ t: 9, tipo: 'turno-local', custoUsd: 99 }),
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

const pedidoTurnoFreiburg = (id: string, entrada = 'Hallo!'): PedidoTurno => ({
  turno: id,
  cidade: 'freiburg',
  npc: 'nico',
  entrada,
  nivel: 'A1',
  hora: 10,
  tJogo: 1,
  dinheiro: 500,
  missao: '',
  revisar: [],
  camadas: { rom: true, pt: true },
  sugestoesMostradas: [],
})

const cfgTeste = (over: Partial<Parameters<typeof criarModelo>[0]> = {}) => ({
  modelo: 'claude-opus-5-5',
  raciocinio: false,
  pensamento: 'omitir' as const,
  maxTokens: 1200,
  precos: PRECO_HAIKU_55,
  registrar: () => undefined,
  podeGastar: () => true,
  gastou: () => undefined,
  ...over,
})

// Monta valores fictícios em tempo de execução para exercitar a redação sem gravar literais sensíveis no código-fonte.
const montarCredencialFicticia = (...partes: string[]) => partes.join('-')
const montarCabecalho = (nome: string, valor: string) => `${nome}: ${valor}`
const NOME_CAB_CHAVE = ['x', 'api', 'key'].join('-')
const NOME_CAB_AUTH = 'Authorization'
const ESQUEMA_PORTADOR = 'Bearer'

describe('rastreamento e log do motivo do modo local (#921)', () => {
  it('sanitizarDetalheLocal remove chaves/tokens, mantém só [\\w.:-] e limita a 64 caracteres', () => {
    const credHifen = montarCredencialFicticia('sk', 'demo', '0001')
    const credSublinhado = ['sk', 'demo02'].join('_')
    const valorPortador = 'exemplo01.parte.final'
    const cabAuth = montarCabecalho(NOME_CAB_AUTH, `${ESQUEMA_PORTADOR} exemplo02`)
    const jsonCab = JSON.stringify({
      [NOME_CAB_CHAVE]: 'valor01',
      authorization: `${ESQUEMA_PORTADOR} valor02`,
    })
    const mista = [
      'erro',
      credHifen,
      `${ESQUEMA_PORTADOR} ${valorPortador}`,
      montarCabecalho(NOME_CAB_CHAVE, credSublinhado),
      'falha!',
    ].join(' ')

    expect(sanitizarDetalheLocal(undefined)).toBeUndefined()
    expect(sanitizarDetalheLocal('')).toBeUndefined()
    expect(sanitizarDetalheLocal('sem-chave')).toBe('sem-chave')
    expect(sanitizarDetalheLocal('teto-diario')).toBe('teto-diario')
    expect(sanitizarDetalheLocal('v1.2:erro_503-api')).toBe('v1.2:erro_503-api')
    expect(sanitizarDetalheLocal(credHifen)).toBeUndefined()
    expect(sanitizarDetalheLocal(credSublinhado)).toBeUndefined()
    expect(sanitizarDetalheLocal(`${ESQUEMA_PORTADOR} ${valorPortador}`)).toBeUndefined()
    expect(sanitizarDetalheLocal(cabAuth)).toBeUndefined()
    expect(sanitizarDetalheLocal(jsonCab)).toBeUndefined()
    expect(sanitizarDetalheLocal(mista)).toBe('erro-falha')
    const longo = sanitizarDetalheLocal('a'.repeat(100))
    expect(longo).toHaveLength(64)
    expect(longo).toMatch(/^[\w.:-]{1,64}$/)
  })

  it('reporta os 5 motivos de provedor (sem-chave, teto-diario, resposta-invalida, abortado, erro-api) e propaga em processarTurno', async () => {
    const depsBase = {
      fichas: FICHAS.freiburg,
      percurso: PERCURSOS.de,
      itens: CURRICULOS.de.itens,
      agora: Date.UTC(2026, 11, 9, 10),
    }

    // 1. sem-chave (null e undefined)
    for (const clienteAusente of [null, undefined] as const) {
      const logs: Record<string, unknown>[] = []
      const falhas: FalhaModelo[] = []
      const modelo = criarModelo(cfgTeste({ registrar: l => logs.push(l) }), clienteAusente)
      expect(await modelo({ ...chamada('nico'), aoFalhar: f => falhas.push(f) })).toBeNull()
      expect(falhas).toEqual([{ motivoLocal: 'provedor', detalheLocal: 'sem-chave' }])
      expect(logs).toEqual([{ npc: 'nico', esforco: 'medium', erro: 'sem-chave' }])

      const res = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-sem-chave-1'), { ...depsBase, modelo })
      expect(res.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
    }

    // 2. teto-diario
    {
      const logs: Record<string, unknown>[] = []
      const cliente = { messages: { create: async () => { throw new Error('não deveria chamar') } } } as unknown as Anthropic
      const modelo = criarModelo(cfgTeste({ podeGastar: () => false, registrar: l => logs.push(l) }), cliente)
      const res = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-teto-diario-1'), { ...depsBase, modelo })
      expect(res.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'teto-diario' })
      expect(logs.at(-1)).toMatchObject({ npc: 'nico', esforco: 'medium', erro: 'teto-diario' })
    }

    // 3. resposta-invalida (refusal e JSON inválido)
    for (const resp of [
      { model: 'claude-opus-5-5', stop_reason: 'refusal', content: [{ type: 'text', text: '{"fala":[{"orig":"Hallo","rom":"","pt":"Oi"}]}' }], usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
      { model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'nao-e-json' }], usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
    ]) {
      const cliente = { messages: { create: async () => resp } } as unknown as Anthropic
      const modelo = criarModelo(cfgTeste(), cliente)
      const res = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-resp-inv-1'), { ...depsBase, modelo })
      expect(res.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'resposta-invalida' })
    }

    // 4. abortado (sinal pré-abortado, AbortError, APIUserAbortError e DOMException)
    {
      const ac = new AbortController()
      ac.abort()
      const logs: Record<string, unknown>[] = []
      const falhas: FalhaModelo[] = []
      const cliente = { messages: { create: async () => { throw new Error('não deveria chamar') } } } as unknown as Anthropic
      const modelo = criarModelo(cfgTeste({ registrar: l => logs.push(l) }), cliente)
      expect(await modelo({ ...chamada('nico'), signal: ac.signal, aoFalhar: f => falhas.push(f) })).toBeNull()
      expect(falhas).toEqual([{ motivoLocal: 'provedor', detalheLocal: 'abortado' }])
      expect(logs.at(-1)).toMatchObject({ npc: 'nico', erro: 'abortado', latenciaMs: 0 })
    }
    for (const [rotulo, fabricaErro] of [
      ['AbortError', () => { const err = new Error('cancelado'); err.name = 'AbortError'; return err }],
      ['APIUserAbortError', () => { const err = new Error('cancelado'); err.name = 'APIUserAbortError'; return err }],
      ['DOMException', () => new DOMException('cancelado', 'AbortError')],
    ] as const) {
      const cliente = {
        messages: {
          create: async () => { throw fabricaErro() },
        },
      } as unknown as Anthropic
      const modelo = criarModelo(cfgTeste(), cliente)
      const res = await processarTurno(partidaVazia(), pedidoTurnoFreiburg(`t-abort-${rotulo}`), { ...depsBase, modelo })
      expect(res.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'abortado' })
    }

    // 5. erro-api (sem vazar chave nem cabeçalhos sensíveis)
    {
      const logs: Record<string, unknown>[] = []
      const credPrincipal = montarCredencialFicticia('sk', 'demo', 'principal01')
      const credSecundaria = montarCredencialFicticia('sk', 'demo', 'secundaria02')
      const portadorFicticio = 'portador03'
      const msgErro = [
        '500 falha',
        credPrincipal,
        montarCabecalho(NOME_CAB_AUTH, `${ESQUEMA_PORTADOR} ${portadorFicticio}`),
        JSON.stringify({ [NOME_CAB_CHAVE]: credSecundaria }),
      ].join(' ')
      const cliente = {
        messages: {
          create: async () => { throw new Error(msgErro) },
        },
      } as unknown as Anthropic
      const modelo = criarModelo(cfgTeste({ registrar: l => logs.push(l) }), cliente)
      const res = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-erro-api-1'), { ...depsBase, modelo })
      expect(res.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
      const dump = JSON.stringify({ res, logs })
      expect(dump).not.toContain('principal01')
      expect(dump).not.toContain(credPrincipal)
      expect(dump).not.toContain(portadorFicticio)
      expect(dump).not.toContain(credSecundaria)
    }
  })

  it('mantém 100% de compatibilidade com mock legado modelo: async () => null e trata exceções lançadas pelo modelo', async () => {
    const depsBase = {
      fichas: FICHAS.freiburg,
      percurso: PERCURSOS.de,
      itens: CURRICULOS.de.itens,
      agora: Date.UTC(2026, 11, 9, 10),
    }

    const rNull = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-legado-null-1'), {
      ...depsBase,
      modelo: async () => null,
    })
    expect(rNull.metricas.origem).toBe('local')
    expect(rNull.metricas.motivoLocal).toBeUndefined()
    expect(rNull.metricas.detalheLocal).toBeUndefined()

    const credFicticia = montarCredencialFicticia('sk', 'demo', 'oculto04')
    const rThrow = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-legado-throw-1'), {
      ...depsBase,
      modelo: async () => { throw new Error(`falha ${credFicticia}`) },
    })
    expect(rThrow.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
    expect(JSON.stringify(rThrow)).not.toContain('oculto04')

    const rSyncThrow = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-legado-sync-throw-1'), {
      ...depsBase,
      modelo: () => { throw new Error(`falha sincrona ${credFicticia}`) },
    })
    expect(rSyncThrow.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
    expect(JSON.stringify(rSyncThrow)).not.toContain('oculto04')

    const rLocalSanitizado = await processarTurno(partidaVazia(), pedidoTurnoFreiburg('t-local-sanit-1'), {
      ...depsBase,
      modelo: async () => ({
        r: {
          fala: [{ orig: 'Hallo!', rom: '', pt: 'Oi!' }],
          sentido: '', entendeu: true, reformulacao: [], ensino: [], correcao: [], sugestoes: [],
          lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '',
          acao: 'nenhuma', item: '',
        },
        m: {
          modelo: 'local', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0,
          origem: 'local', motivoLocal: 'provedor', detalheLocal: credFicticia,
        },
      }),
    })
    expect(rLocalSanitizado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor' })
    expect(rLocalSanitizado.metricas.detalheLocal).toBeUndefined()
    expect(JSON.stringify(rLocalSanitizado)).not.toContain('oculto04')
  })

  it('POST /conversa/turno sem chave grava turno-local uma única vez (idempotência)', async () => {
    const logs: Record<string, unknown>[] = []
    const registrar = (l: Record<string, unknown>) => logs.push(l)
    const ap = (await subir({
      modelo: criarModelo(cfgTeste({ registrar }), null),
      info: { apiConfigurada: false },
      registrar,
    }))()
    expect((await ap('POST', '/conta', { aparelho: 'teste' })).status).toBe(200)

    const r1 = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-semchave-1', 'Hallo'))
    expect(r1.status).toBe(200)
    expect(r1.corpo.resultado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
    expect(logs.filter(l => l.tipo === 'turno-local')).toEqual([
      { tipo: 'turno-local', cidade: 'freiburg', morador: 'nico', motivoLocal: 'provedor', detalheLocal: 'sem-chave' },
    ])

    const r2 = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-semchave-1', 'Hallo'))
    expect(r2.status).toBe(200)
    expect(r2.corpo.resultado.repetido).toBe(true)
    expect(logs.filter(l => l.tipo === 'turno-local')).toHaveLength(1)

    const rLimiteReal = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-semchave-limite-2', 'Wo kann man in Freiburg gut essen?'))
    expect(rLimiteReal.status).toBe(200)
    expect(rLimiteReal.corpo.resultado.resposta.limiteLocal).toBe(true)
    expect(rLimiteReal.corpo.resultado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
    expect(logs.filter(l => l.tipo === 'turno-local').at(-1)).toEqual({
      tipo: 'turno-local', cidade: 'freiburg', morador: 'nico', motivoLocal: 'provedor', detalheLocal: 'sem-chave', limiteLocal: true,
    })
  })

  it('POST /conversa/turno em erro-api registra turno-local e não vaza chaves no JSON nem no log', async () => {
    const logs: Record<string, unknown>[] = []
    const registrar = (l: Record<string, unknown>) => logs.push(l)
    const credHttp = montarCredencialFicticia('sk', 'demo', 'http05')
    const portadorHttp = 'portador06'
    const msgErro = [
      '401 invalid',
      montarCabecalho(NOME_CAB_CHAVE, credHttp),
      `${ESQUEMA_PORTADOR} ${portadorHttp}`,
    ].join(' ')
    const cliente = {
      messages: {
        create: async () => { throw new Error(msgErro) },
      },
    } as unknown as Anthropic
    const ap = (await subir({
      modelo: criarModelo(cfgTeste({ registrar }), cliente),
      info: { apiConfigurada: true },
      registrar,
    }))()
    await ap('POST', '/conta', { aparelho: 'teste' })

    const r = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-erroapi-1', 'Hallo'))
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
    expect(logs.filter(l => l.tipo === 'turno-local')).toEqual([
      { tipo: 'turno-local', cidade: 'freiburg', morador: 'nico', motivoLocal: 'provedor', detalheLocal: 'erro-api' },
    ])
    const dump = JSON.stringify({ corpo: r.corpo, logs })
    expect(dump).not.toContain('http05')
    expect(dump).not.toContain(credHttp)
    expect(dump).not.toContain(portadorHttp)
  })

  it('POST /conversa/turno com mock legado async () => null usa indisponivel quando apiConfigurada !== false', async () => {
    const logs: Record<string, unknown>[] = []
    const ap = (await subir({
      modelo: async () => null,
      info: { apiConfigurada: true },
      registrar: l => logs.push(l),
    }))()
    await ap('POST', '/conta', { aparelho: 'teste' })

    const r = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-legado-1', 'Hallo'))
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'indisponivel' })
    expect(logs.filter(l => l.tipo === 'turno-local')).toEqual([
      { tipo: 'turno-local', cidade: 'freiburg', morador: 'nico', motivoLocal: 'provedor', detalheLocal: 'indisponivel' },
    ])
  })

  it('POST /conversa/turno com mock legado async () => null usa sem-chave quando apiConfigurada === false', async () => {
    const logs: Record<string, unknown>[] = []
    const ap = (await subir({
      modelo: async () => null,
      info: { apiConfigurada: false },
      registrar: l => logs.push(l),
    }))()
    await ap('POST', '/conta', { aparelho: 'teste' })

    const r = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-legado-2', 'Hallo'))
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
    expect(logs.filter(l => l.tipo === 'turno-local')).toEqual([
      { tipo: 'turno-local', cidade: 'freiburg', morador: 'nico', motivoLocal: 'provedor', detalheLocal: 'sem-chave' },
    ])
  })

  it('POST /conversa/turno propaga limiteLocal no log turno-local e não grava turno-local quando origem é api', async () => {
    const logs: Record<string, unknown>[] = []
    let chamadaNum = 0
    const ap = (await subir({
      modelo: async c => {
        chamadaNum++
        if (chamadaNum === 1) {
          return {
            r: {
              fala: [{ orig: 'Gerade bin ich beschäftigt.', rom: '', pt: 'Agora estou ocupado.' }],
              sentido: '', entendeu: true, reformulacao: [], ensino: [], correcao: [], sugestoes: [],
              lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '',
              acao: 'nenhuma', item: '', limiteLocal: true,
            },
            m: {
              modelo: 'local', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0,
              origem: 'local', motivoLocal: 'provedor', detalheLocal: 'teto-diario',
            },
          }
        }
        // A pergunta pendente entra uma vez como entrada, nunca também no histórico enviado ao modelo.
        expect(c.historico).toEqual([])
        return {
          r: {
            fala: [{ orig: 'Hallo!', rom: '', pt: 'Oi!' }],
            sentido: 'cumprimento', entendeu: true, reformulacao: [], ensino: [], correcao: [], sugestoes: [],
            lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'saudacao',
            acao: 'nenhuma', item: '',
          },
          m: {
            modelo: 'claude-opus-5-5', latenciaMs: 12, entrada: 10, saida: 5, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.001,
            origem: 'api',
          },
        }
      },
      info: { apiConfigurada: true },
      registrar: l => logs.push(l),
    }))()
    await ap('POST', '/conta', { aparelho: 'teste' })

    const rLocal = await ap('POST', '/conversa/turno', pedidoTurnoFreiburg('t-http-limite-1', 'Hallo'))
    expect(rLocal.status).toBe(200)
    expect(rLocal.corpo.resultado.resposta.limiteLocal).toBe(true)

    const pedRetoma = { ...pedidoTurnoFreiburg('t-http-api-2', 'Hallo'), retoma: 't-http-limite-1' }
    const rApi = await ap('POST', '/conversa/turno', pedRetoma)
    expect(rApi.status).toBe(200)
    expect(rApi.corpo.resultado.metricas.origem).toBe('api')
    const p = await ap('GET', '/conta/partida')
    expect(p.corpo.partida.relacoes['freiburg:nico'].recentes).toEqual([
      { quem: 'jogador', texto: 'Hallo' }, { quem: 'npc', texto: 'Hallo!' },
    ])
    const repetido = await ap('POST', '/conversa/turno', pedRetoma)
    expect(repetido.corpo.resultado.repetido).toBe(true)
    expect(chamadaNum).toBe(2)
    expect(logs.filter(l => l.tipo === 'turno-local')).toEqual([
      { tipo: 'turno-local', cidade: 'freiburg', morador: 'nico', motivoLocal: 'provedor', detalheLocal: 'teto-diario', limiteLocal: true },
    ])
  })
})
