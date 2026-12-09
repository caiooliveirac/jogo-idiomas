// Contrato de Pacote de Cidade (#619): o que cada cidade declara para o motor rodar sem supor Freiburg.
// Tudo é dado puro; este arquivo só tipa, valida e deriva (orientação inicial, nome do idioma).
import { atividadesDe } from './atividades/index.ts'
import { validarComercio, type ComercioDef } from './comercio.ts'
import type { AmbienteMapa, Box, HorizonteMapa, MapData } from './map.ts'
import type { ConteudoMultidao } from './multidao.ts'
import type { RpgCatalog } from './rpg.ts'
import type { CityContent, Fio, NpcDef, Vec, Word } from './types.ts'
import type { AtividadeDef } from './atividades/index.ts'
import type { StoryletDef } from './storylets.ts'
import type { ChallengeDef } from './pedagogia.ts'
import type { Reward } from './rpg.ts'
import type { InstanciaTarefa } from './conversa/tarefa.ts'

/** Gatilho cultural ao pisar numa trilha do mapa (ex.: uma lenda local ao tocar a água). */
export interface GatilhoTrilha {
  /** Flag gravada (uma vez). */
  flag: string
  /** Chaves de trilhas do mapa (`water`, `branchOk`…) que disparam. */
  trilhas: string[]
  /** Distância máxima da trilha (m). */
  raio: number
  /** Bark disparado (chave de `city.barks`). */
  bark: string
  /** Recompensa (chave de `city.eventRewards`). */
  recompensa?: string
  /** História da procedência do que for recebido. */
  historia: string
}

export interface PacoteGeografia {
  horizonte?: HorizonteMapa
  estilo?: MapData['estilo']
  limites: MapData['bounds']
  start: Vec
  lookAt?: Vec
  cursosDagua?: string[]
  ruas?: MapData['ruas']
  ambiente?: AmbienteMapa
}
export interface PacoteConexoes { estacoes: { id: string; at: Vec; label: string }[]; ligacoes?: string[] }
export interface PacoteLugares { predios: Box[]; interiores?: string[]; spots?: string[]; placas?: string[] }
export interface PacoteKitVisual { estilo?: MapData['estilo']; kitCasas?: string[]; multidao?: ConteudoMultidao }
export interface PacoteMarco { nome: string; at?: Vec }
export interface PacoteRotina { npcId: string; tipo: 'parado' | 'ronda' | 'work' | 'bicicleta' | 'atividade' }
export interface PacoteElenco { npcs: NpcDef[]; rotinas: PacoteRotina[] }
export interface PacoteIdioma {
  lang: string
  nomeIdioma: string
  escrita: 'latina' | 'kana-kanji' | 'hanzi' | 'arabe' | (string & {})
  direcao: 'ltr' | 'rtl'
  subtituloInicio?: string
  helpers: CityContent['helpers']
  lexicon: Word[]
}
export interface PacoteCultura {
  intro: string
  memoria?: string[]
  aoPassar?: CityContent['aoPassar']
  gatilhosTrilha?: GatilhoTrilha[]
  /** O que sobrevive à nova visita: desafios irrepetíveis, prefixos de flags e prefixos de nós (#620). */
  preservarEmNovaVisita: { desafios: string[]; flags: string[]; nos: string[] }
}

/** Metadados declarativos que a cidade pode escrever à mão (o resto o motor deriva de `CityContent` + `MapData`). */
export interface PacoteCidadeMeta {
  idioma?: Partial<Pick<PacoteIdioma, 'nomeIdioma' | 'escrita' | 'direcao' | 'subtituloInicio'>>
  marcos?: PacoteMarco[]
  conexoes?: { ligacoes?: string[] }
  recursos?: string[]
  /** Memória que atravessa a nova visita: desafios irrepetíveis (ex.: bis do Théo), prefixos de flags e de nós. */
  preservarEmNovaVisita?: { desafios?: string[]; flags?: string[]; nos?: string[] }
}

/** O pacote completo, como o motor o enxerga. */
export interface PacoteCidade {
  id: string
  nome: string
  geografia: PacoteGeografia
  conexoes: PacoteConexoes
  lugares: PacoteLugares
  kitVisual: PacoteKitVisual
  marcos: PacoteMarco[]
  elenco: PacoteElenco
  idioma: PacoteIdioma
  cultura: PacoteCultura
  atividades: AtividadeDef[]
  quests: { fios: Fio[]; storylets: StoryletDef[]; desafios: ChallengeDef[] }
  /** Instâncias de missão-tarefa comunicativa declaradas pela cidade. */
  tarefas: InstanciaTarefa[]
  eventos: Record<string, Reward | undefined>
  comercio: Record<string, ComercioDef>
  recursos: string[]
}

const IDIOMAS: Record<string, { nome: string; escrita: PacoteIdioma['escrita']; direcao: PacoteIdioma['direcao'] }> = {
  de: { nome: 'alemão', escrita: 'latina', direcao: 'ltr' },
  fr: { nome: 'francês', escrita: 'latina', direcao: 'ltr' },
  en: { nome: 'inglês', escrita: 'latina', direcao: 'ltr' },
  ja: { nome: 'japonês', escrita: 'kana-kanji', direcao: 'ltr' },
  zh: { nome: 'mandarim', escrita: 'hanzi', direcao: 'ltr' },
  arz: { nome: 'árabe egípcio', escrita: 'arabe', direcao: 'rtl' },
  ar: { nome: 'árabe', escrita: 'arabe', direcao: 'rtl' },
}

/** Nome do idioma em português (o pacote pode declarar o seu). */
export function nomeIdioma(lang: string, city?: Pick<CityContent, 'pacote'>): string {
  const proprio = city?.pacote?.idioma?.nomeIdioma
  if (proprio) return proprio
  const l = lang.trim().toLowerCase()
  return IDIOMAS[l]?.nome ?? l
}

/** Subtítulo da tela inicial declarado no pacote da cidade (sem hardcode por idioma/cidade). */
export function subtituloDaCidade(city: Pick<CityContent, 'pacote'> | undefined): string | undefined {
  return city?.pacote?.idioma?.subtituloInicio
}

/** O que sobrevive à nova visita segundo o pacote da cidade (desafios irrepetíveis, prefixos de flags e de nós). */
export function preservarEmNovaVisita(
  city: Pick<CityContent, 'pacote' | 'memoria'> | undefined,
): { desafios: string[]; flags: string[]; nos: string[] } {
  const decl = city?.pacote?.preservarEmNovaVisita
  return {
    desafios: [...(decl?.desafios ?? [])],
    flags: [...(decl?.flags ?? city?.memoria ?? [])],
    nos: [...(decl?.nos ?? [])],
  }
}

/** Para onde a câmera olha ao chegar: `anchors.lookAt`, senão o primeiro morador, senão o centro do mapa. */
export function orientacaoInicial(map: MapData, city?: Pick<CityContent, 'npcs'>): { alvo: Vec; heading: number } {
  const s = map.anchors.start
  const b = map.bounds
  const alvo = map.anchors.lookAt ?? city?.npcs?.[0]?.at ?? { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 }
  return { alvo, heading: Math.atan2(alvo.x - s.x, alvo.z - s.z) }
}

/** Monta o pacote completo a partir dos dados da cidade (derivação pura, nada inventado). */
export function pacoteDe(city: CityContent, map: MapData): PacoteCidade {
  const lang = city.lang.trim().toLowerCase()
  const base = IDIOMAS[lang]
  const rotina = (n: NpcDef): PacoteRotina['tipo'] => n.atividade || atividadesDe(city).some(a => a.def.npcId === n.id) ? 'atividade' : n.bicicleta ? 'bicicleta' : n.ronda ? 'ronda' : n.work ? 'work' : 'parado'
  return {
    id: city.id,
    nome: city.name,
    geografia: { horizonte: map.horizonte, estilo: map.estilo, limites: map.bounds, start: map.anchors.start, lookAt: map.anchors.lookAt,
      cursosDagua: (['water', 'branchOk', 'branchWrong'] as const).filter(k => map[k]?.length), ruas: map.ruas, ambiente: map.ambiente },
    conexoes: { estacoes: map.stations ?? [], ligacoes: city.pacote?.conexoes?.ligacoes },
    lugares: { predios: map.boxes.filter(b => b.name), interiores: (map.interiors ?? []).map(i => i.id), spots: (city.spots ?? []).map(s => s.id), placas: map.labels.map(l => l.text) },
    kitVisual: { estilo: map.estilo, kitCasas: map.kitCasas, multidao: map.multidao },
    marcos: city.pacote?.marcos ?? map.boxes.filter(b => b.modelo && b.name).map(b => ({ nome: b.name!, at: { x: b.x, z: b.z } })),
    elenco: { npcs: city.npcs, rotinas: city.npcs.map(n => ({ npcId: n.id, tipo: rotina(n) })) },
    idioma: {
      lang, nomeIdioma: nomeIdioma(lang, city),
      escrita: city.pacote?.idioma?.escrita ?? base?.escrita ?? 'latina',
      direcao: city.pacote?.idioma?.direcao ?? base?.direcao ?? 'ltr',
      subtituloInicio: city.pacote?.idioma?.subtituloInicio, helpers: city.helpers, lexicon: city.lexicon,
    },
    cultura: { intro: city.intro, memoria: city.memoria, aoPassar: city.aoPassar, gatilhosTrilha: city.gatilhosTrilha,
      preservarEmNovaVisita: {
        desafios: city.pacote?.preservarEmNovaVisita?.desafios ?? [],
        flags: city.pacote?.preservarEmNovaVisita?.flags ?? city.memoria ?? [],
        nos: city.pacote?.preservarEmNovaVisita?.nos ?? [],
      } },
    atividades: city.atividades ?? [],
    quests: { fios: city.fios ?? [], storylets: city.storylets ?? [], desafios: city.challenges ?? [] },
    tarefas: city.tarefas ?? [],
    eventos: city.eventRewards ?? {},
    comercio: city.comercio ?? {},
    recursos: city.pacote?.recursos ?? [],
  }
}

/**
 * Valida o pacote de uma cidade: âncora inicial dentro do mapa, tuning mínimo, NPCs reais referenciados
 * (desafio, storylet, comércio, atividade), trilhas/âncoras de atividade e gatilhos. Devolve erros legíveis.
 */
export function validarPacoteCidade(cityId: string, entry: { content: CityContent; map: MapData }, _world?: unknown, rpg?: RpgCatalog): string[] {
  const { content: city, map } = entry
  const err: string[] = []
  const where = `${cityId}`
  if (!city.id?.trim()) err.push(`${where}: content.id ausente`)
  if (!city.name?.trim()) err.push(`${where}: content.name ausente`)
  if (!city.lang?.trim()) err.push(`${where}: content.lang ausente`)
  if (!city.intro?.trim()) err.push(`${where}: content.intro ausente`)
  if (!city.helpers?.repeat?.trim() || !city.helpers?.slow?.trim()) err.push(`${where}: helpers (repeat/slow) ausentes`)
  const b = map?.bounds
  const s = map?.anchors?.start
  if (!b || typeof b.minX !== 'number' || typeof b.maxX !== 'number' || typeof b.minZ !== 'number' || typeof b.maxZ !== 'number') {
    err.push(`${where}: map.bounds ausente`)
  } else if (!s || typeof s.x !== 'number' || typeof s.z !== 'number') {
    err.push(`${where}: anchors.start ausente`)
  } else if (s.x < b.minX || s.x > b.maxX || s.z < b.minZ || s.z > b.maxZ) {
    err.push(`${where}: anchors.start fora do mapa`)
  }
  for (const lv of ['A1', 'A2', 'B1'] as const) {
    const t = city.tuning?.[lv]
    if (!t || typeof t.marker !== 'boolean' || !['sempre', 'toque', 'ajuda'].includes(t.gloss)) err.push(`${where}: tuning ${lv} incompleto (gloss/marker)`)
    const wb = city.barks?.[lv]?.wie_bitte
    if (!wb || !wb.de?.trim() || !wb.pt?.trim()) err.push(`${where}: barks ${lv} sem wie_bitte`)
  }
  const reais = new Set([...city.npcs.map(n => n.id), ...(city.spots ?? []).flatMap(sp => [sp.id, ...(sp.speaker ? [sp.speaker] : [])])])
  const ids = city.npcs.map(n => n.id)
  for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) err.push(`${where}: NPC ${id} duplicado (ID persistente precisa ser único)`)
  for (const ch of city.challenges ?? []) {
    const npc = ch.contexto.npc
    if (npc && !reais.has(npc)) err.push(`${where}: desafio ${ch.id} cita NPC fictício ${npc}`)
  }
  for (const st of city.storylets ?? []) if (st.npcId && !reais.has(st.npcId)) err.push(`${where}: storylet ${st.id} cita NPC fictício ${st.npcId}`)
  err.push(...validarComercio(city))
  for (const { def, rt } of atividadesDe(city)) err.push(...rt.validate(def, city, map))
  for (const a of city.atividades ?? []) if (!atividadesDe(city).some(x => x.def === a)) err.push(`${where}: atividade ${a.id} com tipo desconhecido ${a.tipo}`)
  for (const gt of city.gatilhosTrilha ?? []) {
    for (const t of gt.trilhas) if (!Array.isArray((map as unknown as Record<string, unknown>)[t])) err.push(`${where}: gatilho ${gt.flag}: trilha ${t} ausente no mapa`)
    if (gt.recompensa && !city.eventRewards?.[gt.recompensa]) err.push(`${where}: gatilho ${gt.flag}: recompensa ${gt.recompensa} ausente`)
    if (gt.recompensa && rpg) {
      const r = city.eventRewards?.[gt.recompensa]
      if (r?.item && !rpg.items.some(i => i.id === r.item)) err.push(`${where}: gatilho ${gt.flag}: item ${r.item} fora do catálogo`)
    }
  }
  return err
}
