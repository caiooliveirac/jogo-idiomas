// Issues #926 (0 → 2), #965 (2 → 4), #978 (4 → 6) e #985 (6 → 8 de 8): desafios pedagógicos com situação em Kyoto · rua do templo.
// Valida contrato versionado (`CHALLENGE_SCHEMA`), honestidade de modalidade (sem escuta sem .mp3),
// ancoragem real nos fios `michi`, `shiki`, `aji`, `omiyage`, `shigoto`, `genki`, `kara` e `matsuri` em A1/A2/B1, currículo `ja`,
// `vocabAlvo` no lexicon, storylets correspondentes, `QUESTS` global, previsão (`forecast`), `npcProgress`,
// `activeChallenge`, produção própria (`sayFree` / `choose`) e preservação dos capítulos existentes dos moradores.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { QUESTS } from '../content/desafios.ts'
import { DESAFIOS_KYOTO, QUESTS_KYOTO } from '../content/kyoto-desafios.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { kyoto } from '../content/kyoto.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { activeChallenge, choose, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { medir } from './metas.ts'
import { CHALLENGE_SCHEMA, canPlayQuest, forecast, validateChallenge } from './pedagogia.ts'
import { npcProgress, resolveNpcNode, resolveNpcStorylet } from './storylets.ts'
import { LEVELS, type Level } from './types.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { validateStoryletWorld } from './validar-storylets.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe('Kyoto · rua do templo: desafios pedagógicos com situação (6 → 8)', () => {
  it('expõe exatamente 8 desafios e bate a meta desafios === 8 em medir()', () => {
    expect(DESAFIOS_KYOTO).toHaveLength(8)
    expect(QUESTS_KYOTO).toHaveLength(8)
    expect(kyoto.challenges).toHaveLength(8)
    expect(kyoto.challenges?.map(c => c.id)).toEqual([
      'kyoto-michi',
      'kyoto-shiki',
      'kyoto-aji',
      'kyoto-omiyage',
      'kyoto-shigoto',
      'kyoto-genki',
      'kyoto-kara',
      'kyoto-matsuri',
    ])
    expect(DESAFIOS_KYOTO.filter(d => d.modalidade === 'fala-livre')).toHaveLength(4)
    expect(DESAFIOS_KYOTO.filter(d => d.modalidade === 'leitura-identificar')).toHaveLength(4)
    expect(medir(kyotoMapa, kyoto).desafios).toBe(8)
  })

  it('valida schema versionado, lang ja, porNivel distinto em A1/A2/B1 e zero bloqueio por nível', () => {
    for (const d of DESAFIOS_KYOTO) {
      expect(d.v).toBe(CHALLENGE_SCHEMA)
      expect(d.lang).toBe('ja')
      expect(validateChallenge(d)).toEqual({ ok: true, erros: [] })
      expect(Object.keys(d.porNivel).sort()).toEqual(['A1', 'A2', 'B1'])
      expect(new Set(LEVELS.map(l => d.porNivel[l].suporte.trim())).size).toBe(3)
      expect(new Set(LEVELS.map(l => d.porNivel[l].complexidade.trim())).size).toBe(3)
      expect(d.evidencia.demonstrado.trim().length).toBeGreaterThan(10)
      expect(d.evidencia.exposicao?.trim().length ?? 0).toBeGreaterThan(10)
      const totalOp = Object.values(d.oportunidades ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      expect(totalOp, d.id).toBeGreaterThan(0)
    }

    for (const q of QUESTS_KYOTO) {
      expect(q.v).toBe(CHALLENGE_SCHEMA)
      expect(q.city).toBe('kyoto')
      expect(q.lang).toBe('ja')
      expect(q.bloqueadaPorNivel).toBe(false)
      expect(QUESTS.some(g => g.id === q.id)).toBe(true)
      for (const lv of LEVELS) {
        expect(canPlayQuest(q, undefined, lv)).toEqual({ allowed: true })
        const fc = forecast(q, lv)
        expect(fc.bloqueada).toBe(false)
        expect(fc.lang).toBe('ja')
        expect(fc.totalOportunidades).toBeGreaterThan(0)
        expect(fc.porSkill.escuta).toBe(0)
        expect(fc.desafios).toHaveLength(1)
      }
    }
  })

  it('honestidade de modalidade: nenhum desafio ou storylet declara escuta sem cobertura de .mp3', () => {
    for (const d of DESAFIOS_KYOTO) {
      expect(d.modalidade, d.id).not.toBe('escuta-identificar')
      expect(d.skill, d.id).not.toBe('escuta')
      expect(d.skillsSecundarias ?? [], d.id).not.toContain('escuta')
      expect(d.oportunidades?.escuta ?? 0, d.id).toBe(0)
    }
    expect(kyoto.storylets).toHaveLength(8)
    for (const st of kyoto.storylets ?? []) {
      expect(st.skills ?? [], st.id).not.toContain('escuta')
    }
  })

  it('ancoragem real: nós existem em A1/A2/B1 com currículo ja válido, vocabAlvo no lexicon e storylets casam challengeId/npcId', () => {
    const curriculoJaIds = new Set(CURRICULOS.ja.itens.map(i => i.id))
    const lexiconForms = new Set(kyoto.lexicon.map(w => w.de))

    for (const d of DESAFIOS_KYOTO) {
      const nos = [d.contexto.no, ...(d.contexto.nos ?? [])]
      expect(nos.length, d.id).toBe(3)
      for (const lv of LEVELS) {
        for (const nid of nos) {
          const node = kyoto.dialog[lv][nid]
          expect(node, `${lv}/${nid}`).toBeDefined()
          expect(node.curriculo?.length ?? 0, `${lv}/${nid} curriculo`).toBeGreaterThan(0)
          for (const cid of node.curriculo ?? []) {
            expect(curriculoJaIds.has(cid), `${lv}/${nid} item inválido ${cid}`).toBe(true)
          }
        }
      }
      expect(d.vocabAlvo?.length ?? 0, d.id).toBeGreaterThan(0)
      for (const termo of d.vocabAlvo ?? []) {
        expect(lexiconForms.has(termo), `${d.id} vocabAlvo ausente no lexicon: ${termo}`).toBe(true)
      }
      const st = (kyoto.storylets ?? []).find(s => s.challengeId === d.id)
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
    // 1. Início da cidade preserva capítulos base dos NPCs (`ren_oi`, `aoi_hobby`, `daiki_menu`, `sato_loja`,
    // `sakura_oi`, `sora_aviso`) sem atropelo dos storylets.
    const g0 = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 }, rpg)
    expect(resolveNpcNode(g0.state, kyoto, 'ren')).toBe('ren_oi')
    expect(resolveNpcNode(g0.state, kyoto, 'aoi')).toBe('aoi_hobby')
    expect(resolveNpcNode(g0.state, kyoto, 'daiki')).toBe('daiki_menu')
    expect(resolveNpcNode(g0.state, kyoto, 'sato')).toBe('sato_loja')
    expect(resolveNpcNode(g0.state, kyoto, 'sakura')).toBe('sakura_oi')
    expect(resolveNpcNode(g0.state, kyoto, 'sora')).toBe('sora_aviso')
    expect(resolveNpcStorylet(g0.state, kyoto, 'ren')).toBeNull()
    expect(resolveNpcStorylet(g0.state, kyoto, 'aoi')).toBeNull()
    expect(resolveNpcStorylet(g0.state, kyoto, 'daiki')).toBeNull()
    expect(resolveNpcStorylet(g0.state, kyoto, 'sato')).toBeNull()
    expect(resolveNpcStorylet(g0.state, kyoto, 'sakura')).toBeNull()
    expect(resolveNpcStorylet(g0.state, kyoto, 'sora')).toBeNull()

    // 1b. Capítulos anteriores em `daiki` (`daiki_matsuri`), `sato` (`sato_michi`), `sakura` (`sakura_kara`),
    // `ren` (`ren_michi`) e `sora` (`sora_matsuri`) não são atropelados pelos storylets posteriores quando
    // seus gatilhos anteriores estão ativos. Na `sakura`, com `sakura:l02` sem `kara:sakura`, o storylet
    // ativo é `sakura-kara` (e nunca `sakura-genki`); no `sora`, com `sora:l12`, abre `sora-matsuri`.
    const gPrio = newGame(kyoto, kyotoMapa, 'A1', { now: 1200 }, rpg)
    gPrio.state.flags.push('daiki:l06', 'matsuri:sora', 'sato:loja', 'michi:ren', 'sakura:l02')
    expect(resolveNpcNode(gPrio.state, kyoto, 'daiki')).toBe('daiki_matsuri')
    expect(resolveNpcNode(gPrio.state, kyoto, 'sato')).toBe('sato_michi')
    expect(resolveNpcNode(gPrio.state, kyoto, 'sakura')).toBe('sakura_kara')
    expect(resolveNpcStorylet(gPrio.state, kyoto, 'sakura')?.id).toBe('sakura-kara')
    expect(resolveNpcStorylet(gPrio.state, kyoto, 'sakura')?.id).not.toBe('sakura-genki')
    expect(npcProgress(gPrio.state, kyoto, 'sakura').activeStorylet?.id).toBe('sakura-kara')

    const gPrioSora = newGame(kyoto, kyotoMapa, 'A1', { now: 1250 }, rpg)
    gPrioSora.state.flags.push('sora:l12', 'shigoto:ren')
    expect(resolveNpcNode(gPrioSora.state, kyoto, 'sora')).toBe('sora_matsuri')
    expect(resolveNpcStorylet(gPrioSora.state, kyoto, 'sora')?.id).toBe('sora-matsuri')
    expect(npcProgress(gPrioSora.state, kyoto, 'sora').activeStorylet?.id).toBe('sora-matsuri')

    // 2. Depois das flags de abertura (`ren:kanna`, `aoi:l11`, `daiki:l06`, `sato:loja`, `sakura:l02`, `sora:l12`),
    // os 6 moradores iniciais avançam para os nós dos fios e seus storylets ficam ativos em `npcProgress`
    // (com `ren` ainda em `ren-michi` antes de `michi:ren` e `sakura` em `sakura-kara` antes de `kara:sakura`).
    g0.state.flags.push('ren:kanna', 'aoi:l11', 'daiki:l06', 'sato:loja', 'sakura:l02', 'sora:l12')
    expect(resolveNpcNode(g0.state, kyoto, 'ren')).toBe('ren_michi')
    expect(resolveNpcNode(g0.state, kyoto, 'aoi')).toBe('aoi_shiki')
    expect(resolveNpcNode(g0.state, kyoto, 'daiki')).toBe('daiki_aji')
    expect(resolveNpcNode(g0.state, kyoto, 'sato')).toBe('sato_omiyage')
    expect(resolveNpcNode(g0.state, kyoto, 'sakura')).toBe('sakura_kara')
    expect(resolveNpcNode(g0.state, kyoto, 'sora')).toBe('sora_matsuri')
    expect(npcProgress(g0.state, kyoto, 'ren').activeStorylet?.id).toBe('ren-michi')
    expect(npcProgress(g0.state, kyoto, 'aoi').activeStorylet?.id).toBe('aoi-shiki')
    expect(npcProgress(g0.state, kyoto, 'daiki').activeStorylet?.id).toBe('daiki-aji')
    expect(npcProgress(g0.state, kyoto, 'sato').activeStorylet?.id).toBe('sato-omiyage')
    expect(npcProgress(g0.state, kyoto, 'sakura').activeStorylet?.id).toBe('sakura-kara')
    expect(npcProgress(g0.state, kyoto, 'sora').activeStorylet?.id).toBe('sora-matsuri')

    // 2b. Após concluir o capítulo anterior (`michi:ren` em `ren`; `sakura:l02` + `kara:sakura` em `sakura`),
    // `ren` avança para `ren_shigoto` / `ren-shigoto` e `sakura` avança para `sakura_genki` / `sakura-genki`.
    const gLote3 = newGame(kyoto, kyotoMapa, 'A1', { now: 1300 }, rpg)
    gLote3.state.flags.push('ren:kanna', 'michi:ren', 'sakura:l02', 'kara:sakura')
    expect(resolveNpcNode(gLote3.state, kyoto, 'ren')).toBe('ren_shigoto')
    expect(resolveNpcNode(gLote3.state, kyoto, 'sakura')).toBe('sakura_genki')
    expect(npcProgress(gLote3.state, kyoto, 'ren').activeStorylet?.id).toBe('ren-shigoto')
    expect(npcProgress(gLote3.state, kyoto, 'sakura').activeStorylet?.id).toBe('sakura-genki')

    // 3. Abrir cada um dos 24 nós dos 8 desafios associa o `activeChallenge` correspondente nos 3 níveis
    // e aceita produção própria (`sayFree`) distinta do `de` visível registrando evidência em `ja`.
    const cenarios: Array<{
      challengeId: string
      npc: string
      node: string
      fimFlag: string
      producao: Record<Level, string>
    }> = [
      {
        challengeId: 'kyoto-michi',
        npc: 'ren',
        node: 'ren_michi',
        fimFlag: 'michi:ren',
        producao: {
          A1: 'かんなのつかいかたをおしえてもらえませんか？',
          A2: 'よみかたをおしえてもらえませんか？',
          B1: 'この道具の使い方を教えてもらえませんか？',
        },
      },
      {
        challengeId: 'kyoto-shiki',
        npc: 'aoi',
        node: 'aoi_shiki',
        fimFlag: 'shiki:aoi',
        producao: {
          A1: 'しゅみはしゃしんをとることです。',
          A2: 'おてらをみるのがすきです。',
          B1: '写真を撮るのが大好きです。',
        },
      },
      {
        challengeId: 'kyoto-aji',
        npc: 'daiki',
        node: 'daiki_aji',
        fimFlag: 'aji:daiki',
        producao: {
          A1: 'にくのほうがいいです。かっていきます。',
          A2: 'さかなのほうがいいです。かっていきます。',
          B1: 'だんごのほうがいいです。もっていきます。',
        },
      },
      {
        challengeId: 'kyoto-omiyage',
        npc: 'sato',
        node: 'sato_omiyage',
        fimFlag: 'omiyage:sato',
        producao: {
          A1: 'ほんがいいとおもいます。あおいさんにあげます。',
          A2: 'きょうとのほんがいいとおもいます。',
          B1: 'あおいさんには京都の本がいいと思います。プレゼントします。',
        },
      },
      {
        challengeId: 'kyoto-shigoto',
        npc: 'ren',
        node: 'ren_shigoto',
        fimFlag: 'shigoto:ren',
        producao: {
          A1: 'すみません、せんぷうきがうごかないんですが。',
          A2: 'でんきをつけると、おとがします。うごかないんですが。',
          B1: '扇風機が動かないんですが、見てもらえますか？',
        },
      },
      {
        challengeId: 'kyoto-genki',
        npc: 'sakura',
        node: 'sakura_genki',
        fimFlag: 'genki:sakura',
        producao: {
          A1: 'あたまがいたいです。すこしねつがあるんです。',
          A2: 'すこしねつがあります。くすりがいるんです。',
          B1: '少し熱があります。おちゃをもらえますか？',
        },
      },
      {
        challengeId: 'kyoto-kara',
        npc: 'sakura',
        node: 'sakura_kara',
        fimFlag: 'kara:sakura',
        producao: {
          A1: 'ブラジルからきました。',
          A2: 'ブラジルから来ましたよ。',
          B1: 'ごしゅっしんは、どちらですか？',
        },
      },
      {
        challengeId: 'kyoto-matsuri',
        npc: 'sora',
        node: 'sora_matsuri',
        fimFlag: 'matsuri:sora',
        producao: {
          A1: 'いちじはどうですか？',
          A2: '1時にお寺ですね。',
          B1: 'あついですね。いちじにおてらで、あいましょう。',
        },
      },
    ]

    for (const lv of LEVELS) {
      for (const d of DESAFIOS_KYOTO) {
        for (const nid of [d.contexto.no, ...(d.contexto.nos ?? [])]) {
          const gNode = newGame(kyoto, kyotoMapa, lv, { now: 1500 }, rpg)
          openDialogNode(gNode, nid, d.contexto.npc)
          expect(activeChallenge(gNode)?.id, `${lv}/${nid}`).toBe(d.id)
        }
      }

      for (const c of cenarios) {
        const g = newGame(kyoto, kyotoMapa, lv, { now: 2000 }, rpg)
        openDialogNode(g, c.node, c.npc)
        expect(activeChallenge(g)?.id, `${lv}/${c.node}`).toBe(c.challengeId)
        const visibleDe = visibleChoices(g).map(ch => ch.de)
        expect(visibleDe, `${lv}/${c.node} produção distinta do de visível`).not.toContain(c.producao[lv])

        const matched = sayFree(g, c.producao[lv], 'fala')
        expect(matched?.ok, `${lv}/${c.node} sayFree`).toBe(true)
        for (let i = 0; i < 5; i++) step(g, 1 / 30)
        expect(g.state.flags).toContain(c.fimFlag)
        const ev = g.state.evidence.find(e => e.challengeId === c.challengeId && e.producaoPropria)
        expect(ev, `${lv}/${c.node} evidência de produção própria`).toBeDefined()
        expect(ev!.lang).toBe('ja')
      }
    }

    // 4. Concluir todos os nós via `choose` fecha os 8 fios e encerra os 8 storylets em `npcProgress`.
    const gFim = newGame(kyoto, kyotoMapa, 'A2', { now: 3000 }, rpg)
    gFim.state.flags.push('ren:kanna', 'aoi:l11', 'daiki:l06', 'sato:loja', 'sakura:l02', 'sora:l12')
    for (const [node, npc, expectedId] of [
      ['ren_michi', 'ren', 'kyoto-michi'],
      ['sato_michi', 'sato', 'kyoto-michi'],
      ['naoko_michi', 'naoko', 'kyoto-michi'],
      ['aoi_shiki', 'aoi', 'kyoto-shiki'],
      ['yamada_shiki', 'yamada', 'kyoto-shiki'],
      ['mika_shiki', 'mika', 'kyoto-shiki'],
      ['daiki_aji', 'daiki', 'kyoto-aji'],
      ['kenji_aji', 'kenji', 'kyoto-aji'],
      ['yuki_aji', 'yuki', 'kyoto-aji'],
      ['sato_omiyage', 'sato', 'kyoto-omiyage'],
      ['sota_omiyage', 'sota', 'kyoto-omiyage'],
      ['aoi_omiyage', 'aoi', 'kyoto-omiyage'],
      ['ren_shigoto', 'ren', 'kyoto-shigoto'],
      ['sora_shigoto', 'sora', 'kyoto-shigoto'],
      ['yamada_shigoto', 'yamada', 'kyoto-shigoto'],
      ['sakura_kara', 'sakura', 'kyoto-kara'],
      ['yuki_kara', 'yuki', 'kyoto-kara'],
      ['sota_kara', 'sota', 'kyoto-kara'],
      ['sakura_genki', 'sakura', 'kyoto-genki'],
      ['naoko_genki', 'naoko', 'kyoto-genki'],
      ['mika_genki', 'mika', 'kyoto-genki'],
      ['sora_matsuri', 'sora', 'kyoto-matsuri'],
      ['daiki_matsuri', 'daiki', 'kyoto-matsuri'],
      ['kenji_matsuri', 'kenji', 'kyoto-matsuri'],
    ] as const) {
      openDialogNode(gFim, node, npc)
      expect(activeChallenge(gFim)?.id, node).toBe(expectedId)
      const okChoice = visibleChoices(gFim).find(ch => ch.ok && !ch.info)!
      choose(gFim, okChoice)
      for (let i = 0; i < 5; i++) step(gFim, 1 / 30)
    }
    expect(gFim.state.flags).toEqual(
      expect.arrayContaining([
        'michi:ren', 'michi:sato', 'michi:naoko',
        'shiki:aoi', 'shiki:yamada', 'shiki:mika',
        'aji:daiki', 'aji:kenji', 'aji:yuki',
        'omiyage:sato', 'omiyage:sota', 'omiyage:aoi',
        'shigoto:ren', 'shigoto:sora', 'shigoto:yamada',
        'kara:sakura', 'kara:yuki', 'kara:sota',
        'genki:sakura', 'genki:naoko', 'genki:mika',
        'matsuri:sora', 'matsuri:daiki', 'matsuri:kenji',
      ]),
    )
    for (const npc of ['ren', 'aoi', 'daiki', 'sato', 'sakura', 'sora'] as const) {
      expect(npcProgress(gFim.state, kyoto, npc).done, npc).toBe(true)
      expect(npcProgress(gFim.state, kyoto, npc).activeStorylet, npc).toBeNull()
    }
  })
})
