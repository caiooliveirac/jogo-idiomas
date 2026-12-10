// Revisão adversarial (#552, parte t2 da #541) do Ḥasan, do Dr. Tarek, do árabe egípcio, do currículo arz e do motor
// do Cairo. Cada bloco "defeito" reproduz um achado da revisão e falha sem a correção; os blocos "conferência"
// travam o que foi verificado e estava certo. Sem navegador, sem API paga.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AM_SAYYID, FICHAS_CAIRO as F, KARIM, NADIA, PERCURSO_ARZ, SALMA, UNIDADES_ARZ } from '../../content/conversa/cairo.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { cairo } from '../../content/cairo.ts'
import { cairoMapa } from '../../content/cairo-mapa.ts'
import { SAYDALIYYA } from '../../content/cairo-saydaliyya.ts'
import { elenco } from '../../content/elenco.ts'
import { rpg } from '../../content/rpg.ts'
import { newGame, sayFree, step, type Game } from '../game.ts'
import { walkingRoute } from '../map.ts'
import { medir } from '../metas.ts'
import { LEVELS, type Level } from '../types.ts'
import { ehFormaAr, palavrasAr } from './escrita.ts'
import { substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, lembrancasPertinentes, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { Lembranca, PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, relacao } from './turno.ts'

const ITENS = curriculoDe('arz')!.itens
const achar = (t: string) => acharItens('arz', ITENS, t)
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })
const NOVOS_LEX = ['محطة', 'شارع', 'كورة', 'جامع', 'صيدلية', 'دوا', 'روشتة', 'مية'].map(x => `arz.lex.${x}`)
const NOVOS_CAN = ['arz.can.perguntar-onde-fica', 'arz.can.perguntar-caminho', 'arz.can.perguntar-por-servicos', 'arz.can.falar-do-trabalho']
const harakat = (t: string) => t.replace(/صيدلية/g, 'صَيْدَلِيَّة').replace(/بتشتغل/g, 'بِتِشْتَغَل').replace(/محطة/g, 'مَحَطَّة').replace(/جامع/g, 'جَامِع').replace(/دوا/g, 'دَوَا')
const semHamza = (t: string) => t.replace(/[أإآ]/gu, 'ا')
const taH = (t: string) => t.replace(/ة/gu, 'ه')

describe('#552 eixo 1 · escopo: o que existia ficou intacto', () => {
  it('fichas dos 4 anteriores e unidades arz-a1-01..07 preservam o conteúdo de antes da #544 (isolando só jeitoDeEnsinar #868, arz.lex.شاي #790 e campos de ficha rica #1043)', () => {
    const semExtras = ({ jeitoDeEnsinar: _j, genero: _g, oportunidades: _op, ...resto }: typeof AM_SAYYID) => resto
    const sayyidAntes = {
      ...semExtras(AM_SAYYID),
      gostos: AM_SAYYID.gostos.slice(0, 3),
      opinioes: AM_SAYYID.opinioes.slice(0, 2),
      relacoes: AM_SAYYID.relacoes.slice(0, 2),
      fatos: AM_SAYYID.fatos.slice(0, 3),
      oferece: AM_SAYYID.oferece?.map(o => ({ ...o, exige: o.exige.filter(x => x !== 'arz.lex.شاي') })),
    }
    const h = createHash('sha256').update(JSON.stringify([sayyidAntes, semExtras(SALMA), semExtras(NADIA), semExtras(KARIM), UNIDADES_ARZ.slice(0, 7)])).digest('hex')
    // Hash calculado sobre 3dfd70ac (antes da #544) e conferido igual após #790, #868 e #1043.
    expect(h).toBe(HASH_ANTIGOS)
    expect(UNIDADES_ARZ.map(u => u.id)).toEqual([...Array(11)].map((_, i) => `arz-a1-${String(i + 1).padStart(2, '0')}`))
  })
  it('6 moradores anteriores na mesma ordem/posição/nó; o Dr. Tarek é o 6º; conversa ≥ 6 e npcs ≥ 6 (#561, #868)', () => {
    // #561: Zeinab e Hoda entram em [6] e [7]; os 6 primeiros seguem idênticos (.slice(0, 6)).
    expect(cairo.npcs.map(n => n.id).slice(0, 6)).toEqual(['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek'])
    expect(cairo.npcs.slice(0, 6).map(n => [n.id, n.at, n.node, n.done, n.modelo])).toEqual([
      ['hasan', { x: 2, z: 13 }, 'hasan_minen', 'hasan:minen', 'fig_estudante'],
      ['sayyid', { x: -3.4, z: 7.4 }, 'sayyid_ahwa', 'sayyid:ahwa', 'fig_trabalhador'],
      ['salma', { x: -3.2, z: -7.5 }, 'salma_shanta', 'salma:shanta', 'base_young'],
      ['nadia', { x: 3.2, z: -21 }, 'nadia_souk', 'nadia:souk', 'player_f'],
      ['karim', { x: -3.2, z: -35 }, 'karim_raqam', 'karim:raqam', 'player_m'],
      ['tarek', { x: 3.2, z: -32 }, 'tarek_saydaliyya', 'tarek:saydaliyya', 'base_old'],
    ])
    const m = medir(cairoMapa, cairo, Object.keys(F).length)
    expect(m.conversa).toBeGreaterThanOrEqual(6)
    expect(m.npcs).toBeGreaterThanOrEqual(6)
  })
})

describe('#552 eixo 2 · árabe egípcio e romanização da cena do Dr. Tarek', () => {
  const a1 = (d = SAYDALIYYA.A1) => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => [c, ...(c.reply ?? [])])])
  it('defeito: الصيدلية com assimilação do artigo (iṣ-ṣaydaliyya), como is-siʿr e id-dawa no resto do Cairo', () => {
    const l = a1().find(x => x.de.startsWith('الصيدلية دي بتاعتي'))!
    expect(l.pt).toContain('«Iṣ-ṣaydaliyya di bitāʿti.')
    for (const x of a1()) expect(x.pt, x.de).not.toMatch(/\bIl-ṣ|\bil-ṣ|\bil-d|\bIl-d/)
  })
  it('defeito: indicativo egípcio com b- (الناس كلها بتعرفني), nunca o subjuntivo/fuṣḥā تعرفني', () => {
    const b1 = Object.values(SAYDALIYYA.B1).flatMap(n => n.lines).map(l => l.de).join(' ')
    expect(b1).toContain('الناس كلها بتعرفني')
    expect(b1).not.toMatch(/(^|\s)تعرفني/)
  })
  it('defeito: خده se lê xudu no Cairo (o h do sufixo não soa)', () => {
    const l = a1().find(x => x.de.startsWith('ده دوا للبرد'))!
    expect(l.pt).toContain('Xudu maʿa mayya')
  })
  it('conferência: sem fuṣḥā típico (ماذا، لماذا، هذا، هذه، أريد، ليس، الآن، جدا) em nenhum nível; ج = g e ق = ʾ no A1', () => {
    for (const n of LEVELS) for (const l of a1(SAYDALIYYA[n])) expect(l.de, `${n}: ${l.de}`).not.toMatch(/ماذا|لماذا|(^|\s)هذا|(^|\s)هذه|أريد|(^|\s)ليس(\s|$)|الآن|جدا/)
    for (const l of a1()) {
      if (/ج/u.test(l.de)) expect(l.pt).not.toMatch(/«[^»]*j/i)
      if (/ق/u.test(l.de)) expect(l.pt).not.toMatch(/«[^»]*q/i)
    }
  })
  it('conferência: a reação if: hasan:minen só usa o que o Ḥasan garante (o herói disse que é do Brasil)', () => {
    for (const n of LEVELS) {
      const l = SAYDALIYYA[n].tarek_saydaliyya.lines.find(x => x.if === 'hasan:minen')!
      expect(l.de).toMatch(/حسن قال إنك برازيلي/)
      const fecha = cairo.dialog[n].hasan_minen_abuya.choices.find(c => c.set?.includes('hasan:minen'))
      expect(fecha, n).toBeDefined()
    }
  })
  it('defeito: nota do جامع do Ḥasan não chama o sabil-kuttab de Katkhuda de mesquita', () => {
    const j = F.hasan.objetos.find(o => o.orig === 'جامع')!
    expect(j.nota).not.toMatch(/Katkhuda são mesquitas/)
    expect(j.nota).toMatch(/fonte e escola/)
  })
})

/** Abre o diálogo do Dr. Tarek no nó pedido (o segundo pela certa do primeiro). */
function noNo(n: Level, no: string): Game {
  const g = newGame(cairo, cairoMapa, n, {}, rpg)
  g.state.player = { x: 3.2, z: -32 }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  if (g.state.node !== no) sayFree(g, 'فيه صيدلية هنا')
  expect(g.state.node).toBe(no)
  return g
}

describe('#552 eixo 3 · sayFree, caminhada e corpo do Dr. Tarek', () => {
  const tipo = (n: Level, no: string, texto: string) => {
    const g = noNo(n, no)
    const c = sayFree(g, texto)
    return { t: !c ? 'erro' : !c.ok ? 'errada' : c.info ? 'info' : 'certa', erros: g.state.nodeMistakes }
  }
  it('defeito: "فيه موز هنا؟" (fruta na farmácia) cai na errada; "فيه بنك هنا؟" cai no البنك (antes os dois davam a certa)', () => {
    for (const n of LEVELS) {
      for (const v of ['فيه موز هنا؟', 'في موز هنا', 'فى موز هنا لو سمحت', 'يا دكتور، فيه موز هنا؟']) expect(tipo(n, 'tarek_saydaliyya', v).t, `${n} ${v}`).toBe('errada')
      for (const v of ['فيه بنك هنا؟', 'في بنك هنا', 'البنك فين؟', 'فين البنك']) expect(tipo(n, 'tarek_saydaliyya', v).t, `${n} ${v}`).toBe('info')
      for (const v of ['عايز كيلو موز', 'عايز موز']) expect(tipo(n, 'tarek_saydaliyya', v).t, `${n} ${v}`).not.toBe('certa')
    }
  })
  it('certas com harakat, sem hamza, ة→ه, ي→ى, يا + nome, لو سمحت antes/depois e pontuação avançam com 0 erros', () => {
    const certas: Record<string, string[]> = {
      tarek_saydaliyya: ['فيه صيدلية هنا؟', 'فيه دوا هنا؟'],
      tarek_saydaliyya_shughl: ['بتشتغل إيه؟', 'إنت بتشتغل إيه؟', 'شغلك إيه؟'],
    }
    const vs = [(t: string) => t, harakat, semHamza, taH, (t: string) => t.replace(/ي(\s|$|؟)/gu, 'ى$1'), (t: string) => `يا دكتور طارق، ${t}`,
      (t: string) => `لو سمحت ${t}`, (t: string) => `${t.replace(/؟$/, '')} لو سمحت`, (t: string) => `  ${t.replace(/ /g, '   ')} !!`]
    for (const n of LEVELS) for (const [no, xs] of Object.entries(certas)) for (const x of xs) for (const f of vs) {
      const r = tipo(n, no, f(x))
      expect(r, `${n} ${no} "${f(x)}"`).toEqual({ t: 'certa', erros: 0 })
    }
  })
  it('erradas plausíveis do 2º nó (a origem no lugar da profissão) seguem no erro', () => {
    for (const n of LEVELS) for (const v of ['أنا من البرازيل', 'انا من البرازيل.', 'أنا برازيلي من البرازيل']) expect(tipo(n, 'tarek_saydaliyya_shughl', v).t, `${n} ${v}`).toBe('errada')
  })
  it('caminhada real da estação até o Dr. Tarek e dele até o Karim; corpo base_old distinto, fora da multidão', () => {
    const tarek = cairo.npcs.find(n => n.id === 'tarek')!
    const perto = (r: { x: number; z: number }[], a: { x: number; z: number }) => Math.hypot(r[r.length - 1].x - a.x, r[r.length - 1].z - a.z)
    expect(perto(walkingRoute(cairoMapa, cairoMapa.anchors.start, tarek.at), tarek.at)).toBeLessThan(0.25)
    const karim = cairo.npcs.find(n => n.id === 'karim')!.at
    expect(perto(walkingRoute(cairoMapa, tarek.at, karim), karim)).toBeLessThan(0.25)
    expect(elenco.tarek.modelo).toBe('base_old')
    const outros = cairo.npcs.filter(n => n.id !== 'tarek').map(n => n.modelo)
    expect(outros).not.toContain('base_old')
    expect(readFileSync(new URL('../../content/multidao-cairo.ts', import.meta.url), 'utf8')).not.toMatch(/base_old/)
  })
})

describe('#552 eixo 4 · currículo arz: evidência sem falso positivo e percurso', () => {
  it('defeito: "game" (palavra que o brasileiro usa) não é جامع; game3 saiu da romanização', () => {
    for (const t of ['eu gosto de game', 'esse game é bom', 'game', 'game3', 'o game novo']) expect(achar(t), t).not.toContain('arz.lex.جامع')
    expect(ITENS.find(i => i.id === 'arz.lex.جامع')!.romanizacao).not.toContain('game3')
    for (const t of ['el gami3 fein', 'gami', 'gamee3']) expect(achar(t), t).toContain('arz.lex.جامع')
  })
  it('defeito: forma árabe curta não casa dentro de outra palavra (الجامعة, أهمية, كمية, الدوام, جامعة)', () => {
    const casos: [string, string][] = [['أنا طالب في الجامعة', 'جامع'], ['في جامعة القاهرة', 'جامع'],
      ['أهمية الشغل', 'مية'], ['كمية كبيرة', 'مية'], ['أنا في الدوام', 'دوا'], ['الشوارعي', 'شارع']]
    for (const [t, lex] of casos) expect(achar(t), t).not.toContain(`arz.lex.${lex}`)
  })
  it('cada arz.lex novo casa em árabe com artigo, preposição, sufixo, harakat, sem hamza e ة→ه, e em latim realista', () => {
    const ar: Record<string, string[]> = {
      'محطة': ['المحطة فين؟', 'بالمحطة', 'محطتك', 'مَحَطَّة', 'المحطه'],
      'شارع': ['الشارع ده', 'في شارع المعز', 'شارعنا'],
      'كورة': ['بتحب الكورة؟', 'الكوره', 'كورتي'],
      'جامع': ['الجامع فين؟', 'جامعك', 'جَامِع', 'والجامع'],
      'صيدلية': ['فيه صيدلية هنا؟', 'الصيدليه', 'صيدليتك', 'صَيْدَلِيَّة'],
      'دوا': ['الدوا ده إيه؟', 'بالدوا', 'دوايا', 'دَوَا', 'عايز دوا'],
      'روشتة': ['الروشتة معايا', 'روشتتي', 'الروشته'],
      'مية': ['عايز مية', 'المية فين', 'بالمية', 'الميه'],
    }
    const lat: Record<string, string[]> = {
      'محطة': ['el mahatta fein', 'mahatta'], 'شارع': ['shari3 el muizz', 'el shari'], 'كورة': ['el kora', 'koora'], 'جامع': ['el gami3', 'gami'],
      'صيدلية': ['saydaliyya', 'fi saidalia hena', 'saydaleya'], 'دوا': ['el dawa da eh', 'dawa'], 'روشتة': ['roshetta', 'rosheta', 'roshitta'], 'مية': ['mayya', 'maiya'],
    }
    for (const [lex, xs] of Object.entries(ar)) for (const x of xs) expect(achar(x), x).toContain(`arz.lex.${lex}`)
    for (const [lex, xs] of Object.entries(lat)) for (const x of xs) expect(achar(x), x).toContain(`arz.lex.${lex}`)
  })
  it('todos os alvos de arz-a1-08..11 em frase inteira árabe (harakat, sem hamza, ة→ه) e em latim que um brasileiro digita', () => {
    const frases: Record<string, { ar: string[]; lat: string[] }> = {
      'arz.can.perguntar-onde-fica': { ar: ['المحطة فين؟'], lat: ['el mahatta fein?', 'el shari feen'] },
      'arz.can.perguntar-caminho': { ar: ['أروح الجامع إزاي؟', 'امشي على طول'], lat: ['ala tool', 'ala tul w yemin', 'shemal'] },
      'arz.can.perguntar-por-servicos': { ar: ['فيه صيدلية هنا؟', 'البنك فين؟'], lat: ['fi saydaliyya hina', 'fi saidalia hena?', 'el bank fein'] },
      'arz.can.falar-do-trabalho': { ar: ['إنت بتشتغل إيه؟', 'أنا دكتور'], lat: ['bitishtaghal eh?', 'betshtaghal eh', 'ana daktor'] },
    }
    for (const [id, { ar, lat }] of Object.entries(frases)) {
      for (const x of ar) for (const f of [(t: string) => t, harakat, semHamza, taH]) expect(achar(f(x)), f(x)).toContain(id)
      for (const x of lat) expect(achar(x), x).toContain(id)
    }
    for (const u of UNIDADES_ARZ.slice(7)) for (const a of u.alvos) expect(ITENS.some(i => i.id === a), a).toBe(true)
  })
  it('zero falso positivo em português (lex e can novos), inclusive com as palavras dos objetos', () => {
    const pt = ['Eu gosto de game e de futebol', 'onde fica a estação de trem?', 'tem uma farmácia aqui perto?', 'qual remédio eu tomo?',
      'a receita está comigo', 'quero água por favor', 'eu trabalho no banco', 'a rua é bonita', 'vamos para a mesquita', 'a bola é minha',
      'fica à direita ou à esquerda?', 'sigo em frente?', 'eu sou doutor', 'meu trabalho é legal', 'o mapa da cidade', 'uma dama no shopping',
      'saída da estação', 'amanhã eu volto', 'a Maya é minha amiga', 'o show de rock', 'tem fila no banco']
    for (const t of pt) expect(achar(t).filter(x => NOVOS_LEX.includes(x) || NOVOS_CAN.includes(x)), t).toEqual([])
  })
  it('unidadeAtual de arz-a1-01 até null, só com evidência em latim realista das unidades novas', () => {
    const reg = registroVazio()
    const fala = (texto: string) => {
      for (const item of acharItens('arz', ITENS, texto)) reg.evidencias.push({ item, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: 'conversa:x', npc: 'x', modo: 'autonoma', trecho: texto, conversa: '' })
    }
    const vistos: string[] = []
    for (let i = 0; i < 12; i++) {
      const u = unidadeAtual(PERCURSO_ARZ, reg, 'A1')
      if (!u) break
      vistos.push(u.id)
      for (const a of u.alvos) {
        const it = ITENS.find(x => x.id === a)!
        fala(u.ordem >= 8 ? (it.romanizacao ?? []).find(r => /^[a-z ]+$/.test(r) && r.length >= 4) ?? it.formas![0] : it.formas![0])
      }
    }
    expect(vistos).toEqual(UNIDADES_ARZ.map(u => u.id))
    expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')).toBeNull()
  })
  it('matriz do árabe egípcio na versão do currículo', () => {
    const v = curriculoDe('arz')!.versao
    expect(v).toBe('arz-2026.12.5')
    // Zonas (07/12/2026): a versão mora só em matriz-arz.md; o README deixou de repetir a versão de cada idioma.
    expect(readFileSync(new URL('../../../docs/curriculo/matriz-arz.md', import.meta.url), 'utf8')).toContain(`versão ${v}`)
  })
})

describe('#552 eixo 5 · modo local, prompt, gatilho, memória e boatos', () => {
  it('helper ehFormaAr: clíticos sim, outra palavra não; artigo + posse não existe', () => {
    const e = (w: string, g: string) => palavrasAr(w).some(p => ehFormaAr(p, g))
    for (const [w, g] of [['الشنطة', 'شنطه'], ['شنطتي', 'شنطه'], ['بالكيلو', 'كيلو'], ['والدوا', 'دوا'], ['دوايا', 'دوا'], ['تليفونات', 'تليفون'], ['جامعه', 'جامع']]) expect(e(w, g), w).toBe(true)
    for (const [w, g] of [['الجامعة', 'جامع'], ['جامعة', 'جامع'], ['الجامعه', 'جامع'], ['أهمية', 'ميه'], ['كمية', 'ميه'], ['الدوام', 'دوا']]) expect(e(w, g), w).toBe(false)
  })
  it('defeito: no modo local, palavra que só contém o objeto não vira pergunta de objeto', () => {
    for (const [npc, t] of [['hasan', 'أنا طالب في الجامعة'], ['hasan', 'جامعة القاهرة كبيرة'], ['tarek', 'كمية كبيرة'], ['tarek', 'أهمية الدوا مش كبيرة'], ['tarek', 'أنا في الدوام']] as const) {
      const r = local(npc, t)
      if (t.includes('الدوا ')) expect(r.sentido, t).toBe('perguntou sobre remédio')
      else expect(r.sentido, t).not.toMatch(/^perguntou/)
    }
  })
  it('defeito: objeto citado em português sem acento (farmacia, remedio, estacao, agua) ensina o objeto certo', () => {
    for (const [npc, t, o] of [['tarek', 'farmacia?', 'دي صيدلية.'], ['tarek', 'o que é remedio?', 'ده دوا.'], ['tarek', 'agua', 'دي مية.'], ['hasan', 'estacao?', 'دي محطة.']] as const) {
      expect(local(npc, t).fala[0].orig, `${npc}: ${t}`).toBe(o)
    }
  })
  it('cada objeto novo nos turnos 0..3, em árabe (com ال e sufixo), latim e português, com ده/دي do gênero', () => {
    const latim: Record<string, string> = { 'محطة': 'mahatta', 'شارع': 'shari3', 'كورة': 'kora', 'جامع': 'gami3', 'صيدلية': 'saydaliyya', 'دوا': 'dawa', 'روشتة': 'roshetta', 'مية': 'mayya' }
    for (const npc of ['hasan', 'tarek']) for (const o of F[npc].objetos) for (let turno = 0; turno <= 3; turno++) {
      const d = o.orig.endsWith('ة') ? 'دي' : 'ده'
      const suf = o.orig.endsWith('ة') ? `${o.orig.slice(0, -1)}تك` : `${o.orig}ك`
      for (const e of [`ال${o.orig}؟`, suf, latim[o.orig], `o que é ${o.pt}?`]) {
        const r = local(npc, e, turno)
        expect(r.sentido, `${npc} t${turno}: ${e}`).toBe(`perguntou sobre ${o.pt}`)
        expect(r.fala[0].orig, `${npc} t${turno}: ${e}`).toBe(`${d} ${o.orig}.`)
      }
    }
  })
  it('nenhum lex novo sequestra pergunta de objeto dos 4 anteriores; e os 4 não ensinam objeto do Ḥasan/Tarek', () => {
    for (const npc of ['sayyid', 'salma', 'nadia', 'karim']) {
      for (const o of F[npc].objetos) {
        for (const e of [`ال${o.orig}؟`, `o que é ${o.pt}?`]) expect(local(npc, e).sentido, `${npc}: ${e}`).toBe(`perguntou sobre ${o.pt}`)
      }
      for (const e of ['المحطة؟', 'الصيدلية؟', 'دوا؟', 'الروشتة؟', 'mayya', 'kora', 'estação', 'farmácia']) {
        const r = local(npc, e)
        expect(r.sentido, `${npc}: ${e}`).not.toMatch(/estação|rua|bola|mesquita|farmácia|remédio|receita|água/)
      }
    }
  })
  it('sistemaEstavel dos 2 novos: ≥ 2500 chars, determinístico, sem escrita/idioma/moeda alheia, sem Vende:', () => {
    for (const id of ['hasan', 'tarek']) {
      const s = sistemaEstavel(F[id])
      expect(s.length).toBeGreaterThan(2500)
      expect(sistemaEstavel(F[id])).toBe(s)
      expect(s).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/u)
      expect(s).not.toMatch(/\b(?:ich|und|bitte|danke)\b|€|\byen\b|\byuan\b|元|円/i)
      expect(s).not.toMatch(/Vende:/)
      expect(s).not.toMatch(/20\d\d-\d\d-\d\d|\d\d:\d\d/)
    }
  })
  const resp = (lembrar: RespostaNpc['lembrar']): RespostaNpc => ({ fala: [{ orig: 'تمام!', rom: 'Tamām!', pt: 'Combinado!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar, mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '' })
  const ped = (npc: string, hora: number, tJogo: number): PedidoTurno => ({ turno: `t-${npc}-${hora}`, cidade: 'cairo', npc, entrada: 'أهلا', nivel: 'A1', hora, tJogo, dinheiro: 0, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [] })
  const deps = { fichas: F, percurso: PERCURSO_ARZ, itens: ITENS }
  it('boatos hasan ↔ tarek nos dois sentidos só depois das 10h; privado e importância 1 nunca; os outros 4 nada', () => {
    for (const [de, para] of [['hasan', 'tarek'], ['tarek', 'hasan']]) {
      const p = partidaVazia()
      const seis = Date.UTC(2026, 11, 7, 6)
      aplicarMemoria(relacao(p, 'cairo', de), resp([
        { tipo: 'contou', texto: 'o jogador é engenheiro', importancia: 3, privada: false, quem: '', corrige: '' },
        { tipo: 'contou', texto: 'o jogador tem medo de agulha', importancia: 3, privada: true, quem: '', corrige: '' },
        { tipo: 'contou', texto: 'o jogador gosta de manga', importancia: 1, privada: false, quem: '', corrige: '' },
      ]), { t: 1, tJogo: seis })
      const ouviu = (npc: string, hora: number) => montarContexto(p, F[npc], ped(npc, hora, seis + (hora - 6) * 3_600_000), deps).lembrancas.filter(l => l.tipo === 'ouviu').map(l => l.texto)
      expect(ouviu(para, 9), `${de}→${para} 9h`).toEqual([])
      expect(ouviu(para, 11), `${de}→${para} 11h`).toEqual(['o jogador é engenheiro'])
      for (const outro of ['sayyid', 'salma', 'nadia', 'karim']) expect(ouviu(outro, 23), `${de}→${outro}`).toEqual([])
    }
  })
  it('lembrancasPertinentes puxa a lembrança certa por termo árabe das 2 fichas; substituiCena nos 6', () => {
    const L = (id: string, texto: string): Lembranca => ({ id, tipo: 'contou', texto, importancia: 2, privada: false, quem: '', corrige: '', t: 0, tJogo: 0, mencionadaEm: -99 } as unknown as Lembranca)
    const ls = [L('a', 'o jogador precisa de دوا para gripe'), L('b', 'o jogador torce pelo Al Ahly e ama كورة'), L('c', 'o jogador chegou pela محطة'), L('d', 'o jogador perdeu a روشتة')]
    for (const [e, id] of [['عايز دوا', 'a'], ['بتحب الكورة؟', 'b'], ['المحطة فين', 'c'], ['الروشتة فين', 'd']]) {
      expect(lembrancasPertinentes(ls, e, '', 10, 1, 'arz')[0].id, e).toBe(id)
    }
    const g = newGame(cairo, cairoMapa, 'A1', {}, rpg)
    for (const id of ['sayyid', 'salma', 'nadia', 'karim', 'hasan', 'tarek']) expect(substituiCena(g, id), id).toBe(true)
  })
})

// sha256 de [AM_SAYYID, SALMA, NADIA, KARIM, UNIDADES_ARZ[0..6]] em 3dfd70ac (antes da #544).
const HASH_ANTIGOS = '54d79ef7790cddca6241308c580e3e226e4ce6609c84a890b16860559b8f121a'
