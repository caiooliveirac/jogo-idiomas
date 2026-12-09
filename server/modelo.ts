// Chamada ao Claude (Opus 5.5 effort low por padrão) para a fala do morador. Só no servidor: a chave nunca vai ao aparelho.
// Prefixo estável em dois blocos com cache: regras comuns do idioma (iguais para todos os moradores) e ficha.
// Contexto curto e a fala do jogador no fim.
import Anthropic from '@anthropic-ai/sdk'
import {
  lerRespostaAssistente, montarPromptAssistente,
  type PedidoAssistente, type PromptAssistente, type ResultadoAssistente,
} from '../src/core/conversa/assistente.ts'
import { ESQUEMA_RESPOSTA, contextoCurto, fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { custo, lerResposta, type Precos } from '../src/core/conversa/resposta.ts'
import type { Contexto, Metricas, RespostaNpc } from '../src/core/conversa/tipos.ts'
import type { ChamadaModelo, Modelo } from '../src/core/conversa/turno.ts'

export type ModoPensamento = 'disabled' | 'adaptive' | 'between_tools' | 'omitir'
export type EsforcoModelo = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export type ChamadaModeloComSinal = ChamadaModelo & { signal?: AbortSignal }
export type OpcoesChamadaModelo = { signal?: AbortSignal }
export type ModeloComSinal = (c: ChamadaModeloComSinal, opts?: OpcoesChamadaModelo) => Promise<{ r: RespostaNpc; m: Metricas } | null>
export type { Modelo }

export interface ConfigModelo {
  modelo: string
  /** Raciocínio desligado no piloto (resposta rápida). */
  raciocinio: boolean
  maxTokens: number
  precos: Precos
  /** Registro de cada chamada (latência, tokens, cache, custo, erro). */
  registrar(linha: Record<string, unknown>): void
  /** false = teto diário de gasto atingido: responde o modo local. */
  podeGastar(): boolean
  gastou(usd: number): void
  /** "schema" (Claude: structured outputs + thinking desligado) ou "texto" (endpoints compatíveis que não aceitam output_config). */
  formato?: 'schema' | 'texto'
  /** Esforço (structured outputs). Padrão 'low'. */
  esforco?: EsforcoModelo
  /** Força o modo de pensamento: Sonnet 5.5 recusa 'disabled' (usa 'between_tools'); Opus 5.5 não desliga ('omitir'). */
  pensamento?: ModoPensamento
}

type Msg = Anthropic.MessageParam

/** Resolve o modo de pensamento efetivo. Regra #285: Opus 5.5 não aceita `thinking: { type: 'disabled' }`, então omite. */
export function resolverPensamento(cfg: Pick<ConfigModelo, 'modelo' | 'raciocinio' | 'pensamento'>): ModoPensamento {
  if (cfg.pensamento) return cfg.pensamento
  if (/^claude-opus/i.test(cfg.modelo)) return 'omitir'
  return cfg.raciocinio ? 'adaptive' : 'disabled'
}

function pensamento(cfg: ConfigModelo): { thinking?: Anthropic.MessageCreateParamsNonStreaming['thinking'] } {
  const tipo = resolverPensamento(cfg)
  return tipo === 'omitir' ? {} : { thinking: { type: tipo } as Anthropic.MessageCreateParamsNonStreaming['thinking'] }
}

/** Histórico em papéis alternados (o primeiro precisa ser do jogador). */
export function mensagens(c: ChamadaModelo): Msg[] {
  const out: Msg[] = []
  for (const t of c.historico) {
    const role = t.quem === 'jogador' ? 'user' : 'assistant'
    if (!out.length && role === 'assistant') out.push({ role: 'user', content: '[o jogador chegou perto e ainda não disse nada]' })
    const ult = out[out.length - 1]
    if (ult && ult.role === role) ult.content = `${ult.content as string}\n${t.texto}`
    else out.push({ role, content: t.texto })
  }
  const final = `${contextoCurto(c.contexto)}\n\nJogador: ${c.entrada}`
  const ult = out[out.length - 1]
  if (ult && ult.role === 'user') ult.content = `${ult.content as string}\n${final}`
  else out.push({ role: 'user', content: final })
  // Cache do histórico: marca a última mensagem antes da atual (o prefixo cresce a cada turno).
  if (out.length >= 3) {
    const alvo = out[out.length - 2]
    alvo.content = [{ type: 'text', text: alvo.content as string, cache_control: { type: 'ephemeral' } }]
  }
  return out
}

/** Blocos de sistema: regras comuns primeiro (prefixo compartilhado entre moradores), ficha depois. */
export function sistema(c: ChamadaModelo): Anthropic.TextBlockParam[] {
  return [
    { type: 'text', text: regrasComuns(c.ficha.lang), cache_control: { type: 'ephemeral' } },
    { type: 'text', text: fichaDoMorador(c.ficha), cache_control: { type: 'ephemeral' } },
  ]
}

/** Extrai `pauta` e `fase` do contexto quando presentes (cenas-aula), para rastreamento de custo no JSONL. */
function metaAulaDoContexto(ctx: Contexto): { pauta?: string; fase?: string | number } {
  const pauta = ctx.aula?.pautaId
    ?? (typeof ctx.pauta === 'string' ? ctx.pauta : ctx.pauta?.id ?? ctx.pauta?.funcao)
  const fase = ctx.aula?.fase ?? ctx.fase
  return {
    ...(pauta ? { pauta } : {}),
    ...(fase !== undefined && fase !== '' ? { fase } : {}),
  }
}

export interface CustoCenaResumo {
  /** Chave de agrupamento (`pauta`, ou `conversa`, ou `npc`). */
  cena: string
  pauta?: string
  conversa?: string
  npc?: string
  turnos: number
  custoUsd: number
  entrada: number
  saida: number
  cacheLeitura: number
  cacheEscrita: number
  /** Fases observadas nos turnos desta cena (sem repetição, em ordem de aparição). */
  fases: (string | number)[]
}

export interface ResultadoCustoLog {
  totalUsd: number
  totalTurnos: number
  porCena: Record<string, CustoCenaResumo>
  cenas: CustoCenaResumo[]
}

const arred8 = (n: number) => Math.round(n * 1e8) / 1e8

/**
 * Soma `custoUsd` por cena diretamente a partir das linhas JSONL do log do servidor.
 * Agrupa pela primeira chave presente na linha: `pauta`, depois `conversa`, depois `npc`.
 * Ignora linhas vazias, inválidas ou sem `custoUsd` numérico (ex.: linhas de voz ou erro sem cobrança).
 */
export function somarCustoPorCenaNoLog(linhasJsonl: readonly string[]): ResultadoCustoLog {
  const porCena: Record<string, CustoCenaResumo> = {}
  let totalUsd = 0
  let totalTurnos = 0
  for (const raw of linhasJsonl) {
    const linha = raw.trim()
    if (!linha) continue
    let o: Record<string, unknown>
    try {
      const parsed = JSON.parse(linha)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue
      o = parsed as Record<string, unknown>
    } catch {
      continue
    }
    const usd = typeof o.custoUsd === 'number' && Number.isFinite(o.custoUsd) ? o.custoUsd : null
    if (usd === null) continue
    const pauta = typeof o.pauta === 'string' && o.pauta.trim() ? o.pauta.trim() : undefined
    const conversa = typeof o.conversa === 'string' && o.conversa.trim() ? o.conversa.trim() : undefined
    const npc = typeof o.npc === 'string' && o.npc.trim() ? o.npc.trim() : undefined
    const chave = pauta ?? conversa ?? npc
    if (!chave) continue
    let acc = porCena[chave]
    if (!acc) {
      acc = {
        cena: chave,
        ...(pauta ? { pauta } : {}),
        ...(conversa ? { conversa } : {}),
        ...(npc ? { npc } : {}),
        turnos: 0,
        custoUsd: 0,
        entrada: 0,
        saida: 0,
        cacheLeitura: 0,
        cacheEscrita: 0,
        fases: [],
      }
      porCena[chave] = acc
    }
    acc.turnos++
    acc.custoUsd = arred8(acc.custoUsd + usd)
    if (typeof o.entrada === 'number' && Number.isFinite(o.entrada)) acc.entrada += o.entrada
    if (typeof o.saida === 'number' && Number.isFinite(o.saida)) acc.saida += o.saida
    if (typeof o.cacheLeitura === 'number' && Number.isFinite(o.cacheLeitura)) acc.cacheLeitura += o.cacheLeitura
    if (typeof o.cacheEscrita === 'number' && Number.isFinite(o.cacheEscrita)) acc.cacheEscrita += o.cacheEscrita
    if ((typeof o.fase === 'string' && o.fase.trim()) || (typeof o.fase === 'number' && Number.isFinite(o.fase))) {
      const faseVal = typeof o.fase === 'string' ? o.fase.trim() : o.fase
      if (!acc.fases.includes(faseVal)) acc.fases.push(faseVal)
    }
    totalUsd = arred8(totalUsd + usd)
    totalTurnos++
  }
  const cenas = Object.values(porCena).sort((a, b) => (b.custoUsd - a.custoUsd) || a.cena.localeCompare(b.cena))
  return { totalUsd, totalTurnos, porCena, cenas }
}

export function criarModelo(cfg: ConfigModelo, client = new Anthropic()): ModeloComSinal {
  return async (c, opts) => {
    const signal = c.signal ?? opts?.signal
    const aulaMeta = metaAulaDoContexto(c.contexto)
    if (signal?.aborted) { cfg.registrar({ npc: c.ficha.id, ...aulaMeta, erro: 'abortado', latenciaMs: 0 }); return null }
    if (!cfg.podeGastar()) { cfg.registrar({ npc: c.ficha.id, ...aulaMeta, erro: 'teto-diario' }); return null }
    const t0 = Date.now()
    try {
      const resp = await client.messages.create({
        model: cfg.modelo,
        max_tokens: cfg.maxTokens,
        // Thinking explícito também no modo texto: o Qwen raciocina por padrão e gastava o max_tokens pensando.
        ...pensamento(cfg),
        ...(cfg.formato === 'texto' ? {} : {
          output_config: { effort: cfg.esforco ?? 'low', format: { type: 'json_schema' as const, schema: ESQUEMA_RESPOSTA as unknown as Record<string, unknown> } },
        }),
        // Dois pontos de cache: o das regras é lido por qualquer morador do mesmo idioma; o da ficha, pelo mesmo morador.
        system: sistema(c),
        messages: mensagens(c),
      }, signal ? { signal } : undefined)
      const latenciaMs = Date.now() - t0
      const texto = resp.content.map(b => (b.type === 'text' ? b.text : '')).join('')
      const u = resp.usage
      const uso = { entrada: u.input_tokens, saida: u.output_tokens, cacheEscrita: u.cache_creation_input_tokens ?? 0, cacheLeitura: u.cache_read_input_tokens ?? 0 }
      const usd = custo(uso, cfg.precos)
      cfg.gastou(usd)
      const r = resp.stop_reason === 'refusal' ? null : lerResposta(texto)
      cfg.registrar({ npc: c.ficha.id, ...aulaMeta, modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r) })
      if (!r) return null
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      const abortado = Boolean(signal?.aborted || (e instanceof Error && (e.name === 'AbortError' || e.name === 'APIUserAbortError')))
      cfg.registrar({
        npc: c.ficha.id,
        ...aulaMeta,
        erro: abortado ? 'abortado' : e instanceof Anthropic.APIError ? `${e.status} ${e.message}`.slice(0, 200) : String(e).slice(0, 200),
        latenciaMs: Date.now() - t0,
      })
      return null
    }
  }
}

/** Pedido do assistente que pode ir ao modelo no servidor (`ensaiar` é sempre local/privado). */
export type PedidoAssistenteLlm = Exclude<PedidoAssistente, { acao: 'ensaiar' }>

/** Contrato da chamada server-side ao LLM para o assistente; `null` aciona fallback local. */
export type AssistenteModelo = (
  pedido: PedidoAssistenteLlm,
) => Promise<{ r: ResultadoAssistente; m: Metricas } | null>

/** Bloco estável do assistente em cache: regras do idioma + instruções da ação. */
export function sistemaDoAssistente(prompt: PromptAssistente): Anthropic.TextBlockParam[] {
  return [{ type: 'text', text: prompt.sistema, cache_control: { type: 'ephemeral' } }]
}

/**
 * Chamada server-side ao modelo para o assistente (tradutor + 6 ajudas + naturalidade).
 * Compartilha o teto diário (`podeGastar`/`gastou`) e o log JSONL com a conversa; em falha ou teto devolve `null`
 * para o servidor cair sem erro em `executarAssistenteLocal`.
 */
export function criarAssistenteModelo(cfg: ConfigModelo, client = new Anthropic()): AssistenteModelo {
  return async (pedido) => {
    const npcId = pedido.contexto?.ficha?.id ?? pedido.contexto?.npcId ?? ''
    if (!cfg.podeGastar()) { cfg.registrar({ assistente: pedido.acao, npc: npcId, erro: 'teto-diario' }); return null }
    const prompt = montarPromptAssistente(pedido)
    const t0 = Date.now()
    try {
      const resp = await client.messages.create({
        model: cfg.modelo,
        max_tokens: Math.min(cfg.maxTokens, 900),
        ...pensamento(cfg),
        ...(cfg.formato === 'texto' ? {} : {
          output_config: { effort: cfg.esforco ?? 'low', format: { type: 'json_schema' as const, schema: prompt.esquema } },
        }),
        system: sistemaDoAssistente(prompt),
        messages: [{ role: 'user', content: prompt.usuario }],
      })
      const latenciaMs = Date.now() - t0
      const texto = resp.content.map(b => (b.type === 'text' ? b.text : '')).join('')
      const u = resp.usage
      const uso = { entrada: u.input_tokens, saida: u.output_tokens, cacheEscrita: u.cache_creation_input_tokens ?? 0, cacheLeitura: u.cache_read_input_tokens ?? 0 }
      const usd = custo(uso, cfg.precos)
      cfg.gastou(usd)
      const r = resp.stop_reason === 'refusal' ? null : lerRespostaAssistente(texto, pedido)
      cfg.registrar({ assistente: pedido.acao, npc: npcId, modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r) })
      if (!r) return null
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      cfg.registrar({
        assistente: pedido.acao,
        npc: npcId,
        erro: e instanceof Anthropic.APIError ? `${e.status} ${e.message}`.slice(0, 200) : String(e).slice(0, 200),
        latenciaMs: Date.now() - t0,
      })
      return null
    }
  }
}
