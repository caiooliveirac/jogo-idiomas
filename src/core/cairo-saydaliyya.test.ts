// Issue #544 (parte t1 da #541): 6º morador do Cairo, Dr. Tarek (طارق), farmacêutico na calçada leste da
// Shari' al-Muizz. Aceites: cena saydaliyya com 2 nós (A1/A2/B1), norte do Módulo 6.2 (serviços: farmácia × banco,
// فيه/مفيش) e 8.1 (profissão); errada plausível no índice 0 que reformula; curiosidade (info); saída `fechar`
// (nunca `fim`) com xp + amigo + cultura e sem item; produção própria real (sayFree) nos 3 níveis; corpo base_old
// distinto dos outros 5; posição caminhável na calçada leste (3.2/-32), folga 0,8 m, ≥7 m dos NPCs e ≥8 m da
// multidão, fora da reta do robô; consequência hasan:minen; romanização cairotina exata no A1 e ausência no A2/B1;
// sonda sayFree com variações naturais; metas npcs = 6 e conversa = 6. Sem navegador, sem API paga.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { SAYDALIYYA } from '../content/cairo-saydaliyya.ts'
import { elenco } from '../content/elenco.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import { newGame, sayFree, step, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { LEVELS, type Choice, type CityContent, type Dialog, type Level, type Line, type Vec } from './types.ts'

const NPC = 'tarek'
const NO = 'tarek_saydaliyya'
const NO2 = 'tarek_saydaliyya_shughl'
const DONE = 'tarek:saydaliyya'
const AT: Vec = { x: 3.2, z: -32 }

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level) => Object.entries(cairo.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

/** Abre o diálogo do Dr. Tarek e, se o nó pedido é o segundo, chega lá pela escolha certa do primeiro. */
function noNo(n: Level, nodeId: string): Game {
  const g = newGame(cairo, cairoMapa, n, {}, rpg)
  g.state.player = { ...AT }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  if (g.state.node !== nodeId) {
    const certa = cairo.dialog[n][g.state.node!].choices.find(c => c.ok && !c.info && c.next === nodeId)!
    sayFree(g, certa.producoes![0])
  }
  expect(g.state.node, `${n} → ${nodeId}`).toBe(nodeId)
  return g
}

describe('missão saydaliyya: o 6º morador do Cairo (#544)', () => {
  it('não tem PREENCHER sobrando; mesmos nós em A1/A2/B1, registrados na cidade', () => {
    expect(readFileSync(new URL('../content/cairo-saydaliyya.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
    const ids = Object.keys(SAYDALIYYA.A1).sort()
    expect(ids).toEqual([NO, NO2].sort())
    for (const n of LEVELS) {
      expect(Object.keys(SAYDALIYYA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(SAYDALIYYA[n][id])
        expect(SAYDALIYYA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })

  it('morador registrado: nó, done, falante, memória, currículo e posição na calçada leste', () => {
    const m = cairo.npcs.find(x => x.id === NPC)!
    expect(m).toBeDefined()
    expect(m.node).toBe(NO)
    expect(m.done).toBe(DONE)
    expect(m.at).toEqual(AT)
    expect(m.modelo).toBe('base_old')
    expect(m.curriculo?.length).toBeGreaterThan(0)
    expect(cairo.speakers[NPC]).toBe('Dr. Tarek')
    expect(cairo.memoria).toContain('tarek:')
    expect([m.node, ...(m.capitulos ?? []).map(c => c.node)]).toContain(NO)
    expect(m.capitulos).toBeUndefined()
  })

  it('#335: a união do currículo dos nós bate com o do morador, e cada item tem a forma na cena', () => {
    const npc = cairo.npcs.find(x => x.id === NPC)!
    const uniao = new Set<string>()
    for (const n of LEVELS) for (const id of Object.keys(SAYDALIYYA[n])) {
      const no = SAYDALIYYA[n][id]
      expect(no.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
      for (const item of no.curriculo ?? []) {
        expect(npc.curriculo, `cena declara ${item} fora da lista do morador`).toContain(item)
        uniao.add(item)
      }
    }
    expect([...uniao].sort()).toEqual([...(npc.curriculo ?? [])].sort())
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    // cada item declarado tem a forma escrita nas cenas dele (só o Dr. Tarek fala)
    const porId = new Map(CURRICULOS.arz.itens.map(i => [i.id, i]))
    const so: CityContent = { ...cairo, lexicon: [], helpers: { repeat: '', slow: '' },
      dialog: Object.fromEntries(LEVELS.map(n => [n, SAYDALIYYA[n]])) as CityContent['dialog'] }
    const texto = textoComparavel(trechosDaCidade(so).map(t => t.texto).join('|'))
    for (const item of npc.curriculo ?? []) {
      const frags = fragmentosDoItem(porId.get(item)!)
      expect(frags.some(f => texto.compacto.includes(textoComparavel(f).compacto)), `${item} sem forma nas cenas`).toBe(true)
    }
    for (const n of LEVELS) for (const id of Object.keys(SAYDALIYYA[n]))
      for (const l of [...SAYDALIYYA[n][id].lines, ...SAYDALIYYA[n][id].choices.flatMap(c => c.reply ?? [])])
        expect(l.who, `${n} ${id}: só o Dr. Tarek fala`).toBe(NPC)
  })

  it('norte: as lacunas do Módulo 6.2 e 8.1 passam a ser ditas pelo jogador (jogadorDiz)', () => {
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    const nos = [NO, NO2].map(id => `cairo/${id}`)
    for (const id of ['arz.can.perguntar-por-servicos', 'arz.gram.fih', 'arz.can.falar-do-trabalho']) {
      expect(cob.get(id)?.onde.some(o => nos.includes(o)), id).toBe(true)
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
    }
  })

  it('errada plausível no índice 0 que reformula com a forma certa, e curiosidade (info) em cada nó', () => {
    for (const n of LEVELS) for (const id of Object.keys(SAYDALIYYA[n])) {
      const no = SAYDALIYYA[n][id]
      expect(no.choices[0].ok, `${n} ${id}: errada no índice 0`).toBe(false)
      const certa = no.choices.find(c => c.ok && !c.info)!
      expect(certa, `${n} ${id}`).toBeDefined()
      expect(no.choices.some(c => c.ok && c.info), `${n} ${id}: curiosidade`).toBe(true)
      const formas = [...(certa.producoes ?? []), certa.de]
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).filter(l => l.who === NPC).map(l => l.de).join(' ')
        expect(formas.some(f => boca.includes(f)), `${n} ${id} ${c.de} → ${boca}`).toBe(true)
      }
    }
  })

  it('saída certa: ≥ 2 producoes, grava o done, `fechar` (nunca `fim`), xp + amigo + cultura e sem item', () => {
    for (const n of LEVELS) {
      const escolhas = Object.values(SAYDALIYYA[n]).flatMap(no => no.choices)
      const finais = escolhas.filter(c => c.ok && !c.info && !c.next)
      expect(finais.length, n).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.producoes?.length, n).toBeGreaterThanOrEqual(2)
        expect(c.effect).toBe('fechar')
        expect(c.set).toContain(DONE)
        expect(c.reward).toEqual({ xp: 10, friend: 'Dr. Tarek', stat: { cultura: 1 } })
        expect(c.reward?.item).toBeUndefined()
      }
      expect(escolhas.some(c => c.effect === 'fim'), `${n}: ninguém fecha o dia`).toBe(false)
    }
  })

  it('produção própria de verdade (#395): em cada nível, ao menos uma producoes rende producaoPropria via sayFree', () => {
    for (const n of LEVELS) {
      const certa = SAYDALIYYA[n][NO2].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = noNo(n, NO2)
        const escolha = sayFree(g, p)
        expect(escolha, `${n} "${p}"`).toBe(certa)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      for (const p of livres) expect(certa.de.includes(p.replace(/[،.!؟]$/u, '')), `${n} "${p}"`).toBe(false)
    }
  })

  it('posição caminhável na calçada leste (folga 0,8 m), fora da reta do robô, ≥7 m dos NPCs e ≥8 m da multidão', () => {
    const start = cairoMapa.anchors.start
    const [hasan, sayyid] = cairo.npcs
    expect(isBlocked(cairoMapa, AT)).toBe(false)
    for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) expect(isBlocked(cairoMapa, { x: AT.x + dx, z: AT.z + dz }), `${dx},${dz}`).toBe(false)
    expect(AT.x).toBeGreaterThan(0) // calçada leste
    expect(5 - AT.x).toBeCloseTo(1.8, 5) // 1,8 m da parede leste (fachada em x = 5)
    const rota = walkingRoute(cairoMapa, start, AT)
    expect(dist(rota[rota.length - 1], AT)).toBeLessThan(0.25)
    expect(distSegmento(AT, start, hasan.at)).toBeGreaterThan(3.5)
    expect(distSegmento(AT, hasan.at, sayyid.at)).toBeGreaterThan(3.5)
    for (const o of cairo.npcs) if (o.id !== NPC) expect(dist(AT, o.at), `${NPC}/${o.id}`).toBeGreaterThan(7)
    for (const pt of multidaoCairo.pontos) expect(dist(AT, pt.at), `multidao ${pt.id}`).toBeGreaterThan(8)
    for (const pr of cairoMapa.props) expect(dist(AT, pr), `${pr.kind}`).toBeGreaterThan(3)
  })

  it('corpo base_old no elenco (idoso, 1,72 m, distinto dos outros 5), com .glb no acervo e zero modelo novo', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number; jeito?: string }>
    expect(papeis[NPC]).toBeDefined()
    expect(papeis[NPC].modelo).toBe('base_old')
    expect(papeis[NPC].altura).toBe(1.72)
    expect(papeis[NPC].jeito).toBe('idoso')
    expect(readFileSync(new URL('../../public/modelos/base_old.glb', import.meta.url)).byteLength).toBeGreaterThan(0)
    // distinto dos outros moradores do Cairo (#561: agora 8 corpos distintos, os 6 primeiros seguem distintos)
    const modelos = cairo.npcs.map(n => n.modelo!)
    expect(new Set(modelos.slice(0, 6)).size).toBe(6)
    expect(new Set(modelos).size).toBe(cairo.npcs.length)
    expect(modelos.filter(m => m === 'base_old').length).toBe(1)
  })

  it('consequência: o Dr. Tarek lembra hasan:minen (o Ḥasan contou que o herói é brasileiro), nos 3 níveis', () => {
    for (const n of LEVELS) {
      expect(reagem('hasan:minen', n)).toContain(NO)
      const l = cairo.dialog[n][NO].lines.find(x => ([] as string[]).concat(x.if ?? []).includes('hasan:minen'))!
      expect(l, n).toBeDefined()
      expect(l.de, n).toMatch(/برازيلي/)
      // não presume fato de outra cena: nada de banana/compra (nadia:souk) nem conserto (karim:raqam)
      expect(l.de, n).not.toMatch(/موز|اشتريت|تليفون/)
    }
    // a flag própria fica gravada; ninguém mais a lembra ainda (as cenas dos 5 anteriores estão intactas)
    expect(cairo.dialog.A1[NO2].choices.some(c => c.set?.includes(DONE))).toBe(true)
  })

  it('A1 traz a romanização cairotina exata entre «»; A2/B1 não (nem o alfabeto da romanização); ج = g e ق = ʾ', () => {
    const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
    const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
    const pares = (d: Dialog) => [
      ...linhas(d).map(l => [l.de, l.pt] as const),
      ...Object.values(d).flatMap(n => n.choices.map(c => [c.de, c.pt] as const)),
    ]
    const DICIONARIO: Record<string, string> = {
      'أهلا': 'ahlan', 'يا': 'ya', 'حبيبي': 'ḥabībi', 'أنا': 'ana', 'طارق': 'ṭāriʾ',
      'حسن': 'ḥasan', 'قال': 'ʾāl', 'إنك': 'innak', 'برازيلي': 'barazīli', 'جميل': 'gamīl',
      'عايز': 'ʿāyiz', 'إيه': 'ʾē', 'مفيش': 'mafīš', 'بنك': 'bank', 'هنا': 'hina', 'فيه': 'fī', 'دوا': 'dawa',
      'لأ': 'laʾ', 'الموز': 'il-mōz', 'عند': 'ʿand', 'نادية': 'nādia', 'قول': 'ʾūl', 'صيدلية': 'ṣaydaliyya',
      'آه': 'ʾāh', 'دي': 'di', 'تعالى': 'taʿāla', 'خش': 'xušš', 'الصيدلية': 'iṣ-ṣaydaliyya', 'بتاعتي': 'bitāʿti', 'شغال': 'šaġġāl',
      'تعرف': 'tiʿraf', 'عن': 'ʿan', 'شغلي': 'šuġli', 'اسألني': 'isʾalni', 'ده': 'da', 'بلدك': 'baladak', 'مش': 'miš', 'شغلك': 'šuġlak',
      'اسأل': 'isʾal', 'بتشتغل': 'bitištaġal', 'دكتور': 'doktōr', 'صيدلي': 'ṣaydali', 'الدوا': 'id-dawa', 'عندي': 'ʿandi',
      'تاني': 'tāni', 'سلام': 'salām', 'للبرد': 'lil-bard', 'خده': 'xudu', 'مع': 'maʿa', 'مية': 'mayya',
      'البنك': 'il-bank', 'بعيد': 'baʿīd', 'من': 'min', 'البرازيل': 'il-barazīl', 'موز': 'mōz',
    }
    let conferidas = 0
    const usados = new Set<string>()
    const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length
    for (const [de, pt] of pares(SAYDALIYYA.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      expect(pt, de).not.toMatch(/jamīl|qahwa/i)
      for (const [ar, rom] of Object.entries(DICIONARIO)) if (de.includes(ar)) { expect(gl, `${de}: «${ar}» → ${rom}`).toContain(rom); usados.add(ar); conferidas++ }
      if (/ج/u.test(de)) expect(gl, `${de}: ج = g`).not.toMatch(/j/)
      if (/ق/u.test(de)) expect(gl, `${de}: ق = ʾ`).not.toMatch(/q/)
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    expect([...Object.keys(DICIONARIO)].filter(k => !usados.has(k)), 'entrada do dicionário sem uso no A1').toEqual([])
    expect(conferidas).toBeGreaterThanOrEqual(80)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(SAYDALIYYA[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e de resposta muda de nível (só a linha-modelo قول:/اسأل: fica igual)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(SAYDALIYYA.A1)) {
      const falas = (n: Level) => {
        const no = SAYDALIYYA[n][id]
        return [...no.lines.map(l => l.de), ...no.choices.flatMap(c => (c.reply ?? []).map(l => l.de))]
      }
      const [a1, a2, b1] = LEVELS.map(falas)
      expect(a2.length, id).toBe(a1.length)
      expect(b1.length, id).toBe(a1.length)
      a1.forEach((t, i) => {
        if (MODELO.test(t) && MODELO.test(a2[i]) && MODELO.test(b1[i])) return
        expect(a2[i], `${id} #${i}: A2 copia o A1`).not.toBe(t)
        expect(b1[i], `${id} #${i}: B1 copia o A2`).not.toBe(a2[i])
      })
      expect(SAYDALIYYA.A2[id].choices.map(c => c.de)).toEqual(SAYDALIYYA.A1[id].choices.map(c => c.de))
    }
  })

  it('sonda sayFree: variações naturais da certa avançam nos 3 níveis; erros plausíveis seguem no erro', () => {
    const HARAKAT = (t: string) => t.replace(/([ب-ي])(?=[ء-ي])/gu, '$1َ')
    const VARIANTES: Record<string, (t: string) => string> = {
      igual: t => t,
      'com harakat': t => HARAKAT(t),
      'sem hamza': t => t.replace(/[أإآ]/gu, 'ا'),
      'ة→ه': t => t.replace(/ة/gu, 'ه'),
      espaçamento: t => `  ${t.replace(/ /g, '   ')}  `,
      pontuação: t => `${t.replace(/[،.!؟]/gu, '')}؟!`,
      'com يا طارق': t => `${t.replace(/[.!؟]$/u, '')} يا طارق`,
      'com لو سمحت antes': t => `لو سمحت ${t}`,
      'com لو سمحت depois': t => `${t.replace(/[.!؟]$/u, '')}، لو سمحت`,
    }
    const SONDAS = [
      { no: NO, certas: ['فيه صيدلية هنا؟', 'فيه صيدلية هنا', 'لو سمحت، فيه صيدلية هنا', 'فيه صيدلية هنا يا دكتور'],
        erradas: ['فيه موز هنا؟', 'فيه موز هنا', 'في موز هنا'], info: ['البنك هنا؟', 'البنك هنا', 'فيه بنك هنا؟', 'فيه بنك هنا'] },
      { no: NO2, certas: ['بتشتغل إيه؟', 'بتشتغل إيه', 'إنت بتشتغل إيه', 'بتشتغل إيه يا دكتور'],
        erradas: ['أنا من البرازيل.', 'انا من البرازيل', 'من البرازيل'], info: ['الدوا ده إيه؟', 'الدوا ده ايه'] },
    ]
    let casos = 0
    for (const n of LEVELS) for (const s of SONDAS) {
      const choices = cairo.dialog[n][s.no].choices
      const certa = choices.find(c => c.ok && !c.info)!
      const errada = choices.find(c => !c.ok)!
      const info = choices.find(c => c.ok && c.info)!
      const conferir = (base: string, esperada: Choice, tipo: string) => {
        for (const [nomeVar, f] of Object.entries(VARIANTES)) {
          const texto = f(base)
          const g = noNo(n, s.no)
          const r = sayFree(g, texto)
          expect(r, `${n} ${s.no} [${tipo}/${nomeVar}] "${texto}" → ${r?.de ?? 'não reconhecida'}`).toBe(esperada)
          if (tipo === 'certa') {
            expect(g.state.nodeMistakes, `${n} ${s.no} "${texto}"`).toBe(0)
            if (certa.next) expect(g.state.node).toBe(certa.next)
          }
          casos++
        }
      }
      for (const t of s.certas) conferir(t, certa, 'certa')
      for (const t of s.erradas) conferir(t, errada, 'errada')
      for (const t of s.info) conferir(t, info, 'info')
    }
    expect(casos).toBeGreaterThanOrEqual(3 * 2 * 9 * 6)
  })

  it('ficha de conversa livre do Dr. Tarek existe e é do mapa; metas npcs ≥ 6 e conversa = 6', () => {
    expect(FICHAS.cairo[NPC]).toBeDefined()
    expect(FICHAS.cairo[NPC].cadencia).toBe('lacônico')
    expect(FICHAS.cairo[NPC].encontros).toEqual([{ com: 'hasan', hora: 10 }])
    const r = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    // #561: o eixo npcs subiu para 8 (Zeinab e Hoda); a conversa livre segue 6 (sem ficha nova).
    expect(r.npcs).toBeGreaterThanOrEqual(6)
    expect(r.conversa).toBe(6)
    expect(r.nomes.npcs).toContain(NPC)
  })
})
