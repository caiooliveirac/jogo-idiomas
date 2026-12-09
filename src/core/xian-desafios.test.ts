// Issues #889 (0 → 2), #905 (2 → 4), #919 (4 → 6) e #953 (6 → 8 de 8): desafios pedagógicos com situação em Xi'an · Beiyuanmen.
// Valida contrato versionado (`CHALLENGE_SCHEMA`), honestidade de modalidade (sem escuta sem .mp3),
// ancoragem real nos fios `qingzhensi`, `liangpi`, `zhonglou`, `bangmang`, `lazi`, `ditu`, `jiaren` e `meitian` em A1/A2/B1, currículo `zh`,
// `vocabAlvo` no lexicon, storylets correspondentes, `QUESTS` global, previsão (`forecast`), `npcProgress`,
// `activeChallenge`, produção própria (`sayFree` / `choose`) e preservação dos capítulos existentes dos moradores.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { DESAFIOS_XIAN, QUESTS_XIAN } from '../content/xian-desafios.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { xian } from '../content/xian.ts'
import { activeChallenge, choose, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { medir } from './metas.ts'
import { CHALLENGE_SCHEMA, canPlayQuest, forecast, validateChallenge } from './pedagogia.ts'
import { npcProgress, resolveNpcNode, resolveNpcStorylet } from './storylets.ts'
import { LEVELS, type Level } from './types.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { validateStoryletWorld } from './validar-storylets.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe("Xi'an · Beiyuanmen: desafios pedagógicos com situação (6 → 8)", () => {
  it('expõe exatamente 8 desafios e bate a meta desafios === 8 em medir()', () => {
    expect(DESAFIOS_XIAN).toHaveLength(8)
    expect(QUESTS_XIAN).toHaveLength(8)
    expect(xian.challenges).toHaveLength(8)
    expect(xian.challenges?.map(c => c.id)).toEqual([
      'xian-qingzhensi',
      'xian-liangpi',
      'xian-zhonglou',
      'xian-bangmang',
      'xian-lazi',
      'xian-ditu',
      'xian-jiaren',
      'xian-meitian',
    ])
    expect(medir(xianMapa, xian).desafios).toBe(8)
  })

  it('valida schema versionado, lang zh, porNivel distinto em A1/A2/B1 e zero bloqueio por nível', () => {
    for (const d of DESAFIOS_XIAN) {
      expect(d.v).toBe(CHALLENGE_SCHEMA)
      expect(d.lang).toBe('zh')
      expect(validateChallenge(d)).toEqual({ ok: true, erros: [] })
      expect(Object.keys(d.porNivel).sort()).toEqual(['A1', 'A2', 'B1'])
      expect(new Set(LEVELS.map(l => d.porNivel[l].suporte.trim())).size).toBe(3)
      expect(new Set(LEVELS.map(l => d.porNivel[l].complexidade.trim())).size).toBe(3)
      expect(d.evidencia.demonstrado.trim().length).toBeGreaterThan(10)
      expect(d.evidencia.exposicao?.trim().length ?? 0).toBeGreaterThan(10)
      const totalOp = Object.values(d.oportunidades ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      expect(totalOp, d.id).toBeGreaterThan(0)
    }

    for (const q of QUESTS_XIAN) {
      expect(q.v).toBe(CHALLENGE_SCHEMA)
      expect(q.city).toBe('xian')
      expect(q.lang).toBe('zh')
      expect(q.bloqueadaPorNivel).toBe(false)
      expect(QUESTS.some(g => g.id === q.id)).toBe(true)
      for (const lv of LEVELS) {
        expect(canPlayQuest(q, undefined, lv)).toEqual({ allowed: true })
        const fc = forecast(q, lv)
        expect(fc.bloqueada).toBe(false)
        expect(fc.lang).toBe('zh')
        expect(fc.totalOportunidades).toBeGreaterThan(0)
        expect(fc.porSkill.escuta).toBe(0)
        expect(fc.desafios).toHaveLength(1)
      }
    }
  })

  it('honestidade de modalidade: nenhum desafio ou storylet declara escuta sem cobertura de .mp3', () => {
    for (const d of DESAFIOS_XIAN) {
      expect(d.modalidade, d.id).not.toBe('escuta-identificar')
      expect(d.skill, d.id).not.toBe('escuta')
      expect(d.skillsSecundarias ?? [], d.id).not.toContain('escuta')
      expect(d.oportunidades?.escuta ?? 0, d.id).toBe(0)
    }
    expect(xian.storylets).toHaveLength(8)
    for (const st of xian.storylets ?? []) {
      expect(st.skills ?? [], st.id).not.toContain('escuta')
    }
  })

  it('ancoragem real: nós existem em A1/A2/B1 com currículo zh válido, vocabAlvo no lexicon e storylets casam challengeId/npcId', () => {
    const curriculoZhIds = new Set(CURRICULOS.zh.itens.map(i => i.id))
    const lexiconForms = new Set(xian.lexicon.map(w => w.de))

    for (const d of DESAFIOS_XIAN) {
      const nos = [d.contexto.no, ...(d.contexto.nos ?? [])]
      expect(nos.length, d.id).toBe(3)
      for (const lv of LEVELS) {
        for (const nid of nos) {
          const node = xian.dialog[lv][nid]
          expect(node, `${lv}/${nid}`).toBeDefined()
          expect(node.curriculo?.length ?? 0, `${lv}/${nid} curriculo`).toBeGreaterThan(0)
          for (const cid of node.curriculo ?? []) {
            expect(curriculoZhIds.has(cid), `${lv}/${nid} item inválido ${cid}`).toBe(true)
          }
        }
      }
      expect(d.vocabAlvo?.length ?? 0, d.id).toBeGreaterThan(0)
      for (const termo of d.vocabAlvo ?? []) {
        expect(lexiconForms.has(termo), `${d.id} vocabAlvo ausente no lexicon: ${termo}`).toBe(true)
      }
      const st = (xian.storylets ?? []).find(s => s.challengeId === d.id)
      expect(st, `storylet para ${d.id}`).toBeDefined()
      expect(st!.npcId).toBe(d.contexto.npc)
      expect(st!.entryNode).toBe(d.contexto.no)
      expect(st!.nodes).toEqual(d.contexto.nos)
    }
  })

  it('validadores globais (validateWorldContent e validateStoryletWorld) aprovam sem erros', () => {
    const audio = mp3()
    expect(validateStoryletWorld(world, QUESTS, rpg, audio)).toEqual([])
    const res = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: audio })
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)
  })

  it('caminho real no motor: activeChallenge, npcProgress, produção própria (sayFree) e capítulos preservados', () => {
    // 1. Início da cidade preserva capítulos base dos NPCs (aqiang_dagu, sujing_kuaidi, liushifu_chuzuche e fangli_shouji)
    // sem atropelo dos storylets.
    const g0 = newGame(xian, xianMapa, 'A1', { now: 1000 }, rpg)
    expect(resolveNpcNode(g0.state, xian, 'aqiang')).toBe('aqiang_dagu')
    expect(resolveNpcNode(g0.state, xian, 'sujing')).toBe('sujing_kuaidi')
    expect(resolveNpcNode(g0.state, xian, 'liushifu')).toBe('liushifu_chuzuche')
    expect(resolveNpcNode(g0.state, xian, 'fangli')).toBe('fangli_shouji')
    expect(resolveNpcStorylet(g0.state, xian, 'aqiang')).toBeNull()
    expect(resolveNpcStorylet(g0.state, xian, 'sujing')).toBeNull()
    expect(resolveNpcStorylet(g0.state, xian, 'liushifu')).toBeNull()
    expect(resolveNpcStorylet(g0.state, xian, 'fangli')).toBeNull()

    // 2. Depois das flags de abertura, os storylets ficam elegíveis em npcProgress:
    // `aqiang` e `sujing` preservam os capítulos iniciais; `liushifu` e `fangli` avançam para os nós dos novos fios.
    g0.state.flags.push('xiaoyun:beiyuanmen', 'laoma:paomo', 'liushifu:chuzuche', 'fangli:shouji')
    expect(resolveNpcNode(g0.state, xian, 'aqiang')).toBe('aqiang_dagu')
    expect(resolveNpcNode(g0.state, xian, 'sujing')).toBe('sujing_kuaidi')
    expect(resolveNpcNode(g0.state, xian, 'liushifu')).toBe('liushifu_zhonglou')
    expect(resolveNpcNode(g0.state, xian, 'fangli')).toBe('fangli_bangmang')
    expect(npcProgress(g0.state, xian, 'aqiang').activeStorylet?.id).toBe('aqiang-qingzhensi')
    expect(npcProgress(g0.state, xian, 'sujing').activeStorylet?.id).toBe('sujing-liangpi')
    expect(npcProgress(g0.state, xian, 'liushifu').activeStorylet?.id).toBe('liushifu-zhonglou')
    expect(npcProgress(g0.state, xian, 'fangli').activeStorylet?.id).toBe('fangli-bangmang')

    // 2b. Abertura dos fios `lazi` (laobai:roujiamo) e `ditu` (yangayi:piying) ativa `sujing-lazi` e `aqiang-ditu`
    // sem atropelar os capítulos iniciais (`sujing_kuaidi` e `aqiang_dagu`), e avança após o capítulo inicial.
    const gNovos = newGame(xian, xianMapa, 'A1', { now: 1200 }, rpg)
    gNovos.state.flags.push('laobai:roujiamo', 'yangayi:piying')
    expect(resolveNpcNode(gNovos.state, xian, 'sujing')).toBe('sujing_kuaidi')
    expect(resolveNpcNode(gNovos.state, xian, 'aqiang')).toBe('aqiang_dagu')
    expect(npcProgress(gNovos.state, xian, 'sujing').activeStorylet?.id).toBe('sujing-lazi')
    expect(npcProgress(gNovos.state, xian, 'aqiang').activeStorylet?.id).toBe('aqiang-ditu')
    gNovos.state.flags.push('sujing:kuaidi', 'jiaren:recado', 'aqiang:dagu', 'meitian:aqiang')
    expect(resolveNpcNode(gNovos.state, xian, 'sujing')).toBe('sujing_lazi')
    expect(resolveNpcNode(gNovos.state, xian, 'aqiang')).toBe('aqiang_ditu')

    // 2c. Abertura dos fios `jiaren` (sujing:kuaidi) e `meitian` (aqiang:dagu) ativa `sujing-jiaren` e `aqiang-meitian`
    // avançando para os respectivos nós iniciais dos fios.
    const gFinais = newGame(xian, xianMapa, 'A1', { now: 1300 }, rpg)
    gFinais.state.flags.push('sujing:kuaidi', 'aqiang:dagu')
    expect(resolveNpcNode(gFinais.state, xian, 'sujing')).toBe('sujing_jiaren')
    expect(resolveNpcNode(gFinais.state, xian, 'aqiang')).toBe('aqiang_meitian')
    expect(npcProgress(gFinais.state, xian, 'sujing').activeStorylet?.id).toBe('sujing-jiaren')
    expect(npcProgress(gFinais.state, xian, 'aqiang').activeStorylet?.id).toBe('aqiang-meitian')

    // 3. Abrir cada nó dos 8 desafios associa o activeChallenge correspondente nos 3 níveis
    // e aceita produção própria (`sayFree`) e escolha (`choose`) registrando evidência do desafio.
    const cenarios: Array<{
      challengeId: string
      npc: string
      node: string
      fimFlag: string
      producao: Record<Level, string>
      distintaDoDe?: boolean
    }> = [
      {
        challengeId: 'xian-qingzhensi',
        npc: 'aqiang',
        node: 'aqiang_qingzhensi',
        fimFlag: 'qingzhensi:aqiang',
        producao: {
          A1: '我是巴西人，请问清真寺在哪儿？',
          A2: '我是巴西人！清真寺在哪儿，怎么走？',
          B1: '我是巴西人，请问清真寺在哪儿，怎么走？',
        },
      },
      {
        challengeId: 'xian-liangpi',
        npc: 'sujing',
        node: 'sujing_liangpi',
        fimFlag: 'liangpi:sujing',
        producao: {
          A1: '来一个肉夹馍，一碗凉皮。',
          A2: '来一个肉夹馍，再来一碗凉皮。',
          B1: '来一个肉夹馍，还要那个凉皮！',
        },
      },
      {
        challengeId: 'xian-zhonglou',
        npc: 'liushifu',
        node: 'liushifu_zhonglou',
        fimFlag: 'zhonglou:liushifu',
        distintaDoDe: true,
        producao: {
          A1: '师傅，我去鼓楼。',
          A2: '师傅，我去鼓楼，谢谢。',
          B1: '师傅，我去鼓楼。',
        },
      },
      {
        challengeId: 'xian-bangmang',
        npc: 'fangli',
        node: 'fangli_bangmang',
        fimFlag: 'bangmang:fangli',
        distintaDoDe: true,
        producao: {
          A1: '何姐怎么了？她不舒服吗？',
          A2: '何姐怎么了？她不舒服吗？',
          B1: '何姐怎么了？她不舒服吗？我要去看看她。',
        },
      },
      {
        challengeId: 'xian-lazi',
        npc: 'sujing',
        node: 'sujing_lazi',
        fimFlag: 'lazi:sujing',
        distintaDoDe: true,
        producao: {
          A1: '太贵了，能不能便宜一点儿？',
          A2: '辣子和牛肉太贵了，请便宜一点儿！',
          B1: '这辣子和牛肉太贵了，能少一点儿吗？',
        },
      },
      {
        challengeId: 'xian-ditu',
        npc: 'aqiang',
        node: 'aqiang_ditu',
        fimFlag: 'ditu:aqiang',
        distintaDoDe: true,
        producao: {
          A1: '我喜欢大鼓，也会说一点儿中文。',
          A2: '我会说一点儿中文，也很喜欢皮影。',
          B1: '我会说一点儿中文，也很喜欢大鼓，但不会用刻刀。',
        },
      },
      {
        challengeId: 'xian-jiaren',
        npc: 'sujing',
        node: 'sujing_jiaren',
        fimFlag: 'jiaren:recado',
        distintaDoDe: true,
        producao: {
          A1: '喂，请他给我打电话。',
          A2: '喂，请他给我打电话，谢谢。',
          B1: '喂，请他给我打电话。',
        },
      },
      {
        challengeId: 'xian-meitian',
        npc: 'aqiang',
        node: 'aqiang_meitian',
        fimFlag: 'meitian:aqiang',
        distintaDoDe: true,
        producao: {
          A1: '我每天七点起床。',
          A2: '我早上七点起床。',
          B1: '我每天七点起床，坐地铁来打鼓。',
        },
      },
    ]

    for (const lv of LEVELS) {
      for (const d of DESAFIOS_XIAN) {
        for (const nid of [d.contexto.no, ...(d.contexto.nos ?? [])]) {
          const gNode = newGame(xian, xianMapa, lv, { now: 1500 }, rpg)
          openDialogNode(gNode, nid, d.contexto.npc)
          expect(activeChallenge(gNode)?.id, `${lv}/${nid}`).toBe(d.id)
        }
      }

      for (const c of cenarios) {
        const g = newGame(xian, xianMapa, lv, { now: 2000 }, rpg)
        openDialogNode(g, c.node, c.npc)
        expect(activeChallenge(g)?.id, `${lv}/${c.node}`).toBe(c.challengeId)
        if (c.distintaDoDe) {
          const visibleDe = visibleChoices(g).map(ch => ch.de)
          expect(visibleDe, `${lv}/${c.node} produção distinta do de visível`).not.toContain(c.producao[lv])
        }

        const matched = sayFree(g, c.producao[lv], 'fala')
        expect(matched?.ok, `${lv}/${c.node} sayFree`).toBe(true)
        for (let i = 0; i < 5; i++) step(g, 1 / 30)
        expect(g.state.flags).toContain(c.fimFlag)
        const ev = g.state.evidence.find(e => e.challengeId === c.challengeId && e.producaoPropria)
        expect(ev, `${lv}/${c.node} evidência de produção própria`).toBeDefined()
        expect(ev!.lang).toBe('zh')
      }
    }

    // 4. Também cobre os nós secundários (`nos`) e conclusão via `choose` encerrando os storylets em npcProgress.
    const gFim = newGame(xian, xianMapa, 'A2', { now: 3000 }, rpg)
    gFim.state.flags.push(
      'xiaoyun:beiyuanmen',
      'laoma:paomo',
      'liushifu:chuzuche',
      'fangli:shouji',
      'laobai:roujiamo',
      'yangayi:piying',
      'sujing:kuaidi',
      'aqiang:dagu',
    )
    for (const [node, npc, expectedId] of [
      ['hejie_qingzhensi', 'hejie', 'xian-qingzhensi'],
      ['liushifu_qingzhensi', 'liushifu', 'xian-qingzhensi'],
      ['laozhou_liangpi', 'laozhou', 'xian-liangpi'],
      ['fangli_liangpi', 'fangli', 'xian-liangpi'],
      ['laozhou_zhonglou', 'laozhou', 'xian-zhonglou'],
      ['aqiang_zhonglou', 'aqiang', 'xian-zhonglou'],
      ['hejie_bangmang', 'hejie', 'xian-bangmang'],
      ['sujing_bangmang', 'sujing', 'xian-bangmang'],
      ['hejie_lazi', 'hejie', 'xian-lazi'],
      ['fangli_lazi', 'fangli', 'xian-lazi'],
      ['laozhou_ditu', 'laozhou', 'xian-ditu'],
      ['liushifu_ditu', 'liushifu', 'xian-ditu'],
      ['fangli_jiaren', 'fangli', 'xian-jiaren'],
      ['liushifu_jiaren', 'liushifu', 'xian-jiaren'],
      ['laozhou_meitian', 'laozhou', 'xian-meitian'],
      ['hejie_meitian', 'hejie', 'xian-meitian'],
    ] as const) {
      openDialogNode(gFim, node, npc)
      expect(activeChallenge(gFim)?.id, node).toBe(expectedId)
      const okChoice = visibleChoices(gFim).find(ch => ch.ok && !ch.info)!
      choose(gFim, okChoice)
      for (let i = 0; i < 5; i++) step(gFim, 1 / 30)
    }
    expect(gFim.state.flags).toEqual(
      expect.arrayContaining([
        'qingzhensi:liushifu',
        'liangpi:fangli',
        'zhonglou:aqiang',
        'bangmang:sujing',
        'lazi:fangli',
        'ditu:liushifu',
        'jiaren:liushifu',
        'meitian:hejie',
      ]),
    )
    expect(npcProgress(gFim.state, xian, 'aqiang').done).toBe(true)
    expect(npcProgress(gFim.state, xian, 'aqiang').activeStorylet).toBeNull()
    expect(npcProgress(gFim.state, xian, 'sujing').done).toBe(true)
    expect(npcProgress(gFim.state, xian, 'sujing').activeStorylet).toBeNull()
    expect(npcProgress(gFim.state, xian, 'liushifu').done).toBe(true)
    expect(npcProgress(gFim.state, xian, 'liushifu').activeStorylet).toBeNull()
    expect(npcProgress(gFim.state, xian, 'fangli').done).toBe(true)
    expect(npcProgress(gFim.state, xian, 'fangli').activeStorylet).toBeNull()
  })
})
