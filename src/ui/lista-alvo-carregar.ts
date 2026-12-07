// Carrega as listas-alvo (src/content/lista-alvo/*.json) por idioma e nível (gerar: `node scripts/lista-alvo.mjs <lang>`). Carregadas sob demanda para não
// pesar no pacote inicial do jogo. Licenças: palavras e frequência do wordfreq (CC BY-SA 4.0), frases do Tatoeba
// (CC BY 2.0 FR, autor na própria frase); glosas e curadoria do A1 alemão são nossas.
import type { ListaAlvo } from '../core/lista-alvo.ts'

const LISTAS: Record<string, () => Promise<{ default: unknown }>> = {
  'de-A1': () => import('../content/lista-alvo/de-a1.json'),
}

export const temLista = (lang: string, nivel = 'A1') => `${lang}-${nivel}` in LISTAS

export async function carregarLista(lang: string, nivel = 'A1'): Promise<ListaAlvo | null> {
  const f = LISTAS[`${lang}-${nivel}`]
  return f ? ((await f()).default as ListaAlvo) : null
}
