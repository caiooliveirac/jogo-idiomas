// Ambiente do app Apple (#654/#657). O wrapper nativo (WKWebView) injeta `window.__JOGO_APP__` antes do boot;
// na web nada é injetado e tudo segue como antes (`/jogo/api`, perfil decidido pelo aparelho).

export type PlataformaApp = 'web' | 'macos' | 'ios'
export type PerfilApp = 'desktop' | 'leve'

/** Contrato injetado pelo `WKUserScript` (`.atDocumentStart`). */
export interface JogoAppInjetado {
  plataforma: 'macos' | 'ios'
  perfil: PerfilApp
  versao: string
  bundleId: string
  esquema: 'jogo-idiomas'
  apiBase?: string
  dadosLocaisCaminho?: string
}

export interface AmbienteApp {
  nativo: boolean
  plataforma: PlataformaApp
  perfil: PerfilApp | null
  apiBase: string
  versao?: string
  bundleId?: string
  dadosLocaisCaminho?: string
}

export const API_PADRAO = '/jogo/api'

const texto = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)

/** Lê `__JOGO_APP__` com segurança: qualquer valor malformado vira web (nunca derruba o boot). */
export function lerAmbienteApp(alvo: unknown = typeof globalThis !== 'undefined' ? globalThis : undefined): AmbienteApp {
  let bruto: unknown
  try { bruto = (alvo as { __JOGO_APP__?: unknown } | undefined)?.__JOGO_APP__ } catch { bruto = undefined }
  const web: AmbienteApp = { nativo: false, plataforma: 'web', perfil: null, apiBase: API_PADRAO }
  if (!bruto || typeof bruto !== 'object') return web
  const o = bruto as Record<string, unknown>
  const plataforma = o.plataforma === 'macos' || o.plataforma === 'ios' ? o.plataforma : null
  if (!plataforma) return web
  // iPhone sem perfil declarado fica no leve; Mac, no desktop.
  const perfil: PerfilApp = o.perfil === 'leve' || o.perfil === 'desktop' ? o.perfil : plataforma === 'ios' ? 'leve' : 'desktop'
  const apiBase = (texto(o.apiBase) ?? API_PADRAO).replace(/\/+$/, '') || API_PADRAO
  const amb: AmbienteApp = { nativo: true, plataforma, perfil, apiBase }
  const versao = texto(o.versao); if (versao) amb.versao = versao
  const bundleId = texto(o.bundleId); if (bundleId) amb.bundleId = bundleId
  const caminho = texto(o.dadosLocaisCaminho); if (caminho) amb.dadosLocaisCaminho = caminho
  return amb
}
