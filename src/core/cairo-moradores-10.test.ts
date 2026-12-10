// Issue #628 (parte t1 da #627): Cairo · Shari' al-Muizz de 8 para 10 moradores com corpo do elenco (meta final 10/10) —
// o Omar (عمر, base_m, motorista de táxi e passagens na entrada sul do Suq al-Sagha) e a Amira (أميرة, fig_turista,
// artesã de lanternas na calçada norte do Largo do Khan). Aceites: meta npcs = 10 e faltas('cairo', ...) sem lote
// npcs, demais eixos intactos (conversa 6, missões 0); os 8 anteriores inalterados (SHA-256); 10 corpos distintos no
// elenco (5 homens e 5 mulheres), adultos e com .glb; posições caminháveis com folga 0,8 m, alcançáveis por
// walkingRoute (do start e entre vizinhos), fora da reta do robô, longe de bancos/árvores/portal/multidão e > 7 m do
// Dr. Tarek; norte do currículo (#335, união exata, formas na cena) com 0 itens `falta` em kallimni-bishweesh e
// pedir-servico, futuro-ha, falar-de-habitos, bi-presente, localizar-na-casa, visitar-e-convidar e oferecer-e-aceitar
// todos em `ouve e diz`; errada plausível no índice 0 que reformula; curiosidade (info); saída `fechar` (nunca `fim`)
// com xp + amigo/a + cultura e sem item; produção própria real (sayFree) nos 4 nós × 3 níveis; sonda sayFree com as 9
// variações naturais + casos adversariais; romanização cairotina exata no A1 e ausência no A2/B1; zero fuṣḥā; gênero
// feminino da Amira; progressão A1→A2→B1; consequências (ciclo mútuo omar↔amira + hoda:kushari + zeinab:sabil); runBot
// inalterado. Sem navegador, sem API paga.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { AHWA } from '../content/cairo-ahwa.ts'
import { MINEN } from '../content/cairo-minen.ts'
import { SHANTA } from '../content/cairo-shanta.ts'
import { SOUK } from '../content/cairo-souk.ts'
import { RAQAM } from '../content/cairo-raqam.ts'
import { SAYDALIYYA } from '../content/cairo-saydaliyya.ts'
import { SABIL } from '../content/cairo-sabil.ts'
import { KUSHARI } from '../content/cairo-kushari.ts'
import { TAKSI } from '../content/cairo-taksi.ts'
import { ODA } from '../content/cairo-oda.ts'
import { elenco } from '../content/elenco.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { cobertura, conferirNorte, fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import { newGame, sayFree, step, type Game } from './game.ts'
import { runBot } from './bot.ts'
import { newHero } from './rpg.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { buildingSolids } from './entrada.ts'
import { furnishings } from './ambiente.ts'
import { escala } from './escala.ts'
import { faltas, medir } from './metas.ts'
import { LEVELS, type Choice, type CityContent, type Dialog, type Level, type Line, type Vec } from './types.ts'

const ANTIGOS = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda']
const NOVOS = [
  { id: 'omar', nome: 'عمر', node: 'omar_taksi', node2: 'omar_taksi_yom', done: 'omar:taksi', arquivo: 'cairo-taksi.ts', cenas: TAKSI, modelo: 'base_m', at: { x: 20.3, z: 21 } as Vec, lembra: ['hoda:kushari', 'amira:oda'] },
  { id: 'amira', nome: 'أميرة', node: 'amira_oda', node2: 'amira_oda_diyafa', done: 'amira:oda', arquivo: 'cairo-oda.ts', cenas: ODA, modelo: 'fig_turista', at: { x: 34, z: -49.5 } as Vec, lembra: ['zeinab:sabil', 'omar:taksi'] },
] as const

/** Itens do arz que estavam em `falta` antes desta issue e agora são ditos pelo jogador (`ouve e diz`). */
const LACUNAS = ['arz.can.pedir-servico', 'arz.can.localizar-na-casa']
/** Demais itens trabalhados pelos 2 novos moradores, todos levando para `ouve e diz`. */
const COBERTOS_NOVOS = [
  'arz.can.pedir-servico',
  'arz.gram.futuro-ha',
  'arz.can.falar-de-habitos',
  'arz.gram.bi-presente',
  'arz.can.localizar-na-casa',
  'arz.can.visitar-e-convidar',
  'arz.can.oferecer-e-aceitar',
]
/** Hash dos 8 moradores anteriores após a correção autorizada da cena da Hoda (#645/#788). */
const HASH_ANTIGOS_8 = '7cd402e78bdc0d2dea9d7bf23fbf95b07b911239073c6874c6a5619e1413cd80'

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level) => Object.entries(cairo.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

/** Abre o diálogo do morador e, se o nó pedido é o segundo, chega lá pela escolha certa do primeiro. */
function noNo(n: Level, npcId: string, nodeId: string): Game {
  const g = newGame(cairo, cairoMapa, n, {}, rpg)
  const npc = cairo.npcs.find(x => x.id === npcId)!
  g.state.player = { ...npc.at }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  if (g.state.node !== nodeId) {
    const certa = cairo.dialog[n][g.state.node!].choices.find(c => c.ok && !c.info && c.next === nodeId)!
    sayFree(g, certa.producoes![0])
  }
  expect(g.state.node, `${n} ${npcId} → ${nodeId}`).toBe(nodeId)
  return g
}

describe('Cairo: de 8 para 10 moradores com corpo do elenco (#628)', () => {
  it('meta npcs = 10 (meta final batida, sem lote npcs na fila), conversa ≥ 6 e missões = 0; novos em [8] e [9]', () => {
    const r = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(r.npcs).toBe(10)
    expect(r.conversa).toBeGreaterThanOrEqual(6)
    expect(r.missoes).toBeGreaterThanOrEqual(2)
    expect(r.nomes.npcs).toEqual([...ANTIGOS, 'omar', 'amira'])
    expect(cairo.npcs.map(n => n.id)).toEqual([...ANTIGOS, 'omar', 'amira'])
    const fila = faltas('cairo', cairo.name, r)
    expect(fila.some(f => f.eixo === 'npcs'), 'eixo npcs não deve mais aparecer em faltas()').toBe(false)
    for (const m of NOVOS) {
      const n = cairo.npcs.find(x => x.id === m.id)!
      expect(n.node, m.id).toBe(m.node)
      expect(n.done, m.id).toBe(m.done)
      expect(n.at, m.id).toEqual(m.at)
      expect(n.modelo, m.id).toBe(m.modelo)
      expect(n.curriculo?.length, m.id).toBeGreaterThan(0)
      expect(n.role, m.id).toBeTruthy()
      expect(n.summary?.length, m.id).toBeGreaterThan(40)
      expect(cairo.speakers[m.id], m.id).toBeTruthy()
      expect(cairo.memoria, m.id).toContain(`${m.id}:`)
    }
  })

  it('os 8 moradores anteriores preservam o cânone após #788 (hash SHA-256 de npcs, speakers, elenco e das 8 cenas)', () => {
    const e = elenco as Record<string, unknown>
    const obj = {
      // #715 (main) acrescenta metadados de ficha a Zeinab e Hoda; #934 acrescenta capitulos dos fios.
      // O hash de identidade/cena inclui a correção da Hoda (#788); os metadados
      // de #715 são conferidos separadamente na prova de compatibilidade.
      npcs: cairo.npcs.slice(0, 8).map(n => {
        if (n.id !== 'zeinab' && n.id !== 'hoda') return n
        const { role: _role, summary: _summary, capitulos: _capitulos, ...original } = n
        return original
      }),
      speakers: ANTIGOS.map(i => cairo.speakers[i]),
      elenco: ANTIGOS.map(i => e[i]),
      cenas: [AHWA, MINEN, SHANTA, SOUK, RAQAM, SAYDALIYYA, SABIL, KUSHARI],
    }
    expect(createHash('sha256').update(JSON.stringify(obj)).digest('hex')).toBe(HASH_ANTIGOS_8)
    for (const arq of ['cairo-ahwa.ts', 'cairo-minen.ts', 'cairo-shanta.ts', 'cairo-souk.ts', 'cairo-raqam.ts', 'cairo-saydaliyya.ts', 'cairo-sabil.ts', 'cairo-kushari.ts'])
      expect(readFileSync(new URL(`../content/${arq}`, import.meta.url), 'utf8'), arq).not.toMatch(/(?<![a-z])(omar|amira)(?![a-z])|عمر|أميرة/i)
  })

  // A base de integração da #627 antecede #620/#715. A mesma suíte
  // executa este contrato quando os módulos chegam com a main, sem stub.
  it.skipIf(!existsSync(new URL('./pacote-cidade.ts', import.meta.url)) ||
    !existsSync(new URL('./conversa/ficha-derivada.ts', import.meta.url)))(
    'pacote portável preserva os dez moradores e produz fichas próprias (#620/#715)', async () => {
      const pacotePath = './pacote-cidade.ts'
      const fichaPath = './conversa/ficha-derivada.ts'
      const { pacoteDe, validarPacoteCidade, preservarEmNovaVisita } = await import(/* @vite-ignore */ pacotePath)
      const { fichaDerivada } = await import(/* @vite-ignore */ fichaPath)
      const pacote = pacoteDe(cairo, cairoMapa)
      expect(pacote.id).toBe('cairo')
      expect(pacote.idioma).toMatchObject({ lang: 'arz', escrita: 'arabe', direcao: 'rtl' })
      expect(pacote.elenco.npcs).toEqual(cairo.npcs)
      expect(pacote.elenco.rotinas).toHaveLength(10)
      expect(validarPacoteCidade('cairo', world.cities.cairo, world, rpg)).toEqual([])
      const prefixos = [...ANTIGOS, ...NOVOS.map(m => m.id)].map(id => id + ':')
      expect(preservarEmNovaVisita(cairo).flags).toEqual(expect.arrayContaining(prefixos))
      expect(pacote.cultura.preservarEmNovaVisita.flags).toEqual(expect.arrayContaining(prefixos))
      for (const m of NOVOS) {
        const npc = cairo.npcs.find(n => n.id === m.id)!
        const f = fichaDerivada(cairo, npc)
        expect(f).toMatchObject({ id: m.id, nome: cairo.speakers[m.id], cidade: 'cairo', lang: 'arz', derivada: true })
        expect(f.quem).toContain(npc.role)
        expect(f.quem).toContain(npc.summary?.replace(/\.$/, ''))
        expect(f.quem).not.toContain('Mora em Cairo')
        expect(f.fatos.length).toBeGreaterThan(1)
        expect(f.local.saudacao[0].rom).toBeTruthy()
        expect(f.local.saudacao[0].pt).not.toContain('«')
      }
    })

  it('só os eixos npcs e guia mudam: tirar os 2 novos devolve npcs = 8 e guia = 8 e os demais eixos idênticos', () => {
    const novos = new Set<string>(NOVOS.map(m => m.id))
    const semNovos: CityContent = { ...cairo, npcs: cairo.npcs.filter(x => !novos.has(x.id)) }
    const { nomes: n1, ...antes } = medir(cairoMapa, semNovos, Object.keys(FICHAS.cairo).length)
    const { nomes: n2, ...depois } = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(antes.npcs).toBe(8)
    // #865: o Omar entrou no Guia (a Amira fica para o lote cairo-guia-10) — o eixo guia acompanha npcs.
    expect({ ...depois, npcs: depois.npcs - 2, guia: antes.guia }).toEqual(antes)
    expect((n2.npcs ?? []).slice(0, 8)).toEqual(ANTIGOS)
    expect(n1.npcs ?? []).toEqual(ANTIGOS)
  })

  it('sem PREENCHER; mesmos nós em A1/A2/B1, registrados na cidade; cada cena com saída certa', () => {
    for (const m of NOVOS) {
      expect(readFileSync(new URL(`../content/${m.arquivo}`, import.meta.url), 'utf8')).not.toContain('PREENCHER')
      const ids = Object.keys(m.cenas.A1).sort()
      expect(ids).toEqual([m.node, m.node2].sort())
      for (const n of LEVELS) {
        expect(Object.keys(m.cenas[n]).sort()).toEqual(ids)
        for (const id of ids) {
          expect(cairo.dialog[n][id], `${n} ${id}`).toBe(m.cenas[n][id])
          expect(m.cenas[n][id].choices.some(c => c.ok && !c.info), `${n} ${id}`).toBe(true)
        }
      }
    }
  })

  it('10 corpos distintos no elenco (5 homens e 5 mulheres), adultos (1,55–1,85 m), com .glb no acervo e ≥ 3 gestos em pé', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number; perfil: { ocioso: { gesto: string; dur: [number, number]; lugar?: string }[] } }>
    const modelos = cairo.npcs.map(n => n.modelo!)
    expect(new Set(modelos).size).toBe(10)
    expect(modelos.filter(m => m === 'base_m').length).toBe(1)
    expect(modelos.filter(m => m === 'fig_turista').length).toBe(1)
    for (const n of cairo.npcs) {
      expect(papeis[n.id], n.id).toBeDefined()
      expect(papeis[n.id].modelo, n.id).toBe(n.modelo)
      expect(papeis[n.id].altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(papeis[n.id].altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
    for (const m of NOVOS) {
      const oc = papeis[m.id].perfil.ocioso.filter(a => !a.lugar)
      expect(oc.length, m.id).toBeGreaterThanOrEqual(3)
      for (const a of oc) expect(a.dur[1], `${m.id} ${a.gesto}`).toBeLessThanOrEqual(10)
    }
  })

  it('posições caminháveis (folga 0,8 m), alcançáveis por walkingRoute, fora da reta do robô, longe de bancos/árvores/portal/multidão e > 7 m do Dr. Tarek', () => {
    const start = cairoMapa.anchors.start
    const [hasan, sayyid] = cairo.npcs
    const tarek = cairo.npcs.find(n => n.id === 'tarek')!.at
    const returnAt = ahwaSayyidInterior.portal.returnAt
    const r = escala.adulto.raioColisao
    const solidos = [...cairoMapa.boxes.flatMap(buildingSolids), ...furnishings(cairoMapa), ...(cairoMapa.extraSolids ?? [])]
      .filter(s => s.bottom < escala.adulto.altura && s.top > 0)
    for (const m of NOVOS) {
      const p = m.at
      expect(isBlocked(cairoMapa, p), m.id).toBe(false)
      // Distância euclidiana exata aos retângulos de colisão já dilatados pelo raio do herói.
      const folga = Math.min(...solidos.map(s => Math.hypot(
        Math.max(0, Math.abs(p.x - s.x) - s.w / 2 - r),
        Math.max(0, Math.abs(p.z - s.z) - s.d / 2 - r),
      )))
      expect(folga, m.id).toBeGreaterThanOrEqual(0.8)
      for (let i = 0; i < 32; i++) {
        const ang = i * 2 * Math.PI / 32
        const q = { x: p.x + 0.8 * Math.cos(ang), z: p.z + 0.8 * Math.sin(ang) }
        expect(isBlocked(cairoMapa, q), `${m.id} folga angular ${i}`).toBe(false)
      }
      const rota = walkingRoute(cairoMapa, start, p)
      expect(dist(rota[rota.length - 1], p), m.id).toBeLessThan(0.25)
      for (const q of rota) expect(isBlocked(cairoMapa, q), `${m.id} passa em ${q.x},${q.z}`).toBe(false)
      expect(distSegmento(p, start, hasan.at), `${m.id} start→hasan`).toBeGreaterThan(3.5)
      expect(distSegmento(p, hasan.at, sayyid.at), `${m.id} hasan→sayyid`).toBeGreaterThan(3.5)
      expect(dist(p, tarek), `${m.id} > 7 m do Dr. Tarek`).toBeGreaterThan(7)
      for (const pr of cairoMapa.props) expect(dist(p, pr), `${m.id} ${pr.kind}`).toBeGreaterThan(3)
      expect(dist(p, returnAt), `${m.id} portal`).toBeGreaterThan(2.6)
      for (const pt of multidaoCairo.pontos) expect(dist(p, pt.at), `${m.id} multidao ${pt.id}`).toBeGreaterThan(3)
      for (const o of cairo.npcs) if (o.id !== m.id) expect(dist(p, o.at), `${m.id}/${o.id}`).toBeGreaterThan(3)
    }
    expect(dist(NOVOS[0].at, NOVOS[1].at)).toBeGreaterThan(6)
    // ida e volta entre os 2 novos e vizinhos na al-Muizz sem atravessar parede
    const at = (id: string) => cairo.npcs.find(n => n.id === id)!.at
    for (const [a, b] of [['omar', 'amira'], ['omar', 'hasan'], ['omar', 'hoda'], ['amira', 'zeinab'], ['amira', 'tarek']] as const) {
      for (const [de, para] of [[a, b], [b, a]] as const) {
        const rota = walkingRoute(cairoMapa, at(de), at(para))
        expect(dist(rota[rota.length - 1], at(para)), `${de} → ${para}`).toBeLessThan(0.25)
        for (const q of rota) expect(isBlocked(cairoMapa, q), `${de} → ${para} passa em ${q.x},${q.z}`).toBe(false)
      }
    }
  })

  it('errada plausível no índice 0 que reformula com a forma certa, e curiosidade (info) em cada nó', () => {
    for (const m of NOVOS) for (const n of LEVELS) for (const id of Object.keys(m.cenas[n])) {
      const no = m.cenas[n][id]
      expect(no.choices[0].ok, `${n} ${id}: errada no índice 0`).toBe(false)
      const certa = no.choices.find(c => c.ok && !c.info)!
      expect(certa, `${n} ${id}`).toBeDefined()
      expect(no.choices.some(c => c.ok && c.info), `${n} ${id}: curiosidade`).toBe(true)
      const formas = [...(certa.producoes ?? []), certa.de]
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).filter(l => l.who === m.id).map(l => l.de).join(' ')
        expect(formas.some(f => boca.includes(f)), `${n} ${id} ${c.de} → ${boca}`).toBe(true)
      }
    }
  })

  it('saída certa: ≥ 2 producoes, grava o done, `fechar` (nunca `fim`), xp + amigo/a + cultura e sem item', () => {
    for (const m of NOVOS) for (const n of LEVELS) {
      const escolhas = Object.values(m.cenas[n]).flatMap(no => no.choices)
      const finais = escolhas.filter(c => c.ok && !c.info && !c.next)
      expect(finais.length, `${m.id} ${n}`).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.producoes?.length, `${m.id} ${n}`).toBeGreaterThanOrEqual(2)
        expect(c.effect, `${m.id} ${n}`).toBe('fechar')
        expect(c.set, `${m.id} ${n}`).toContain(m.done)
        expect(c.reward, `${m.id} ${n}`).toEqual({ xp: 10, friend: cairo.speakers[m.id], stat: { cultura: 1 } })
        expect(c.reward?.item, `${m.id} ${n}`).toBeUndefined()
      }
      expect(escolhas.some(c => c.effect === 'fim'), `${m.id} ${n}: ninguém fecha o dia`).toBe(false)
    }
  })

  it('produção própria real nos 4 nós × 3 níveis: variante não exibida em choice.de rende producaoPropria via sayFree', () => {
    for (const m of NOVOS) for (const id of [m.node, m.node2]) for (const n of LEVELS) {
      const certa = m.cenas[n][id].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = noNo(n, m.id, id)
        const escolha = sayFree(g, p)
        expect(escolha, `${m.id} ${n} ${id} "${p}"`).toBe(certa)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${m.id} ${n} ${id}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      expect(livres.some(p => !certa.de.includes(p.replace(/[،.!؟]$/u, ''))), `${m.id} ${n} ${id}: precisa de variante fora de choice.de`).toBe(true)
    }
  })

  it('#335: união exata do currículo dos nós com o morador, formas presentes e 0 itens `falta` em kallimni-bishweesh', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const porId = new Map(CURRICULOS.arz.itens.map(i => [i.id, i]))
    for (const m of NOVOS) {
      const npc = cairo.npcs.find(x => x.id === m.id)!
      const uniao = new Set<string>()
      for (const n of LEVELS) for (const id of Object.keys(m.cenas[n])) {
        const no = m.cenas[n][id]
        expect(no.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        for (const item of no.curriculo ?? []) {
          expect(npc.curriculo, `${m.id}: cena declara ${item} fora da lista`).toContain(item)
          uniao.add(item)
        }
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) expect(l.who, `${n} ${id}: só ${m.id} fala`).toBe(m.id)
      }
      expect([...uniao].sort(), `${m.id}: união exata`).toEqual([...(npc.curriculo ?? [])].sort())
      const so: CityContent = { ...cairo, lexicon: [], helpers: { repeat: '', slow: '' },
        dialog: Object.fromEntries(LEVELS.map(n => [n, m.cenas[n]])) as CityContent['dialog'] }
      const texto = textoComparavel(trechosDaCidade(so).map(t => t.texto).join('|'))
      for (const item of npc.curriculo ?? []) {
        const frags = fragmentosDoItem(porId.get(item)!)
        expect(frags.some(f => texto.compacto.includes(textoComparavel(f).compacto)), `${m.id}: ${item} sem forma nas cenas`).toBe(true)
      }
    }
    // 0 itens em estado `falta` em kallimni-bishweesh e todos os itens trabalhados pelos novos saem como `ouve e diz`
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    const faltandoBishweesh = CURRICULOS.arz.itens
      .filter(it => !it.obsoleto && it.fontes[0]?.fonte === 'kallimni-bishweesh')
      .filter(it => { const c = cob.get(it.id); return c && !c.semForma && c.onde.length === 0 })
    expect(faltandoBishweesh.map(i => i.id), 'nenhum item em falta em kallimni-bishweesh').toEqual([])
    const nosNovos = NOVOS.flatMap(m => [m.node, m.node2].map(id => `cairo/${id}`))
    for (const id of LACUNAS) {
      expect(cob.get(id)?.onde.some(o => nosNovos.includes(o)), id).toBe(true)
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
    }
    for (const id of COBERTOS_NOVOS) expect(cob.get(id)?.jogadorDiz, `${id} deve ser ouve e diz`).toBe(true)
  })

  it('consequências nos 3 níveis: ciclo mútuo omar↔amira, omar lembra hoda:kushari, amira lembra zeinab:sabil, e 5 antigas intactas', () => {
    for (const n of LEVELS) {
      expect(reagem('hoda:kushari', n)).toContain('omar_taksi')
      expect(reagem('amira:oda', n)).toContain('omar_taksi')
      expect(reagem('zeinab:sabil', n)).toContain('amira_oda')
      expect(reagem('omar:taksi', n)).toContain('amira_oda')
      // as 5 flags antigas protegidas por .toEqual seguem intocadas
      expect(reagem('nadia:souk', n)).toEqual(['salma_shanta'])
      expect(reagem('karim:raqam', n)).toEqual(['nadia_souk'])
      expect(reagem('salma:shanta', n)).toEqual(['karim_raqam'])
      expect(reagem('sayyid:ahwa', n)).toEqual(['salma_shanta_kitab'])
      expect(reagem('hasan:minen', n)).toEqual(['sayyid_ahwa_shai', 'tarek_saydaliyya'])
    }
    for (const m of NOVOS) expect(cairo.dialog.A1[m.node2].choices.some(c => c.set?.includes(m.done)), m.id).toBe(true)
  })

  it('A1 traz a romanização cairotina exata entre «»; A2/B1 não; ج = g e ق = ʾ; zero fuṣḥā; feminino estrito da Amira', () => {
    const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
    const FUSHA = /(?:^|[\s،.!؟])(ماذا|لماذا|هذا|هذه|أريد|ليس|الآن|جدا|أين|كيف)(?=$|[\s،.!؟])/u
    const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
    const pares = (d: Dialog) => [
      ...linhas(d).map(l => [l.de, l.pt] as const),
      ...Object.values(d).flatMap(n => n.choices.map(c => [c.de, c.pt] as const)),
    ]
    let conferidas = 0
    const usados = new Set<string>()
    const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length
    for (const m of NOVOS) {
      for (const [de, pt] of pares(m.cenas.A1)) {
        const g = /^«([^»]+)»/.exec(pt)
        expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
        const gl = g![1].toLowerCase()
        expect(pt, de).not.toMatch(/jamīl|qahwa/i)
        for (const [ar, rom] of Object.entries(DICIONARIO)) if (de.includes(ar)) { expect(gl, `${de}: «${ar}» → ${rom}`).toContain(rom); usados.add(ar); conferidas++ }
        if (/ج/u.test(de)) expect(gl, `${de}: ج = g`).not.toMatch(/j/)
        if (/ق/u.test(de)) expect(gl, `${de}: ق = ʾ`).not.toMatch(/q/)
        expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
      }
      for (const n of LEVELS) for (const [de] of pares(m.cenas[n])) {
        expect(de, `${n} ${m.id}: fuṣḥā encontrada`).not.toMatch(FUSHA)
      }
      for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(m.cenas[n])) {
        expect(pt, `${n} ${de}`).not.toContain('«')
        expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
      }
    }
    expect([...Object.keys(DICIONARIO)].filter(k => !usados.has(k)), 'entrada do dicionário sem uso no A1').toEqual([])
    expect(conferidas).toBeGreaterThanOrEqual(120)
    // gênero feminino da Amira: nunca "Obrigado", sempre "Obrigada" quando agradece, e formas femininas em árabe
    for (const n of LEVELS) {
      for (const l of linhas(ODA[n])) expect(l.pt, `${n} amira: ${l.de}`).not.toMatch(/\bObrigado\b/)
      const agradecimentos = linhas(ODA[n]).filter(l => l.de.includes('شكرا'))
      expect(agradecimentos.length, n).toBeGreaterThanOrEqual(2)
      for (const l of agradecimentos) expect(l.pt, `${n} ${l.de}`).toMatch(/\bObrigada\b/)
      expect(ODA[n].amira_oda_diyafa.lines.some(l => l.de.includes('آسفة')), `${n} أميرة: آسفة`).toBe(true)
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e de resposta muda de nível (só a linha-modelo قول:/اسأل: fica igual)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const m of NOVOS) for (const id of Object.keys(m.cenas.A1)) {
      const falas = (n: Level) => {
        const no = m.cenas[n][id]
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
      expect(m.cenas.A2[id].choices.map(c => c.de)).toEqual(m.cenas.A1[id].choices.map(c => c.de))
      expect(m.cenas.B1[id].choices.map(c => c.de)).toEqual(m.cenas.A1[id].choices.map(c => c.de))
    }
  })

  it('sonda sayFree: 9 variações naturais da certa avançam nos 3 níveis; erros e curiosidades seguem corretos', () => {
    const HARAKAT = (t: string) => t.replace(/([ب-ي])(?=[ء-ي])/gu, '$1َ')
    const VARIANTES: Record<string, (t: string, nome: string) => string> = {
      igual: t => t,
      'com harakat': t => HARAKAT(t),
      'sem hamza': t => t.replace(/[أإآ]/gu, 'ا'),
      'ة→ه e ي→ى no fim': t => t.replace(/ة/gu, 'ه').replace(/ي(?=$|[\s،.!؟])/gu, 'ى'),
      espaçamento: t => `  ${t.replace(/ /g, '   ')}  `,
      pontuação: t => `${t.replace(/[،.!؟]/gu, '')}؟!`,
      'com يا + nome': (t, nome) => `${t.replace(/[.!؟]$/u, '')} يا ${nome}`,
      'com لو سمحت antes': t => `لو سمحت ${t}`,
      'com لو سمحت depois': t => `${t.replace(/[.!؟]$/u, '')}، لو سمحت`,
    }
    let casos = 0
    for (const n of LEVELS) for (const s of SONDAS) {
      const choices = cairo.dialog[n][s.no].choices
      const certa = choices.find(c => c.ok && !c.info)!
      const errada = choices.find(c => !c.ok)!
      const info = choices.find(c => c.ok && c.info)!
      const conferir = (base: string, esperada: Choice, tipo: string) => {
        for (const [nomeVar, f] of Object.entries(VARIANTES)) {
          const texto = f(base, s.nome)
          const g = noNo(n, s.npc, s.no)
          const r = sayFree(g, texto)
          expect(r, `${n} ${s.no} [${tipo}/${nomeVar}] "${texto}" → ${r?.de ?? 'não reconhecida'}`).toBe(esperada)
          if (tipo === 'certa') {
            expect(g.state.nodeMistakes, `${n} ${s.no} "${texto}"`).toBe(0)
            const erro = new Set((errada.reply ?? []).map(l => l.de))
            expect(g.state.shown.some(l => erro.has(l.de)), `${n} ${s.no} "${texto}": disparou o reply da errada`).toBe(false)
            if (certa.next) expect(g.state.node).toBe(certa.next)
          }
          casos++
        }
      }
      for (const t of s.certas) conferir(t, certa, 'certa')
      for (const t of s.erradas) conferir(t, errada, 'errada')
      for (const t of s.info) conferir(t, info, 'info')
    }
    expect(casos).toBeGreaterThanOrEqual(3 * 4 * 9 * 9)
  })

  it('runBot inalterado: o robô (?cidade=cairo&bot=1) segue start → hasan → sayyid e fecha o dia nos 3 níveis', () => {
    for (const level of LEVELS) for (const textoLivre of [false, true]) {
      const hero = newHero('cairo'); hero.level = 2
      const s = runBot(newGame(cairo, cairoMapa, level, { hero }, rpg), step, { textoLivre, erros: 1 })
      expect(s.phase, `${level} textoLivre=${textoLivre}`).toBe('fim')
      expect(s.hero.items.shai).toBe(1)
      expect(s.flags).toEqual(expect.arrayContaining(['hasan:minen', 'sayyid:ahwa']))
      expect(s.flags).not.toContain('omar:taksi')
      expect(s.flags).not.toContain('amira:oda')
    }
  })

  it('transliteração latina simples funciona nas três intenções; português não escolhe nem ganha evidência', () => {
    const casos = [
      { npc: 'omar', no: 'omar_taksi', certa: 'ayez arooh el mahatta', errada: 'ayez koshari', info: 'el tazkara bekam', pt: 'quero ir à estação' },
      { npc: 'omar', no: 'omar_taksi_yom', certa: 'kol yom bas7a badri', errada: 'el saa kam', info: 'el atr biyrooh fein', pt: 'todo dia acordo cedo' },
      { npc: 'amira', no: 'amira_oda', certa: 'el kitab ala el tarabeza fel oda', errada: 'fel sharea', info: 'eh el fanoos da', pt: 'o livro está na mesa' },
      { npc: 'amira', no: 'amira_oda_diyafa', certa: 'ayez mayya', errada: 'ayez ahwa', info: 'sahet el khan hadya', pt: 'quero água por favor' },
    ]
    for (const nivel of LEVELS) for (const c of casos) {
      for (const tipo of ['certa', 'errada', 'info', 'pt'] as const) {
        const g = noNo(nivel, c.npc, c.no)
        const antes = { node: g.state.node, xp: g.state.hero.xp }
        const r = sayFree(g, c[tipo])
        if (tipo === 'pt') {
          expect(g.state.node).toBe(antes.node)
          expect(g.state.hero.xp).toBe(antes.xp)
          expect(g.state.evidence.at(-1)?.ok).toBe(false)
        }
        const recebido = !r ? 'pt' : !r.ok ? 'errada' : r.info ? 'info' : 'certa'
        expect(recebido, `${nivel} ${c.no}: ${c[tipo]}`).toBe(tipo)
      }
    }
  })

  it('aceitar água não produz uma resposta servindo chá; a recompensa é única por morador', () => {
    for (const n of LEVELS) {
      const g = noNo(n, 'amira', 'amira_oda_diyafa')
      const r = sayFree(g, 'عايز مية')
      expect(r?.ok).toBe(true)
      expect(r?.reply?.map(l => l.de).join(' ')).not.toContain('الشاي')
      for (const m of NOVOS) {
        const c = m.cenas[n][m.node2].choices.find(c => c.ok && !c.info)!
        expect(c.rewardOnce).toBe(m.done)
        const repeticao = noNo(n, m.id, m.node2)
        // Simula uma visita com a flag de conclusão preservada sem alterar o nó aberto.
        repeticao.state.flags.push(m.done)
        const antes = { xp: repeticao.state.hero.xp, cultura: repeticao.state.hero.stats.cultura }
        expect(sayFree(repeticao, c.producoes![0])?.ok).toBe(true)
        expect({ xp: repeticao.state.hero.xp, cultura: repeticao.state.hero.stats.cultura }).toEqual(antes)
      }
    }
  })

  it('sayFree adversarial nos 3 níveis: respostas espontâneas naturais caem na escolha certa sem colisão', () => {
    const tipo = (c: Choice | null) => (!c ? 'nada' : !c.ok ? 'errada' : c.info ? 'info' : 'certa')
    const CASOS: { npc: string; no: string; frases: [string, 'certa' | 'errada' | 'info'][] }[] = [
      { npc: 'omar', no: 'omar_taksi', frases: [
        ['عاوز أروح المحطة', 'certa'], ['عايز اروح المحطه وتذكره', 'certa'], ['عايزة تذكرة للمحطة', 'certa'],
        ['تذكرة قطر لو سمحت', 'certa'], ['حروح المحطة يا عمر', 'certa'], ['عايز تاكسي للمحطة لو سمحت', 'certa'],
        ['عاوز طبق كشري', 'errada'], ['كشري لو سمحت يا عمر', 'errada'], ['عايز شاي لو سمحت', 'errada'],
        ['بكام التذكره', 'info'], ['التاكسي بكام يا عمر', 'info'],
      ] },
      { npc: 'omar', no: 'omar_taksi_yom', frases: [
        ['بصحى بدري كل يوم وبشرب شاي', 'certa'], ['أنا كل يوم بشرب قهوة', 'certa'], ['باصحى بدري وبشرب قهوه', 'certa'],
        ['كل يوم بصحى بدري', 'certa'], ['بشرب شاي كل يوم يا عمر', 'certa'],
        ['الساعه كام دلوقتي', 'errada'], ['كام الساعه', 'errada'], ['الساعة كام يا عمر', 'errada'],
        ['القطر بيروح فين يا عمر', 'info'], ['فين القطر؟', 'info'], ['بتروح فين بالتاكسي', 'info'],
      ] },
      { npc: 'amira', no: 'amira_oda', frases: [
        ['الكتاب على الترابيزه في الاوضه', 'certa'], ['على الترابيزه', 'certa'], ['في الاوضه', 'certa'],
        ['الكتاب في الاوضه يا اميرة', 'certa'], ['هو على الترابيزة', 'certa'],
        ['الكتاب في الشارع يا أميرة', 'errada'], ['الكتاب في السوق', 'errada'], ['في الشارع', 'errada'],
        ['الفانوس ده بتاعك يا أميرة', 'info'], ['الفانوس ده إيه؟', 'info'],
      ] },
      { npc: 'amira', no: 'amira_oda_diyafa', frases: [
        ['مفيش مشكله، شاي لو سمحتي', 'certa'], ['مفيش مشكلة عايز شاي يا أميرة', 'certa'], ['شاي لو سمحتي يا أميرة', 'certa'],
        ['عايزة مية لو سمحتي', 'certa'], ['مفيش مشكله', 'certa'], ['اتفضلي الكتاب، وعايز شاي', 'certa'],
        ['عاوز قهوة', 'errada'], ['عايز قهوه لو سمحتي', 'errada'], ['قهوة لو سمحت يا أميرة', 'errada'],
        ['ساحه الخان هاديه', 'info'], ['المكان هادي؟', 'info'], ['الخان هادي', 'info'],
      ] },
    ]
    let casos = 0
    for (const n of LEVELS) for (const c of CASOS) for (const [frase, esperado] of c.frases) {
      const g = noNo(n, c.npc, c.no)
      const r = sayFree(g, frase)
      expect(tipo(r), `${n} ${c.no} "${frase}"`).toBe(esperado)
      if (esperado === 'certa') expect(g.state.nodeMistakes, `${n} ${c.no} "${frase}"`).toBe(0)
      casos++
    }
    expect(casos).toBeGreaterThanOrEqual(3 * 44)
  })
})

/** Texto em árabe → romanização cairotina que a glosa «» do A1 tem de trazer (ج = g, ق = ʾ, ع = ʿ, ح = ḥ, ش = š, خ = x, ص = ṣ, ط = ṭ, ض = ḍ). */
const DICIONARIO: Record<string, string> = {
  // cumprimento, nomes e carinho
  'أهلا': 'ahlan', 'يا': 'ya', 'باشا': 'bāša', 'حبيبي': 'ḥabībi', 'أنا': 'ana', 'عمر': 'ʿomar', 'أميرة': 'amīra', 'زينب': 'zēnab', 'هدى': 'hoda',
  // pedir serviço e futuro com حـ (Módulo 10.1)
  'سواق': 'sawwāʾ', 'تاكسي': 'taksi', 'حتروح': 'ḥatirūḥ', 'فين': 'fēn', 'عندي': 'ʿandi', 'وتذكرة': 'w-tazkar', 'قطر': 'ʾaṭr',
  'عايز': 'ʿāyiz', 'طبق': 'ṭabaʾ', 'كشري': 'kušari', 'الكشري': 'il-kušari', 'لو سمحت': 'law samaḥt', 'قول': 'ʾūl',
  'أروح': 'arūḥ', 'المحطة': 'il-maḥaṭṭa', 'حاضر': 'ḥāḍir', 'حروح': 'ḥarūḥ', 'معاك': 'maʿāk', 'والتذكرة': 'wit-tazkara', 'جاهزة': 'gāhza',
  'التذكرة': 'it-tazkara', 'بكام': 'bikām', 'بخمسين': 'bi-xamsīn', 'جنيه': 'ginēh', 'والتاكسي': 'wit-taksi', 'للمحطة': 'lil-maḥaṭṭa', 'رخيص': 'raxīṣ',
  // hábitos e rotina com بـ (Módulo 7.1)
  'كل يوم': 'kull yōm', 'باصحى': 'baṣḥa', 'بدري': 'badri', 'وبشرب': 'w-bašrab', 'قهوة': 'ʾahwa',
  'وإنت': 'w-inta', 'بتعمل': 'bitiʿmil', 'إيه': 'ʾē', 'الساعة': 'is-sāʿa', 'كام': 'kām', 'دلوقتي': 'dilwaʾti',
  'بسألك': 'basʾalak', 'عن': 'ʿan', 'يومك': 'yōmak', 'مش الساعة': 'miš is-sāʿa', 'مش في': 'miš fi', 'شاي': 'šāy',
  'جميل': 'gamīl', 'الصبح': 'iṣ-ṣubḥ', 'أحلى': 'ʾaḥla', 'وقت': 'waʾt', 'القاهرة': 'l-ʾāhira',
  'حشوفك': 'ḥašūfak', 'تاني': 'tāni', 'مع السلامة': 'maʿa s-salāma',
  'القطر': 'il-ʾaṭr', 'بيروح': 'birūḥ', 'إسكندرية': 'iskindiriyya', 'والأقصر': 'wil-ʾuʾṣur',
  // localizar na casa / ateliê (Módulo 5.2)
  'نسيت': 'nisīt', 'الكتاب': 'l-kitāb', 'بتاعي': 'bitāʿi', 'شفت': 'šuft',
  'الشارع': 'š-šāriʿ', 'لأ يا': 'laʾ ya', 'جوه': 'guwwa', 'على': 'ʿala', 'الترابيزة': 't-tarabēza', 'الأوضة': 'l-ʾōḍa',
  'أيوه': 'aywa', 'شكرا': 'šukran', 'لقيته': 'laʾētu', 'الفانوس': 'il-fānūs', 'ده': 'da', 'بتاعك': 'bitāʿik', 'بعمل': 'baʿmil', 'فوانيس': 'fawānīs', 'الخان': 'l-xān',
  // visitar, convidar, oferecer e aceitar (Módulos 8.2 / 9.1)
  'اتفضل': 'itfaḍḍal', 'نورت': 'nawwart', 'آسفة': 'āsfa', 'مفيش': 'mafīš', 'تشرب': 'tišrab', 'ولا': 'wala', 'مية': 'mayya',
  'مشكلة': 'muškila', 'اتفضلي': 'itfaḍḍali', 'سخن': 'suxun', 'تعالى': 'taʿāla',
  'ساحة': 'sāḥit', 'هادية': 'hadya', 'بالليل': 'bil-lēl', 'بتبقى': 'bitibʾa', 'زحمة': 'zaḥma', 'شوية': 'šuwayya',
  // consequências
  'كلت': 'kalt', 'عند': 'ʿand', 'بتاعها': 'bitāʿha', 'زرت': 'zurt', 'بتاعتها': 'bitāʿitha', 'جميلة': 'gamīla',
  'قالت': 'ʾālit', 'الطريق': 'ṭ-ṭarīʾ', 'هي': 'hiyya', 'صاحبتي': 'ṣaḥbiti', 'كلمت': 'kallimt', 'سوق': 'sūʾ', 'الصاغة': 'iṣ-ṣāġa', 'هو سواق': 'huwwa sawwāʾ', 'شاطر': 'šāṭir',
}

type Sonda = { npc: string; nome: string; no: string; certas: string[]; erradas: string[]; info: string[] }
const SONDAS: Sonda[] = [
  { npc: 'omar', nome: 'عمر', no: 'omar_taksi',
    certas: ['عايز أروح المحطة، وتذكرة لو سمحت.', 'عايز أروح المحطة وتذكرة', 'عايزة أروح المحطة', 'عايز تذكرة قطر', 'حروح المحطة'],
    erradas: ['عايز طبق كشري، لو سمحت.', 'عايز طبق كشري', 'عايز كشري'],
    info: ['التذكرة بكام؟', 'التذكرة بكام', 'بكام التذكرة'] },
  { npc: 'omar', nome: 'عمر', no: 'omar_taksi_yom',
    certas: ['كل يوم باصحى بدري وبشرب شاي.', 'كل يوم باصحى بدري وبشرب قهوة', 'باصحى بدري وبشرب شاي', 'بشرب شاي كل يوم', 'كل يوم باصحى بدري'],
    erradas: ['الساعة كام دلوقتي؟', 'الساعة كام', 'كام الساعة'],
    info: ['القطر بيروح فين؟', 'القطر بيروح فين', 'القطر رايح فين'] },
  { npc: 'amira', nome: 'أميرة', no: 'amira_oda',
    certas: ['الكتاب على الترابيزة في الأوضة.', 'على الترابيزة في الأوضة', 'الكتاب على الترابيزة', 'هو على الترابيزة في الأوضة', 'على الترابيزة جوه الأوضة'],
    erradas: ['الكتاب في الشارع.', 'الكتاب في الشارع', 'في الشارع'],
    info: ['الفانوس ده بتاعك؟', 'الفانوس ده بتاعك', 'إيه الفانوس ده'] },
  { npc: 'amira', nome: 'أميرة', no: 'amira_oda_diyafa',
    certas: ['مفيش مشكلة! اتفضلي الكتاب، وعايز شاي.', 'مفيش مشكلة! اتفضلي الكتاب وعايزة شاي', 'مفيش مشكلة، شاي لو سمحتي', 'مفيش مشكلة عايز مية', 'اتفضلي الكتاب، عايز شاي'],
    erradas: ['عايز قهوة، لو سمحت.', 'عايز قهوة', 'عايزة قهوة'],
    info: ['ساحة الخان هادية؟', 'ساحة الخان هادية', 'الساحة هادية'] },
]
