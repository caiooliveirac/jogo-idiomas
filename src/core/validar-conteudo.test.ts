import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DESAFIO_BARCO, QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { clipId } from './clip.ts'
import type { ChallengeDef, QuestDef } from './pedagogia.ts'
import type { WorldDef } from './world.ts'
import {
  PAID_API_HOSTS,
  findPaidApiReferences,
  validateContentPurity,
  validateWorldContent,
} from './validar-conteudo.ts'

function cloneWorld(): WorldDef {
  return structuredClone(world)
}

function cloneQuests(): QuestDef[] {
  return structuredClone(QUESTS)
}

function realMp3Files(): string[] {
  const dir = join(process.cwd(), 'public/voz')
  return readdirSync(dir).filter(f => f.endsWith('.mp3'))
}

function listTsFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...listTsFiles(full))
    else if (name.endsWith('.ts') || name.endsWith('.mjs') || name.endsWith('.js')) out.push(full)
  }
  return out
}

describe('validador executável de conteúdo, quests e cidades', () => {
  it('aprova o conteúdo real (Freiburg, Strasbourg, QUESTS, RPG e public/voz/) e reporta telemetria', () => {
    const res = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)
    expect(res.totals.cities).toBe(5) // Freiburg, Strasbourg, Kyoto, Xi'an e Cairo
    expect(res.totals.quests).toBe(QUESTS.length)
    expect(res.cities.map(c => c.cityId)).toContain('cairo')

    const fr = res.cities.find(c => c.cityId === 'freiburg')
    const st = res.cities.find(c => c.cityId === 'strasbourg')
    expect(fr).toBeDefined()
    expect(st).toBeDefined()
    expect(fr!.npcsUteis).toBe(22) // 17 da main (Frau Hug, Lena, 12 moradores, Jonas, o turista e Haruto) + Hanna, Opa, Klara, Lukas e Weber (#21)
    expect(fr!.figurantes).toBe(1) // Flanierer (#21); a multidão (multidao-freiburg.ts) faz o resto do papel de figurante
    expect(fr!.clipesTotais).toBeGreaterThanOrEqual(100)
    expect(fr!.clipesComMp3).toBe(1) // hug-zjgggl.mp3
    expect(st!.npcsUteis).toBe(12) // 10 com corpo (Madame Roux, Henri, Joris, Mathis, Lucie, Bastien, Odile, Colette, Étienne e #540 Marguerite) + (#21) Camille e Théo
    expect(st!.clipesTotais).toBeGreaterThan(0)
    expect(st!.clipesComMp3).toBe(0)
    expect(res.totals.caracteresFaltando).toBeGreaterThan(0)

    // Cairo (#309): Ḥasan e ʿAmm Sayyid; (#483) + Salma, Nadia e Karim; (#544) + Dr. Tarek; (#561) + Zeinab e Hoda = 8 moradores, sem figurante parado e ainda sem voz gravada
    const ca = res.cities.find(c => c.cityId === 'cairo')
    expect(ca).toBeDefined()
    expect(ca!.npcsUteis).toBe(8)
    expect(ca!.figurantes).toBe(0)
    expect(ca!.clipesTotais).toBeGreaterThan(0)
    expect(ca!.clipesComMp3).toBe(0)
    // Xi'an (mandarim): Xiǎo Yún, Lǎo Mǎ e (#349) Lǎo Bái, Yáng Āyí, Lǎo Zhōu; Torre do Tambor, Mesquita e loja de paomo nomeadas, estação 西安站
    const xa = res.cities.find(c => c.cityId === 'xian')
    expect(xa).toBeDefined()
    expect(xa!.lang).toBe('zh')
    expect(xa!.npcsUteis).toBe(10) // (#384) + Hé Jiě, Liú Shīfu, Ā Qiáng; (#437) + Fāng Lì, Sū Jìng
    expect(xa!.locaisNomeados).toBeGreaterThanOrEqual(3)
    expect(xa!.clipesTotais).toBeGreaterThan(0)
    const nomes = world.cities.xian!.map.boxes.flatMap(b => b.name ? [b.name] : [])
    for (const n of ['鼓楼', '省心楼', '泡馍']) expect(nomes.some(x => x.includes(n)), n).toBe(true)
    expect(world.cities.xian!.map.stations).toEqual([expect.objectContaining({ id: 'xian', label: '西安站' })])
  })

  it('bloqueia quest com bloqueio por nível CEFR', () => {
    const quests = cloneQuests()
    ;(quests[0] as unknown as { bloqueadaPorNivel: boolean }).bloqueadaPorNivel = true
    const res = validateWorldContent(world, quests, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'cefr-lock-forbidden')).toBe(true)
  })

  it('bloqueia desafio de escuta sem .mp3 real e aprova quando todos os .mp3 existem', () => {
    const w = cloneWorld()
    const ch: ChallengeDef = structuredClone(DESAFIO_BARCO)
    ch.id = 'falsa-escuta'
    ch.skill = 'escuta'
    ch.modalidade = 'escuta-identificar'
    w.cities.freiburg.content.challenges = [...(w.cities.freiburg.content.challenges ?? []), ch]

    const quests = cloneQuests()
    quests.find(q => q.id === ch.contexto.quest)!.desafios.push(ch)
    const fail = validateWorldContent(w, quests, rpg, { availableAudioFiles: realMp3Files() })
    expect(fail.ok).toBe(false)
    expect(fail.errors.some(e => e.code === 'listening-without-audio' && e.scope.includes('falsa-escuta'))).toBe(true)

    // Fornecendo todos os .mp3 dos nós lena_oi e lena_volta, a escuta passa a ser honesta.
    const requiredMp3 = new Set<string>(realMp3Files())
    for (const level of ['A1', 'A2', 'B1'] as const) {
      for (const nid of ['lena_oi', 'lena_volta']) {
        const node = w.cities.freiburg.content.dialog[level][nid]
        for (const l of node.lines) requiredMp3.add(`${clipId(l)}.mp3`)
        for (const c of node.choices) for (const r of c.reply ?? []) if (r.pista) requiredMp3.add(`${clipId(r)}.mp3`)
      }
    }
    const pass = validateWorldContent(w, quests, rpg, { availableAudioFiles: requiredMp3 })
    expect(pass.errors.filter(e => e.code === 'listening-without-audio')).toEqual([])
    expect(pass.ok).toBe(true)
  })

  it('bloqueia nó travado sem saída ou preso atrás de skill', () => {
    const w1 = cloneWorld()
    // Só escolhas info e ok:false
    w1.cities.strasbourg.content.dialog.A1.roux_pago.choices = [
      { de: 'Info?', pt: 'Info?', ok: true, info: true, reply: [{ who: 'roux', de: 'Oui.', pt: 'Sim.' }] },
      { de: 'Errado', pt: 'Errado', ok: false, reply: [{ who: 'roux', de: 'Non.', pt: 'Não.' }] },
    ]
    const r1 = validateWorldContent(w1, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(r1.ok).toBe(false)
    expect(r1.errors.some(e => e.code === 'node-no-reachable-exit' && e.scope.includes('roux_pago'))).toBe(true)

    // Saída trancada atrás de skill
    const w2 = cloneWorld()
    w2.cities.strasbourg.content.dialog.A2.roux_pago.choices[0].skill = 'pechinchar'
    const r2 = validateWorldContent(w2, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(r2.ok).toBe(false)
    expect(r2.errors.some(e => e.code === 'node-no-reachable-exit' && e.scope.includes('A2/roux_pago'))).toBe(true)

    // Saída condicional sem par complementar (!flag ausente)
    const w3 = cloneWorld()
    w3.cities.freiburg.content.dialog.A1.hug_tuete.choices =
      w3.cities.freiburg.content.dialog.A1.hug_tuete.choices.filter(c => c.if !== 'devolvido')
    const r3 = validateWorldContent(w3, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(r3.ok).toBe(false)
    expect(r3.errors.some(e => e.code === 'node-no-reachable-exit' && e.scope.includes('A1/hug_tuete'))).toBe(true)
  })

  it('bloqueia choice.next apontando para nó inexistente', () => {
    const w = cloneWorld()
    w.cities.strasbourg.content.dialog.B1.roux_oi.choices[0].next = 'no_fantasma'
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'choice-next-missing' && e.message.includes('no_fantasma'))).toBe(true)
  })

  it('bloqueia divergência de nós entre A1, A2 e B1', () => {
    const w = cloneWorld()
    delete w.cities.strasbourg.content.dialog.B1.roux_pago
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'dialog-node-divergence' && e.message.includes('roux_pago'))).toBe(true)
  })

  it('bloqueia escolha ok:false sem reply de reformulação', () => {
    const w = cloneWorld()
    w.cities.strasbourg.content.dialog.A1.roux_oi.choices.find(c => !c.ok)!.reply = []
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'wrong-choice-no-reply')).toBe(true)
  })

  it('bloqueia item, coleção ou skill inexistentes no RpgCatalog', () => {
    const w = cloneWorld()
    w.cities.strasbourg.content.dialog.A1.roux_pago.choices[0].reward = { item: 'espada-magica', collect: 'coroa-fake' }
    w.cities.strasbourg.content.dialog.A1.roux_oi.choices.push({
      de: 'Skill?', pt: 'Skill?', ok: true, info: true, skill: 'teletransporte',
      reply: [{ who: 'roux', de: 'Non.', pt: 'Não.' }],
    })
    w.cities.freiburg.content.eventRewards = { ...w.cities.freiburg.content.eventRewards, barco_pego: { item: 'moeda-fake' } }
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'unknown-rpg-item' && e.message.includes('espada-magica'))).toBe(true)
    expect(res.errors.some(e => e.code === 'unknown-rpg-item' && e.message.includes('moeda-fake'))).toBe(true)
    expect(res.errors.some(e => e.code === 'unknown-rpg-collect' && e.message.includes('coroa-fake'))).toBe(true)
    expect(res.errors.some(e => e.code === 'unknown-rpg-skill' && e.message.includes('teletransporte'))).toBe(true)
  })

  it('bloqueia flag órfã sem produtor em fala, escolha ou NPC', () => {
    const w = cloneWorld()
    w.cities.strasbourg.content.dialog.A1.roux_oi.lines.push({
      who: 'roux', de: 'Secret !', pt: 'Segredo!', if: 'flag_sem_produtor',
    })
    w.cities.strasbourg.content.dialog.A1.roux_oi.choices.push({
      de: 'Opção secreta', pt: 'Opção secreta', ok: true, info: true, if: 'flag_escolha_orfa',
      reply: [{ who: 'roux', de: 'Chut.', pt: 'Psiu.' }],
    })
    w.cities.strasbourg.content.npcs[0].if = '!outra_flag_orfa'
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'orphan-flag' && e.message.includes('flag_sem_produtor'))).toBe(true)
    expect(res.errors.some(e => e.code === 'orphan-flag' && e.message.includes('flag_escolha_orfa'))).toBe(true)
    expect(res.errors.some(e => e.code === 'orphan-flag' && e.message.includes('outra_flag_orfa'))).toBe(true)
  })

  it('bloqueia âncora ou NPC posicionados dentro de prédio', () => {
    const w = cloneWorld()
    // Centro do Münster em Freiburg: { x: 2, z: -8, w: 26, d: 11 }
    w.cities.freiburg.map.anchors.start = { x: 2, z: -8 }
    w.cities.strasbourg.content.npcs[0].at = { x: 0, z: -44 } // Centro da Cathédrale
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'anchor-blocked')).toBe(true)
    expect(res.errors.some(e => e.code === 'npc-inside-box')).toBe(true)
  })

  it('Cairo: bloqueia NPC dentro do Complexo de Qalawun, âncora na ahwa e interior da ahwa com portal/retorno/nó inválidos', () => {
    const w = cloneWorld()
    const cairo = w.cities.cairo!
    cairo.content.npcs.find(n => n.id === 'hasan')!.at = { x: -14, z: -20 } // centro do Complexo de Qalawun
    cairo.map.anchors.start = { x: -8.5, z: 4 } // miolo da ahwa
    const ahwa = cairo.map.interiors!.find(i => i.id === 'ahwa-sayyid')!
    ahwa.portal.returnAt = { x: -10, z: 4 } // dentro da caixa da ahwa
    ahwa.npcs[0].interaction = { kind: 'dialog', node: 'sayyid_nao_existe', speakerId: 'sayyid' }
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    const doCairo = res.errors.filter(e => e.scope.startsWith('cidade:cairo') || e.scope.includes('cairo'))
    expect(doCairo.some(e => e.code === 'npc-inside-box')).toBe(true)
    expect(doCairo.some(e => e.code === 'anchor-blocked')).toBe(true)
    expect(doCairo.some(e => e.code === 'return-blocked')).toBe(true)
    expect(doCairo.some(e => e.code === 'dialog-node-missing')).toBe(true)
    // nenhuma outra cidade é contaminada pelo erro do Cairo
    expect(res.errors.filter(e => !e.scope.includes('cairo'))).toEqual([])
  })

  it('Cairo: bloqueia NPC apontando para nó inexistente e flag órfã nas falas árabes', () => {
    const w = cloneWorld()
    const cairo = w.cities.cairo!.content
    cairo.npcs.find(n => n.id === 'sayyid')!.node = 'sayyid_sumiu'
    cairo.dialog.A2.sayyid_ahwa.lines[0].if = 'nunca:produzida'
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'npc-node-missing' && e.scope.includes('cairo'))).toBe(true)
    expect(res.errors.some(e => e.code === 'orphan-flag' && e.scope.includes('cairo'))).toBe(true)
  })

  it('bloqueia desafio que exige produção sem producoes nos nós referenciados', () => {
    const w = cloneWorld()
    delete w.cities.strasbourg.content.dialog.B1.roux_oi.choices[0].producoes
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'production-without-variants' && e.message.includes('strasbourg/B1'))).toBe(true)
  })

  it('bloqueia regex inválida no lexicon, idioma divergente, porNivel igual e cidade sem helpers/stations/wie_bitte', () => {
    const w = cloneWorld()
    w.cities.strasbourg.content.lexicon.push({ de: 'quebrada', pt: 'quebrada', re: '[unclosed' })
    w.cities.strasbourg.content.challenges![0].lang = 'de'
    w.cities.strasbourg.content.challenges![0].porNivel.A2.suporte =
      w.cities.strasbourg.content.challenges![0].porNivel.A1.suporte
    w.cities.strasbourg.map.stations = []
    w.cities.strasbourg.content.helpers.repeat = ''
    w.cities.strasbourg.content.barks.B1.wie_bitte = { who: 'roux', de: '', pt: '' }
    const res = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
    expect(res.ok).toBe(false)
    expect(res.errors.some(e => e.code === 'lexicon-invalid-regex')).toBe(true)
    expect(res.errors.some(e => e.code === 'challenge-lang-mismatch')).toBe(true)
    expect(res.errors.some(e => e.code === 'challenge-level-suporte-dup')).toBe(true)
    expect(res.errors.some(e => e.code === 'city-no-stations')).toBe(true)
    expect(res.errors.some(e => e.code === 'city-no-helpers')).toBe(true)
    expect(res.errors.some(e => e.code === 'city-no-wie-bitte')).toBe(true)
  })

  it('fronteira: src/content/ é puro (sem DOM/rede) e nenhum arquivo em src/ chama APIs pagas', () => {
    const contentDir = join(process.cwd(), 'src/content')
    for (const file of readdirSync(contentDir).filter(f => f.endsWith('.ts'))) {
      const src = readFileSync(join(contentDir, file), 'utf8')
      expect(validateContentPurity(file, src), file).toEqual([])
    }

    // Nenhum arquivo em src/ pode conter URL ou chamada de API paga.
    const srcFiles = listTsFiles(join(process.cwd(), 'src'))
    expect(srcFiles.length).toBeGreaterThan(10)
    for (const file of srcFiles) {
      const src = readFileSync(file, 'utf8')
      expect(findPaidApiReferences(src), file).toEqual([])
    }

    // Prova negativa: o detector bloqueia cada um dos 4 hosts pagos quando aparecem no código.
    expect(PAID_API_HOSTS.length).toBe(4)
    for (const host of PAID_API_HOSTS) {
      const fakeCall = `await fetch('https://${host}/v1/test')`
      expect(findPaidApiReferences(fakeCall)).toContain(host)
      const contentIssues = validateContentPurity('fake.ts', fakeCall)
      expect(contentIssues.some(i => i.code === 'paid-api-in-content')).toBe(true)
      expect(contentIssues.some(i => i.code === 'content-dom-or-net')).toBe(true)
    }
  })
})

describe('regressões da revisão #20', () => {
  it('rejeita ciclo fechado mesmo com escolhas corretas incondicionais', () => {
    const w = cloneWorld()
    const d = w.cities.strasbourg.content.dialog.A1
    d.roux_pago.choices[0].next = 'roux_oi'
    const res = validateWorldContent(w, QUESTS, rpg)
    expect(res.errors.some(e => e.code === 'node-no-reachable-exit' && e.scope.endsWith('/roux_pago'))).toBe(true)
  })

  it('rejeita referências impuras multilinha, side-effect, reexport e import dinâmico', () => {
    for (const src of [
      "import {\n renderer\n} from '../render/scene.ts'",
      "import '../ui/hud.ts'",
      "export { thing } from 'node:fs'",
      "const x = import('../core/game.ts')",
      "import { CHALLENGE_SCHEMA, type QuestDef, makeGame } from '../core/pedagogia.ts'",
    ]) expect(validateContentPurity('fixture.ts', src), src).not.toEqual([])
    expect(validateContentPurity('fixture.ts', "import type { MapData } from '../core/map.ts'\nconst text = 'window fetch document'")).toEqual([])
  })

  it('rejeita bloqueio CEFR ausente (não só true)', () => {
    const q = cloneQuests()
    Reflect.deleteProperty(q[0], 'bloqueadaPorNivel')
    expect(validateWorldContent(world, q, rpg).errors.some(e => e.code === 'cefr-lock-forbidden')).toBe(true)
  })
})

it('rejeita produtor circular de flag mesmo em escolha opcional', () => {
  const w = cloneWorld()
  w.cities.strasbourg.content.dialog.A1.roux_oi.choices.push({
    de: 'Secret', pt: 'Segredo', ok: true, info: true, if: 'secret', set: ['secret'],
  })
  expect(validateWorldContent(w, QUESTS, rpg).errors.some(e => e.code === 'orphan-flag' && e.message.includes('secret'))).toBe(true)
})

it('não aceita previsão de desafio ausente do catálogo executado', () => {
  const quests = cloneQuests()
  quests[0].desafios[0].id = 'desafio-sem-runtime'
  expect(validateWorldContent(world, quests, rpg).errors.some(e => e.code === 'quest-challenge-mismatch')).toBe(true)
})

it('não aceita escuta anunciada apenas nas oportunidades sem áudio', () => {
  const w = cloneWorld()
  w.cities.strasbourg.content.challenges![0].oportunidades = { escuta: 1 }
  expect(validateWorldContent(w, QUESTS, rpg).errors.some(e => e.code === 'listening-without-audio')).toBe(true)
})

it('reconhece flags de motor/migração v2→v3 só em cidade com lostItem e rejeita fimFlags órfã', () => {
  const w = cloneWorld()
  w.cities.strasbourg.content.challenges![0].contexto.fimFlags = ['roux', 'rennen:concluido']
  const badStrasbourg = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
  expect(badStrasbourg.errors.some(e => e.code === 'orphan-flag' && e.message.includes('rennen:concluido'))).toBe(true)

  const w2 = cloneWorld()
  w2.cities.freiburg.content.challenges![0].contexto.fimFlags = ['devolvido', 'resgate_recompensado', 'fim_fantasma']
  const badFreiburg = validateWorldContent(w2, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
  expect(badFreiburg.errors.some(e => e.code === 'orphan-flag' && e.message.includes('fim_fantasma'))).toBe(true)
  expect(badFreiburg.errors.some(e => e.code === 'orphan-flag' && e.message.includes('resgate_recompensado'))).toBe(false)
})

it('valida nó, condição e flag de conclusão dos capítulos em cada nível sem perder produtores dos storylets', () => {
  const valid = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
  expect(valid.errors).toEqual([])
  const w = cloneWorld()
  const joris = w.cities.freiburg.content.npcs.find(n => n.id === 'joris')!
  joris.capitulos!.push({ node: 'capitulo_inexistente', if: 'capitulo:sem-origem', done: 'capitulo:sem-fim' })
  const invalid = validateWorldContent(w, QUESTS, rpg, { availableAudioFiles: realMp3Files() })
  expect(invalid.errors.some(e => e.code === 'npc-node-missing' && e.message.includes('capitulo_inexistente'))).toBe(true)
  for (const f of ['capitulo:sem-origem', 'capitulo:sem-fim']) {
    expect(invalid.errors.some(e => e.code === 'orphan-flag' && e.message.includes(f))).toBe(true)
  }
})
