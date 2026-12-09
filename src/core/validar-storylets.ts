// Extensão do contrato #14 para as situações declarativas entregues na #21.
// Pura: o teste/CLI fornece o mundo, o catálogo, a base de conhecimento e os nomes de MP3 reais.
import { ehContagem } from './contagem.ts'
import { ELOS } from './elos.ts'
import { RELOGIO_FLAGS } from './relogio.ts'
import { revEscritas, revSemPalavra } from './rev.ts'
import { LEVELS, type Choice, type Dialog, type Effect, type FlagCond, type Level } from './types.ts'
import { ancora, isBlocked, trilhaDoMapa } from './map.ts'
import { atividadesDe, flagsDeAtividades, flagsDoEfeito, nosDeAtividades, npcReal } from './atividades/index.ts'
import { validarComercio } from './comercio.ts'
import { clipId } from './clip.ts'
import { validateChallenge, type QuestDef } from './pedagogia.ts'
import type { Reward, RpgCatalog } from './rpg.ts'
import {
  CANONICAL_KNOWLEDGE, GUIDE_HIGHLIGHT_OBJECT_KINDS, GUIDE_HIGHLIGHT_PANELS, INTERFACE_CITY, npcProfileFor,
  type GuideHighlight, type KnowledgeBase, type KnowledgeIntent,
} from './conhecimento.ts'
import { chavePerfil } from './conhecimento-partes.ts'

import { DEFAULT_PROFESSION_CATALOG, type ProfessionCatalog } from './profissoes.ts'
import { destinations, type WorldDef } from './world.ts'

export interface WorldIssue { scope: string; code: string; message: string }

// Flags de efeitos e do fluxo físico vêm das atividades e do comércio declarados pela cidade.
const effectFlags = (content: WorldDef['cities'][string]['content'], effect: Effect) => flagsDoEfeito(content, effect)
const positive = (f: string) => f.replace(/^!/, '')
const clueFlag = (f: string) => f.startsWith('pista:') ? f : `pista:${f}`
const flagList = (f?: FlagCond): readonly string[] => !f ? [] : typeof f === 'string' ? [f] : f
const possible = (known: Set<string>, f?: FlagCond) => flagList(f).every(x => x.startsWith('!') || known.has(x) || ehContagem(x))

/** Ponto fixo por nível: produtores alcançáveis, incl. storylets, profissão, FAQ e pistas entre cidades. */
export function worldProducedFlags(
  world: WorldDef, level: Level,
  base: KnowledgeBase = CANONICAL_KNOWLEDGE,
  professions: ProfessionCatalog = DEFAULT_PROFESSION_CATALOG,
  extra: Iterable<string> = [],
): Record<string, Set<string>> {
  const external = [...extra, ...RELOGIO_FLAGS]
  const result: Record<string, Set<string>> = Object.fromEntries(Object.entries(world.cities).map(([id, { content, map }]) => {
    const revOrfas = new Set(revSemPalavra(content))
    const revValidas = revEscritas(content).filter(f => !revOrfas.has(f))
    return [id, new Set([
      ...external,
      ...revValidas,
      ...flagsDeAtividades(content),
      ...(content.gatilhosTrilha ?? []).filter(gt => gt.trilhas.some(t => trilhaDoMapa(map, t).length > 1)).map(gt => gt.flag),
    ])]
  }))
  let before = -1
  const size = () => Object.values(result).reduce((n, s) => n + s.size, 0)
  while (size() !== before) {
    before = size()
    for (const [cityId, { content }] of Object.entries(world.cities)) {
      const known = result[cityId]
      const add = (flags?: readonly string[]) => { for (const f of flags ?? []) known.add(f) }
      // Mesmo contrato de viagem do newGame: somente pistas, não flags de progresso local.
      for (const [other, flags] of Object.entries(result)) {
        if (other !== cityId) add([...flags].filter(f => f.startsWith('pista:')))
      }
      for (const [source, aliases] of Object.entries(content.clueAliases ?? {})) if (known.has(source)) add(aliases)
      for (const i of base.intents) {
        if (i.city === cityId && possible(known, i.ifFlag) && i.unlocksClue?.id.startsWith('pista:') && possible(known, i.unlocksClue.ifFlag)) add([i.unlocksClue.id])
      }
      for (const action of professions.actions) {
        if (action.city !== cityId || !action.npcIds.some(id => id === '*' || content.npcs.some(n => n.id === id))) continue
        if (action.ifFlags?.some(f => !possible(known, f))) continue
        if (action.investigation && !action.investigation.clueFlags.some(f => known.has(f))) continue
        add(action.setFlags)
        if (action.investigation) add([clueFlag(action.investigation.verifiedClue), action.investigation.unlockFlag])
      }

      const entries: Array<{ node: string; done?: string }> = []
      for (const npc of content.npcs) {
        const stories = (content.storylets ?? []).filter(s => s.npcId === npc.id || npc.storyletIds?.includes(s.id))
        for (const st of stories) {
          if (st.conditions?.ifFlags?.every(f => possible(known, f)) ?? true) {
            entries.push({ node: st.entryNode, done: npc.done })
          }
        }
        if (possible(known, npc.if)) {
          if (npc.node) entries.push({ node: npc.node, done: npc.done })
          for (const cap of npc.capitulos ?? []) {
            if ((cap.antes || !npc.done || known.has(npc.done)) && possible(known, cap.if)) {
              entries.push({ node: cap.node, done: cap.done })
            }
          }
        }
      }
      for (const sp of content.spots ?? []) {
        for (const e of sp.entries) {
          if (possible(known, e.if)) entries.push({ node: e.node })
        }
      }
      for (const node of nosDeAtividades(content)) entries.push({ node })
      for (const entry of entries) {
        const reachable = new Set([entry.node])
        for (const id of reachable) for (const c of content.dialog[level]?.[id]?.choices ?? []) {
          if (!possible(known, c.if)) continue
          add(c.set)
          if (c.ok && c.reward && c.rewardOnce) add([c.rewardOnce])
          if (!c.ok) continue
          add(c.consequences?.setFlags)
          add(c.consequences?.clues?.map(clueFlag))
          if (c.info) continue
          if (c.next) reachable.add(c.next)
          else if (c.effect) {
            add(effectFlags(content, c.effect))
            if (entry.done) add([entry.done])
          }
        }
      }
    }
  }
  return result
}

function hasReachableExit(choices: Choice[], safe: Set<string>): boolean {
  const exits = choices.filter(c => c.ok && !c.info && !c.skill && (!c.next || safe.has(c.next)))
  if (exits.length === 0) return false
  const clauses = exits.map(c => flagList(c.if).map(f => ({ name: positive(f), neg: f.startsWith('!') })))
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

/** Prova de saída conservadora de #14: sem skill, sem ciclo fechado, para qualquer polaridade de flag. */
export function safeDialogNodes(dialog: Dialog): Set<string> {
  const safe = new Set<string>()
  let before = -1
  while (safe.size !== before) {
    before = safe.size
    for (const [id, node] of Object.entries(dialog)) {
      if (!safe.has(id) && hasReachableExit(node.choices, safe)) safe.add(id)
    }
  }
  return safe
}

const normalizedPlace = (s: string) => s.replace(/^[↓↑←→~\s]+|[↓↑←→~\s]+$/g, '').trim().toLowerCase()
export function placeExists(world: WorldDef, cityId: string, place: string): boolean {
  const city = world.cities[cityId]
  if (!city) return false
  const names = [...city.content.name.split('·'), ...city.map.labels.flatMap(l => [l.text, ...l.text.split('·')]),
    ...city.map.boxes.flatMap(b => b.name ? [b.name] : []), ...(city.map.stations ?? []).map(s => s.label)]
  return names.some(name => normalizedPlace(name) === normalizedPlace(place))
}

export function worldNpcExists(world: WorldDef, cityId: string, npc: string) {
  const city = world.cities[cityId]?.content
  return Boolean(
    city && (
      npcReal(city, npc)
    ),
  )
}

const answerKey = (s: string) => s.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
const nonempty = (s?: string) => typeof s === 'string' && s.trim().length > 0

/** Auditoria de toda a composição (e referências novas que o schema de #14 ainda não conhecia). */
export function validateStoryletWorld(
  world: WorldDef, quests: QuestDef[], rpg: RpgCatalog, audioFiles: Iterable<string>,
  base: KnowledgeBase = CANONICAL_KNOWLEDGE, professions: ProfessionCatalog = DEFAULT_PROFESSION_CATALOG,
  extraKnownFlags: Iterable<string> = [],
  /** Catálogos de encomendas/descobertas para validar destaques `objeto` desses tipos (sem eles, só exige o id). */
  objects: { orders?: readonly { id: string }[]; discoveries?: readonly { id: string }[] } = {},
): WorldIssue[] {
  const issues: WorldIssue[] = []
  const check = (ok: unknown, scope: string, code: string, message: string) => { if (!ok) issues.push({ scope, code, message }) }
  const ids = (xs: { id: string }[]) => new Set(xs.map(x => x.id))
  const items = ids(rpg.items), skills = ids(rpg.skills), jobs = ids(rpg.jobs)
  const audio = new Set(audioFiles)
  const elos = Object.values(world.cities).flatMap(e => [...ELOS, 'pronto'].map(t => `elo:${e.content.lang}:${t}`))
  const medalhas = (rpg.medalhas ?? []).map(m => `medalha:${m.id}`)
  const external = [...extraKnownFlags, ...elos, ...medalhas]
  const knownByLevel = Object.fromEntries(LEVELS.map(l => [l, worldProducedFlags(world, l, base, professions, external)])) as Record<Level, Record<string, Set<string>>>
  const checkFlags = (flags: readonly string[], city: string, level: Level, scope: string) => {
    for (const f of flags) {
      const pos = positive(f)
      check(knownByLevel[level][city]?.has(pos) || ehContagem(pos), scope, 'orphan-flag', `flag sem produtor alcançável: ${f}`)
    }
  }
  const ref = (city: string, npc: string | undefined, place: string | undefined, scope: string) => {
    check(world.cities[city], scope, 'unknown-city', city)
    if (npc) check(worldNpcExists(world, city, npc), scope, 'unknown-npc', `${city}/${npc}`)
    if (place) check(placeExists(world, city, place), scope, 'unknown-place', `${city}/${place}`)
  }
  const reward = (r: Reward | undefined, scope: string) => {
    if (r?.item) check(items.has(r.item), scope, 'unknown-rpg-item', r.item)
    if (r?.collect) check(items.has(r.collect), scope, 'unknown-rpg-collect', r.collect)
    if (r?.provenance) {
      ref(r.provenance.city, undefined, undefined, scope)
      if (r.provenance.npc) {
        const speakers = Object.values(world.cities[r.provenance.city]?.content.speakers ?? {})
        check(
          worldNpcExists(world, r.provenance.city, r.provenance.npc) || speakers.includes(r.provenance.npc),
          scope,
          'unknown-npc',
          `${r.provenance.city}/${r.provenance.npc}`,
        )
      }
    }
  }

  for (const [id, { content: c, map }] of Object.entries(world.cities)) {
    check(c.id === id, id, 'city-id-mismatch', c.id)
    check(nonempty(c.name) && nonempty(c.lang) && nonempty(c.intro), id, 'city-package-incomplete', 'campos obrigatórios de pacote ausentes (name/lang/intro)')
    check(ids(c.npcs).size === c.npcs.length, id, 'duplicate-npc', 'NPC duplicado')
    const stories = c.storylets ?? [], challenges = c.challenges ?? []
    const storyletNodes = new Set(stories.flatMap(s => [s.entryNode, ...(s.nodes ?? [])]))
    check(ids(stories).size === stories.length, id, 'duplicate-storylet', 'storylet duplicado')
    check(ids(challenges).size === challenges.length, id, 'duplicate-challenge-id', 'desafio duplicado')
    check(map.stations?.length, id, 'city-no-stations', 'estação ausente')
    const start = map.anchors?.start
    const hasStart = Boolean(start && typeof start.x === 'number' && typeof start.z === 'number')
    check(hasStart, id, 'anchor-start-missing', 'anchors.start ausente no mapa')
    const pontosDeAtividade = atividadesDe(c).flatMap(({ def }) => [def.anchorInicio, def.anchorEspera, ...(def.ancoraParceira ? [def.ancoraParceira] : [])].map(k => ancora(map, k)).filter((p): p is NonNullable<typeof p> => Boolean(p)))
    for (const p of [...(hasStart ? [start!] : []), ...pontosDeAtividade, ...(map.stations ?? []).map(st => st.at)]) {
      check(!isBlocked(map, p), id, 'anchor-blocked', JSON.stringify(p))
    }
    check(nonempty(c.helpers?.repeat) && nonempty(c.helpers?.slow), id, 'city-no-helpers', 'helpers ausentes')
    for (const msg of validarComercio(c)) issues.push({ scope: id, code: 'comercio-invalido', message: msg })
    const ativs = atividadesDe(c)
    for (const { def, rt } of ativs) {
      for (const msg of rt.validate(def, c, map)) issues.push({ scope: id, code: 'atividade-invalida', message: msg })
    }
    for (const a of c.atividades ?? []) {
      check(ativs.some(x => x.def === a), id, 'atividade-invalida', `atividade ${a.id} com tipo desconhecido ${a.tipo}`)
    }
    for (const w of c.lexicon) {
      try { new RegExp(w.re, 'iu'); check(nonempty(w.de) && nonempty(w.pt) && nonempty(w.re), id, 'lexicon-incomplete', w.de) }
      catch { check(false, id, 'lexicon-invalid-regex', w.de) }
    }
    for (const n of c.npcs) {
      check(!isBlocked(map, n.at), id, 'npc-blocked', n.id)
      check(c.speakers[n.who], id, 'speaker-missing', n.who)
      for (const sid of n.storyletIds ?? []) check(stories.some(s => s.id === sid && s.npcId === n.id), id, 'storylet-link-missing', sid)
    }
    for (const st of stories) {
      ref(id, st.npcId, undefined, st.id)
      if (st.conditions?.affinityNpcId) ref(id, st.conditions.affinityNpcId, undefined, st.id)
      if (st.conditions?.requiredSkill) check(skills.has(st.conditions.requiredSkill), st.id, 'unknown-rpg-skill', st.conditions.requiredSkill)
      if (st.conditions?.requiredJob) check(jobs.has(st.conditions.requiredJob), st.id, 'unknown-rpg-job', st.conditions.requiredJob)
      if (st.conditions?.requiredItem) check(items.has(st.conditions.requiredItem), st.id, 'unknown-rpg-item', st.conditions.requiredItem)
      if (st.challengeId) check(challenges.some(ch => ch.id === st.challengeId && ch.contexto.npc === st.npcId), st.id, 'storylet-challenge-missing', st.challengeId)
    }
    for (const l of c.travelLeads ?? []) {
      ref(id, l.npcId, undefined, l.id)
      ref(l.toCity, l.targetNpcId, l.targetPlace, l.id)
      check(destinations(world, id).some(d => d.to === l.toCity), l.id, 'lead-route-missing', l.toCity)
    }
    for (const [key, note] of Object.entries(c.clueNotes ?? {})) {
      ref(note.targetCity ?? id, note.npcId, note.place, key)
    }
    for (const ev of Object.values(c.eventRewards ?? {})) reward(ev, id)
    for (const level of LEVELS) {
      const scope = `${id}/${level}`, d = c.dialog?.[level] ?? {}
      const keys = Object.keys(d).sort(), safe = safeDialogNodes(d)
      const tu = c.tuning?.[level]
      check(Boolean(tu && typeof tu.marker === 'boolean' && ['sempre', 'toque', 'ajuda'].includes(tu.gloss)), scope, 'city-tuning-incomplete', 'tuning incompleto (gloss/marker)')
      check(keys.join('|') === Object.keys(c.dialog?.A1 ?? {}).sort().join('|'), scope, 'dialog-node-divergence', 'nós diferem de A1')
      check(nonempty(c.barks?.[level]?.wie_bitte?.de) && nonempty(c.barks?.[level]?.wie_bitte?.pt), scope, 'city-no-wie-bitte', 'reformulação ausente')
      for (const [key, node] of Object.entries(d)) {
        const where = `${scope}/${key}`
        check(safe.has(key), where, 'node-no-reachable-exit', 'nenhuma saída segura sem skill')
        for (const l of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) {
          check(c.speakers[l.who] && nonempty(l.de) && nonempty(l.pt), where, 'line-incomplete', l.who)
          if (l.if) checkFlags(flagList(l.if), id, level, where)
        }
        for (const m of node.motifs ?? []) {
          if (m.if) checkFlags(flagList(m.if), id, level, where)
        }
        for (const ch of node.choices) {
          if (ch.next) check(d[ch.next], where, 'choice-next-missing', ch.next)
          if (!ch.ok) check(ch.reply?.length && ch.reply.every(l => nonempty(l.de) && nonempty(l.pt)), where, 'wrong-choice-no-reply', ch.de)
          if (ch.if) checkFlags(flagList(ch.if), id, level, where)
          if (ch.skill) check(skills.has(ch.skill), where, 'unknown-rpg-skill', ch.skill)
          if (ch.consequences?.npcId) ref(id, ch.consequences.npcId, undefined, where)
          const completed = ch.consequences?.completeStorylet
          for (const sid of typeof completed === 'string' ? [completed] : completed ?? []) check(stories.some(s => s.id === sid), where, 'storylet-missing', sid)
          checkFlags([...(ch.consequences?.unsetFlags ?? []), ...(ch.consequences?.resolveClues ?? []).filter(f => f.startsWith('pista:'))], id, level, where)
          reward(ch.reward, where); reward(ch.consequences?.reward, where)
          if (storyletNodes.has(key)) {
            for (const p of ch.producoes ?? []) {
              const k = answerKey(p)
              check(k && !node.choices.some(x => answerKey(x.de) === k) && !node.lines.some(l => answerKey(l.de).includes(k)), where, 'production-copy', p)
            }
          }
        }
      }
      for (const n of c.npcs) {
        if (n.node) check(d[n.node], scope, 'npc-node-missing', n.node)
        checkFlags([...flagList(n.if), ...(n.done ? [n.done] : [])], id, level, scope)
        for (const cap of n.capitulos ?? []) {
          check(d[cap.node], scope, 'npc-node-missing', cap.node)
          checkFlags([...flagList(cap.if), cap.done], id, level, `${scope}:capitulo:${cap.node}`)
        }
      }
      for (const sp of c.spots ?? []) {
        for (const entry of sp.entries) {
          check(d[entry.node], scope, 'spot-node-missing', entry.node)
          checkFlags(flagList(entry.if), id, level, scope)
        }
        if (sp.doneFlag) checkFlags([sp.doneFlag], id, level, scope)
      }
      for (const st of stories) {
        for (const node of [st.entryNode, ...(st.nodes ?? [])]) check(d[node], scope, 'storylet-node-missing', node)
        checkFlags([...(st.conditions?.ifFlags ?? []), ...(st.conditions?.notFlags ?? [])], id, level, st.id)
      }
      for (const l of c.travelLeads ?? []) checkFlags([...(l.ifFlags ?? []), ...(l.notFlags ?? [])], id, level, l.id)
      checkFlags(Object.keys(c.clueNotes ?? {}), id, level, scope)
      for (const [source, aliases] of Object.entries(c.clueAliases ?? {})) checkFlags([source, ...aliases], id, level, scope)
      for (const ch of challenges) {
        const chScope = `${scope}/${ch.id}`
        check(validateChallenge(ch).ok && ch.lang === c.lang, chScope, 'challenge-schema', JSON.stringify(validateChallenge(ch).erros))
        ref(id, ch.contexto.npc, undefined, chScope)
        checkFlags(ch.contexto.fimFlags ?? [], id, level, chScope)
        const nodes = [...new Set([ch.contexto.no, ...(ch.contexto.nos ?? [])])]
        for (const nid of nodes) check(d[nid], chScope, 'challenge-node-missing', nid)
        if (ch.evidencia.exigeProducao) {
          check(nodes.some(n => d[n]?.choices.some(x => x.ok && !x.info && !x.skill && x.producoes?.length)), chScope, 'production-without-variants', ch.id)
        }
        if (ch.modalidade === 'escuta-identificar' || ch.skill === 'escuta' || ch.skillsSecundarias?.includes('escuta') || (ch.oportunidades?.escuta ?? 0) > 0) {
          const lines = nodes.flatMap(n => d[n] ? [...d[n].lines, ...d[n].choices.flatMap(x => x.reply?.filter(l => l.pista) ?? [])] : [])
          check(lines.length && lines.every(l => audio.has(`${clipId(l)}.mp3`)), chScope, 'listening-without-audio', ch.id)
        }
      }
    }
    for (const ch of challenges) {
      for (const key of ['suporte', 'complexidade'] as const) check(new Set(LEVELS.map(l => ch.porNivel[l][key].trim())).size === LEVELS.length, ch.id, 'challenge-level-dup', key)
      check(quests.some(q => q.city === id && q.id === ch.contexto.quest && q.desafios.some(x => x.id === ch.id)), ch.id, 'challenge-without-quest', ch.id)
    }
  }

  check(ids(quests).size === quests.length, 'quests', 'quest-duplicate', 'IDs duplicados')
  for (const q of quests) {
    check(q.bloqueadaPorNivel === false, q.id, 'cefr-lock-forbidden', 'bloqueadaPorNivel deve ser false')
    const city = world.cities[q.city]?.content
    check(city?.lang === q.lang && q.desafios.length, q.id, 'quest-schema', q.city)
    for (const ch of q.desafios) {
      check(city?.challenges?.some(x => x.id === ch.id && x.skill === ch.skill && x.modalidade === ch.modalidade && x.lang === ch.lang && x.contexto.no === ch.contexto.no && x.contexto.quest === q.id), q.id, 'quest-challenge-mismatch', ch.id)
    }
  }
  for (const rail of world.rails) {
    ref(rail.a, undefined, undefined, 'rail'); ref(rail.b, undefined, undefined, 'rail')
    check(rail.price === 0 && rail.minutes === 0, `${rail.a}-${rail.b}`, 'rail-not-free-instant', 'viagem deve ser gratuita (price 0) e instantânea (minutes 0)')
    for (const m of rail.motives ?? []) {
      check(m.bloqueadaPorNivel === false, m.id, 'cefr-lock-forbidden', 'bloqueadaPorNivel deve ser false')
      for (const level of LEVELS) checkFlags([...m.clueFlags, ...(m.notFlags ?? [])], m.from, level, m.id)
    }
  }

  for (const [id, meta] of Object.entries(base.cities)) {
    check(world.cities[id]?.content.lang === meta.lang && meta.id === id, id, 'knowledge-city', 'meta de cidade')
    // #617: toda cidade tem recusa em personagem para perguntas sobre a interface (fronteira do Guia).
    for (const level of LEVELS) check(nonempty(meta.interfaceRefusal?.[level]?.target) && nonempty(meta.interfaceRefusal?.[level]?.pt), id, 'knowledge-interface-refusal', level)
  }
  for (const [chave, npc] of Object.entries(base.npcs)) {
    ref(npc.city, npc.id, npc.place, chave)
    check(chave === npc.id || chave === chavePerfil(npc.city, npc.id), chave, 'knowledge-npc-id', npc.id)
    // #617: todo morador tem ofício e limites próprios (nunca inventa fora do recorte).
    const limits = Array.isArray(npc.limits) ? npc.limits : npc.limits ? [npc.limits] : []
    check(nonempty(npc.profession) && limits.length > 0 && limits.every(nonempty), chave, 'knowledge-npc-profile', 'profession/limits')
    for (const k of npc.knownIntents) check(base.intents.some(i => i.intentId === k && i.city === npc.city && i.owners.includes(npc.id)), chave, 'knowledge-intent', k)
  }
  check(new Set(base.intents.map(i => i.intentId)).size === base.intents.length, 'knowledge', 'duplicate-intent', 'intenção duplicada')
  // Destaque do Guia (#615): tudo o que ele aponta existe no mundo real.
  const highlightRefs = (h: GuideHighlight, city: string, scope: string) => {
    check(nonempty(h.label), scope, 'knowledge-highlight', 'destaque sem rótulo')
    const content = world.cities[city]?.content, map = world.cities[city]?.map
    if (h.kind === 'mapa') {
      check(h.place || h.npcId, scope, 'knowledge-highlight', 'destaque de mapa sem lugar nem morador')
      ref(h.city ?? city, h.npcId, h.place, scope)
    } else if (h.kind === 'quest') {
      if (h.npcId) ref(city, h.npcId, undefined, scope)
      if (h.challengeId) check(content?.challenges?.some(c => c.id === h.challengeId), scope, 'unknown-challenge', `${city}/${h.challengeId}`)
      check(h.npcId || h.challengeId, scope, 'knowledge-highlight', 'destaque de quest sem desafio nem morador')
    } else if (h.kind === 'objeto') {
      check(GUIDE_HIGHLIGHT_OBJECT_KINDS.includes(h.objectKind), scope, 'knowledge-highlight', `objeto inválido: ${String(h.objectKind)}`)
      const exists =
        h.objectKind === 'spot' ? content?.spots?.some(sp => sp.id === h.objectId)
          : h.objectKind === 'interior' ? map?.interiors?.some(x => x.id === h.objectId)
            : h.objectKind === 'station' ? map?.stations?.some(st => st.id === h.objectId)
              : h.objectKind === 'atividade' ? Boolean(content?.atividades?.length && (h.objectId === 'atividade' || content.atividades.some(a => a.id === h.objectId)))
                : h.objectKind === 'order' ? (objects.orders ? objects.orders.some(o => o.id === h.objectId) : nonempty(h.objectId))
                  : h.objectKind === 'discovery' ? (objects.discoveries ? objects.discoveries.some(d => d.id === h.objectId) : nonempty(h.objectId)) : false
      check(exists, scope, 'unknown-object', `${city}/${h.objectKind}:${h.objectId}`)
      if (h.place) ref(city, undefined, h.place, scope)
    } else if (h.kind === 'ui') {
      check(nonempty(h.selector), scope, 'knowledge-highlight', 'destaque de interface sem seletor')
      if (h.panel) check(GUIDE_HIGHLIGHT_PANELS.includes(h.panel), scope, 'knowledge-highlight', `painel inválido: ${h.panel}`)
    } else {
      check(false, scope, 'knowledge-highlight', `tipo de destaque inválido: ${String((h as { kind?: unknown }).kind)}`)
    }
  }
  const interfaceIntent = (i: KnowledgeIntent) => {
    const scope = i.intentId
    check(i.city === INTERFACE_CITY, scope, 'knowledge-interface-city', `intenção de interface deve ter city '${INTERFACE_CITY}': ${i.city}`)
    check(i.owners.length === 0, scope, 'knowledge-interface-owner', `morador não responde interface: ${i.owners.join(', ')}`)
    check(i.topic === 'interface', scope, 'knowledge-interface-topic', i.topic)
    check(!i.unlocksClue, scope, 'knowledge-interface-clue', 'interface não desbloqueia pista do mundo')
    check(!i.referral, scope, 'knowledge-interface-referral', 'interface não encaminha a morador')
    check(Boolean(i.highlight), scope, 'knowledge-interface-highlight', 'interface precisa de highlight')
    const h = i.highlight
    if (h) {
      // A HUD é o alvo normal; a estação genérica ('station') vale em qualquer cidade porque toda cidade tem estação.
      const estacaoGlobal = h.kind === 'objeto' && h.objectKind === 'station'
      check(h.kind === 'ui' || estacaoGlobal || (h.kind === 'mapa' && !h.npcId && !h.place) || (h.kind === 'quest' && !h.npcId && !h.challengeId),
        scope, 'knowledge-interface-highlight', `interface só destaca a HUD ou a estação (sem apontar objeto do mundo): ${h.kind}`)
      if (h.kind === 'ui') highlightRefs(h, i.city, scope)
      if (estacaoGlobal) {
        check(nonempty(h.label), scope, 'knowledge-highlight', 'destaque sem rótulo')
        for (const [cid, c] of Object.entries(world.cities)) {
          const ok = h.objectId === 'station' ? (c.map.stations?.length ?? 0) > 0 : c.map.stations?.some(st => st.id === h.objectId)
          check(Boolean(ok), scope, 'unknown-object', `${cid}/station:${h.objectId}`)
        }
      }
    }
    for (const level of LEVELS) check(nonempty(i.fact.text[level]?.target) && nonempty(i.fact.text[level]?.pt), scope, 'knowledge-text', level)
  }
  for (const i of base.intents) {
    const scope = i.intentId
    if (i.scope === 'interface') { interfaceIntent(i); continue }
    check(i.scope === undefined || i.scope === 'world', scope, 'knowledge-scope', String(i.scope))
    check(i.city !== INTERFACE_CITY && i.topic !== 'interface', scope, 'knowledge-interface-scope', `intenção de mundo não pode ser global/interface: ${i.city}/${i.topic}`)
    check(i.referral, scope, 'knowledge-referral', 'intenção de mundo sem encaminhamento')
    if (i.highlight) highlightRefs(i.highlight, i.city, scope)
    for (const npc of i.owners) {
      ref(i.city, npc, undefined, scope)
      check(npcProfileFor(base, i.city, npc)?.knownIntents.includes(scope), scope, 'knowledge-owner', npc)
    }
    if (i.referral) ref(i.referral.city ?? i.city, i.referral.npcId, i.referral.place, scope)
    if (i.referral?.npcId) check(i.owners.includes(i.referral.npcId), scope, 'knowledge-referral-owner', i.referral.npcId)
    if (i.unlocksClue) ref(i.unlocksClue.targetCity ?? i.city, i.unlocksClue.npcId, i.unlocksClue.place, scope)
    const data = i.fact.data
    if (data) {
      ref(i.city, typeof data.npcId === 'string' ? data.npcId : undefined, typeof data.place === 'string' ? data.place : undefined, scope)
      if (typeof data.targetCity === 'string' || typeof data.contactNpc === 'string') ref(String(data.targetCity ?? i.city), typeof data.contactNpc === 'string' ? data.contactNpc : undefined, undefined, scope)
    }
    for (const level of LEVELS) {
      if (i.ifFlag) checkFlags([i.ifFlag], i.city, level, scope)
      if (i.unlocksClue?.ifFlag) checkFlags([i.unlocksClue.ifFlag], i.city, level, scope)
      check(nonempty(i.fact.text[level]?.target) && nonempty(i.fact.text[level]?.pt), scope, 'knowledge-text', level)
    }
  }

  for (const a of professions.actions) {
    for (const npc of a.npcIds) if (npc !== '*') ref(a.city, npc, undefined, a.id)
    for (const job of a.jobs) check(jobs.has(job), a.id, 'unknown-rpg-job', job)
    for (const skill of a.skills) check(skills.has(skill), a.id, 'unknown-rpg-skill', skill)
    for (const level of LEVELS) checkFlags([...(a.ifFlags ?? []), ...(a.notFlags ?? []), ...(a.unsetFlags ?? []), ...(a.investigation?.clueFlags ?? []), ...(a.offer?.bonusIfFlag ? [a.offer.bonusIfFlag] : [])], a.city, level, a.id)
    reward(a.extraReward, a.id)
    for (const item of [a.craft?.outputItem, a.offer?.itemId, ...(a.craft?.inputGroups ?? []).flatMap(g => g.anyOf)]) {
      if (item) check(items.has(item), a.id, 'unknown-rpg-item', item)
    }
  }
  return issues
}
