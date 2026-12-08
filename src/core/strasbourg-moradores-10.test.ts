// Issue #540 (t1 da #537): Strasbourg · Place de la Cathédrale, o 10º morador com corpo do elenco (meta final 10).
// Marguerite, projecionista aposentada na metade leste da rua do chevet (x 26, z -85), corpo fig_turista do acervo
// (5 mulheres / 5 homens), zero .glb novo. Cena A1/A2/B1 pela régua lexical e norte curricular de francês
// (fr.can.cinema-artes + fr.can.justificar-opiniao, ambos em `falta` antes deste lote), consequências nos dois
// sentidos (lembra o bis do Théo e o encontro com o Étienne; o Théo lembra o gosto dela pelo cinema). Os 9
// moradores anteriores, os 13 fios, as 3 ruas e o mapa ficam intactos. Norte conferido contra CURRICULOS.fr real.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { elenco } from '../content/elenco.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { MARGUERITE } from '../content/strasbourg-marguerite.ts'
import CAMILLE from '../content/descobertas/camille-orientacao-gare.json'
import WEBER from '../content/encomendas/weber-alsacia.json'
import { CURRICULOS, NORTE_COBRADO, itemCurriculo } from '../content/curriculo/index.ts'
import { conferirNorte, fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, hint, newGame, objectivePos, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { carimbos, chamados, marcasDoMapa } from './painel.ts'
import { LEVELS, type CityContent, type Level, type Vec } from './types.ts'

const ANTIGOS = ['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien', 'odile', 'colette', 'etienne']
const MARG = { id: 'marguerite', nome: 'Marguerite', modelo: 'fig_turista', node: 'marguerite_chevet', done: 'marguerite:cinema', at: { x: 26, z: -85 }, formaCerta: 'j’aime ce film' } as const
const npc = (id: string) => strasbourg.npcs.find(n => n.id === id)!
const ROUX = npc('roux')
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const GARE = strasbourgMapa.stations![0]

const reagem = (flag: string, n: Level) => Object.entries(strasbourg.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

const jogo = (n: Level, flags: string[] = []) => {
  const g = newGame(strasbourg, strasbourgMapa, n, { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
const abrir = (g: Game, at: Vec) => {
  g.state.player = { ...at }
  g.state.target = null
  for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
}

/** Texto comparável de um único nó num nível (isolado de lexicon/helpers/outros nós). */
function textoDoNo(no: string, n: Level) {
  const cidade = { ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' },
    dialog: { [n]: { [no]: strasbourg.dialog[n][no] } } } as unknown as CityContent
  const cmps = trechosDaCidade(cidade).map(t => textoComparavel(t.texto))
  return { junto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
}
const contem = (texto: { junto: string; palavras: string }, f: string) => f.startsWith(' ') ? texto.palavras.includes(f) : texto.junto.includes(f)

describe('Strasbourg: o 10º morador com corpo do elenco (#540, meta final 10)', () => {
  it('meta: exatamente 10 (9 antigos + Marguerite), todos com corpo do elenco; 13 fios, 3 ruas, 0 conversa livre', () => {
    const r = medir(strasbourgMapa, strasbourg)
    expect(r.npcs).toBe(10)
    expect(r.nomes.npcs).toEqual([...ANTIGOS, 'marguerite'])
    // (#21) Camille e Théo (storylets) entram depois dos 10 moradores com corpo, sem modelo próprio.
    expect(strasbourg.npcs.map(n => n.id)).toEqual([...ANTIGOS, 'marguerite', 'camille', 'theo'])
    expect(strasbourg.npcs.filter(n => n.modelo).map(n => n.id)).toEqual([...ANTIGOS, 'marguerite'])
    expect(r.missoes).toBe(13)
    expect(r.ruas).toBe(3)
    expect(r.conversa).toBe(0)
    expect(strasbourg.fios!.length).toBe(13)
  })

  it('10 corpos distintos, cada um no elenco sob a mesma chave do id, adulto, .glb no acervo; Marguerite ocioso em pé sem lugar e ≥ 3 gestos', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number; clipes: string[]; perfil: { ocioso: { gesto: string; dur: [number, number]; lugar?: unknown }[] }; gestos: Record<string, string[]> }>
    const comCorpo = strasbourg.npcs.filter(n => n.modelo)
    expect(comCorpo.map(n => n.id)).toEqual([...ANTIGOS, 'marguerite'])
    expect(new Set(comCorpo.map(n => n.modelo)).size).toBe(10)
    for (const n of comCorpo) {
      const p = papeis[n.id]
      expect(p, n.id).toBeDefined()
      expect(p.modelo, n.id).toBe(n.modelo)
      expect(p.altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(p.altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
    const p = papeis[MARG.id]
    expect(p.modelo).toBe('fig_turista')
    const oc = p.perfil.ocioso
    expect(new Set(oc.map(t => t.gesto)).size).toBeGreaterThanOrEqual(3)
    expect(oc.every(t => t.lugar === undefined)).toBe(true)
    for (const t of oc) expect(p.gestos[t.gesto]?.length, `${MARG.id} ${t.gesto}`).toBeGreaterThan(0)
    expect(p.clipes).toContain('anim/mulher')
    expect(Math.max(...oc.map(t => t.dur[1]))).toBeLessThanOrEqual(10)
  })

  it('os 9 antigos seguem intactos (posição, nó, flags, capítulos, modelo); Marguerite entra em [9] como opcional, sem if', () => {
    expect(strasbourg.npcs.slice(0, 9).map(n => n.id)).toEqual(ANTIGOS)
    expect(ROUX).toMatchObject({ at: { x: 6, z: 9.6 }, work: true, node: 'roux_oi', done: 'roux', modelo: 'fig_senhora' })
    expect(ROUX.capitulos).toHaveLength(15)
    expect(npc('henri')).toMatchObject({ at: { x: -17, z: 11.5 }, if: 'pista:strassburg', node: 'henri_oi', done: 'henri:c1', modelo: 'base_old' })
    expect(npc('henri').capitulos).toHaveLength(10)
    expect(npc('joris')).toMatchObject({ node: 'joris_str', done: 'joris:str-c1', if: ['henri:rdv', 'dia:sab'], at: { x: 10, z: 6 }, modelo: 'joris' })
    expect(npc('joris').capitulos).toHaveLength(3)
    expect(npc('mathis')).toMatchObject({ at: { x: 26, z: 8 }, node: 'mathis_winstub', done: 'mathis:winstub', modelo: 'fig_trabalhador', opcional: true })
    expect(npc('mathis').capitulos).toHaveLength(2)
    expect(npc('lucie')).toMatchObject({ at: { x: 18, z: 10.5 }, work: true, node: 'lucie_oi', done: 'lucie:c1', modelo: 'player_f', opcional: true })
    expect(npc('lucie').capitulos).toHaveLength(5)
    expect(npc('bastien')).toMatchObject({ at: { x: -5, z: -18 }, node: 'bastien_oi', done: 'bastien:c1', modelo: 'base_m', opcional: true })
    expect(npc('bastien').capitulos).toHaveLength(5)
    expect(npc('odile')).toMatchObject({ at: { x: 38.5, z: -28 }, node: 'odile_pharmacie', done: 'odile:conseil', modelo: 'keller', opcional: true })
    expect(npc('colette')).toMatchObject({ at: { x: -20, z: -85 }, node: 'colette_marche', done: 'colette:pommes', modelo: 'base_young', opcional: true })
    expect(npc('etienne')).toMatchObject({ at: { x: 27.5, z: 18 }, node: 'etienne_quai', done: 'etienne:rencontre', modelo: 'fig_estudante', opcional: true })
    const m = strasbourg.npcs[9]
    expect(m.id).toBe(MARG.id)
    expect(m).toMatchObject({ at: MARG.at, node: MARG.node, done: MARG.done, modelo: MARG.modelo, opcional: true })
    expect(m.if).toBeUndefined()
    expect(m.curriculo?.length).toBeGreaterThan(0)
    expect(strasbourg.speakers[MARG.id]).toBe(MARG.nome)
    expect(strasbourg.memoria).toContain(`${MARG.id}:`)
  })

  it('Marguerite: chão livre (folga 0,8 m nas 8 direções), a pé desde start, fora da reta start→Roux e do gargalo da Rue Mercière, > 4 m dos pontos ocupados, > 1 m da água', () => {
    const p = npc(MARG.id).at
    expect(p).toEqual(MARG.at)
    expect(isBlocked(strasbourgMapa, p)).toBe(false)
    for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6]])
      expect(isBlocked(strasbourgMapa, { x: p.x + dx, z: p.z + dz }), `${dx},${dz}`).toBe(false)
    const start = strasbourgMapa.anchors.start
    const rota = walkingRoute(strasbourgMapa, start, p)
    expect(rota.length).toBeGreaterThan(0)
    expect(dist(rota[rota.length - 1], p)).toBeLessThan(0.01)
    expect(distSegmento(p, start, ROUX.at)).toBeGreaterThan(4)
    expect(p.x >= -4 && p.x <= 4 && p.z >= -14 && p.z <= 0).toBe(false)
    for (const w of strasbourgMapa.water ?? []) expect(dist(p, w), 'água').toBeGreaterThan(1)
    const ocupados: [string, Vec][] = [
      ['start', start],
      ...(strasbourgMapa.stations ?? []).map(s => [`estação ${s.id}`, s.at] as [string, Vec]),
      ...strasbourg.npcs.filter(n => n.id !== MARG.id).map(n => [n.id, n.at] as [string, Vec]),
      ...strasbourg.spots!.map(s => [s.id, s.at] as [string, Vec]),
      ...strasbourgMapa.props.map(pr => [pr.kind, pr] as [string, Vec]),
      ...strasbourgMapa.labels.map(l => [l.text, l.at] as [string, Vec]),
      ...(strasbourgMapa.interiors ?? []).flatMap(i => [[`portal ${i.id}`, i.portal.at], [`volta ${i.id}`, i.portal.returnAt]] as [string, Vec][]),
      ['weber', (WEBER.counterPoint as { at: Vec }).at],
      ['camille', (CAMILLE.sourcePoint as { at: Vec }).at],
      ...(CAMILLE.targets as { id: string; at: Vec }[]).map(t => [`camille ${t.id}`, t.at] as [string, Vec]),
    ]
    expect(ocupados.length).toBeGreaterThan(20)
    for (const [nome, q] of ocupados) expect(dist(p, q), nome).toBeGreaterThan(4)
  })

  it('opcional: a seta e a dica seguem Roux → Estojo → Gare nos 3 níveis; chegar perto abre a cena; aparece no painel sem virar objetivo', () => {
    const casos: [string[], Vec][] = [
      [[], ROUX.at],
      [['roux'], ESTOJO.at],
      [['roux', 'theo:ouviu'], ESTOJO.at],
      [['roux', 'theo:bis-concluido'], GARE.at],
    ]
    for (const n of LEVELS) for (const [flags, alvo] of casos) {
      const g = jogo(n, flags)
      expect(capituloAtual(g.state, npc(MARG.id)), `${n} ${flags}`).toBeTruthy()
      expect(objectivePos(g), `${n} ${flags}`).toEqual(alvo)
    }
    const fim = jogo('A1', ['roux', 'theo:bis-concluido'])
    expect(hint(fim)).toBe('Missões desta cidade concluídas! Passeie ou vá à estação de trem.')
    expect(hint(jogo('A1', ['roux']))).toBe('Explore: Estojo de acordeão · Théo')
    for (const n of LEVELS) {
      const g = jogo(n)
      abrir(g, MARG.at)
      expect(g.state.node, n).toBe(MARG.node)
    }
    const g = jogo('A1')
    const cm = carimbos(g).find(c => c.id === MARG.id)!
    expect(cm).toBeTruthy()
    expect(cm.total).toBeGreaterThanOrEqual(1)
    expect(cm.feitos).toBe(0)
    expect(cm.conhecido).toBe(false)
    g.state.player = { x: MARG.at.x, z: MARG.at.z + 3 }
    const ch = chamados(g, 3).find(c => c.id === MARG.id)
    expect(ch).toBeTruthy()
    expect(ch!.novo).toBe(true)
    expect(marcasDoMapa(g).some(mk => mk.nome === MARG.nome && mk.tipo === 'novo')).toBe(true)
    g.state.flags.push(MARG.done)
    expect(carimbos(g).find(c => c.id === MARG.id)!.conhecido).toBe(true)
    expect(marcasDoMapa(g).some(mk => mk.nome === MARG.nome && (mk.tipo === 'morador' || mk.tipo === 'aberto'))).toBe(true)
    expect(objectivePos(g)).toEqual(ROUX.at)
  })

  it('paridade A1/A2/B1: erro plausível no índice 0 reformulando com a forma certa, curiosidade, saída fechar com rewardOnce', () => {
    const ids = Object.keys(MARGUERITE.A1).sort()
    expect(ids).toEqual([MARG.node])
    for (const n of LEVELS) {
      expect(Object.keys(MARGUERITE[n]).sort()).toEqual(ids)
      const no = MARGUERITE[n][MARG.node]
      expect(strasbourg.dialog[n][MARG.node]).toBe(no)
      expect(no.curriculo?.length).toBeGreaterThan(0)
      expect(no.choices[0].ok, n).toBe(false)
      expect(no.choices[0].set, n).toBeUndefined()
      expect(no.choices[0].effect, n).toBeUndefined()
      expect(no.choices.some(c => c.ok && c.info), n).toBe(true)
      const certa = no.choices.find(c => c.ok && !c.info)!
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).map(l => l.de).join(' ')
        expect(boca, `${n} ${c.de} → ${boca}`).toContain(MARG.formaCerta)
      }
      expect(certa.producoes!.length, n).toBeGreaterThanOrEqual(3)
      expect(certa.effect, n).toBe('fechar')
      expect(certa.set, n).toContain(MARG.done)
      expect(certa.rewardOnce, n).toBe(`${MARG.done}:xp`)
      expect(certa.reward, n).toEqual({ xp: 10, friend: MARG.nome, stat: { cultura: 1 } })
      expect(no.choices.some(c => c.effect === 'fim'), n).toBe(false)
    }
  })

  it('progressão real A1→A2→B1: sem cópia literal entre níveis (falas, info, escolhas, produções); curiosidade não repete fala do nó', () => {
    const de = (n: Level) => MARGUERITE[n][MARG.node]
    expect(new Set(LEVELS.map(n => de(n).choices.find(c => c.ok && !c.info)!.de)).size).toBe(3)
    expect(new Set(LEVELS.map(n => de(n).choices.find(c => c.ok && c.info)!.de)).size).toBe(3)
    expect(new Set(LEVELS.map(n => de(n).choices[0].de)).size).toBe(3)
    expect(new Set(LEVELS.map(n => JSON.stringify(de(n).choices.find(c => c.ok && !c.info)!.producoes))).size).toBe(3)
    for (let i = 0; i < de('A1').lines.length; i++) {
      const a = de('A1').lines[i].de, b = de('A2').lines[i].de, c = de('B1').lines[i].de
      expect(new Set([a, b, c]).size, `linha ${i}`).toBe(3)
    }
    for (const n of LEVELS) {
      const no = de(n)
      const falas = new Set(no.lines.map(l => l.de))
      const info = no.choices.find(c => c.ok && c.info)!
      for (const r of info.reply ?? []) expect(falas.has(r.de), `${n} info repete fala`).toBe(false)
    }
  })

  it('sayFree com produção própria nos 3 níveis, sem escuta falsa; a errada não conclui no clique cego', () => {
    for (const n of LEVELS) {
      const certa = MARGUERITE[n][MARG.node].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = jogo(n)
        abrir(g, MARG.at)
        expect(g.state.node).toBe(MARG.node)
        const antes = g.state.evidence.length
        const escolha = sayFree(g, p)
        expect(escolha, `${n} "${p}"`).not.toBeNull()
        expect(escolha!.ok, `${n} "${p}"`).toBe(true)
        const novas = g.state.evidence.slice(antes)
        expect(novas.some(e => e.skill === 'escuta'), `${n} "${p}" não é escuta`).toBe(false)
        if (novas[novas.length - 1]?.producaoPropria) livres.push(p)
        expect(g.state.flags).toContain(MARG.done)
      }
      expect(livres.length, `${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      const g = jogo(n)
      abrir(g, MARG.at)
      expect(visibleChoices(g)[0].ok).toBe(false)
    }
  })

  it('norte curricular por palavra inteira em CADA nível (A1/A2/B1) contra CURRICULOS.fr; morador declara os mesmos itens', () => {
    expect(npc(MARG.id).curriculo).toEqual(['fr.can.cinema-artes', 'fr.can.justificar-opiniao'])
    const erros: string[] = []
    for (const n of LEVELS) {
      const no = strasbourg.dialog[n][MARG.node]
      expect(no.curriculo?.length).toBeGreaterThan(0)
      const texto = textoDoNo(MARG.node, n)
      for (const id of no.curriculo ?? []) {
        const it = itemCurriculo(id)
        if (!it || !CURRICULOS.fr.itens.includes(it)) { erros.push(`${n}: item fora de CURRICULOS.fr: ${id}`); continue }
        const frags = fragmentosDoItem(it)
        if (frags.length && !frags.some(f => contem(texto, f))) erros.push(`${n}/${MARG.node}: ${id} sem forma neste nível`)
      }
    }
    expect(erros).toEqual([])
    expect(npc(MARG.id).curriculo).toEqual(strasbourg.dialog.A1[MARG.node].curriculo)
    expect(NORTE_COBRADO).toContain('strasbourg')
    expect(conferirNorte(strasbourg, CURRICULOS.fr)).toEqual([])
  })

  it('consequências nos dois sentidos: Marguerite lembra o bis do Théo e o Étienne; o Théo lembra Marguerite; nada de mathis:winstub', () => {
    for (const n of LEVELS) {
      expect(reagem('theo:bis-repetir', n), n).toContain(MARG.node)
      expect(reagem('theo:bis-repetir', n), n).not.toEqual(['theo_bis_retorno'])
      expect(reagem('theo:bis-surpreender', n), n).toContain(MARG.node)
      expect(reagem('theo:bis-surpreender', n), n).not.toEqual(['theo_bis_retorno'])
      expect(reagem('etienne:rencontre', n), n).toContain(MARG.node)
      expect(reagem(MARG.done, n), n).toContain('theo_pos_bis')
      expect(reagem(MARG.done, n), n).not.toEqual([MARG.node])
      // invariante crítico: Marguerite NÃO reage a mathis:winstub (a asserção exata do #453/#505 segue válida)
      expect(reagem('mathis:winstub', n), n).not.toContain(MARG.node)
      expect(reagem('mathis:winstub', n).sort()).toEqual(['henri_c2', 'henri_metier', 'roux_oi'])
      const roux = strasbourg.dialog[n].roux_oi.lines
      expect(roux[roux.length - 1].if).toBe('mathis:winstub')
    }
  })

  it('com as flags, a linha condicional aparece; sem elas, não; o eco do Théo diz o que a flag significa', () => {
    const casos: [string, string][] = [
      ['theo:bis-repetir', 'même musique'],
      ['theo:bis-surpreender', 'surprise'],
      ['etienne:rencontre', 'Fribourg'],
    ]
    for (const n of LEVELS) for (const [flag, trecho] of casos) {
      const g = jogo(n, [flag])
      abrir(g, MARG.at)
      expect(g.state.shown.map(l => l.de).join(' '), `${n} ${flag}`).toContain(trecho)
      const g0 = jogo(n)
      abrir(g0, MARG.at)
      expect(g0.state.shown.map(l => l.de).join(' '), `${n} sem ${flag}`).not.toContain(trecho)
    }
    // o eco no estojo do Théo (marguerite:cinema) fala da Marguerite e do filme, não inventa outra coisa
    for (const n of LEVELS) {
      const eco = strasbourg.dialog[n].theo_pos_bis.lines.find(l => l.if === MARG.done)!
      expect(eco, n).toBeTruthy()
      expect(eco.de, n).toMatch(/Marguerite/)
      expect(eco.de, n).toMatch(/film/)
    }
    // cada cena da Marguerite termina sem linha condicional (≥ 2 não-condicionais no fim)
    for (const n of LEVELS) {
      const ls = strasbourg.dialog[n][MARG.node].lines
      const ultimaCond = ls.map(l => !!l.if).lastIndexOf(true)
      expect(ls.slice(ultimaCond + 1).length, n).toBeGreaterThanOrEqual(2)
    }
  })

  it('a curiosidade traz o fato real do MAMCS (1998, à beira do Ill), com pergunta diferente por nível', () => {
    for (const n of LEVELS) {
      const info = strasbourg.dialog[n][MARG.node].choices.find(c => c.info)!
      const r = info.reply!.map(l => l.de).join(' ')
      expect(r, n).toMatch(/1998/)
      expect(r, n).toMatch(/Ill/)
    }
  })

  it('a pé desde anchors.start (walkTo + step) abre a cena, nos 3 níveis, sem teleporte nem interceptação', () => {
    for (const n of LEVELS) {
      const g = jogo(n, ['roux', 'theo:bis-concluido'])
      g.state.player = { ...strasbourgMapa.anchors.start }
      const outros: string[] = []
      let salto = 0
      for (let i = 0; i < 8000 && g.state.node !== MARG.node; i++) {
        if (g.state.phase === 'dialogo') { outros.push(g.state.node ?? '?'); g.state.phase = 'explorar'; g.state.node = null; g.state.target = null }
        if (!g.state.target) walkTo(g, MARG.at)
        const antes = { ...g.state.player }
        step(g, 0.05)
        salto = Math.max(salto, dist(antes, g.state.player))
      }
      expect(salto, `${n}: teleporte`).toBeLessThan(0.5)
      expect(outros, `${n}: cenas no caminho`).toEqual([])
      expect(g.state.node, `${n} (atravessou: ${outros.join(', ')})`).toBe(MARG.node)
      expect(dist(g.state.player, MARG.at)).toBeLessThan(4)
    }
  })
})

// Revisão adversarial: o erro plausível de falante de português (« j'aime DE ce film », decalque de « gosto DE »)
// é o par mínimo da certa; variantes naturais certas nunca caem na errada e o erro digitado fica em ok:false.
describe('Revisão #540: sayFree da Marguerite (par mínimo aimer de / aimer)', () => {
  const certa = (n: Level) => strasbourg.dialog[n][MARG.node].choices.find(c => c.ok && !c.info)!
  const errada = (n: Level) => strasbourg.dialog[n][MARG.node].choices[0]
  const falar = (n: Level, texto: string) => {
    const g = jogo(n)
    abrir(g, MARG.at)
    expect(g.state.node).toBe(MARG.node)
    return { g, c: sayFree(g, texto) }
  }
  const CERTAS = ['J’aime ce film', 'j’aime ce film', 'Oui, j’aime ce film', 'J’aime ce film, merci', 'Moi, j’aime ce film', 'J’aime ce film parce que la musique est belle']
  const ERRADAS = ['J’aime de ce film', 'J’aime de ce film, merci', 'Oui, j’aime de ce film']

  it('variantes naturais certas nunca caem na errada e concluem nos 3 níveis (#548: antes, A2/B1 davam « Pardon ? » para « J’aime ce film »)', () => {
    for (const n of LEVELS) for (const t of CERTAS) {
      const { g, c } = falar(n, t)
      expect(c, `${n} "${t}" não reconhecida`).not.toBeNull()
      expect(c!.ok, `${n} "${t}" caiu em "${c!.de}"`).toBe(true)
      expect(c!.info, `${n} "${t}" caiu na curiosidade`).toBeFalsy()
      expect(g.state.flags, `${n} "${t}"`).toContain(MARG.done)
    }
  })

  it('digitar o erro plausível cai em ok:false, sem flag e sem fechar', () => {
    for (const n of LEVELS) for (const t of ERRADAS) {
      const { g, c } = falar(n, t)
      expect(c?.ok ?? false, `${n} "${t}" foi aceito como certo`).toBe(false)
      expect(g.state.flags).not.toContain(MARG.done)
      expect(g.state.phase, `${n} "${t}"`).toBe('dialogo')
    }
  })

  it('a errada é o par mínimo da certa (mesmo resto da frase; só remove o « de » de aimer)', () => {
    for (const n of LEVELS) {
      expect(errada(n).de.replace('J’aime de', 'J’aime')).toBe(certa(n).de)
    }
  })
})

// Revisão adversarial #548 (t2 da #537): cada achado corrigido na cena da Marguerite fica travado aqui.
describe('Revisão #548: Marguerite (francês, sayFree, pedagogia, consequências)', () => {
  const CURRICULO_ITENS = ['fr.can.cinema-artes', 'fr.can.justificar-opiniao']
  const no = (n: Level) => strasbourg.dialog[n][MARG.node]
  const certa = (n: Level) => no(n).choices.find(c => c.ok && !c.info)!
  const falar = (n: Level, texto: string) => {
    const g = jogo(n)
    abrir(g, MARG.at)
    expect(g.state.node).toBe(MARG.node)
    return { g, c: sayFree(g, texto) }
  }
  const todoPt = (n: Level) => [
    ...no(n).lines.map(l => l.pt),
    ...no(n).choices.flatMap(c => [c.pt, ...(c.reply ?? []).map(l => l.pt)]),
    ...strasbourg.dialog[n].theo_pos_bis.lines.filter(l => l.if === MARG.done).map(l => l.pt),
  ]
  const todoFr = (n: Level) => [
    ...no(n).lines.map(l => l.de),
    ...no(n).choices.flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(l => l.de)]),
    ...strasbourg.dialog[n].theo_pos_bis.lines.filter(l => l.if === MARG.done).map(l => l.de),
  ]

  it('sayFree: respostas naturais (com/sem acento e pontuação, curtas e longas) concluem nos 3 níveis, nunca em ok:false', () => {
    const certas = [
      'J’aime ce film', 'j aime ce film', 'J’aime ce film.', 'Oui, j’aime ce film !', 'Oui, j’aime bien ce film',
      'J’aime beaucoup ce film', 'J’adore ce film', 'Moi aussi, j’aime ce film', 'J’aime ce film, merci Marguerite',
      'J’aime ce film parce qu’il est drôle', 'Oui j’aime ce film parce qu’il est drole', 'J’aime ce film parce que la musique est belle',
      'j’aime ce film parce que sa musique est belle', 'J’aime ce film, surtout la musique', 'J’aime ce film comique parce que la musique est belle',
    ]
    for (const n of LEVELS) for (const t of certas) {
      const { g, c } = falar(n, t)
      expect(c, `${n} "${t}" → Pardon ?`).not.toBeNull()
      expect(c, `${n} "${t}" → "${c?.de}"`).toBe(certa(n))
      expect(g.state.flags).toContain(MARG.done)
    }
  })

  it('sayFree: o erro plausível em variações cai SEMPRE na errada (índice 0) nos 3 níveis, sem flag, sem fechar, com reformulação', () => {
    const erradas = [
      'J’aime de ce film', 'j aime de ce film', 'J’aime de ce film.', 'Oui, j’aime de ce film !', 'J’aime de ce film, merci',
      'J’aime de ce film, il est drôle', 'j aime de ce film parce quil est drole', 'J’aime de ce film parce que la musique est belle !',
    ]
    for (const n of LEVELS) for (const t of erradas) {
      const { g, c } = falar(n, t)
      expect(c, `${n} "${t}"`).toBe(no(n).choices[0])
      expect(c!.ok).toBe(false)
      expect(g.state.flags, `${n} "${t}"`).not.toContain(MARG.done)
      expect(g.state.phase, `${n} "${t}"`).toBe('dialogo')
      expect(g.state.shown.map(l => l.de).join(' '), `${n} "${t}"`).toContain(MARG.formaCerta)
    }
  })

  it('sayFree: frase sem opinião (« Merci Marguerite », « Oui ») ou com outro erro (« j’aime du film ») não fecha a cena nem grava a flag', () => {
    for (const n of LEVELS) for (const t of ['Merci Marguerite', 'Merci, Marguerite !', 'Oui', 'J’aime du film', 'Je vais voir un film comique ce soir']) {
      const { g, c } = falar(n, t)
      expect(c === certa(n), `${n} "${t}" fechou a cena`).toBe(false)
      expect(g.state.flags, `${n} "${t}"`).not.toContain(MARG.done)
    }
  })

  it('as escolhas de opinião não trazem « Merci, Marguerite » (sozinho, o agradecimento fechava a cena no A1)', () => {
    for (const n of LEVELS) for (const c of no(n).choices.filter(c => !c.info)) expect(c.de, n).not.toMatch(/Merci/)
  })

  it('toda produção da certa é uma opinião sobre o filme (aimer/adorer/trouver + film); nenhuma fala fora do tema', () => {
    for (const n of LEVELS) for (const p of certa(n).producoes ?? []) {
      expect(p, n).toMatch(/\b(?:aime|adore|trouve)\b/)
      expect(p, n).toMatch(/\bfilm\b/)
      expect(p, n).not.toMatch(/\bde ce film\b/)
    }
  })

  it('« ce film » tem referente: um « film comique » é apresentado (o cartaz) antes da opinião e da pergunta, nos 3 níveis', () => {
    for (const n of LEVELS) {
      const ls = no(n).lines.map(l => l.de)
      const apresenta = ls.findIndex(l => /\bun (?:vieux )?film comique\b/.test(l))
      const primeiroCe = ls.findIndex(l => /\bce film\b/.test(l))
      expect(apresenta, n).toBeGreaterThanOrEqual(0)
      expect(primeiroCe, n).toBeGreaterThan(apresenta)
      expect(no(n).lines[apresenta].if, n).toBeUndefined()
      // o eco do Théo não diz « ce film » (ele não viu o cartaz): fala do filme dela
      const eco = strasbourg.dialog[n].theo_pos_bis.lines.find(l => l.if === MARG.done)!
      expect(eco.de, n).not.toMatch(/\bce film\b/)
      expect(eco.de, n).toMatch(/\bson (?:vieux )?film comique\b/)
    }
  })

  it('lógica da opinião: nenhuma fala diz que o filme é « drôle parce que la musique est belle » (a música não explica a graça)', () => {
    for (const n of LEVELS) for (const t of todoFr(n)) expect(t, n).not.toMatch(/drôle,? parce que (?:la|sa) (?:musique|mélodie)/)
  })

  it('francês natural do ofício: « passer des films » (não « montrer un film »), e « à la retraite » não se repete no B1', () => {
    for (const n of LEVELS) expect(todoFr(n).join(' '), n).not.toMatch(/montr[ée]/)
    for (const n of LEVELS) {
      const ret = no(n).lines.filter(l => !l.if && /à la retraite/.test(l.de))
      expect(ret.length, n).toBeLessThanOrEqual(1)
    }
  })

  it('glosas em português sem palavra francesa solta (« filmes comique ») e com o sentido da fala', () => {
    for (const n of LEVELS) for (const t of todoPt(n)) {
      expect(t, n).not.toMatch(/\bcomique/)
      expect(t, n).not.toMatch(/Obrigado, Marguerite/)
    }
  })

  it('a réplica da certa no B1 não repete uma fala do nó (eco literal)', () => {
    for (const n of LEVELS) {
      const falas = new Set(no(n).lines.map(l => l.de.replace(/^(?:Super ! )?(?:Moi aussi, )?/, '')))
      for (const r of certa(n).reply ?? []) for (const f of falas) expect(r.de.includes(f), `${n}: "${r.de}" repete "${f}"`).toBe(false)
    }
  })

  it('« comique » entra no lexicon com regex segura (sem \\b depois de acento) e aparece ≥ 3 vezes em cada nível', () => {
    const e = strasbourg.lexicon.find(l => l.de === 'comique')!
    expect(e).toBeTruthy()
    const re = new RegExp(e.re, 'g')
    expect('un film comique.'.match(re)).toHaveLength(1)
    expect('les films comiques !'.match(re)).toHaveLength(1)
    expect('comiquement'.match(re)).toBeNull()
    for (const n of LEVELS) {
      const vezes = todoFr(n).join(' ').match(re)?.length ?? 0
      expect(vezes, n).toBeGreaterThanOrEqual(3)
    }
  })

  it('o jogador DIZ as formas dos dois itens do norte (ouve e diz): « je trouve que ce film »/« parce que la mélodie » e « un film comique »', () => {
    // a produção fora do tema (« Je vais voir un film comique ce soir ») era a única que dizia « un film comique »
    const dito = LEVELS.flatMap(n => no(n).choices.filter(c => c.ok && !c.info).flatMap(c => [c.de, ...(c.producoes ?? [])])).join(' | ').toLowerCase().replace(/’/g, "'")
    for (const id of CURRICULO_ITENS) {
      const frags = fragmentosDoItem(itemCurriculo(id)!).map(f => f.trim().toLowerCase().replace(/’/g, "'"))
      expect(frags.some(f => dito.includes(f)), `${id}: ${frags.join(' / ')}`).toBe(true)
    }
  })

  it('consequências com o significado do cânone: bis-repetir = a mesma música de novo; bis-surpreender = a surpresa; Étienne = vem de Fribourg', () => {
    for (const n of LEVELS) {
      const ls = no(n).lines
      expect(ls.find(l => l.if === 'theo:bis-repetir')!.de, n).toMatch(/même musique/)
      expect(ls.find(l => l.if === 'theo:bis-surpreender')!.de, n).toMatch(/surprise/)
      expect(ls.find(l => l.if === 'etienne:rencontre')!.de, n).toMatch(/de Fribourg/)
      // o herói não ganha família, endereço nem história inventados por ela
      for (const l of ls) expect(l.de, n).not.toMatch(/\b(?:ta|ton|tes) (?:famille|mère|père|sœur|frère|maison)\b/)
    }
  })
})
