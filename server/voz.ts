// Voz dos moradores na conversa livre (08/12, pedido do Caio): ElevenLabs, voz de nativo, só pelo servidor.
// O aparelho nunca manda texto para falar: pede a fala de um turno que a conta já tem (server/app.ts), então o
// jogador ouve exatamente a legenda que o motor validou e ninguém usa a chave para ler texto alheio.
// Cada fala é gerada uma vez: fica em disco (voz + modelo + idioma + texto) e a repetição custa zero.
// Sem chave, sem crédito ou acima do teto do dia a conversa segue em texto; a voz do navegador não volta.
// API: POST /v1/text-to-speech/{voice_id}/stream (docs ElevenLabs, 12/2026), cabeçalho xi-api-key.
import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export type ErroVoz = 'desligada' | 'sem-credito' | 'teto' | 'vazio' | 'falhou'
export interface AudioVoz { audio: Buffer; origem: 'cache' | 'api'; ms: number; caracteres: number; modelo: string }
export interface PedidoVoz { voz: string; lang: string; texto: string }

export interface ConfigVoz {
  /** Chave da ElevenLabs (só permissão de Text to Speech). Sem ela a voz fica desligada. */
  chave?: string
  /** Modelo de tempo real (padrão do serviço: eleven_v4_turbo). */
  modelo: string
  /** Modelo usado se a API recusar o primeiro neste endpoint (resposta 400/422 que não é de crédito). */
  reserva?: string
  /** Formato de saída (mp3_44100_64: fala mono, metade dos bytes do 128). */
  formato: string
  /** Servidor da API (padrão https://api.elevenlabs.io; a ElevenLabs tem outros por região). */
  base?: string
  /** Pasta do cache (dentro dos dados do serviço). */
  dir: string
  /** Teto de caracteres gerados por dia; o que já está em cache não conta. */
  tetoCaracteresDia: number
  /** Caracteres já gerados hoje (lidos do log ao subir: reiniciar não zera o teto). */
  caracteresHoje?: number
  agora(): number
  registrar(linha: Record<string, unknown>): void
  fetch?: typeof fetch
  /** Testes: cache só em memória. */
  memoria?: boolean
}

export interface Voz {
  ligada(): boolean
  estado(): { ligada: boolean; modelo: string; caracteresHoje: number; teto: number; semCredito: boolean }
  falar(p: PedidoVoz): Promise<AudioVoz | { erro: ErroVoz }>
}

/** Idioma no código que a API espera (ISO 639-1): árabe egípcio é `ar`. */
const CODIGO: Record<string, string> = { arz: 'ar' }
const SEM_CREDITO_MS = 15 * 60_000
const RESERVA_MS = 60 * 60_000
const TEMPO_MS = 20_000
const MAX_CARACTERES = 400

/**
 * O que se fala de uma legenda: a fala, sem a ação de cena entre asteriscos ("*ri* Hallo!" → "Hallo!").
 * Fala que é só ação não vira áudio.
 */
export function textoFalado(orig: string): string {
  return orig.replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_CARACTERES)
}

const dia = (t: number) => new Date(t).toISOString().slice(0, 10)

export function criarVoz(cfg: ConfigVoz): Voz {
  const f = cfg.fetch ?? fetch
  const memoria = new Map<string, Buffer>()
  const emCurso = new Map<string, Promise<AudioVoz | { erro: ErroVoz }>>()
  let hoje = dia(cfg.agora())
  let caracteresHoje = cfg.caracteresHoje ?? 0
  let semCreditoAte = 0
  let reservaAte = 0

  const chaveDe = (p: PedidoVoz, texto: string) => createHash('sha256').update(`${cfg.modelo}|${p.voz}|${p.lang}|${texto}`).digest('hex')
  const caminho = (k: string) => join(cfg.dir, k.slice(0, 2), `${k}.mp3`)
  async function doCache(k: string): Promise<Buffer | null> {
    if (cfg.memoria) return memoria.get(k) ?? null
    try { return await readFile(caminho(k)) } catch { return null }
  }
  async function guardar(k: string, audio: Buffer) {
    if (cfg.memoria) { memoria.set(k, audio); return }
    await mkdir(join(cfg.dir, k.slice(0, 2)), { recursive: true })
    const tmp = `${caminho(k)}.${process.pid}.tmp`
    await writeFile(tmp, audio)
    await rename(tmp, caminho(k))
  }

  async function pedir(p: PedidoVoz, texto: string, modelo: string): Promise<{ audio: Buffer } | { status: number; codigo: string }> {
    const r = await f(`${cfg.base ?? 'https://api.elevenlabs.io'}/v1/text-to-speech/${encodeURIComponent(p.voz)}/stream?output_format=${encodeURIComponent(cfg.formato)}`, {
      method: 'POST',
      headers: { 'xi-api-key': cfg.chave!, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: texto, model_id: modelo, language_code: CODIGO[p.lang] ?? p.lang }),
      signal: AbortSignal.timeout(TEMPO_MS),
    })
    if (!r.ok) {
      const corpo = await r.json().catch(() => null) as { detail?: { status?: string; code?: string } } | null
      return { status: r.status, codigo: String(corpo?.detail?.status ?? corpo?.detail?.code ?? '') }
    }
    return { audio: Buffer.from(await r.arrayBuffer()) }
  }

  async function gerar(p: PedidoVoz, texto: string, k: string): Promise<AudioVoz | { erro: ErroVoz }> {
    const t0 = cfg.agora(), inicio = Date.now()
    const guardado = await doCache(k)
    if (guardado) return { audio: guardado, origem: 'cache', ms: Date.now() - inicio, caracteres: 0, modelo: cfg.modelo }
    if (dia(t0) !== hoje) { hoje = dia(t0); caracteresHoje = 0 }
    // Sem crédito: não insiste (a regra do projeto é parar e avisar, nunca repetir geração).
    if (t0 < semCreditoAte) return { erro: 'sem-credito' }
    if (caracteresHoje + texto.length > cfg.tetoCaracteresDia) { cfg.registrar({ voz: p.voz, erro: 'teto-voz' }); return { erro: 'teto' } }
    try {
      let modelo = cfg.reserva && t0 < reservaAte ? cfg.reserva : cfg.modelo
      let r = await pedir(p, texto, modelo)
      if ('status' in r && r.codigo !== 'quota_exceeded' && (r.status === 400 || r.status === 422) && cfg.reserva && modelo !== cfg.reserva) {
        // O modelo de tempo real não foi aceito neste endpoint: tenta o de reserva e fica nele por uma hora.
        cfg.registrar({ voz: p.voz, erro: `voz-${r.status}-${r.codigo}`.slice(0, 60), modelo })
        modelo = cfg.reserva
        reservaAte = t0 + RESERVA_MS
        r = await pedir(p, texto, modelo)
      }
      if ('status' in r) {
        if (r.codigo === 'quota_exceeded') semCreditoAte = t0 + SEM_CREDITO_MS
        cfg.registrar({ voz: p.voz, erro: `voz-${r.status}-${r.codigo}`.slice(0, 60), modelo, latenciaMs: Date.now() - inicio })
        return { erro: r.codigo === 'quota_exceeded' ? 'sem-credito' : 'falhou' }
      }
      caracteresHoje += texto.length
      await guardar(k, r.audio).catch(() => undefined)
      cfg.registrar({ voz: p.voz, vozCaracteres: texto.length, vozBytes: r.audio.length, modelo, latenciaMs: Date.now() - inicio })
      return { audio: r.audio, origem: 'api', ms: Date.now() - inicio, caracteres: texto.length, modelo }
    } catch (e) {
      cfg.registrar({ voz: p.voz, erro: `voz-${String(e).slice(0, 80)}`, latenciaMs: Date.now() - inicio })
      return { erro: 'falhou' }
    }
  }

  return {
    ligada: () => Boolean(cfg.chave),
    estado: () => ({ ligada: Boolean(cfg.chave), modelo: cfg.modelo, caracteresHoje, teto: cfg.tetoCaracteresDia, semCredito: cfg.agora() < semCreditoAte }),
    falar(p) {
      if (!cfg.chave) return Promise.resolve({ erro: 'desligada' as const })
      const texto = textoFalado(p.texto)
      if (!texto) return Promise.resolve({ erro: 'vazio' as const })
      const k = chaveDe(p, texto)
      // Dois pedidos da mesma fala ao mesmo tempo (o servidor adiantando e o aparelho pedindo) geram uma vez só.
      let andamento = emCurso.get(k)
      if (!andamento) {
        andamento = gerar(p, texto, k).finally(() => { emCurso.delete(k) })
        emCurso.set(k, andamento)
      }
      return andamento
    },
  }
}
