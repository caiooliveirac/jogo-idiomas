import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { newGame, openDialogNode, visibleChoices } from './game.ts'
import { RELOGIO_FLAGS, diaDe } from './relogio.ts'
import type { Choice, FlagCond } from './types.ts'
import { DAY_MS, emptyVocabStore, saveWord } from './vocab.ts'

type Nivel = 'A1' | 'A2' | 'B1'
const NIVEIS: readonly Nivel[] = ['A1', 'A2', 'B1']

interface ParSemGlosa {
  npc: string
  pai: string
  alvo: string
  revPropria?: string
}

const PARES: readonly ParSemGlosa[] = [
  { npc: 'hug', pai: 'hug_dia', alvo: 'die Tüte', revPropria: 'rev:tüte' },
  { npc: 'joris', pai: 'joris_c2', alvo: 'der Zimmermann' },
  { npc: 'yilmaz', pai: 'yilmaz_dia', alvo: 'nebenan', revPropria: 'rev:nebenan' },
  { npc: 'meier', pai: 'meier_dia', alvo: 'schneien', revPropria: 'rev:schneien' },
  { npc: 'hoffmann', pai: 'hoffmann_dia', alvo: 'der Doktor', revPropria: 'rev:doktor' },
  { npc: 'mia', pai: 'mia_c2', alvo: 'gewinnen' },
  { npc: 'sommer', pai: 'sommer_auftrag', alvo: 'arbeiten' },
  { npc: 'lenz', pai: 'lenz_sonntag', alvo: 'das Maß', revPropria: 'rev:maß' },
  { npc: 'seidel', pai: 'seidel_abend', alvo: 'der Stammtisch' },
  { npc: 'vogt', pai: 'vogt_c2', alvo: 'die Enkelin' },
  { npc: 'nico', pai: 'nico_dia', alvo: 'die Kette', revPropria: 'rev:kette' },
  { npc: 'selin', pai: 'selin_dia', alvo: 'das Café', revPropria: 'rev:café' },
]

const alvoRe = (alvo: string) => {
  const entry = freiburg.lexicon.find(w => w.de === alvo)
  if (!entry) throw new Error(`Alvo ausente no lexicon de Freiburg: ${alvo}`)
  return new RegExp(entry.re, 'i')
}

const conds = (c?: FlagCond): string[] => (c === undefined ? [] : typeof c === 'string' ? [c] : [...c])

/** Flags `rev:` usadas em qualquer fala, botão ou reply do nó pai (todos os níveis). */
const revsDoPai = (pai: string): string[] => {
  const out = new Set<string>()
  for (const nivel of NIVEIS) {
    const node = freiburg.dialog[nivel][pai]
    if (!node) continue
    for (const l of node.lines) for (const f of conds(l.if)) { const clean = f.replace(/^!/, ''); if (clean.startsWith('rev:')) out.add(clean) }
    for (const ch of node.choices) {
      for (const f of conds(ch.if)) { const clean = f.replace(/^!/, ''); if (clean.startsWith('rev:')) out.add(clean) }
      for (const r of ch.reply ?? []) for (const f of conds(r.if)) { const clean = f.replace(/^!/, ''); if (clean.startsWith('rev:')) out.add(clean) }
    }
  }
  return [...out].sort()
}

/** Flags de história/elo (não-relógio, não-rev:, positivas) usadas no nó pai. */
const historiaDoPai = (pai: string): string[] => {
  const out = new Set<string>()
  for (const nivel of NIVEIS) {
    const node = freiburg.dialog[nivel][pai]
    if (!node) continue
    const coletar = (c?: FlagCond) => {
      for (const f of conds(c)) {
        if (f.startsWith('!') || f.startsWith('rev:') || RELOGIO_FLAGS.includes(f)) continue
        out.add(f)
      }
    }
    for (const l of node.lines) coletar(l.if)
    for (const ch of node.choices) {
      coletar(ch.if)
      for (const r of ch.reply ?? []) coletar(r.if)
    }
  }
  return [...out].sort()
}

const ehNaoFechante = (c: Choice) => c.effect !== 'fechar' && !c.next

const checarSemVazamento = (
  nivel: Nivel,
  par: ParSemGlosa,
  now: number,
  revs: string[] = [],
  flagsExtras: string[] = [],
): string[] => {
  const g = newGame(freiburg, freiburgMapa, nivel, { now, relogio: now })
  for (const f of flagsExtras) {
    if (!f.startsWith('elo:') && !f.startsWith('tem:')) g.state.flags.push(f)
  }
  if (revs.length) g.state.rev = { dia: diaDe(now), flags: revs }
  expect(openDialogNode(g, par.pai, par.npc)).toBe(true)

  const choices = visibleChoices(g)
  const temConvite = choices.some(c => c.next === `${par.npc}_ohne`)
  if (!temConvite) return []

  const re = alvoRe(par.alvo)
  const erros: string[] = []
  const ctx = `${nivel} ${par.pai} (${diaDe(now)} ${new Date(now).getHours()}h${revs.length ? ` ${revs.join(',')}` : ''}${flagsExtras.length ? ` +historia` : ''})`

  for (const l of g.state.shown) {
    if (re.test(l.de)) erros.push(`${ctx} · fala exibida vaza "${par.alvo}": "${l.de}"`)
  }
  for (const c of choices) {
    if (re.test(c.de)) erros.push(`${ctx} · botão visível vaza "${par.alvo}": "${c.de}"`)
    if (ehNaoFechante(c)) {
      for (const r of c.reply ?? []) {
        if (re.test(r.de)) erros.push(`${ctx} · reply não-fechante vaza "${par.alvo}" (${c.de}): "${r.de}"`)
      }
    }
  }
  return erros
}

describe('Freiburg: cena "Heute ohne Hilfe!" não ouve a resposta no nó pai (#643/#784)', () => {
  const agora = new Date(2026, 11, 7, 10, 0).getTime()

  it('cobre todas as 12 cenas semGlosa de Freiburg', () => {
    const semGlosa = new Set<string>()
    for (const nivel of NIVEIS) {
      for (const [id, node] of Object.entries(freiburg.dialog[nivel])) {
        if (node.semGlosa) semGlosa.add(id)
      }
    }
    // As 12 do padrão "_ohne" (PARES) + roteiro_virada, a virada sem glosa do Wanderbuch (#1073),
    // que não é cena de lacuna deste padrão e é coberta em roteiro.test.ts.
    expect([...semGlosa].sort()).toEqual([...PARES.map(p => `${p.npc}_ohne`), 'roteiro_virada'].sort())
  })

  it('Selin (A1/A2/B1) e Mia (A1/A2/B1): convite visível e nenhuma fala exibida entrega Café ou gewinnen', () => {
    for (const nivel of NIVEIS) {
      const gSelin = newGame(freiburg, freiburgMapa, nivel, { now: agora, relogio: agora })
      expect(openDialogNode(gSelin, 'selin_dia', 'selin')).toBe(true)
      expect(visibleChoices(gSelin).some(c => c.next === 'selin_ohne'), `${nivel} selin_dia oferece selin_ohne`).toBe(true)
      for (const l of gSelin.state.shown) {
        expect(alvoRe('das Café').test(l.de), `${nivel} selin_dia: "${l.de}"`).toBe(false)
      }

      const gMia = newGame(freiburg, freiburgMapa, nivel, { now: agora, relogio: agora })
      expect(openDialogNode(gMia, 'mia_c2', 'mia')).toBe(true)
      expect(visibleChoices(gMia).some(c => c.next === 'mia_ohne'), `${nivel} mia_c2 oferece mia_ohne`).toBe(true)
      for (const l of gMia.state.shown) {
        expect(alvoRe('gewinnen').test(l.de), `${nivel} mia_c2: "${l.de}"`).toBe(false)
      }
    }
  })

  it('varredura de calendário (28 dias × manhã/tarde/noite, cobrindo dias, semana par/ímpar e semana:0..3) sem vazamentos nos 12 pares', () => {
    const erros: string[] = []
    for (const par of PARES) {
      const historia = historiaDoPai(par.pai)
      for (const nivel of NIVEIS) {
        for (let d = 0; d < 28; d++) {
          for (const h of [8, 15, 21]) {
            const now = new Date(2026, 11, 7 + d, h, 0).getTime()
            erros.push(...checarSemVazamento(nivel, par, now, [], []))
            if (historia.length) erros.push(...checarSemVazamento(nivel, par, now, [], historia))
          }
        }
      }
    }
    expect(erros).toEqual([])
  })

  it('varredura de todas as flags rev: válidas do nó pai: quando o convite está visível, nenhuma fala, botão ou reply não-fechante vaza o alvo', () => {
    const erros: string[] = []
    for (const par of PARES) {
      const revs = revsDoPai(par.pai)
      for (const nivel of NIVEIS) {
        for (const rev of revs) {
          erros.push(...checarSemVazamento(nivel, par, agora, [rev], []))
        }
      }
    }
    expect(erros).toEqual([])
  })

  it('quando a própria palavra-alvo volta no rev: do dia, o convite "Heute ohne Hilfe!" fica oculto', () => {
    const comRevPropria = PARES.filter((p): p is ParSemGlosa & { revPropria: string } => Boolean(p.revPropria))
    expect(comRevPropria.map(p => p.revPropria).sort()).toEqual([
      'rev:café',
      'rev:doktor',
      'rev:kette',
      'rev:maß',
      'rev:nebenan',
      'rev:schneien',
      'rev:tüte',
    ])

    for (const par of comRevPropria) {
      for (const nivel of NIVEIS) {
        const vocab = emptyVocabStore()
        saveWord(vocab, {
          lang: 'de',
          termo: par.alvo,
          pt: '',
          contexto: `${nivel} ${par.pai}`,
          fonte: 'dialogo',
          now: agora - 2 * DAY_MS,
          saved: false,
        })
        const g = newGame(freiburg, freiburgMapa, nivel, { now: agora, relogio: agora, vocab })
        expect(openDialogNode(g, par.pai, par.npc)).toBe(true)
        const re = alvoRe(par.alvo)
        expect(g.state.shown.some(l => re.test(l.de)), `${nivel} ${par.pai} traz ${par.alvo} via ${par.revPropria}`).toBe(true)
        expect(
          visibleChoices(g).some(c => c.next === `${par.npc}_ohne`),
          `${nivel} ${par.pai} esconde ${par.npc}_ohne com ${par.revPropria}`,
        ).toBe(false)
      }
    }
  })
})
