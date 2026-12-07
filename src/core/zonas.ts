// Zonas do repositório (docs/zonas.md): quem pode mexer em quê sem colidir com outra missão na main.
// Cidade = tudo o que é só dela (conteúdo, mapa, conversa, currículo do idioma dela, contagens, modelos, testes).
// Missões de cidades diferentes correm em paralelo; motor, motor de NPC e registros compartilhados não.
// Sem DOM: usado por scripts/zonas.mjs (relatório do diff) e pelo teste que garante que todo arquivo tem dono.

export const CIDADES = ['freiburg', 'strasbourg', 'kyoto', 'xian', 'cairo'] as const
export type Cidade = (typeof CIDADES)[number]
export type Zona = `cidade:${Cidade}` | 'motor-npc' | 'motor' | 'compartilhado' | 'docs' | 'gerado'

/** Idioma de cada cidade: o currículo do idioma é da zona da cidade (uma cidade por idioma). */
export const IDIOMA_DA_CIDADE: Record<Cidade, readonly string[]> = {
  freiburg: ['de'], strasbourg: ['fr'], kyoto: ['ja'], xian: ['zh'], cairo: ['arz', 'ar'],
}

/** Nomes alternativos que aparecem em arquivo (estilo visual ou interior com prefixo próprio). */
const APELIDOS: Record<Cidade, readonly string[]> = {
  freiburg: ['freiburg'],
  strasbourg: ['strasbourg', 'estrasburgo'],
  kyoto: ['kyoto', 'japao'],
  xian: ['xian', 'china', 'paomo_'],
  cairo: ['cairo', 'egito', 'ahwa_'],
}

/** Registros que todas as cidades leem: mudança só de quem está nessa zona (uma por vez), nunca de passagem. */
const COMPARTILHADOS = [
  'src/content/elenco.ts', 'src/content/rpg.ts', 'src/content/world.ts', 'src/content/interiores.ts',
  'src/content/contagens/index.ts', 'src/content/contagens/tipo.ts', 'src/content/conversa/index.ts',
  'src/content/curriculo/index.ts', 'src/content/curriculo/_montar.ts',
  'public/voz/manifest.json', 'public/modelos/CREDITOS.md', 'scripts/dados/regua-base.json',
  'src/core/turista.test.ts', 'src/core/validar-conteudo.test.ts', 'src/core/curriculo.test.ts',
]

/** Motor da conversa livre e da memória dos moradores (skill jogo-motor-npc). */
const MOTOR_NPC = /^(src\/core\/conversa\/(?!(freiburg|strasbourg|kyoto|xian|cairo)[-.])|src\/core\/comportamento\.ts|src\/core\/turno|server\/)/

/**
 * Cena → cidade a partir dos arquivos de conteúdo (`src/content/<cidade>-<cena>.ts`): o teste da cena
 * (`src/core/<cena>.test.ts`, ex. `gulou`, `ahwa`, `horloge`) é da mesma cidade. Monte com `git ls-files`.
 */
export function indiceDeCenas(arquivos: readonly string[]): Map<string, Cidade> {
  const m = new Map<string, Cidade>()
  for (const f of arquivos) {
    const r = /^src\/content\/([a-z]+)-([a-z0-9-]+)\.ts$/.exec(f)
    if (r && (CIDADES as readonly string[]).includes(r[1])) m.set(r[2], r[1] as Cidade)
  }
  return m
}

function cidadeNoNome(arquivo: string, cenas?: ReadonlyMap<string, Cidade>): Cidade | null {
  const nome = arquivo.split('/').pop()!.toLowerCase()
  const pasta = arquivo.toLowerCase()
  for (const c of CIDADES) {
    if (pasta.includes(`/${c}-`) || pasta.includes(`/${c}/`) || nome.includes(`-${c}.`) || nome.includes(`-${c}-`)) return c
    for (const a of APELIDOS[c]) if (nome.startsWith(a)) return c
  }
  const cena = /^src\/core\/([a-z0-9]+)(?:-[a-z0-9-]+)?\.test\.ts$/.exec(arquivo)?.[1]
  if (cena && cenas?.has(cena)) return cenas.get(cena)!
  for (const c of CIDADES) for (const l of IDIOMA_DA_CIDADE[c]) if (arquivo === `src/content/curriculo/${l}.ts`) return c
  return null
}

export function zonaDe(arquivo: string, cenas?: ReadonlyMap<string, Cidade>): Zona {
  const a = arquivo.replace(/^\.\//, '')
  if (a.startsWith('docs/curriculo/matriz')) return 'gerado'
  if (COMPARTILHADOS.includes(a)) return 'compartilhado'
  if (a.startsWith('src/content/kyoto-licoes/')) return 'cidade:kyoto'
  const c = cidadeNoNome(a, cenas)
  if (c && (a.startsWith('src/') || a.startsWith('public/') || a.startsWith('scripts/dados/') || a.startsWith('docs/'))) return `cidade:${c}`
  if (MOTOR_NPC.test(a)) return 'motor-npc'
  if (a.startsWith('src/content/')) return 'compartilhado' // conteúdo sem cidade (desafios, encomendas, rostos…) é lido por todas
  if (a.startsWith('docs/') || /\.md$/.test(a) || a.startsWith('.claude/')) return 'docs'
  return 'motor'
}

export interface RelatorioZonas { zonas: Record<string, string[]>; cidades: Cidade[]; foraDaCidade: string[]; misturou: boolean }

/** Agrupa os arquivos de um diff por zona e diz se uma missão de cidade saiu da sua zona. */
export function relatorioZonas(arquivos: readonly string[], cenas?: ReadonlyMap<string, Cidade>): RelatorioZonas {
  const zonas: Record<string, string[]> = {}
  for (const f of arquivos) (zonas[zonaDe(f, cenas)] ??= []).push(f)
  const cidades = CIDADES.filter(c => zonas[`cidade:${c}`])
  const foraDaCidade = [...(zonas['motor'] ?? []), ...(zonas['motor-npc'] ?? []), ...(zonas['compartilhado'] ?? [])]
  return { zonas, cidades, foraDaCidade, misturou: cidades.length > 1 }
}
