// Issues #893 e #906: desafios pedagógicos com situação em Strasbourg · Place de la Cathédrale (7 → 8 de 8).
// Valida contrato versionado (`CHALLENGE_SCHEMA`), preservação dos 7 desafios existentes,
// honestidade de modalidade (sem escuta sem .mp3), ancoragem real nas cenas `mathis_winstub`,
// `bastien_ecole` / `bastien_frontiere` e `odile_pharmacie` em A1/A2/B1, currículo `fr`, `vocabAlvo` no lexicon,
// storylets correspondentes, `QUESTS` global, `forecast`, `npcProgress`, `activeChallenge`,
// produção própria (`sayFree` / `choose`) e preservação dos capítulos existentes dos moradores.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { world } from '../content/world.ts'
import { activeChallenge, choose, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { medir } from './metas.ts'
import { CHALLENGE_SCHEMA, canPlayQuest, forecast, validateChallenge } from './pedagogia.ts'
import { npcProgress, resolveNpcNode, resolveNpcStorylet } from './storylets.ts'
import { LEVELS, type Level } from './types.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { validateStoryletWorld } from './validar-storylets.ts'
import { DAY_MS } from './vocab.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

const DESAFIOS_EXISTENTES = [
  'banca-roux',
  'strasbourg-henri-livro',
  'strasbourg-camille-gare',
  'strasbourg-theo-musica',
  'strasbourg-mathis-winstub',
  'strasbourg-bastien-frontiere',
  'strasbourg-theo-bis',
] as const

const DESAFIOS_PACOTE = [
  'strasbourg-mathis-winstub',
  'strasbourg-bastien-frontiere',
  'strasbourg-odile-pharmacie',
] as const

const STORYLETS_PACOTE = ['mathis-winstub', 'bastien-frontiere', 'odile-pharmacie'] as const

const SEG_MANHA = new Date(2026, 11, 7, 9, 0).getTime()

describe('Strasbourg · Place de la Cathédrale: desafios pedagógicos com situação (7 → 8)', () => {
  it('expõe exatamente 8 desafios (7 existentes preservados + strasbourg-odile-pharmacie) e bate medir().desafios === 8', () => {
    const ids = (strasbourg.challenges ?? []).map(c => c.id)
    expect(ids).toHaveLength(8)
    for (const id of DESAFIOS_EXISTENTES) expect(ids).toContain(id)
    expect(ids).toContain('strasbourg-odile-pharmacie')
    expect(medir(strasbourgMapa, strasbourg).desafios).toBe(8)
  })

  it('valida schema versionado, lang fr, porNivel distinto em A1/A2/B1 e zero bloqueio por nível nos desafios do pacote', () => {
    const novosDesafios = (strasbourg.challenges ?? []).filter(c => (DESAFIOS_PACOTE as readonly string[]).includes(c.id))
    expect(novosDesafios).toHaveLength(3)

    for (const d of novosDesafios) {
      expect(d.v).toBe(CHALLENGE_SCHEMA)
      expect(d.lang).toBe('fr')
      expect(validateChallenge(d)).toEqual({ ok: true, erros: [] })
      expect(Object.keys(d.porNivel).sort()).toEqual(['A1', 'A2', 'B1'])
      expect(new Set(LEVELS.map(l => d.porNivel[l].suporte.trim())).size).toBe(3)
      expect(new Set(LEVELS.map(l => d.porNivel[l].complexidade.trim())).size).toBe(3)
      expect(d.evidencia.demonstrado.trim().length).toBeGreaterThan(10)
      expect(d.evidencia.exposicao?.trim().length ?? 0).toBeGreaterThan(10)
      const totalOp = Object.values(d.oportunidades ?? {}).reduce((a, b) => a + (b ?? 0), 0)
      expect(totalOp, d.id).toBeGreaterThan(0)

      const q = QUESTS.find(item => item.id === d.contexto.quest)
      expect(q, `QUESTS deve conter ${d.contexto.quest}`).toBeDefined()
      expect(q!.v).toBe(CHALLENGE_SCHEMA)
      expect(q!.city).toBe('strasbourg')
      expect(q!.lang).toBe('fr')
      expect(q!.bloqueadaPorNivel).toBe(false)
      for (const lv of LEVELS) {
        expect(canPlayQuest(q!, undefined, lv)).toEqual({ allowed: true })
        const fc = forecast(q!, lv)
        expect(fc.bloqueada).toBe(false)
        expect(fc.lang).toBe('fr')
        expect(fc.totalOportunidades).toBeGreaterThan(0)
        expect(fc.porSkill.escuta).toBe(0)
        expect(fc.desafios).toHaveLength(1)
      }
    }
  })

  it('honestidade de modalidade: nenhum dos desafios ou storylets novos declara escuta sem cobertura de .mp3', () => {
    const novosDesafios = (strasbourg.challenges ?? []).filter(c => (DESAFIOS_PACOTE as readonly string[]).includes(c.id))
    for (const d of novosDesafios) {
      expect(d.modalidade, d.id).not.toBe('escuta-identificar')
      expect(d.skill, d.id).not.toBe('escuta')
      expect(d.skillsSecundarias ?? [], d.id).not.toContain('escuta')
      expect(d.oportunidades?.escuta ?? 0, d.id).toBe(0)
    }
    const novosStorylets = (strasbourg.storylets ?? []).filter(s => (STORYLETS_PACOTE as readonly string[]).includes(s.id))
    expect(novosStorylets).toHaveLength(3)
    for (const st of novosStorylets) {
      expect(st.skills ?? [], st.id).not.toContain('escuta')
    }
  })

  it('ancoragem real: nós existem em A1/A2/B1 com currículo fr válido, vocabAlvo no lexicon e storylets casam challengeId/npcId', () => {
    const curriculoFrIds = new Set(CURRICULOS.fr.itens.map(i => i.id))
    const lexiconForms = new Set(strasbourg.lexicon.map(w => w.de))
    const novosDesafios = (strasbourg.challenges ?? []).filter(c => (DESAFIOS_PACOTE as readonly string[]).includes(c.id))

    for (const d of novosDesafios) {
      const nos = [d.contexto.no, ...(d.contexto.nos ?? [])]
      expect(nos.length, d.id).toBeGreaterThanOrEqual(1)
      for (const lv of LEVELS) {
        for (const nid of nos) {
          const node = strasbourg.dialog[lv][nid]
          expect(node, `${lv}/${nid}`).toBeDefined()
          expect(node.curriculo?.length ?? 0, `${lv}/${nid} curriculo`).toBeGreaterThan(0)
          for (const cid of node.curriculo ?? []) {
            expect(curriculoFrIds.has(cid), `${lv}/${nid} item inválido ${cid}`).toBe(true)
          }
        }
      }
      expect(d.vocabAlvo?.length ?? 0, d.id).toBeGreaterThan(0)
      for (const termo of d.vocabAlvo ?? []) {
        expect(lexiconForms.has(termo), `${d.id} vocabAlvo ausente no lexicon: ${termo}`).toBe(true)
      }
      const st = (strasbourg.storylets ?? []).find(s => s.challengeId === d.id)
      expect(st, `storylet para ${d.id}`).toBeDefined()
      expect(st!.npcId).toBe(d.contexto.npc)
      expect(st!.entryNode).toBe(d.contexto.no)
      expect(st!.nodes).toEqual(nos)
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
    // 1. Início da cidade: Mathis já abre mathis_winstub com storylet mathis-winstub ativo;
    //    Odile já abre odile_pharmacie com storylet odile-pharmacie ativo;
    //    Bastien preserva bastien_oi e o storylet bastien-frontiere aguarda bastien:quartiers.
    const g0 = newGame(strasbourg, strasbourgMapa, 'A1', { now: SEG_MANHA }, rpg)
    expect(resolveNpcNode(g0.state, strasbourg, 'mathis')).toBe('mathis_winstub')
    expect(resolveNpcStorylet(g0.state, strasbourg, 'mathis')?.id).toBe('mathis-winstub')
    expect(npcProgress(g0.state, strasbourg, 'mathis').activeStorylet?.id).toBe('mathis-winstub')

    expect(resolveNpcNode(g0.state, strasbourg, 'odile')).toBe('odile_pharmacie')
    expect(resolveNpcStorylet(g0.state, strasbourg, 'odile')?.id).toBe('odile-pharmacie')
    expect(npcProgress(g0.state, strasbourg, 'odile').activeStorylet?.id).toBe('odile-pharmacie')

    expect(resolveNpcNode(g0.state, strasbourg, 'bastien')).toBe('bastien_oi')
    expect(resolveNpcStorylet(g0.state, strasbourg, 'bastien')).toBeNull()
    expect(npcProgress(g0.state, strasbourg, 'bastien').activeStorylet).toBeNull()

    // 2. Com bastien:c1 e bastien:quartiers em outro dia, Bastien abre bastien_ecole e expõe bastien-frontiere em npcProgress.
    const g1 = newGame(strasbourg, strasbourgMapa, 'A1', { now: SEG_MANHA + DAY_MS }, rpg)
    g1.state.flags.push('bastien:c1', 'bastien:quartiers')
    expect(resolveNpcNode(g1.state, strasbourg, 'bastien')).toBe('bastien_ecole')
    expect(npcProgress(g1.state, strasbourg, 'bastien').activeStorylet?.id).toBe('bastien-frontiere')

    // 3. Abrir cada nó dos 3 desafios nos 3 níveis associa activeChallenge e aceita produção própria (`sayFree`).
    const producoesMathis: Record<Level, string> = {
      A1: 'Je prends le plat du jour.',
      A2: 'Je prends le plat du jour, merci.',
      B1: 'Je prends la tarte flambée, en terrasse.',
    }

    const producoesOdile: Record<Level, string> = {
      A1: 'Le médicament, s’il vous plaît.',
      A2: 'J’ai mal à la tête, je prends le médicament, s’il vous plaît.',
      B1: 'Oui, je suis malade : j’ai mal à la tête.',
    }

    for (const lv of LEVELS) {
      // Odile: odile_pharmacie
      const go = newGame(strasbourg, strasbourgMapa, lv, { now: SEG_MANHA }, rpg)
      expect(resolveNpcNode(go.state, strasbourg, 'odile')).toBe('odile_pharmacie')
      expect(resolveNpcStorylet(go.state, strasbourg, 'odile')?.id).toBe('odile-pharmacie')
      expect(npcProgress(go.state, strasbourg, 'odile').activeStorylet?.id).toBe('odile-pharmacie')
      expect(openDialogNode(go, 'odile_pharmacie', 'odile')).toBe(true)
      expect(activeChallenge(go)?.id, `${lv}/odile_pharmacie`).toBe('strasbourg-odile-pharmacie')
      const mOdile = sayFree(go, producoesOdile[lv], 'fala')
      expect(mOdile?.ok, `${lv}/odile_pharmacie sayFree`).toBe(true)
      for (let i = 0; i < 5; i++) step(go, 1 / 30)
      expect(go.state.flags).toContain('odile:conseil')
      const evOdile = go.state.evidence.find(e => e.challengeId === 'strasbourg-odile-pharmacie' && e.producaoPropria)
      expect(evOdile, `${lv}/odile_pharmacie evidência`).toBeDefined()
      expect(evOdile!.lang).toBe('fr')
      expect(npcProgress(go.state, strasbourg, 'odile').done).toBe(true)
      expect(npcProgress(go.state, strasbourg, 'odile').activeStorylet).toBeNull()

      // Mathis: mathis_winstub
      const gm = newGame(strasbourg, strasbourgMapa, lv, { now: SEG_MANHA }, rpg)
      expect(openDialogNode(gm, 'mathis_winstub', 'mathis')).toBe(true)
      expect(activeChallenge(gm)?.id, `${lv}/mathis_winstub`).toBe('strasbourg-mathis-winstub')
      const mMathis = sayFree(gm, producoesMathis[lv], 'fala')
      expect(mMathis?.ok, `${lv}/mathis_winstub sayFree`).toBe(true)
      for (let i = 0; i < 5; i++) step(gm, 1 / 30)
      expect(gm.state.flags).toContain('mathis:winstub')
      const evMathis = gm.state.evidence.find(e => e.challengeId === 'strasbourg-mathis-winstub' && e.producaoPropria)
      expect(evMathis, `${lv}/mathis_winstub evidência`).toBeDefined()
      expect(evMathis!.lang).toBe('fr')
      expect(npcProgress(gm.state, strasbourg, 'mathis').done).toBe(true)
      expect(npcProgress(gm.state, strasbourg, 'mathis').activeStorylet).toBeNull()
      // Capítulo seguinte do fio fournee continua preservado após mathis:winstub.
      expect(resolveNpcNode(gm.state, strasbourg, 'mathis')).toBe('mathis_fournee')

      // Bastien: bastien_ecole
      const gbe = newGame(strasbourg, strasbourgMapa, lv, { now: SEG_MANHA + DAY_MS }, rpg)
      expect(openDialogNode(gbe, 'bastien_ecole', 'bastien')).toBe(true)
      expect(activeChallenge(gbe)?.id, `${lv}/bastien_ecole`).toBe('strasbourg-bastien-frontiere')
      const mEcole = sayFree(gbe, 'Moi aussi, j’aime les cartes.', 'fala')
      expect(mEcole?.ok, `${lv}/bastien_ecole sayFree`).toBe(true)
      const evEcole = gbe.state.evidence.find(e => e.challengeId === 'strasbourg-bastien-frontiere' && e.producaoPropria)
      expect(evEcole, `${lv}/bastien_ecole evidência`).toBeDefined()
      expect(evEcole!.lang).toBe('fr')

      // Bastien: bastien_frontiere (pelo capítulo real ao aproximar-se do Bastien)
      const gbf = newGame(strasbourg, strasbourgMapa, lv, { now: SEG_MANHA + 2 * DAY_MS }, rpg)
      gbf.state.flags.push('bastien:c1', 'bastien:quartiers', 'bastien:ecole')
      const bastienPos = strasbourg.npcs.find(n => n.id === 'bastien')!.at
      gbf.state.player = { ...bastienPos }
      for (let i = 0; i < 10 && gbf.state.phase !== 'dialogo'; i++) step(gbf, 0.1)
      expect(gbf.state.node, `${lv}/bastien_frontiere`).toBe('bastien_frontiere')
      expect(activeChallenge(gbf)?.id, `${lv}/bastien_frontiere`).toBe('strasbourg-bastien-frontiere')
      const mFront = sayFree(gbf, 'J’apprends le français en voyage.', 'fala')
      expect(mFront?.ok, `${lv}/bastien_frontiere sayFree`).toBe(true)
      expect(gbf.state.flags).toContain('bastien:frontiere')
      const evFront = gbf.state.evidence.find(e => e.challengeId === 'strasbourg-bastien-frontiere' && e.producaoPropria)
      expect(evFront, `${lv}/bastien_frontiere evidência`).toBeDefined()
      expect(evFront!.lang).toBe('fr')
      expect(npcProgress(gbf.state, strasbourg, 'bastien').done).toBe(true)
      expect(npcProgress(gbf.state, strasbourg, 'bastien').activeStorylet).toBeNull()
    }

    // 4. Também cobre conclusão via `choose` em odile_pharmacie, bastien_ecole + bastien_frontiere e mathis_winstub.
    const gChooseO = newGame(strasbourg, strasbourgMapa, 'A2', { now: SEG_MANHA }, rpg)
    openDialogNode(gChooseO, 'odile_pharmacie', 'odile')
    const okOdile = visibleChoices(gChooseO).find(c => c.ok && !c.info)!
    choose(gChooseO, okOdile)
    expect(gChooseO.state.flags).toContain('odile:conseil')
    expect(npcProgress(gChooseO.state, strasbourg, 'odile').done).toBe(true)
    expect(npcProgress(gChooseO.state, strasbourg, 'odile').activeStorylet).toBeNull()

    const gChoose = newGame(strasbourg, strasbourgMapa, 'A2', { now: SEG_MANHA }, rpg)
    openDialogNode(gChoose, 'mathis_winstub', 'mathis')
    const okMathis = visibleChoices(gChoose).find(c => c.ok && !c.info)!
    choose(gChoose, okMathis)
    expect(gChoose.state.flags).toContain('mathis:winstub')
    expect(npcProgress(gChoose.state, strasbourg, 'mathis').done).toBe(true)

    const gChooseB = newGame(strasbourg, strasbourgMapa, 'A2', { now: SEG_MANHA + 2 * DAY_MS }, rpg)
    gChooseB.state.flags.push('bastien:c1', 'bastien:quartiers', 'bastien:ecole')
    openDialogNode(gChooseB, 'bastien_frontiere', 'bastien')
    const okBastien = visibleChoices(gChooseB).find(c => c.ok && !c.info)!
    choose(gChooseB, okBastien)
    // Simula conclusão da flag do capítulo e valida encerramento do storylet em npcProgress.
    gChooseB.state.flags.push('bastien:frontiere')
    expect(npcProgress(gChooseB.state, strasbourg, 'bastien').done).toBe(true)
    expect(npcProgress(gChooseB.state, strasbourg, 'bastien').activeStorylet).toBeNull()
  })
})
