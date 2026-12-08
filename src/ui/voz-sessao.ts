// Conversa contínua por voz (#678), pensada para o Safari do iPhone: um toque abre áudio e microfone,
// a personagem fala balão por balão pelo TTS do servidor, e o jogador pode falar por cima a qualquer momento.
//
// Desenho (tudo testável sem navegador: áudio, microfone, fetch, relógio e reconhecedor são injetados):
// - 1 toque: `iniciar()` desbloqueia o AudioContext e pede o microfone NO MESMO gesto (antes de qualquer await).
// - Saída e entrada no MESMO AudioContext (source → gain → analyser de referência → destination; mic → processador):
//   o iPhone fica numa sessão full-duplex única, com cancelamento de eco do aparelho, sem trocar rota de áudio.
// - Detecção de voz (DetectorVoz): energia na banda da voz (300–3400 Hz), piso de ruído adaptativo e guarda
//   anti-eco contra o nível de saída da personagem (com cauda de ~180 ms). Perfil `alto-falante` exige margem maior
//   e confirmação sustentada (~180 ms); `fone`, margem leve e confirmação curta.
// - Pré-roll: anel de ~800 ms de PCM; a gravação começa com ele, então a 1ª sílaba ("Langsamer…") não se perde.
// - Corte (barge-in): para o áudio atual, esvazia a fila, aborta toda requisição em voo e muda a geração:
//   resposta atrasada de geração antiga é descartada. Só balões que TERMINARAM contam como ouvidos.
// - Pausas de aprendiz: fim de fala só depois de `pausaAprendizMs` de silêncio (padrão 1,5 s).
// - Transcrição: WAV mono compacto ao STT do servidor; se ele não existir (503/offline), reconhecimento do navegador
//   agregando os resultados até o mesmo fim de fala por pausa.
import type { Evidencia, PedidoTurno } from '../core/conversa/tipos.ts'
import type { FabricaReconhecedor, ReconhecedorVoz } from './voz-entrada.ts'
import { codigoVoz } from './voz-entrada.ts'
import { ms, type MetricaTurnoVoz, type OrigemStt, type PerfilAudio, type AncoraTurno } from './voz-metricas.ts'

// ───────────────────────────── adaptadores ─────────────────────────────

export interface QuadroMic {
  /** relógio da sessão (ms) do fim deste bloco */
  t: number
  pcm: Float32Array
  taxa: number
  /** energia já medida na banda da voz (opcional: sem ela, a sessão calcula do PCM) */
  rmsVoz?: number
}

export interface ClipeAudio { duracaoMs: number }

export interface ReproducaoAudio {
  /** resolve com o instante (relógio da sessão) em que o som de fato começou a sair */
  inicio: Promise<number>
  /** 'fim' = tocou até o fim; 'parado' = cortado */
  fim: Promise<'fim' | 'parado'>
  parar(): void
  /** ms já reproduzidos (estimativa pelo relógio do AudioContext) */
  decorridoMs(): number
}

export interface AdaptadorAudio {
  /** Síncrono, dentro do gesto: cria/retoma o contexto e toca 1 amostra de silêncio. */
  desbloquear(): void
  decodificar(b: ArrayBuffer): Promise<ClipeAudio>
  tocar(c: ClipeAudio): ReproducaoAudio
  /** Nível atual da saída da personagem (referência far-end para o anti-eco). */
  npcRms(): number
  fechar(): void
}

export interface AdaptadorMicrofone {
  /** Pede o microfone (a chamada a getUserMedia acontece antes do 1º await). */
  abrir(aoQuadro: (q: QuadroMic) => void): Promise<void>
  fechar(): void
}

export interface Relogio {
  agora(): number
  definir(fn: () => void, ms: number): unknown
  limpar(id: unknown): void
}

export const relogioNavegador: Relogio = {
  agora: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  definir: (fn, t) => setTimeout(fn, t),
  limpar: id => clearTimeout(id as ReturnType<typeof setTimeout>),
}

// ───────────────────────────── sinal: banda de voz, anel, WAV ─────────────────────────────

/** Estado de um filtro passa-banda simples (passa-altas 1ª ordem ~300 Hz + passa-baixas 1ª ordem ~3400 Hz, 2×). */
export interface EstadoBanda { hpX: number; hpY: number; lp1: number; lp2: number; hp2X: number; hp2Y: number }
export const novoEstadoBanda = (): EstadoBanda => ({ hpX: 0, hpY: 0, lp1: 0, lp2: 0, hp2X: 0, hp2Y: 0 })

/** RMS do bloco depois de filtrar para a banda da voz humana (300–3400 Hz). Puro (o estado carrega entre blocos). */
export function rmsBandaVoz(pcm: Float32Array, taxa: number, e: EstadoBanda = novoEstadoBanda()): number {
  if (!pcm.length) return 0
  const dt = 1 / taxa
  const rcH = 1 / (2 * Math.PI * 300)
  const aH = rcH / (rcH + dt)
  const rcL = 1 / (2 * Math.PI * 3400)
  const aL = dt / (rcL + dt)
  let soma = 0
  for (let i = 0; i < pcm.length; i++) {
    const x = pcm[i]
    const h1 = aH * (e.hpY + x - e.hpX); e.hpX = x; e.hpY = h1
    const h2 = aH * (e.hp2Y + h1 - e.hp2X); e.hp2X = h1; e.hp2Y = h2
    e.lp1 += aL * (h2 - e.lp1)
    e.lp2 += aL * (e.lp1 - e.lp2)
    soma += e.lp2 * e.lp2
  }
  return Math.sqrt(soma / pcm.length)
}

/** Anel circular de PCM (pré-roll). */
export class AnelPcm {
  private buf: Float32Array
  private pos = 0
  private cheio = false
  constructor(readonly capacidade: number) { this.buf = new Float32Array(Math.max(1, capacidade)) }
  empurrar(x: Float32Array) {
    const n = this.buf.length
    if (x.length >= n) { this.buf.set(x.subarray(x.length - n)); this.pos = 0; this.cheio = true; return }
    const fim = Math.min(n - this.pos, x.length)
    this.buf.set(x.subarray(0, fim), this.pos)
    if (fim < x.length) this.buf.set(x.subarray(fim), 0)
    const p = this.pos + x.length
    if (p >= n) this.cheio = true
    this.pos = p % n
  }
  /** Cópia em ordem cronológica. */
  copia(): Float32Array {
    if (!this.cheio) return this.buf.slice(0, this.pos)
    const out = new Float32Array(this.buf.length)
    out.set(this.buf.subarray(this.pos))
    out.set(this.buf.subarray(0, this.pos), this.buf.length - this.pos)
    return out
  }
  limpar() { this.pos = 0; this.cheio = false }
}

export const LIMITE_WAV_BYTES = 480 * 1024

/** Reamostra (média por janela) para `alvo` Hz e converte em Int16. */
function reamostrar(pcm: Float32Array, taxa: number, alvo: number): Int16Array {
  const r = taxa / alvo
  const n = Math.floor(pcm.length / r)
  const out = new Int16Array(n)
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * r)
    const b = Math.max(a + 1, Math.floor((i + 1) * r))
    let s = 0
    for (let k = a; k < b && k < pcm.length; k++) s += pcm[k]
    const v = Math.max(-1, Math.min(1, s / (b - a)))
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff
  }
  return out
}

/** WAV mono 16-bit compacto: 16 kHz; se passar do limite, 8 kHz; se ainda passar, fica o final (a fala recente). */
export function codificarWav(pcm: Float32Array, taxa: number, limite = LIMITE_WAV_BYTES): { wav: ArrayBuffer; taxa: number } {
  let alvo = Math.min(16000, taxa)
  let amostras = reamostrar(pcm, taxa, alvo)
  if (44 + amostras.length * 2 > limite) { alvo = Math.min(8000, taxa); amostras = reamostrar(pcm, taxa, alvo) }
  const max = Math.floor((limite - 44) / 2)
  if (amostras.length > max) amostras = amostras.subarray(amostras.length - max)
  const buf = new ArrayBuffer(44 + amostras.length * 2)
  const v = new DataView(buf)
  const txt = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  txt(0, 'RIFF'); v.setUint32(4, 36 + amostras.length * 2, true); txt(8, 'WAVE')
  txt(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, alvo, true); v.setUint32(28, alvo * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  txt(36, 'data'); v.setUint32(40, amostras.length * 2, true)
  new Int16Array(buf, 44).set(amostras)
  return { wav: buf, taxa: alvo }
}

// ───────────────────────────── detecção de voz com guarda anti-eco ─────────────────────────────

export interface ConfigVad {
  /** a voz do microfone precisa passar `margemEco` × nível de saída da personagem */
  margemEco: number
  /** tempo de voz sustentada para confirmar (ms) */
  confirmarMs: number
  /** buraco tolerado durante a confirmação (ms) */
  buracoMs: number
  /** cauda do eco depois que a personagem para (ms) */
  caudaMs: number
  /** voz precisa passar `fatorRuido` × piso de ruído */
  fatorRuido: number
  /** nível mínimo absoluto de voz */
  minimo: number
}

export const PERFIS: Record<PerfilAudio, ConfigVad> = {
  'alto-falante': { margemEco: 0.8, confirmarMs: 180, buracoMs: 80, caudaMs: 180, fatorRuido: 3, minimo: 0.012 },
  fone: { margemEco: 0.25, confirmarMs: 90, buracoMs: 80, caudaMs: 120, fatorRuido: 3, minimo: 0.01 },
}

export type EventoVad = { tipo: 'inicio'; t0: number; t: number } | { tipo: 'fim'; tFim: number; t: number }

/** Detector de voz real: puro, alimentado quadro a quadro com (t, rms da banda de voz, rms de saída da personagem). */
export class DetectorVoz {
  piso = 0.004
  private onset: number | null = null
  private ultimoVozOnset = 0
  private falando = false
  private ultimaVoz = 0
  private npcPico = 0
  private npcT = -Infinity
  ecoRazaoMax = 0
  constructor(public cfg: ConfigVad, public pausaMs: number) {}

  get ativo() { return this.falando }

  /** nível de referência da personagem, segurando o pico pela cauda do eco */
  private referencia(t: number, npc: number): number {
    if (npc >= this.npcPico || t - this.npcT > this.cfg.caudaMs) { this.npcPico = npc; this.npcT = t }
    return this.npcPico
  }

  ehVoz(t: number, rms: number, npc: number): boolean {
    const ref = this.referencia(t, npc)
    const limiar = Math.max(this.cfg.minimo, this.piso * this.cfg.fatorRuido, ref * this.cfg.margemEco)
    return rms > limiar
  }

  processar(t: number, rms: number, npc: number): EventoVad | null {
    const voz = this.ehVoz(t, rms, npc)
    if (!voz && !this.falando) {
      // piso só aprende com silêncio de verdade (sem a personagem falando)
      if (this.npcPico < 1e-3) this.piso = rms < this.piso ? this.piso * 0.8 + rms * 0.2 : this.piso * 0.97 + rms * 0.03
      else if (this.npcPico > 1e-3) this.ecoRazaoMax = Math.max(this.ecoRazaoMax, rms / this.npcPico)
    }
    if (this.falando) {
      if (voz) { this.ultimaVoz = t; return null }
      if (t - this.ultimaVoz >= this.pausaMs) {
        this.falando = false
        this.onset = null
        return { tipo: 'fim', tFim: this.ultimaVoz, t }
      }
      return null
    }
    if (voz) {
      if (this.onset === null) this.onset = t
      this.ultimoVozOnset = t
      if (t - this.onset >= this.cfg.confirmarMs) {
        this.falando = true
        this.ultimaVoz = t
        return { tipo: 'inicio', t0: this.onset, t }
      }
    } else if (this.onset !== null && t - this.ultimoVozOnset > this.cfg.buracoMs) this.onset = null
    return null
  }

  reiniciar() { this.onset = null; this.falando = false }
}

// ───────────────────────────── sessão ─────────────────────────────

export type EstadoVoz = 'parado' | 'ouvindo' | 'pensando' | 'falando' | 'interrompido' | 'texto'

export type Interrupcao = NonNullable<PedidoTurno['interrompeu']>

export interface VozDoTurno { disponivel: boolean; voiceId?: string; modelo?: string }

export interface RespostaVoz<T = unknown> {
  turno: string
  /** `fala[].orig` validada, na ordem dos balões (o que a legenda mostra é o que se ouve) */
  falas: string[]
  voz?: VozDoTurno
  origemModelo: string
  latenciaServidorMs?: number
  dados: T
}

export interface OpcoesEnvio { turno: string; interrompeu?: Interrupcao; sinal: AbortSignal; canal: 'fala' | 'escrita' }

export interface DepsVozSessao<T = unknown> {
  audio: AdaptadorAudio
  microfone: AdaptadorMicrofone
  fetch: typeof fetch
  relogio?: Relogio
  cidade(): string
  npc(): string
  lang(): string
  perfil?: PerfilAudio
  pausaAprendizMs?: number
  /** Manda UM turno (com `modoVoz`) e devolve a resposta sem desenhar; `null` = falhou. */
  enviarTurno(entrada: string, o: OpcoesEnvio): Promise<RespostaVoz<T> | null>
  /** Desenha a resposta (só chamada para a geração atual: resposta atrasada é descartada). */
  aoResposta(r: RespostaVoz<T>): void
  aoTranscricao?(texto: string, origem: OrigemStt): void
  aoEstado?(e: EstadoVoz, msg?: string): void
  /** balão `indice` do turno foi cortado; `ouvidos` são os que terminaram antes */
  aoCorte?(turno: string, indice: number, ouvidos: number[]): void
  /** balão `indice` começou/terminou de tocar (legenda viva) */
  aoBalao?(turno: string, indice: number, tocando: boolean): void
  aoEscuta?(evs: Evidencia[]): void
  aoMetrica?(m: MetricaTurnoVoz): void
  reconhecedor?: FabricaReconhecedor | null
  api?: string
  /** gera ids de turno (padrão: aleatório) */
  novoTurno?(): string
}

interface Baixado { clipe: ClipeAudio | null; tBytes: number; ttfb?: number; total?: number; cache?: string; voiceId?: string; modelo?: string }

const PRE_ROLL_MS = 800

export function criarVozSessao<T = unknown>(d: DepsVozSessao<T>) {
  const rel = d.relogio ?? relogioNavegador
  const api = d.api ?? '/jogo/api'
  const novoId = d.novoTurno ?? (() => `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`)
  let perfil: PerfilAudio = d.perfil ?? 'alto-falante'
  let pausaMs = d.pausaAprendizMs ?? 1500
  const vad = new DetectorVoz(PERFIS[perfil], pausaMs)
  const banda = novoEstadoBanda()
  let anel: AnelPcm | null = null
  let gravacao: Float32Array[] | null = null
  let taxaMic = 48000
  let estado: EstadoVoz = 'parado'
  let ativa = false
  let pronta = false
  let geracao = 0
  const emVoo = new Set<AbortController>()
  let numero = 0
  let sttServidor: boolean | null = null
  type Captura = { r: ReconhecedorVoz; textos: string[]; fim: Promise<void>; acabou: () => void }
  let rec: Captura | null = null
  let recFinalizando: Captura | null = null
  let pendente: Interrupcao | undefined
  let turnoPensando: string | null = null
  let interrompeuAnterior = false
  /** turno sendo reproduzido */
  let atual: { turno: string; falas: string[]; ouvidos: number[]; indice: number; rep: ReproducaoAudio | null; metrica: MetricaTurnoVoz } | null = null
  let manualRep: ReproducaoAudio | null = null
  let confirmacaoEscuta: Promise<void> = Promise.resolve()
  let ultimaResposta: RespostaVoz<T> | null = null

  const mudar = (e: EstadoVoz, msg?: string) => { estado = e; d.aoEstado?.(e, msg) }
  const aguardarJogador = (msg = 'sua vez: pode falar') => {
    if (sttServidor === false && !d.reconhecedor) mudar('texto', 'voz indisponível: escreva')
    else mudar('ouvindo', msg)
  }
  const novoAbort = () => { const a = new AbortController(); emVoo.add(a); return a }
  const soltar = (a: AbortController) => emVoo.delete(a)
  const abortarTudo = () => { for (const a of emVoo) a.abort(); emVoo.clear() }
  const metrica = (turnoId: string, ancora: AncoraTurno, origemStt: OrigemStt): MetricaTurnoVoz => ({
    turnoNumero: ++numero, turnoId, npc: d.npc(), perfilAudio: perfil, interrompeuAnterior, origemStt, origemModelo: '',
    origemAudio: 'texto', ancora, parteCortadaRegistradaComoOuvida: false,
  })
  const publicar = (m: MetricaTurnoVoz) => d.aoMetrica?.({ ...m, ecoRazaoMax: Math.round(vad.ecoRazaoMax * 100) / 100 })

  // ── microfone ──
  function aoQuadro(q: QuadroMic) {
    if (!ativa || !pronta || estado === 'texto' || (sttServidor === false && !d.reconhecedor)) return
    taxaMic = q.taxa
    anel ??= new AnelPcm(Math.round(q.taxa * PRE_ROLL_MS / 1000))
    anel.empurrar(q.pcm)
    if (gravacao) {
      gravacao.push(q.pcm.slice())
      // WAV de 8 kHz comporta ~30 s. Não acumula PCM sem limite numa fala longa.
      const maxQuadros = Math.ceil(30 * q.taxa / Math.max(1, q.pcm.length))
      if (gravacao.length > maxQuadros) gravacao.shift()
    }
    const rms = q.rmsVoz ?? rmsBandaVoz(q.pcm, q.taxa, banda)
    const ev = vad.processar(q.t, rms, d.audio.npcRms())
    if (!ev) return
    if (ev.tipo === 'inicio') aoInicioFala(ev.t0)
    else void aoFimFala(ev.tFim, ev.t)
  }

  function aoInicioFala(t0: number) {
    if (estado === 'texto' || estado === 'parado') return
    if (estado === 'falando' || estado === 'pensando') cortar(t0)
    else mudar('ouvindo', 'ouvindo você…')
    gravacao = [anel ? anel.copia() : new Float32Array(0)]
    if (sttServidor === false) iniciarReconhecedor()
  }

  /** Corte imediato: áudio atual, fila, requisições em voo e geração. */
  function cortar(t0: number) {
    const a = atual
    a?.rep?.parar()
    manualRep?.parar()
    manualRep = null
    atual = null
    abortarTudo()
    geracao++
    const tCorte = rel.agora()
    interrompeuAnterior = true
    if (a) {
      const ouvidos = [...a.ouvidos]
      const restante = a.falas.slice(a.indice)
      const decorrido = a.rep?.decorridoMs() ?? 0
      const trecho = trechoAproximado(a.falas[a.indice] ?? '', decorrido, a.rep ? duracaoDe(a) : 0)
      pendente = { turno: a.turno, falasOuvidas: ouvidos.length, ...(trecho ? { trechoOuvido: trecho } : {}) }
      d.aoCorte?.(a.turno, a.indice, ouvidos)
      a.metrica.inicioInterrupcaoParaCorteMs = ms(tCorte - t0)
      a.metrica.baloesCortados = restante.length
      a.metrica.indicesOuvidos = ouvidos
      publicar(a.metrica)
      void escuta(a.turno, ouvidos, true, trecho)
    } else if (turnoPensando) {
      pendente = { turno: turnoPensando, falasOuvidas: 0 }
    }
    turnoPensando = null
    pararCapturaNavegador()
    mudar('interrompido', 'interrompido: pode falar')
  }

  const duracoes = new WeakMap<ReproducaoAudio, number>()
  const duracaoDe = (a: NonNullable<typeof atual>) => (a.rep ? duracoes.get(a.rep) ?? 0 : 0)
  /** Só contexto para o modelo (não é evidência): palavras aproximadas tocadas do balão cortado. */
  function trechoAproximado(fala: string, decorrido: number, dur: number): string {
    if (!fala || dur <= 0 || decorrido <= 0) return ''
    const palavras = fala.split(/\s+/).filter(Boolean)
    const n = Math.floor(palavras.length * Math.min(1, decorrido / dur))
    return palavras.slice(0, n).join(' ')
  }

  async function aoFimFala(tFim: number, tDet: number) {
    if (!gravacao) return
    const pcm = juntar(gravacao)
    gravacao = null
    const g = geracao
    const turnoId = novoId()
    const origemStt: OrigemStt = sttServidor === false ? (rec ? 'navegador' : 'texto') : 'servidor'
    const m = metrica(turnoId, 'fim-fala', origemStt)
    m.deteccaoFimFalaMs = ms(tDet - tFim)
    turnoPensando = turnoId
    mudar('pensando', 'pensando…')
    const t0 = rel.agora()
    let texto: string | null
    if (origemStt === 'servidor') {
      texto = await transcreverServidor(pcm)
      if (texto === null && g === geracao) {
        // STT do servidor indisponível: daqui em diante, o reconhecimento do navegador
        sttServidor = false
        turnoPensando = null
        numero--
        if (!d.reconhecedor) d.microfone.fechar()
        mudar(d.reconhecedor ? 'ouvindo' : 'texto', d.reconhecedor ? 'não peguei: repita, por favor' : 'voz indisponível: escreva')
        return
      }
    } else texto = await pararReconhecedor()
    if (g !== geracao || !ativa) return
    m.transcricaoMs = ms(rel.agora() - t0)
    if (!texto || !texto.trim()) { turnoPensando = null; numero--; mudar('ouvindo', 'não ouvi bem: fale de novo'); return }
    d.aoTranscricao?.(texto.trim(), origemStt)
    publicar(m)
    await enviarEResponder(texto.trim(), 'fala', m, tFim)
  }

  const juntar = (partes: Float32Array[]) => {
    const n = partes.reduce((s, p) => s + p.length, 0)
    const out = new Float32Array(n)
    let o = 0
    for (const p of partes) { out.set(p, o); o += p.length }
    return out
  }

  async function transcreverServidor(pcm: Float32Array): Promise<string | null> {
    const ac = novoAbort()
    try {
      const { wav } = codificarWav(pcm, taxaMic)
      const r = await d.fetch(`${api}/conversa/transcrever?lang=${encodeURIComponent(d.lang())}&hint=auto`, {
        method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'audio/wav' }, body: wav, signal: ac.signal,
      })
      if (!r.ok) return null
      const b = await r.json() as { ok?: boolean; texto?: string }
      return b.ok === false ? null : String(b.texto ?? '')
    } catch {
      return ac.signal.aborted ? '' : null
    } finally { soltar(ac) }
  }

  function iniciarReconhecedor() {
    if (!d.reconhecedor || rec) return
    try {
      const r = d.reconhecedor()
      r.lang = codigoVoz(d.lang(), 'alvo')
      r.interimResults = false
      r.continuous = true
      const textos: string[] = []
      let acabou = () => {}
      const fim = new Promise<void>(res => { acabou = res })
      r.onresult = ev => {
        // agrega todos os resultados finais da sessão (pausas viram uma frase só)
        const res = Array.from(ev.results as ArrayLike<ArrayLike<{ transcript: string }>>)
        textos.length = 0
        for (const x of res) if (x[0]?.transcript) textos.push(x[0].transcript.trim())
      }
      r.onerror = () => acabou()
      r.onend = () => acabou()
      rec = { r, textos, fim, acabou }
      r.start()
    } catch { rec = null }
  }

  async function pararReconhecedor(): Promise<string> {
    const x = rec
    rec = null
    if (!x) return ''
    recFinalizando = x
    try { x.r.stop() } catch { /* já parado */ }
    let timer: unknown
    await Promise.race([x.fim, new Promise<void>(res => { timer = rel.definir(res, 1500) })])
    rel.limpar(timer)
    if (recFinalizando === x) recFinalizando = null
    return x.textos.join(' ').replace(/\s+/g, ' ').trim()
  }

  function pararCapturaNavegador() {
    for (const x of [rec, recFinalizando]) {
      if (!x) continue
      try { x.r.abort ? x.r.abort() : x.r.stop() } catch { /* já parado */ }
      x.acabou()
    }
    rec = recFinalizando = null
  }

  async function enviarEResponder(texto: string, canal: 'fala' | 'escrita', m: MetricaTurnoVoz, tAncora: number) {
    const g = geracao
    const ac = novoAbort()
    turnoPensando = m.turnoId
    if (estado !== 'pensando') mudar('pensando', 'pensando…')
    const t0 = rel.agora()
    const interrompeu = pendente
    let r: RespostaVoz<T> | null = null
    try {
      await confirmacaoEscuta
      if (g !== geracao || !ativa) return
      r = await d.enviarTurno(texto, { turno: m.turnoId, interrompeu, sinal: ac.signal, canal })
    } catch { r = null } finally { soltar(ac) }
    if (g !== geracao || !ativa) return // geração antiga (houve corte): resposta descartada
    turnoPensando = null
    if (!r) { aguardarJogador('sem resposta agora: fale de novo'); return }
    pendente = undefined
    interrompeuAnterior = false
    m.opusMs = ms(rel.agora() - t0)
    m.opusServidorMs = ms(r.latenciaServidorMs)
    m.origemModelo = r.origemModelo
    m.turnoId = r.turno || m.turnoId
    publicar(m)
    ultimaResposta = r
    d.aoResposta(r)
    await reproduzir(r, m, tAncora, g)
  }

  async function baixar(turno: string, i: number): Promise<Baixado | null> {
    const ac = novoAbort()
    try {
      const r = await d.fetch(`${api}/conversa/voz?turno=${encodeURIComponent(turno)}&i=${i}`, { credentials: 'same-origin', signal: ac.signal })
      if (!r.ok) return null
      const corpo = await r.arrayBuffer()
      const tBytes = rel.agora()
      const h = (k: string) => r.headers.get(k) ?? undefined
      const num = (k: string) => { const v = Number(h(k)); return h(k) === undefined || !Number.isFinite(v) ? undefined : v }
      const clipe = await d.audio.decodificar(corpo).catch(() => null)
      return { clipe, tBytes, ttfb: num('X-TTS-TTFB-Ms'), total: num('X-TTS-Total-Ms'), cache: h('X-TTS-Cache'), voiceId: h('X-TTS-Voice-Id'), modelo: h('X-TTS-Model') }
    } catch { return null } finally { soltar(ac) }
  }

  async function reproduzir(r: RespostaVoz<T>, m: MetricaTurnoVoz, tAncora: number, g: number) {
    if (!r.voz?.disponivel || !r.falas.length) { m.origemAudio = 'texto'; publicar(m); aguardarJogador(); return }
    const a = { turno: r.turno, falas: r.falas, ouvidos: [] as number[], indice: 0, rep: null as ReproducaoAudio | null, metrica: m }
    atual = a
    mudar('falando', 'falando… (pode interromper)')
    let prox = baixar(r.turno, 0)
    for (let i = 0; i < r.falas.length; i++) {
      const b = await prox
      if (g !== geracao || atual !== a) return
      a.rep = null
      a.indice = i
      if (!b?.clipe) {
        // TTS falhou neste balão: a legenda continua; ele não conta como ouvido
        if (i === 0) { m.origemAudio = 'texto'; m.nota = 'TTS do servidor indisponível: só texto'; publicar(m) }
        // Não tocar os seguintes após uma lacuna: o contrato de escuta só aceita prefixos.
        void escuta(r.turno, [...a.ouvidos], true)
        break
      }
      if (i + 1 < r.falas.length) prox = baixar(r.turno, i + 1)
      if (i === 0) {
        m.origemAudio = 'tts'
        m.fimFalaParaBytesMs = ms(b.tBytes - tAncora)
        m.ttsTtfbMs = b.ttfb; m.ttsTotalMs = b.total; m.ttsCache = b.cache; m.voiceId = b.voiceId ?? r.voz.voiceId; m.modeloTts = b.modelo ?? r.voz.modelo
      }
      let rep: ReproducaoAudio
      try { rep = d.audio.tocar(b.clipe) } catch {
        abortarTudo()
        m.nota = 'Reprodução indisponível: legenda preservada'
        if (!a.ouvidos.length) m.origemAudio = 'texto'
        void escuta(r.turno, [...a.ouvidos], true)
        break
      }
      duracoes.set(rep, b.clipe.duracaoMs)
      a.rep = rep
      d.aoBalao?.(r.turno, i, true)
      if (i === 0 || m.fimFalaParaInicioReproducaoMs === undefined) {
        void rep.inicio.then(t => {
          if (g !== geracao || !ativa || !Number.isFinite(t) || m.fimFalaParaInicioReproducaoMs !== undefined) return
          m.fimFalaParaInicioReproducaoMs = ms(t - tAncora)
          m.decodeEStartMs = ms(t - b.tBytes)
          publicar(m)
        })
      }
      const fim = await rep.fim
      d.aoBalao?.(r.turno, i, false)
      if (fim !== 'fim' || g !== geracao || atual !== a) return
      a.ouvidos.push(i)
      // Confirma prefixos concluídos sem depender de chegar ao fim de toda a fila.
      // Entre balões a interrupção já aponta para o próximo, não o que terminou.
      a.rep = null
      a.indice = i + 1
      void escuta(r.turno, [...a.ouvidos], false)
    }
    if (atual !== a) return
    atual = null
    m.indicesOuvidos = [...a.ouvidos]
    publicar(m)
    aguardarJogador()
  }

  function escuta(turno: string, indicesOuvidos: number[], cortada: boolean, trechoOuvido?: string) {
    const ac = novoAbort()
    const p = (async () => {
      try {
        const r = await d.fetch(`${api}/conversa/escuta`, {
          method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, signal: ac.signal,
          body: JSON.stringify({ turno, cidade: d.cidade(), npc: d.npc(), indicesOuvidos, ...(cortada ? { cortada: true } : {}), ...(trechoOuvido ? { trechoOuvido } : {}) }),
        })
        if (r.ok) {
          const b = await r.json() as { evidencias?: Evidencia[] }
          if (Array.isArray(b.evidencias)) d.aoEscuta?.(b.evidencias)
        }
      } catch { /* escuta é melhor-esforço; interrompeu acompanha o próximo turno */ }
      finally { soltar(ac) }
    })()
    confirmacaoEscuta = p
    return p
  }

  async function verificarStt(g: number) {
    const ac = novoAbort()
    try {
      const r = await d.fetch(`${api}/saude`, { credentials: 'same-origin', signal: ac.signal })
      if (g !== geracao || !ativa) return
      if (!r.ok) { sttServidor = false; return }
      const b = await r.json() as { sttConfigurado?: boolean }
      if (g === geracao && ativa && sttServidor === null) sttServidor = b.sttConfigurado === true
    } catch { if (g === geracao && ativa && sttServidor === null) sttServidor = false } finally { soltar(ac) }
  }

  return {
    /**
     * Chamar DIRETO no toque (gesto do usuário): desbloqueia o áudio e pede o microfone antes de qualquer await.
     * `abertura` = resposta que já está na tela (o morador cumprimentou): toca a voz dela, medida a partir do toque.
     */
    async iniciar(abertura?: RespostaVoz<T> | null): Promise<boolean> {
      if (ativa) return true
      const tToque = rel.agora()
      const g = geracao
      ativa = true
      pronta = false
      sttServidor = null
      vad.reiniciar()
      mudar('ouvindo', 'abrindo microfone…')
      try {
        d.audio.desbloquear()
        const pedido = d.microfone.abrir(aoQuadro)
        await Promise.all([pedido, verificarStt(g)])
      } catch {
        if (!ativa || g !== geracao) return false
        this.encerrar()
        mudar('texto', 'microfone bloqueado: libere nas permissões ou escreva')
        return false
      }
      if (!ativa || g !== geracao) return false
      pronta = true
      if (sttServidor === false && !d.reconhecedor) {
        d.microfone.fechar()
      }
      const ab = abertura ?? ultimaResposta
      if (ab) {
        const m = metrica(ab.turno, 'toque', 'texto')
        m.origemModelo = ab.origemModelo
        m.opusServidorMs = ms(ab.latenciaServidorMs)
        await reproduzir(ab, m, tToque, geracao)
      } else aguardarJogador()
      return true
    },
    /** Texto digitado no modo voz: corta o que estiver tocando e segue o mesmo caminho (uma resposta só). */
    async enviarTexto(texto: string) {
      if (!ativa) return
      const t = rel.agora()
      if (estado === 'falando' || estado === 'pensando') cortar(t)
      gravacao = null
      vad.reiniciar()
      pararCapturaNavegador()
      const m = metrica(novoId(), 'envio-texto', 'texto')
      await enviarEResponder(texto, 'escrita', m, t)
    },
    /** Toca um balão pelo áudio do servidor (botão 🔊). Devolve false se não deu (quem chama cai no texto/síntese). */
    async tocarBalao(turno: string, i: number): Promise<boolean> {
      if (!ativa) return false
      if (estado === 'falando' || estado === 'pensando') cortar(rel.agora())
      gravacao = null
      vad.reiniciar()
      pararCapturaNavegador()
      const g = ++geracao
      mudar('falando', 'falando…')
      const b = await baixar(turno, i)
      if (!ativa || g !== geracao) return true // cancelado: não dispara síntese paralela
      if (!b?.clipe) { aguardarJogador(); return false }
      try {
        const rep = d.audio.tocar(b.clipe)
        manualRep = rep
        await rep.fim
        if (g === geracao && ativa) { manualRep = null; aguardarJogador() }
        return true
      } catch { if (g === geracao && ativa) aguardarJogador(); return false }
    },
    /** Registra uma resposta que chegou fora da sessão (ex.: abertura), para tocá-la ao iniciar. */
    lembrar(r: RespostaVoz<T>) { ultimaResposta = r },
    cortarAgora() { if (estado === 'falando' || estado === 'pensando') cortar(rel.agora()) },
    definirPerfil(p: PerfilAudio) { perfil = p; vad.cfg = PERFIS[p] },
    definirPausa(p: number) { pausaMs = p; vad.pausaMs = p },
    perfil: () => perfil,
    pausa: () => pausaMs,
    estado: () => estado,
    ativa: () => ativa,
    pronta: () => pronta,
    sttServidor: () => sttServidor,
    /** Encerramento limpo: microfone, áudio, reconhecedor, requisições, fila e geração. */
    encerrar() {
      if (!ativa && estado === 'parado') return
      ativa = false
      pronta = false
      manualRep?.parar()
      manualRep = null
      atual?.rep?.parar()
      atual = null
      abortarTudo()
      geracao++
      gravacao = null
      anel?.limpar()
      pararCapturaNavegador()
      try { d.microfone.fechar() } catch { /* nada */ }
      try { d.audio.fechar() } catch { /* nada */ }
      pendente = undefined
      confirmacaoEscuta = Promise.resolve()
      turnoPensando = null
      vad.reiniciar()
      mudar('parado', '')
    },
  }
}
export type VozSessao<T = unknown> = ReturnType<typeof criarVozSessao<T>>

// ───────────────────────────── adaptadores do navegador (WebAudio) ─────────────────────────────

type CtxAudio = AudioContext & { outputLatency?: number }
export interface AmbienteNavegador {
  AudioContext?: new (o?: AudioContextOptions) => AudioContext
  webkitAudioContext?: new (o?: AudioContextOptions) => AudioContext
  mediaDevices?: Pick<MediaDevices, 'getUserMedia'>
}

export const RESTRICOES_MIC: MediaStreamConstraints = {
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
}

/**
 * Áudio e microfone no MESMO AudioContext (sessão full-duplex única no iPhone, com o cancelamento de eco do aparelho).
 * Saída: source → gain → analyser (referência far-end) → destination. Entrada: mic → processador (PCM) → ganho 0 → destination.
 */
export function criarAdaptadoresNavegador(amb: AmbienteNavegador = globalThis as unknown as AmbienteNavegador, rel: Relogio = relogioNavegador): { audio: AdaptadorAudio; microfone: AdaptadorMicrofone } {
  let ctx: CtxAudio | null = null
  let ganho: GainNode | null = null
  let ref: AnalyserNode | null = null
  let refBuf: Float32Array<ArrayBuffer> | null = null
  let stream: MediaStream | null = null
  let pedidoMic = 0
  let fonteMic: MediaStreamAudioSourceNode | null = null
  let proc: ScriptProcessorNode | null = null
  let mudo: GainNode | null = null
  const tocando = new Set<AudioBufferSourceNode>()
  const buffers = new WeakMap<ClipeAudio, AudioBuffer>()

  const garantir = (): CtxAudio => {
    if (ctx && ctx.state !== 'closed') return ctx
    const C = amb.AudioContext ?? amb.webkitAudioContext
    if (!C) throw new Error('sem AudioContext')
    ctx = new C({ latencyHint: 'interactive' }) as CtxAudio
    ganho = ctx.createGain()
    ref = ctx.createAnalyser()
    ref.fftSize = 512
    refBuf = new Float32Array(ref.fftSize)
    ganho.connect(ref)
    ref.connect(ctx.destination)
    return ctx
  }

  const audio: AdaptadorAudio = {
    desbloquear() {
      const c = garantir()
      if (c.state === 'suspended') void c.resume().catch(() => {})
      // 1 amostra de silêncio: no iOS, só tocar algo dentro do gesto destrava a saída
      const b = c.createBuffer(1, 1, c.sampleRate)
      const s = c.createBufferSource()
      s.buffer = b
      s.connect(c.destination)
      s.start(0)
    },
    async decodificar(bytes) {
      const c = ctx
      if (!c || c.state === 'closed') throw new Error('áudio encerrado')
      const ab = await c.decodeAudioData(bytes.slice(0))
      const clipe = { duracaoMs: ab.duration * 1000 }
      buffers.set(clipe, ab)
      return clipe
    },
    tocar(clipe) {
      const c = ctx
      if (!c || c.state !== 'running') throw new Error('áudio não desbloqueado')
      const s = c.createBufferSource()
      s.buffer = buffers.get(clipe) ?? null
      s.connect(ganho!)
      tocando.add(s)
      let parado = false
      let fimRes: (v: 'fim' | 'parado') => void = () => {}
      const fim = new Promise<'fim' | 'parado'>(r => { fimRes = r })
      s.onended = () => { tocando.delete(s); try { s.disconnect() } catch { /* já desconectado */ } fimRes(parado ? 'parado' : 'fim') }
      const quando = c.currentTime + 0.005
      s.start(quando)
      // início real: o relógio do contexto passou do instante agendado, + a latência de saída do aparelho
      const inicio = new Promise<number>(res => {
        const ver = () => {
          if (parado || c.state === 'closed') return res(NaN)
          if (c.currentTime >= quando) res(rel.agora() + ((c.outputLatency ?? c.baseLatency ?? 0) * 1000))
          else rel.definir(ver, 5)
        }
        ver()
      })
      return {
        inicio, fim,
        parar() { if (parado) return; parado = true; try { s.stop(0) } catch { /* já parou */ } try { s.disconnect() } catch { /* nada */ } tocando.delete(s); fimRes('parado') },
        decorridoMs: () => Math.max(0, (c.currentTime - quando) * 1000),
      }
    },
    npcRms() {
      if (!ref || !refBuf || !tocando.size) return 0
      ref.getFloatTimeDomainData(refBuf)
      let s = 0
      for (let i = 0; i < refBuf.length; i++) s += refBuf[i] * refBuf[i]
      return Math.sqrt(s / refBuf.length)
    },
    fechar() {
      for (const s of tocando) { try { s.stop(0) } catch { /* nada */ } }
      tocando.clear()
      try { ganho?.disconnect(); ref?.disconnect() } catch { /* nada */ }
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
      ctx = null; ganho = null; ref = null
    },
  }

  const microfone: AdaptadorMicrofone = {
    async abrir(aoQuadro) {
      if (!amb.mediaDevices?.getUserMedia) throw new Error('sem microfone')
      const id = ++pedidoMic
      const pedido = amb.mediaDevices.getUserMedia(RESTRICOES_MIC) // chamado ainda dentro do gesto
      const s = await pedido
      if (id !== pedidoMic || !ctx || ctx.state === 'closed') {
        for (const t of s.getTracks()) t.stop()
        return
      }
      const c = ctx
      stream = s
      fonteMic = c.createMediaStreamSource(s)
      proc = c.createScriptProcessor(1024, 1, 1)
      mudo = c.createGain()
      mudo.gain.value = 0
      proc.onaudioprocess = ev => aoQuadro({ t: rel.agora(), pcm: ev.inputBuffer.getChannelData(0).slice(), taxa: c.sampleRate })
      fonteMic.connect(proc)
      proc.connect(mudo)
      mudo.connect(c.destination)
    },
    fechar() {
      ++pedidoMic
      for (const t of stream?.getTracks() ?? []) t.stop()
      stream = null
      if (proc) proc.onaudioprocess = null
      try { fonteMic?.disconnect(); proc?.disconnect(); mudo?.disconnect() } catch { /* nada */ }
      fonteMic = null; proc = null; mudo = null
    },
  }
  return { audio, microfone }
}
