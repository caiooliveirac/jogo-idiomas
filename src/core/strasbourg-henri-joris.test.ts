// Ofício de aprendiz do Henri e capítulos do Joris em Strasbourg (strasbourg-henri-caps.ts, strasbourg-joris.ts).
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { lerCaderno } from './caderno.ts'
import { pontosDemonstrados, pontosDoElo } from './elos.ts'
import { capituloAtual, choose, glossAgora, has, newGame, openDialogNode, sayFree, step, visibleChoices, type Game } from './game.ts'
import { LEVELS, type Level } from './types.ts'
import { DAY_MS, emptyVocabStore, saveWord } from './vocab.ts'
import { renderDialogHtml } from '../ui/hud.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const JORIS = strasbourg.npcs.find(n => n.id === 'joris')!
const CARTA = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1', 'henri:rdv', 'henri:c2']
const OFICIO = [...CARTA, 'henri:apprenti', 'henri:caisse', 'henri:gutenberg', 'henri:cadeau', 'henri:colis']
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
// Segunda 07/12/2026 às 09:00 e sábado 12/12/2026 às 10:00 (horário local).
const SEG = new Date(2026, 11, 7, 9, 0).getTime()
const SAB = new Date(2026, 11, 12, 10, 0).getTime()

type Vocab = ReturnType<typeof emptyVocabStore>
function jogo(level: Level, flags: string[], now = SEG, extra: { vocab?: Vocab; mem?: SavedState } = {}) {
  const m = extra.mem
  const g = newGame(strasbourg, strasbourgMapa, level, m
    ? { hero: m.hero ? { ...m.hero, city: 'strasbourg' } : undefined, profile: m.profile, vocab: m.vocab, progress: m.progresso.strasbourg, progresso: m.progresso, now }
    : { now, vocab: extra.vocab }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + 1.2, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const errar = (g: Game) => choose(g, visibleChoices(g).find(c => !c.ok)!)
const acertar = (g: Game) => choose(g, visibleChoices(g).find(c => c.ok && !c.info && !c.next)!)
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const fio = (g: Game, id: string) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === id)
const palavraDe = (termo: string) => { const v = emptyVocabStore(); saveWord(v, { lang: 'fr', termo, pt: termo, contexto: 'teste', fonte: 'dialogo', now: SEG - 2 * DAY_MS, saved: false }); return v }

describe.each(LEVELS)('ofício de aprendiz do Henri (%s)', level => {
  it('nada novo no dia da dedicatória; um capítulo por dia depois, até a encomenda chegar à Roux e ao ritual', () => {
    const g0 = jogo(level, CARTA)
    chegar(g0, HENRI.at)
    expect(g0.state.node).toBe('henri_metier')
    choose(g0, visibleChoices(g0).find(c => c.next === 'henri_essai')!)
    choose(g0, visibleChoices(g0).find(c => c.ok && !c.info && c.effect)!)
    expect(g0.state.flags).toContain('henri:apprenti')
    expect(capituloAtual(g0.state, HENRI)).toBeNull() // invariante do mesmo dia

    const ordem: [string, string][] = [['henri_caisse', 'henri:caisse'], ['henri_gutenberg', 'henri:gutenberg'], ['henri_cadeau', 'henri:cadeau'], ['henri_colis', 'henri:colis']]
    let flags = [...g0.state.flags]
    ordem.forEach(([no, feito], i) => {
      const g = jogo(level, flags, SEG + (i + 1) * DAY_MS)
      chegar(g, HENRI.at)
      expect(g.state.node).toBe(no)
      if (no === 'henri_gutenberg') expect(falas(g)).toMatch(/Gutenberg/)
      errar(g) // o erro reformula na boca do Henri, sem fechar
      expect(g.state.node).toBe(no)
      acertar(g)
      expect(g.state.node).toBeNull()
      expect(g.state.flags).toContain(feito)
      expect(capituloAtual(g.state, HENRI)).toBeNull() // o próximo passo espera outro dia
      if (no === 'henri_cadeau') expect(g.state.flags).toContain('henri:cadeau-choisi')
      flags = [...g.state.flags]
    })
    expect(flags).toContain('henri:colis-roux')

    // A encomenda passa na frente do croissant na padaria e fecha o fio do ofício.
    const gR = jogo(level, flags, SEG + 4 * DAY_MS + 3_600_000)
    expect(fio(gR, 'metier-henri')?.atual?.objetivo).toMatch(/Madame Roux/)
    chegar(gR, ROUX.at)
    expect(gR.state.node).toBe('roux_colis_henri')
    errar(gR)
    expect(falas(gR)).toMatch(/Joris/)
    acertar(gR)
    expect(gR.state.flags).toContain('roux:colis-henri')
    expect(gR.state.hero.items.pain).toBe(1)
    expect(fio(gR, 'metier-henri')?.fechado).toBe(true)

    // Dia seguinte (sábado): o ritual do aprendiz, com a novidade do dia e a resposta da Roux.
    const gD = jogo(level, gR.state.flags, SEG + 5 * DAY_MS)
    chegar(gD, HENRI.at)
    expect(gD.state.node).toBe('henri_dia')
    expect(falas(gD)).toMatch(/[Ss]amedi/)
    expect(falas(gD)).toMatch(/cuisine/)
    errar(gD)
    expect(gD.state.node).toBe('henri_dia')
    acertar(gD)
    expect(gD.state.node).toBeNull()
    expect(capituloAtual(gD.state, HENRI)).toBeNull()
    expect(capituloAtual(jogo(level, gD.state.flags, SEG + 6 * DAY_MS).state, HENRI)?.node).toBe('henri_dia')
  })

  it('o ofício atravessa visita nova (resetCityVisit) e continua no capítulo seguinte', () => {
    let mem = loadSavedMemory(null, SEG)
    const g1 = jogo(level, [...CARTA, 'henri:apprenti', 'henri:caisse', 'henri:gutenberg', 'henri:cadeau-choisi', 'joris:strasbourg', 'joris:bois'], SEG, { mem })
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), SEG + DAY_MS), 'strasbourg')
    const g2 = jogo(level, [], SEG + DAY_MS, { mem })
    expect(g2.state.flags).toEqual(expect.arrayContaining(['henri:apprenti', 'henri:caisse', 'henri:gutenberg', 'henri:cadeau-choisi', 'joris:strasbourg', 'joris:bois']))
    expect(capituloAtual(g2.state, HENRI)?.node).toBe('henri_cadeau')
  })

  it('a escolha do telhado (joris:strasbourg) volta na Roux, no Théo e no Henri', () => {
    const g = jogo(level, [...CARTA, 'joris:str-c1', 'joris:strasbourg', 'pista:colmar', ...BIS])
    expect(openDialogNode(g, 'roux_oi', 'roux')).toBe(true)
    expect(falas(g)).toMatch(/toit/)
    const gT = jogo(level, [...CARTA, 'joris:strasbourg', ...BIS])
    expect(openDialogNode(gT, 'theo_pos_bis', 'theo')).toBe(true)
    expect(falas(gT)).toMatch(/Joris.*toit/)
    const gH = jogo(level, [...OFICIO, 'joris:str-c1', 'joris:strasbourg', 'pista:colmar'])
    chegar(gH, HENRI.at)
    expect(gH.state.node).toBe('henri_dia')
    expect(falas(gH)).toMatch(/Joris.*toit/)
  })

  it('falas de volta: palavras do Joris na boca do Henri e do Henri na Roux e no Théo', () => {
    const gH = jogo(level, OFICIO, SEG, { vocab: palavraDe('le bois') })
    chegar(gH, HENRI.at)
    expect(gH.state.node).toBe('henri_dia')
    expect(gH.state.shown.some(l => /\bbois\b/.test(l.de) && l.who === 'henri')).toBe(true)

    const gR = jogo(level, [], SEG, { vocab: palavraDe('la page') })
    openDialogNode(gR, 'roux_oi', 'roux')
    expect(gR.state.shown.some(l => /\bpage\b/.test(l.de) && l.who === 'roux')).toBe(true)

    const gT = jogo(level, BIS, SEG, { vocab: palavraDe('l’imprimerie') })
    openDialogNode(gT, 'theo_pos_bis', 'theo')
    expect(gT.state.shown.some(l => /imprimerie/.test(l.de) && l.who === 'theo')).toBe(true)
  })
})

describe('henri_sans_aide (semGlosa)', () => {
  const entrar = (level: Level, vocab?: Vocab) => {
    const g = jogo(level, OFICIO, SEG, { vocab })
    expect(openDialogNode(g, 'henri_dia', 'henri')).toBe(true)
    return g
  }

  it('no A1 esconde a tradução e não entrega a palavra; produção livre move o elo de fr', () => {
    const g = entrar('A1')
    expect(glossAgora(g)).toBe('sempre')
    choose(g, visibleChoices(g).find(c => c.next === 'henri_sans_aide')!)
    expect(g.state.node).toBe('henri_sans_aide')
    expect(glossAgora(g)).toBe('toque')
    expect(renderDialogHtml(g)).not.toContain('<span class="pt">')
    expect(g.state.shown.some(l => /\blivres?\b/i.test(l.de))).toBe(false)
    expect(visibleChoices(g).some(c => /\blivres?\b/i.test(c.de))).toBe(false)
    expect(pontosDemonstrados(g.state.profile, 'fr')).toBe(0)
    sayFree(g, 'C’est un livre.', 'fala')
    expect(g.state.profile.fr.fala.demonstrado).toBe(1)
    expect(g.state.profile.fr.vocabulario.demonstrado).toBe(1)
    expect(pontosDoElo(g.state, 'fr')).toBe(2)
    expect(g.state.vocab.entries['fr:livre'].recuperacoes).toBe(1)
    expect(g.state.flags).toContain('henri:sans-aide')
    expect(g.state.phase).toBe('explorar')
  })

  it('clicar na lacuna ou desistir fecha sem travar e não soma demonstração', () => {
    for (const texto of ['C’est un … !', 'Je ne sais plus.']) {
      const g = entrar('A1')
      choose(g, visibleChoices(g).find(c => c.next === 'henri_sans_aide')!)
      choose(g, visibleChoices(g).find(c => c.de === texto)!)
      expect(g.state.node).toBeNull()
      expect(pontosDemonstrados(g.state.profile, 'fr')).toBe(0)
    }
  })

  it('o convite some no dia em que "le livre" voltou na fala rev:, e o Théo comenta a cena sem ajuda', () => {
    const g = entrar('A1', palavraDe('le livre'))
    expect(g.state.shown.some(l => /\blivre\b/.test(l.de))).toBe(true)
    expect(visibleChoices(g).some(c => c.next === 'henri_sans_aide')).toBe(false)

    const gT = jogo('A1', [...BIS, 'henri:sans-aide'])
    openDialogNode(gT, 'theo_pos_bis', 'theo')
    expect(falas(gT)).toMatch(/sans aide/)
  })
})

describe.each(LEVELS)('capítulos do Joris em Strasbourg (%s)', level => {
  const BASE = [...CARTA, 'joris:str-c1', 'joris:strasbourg', 'pista:colmar']

  it('o telhado de perto no mesmo sábado, o aprendiz do Henri e a estrada para Colmar noutro sábado', () => {
    const g = jogo(level, BASE, SAB)
    chegar(g, JORIS.at)
    expect(g.state.node).toBe('joris_bois')
    errar(g)
    expect(g.state.node).toBe('joris_bois')
    acertar(g)
    expect(g.state.flags).toContain('joris:bois')
    expect(fio(g, 'route-joris')?.atual?.objetivo).toMatch(/Colmar/)
    // Sem o aprendizado no Henri, a despedida espera outro sábado.
    expect(capituloAtual(g.state, JORIS)).toBeNull()

    g.state.flags.push('henri:apprenti')
    chegar(g, JORIS.at)
    expect(g.state.node).toBe('joris_apprenti')
    errar(g)
    expect(falas(g)).toMatch(/métier/)
    acertar(g)
    expect(g.state.flags).toContain('joris:apprenti-vu')

    // Durante a semana o Joris não está na praça; no sábado seguinte ele parte.
    expect(capituloAtual(jogo(level, g.state.flags, SAB + 2 * DAY_MS).state, JORIS)).toBeNull()
    const g2 = jogo(level, g.state.flags, SAB + 7 * DAY_MS)
    chegar(g2, JORIS.at)
    expect(g2.state.node).toBe('joris_route')
    acertar(g2)
    expect(g2.state.flags).toContain('joris:route')
    expect(fio(g2, 'route-joris')?.fechado).toBe(true)

    // O Henri lembra o elogio do Joris e a partida para Colmar.
    const gH = jogo(level, [...OFICIO, ...g2.state.flags], SAB + 9 * DAY_MS)
    chegar(gH, HENRI.at)
    expect(gH.state.node).toBe('henri_dia')
    expect(falas(gH)).toMatch(/Colmar/)
    expect(falas(gH)).toMatch(/élève|métier/)
  })
})
