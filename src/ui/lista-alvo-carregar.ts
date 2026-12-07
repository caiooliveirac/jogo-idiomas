// Carrega as listas-alvo (src/content/lista-alvo/*.json) por idioma e nível (gerar: `node scripts/lista-alvo.mjs <lang>`). Carregadas sob demanda para não
// pesar no pacote inicial do jogo. Licenças: palavras e frequência do wordfreq (CC BY-SA 4.0), frases do Tatoeba
// (CC BY 2.0 FR, autor na própria frase); glosas, curadoria do A1 alemão e esqueleto
// comum de conceitos (scripts/dados/conceitos-a1.tsv + a1/<lang>.txt) são nossos; chinês segue o HSK 3.0 nível 1 (lista MIT).
import type { ListaAlvo } from '../core/lista-alvo.ts'

// Uma lista por idioma; cada uma vira um pedaço separado no build e só baixa quando o jogador abre a prática.
const LISTAS: Record<string, () => Promise<{ default: unknown }>> = {
  'ar-A1': () => import('../content/lista-alvo/ar-a1.json'),
  'cs-A1': () => import('../content/lista-alvo/cs-a1.json'),
  'da-A1': () => import('../content/lista-alvo/da-a1.json'),
  'de-A1': () => import('../content/lista-alvo/de-a1.json'),
  'el-A1': () => import('../content/lista-alvo/el-a1.json'),
  'en-A1': () => import('../content/lista-alvo/en-a1.json'),
  'es-A1': () => import('../content/lista-alvo/es-a1.json'),
  'fi-A1': () => import('../content/lista-alvo/fi-a1.json'),
  'fr-A1': () => import('../content/lista-alvo/fr-a1.json'),
  'he-A1': () => import('../content/lista-alvo/he-a1.json'),
  'hu-A1': () => import('../content/lista-alvo/hu-a1.json'),
  'id-A1': () => import('../content/lista-alvo/id-a1.json'),
  'it-A1': () => import('../content/lista-alvo/it-a1.json'),
  'ja-A1': () => import('../content/lista-alvo/ja-a1.json'),
  'ko-A1': () => import('../content/lista-alvo/ko-a1.json'),
  'nl-A1': () => import('../content/lista-alvo/nl-a1.json'),
  'no-A1': () => import('../content/lista-alvo/no-a1.json'),
  'pl-A1': () => import('../content/lista-alvo/pl-a1.json'),
  'ru-A1': () => import('../content/lista-alvo/ru-a1.json'),
  'sr-A1': () => import('../content/lista-alvo/sr-a1.json'),
  'sv-A1': () => import('../content/lista-alvo/sv-a1.json'),
  'th-A1': () => import('../content/lista-alvo/th-a1.json'),
  'tr-A1': () => import('../content/lista-alvo/tr-a1.json'),
  'vi-A1': () => import('../content/lista-alvo/vi-a1.json'),
  'zh-A1': () => import('../content/lista-alvo/zh-a1.json'),
}

export const temLista = (lang: string, nivel = 'A1') => `${lang}-${nivel}` in LISTAS

export async function carregarLista(lang: string, nivel = 'A1'): Promise<ListaAlvo | null> {
  const f = LISTAS[`${lang}-${nivel}`]
  return f ? ((await f()).default as ListaAlvo) : null
}
