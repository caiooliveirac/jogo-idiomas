// Moradores da praça de Strasbourg (issue #230): Lucie (winstub), Bastien (guia) e a placa do Relógio Astronômico.
// Fluxos nos 3 níveis, cena semGlosa da Lucie somando elo no A1, consequências cruzadas com Roux/Théo/Henri,
// persistência em resetCityVisit e regressão das metas de vocabulário da missão #202.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { BASTIEN as FICHA_BASTIEN } from '../content/conversa/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { lerCaderno } from './caderno.ts'
import { pontosDemonstrados, pontosDoElo } from './elos.ts'
import { capituloAtual, choose, glossAgora, has, newGame, openDialogNode, sayFree, visibleChoices, type Game } from './game.ts'
import { lacunas, lerFreq, lerLemas } from './lexico.ts'
import { LEVELS, type Level } from './types.ts'
import { DAY_MS, emptyVocabStore, saveWord } from './vocab.ts'
import { renderDialogHtml } from '../ui/hud.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const LUCIE = strasbourg.npcs.find(n => n.id === 'lucie')!
const BASTIEN = strasbourg.npcs.find(n => n.id === 'bastien')!
const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const PLACA = strasbourg.spots!.find(sp => sp.id === 'horloge-plaque')!
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']
// Segunda-feira 07/12/2026 às 09:00 (periodo:manha, dia:seg).
const SEG_MANHA = new Date(2026, 11, 7, 9, 0).getTime()
const dia = (n: number) => SEG_MANHA + n * DAY_MS

function jogo(level: Level, flags: string[] = [], opts: { now?: number; vocab?: ReturnType<typeof emptyVocabStore>; mem?: SavedState } = {}) {
  const now = opts.now ?? SEG_MANHA
  const g = newGame(strasbourg, strasbourgMapa, level, opts.mem
    ? { hero: opts.mem.hero ? { ...opts.mem.hero, city: 'strasbourg' } : undefined, profile: opts.mem.profile, vocab: opts.mem.vocab, progress: opts.mem.progresso.strasbourg, progresso: opts.mem.progresso, now }
    : { now, vocab: opts.vocab }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}

const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
/** Abre o capítulo atual do morador (como chegar perto dele) e devolve o nó. */
function falar(g: Game, npc: typeof LUCIE) {
  const cap = capituloAtual(g.state, npc)
  expect(cap).not.toBeNull()
  expect(openDialogNode(g, cap!.node, npc.id)).toBe(true)
  return cap!.node
}
const escolher = (g: Game, pred: (c: ReturnType<typeof visibleChoices>[number]) => boolean) => {
  const c = visibleChoices(g).find(pred)
  expect(c).toBeDefined()
  choose(g, c!)
}
/** Erra primeiro (reformulação sem travar), pergunta (info) e fecha com a resposta certa. */
function capitulo(g: Game, npc: typeof LUCIE, node: string) {
  expect(falar(g, npc)).toBe(node)
  const [primeira] = visibleChoices(g)
  expect(primeira.ok).toBe(false)
  choose(g, primeira)
  expect(g.state.node).toBe(node)
  escolher(g, c => !!c.info)
  escolher(g, c => c.ok && !c.info && !!c.effect)
  expect(g.state.node).toBeNull()
}

describe('a praça está viva sem a carta de Freiburg', () => {
  it('Lucie, Bastien e a placa não dependem de pista:strassburg; roux continua o primeiro morador', () => {
    expect(strasbourg.npcs[0].id).toBe('roux')
    expect(LUCIE.if).toBeUndefined()
    expect(BASTIEN.if).toBeUndefined()
    const g = jogo('A1')
    expect(capituloAtual(g.state, LUCIE)?.node).toBe('lucie_oi')
    expect(capituloAtual(g.state, BASTIEN)?.node).toBe('bastien_oi')
    expect(PLACA.kind).toBe('placa')
    expect(PLACA.entries.map(e => e.node)).toEqual(['horloge_plaque'])
  })
})

describe.each(LEVELS)('Lucie, a winstub da praça (%s)', level => {
  it('encontro inicial: o erro plausível vem primeiro, pedir a tarte flambée grava lucie:c1 e dá o item', () => {
    const g = jogo(level)
    expect(falar(g, LUCIE)).toBe('lucie_oi')
    expect(falas(g)).toMatch(/tarte flambée/)
    expect(falas(g)).toMatch(/jus de pomme/)
    expect(visibleChoices(g)[0].ok).toBe(false)
    escolher(g, c => c.ok && !c.info)
    expect(g.state.flags).toContain('lucie:c1')
    expect(g.state.hero.items['tarte-flambee']).toBe(1)
  })

  it('capítulos um por dia: refeições → família → forno da Roux → retorno, com recado na padaria', () => {
    const g = jogo(level, ['lucie:c1', 'roux'], { now: dia(1) })
    capitulo(g, LUCIE, 'lucie_repas')
    expect(g.state.flags).toContain('lucie:repas')
    // Um capítulo por dia: nem o próximo nem o ritual abrem no mesmo dia.
    expect(capituloAtual(g.state, LUCIE)).toBeNull()

    const g2 = jogo(level, [...g.state.flags], { now: dia(2) })
    capitulo(g2, LUCIE, 'lucie_famille')
    expect(g2.state.flags).toContain('lucie:famille')

    const g3 = jogo(level, [...g2.state.flags], { now: dia(3) })
    capitulo(g3, LUCIE, 'lucie_roux')
    expect(g3.state.flags).toContain('lucie:commande-roux')
    expect(lerCaderno(strasbourg.fios!, c => has(g3.state, c)).some(f => f.id === 'table-lucie')).toBe(true)

    // Na padaria, o pedido da Lucie passa na frente (capítulo `antes`).
    expect(falar(g3, ROUX)).toBe('roux_lucie')
    expect(visibleChoices(g3)[0].ok).toBe(false)
    choose(g3, visibleChoices(g3)[0])
    escolher(g3, c => c.ok && !!c.effect)
    expect(g3.state.flags).toContain('roux:lucie')

    // De volta à Lucie no mesmo dia: fecha o fio e ganha uma tarte flambée.
    expect(falar(g3, LUCIE)).toBe('lucie_merci')
    escolher(g3, c => c.ok && !!c.effect)
    expect(g3.state.flags).toContain('lucie:merci')
    expect(lerCaderno(strasbourg.fios!, c => has(g3.state, c)).find(f => f.id === 'table-lucie')?.fechado).toBe(true)
    expect(g3.state.hero.items['tarte-flambee']).toBeGreaterThanOrEqual(1)
  })

  it('ritual diário: prato por dia da semana, compra fecha e não repete no mesmo dia', () => {
    const g = jogo(level, ['lucie:c1', 'lucie:repas', 'lucie:famille', 'lucie:roux', 'lucie:commande-roux', 'roux:lucie', 'lucie:merci'], { now: dia(1) })
    expect(falar(g, LUCIE)).toBe('lucie_dia')
    expect(falas(g)).toMatch(/[Mm]ardi/)
    escolher(g, c => c.reward?.item === 'jus-pomme')
    expect(g.state.hero.items['jus-pomme']).toBe(1)
    expect(g.state.flags).toContain('lucie:habituee')
    expect(capituloAtual(g.state, LUCIE)).toBeNull()
    const outro = jogo(level, [...g.state.flags], { now: dia(3) })
    expect(falar(outro, LUCIE)).toBe('lucie_dia')
    expect(falas(outro)).toMatch(/[Jj]eudi/)
    expect(falas(outro)).toMatch(/[Cc]omme d’habitude/)
  })
})

describe('lucie_sans_aide (semGlosa) conta para o elo no A1', () => {
  const entrar = (level: Level) => {
    const g = jogo(level, ['lucie:c1'])
    expect(openDialogNode(g, 'lucie_dia', 'lucie')).toBe(true)
    escolher(g, c => c.next === 'lucie_sans_aide')
    expect(g.state.node).toBe('lucie_sans_aide')
    return g
  }

  it('esconde a tradução e não entrega a palavra-alvo', () => {
    const g = jogo('A1', ['lucie:c1'])
    openDialogNode(g, 'lucie_dia', 'lucie')
    expect(glossAgora(g)).toBe('sempre')
    escolher(g, c => c.next === 'lucie_sans_aide')
    expect(glossAgora(g)).toBe('toque')
    expect(renderDialogHtml(g)).not.toContain('<span class="pt">')
    expect(g.state.shown.some(l => /tarte|flambée/i.test(l.de))).toBe(false)
    expect(visibleChoices(g).some(c => /tarte|flambée/i.test(c.de))).toBe(false)
  })

  it('sayFree soma fala + vocabulário no elo de fr e registra a recuperação', () => {
    const g = entrar('A1')
    expect(pontosDemonstrados(g.state.profile, 'fr')).toBe(0)
    sayFree(g, 'Une tarte flambée, s’il vous plaît.', 'fala')
    expect(g.state.profile.fr.fala.demonstrado).toBe(1)
    expect(g.state.profile.fr.vocabulario.demonstrado).toBe(1)
    expect(pontosDoElo(g.state, 'fr')).toBe(2)
    expect(g.state.vocab.entries['fr:tarte flambée'].recuperacoes).toBe(1)
    expect(g.state.flags).toContain('lucie:sans-aide')
    expect(g.state.phase).toBe('explorar')
  })

  it('lacuna ou "Je ne sais plus." fecham sem travar e sem somar; errar antes tira o crédito', () => {
    for (const texto of ['Une…, s’il vous plaît.', 'Je ne sais plus.']) {
      const g = entrar('A1')
      escolher(g, c => c.de === texto)
      expect(pontosDemonstrados(g.state.profile, 'fr')).toBe(0)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.hero.items['tarte-flambee'] ?? 0).toBe(texto === 'Je ne sais plus.' ? 0 : 1)
    }
    const g = entrar('A2')
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    sayFree(g, 'Je voudrais une tarte flambée.')
    expect(g.state.profile.fr.escrita.demonstrado).toBe(0)
    expect(g.state.phase).toBe('explorar')
  })

  it('o convite some quando a tarte flambée voltou na fala rev: do dia', () => {
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'fr', termo: 'la tarte flambée', pt: 'a tarte flambée', contexto: 'A1 lucie_oi', fonte: 'dialogo', now: SEG_MANHA - 2 * DAY_MS, saved: false })
    const g = jogo('A1', ['lucie:c1', 'roux'], { vocab })
    openDialogNode(g, 'roux_dia', 'roux')
    expect(g.state.shown.some(l => /tarte flambée/.test(l.de))).toBe(true)
    const gL = jogo('A1', ['lucie:c1'], { vocab })
    openDialogNode(gL, 'lucie_dia', 'lucie')
    expect(visibleChoices(gL).some(c => c.next === 'lucie_sans_aide')).toBe(false)
  })
})

describe.each(LEVELS)('Bastien e a placa do Relógio Astronômico (%s)', level => {
  it('placa: 12 h 30 e os apóstolos; errar o horário reformula; ler grava horloge:lue e dá o cartão', () => {
    const g = jogo(level)
    expect(openDialogNode(g, 'horloge_plaque', 'horloge-plaque')).toBe(true)
    expect(falas(g)).toMatch(/12 h 30/)
    expect(falas(g)).toMatch(/apôtres/)
    expect(falas(g)).toMatch(/1842/)
    choose(g, visibleChoices(g)[0])
    expect(g.state.shown.some(l => /midi et demi/.test(l.de))).toBe(true)
    escolher(g, c => c.ok && !!c.effect)
    expect(g.state.flags).toContain('horloge:lue')
    expect(g.state.hero.items['carte-horloge']).toBe(1)
    // Bastien lembra a leitura no primeiro encontro.
    const g2 = jogo(level, [...g.state.flags])
    falar(g2, BASTIEN)
    expect(g2.state.shown.some(l => l.if === 'horloge:lue')).toBe(true)
  })

  it('encontro + 4 capítulos (um por dia) até a inversão de papel com a turista', () => {
    const g = jogo(level)
    expect(falar(g, BASTIEN)).toBe('bastien_oi')
    expect(visibleChoices(g)[0].ok).toBe(false)
    escolher(g, c => c.ok && !c.info)
    expect(g.state.flags).toContain('bastien:c1')

    let flags = [...g.state.flags]
    const etapas: [string, string][] = [['bastien_quartiers', 'bastien:quartiers'], ['bastien_ecole', 'bastien:ecole'], ['bastien_frontiere', 'bastien:frontiere']]
    etapas.forEach(([node, flag], i) => {
      const gi = jogo(level, flags, { now: dia(i + 1) })
      capitulo(gi, BASTIEN, node)
      expect(gi.state.flags).toContain(flag)
      expect(capituloAtual(gi.state, BASTIEN)).toBeNull()
      flags = [...gi.state.flags]
    })
    const gt = jogo(level, flags, { now: dia(4) })
    expect(falar(gt, BASTIEN)).toBe('bastien_touriste')
    expect(gt.state.shown.some(l => l.who === 'touriste')).toBe(true)
    choose(gt, visibleChoices(gt)[0])
    expect(gt.state.node).toBe('bastien_touriste')
    escolher(gt, c => c.ok && !!c.effect)
    expect(gt.state.flags).toContain('bastien:guide')
    expect(lerCaderno(strasbourg.fios!, c => has(gt.state, c)).find(f => f.id === 'guide-bastien')?.fechado).toBe(true)
  })
})

describe.each(LEVELS)('consequências cruzadas da praça (%s)', level => {
  const linhasCom = (g: Game, flag: string) => g.state.shown.filter(l => (Array.isArray(l.if) ? l.if : [l.if]).includes(flag))

  it('Roux, Théo e Henri reagem ao que se fez com Lucie e Bastien', () => {
    const gR = jogo(level, ['roux', 'bastien:guide'])
    openDialogNode(gR, 'roux_dia', 'roux')
    expect(linhasCom(gR, 'bastien:guide')).toHaveLength(1)

    const gT = jogo(level, [...BIS, 'lucie:sans-aide', 'lucie:merci', 'bastien:quartiers'])
    openDialogNode(gT, 'theo_pos_bis', 'theo')
    for (const f of ['lucie:sans-aide', 'lucie:merci', 'bastien:quartiers']) expect(linhasCom(gT, f)).toHaveLength(1)

    const gH = jogo(level, ['henri:apprenti', 'bastien:frontiere'])
    openDialogNode(gH, 'henri_dia', 'henri')
    expect(linhasCom(gH, 'bastien:frontiere')).toHaveLength(1)
  })

  it('Lucie e Bastien lembram um do outro, da Roux e do Théo', () => {
    const gL = jogo(level, ['lucie:c1', 'bastien:ecole', 'bastien:guide', 'roux:lucie'])
    openDialogNode(gL, 'lucie_dia', 'lucie')
    for (const f of ['bastien:ecole', 'bastien:guide']) expect(linhasCom(gL, f)).toHaveLength(1)
    expect(falas(gL)).toMatch(/Madame Roux/)

    const gB = jogo(level, ['bastien:c1', 'lucie:famille', 'roux:lucie', ...BIS])
    openDialogNode(gB, 'bastien_dia', 'bastien')
    expect(linhasCom(gB, 'lucie:famille').length).toBeGreaterThanOrEqual(1)
    expect(linhasCom(gB, 'roux:lucie')).toHaveLength(1)
    expect(linhasCom(gB, 'theo:bis-concluido')).toHaveLength(1)
  })

  it('resetCityVisit preserva lucie:*, bastien:* e horloge:* (a praça lembra na próxima visita)', () => {
    let mem = loadSavedMemory(null, SEG_MANHA)
    const keep = ['lucie:c1', 'lucie:repas', 'lucie:sans-aide', 'bastien:c1', 'bastien:quartiers', 'horloge:lue']
    const g1 = jogo(level, ['roux', ...keep], { mem })
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), SEG_MANHA + DAY_MS), 'strasbourg')
    const g2 = jogo(level, [], { now: SEG_MANHA + 2 * DAY_MS, mem })
    expect(g2.state.flags).toEqual(expect.arrayContaining(keep))
    expect(capituloAtual(g2.state, LUCIE)?.node).toBe('lucie_famille')
    expect(capituloAtual(g2.state, BASTIEN)?.node).toBe('bastien_ecole')
  })
})

describe('cânone #645/#787: tradução de bastien_ecole', () => {
  it('traduz "pendant vingt ans" por "durante vinte anos" em A1, A2 e B1, sem "quarenta anos", alinhado à ficha do Bastien', () => {
    expect(FICHA_BASTIEN.fatos.join(' ')).toMatch(/vinte anos/)
    expect(FICHA_BASTIEN.fatos.join(' ')).not.toMatch(/quarenta anos/)
    for (const n of LEVELS) {
      const linha = strasbourg.dialog[n].bastien_ecole.lines[0]
      expect(linha.who, n).toBe('bastien')
      expect(linha.de, n).toMatch(/pendant vingt ans/i)
      expect(linha.pt, n).toMatch(/durante vinte anos/i)
      expect(linha.pt, n).not.toMatch(/quarenta anos/i)
    }
  })
})

describe('metas de vocabulário da missão #202 (Strasbourg A1)', () => {
  it('500+ palavras diferentes e 60%+ dos 300 lemas mais comuns do francês', () => {
    const ler = (f: string) => readFileSync(resolve(process.cwd(), 'scripts/dados', f), 'utf8')
    const l = lacunas(strasbourg, 'A1', lerFreq(ler('freq-fr.txt')), lerLemas(ler('lemas-fr.txt')))
    expect(l.n).toBe(300)
    expect(l.distintos).toBeGreaterThanOrEqual(500)
    expect(l.presentes).toBeGreaterThanOrEqual(180)
  })
})
