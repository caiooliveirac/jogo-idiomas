// Missão "A dedicatória chega a Roux" (src/content/strasbourg-dedicace.ts; vault roteiro/inicio.md, ordem 2).
// Aceite do vault: dono de cartão para a Roux, outro destinatário e save anterior têm respostas coerentes;
// retorno e recarga (inclusive visita nova) preservam a decisão; funciona com o saldo zerado.
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, step, visibleChoices, visibleMotifs, type Game } from './game.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'

const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const BIS = ['theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-repetir', 'theo:bis-tocou-valsa', 'theo:bis-concluido']

const jogo = (level: Level, flags: string[], mem?: SavedState) => {
  const g = newGame(strasbourg, strasbourgMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'strasbourg' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.strasbourg, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  // sai de perto (limpa o "acabei de falar") e volta
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + dx, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const naRoux = (g: Game) => chegar(g, ROUX.at)
const noEstojo = (g: Game) => chegar(g, ESTOJO.at, 0)
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
}
const certa = (g: Game, flag: string) => {
  const c = visibleChoices(g).find(x => x.ok && !x.info && x.set?.includes(flag))
  expect(c, `escolha que grava ${flag} em ${g.state.node}`).toBeDefined()
  choose(g, c!)
}
/** Próximo passo do fio da dedicatória no caderno de viagem. */
const passo = (g: Game) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === 'dedicace')?.atual?.objetivo
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
/** Entrega a dedicatória até a pergunta do bilhete. */
function entregar(g: Game) {
  naRoux(g)
  expect(g.state.node).toBe('roux_dedicace')
  dizer(g, 'dédicace')
  expect(g.state.node).toBe('roux_dedicace_air')
  choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
  expect(g.state.node).toBe('roux_dedicace_mot')
}

describe.each(LEVELS)('a dedicatória chega a Roux (%s)', level => {
  it('save anterior ao bis e bis sem cartão: a Roux só vende croissant', () => {
    const g = jogo(level, [])
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
    naRoux(g)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).not.toContain('dédicace')
  })

  it('cartão para a Roux passa na frente do croissant, mesmo sem dinheiro; a música certa decide a conversa', () => {
    const g = jogo(level, [...BIS, 'theo:dedicatoria:roux'])
    g.state.hero.money = 0
    naRoux(g)
    expect(g.state.node).toBe('roux_dedicace')
    // pedir croissant aqui não trava: ela reformula e aponta o cartão
    dizer(g, 'croissant')
    expect(g.state.node).toBe('roux_dedicace')
    expect(falas(g)).toContain('carte')
    dizer(g, 'dédicace')
    expect(visibleMotifs(g).map(m => m.id)).toEqual(['valsa'])
    // a música errada não fecha: a Roux lê o cartão em voz alta
    dizer(g, 'joyeuse')
    expect(g.state.node).toBe('roux_dedicace_air')
    expect(falas(g)).toContain('Valse')
    dizer(g, 'valse')
    expect(g.state.node).toBe('roux_dedicace_mot')
    expect(falas(g)).toContain('valse')
  })

  it('levar o bilhete: o Théo lê, promete o bis, e a Roux carimba quando o herói volta', () => {
    const g = jogo(level, [...BIS, 'theo:dedicatoria:roux'])
    entregar(g)
    expect(passo(g)).toMatch(/cartão do Théo à Madame Roux/)
    certa(g, 'theo:roux:mot')
    expect(g.state.node).toBeNull()
    expect(g.state.flags).toEqual(expect.arrayContaining(['theo:roux:mot', 'theo:roux:recu']))
    expect(passo(g)).toMatch(/estojo do Théo/)
    expect(g.state.hero.items['mot-roux']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'mot-roux')[0]?.npc).toBe('Madame Roux')
    // entregue a dedicatória, a Roux volta a ser a padeira
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')

    noEstojo(g)
    expect(g.state.node).toBe('theo_mot')
    dizer(g, 'croissant') // erro vira cena: ele agradece e pergunta do bilhete
    expect(g.state.node).toBe('theo_mot')
    dizer(g, 'Madame Roux')
    expect(g.state.node).toBe('theo_mot_lu')
    expect(falas(g)).toMatch(/Merci pour la valse/)
    certa(g, 'theo:roux:mot-lu')
    expect(g.state.node).toBeNull()

    naRoux(g)
    expect(g.state.node).toBe('roux_apres')
    expect(falas(g)).toContain('mon mot')
    dizer(g, 'Je ne sais pas')
    expect(g.state.node).toBe('roux_apres')
    choose(g, visibleChoices(g).find(c => c.ok)!)
    expect(g.state.flags).toContain('theo:roux:apres')
    expect(g.state.hero.items['wanderbuch-tampon-roux']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'wanderbuch-tampon-roux')[0]?.story).toMatch(/dedicatória do Théo/)

    expect(passo(g)).toBeUndefined() // o fio fecha no caderno
    // o Théo fica sabendo do fim da história; a Roux não repete o carimbo
    noEstojo(g)
    expect(g.state.node).toBe('theo_pos_bis')
    expect(falas(g)).toMatch(/bis pour Madame Roux/)
    expect(capituloAtual(g.state, ROUX)?.node).toBe('roux_oi')
  })

  it('surpresa em vez de bilhete: a Roux vai ao cais e é o Théo quem conta', () => {
    const g = jogo(level, [...BIS, 'theo:dedicatoria:roux'])
    entregar(g)
    certa(g, 'theo:roux:surprise')
    expect(g.state.hero.items['mot-roux']).toBeUndefined()
    noEstojo(g)
    expect(g.state.node).toBe('theo_surprise')
    expect(falas(g)).toContain('quai')
    certa(g, 'theo:roux:surprise-vue')
    naRoux(g)
    expect(g.state.node).toBe('roux_apres')
    expect(falas(g)).toContain('surprise')
    expect(falas(g)).not.toContain('mon mot')
  })

  it('outro destinatário: a Roux pergunta para quem é e respeita a resposta', () => {
    for (const [flag, trecho, eco] of [['theo:dedicatoria:lena', 'Lena', 'Fribourg'], ['theo:dedicatoria:viajantes', 'voyageurs', 'pour vous']] as const) {
      const g = jogo(level, [...BIS, flag])
      naRoux(g)
      expect(g.state.node).toBe('roux_bis_autre')
      dizer(g, 'Pour vous') // não é para ela: reformula
      expect(g.state.node).toBe('roux_bis_autre')
      expect(visibleChoices(g).filter(c => c.ok).length).toBe(1) // só o destinatário de verdade
      dizer(g, trecho)
      expect(g.state.node).toBeNull()
      expect(g.state.bubble?.line.de).toContain(eco)
      expect(g.state.flags).toContain('theo:roux:curieuse')
      expect(g.state.flags).not.toContain('theo:roux:recu')
      noEstojo(g)
      expect(falas(g)).toMatch(/Madame Roux m’a parlé de ta carte/)
    }
  })

  it('a decisão sobrevive a salvar, recarregar e começar visita nova; prêmio não repete', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, [...BIS, 'theo:dedicatoria:roux'], mem)
    entregar(g1)
    certa(g1, 'theo:roux:mot')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')

    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['theo:dedicatoria:roux', 'theo:roux:mot', 'theo:roux:recu']))
    expect(g2.state.flags).not.toContain('roux') // o croissant recomeça a cada visita
    expect(capituloAtual(g2.state, ROUX)?.node).toBe('roux_oi') // a entrega não reabre
    expect(g2.state.hero.items['mot-roux']).toBe(1)
    expect(g2.state.hero.xp).toBe(xp)
    noEstojo(g2)
    expect(g2.state.node).toBe('theo_mot')
  })
})
