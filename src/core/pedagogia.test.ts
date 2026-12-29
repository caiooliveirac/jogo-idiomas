// Testes determinísticos do núcleo pedagógico: contrato, evidência, perfil por idioma,
// separação do XP RPG, previsão, prioridades, persistência/migração e percurso completo A1/A2/B1.
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LEVELS, type Level } from './types.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { DESAFIO_BARCO, DESAFIO_PADARIA, DESAFIOS_FREIBURG, QUEST_FREIBURG, QUESTS } from '../content/desafios.ts'
import {
  ASSISTS, CHALLENGE_SCHEMA, ESTAGNACAO_DIAS_PADRAO, MODALIDADES, SAVE_VERSION, SKILLS,
  applyEvidence, applyEvidenceByLang, canPlayQuest, diagnosticoPerfil, emptyLangProfile, forecast,
  migrate, pedagogicalReward, priorities, rankQuests, sanitizeCityProgress, saveV, scoreEvidence,
  validateChallenge, vocabReviewEvidence, type Evidence,
} from './pedagogia.ts'
import { DAY_MS, emptyVocabStore, review, saveWord } from './vocab.ts'
import { toReview, type Lex } from './lexicon.ts'
import { applyReward, gainStat, gainXp, newHero } from './rpg.ts'
import { consultWord, saveWordInGame, askHelp, choose, grab, newGame, sayFree, step, useGloss, visibleChoices } from './game.ts'
import { botTick, runBot } from './bot.ts'

describe('contrato de desafio e cobertura das modalidades', () => {
  it('cada desafio tem versão, modalidade, skill, evidência, assistência e porNivel A1/A2/B1 válidos', () => {
    expect(DESAFIOS_FREIBURG).toHaveLength(2)
    for (const d of DESAFIOS_FREIBURG) {
      const res = validateChallenge(d)
      expect(res.erros).toEqual([])
      expect(res.ok).toBe(true)
      expect(d.v).toBe(CHALLENGE_SCHEMA)
      expect(MODALIDADES).toContain(d.modalidade)
      expect(SKILLS).toContain(d.skill)
      expect(d.evidencia.demonstrado.length).toBeGreaterThan(10)
      expect(d.assistPermitida.length).toBeGreaterThan(0)
      for (const a of d.assistPermitida) expect(ASSISTS).toContain(a)

      // porNivel presente nos 3 níveis com suporte e complexidade específicos, sem triplicar a cena
      const suportes = new Set<string>()
      const complexidades = new Set<string>()
      for (const level of LEVELS) {
        expect(d.porNivel[level].suporte.length).toBeGreaterThan(5)
        expect(d.porNivel[level].complexidade.length).toBeGreaterThan(5)
        suportes.add(d.porNivel[level].suporte)
        complexidades.add(d.porNivel[level].complexidade)
        // Mesmos nós existem em A1/A2/B1 sem duplicar cena
        expect(freiburg.dialog[level][d.contexto.no]).toBeDefined()
        for (const extra of d.contexto.nos ?? []) expect(freiburg.dialog[level][extra]).toBeDefined()
      }
      expect(suportes.size).toBe(3)
      expect(complexidades.size).toBe(3)
    }
  })

  it('os dois desafios do MVP têm modalidades diferentes', () => {
    expect(DESAFIO_BARCO.modalidade).not.toBe(DESAFIO_PADARIA.modalidade)
    expect(new Set(DESAFIOS_FREIBURG.map(d => d.modalidade)).size).toBe(2)
  })

  it('validateChallenge rejeita contrato inválido ou sem porNivel completo', () => {
    const invalido = {
      ...DESAFIO_BARCO,
      v: 99,
      assistPermitida: [],
      porNivel: { ...DESAFIO_BARCO.porNivel, B1: { suporte: '', complexidade: '' } },
    }
    const res = validateChallenge(invalido)
    expect(res.ok).toBe(false)
    expect(res.erros.length).toBeGreaterThanOrEqual(3)
  })
})

describe('evidência, assistência e separação do XP RPG', () => {
  const baseEv = (over: Partial<Evidence> = {}): Evidence => ({
    challengeId: DESAFIO_PADARIA.id,
    lang: 'de',
    skill: 'fala',
    ok: true,
    firstTry: true,
    assists: ['nenhuma'],
    t: 1000,
    ...over,
  })

  it('toda ajuda, escolha guiada, cópia e nova tentativa contam só como exposição', () => {
    expect(scoreEvidence(baseEv()).demonstrado).toBe(1)
    for (const assist of ASSISTS.filter(a => a !== 'nenhuma')) {
      const ev = baseEv({ assists: [assist] })
      expect(scoreEvidence(ev)).toMatchObject({ demonstrado: 0, exposicao: 1, nivel: 'reconhecimento-assistido' })
      expect(applyEvidence(emptyLangProfile(), ev).fala.demonstrado).toBe(0)
      expect(pedagogicalReward([ev]).demonstradoPorSkill).toEqual({})
    }
    expect(scoreEvidence(baseEv({ firstTry: false })).demonstrado).toBe(0)
    expect(scoreEvidence(baseEv({ producaoPropria: false })).demonstrado).toBe(0)
  })

  it('conclusão sem evidência não sobe o perfil e recompensa pedagógica fica zerada', () => {
    const p0 = emptyLangProfile()
    const evConclusao = baseEv({ apenasConclusao: true })
    const scConclusao = scoreEvidence(evConclusao)
    expect(scConclusao.demonstrado).toBe(0)
    expect(scConclusao.exposicao).toBe(0)
    expect(scConclusao.nivel).toBe('sem-evidencia')

    const p1 = applyEvidence(p0, evConclusao)
    expect(p1).toEqual(p0)

    const rew = pedagogicalReward([evConclusao], 'de')
    expect(rew.totalEvidencias).toBe(0)
    expect(rew.demonstradoPorSkill).toEqual({})
    expect(rew.rpgXp).toBe(0)

    // Tentativa incorreta também não sobe proficiência demonstrada (só exposição)
    const evErro = baseEv({ ok: false })
    const pErro = applyEvidence(p0, evErro)
    expect(pErro.fala.demonstrado).toBe(0)
    expect(pErro.fala.exposicao).toBeGreaterThan(0)
  })

  it('ignorar a Lena no jogo não gera evidência positiva nem sobe o perfil', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    g.state.player = { ...freiburgMapa.anchors.lena }
    step(g, 0.1)
    // Aproxima até disparar fuga e abrir lena_oi
    for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    expect(g.state.node).toBe('lena_oi')
    const ignorar = visibleChoices(g).find(c => c.effect === 'ignorar')!
    choose(g, ignorar)
    expect(g.state.flags).toContain('ignorou')
    expect(g.state.evidence).toHaveLength(0)
    expect(g.state.profile.de.escuta.demonstrado).toBe(0)
    expect(g.state.profile.de.fala.demonstrado).toBe(0)
  })

  it('XP e stats do RPG nunca alteram o perfil linguístico demonstrado', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', {}, rpg)
    const before = structuredClone(g.state.profile)

    gainXp(g.state.hero, 500)
    gainStat(g.state.hero, 'escuta', 40)
    gainStat(g.state.hero, 'fala', 40)
    applyReward(g.state.hero, { xp: 200, stat: { leitura: 30, escuta: 20 }, friend: 'Lena', item: 'brezel' }, rpg)

    expect(g.state.hero.level).toBeGreaterThan(3)
    expect(g.state.hero.stats.escuta).toBe(60)
    expect(g.state.profile).toEqual(before)
    expect(g.state.evidence).toHaveLength(0)
    expect(pedagogicalReward(g.state.evidence, 'de').rpgXp).toBe(0)
  })

  it('ganchos em game.ts registram assistências de useGloss, askHelp, choose e sayFree', () => {
    // 1) A2 padaria com glosa + repetir + escolha guiada
    const gAssist = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    gAssist.state.player = { ...freiburgMapa.anchors.hug }
    step(gAssist, 0.1)
    expect(gAssist.state.node).toBe('hug_oi')
    useGloss(gAssist)
    askHelp(gAssist, 'repeat')
    choose(gAssist, visibleChoices(gAssist).find(c => c.ok && !c.info)!)
    const evAssist = gAssist.state.evidence[0]
    expect(evAssist.challengeId).toBe(DESAFIO_PADARIA.id)
    expect(evAssist.assists).toEqual(expect.arrayContaining(['glosa', 'repetir', 'escolha-guiada']))

    // 2) A2 padaria com fala livre (sayFree) sem nenhuma assistência
    const gLivre = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    gLivre.state.player = { ...freiburgMapa.anchors.hug }
    step(gLivre, 0.1)
    expect(gLivre.state.node).toBe('hug_oi')
    const matched = sayFree(gLivre, 'Ich möchte eine Brezel.', 'fala')
    expect(matched?.ok).toBe(true)
    const evLivre = gLivre.state.evidence[0]
    expect(evLivre.challengeId).toBe(DESAFIO_PADARIA.id)
    expect(evLivre.assists).toEqual(['nenhuma'])
    expect(evLivre.producaoPropria).toBe(true)

    expect(scoreEvidence(evLivre).demonstrado).toBe(1)
    expect(scoreEvidence(evAssist).demonstrado).toBeLessThan(scoreEvidence(evLivre).demonstrado)
    expect(gLivre.state.profile.de.fala.demonstrado).toBeGreaterThan(gAssist.state.profile.de.fala.demonstrado)
  })

  it('askHelp e useGloss em lena_oi propagam assistência para a evidência ao pegar o barco', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    g.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    expect(g.state.node).toBe('lena_oi')
    askHelp(g, 'slow')
    useGloss(g)
    choose(g, visibleChoices(g).find(c => c.effect === 'ajudar')!)
    const real = g.state.boats.find(b => !b.decoy)!
    g.state.player = { ...real.pos }
    expect(grab(g)).toBe(true)
    const evBarco = g.state.evidence.find(e => e.challengeId === DESAFIO_BARCO.id && e.ok && e.modalidade === DESAFIO_BARCO.modalidade)!
    expect(evBarco.assists).toEqual(expect.arrayContaining(['devagar', 'glosa']))
    expect(scoreEvidence(evBarco).demonstrado).toBeLessThan(0.5)
  })

  it('errar barco-isca ou braço do Bächle impede demonstração da pista escrita', () => {
    const limpo = runBot(newGame(freiburg, freiburgMapa, 'B1', {}, rpg), step)
    const comErroBarco = runBot(newGame(freiburg, freiburgMapa, 'B1', {}, rpg), step, { erros: 1 })
    const comBracoErrado = runBot(newGame(freiburg, freiburgMapa, 'B1', {}, rpg), step, { bracoErrado: true })

    expect(limpo.profile.de.leitura.demonstrado).toBe(1)
    expect(comErroBarco.profile.de.leitura.demonstrado).toBeLessThan(limpo.profile.de.leitura.demonstrado)
    expect(comBracoErrado.profile.de.leitura.demonstrado).toBeLessThan(limpo.profile.de.leitura.demonstrado)
    expect(comBracoErrado.evidence.some(e => e.challengeId === DESAFIO_BARCO.id && !e.ok)).toBe(true)
  })
})

describe('previsão, prioridades e ausência de bloqueio por CEFR', () => {
  it('nenhuma aventura fica bloqueada por nível CEFR (inclusive perfil zerado em B1)', () => {
    const zerado = emptyLangProfile()
    for (const level of LEVELS) {
      const fc = forecast(QUEST_FREIBURG, level)
      expect(fc.bloqueada).toBe(false)
      expect(fc.totalOportunidades).toBeGreaterThan(0)
      expect(fc.desafios).toHaveLength(2)
      expect(canPlayQuest(QUEST_FREIBURG, zerado, level).allowed).toBe(true)
    }
    const prio = priorities(zerado, emptyVocabStore(), ['padaria'])
    const ranked = rankQuests(QUESTS, prio, 'B1')
    expect(ranked[0].bloqueada).toBe(false)
    expect(ranked[0].scoreInteresse).toBeGreaterThan(0)
    expect(ranked[0].scoreFraqueza).toBeGreaterThan(0)
  })

  it('priorities devolve fraquezas, interesses e revisões pendentes ordenadas', () => {
    const t0 = 1_700_000_000_000
    let p = emptyLangProfile()
    p = applyEvidence(p, { challengeId: 'c1', lang: 'de', skill: 'escuta', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })
    p = applyEvidence(p, { challengeId: 'c2', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['glosa', 'escolha-guiada'], t: t0 })
    p = applyEvidence(p, { challengeId: 'c3', lang: 'de', skill: 'leitura', ok: false, firstTry: false, assists: ['nenhuma'], t: t0 })

    const store = emptyVocabStore()
    saveWord(store, { lang: 'de', termo: 'die Tüte', pt: 'o saquinho', contexto: 'hug_tuete', fonte: 'desafio', now: t0 })
    saveWord(store, { lang: 'de', termo: 'das Boot', pt: 'o barco', contexto: 'lena_oi', fonte: 'desafio', now: t0 })
    review(store, 'das Boot', 'recuperou', { lang: 'de', now: t0 }) // due avança +1 dia
    const evVocab = vocabReviewEvidence(store.entries['de:boot'], 'recuperou', t0)
    p = applyEvidence(p, evVocab)

    const prio = priorities(p, store, ['Padaria', 'cidade', 'padaria'], { lang: 'de', now: t0 + 1000 })
    // leitura teve exposição mas demonstrado = 0 -> vem primeiro nas fraquezas!
    expect(prio.fraquezas[0].skill).toBe('fala')
    expect(prio.fraquezas[0].demonstrado).toBe(0)
    expect(prio.fraquezas[0].exposicao).toBeGreaterThan(0)
    // escuta e vocabulario têm demonstrado = 1 -> ficam no fim das fraquezas
    const lastTwo = prio.fraquezas.slice(-2).map(x => x.skill)
    expect(lastTwo).toEqual(expect.arrayContaining(['escuta', 'vocabulario']))
    // interesses normalizados e deduplicados
    expect(prio.interesses).toEqual(['padaria', 'cidade'])
    // só 'die Tüte' está vencida agora ('das Boot' vence em +1 dia)
    expect(prio.revisoes.map(r => r.termo)).toEqual(['die Tüte'])
    // depois de 2 dias ambas vencem
    const prioDepois = priorities(p, store, ['padaria'], { lang: 'de', now: t0 + 2 * DAY_MS })
    expect(prioDepois.revisoes).toHaveLength(2)
  })
})

describe('persistência versionada (saveV / migrate) e isolamento por idioma', () => {
  it('saveV e migrate fazem round-trip completo de perfil multi-idioma e vocab sem localStorage', () => {
    const t0 = 1_700_000_000_000
    let profiles = applyEvidenceByLang({}, { challengeId: DESAFIO_BARCO.id, lang: 'de', skill: 'escuta', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })
    profiles = applyEvidenceByLang(profiles, { challengeId: 'strasbourg:roux_oi', lang: 'fr', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })

    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'hug_oi', fonte: 'desafio', now: t0 })
    saveWord(vocab, { lang: 'fr', termo: 'le croissant', pt: 'o croissant', contexto: 'roux_oi', fonte: 'dialogo', now: t0 })
    review(vocab, 'die Brezel', 'recuperou', { lang: 'de', now: t0 })

    const hero = newHero('freiburg')
    gainXp(hero, 80)

    const raw = saveV({ visitas: 4, lenaAmiga: true, hero, profile: profiles, vocab, interesses: ['padaria', 'cidade'] })
    expect(typeof raw).toBe('string')
    const parsed = JSON.parse(raw)
    expect(parsed.v).toBe(SAVE_VERSION)

    const restored = migrate(raw)
    expect(restored.v).toBe(SAVE_VERSION)
    expect(restored.visitas).toBe(4)
    expect(restored.lenaAmiga).toBe(true)
    expect(restored.profile.de.escuta.demonstrado).toBe(1)
    expect(restored.profile.de.fala.demonstrado).toBe(0)
    expect(restored.profile.fr.fala.demonstrado).toBe(1)
    expect(restored.profile.fr.escuta.demonstrado).toBe(0)
    expect(restored.vocab.entries['de:brezel'].intervaloDias).toBe(1)
    expect(restored.vocab.entries['fr:croissant'].termo).toBe('le croissant')
    expect(restored.interesses).toEqual(['padaria', 'cidade'])
    expect(restored.hero?.level).toBe(hero.level)
  })

  it('migra save antigo `{lex}` (v1 sem campo v) para vocab mantendo toReview e sem converter XP em perfil', () => {
    const legacyLex: Lex = {
      'die Tüte': { heard: 3, understood: 2, said: 0, last: 50 },
      'das Boot': { heard: 4, understood: 3, said: 2, last: 80 },
    }
    const legacyHero = newHero('freiburg')
    gainXp(legacyHero, 300)
    gainStat(legacyHero, 'escuta', 25)

    // Save antigo completo (como em main.ts)
    const migratedFull = migrate(
      { visitas: 2, lenaAmiga: true, lex: legacyLex, hero: legacyHero },
      { defaultLang: 'de', lexicon: freiburg.lexicon, now: 1000 },
    )
    expect(migratedFull.v).toBe(SAVE_VERSION)
    expect(migratedFull.visitas).toBe(2)
    expect(migratedFull.lenaAmiga).toBe(true)
    expect(migratedFull.vocab.entries['de:tüte'].pt).toBe('o saquinho')
    expect(migratedFull.vocab.entries['de:tüte'].intervaloDias).toBe(0)
    expect(migratedFull.vocab.entries['de:boot'].intervaloDias).toBe(0)
    expect(toReview(migratedFull.vocab, 5, 1000)).toContain('die Tüte')
    expect(toReview(migratedFull.lex, 5, 1000)).toContain('die Tüte')
    // XP/stats do save antigo NÃO viram proficiência demonstrada!
    expect(migratedFull.profile).toEqual({})

    // Save antigo mínimo contendo apenas `{lex}` (inclusive em JSON string)
    const migratedMin = migrate(JSON.stringify({ lex: legacyLex }), { defaultLang: 'de', lexicon: freiburg.lexicon, now: 1000 })
    expect(migratedMin.vocab.entries['de:tüte'].understood).toBe(2)
    expect(migratedMin.vocab.entries['de:boot'].said).toBe(2)

    // JSON corrompido não quebra
    expect(migrate('{invalido')).toMatchObject({ v: SAVE_VERSION, profile: {}, lex: {} })
  })

  it('newGame carrega profile e vocab salvos via Memory e mantém idiomas isolados entre Freiburg e Strasbourg', () => {
    const sDe = runBot(newGame(freiburg, freiburgMapa, 'B1', { now: 10_000 }, rpg), step, { textoLivre: true })
    const gFr = newGame(strasbourg, strasbourgMapa, 'A2', { profile: sDe.profile, vocab: sDe.vocab, now: 20_000 }, rpg)
    const sFr = runBot(gFr, step)

    expect(sFr.phase).toBe('fim')
    // Perfil de alemão preservado intacto ao jogar em francês
    expect(sFr.profile.de).toEqual(sDe.profile.de)
    expect(sFr.profile.fr).toBeDefined()
    expect(sFr.vocab.entries['de:boot']).toBeDefined()
    expect(sFr.vocab.entries['fr:croissant']).toBeDefined()
  })

  it('saveV v3 e migrate preservam level, progresso por cidade, evidências, choiceReasons e são idempotentes', () => {
    const evBarco: Evidence = {
      challengeId: DESAFIO_BARCO.id,
      lang: 'de',
      skill: 'leitura',
      ok: true,
      firstTry: true,
      assists: ['nenhuma'],
      t: 12_345,
      modalidade: 'leitura-identificar',
      detalhe: 'Identificou o barco após a pista escrita.',
    }
    const raw = saveV({
      visitas: 2,
      lenaAmiga: true,
      level: 'B1',
      progresso: {
        freiburg: {
          flags: ['devolvido', 'pego', 'falou_lena', 'ajudando', 'rennen_aberto'],
          boat: 'devolvido',
          evidence: [evBarco],
          savedByChallenge: { [DESAFIO_BARCO.id]: ['de:boot'] },
          choiceReasons: { [DESAFIO_BARCO.id]: 'habilidade' },
        },
      },
    })
    const m1 = migrate(raw)
    expect(m1.v).toBe(3)
    expect(m1.level).toBe('B1')
    expect(m1.progresso.freiburg).toMatchObject({
      boat: 'devolvido',
      flags: ['devolvido', 'pego', 'amiga'],
      savedByChallenge: { [DESAFIO_BARCO.id]: ['de:boot'] },
      choiceReasons: { [DESAFIO_BARCO.id]: 'habilidade' },
    })
    expect(m1.progresso.freiburg.evidence).toEqual([evBarco])
    // Idempotência: migrate(saveV(x)) === x
    expect(migrate(saveV(m1))).toEqual(m1)
  })

  it('migra save v2 (save existente do Caio) inferindo progresso de lenaAmiga e itens sem fabricar proficiência', () => {
    const hero = newHero('freiburg')
    gainXp(hero, 150)
    hero.items = { brezel: 1, croissant: 1 }
    const v2Save = JSON.stringify({
      v: 2,
      visitas: 1,
      lenaAmiga: true,
      lex: { 'das Boot': { heard: 4, understood: 2, said: 1, last: 500 } },
      hero,
      profile: {},
      vocab: emptyVocabStore(),
      interesses: ['padaria'],
    })

    const m = migrate(v2Save)
    expect(m.v).toBe(SAVE_VERSION)
    expect(m.lenaAmiga).toBe(true)
    expect(m.progresso.freiburg.boat).toBe('devolvido')
    expect(m.progresso.freiburg.flags).toEqual(expect.arrayContaining(['devolvido', 'amiga', 'padaria', 'item:Brezel']))
    expect(m.progresso.strasbourg.flags).toContain('roux')
    // Jamais fabrica proficiência demonstrada nem evidência a partir de flags/XP
    expect(m.profile).toEqual({})
    expect(m.progresso.freiburg.evidence).toEqual([])
    expect(m.progresso.strasbourg.evidence).toEqual([])
    expect(migrate(saveV(m))).toEqual(m)

    // Save v2 com perfil real + vocabulário SRS existentes preserva ambos intactos durante a migração para v3
    const vocabSrs = emptyVocabStore()
    saveWord(vocabSrs, { lang: 'de', termo: 'das Boot', pt: 'o barco', contexto: 'lena_oi', fonte: 'desafio', now: 10_000 })
    review(vocabSrs, 'das Boot', 'recuperou', { lang: 'de', now: 10_000 })
    const profReal = applyEvidenceByLang({}, {
      challengeId: DESAFIO_PADARIA.id, lang: 'de', skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: 10_000, producaoPropria: true,
    })
    const v2ComDados = JSON.stringify({
      v: 2,
      visitas: 2,
      lenaAmiga: true,
      lex: {},
      hero,
      profile: profReal,
      vocab: vocabSrs,
      interesses: ['padaria'],
    })
    const m2 = migrate(v2ComDados)
    expect(m2.v).toBe(SAVE_VERSION)
    expect(m2.profile).toEqual(profReal)
    expect(m2.vocab.entries['de:boot']).toMatchObject({ saved: true, recuperacoes: 1, intervaloDias: 1, due: 10_000 + DAY_MS })
    expect(m2.progresso.freiburg.boat).toBe('devolvido')
    expect(migrate(saveV(m2))).toEqual(m2)
  })

  it('save v3 com progresso vazio (nova visita) não reinventa devolvido a partir de lenaAmiga', () => {
    const raw = saveV({ visitas: 3, lenaAmiga: true, level: 'A2', progresso: {} })
    const m = migrate(raw)
    expect(m.v).toBe(3)
    expect(m.lenaAmiga).toBe(true)
    expect(m.progresso).toEqual({})
  })

  it('sanitizeCityProgress evita softlock ao fechar no meio da perseguição, padaria ou corrida', () => {
    // Fechar durante perseguição ou segurando barco sem devolver
    const midChase = sanitizeCityProgress({
      boat: 'fugindo',
      flags: ['falou_lena', 'reabriu', 'ajudando', 'ignorou', 'saudou', 'pego', 'amiga', 'item:Brezel', 'reencontro', 'rennen_aberto'],
      evidence: [],
      savedByChallenge: {},
      choiceReasons: {},
    })
    expect(midChase.boat).toBe('antes')
    expect(midChase.flags).toEqual([])

    const midCarry = sanitizeCityProgress({
      boat: 'pego',
      flags: ['pego', 'ajudando', 'falou_lena'],
      evidence: [],
      savedByChallenge: {},
      choiceReasons: {},
    })
    expect(midCarry.boat).toBe('antes')
    expect(midCarry.flags).toEqual([])

    // Fechar no meio da corrida (rennen_aberto sem venceu/perdeu/rennen:nein)
    const midRace = sanitizeCityProgress({
      boat: 'devolvido',
      flags: ['devolvido', 'padaria', 'reencontro', 'rennen_aberto'],
      evidence: [],
      savedByChallenge: {},
      choiceReasons: {},
    })
    expect(midRace.boat).toBe('devolvido')
    expect(midRace.flags).toContain('devolvido')
    expect(midRace.flags).toContain('padaria')
    expect(midRace.flags).toContain('reencontro')
    expect(midRace.flags).not.toContain('rennen_aberto')
  })
})

describe('percurso completo nos três níveis', () => {
  it('percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo', () => {
    for (const level of LEVELS) {
      const prev = forecast(QUEST_FREIBURG, level)
      expect(prev.bloqueada).toBe(false)
      expect(new Set(prev.desafios.map(d => d.modalidade)).size).toBe(2)

      const g = newGame(freiburg, freiburgMapa, level, { now: 1_000_000 }, rpg)
      let barcoSalvo = false, padariaSalva = false
      while (g.state.phase !== 'fim' && g.state.t < 600) {
        if (g.state.node === 'lena_oi' && !barcoSalvo) {
          consultWord(g, 'Boot', 'desafio', 'lena_oi')
          saveWordInGame(g, 'das Boot', 'desafio', 'lena_oi')
          barcoSalvo = true
        }
        if (g.state.node === 'hug_oi' && !padariaSalva) {
          consultWord(g, 'Brezel', 'desafio', 'hug_oi')
          saveWordInGame(g, 'die Brezel', 'desafio', 'hug_oi')
          padariaSalva = true
        }
        botTick(g)
        step(g, 1 / 30)
      }
      const s = g.state
      expect(s.phase).toBe('fim')
      for (const ch of DESAFIOS_FREIBURG) {
        const ev = s.evidence.filter(e => e.challengeId === ch.id)
        expect(ev.some(e => e.ok)).toBe(true)
        const rew = pedagogicalReward(ev, 'de')
        expect(rew.rpgXp).toBe(0)
        expect(rew.demonstradoPorSkill).toEqual({})
        expect(rew.totalEvidencias).toBeGreaterThan(0)
        expect(s.savedByChallenge[ch.id]).toHaveLength(1)
      }
      expect(Object.values(s.vocab.entries).filter(e => e.saved).map(e => e.key).sort()).toEqual(['de:boot', 'de:brezel'])
      expect(s.profile.de.escuta.demonstrado).toBe(0)
      expect(s.profile.de.fala.demonstrado).toBe(0)
      expect(s.profile.de.vocabulario.demonstrado).toBe(0)
    }
  })
})

describe('pureza de src/core/', () => {
  it('nenhum módulo de produção em src/core/ importa DOM, three.js, áudio ou rede', () => {
    const dir = join(process.cwd(), 'src/core')
    const files = readdirSync(dir).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      const src = readFileSync(join(dir, f), 'utf8')
      const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
      expect(code, `${f} não deve importar three`).not.toMatch(/from\s+['"]three/)
      expect(code, `${f} não deve importar audio/ui/render`).not.toMatch(/from\s+['"]\.\.\/(audio|ui|render)/)
      expect(code, `${f} não deve acessar DOM/localStorage/fetch`).not.toMatch(/\b(document|window|localStorage|sessionStorage|HTMLAudioElement|fetch)\b/)
    }
  })
})

describe('regressões adversariais da integração t4', () => {
  function bakery(level: Level = 'B1') {
    const g = newGame(freiburg, freiburgMapa, level, { now: 1000 }, rpg)
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    expect(g.state.node).toBe('hug_oi')
    return g
  }

  it('nem modalidade de escolha sem tag de ajuda nem fala/escrita/cloze sem produção própria pontuam', () => {
    const base: Evidence = { challengeId: 'x', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: [], t: 1 }
    for (const modalidade of ['escolha-dialogo', 'fala-livre', 'escrita-curta', 'cloze'] as const) {
      expect(scoreEvidence({ ...base, modalidade }).demonstrado).toBe(0)
    }
  })

  it('cópia das opções e texto aceito apenas por aproximação não validam escrita nem recuperação', () => {
    for (const text of ['Dann nehme ich eine Laugenstange.', 'nehme Laugenstange xyz']) {
      const g = bakery()
      expect(sayFree(g, text)?.ok).toBe(true)
      const ev = g.state.evidence.find(e => e.challengeId === DESAFIO_PADARIA.id)!
      expect(ev.assists).toContain('escolha-guiada')
      expect(scoreEvidence(ev).demonstrado).toBe(0)
      expect(g.state.profile.de.escrita.demonstrado).toBe(0)
      expect(g.state.vocab.entries['de:laugenstange'].recuperacoes).toBe(0)
      expect(g.state.vocab.entries['de:laugenstange'].intervaloDias).toBe(0)
    }
  })

  it('tentativa livre não reconhecida entra na contagem e não permite crédito na correção', () => {
    const g = bakery()
    expect(sayFree(g, 'xyz')).toBeNull()
    expect(g.state.nodeMistakes).toBe(1)
    expect(sayFree(g, 'Ich möchte eine Laugenstange.')?.ok).toBe(true)
    const ev = g.state.evidence.at(-1)!
    expect(ev.firstTry).toBe(false)
    expect(scoreEvidence(ev).demonstrado).toBe(0)
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
  })

  it('produção validada distingue teclado e reconhecimento de voz, sem inferir gramática', () => {
    for (const input of ['escrita', 'fala'] as const) {
      const g = bakery()
      expect(sayFree(g, 'Ich hätte gern eine Laugenstange.', input)?.ok).toBe(true)
      expect(g.state.profile.de[input].demonstrado).toBe(1)
      expect(g.state.profile.de[input === 'fala' ? 'escrita' : 'fala'].demonstrado).toBe(0)
      expect(g.state.profile.de.gramatica.demonstrado).toBe(0)
      // Palavra ainda visível na opção não é recuperação ativa.
      expect(g.state.vocab.entries['de:laugenstange'].recuperacoes).toBe(0)
    }
  })

  it('só termo recuperado em resposta validada, fora das pistas, avança a fila única', () => {
    const g = bakery('A2')
    const entry = saveWordInGame(g, 'danke', 'desafio')
    expect(entry.intervaloDias).toBe(0)
    expect(sayFree(g, 'Danke, ich hätte gern eine Brezel.')?.ok).toBe(true)
    expect(g.state.profile.de.escrita.demonstrado).toBe(1)
    expect(g.state.profile.de.vocabulario.demonstrado).toBe(1)
    expect(entry.recuperacoes).toBe(1)
    expect(entry.intervaloDias).toBe(1)
    expect(entry.due).toBe(1100 + DAY_MS)
    expect(g.state.vocab.entries['de:brezel'].recuperacoes).toBe(0)
  })

  it('glosa A2, repetir, devagar e painel B1 impedem crédito e avanço de intervalo em texto livre', () => {
    const aids = [
      { level: 'A2' as const, do: (g: ReturnType<typeof bakery>) => useGloss(g), tag: 'glosa' },
      { level: 'A2' as const, do: (g: ReturnType<typeof bakery>) => askHelp(g, 'repeat'), tag: 'repetir' },
      { level: 'A2' as const, do: (g: ReturnType<typeof bakery>) => askHelp(g, 'slow'), tag: 'devagar' },
      { level: 'B1' as const, do: (g: ReturnType<typeof bakery>) => consultWord(g, 'Laugenstange', 'desafio', 'oferta'), tag: 'painel' },
      { level: 'A1' as const, do: () => {}, tag: 'glosa' },
    ]
    for (const aid of aids) {
      const g = bakery(aid.level)
      aid.do(g)
      const text = aid.level === 'B1' ? 'Ich möchte eine Laugenstange.' : 'Ich möchte eine Brezel.'
      expect(sayFree(g, text)?.ok).toBe(true)
      expect(g.state.evidence.at(-1)!.assists).toContain(aid.tag)
      expect(g.state.profile.de.escrita.demonstrado).toBe(0)
      expect(Object.values(g.state.vocab.entries).every(e => e.recuperacoes === 0 && e.intervaloDias === 0)).toBe(true)
    }
  })

  it('painel da previsão antes do nó e consulta durante a perseguição marcam o desafio certo', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 })
    consultWord(g, 'Boot', 'quest', 'previsão', DESAFIO_BARCO.id)
    g.state.player = { ...g.state.posAtividade.lena }
    step(g, 0.1)
    choose(g, visibleChoices(g).find(c => c.effect === 'ajudar')!)
    expect(g.state.node).toBeNull()
    consultWord(g, 'links', 'desafio', 'balão')
    useGloss(g)
    g.state.player = { ...g.state.boats.find(b => !b.decoy)!.pos }
    expect(grab(g)).toBe(true)
    const ev = g.state.evidence.at(-1)!
    expect(ev.modalidade).toBe(DESAFIO_BARCO.modalidade)
    expect(ev.assists).toEqual(expect.arrayContaining(['painel', 'glosa']))
    expect(scoreEvidence(ev).demonstrado).toBe(0)
  })

  it('resgatar sem pista ou com seta não demonstra escuta nem leitura autônoma', () => {
    for (const level of ['A1', 'B1'] as const) {
      const g = newGame(freiburg, freiburgMapa, level)
      const lp = g.state.posAtividade.lena
      g.state.player = { x: lp.x + 8, z: lp.z }
      step(g, 0.1)
      expect(g.state.node).toBeNull()
      g.state.player = { ...g.state.boats.find(b => !b.decoy)!.pos }
      expect(grab(g)).toBe(true)
      const ev = g.state.evidence.at(-1)!
      expect(scoreEvidence(ev).demonstrado).toBe(0)
      if (level === 'A1') expect(ev.assists).toContain('seta')
      else expect(ev.apenasConclusao).toBe(true)
      expect(g.state.profile.de.escuta.demonstrado).toBe(0)
      expect(g.state.profile.de.leitura.demonstrado).toBe(0)
    }
  })
})

it('conteúdo permanece dados e catálogo de cada cidade aponta para seus nós reais nos três níveis', () => {
  for (const city of [freiburg, strasbourg]) {
    for (const ch of city.challenges ?? []) {
      expect(validateChallenge(ch).ok).toBe(true)
      expect(ch.lang).toBe(city.lang)
      expect(
        city.npcs.some(n => n.id === ch.contexto.npc)
        || Boolean(city.spots?.some(sp => sp.id === ch.contexto.npc)),
      ).toBe(true)
      for (const level of LEVELS) for (const id of [ch.contexto.no, ...(ch.contexto.nos ?? [])]) {
        expect(city.dialog[level][id], id).toBeDefined()
      }
    }
  }
  for (const file of readdirSync(join(process.cwd(), 'src/content')).filter(x => x.endsWith('.ts'))) {
    const src = readFileSync(join(process.cwd(), 'src/content', file), 'utf8')
    for (const line of src.split('\n').filter(l => l.startsWith('import') && l.includes('../core/'))) {
      expect(line, file).toMatch(/^import (?:type |\{ (?:CHALLENGE_SCHEMA|loadStoryletPack|loadCityPack), type )/)
    }
    expect(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')).not.toMatch(/\b(document|window|localStorage|fetch)\b/)
  }
})

it('spec versionada no patch do vault cita testes existentes', () => {
  const patch = readFileSync(join(process.cwd(), 'docs/vault-patch.md'), 'utf8')
  const refs = [...patch.matchAll(/`(\w+\.test\.ts) › ([^`]+?)`/g)].filter(m => !m[2].includes('nome'))
  expect(refs.length).toBeGreaterThan(2)
  for (const [, file, name] of refs) expect(readFileSync(join(process.cwd(), 'src/core', file), 'utf8')).toContain(name)
})

describe('endurecimento pedagógico: cloze, confiança de fala, diagnóstico e estagnação (#1074)', () => {
  it('scoreEvidence exige producaoPropria === true na modalidade cloze para crédito pleno', () => {
    const base: Evidence = {
      challengeId: 'freiburg-lukas-comercio',
      lang: 'de',
      skill: 'gramatica',
      modalidade: 'cloze',
      ok: true,
      firstTry: true,
      assists: ['nenhuma'],
      t: 1000,
    }
    expect(scoreEvidence(base)).toMatchObject({ demonstrado: 0, exposicao: 1, nivel: 'reconhecimento-assistido', fatorAssistencia: 0 })
    expect(scoreEvidence({ ...base, producaoPropria: false })).toMatchObject({ demonstrado: 0, nivel: 'reconhecimento-assistido' })
    expect(scoreEvidence({ ...base, producaoPropria: true })).toMatchObject({ demonstrado: 1, exposicao: 1, nivel: 'recuperacao-plena', fatorAssistencia: 1 })
    expect(scoreEvidence({ ...base, producaoPropria: true, assists: ['glosa'] })).toMatchObject({ demonstrado: 0, nivel: 'reconhecimento-assistido' })
    expect(scoreEvidence({ ...base, producaoPropria: true, firstTry: false })).toMatchObject({ demonstrado: 0, nivel: 'exposicao' })
    expect(scoreEvidence({ ...base, producaoPropria: true, ok: false })).toMatchObject({ demonstrado: 0, exposicao: 0.3, nivel: 'exposicao' })
  })

  it('Evidence.confiancaFala é sanitizada para [0, 1] e omitida quando ausente ou inválida sem quebrar saves', () => {
    const clean = sanitizeCityProgress({
      flags: [],
      boat: 'antes',
      savedByChallenge: {},
      choiceReasons: {},
      evidence: [
        { challengeId: 'c1', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 10, modalidade: 'fala-livre', producaoPropria: true, confiancaFala: 0.87 },
        { challengeId: 'c2', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 20, confiancaFala: 1.8 },
        { challengeId: 'c3', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 30, confiancaFala: -0.4 },
        { challengeId: 'c4', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 40, confiancaFala: Number.NaN },
        { challengeId: 'c5', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 50, confiancaFala: Number.POSITIVE_INFINITY },
        { challengeId: 'c6', lang: 'de', skill: 'fala', ok: true, firstTry: true, assists: ['nenhuma'], t: 60, confiancaFala: '0.9' },
        { challengeId: 'c7', lang: 'de', skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: 70 },
      ],
    })
    expect(clean.evidence[0].confiancaFala).toBe(0.87)
    expect(clean.evidence[1].confiancaFala).toBe(1)
    expect(clean.evidence[2].confiancaFala).toBe(0)
    expect('confiancaFala' in clean.evidence[3]).toBe(false)
    expect('confiancaFala' in clean.evidence[4]).toBe(false)
    expect('confiancaFala' in clean.evidence[5]).toBe(false)
    expect('confiancaFala' in clean.evidence[6]).toBe(false)

    // Round-trip completo em saveV / migrate preserva confiancaFala válida e mantém idempotência
    const raw = saveV({ progresso: { freiburg: clean } })
    const restored = migrate(raw)
    expect(restored.progresso.freiburg.evidence[0].confiancaFala).toBe(0.87)
    expect('confiancaFala' in restored.progresso.freiburg.evidence[6]).toBe(false)
    expect(migrate(saveV(restored))).toEqual(restored)
  })

  it('diagnosticoPerfil reporta equilíbrio compreensão vs produção, zeradas e estagnadas sem reduzir demonstrado', () => {
    const t0 = 1_700_000_000_000
    const vazio = diagnosticoPerfil(emptyLangProfile(), t0)
    expect(vazio.equilibrio).toBe('sem-dados')
    expect(vazio.zeradas).toEqual(SKILLS)
    expect(vazio.estagnadas).toEqual([])

    // Só compreensão (leitura + vocabulário)
    let p = emptyLangProfile()
    p = applyEvidence(p, { challengeId: 'c1', lang: 'de', skill: 'leitura', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })
    p = applyEvidence(p, { challengeId: 'c2', lang: 'de', skill: 'leitura', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })
    p = applyEvidence(p, { challengeId: 'v1', lang: 'de', skill: 'vocabulario', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })
    const snapshot = structuredClone(p)
    const dComp = diagnosticoPerfil(p, t0 + 20 * DAY_MS)
    expect(p).toEqual(snapshot) // nunca muta nem diminui demonstrado
    expect(dComp.compreensao).toBe(2)
    expect(dComp.producao).toBe(0)
    expect(dComp.vocabulario).toBe(1)
    expect(dComp.totalDemonstrado).toBe(3)
    expect(dComp.equilibrio).toBe('so-compreensao')
    expect(dComp.zeradas).toEqual(['escuta', 'fala', 'escrita', 'gramatica'])
    expect(dComp.estagnadas.map(e => e.skill)).toEqual(['leitura', 'vocabulario'])
    expect(dComp.estagnadas[0].diasSemPratica).toBe(20)

    // Sem `now`, não inventa estagnação
    expect(diagnosticoPerfil(p).estagnadas).toEqual([])

    // Equilibrado com prática recente em produção e estagnação só em leitura
    p = applyEvidence(p, { challengeId: 'c3', lang: 'de', skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 + 18 * DAY_MS, modalidade: 'escrita-curta', producaoPropria: true })
    p = applyEvidence(p, { challengeId: 'c4', lang: 'de', skill: 'gramatica', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 + 19 * DAY_MS, modalidade: 'cloze', producaoPropria: true })
    const dEq = diagnosticoPerfil(p, t0 + 20 * DAY_MS)
    expect(dEq.compreensao).toBe(2)
    expect(dEq.producao).toBe(2)
    expect(dEq.proporcaoProducao).toBe(0.5)
    expect(dEq.equilibrio).toBe('equilibrado')
    expect(dEq.estagnadas.map(e => e.skill)).toEqual(['leitura', 'vocabulario'])
    expect(dEq.zeradas).toEqual(['escuta', 'fala'])
  })

  it('priorities reflete estagnação no motivo quando opts.now indica >= 14 dias sem prática', () => {
    const t0 = 1_700_000_000_000
    let p = emptyLangProfile()
    p = applyEvidence(p, { challengeId: 'c1', lang: 'de', skill: 'leitura', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 })
    p = applyEvidence(p, { challengeId: 'c2', lang: 'de', skill: 'escrita', ok: true, firstTry: true, assists: ['nenhuma'], t: t0 + 18 * DAY_MS, modalidade: 'escrita-curta', producaoPropria: true })

    const prio = priorities(p, emptyVocabStore(), [], { lang: 'de', now: t0 + (ESTAGNACAO_DIAS_PADRAO + 6) * DAY_MS })
    const itemLeitura = prio.fraquezas.find(f => f.skill === 'leitura')!
    const itemEscrita = prio.fraquezas.find(f => f.skill === 'escrita')!
    expect(itemLeitura.motivo).toContain('20 dias')
    expect(itemEscrita.motivo).not.toContain('dias')
    // Habilidades zeradas continuam na frente das demonstradas (ordenação preservada)
    expect(prio.fraquezas.slice(0, 4).every(f => f.demonstrado === 0)).toBe(true)
  })
})
