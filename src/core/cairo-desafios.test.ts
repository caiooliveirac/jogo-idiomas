// Issues #986 (0 → 2), #1038 (2 → 4), #1048 (4 → 6) e #1053 (6 → 8 de 8): desafios pedagógicos com situação em Cairo · Shari' al-Muizz.
// Valida contrato versionado (`CHALLENGE_SCHEMA`), honestidade de modalidade (sem escuta sem .mp3 do Cairo),
// ancoragem real nos 8 fios (`fanus`, `dikka`, `roshitta`, `kora`, `balah`, `tilifon`, `dawa`, `mahatta`) em A1/A2/B1, currículo `arz`,
// `vocabAlvo` no lexicon, storylets correspondentes, `QUESTS` global, previsão (`forecast`), `npcProgress`,
// `activeChallenge`, produção própria (`sayFree` / `choose`) e preservação dos capítulos existentes dos moradores.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DESAFIOS_CAIRO, QUESTS_CAIRO } from '../content/cairo-desafios.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { activeChallenge, choose, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { faltas, medir } from './metas.ts'
import { CHALLENGE_SCHEMA, canPlayQuest, forecast, validateChallenge } from './pedagogia.ts'
import { npcProgress, resolveNpcNode, resolveNpcStorylet } from './storylets.ts'
import { LEVELS, type Level } from './types.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { validateStoryletWorld } from './validar-storylets.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe("Cairo · Shari' al-Muizz: desafios pedagógicos com situação (6 → 8, meta final)", () => {
  it('expõe exatamente 8 desafios, bate a meta desafios === 8 em medir() e fecha o eixo em faltas()', () => {
    expect(DESAFIOS_CAIRO).toHaveLength(8)
    expect(QUESTS_CAIRO).toHaveLength(8)
    expect(cairo.challenges).toHaveLength(8)
    expect(cairo.challenges?.map(c => c.id)).toEqual([
      'cairo-fanus', 'cairo-dikka', 'cairo-roshitta', 'cairo-kora',
      'cairo-balah', 'cairo-tilifon', 'cairo-dawa', 'cairo-mahatta',
    ])
    expect(cairo.storylets).toHaveLength(8)
    expect(cairo.storylets?.map(s => s.id)).toEqual([
      'amira-fanus', 'hoda-dikka', 'zeinab-roshitta', 'omar-kora',
      'zeinab-balah', 'omar-tilifon', 'amira-dawa', 'zeinab-mahatta',
    ])
    const medida = medir(cairoMapa, cairo)
    expect(medida.desafios).toBe(8)
    expect(faltas('cairo', cairo.name, medida).some(item => item.id.startsWith('cairo-desafios-'))).toBe(false)
  })

  it('valida schema versionado, lang arz, porNivel distinto em A1/A2/B1 e zero bloqueio por nível', () => {
    expect(DESAFIOS_CAIRO[0]).toMatchObject({
      id: 'cairo-fanus',
      modalidade: 'fala-livre',
      skill: 'fala',
      evidencia: { exigeProducao: true },
    })
    expect(DESAFIOS_CAIRO[1]).toMatchObject({
      id: 'cairo-dikka',
      modalidade: 'leitura-identificar',
      skill: 'leitura',
      evidencia: { exigeProducao: false },
    })
    expect(DESAFIOS_CAIRO[2]).toMatchObject({
      id: 'cairo-roshitta',
      modalidade: 'leitura-identificar',
      skill: 'leitura',
      evidencia: { exigeProducao: false },
    })
    expect(DESAFIOS_CAIRO[3]).toMatchObject({
      id: 'cairo-kora',
      modalidade: 'fala-livre',
      skill: 'fala',
      evidencia: { exigeProducao: true },
    })
    expect(DESAFIOS_CAIRO[4]).toMatchObject({
      id: 'cairo-balah',
      modalidade: 'fala-livre',
      skill: 'fala',
      evidencia: { exigeProducao: true },
    })
    expect(DESAFIOS_CAIRO[5]).toMatchObject({
      id: 'cairo-tilifon',
      modalidade: 'leitura-identificar',
      skill: 'leitura',
      evidencia: { exigeProducao: false },
    })
    expect(DESAFIOS_CAIRO[6]).toMatchObject({
      id: 'cairo-dawa',
      modalidade: 'leitura-identificar',
      skill: 'leitura',
      evidencia: { exigeProducao: false },
    })
    expect(DESAFIOS_CAIRO[7]).toMatchObject({
      id: 'cairo-mahatta',
      modalidade: 'fala-livre',
      skill: 'fala',
      evidencia: { exigeProducao: true },
    })

    for (const d of DESAFIOS_CAIRO) {
      expect(d.v).toBe(CHALLENGE_SCHEMA)
      expect(d.lang).toBe('arz')
      expect(validateChallenge(d)).toEqual({ ok: true, erros: [] })
      expect(Object.keys(d.porNivel).sort()).toEqual(['A1', 'A2', 'B1'])
      expect(new Set(LEVELS.map(l => d.porNivel[l].suporte.trim())).size).toBe(3)
      expect(new Set(LEVELS.map(l => d.porNivel[l].complexidade.trim())).size).toBe(3)
      expect(d.evidencia.demonstrado.trim().length).toBeGreaterThan(10)
      expect(d.evidencia.exposicao?.trim().length ?? 0).toBeGreaterThan(10)
      const totalOp = Object.values(d.oportunidades ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      expect(totalOp, d.id).toBeGreaterThan(0)
    }

    for (const q of QUESTS_CAIRO) {
      expect(q.v).toBe(CHALLENGE_SCHEMA)
      expect(q.city).toBe('cairo')
      expect(q.lang).toBe('arz')
      expect(q.bloqueadaPorNivel).toBe(false)
      expect(QUESTS.some(g => g.id === q.id)).toBe(true)
      for (const lv of LEVELS) {
        expect(canPlayQuest(q, undefined, lv)).toEqual({ allowed: true })
        const fc = forecast(q, lv)
        expect(fc.bloqueada).toBe(false)
        expect(fc.lang).toBe('arz')
        expect(fc.totalOportunidades).toBeGreaterThan(0)
        expect(fc.porSkill.escuta).toBe(0)
        expect(fc.desafios).toHaveLength(1)
      }
    }
  })

  it('honestidade de modalidade: nenhum desafio ou storylet declara escuta sem cobertura de .mp3 do Cairo', () => {
    const manifestCairo = JSON.parse(
      readFileSync(join(process.cwd(), 'public/voz/manifest/cairo.json'), 'utf8'),
    ) as { clips: Array<{ file: string }> }
    const fisicos = new Set(mp3())
    const cairoMp3 = manifestCairo.clips.filter(c => fisicos.has(c.file))
    expect(cairoMp3).toHaveLength(0)

    for (const d of DESAFIOS_CAIRO) {
      expect(d.modalidade, d.id).not.toBe('escuta-identificar')
      expect(d.skill, d.id).not.toBe('escuta')
      expect(d.skillsSecundarias ?? [], d.id).not.toContain('escuta')
      expect(d.oportunidades?.escuta ?? 0, d.id).toBe(0)
    }
    expect(cairo.storylets).toHaveLength(8)
    for (const st of cairo.storylets ?? []) {
      expect(st.skills ?? [], st.id).not.toContain('escuta')
    }
  })

  it('ancoragem real: os 24 nós existem em A1/A2/B1 com currículo arz válido, vocabAlvo no lexicon e storylets casam challengeId/npcId', () => {
    const curriculoArzIds = new Set(CURRICULOS.arz.itens.map(i => i.id))
    const lexiconForms = new Set(cairo.lexicon.map(w => w.de))

    for (const d of DESAFIOS_CAIRO) {
      const nos = [d.contexto.no, ...(d.contexto.nos ?? [])]
      expect(nos.length, d.id).toBe(3)
      for (const lv of LEVELS) {
        for (const nid of nos) {
          const node = cairo.dialog[lv][nid]
          expect(node, `${lv}/${nid}`).toBeDefined()
          expect(node.curriculo?.length ?? 0, `${lv}/${nid} curriculo`).toBeGreaterThan(0)
          for (const cid of node.curriculo ?? []) {
            expect(curriculoArzIds.has(cid), `${lv}/${nid} item inválido ${cid}`).toBe(true)
          }
        }
      }
      expect(d.vocabAlvo?.length ?? 0, d.id).toBeGreaterThan(0)
      for (const termo of d.vocabAlvo ?? []) {
        expect(lexiconForms.has(termo), `${d.id} vocabAlvo ausente no lexicon: ${termo}`).toBe(true)
      }
      const st = (cairo.storylets ?? []).find(s => s.challengeId === d.id)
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

  it('caminho real no motor: capítulos preservados, activeChallenge, npcProgress, produção própria (sayFree) e conclusão', () => {
    // 1. Início da cidade preserva capítulos base (`amira_oda`, `hoda_kushari`, `zeinab_sabil`, `omar_taksi`) sem atropelo dos storylets.
    const g0 = newGame(cairo, cairoMapa, 'A1', { now: 1000 }, rpg)
    expect(resolveNpcNode(g0.state, cairo, 'amira')).toBe('amira_oda')
    expect(resolveNpcNode(g0.state, cairo, 'hoda')).toBe('hoda_kushari')
    expect(resolveNpcNode(g0.state, cairo, 'zeinab')).toBe('zeinab_sabil')
    expect(resolveNpcNode(g0.state, cairo, 'omar')).toBe('omar_taksi')
    expect(resolveNpcStorylet(g0.state, cairo, 'amira')).toBeNull()
    expect(resolveNpcStorylet(g0.state, cairo, 'hoda')).toBeNull()
    expect(resolveNpcStorylet(g0.state, cairo, 'zeinab')).toBeNull()
    expect(resolveNpcStorylet(g0.state, cairo, 'omar')).toBeNull()

    // 1b. Capítulos prioritários já declarados em `amira`, `hoda`, `zeinab` e `omar` não são atropelados quando seus gatilhos estão ativos.
    const gPrio = newGame(cairo, cairoMapa, 'A1', { now: 1200 }, rpg)
    gPrio.state.flags.push('amira:oda', 'dikka:omar', 'hoda:kushari', 'fanus:amira')
    expect(resolveNpcNode(gPrio.state, cairo, 'amira')).toBe('amira_dikka')
    expect(resolveNpcNode(gPrio.state, cairo, 'hoda')).toBe('hoda_fanus')

    const gPrioRoshittaHoda = newGame(cairo, cairoMapa, 'A1', { now: 1250 }, rpg)
    gPrioRoshittaHoda.state.flags.push('hoda:kushari', 'roshitta:zeinab')
    expect(resolveNpcNode(gPrioRoshittaHoda.state, cairo, 'hoda')).toBe('hoda_roshitta')

    const gPrioRoshittaAmira = newGame(cairo, cairoMapa, 'A1', { now: 1260 }, rpg)
    gPrioRoshittaAmira.state.flags.push('amira:oda', 'roshitta:hoda')
    expect(resolveNpcNode(gPrioRoshittaAmira.state, cairo, 'amira')).toBe('amira_roshitta')

    const gPrioZeinabKora = newGame(cairo, cairoMapa, 'A1', { now: 1270 }, rpg)
    gPrioZeinabKora.state.flags.push('zeinab:sabil', 'kora:omar')
    expect(resolveNpcNode(gPrioZeinabKora.state, cairo, 'zeinab')).toBe('zeinab_kora')

    const gPrioOmarFanus = newGame(cairo, cairoMapa, 'A1', { now: 1280 }, rpg)
    gPrioOmarFanus.state.flags.push('omar:taksi', 'fanus:hoda')
    expect(resolveNpcNode(gPrioOmarFanus.state, cairo, 'omar')).toBe('omar_fanus')

    const gPrioOmarDikka = newGame(cairo, cairoMapa, 'A1', { now: 1290 }, rpg)
    gPrioOmarDikka.state.flags.push('omar:taksi', 'dikka:hoda')
    expect(resolveNpcNode(gPrioOmarDikka.state, cairo, 'omar')).toBe('omar_dikka')

    const gPrioAmiraBalah = newGame(cairo, cairoMapa, 'A1', { now: 1292 }, rpg)
    gPrioAmiraBalah.state.flags.push('amira:oda', 'fanus:amira', 'balah:zeinab')
    expect(resolveNpcNode(gPrioAmiraBalah.state, cairo, 'amira')).toBe('amira_balah')

    const gPrioOmarBalah = newGame(cairo, cairoMapa, 'A1', { now: 1294 }, rpg)
    gPrioOmarBalah.state.flags.push('omar:taksi', 'kora:omar', 'balah:amira', 'karim:raqam')
    expect(resolveNpcNode(gPrioOmarBalah.state, cairo, 'omar')).toBe('omar_balah')

    const gPrioZeinabTilifon = newGame(cairo, cairoMapa, 'A1', { now: 1296 }, rpg)
    gPrioZeinabTilifon.state.flags.push('zeinab:sabil', 'roshitta:zeinab', 'tilifon:omar', 'nadia:souk')
    expect(resolveNpcNode(gPrioZeinabTilifon.state, cairo, 'zeinab')).toBe('zeinab_tilifon')

    const gPrioHodaTilifon = newGame(cairo, cairoMapa, 'A1', { now: 1298 }, rpg)
    gPrioHodaTilifon.state.flags.push('hoda:kushari', 'dikka:hoda', 'tilifon:zeinab')
    expect(resolveNpcNode(gPrioHodaTilifon.state, cairo, 'hoda')).toBe('hoda_tilifon')

    const gPrioZeinabDawa = newGame(cairo, cairoMapa, 'A1', { now: 1300 }, rpg)
    gPrioZeinabDawa.state.flags.push('zeinab:sabil', 'roshitta:zeinab', 'dawa:amira', 'hasan:minen')
    expect(resolveNpcNode(gPrioZeinabDawa.state, cairo, 'zeinab')).toBe('zeinab_dawa')

    const gPrioHodaDawa = newGame(cairo, cairoMapa, 'A1', { now: 1302 }, rpg)
    gPrioHodaDawa.state.flags.push('hoda:kushari', 'dikka:hoda', 'dawa:zeinab')
    expect(resolveNpcNode(gPrioHodaDawa.state, cairo, 'hoda')).toBe('hoda_dawa')

    const gPrioOmarMahatta = newGame(cairo, cairoMapa, 'A1', { now: 1304 }, rpg)
    gPrioOmarMahatta.state.flags.push('omar:taksi', 'kora:omar', 'mahatta:zeinab')
    expect(resolveNpcNode(gPrioOmarMahatta.state, cairo, 'omar')).toBe('omar_mahatta')

    const gPrioAmiraMahatta = newGame(cairo, cairoMapa, 'A1', { now: 1306 }, rpg)
    gPrioAmiraMahatta.state.flags.push('amira:oda', 'fanus:amira', 'mahatta:omar', 'tarek:saydaliyya')
    expect(resolveNpcNode(gPrioAmiraMahatta.state, cairo, 'amira')).toBe('amira_mahatta')

    // 2. Depois das flags de abertura (`amira:oda`, `hoda:kushari`, `zeinab:sabil`, `omar:taksi`), os 4 moradores
    // abrem os nós dos primeiros 4 fios e ativam os storylets correspondentes em `npcProgress`.
    g0.state.flags.push('amira:oda', 'hoda:kushari', 'zeinab:sabil', 'omar:taksi')
    expect(resolveNpcNode(g0.state, cairo, 'amira')).toBe('amira_fanus')
    expect(resolveNpcNode(g0.state, cairo, 'hoda')).toBe('hoda_dikka')
    expect(resolveNpcNode(g0.state, cairo, 'zeinab')).toBe('zeinab_roshitta')
    expect(resolveNpcNode(g0.state, cairo, 'omar')).toBe('omar_kora')
    expect(npcProgress(g0.state, cairo, 'amira').activeStorylet?.id).toBe('amira-fanus')
    expect(npcProgress(g0.state, cairo, 'hoda').activeStorylet?.id).toBe('hoda-dikka')
    expect(npcProgress(g0.state, cairo, 'zeinab').activeStorylet?.id).toBe('zeinab-roshitta')
    expect(npcProgress(g0.state, cairo, 'omar').activeStorylet?.id).toBe('omar-kora')

    // 2b. `zeinab-balah` e `omar-tilifon` respeitam seus gatilhos (`nadia:souk` e `karim:raqam`) e entram em seguida
    // quando os fios anteriores de `zeinab` (`roshitta:zeinab`) e `omar` (`kora:omar`) já foram concluídos.
    const gLote3Zeinab = newGame(cairo, cairoMapa, 'A1', { now: 1350 }, rpg)
    gLote3Zeinab.state.flags.push('zeinab:sabil', 'roshitta:zeinab')
    expect(resolveNpcStorylet(gLote3Zeinab.state, cairo, 'zeinab')).toBeNull()
    gLote3Zeinab.state.flags.push('nadia:souk')
    expect(resolveNpcNode(gLote3Zeinab.state, cairo, 'zeinab')).toBe('zeinab_balah')
    expect(npcProgress(gLote3Zeinab.state, cairo, 'zeinab').activeStorylet?.id).toBe('zeinab-balah')

    const gLote3Omar = newGame(cairo, cairoMapa, 'A1', { now: 1360 }, rpg)
    gLote3Omar.state.flags.push('omar:taksi', 'kora:omar')
    expect(resolveNpcStorylet(gLote3Omar.state, cairo, 'omar')).toBeNull()
    gLote3Omar.state.flags.push('karim:raqam')
    expect(resolveNpcNode(gLote3Omar.state, cairo, 'omar')).toBe('omar_tilifon')
    expect(npcProgress(gLote3Omar.state, cairo, 'omar').activeStorylet?.id).toBe('omar-tilifon')

    // 2c. `amira-dawa` e `zeinab-mahatta` respeitam seus gatilhos (`tarek:saydaliyya` e `hasan:minen`) e entram
    // depois dos fios anteriores de `amira` (`fanus:amira`) e `zeinab` (`roshitta:zeinab` sem `nadia:souk` ou após `balah:zeinab`).
    const gLote4Amira = newGame(cairo, cairoMapa, 'A1', { now: 1370 }, rpg)
    gLote4Amira.state.flags.push('amira:oda', 'fanus:amira')
    expect(resolveNpcStorylet(gLote4Amira.state, cairo, 'amira')).toBeNull()
    gLote4Amira.state.flags.push('tarek:saydaliyya')
    expect(resolveNpcNode(gLote4Amira.state, cairo, 'amira')).toBe('amira_dawa')
    expect(npcProgress(gLote4Amira.state, cairo, 'amira').activeStorylet?.id).toBe('amira-dawa')

    const gLote4ZeinabDireto = newGame(cairo, cairoMapa, 'A1', { now: 1380 }, rpg)
    gLote4ZeinabDireto.state.flags.push('zeinab:sabil', 'roshitta:zeinab')
    expect(resolveNpcStorylet(gLote4ZeinabDireto.state, cairo, 'zeinab')).toBeNull()
    gLote4ZeinabDireto.state.flags.push('hasan:minen')
    expect(resolveNpcNode(gLote4ZeinabDireto.state, cairo, 'zeinab')).toBe('zeinab_mahatta')
    expect(npcProgress(gLote4ZeinabDireto.state, cairo, 'zeinab').activeStorylet?.id).toBe('zeinab-mahatta')

    const gLote4ZeinabPosBalah = newGame(cairo, cairoMapa, 'A1', { now: 1390 }, rpg)
    gLote4ZeinabPosBalah.state.flags.push('zeinab:sabil', 'roshitta:zeinab', 'nadia:souk', 'balah:zeinab', 'hasan:minen')
    expect(resolveNpcNode(gLote4ZeinabPosBalah.state, cairo, 'zeinab')).toBe('zeinab_mahatta')
    expect(npcProgress(gLote4ZeinabPosBalah.state, cairo, 'zeinab').activeStorylet?.id).toBe('zeinab-mahatta')

    // 3. Abrir cada um dos 24 nós dos 8 desafios associa o `activeChallenge` correspondente em A1/A2/B1
    // e aceita produção própria (`sayFree`) distinta do `de` visível registrando evidência em `arz`.
    const cenarios: Array<{
      challengeId: string
      npc: string
      node: string
      fimFlag: string
      producao: Record<Level, string>
    }> = [
      {
        challengeId: 'cairo-fanus',
        npc: 'amira',
        node: 'amira_fanus',
        fimFlag: 'fanus:amira',
        producao: {
          A1: 'غالي أوي، مية جنيه بس',
          A2: 'مية جنيه آخر كلام',
          B1: 'غالي أوي يا أميرة، ينفع مية جنيه؟',
        },
      },
      {
        challengeId: 'cairo-dikka',
        npc: 'hoda',
        node: 'hoda_dikka',
        fimFlag: 'dikka:hoda',
        producao: {
          A1: 'الشنطة فوق الدكة',
          A2: 'الشنطة فوق الدكة يا هدى',
          B1: 'هي فوق الدكة جنب الكشري',
        },
      },
      {
        challengeId: 'cairo-roshitta',
        npc: 'zeinab',
        node: 'zeinab_roshitta',
        fimFlag: 'roshitta:zeinab',
        producao: {
          A1: 'معلش، حروح لهدى أجيب الروشتة',
          A2: 'ماتقلقيش، حرجعلك بالروشتة من عند هدى',
          B1: 'حروح عند هدى أدور على الروشتة',
        },
      },
      {
        challengeId: 'cairo-kora',
        npc: 'omar',
        node: 'omar_kora',
        fimFlag: 'kora:omar',
        producao: {
          A1: 'عامل إيه؟ ولاد الحارة حيلعبوا بالكورة هنا؟',
          A2: 'أخبارك إيه؟ الكورة بتاعة العيال في الحارة؟',
          B1: 'إزيك، هما حيلعبوا كورة فين النهارده؟',
        },
      },
      {
        challengeId: 'cairo-balah',
        npc: 'zeinab',
        node: 'zeinab_balah',
        fimFlag: 'balah:zeinab',
        producao: {
          A1: 'محتاج كيلو بلح مصري مع موز، سعر الكيلو كام جنيه؟',
          A2: 'عايزة أخد كيلو بلح وموز، أدفع كام جنيه للكيلو؟',
          B1: 'ممكن كيلو بلح وموز من السوق؟ الكيلو بكام؟',
        },
      },
      {
        challengeId: 'cairo-tilifon',
        npc: 'omar',
        node: 'omar_tilifon',
        fimFlag: 'tilifon:omar',
        producao: {
          A1: 'أول تلات أرقام في التليفون واحد اتنين تلاتة والميعاد تلاتة ونص',
          A2: 'سجل أول تلات أرقام واحد اتنين تلاتة، والوقت الساعة تلاتة ونص',
          B1: 'أول الرقم واحد اتنين تلاتة، نروح لكريم الساعة تلاتة ونص',
        },
      },
      {
        challengeId: 'cairo-dawa',
        npc: 'amira',
        node: 'amira_dawa',
        fimFlag: 'dawa:amira',
        producao: {
          A1: 'عادي خالص، ممكن كوباية مية عشان الدوا وكوباية شاي',
          A2: 'ولا يهمك، هاتي لي مية أشرب بيها الدوا وشوية شاي',
          B1: 'مش مهمة القهوة، أديني مية للدوا وشاي سخن',
        },
      },
      {
        challengeId: 'cairo-mahatta',
        npc: 'zeinab',
        node: 'zeinab_mahatta',
        fimFlag: 'mahatta:zeinab',
        producao: {
          A1: 'جيت من البرازيل، أنا برازيلي. ممكن أعرف مكان عمر وطريقه إزاي؟',
          A2: 'بلدي البرازيل، أنا برازيلي. أوصل لعمر فين ومن أنهي شارع؟',
          B1: 'أنا جاي من البرازيل، قوليلي عمر مكانه فين وأمشي له إزاي؟',
        },
      },
    ]

    for (const lv of LEVELS) {
      for (const d of DESAFIOS_CAIRO) {
        for (const nid of [d.contexto.no, ...(d.contexto.nos ?? [])]) {
          const gNode = newGame(cairo, cairoMapa, lv, { now: 1500 }, rpg)
          openDialogNode(gNode, nid, d.contexto.npc)
          expect(activeChallenge(gNode)?.id, `${lv}/${nid}`).toBe(d.id)
        }
      }

      for (const c of cenarios) {
        const g = newGame(cairo, cairoMapa, lv, { now: 2000 }, rpg)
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
        expect(ev!.lang).toBe('arz')
      }
    }

    // 4. Concluir todos os 24 nós via `choose` fecha os 8 fios e encerra os 8 storylets em `npcProgress`.
    const gFim = newGame(cairo, cairoMapa, 'A2', { now: 3000 }, rpg)
    gFim.state.flags.push(
      'amira:oda', 'hoda:kushari', 'zeinab:sabil', 'omar:taksi',
      'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'hasan:minen',
    )
    for (const [node, npc, expectedId] of [
      ['amira_fanus', 'amira', 'cairo-fanus'],
      ['hoda_fanus', 'hoda', 'cairo-fanus'],
      ['omar_fanus', 'omar', 'cairo-fanus'],
      ['hoda_dikka', 'hoda', 'cairo-dikka'],
      ['omar_dikka', 'omar', 'cairo-dikka'],
      ['amira_dikka', 'amira', 'cairo-dikka'],
      ['zeinab_roshitta', 'zeinab', 'cairo-roshitta'],
      ['hoda_roshitta', 'hoda', 'cairo-roshitta'],
      ['amira_roshitta', 'amira', 'cairo-roshitta'],
      ['omar_kora', 'omar', 'cairo-kora'],
      ['zeinab_kora', 'zeinab', 'cairo-kora'],
      ['hoda_kora', 'hoda', 'cairo-kora'],
      ['zeinab_balah', 'zeinab', 'cairo-balah'],
      ['amira_balah', 'amira', 'cairo-balah'],
      ['omar_balah', 'omar', 'cairo-balah'],
      ['omar_tilifon', 'omar', 'cairo-tilifon'],
      ['zeinab_tilifon', 'zeinab', 'cairo-tilifon'],
      ['hoda_tilifon', 'hoda', 'cairo-tilifon'],
      ['amira_dawa', 'amira', 'cairo-dawa'],
      ['zeinab_dawa', 'zeinab', 'cairo-dawa'],
      ['hoda_dawa', 'hoda', 'cairo-dawa'],
      ['zeinab_mahatta', 'zeinab', 'cairo-mahatta'],
      ['omar_mahatta', 'omar', 'cairo-mahatta'],
      ['amira_mahatta', 'amira', 'cairo-mahatta'],
    ] as const) {
      openDialogNode(gFim, node, npc)
      expect(activeChallenge(gFim)?.id, node).toBe(expectedId)
      const okChoice = visibleChoices(gFim).find(ch => ch.ok && !ch.info)!
      choose(gFim, okChoice)
      for (let i = 0; i < 5; i++) step(gFim, 1 / 30)
    }
    expect(gFim.state.flags).toEqual(
      expect.arrayContaining([
        'fanus:amira', 'fanus:hoda', 'fanus:omar',
        'dikka:hoda', 'dikka:omar', 'dikka:amira',
        'roshitta:zeinab', 'roshitta:hoda', 'roshitta:amira',
        'kora:omar', 'kora:zeinab', 'kora:hoda',
        'balah:zeinab', 'balah:amira', 'balah:omar',
        'tilifon:omar', 'tilifon:zeinab', 'tilifon:hoda',
        'dawa:amira', 'dawa:zeinab', 'dawa:hoda',
        'mahatta:zeinab', 'mahatta:omar', 'mahatta:amira',
      ]),
    )
    for (const npc of ['amira', 'hoda', 'zeinab', 'omar'] as const) {
      expect(npcProgress(gFim.state, cairo, npc).done, npc).toBe(true)
      expect(npcProgress(gFim.state, cairo, npc).activeStorylet, npc).toBeNull()
    }
  })
})
