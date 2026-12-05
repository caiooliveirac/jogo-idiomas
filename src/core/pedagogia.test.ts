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
  ASSISTS, CHALLENGE_SCHEMA, MODALIDADES, SAVE_VERSION, SKILLS,
  applyEvidence, applyEvidenceByLang, canPlayQuest, emptyLangProfile, forecast,
  migrate, pedagogicalReward, priorities, rankQuests, saveV, scoreEvidence,
  validateChallenge, vocabReviewEvidence, type Evidence,
} from './pedagogia.ts'
import { DAY_MS, emptyVocabStore, review, saveWord } from './vocab.ts'
import { toReview, type Lex } from './lexicon.ts'
import { applyReward, gainStat, gainXp, newHero } from './rpg.ts'
import { askHelp, choose, grab, newGame, sayFree, step, useGloss, visibleChoices } from './game.ts'
import { runBot } from './bot.ts'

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

  it('assistência reduz estritamente o crédito; reconhecimento assistido conta como exposição e não sobe igual', () => {
    const pleno = scoreEvidence(baseEv({ assists: ['nenhuma'] }))
    const repetir = scoreEvidence(baseEv({ assists: ['repetir'] }))
    const devagar = scoreEvidence(baseEv({ assists: ['devagar'] }))
    const guiada = scoreEvidence(baseEv({ assists: ['escolha-guiada'] }))
    const seta = scoreEvidence(baseEv({ assists: ['seta'] }))
    const glosa = scoreEvidence(baseEv({ assists: ['glosa'] }))
    const glosaGuiada = scoreEvidence(baseEv({ assists: ['glosa', 'escolha-guiada'] }))
    const segundaTentativa = scoreEvidence(baseEv({ firstTry: false, assists: ['nenhuma'] }))

    expect(pleno.nivel).toBe('recuperacao-plena')
    expect(pleno.demonstrado).toBe(1)
    expect(repetir.demonstrado).toBeLessThan(pleno.demonstrado)
    expect(devagar.demonstrado).toBeLessThan(repetir.demonstrado)
    expect(guiada.demonstrado).toBeLessThan(devagar.demonstrado)
    expect(seta.demonstrado).toBeLessThan(guiada.demonstrado)
    expect(glosa.demonstrado).toBeLessThan(seta.demonstrado)
    expect(glosaGuiada.demonstrado).toBeLessThan(glosa.demonstrado)
    expect(segundaTentativa.demonstrado).toBeLessThan(pleno.demonstrado)

    // Reconhecimento assistido conta como exposição (= 1) mas não dá crédito pleno
    expect(glosaGuiada.nivel).toBe('reconhecimento-assistido')
    expect(glosaGuiada.exposicao).toBe(1)
    expect(glosaGuiada.demonstrado).toBeLessThan(0.2)

    // Perfil sobe muito mais com recuperação genuína do que com reconhecimento assistido
    const pPleno = applyEvidence(emptyLangProfile(), baseEv({ assists: ['nenhuma'] }))
    const pAssist = applyEvidence(emptyLangProfile(), baseEv({ assists: ['glosa', 'escolha-guiada'] }))
    expect(pPleno.fala.demonstrado).toBeGreaterThan(pAssist.fala.demonstrado * 5)
    expect(pAssist.fala.exposicao).toBe(1)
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
    const matched = sayFree(gLivre, 'Eine Brezel, bitte')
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
    const evBarco = g.state.evidence.find(e => e.challengeId === DESAFIO_BARCO.id && e.ok)!
    expect(evBarco.assists).toEqual(expect.arrayContaining(['devagar', 'glosa']))
    expect(scoreEvidence(evBarco).demonstrado).toBeLessThan(0.5)
  })

  it('errar barco-isca ou braço do Bächle reduz o crédito de escuta na evidência final', () => {
    const limpo = runBot(newGame(freiburg, freiburgMapa, 'B1', {}, rpg), step)
    const comErroBarco = runBot(newGame(freiburg, freiburgMapa, 'B1', {}, rpg), step, { erros: 1 })
    const comBracoErrado = runBot(newGame(freiburg, freiburgMapa, 'B1', {}, rpg), step, { bracoErrado: true })

    expect(limpo.profile.de.escuta.demonstrado).toBe(1)
    expect(comErroBarco.profile.de.escuta.demonstrado).toBeLessThan(limpo.profile.de.escuta.demonstrado)
    expect(comBracoErrado.profile.de.escuta.demonstrado).toBeLessThan(limpo.profile.de.escuta.demonstrado)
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
    expect(prio.fraquezas[0].skill).toBe('leitura')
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
    expect(migratedFull.vocab.entries['de:boot'].intervaloDias).toBe(2)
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
})

describe('percurso completo nos três níveis', () => {
  it('percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo', () => {
    const resultados: Record<Level, {
      barcoDemonstrado: number
      padariaDemonstrado: number
      padariaLivreDemonstrado: number
    }> = {
      A1: { barcoDemonstrado: 0, padariaDemonstrado: 0, padariaLivreDemonstrado: 0 },
      A2: { barcoDemonstrado: 0, padariaDemonstrado: 0, padariaLivreDemonstrado: 0 },
      B1: { barcoDemonstrado: 0, padariaDemonstrado: 0, padariaLivreDemonstrado: 0 },
    }

    for (const level of LEVELS) {
      // 1. Previsão antes de começar
      const prev = forecast(QUEST_FREIBURG, level)
      expect(prev.bloqueada).toBe(false)
      expect(prev.desafios).toHaveLength(2)
      expect(new Set(prev.desafios.map(d => d.modalidade)).size).toBe(2)
      expect(prev.porSkill.escuta).toBeGreaterThan(0)
      expect(prev.porSkill.fala).toBeGreaterThan(0)

      // 2. Percurso padrão do bot até o fim
      const g = newGame(freiburg, freiburgMapa, level, { now: 1_000_000 }, rpg)
      const s = runBot(g, step)
      expect(s.phase).toBe('fim')

      // 3. Evidência depois nos dois desafios
      const evBarco = s.evidence.filter(e => e.challengeId === DESAFIO_BARCO.id && e.ok)
      const evPadaria = s.evidence.filter(e => e.challengeId === DESAFIO_PADARIA.id && e.ok)
      expect(evBarco.length).toBeGreaterThanOrEqual(1)
      expect(evPadaria.length).toBeGreaterThanOrEqual(1)

      const rew = pedagogicalReward(s.evidence, 'de')
      expect(rew.rpgXp).toBe(0)
      expect(rew.totalEvidencias).toBeGreaterThanOrEqual(2)
      expect(rew.exposicaoPorSkill.escuta).toBeGreaterThan(0)
      expect(rew.exposicaoPorSkill.fala).toBeGreaterThan(0)
      expect(s.profile.de.escuta.exposicao).toBeGreaterThan(0)
      expect(s.profile.de.fala.exposicao).toBeGreaterThan(0)

      // 4. Vocabulário salvo em ambos os desafios (barco + padaria) com áudio referenciado
      const entries = Object.values(s.vocab.entries)
      const vocabBarco = entries.filter(e =>
        e.encontros.some(enc => enc.fonte === 'desafio' && /lena_oi|grito|barco_pego/.test(enc.contexto)),
      )
      const vocabPadaria = entries.filter(e =>
        e.encontros.some(enc => enc.fonte === 'desafio' && /hug_oi|hug_tuete/.test(enc.contexto)),
      )
      expect(vocabBarco.length).toBeGreaterThanOrEqual(1)
      expect(vocabPadaria.length).toBeGreaterThanOrEqual(1)
      expect(vocabBarco.some(e => e.key === 'de:boot' && Boolean(e.audio?.clipId))).toBe(true)
      expect(vocabPadaria.some(e => Boolean(e.audio?.clipId))).toBe(true)

      // 5. Percurso com produção própria (textoLivre) gera crédito maior na padaria
      const sLivre = runBot(newGame(freiburg, freiburgMapa, level, { now: 2_000_000 }, rpg), step, { textoLivre: true })
      expect(sLivre.phase).toBe('fim')

      resultados[level] = {
        barcoDemonstrado: s.profile.de.escuta.demonstrado,
        padariaDemonstrado: s.profile.de.fala.demonstrado,
        padariaLivreDemonstrado: sLivre.profile.de.fala.demonstrado,
      }
      expect(resultados[level].padariaLivreDemonstrado).toBeGreaterThan(resultados[level].padariaDemonstrado)
    }

    // A1 (com seta + glosa) dá menos crédito demonstrado no barco do que A2/B1 (sem seta nem glosa)
    expect(resultados.A1.barcoDemonstrado).toBeLessThan(resultados.A2.barcoDemonstrado)
    expect(resultados.A1.barcoDemonstrado).toBeLessThan(resultados.B1.barcoDemonstrado)
    expect(resultados.B1.barcoDemonstrado).toBe(1)
    expect(resultados.B1.padariaLivreDemonstrado).toBeGreaterThanOrEqual(1)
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
