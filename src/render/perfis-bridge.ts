// Ponte fina entre o render e o contrato de perfis de ativos (src/core/perfis-assets.ts, t1 da #653).
// Revisão #689: a versão anterior descobria o módulo por import.meta.glob e chamava as funções dele com
// assinaturas adivinhadas; `selecionarPerfilAssets(busca)` recebia uma string onde o núcleo espera
// `{ busca, ehCelular }` e devolvia SEMPRE 'desktop' quando não havia `?perfil=`/`?leve=` — ou seja,
// um iPhone real baixava os GLBs 2K. Agora a ponte só injeta o que é do render (ehCelular, BASE_URL).
import {
  normalizarChaveModelo,
  normalizarChaveTextura,
  obterIndicePerfisAssets as obterIndiceNucleo,
  resolverUrlModelo as resolverModeloNucleo,
  resolverUrlTextura as resolverTexturaNucleo,
  selecionarPerfilAssets as selecionarNucleo,
  type IndicePerfisAssets,
  type PerfilAssets,
} from '../core/perfis-assets.ts'
import { ehCelular, perfilDoApp } from './gpu.ts'

export type { IndicePerfisAssets, PerfilAssets }

let indiceOverrideTeste: IndicePerfisAssets | null = null
let perfilOverrideTeste: PerfilAssets | null = null
/**
 * Perfil decidido na 1ª consulta da página (por `location.search`). Sem isso, redimensionar a janela no meio
 * da carga (lado menor cruzando 700 px) trocava o perfil entre dois pedidos e `modelo.ts` evictava e baixava
 * a outra variante do mesmo GLB — as duas versões no mesmo aparelho (#689).
 */
const perfilDaPagina = new Map<string, PerfilAssets>()

/** Fixa um índice de variantes mobile em testes (`null` volta ao índice injetado no build). */
export function definirIndicePerfisTeste(indice: IndicePerfisAssets | null): void {
  indiceOverrideTeste = indice
}

/** Fixa o perfil de ativos em testes (`null` volta à leitura da URL/aparelho). */
export function definirPerfilAssetsTeste(perfil: PerfilAssets | null): void {
  perfilOverrideTeste = perfil
  perfilDaPagina.clear()
}

/** Índice de variantes mobile efetivo (override de teste → `__PERFIS_ASSETS__` do build). */
export function obterIndicePerfisAssets(): IndicePerfisAssets {
  return indiceOverrideTeste ?? obterIndiceNucleo()
}

/**
 * Perfil de ativos (`'mobile' | 'desktop'`) decidido antes de qualquer pedido de rede.
 * Precedência: override de teste → `?perfil=mobile|desktop` → `?leve=1|0` → `celular` explícito →
 * app Apple (`__JOGO_APP__`: Mac desktop / iPhone leve) → `ehCelular()`.
 * Sem argumentos lê a página e memoriza a decisão (a variante não troca no meio da sessão).
 */
export function selecionarPerfilAssets(busca?: string, celular?: boolean): PerfilAssets {
  if (perfilOverrideTeste) return perfilOverrideTeste
  const app = perfilDoApp()
  const celularEfetivo = () => celular ?? (app === 'leve' ? true : app === 'desktop' ? false : ehCelular())
  if (busca !== undefined || celular !== undefined) return selecionarNucleo({ busca: busca ?? '', ehCelular: celularEfetivo() })
  // consulta da página (render, main.ts): decide uma vez por URL/app e não muda com o tamanho da janela
  const daPagina = typeof location !== 'undefined' ? location.search : ''
  const chave = `${daPagina}|${app ?? ''}`
  let perfil = perfilDaPagina.get(chave)
  if (!perfil) {
    perfil = selecionarNucleo({ busca: daPagina, ehCelular: celularEfetivo() })
    perfilDaPagina.set(chave, perfil)
  }
  return perfil
}

function baseDe(base?: string): string {
  const b = base ?? import.meta.env.BASE_URL ?? '/jogo/'
  return b.endsWith('/') ? b : `${b}/`
}

interface OpcoesUrl { perfil?: PerfilAssets; base?: string; busca?: string; indice?: IndicePerfisAssets }

/** URL do `.glb` pelo perfil: `mobile/modelos/` só quando há variante mobile; senão o canônico (nunca os dois). */
export function resolverUrlModelo(nome: string, opcoes: OpcoesUrl = {}): string {
  const perfil = opcoes.perfil ?? selecionarPerfilAssets(opcoes.busca)
  return resolverModeloNucleo(normalizarChaveModelo(nome), perfil, baseDe(opcoes.base),
    opcoes.indice ?? obterIndicePerfisAssets())
}

/** URL da textura solta pelo perfil: `mobile/texturas/` só quando há variante mobile (>1024 px na origem). */
export function resolverUrlTextura(nomeOuUrl: string, opcoes: OpcoesUrl = {}): string {
  const perfil = opcoes.perfil ?? selecionarPerfilAssets(opcoes.busca)
  return resolverTexturaNucleo(normalizarChaveTextura(nomeOuUrl), perfil,
    baseDe(opcoes.base), opcoes.indice ?? obterIndicePerfisAssets())
}
