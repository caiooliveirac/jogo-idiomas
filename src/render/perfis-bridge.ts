// Ponte resiliente para o contrato de perfis de ativos (t1: src/core/perfis-assets.ts + __PERFIS_ASSETS__).
// Quando t1 estiver integrado na branch, descobre `src/core/perfis-assets.ts` automaticamente via import.meta.glob;
// enquanto roda isolado ou sob override de teste, aplica exatamente o mesmo contrato pré-pedido (mobile ≤1024 px vs desktop).
import { ehCelular } from './gpu.ts'

declare const __PERFIS_ASSETS__: unknown

export type PerfilAssets = 'mobile' | 'desktop'

export interface IndicePerfisAssets {
  modelos?: readonly string[] | Record<string, string | boolean | { mobile?: string; url?: string }>
  texturas?: readonly string[] | Record<string, string | boolean | { mobile?: string; url?: string }>
  mobile?: {
    modelos?: readonly string[] | Record<string, string | boolean>
    texturas?: readonly string[] | Record<string, string | boolean>
  }
  variantesMobile?: readonly string[] | Record<string, string>
  arquivos?: readonly string[] | Record<string, string | { mobile?: string }>
}

interface ModuloPerfisT1 {
  selecionarPerfilAssets?: (...args: unknown[]) => unknown
  resolverUrlModelo?: (...args: unknown[]) => unknown
  resolverUrlTextura?: (...args: unknown[]) => unknown
  PERFIS_ASSETS?: unknown
  indicePerfisAssets?: () => unknown
}

// Descoberta em tempo de build/teste sem erro quando `src/core/perfis-assets.ts` ainda não existe na branch.
const modulosT1 = import.meta.glob<ModuloPerfisT1>('../core/perfis-assets.ts', { eager: true })
const moduloT1: ModuloPerfisT1 | null = Object.values(modulosT1)[0] ?? null

let indiceOverrideTeste: IndicePerfisAssets | null = null
let perfilOverrideTeste: PerfilAssets | null = null

/** Permite fixar um índice de variantes mobile em testes sem depender de recarregar módulos. */
export function definirIndicePerfisTeste(indice: IndicePerfisAssets | null): void {
  indiceOverrideTeste = indice
}

/** Permite fixar o perfil de ativos em testes (`null` volta à leitura dinâmica da URL/aparelho). */
export function definirPerfilAssetsTeste(perfil: PerfilAssets | null): void {
  perfilOverrideTeste = perfil
}

function normalizarBase(base: string): string {
  if (!base) return '/'
  return base.endsWith('/') ? base : `${base}/`
}

function normalizarChaveModelo(nome: string): string {
  const limpo = nome.replace(/^\/+/, '').replace(/\.glb$/i, '')
  const idxMobile = limpo.indexOf('mobile/modelos/')
  if (idxMobile >= 0) return limpo.slice(idxMobile + 'mobile/modelos/'.length)
  const idx = limpo.indexOf('modelos/')
  return idx >= 0 ? limpo.slice(idx + 'modelos/'.length) : limpo
}

function normalizarChaveTextura(nome: string): string {
  const limpo = nome.replace(/^\/+/, '')
  const idxMobile = limpo.indexOf('mobile/texturas/')
  if (idxMobile >= 0) return limpo.slice(idxMobile + 'mobile/texturas/'.length)
  const idx = limpo.indexOf('texturas/')
  return idx >= 0 ? limpo.slice(idx + 'texturas/'.length) : limpo
}

/** Lê o índice de variantes mobile (override de teste → globalThis.__PERFIS_ASSETS__ → define Vite → módulo t1). */
export function obterIndicePerfisAssets(): unknown {
  if (indiceOverrideTeste) return indiceOverrideTeste
  const g = (globalThis as { __PERFIS_ASSETS__?: unknown }).__PERFIS_ASSETS__
  if (g !== undefined) return g
  if (typeof __PERFIS_ASSETS__ !== 'undefined') return __PERFIS_ASSETS__
  if (moduloT1?.PERFIS_ASSETS !== undefined) return moduloT1.PERFIS_ASSETS
  if (typeof moduloT1?.indicePerfisAssets === 'function') {
    try { return moduloT1.indicePerfisAssets() } catch { /* segue sem índice */ }
  }
  return null
}

/**
 * Seleciona dinamicamente o perfil de ativos (`'mobile' | 'desktop'`) antes de qualquer pedido de rede.
 * Precedência: override de teste → `?perfil=mobile|desktop` → `?leve=1|0` → `ehCelular()`.
 */
export function selecionarPerfilAssets(
  busca: string = typeof location !== 'undefined' ? location.search : '',
  celular?: boolean,
): PerfilAssets {
  if (perfilOverrideTeste) return perfilOverrideTeste
  const params = new URLSearchParams(busca)
  const p = params.get('perfil')?.toLowerCase()
  if (p === 'mobile' || p === 'celular' || p === 'leve') return 'mobile'
  if (p === 'desktop' || p === 'alto' || p === 'high') return 'desktop'
  const leve = params.get('leve')
  if (leve === '1') return 'mobile'
  if (leve === '0') return 'desktop'
  if (typeof celular === 'boolean') return celular ? 'mobile' : 'desktop'
  if (moduloT1?.selecionarPerfilAssets) {
    try {
      const r = moduloT1.selecionarPerfilAssets(busca)
      if (r === 'mobile' || r === 'desktop') return r
    } catch { /* fallback local */ }
  }
  return ehCelular() ? 'mobile' : 'desktop'
}

function procurarVarianteNoMapa(
  fonte: unknown,
  tipo: 'modelos' | 'texturas',
  chave: string,
  caminhoRelativo: string,
): string | null {
  if (!fonte) return null
  const padraoMobile = `mobile/${caminhoRelativo}`
  if (Array.isArray(fonte)) {
    for (const item of fonte) {
      if (typeof item === 'string') {
        const limpo = item.replace(/^\/+/, '')
        if (limpo === chave || limpo === caminhoRelativo || limpo === padraoMobile) return padraoMobile
        if (tipo === 'modelos' && normalizarChaveModelo(limpo) === chave && (limpo.includes('mobile/') || !limpo.includes('/'))) {
          return limpo.includes('mobile/') ? limpo : padraoMobile
        }
        if (tipo === 'texturas' && normalizarChaveTextura(limpo) === chave && (limpo.includes('mobile/') || !limpo.includes('/'))) {
          return limpo.includes('mobile/') ? limpo : padraoMobile
        }
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>
        const nome = String(obj.nome ?? obj.id ?? obj.chave ?? obj.desktop ?? obj.origem ?? '')
        const mob = obj.mobile ?? obj.varianteMobile ?? obj.caminhoMobile
        if (mob && typeof mob === 'string') {
          const norm = tipo === 'modelos' ? normalizarChaveModelo(nome) : normalizarChaveTextura(nome)
          if (norm === chave) return mob.replace(/^\/+/, '')
        }
      }
    }
    return null
  }
  if (typeof fonte === 'object') {
    const rec = fonte as Record<string, unknown>
    for (const k of [chave, caminhoRelativo]) {
      if (!(k in rec)) continue
      const v = rec[k]
      if (v === true) return padraoMobile
      if (v === false || v === null || v === undefined) return null
      if (typeof v === 'string') {
        const s = v.replace(/^\/+/, '')
        return s.startsWith('mobile/') || s.startsWith('modelos/') || s.startsWith('texturas/') ? s : padraoMobile
      }
      if (typeof v === 'object') {
        const obj = v as Record<string, unknown>
        if (typeof obj.mobile === 'string') return obj.mobile.replace(/^\/+/, '')
        if (obj.mobile === true) return padraoMobile
        if (typeof obj.url === 'string' && obj.url.includes('mobile/')) return obj.url.replace(/^\/+/, '')
      }
    }
  }
  return null
}

function resolverVarianteMobile(indice: unknown, tipo: 'modelos' | 'texturas', chave: string): string | null {
  if (!indice || typeof indice !== 'object') return null
  const caminhoRelativo = tipo === 'modelos' ? `modelos/${chave}.glb` : `texturas/${chave}`
  const obj = indice as Record<string, unknown>
  return (
    procurarVarianteNoMapa(obj[tipo], tipo, chave, caminhoRelativo)
    ?? procurarVarianteNoMapa((obj.mobile as Record<string, unknown> | undefined)?.[tipo], tipo, chave, caminhoRelativo)
    ?? procurarVarianteNoMapa(obj.variantesMobile, tipo, chave, caminhoRelativo)
    ?? procurarVarianteNoMapa(obj.arquivos, tipo, chave, caminhoRelativo)
    ?? procurarVarianteNoMapa(obj.entradas, tipo, chave, caminhoRelativo)
    ?? procurarVarianteNoMapa(indice, tipo, chave, caminhoRelativo)
  )
}

function tentarResolverT1(
  fn: ((...args: unknown[]) => unknown) | undefined,
  chave: string,
  perfil: PerfilAssets,
  base: string,
  sufixoEsperado: string,
): string | null {
  if (!fn || indiceOverrideTeste || (globalThis as { __PERFIS_ASSETS__?: unknown }).__PERFIS_ASSETS__ !== undefined) {
    return null
  }
  const tentativas: unknown[][] = [
    [chave, perfil, base],
    [chave, { perfil, base }],
    [{ nome: chave, perfil, base }],
  ]
  let primeiroValido: string | null = null
  for (const args of tentativas) {
    try {
      const r = fn(...args)
      if (typeof r === 'string' && r.length > 0 && r.includes(sufixoEsperado)) {
        if (perfil === 'mobile' && r.includes('mobile/')) return r
        primeiroValido ??= r
      }
    } catch { /* tenta assinatura seguinte ou cai no fallback */ }
  }
  return primeiroValido
}

/**
 * Resolve a URL de um modelo `.glb` **antes do pedido de rede**.
 * - Desktop: sempre `${base}modelos/${nome}.glb` (arte 2K intacta, zero `mobile/`).
 * - Mobile: `${base}mobile/modelos/${nome}.glb` quando existe variante mobile no índice; senão `${base}modelos/${nome}.glb`.
 */
export function resolverUrlModelo(
  nome: string,
  opcoes: { perfil?: PerfilAssets; base?: string; busca?: string; indice?: unknown } = {},
): string {
  const chave = normalizarChaveModelo(nome)
  const base = normalizarBase(opcoes.base ?? import.meta.env.BASE_URL ?? '/jogo/')
  const perfil = opcoes.perfil ?? selecionarPerfilAssets(opcoes.busca)
  if (perfil === 'desktop') return `${base}modelos/${chave}.glb`

  if (opcoes.indice === undefined) {
    const viaT1 = tentarResolverT1(moduloT1?.resolverUrlModelo, chave, perfil, base, `${chave}.glb`)
    if (viaT1) return viaT1
  }
  const indice = opcoes.indice !== undefined ? opcoes.indice : obterIndicePerfisAssets()
  const variante = resolverVarianteMobile(indice, 'modelos', chave)
  if (variante) return variante.startsWith('/') ? variante : `${base}${variante}`
  return `${base}modelos/${chave}.glb`
}

/**
 * Resolve a URL de uma textura solta (chão, água, mosaicos) **antes do pedido de rede**.
 * - Desktop: sempre `${base}texturas/${nome}` (preserva compatibilidade integral com `ambiente.test.ts`).
 * - Mobile: usa variante em `mobile/texturas/` se existir no índice (para texturas > 1024 px); senão a original.
 */
export function resolverUrlTextura(
  nomeOuUrl: string,
  opcoes: { perfil?: PerfilAssets; base?: string; busca?: string; indice?: unknown } = {},
): string {
  const base = normalizarBase(opcoes.base ?? import.meta.env.BASE_URL ?? '/jogo/')
  const chave = normalizarChaveTextura(nomeOuUrl)
  const perfil = opcoes.perfil ?? selecionarPerfilAssets(opcoes.busca)
  if (perfil === 'desktop') return `${base}texturas/${chave}`

  if (opcoes.indice === undefined) {
    const viaT1 = tentarResolverT1(moduloT1?.resolverUrlTextura, chave, perfil, base, chave)
    if (viaT1) return viaT1
  }
  const indice = opcoes.indice !== undefined ? opcoes.indice : obterIndicePerfisAssets()
  const variante = resolverVarianteMobile(indice, 'texturas', chave)
  if (variante) return variante.startsWith('/') ? variante : `${base}${variante}`
  return `${base}texturas/${chave}`
}
