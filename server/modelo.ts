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
import { ESQUEMA_RESPOSTA, contextoCurto, fichaDoMorador, regrasComuns, temperoDoTurno } from '../src/core/conversa/prompt.ts'
import { custo, lerResposta, type Precos } from '../src/core/conversa/resposta.ts'
import type { Contexto, Fala, Metricas, RespostaNpc } from '../src/core/conversa/tipos.ts'
import type { ChamadaModelo, Modelo } from '../src/core/conversa/turno.ts'

export type ModoPensamento = 'disabled' | 'adaptive' | 'between_tools' | 'omitir'
export const ESFORCOS_MODELO = ['low', 'medium', 'high', 'xhigh', 'max'] as const
export type EsforcoModelo = (typeof ESFORCOS_MODELO)[number]
export type EscopoOrcamento = 'conversa' | 'assistente'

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
        const j = JSON.parse(linha) as { custoUsd?: unknown; assistente?: unknown; tipo?: unknown; voz?: unknown; vozCaracteres?: unknown }
        if (j.tipo === 'tts' || j.tipo === 'stt' || j.tipo === 'turno-local' || j.voz !== undefined || j.vozCaracteres !== undefined) return soma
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
/** `aoFala`: chamada a cada balão novo da fala (lista acumulada), enquanto o resto do JSON ainda chega (streaming). */
export type OpcoesChamadaModelo = { signal?: AbortSignal; aoFala?: (fala: Fala[]) => void }

/**
 * Lê as falas já completas do array "fala" de um JSON ainda incompleto (texto parcial do streaming): cada balão
 * entra assim que o objeto dele fecha, mesmo com o array ainda aberto. Varre respeitando strings e escapes para
 * não confundir chave ou colchete dentro de texto. Sem nenhum balão pronto: null.
 */
export function falaDoJsonParcial(texto: string): Fala[] | null {
  const m = /"fala"\s*:\s*\[/.exec(texto)
  if (!m) return null
  const ini = m.index + m[0].length - 1
  const falas: Fala[] = []
  let prof = 0
  let emStr = false
  let inicioObj = -1
  for (let i = ini; i < texto.length; i++) {
    const ch = texto[i]
    if (emStr) {
      if (ch === '\\') i++
      else if (ch === '"') emStr = false
      continue
    }
    if (ch === '"') emStr = true
    else if (ch === '[' || ch === '{') {
      prof++
      if (ch === '{' && prof === 2) inicioObj = i
    } else if (ch === ']' || ch === '}') {
      prof--
      if (ch === '}' && prof === 1 && inicioObj >= 0) {
        try {
          const x = JSON.parse(texto.slice(inicioObj, i + 1)) as Partial<Fala> | null
          if (x && typeof x.orig === 'string' && x.orig.trim()) {
            falas.push({ orig: x.orig, rom: typeof x.rom === 'string' ? x.rom : '', pt: typeof x.pt === 'string' ? x.pt : '' })
          }
        } catch { /* objeto malformado: ignora */ }
        inicioObj = -1
      }
      if (prof === 0) break
    }
  }
  return falas.length ? falas : null
}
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
  // Tempero sorteado pelo jogo só em conversa livre (fora de cena-aula e de tarefa, que têm roteiro próprio).
  const tempero = c.contexto.aula || c.contexto.pauta || c.contexto.tarefa ? '' : temperoDoTurno(c.ficha.id, c.entrada, c.historico.length)
  const final = `${contextoCurto(c.contexto)}${tempero ? `\n${tempero}` : ''}\n\nJogador: ${c.entrada}`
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

function ehErroAbortado(e: unknown): boolean {
  if (e instanceof Anthropic.APIUserAbortError) return true
  if (!e || typeof e !== 'object' || !('name' in e)) return false
  const nome = (e as { name?: unknown }).name
  return nome === 'AbortError' || nome === 'APIUserAbortError'
}

function sanitizarErroLog(e: unknown): string {
  const bruto = e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : String(e)
  return bruto
    .replace(/\bauthorization["']?\s*[:=]\s*["']?bearer\s+[^\s"',}]+/gi, 'authorization=[redacted]')
    .replace(/\bbearer\s+[^\s"',}]+/gi, 'Bearer [redacted]')
    .replace(/\b([a-z0-9_-]*api[_-]?key|authorization)["']?\s*[:=]\s*["']?[^\s"',}]+/gi, '$1=[redacted]')
    .replace(/\bsk[-_][^\s"',}]+/gi, '[redacted]')
    .slice(0, 200)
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

export function criarModelo(cfg: ConfigModelo, client?: Anthropic | null): ModeloComSinal {
  const esforco = cfg.esforco ?? ESFORCO_PADRAO_CONVERSA
  return async (c, opts) => {
    const signal = c.signal ?? opts?.signal
    const aulaMeta = metaAulaDoContexto(c.contexto)
    if (signal?.aborted) {
      c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal: 'abortado' })
      cfg.registrar({ npc: c.ficha.id, ...aulaMeta, esforco, erro: 'abortado', latenciaMs: 0 })
      return null
    }
    if (!client) {
      c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal: 'sem-chave' })
      cfg.registrar({ npc: c.ficha.id, ...aulaMeta, esforco, erro: 'sem-chave' })
      return null
    }
    if (!cfg.podeGastar()) {
      c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal: 'teto-diario' })
      cfg.registrar({ npc: c.ficha.id, ...aulaMeta, esforco, erro: 'teto-diario' })
      return null
    }
    const t0 = Date.now()
    try {
      const params = {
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
      } as Anthropic.MessageCreateParamsNonStreaming
      const aoFala = opts?.aoFala
      let resp: Anthropic.Message
      if (aoFala && typeof client.messages.stream === 'function') {
        // Streaming: a fala do morador sai assim que o array "fala" fecha (2–3 s), o resto (ensino, sugestões,
        // memória) segue chegando. O resultado final é o mesmo da chamada sem streaming.
        const st = client.messages.stream(params, signal ? { signal } : undefined)
        // Avisa a cada balão novo que fecha (lista acumulada): o primeiro aparece sem esperar os outros.
        let avisadas = 0
        st.on('text', (_delta: string, snapshot: string) => {
          const f = falaDoJsonParcial(snapshot)
          if (!f || f.length <= avisadas) return
          avisadas = f.length
          try { aoFala(f) } catch { /* quem escuta não derruba o turno */ }
        })
        try {
          resp = await st.finalMessage()
        } catch (e) {
          // Streaming falhou sem ser cancelamento e sem a fala ter saído: tenta uma vez do jeito clássico.
          if (avisadas > 0 || signal?.aborted || ehErroAbortado(e)) throw e
          resp = await client.messages.create(params, signal ? { signal } : undefined)
        }
      } else {
        resp = await client.messages.create(params, signal ? { signal } : undefined)
      }
      const latenciaMs = Date.now() - t0
      const texto = resp.content.map(b => (b.type === 'text' ? b.text : '')).join('')
      const u = resp.usage
      const uso = { entrada: u.input_tokens, saida: u.output_tokens, cacheEscrita: u.cache_creation_input_tokens ?? 0, cacheLeitura: u.cache_read_input_tokens ?? 0 }
      const usd = custo(uso, cfg.precos)
      cfg.gastou(usd)
      const r = resp.stop_reason === 'refusal' ? null : lerResposta(texto)
      cfg.registrar({ npc: c.ficha.id, ...aulaMeta, modelo: resp.model, esforco, latenciaMs, ...uso, custoUsd: usd, stop: resp.stop_reason, ok: Boolean(r) })
      if (!r) {
        c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal: 'resposta-invalida' })
        return null
      }
      return { r, m: { modelo: resp.model, latenciaMs, ...uso, custoUsd: usd, origem: 'api' } }
    } catch (e) {
      const abortado = Boolean(signal?.aborted || ehErroAbortado(e))
      c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal: abortado ? 'abortado' : 'erro-api' })
      cfg.registrar({
        npc: c.ficha.id,
        ...aulaMeta,
        esforco,
        erro: abortado ? 'abortado' : sanitizarErroLog(e),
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
        erro: ehErroAbortado(e) ? 'abortado' : sanitizarErroLog(e),
        latenciaMs: Date.now() - t0,
      })
      return null
    }
  }
}
