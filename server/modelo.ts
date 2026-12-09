// Chamada ao Claude (Opus 5.5 effort medium na conversa e low no assistente por padrão) para a fala do morador. Só no servidor: a chave nunca vai ao aparelho.
// Prefixo estável em dois blocos com cache: regras comuns do idioma (iguais para todos os moradores) e ficha.
// Contexto curto e a fala do jogador no fim.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Anthropic from '@anthropic-ai/sdk'
import {
  lerRespostaAssistente, montarPromptAssistente,
  type PedidoAssistente, type PromptAssistente, type ResultadoAssistente,
} from '../src/core/conversa/assistente.ts'
import { ESQUEMA_RESPOSTA, contextoCurto, fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { custo, lerResposta, type Precos } from '../src/core/conversa/resposta.ts'
import type { Metricas, RespostaNpc } from '../src/core/conversa/tipos.ts'
import type { ChamadaModelo, Modelo } from '../src/core/conversa/turno.ts'

export type ModoPensamento = 'disabled' | 'adaptive' | 'between_tools' | 'omitir'
export const ESFORCOS_MODELO = ['low', 'medium', 'high', 'xhigh', 'max'] as const
export type EsforcoModelo = (typeof ESFORCOS_MODELO)[number]
export type EscopoOrcamento = 'conversa' | 'assistente'
export type DetalheLocalProvedor = 'sem-chave' | 'teto-diario' | 'erro-api' | 'resposta-invalida' | 'abortado'

export const ESFORCO_PADRAO_CONVERSA: EsforcoModelo = 'medium'
export const ESFORCO_PADRAO_ASSISTENTE: EsforcoModelo = 'low'
export const TETO_PADRAO_CONVERSA_USD_DIA = 10
export const TETO_PADRAO_ASSISTENTE_USD_DIA = 3

/** Resolve esforço a partir de variável de ambiente, caindo no padrão do escopo. */
export function resolverEsforco(valor: string | undefined, padrao: EsforcoModelo): EsforcoModelo {
  return ESFORCOS_MODELO.find(e => e === valor) ?? padrao
}

/** Resolve teto diário em USD a partir de variável de ambiente, aceitando 0 e ignorando inválidos. */
export function resolverTetoUsd(valor: string | undefined, padrao: number): number {
  if (valor === undefined || valor.trim() === '') return padrao
  const n = Number(valor)
  return Number.isFinite(n) && n >= 0 ? n : padrao
}

/**
 * Lê o gasto diário em USD no log JSONL de forma isolada por escopo:
 * - `'conversa'`: linhas sem campo `assistente` (exclui registros de voz/TTS/STT);
 * - `'assistente'`: linhas com campo `assistente` preenchido.
 * Reiniciar o serviço (deploy) não zera o teto e o assistente nunca consome o teto da conversa.
 */
export function gastoNoLog(logDir: string, dia: string, escopo: EscopoOrcamento): number {
  try {
    return readFileSync(join(logDir, `${dia}.jsonl`), 'utf8').split('\n').reduce((soma, linha) => {
      if (!linha.trim()) return soma
      try {
        const j = JSON.parse(linha) as { custoUsd?: unknown; assistente?: unknown; tipo?: unknown; voz?: unknown }
        if (j.tipo === 'tts' || j.tipo === 'stt' || j.voz !== undefined) return soma
        const ehAssistente = typeof j.assistente === 'string' && j.assistente.length > 0
        if ((escopo === 'assistente') !== ehAssistente) return soma
        const usd = Number(j.custoUsd)
        return Number.isFinite(usd) && usd > 0 ? soma + usd : soma
      } catch { return soma }
    }, 0)
  } catch { return 0 }
}

export interface ControleOrcamento {
  readonly tetoUsdDia: number
  podeGastar(): boolean
  gastou(usd: number): void
  gastoHoje(): number
}

/** Controle de gasto diário isolado (vira o dia automaticamente sem reiniciar o processo). */
export function criarControleOrcamento(opts: {
  tetoUsdDia: number
  gastoInicial?: number
  diaInicial?: string
  hoje?: () => string
}): ControleOrcamento {
  const hoje = opts.hoje ?? (() => new Date().toISOString().slice(0, 10))
  const teto = Number.isFinite(opts.tetoUsdDia) && opts.tetoUsdDia >= 0 ? opts.tetoUsdDia : 0
  const estado = { dia: opts.diaInicial ?? hoje(), usd: opts.gastoInicial ?? 0 }
  const sincronizarDia = () => {
    const d = hoje()
    if (estado.dia !== d) { estado.dia = d; estado.usd = 0 }
  }
  return {
    tetoUsdDia: teto,
    podeGastar() { sincronizarDia(); return estado.usd < teto },
    gastou(usd: number) { sincronizarDia(); if (Number.isFinite(usd) && usd > 0) estado.usd += usd },
    gastoHoje() { sincronizarDia(); return estado.usd },
  }
}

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
  /** Esforço (structured outputs). Padrão 'medium' na conversa e 'low' no assistente. */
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

/** Remove possíveis segredos/tokens de mensagens de erro antes de gravar no log JSONL. */
function sanitizarErroLog(e: unknown): string {
  const bruto = e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : String(e)
  return bruto
    .replace(/(?:\bsk-[a-zA-Z0-9_-]{8,}|\bBearer\s+\S+)/gi, '[redigido]')
    .replace(/(?:api[_-]?key|authorization|x-api-key)\s*[:=]\s*\S+/gi, '[redigido]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
}

export function criarModelo(cfg: ConfigModelo, client?: Anthropic | null): ModeloComSinal {
  const sdk = client === undefined ? new Anthropic() : client
  const esforco = cfg.esforco ?? ESFORCO_PADRAO_CONVERSA
  const reportarFalha = (c: ChamadaModeloComSinal, detalheLocal: DetalheLocalProvedor) => {
    c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal })
  }
  return async (c, opts) => {
    const signal = c.signal ?? opts?.signal
    if (signal?.aborted) {
      cfg.registrar({ npc: c.ficha.id, esforco, erro: 'abortado', motivoLocal: 'provedor', detalheLocal: 'abortado', latenciaMs: 0 })
      reportarFalha(c, 'abortado')
      return null
    }
    if (!sdk) {
      cfg.registrar({ npc: c.ficha.id, esforco, erro: 'sem-chave', motivoLocal: 'provedor', detalheLocal: 'sem-chave', latenciaMs: 0 })
      reportarFalha(c, 'sem-chave')
      return null
    }
    if (!cfg.podeGastar()) {
      cfg.registrar({ npc: c.ficha.id, esforco, erro: 'teto-diario', motivoLocal: 'provedor', detalheLocal: 'teto-diario' })
      reportarFalha(c, 'teto-diario')
      return null
    }
    const t0 = Date.now()
    try {
      const resp = await sdk.messages.create({
        model: cfg.modelo,
        max_tokens: cfg.maxTokens,
        // Thinking explícito também no modo texto: o Qwen raciocina por padrão e gastava o max_tokens pensando.
        ...pensamento(cfg),
        ...(cfg.formato === 'texto' ? {} : {
          output_config: { effort: esforco, format: { type: 'json_schema' as const, schema: ESQUEMA_RESPOSTA as unknown as Record<string, unknown> } },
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
      cfg.registrar({
        npc: c.ficha.id, modelo: resp.model, esforco, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r),
        ...(!r ? { motivoLocal: 'provedor', detalheLocal: 'resposta-invalida' } : {}),
      })
      if (!r) {
        reportarFalha(c, 'resposta-invalida')
        return null
      }
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      const abortado = Boolean(signal?.aborted || (e instanceof Error && (e.name === 'AbortError' || e.name === 'APIUserAbortError')))
      const detalhe: DetalheLocalProvedor = abortado ? 'abortado' : 'erro-api'
      cfg.registrar({
        npc: c.ficha.id,
        esforco,
        erro: abortado ? 'abortado' : sanitizarErroLog(e),
        motivoLocal: 'provedor',
        detalheLocal: detalhe,
        latenciaMs: Date.now() - t0,
      })
      reportarFalha(c, detalhe)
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
 * Usa orçamento diário (`podeGastar`/`gastou`) e esforço próprios na `ConfigModelo`, registrando `assistente: pedido.acao`
 * no log JSONL; em falha ou teto devolve `null` para o servidor cair sem erro em `executarAssistenteLocal`.
 */
export function criarAssistenteModelo(cfg: ConfigModelo, client = new Anthropic()): AssistenteModelo {
  const esforco = cfg.esforco ?? ESFORCO_PADRAO_ASSISTENTE
  return async (pedido) => {
    const npcId = pedido.contexto?.ficha?.id ?? pedido.contexto?.npcId ?? ''
    if (!cfg.podeGastar()) { cfg.registrar({ assistente: pedido.acao, npc: npcId, esforco, erro: 'teto-diario' }); return null }
    const prompt = montarPromptAssistente(pedido)
    const t0 = Date.now()
    try {
      const resp = await client.messages.create({
        model: cfg.modelo,
        max_tokens: Math.min(cfg.maxTokens, 900),
        ...pensamento(cfg),
        ...(cfg.formato === 'texto' ? {} : {
          output_config: { effort: esforco, format: { type: 'json_schema' as const, schema: prompt.esquema } },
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
      cfg.registrar({ assistente: pedido.acao, npc: npcId, modelo: resp.model, esforco, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r) })
      if (!r) return null
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      cfg.registrar({
        assistente: pedido.acao,
        npc: npcId,
        esforco,
        erro: sanitizarErroLog(e),
        latenciaMs: Date.now() - t0,
      })
      return null
    }
  }
}
