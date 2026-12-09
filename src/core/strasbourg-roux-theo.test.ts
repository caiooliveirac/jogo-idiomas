// Testes dos capítulos diários, cenas semGlosa e consequências cruzadas de Madame Roux e Théo (Strasbourg).
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { lerCaderno } from './caderno.ts'
import { pontosDemonstrados, pontosDoElo, trofeu } from './elos.ts'
import { capituloAtual, choose, glossAgora, has, newGame, openDialogNode, sayFree, step, visibleChoices, type Game } from './game.ts'
import { LEVELS, type Level } from './types.ts'
import { DAY_MS, emptyVocabStore, saveWord } from './vocab.ts'
import { renderDialogHtml } from '../ui/hud.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
// Segunda-feira 07/12/2026 às 09:00 (horário local: periodo:manha, dia:seg).
const SEG_MANHA = new Date(2026, 11, 7, 9, 0).getTime()

function jogo(level: Level, flags: string[] = [], opts: { now?: number; ultimaSessao?: number; vocab?: ReturnType<typeof emptyVocabStore>; mem?: SavedState } = {}) {
  const now = opts.now ?? SEG_MANHA
  const g = newGame(
    strasbourg,
    strasbourgMapa,
    level,
    opts.mem
      ? {
          hero: opts.mem.hero ? { ...opts.mem.hero, city: 'strasbourg' } : undefined,
          profile: opts.mem.profile,
          vocab: opts.mem.vocab,
          progress: opts.mem.progresso.strasbourg,
          progresso: opts.mem.progresso,
          now,
        }
      : { now, ultimaSessao: opts.ultimaSessao, vocab: opts.vocab },
    rpg,
  )
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}

function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + dx, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const naRoux = (g: Game) => chegar(g, ROUX.at)
const noEstojo = (g: Game) => chegar(g, ESTOJO.at, 0)
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')

describe.each(LEVELS)('ritual diário da Madame Roux (%s)', level => {
  const POS_CAPS = ['roux', 'roux:four', 'roux:quartier', 'roux:weekend', 'roux:retour-theo']

  it('muda com o dia da semana, período, ausência e elo; não repete no mesmo dia e reabre no dia seguinte', () => {
    const seg = jogo(level, POS_CAPS, { now: SEG_MANHA })
    expect(capituloAtual(seg.state, ROUX)?.node).toBe('roux_dia')
    naRoux(seg)
    expect(seg.state.node).toBe('roux_dia')
    expect(falas(seg)).toMatch(/lundi|Lundi/)
    expect(falas(seg)).toMatch(/matin/)

    // Compra cotidiana (pão) fecha o ritual e marca o dia como concluído.
    const pedirPain = visibleChoices(seg).find(c => c.reward?.item === 'pain')!
    expect(pedirPain).toBeDefined()
    choose(seg, pedirPain)
    expect(seg.state.node).toBeNull()
    expect(seg.state.hero.items.pain).toBe(1)
    expect(seg.state.flags).toContain('roux:habitue')
    // Não repete no mesmo dia.
    expect(capituloAtual(seg.state, ROUX)).toBeNull()

    // No dia seguinte (terça à tarde), reabre com fala de terça e saudação da tarde, e lembra freguês habitual.
    const terTarde = new Date(2026, 11, 8, 15, 0).getTime()
    const ter = jogo(level, [...seg.state.flags], { now: terTarde, ultimaSessao: terTarde - 4 * DAY_MS })
    ter.state.hero.collection.push(trofeu('fr', 'bronze'))
    expect(capituloAtual(ter.state, ROUX)?.node).toBe('roux_dia')
    naRoux(ter)
    expect(ter.state.node).toBe('roux_dia')
    expect(falas(ter)).toMatch(/mardi|Mardi/)
    expect(falas(ter)).toMatch(/toujours|même chose/)
    expect(falas(ter)).toMatch(/enfin/)
    expect(falas(ter)).toMatch(/français/)

    // Opção grátis (sem gastar dinheiro) fecha sem travar.
    const dinheiroAntes = ter.state.hero.money
    const gratis = visibleChoices(ter).find(c => c.ok && !c.cost && !c.next && !c.info)!
    choose(ter, gratis)
    expect(ter.state.node).toBeNull()
    expect(ter.state.hero.money).toBe(dinheiroAntes)
  })
})

describe('cenas semGlosa em Strasbourg (Roux e Théo)', () => {
  const entrarRoux = (level: Level) => {
    const g = jogo(level, ['roux'], { now: SEG_MANHA })
    expect(openDialogNode(g, 'roux_dia', 'roux')).toBe(true)
    const convite = visibleChoices(g).find(c => c.next === 'roux_sans_aide')!
    choose(g, convite)
    expect(g.state.node).toBe('roux_sans_aide')
    return g
  }

  const entrarTheo = (level: Level) => {
    const g = jogo(level, [...BIS], { now: SEG_MANHA })
    expect(openDialogNode(g, 'theo_pos_bis', 'theo')).toBe(true)
    const convite = visibleChoices(g).find(c => c.next === 'theo_sans_aide')!
    choose(g, convite)
    expect(g.state.node).toBe('theo_sans_aide')
    return g
  }

  it('no A1, roux_sans_aide e theo_sans_aide escondem <span class="pt"> e não entregam a palavra-alvo', () => {
    const gR = jogo('A1', ['roux'], { now: SEG_MANHA })
    openDialogNode(gR, 'roux_dia', 'roux')
    expect(glossAgora(gR)).toBe('sempre')
    expect(renderDialogHtml(gR)).toContain('<span class="pt">')
    choose(gR, visibleChoices(gR).find(c => c.next === 'roux_sans_aide')!)
    expect(glossAgora(gR)).toBe('toque')
    const htmlR = renderDialogHtml(gR)
    expect(htmlR).not.toContain('<span class="pt">')
    expect(htmlR).toContain('class="glosa alvo-toque"')
    expect(gR.state.shown.some(l => /\bpains?\b/i.test(l.de))).toBe(false)
    expect(visibleChoices(gR).some(c => /\bpains?\b/i.test(c.de))).toBe(false)

    const gT = jogo('A1', [...BIS], { now: SEG_MANHA })
    openDialogNode(gT, 'theo_pos_bis', 'theo')
    expect(renderDialogHtml(gT)).toContain('<span class="pt">')
    choose(gT, visibleChoices(gT).find(c => c.next === 'theo_sans_aide')!)
    expect(glossAgora(gT)).toBe('toque')
    const htmlT = renderDialogHtml(gT)
    expect(htmlT).not.toContain('<span class="pt">')
    expect(gT.state.shown.some(l => /\bponts?\b/i.test(l.de))).toBe(false)
    expect(visibleChoices(gT).some(c => /\bponts?\b/i.test(c.de))).toBe(false)
  })

  it('no A1, sayFree em roux_sans_aide e theo_sans_aide soma pontos no perfil/elo de fr e registra recuperação', () => {
    const gR = entrarRoux('A1')
    expect(pontosDemonstrados(gR.state.profile, 'fr')).toBe(0)
    sayFree(gR, 'Un pain, s’il vous plaît.', 'fala')
    expect(gR.state.profile.fr.fala.demonstrado).toBe(1)
    expect(gR.state.profile.fr.vocabulario.demonstrado).toBe(1)
    expect(pontosDoElo(gR.state, 'fr')).toBe(2)
    expect(gR.state.vocab.entries['fr:pain'].recuperacoes).toBe(1)
    expect(gR.state.flags).toContain('roux:sans-aide')
    expect(gR.state.phase).toBe('explorar')

    const gT = entrarTheo('A1')
    expect(pontosDemonstrados(gT.state.profile, 'fr')).toBe(0)
    sayFree(gT, 'C’est le pont.', 'escrita')
    expect(gT.state.profile.fr.escrita.demonstrado).toBe(1)
    expect(gT.state.profile.fr.vocabulario.demonstrado).toBe(1)
    expect(pontosDoElo(gT.state, 'fr')).toBe(2)
    expect(gT.state.vocab.entries['fr:pont'].recuperacoes).toBe(1)
    expect(gT.state.flags).toContain('theo:sans-aide')
    expect(gT.state.phase).toBe('explorar')
  })

  it('clicar na lacuna ou em "Je ne sais plus." fecha sem travar e não soma demonstração', () => {
    for (const texto of ['Un …, s’il vous plaît.', 'Je ne sais plus.']) {
      const g = entrarRoux('A1')
      choose(g, visibleChoices(g).find(c => c.de === texto)!)
      expect(pontosDemonstrados(g.state.profile, 'fr')).toBe(0)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.hero.items['pain'] ?? 0).toBe(texto === 'Je ne sais plus.' ? 0 : 1)
    }
    for (const texto of ['C’est le … !', 'Je ne sais plus.']) {
      const g = entrarTheo('A1')
      choose(g, visibleChoices(g).find(c => c.de === texto)!)
      expect(pontosDemonstrados(g.state.profile, 'fr')).toBe(0)
      expect(g.state.phase).toBe('explorar')
    }
  })

  it('errar antes tira o crédito da primeira tentativa sem travar', () => {
    const g = entrarRoux('A2')
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    sayFree(g, 'Je voudrais un pain.')
    expect(g.state.profile.fr.escrita.demonstrado).toBe(0)
    expect(g.state.phase).toBe('explorar')
  })

  it('o convite semGlosa some quando a palavra-alvo voltou na fala rev: do dia', () => {
    const vocabPain = emptyVocabStore()
    saveWord(vocabPain, { lang: 'fr', termo: 'le pain', pt: 'o pão', contexto: 'A1 roux_four', fonte: 'dialogo', now: SEG_MANHA - 2 * DAY_MS, saved: false })
    const gR = jogo('A1', ['roux'], { now: SEG_MANHA, vocab: vocabPain })
    openDialogNode(gR, 'roux_dia', 'roux')
    expect(gR.state.shown.some(l => /\bpain\b/i.test(l.de))).toBe(true)
    expect(visibleChoices(gR).some(c => c.next === 'roux_sans_aide')).toBe(false)

    const vocabPont = emptyVocabStore()
    saveWord(vocabPont, { lang: 'fr', termo: 'le pont', pt: 'a ponte', contexto: 'A1 theo_promenade', fonte: 'dialogo', now: SEG_MANHA - 2 * DAY_MS, saved: false })
    const gT = jogo('A1', [...BIS], { now: SEG_MANHA, vocab: vocabPont })
    openDialogNode(gT, 'theo_pos_bis', 'theo')
    expect(gT.state.shown.some(l => /\bpont\b/i.test(l.de))).toBe(true)
    expect(visibleChoices(gT).some(c => c.next === 'theo_sans_aide')).toBe(false)
  })
})

describe.each(LEVELS)('capítulos progressivos e consequência cruzada Roux ↔ Théo (%s)', level => {
  it('encadeia roux_four → roux_quartier → roux_weekend → theo_recado_roux → roux_retour_theo e ecoa nas duas bocas', () => {
    // Dia 1 (após concluir `roux`): abre roux_four.
    const g1 = jogo(level, ['roux', ...BIS], { now: SEG_MANHA })
    naRoux(g1)
    expect(g1.state.node).toBe('roux_four')
    choose(g1, visibleChoices(g1).find(c => !c.ok)!) // erro reformula
    expect(g1.state.node).toBe('roux_four')
    choose(g1, visibleChoices(g1).find(c => c.ok && !c.info)!)
    expect(g1.state.flags).toContain('roux:four')

    // Dia 2: abre roux_quartier.
    const g2 = jogo(level, [...g1.state.flags], { now: SEG_MANHA + DAY_MS })
    naRoux(g2)
    expect(g2.state.node).toBe('roux_quartier')
    choose(g2, visibleChoices(g2).find(c => c.ok && !c.info)!)
    expect(g2.state.flags).toContain('roux:quartier')

    // Dia 3: abre roux_weekend e grava roux:recado-theo + abre fio no caderno.
    const g3 = jogo(level, [...g2.state.flags], { now: SEG_MANHA + 2 * DAY_MS })
    naRoux(g3)
    expect(g3.state.node).toBe('roux_weekend')
    choose(g3, visibleChoices(g3).find(c => c.ok && !c.info)!)
    expect(g3.state.flags).toEqual(expect.arrayContaining(['roux:weekend', 'roux:recado-theo']))
    const fioAntes = lerCaderno(strasbourg.fios!, c => has(g3.state, c)).find(f => f.id === 'dimanche-place')
    expect(fioAntes?.atual?.objetivo).toMatch(/recado da Madame Roux ao Théo/)

    // Aproximar do estojo abre theo_recado_roux (consequência cruzada).
    noEstojo(g3)
    expect(g3.state.node).toBe('theo_recado_roux')
    choose(g3, visibleChoices(g3).find(c => !c.ok)!)
    expect(g3.state.node).toBe('theo_recado_roux')
    choose(g3, visibleChoices(g3).find(c => c.ok && !c.info)!)
    expect(g3.state.flags).toContain('theo:recado-ok')

    // Voltar na Roux abre roux_retour_theo (sem precisar esperar outro dia).
    naRoux(g3)
    expect(g3.state.node).toBe('roux_retour_theo')
    choose(g3, visibleChoices(g3).find(c => c.ok && !c.info)!)
    expect(g3.state.flags).toContain('roux:retour-theo')
    expect(g3.state.hero.items.pain).toBe(1)
    const fioDepois = lerCaderno(strasbourg.fios!, c => has(g3.state, c)).find(f => f.id === 'dimanche-place')
    expect(fioDepois?.fechado).toBe(true)
    expect(fioDepois?.atual).toBeUndefined()

    // No estojo do Théo agora volta a abrir theo_pos_bis e ele comenta o domingo na padaria e a rotina da Roux.
    noEstojo(g3)
    expect(g3.state.node).toBe('theo_pos_bis')
    expect(falas(g3)).toMatch(/dimanche|Dimanche/)
    expect(falas(g3)).toMatch(/quatre heures|tôt/)
  })

  it('conversas curtas do Théo abertas por theo_pos_bis e cenas semGlosa geram ecos cruzados entre Roux e Théo', () => {
    const g = jogo(level, ['roux', 'roux:four', 'roux:quartier', 'roux:weekend', 'roux:retour-theo', 'roux:habitue', 'roux:sans-aide', ...BIS], { now: SEG_MANHA })
    for (const [nextNode, flagEsperada] of [
      ['theo_meteo', 'theo:meteo'],
      ['theo_promenade', 'theo:promenade'],
      ['theo_dimanche', 'theo:dimanche'],
    ] as const) {
      noEstojo(g)
      expect(g.state.node).toBe('theo_pos_bis')
      // Théo comenta que o jogador é freguês e fala sem ajuda na padaria.
      expect(falas(g)).toMatch(/matin/)
      expect(falas(g)).toMatch(/sans (?:aucune )?aide/)
      const escolha = visibleChoices(g).find(c => c.next === nextNode)!
      expect(escolha).toBeDefined()
      choose(g, escolha)
      expect(g.state.node).toBe(nextNode)
      choose(g, visibleChoices(g).find(c => !c.ok)!) // erro reformula
      expect(g.state.node).toBe(nextNode)
      choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
      expect(g.state.flags).toContain(flagEsperada)
    }

    // Cena semGlosa do Théo grava `theo:sans-aide`, lida pela Roux.
    noEstojo(g)
    choose(g, visibleChoices(g).find(c => c.next === 'theo_sans_aide')!)
    sayFree(g, 'Le pont.')
    expect(g.state.flags).toContain('theo:sans-aide')

    // Madame Roux lembra as três conversas e a cena sem ajuda no ritual diário.
    naRoux(g)
    expect(g.state.node).toBe('roux_dia')
    const textoRoux = falas(g)
    expect(textoRoux).toMatch(/temps/)
    expect(textoRoux).toMatch(/ponts/)
    expect(textoRoux).toMatch(/dimanche|Dimanche/)
    expect(textoRoux).toMatch(/sans (?:aucune )?aide/)
  })

  it('resetCityVisit preserva flags roux:* e theo:* mas NÃO retém a flag exata "roux"', () => {
    let mem = loadSavedMemory(null, SEG_MANHA)
    const g1 = jogo(level, ['roux', 'roux:four', 'roux:habitue', 'roux:sans-aide', ...BIS, 'theo:meteo'], { now: SEG_MANHA, mem })
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), SEG_MANHA + DAY_MS), 'strasbourg')

    const g2 = jogo(level, [], { now: SEG_MANHA + DAY_MS, mem })
    expect(g2.state.flags).toEqual(expect.arrayContaining(['roux:four', 'roux:habitue', 'roux:sans-aide', 'theo:meteo']))
    expect(g2.state.flags).not.toContain('roux')
    // Sem a flag exata 'roux', o croissant inicial volta a abrir primeiro.
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi')
  })
})
