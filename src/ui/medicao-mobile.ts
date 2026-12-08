// Medição acionável no celular (#663, missão #653): `?medir=1` liga um painel discreto com tempo até andar,
// pausas de quadro no caminho Frau Hug → Bächle, pedidos/bytes por perfil e o ambiente (iPhone físico ×
// emulação). Sem `?medir=1` o controlador é inerte: nenhum DOM, nenhum timer, `registrarQuadro` não guarda nada.
// Sem three: o renderer WebGL entra só como texto (deps.rendererWebgl). Consumo: `window.__fb.perf()` (t3/t4).

export type TipoAmbiente = 'iphone-fisico' | 'emulacao-mobile' | 'desktop' | 'android-fisico'

export interface EntradaAmbiente {
  userAgent: string
  /** UNMASKED_RENDERER_WEBGL (ex.: "Apple GPU", "ANGLE (Google, Vulkan … SwiftShader …)") */
  rendererWebgl?: string | null
  viewport?: { w: number; h: number } | null
  dpr?: number | null
  maxTouchPoints?: number | null
  webdriver?: boolean | null
}

export interface Ambiente {
  tipoAmbiente: TipoAmbiente
  /** GPU por software (SwiftShader, llvmpipe…): FPS não representa aparelho real */
  gpuSoftware: boolean
  plataforma: 'ios' | 'android' | 'desktop'
  navegador: string
  rendererWebgl: string | null
  viewport: { w: number; h: number } | null
  dpr: number | null
  /** por que foi classificado assim (legível no relatório) */
  motivos: string[]
}

export function medicaoAtiva(busca: string | URLSearchParams | null | undefined): boolean {
  if (!busca) return false
  const q = typeof busca === 'string' ? new URLSearchParams(busca) : busca
  return q.get('medir') === '1'
}

const GPU_SOFTWARE = /swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render|mesa offscreen/i

export function classificarAmbiente(a: EntradaAmbiente): Ambiente {
  const ua = a.userAgent ?? ''
  const r = (a.rendererWebgl ?? '').trim() || null
  const motivos: string[] = []
  const headless = /HeadlessChrome|Headless/i.test(ua) || a.webdriver === true
  const gpuSoftware = !!r && GPU_SOFTWARE.test(r)
  // iPadOS 13+ se apresenta como Macintosh; o toque denuncia
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (a.maxTouchPoints ?? 0) > 1)
  const android = /Android/i.test(ua)
  const mobileUa = ios || android || /Mobile/i.test(ua)
  const appleGpu = !!r && /Apple/i.test(r) && !gpuSoftware
  const navegador = /CriOS/.test(ua) ? 'Chrome iOS' : /FxiOS/.test(ua) ? 'Firefox iOS' : ios && /Safari/.test(ua) ? 'Safari iOS'
    : /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'outro'
  let tipo: TipoAmbiente
  if (headless) motivos.push('navegador headless/automatizado')
  if (gpuSoftware) motivos.push(`GPU por software (${r})`)
  if (headless || gpuSoftware) {
    tipo = mobileUa || headless ? 'emulacao-mobile' : 'desktop'
    if (!mobileUa && headless) motivos.push('UA de desktop, mas sem GPU real: tratado como emulação')
  } else if (ios) {
    // Todo navegador no iOS é WebKit e expõe "Apple GPU"; outro renderer com UA de iPhone = emulação no desktop
    if (r && !appleGpu) { tipo = 'emulacao-mobile'; motivos.push(`UA de iPhone com GPU de desktop (${r})`) }
    else { tipo = 'iphone-fisico'; motivos.push(r ? 'WebKit iOS com Apple GPU' : 'UA iOS (renderer WebGL não informado)') }
  } else if (android) {
    tipo = 'android-fisico'; motivos.push(r ? `Android com ${r}` : 'UA Android')
  } else if (mobileUa) {
    tipo = 'emulacao-mobile'; motivos.push('UA móvel sem plataforma reconhecida')
  } else {
    tipo = 'desktop'; motivos.push('UA de desktop')
  }
  return { tipoAmbiente: tipo, gpuSoftware, plataforma: ios ? 'ios' : android ? 'android' : 'desktop', navegador, rendererWebgl: r, viewport: a.viewport ?? null, dpr: a.dpr ?? null, motivos }
}

export interface ResumoQuadros {
  quadros: number
  fpsMedio: number
  p50Ms: number
  p95Ms: number
  maxMs: number
  pausas50ms: number
  pausas100ms: number
}

const um = (n: number) => Math.round(n * 10) / 10
/** Percentil pelo posto mais próximo (sem interpolar: o p95 é um quadro que de fato aconteceu). */
const percentil = (ordenado: readonly number[], p: number) =>
  ordenado.length ? ordenado[Math.min(ordenado.length - 1, Math.max(0, Math.ceil((p / 100) * ordenado.length) - 1))] : 0

export function resumirQuadros(deltasMs: readonly number[]): ResumoQuadros {
  const d = deltasMs.filter(x => Number.isFinite(x) && x >= 0)
  if (!d.length) return { quadros: 0, fpsMedio: 0, p50Ms: 0, p95Ms: 0, maxMs: 0, pausas50ms: 0, pausas100ms: 0 }
  const ord = [...d].sort((a, b) => a - b)
  const soma = d.reduce((s, x) => s + x, 0)
  return {
    quadros: d.length,
    fpsMedio: soma > 0 ? um(1000 * d.length / soma) : 0,
    p50Ms: um(percentil(ord, 50)),
    p95Ms: um(percentil(ord, 95)),
    maxMs: um(ord[ord.length - 1]),
    pausas50ms: d.filter(x => x > 50).length,
    pausas100ms: d.filter(x => x > 100).length,
  }
}

/** O que importa de um PerformanceResourceTiming (aceita o objeto do navegador ou um literal de teste). */
export interface EntradaRecurso { name: string; transferSize?: number; encodedBodySize?: number; decodedBodySize?: number }

export const CATEGORIAS_RECURSO = ['mobile/modelos', 'mobile/texturas', 'modelos', 'texturas', 'voz'] as const
export type CategoriaRecurso = typeof CATEGORIAS_RECURSO[number]

export interface GrupoRecursos { pedidos: number; transferBytes: number; encodedBytes: number; cacheHttp: number }

export interface ResumoRecursos {
  grupos: Record<CategoriaRecurso, GrupoRecursos>
  total: GrupoRecursos
  /** mesmo arquivo pedido mais de uma vez (sem contar a query) */
  duplicados: string[]
  /** mesmo asset baixado nas duas variantes (desktop e mobile) */
  duasVariantes: string[]
  /** em perfil mobile: pedidos à variante desktop (2K) de modelos/texturas */
  desktopEmMobile: string[]
  alertas: string[]
}

function caminho(url: string): string {
  try { return new URL(url, 'http://x').pathname } catch { return url.split(/[?#]/)[0] }
}

export function categoriaRecurso(url: string): { categoria: CategoriaRecurso; relativo: string } | null {
  const p = caminho(url)
  for (const c of CATEGORIAS_RECURSO) {
    const i = p.indexOf(`/${c}/`)
    if (i < 0) continue
    // "modelos/" também casa dentro de "mobile/modelos/": a ordem de CATEGORIAS_RECURSO resolve
    return { categoria: c, relativo: p.slice(i + c.length + 2) }
  }
  return null
}

export function resumirRecursos(entries: readonly EntradaRecurso[], perfil: 'mobile' | 'desktop' | null = null): ResumoRecursos {
  const vazio = (): GrupoRecursos => ({ pedidos: 0, transferBytes: 0, encodedBytes: 0, cacheHttp: 0 })
  const grupos = Object.fromEntries(CATEGORIAS_RECURSO.map(c => [c, vazio()])) as Record<CategoriaRecurso, GrupoRecursos>
  const total = vazio()
  const vistos = new Map<string, number>()
  const variantes = new Map<string, Set<'mobile' | 'desktop'>>()
  const desktopEmMobile: string[] = []
  for (const e of entries) {
    const cat = categoriaRecurso(e.name)
    if (!cat) continue
    const g = grupos[cat.categoria]
    const tr = e.transferSize ?? 0, enc = e.encodedBodySize ?? 0
    const cache = tr === 0 && enc > 0 ? 1 : 0
    for (const x of [g, total]) { x.pedidos++; x.transferBytes += tr; x.encodedBytes += enc; x.cacheHttp += cache }
    const p = caminho(e.name)
    vistos.set(p, (vistos.get(p) ?? 0) + 1)
    if (cat.categoria !== 'voz') {
      const chave = `${cat.categoria.replace('mobile/', '')}/${cat.relativo}`
      const lado = cat.categoria.startsWith('mobile/') ? 'mobile' : 'desktop'
      if (!variantes.has(chave)) variantes.set(chave, new Set())
      variantes.get(chave)!.add(lado)
      if (perfil === 'mobile' && lado === 'desktop') desktopEmMobile.push(chave)
    }
  }
  const duplicados = [...vistos].filter(([, n]) => n > 1).map(([p]) => p)
  const duasVariantes = [...variantes].filter(([, s]) => s.size > 1).map(([k]) => k)
  const alertas: string[] = []
  if (desktopEmMobile.length) alertas.push(`${desktopEmMobile.length} pedido(s) da variante desktop em perfil mobile`)
  if (duasVariantes.length) alertas.push(`${duasVariantes.length} asset(s) baixado(s) nas duas variantes`)
  if (duplicados.length) alertas.push(`${duplicados.length} arquivo(s) pedido(s) mais de uma vez`)
  return { grupos, total, duplicados, duasVariantes, desktopEmMobile: [...new Set(desktopEmMobile)], alertas }
}

export type Marco = 'frau-hug' | 'baechle'

export interface MarcasMedicao {
  htmlCardMs: number | null
  fcpMs: number | null
  entryMs: number | null
  motorMs: number | null
  prontaMs: number | null
  interacaoMs: number | null
  tempoAteAndarMs: number | null
}

export interface RelatorioMedicao {
  versao: 1
  issue: '#653'
  quando: string
  url: string
  ambiente: Ambiente
  perfil: string | null
  navegacao: { tipo: string | null; documentoDoCache: boolean | null }
  marcas: MarcasMedicao
  /** primeiro passo − cena interativa: quanto o jogador esperou depois do cartão sumir */
  andarAposInteracaoMs: number | null
  marcos: { id: Marco; ms: number }[]
  quadros: { percurso: ResumoQuadros; trechos: Record<string, ResumoQuadros> }
  recursos: ResumoRecursos
  /** aberturas anteriores neste aparelho (fria × repetida), mais recente por último */
  historico: HistoricoAbertura[]
  extras: Record<string, unknown>
}

export interface HistoricoAbertura { quando: string; navegacao: string | null; interacaoMs: number | null; tempoAteAndarMs: number | null; bytes: number; p95Ms: number; pausas100ms: number }

export interface DepsMedicao {
  /** location.search; padrão: o da página */
  busca?: string
  agora?: () => number
  /** window.__fbBoot (marca do cartão no HTML, entry, motor) */
  boot?: () => Partial<Record<'htmlCardMs' | 'entryMs' | 'motorMs', number>> | null | undefined
  fcp?: () => number | null
  recursos?: () => readonly EntradaRecurso[]
  navegacao?: () => { tipo: string | null; documentoDoCache: boolean | null }
  ambiente?: () => EntradaAmbiente
  perfil?: () => string | null
  /** armazenamento do histórico (padrão: localStorage) */
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'> | null
  /** onde montar o painel (padrão: document.body); null = sem painel */
  raiz?: HTMLElement | null
  copiar?: (texto: string) => Promise<void>
  /** máximo de quadros guardados no percurso (padrão 20 000 ≈ 5 min a 60 fps) */
  maxQuadros?: number
}

const CHAVE_HISTORICO = 'fb-medir-historico-v1'
const MAX_HISTORICO = 12

const g = globalThis as {
  location?: Location; performance?: Performance; navigator?: Navigator; document?: Document
  localStorage?: Storage; innerWidth?: number; innerHeight?: number; devicePixelRatio?: number
  __fbBoot?: Record<string, number>
}

function rendererPadrao(): string | null {
  try {
    const gl = g.document?.createElement('canvas').getContext('webgl') as WebGLRenderingContext | null
    if (!gl) return null
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const r = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return r || null
  } catch { return null }
}

export function createMedicaoMobile(deps: DepsMedicao = {}) {
  const ativa = medicaoAtiva(deps.busca ?? g.location?.search ?? '')
  const agora = deps.agora ?? (() => g.performance?.now() ?? Date.now())
  const maxQ = deps.maxQuadros ?? 20000
  const quadros: number[] = []
  const marcos: { id: Marco; ms: number; quadro: number }[] = []
  const marcas: Partial<MarcasMedicao> = {}
  const extras: Record<string, unknown> = {}
  let primeiroPasso: number | null = null
  let rendererCache: string | null | undefined
  let painel: ReturnType<typeof montarPainel> | null = null

  const armazenamento = deps.armazenamento !== undefined ? deps.armazenamento : (() => { try { return g.localStorage ?? null } catch { return null } })()
  const lerHistorico = (): HistoricoAbertura[] => {
    try { const h = JSON.parse(armazenamento?.getItem(CHAVE_HISTORICO) ?? '[]'); return Array.isArray(h) ? h : [] } catch { return [] }
  }

  const ambienteEntrada = (): EntradaAmbiente => deps.ambiente?.() ?? {
    userAgent: g.navigator?.userAgent ?? '',
    rendererWebgl: rendererCache !== undefined ? rendererCache : (rendererCache = rendererPadrao()),
    viewport: g.innerWidth ? { w: g.innerWidth, h: g.innerHeight ?? 0 } : null,
    dpr: g.devicePixelRatio ?? null,
    maxTouchPoints: g.navigator?.maxTouchPoints ?? null,
    webdriver: g.navigator?.webdriver ?? null,
  }
  const recursos = (): readonly EntradaRecurso[] =>
    deps.recursos?.() ?? ((g.performance?.getEntriesByType?.('resource') ?? []) as unknown as EntradaRecurso[])
  const navegacao = () => deps.navegacao?.() ?? (() => {
    const n = g.performance?.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined
    return { tipo: n?.type ?? null, documentoDoCache: n ? n.transferSize === 0 && n.encodedBodySize > 0 : null }
  })()
  const fcp = () => deps.fcp?.() ?? (g.performance?.getEntriesByName?.('first-contentful-paint')?.[0]?.startTime ?? null)

  function trechos(): Record<string, ResumoQuadros> {
    const cortes = [{ id: 'inicio', quadro: 0 }, ...marcos.map(m => ({ id: m.id as string, quadro: m.quadro }))]
    const out: Record<string, ResumoQuadros> = {}
    cortes.forEach((c, i) => {
      const fim = cortes[i + 1]?.quadro ?? quadros.length
      out[`${c.id}→${cortes[i + 1]?.id ?? 'agora'}`] = resumirQuadros(quadros.slice(c.quadro, fim))
    })
    return out
  }

  function relatorio(): RelatorioMedicao {
    const b = deps.boot?.() ?? g.__fbBoot ?? {}
    const amb = classificarAmbiente(ambienteEntrada())
    const perfil = deps.perfil?.() ?? null
    const m: MarcasMedicao = {
      htmlCardMs: b.htmlCardMs ?? null, fcpMs: fcp(), entryMs: b.entryMs ?? null, motorMs: b.motorMs ?? null,
      prontaMs: marcas.prontaMs ?? null, interacaoMs: marcas.interacaoMs ?? null, tempoAteAndarMs: primeiroPasso,
    }
    for (const k of Object.keys(m) as (keyof MarcasMedicao)[]) if (m[k] != null) m[k] = Math.round(m[k]!)
    return {
      versao: 1, issue: '#653', quando: new Date().toISOString(), url: g.location?.href ?? '',
      ambiente: amb, perfil, navegacao: navegacao(), marcas: m,
      andarAposInteracaoMs: primeiroPasso != null && m.interacaoMs != null ? Math.round(primeiroPasso - m.interacaoMs) : null,
      marcos: marcos.map(({ id, ms }) => ({ id, ms: Math.round(ms) })),
      quadros: { percurso: resumirQuadros(quadros), trechos: trechos() },
      recursos: resumirRecursos(recursos(), perfil === 'mobile' || perfil === 'desktop' ? perfil : null),
      historico: lerHistorico(),
      extras: { ...extras },
    }
  }

  /** Guarda o resumo desta abertura (fria × repetida) para a próxima comparar; só com ?medir=1. */
  function arquivar() {
    if (!ativa || !armazenamento) return
    const r = relatorio()
    const h = [...r.historico, {
      quando: r.quando, navegacao: r.navegacao.tipo, interacaoMs: r.marcas.interacaoMs, tempoAteAndarMs: r.marcas.tempoAteAndarMs,
      bytes: r.recursos.total.transferBytes, p95Ms: r.quadros.percurso.p95Ms, pausas100ms: r.quadros.percurso.pausas100ms,
    }].slice(-MAX_HISTORICO)
    try { armazenamento.setItem(CHAVE_HISTORICO, JSON.stringify(h)) } catch { /* sem espaço: segue sem histórico */ }
  }

  const ui = {
    ativa,
    /** Marca nomeada (ms desde a navegação). `prontaMs`/`interacaoMs` vêm de viagem.medicoes(). */
    marcar(nome: 'prontaMs' | 'interacaoMs', ms: number = agora()) {
      if (!ativa || marcas[nome] != null) return
      marcas[nome] = ms
      painel?.atualizar()
    },
    registrarQuadro(dtMs: number) {
      if (!ativa) return
      // teto fixo (sem deslocar: os marcos guardam o índice do quadro); o percurso Frau Hug → Bächle cabe folgado
      if (quadros.length < maxQ) quadros.push(dtMs)
    },
    /** 1º passo real do herói: fecha o "tempo até andar" e arquiva a abertura. */
    registrarPrimeiroPasso() {
      if (!ativa || primeiroPasso != null) return
      primeiroPasso = agora()
      quadros.length = 0 // o percurso começa no 1º passo: quadros do carregamento não contam como engasgo
      arquivar()
      painel?.atualizar()
    },
    registrarMarco(id: Marco) {
      if (!ativa || marcos.some(m => m.id === id)) return
      marcos.push({ id, ms: agora(), quadro: quadros.length })
      painel?.atualizar()
    },
    /** Dado extra para o relatório (ex.: nº de modelos aquecidos na GPU, perfil escolhido). */
    anotar(chave: string, valor: unknown) { if (ativa) extras[chave] = valor },
    /** Zera o percurso para medir outra caminhada sem recarregar (o histórico fica). */
    zerarPercurso() {
      quadros.length = 0
      marcos.length = 0
      primeiroPasso = null
      painel?.atualizar()
    },
    relatorio,
    /** Para `window.__fb.perf()`. */
    perf: () => relatorio(),
    /** Monta o painel (só com ?medir=1 e DOM disponível). Idempotente. */
    montar() {
      if (!ativa || painel) return
      const raiz = deps.raiz !== undefined ? deps.raiz : g.document?.body ?? null
      if (!raiz) return
      painel = montarPainel(raiz, ui, deps.copiar)
    },
  }
  return ui
}

export type MedicaoMobile = ReturnType<typeof createMedicaoMobile>

const fmtMs = (ms: number | null) => ms == null ? '—' : ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`
const fmtKb = (b: number) => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`
const escH = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

/** Pill (resumo de 1 linha) — puro. */
export function resumoPill(r: RelatorioMedicao): string {
  const q = r.quadros.percurso
  return `📏 andar ${fmtMs(r.marcas.tempoAteAndarMs)} · p95 ${q.quadros ? `${q.p95Ms} ms` : '—'} · pausas ${q.pausas100ms}`
}

/** Corpo do painel aberto — puro (testável sem navegador). */
export function renderPainelMedicaoHtml(r: RelatorioMedicao, aberto: boolean, copia?: string | null): string {
  const pill = `<button type="button" class="med-pill" data-medir="alternar" aria-expanded="${aberto}">${escH(resumoPill(r))}</button>`
  if (!aberto) return pill
  const q = r.quadros.percurso
  const linhas: [string, string][] = [
    ['Ambiente', `${r.ambiente.tipoAmbiente} · ${r.ambiente.navegador}${r.ambiente.gpuSoftware ? ' · GPU software' : ''}`],
    ['GPU', r.ambiente.rendererWebgl ?? '—'],
    ['Perfil', r.perfil ?? '—'],
    ['Abertura', `${r.navegacao.tipo ?? '—'}${r.navegacao.documentoDoCache ? ' (HTML do cache)' : ''}`],
    ['Cartão no HTML', fmtMs(r.marcas.htmlCardMs)],
    ['1º paint (FCP)', fmtMs(r.marcas.fcpMs)],
    ['Motor 3D carregado', fmtMs(r.marcas.motorMs)],
    ['Cena interativa', fmtMs(r.marcas.interacaoMs)],
    ['Tempo até andar', fmtMs(r.marcas.tempoAteAndarMs)],
    ['Quadros no caminho', q.quadros ? `${q.quadros} · ${q.fpsMedio} fps · p50 ${q.p50Ms} · p95 ${q.p95Ms} · máx ${q.maxMs} ms` : 'ande para medir'],
    ['Pausas >50/>100 ms', `${q.pausas50ms} / ${q.pausas100ms}`],
    ['Marcos', r.marcos.length ? r.marcos.map(m => `${m.id} ${fmtMs(m.ms)}`).join(' · ') : 'Frau Hug → Bächle ainda não'],
    ['Rede (assets)', `${r.recursos.total.pedidos} pedidos · ${fmtKb(r.recursos.total.transferBytes)} · ${r.recursos.total.cacheHttp} do cache`],
    ['Aberturas guardadas', String(r.historico.length)],
  ]
  const alertas = r.recursos.alertas.map(a => `<li>${escH(a)}</li>`).join('')
  return pill +
    `<div class="med-gaveta" role="region" aria-label="Medição (?medir=1)">` +
    `<dl>${linhas.map(([k, v]) => `<dt>${escH(k)}</dt><dd>${escH(v)}</dd>`).join('')}</dl>` +
    (alertas ? `<ul class="med-alertas">${alertas}</ul>` : '') +
    `<div class="med-acoes"><button type="button" data-medir="copiar">Copiar JSON</button>` +
    `<button type="button" data-medir="zerar">Zerar percurso</button>` +
    `<button type="button" data-medir="alternar">Fechar</button></div>` +
    (copia ? `<p class="med-aviso">Cópia automática bloqueada: o texto abaixo já está selecionado, toque em Copiar.</p>` +
      `<textarea class="med-json" readonly rows="6">${escH(copia)}</textarea>` : '') +
    `</div>`
}

const CSS_PAINEL = `#medir{position:fixed;z-index:1001;top:max(6px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);` +
  `max-width:min(440px,calc(100% - 16px));font:12px/1.35 system-ui,-apple-system,sans-serif;color:#fff}` +
  `#medir .med-pill{display:block;margin:0 auto;min-height:32px;padding:6px 12px;border:0;border-radius:16px;background:rgba(43,36,32,.82);color:#fff;font:inherit;font-variant-numeric:tabular-nums}` +
  `#medir .med-gaveta{margin-top:6px;padding:10px 12px;border-radius:12px;background:rgba(43,36,32,.94);max-height:70vh;overflow:auto}` +
  `#medir dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0}#medir dt{opacity:.75}#medir dd{margin:0;word-break:break-word}` +
  `#medir .med-alertas{margin:8px 0 0;padding-left:18px;color:#ffd447}` +
  `#medir .med-acoes{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#medir .med-acoes button{min-height:44px;padding:6px 12px;border-radius:10px;border:1px solid #d8c6a8;background:#fbf5ea;color:#2b2420;font:600 14px system-ui,sans-serif}` +
  `#medir .med-json{width:100%;margin-top:6px;font:11px ui-monospace,monospace;color:#2b2420;background:#fff;user-select:text;-webkit-user-select:text}`

function montarPainel(raiz: HTMLElement, m: MedicaoMobile, copiar?: (t: string) => Promise<void>) {
  const doc = raiz.ownerDocument
  const el = doc.createElement('div')
  el.id = 'medir'
  const estilo = doc.createElement('style')
  estilo.textContent = CSS_PAINEL
  el.append(estilo)
  const corpo = doc.createElement('div')
  el.append(corpo)
  raiz.append(el)
  let aberto = false
  let copia: string | null = null
  const atualizar = () => {
    corpo.innerHTML = renderPainelMedicaoHtml(m.relatorio(), aberto, copia)
    const ta = corpo.querySelector<HTMLTextAreaElement>('.med-json')
    if (ta) { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length) }
  }
  const avisar = (txt: string) => {
    const b = corpo.querySelector<HTMLButtonElement>('[data-medir="copiar"]')
    if (b) b.textContent = txt
  }
  corpo.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-medir]')
    if (!b) return
    ev.stopPropagation()
    const acao = b.dataset.medir
    if (acao === 'alternar') { aberto = !aberto; copia = null; atualizar() }
    else if (acao === 'zerar') { m.zerarPercurso(); copia = null }
    else if (acao === 'copiar') {
      // 2º toque com o texto já à mostra: copia de dentro do próprio toque (o que o iOS aceita)
      const ta = corpo.querySelector<HTMLTextAreaElement>('.med-json')
      if (ta) {
        ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length)
        try { if (doc.execCommand?.('copy')) avisar('Copiado ✓') } catch { /* fica selecionado para copiar à mão */ }
        return
      }
      const json = JSON.stringify(m.relatorio(), null, 2)
      // Safari iOS: writeText precisa sair do próprio toque; se recusar, cai no <textarea> selecionado
      const tentar = copiar ?? (doc.defaultView?.navigator.clipboard ? (t: string) => doc.defaultView!.navigator.clipboard.writeText(t) : null)
      const fallback = () => {
        copia = json
        atualizar()
        try { if (doc.execCommand?.('copy')) avisar('Copiado ✓') } catch { /* segue com o texto selecionado */ }
      }
      if (!tentar) { fallback(); return }
      tentar(json).then(() => { copia = null; avisar('Copiado ✓') }, fallback)
    }
  })
  // o painel se atualiza sozinho só enquanto existe (só com ?medir=1)
  const timer = setInterval(() => { if (!copia) atualizar() }, 1000)
  atualizar()
  return { el, atualizar, parar: () => clearInterval(timer) }
}
