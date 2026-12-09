// Cliente STT opcional da conversa livre (ElevenLabs `/v1/speech-to-text`, padrão `scribe_v1`).
// Roda EXCLUSIVAMENTE no servidor com a mesma `ELEVENLABS_API_KEY`; sem chave, a rota devolve 503 limpo.
import { languageCodeParaTtsFallback } from './voz-compat.ts'

export interface PedidoStt {
  audio: Buffer
  contentType: string
  /** Idioma alvo do NPC (usado para fallback/log e quando hint solicita explicitamente). */
  lang?: string
  /** Hint de idioma opcional (`de`, `pt`, `1`/`true` usa `lang`; `auto`/`omitir`/ausente omite para code-switching). */
  hint?: string
  signal?: AbortSignal
}

export interface ResultadoStt {
  texto: string
  latenciaMs: number
  idioma: string
  origem: 'servidor'
}

export interface ServicoStt {
  readonly modelo: string
  transcrever(ped: PedidoStt): Promise<ResultadoStt>
}

export interface ConfigStt {
  apiKey: string
  modelo?: string
  baseUrl?: string
  agora?: () => number
  registrar?: (linha: Record<string, unknown>) => void
  fetchImpl?: typeof fetch
}

export class ErroStt extends Error {
  readonly codigo: 'provedor' | 'abortado' | 'invalido'
  constructor(codigo: ErroStt['codigo'], mensagem: string) {
    super(mensagem)
    this.name = 'ErroStt'
    this.codigo = codigo
  }
}

const MIME_EXT: Record<string, string> = {
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mp4': 'mp4',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
}

export const AUDIO_MIMES_ACEITOS = new Set(Object.keys(MIME_EXT))

const HINT_AUTO = new Set(['auto', 'none', 'omitir', 'off', 'false', '0', 'mix', 'multilingue'])
const HINT_FORCAR_LANG = new Set(['1', 'true', 'on', 'sim'])

/** Resolve `language_code` opcional para o Scribe. Omitir permite code-switching natural com português. */
export function resolverLanguageCodeStt(lang?: string, hint?: string): string | undefined {
  const h = (hint ?? '').trim().toLowerCase()
  const l = (lang ?? '').trim().toLowerCase()
  if (!h || HINT_AUTO.has(h)) return undefined
  if (HINT_FORCAR_LANG.has(h)) return l ? languageCodeParaTtsFallback(l) : undefined
  if (/^[a-z]{2,3}$/.test(h)) return languageCodeParaTtsFallback(h)
  return undefined
}

function ehAborto(e: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true
  if (e instanceof ErroStt && e.codigo === 'abortado') return true
  if (e instanceof Error && (e.name === 'AbortError' || /abort/i.test(e.message))) return true
  return false
}

export function criarServicoStt(cfg: ConfigStt): ServicoStt {
  const modelo = cfg.modelo ?? 'scribe_v1'
  const baseUrl = (cfg.baseUrl ?? 'https://api.elevenlabs.io').replace(/\/+$/, '')
  const agora = cfg.agora ?? Date.now
  const registrar = cfg.registrar ?? (() => undefined)
  const fetchImpl = cfg.fetchImpl ?? fetch

  return {
    modelo,

    async transcrever(ped) {
      if (ped.signal?.aborted) throw new ErroStt('abortado', 'transcrição cancelada')
      if (!ped.audio.length) throw new ErroStt('invalido', 'áudio vazio')

      const mimeBase = ped.contentType.split(';')[0].trim().toLowerCase()
      const ext = MIME_EXT[mimeBase]
      if (!ext) throw new ErroStt('invalido', 'formato de áudio não suportado')

      const form = new FormData()
      form.append('model_id', modelo)
      form.append('file', new Blob([new Uint8Array(ped.audio)], { type: mimeBase }), `fala.${ext}`)
      const languageCode = resolverLanguageCodeStt(ped.lang, ped.hint)
      if (languageCode) form.append('language_code', languageCode)

      const t0 = agora()
      try {
        const resp = await fetchImpl(`${baseUrl}/v1/speech-to-text`, {
          method: 'POST',
          headers: { 'xi-api-key': cfg.apiKey },
          body: form,
          signal: ped.signal,
        })
        const latenciaMs = Math.max(0, agora() - t0)
        if (!resp.ok) {
          let detalhe = ''
          try { detalhe = (await resp.text()).slice(0, 160) } catch { /* ignora */ }
          registrar({ tipo: 'stt', modelo, bytes: ped.audio.length, lang: ped.lang ?? '', status: resp.status, erro: detalhe || `http-${resp.status}`, latenciaMs, ok: false })
          throw new ErroStt('provedor', `ElevenLabs STT HTTP ${resp.status}`)
        }
        const j = await resp.json() as { text?: unknown; language_code?: unknown }
        const texto = typeof j.text === 'string' ? j.text.trim() : ''
        const idioma = typeof j.language_code === 'string' && j.language_code.trim()
          ? j.language_code.trim()
          : (languageCode ?? (ped.lang ?? '').trim())
        registrar({ tipo: 'stt', modelo, bytes: ped.audio.length, idioma, chars: texto.length, latenciaMs, ok: true })
        return { texto, latenciaMs, idioma, origem: 'servidor' }
      } catch (e) {
        if (e instanceof ErroStt) throw e
        const latenciaMs = Math.max(0, agora() - t0)
        if (ehAborto(e, ped.signal)) {
          registrar({ tipo: 'stt', modelo, bytes: ped.audio.length, erro: 'abortado', latenciaMs, ok: false })
          throw new ErroStt('abortado', 'transcrição cancelada')
        }
        registrar({ tipo: 'stt', modelo, bytes: ped.audio.length, erro: String(e).slice(0, 160), latenciaMs, ok: false })
        throw new ErroStt('provedor', 'falha ao transcrever áudio')
      }
    },
  }
}
