// Validador puro de conteúdo, quests, cidades, modalidades, escolhas, áudio e fronteiras.
// Sem DOM, rede ou acesso a disco: importável nos testes (Vitest) e no CLI (scripts/validar-entrega.mjs).
import { ehContagem } from './contagem.ts'
import { ELOS } from './elos.ts'
import { RELOGIO_FLAGS } from './relogio.ts'
import { revEscritas, revSemPalavra } from './rev.ts'
import { clipId } from './clip.ts'
import type { OrderDef } from './encomendas.ts'
import { validateInteriorDef } from './interiores.ts'
import { isBlocked, type MapData } from './map.ts'
import { validarRuas } from './ruas.ts'
import { validateChallenge, type ChallengeDef, type QuestDef } from './pedagogia.ts'
import type { RpgCatalog } from './rpg.ts'
import { LEVELS, type Choice, type CityContent, type Dialog, type Effect, type FlagCond, type Level, type Line, type Vec } from './types.ts'
import type { WorldDef } from './world.ts'

export interface ValidationIssue {
  scope: string
  code: string
  message: string
}

export interface CityTelemetry {
  cityId: string
  name: string
  lang: string
  npcsUteis: number
  figurantes: number
  locaisNomeados: number
  placasMapa: number
  metaDensidade: { npcsUteis: string; figurantes: string; locaisFuncionais: string }
  clipesTotais: number
  clipesComMp3: number
  clipesFaltando: number
  caracteresFaltando: number
  coberturaAudioPct: number
}

export interface ContentValidationResult {
  ok: boolean
  errors: ValidationIssue[]
  cities: CityTelemetry[]
  totals: {
    cities: number
    quests: number
    challenges: number
    clipesTotais: number
    clipesComMp3: number
    clipesFaltando: number
    caracteresFaltando: number
  }
}

export interface ValidateContentOptions {
  /** Lista de nomes de arquivo (`hug-zjgggl.mp3`) ou IDs (`hug-zjgggl`) com `.mp3` real em disco. */
  availableAudioFiles?: Iterable<string>
  /** Flags extras fornecidas por estado/memória externa além das conhecidas do motor. */
  extraKnownFlags?: Iterable<string>
  /** Catálogo opcional para validar vínculos de interiores sem importar conteúdo no núcleo. */
  orders?: readonly OrderDef[]
}

export const DENSITY_REFERENCE = {
  npcsUteis: '12–16',
  figurantes: '2–3',
  locaisFuncionais: '6–8',
} as const

/** Flags que efeitos de escolha produzem em `src/core/game.ts`. */
const EFFECT_FLAGS: Record<Effect, string[]> = {
  ajudar: ['ajudando'],
  ignorar: ['ignorou'],
  devolvido: ['devolvido', 'amiga_nova'],
  padaria: ['padaria'],
  regata: ['venceu', 'perdeu'],
  fim: [],
  fechar: [],
}

/** Flags geradas pelo motor de jogo no ciclo de encontro `lostItem` (Freiburg) e migração de save v2→v3. */
const LOST_ITEM_ENGINE_FLAGS = [
  'amiga',
  'saudou',
  'falou_lena',
  'reabriu',
  'pego',
  'preso',
  'resgate_recompensado',
  'reencontro',
  'rennen_aberto',
  'venceu',
  'perdeu',
  'rennen:concluido',
]

/** Hosts de APIs pagas proibidos em runtime (`src/`). Montados por segmentos para evitar falso positivo em grep literal. */
export const PAID_API_HOSTS: readonly string[] = [
  ['api', 'elevenlabs', 'io'],
  ['api', 'openai', 'com'],
  ['api', 'anthropic', 'com'],
  ['generativelanguage', 'googleapis', 'com'],
].map(parts => parts.join('.'))

/** Procura referências a hosts de APIs pagas no código-fonte informado. */
export function findPaidApiReferences(source: string): string[] {
  const lower = source.toLowerCase()
  return PAID_API_HOSTS.filter(host => lower.includes(host))
}

/** Globais de navegador/rede proibidas em `src/content/` (montadas por segmentos para preservar pureza estática de `src/core/`). */
const FORBIDDEN_CONTENT_GLOBALS_RE = new RegExp(
  '\\b(' +
    [
      ['docu', 'ment'],
      ['win', 'dow'],
      ['local', 'Storage'],
      ['session', 'Storage'],
      ['HTMLAudio', 'Element'],
      ['fet', 'ch'],
      ['XMLHttp', 'Request'],
      ['Web', 'Socket'],
    ]
      .map(p => p.join(''))
      .join('|') +
    ')\\b',
  'g',
)

/** Auditoria estática de módulos de dados; não substitui revisão de código. */
export function validateContentPurity(fileName: string, source: string): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const scope = `content:${fileName}`
  const stripped = source.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\/\*[\s\S]*?\*\/|\/\/[^\n]*)/g,
    (match, literal) => literal ? match : ' ')
  const modules = /\b(?:import|export)\s*(?:(type)\s+)?([^;'"`]*?\bfrom\s*|\s*)(['"])([^'"]+)\3/g
  for (const match of stripped.matchAll(modules)) {
    const [, typeOnly, clause, , target] = match
    const local = /^\.\/(?!\.\.)[\w/-]+\.(?:ts|json)$/.test(target) && !target.includes('/../')
    const core = /^(?:\.\.\/){1,2}core\/(?:[\w-]+\/)?[\w-]+\.ts$/.test(target)
    const schema = (target === '../core/pedagogia.ts' || target === '../../core/pedagogia.ts') &&
      /^\{\s*CHALLENGE_SCHEMA(?:\s*,\s*type\s+\w+)*\s*,?\s*\}\s*from\s*$/.test(clause.trim())
    if (!local && !(core && (typeOnly || schema))) {
      issues.push({ scope, code: core ? 'content-core-runtime-import' : 'content-impure-import', message: `importação proibida: ${target}` })
    }
  }
  const code = stripped.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ' ')
  if (/\b(?:import\s*\(|require\s*\()/.test(code)) {
    issues.push({ scope, code: 'content-impure-import', message: 'importação dinâmica/require proibida em conteúdo' })
  }
  const forbiddenGlobals = code.match(FORBIDDEN_CONTENT_GLOBALS_RE)
  if (forbiddenGlobals?.length) {
    issues.push({ scope, code: 'content-dom-or-net', message: `API proibida: ${[...new Set(forbiddenGlobals)].join(', ')}` })
  }
  const paid = findPaidApiReferences(source)
  for (const host of paid) {
    issues.push({ scope, code: 'paid-api-in-content', message: `referência a API paga proibida em conteúdo: ${host}` })
  }
  return issues
}

function normalizeAudioIds(files: Iterable<string> | undefined): Set<string> {
  const ids = new Set<string>()
  if (!files) return ids
  for (const raw of files) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    const base = trimmed.split('/').pop() ?? trimmed
    ids.add(base.endsWith('.mp3') ? base.slice(0, -4) : base)
  }
  return ids
}

function stripNot(flag: string): string {
  return flag.startsWith('!') ? flag.slice(1) : flag
}

function flagList(cond?: FlagCond): readonly string[] {
  if (!cond) return []
  return typeof cond === 'string' ? [cond] : cond
}

function insideAnyBox(map: MapData, p: Vec): boolean {
  const b = map.bounds
  if (p.x < b.minX || p.x > b.maxX || p.z < b.minZ || p.z > b.maxZ) return true
  for (const o of map.boxes) {
    if (Math.abs(p.x - o.x) < o.w / 2 && Math.abs(p.z - o.z) < o.d / 2) return true
  }
  return false
}

const TALK_REACH = 2.4 // ligeiramente menor que TALK_RADIUS (2.6) para garantir margem real de conversa

function hasWalkableApproach(map: MapData, p: Vec): boolean {
  if (!isBlocked(map, p)) return true
  const radii = [0.6, 1.2, 1.8, TALK_REACH]
  for (const r of radii) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16
      const probe = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }
      if (!isBlocked(map, probe)) return true
    }
  }
  return false
}

function hasReachableExit(choices: Choice[], safe: Set<string>): boolean {
  const exits = choices.filter(c => c.ok && !c.info && !c.skill && (!c.next || safe.has(c.next)))
  if (exits.length === 0) return false
  const clauses = exits.map(c => flagList(c.if).map(f => ({ name: stripNot(f), neg: f.startsWith('!') })))
  if (clauses.some(cl => cl.length === 0)) return true
  const vars = [...new Set(clauses.flatMap(cl => cl.map(lit => lit.name)))]
  if (vars.length <= 10) {
    const total = 1 << vars.length
    for (let mask = 0; mask < total; mask++) {
      const covered = clauses.some(cl => cl.every(lit => {
        const bit = Boolean(mask & (1 << vars.indexOf(lit.name)))
        return lit.neg ? !bit : bit
      }))
      if (!covered) return false
    }
    return true
  }
  const pos = new Set<string>()
  const neg = new Set<string>()
  for (const cl of clauses) {
    if (cl.length !== 1) continue
    if (cl[0].neg) neg.add(cl[0].name)
    else pos.add(cl[0].name)
  }
  for (const f of pos) {
    if (neg.has(f)) return true
  }
  return false
}

// Ponto fixo conservador: uma transição só conta se levar a uma saída comprovada.
function safeDialogNodes(dialog: Dialog): Set<string> {
  const safe = new Set<string>()
  let changed = true
  while (changed) {
    changed = false
    for (const [id, node] of Object.entries(dialog)) {
      if (!safe.has(id) && hasReachableExit(node.choices, safe)) {
        safe.add(id)
        changed = true
      }
    }
  }
  return safe
}

function collectCityAudioLines(city: CityContent): Map<string, Line> {
  const seen = new Map<string, Line>()
  const add = (line: Line) => {
    const id = clipId(line)
    if (!seen.has(id)) seen.set(id, line)
  }
  for (const level of LEVELS) {
    const dialog = city.dialog[level] ?? {}
    for (const node of Object.values(dialog)) {
      for (const l of node.lines) add(l)
      for (const c of node.choices) {
        for (const l of c.reply ?? []) add(l)
      }
    }
    const barks = city.barks[level]
    if (barks) {
      for (const l of Object.values(barks)) {
        if (l) add(l)
      }
    }
  }
  return seen
}

function collectProducedFlags(city: CityContent, map: MapData, extraKnownFlags?: Iterable<string>): Set<string> {
  const produced = new Set<string>()
  if (extraKnownFlags) {
    for (const f of extraKnownFlags) produced.add(f)
  }
  for (const f of RELOGIO_FLAGS) produced.add(f)
  // `rev:<palavra>` é ligada pelo motor quando a palavra do lexicon está para voltar; fora do lexicon continua órfã.
  const orfas = new Set(revSemPalavra(city))
  for (const f of revEscritas(city)) if (!orfas.has(f)) produced.add(f)
  if (map.water.length > 1) produced.add('lenda')
  if (city.lostItem) {
    for (const f of LOST_ITEM_ENGINE_FLAGS) produced.add(f)
  }
  // Aproximação monotônica: não aceita produtores atrás da própria flag ou
  // em nós sem entrada. Negação e skills opcionais podem ser satisfeitas;
  // a prova de saída acima não depende de nenhuma delas.
  const possible = (condition?: FlagCond) => flagList(condition).every(f => f.startsWith('!') || produced.has(f) || ehContagem(f))
  let changed = true
  while (changed) {
    const before = produced.size
    for (const level of LEVELS) {
      const dialog = city.dialog[level] ?? {}
      const entries = [
        ...city.npcs.filter(n => n.node && possible(n.if)).map(n => ({ node: n.node!, done: n.done })),
        ...city.npcs.filter(n => possible(n.if)).flatMap(n => (n.capitulos ?? []).filter(c => possible(c.if)).map(c => ({ node: c.node, done: c.done as string | undefined }))),
        ...(city.spots ?? []).flatMap(sp =>
          sp.entries.filter(e => possible(e.if)).map(e => ({ node: e.node, done: undefined as string | undefined })),
        ),
      ]
      if (city.lostItem) for (const node of ['lena_oi', 'lena_volta', 'lena_rennen', 'lena_ende']) entries.push({ node, done: undefined })
      for (const entry of entries) {
        const reachable = new Set([entry.node])
        for (const id of reachable) {
          for (const c of dialog[id]?.choices ?? []) {
            if (!possible(c.if)) continue
            for (const f of c.set ?? []) produced.add(f)
            if (c.ok && c.reward && c.rewardOnce) produced.add(c.rewardOnce)
            if (!c.ok || c.info) continue
            if (c.next) reachable.add(c.next)
            else if (c.effect) {
              for (const f of EFFECT_FLAGS[c.effect] ?? []) produced.add(f)
              if (entry.done) produced.add(entry.done)
            }
          }
        }
      }
    }
    changed = produced.size !== before
  }
  return produced
}

function validateChallengeAgainstCity(
  ch: ChallengeDef,
  city: CityContent,
  availableAudio: Set<string>,
  errors: ValidationIssue[],
  scopePrefix: string,
) {
  const scope = `${scopePrefix}:${ch.id || 'sem-id'}`
  const base = validateChallenge(ch)
  for (const msg of base.erros) {
    errors.push({ scope, code: 'challenge-schema', message: msg })
  }
  if (ch.lang !== city.lang) {
    errors.push({
      scope,
      code: 'challenge-lang-mismatch',
      message: `idioma do desafio (${ch.lang}) difere do idioma da cidade ${city.id} (${city.lang})`,
    })
  }

  // porNivel A1/A2/B1 distintos em suporte e complexidade
  const suportes = LEVELS.map(l => ch.porNivel?.[l]?.suporte?.trim().toLowerCase() ?? '')
  const complexidades = LEVELS.map(l => ch.porNivel?.[l]?.complexidade?.trim().toLowerCase() ?? '')
  if (suportes.every(Boolean) && new Set(suportes).size < LEVELS.length) {
    errors.push({
      scope,
      code: 'challenge-level-suporte-dup',
      message: 'porNivel deve distinguir suporte entre A1, A2 e B1',
    })
  }
  if (complexidades.every(Boolean) && new Set(complexidades).size < LEVELS.length) {
    errors.push({
      scope,
      code: 'challenge-level-complexidade-dup',
      message: 'porNivel deve distinguir complexidade entre A1, A2 e B1',
    })
  }

  const nodeIds = [ch.contexto?.no, ...(ch.contexto?.nos ?? [])].filter((id): id is string => Boolean(id?.trim()))
  const uniqueNodeIds = [...new Set(nodeIds)]

  if (ch.contexto?.npc) {
    const hasNpc = city.npcs.some(n => n.id === ch.contexto.npc)
      || Boolean(city.spots?.some(sp => sp.id === ch.contexto.npc))
      || Boolean(city.lostItem && ch.contexto.npc === 'lena')
    if (!hasNpc) {
      errors.push({
        scope,
        code: 'challenge-npc-missing',
        message: `NPC "${ch.contexto.npc}" não existe na cidade ${city.id}`,
      })
    }
  }

  for (const level of LEVELS) {
    const dialog = city.dialog[level] ?? {}
    for (const nid of uniqueNodeIds) {
      if (!dialog[nid]) {
        errors.push({
          scope,
          code: 'challenge-node-missing',
          message: `nó "${nid}" referenciado pelo desafio não existe em ${city.id}/${level}`,
        })
      }
    }
  }

  // Honestidade de modalidade: escuta exige .mp3 real para todas as linhas/pistas dos nós do desafio
  const requiresAudio = ch.skill === 'escuta' || ch.modalidade === 'escuta-identificar' || ch.skillsSecundarias?.includes('escuta') || (ch.oportunidades?.escuta ?? 0) > 0
  if (requiresAudio) {
    const missingClips: string[] = []
    let checkedLines = 0
    for (const level of LEVELS) {
      const dialog = city.dialog[level] ?? {}
      for (const nid of uniqueNodeIds) {
        const node = dialog[nid]
        if (!node) continue
        const lines: Line[] = [...node.lines]
        if (!node.lines.length) missingClips.push(`${level}/${nid}:sem fala inicial`)
        for (const c of node.choices) {
          for (const r of c.reply ?? []) {
            if (r.pista) lines.push(r)
          }
        }
        for (const line of lines) {
          checkedLines++
          const id = clipId(line)
          if (!availableAudio.has(id)) {
            missingClips.push(`${level}/${nid}:${id}.mp3`)
          }
        }
      }
    }
    if (checkedLines === 0 || missingClips.length > 0) {
      errors.push({
        scope,
        code: 'listening-without-audio',
        message:
          checkedLines === 0
            ? 'desafio de escuta sem falas/pistas nos nós referenciados'
            : `desafio de escuta sem .mp3 real (${missingClips.length} ausente(s), ex.: ${missingClips.slice(0, 3).join(', ')}) — leitura textual não conta como escuta`,
      })
    }
  }

  // Exige produção própria: precisa existir escolha com producoes não vazio nos nós referenciados
  if (ch.evidencia?.exigeProducao) {
    for (const level of LEVELS) {
      const dialog = city.dialog[level] ?? {}
      let hasProducao = false
      for (const nid of uniqueNodeIds) {
        const node = dialog[nid]
        if (!node) continue
        if (node.choices.some(c => c.ok && !c.info && !c.skill && Array.isArray(c.producoes) && c.producoes.some(p => p.trim().length > 0))) {
          hasProducao = true
          break
        }
      }
      if (!hasProducao) {
        errors.push({
          scope,
          code: 'production-without-variants',
          message: `desafio exige produção própria, mas ${city.id}/${level} (${uniqueNodeIds.join(', ')}) não tem escolha com \`producoes\` não vazio`,
        })
      }
    }
  }
}

function validateCity(
  cityId: string,
  city: CityContent,
  map: MapData,
  rpg: RpgCatalog,
  availableAudio: Set<string>,
  errors: ValidationIssue[],
  extraKnownFlags?: Iterable<string>,
): CityTelemetry {
  const scope = `city:${cityId}`
  const itemIds = new Set(rpg.items.map(i => i.id))
  const skillIds = new Set(rpg.skills.map(s => s.id))

  if (city.id !== cityId) {
    errors.push({ scope, code: 'city-id-mismatch', message: `chave do mundo "${cityId}" difere de content.id "${city.id}"` })
  }

  // Estações, helpers e barks.wie_bitte obrigatórios
  if (!map.stations?.length) {
    errors.push({ scope, code: 'city-no-stations', message: 'mapa sem estações de trem (`stations`)' })
  }
  if (!city.helpers?.repeat?.trim() || !city.helpers?.slow?.trim()) {
    errors.push({ scope, code: 'city-no-helpers', message: 'cidade sem frases de apoio (`helpers.repeat` / `helpers.slow`)' })
  }
  for (const level of LEVELS) {
    const wb = city.barks?.[level]?.wie_bitte
    if (!wb || !wb.de?.trim() || !wb.pt?.trim()) {
      errors.push({ scope, code: 'city-no-wie-bitte', message: `falta \`barks.${level}.wie_bitte\` com texto e tradução` })
    }
  }

  // Regexes do lexicon válidas
  for (const w of city.lexicon) {
    if (!w.de?.trim() || !w.pt?.trim() || !w.re?.trim()) {
      errors.push({ scope, code: 'lexicon-incomplete', message: `entrada incompleta no lexicon: ${JSON.stringify(w)}` })
      continue
    }
    try {
      new RegExp(w.re, 'iu')
    } catch (err) {
      errors.push({
        scope,
        code: 'lexicon-invalid-regex',
        message: `regex inválida no lexicon para "${w.de}": /${w.re}/ (${err instanceof Error ? err.message : String(err)})`,
      })
    }
  }

  // Ruas nomeadas (MapData.ruas): nome único, dentro do mapa, caminháveis e sem atravessar prédio/árvore/canal
  if (map.ruas?.length) {
    for (const p of validarRuas(map)) errors.push({ scope: `${scope}:rua:${p.rua}`, code: p.code, message: p.message })
  }

  // Âncoras caminháveis e NPCs alcançáveis
  if (isBlocked(map, map.anchors.start)) {
    errors.push({ scope, code: 'anchor-blocked', message: `âncora \`start\` está bloqueada por obstáculo/limite do mapa` })
  }
  for (const st of map.stations ?? []) {
    if (isBlocked(map, st.at)) {
      errors.push({ scope, code: 'station-blocked', message: `estação "${st.id}" está bloqueada no mapa` })
    }
  }
  if (city.lostItem) {
    for (const [label, pt] of [
      ['hug', map.anchors.hug],
      ['lena', map.anchors.lena],
      ['lenaWait', map.anchors.lenaWait],
    ] as const) {
      if (isBlocked(map, pt)) {
        errors.push({ scope, code: 'anchor-blocked', message: `âncora \`${label}\` está bloqueada no mapa` })
      }
    }
  }
  for (const npc of city.npcs) {
    if (insideAnyBox(map, npc.at)) {
      errors.push({ scope, code: 'npc-inside-box', message: `NPC "${npc.id}" está dentro de um prédio ou fora do mapa` })
    } else if (npc.node && !hasWalkableApproach(map, npc.at)) {
      errors.push({ scope, code: 'npc-unreachable', message: `NPC "${npc.id}" não possui ponto caminhável ao alcance de conversa` })
    }
  }
  for (const spot of city.spots ?? []) {
    if (insideAnyBox(map, spot.at)) {
      errors.push({ scope, code: 'spot-inside-box', message: `Ponto "${spot.id}" está dentro de um prédio ou fora do mapa` })
    } else if (!hasWalkableApproach(map, spot.at)) {
      errors.push({ scope, code: 'spot-unreachable', message: `Ponto "${spot.id}" não possui ponto caminhável ao alcance de interação` })
    }
  }
  const seenInteriors = new Set<string>()
  for (const interior of map.interiors ?? []) {
    const iScope = `${scope}:interior:${interior.id || 'sem-id'}`
    if (interior.id && seenInteriors.has(interior.id)) {
      errors.push({ scope: iScope, code: 'interior-duplicate', message: `interior duplicado em ${cityId}: "${interior.id}"` })
    }
    if (interior.id) seenInteriors.add(interior.id)
    const iRes = validateInteriorDef(interior, map, city)
    for (const issue of iRes.errors) {
      errors.push({ scope: iScope, code: issue.code, message: issue.message })
    }
  }

  // Mesmos IDs de nós em A1/A2/B1
  const nodeSets = LEVELS.map(l => new Set(Object.keys(city.dialog[l] ?? {})))
  const allNodeIds = new Set<string>()
  for (const s of nodeSets) for (const id of s) allNodeIds.add(id)
  for (const level of LEVELS) {
    const present = new Set(Object.keys(city.dialog[level] ?? {}))
    for (const id of allNodeIds) {
      if (!present.has(id)) {
        errors.push({
          scope,
          code: 'dialog-node-divergence',
          message: `nó "${id}" existe em outro nível mas falta em ${cityId}/${level}`,
        })
      }
    }
  }

  // NPCs e pontos de exploração apontam para nós existentes
  for (const npc of city.npcs) {
    for (const node of [npc.node, ...(npc.capitulos ?? []).map(c => c.node)]) {
      if (!node) continue
      for (const level of LEVELS) {
        if (!city.dialog[level]?.[node]) {
          errors.push({
            scope,
            code: 'npc-node-missing',
            message: `NPC "${npc.id}" aponta para nó inexistente "${node}" em ${cityId}/${level}`,
          })
        }
      }
    }
  }
  for (const spot of city.spots ?? []) {
    for (const entry of spot.entries) {
      for (const level of LEVELS) {
        if (!city.dialog[level]?.[entry.node]) {
          errors.push({
            scope,
            code: 'spot-node-missing',
            message: `Ponto "${spot.id}" aponta para nó inexistente "${entry.node}" em ${cityId}/${level}`,
          })
        }
      }
    }
  }

  // Nós obrigatórios de lostItem
  if (city.lostItem) {
    for (const requiredNode of ['lena_oi', 'lena_volta', 'lena_rennen', 'lena_ende']) {
      for (const level of LEVELS) {
        if (!city.dialog[level]?.[requiredNode]) {
          errors.push({
            scope,
            code: 'lost-item-node-missing',
            message: `cidade com lostItem precisa do nó "${requiredNode}" em ${cityId}/${level}`,
          })
        }
      }
    }
  }

  // Flags produzidas na cidade
  const producedFlags = collectProducedFlags(city, map, extraKnownFlags)
  // Contagens, ausência e itens do herói (core/contagem.ts) são flags virtuais: sempre conhecidas.
  const conhecida = (f: string) => producedFlags.has(f) || ehContagem(f)
  for (const npc of city.npcs) {
    for (const rawFlag of [...flagList(npc.if), ...(npc.capitulos ?? []).flatMap(c => flagList(c.if))]) {
      if (!conhecida(stripNot(rawFlag))) {
        errors.push({
          scope,
          code: 'orphan-flag',
          message: `NPC "${npc.id}" usa flag "${rawFlag}" sem produtor conhecido em ${cityId}`,
        })
      }
    }
  }
  for (const spot of city.spots ?? []) {
    for (const entry of spot.entries) {
      for (const rawFlag of flagList(entry.if)) {
        if (!conhecida(stripNot(rawFlag))) {
          errors.push({
            scope,
            code: 'orphan-flag',
            message: `Ponto "${spot.id}" usa flag "${rawFlag}" sem produtor conhecido em ${cityId}`,
          })
        }
      }
    }
    if (spot.doneFlag && !producedFlags.has(spot.doneFlag)) {
      errors.push({
        scope,
        code: 'orphan-flag',
        message: `Ponto "${spot.id}" usa doneFlag "${spot.doneFlag}" sem produtor conhecido em ${cityId}`,
      })
    }
  }

  // Validação de todos os nós, linhas e escolhas
  for (const level of LEVELS) {
    const dialog = city.dialog[level] ?? {}
    const safe = safeDialogNodes(dialog)
    for (const [nodeId, node] of Object.entries(dialog)) {
      const nScope = `${scope}/${level}/${nodeId}`

      // Saída alcançável (anti-travamento)
      if (!safe.has(nodeId)) {
        errors.push({
          scope: nScope,
          code: 'node-no-reachable-exit',
          message: 'nó sem encerramento alcançável (ciclo fechado ou falta escolha `ok && !info && !skill` incondicional ou par complementar `flag` + `!flag`)',
        })
      }

      // Flags em linhas e motivos musicais
      for (const line of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) {
        for (const rawFlag of flagList(line.if)) {
          if (!conhecida(stripNot(rawFlag))) {
            errors.push({
              scope: nScope,
              code: 'orphan-flag',
              message: `fala usa flag "${rawFlag}" sem produtor conhecido em ${cityId}`,
            })
          }
        }
      }
      for (const motif of node.motifs ?? []) {
        for (const rawFlag of flagList(motif.if)) {
          if (!conhecida(stripNot(rawFlag))) {
            errors.push({
              scope: nScope,
              code: 'orphan-flag',
              message: `motivo "${motif.id}" usa flag "${rawFlag}" sem produtor conhecido em ${cityId}`,
            })
          }
        }
      }

      // Escolhas
      for (const c of node.choices) {
        if (c.next && !dialog[c.next]) {
          errors.push({
            scope: nScope,
            code: 'choice-next-missing',
            message: `escolha "${c.de}" aponta para nó inexistente \`next: "${c.next}"\``,
          })
        }
        if (!c.ok) {
          const validReply = Array.isArray(c.reply) && c.reply.length > 0 && c.reply.every(l => l.de?.trim() && l.pt?.trim())
          if (!validReply) {
            errors.push({
              scope: nScope,
              code: 'wrong-choice-no-reply',
              message: `escolha \`ok: false\` ("${c.de}") exige \`reply\` não vazio de reformulação (falha recuperável)`,
            })
          }
        }
        if (c.skill && !skillIds.has(c.skill)) {
          errors.push({
            scope: nScope,
            code: 'unknown-rpg-skill',
            message: `escolha "${c.de}" referencia skill inexistente no RpgCatalog: "${c.skill}"`,
          })
        }
        if (c.reward?.item && !itemIds.has(c.reward.item)) {
          errors.push({
            scope: nScope,
            code: 'unknown-rpg-item',
            message: `escolha "${c.de}" recompensa item inexistente no RpgCatalog: "${c.reward.item}"`,
          })
        }
        if (c.reward?.collect && !itemIds.has(c.reward.collect)) {
          errors.push({
            scope: nScope,
            code: 'unknown-rpg-collect',
            message: `escolha "${c.de}" recompensa coleção inexistente no RpgCatalog: "${c.reward.collect}"`,
          })
        }
        for (const rawFlag of flagList(c.if)) {
          if (!conhecida(stripNot(rawFlag))) {
            errors.push({
              scope: nScope,
              code: 'orphan-flag',
              message: `escolha "${c.de}" usa flag "${rawFlag}" sem produtor conhecido em ${cityId}`,
            })
          }
        }
      }
    }
  }

  // Recompensas de eventos e itens de loja no RpgCatalog
  for (const [evKey, reward] of Object.entries(city.eventRewards ?? {})) {
    if (!reward) continue
    if (reward.item && !itemIds.has(reward.item)) {
      errors.push({ scope, code: 'unknown-rpg-item', message: `eventRewards.${evKey} referencia item inexistente: "${reward.item}"` })
    }
    if (reward.collect && !itemIds.has(reward.collect)) {
      errors.push({ scope, code: 'unknown-rpg-collect', message: `eventRewards.${evKey} referencia coleção inexistente: "${reward.collect}"` })
    }
  }
  for (const level of LEVELS) {
    const items = city.shop?.[level] ?? {}
    for (const itemName of Object.keys(items)) {
      const id = itemName.toLowerCase()
      if (!itemIds.has(id)) {
        errors.push({ scope, code: 'unknown-rpg-item', message: `shop.${level}.${itemName} (id "${id}") não existe no RpgCatalog` })
      }
    }
  }

  // Desafios declarados na cidade
  const seenChallengeIds = new Set<string>()
  for (const ch of city.challenges ?? []) {
    if (seenChallengeIds.has(ch.id)) {
      errors.push({ scope, code: 'duplicate-challenge-id', message: `desafio duplicado em ${cityId}: "${ch.id}"` })
    }
    seenChallengeIds.add(ch.id)
    validateChallengeAgainstCity(ch, city, availableAudio, errors, `${scope}:challenge`)
    for (const flag of ch.contexto?.fimFlags ?? []) {
      if (!conhecida(flag)) errors.push({ scope, code: 'orphan-flag', message: `desafio ${ch.id} termina com flag sem produtor: ${flag}` })
    }
  }

  // Telemetria informativa (sem erro no MVP atual)
  const npcsComDialogo = city.npcs.filter(n => Boolean(n.node || n.capitulos?.length)).length
  const npcsUteis = npcsComDialogo + (city.lostItem ? 1 : 0)
  const figurantes = city.npcs.length - npcsComDialogo
  const namedLocations = new Set<string>()
  for (const b of map.boxes) if (b.name?.trim()) namedLocations.add(b.name.trim())
  for (const st of map.stations ?? []) if (st.label?.trim()) namedLocations.add(st.label.trim())

  const audioLines = collectCityAudioLines(city)
  let clipesComMp3 = 0
  let caracteresFaltando = 0
  for (const [id, line] of audioLines.entries()) {
    if (availableAudio.has(id)) clipesComMp3++
    else caracteresFaltando += line.de.length
  }
  const clipesTotais = audioLines.size
  const clipesFaltando = clipesTotais - clipesComMp3
  const coberturaAudioPct = clipesTotais > 0 ? Math.round((clipesComMp3 / clipesTotais) * 1000) / 10 : 0

  return {
    cityId,
    name: city.name,
    lang: city.lang,
    npcsUteis,
    figurantes,
    locaisNomeados: namedLocations.size,
    placasMapa: map.labels.length,
    metaDensidade: { ...DENSITY_REFERENCE },
    clipesTotais,
    clipesComMp3,
    clipesFaltando,
    caracteresFaltando,
    coberturaAudioPct,
  }
}

/** Valida todo o mundo (cidades, mapas, diálogos, desafios, quests, RPG e honestidade de áudio). */
export function validateWorldContent(
  world: WorldDef,
  quests: QuestDef[],
  rpg: RpgCatalog,
  options: ValidateContentOptions = {},
): ContentValidationResult {
  const errors: ValidationIssue[] = []
  const availableAudio = normalizeAudioIds(options.availableAudioFiles)
  const cities: CityTelemetry[] = []

  const cityEntries = Object.entries(world.cities)
  if (cityEntries.length === 0) {
    errors.push({ scope: 'world', code: 'world-empty', message: 'mundo não possui nenhuma cidade registrada' })
  }

  for (const rail of world.rails) {
    if (!world.cities[rail.a] || !world.cities[rail.b]) {
      errors.push({ scope: 'world:rails', code: 'rail-city-missing', message: `linha de trem aponta para cidade inexistente: ${rail.a} ↔ ${rail.b}` })
    }
  }

  // Pistas (`pista:*`) viajam entre cidades com o herói (newGame as copia): valem como produzidas em todas.
  const pistas = new Set<string>()
  for (const [, entry] of cityEntries) for (const level of LEVELS) for (const node of Object.values(entry.content.dialog[level] ?? {})) {
    for (const c of node.choices) for (const f of c.set ?? []) if (f.startsWith('pista:')) pistas.add(f)
  }
  // Elos e medalhas (core/elos.ts) são flags virtuais: valem como conhecidas para o idioma de cada cidade.
  const elos = cityEntries.flatMap(([, e]) => [...ELOS, 'pronto'].map(t => `elo:${e.content.lang}:${t}`))
  const medalhas = (rpg.medalhas ?? []).map(m => `medalha:${m.id}`)
  const conhecidas = [...(options.extraKnownFlags ?? []), ...pistas, ...elos, ...medalhas]

  let totalChallenges = 0
  for (const [cityId, entry] of cityEntries) {
    totalChallenges += entry.content.challenges?.length ?? 0
    cities.push(validateCity(cityId, entry.content, entry.map, rpg, availableAudio, errors, conhecidas))
    if (options.orders) {
      for (const interior of entry.map.interiors ?? []) {
        for (const target of [...interior.fixtures, ...interior.npcs]) {
          if (target.interaction?.kind !== 'order') continue
          const orderId = target.interaction.orderId
          const order = options.orders.find(o => o.id === orderId)
          if (!order || ![order.cluePoint, order.counterPoint, order.returnPoint].some(p => p.cityId === cityId)) {
            errors.push({
              scope: `city:${cityId}:interior:${interior.id}`,
              code: 'interior-order-link',
              message: `alvo "${target.id}" aponta para encomenda inexistente nesta cidade: "${orderId}"`,
            })
          }
        }
      }
    }
  }

  // Validação das Quests
  const seenQuests = new Set<string>()
  for (const q of quests) {
    const qScope = `quest:${q.id || 'sem-id'}`
    if (seenQuests.has(q.id)) {
      errors.push({ scope: qScope, code: 'quest-duplicate', message: `quest duplicada: "${q.id}"` })
    }
    seenQuests.add(q.id)

    if (q.bloqueadaPorNivel !== false) {
      errors.push({
        scope: qScope,
        code: 'cefr-lock-forbidden',
        message: 'nenhuma quest pode ser bloqueada por nível CEFR (`bloqueadaPorNivel` deve ser `false`)',
      })
    }

    const cityEntry = world.cities[q.city]
    if (!cityEntry) {
      errors.push({ scope: qScope, code: 'quest-city-missing', message: `cidade "${q.city}" da quest não existe no mundo` })
      continue
    }
    if (q.lang !== cityEntry.content.lang) {
      errors.push({
        scope: qScope,
        code: 'quest-lang-mismatch',
        message: `idioma da quest (${q.lang}) difere do idioma da cidade ${q.city} (${cityEntry.content.lang})`,
      })
    }
    if (!q.desafios?.length) {
      errors.push({ scope: qScope, code: 'quest-no-challenges', message: 'quest sem nenhum desafio declarado' })
    }
    const ids = new Set<string>()
    for (const ch of q.desafios ?? []) {
      if (ids.has(ch.id)) errors.push({ scope: qScope, code: 'duplicate-challenge-id', message: `desafio duplicado na quest: ${ch.id}` })
      ids.add(ch.id)
      const registered = cityEntry.content.challenges?.find(c => c.id === ch.id)
      if (!registered || registered.skill !== ch.skill || registered.modalidade !== ch.modalidade ||
          registered.lang !== ch.lang || registered.contexto.no !== ch.contexto.no ||
          registered.contexto.quest !== q.id) {
        errors.push({ scope: qScope, code: 'quest-challenge-mismatch', message: `desafio ${ch.id} não corresponde ao catálogo executado na cidade` })
      }
      validateChallengeAgainstCity(ch, cityEntry.content, availableAudio, errors, qScope)
    }
  }

  const clipesTotais = cities.reduce((acc, c) => acc + c.clipesTotais, 0)
  const clipesComMp3 = cities.reduce((acc, c) => acc + c.clipesComMp3, 0)
  const clipesFaltando = cities.reduce((acc, c) => acc + c.clipesFaltando, 0)
  const caracteresFaltando = cities.reduce((acc, c) => acc + c.caracteresFaltando, 0)

  return {
    ok: errors.length === 0,
    errors,
    cities,
    totals: {
      cities: cities.length,
      quests: quests.length,
      challenges: totalChallenges,
      clipesTotais,
      clipesComMp3,
      clipesFaltando,
      caracteresFaltando,
    },
  }
}
