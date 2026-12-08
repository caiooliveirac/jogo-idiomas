// Seleção de perfil de ativos (desktop vs mobile) e resolução síncrona de URLs pré-pedido.
// Módulo puro do núcleo: sem DOM, sem Three.js e sem rede; o índice mínimo de variantes mobile
// é injetado em build via `__PERFIS_ASSETS__` (vite.config.ts) e pode ser sobrescrito em testes.

export type PerfilAssets = 'desktop' | 'mobile'

export interface IndicePerfisAssets {
  readonly modelos: readonly string[]
  readonly texturas: readonly string[]
}

export interface EntradaAtivoPerfil {
  tipo: 'modelo' | 'textura'
  chave: string
  desktop: string
  mobile: string
  temVarianteMobile: boolean
  maxPxOriginal: number
  maxPxMobile: number
  bytesDesktop: number
  bytesMobile: number
  sha256Desktop: string
  sha256Mobile: string
}

export interface ResumoPerfilArquivos {
  arquivos: string[]
  totalBytes: number
}

export interface ParticaoPerfisAssets {
  compartilhados: string[]
  exclusivosDesktop: string[]
  exclusivosMobile: string[]
}

export interface ManifestoPerfisAssets {
  versao: number
  limiteTexturaMobilePx: number
  variantesMobile: {
    modelos: string[]
    texturas: string[]
  }
  ativos: EntradaAtivoPerfil[]
  perfis: {
    desktop: ResumoPerfilArquivos
    mobile: ResumoPerfilArquivos
  }
  particao: ParticaoPerfisAssets
}

export interface OpcoesSelecaoPerfilAssets {
  busca?: string
  ehCelular?: boolean
}

export interface ResumoPerfisAssets {
  limiteTexturaMobilePx: number
  totalAtivos: number
  totalModelos: number
  totalTexturas: number
  totalVariantesMobile: number
  variantesMobileModelos: number
  variantesMobileTexturas: number
  compartilhados: number
  exclusivosDesktop: number
  exclusivosMobile: number
  bytesDesktop: number
  bytesMobile: number
  economiaBytes: number
  economiaPct: number
  maxPxOriginal: number
  maxPxMobile: number
}

const INDICE_VAZIO: IndicePerfisAssets = Object.freeze({ modelos: [], texturas: [] })
const cacheSets = new WeakMap<IndicePerfisAssets, { modelos: ReadonlySet<string>; texturas: ReadonlySet<string> }>()
let indiceTeste: IndicePerfisAssets | null = null

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

function setsDoIndice(indice: IndicePerfisAssets) {
  let cached = cacheSets.get(indice)
  if (!cached) {
    cached = {
      modelos: new Set(indice.modelos.map(normalizarChaveModelo)),
      texturas: new Set(indice.texturas.map(normalizarChaveTextura)),
    }
    cacheSets.set(indice, cached)
  }
  return cached
}

/** Retorna o índice de variantes mobile efetivo (override explícito → override de teste → injetado no build → vazio). */
export function obterIndicePerfisAssets(indice?: IndicePerfisAssets): IndicePerfisAssets {
  if (indice) return indice
  if (indiceTeste) return indiceTeste
  if (typeof __PERFIS_ASSETS__ !== 'undefined' && __PERFIS_ASSETS__) return __PERFIS_ASSETS__
  return INDICE_VAZIO
}

/** Permite substituir (ou limpar com `null`) o índice global injetado em build durante testes. */
export function definirIndicePerfisAssetsParaTeste(indice: IndicePerfisAssets | null): void {
  indiceTeste = indice
}

/**
 * Seleciona o perfil de ativos (`desktop` ou `mobile`):
 * 1. `?perfil=mobile|desktop` tem prioridade máxima;
 * 2. `?leve=1|0` mantém compatibilidade com `gpu.ts`;
 * 3. fallback para `ehCelular` (`true` → `'mobile'`, `false`/omitido → `'desktop'`).
 */
export function selecionarPerfilAssets(opcoes: OpcoesSelecaoPerfilAssets = {}): PerfilAssets {
  const buscaBruta = opcoes.busca ?? ''
  const idxInterrogacao = buscaBruta.indexOf('?')
  const query = idxInterrogacao >= 0 ? buscaBruta.slice(idxInterrogacao + 1) : buscaBruta
  if (query) {
    const params = new URLSearchParams(query)
    const perfil = params.get('perfil')?.trim().toLowerCase()
    if (perfil === 'mobile') return 'mobile'
    if (perfil === 'desktop') return 'desktop'
    const leve = params.get('leve')?.trim()
    if (leve === '1') return 'mobile'
    if (leve === '0') return 'desktop'
  }
  return opcoes.ehCelular ? 'mobile' : 'desktop'
}

export function normalizarBaseUrl(baseUrl: string): string {
  if (!baseUrl) return ''
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
}

/** Normaliza nome ou caminho de modelo para a chave canônica sem extensão (ex.: `frau_hug`, `anim/heroi`). */
export function normalizarChaveModelo(nome: string): string {
  const limpo = nome.trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '').replace(/^\/+/, '').replace(/\.glb$/i, '')
  const idx = limpo.indexOf('modelos/')
  return idx >= 0 ? limpo.slice(idx + 'modelos/'.length) : limpo
}

/** Normaliza nome ou caminho de textura solta para a chave canônica com extensão (ex.: `chao_freiburg.jpg`). */
export function normalizarChaveTextura(arquivo: string): string {
  const limpo = arquivo.trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '').replace(/^\/+/, '')
  const idx = limpo.indexOf('texturas/')
  return idx >= 0 ? limpo.slice(idx + 'texturas/'.length) : limpo
}

/** Indica se o modelo possui variante mobile dedicada no índice fornecido ou injetado. */
export function temVarianteMobileModelo(nome: string, indice?: IndicePerfisAssets): boolean {
  return setsDoIndice(obterIndicePerfisAssets(indice)).modelos.has(normalizarChaveModelo(nome))
}

/** Indica se a textura solta possui variante mobile dedicada no índice fornecido ou injetado. */
export function temVarianteMobileTextura(arquivo: string, indice?: IndicePerfisAssets): boolean {
  return setsDoIndice(obterIndicePerfisAssets(indice)).texturas.has(normalizarChaveTextura(arquivo))
}

/**
 * Resolve de forma síncrona a URL exata do modelo antes do primeiro fetch.
 * Retorna `${baseUrl}mobile/modelos/${chave}.glb` apenas quando `perfil === 'mobile'` e há variante no índice.
 */
export function resolverUrlModelo(
  nome: string,
  perfil: PerfilAssets,
  baseUrl = '/',
  indice?: IndicePerfisAssets,
): string {
  const chave = normalizarChaveModelo(nome)
  const base = normalizarBaseUrl(baseUrl)
  if (perfil === 'mobile' && temVarianteMobileModelo(chave, indice)) {
    return `${base}mobile/modelos/${chave}.glb`
  }
  return `${base}modelos/${chave}.glb`
}

/**
 * Resolve de forma síncrona a URL exata da textura solta antes do primeiro fetch.
 * Retorna `${baseUrl}mobile/texturas/${chave}` apenas quando `perfil === 'mobile'` e há variante no índice.
 */
export function resolverUrlTextura(
  arquivo: string,
  perfil: PerfilAssets,
  baseUrl = '/',
  indice?: IndicePerfisAssets,
): string {
  const chave = normalizarChaveTextura(arquivo)
  const base = normalizarBaseUrl(baseUrl)
  if (perfil === 'mobile' && temVarianteMobileTextura(chave, indice)) {
    return `${base}mobile/texturas/${chave}`
  }
  return `${base}texturas/${chave}`
}

/** Extrai o índice mínimo (`{ modelos, texturas }`) a partir do manifesto completo. */
export function extrairIndicePerfis(manifesto: ManifestoPerfisAssets): IndicePerfisAssets {
  return {
    modelos: [...manifesto.variantesMobile.modelos],
    texturas: [...manifesto.variantesMobile.texturas],
  }
}

/**
 * Lista todos os arquivos relativos a `dist/`/`public/` pertencentes ao perfil escolhido,
 * sem duplicatas e em ordem determinística (contrato para empacotamento Apple e testes).
 */
export function listarArquivosPerfil(manifesto: ManifestoPerfisAssets, perfil: PerfilAssets): string[] {
  const listaDeclarada = manifesto.perfis?.[perfil]?.arquivos
  if (Array.isArray(listaDeclarada)) {
    return [...new Set(listaDeclarada)].sort(cmp)
  }
  const derivados = manifesto.ativos.map(a => (perfil === 'mobile' ? a.mobile : a.desktop))
  return [...new Set(derivados)].sort(cmp)
}

/** Consolida contagens, dimensões máximas e economia de bytes entre os perfis `desktop` e `mobile`. */
export function resumoPerfis(manifesto: ManifestoPerfisAssets): ResumoPerfisAssets {
  let totalModelos = 0
  let totalTexturas = 0
  let maxPxOriginal = 0
  let maxPxMobile = 0
  for (const a of manifesto.ativos) {
    if (a.tipo === 'modelo') totalModelos++
    else totalTexturas++
    if (a.maxPxOriginal > maxPxOriginal) maxPxOriginal = a.maxPxOriginal
    if (a.maxPxMobile > maxPxMobile) maxPxMobile = a.maxPxMobile
  }
  const bytesDesktop = manifesto.perfis.desktop.totalBytes
  const bytesMobile = manifesto.perfis.mobile.totalBytes
  const economiaBytes = bytesDesktop - bytesMobile
  const economiaPct = bytesDesktop > 0 ? Number(((economiaBytes / bytesDesktop) * 100).toFixed(2)) : 0
  const variantesMobileModelos = manifesto.variantesMobile.modelos.length
  const variantesMobileTexturas = manifesto.variantesMobile.texturas.length

  return {
    limiteTexturaMobilePx: manifesto.limiteTexturaMobilePx,
    totalAtivos: manifesto.ativos.length,
    totalModelos,
    totalTexturas,
    totalVariantesMobile: variantesMobileModelos + variantesMobileTexturas,
    variantesMobileModelos,
    variantesMobileTexturas,
    compartilhados: manifesto.particao.compartilhados.length,
    exclusivosDesktop: manifesto.particao.exclusivosDesktop.length,
    exclusivosMobile: manifesto.particao.exclusivosMobile.length,
    bytesDesktop,
    bytesMobile,
    economiaBytes,
    economiaPct,
    maxPxOriginal,
    maxPxMobile,
  }
}
