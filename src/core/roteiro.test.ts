import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import roteiroRaw from '../content/data/roteiro-a1-b1.json' with { type: 'json' }
import { freiburg } from '../content/freiburg.ts'
import { QUEST_FREIBURG_ARCO1 } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { choose, glossAgora, newGame, openDialogNode, sayFree, visibleChoices } from './game.ts'
import { applyEvidenceByLang, emptyLangProfile, forecast, type ProfileByLang } from './pedagogia.ts'
import {
  ROTEIRO_SCHEMA,
  avaliarProgressoRoteiro,
  recomendarSuporteRoteiro,
  validateRoteiro,
  type RoteiroDef,
} from './roteiro.ts'
import { resolveNpcNode } from './storylets.ts'
import { LEVELS, type Level } from './types.ts'
import { emptyVocabStore, review, saveWord } from './vocab.ts'

const ROTEIRO: RoteiroDef = roteiroRaw as RoteiroDef
const voiceDir = join(process.cwd(), 'public/voz')
const mp3Reais = existsSync(voiceDir)
  ? readdirSync(voiceDir, { withFileTypes: true })
      .filter(f => f.isFile() && f.name.endsWith('.mp3') && statSync(join(voiceDir, f.name)).size > 0)
      .map(f => f.name)
      .sort()
  : []

const cloneRoteiro = (): RoteiroDef => structuredClone(ROTEIRO)

describe('motor puro do Roteiro A1→B1 (Wanderbuch)', () => {
  it('valida integralmente roteiro-a1-b1.json contra world, currículos, RPG e os 6 MP3 reais', () => {
    const res = validateRoteiro(ROTEIRO, {
      world,
      curriculos: CURRICULOS,
      availableAudioFiles: mp3Reais,
      rpg,
    })
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)
    expect(ROTEIRO.v).toBe(ROTEIRO_SCHEMA)
    expect(res.stats.arcos).toBe(3)
    expect(res.stats.semanas).toBe(12)
    expect(res.stats.cidades).toBe(2)
    expect(res.stats.niveis).toEqual(['A1', 'A2', 'B1'])
    expect(res.stats.mp3ReaisReferenciados).toBe(6)
    expect(res.stats.viradasSemGlosa).toBeGreaterThanOrEqual(10)
    expect(ROTEIRO.arcos.every(a => a.bloqueadoPorNivel === false)).toBe(true)
    expect(ROTEIRO.semanas.every(s => s.bloqueadaPorNivel === false)).toBe(true)
  })

  it('bloqueia violações das regras inegociáveis: trava CEFR, escuta sem MP3, digitação=fala, marco sem evidência e semGlosa falso', () => {
    // 1. Trava CEFR
    const comTrava = cloneRoteiro()
    ;(comTrava.arcos[1] as unknown as { bloqueadoPorNivel: boolean }).bloqueadoPorNivel = true
    ;(comTrava.semanas[4] as unknown as { bloqueadaPorNivel: boolean }).bloqueadaPorNivel = true
    const rTrava = validateRoteiro(comTrava, { world, curriculos: CURRICULOS, availableAudioFiles: mp3Reais, rpg })
    expect(rTrava.ok).toBe(false)
    expect(rTrava.errors.filter(e => e.code === 'roteiro-trava-cefr')).toHaveLength(2)

    // 2. Escuta sem MP3 real e arquivo inexistente
    const semMp3 = cloneRoteiro()
    semMp3.semanas[0].modalidades.ativas.push({ modalidade: 'escuta-identificar', skill: 'escuta', onde: 'teste-sem-audio' })
    semMp3.semanas[0].modalidades.escutaAmbientalMp3 = ['fantasma-inexistente.mp3']
    const rAudio = validateRoteiro(semMp3, { world, curriculos: CURRICULOS, availableAudioFiles: mp3Reais, rpg })
    expect(rAudio.ok).toBe(false)
    expect(rAudio.errors.some(e => e.code === 'roteiro-escuta-sem-mp3')).toBe(true)
    expect(rAudio.errors.some(e => e.code === 'roteiro-audio-inexistente')).toBe(true)

    // 3. Digitação ≠ fala e modalidade textual ≠ escuta
    const digitacaoFala = cloneRoteiro()
    digitacaoFala.semanas[0].modalidades.ativas.push({
      modalidade: 'escrita-curta',
      skill: 'fala',
      onde: 'falso-oral',
      contaComoFala: true,
    })
    const rEscrita = validateRoteiro(digitacaoFala, { world, curriculos: CURRICULOS, availableAudioFiles: mp3Reais, rpg })
    expect(rEscrita.ok).toBe(false)
    expect(rEscrita.errors.some(e => e.code === 'roteiro-escrita-nao-e-fala')).toBe(true)

    // 4. Carimbo do Wanderbuch sem exigir evidência e virada semGlosa em nó que não tem semGlosa: true
    const semEvid = cloneRoteiro()
    ;(semEvid.semanas[0].marcoWanderbuch as unknown as { exigeEvidencia: boolean }).exigeEvidencia = false
    semEvid.semanas[0].virada.nodeId = 'arco1_tafel'
    semEvid.semanas[0].virada.semGlosa = true
    const rEvid = validateRoteiro(semEvid, { world, curriculos: CURRICULOS, availableAudioFiles: mp3Reais, rpg })
    expect(rEvid.ok).toBe(false)
    expect(rEvid.errors.some(e => e.code === 'roteiro-marco-sem-evidencia')).toBe(true)
    expect(rEvid.errors.some(e => e.code === 'roteiro-virada-invalida')).toBe(true)
  })

  it('separa estritamente ajuda/exposição de domínio e adapta suporte sem nunca trancar', () => {
    const now = Date.UTC(2026, 11, 15, 10)
    // Muita exposição assistida, ZERO demonstração autônoma
    let profile: ProfileByLang = { de: emptyLangProfile() }
    for (let i = 0; i < 20; i++) {
      profile = applyEvidenceByLang(profile, {
        challengeId: `assist-${i}`,
        lang: 'de',
        skill: 'escrita',
        ok: true,
        firstTry: true,
        assists: ['glosa'],
        t: now + i,
        modalidade: 'escrita-curta',
        producaoPropria: false,
      })
    }
    const vocab = emptyVocabStore()
    const saved = saveWord(vocab, { lang: 'de', termo: 'die Kiste', pt: 'a caixa', fonte: 'dialogo', contexto: 'arco1', now })
    review(vocab, saved.termo, 'reconheceu-assistido', { lang: 'de', now: now + 1000 })

    const progAssistido = avaliarProgressoRoteiro(ROTEIRO, {
      profile,
      vocab,
      flagsPorCidade: { freiburg: ['arco1:aberto', 'arco1:exposicao'] },
      evidenciasCurriculo: { de: { 'de.can.cumprimentar': 'entendido', 'de.gram.acusativo-basico': 'visto' } },
      cidadeAtual: 'freiburg',
      langAtual: 'de',
      agora: now + 2000,
    })

    expect(progAssistido.semanas.every(s => s.bloqueada === false)).toBe(true)
    expect(progAssistido.arcos.every(a => a.bloqueado === false)).toBe(true)
    expect(progAssistido.carimbosConquistados).toBe(0)
    const sem1 = progAssistido.semanas[0]
    expect(sem1.carimboConquistado).toBe(false)
    expect(sem1.evidenciasDemonstradas).toBe(0)
    expect(sem1.exposicao).toBeGreaterThan(0)
    expect(sem1.estado).toBe('em-curso')

    const recAssistido = recomendarSuporteRoteiro(ROTEIRO, progAssistido, {
      lang: 'de',
      cidadeAtual: 'freiburg',
      profile,
      vocab,
      evidenciasCurriculo: { 'de.can.cumprimentar': 'entendido' },
      agora: now + 2000,
    })
    expect(recAssistido.bloqueiaConteudo).toBe(false)
    expect(recAssistido.nivelSugerido).toBe('A1')
    expect(recAssistido.pontosAutonomos).toBe(0)
    expect(recAssistido.exposicaoTotal).toBeGreaterThan(0)

    // Agora com demonstração autônoma real em DE → recomenda A2 e depois B1, mantendo FR independente em A1!
    for (let i = 0; i < 4; i++) {
      profile = applyEvidenceByLang(profile, {
        challengeId: `aut-esc-${i}`, lang: 'de', skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: now + 3000 + i, modalidade: 'escrita-curta', producaoPropria: true,
      })
      profile = applyEvidenceByLang(profile, {
        challengeId: `aut-lei-${i}`, lang: 'de', skill: 'leitura', ok: true, firstTry: true, assists: ['nenhuma'], t: now + 4000 + i, modalidade: 'leitura-placa', producaoPropria: true,
      })
    }
    review(vocab, saved.termo, 'recuperou', { lang: 'de', now: now + 5000 })

    const progA2 = avaliarProgressoRoteiro(ROTEIRO, {
      profile,
      vocab,
      flagsPorCidade: { freiburg: ['arco1:virada-demonstrada', 'arco1:virada-ok'] },
      itensHeroi: { 'wanderbuch-eintrag-markt': 1 },
      evidenciasCurriculo: { de: { 'de.can.cumprimentar': 'recuperado', 'de.gram.acusativo-basico': 'reutilizado' } },
      cidadeAtual: 'freiburg',
      langAtual: 'de',
      agora: now + 6000,
    })
    expect(progA2.carimbosConquistados).toBe(1)
    expect(progA2.semanas[0].carimboConquistado).toBe(true)
    expect(progA2.semanas[0].estado).toBe('consolidada')

    const recDeA2 = recomendarSuporteRoteiro(ROTEIRO, progA2, { lang: 'de', cidadeAtual: 'freiburg', profile, vocab, agora: now + 6000 })
    expect(recDeA2.nivelSugerido).toBe('A2')
    expect(recDeA2.bloqueiaConteudo).toBe(false)

    // Estrasburgo (FR) segue independente em A1 sem trancar
    const recFrA1 = recomendarSuporteRoteiro(ROTEIRO, progA2, { lang: 'fr', cidadeAtual: 'strasbourg', profile, vocab, agora: now + 6000 })
    expect(recFrA1.nivelSugerido).toBe('A1')
    expect(recFrA1.bloqueiaConteudo).toBe(false)

    // Evidências suficientes em 3 skills promovem sugestão DE para B1
    for (let i = 0; i < 10; i++) {
      profile = applyEvidenceByLang(profile, {
        challengeId: `aut-fal-${i}`, lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: now + 7000 + i, modalidade: 'fala-livre', producaoPropria: true,
      })
    }
    const recDeB1 = recomendarSuporteRoteiro(ROTEIRO, progA2, { lang: 'de', cidadeAtual: 'freiburg', profile, vocab, agora: now + 8000 })
    expect(recDeB1.nivelSugerido).toBe('B1')
  })
})

describe('Arco 1 jogável de Freiburg (Die Morgenrunde) em A1, A2 e B1', () => {
  const map = world.cities.freiburg!.map

  it('preserva integralmente o MVP de Freiburg e o comportamento padrão dos NPCs antes de abrir o quadro', () => {
    const g = newGame(freiburg, map, 'A1', {}, rpg)
    // MVP intacto
    expect(freiburg.dialog.A1.lena_oi).toBeDefined()
    expect(freiburg.dialog.A1.hug_oi).toBeDefined()
    expect(freiburg.dialog.A1.lena_rennen).toBeDefined()
    // Storylets antigos intactos antes de abrir arco1:aberto
    const view = {
      level: g.state.level,
      flags: g.state.flags,
      completedStorylets: g.state.completedStorylets,
      npcMemory: g.state.npcMemory,
      hero: g.state.hero,
    }
    expect(resolveNpcNode(view, freiburg, 'hanna')).toBe('hanna_oi')
    expect(resolveNpcNode(view, freiburg, 'opa')).toBe('opa_oi')
    expect(resolveNpcNode(view, freiburg, 'klara')).toBe('klara_oi')
    // Previsão da quest do Arco 1 nunca bloqueia e não declara escuta sem MP3
    const fc = forecast(QUEST_FREIBURG_ARCO1, 'A1')
    expect(fc.bloqueada).toBe(false)
    expect(fc.porSkill.escuta).toBe(0)
    expect(fc.porSkill.escrita).toBeGreaterThan(0)
  })

  for (const level of LEVELS) {
    it(`percorre o Arco 1 completo em ${level}: erro recuperável, assistência sem carimbo e virada sem glosa com evidência`, () => {
      // ── 1. Caminho assistido (clique na lacuna): não trava, mas NÃO concede carimbo ──
      const gAssist = newGame(freiburg, map, level, {}, rpg)

      // Ato 1: Quadro do Kaufhaus
      expect(openDialogNode(gAssist, 'arco1_tafel', 'schild')).toBe(true)
      const errTafel = visibleChoices(gAssist).find(c => !c.ok)!
      choose(gAssist, errTafel)
      expect(gAssist.state.node).toBe('arco1_tafel') // erro reformula e mantém aberto
      const okTafel = visibleChoices(gAssist).find(c => c.ok)!
      choose(gAssist, okTafel)
      expect(gAssist.state.flags).toContain('arco1:aberto')

      // Ato 2: Hanna (storylet de prioridade 15 assume automaticamente)
      const viewAfterTafel = () => ({
        level: gAssist.state.level,
        flags: gAssist.state.flags,
        completedStorylets: gAssist.state.completedStorylets,
        npcMemory: gAssist.state.npcMemory,
        hero: gAssist.state.hero,
      })
      expect(resolveNpcNode(viewAfterTafel(), freiburg, 'hanna')).toBe('arco1_hanna')
      expect(openDialogNode(gAssist, 'arco1_hanna', 'hanna')).toBe(true)
      choose(gAssist, visibleChoices(gAssist).find(c => !c.ok)!) // erro do Boot → reformula
      choose(gAssist, visibleChoices(gAssist).find(c => c.ok && !c.info)!)
      expect(gAssist.state.flags).toContain('arco1:hanna-ok')
      expect(gAssist.state.flags).toContain('pista:arco1-kiste')

      // Ato 3: Opa Schreiner (retomada na oficina)
      expect(resolveNpcNode(viewAfterTafel(), freiburg, 'opa')).toBe('arco1_opa')
      expect(openDialogNode(gAssist, 'arco1_opa', 'opa')).toBe(true)
      choose(gAssist, visibleChoices(gAssist).find(c => !c.ok)!) // erro da Tüte → reformula
      choose(gAssist, visibleChoices(gAssist).find(c => c.ok)!)
      expect(gAssist.state.flags).toContain('arco1:opa-ok')

      // Ato 4: Klara (entrada → virada semGlosa com CLIQUE ASSISTIDO)
      expect(resolveNpcNode(viewAfterTafel(), freiburg, 'klara')).toBe('arco1_klara_entrada')
      expect(openDialogNode(gAssist, 'arco1_klara_entrada', 'klara')).toBe(true)
      choose(gAssist, visibleChoices(gAssist).find(c => c.next === 'arco1_virada_ohne')!)
      expect(gAssist.state.node).toBe('arco1_virada_ohne')
      // Mesmo no A1, semGlosa: true esconde a glosa automática
      expect(glossAgora(gAssist)).not.toBe('sempre')

      // Clica na lacuna (escolha assistida) — não deve gravar arco1:virada-demonstrada nem dar carimbo!
      const lacuna = visibleChoices(gAssist).find(c => c.setIfDemonstrated?.includes('arco1:virada-demonstrada'))!
      choose(gAssist, lacuna)
      expect(gAssist.state.node).toBe('arco1_klara_selo')
      expect(gAssist.state.flags).not.toContain('arco1:virada-demonstrada')
      const fecharTreino = visibleChoices(gAssist).find(c => c.ok)!
      choose(gAssist, fecharTreino)
      expect(gAssist.state.flags).toContain('arco1:exposicao')
      expect(gAssist.state.hero.items['wanderbuch-eintrag-markt'] ?? 0).toBe(0)

      // ── 2. Caminho autônomo na virada (produção própria sem ajuda na 1ª tentativa) ──
      const gAuto = newGame(freiburg, map, level, {}, rpg)
      gAuto.state.flags.push('arco1:aberto', 'arco1:hanna-ok', 'arco1:opa-ok')
      expect(openDialogNode(gAuto, 'arco1_klara_entrada', 'klara')).toBe(true)
      choose(gAuto, visibleChoices(gAuto).find(c => c.next === 'arco1_virada_ohne')!)
      expect(gAuto.state.node).toBe('arco1_virada_ohne')

      const matched = sayFree(gAuto, 'Eine Kiste aus Holz!', 'escrita')
      expect(matched).not.toBeNull()
      expect(gAuto.state.flags).toContain('arco1:virada-demonstrada')
      expect(gAuto.state.node).toBe('arco1_klara_selo')

      const receberSelo = visibleChoices(gAuto).find(c => c.ok && c.reward?.item === 'wanderbuch-eintrag-markt')!
      expect(receberSelo).toBeDefined()
      choose(gAuto, receberSelo)
      expect(gAuto.state.flags).toContain('arco1:virada-ok')
      expect(gAuto.state.hero.items['wanderbuch-eintrag-markt']).toBe(1)

      // Motor do roteiro reconhece o carimbo conquistado por evidência real
      const prog = avaliarProgressoRoteiro(ROTEIRO, {
        profile: gAuto.state.profile,
        vocab: gAuto.state.vocab,
        flagsPorCidade: { freiburg: gAuto.state.flags },
        completedStoryletsPorCidade: { freiburg: gAuto.state.completedStorylets },
        itensHeroi: gAuto.state.hero.items,
        cidadeAtual: 'freiburg',
        langAtual: 'de',
      })
      expect(prog.carimbosConquistados).toBe(1)
      expect(prog.semanas[0].carimboConquistado).toBe(true)
      expect(prog.semanas[0].viradaConcluida).toBe(true)

      // Ato 5: Ritual da manhã da Hanna agora fica elegível e aplica desconto de amigo
      const viewFinal = {
        level: gAuto.state.level,
        flags: gAuto.state.flags,
        completedStorylets: gAuto.state.completedStorylets,
        npcMemory: gAuto.state.npcMemory,
        hero: gAuto.state.hero,
      }
      expect(resolveNpcNode(viewFinal, freiburg, 'hanna')).toBe('arco1_ritual_hanna')
      expect(openDialogNode(gAuto, 'arco1_ritual_hanna', 'hanna')).toBe(true)
      choose(gAuto, visibleChoices(gAuto).find(c => c.ok)!)
      expect(gAuto.state.flags).toContain('arco1:ritual-feito')
      expect(gAuto.state.npcMemory.hanna?.priceDelta).toBe(-10)
    })
  }
})
