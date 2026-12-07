// Carrega as listas-alvo (src/content/lista-alvo/*.json) por idioma e nível (gerar: `node scripts/lista-alvo.mjs <lang>`). Carregadas sob demanda para não
// pesar no pacote inicial do jogo. Licenças: palavras e frequência do wordfreq (CC BY-SA 4.0), frases do Tatoeba
// (CC BY 2.0 FR, autor na própria frase); glosas, curadoria do A1 alemão e esqueleto
// comum de conceitos (scripts/dados/conceitos-<nivel>.tsv + <nivel>/<lang>.txt) são nossos; chinês segue o HSK 3.0 níveis 1 e 2 (lista MIT).
// A2 não repete lema do A1 do mesmo idioma.
import type { ListaAlvo } from '../core/lista-alvo.ts'

// Uma lista por idioma e nível; cada uma vira um pedaço separado no build e só baixa quando o jogador abre a prática.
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
  'ar-A2': () => import('../content/lista-alvo/ar-a2.json'),
  'cs-A2': () => import('../content/lista-alvo/cs-a2.json'),
  'da-A2': () => import('../content/lista-alvo/da-a2.json'),
  'de-A2': () => import('../content/lista-alvo/de-a2.json'),
  'el-A2': () => import('../content/lista-alvo/el-a2.json'),
  'en-A2': () => import('../content/lista-alvo/en-a2.json'),
  'es-A2': () => import('../content/lista-alvo/es-a2.json'),
  'fi-A2': () => import('../content/lista-alvo/fi-a2.json'),
  'fr-A2': () => import('../content/lista-alvo/fr-a2.json'),
  'he-A2': () => import('../content/lista-alvo/he-a2.json'),
  'hu-A2': () => import('../content/lista-alvo/hu-a2.json'),
  'id-A2': () => import('../content/lista-alvo/id-a2.json'),
  'it-A2': () => import('../content/lista-alvo/it-a2.json'),
  'ja-A2': () => import('../content/lista-alvo/ja-a2.json'),
  'ko-A2': () => import('../content/lista-alvo/ko-a2.json'),
  'nl-A2': () => import('../content/lista-alvo/nl-a2.json'),
  'no-A2': () => import('../content/lista-alvo/no-a2.json'),
  'pl-A2': () => import('../content/lista-alvo/pl-a2.json'),
  'ru-A2': () => import('../content/lista-alvo/ru-a2.json'),
  'sr-A2': () => import('../content/lista-alvo/sr-a2.json'),
  'sv-A2': () => import('../content/lista-alvo/sv-a2.json'),
  'th-A2': () => import('../content/lista-alvo/th-a2.json'),
  'tr-A2': () => import('../content/lista-alvo/tr-a2.json'),
  'vi-A2': () => import('../content/lista-alvo/vi-a2.json'),
  'zh-A2': () => import('../content/lista-alvo/zh-a2.json'),
}

export const temLista = (lang: string, nivel = 'A1') => `${lang}-${nivel}` in LISTAS

export async function carregarLista(lang: string, nivel = 'A1'): Promise<ListaAlvo | null> {
  const f = LISTAS[`${lang}-${nivel}`]
  return f ? ((await f()).default as ListaAlvo) : null
}
