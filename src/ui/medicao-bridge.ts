// Ponte entre o main.ts e a telemetria mobile (t2: src/ui/medicao-mobile.ts, `?medir=1`) + `window.__fb.perf()`.
// Revisão #689: a versão anterior achava o t2 por import.meta.glob e chamava métodos que ele não tem
// (`registrarRegiao`, `atualizarMedicaoViagem`, `marcar('revelacao')`), não passava o perfil e nunca chamava
// `montar()` — no iPhone, `?medir=1` não mostrava painel nem "Copiar JSON", e o JSON do t2 saía sem marcos
// Frau Hug/Bächle, sem `prontaMs`/`interacaoMs` e sem `desktopEmMobile`. Agora o t2 é importado direto.
import type { PerfilAssets } from '../render/perfis-bridge.ts'
import type { EstadoOndasView } from '../render/scene.ts'
import { createMedicaoMobile as criarMedicaoT2, type MedicaoMobile, type RelatorioMedicao } from './medicao-mobile.ts'

export interface MemoriaPerf {
  geometries: number
  textures: number
  programs: number
  cacheModelos: number
  heap: number | null
  cenasVivas: number
}

export interface AmbientePerf {
  userAgent: string
  viewport: { largura: number; altura: number }
  dpr: number
  toque: boolean
  celular: boolean
  emulacaoProvavel: boolean
  iphoneFisicoProvavel: boolean
  modoMedir: boolean
}

export interface MarcosPerf {
  bootMs: number
  primeiraCenaProntaMs: number | null
  revelacaoMs: number | null
  primeiroPassoMs: number | null
  tempoAteAndarMs: number | null
  frauHugMs: number | null
  baechleMs: number | null
  extras: Record<string, number>
}

export interface RecursosPerf {
  total: number
  bytesTransferidos: number
  bytesCodificados: number
  cacheHttp: number
  modelos: {
    total: number
    mobile: number
    desktop: number
    bytesTransferidos: number
    bytesCodificados: number
    urlsDesktopNoMobile: string[]
  }
  texturas: {
    total: number
    mobile: number
    desktop: number
    bytesTransferidos: number
    bytesCodificados: number
  }
  vozes: {
    total: number
    bytesTransferidos: number
  }
}

export interface QuadrosPerf {
  total: number
  pausas50ms: number
  pausas100ms: number
  maxQuadroMs: number
  p95QuadroMs: number
  fpsMedio: number
}

export interface RelatorioPerfMobile {
  ambiente: AmbientePerf
  perfilAssets: PerfilAssets
  cidade: string | null
  marcos: MarcosPerf
  recursos: RecursosPerf
  quadros: QuadrosPerf
  memoria: MemoriaPerf | null
  ondas: EstadoOndasView | null
  fallbackTexturasReduzidas: number
  /** relatório do t2 (o mesmo do "Copiar JSON" do painel `?medir=1`) */
  telemetriaT2?: RelatorioMedicao
}

export interface OpcoesMedicaoMobile {
  obterPerfilAssets: () => PerfilAssets
  obterMemoria: () => MemoriaPerf | null
  obterOndas: () => EstadoOndasView | null
  obterFallbackTexturas?: () => number
  busca?: string
  agora?: () => number
  /** onde montar o painel `?medir=1` (padrão: document.body; null = sem painel) */
  raiz?: HTMLElement | null
  /** armazenamento do histórico do t2 (padrão: localStorage) */
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'> | null
}

export interface ControladorMedicaoMobile {
  marcar(nome: string, valorMs?: number): void
  registrarRevelacao(cidadeId: string, prontaMs?: number, interacaoMs?: number): void
  atualizarMedicaoViagem(cidadeId: string, prontaMs: number, interacaoMs: number): void
  registrarPrimeiroPasso(cidadeId?: string): void
  registrarRegiao(regiao: 'frau-hug' | 'baechle'): void
  registrarQuadro(dtMs: number): void
  relatorio(): RelatorioPerfMobile
  dispose(): void
}

const MAX_AMOSTRAS_QUADRO = 600

function detectarAmbiente(busca: string): AmbientePerf {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  const largura = typeof window !== 'undefined' ? window.innerWidth : 0
  const altura = typeof window !== 'undefined' ? window.innerHeight : 0
  const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1
  const toque = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches
  const celular = toque || (largura > 0 && altura > 0 && Math.min(largura, altura) < 700)
  const webdriver = typeof navigator !== 'undefined' && Boolean((navigator as { webdriver?: boolean }).webdriver)
  const uaIphone = /iPhone|iPad|iPod/i.test(ua)
  const maxTouch = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints ?? 0) : 0
  const emulacaoProvavel = webdriver || (uaIphone && maxTouch === 0)
  const iphoneFisicoProvavel = uaIphone && !emulacaoProvavel && maxTouch > 0
  const modoMedir = new URLSearchParams(busca).get('medir') === '1'
  return {
    userAgent: ua,
    viewport: { largura, altura },
    dpr,
    toque,
    celular,
    emulacaoProvavel,
    iphoneFisicoProvavel,
    modoMedir,
  }
}

function resumirRecursos(perfil: PerfilAssets): RecursosPerf {
  const base: RecursosPerf = {
    total: 0,
    bytesTransferidos: 0,
    bytesCodificados: 0,
    cacheHttp: 0,
    modelos: { total: 0, mobile: 0, desktop: 0, bytesTransferidos: 0, bytesCodificados: 0, urlsDesktopNoMobile: [] },
    texturas: { total: 0, mobile: 0, desktop: 0, bytesTransferidos: 0, bytesCodificados: 0 },
    vozes: { total: 0, bytesTransferidos: 0 },
  }
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') return base
  const entradas = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
  for (const e of entradas) {
    const url = e.name || ''
    const transfer = typeof e.transferSize === 'number' && Number.isFinite(e.transferSize) ? e.transferSize : 0
    const encoded = typeof e.encodedBodySize === 'number' && Number.isFinite(e.encodedBodySize) ? e.encodedBodySize : 0
    base.total++
    base.bytesTransferidos += transfer
    base.bytesCodificados += encoded
    if (transfer === 0 && encoded > 0) base.cacheHttp++

    if (/\.glb(?:$|\?)/i.test(url)) {
      base.modelos.total++
      base.modelos.bytesTransferidos += transfer
      base.modelos.bytesCodificados += encoded
      if (url.includes('/mobile/modelos/')) {
        base.modelos.mobile++
      } else {
        base.modelos.desktop++
        if (perfil === 'mobile' && !url.includes('/modelos/anim/')) {
          base.modelos.urlsDesktopNoMobile.push(url)
        }
      }
    } else if (/\/texturas\/.*\.(?:jpg|jpeg|png|webp)(?:$|\?)/i.test(url)) {
      base.texturas.total++
      base.texturas.bytesTransferidos += transfer
      base.texturas.bytesCodificados += encoded
      if (url.includes('/mobile/texturas/')) base.texturas.mobile++
      else base.texturas.desktop++
    } else if (/\/voz\/.*\.(?:json|mp3)(?:$|\?)/i.test(url)) {
      base.vozes.total++
      base.vozes.bytesTransferidos += transfer
    }
  }
  return base
}

export function createMedicaoMobile(opcoes: OpcoesMedicaoMobile): ControladorMedicaoMobile {
  const agora = opcoes.agora ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()))
  const busca = opcoes.busca ?? (typeof location !== 'undefined' ? location.search : '')
  const ambiente = detectarAmbiente(busca)
  const bootMs = Math.round(agora())

  let cidadeAtual: string | null = null
  let primeiraCenaProntaMs: number | null = null
  let revelacaoMs: number | null = null
  let primeiroPassoMs: number | null = null
  let frauHugMs: number | null = null
  let baechleMs: number | null = null
  const extras: Record<string, number> = {}

  let totalQuadros = 0
  let pausas50ms = 0
  let pausas100ms = 0
  let maxQuadroMs = 0
  let somaQuadroMs = 0
  const amostrasQuadros: number[] = []

  // t2 é o dono do painel `?medir=1`, do histórico fria × repetida e do JSON copiado no iPhone.
  const t2: MedicaoMobile = criarMedicaoT2({
    busca,
    agora,
    perfil: () => opcoes.obterPerfilAssets(),
    ...(opcoes.raiz !== undefined ? { raiz: opcoes.raiz } : {}),
    ...(opcoes.armazenamento !== undefined ? { armazenamento: opcoes.armazenamento } : {}),
  })
  /** Estado das ondas, memória e fallback entram no JSON do t2 a cada marco (o painel copia o relatório do t2). */
  const anotarEstado = (rotulo: string) => {
    if (!t2.ativa) return
    t2.anotar(`ondas:${rotulo}`, opcoes.obterOndas())
    t2.anotar(`memoria:${rotulo}`, opcoes.obterMemoria())
    t2.anotar('fallbackTexturasReduzidas', opcoes.obterFallbackTexturas?.() ?? 0)
  }
  let viagensMedidas = 0
  t2.montar()

  const resumirQuadros = (): QuadrosPerf => {
    const ordenadas = amostrasQuadros.slice().sort((a, b) => a - b)
    const p95 = ordenadas.length ? ordenadas[Math.min(ordenadas.length - 1, Math.floor(ordenadas.length * 0.95))] : 0
    const media = totalQuadros > 0 ? somaQuadroMs / totalQuadros : 0
    return {
      total: totalQuadros,
      pausas50ms,
      pausas100ms,
      maxQuadroMs: +maxQuadroMs.toFixed(1),
      p95QuadroMs: +p95.toFixed(1),
      fpsMedio: media > 0 ? +(1000 / media).toFixed(1) : 0,
    }
  }

  const montarRelatorio = (): RelatorioPerfMobile => {
    const perfil = opcoes.obterPerfilAssets()
    const telemetriaT2 = t2.ativa ? t2.relatorio() : undefined
    return {
      ambiente,
      perfilAssets: perfil,
      cidade: cidadeAtual,
      marcos: {
        bootMs,
        primeiraCenaProntaMs,
        revelacaoMs,
        primeiroPassoMs,
        tempoAteAndarMs: primeiroPassoMs !== null ? Math.round(primeiroPassoMs - (revelacaoMs ?? bootMs)) : null,
        frauHugMs,
        baechleMs,
        extras: { ...extras },
      },
      recursos: resumirRecursos(perfil),
      quadros: resumirQuadros(),
      memoria: opcoes.obterMemoria(),
      ondas: opcoes.obterOndas(),
      fallbackTexturasReduzidas: opcoes.obterFallbackTexturas?.() ?? 0,
      ...(telemetriaT2 !== undefined ? { telemetriaT2 } : {}),
    }
  }

  return {
    marcar(nome, valorMs = agora()) {
      const v = Math.round(valorMs)
      extras[nome] = v
      if (nome === 'prontaMs' || nome === 'interacaoMs') t2.marcar(nome, v)
      else t2.anotar(nome, v)
    },
    registrarRevelacao(cidadeId, prontaMs, interacaoMs) {
      cidadeAtual = cidadeId
      const t = Math.round(agora())
      if (revelacaoMs === null) revelacaoMs = t
      if (primeiraCenaProntaMs === null && typeof prontaMs === 'number' && prontaMs >= 0) {
        primeiraCenaProntaMs = Math.round(prontaMs)
      }
      extras[`revelacao:${cidadeId}`] = t
      if (typeof interacaoMs === 'number' && interacaoMs >= 0) extras[`interacao:${cidadeId}`] = Math.round(interacaoMs)
      t2.anotar(`revelacao:${cidadeId}`, t)
      anotarEstado('revelacao')
    },
    atualizarMedicaoViagem(cidadeId, prontaMs, interacaoMs) {
      cidadeAtual = cidadeId
      if (primeiraCenaProntaMs === null && prontaMs >= 0) primeiraCenaProntaMs = Math.round(prontaMs)
      if (prontaMs >= 0) extras[`pronta:${cidadeId}`] = Math.round(prontaMs)
      if (interacaoMs >= 0) extras[`interacao:${cidadeId}`] = Math.round(interacaoMs)
      // viagem.medicoes() traz durações desde o início da viagem; o t2 quer ms desde a navegação.
      // Só a 1ª chegada (abertura do jogo) define prontaMs/interacaoMs do t2; as viagens seguintes viram anotação.
      if (viagensMedidas++ === 0 && interacaoMs >= 0) {
        const fim = agora()
        const inicio = fim - interacaoMs
        if (prontaMs >= 0) t2.marcar('prontaMs', inicio + prontaMs)
        t2.marcar('interacaoMs', fim)
      } else {
        t2.anotar(`viagem:${cidadeId}`, { prontaMs: Math.round(prontaMs), interacaoMs: Math.round(interacaoMs) })
      }
    },
    registrarPrimeiroPasso(cidadeId) {
      if (primeiroPassoMs !== null) return
      primeiroPassoMs = Math.round(agora())
      if (cidadeId) extras[`primeiro-passo:${cidadeId}`] = primeiroPassoMs
      anotarEstado('primeiro-passo')
      t2.registrarPrimeiroPasso()
    },
    registrarRegiao(regiao) {
      const t = Math.round(agora())
      if (regiao === 'frau-hug') {
        if (frauHugMs !== null) return
        frauHugMs = t
      } else if (regiao === 'baechle') {
        if (baechleMs !== null) return
        baechleMs = t
      }
      extras[regiao] = t
      t2.registrarMarco(regiao)
      anotarEstado(regiao)
    },
    registrarQuadro(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return
      totalQuadros++
      somaQuadroMs += dtMs
      if (dtMs > maxQuadroMs) maxQuadroMs = dtMs
      if (dtMs >= 50) pausas50ms++
      if (dtMs >= 100) pausas100ms++
      if (amostrasQuadros.length < MAX_AMOSTRAS_QUADRO) amostrasQuadros.push(dtMs)
      else amostrasQuadros[totalQuadros % MAX_AMOSTRAS_QUADRO] = dtMs
      t2.registrarQuadro(dtMs)
    },
    relatorio: montarRelatorio,
    dispose() {
    },
  }
}
