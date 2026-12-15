import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { pontosDemonstrados, pontosDoElo } from './elos.ts'
import { choose, glossAgora, newGame, openDialogNode, sayFree, visibleChoices } from './game.ts'
import { renderDialogHtml } from '../ui/hud.ts'
import { DAY_MS, emptyVocabStore, saveWord } from './vocab.ts'

const agora = new Date(2026, 11, 7, 10, 0).getTime()
const entrar = (nivel: 'A1' | 'A2' | 'B1') => {
  const g = newGame(freiburg, freiburgMapa, nivel, { now: agora })
  expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
  const convite = visibleChoices(g).find(c => c.next === 'hug_ohne')!
  choose(g, convite)
  expect(g.state.node).toBe('hug_ohne')
  return g
}

describe('cena sem tradução (semGlosa)', () => {
  it('no A1 o ritual mostra a tradução; a cena sem ajuda esconde e passa a valer o regime do A2', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: agora })
    openDialogNode(g, 'hug_dia', 'hug')
    expect(glossAgora(g)).toBe('sempre')
    expect(renderDialogHtml(g)).toContain('<span class="pt">')
    choose(g, visibleChoices(g).find(c => c.next === 'hug_ohne')!)
    expect(glossAgora(g)).toBe('toque')
    const html = renderDialogHtml(g)
    expect(html).not.toContain('<span class="pt">')
    expect(html).toContain('class="glosa alvo-toque"')
    // A pergunta não entrega a palavra, e nenhuma resposta na tela a mostra.
    expect(g.state.shown.some(l => /Tüte/.test(l.de))).toBe(false)
    expect(visibleChoices(g).some(c => /Tüte/.test(c.de))).toBe(false)
  })

  it('no A1, dizer a frase inteira sem ajuda conta para o elo: fala e a palavra lembrada', () => {
    const g = entrar('A1')
    expect(pontosDemonstrados(g.state.profile, 'de')).toBe(0)
    sayFree(g, 'Eine Tüte, bitte.', 'fala')
    const p = g.state.profile.de
    expect(p.fala.demonstrado).toBe(1)
    expect(p.vocabulario.demonstrado).toBe(1)
    expect(g.state.vocab.entries['de:tüte'].recuperacoes).toBe(1)
    expect(g.state.phase).toBe('explorar')
  })

  it('tocar na resposta com lacuna ou dizer que esqueceu fecha a compra sem contar como demonstração', () => {
    for (const texto of ['Eine …, bitte.', 'Ich weiß es nicht mehr.']) {
      const g = entrar('A1')
      choose(g, visibleChoices(g).find(c => c.de === texto)!)
      expect(pontosDemonstrados(g.state.profile, 'de')).toBe(0)
      expect(g.state.phase).toBe('explorar')
      expect(JSON.stringify(g.state.hero)).toContain('brezel')
    }
  })

  it('errar antes tira o crédito da primeira tentativa, sem travar', () => {
    const g = entrar('A2')
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    sayFree(g, 'Ich brauche eine Tüte.')
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
    expect(g.state.phase).toBe('explorar')
  })

  it('o convite some no dia em que a Tüte acabou de voltar na fala da Frau Hug', () => {
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'de', termo: 'die Tüte', pt: 'o saquinho', contexto: 'A1 hug_tuete', fonte: 'dialogo', now: agora - 2 * DAY_MS, saved: false })
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: agora, vocab })
    openDialogNode(g, 'hug_dia', 'hug')
    expect(g.state.shown.some(l => /Tüte/.test(l.de))).toBe(true)
    expect(visibleChoices(g).some(c => c.next === 'hug_ohne')).toBe(false)
  })
})

// ── Uma cena sem tradução por morador com capítulos (missão #201) ─────────────────────────────────
// Cada morador abre a sua `<npc>_ohne` por escolha do jogador ('Heute ohne Hilfe!') a partir do capítulo
// ou ritual dele. A pergunta não diz a palavra-alvo; a resposta na tela tem lacuna; dizer ou digitar a
// frase inteira conta para o elo também no A1. Esquecer ou tocar na lacuna fecha sem travar a história.
type Nivel = 'A1' | 'A2' | 'B1'
const MORADORES: { npc: string, pai: string, alvo: string, chave: string, historia?: string[] }[] = [
  { npc: 'joris', pai: 'joris_c2', alvo: 'der Zimmermann', chave: 'de:zimmermann', historia: ['joris:werkstatt', 'pista:strassburg'] },
  { npc: 'yilmaz', pai: 'yilmaz_dia', alvo: 'nebenan', chave: 'de:nebenan' },
  { npc: 'meier', pai: 'meier_dia', alvo: 'schneien', chave: 'de:schneien' },
  { npc: 'hoffmann', pai: 'hoffmann_dia', alvo: 'der Doktor', chave: 'de:doktor' },
  { npc: 'mia', pai: 'mia_c2', alvo: 'gewinnen', chave: 'de:gewinnen', historia: ['rennen:zusage'] },
  { npc: 'sommer', pai: 'sommer_auftrag', alvo: 'arbeiten', chave: 'de:arbeiten' },
  { npc: 'lenz', pai: 'lenz_sonntag', alvo: 'das Maß', chave: 'de:maß' },
  { npc: 'seidel', pai: 'seidel_abend', alvo: 'der Stammtisch', chave: 'de:stammtisch' },
  { npc: 'vogt', pai: 'vogt_c2', alvo: 'die Enkelin', chave: 'de:enkelin', historia: ['vogt:kiste'] },
  { npc: 'nico', pai: 'nico_dia', alvo: 'die Kette', chave: 'de:kette' },
  { npc: 'selin', pai: 'selin_dia', alvo: 'das Café', chave: 'de:café' },
]
const alvoRe = (alvo: string) => new RegExp(freiburg.lexicon.find(w => w.de === alvo)!.re, 'i')
const cena = (nivel: Nivel, npc: string) => freiburg.dialog[nivel][`${npc}_ohne`]!
const certa = (nivel: Nivel, npc: string) => cena(nivel, npc).choices.find(c => c.ok && c.producoes?.length)!
const entrarNo = (nivel: Nivel, m: typeof MORADORES[number]) => {
  const g = newGame(freiburg, freiburgMapa, nivel, { now: agora })
  expect(openDialogNode(g, m.pai, m.npc)).toBe(true)
  const convite = visibleChoices(g).find(c => c.next === `${m.npc}_ohne`)
  expect(convite, `${nivel} ${m.pai} oferece 'Heute ohne Hilfe!'`).toBeTruthy()
  choose(g, convite!)
  expect(g.state.node).toBe(`${m.npc}_ohne`)
  return g
}

describe('cena sem tradução: um morador por vez (11 com capítulos)', () => {
  it('todos os 11 moradores com capítulos têm a sua cena sem tradução nos três níveis', () => {
    expect(MORADORES.map(m => m.npc).sort()).toEqual(['hoffmann', 'joris', 'lenz', 'meier', 'mia', 'nico', 'seidel', 'selin', 'sommer', 'vogt', 'yilmaz'])
    for (const nivel of ['A1', 'A2', 'B1'] as const) for (const m of MORADORES) {
      expect(cena(nivel, m.npc).semGlosa, `${nivel} ${m.npc}_ohne`).toBe(true)
    }
  })

  it('nenhum desafio (ChallengeDef) se ancora numa cena sem tradução nem no ritual que a abre', () => {
    const semGlosa = new Set<string>()
    for (const nivel of ['A1', 'A2', 'B1'] as const) for (const [id, n] of Object.entries(freiburg.dialog[nivel])) if (n.semGlosa) semGlosa.add(id)
    expect(semGlosa.size).toBe(13) // 11 moradores + hug_ohne + roteiro_virada (virada do Wanderbuch, #1073)
    const ancorados = (freiburg.challenges ?? []).flatMap(c => [c.contexto.no, ...(c.contexto.nos ?? [])])
    for (const no of ancorados) {
      expect(semGlosa.has(no), no).toBe(false)
      expect(MORADORES.some(m => m.pai === no), no).toBe(false)
    }
  })

  for (const nivel of ['A1', 'A2', 'B1'] as const) {
    it(`${nivel}: o convite não fala nem vaza a palavra; pergunta e botões também não; a lacuna é a única certa sem fala própria`, () => {
      for (const m of MORADORES) {
        const re = alvoRe(m.alvo)
        const pai = freiburg.dialog[nivel][m.pai]!
        const convite = pai.choices.find(c => c.next === `${m.npc}_ohne`)!
        expect(convite.reply, `${m.npc}: convite sem reply`).toBeUndefined()
        expect(re.test(convite.de), m.npc).toBe(false)
        const n = cena(nivel, m.npc)
        for (const l of n.lines) expect(re.test(l.de), `${nivel} ${m.npc}: "${l.de}"`).toBe(false)
        for (const c of n.choices) expect(re.test(c.de), `${nivel} ${m.npc}: botão "${c.de}"`).toBe(false)
        expect(n.choices[0]!.ok, `${nivel} ${m.npc}: o primeiro botão é o erro plausível`).toBe(false)
        for (const r of n.choices[0]!.reply ?? []) expect(re.test(r.de), `${nivel} ${m.npc}: a correção do erro não entrega "${r.de}"`).toBe(false)
        const c = certa(nivel, m.npc)
        expect(c.de, m.npc).toContain('…')
        for (const p of c.producoes!) expect(re.test(p), `${nivel} ${m.npc}: produção "${p}"`).toBe(true)
        const esqueci = n.choices.find(x => x.de === 'Ich weiß es nicht mehr.')!
        expect(esqueci.ok).toBe(true)
        expect(esqueci.producoes).toBeUndefined()
        expect(esqueci.effect).toBe('fechar')
      }
    })
  }

  for (const m of MORADORES) {
    it(`A1 · ${m.npc}: sem tradução na tela, e dizer a frase inteira soma demonstração, elo e recuperação`, () => {
      const g = entrarNo('A1', m)
      const re = alvoRe(m.alvo)
      expect(glossAgora(g)).toBe('toque')
      expect(cena('A1', m.npc).semGlosa).toBe(true)
      expect(renderDialogHtml(g)).not.toContain('<span class="pt">')
      expect(g.state.shown.some(l => re.test(l.de))).toBe(false)
      expect(visibleChoices(g).map(c => c.de).some(de => re.test(de))).toBe(false)
      expect(pontosDemonstrados(g.state.profile, 'de')).toBe(0)
      expect(pontosDoElo(g.state, 'de')).toBe(0)
      const frase = certa('A1', m.npc).producoes![0]!
      expect(g.state.nodeText.some(t => t.includes(frase)), 'a frase não está na tela').toBe(false)
      expect(sayFree(g, frase, 'fala')).toBe(certa('A1', m.npc))
      const p = g.state.profile.de
      expect(p.fala.demonstrado).toBeGreaterThanOrEqual(1)
      expect(p.vocabulario.demonstrado).toBeGreaterThanOrEqual(1)
      expect(pontosDemonstrados(g.state.profile, 'de')).toBeGreaterThan(0)
      expect(pontosDoElo(g.state, 'de')).toBeGreaterThan(0)
      expect(g.state.vocab.entries[m.chave]?.recuperacoes).toBeGreaterThanOrEqual(1)
      expect(g.state.flags).toContain(`${m.npc}:ohne`)
      for (const f of m.historia ?? []) expect(g.state.flags).toContain(f)
      expect(g.state.phase).toBe('explorar')
    })

    it(`A1 · ${m.npc}: tocar na lacuna ou dizer que esqueceu fecha a cena sem contar demonstração nem travar a história`, () => {
      const lacuna = certa('A1', m.npc).de
      for (const texto of [lacuna, 'Ich weiß es nicht mehr.']) {
        const g = entrarNo('A1', m)
        choose(g, visibleChoices(g).find(c => c.de === texto)!)
        expect(pontosDemonstrados(g.state.profile, 'de'), texto).toBe(0)
        expect(pontosDoElo(g.state, 'de'), texto).toBe(0)
        expect(g.state.vocab.entries[m.chave]?.recuperacoes ?? 0).toBe(0)
        for (const f of m.historia ?? []) expect(g.state.flags, `${m.npc} · ${texto}`).toContain(f)
        expect(g.state.phase).toBe('explorar')
      }
    })
  }

  it('A1 · digitar (escrita) também conta: Herr Vogt e a neta', () => {
    const m = MORADORES.find(x => x.npc === 'vogt')!
    const g = entrarNo('A1', m)
    sayFree(g, 'Lena ist Ihre Enkelin.', 'escrita')
    expect(g.state.profile.de.escrita.demonstrado).toBeGreaterThanOrEqual(1)
    expect(g.state.profile.de.vocabulario.demonstrado).toBeGreaterThanOrEqual(1)
    expect(pontosDoElo(g.state, 'de')).toBeGreaterThan(0)
    expect(g.state.vocab.entries['de:enkelin'].recuperacoes).toBeGreaterThanOrEqual(1)
    expect(g.state.flags).toContain('vogt:kiste')
  })

  it('toda variante de produção de toda cena conta como fala própria nos três níveis', () => {
    for (const nivel of ['A1', 'A2', 'B1'] as const) for (const m of MORADORES) for (const frase of certa(nivel, m.npc).producoes!) {
      const g = entrarNo(nivel, m)
      sayFree(g, frase, 'fala')
      expect(g.state.profile.de.fala.demonstrado, `${nivel} ${m.npc}: "${frase}"`).toBe(1)
      expect(g.state.vocab.entries[m.chave]?.recuperacoes, `${nivel} ${m.npc}: "${frase}"`).toBeGreaterThanOrEqual(1)
    }
  })

  it('errar antes tira o crédito da primeira tentativa, sem travar (Frau Sommer, A1)', () => {
    const g = entrarNo('A1', MORADORES.find(x => x.npc === 'sommer')!)
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    expect(g.state.node).toBe('sommer_ohne')
    sayFree(g, 'Sie arbeiten hier.', 'fala')
    expect(g.state.profile.de.fala.demonstrado).toBe(0)
    expect(g.state.phase).toBe('explorar')
  })

  it('na quarta a Martina já diz "Stammtisch" no ritual: o convite sem ajuda some nesse dia', () => {
    const qua = new Date(2026, 11, 9, 21, 0).getTime()
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: qua, relogio: qua })
    openDialogNode(g, 'seidel_abend', 'seidel')
    expect(g.state.shown.some(l => /Stammtisch/.test(l.de))).toBe(true)
    expect(visibleChoices(g).some(c => c.next === 'seidel_ohne')).toBe(false)
  })

  it('a cena sem ajuda do Dr. Lenz não gasta o XP da pergunta de 1120', () => {
    const g = entrarNo('A1', MORADORES.find(x => x.npc === 'lenz')!)
    choose(g, visibleChoices(g).find(c => c.de === 'Ich weiß es nicht mehr.')!)
    expect(g.state.flags).not.toContain('lenz:1120:xp')
    expect(g.state.hero.friends['Dr. Lenz']).toBe(1)
  })
})
