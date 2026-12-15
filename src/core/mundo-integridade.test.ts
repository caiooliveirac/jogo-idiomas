// Gate de auditoria do conteúdo bruto + composição real: nenhum arquivo de dados é ignorado.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { clipId } from './clip.ts'
import { falasMentorTarefas } from './conversa/tarefa-estado.ts'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { QUESTS } from '../content/desafios.ts'
import { ROTEIROS } from '../content/roteiro.ts'
import { rpg } from '../content/rpg.ts'
import { CANONICAL_KNOWLEDGE, askGuide, askNpc, npcProfileFor, parseKnowledgeBase } from './conhecimento.ts'
import { DEFAULT_PROFESSION_CATALOG } from './profissoes.ts'
import { LEVELS } from './types.ts'
import type { CityPackJson, StoryletPackJson } from './storylets.ts'
import { paidReferences, validateModuleBoundary } from './validar-fronteiras.ts'
import { validarEncomendaDados } from './turista.ts'
import { validateStoryletWorld, worldNpcExists, worldProducedFlags } from './validar-storylets.ts'
import { cityDensityMetrics } from './world.ts'

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const path = join(dir, e.name)
  return e.isDirectory() ? files(path) : [path]
})
const audioFiles = () => files('public/voz').filter(p => {
  if (!p.endsWith('.mp3') || !statSync(p).isFile() || statSync(p).size < 4) return false
  const head = readFileSync(p).subarray(0, 4)
  return head.subarray(0, 3).toString() === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0)
}).map(p => p.split('/').at(-1)!)
const dataPaths = files('src/content/data').filter(p => p.endsWith('.json')).sort()

describe('gate #44/#14: integridade completa do conteúdo, flags, desafios, áudio e CEFR', () => {
  it('todas as cidades passam a validação integral, sem produtor de flag inventado', () => {
    expect(validateStoryletWorld(world, QUESTS, rpg, audioFiles())).toEqual([])
    expect(audioFiles()).toContain('hug-zjgggl.mp3')
    expect(QUESTS.flatMap(q => q.desafios).length).toBe(Object.values(world.cities).reduce((n, city) => n + (city.content.challenges?.length ?? 0), 0))
  })

  it('varre todos os JSONs brutos e comprova que nenhum nó, consequência, NPC ou desafio foi perdido/sobrescrito na composição', () => {
    const rawNodes = new Set<string>(), rawNpcs = new Set<string>(), rawStories = new Set<string>()
    let knowledgeFiles = 0, professionFiles = 0, packs = 0, fixtureFiles = 0, roteiroFiles = 0
    for (const file of dataPaths) {
      const raw = JSON.parse(readFileSync(file, 'utf8'))
      if ('intents' in raw) {
        // Base do Guia em partes por cidade (data/conhecimento/<cidade>.json): cada parte entra inteira na base canônica.
        const parte = parseKnowledgeBase(raw)
        for (const [k, v] of Object.entries(parte.cities)) expect(CANONICAL_KNOWLEDGE.cities[k], file).toEqual(v)
        for (const [k, v] of Object.entries(parte.npcs)) expect(npcProfileFor(CANONICAL_KNOWLEDGE, v.city, k), file).toEqual(v)
        for (const i of parte.intents) expect(CANONICAL_KNOWLEDGE.intents.find(x => x.intentId === i.intentId), file).toEqual(i)
        knowledgeFiles++
        continue
      }
      if ('actions' in raw) {
        expect(raw).toEqual(DEFAULT_PROFESSION_CATALOG)
        professionFiles++
        continue
      }
      if ('arcos' in raw) {
        // Roteiro A1→B1 (#1071): não é pacote de cidade; entra inteiro em ROTEIROS e tem validador próprio (roteiro.test.ts).
        expect(Object.values(ROTEIROS), file).toContainEqual(raw)
        roteiroFiles++
        continue
      }
      if ('cenas' in raw) {
        expect(validarEncomendaDados(raw).cenas.length, file).toBeGreaterThan(0)
        fixtureFiles++
        continue
      }
      const pack = raw as StoryletPackJson & Partial<CityPackJson>
      const id = pack.cityId ?? pack.id
      expect(id, file).toBeTruthy()
      const city = world.cities[id!]?.content
      expect(city, file).toBeDefined()
      expect(pack.dialog, file).toBeDefined()
      packs++
      const dialog = pack.dialog!
      const a1 = Object.keys(dialog.A1!).sort()
      expect(a1.length, file).toBeGreaterThan(0)
      for (const level of LEVELS) {
        expect(Object.keys(dialog[level]!).sort(), file).toEqual(a1)
        for (const [node, def] of Object.entries(dialog[level]!)) {
          const key = `${id}/${level}/${node}`
          expect(rawNodes.has(key), key).toBe(false)
          rawNodes.add(key)
          // Em Strasbourg, a main mantém `roux_oi` (com dedicatória/ecos) e `roux_pago` canônicos.
          if (id === 'strasbourg' && (node === 'roux_oi' || node === 'roux_pago')) {
            expect(city.dialog[level][node], key).toBeDefined()
            continue
          }
          expect(city.dialog[level][node], key).toEqual(def)
        }
      }
      for (const n of pack.npcs ?? []) {
        const key = `${id}/${n.id}`
        expect(rawNpcs.has(key), key).toBe(false)
        rawNpcs.add(key)
        // Em Strasbourg (`roux`, `henri`) e Freiburg (`jonas`), os NPCs partem da definição da main (capítulos/nó inicial) com storylets anexados.
        if ((id === 'strasbourg' && (n.id === 'roux' || n.id === 'henri')) || (id === 'freiburg' && n.id === 'jonas')) {
          const composed = city.npcs.find(npc => npc.id === n.id)
          expect(composed, key).toBeDefined()
          expect(composed?.storyletIds, key).toEqual(n.storyletIds)
          continue
        }
        // Pacote de arco (roteiro A1→B1) só acrescenta capítulos `antes` a moradores da main: os dele estão lá e os da main também.
        if (file.endsWith('roteiro-arco1.json') && n.capitulos) {
          const composed = city.npcs.find(npc => npc.id === n.id)
          expect(composed, key).toBeDefined()
          for (const cap of n.capitulos) expect(composed?.capitulos, key).toContainEqual(cap)
          expect(composed?.capitulos?.length, key).toBeGreaterThan(n.capitulos.length)
          continue
        }
        expect(city.npcs.find(npc => npc.id === n.id), key).toEqual(n)
      }
      for (const st of pack.storylets ?? []) {
        const key = `${id}/${st.id}`
        expect(rawStories.has(key), key).toBe(false)
        rawStories.add(key)
        expect(city.storylets?.find(s => s.id === st.id), key).toEqual(st)
      }
      for (const ch of pack.challenges ?? []) expect(city.challenges?.find(c => c.id === ch.id), ch.id).toEqual(ch)
      for (const lead of pack.travelLeads ?? []) expect(city.travelLeads?.find(l => l.id === lead.id), lead.id).toEqual(lead)
      for (const [key, note] of Object.entries(pack.clueNotes ?? {})) expect(city.clueNotes?.[key]).toEqual(note)
      for (const [key, aliases] of Object.entries(pack.clueAliases ?? {})) expect(city.clueAliases?.[key]).toEqual(aliases)
      for (const [key, name] of Object.entries(pack.speakers ?? {})) expect(city.speakers[key]).toBe(name)
      // O pacote completo não pode perder campos modernos durante a conversão null → Infinity (mesmo composto com pacotes extras como o bis de Théo).
      if (pack.tuning) {
        const {
          v: _version, tuning, dialog: _d, npcs: _n, storylets: _s, challenges: _c,
          travelLeads: _t, clueNotes: _cn, clueAliases: _ca, speakers: _sp, lexicon, ...rest
        } = pack
        // Tuning limpo (#620/#652): sem campos fantasmas de Freiburg.
        expect(city.tuning, file).toEqual(tuning)
        for (const lv of LEVELS) {
          expect(Object.keys(city.tuning[lv]).sort(), `${file}.${lv}`).toEqual(['gloss', 'marker'])
        }
        for (const [key, value] of Object.entries(rest)) {
          if (id === 'strasbourg' && (key === 'intro' || key === 'barks')) continue
          expect(city[key as keyof typeof city], `${file}.${key}`).toEqual(value)
        }
        for (const word of lexicon ?? []) {
          if (id === 'strasbourg') continue // mergeLexicon deduplica contra o léxico canônico da main (regra #177)
          expect(city.lexicon, `${file}:${word.de}`).toContainEqual(word)
        }
      }
    }
    expect(knowledgeFiles).toBe(Object.keys(CANONICAL_KNOWLEDGE.cities).length + 1) // uma parte por cidade + global
    expect(professionFiles).toBe(1)
    expect(roteiroFiles).toBe(1)
    expect(packs + knowledgeFiles + professionFiles + fixtureFiles + roteiroFiles).toBe(dataPaths.length)
    expect(packs).toBeGreaterThanOrEqual(3)
  })

  it('manifesto offline cobre todas as falas das cidades e metadados de MP3 batem com o arquivo real', () => {
    const manifest = JSON.parse(readFileSync('public/voz/manifest.json', 'utf8')) as {
      clips: { id: string; file: string; city: string; lang: string; bytes?: number; sha256?: string }[]
    }
    const expected = new Set<string>()
    for (const { content: c } of Object.values(world.cities)) {
      for (const level of LEVELS) {
        const lines = [
          ...Object.values(c.dialog[level]).flatMap(n => [...n.lines, ...n.choices.flatMap(ch => ch.reply ?? [])]),
          ...Object.values(c.barks[level]).filter(l => l !== undefined),
        ]
        for (const line of lines) {
          const id = clipId(line)
          expected.add(id)
          expect(manifest.clips.find(x => x.id === id)).toMatchObject({ city: c.id, lang: c.lang, file: `${id}.mp3` })
        }
      }
      for (const line of [...(c.aoPassar ?? []), ...falasMentorTarefas(c).map(e => e.line)]) {
        const id = clipId(line)
        expected.add(id)
        expect(manifest.clips.find(x => x.id === id)).toMatchObject({ city: c.id, lang: c.lang, file: `${id}.mp3` })
      }
    }
    expect(new Set(manifest.clips.map(c => c.id))).toEqual(expected)
    expect(manifest.clips.length).toBe(expected.size)
    const recorded = manifest.clips.filter(c => c.bytes || c.sha256)
    expect(recorded.map(c => c.file).sort()).toEqual(audioFiles().sort())
    for (const c of recorded) {
      const mp3 = readFileSync(join('public/voz', c.file))
      expect(c.bytes).toBe(mp3.length)
      expect(c.sha256).toBe(createHash('sha256').update(mp3).digest('hex'))
    }
  })

  it('todo campo bloqueadaPorNivel declarado no mundo ou JSON é false, inclusive dados futuros', () => {
    const visit = (value: unknown) => {
      if (!value || typeof value !== 'object') return
      for (const [key, nested] of Object.entries(value)) {
        if (key === 'bloqueadaPorNivel') expect(nested).toBe(false)
        visit(nested)
      }
    }
    visit(world)
    visit(QUESTS)
    for (const path of dataPaths) visit(JSON.parse(readFileSync(path, 'utf8')))
    for (const q of QUESTS) expect(q.bloqueadaPorNivel).toBe(false)
    for (const rail of world.rails) for (const m of rail.motives ?? []) expect(m.bloqueadaPorNivel).toBe(false)
  })

  it('provas negativas: rejeita nó ausente/ciclo, skill obrigatória, reply vazio, flag circular, áudio fictício e NPC bloqueado', () => {
    const mutate = (code: string, fn: (w: typeof world) => void) => {
      const w = structuredClone(world)
      fn(w)
      expect(validateStoryletWorld(w, QUESTS, rpg, audioFiles()).some(e => e.code === code), code).toBe(true)
    }
    mutate('dialog-node-divergence', w => { delete w.cities.strasbourg.content.dialog.B1.roux_pago })
    mutate('choice-next-missing', w => { w.cities.strasbourg.content.dialog.A1.roux_oi.choices[0].next = 'ausente' })
    mutate('node-no-reachable-exit', w => { w.cities.strasbourg.content.dialog.A1.roux_pago.choices[0].next = 'roux_oi' })
    mutate('node-no-reachable-exit', w => { w.cities.strasbourg.content.dialog.A1.roux_pago.choices[0].skill = 'pechinchar' })
    mutate('wrong-choice-no-reply', w => { w.cities.strasbourg.content.dialog.A1.roux_oi.choices.find(c => !c.ok)!.reply = [] })
    mutate('orphan-flag', w => {
      w.cities.strasbourg.content.dialog.A1.roux_oi.choices.push({ de: 'Secret', pt: 'Segredo', ok: true, info: true, if: 'sem-origem', set: ['sem-origem'] })
      // Não aceitar uma flag produzida somente atrás da própria condição.
      expect(worldProducedFlags(w, 'A1').strasbourg.has('sem-origem')).toBe(false)
    })
    mutate('orphan-flag', w => { w.cities.freiburg.content.storylets![0].conditions!.ifFlags = ['inexistente'] })
    mutate('listening-without-audio', w => { w.cities.strasbourg.content.challenges![0].modalidade = 'escuta-identificar' })
    mutate('npc-blocked', w => { w.cities.freiburg.content.npcs[0].at = { x: 2, z: -8 } })
    const badQuest = structuredClone(QUESTS)
    Reflect.deleteProperty(badQuest[0], 'bloqueadaPorNivel')
    expect(validateStoryletWorld(world, badQuest, rpg, audioFiles()).some(e => e.code === 'cefr-lock-forbidden')).toBe(true)
    const badKnowledge = structuredClone(CANONICAL_KNOWLEDGE)
    badKnowledge.intents[0].referral!.npcId = 'morador-inexistente'
    expect(validateStoryletWorld(world, QUESTS, rpg, audioFiles(), badKnowledge).some(e => e.code === 'unknown-npc')).toBe(true)
  })
})

describe('rede canônica #7: todos os moradores, todas as intenções e os três níveis', () => {
  it('cada pergunta sugerida resolve a mesma intenção no Guia e em cada NPC; quem não sabe encaminha corretamente', () => {
    // Intenções de mundo (as de interface são globais e testadas à parte, em todas as cidades).
    const worldIntents = CANONICAL_KNOWLEDGE.intents.filter(i => i.scope !== 'interface')
    const npcsByCity = (city: string) => Object.values(CANONICAL_KNOWLEDGE.npcs).filter(n => n.city === city)
    // Contagem derivada da base canônica (regra do AGENTS.md: nunca escrever a soma à mão).
    const expectedComparisons = worldIntents.reduce((n, i) => n + npcsByCity(i.city).length, 0) * 2 * LEVELS.length
    let comparisons = 0
    for (const level of LEVELS) {
      const flags = worldProducedFlags(world, level)
      for (const intent of worldIntents) {
        // Todos os produtores ativos, mais o estado inicial sem as intenções condicionais.
        const local = [...flags[intent.city]]
        for (const query of [intent.suggestedQuestion.pt, intent.suggestedQuestion.target]) {
          const guide = askGuide(CANONICAL_KNOWLEDGE, intent.city, query, level, local)
          expect(guide.intentId, `${intent.intentId}/${query}`).toBe(intent.intentId)
          expect(guide.diaryEntry).toBeDefined()
          for (const npc of npcsByCity(intent.city)) {
            comparisons++
            const ans = askNpc(CANONICAL_KNOWLEDGE, intent.city, npc.id, query, level, local)
            expect(ans.intentId).toBe(guide.intentId)
            expect(ans.known).toBe(intent.owners.includes(npc.id))
            if (ans.known) {
              expect(ans.factId).toBe(guide.factId)
              expect(ans.canonicalFact).toEqual(guide.canonicalFact)
              expect(ans.factData).toEqual(guide.factData)
              expect(ans.reply.target).toContain(guide.reply.target)
              expect(ans.reply.pt).toContain(guide.reply.pt)
              expect(ans.diaryEntry).toBeDefined()
            } else {
              expect(ans.canonicalFact).toBeUndefined()
              expect(ans.reply.target).toContain(npc.dontKnowLine[level].target)
              expect(ans.reply.pt).toContain(npc.dontKnowLine[level].pt)
              expect(ans.diaryEntry?.kind).toBe('encaminhamento')
              if (ans.referral?.npcId) expect(worldNpcExists(world, ans.referral.city ?? intent.city, ans.referral.npcId)).toBe(true)
              expect(ans.referral?.place).toBe(intent.referral!.place)
              expect(ans.clue).toBeUndefined()
            }
          }
        }
      }
    }
    expect(comparisons).toBe(expectedComparisons)
  })

  it('FAQ de interface: o Guia responde em todas as 5 cidades e todo morador recusa (fora do universo)', () => {
    const interfaceIntents = CANONICAL_KNOWLEDGE.intents.filter(i => i.scope === 'interface')
    expect(interfaceIntents.length).toBeGreaterThanOrEqual(8)
    const cityIds = Object.keys(world.cities)
    expect(cityIds).toHaveLength(6)
    for (const level of LEVELS) {
      for (const cityId of cityIds) {
        const npcs = Object.values(CANONICAL_KNOWLEDGE.npcs).filter(n => n.city === cityId)
        expect(npcs.length, cityId).toBeGreaterThan(0)
        for (const intent of interfaceIntents) {
          expect(intent.city).toBe('global')
          expect(intent.owners).toEqual([])
          expect(intent.highlight).toBeDefined()
          for (const query of [intent.suggestedQuestion.pt, intent.suggestedQuestion.target]) {
            const guide = askGuide(CANONICAL_KNOWLEDGE, cityId, query, level)
            expect(guide.matched, `${cityId}/${intent.intentId}/${query}`).toBe(true)
            expect(guide.intentId).toBe(intent.intentId)
            expect(guide.topic).toBe('interface')
            expect(guide.highlight).toEqual(intent.highlight)
            expect(guide.referral).toBeUndefined()
            for (const npc of npcs) {
              const ans = askNpc(CANONICAL_KNOWLEDGE, cityId, npc.id, query, level)
              expect(ans.matched, `${cityId}/${npc.id}/${intent.intentId}`).toBe(true)
              expect(ans.known).toBe(false)
              expect(ans.outOfUniverse).toBe(true)
              expect(ans.intentId).toBe(intent.intentId)
              expect(ans.canonicalFact).toBeUndefined()
              expect(ans.referral).toBeUndefined()
              expect(ans.reply.target).toContain(CANONICAL_KNOWLEDGE.cities[cityId].interfaceRefusal![level].target)
            }
          }
        }
      }
    }
  })

  it('preços, duração, idiomas e frases de apoio do Guia correspondem às compras e ao trem reais', () => {
    const fact = (id: string) => CANONICAL_KNOWLEDGE.intents.find(i => i.intentId === id)!.fact.data!
    const shop = world.cities.freiburg.content.shop!
    expect(fact('freiburg:padaria-precos')).toMatchObject({
      brezelA1Cents: shop.A1.Brezel, brezelA2Cents: shop.A2.Brezel,
      laugenstangeCents: shop.B1.Laugenstange, nusszopfCents: shop.B1.Nusszopf,
    })
    for (const level of LEVELS) {
      const croissant = world.cities.strasbourg.content.dialog[level].roux_pago.choices.find(c => c.reward?.item === 'croissant')
      expect(croissant?.cost).toBe(fact('strasbourg:boulangerie-roux').croissantCents)
    }
    for (const [id, intent] of [['freiburg', 'hauptbahnhof-trem'], ['strasbourg', 'gare-trem-freiburg']]) {
      const rail = world.rails.find(r => r.a === id || r.b === id)!
      expect(fact(`${id}:${intent}`)).toMatchObject({ minutes: rail.minutes, priceCents: rail.price })
      expect(fact(`${id}:vocabulario-ajuda`)).toMatchObject(world.cities[id].content.helpers)
    }
    const metrics = cityDensityMetrics(world)
    expect(metrics.freiburg).toMatchObject({ npcsUteis: 22, opcoesSimultaneas: 19 }) // + Haruto (main)
    expect(metrics.strasbourg).toMatchObject({ npcsUteis: 12, opcoesSimultaneas: 11 }) // 10 com corpo (Roux, Henri, Joris, Mathis, Lucie, Bastien, Odile, Colette, Étienne e #540 Marguerite) + (#21) Camille e Théo
  })
})

describe('pureza e zero API paga em toda a árvore src/', () => {
  it('núcleo sem dependências impuras, conteúdo somente dados/loaders puros; varredura também de JSON e testes para custos', () => {
    const sourceFiles = files('src').filter(p => /\.(ts|tsx|js|mjs|json|css|html)$/.test(p))
    expect(sourceFiles.length).toBeGreaterThan(40)
    for (const path of sourceFiles) {
      const source = readFileSync(path, 'utf8')
      expect(paidReferences(source), relative('.', path)).toEqual([])
      if (path.endsWith('.test.ts') || path.endsWith('.json')) continue
      if (path.startsWith('src/core/')) expect(validateModuleBoundary(path, source, 'core'), path).toEqual([])
      if (path.startsWith('src/content/')) expect(validateModuleBoundary(path, source, 'content'), path).toEqual([])
    }
  })

  it('guardas rejeitam dependências de UI/render, rede e SDK externo, inclusive imports side-effect/multilinha', () => {
    for (const source of [
      "import '../render/scene.ts'",
      "import {\n createHud\n} from '../ui/hud.ts'",
      "export {x} from 'node:fs'",
      "import 'three'",
      "const sound = import('../audio.ts')",
      `const x = ${['docu', 'ment'].join('')}.title`,
      `const q = ${['fet', 'ch'].join('')}('local')`,
    ]) {
      expect(validateModuleBoundary('fixture', source, 'core'), source).not.toEqual([])
      expect(validateModuleBoundary('fixture', source, 'content'), source).not.toEqual([])
    }
    for (const name of [['open','ai'], ['eleven','labs'], ['anthro','pic'], ['gem','ini']].map(p => p.join(''))) {
      expect(paidReferences(`import sdk from '${name}'`)).toContain(name)
    }
    expect(validateModuleBoundary('fixture', "import raw from './data/test.json' with { type: 'json' }\nimport { loadCityPack, type CityPackJson } from '../core/storylets.ts'", 'content')).toEqual([])
  })
})
