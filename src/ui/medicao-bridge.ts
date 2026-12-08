// Ponte resiliente para a telemetria mobile (t2: src/ui/medicao-mobile.ts, `?medir=1`) e `window.__fb.perf()`.
// Quando t2 estiver integrado na branch, delega automaticamente para `src/ui/medicao-mobile.ts` via import.meta.glob;
// enquanto roda isolado, fornece o controlador completo com ambiente, perfil, marcas, recursos/bytes, quadros, memória e ondas.
import type { PerfilAssets } from '../render/perfis-bridge.ts'
import type { EstadoOndasView } from '../render/scene.ts'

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
  telemetriaT2?: unknown
}

export interface OpcoesMedicaoMobile {
  obterPerfilAssets: () => PerfilAssets
  obterMemoria: () => MemoriaPerf | null
  obterOndas: () => EstadoOndasView | null
  obterFallbackTexturas?: () => number
  busca?: string
  agora?: () => number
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

interface ModuloMedicaoT2 {
  createMedicaoMobile?: (opcoes?: Record<string, unknown>) => Record<string, unknown>
}

// Descoberta em tempo de build/teste sem erro quando `src/ui/medicao-mobile.ts` ainda não existe na branch.
const modulosT2 = import.meta.glob<ModuloMedicaoT2>('./medicao-mobile.ts', { eager: true })
const moduloT2: ModuloMedicaoT2 | null = Object.values(modulosT2)[0] ?? null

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

function chamarSeFuncao(obj: Record<string, unknown> | null, nome: string, ...args: unknown[]): unknown {
  if (!obj) return undefined
  const fn = obj[nome]
  if (typeof fn !== 'function') return undefined
  try {
    return (fn as (...a: unknown[]) => unknown).apply(obj, args)
  } catch {
    return undefined
  }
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

  // Delega para t2 (`src/ui/medicao-mobile.ts`) automaticamente quando presente na branch.
  let ctrlT2: Record<string, unknown> | null = null
  if (typeof moduloT2?.createMedicaoMobile === 'function') {
    try {
      ctrlT2 = moduloT2.createMedicaoMobile({
        ativo: ambiente.modoMedir,
        obterPerfilAssets: opcoes.obterPerfilAssets,
        obterMemoria: opcoes.obterMemoria,
        obterOndas: opcoes.obterOndas,
      }) ?? null
    } catch {
      ctrlT2 = null
    }
  }

  let painelEl: HTMLElement | null = null
  let timerPainel: ReturnType<typeof setInterval> | null = null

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
    const telemetriaT2 = ctrlT2
      ? (chamarSeFuncao(ctrlT2, 'relatorio') ?? chamarSeFuncao(ctrlT2, 'resumo') ?? chamarSeFuncao(ctrlT2, 'perf') ?? chamarSeFuncao(ctrlT2, 'snapshot'))
      : undefined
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

  // Painel enxuto `?medir=1` quando t2 ainda não montou o seu próprio cartão de telemetria.
  if (ambiente.modoMedir && !ctrlT2 && typeof document !== 'undefined' && document.body) {
    const el = document.createElement('aside')
    el.id = 'medicao-mobile'
    el.dataset.medir = '1'
    el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:40;max-width:300px;background:rgba(32,27,24,.92);color:#fbf5ea;font:12px/1.35 ui-monospace,monospace;padding:8px 10px;border-radius:10px;border:1px solid #d8c6a8;pointer-events:auto;'
    document.body.appendChild(el)
    painelEl = el
    const atualizarPainel = () => {
      if (!painelEl) return
      const r = montarRelatorio()
      const o = r.ondas
      const ondasTxt = o
        ? `O0 ${o.inicial.prontos}/${o.inicial.total} · O1 ${o.corredor.prontos}/${o.corredor.total} · O2 ${o.resto.prontos}/${o.resto.total}`
        : '—'
      painelEl.textContent =
        `[${r.perfilAssets}] rev:${r.marcos.revelacaoMs ?? '—'}ms · 1ºpasso:${r.marcos.primeiroPassoMs ?? '—'}ms · ` +
        `fps:${r.quadros.fpsMedio} (p50:${r.quadros.pausas50ms} p100:${r.quadros.pausas100ms}) · ${ondasTxt}`
    }
    atualizarPainel()
    timerPainel = setInterval(atualizarPainel, 500)
  }

  return {
    marcar(nome, valorMs = agora()) {
      const v = Math.round(valorMs)
      extras[nome] = v
      chamarSeFuncao(ctrlT2, 'marcar', nome, v)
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
      chamarSeFuncao(ctrlT2, 'registrarRevelacao', cidadeId, prontaMs, interacaoMs)
      chamarSeFuncao(ctrlT2, 'marcar', 'revelacao', t)
    },
    atualizarMedicaoViagem(cidadeId, prontaMs, interacaoMs) {
      cidadeAtual = cidadeId
      if (primeiraCenaProntaMs === null && prontaMs >= 0) primeiraCenaProntaMs = Math.round(prontaMs)
      if (prontaMs >= 0) extras[`pronta:${cidadeId}`] = Math.round(prontaMs)
      if (interacaoMs >= 0) extras[`interacao:${cidadeId}`] = Math.round(interacaoMs)
      chamarSeFuncao(ctrlT2, 'atualizarMedicaoViagem', cidadeId, prontaMs, interacaoMs)
    },
    registrarPrimeiroPasso(cidadeId) {
      if (primeiroPassoMs !== null) return
      primeiroPassoMs = Math.round(agora())
      if (cidadeId) extras[`primeiro-passo:${cidadeId}`] = primeiroPassoMs
      chamarSeFuncao(ctrlT2, 'registrarPrimeiroPasso', cidadeId ?? cidadeAtual ?? undefined)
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
      chamarSeFuncao(ctrlT2, 'registrarRegiao', regiao)
      chamarSeFuncao(ctrlT2, 'marcar', regiao, t)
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
      chamarSeFuncao(ctrlT2, 'registrarQuadro', dtMs)
    },
    relatorio: montarRelatorio,
    dispose() {
      if (timerPainel !== null) { clearInterval(timerPainel); timerPainel = null }
      if (painelEl) { painelEl.remove(); painelEl = null }
      chamarSeFuncao(ctrlT2, 'dispose')
    },
  }
}
