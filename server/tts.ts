// Cliente TTS da conversa livre (ElevenLabs `eleven_v4_turbo` via /stream).
// Roda EXCLUSIVAMENTE no servidor: `xi-api-key` nunca sai daqui. Cache LRU em memória + disco opcional
// (DADOS/voz-cache e DADOS/voz-amostras, fora de public/voz), prefetch em voo deduplicado, AbortSignal e teto diário.
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { MODELO_TTS_CONVERSA } from './voz-compat.ts'

export type OrigemCacheTts = 'hit' | 'prefetch' | 'miss'

export interface PedidoTts {
  texto: string
  voiceId: string
  modelo?: string
  languageCode?: string
  /** Chave do prefetch (ex.: `${conta}:${turno}:0`). */
  chavePrefetch?: string
  /** Amostra oficial do catálogo: persiste em `dirAmostras` (DADOS/voz-amostras/). */
  amostra?: boolean
  chaveAmostra?: string
  signal?: AbortSignal
}

export interface ResultadoTts {
  audio: Buffer
  contentType: string
  ttfbMs: number
  totalMs: number
  cache: OrigemCacheTts
  voiceId: string
  modelo: string
}

export interface ServicoTts {
  readonly modelo: string
  sintetizar(ped: PedidoTts): Promise<ResultadoTts>
  preAquecer?(ped: Omit<PedidoTts, 'signal'>): void
  cancelarPrefetch?(chavePrefetch: string): void
}

export interface ConfigTts {
  apiKey: string
  modelo?: string
  formato?: string
  baseUrl?: string
  dirCache?: string
  dirAmostras?: string
  maxItensMemoria?: number
  maxBytesMemoria?: number
  maxCharsDia?: number
  charsIniciaisHoje?: number
  prefetchTtlMs?: number
  agora?: () => number
  registrar?: (linha: Record<string, unknown>) => void
  fetchImpl?: typeof fetch
}

export class ErroTts extends Error {
  readonly codigo: 'teto-diario' | 'provedor' | 'vazio' | 'abortado' | 'invalido'
  constructor(codigo: ErroTts['codigo'], mensagem: string) {
    super(mensagem)
    this.name = 'ErroTts'
    this.codigo = codigo
  }
}

interface EntradaVoo {
  hashKey: string
  ac: AbortController
  promise: Promise<{ audio: Buffer; ttfbMs: number; totalMs: number }>
  leitores: number
  prefetch: boolean
  concluido?: { audio: Buffer; ttfbMs: number; totalMs: number }
  timer?: ReturnType<typeof setTimeout>
}

const VOICE_ID_RE = /^[A-Za-z0-9_-]{6,80}$/
const FORMATO_RE = /^[a-z0-9_]{3,40}$/i

/** Lê quantos caracteres TTS já foram gastos no dia no log jsonl (reinício não zera o teto). */
export function charsTtsNoLog(logDir: string, dia: string): number {
  try {
    return readFileSync(join(logDir, `${dia}.jsonl`), 'utf8').split('\n').reduce((soma, linha) => {
      try {
        const j = JSON.parse(linha) as { tipo?: string; ok?: boolean; chars?: unknown }
        return j.tipo === 'tts' && j.ok ? soma + (Number(j.chars) || 0) : soma
      } catch { return soma }
    }, 0)
  } catch { return 0 }
}

function erroAborto(): Error {
  const e = new Error('TTS abortado')
  e.name = 'AbortError'
  return e
}

function ehAborto(e: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true
  if (e instanceof ErroTts && e.codigo === 'abortado') return true
  if (e instanceof Error && (e.name === 'AbortError' || /abort/i.test(e.message))) return true
  return false
}

async function esperarComSinal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise
  if (signal.aborted) throw erroAborto()
  return await new Promise<T>((resolve, reject) => {
    const aoAbortar = () => reject(erroAborto())
    signal.addEventListener('abort', aoAbortar, { once: true })
    promise.then(
      v => { signal.removeEventListener('abort', aoAbortar); resolve(v) },
      err => { signal.removeEventListener('abort', aoAbortar); reject(err) },
    )
  })
}

async function gravarAtomico(dir: string, nome: string, dados: Buffer) {
  await mkdir(dir, { recursive: true })
  const alvo = join(dir, nome)
  const tmp = `${alvo}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  await writeFile(tmp, dados)
  await rename(tmp, alvo)
}

export function criarServicoTts(cfg: ConfigTts): ServicoTts {
  const modeloPadrao = cfg.modelo ?? MODELO_TTS_CONVERSA
  const formato = FORMATO_RE.test(cfg.formato ?? '') ? cfg.formato! : 'mp3_44100_128'
  const baseUrl = (cfg.baseUrl ?? 'https://api.elevenlabs.io').replace(/\/+$/, '')
  const maxItens = Math.max(8, cfg.maxItensMemoria ?? 128)
  const maxBytes = Math.max(256 * 1024, cfg.maxBytesMemoria ?? 16 * 1024 * 1024)
  const maxCharsDia = Math.max(0, cfg.maxCharsDia ?? 100_000)
  const prefetchTtlMs = Math.max(1000, cfg.prefetchTtlMs ?? 30_000)
  const agora = cfg.agora ?? Date.now
  const registrar = cfg.registrar ?? (() => undefined)
  const fetchImpl = cfg.fetchImpl ?? fetch

  const hoje = () => new Date(agora()).toISOString().slice(0, 10)
  const cota = { dia: hoje(), chars: Math.max(0, cfg.charsIniciaisHoje ?? 0) }
  const podeGastar = (chars: number) => {
    const d = hoje()
    if (cota.dia !== d) { cota.dia = d; cota.chars = 0 }
    return cota.chars + chars <= maxCharsDia
  }
  const registrarGasto = (chars: number) => {
    const d = hoje()
    if (cota.dia !== d) { cota.dia = d; cota.chars = 0 }
    cota.chars += chars
  }

  // LRU simples usando ordem de inserção do Map (último = mais recente).
  const lru = new Map<string, Buffer>()
  let bytesLru = 0
  function lerLru(k: string): Buffer | null {
    const b = lru.get(k)
    if (!b) return null
    lru.delete(k)
    lru.set(k, b)
    return b
  }
  function gravarLru(k: string, b: Buffer) {
    if (b.length > maxBytes) return
    const prev = lru.get(k)
    if (prev) { lru.delete(k); bytesLru -= prev.length }
    while (lru.size >= maxItens || bytesLru + b.length > maxBytes) {
      const primeiro = lru.keys().next().value as string | undefined
      if (!primeiro) break
      const antigo = lru.get(primeiro)!
      lru.delete(primeiro)
      bytesLru -= antigo.length
    }
    lru.set(k, b)
    bytesLru += b.length
  }

  const emVoo = new Map<string, EntradaVoo>()
  const prefetches = new Map<string, EntradaVoo>()

  function hashPedido(modelo: string, voiceId: string, languageCode: string | undefined, texto: string): string {
    return createHash('sha256')
      .update(`${modelo}|${formato}|${voiceId}|${languageCode ?? ''}|${texto}`)
      .digest('hex')
      .slice(0, 32)
  }

  function caminhoDisco(hashKey: string, ped: Pick<PedidoTts, 'amostra' | 'chaveAmostra'>): { dir: string; nome: string } | null {
    if (ped.amostra && cfg.dirAmostras) {
      const slug = (ped.chaveAmostra ?? 'amostra').replace(/[^a-z0-9_-]/gi, '').slice(0, 48) || 'amostra'
      return { dir: cfg.dirAmostras, nome: `${slug}-${hashKey.slice(0, 12)}.mp3` }
    }
    if (!ped.amostra && cfg.dirCache) {
      return { dir: cfg.dirCache, nome: `${hashKey}.mp3` }
    }
    return null
  }

  async function lerDisco(hashKey: string, ped: Pick<PedidoTts, 'amostra' | 'chaveAmostra'>): Promise<Buffer | null> {
    const c = caminhoDisco(hashKey, ped)
    if (!c) return null
    try {
      const buf = await readFile(join(c.dir, c.nome))
      return buf.length > 0 ? buf : null
    } catch { return null }
  }

  async function chamarElevenLabs(
    ped: { texto: string; voiceId: string; modelo: string; languageCode?: string; amostra?: boolean },
    signal: AbortSignal,
  ): Promise<{ audio: Buffer; ttfbMs: number; totalMs: number }> {
    if (!VOICE_ID_RE.test(ped.voiceId)) throw new ErroTts('invalido', 'voiceId inválido')
    if (!podeGastar(ped.texto.length)) {
      registrar({ tipo: 'tts', voiceId: ped.voiceId, modelo: ped.modelo, chars: ped.texto.length, erro: 'teto-diario', ok: false })
      throw new ErroTts('teto-diario', 'teto diário de caracteres TTS atingido')
    }
    const t0 = agora()
    const url = `${baseUrl}/v1/text-to-speech/${encodeURIComponent(ped.voiceId)}/stream?output_format=${encodeURIComponent(formato)}`
    const corpo: Record<string, unknown> = { text: ped.texto, model_id: ped.modelo }
    if (ped.languageCode) corpo.language_code = ped.languageCode

    try {
      const resp = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'xi-api-key': cfg.apiKey,
          'content-type': 'application/json',
          accept: 'audio/mpeg',
        },
        body: JSON.stringify(corpo),
        signal,
      })
      if (!resp.ok) {
        let detalhe = ''
        try {
          const txt = await resp.text()
          detalhe = txt.slice(0, 160)
        } catch { /* ignora */ }
        registrar({ tipo: 'tts', voiceId: ped.voiceId, modelo: ped.modelo, chars: ped.texto.length, status: resp.status, erro: detalhe || `http-${resp.status}`, latenciaMs: agora() - t0, ok: false })
        throw new ErroTts('provedor', `ElevenLabs HTTP ${resp.status}`)
      }

      let ttfbMs = -1
      const partes: Buffer[] = []
      if (resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader()
        try {
          for (;;) {
            if (signal.aborted) {
              await reader.cancel().catch(() => undefined)
              throw erroAborto()
            }
            const { done, value } = await reader.read()
            if (done) break
            if (value && value.byteLength > 0) {
              if (ttfbMs < 0) ttfbMs = Math.max(0, agora() - t0)
              partes.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength))
            }
          }
        } finally {
          reader.releaseLock()
        }
      } else {
        const buf = Buffer.from(await resp.arrayBuffer())
        if (buf.length > 0) {
          ttfbMs = Math.max(0, agora() - t0)
          partes.push(buf)
        }
      }

      const totalMs = Math.max(0, agora() - t0)
      if (ttfbMs < 0) ttfbMs = totalMs
      const audio = Buffer.concat(partes)
      if (audio.length === 0) {
        registrar({ tipo: 'tts', voiceId: ped.voiceId, modelo: ped.modelo, chars: ped.texto.length, erro: 'audio-vazio', totalMs, ok: false })
        throw new ErroTts('vazio', 'TTS devolveu áudio vazio')
      }

      registrarGasto(ped.texto.length)
      registrar({
        tipo: 'tts',
        voiceId: ped.voiceId,
        modelo: ped.modelo,
        formato,
        chars: ped.texto.length,
        bytes: audio.length,
        ttfbMs,
        totalMs,
        cache: 'miss',
        amostra: Boolean(ped.amostra),
        ok: true,
      })
      return { audio, ttfbMs, totalMs }
    } catch (e) {
      if (e instanceof ErroTts) throw e
      if (ehAborto(e, signal)) {
        registrar({ tipo: 'tts', voiceId: ped.voiceId, modelo: ped.modelo, chars: ped.texto.length, erro: 'abortado', totalMs: Math.max(0, agora() - t0), ok: false })
        throw new ErroTts('abortado', 'síntese cancelada')
      }
      registrar({ tipo: 'tts', voiceId: ped.voiceId, modelo: ped.modelo, chars: ped.texto.length, erro: String(e).slice(0, 160), totalMs: Math.max(0, agora() - t0), ok: false })
      throw new ErroTts('provedor', 'falha ao chamar TTS')
    }
  }

  function iniciarVoo(
    hashKey: string,
    ped: { texto: string; voiceId: string; modelo: string; languageCode?: string; amostra?: boolean; chaveAmostra?: string; chavePrefetch?: string },
    ehPrefetch: boolean,
  ): EntradaVoo {
    const existente = emVoo.get(hashKey)
    if (existente) {
      if (ehPrefetch && ped.chavePrefetch && !prefetches.has(ped.chavePrefetch)) {
        prefetches.set(ped.chavePrefetch, existente)
      }
      return existente
    }

    const ac = new AbortController()
    const entrada: EntradaVoo = {
      hashKey,
      ac,
      promise: null as unknown as EntradaVoo['promise'],
      leitores: 0,
      prefetch: ehPrefetch,
    }

    const p = chamarElevenLabs(ped, ac.signal).then(res => {
      gravarLru(hashKey, res.audio)
      const disco = caminhoDisco(hashKey, ped)
      if (disco) {
        void gravarAtomico(disco.dir, disco.nome, res.audio).catch(() => undefined)
      }
      entrada.concluido = res
      emVoo.delete(hashKey)
      return res
    }, err => {
      emVoo.delete(hashKey)
      if (ped.chavePrefetch && prefetches.get(ped.chavePrefetch) === entrada) {
        prefetches.delete(ped.chavePrefetch)
      }
      throw err
    })
    // Evita unhandledRejection quando prefetch falha sem consumidor ativo.
    p.catch(() => undefined)
    entrada.promise = p
    emVoo.set(hashKey, entrada)

    if (ehPrefetch && ped.chavePrefetch) {
      while (prefetches.size >= 32) {
        const maisAntigo = prefetches.keys().next().value as string | undefined
        if (!maisAntigo) break
        const e = prefetches.get(maisAntigo)!
        prefetches.delete(maisAntigo)
        if (e.timer) clearTimeout(e.timer)
        if (e.leitores === 0 && !e.concluido) e.ac.abort()
      }
      prefetches.set(ped.chavePrefetch, entrada)
      entrada.timer = setTimeout(() => {
        if (prefetches.get(ped.chavePrefetch!) === entrada) prefetches.delete(ped.chavePrefetch!)
        if (entrada.leitores === 0 && !entrada.concluido) entrada.ac.abort()
      }, prefetchTtlMs)
      entrada.timer.unref?.()
    }
    return entrada
  }

  async function consumirVoo(entrada: EntradaVoo, voiceId: string, modelo: string, cache: OrigemCacheTts, signal?: AbortSignal): Promise<ResultadoTts> {
    if (entrada.concluido) {
      return {
        audio: entrada.concluido.audio,
        contentType: 'audio/mpeg',
        ttfbMs: cache === 'prefetch' ? 0 : entrada.concluido.ttfbMs,
        totalMs: entrada.concluido.totalMs,
        cache,
        voiceId,
        modelo,
      }
    }
    entrada.leitores++
    const aoAbortar = () => {
      if (entrada.leitores <= 1 && !entrada.concluido) entrada.ac.abort()
    }
    signal?.addEventListener('abort', aoAbortar, { once: true })
    try {
      const res = await esperarComSinal(entrada.promise, signal)
      return {
        audio: res.audio,
        contentType: 'audio/mpeg',
        ttfbMs: res.ttfbMs,
        totalMs: res.totalMs,
        cache,
        voiceId,
        modelo,
      }
    } catch (e) {
      if (ehAborto(e, signal)) throw new ErroTts('abortado', 'síntese cancelada')
      throw e
    } finally {
      signal?.removeEventListener('abort', aoAbortar)
      entrada.leitores = Math.max(0, entrada.leitores - 1)
    }
  }

  return {
    modelo: modeloPadrao,

    preAquecer(ped) {
      const texto = ped.texto.trim()
      const modelo = ped.modelo ?? modeloPadrao
      if (!texto || !VOICE_ID_RE.test(ped.voiceId)) return
      const hashKey = hashPedido(modelo, ped.voiceId, ped.languageCode, texto)
      if (lru.has(hashKey)) return
      const disco = caminhoDisco(hashKey, ped)
      if (disco && existsSync(join(disco.dir, disco.nome))) return
      iniciarVoo(hashKey, { ...ped, texto, modelo }, true)
    },

    cancelarPrefetch(chavePrefetch) {
      const e = prefetches.get(chavePrefetch)
      if (!e) return
      prefetches.delete(chavePrefetch)
      if (e.timer) clearTimeout(e.timer)
      if (e.leitores === 0 && !e.concluido) e.ac.abort()
    },

    async sintetizar(ped) {
      if (ped.signal?.aborted) throw new ErroTts('abortado', 'síntese cancelada')
      const texto = ped.texto.trim()
      if (!texto) throw new ErroTts('invalido', 'texto vazio')
      const modelo = ped.modelo ?? modeloPadrao
      const hashKey = hashPedido(modelo, ped.voiceId, ped.languageCode, texto)

      // 1. Prefetch correspondente ao turno (em voo ou recém concluído).
      if (ped.chavePrefetch) {
        const pre = prefetches.get(ped.chavePrefetch)
        if (pre && pre.hashKey === hashKey) {
          prefetches.delete(ped.chavePrefetch)
          if (pre.timer) clearTimeout(pre.timer)
          return await consumirVoo(pre, ped.voiceId, modelo, 'prefetch', ped.signal)
        }
      }

      // 2. Cache LRU em memória.
      const emMem = lerLru(hashKey)
      if (emMem) {
        return { audio: emMem, contentType: 'audio/mpeg', ttfbMs: 0, totalMs: 0, cache: 'hit', voiceId: ped.voiceId, modelo }
      }

      // 3. Cache persistente em disco (voz-cache ou voz-amostras).
      const emDisco = await lerDisco(hashKey, ped)
      if (emDisco) {
        gravarLru(hashKey, emDisco)
        return { audio: emDisco, contentType: 'audio/mpeg', ttfbMs: 0, totalMs: 0, cache: 'hit', voiceId: ped.voiceId, modelo }
      }

      // 4. Deduplicação em voo (mesma fala/voz/modelo) ou chamada nova ao ElevenLabs /stream.
      const existente = emVoo.get(hashKey)
      if (existente) {
        return await consumirVoo(existente, ped.voiceId, modelo, existente.prefetch ? 'prefetch' : 'miss', ped.signal)
      }

      const novo = iniciarVoo(hashKey, { ...ped, texto, modelo }, false)
      return await consumirVoo(novo, ped.voiceId, modelo, 'miss', ped.signal)
    },
  }
}
