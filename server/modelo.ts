// Chamada ao Claude (Haiku 5.5 por padrão) para a fala do morador. Só no servidor: a chave nunca vai ao aparelho.
// Prefixo estável em dois blocos com cache: regras comuns do idioma (iguais para todos os moradores) e ficha.
// Contexto curto e a fala do jogador no fim.
import Anthropic from '@anthropic-ai/sdk'
import {
  ESQUEMA_ASSISTENTE, lerRespostaAssistente, mensagemAssistente, sistemaAssistente,
  type AssistenteModelo, type ChamadaAssistenteModelo,
} from '../src/core/conversa/assistente-api.ts'
import { ESQUEMA_RESPOSTA, contextoCurto, fichaDoMorador, regrasComuns } from '../src/core/conversa/prompt.ts'
import { custo, lerResposta, type Precos } from '../src/core/conversa/resposta.ts'
import type { ChamadaModelo, Modelo } from '../src/core/conversa/turno.ts'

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
  esforco?: 'low' | 'medium' | 'high' | 'xhigh' | 'max'
  /** Força o modo de pensamento: Sonnet 5.5 recusa 'disabled' (usa 'between_tools'); Opus 5.5 não desliga ('omitir'). */
  pensamento?: 'disabled' | 'adaptive' | 'between_tools' | 'omitir'
}

type Msg = Anthropic.MessageParam

function pensamento(cfg: ConfigModelo): { thinking?: Anthropic.MessageCreateParamsNonStreaming['thinking'] } {
  const tipo = cfg.pensamento ?? (cfg.raciocinio ? 'adaptive' : 'disabled')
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

export function criarModelo(cfg: ConfigModelo, client = new Anthropic()): Modelo {
  return async (c) => {
    if (!cfg.podeGastar()) { cfg.registrar({ npc: c.ficha.id, erro: 'teto-diario' }); return null }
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
      })
      const latenciaMs = Date.now() - t0
      const texto = resp.content.map(b => (b.type === 'text' ? b.text : '')).join('')
      const u = resp.usage
      const uso = { entrada: u.input_tokens, saida: u.output_tokens, cacheEscrita: u.cache_creation_input_tokens ?? 0, cacheLeitura: u.cache_read_input_tokens ?? 0 }
      const usd = custo(uso, cfg.precos)
      cfg.gastou(usd)
      const r = resp.stop_reason === 'refusal' ? null : lerResposta(texto)
      cfg.registrar({ npc: c.ficha.id, modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r) })
      if (!r) return null
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      cfg.registrar({ npc: c.ficha.id, erro: e instanceof Anthropic.APIError ? `${e.status} ${e.message}`.slice(0, 200) : String(e).slice(0, 200), latenciaMs: Date.now() - t0 })
      return null
    }
  }
}

/** Blocos estáveis do assistente em cache: regras do idioma + ficha do morador. */
export function sistemaDoAssistente(c: ChamadaAssistenteModelo): Anthropic.TextBlockParam[] {
  const [regras, ficha] = sistemaAssistente(c.ficha)
  return [
    { type: 'text', text: regras, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: ficha, cache_control: { type: 'ephemeral' } },
  ]
}

/**
 * Chamada server-side ao modelo para o assistente (tradutor + 6 ajudas + naturalidade).
 * Compartilha o teto diário (`podeGastar`/`gastou`) e o log JSONL com a conversa; em falha ou teto devolve `null`
 * para o servidor cair sem erro em `executarAssistenteLocal`.
 */
export function criarAssistenteModelo(cfg: ConfigModelo, client = new Anthropic()): AssistenteModelo {
  return async (c) => {
    if (!cfg.podeGastar()) { cfg.registrar({ assistente: c.pedido.tipo, npc: c.ficha.id, erro: 'teto-diario' }); return null }
    const t0 = Date.now()
    try {
      const resp = await client.messages.create({
        model: cfg.modelo,
        max_tokens: Math.min(cfg.maxTokens, 900),
        ...pensamento(cfg),
        ...(cfg.formato === 'texto' ? {} : {
          output_config: { effort: cfg.esforco ?? 'low', format: { type: 'json_schema' as const, schema: ESQUEMA_ASSISTENTE as unknown as Record<string, unknown> } },
        }),
        system: sistemaDoAssistente(c),
        messages: [{ role: 'user', content: mensagemAssistente(c.ficha, c.pedido, c.contextoExtra) }],
      })
      const latenciaMs = Date.now() - t0
      const texto = resp.content.map(b => (b.type === 'text' ? b.text : '')).join('')
      const u = resp.usage
      const uso = { entrada: u.input_tokens, saida: u.output_tokens, cacheEscrita: u.cache_creation_input_tokens ?? 0, cacheLeitura: u.cache_read_input_tokens ?? 0 }
      const usd = custo(uso, cfg.precos)
      cfg.gastou(usd)
      const r = resp.stop_reason === 'refusal' ? null : lerRespostaAssistente(texto, c.pedido, c.ficha.lang)
      cfg.registrar({ assistente: c.pedido.tipo, npc: c.ficha.id, modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r) })
      if (!r) return null
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      cfg.registrar({
        assistente: c.pedido.tipo,
        npc: c.ficha.id,
        erro: e instanceof Anthropic.APIError ? `${e.status} ${e.message}`.slice(0, 200) : String(e).slice(0, 200),
        latenciaMs: Date.now() - t0,
      })
      return null
    }
  }
}
