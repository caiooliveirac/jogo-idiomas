// Issue #645 (Parte C, zona cidade:cairo · sub-issue #788): ramo honesto "não gosto" na cena da Hoda (cairo-kushari.ts).
// A cena ensina a negação مابحبش (arz.gram.negacao-ma-sh, arz.can.falar-de-gostos) junto da conta (arz.can.pedir-comida):
// "مابحبش الكشري" sozinha não pode cair em "não entendi" e "أنا مابحبش الكشري. الحساب لو سمحت" não pode cair no ramo de
// quem gosta. A Hoda reage com naturalidade e fecha a cena até a conta (20 libras) sem punir. Sem navegador, sem API paga.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { KUSHARI } from '../content/cairo-kushari.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'
import { conferirNorte } from './curriculo.ts'
import { newGame, sayFree, step, type Game } from './game.ts'
import { lerFreq, regua, type Base } from './lexico.ts'
import { LEVELS, type Choice, type Level } from './types.ts'

const HARAKAT = (t: string) => t.replace(/([ب-ي])(?=[ء-ي])/gu, '$1َ')
const VARIANTES: Record<string, (t: string) => string> = {
  igual: t => t,
  'com harakat': t => HARAKAT(t),
  'sem hamza': t => t.replace(/[أإآ]/gu, 'ا'),
  'ة→ه e ي→ى no fim': t => t.replace(/ة/gu, 'ه').replace(/ي(?=$|[\s،.!؟])/gu, 'ى'),
  espaçamento: t => `  ${t.replace(/ /g, '   ')}  `,
  pontuação: t => `${t.replace(/[،.!؟]/gu, '')}؟!`,
  'com يا هدى': t => `${t.replace(/[.!؟]$/u, '')} يا هدى`,
  'com لو سمحت antes': t => `لو سمحت ${t}`,
  'com لو سمحت depois': t => `${t.replace(/[.!؟]$/u, '')}، لو سمحت`,
}

/** Abre o diálogo da Hoda e chega ao nó hoda_kushari_hisab pelo pedido certo do primeiro nó. */
function naConta(n: Level): Game {
  const g = newGame(cairo, cairoMapa, n, {}, rpg)
  const hoda = cairo.npcs.find(x => x.id === 'hoda')!
  g.state.player = { ...hoda.at }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  expect(g.state.node, n).toBe('hoda_kushari')
  sayFree(g, 'عايز طبق كشري، لو سمحت.')
  expect(g.state.node, n).toBe('hoda_kushari_hisab')
  return g
}

function opcoes(n: Level) {
  const choices = KUSHARI[n].hoda_kushari_hisab.choices
  const errada = choices.find(c => !c.ok)!
  const gosta = choices.find(c => c.ok && !c.info && c.de.startsWith('بحب'))!
  const naoGosta = choices.find(c => c.ok && !c.info && c.de.startsWith('مابحبش'))!
  const info = choices.find(c => c.ok && c.info)!
  return { choices, errada, gosta, naoGosta, info }
}

describe('Cairo · Hoda (cairo-kushari.ts): ramo honesto "não gosto" (#645 Parte C)', () => {
  it('declara o ramo مابحبش الكشري com producoes para as duas formas, recompensa idêntica e sem punir nos 3 níveis', () => {
    for (const n of LEVELS) {
      const { choices, errada, gosta, naoGosta, info } = opcoes(n)
      expect(choices[0], n).toBe(errada)
      expect(choices[1], n).toBe(gosta)
      expect(naoGosta, `${n}: ramo não gosto ausente`).toBeDefined()
      expect(info, n).toBeDefined()
      expect(naoGosta.ok, n).toBe(true)
      expect(naoGosta.info, n).toBeFalsy()
      expect(naoGosta.effect, n).toBe('fechar')
      expect(naoGosta.set, n).toEqual(['hoda:kushari'])
      expect(naoGosta.reward, n).toEqual(gosta.reward)
      expect(naoGosta.producoes, n).toContain('مابحبش الكشري')
      expect(naoGosta.producoes, n).toContain('أنا مابحبش الكشري. الحساب لو سمحت')
      expect((naoGosta.reply ?? []).length, n).toBeGreaterThanOrEqual(2)
      for (const l of naoGosta.reply ?? []) expect(l.who, n).toBe('hoda')
      // a conta (20 libras) segue normalmente no reply
      const fala = (naoGosta.reply ?? []).map(l => l.de).join(' ')
      expect(fala, n).toContain('الحساب عشرين جنيه')
    }
  })

  it('critério de pronto #645: "مابحبش الكشري" e "أنا مابحبش الكشري. الحساب لو سمحت" levam ao ramo novo nos 3 níveis, sem punir', () => {
    for (const n of LEVELS) {
      const { gosta, naoGosta } = opcoes(n)
      for (const [frase, esperaProducaoPropria] of [
        ['مابحبش الكشري', false],
        ['أنا مابحبش الكشري. الحساب لو سمحت', true],
      ] as const) {
        const g = naConta(n)
        const xpAntes = g.state.hero.xp
        const culturaAntes = g.state.hero.stats.cultura
        const escolha = sayFree(g, frase)
        expect(escolha, `${n} "${frase}"`).toBe(naoGosta)
        expect(escolha, `${n} "${frase}" não pode cair no ramo de quem gosta`).not.toBe(gosta)
        expect(g.state.nodeMistakes, `${n} "${frase}"`).toBe(0)
        expect(g.state.phase, `${n} "${frase}" fecha a cena após a conta`).toBe('explorar')
        expect(g.state.flags, `${n} "${frase}"`).toContain('hoda:kushari')
        expect(g.state.hero.friends.Hoda, `${n} "${frase}"`).toBe(1)
        expect(g.state.hero.xp, `${n} "${frase}"`).toBeGreaterThanOrEqual(xpAntes + 10)
        expect(g.state.hero.stats.cultura, `${n} "${frase}"`).toBe(culturaAntes + 1)
        const ev = g.state.evidence.at(-1)!
        expect(ev.ok, `${n} "${frase}"`).toBe(true)
        if (esperaProducaoPropria) expect(ev.producaoPropria, `${n} "${frase}"`).toBe(true)
        // o balão de fechamento mostra a reação natural do ramo novo já com a conta, nunca o reply de quem gosta
        const linhasGosta = new Set((gosta.reply ?? []).map(l => l.de))
        expect(g.state.bubble?.line.de, `${n} "${frase}"`).toBe(naoGosta.reply![0].de)
        expect(g.state.bubble?.line.de, `${n} "${frase}"`).toContain('الحساب عشرين جنيه')
        expect(linhasGosta.has(g.state.bubble?.line.de ?? ''), `${n} "${frase}"`).toBe(false)
      }
    }
  })

  it('variações naturais e ortográficas de negação caem no ramo novo nos 3 níveis', () => {
    const bases = [
      'مابحبش الكشري',
      'أنا مابحبش الكشري',
      'مابحبش الكشري. الحساب لو سمحت.',
      'أنا مابحبش الكشري. الحساب لو سمحت',
      'لأ، مابحبش الكشري',
      'ما بحبش الكشري',
      'أنا ما بحبش الكشري. الحساب لو سمحت',
      'مابحبهوش',
      'لأ، مابحبهوش. الحساب لو سمحت',
      'مش بحب الكشري',
      'أنا مش بحب الكشري. الحساب لو سمحت',
      'مابحبش الكشري أوي',
      'مابحبش الكشري. الحساب كام',
    ]
    let casos = 0
    for (const n of LEVELS) {
      const { naoGosta } = opcoes(n)
      for (const base of bases) {
        for (const [varNome, fn] of Object.entries(VARIANTES)) {
          const texto = fn(base)
          const g = naConta(n)
          const r = sayFree(g, texto)
          expect(r, `${n} [${varNome}] "${texto}" → ${r?.de ?? 'null'}`).toBe(naoGosta)
          expect(g.state.nodeMistakes, `${n} [${varNome}] "${texto}"`).toBe(0)
          casos++
        }
      }
    }
    expect(casos).toBe(3 * bases.length * Object.keys(VARIANTES).length)
  })

  it('não sequestra respostas positivas, erradas nem curiosidade; e "مابحبش الشاي" não cai em "não gosto de kushari"', () => {
    for (const n of LEVELS) {
      const { errada, gosta, naoGosta, info } = opcoes(n)
      const verificar = (frase: string, esperada: Choice | null) => {
        const g = naConta(n)
        const r = sayFree(g, frase)
        expect(r, `${n} "${frase}"`).toBe(esperada)
      }
      for (const f of ['بحب الكشري', 'بحب الكشري. الحساب لو سمحت.', 'أنا بحب الكشري. الحساب لو سمحت', 'الحساب لو سمحت', 'أيوه، بحبه', 'بحبه', 'الكشري حلو', 'الحساب كام؟'])
        verificar(f, gosta)
      for (const f of ['بحب شاي.', 'بحب الشاي', 'أنا بحب الشاي', 'بحب الشاي. الحساب لو سمحت'])
        verificar(f, errada)
      for (const f of ['الكشري ده حار؟', 'الكشري حار', 'الكشري ده حار أوي؟'])
        verificar(f, info)
      // copiar a negação do chá da Hoda não pode ser tratado como "não gosto de kushari"
      const gCha = naConta(n)
      expect(sayFree(gCha, 'مابحبش الشاي'), `${n} مابحبش الشاي`).not.toBe(naoGosta)
    }
  })

  it('preserva romanização cairotina no A1, ausência de «»/diacríticos no A2/B1, progressão A1→A2→B1 e gênero feminino', () => {
    const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
    const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
    const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

    const a1 = opcoes('A1').naoGosta
    const a2 = opcoes('A2').naoGosta
    const b1 = opcoes('B1').naoGosta

    // A1: romanização cairotina entre «» e contagem exata de frases
    for (const [de, pt] of [[a1.de, a1.pt], ...(a1.reply ?? []).map(l => [l.de, l.pt] as const)]) {
      const m = /^«([^»]+)»/.exec(pt)
      expect(m, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      expect(frases(m![1]), `${de} ↔ ${m![1]}`).toBe(frases(de))
      if (/ج/u.test(de)) expect(m![1].toLowerCase(), de).not.toMatch(/j/)
      if (/ق/u.test(de)) expect(m![1].toLowerCase(), de).not.toMatch(/q/)
    }
    expect(a1.pt).toContain('Mabaḥibbiš il-kušari. Il-ḥisāb law samaḥt.')

    // A2/B1: sem «» e sem diacríticos fora dos nomes
    for (const [nivel, c] of [['A2', a2], ['B1', b1]] as const) {
      for (const [de, pt] of [[c.de, c.pt], ...(c.reply ?? []).map(l => [l.de, l.pt] as const)]) {
        expect(pt, `${nivel} ${de}`).not.toContain('«')
        expect(semNomes(pt), `${nivel} ${de}`).not.toMatch(ROM)
      }
    }

    // Progressão A1 → A2 → B1 em todas as falas do reply e gênero feminino da Hoda
    expect(a2.reply!.length).toBe(a1.reply!.length)
    expect(b1.reply!.length).toBe(a1.reply!.length)
    for (let i = 0; i < a1.reply!.length; i++) {
      expect(a2.reply![i].de, `reply[${i}] A1→A2`).not.toBe(a1.reply![i].de)
      expect(b1.reply![i].de, `reply[${i}] A2→B1`).not.toBe(a2.reply![i].de)
    }
    for (const n of LEVELS) {
      const r = opcoes(n).naoGosta.reply!
      for (const l of r) expect(l.pt, `${n} ${l.de}`).not.toMatch(/\bobrigado\b/i)
      expect(r.some(l => /\bobrigada\b/i.test(l.pt)), `${n} agradece no feminino`).toBe(true)
    }
  })

  it('mantém a régua de aquisição (lexico) e o norte curricular (arz/ar) verdes', () => {
    const freqArz = lerFreq(readFileSync(new URL('../../scripts/dados/freq-arz.txt', import.meta.url), 'utf8'))
    const base = lerRegua() as Base
    const achados = regua([cairo], { arz: freqArz }, base, false).filter(a => a.no === 'hoda_kushari_hisab')
    expect(achados).toEqual([])
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
  })
})
