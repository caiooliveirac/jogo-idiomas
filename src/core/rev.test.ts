import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { has, newGame, openDialogNode } from './game.ts'
import { REV_POR_DIA, revEscritas, revSemPalavra, sortearRev } from './rev.ts'
import { RELOGIO_FLAGS, diaDe } from './relogio.ts'
import type { FlagCond, Line } from './types.ts'
import { VOLTAM_FREIBURG } from '../content/freiburg-voltam.ts'
import { DAY_MS, emptyVocabStore, review, saveWord } from './vocab.ts'

const t0 = new Date(2026, 11, 7, 9, 0).getTime()
const ouvir = (store: ReturnType<typeof emptyVocabStore>, termo: string, now: number) =>
  saveWord(store, { lang: 'de', termo, pt: '', contexto: 'A1 cena', fonte: 'dialogo', now, saved: false })

describe('palavra que volta (flags rev:)', () => {
  it('o conteúdo real só usa rev: com palavra do lexicon', () => {
    expect(revEscritas(freiburg)).toContain('rev:tüte')
    expect(revSemPalavra(freiburg)).toEqual([])
    expect(revSemPalavra({ ...freiburg, lexicon: freiburg.lexicon.filter(w => w.de !== 'die Tüte') })).toEqual(['rev:tüte'])
  })
  it('sorteia só palavra vista em outro dia, ainda não lembrada, e que tem fala escrita', () => {
    const v = emptyVocabStore()
    ouvir(v, 'die Tüte', t0)
    ouvir(v, 'der Bahnhof', t0) // palavra sem fala `rev:` em Freiburg (das Gitter passou a ter `rev:gitter`)
    expect(sortearRev(v, freiburg, t0 + 3_600_000)).toEqual([])
    expect(sortearRev(v, freiburg, t0 + DAY_MS)).toEqual(['rev:tüte'])
    review(v, 'die Tüte', 'recuperou', { lang: 'de', now: t0 + DAY_MS })
    review(v, 'die Tüte', 'recuperou', { lang: 'de', now: t0 + 3 * DAY_MS })
    expect(sortearRev(v, freiburg, t0 + 9 * DAY_MS)).toEqual([])
  })
  it('no dia seguinte a Frau Hug traz a Tüte de volta e a resposta que a pede aparece junto', () => {
    const v = emptyVocabStore()
    ouvir(v, 'die Tüte', t0)
    const g = newGame(freiburg, freiburgMapa, 'A1', { vocab: v, now: t0 + DAY_MS })
    expect(has(g.state, 'rev:tüte')).toBe(false)
    expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
    expect(g.state.shown.map(l => l.de)).toContain('Heute mit Tüte?')
    // Ouvir a fala registra novo encontro, mas a palavra segue valendo até o fim do dia.
    expect(has(g.state, 'rev:tüte')).toBe(true)
    expect(has(g.state, 'rev:brot')).toBe(false)
  })
  it('sem nada pendente o ritual fica como era', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: t0 })
    openDialogNode(g, 'hug_dia', 'hug')
    expect(g.state.shown.some(l => /Tüte|Brot/.test(l.de))).toBe(false)
  })
})

// Missão #200 (repetição barata): provas de que as falas de volta cobrem Freiburg e aparecem sem virar paredão.
describe('palavras que voltam em Freiburg (missão #200)', () => {
  const NIVEIS = ['A1', 'A2', 'B1'] as const
  const RITUAIS = ['hug_dia', 'yilmaz_dia', 'meier_dia', 'hoffmann_dia', 'selin_dia', 'nico_dia', 'sommer_auftrag', 'seidel_abend', 'seidel_qui', 'lenz_sonntag', 'passant_dia']
  const condDe = (c: FlagCond | undefined): string[] => (!c ? [] : typeof c === 'string' ? [c] : [...c])
  const ehRevLinha = (l: Line) => condDe(l.if).some(f => f.startsWith('rev:'))

  it('quase todo o lexicon tem fala de volta escrita, e toda rev: aponta para palavra do lexicon', () => {
    expect(revEscritas(freiburg).length).toBeGreaterThanOrEqual(80)
    expect(revSemPalavra(freiburg)).toEqual([])
  })

  it('o sorteio traz de volta palavras de moradores diferentes no mesmo dia', () => {
    const vistas = () => { const v = emptyVocabStore(); ouvir(v, 'die Tüte', t0); ouvir(v, 'der Apfel', t0); return v }
    expect(sortearRev(vistas(), freiburg, t0 + DAY_MS).sort()).toEqual(['rev:apfel', 'rev:tüte'])
    const abrir = (no: string, who: string) => {
      const g = newGame(freiburg, freiburgMapa, 'A1', { vocab: vistas(), now: t0 + DAY_MS })
      expect(openDialogNode(g, no, who)).toBe(true)
      return g.state.shown
    }
    const hug = abrir('hug_dia', 'hug')
    expect(hug.some(l => condDe(l.if).includes('rev:tüte') && /Tüte/.test(l.de))).toBe(true)
    const yilmaz = abrir('yilmaz_dia', 'yilmaz')
    expect(yilmaz.some(l => l.who === 'yilmaz' && condDe(l.if).includes('rev:apfel') && /Äpfel|Apfel/.test(l.de))).toBe(true)
  })

  it('em todo dia da semana e período, com 2 rev: ativas, os rituais diários não viram paredão de texto', () => {
    const revs = revEscritas(freiburg)
    for (const nivel of NIVEIS) for (const no of RITUAIS) {
      expect(freiburg.dialog[nivel][no], `${nivel}/${no}`).toBeDefined()
      // Sem rev:, o maior número de falas de abertura da semana: é a régua de "como o ritual já era".
      const abrir = (now: number, rev: string[], historia: string[] = []) => {
        const g = newGame(freiburg, freiburgMapa, nivel, { now })
        g.state.flags.push(...historia)
        g.state.rev = { dia: diaDe(now), flags: rev }
        expect(openDialogNode(g, no)).toBe(true)
        return g.state.shown
      }
      const historia = [...new Set(freiburg.dialog[nivel][no].lines.flatMap(l => condDe(l.if))
        .filter(f => !f.startsWith('!') && !f.startsWith('rev:') && !RELOGIO_FLAGS.includes(f)))]
      for (let d = 0; d < 14; d++) for (const h of [8, 15, 21]) {
        const now = new Date(2026, 11, 7 + d, h, 0).getTime()
        const k = d * 3 + h
        const duas = [revs[k % revs.length], revs[(k * 7 + 5) % revs.length]]
        const semRev = abrir(now, [])
        const comRev = abrir(now, duas)
        // Fala que volta: no máximo REV_POR_DIA a mais que o dia normal.
        expect(comRev.filter(ehRevLinha).length, `${nivel}/${no} dia ${d} ${h}h`).toBeLessThanOrEqual(REV_POR_DIA)
        expect(comRev.length - semRev.length).toBeLessThanOrEqual(REV_POR_DIA)
        // Jogador novo, dia comum, 2 palavras voltando: abertura enxuta.
        expect(comRev.length, `${nivel}/${no} dia ${d} ${h}h: ${comRev.map(l => l.de).join(' | ')}`).toBeLessThanOrEqual(7)
        // Mesmo com toda a história de Freiburg feita, os ecos novos (não-rev) não passam de 2 por visita.
        const tudo = abrir(now, duas, historia)
        const ecos = (VOLTAM_FREIBURG[nivel][no]?.lines ?? []).filter(l => !ehRevLinha(l))
        expect(tudo.filter(l => ecos.includes(l)).length, `${nivel}/${no} dia ${d} ${h}h ecos`).toBeLessThanOrEqual(2)
      }
    }
  })

  it('nenhuma fala nova de volta/eco (4+ palavras) está colada em outro nó de Freiburg', () => {
    const chave = (de: string) => de.toLowerCase().replace(/[^\p{L}\s]/gu, '').replace(/\s+/g, ' ').trim()
    for (const nivel of NIVEIS) {
      const onde = new Map<string, Set<string>>()
      const marcar = (de: string, no: string) => { const k = chave(de); if (!onde.has(k)) onde.set(k, new Set()); onde.get(k)!.add(no) }
      for (const [no, n] of Object.entries(freiburg.dialog[nivel])) {
        n.lines.forEach(l => marcar(l.de, no))
        n.choices.forEach(c => { marcar(c.de, no); c.reply?.forEach(r => marcar(r.de, no)) })
      }
      for (const [no, extra] of Object.entries(VOLTAM_FREIBURG[nivel])) for (const l of extra.lines) {
        const k = chave(l.de)
        if (k.split(' ').length < 4) continue // saudação curta pode se repetir
        expect([...onde.get(k)!], `${nivel}: "${l.de}"`).toEqual([no])
      }
    }
  })
})
