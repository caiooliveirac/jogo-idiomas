// Voz dos moradores na conversa livre (08/12): toca o áudio de nativo que o servidor gera para cada fala do
// turno (server/voz.ts). A voz do navegador saiu: sem áudio do servidor, a conversa segue em texto.
// Um único elemento de áudio, destravado no primeiro toque do jogador (o Safari do iPhone só deixa tocar sem
// gesto um elemento que já tocou com gesto). As falas do turno são pedidas juntas e tocam em ordem; qualquer
// ação do jogador (enviar, abrir o microfone, fechar) corta na hora a fala e a fila.
// Sem DOM direto: áudio, fetch e relógio entram por parâmetro (testável sem navegador).

export interface ElementoAudio {
  src: string
  playbackRate: number
  preservesPitch?: boolean
  play(): Promise<void>
  pause(): void
  onended: (() => void) | null
  onerror: (() => void) | null
  onplaying: (() => void) | null
}

export interface DepsVozNpc {
  fetch?: typeof fetch
  novoAudio?: () => ElementoAudio
  /** Blob → endereço tocável (URL.createObjectURL) e a liberação dele. */
  enderecoDe?: (b: Blob) => string
  soltar?: (endereco: string) => void
  /** Som do jogo desligado: nada toca e nada é pedido. */
  mudo(): boolean
  /** Diz se o aparelho está sem rede (padrão: `navigator.onLine === false`, só com o fetch do navegador). */
  semRede?(): boolean
  agora?: () => number
}

/** Tempos de uma fala, para a medição no próprio aparelho (ms no relógio do aparelho). */
export interface MedidaVoz {
  /** Do pedido do áudio até os bytes estarem no aparelho. */
  recebidoMs: number
  /** Do pedido do áudio até o som começar de fato (evento `playing`), não só os bytes chegarem. */
  tocandoMs: number
  /** Quanto o servidor levou para ter o áudio e se veio do cache ou da API. */
  servidorMs: number | null
  origem: string
}

export interface OpcoesFalar {
  /** Velocidade (A1 ouve um pouco mais devagar, sem mudar o tom). */
  ritmo?: number
  aoComecar?(m: MedidaVoz): void
  /** `inteira` = tocou até o fim; false = cortada, muda ou sem áudio. */
  aoAcabar?(inteira: boolean): void
}

export type VozNpc = ReturnType<typeof criarVozNpc>

interface Clipe { endereco: string | null; recebido: number; servidorMs: number | null; origem: string }
const TETO_CLIPES = 60

/** Um décimo de segundo de silêncio (WAV): toca dentro do gesto do jogador para destravar o elemento. */
function silencio(): Blob {
  const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer)
  const txt = (o: number, s: string) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i) }
  txt(0, 'RIFF'); v.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); txt(36, 'data'); v.setUint32(40, n, true)
  b.fill(128, 44)
  return new Blob([b], { type: 'audio/wav' })
}

export function criarVozNpc(d: DepsVozNpc) {
  const f = d.fetch ?? fetch.bind(globalThis)
  const semRede = d.semRede ?? (() => !d.fetch && typeof navigator !== 'undefined' && navigator.onLine === false)
  const agora = d.agora ?? (() => performance.now())
  const enderecoDe = d.enderecoDe ?? ((b: Blob) => URL.createObjectURL(b))
  const soltar = d.soltar ?? ((u: string) => URL.revokeObjectURL(u))
  const novoAudio = d.novoAudio ?? (() => new Audio() as unknown as ElementoAudio)
  const clipes = new Map<string, Promise<Clipe>>()
  let audio: ElementoAudio | null = null
  let destravado = false
  /** Cada `falar` ou `parar` muda a vez: o que estava na fila desiste. */
  let vez = 0
  let tocando = false
  let indisponivel = ''

  const elemento = () => (audio ??= novoAudio())

  /** Chamar dentro de um gesto do jogador (toque, tecla, enviar): depois disso o áudio pode tocar sozinho. */
  function destravar() {
    if (destravado) return
    destravado = true
    try {
      const a = elemento()
      a.src = enderecoDe(silencio())
      void a.play().then(() => { if (!tocando) a.pause() }).catch(() => { destravado = false })
    } catch { destravado = false }
  }

  function buscar(url: string): Promise<Clipe> {
    let c = clipes.get(url)
    if (c) return c
    const t0 = agora()
    c = (async (): Promise<Clipe> => {
      const vazio = (origem: string): Clipe => ({ endereco: null, recebido: agora() - t0, servidorMs: null, origem })
      if (semRede()) return vazio('sem-rede')
      try {
        const r = await f(url, { credentials: 'same-origin' })
        if (r.status === 204) return vazio('sem-fala')
        if (!r.ok) {
          // O servidor diz por que não há voz (desligada, sem crédito, teto do dia); a conversa segue em texto.
          const erro = (await r.json().catch(() => null) as { erro?: string } | null)?.erro ?? `voz-${r.status}`
          if (r.status === 503) indisponivel = erro
          return vazio(erro)
        }
        indisponivel = ''
        const blob = await r.blob()
        const ms = Number(r.headers.get('x-voz-ms'))
        return { endereco: enderecoDe(blob), recebido: agora() - t0, servidorMs: Number.isFinite(ms) ? ms : null, origem: r.headers.get('x-voz-origem') ?? 'api' }
      } catch { return vazio('sem-rede') }
    })()
    clipes.set(url, c)
    // Áudio que falhou não fica guardado (a próxima tentativa pede de novo); os bons ficam para o 🔊 repetir.
    void c.then(x => { if (!x.endereco) clipes.delete(url) })
    if (clipes.size > TETO_CLIPES) {
      const [velha, p] = clipes.entries().next().value as [string, Promise<Clipe>]
      clipes.delete(velha)
      void p.then(x => { if (x.endereco) soltar(x.endereco) })
    }
    return c
  }

  /** Corta a fala em curso e a fila. Devolve em quantos ms o áudio parou (null = nada tocava). */
  function parar(): number | null {
    vez++
    if (!tocando || !audio) { tocando = false; return null }
    const t0 = agora()
    audio.onended = audio.onerror = audio.onplaying = null
    audio.pause()
    tocando = false
    return agora() - t0
  }

  /** Toca as falas em ordem (os áudios são pedidos todos de uma vez). Uma chamada nova corta a anterior. */
  async function falar(urls: readonly string[], o: OpcoesFalar = {}): Promise<void> {
    parar()
    if (d.mudo() || !urls.length) { o.aoAcabar?.(false); return }
    const minha = vez
    const t0 = agora()
    const pedidos = urls.map(buscar)
    let comecou = false, tocou = 0
    for (const pedido of pedidos) {
      const clipe = await pedido
      if (minha !== vez) return
      if (!clipe.endereco) continue
      const a = elemento()
      const fim = new Promise<boolean>(resolver => {
        a.onplaying = () => {
          if (comecou) return
          comecou = true
          o.aoComecar?.({ recebidoMs: clipe.recebido, tocandoMs: agora() - t0, servidorMs: clipe.servidorMs, origem: clipe.origem })
        }
        a.onended = () => resolver(true)
        a.onerror = () => resolver(false)
      })
      a.src = clipe.endereco
      a.playbackRate = o.ritmo ?? 1
      a.preservesPitch = true
      tocando = true
      const ok = await a.play().then(() => fim, () => false)
      if (minha !== vez) return
      tocando = false
      if (ok) tocou++
    }
    o.aoAcabar?.(tocou > 0)
  }

  return {
    destravar, falar, parar,
    falando: () => tocando,
    mudo: () => d.mudo(),
    /** Motivo de o servidor não ter voz agora ('' = tem): `voz-desligada`, `voz-sem-credito`, `voz-teto`, `voz-falhou`. */
    indisponivel: () => indisponivel,
  }
}

/** O que dizer ao jogador quando não há voz (uma linha, sem jargão). */
export function avisoSemVoz(motivo: string): string {
  if (!motivo) return ''
  if (motivo === 'voz-sem-credito') return 'Sem voz agora (a conta de voz ficou sem crédito): a conversa segue em texto.'
  if (motivo === 'voz-teto') return 'A voz de hoje acabou (teto diário): a conversa segue em texto.'
  return 'Sem voz agora: a conversa segue em texto.'
}
