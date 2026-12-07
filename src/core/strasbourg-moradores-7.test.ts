// Issue #505: Strasbourg · Place de la Cathédrale +3 moradores com corpo do elenco (meta do lote ≥ 7, final 10).
// Com Lucie e Bastien já na main (#202/#239), a cidade passa de 6 para 9 moradores com corpo do elenco.
// Três moradores de bairro novos, todos `opcional`: Odile (farmacêutica, rua leste), Colette (feirante, rua do chevet)
// e Étienne (estudante, descida do Quai de l’Ill). Corpos distintos do acervo (keller, base_young, fig_estudante), zero
// .glb novo. Cenas A1/A2/B1 pela régua lexical e norte curricular de francês, consequências nos dois sentidos (ciclo
// Odile → Colette → Étienne → Odile + flags existentes). Os 6 antigos (roux, henri, joris, mathis, lucie, bastien),
// os 13 fios e o mapa ficam intactos. Norte curricular conferido contra src/content/curriculo/fr.ts (fr-2026.12.1).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { elenco } from '../content/elenco.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { ODILE } from '../content/strasbourg-odile.ts'
import { COLETTE } from '../content/strasbourg-colette.ts'
import { ETIENNE } from '../content/strasbourg-etienne.ts'
import CAMILLE from '../content/descobertas/camille-orientacao-gare.json'
import WEBER from '../content/encomendas/weber-alsacia.json'
import { fragmentosDoItem, textoComparavel, trechosDaCidade, type ItemCurriculo } from './curriculo.ts'
import { capituloAtual, hint, newGame, objectivePos, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { carimbos, chamados, marcasDoMapa } from './painel.ts'
import { LEVELS, type CityContent, type Dialog, type Level, type Vec } from './types.ts'

const ANTIGOS = ['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien']
const NOVOS = [
  { id: 'odile', nome: 'Odile', modelo: 'keller', node: 'odile_pharmacie', done: 'odile:conseil', at: { x: 38.5, z: -28 }, dialog: ODILE, formaCerta: 'J’ai mal à la tête' },
  { id: 'colette', nome: 'Colette', modelo: 'base_young', node: 'colette_marche', done: 'colette:pommes', at: { x: -20, z: -85 }, dialog: COLETTE, formaCerta: 'un kilo de pommes' },
  { id: 'etienne', nome: 'Étienne', modelo: 'fig_estudante', node: 'etienne_quai', done: 'etienne:rencontre', at: { x: 27.5, z: 18 }, dialog: ETIENNE, formaCerta: 'je viens de Fribourg' },
] as const
const IDS = [...ANTIGOS, ...NOVOS.map(n => n.id)]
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

// Formas reais de origin/mission/260:src/content/curriculo/fr.ts (fr-2026.12.1); quando fr.ts entrar na main, o
// conferirNorte real cobre isto (Strasbourg ainda não está em NORTE_COBRADO).
const FORMAS: Record<string, { tipo: ItemCurriculo['tipo']; formas: string[] }> = {
  'fr.can.saude': { tipo: 'can', formas: ['j’ai mal à la tête', 'je suis malade'] },
  'fr.can.orientacao-medica': { tipo: 'can', formas: ['prenez ce médicament', 'reposez-vous'] },
  'fr.can.comprar-alimentos': { tipo: 'can', formas: ['des croissants', 'un café', 'une pomme', 'un verre d’eau'] },
  'fr.gram.quantidade': { tipo: 'gram', formas: ['un kilo de pommes', 'une bouteille d’eau'] },
  'fr.gram.venir-de': { tipo: 'gram', formas: ['je viens de', 'il vient de', 'vient d’où'] },
  'fr.can.familia': { tipo: 'can', formas: ['mon frère', 'ma sœur', 'mes parents'] },
}
const POR_ID = new Map(Object.entries(FORMAS).map(([id, v]) => [id, { id, tipo: v.tipo, formas: v.formas } as ItemCurriculo]))

/** Texto comparável de um único nó num nível (isolado de lexicon/helpers/outros nós). */
function textoDoNo(no: string, n: Level) {
  const cidade = { ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' },
    dialog: { [n]: { [no]: strasbourg.dialog[n][no] } } } as unknown as CityContent
  const cmps = trechosDaCidade(cidade).map(t => textoComparavel(t.texto))
  return { junto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
}
const contem = (texto: { junto: string; palavras: string }, f: string) => f.startsWith(' ') ? texto.palavras.includes(f) : texto.junto.includes(f)

describe('Strasbourg: +3 moradores com corpo do elenco (#505, meta ≥ 7, 6 → 9 com a main)', () => {
  it('meta: exatamente 9 (6 antigos + 3 novos, ≥ 7), todos com corpo do elenco, sem boneco simples', () => {
    const r = medir(strasbourgMapa, strasbourg)
    expect(r.npcs).toBe(9)
    expect(r.npcs).toBeGreaterThanOrEqual(7)
    expect(r.nomes.npcs).toEqual(IDS)
    // (#21) Camille e Théo (storylets) entram depois dos 9 moradores com corpo, sem modelo próprio.
    expect(strasbourg.npcs.map(n => n.id)).toEqual([...IDS, 'camille', 'theo'])
    expect(strasbourg.npcs.filter(n => n.modelo).map(n => n.id)).toEqual(IDS)
    // os outros eixos não mudam: 13 fios da main, 3 ruas, 0 conversa livre
    expect(r.missoes).toBe(13)
    expect(r.ruas).toBe(3)
    expect(r.conversa).toBe(0)
    expect(strasbourg.fios!.length).toBe(13)
  })

  it('9 corpos distintos, cada um no elenco sob a mesma chave do id, adulto, .glb no acervo; ocioso em pé sem lugar e ≥ 3 gestos', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number; clipes: string[]; perfil: { ocioso: { gesto: string; dur: [number, number]; lugar?: unknown }[] }; gestos: Record<string, string[]> }>
    const comCorpo = strasbourg.npcs.filter(n => n.modelo)
    expect(comCorpo.map(n => n.id)).toEqual(IDS)
    expect(new Set(comCorpo.map(n => n.modelo)).size).toBe(9)
    for (const n of comCorpo) {
      const p = papeis[n.id]
      expect(p, n.id).toBeDefined()
      expect(p.modelo, n.id).toBe(n.modelo)
      expect(p.altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(p.altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
    for (const m of NOVOS) {
      const p = papeis[m.id]
      const oc = p.perfil.ocioso
      expect(new Set(oc.map(t => t.gesto)).size, m.id).toBeGreaterThanOrEqual(3)
      expect(oc.every(t => t.lugar === undefined), m.id).toBe(true)
      for (const t of oc) expect(p.gestos[t.gesto]?.length, `${m.id} ${t.gesto}`).toBeGreaterThan(0)
      // clipes compatíveis com o esqueleto: feminino anim/mulher; masculino os pacotes do herói
      if (m.id === 'etienne') expect(p.clipes).toEqual(expect.arrayContaining(['anim/heroi', 'anim/homem']))
      else expect(p.clipes).toContain('anim/mulher')
      expect(Math.max(...oc.map(t => t.dur[1])), m.id).toBeLessThanOrEqual(10)
    }
  })

  it('os 6 antigos seguem intactos (posição, nó, flags, capítulos, modelo); os 3 novos entram em [6..8] como opcional', () => {
    expect(ROUX).toMatchObject({ at: { x: 6, z: 9.6 }, work: true, node: 'roux_oi', done: 'roux', modelo: 'fig_senhora' })
    expect(ROUX.capitulos).toHaveLength(15)
    expect(npc('henri')).toMatchObject({ at: { x: -17, z: 11.5 }, if: 'pista:strassburg', node: 'henri_oi', done: 'henri:c1', modelo: 'base_old' })
    expect(npc('henri').capitulos).toHaveLength(10)
    expect(npc('joris')).toMatchObject({ id: 'joris', who: 'joris', node: 'joris_str', done: 'joris:str-c1', if: ['henri:rdv', 'dia:sab'], at: { x: 10, z: 6 }, color: '#2f2f2f', modelo: 'joris' })
    expect(npc('joris').capitulos).toHaveLength(3)
    expect(npc('mathis')).toMatchObject({ at: { x: 26, z: 8 }, node: 'mathis_winstub', done: 'mathis:winstub', modelo: 'fig_trabalhador', opcional: true })
    expect(npc('mathis').capitulos).toHaveLength(2)
    expect(npc('lucie')).toMatchObject({ at: { x: 18, z: 10.5 }, work: true, node: 'lucie_oi', done: 'lucie:c1', modelo: 'player_f', opcional: true })
    expect(npc('lucie').capitulos).toHaveLength(5)
    expect(npc('bastien')).toMatchObject({ at: { x: -5, z: -18 }, node: 'bastien_oi', done: 'bastien:c1', modelo: 'base_m', opcional: true })
    expect(npc('bastien').capitulos).toHaveLength(5)
    NOVOS.forEach((m, i) => {
      const n = strasbourg.npcs[6 + i]
      expect(n.id).toBe(m.id)
      expect(n).toMatchObject({ at: m.at, node: m.node, done: m.done, modelo: m.modelo, opcional: true })
      expect(n.if).toBeUndefined()
      expect(n.curriculo?.length).toBeGreaterThan(0)
      expect(strasbourg.speakers[m.id]).toBe(m.nome)
      expect(strasbourg.memoria).toContain(`${m.id}:`)
    })
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: chão livre (folga 0,8 m), a pé desde start, fora da reta start→Roux e do gargalo da Rue Mercière, > 4 m dos pontos ocupados', (_id, m) => {
    const p = npc(m.id).at
    expect(p).toEqual(m.at)
    expect(isBlocked(strasbourgMapa, p)).toBe(false)
    for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6]])
      expect(isBlocked(strasbourgMapa, { x: p.x + dx, z: p.z + dz }), `${dx},${dz}`).toBe(false)
    const start = strasbourgMapa.anchors.start
    const rota = walkingRoute(strasbourgMapa, start, p)
    expect(rota.length).toBeGreaterThan(0)
    expect(dist(rota[rota.length - 1], p)).toBeLessThan(0.01)
    expect(distSegmento(p, start, ROUX.at)).toBeGreaterThan(4)
    expect(p.x >= -4 && p.x <= 4 && p.z >= -14 && p.z <= 0).toBe(false)
    const ocupados: [string, Vec][] = [
      ['start', start],
      ...(strasbourgMapa.stations ?? []).map(s => [`estação ${s.id}`, s.at] as [string, Vec]),
      ...strasbourg.npcs.filter(n => n.id !== m.id).map(n => [n.id, n.at] as [string, Vec]),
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

  it('opcional: a seta e a dica seguem Roux → Estojo → Gare nos 3 níveis, mesmo com os 3 novos por perto', () => {
    const casos: [string[], Vec][] = [
      [[], ROUX.at],
      [['roux'], ESTOJO.at],
      [['roux', 'theo:ouviu'], ESTOJO.at],
      [['roux', 'theo:bis-concluido'], GARE.at],
    ]
    for (const n of LEVELS) for (const [flags, alvo] of casos) {
      const g = jogo(n, flags)
      for (const m of NOVOS) expect(capituloAtual(g.state, npc(m.id)), `${n} ${flags} ${m.id}`).toBeTruthy()
      expect(objectivePos(g), `${n} ${flags}`).toEqual(alvo)
    }
    const fim = jogo('A1', ['roux', 'theo:bis-concluido'])
    expect(hint(fim)).toBe('Missões desta cidade concluídas! Passeie ou vá à estação de trem.')
    expect(hint(jogo('A1', ['roux']))).toBe('Explore: Estojo de acordeão · Théo')
    // chegar perto abre a cena de cada um (visita direta, sem a carta do Joris)
    for (const n of LEVELS) for (const m of NOVOS) {
      const g = jogo(n)
      abrir(g, m.at)
      expect(g.state.node, `${n} ${m.id}`).toBe(m.node)
    }
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: aparece no painel (carimbos/chamados/marcasDoMapa) sem virar objetivo', (_id, m) => {
    const g = jogo('A1') // A1 tem seta (marker): o desconhecido aparece como "?"
    const cm = carimbos(g).find(c => c.id === m.id)!
    expect(cm).toBeTruthy()
    expect(cm.total).toBeGreaterThanOrEqual(1)
    expect(cm.feitos).toBe(0)
    expect(cm.conhecido).toBe(false)
    g.state.player = { x: m.at.x, z: m.at.z + 3 }
    const ch = chamados(g, 3).find(c => c.id === m.id)
    expect(ch).toBeTruthy()
    expect(ch!.novo).toBe(true)
    expect(marcasDoMapa(g).some(mk => mk.nome === m.nome && mk.tipo === 'novo')).toBe(true)
    g.state.flags.push(m.done)
    expect(carimbos(g).find(c => c.id === m.id)!.conhecido).toBe(true)
    expect(marcasDoMapa(g).some(mk => mk.nome === m.nome && (mk.tipo === 'morador' || mk.tipo === 'aberto'))).toBe(true)
    expect(objectivePos(g)).toEqual(ROUX.at)
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: paridade A1/A2/B1, erro plausível no índice 0 reformulando, curiosidade, saída fechar com rewardOnce', (_id, m) => {
    const ids = Object.keys(m.dialog.A1).sort()
    expect(ids).toEqual([m.node])
    for (const n of LEVELS) {
      expect(Object.keys(m.dialog[n]).sort()).toEqual(ids)
      const no = m.dialog[n][m.node]
      expect(strasbourg.dialog[n][m.node]).toBe(no)
      expect(no.curriculo?.length).toBeGreaterThan(0)
      expect(no.choices[0].ok, n).toBe(false)
      expect(no.choices[0].set, n).toBeUndefined()
      expect(no.choices[0].effect, n).toBeUndefined()
      expect(no.choices.some(c => c.ok && c.info), n).toBe(true)
      const certa = no.choices.find(c => c.ok && !c.info)!
      // o erro reformula com a forma certa na boca do morador (nunca só "errado")
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).map(l => l.de).join(' ')
        expect(boca, `${n} ${c.de} → ${boca}`).toContain(m.formaCerta)
      }
      expect(certa.producoes!.length, n).toBeGreaterThanOrEqual(3)
      expect(certa.effect, n).toBe('fechar')
      expect(certa.set, n).toContain(m.done)
      expect(certa.rewardOnce, n).toBe(`${m.done}:xp`)
      expect(certa.reward, n).toEqual({ xp: 10, friend: m.nome, stat: { cultura: 1 } })
      expect(no.choices.some(c => c.effect === 'fim'), n).toBe(false)
    }
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: progressão real A1→A2→B1, sem cópia literal entre níveis (falas, info, escolhas, produções)', (_id, m) => {
    const de = (n: Level) => m.dialog[n][m.node]
    const certas = LEVELS.map(n => de(n).choices.find(c => c.ok && !c.info)!.de)
    expect(new Set(certas).size).toBe(3)
    const infos = LEVELS.map(n => de(n).choices.find(c => c.ok && c.info)!.de)
    expect(new Set(infos).size).toBe(3)
    const erradas = LEVELS.map(n => de(n).choices[0].de)
    expect(new Set(erradas).size).toBe(3)
    const prods = LEVELS.map(n => JSON.stringify(de(n).choices.find(c => c.ok && !c.info)!.producoes))
    expect(new Set(prods).size).toBe(3)
    // nenhuma fala do morador é literalmente igual entre dois níveis
    for (let i = 0; i < de('A1').lines.length; i++) {
      const a = de('A1').lines[i].de, b = de('A2').lines[i].de, c = de('B1').lines[i].de
      expect(new Set([a, b, c]).size, `linha ${i}`).toBe(3)
    }
    // a resposta da curiosidade não repete uma fala já exibida no nó
    for (const n of LEVELS) {
      const no = de(n)
      const falas = new Set(no.lines.map(l => l.de))
      const info = no.choices.find(c => c.ok && c.info)!
      for (const r of info.reply ?? []) expect(falas.has(r.de), `${n} info repete fala`).toBe(false)
    }
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: sayFree com produção própria nos 3 níveis, sem escuta falsa; a errada não conclui no clique cego', (_id, m) => {
    for (const n of LEVELS) {
      const certa = m.dialog[n][m.node].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = jogo(n)
        abrir(g, m.at)
        expect(g.state.node).toBe(m.node)
        const antes = g.state.evidence.length
        const escolha = sayFree(g, p)
        expect(escolha, `${n} "${p}"`).not.toBeNull()
        expect(escolha!.ok, `${n} "${p}"`).toBe(true)
        const novas = g.state.evidence.slice(antes)
        expect(novas.some(e => e.skill === 'escuta'), `${n} "${p}" não é escuta`).toBe(false)
        if (novas[novas.length - 1]?.producaoPropria) livres.push(p)
        expect(g.state.flags).toContain(m.done)
      }
      expect(livres.length, `${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      // o turista do primeiro botão erra sem gravar a flag
      const g = jogo(n)
      abrir(g, m.at)
      expect(visibleChoices(g)[0].ok).toBe(false)
    }
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: norte curricular por palavra inteira em CADA nível (A1/A2/B1) contra mission/260:fr.ts', (_id, m) => {
    const erros: string[] = []
    for (const n of LEVELS) {
      const no = strasbourg.dialog[n][m.node]
      expect(no.curriculo?.length).toBeGreaterThan(0)
      const texto = textoDoNo(m.node, n)
      for (const id of no.curriculo ?? []) {
        const it = POR_ID.get(id)
        if (!it) { erros.push(`${n}: id fora do fixture: ${id}`); continue }
        const frags = fragmentosDoItem(it)
        if (frags.length && !frags.some(f => contem(texto, f))) erros.push(`${n}/${m.node}: ${id} sem forma neste nível`)
      }
    }
    expect(erros).toEqual([])
    // o morador declara os mesmos itens que a cena
    expect(npc(m.id).curriculo).toEqual(strasbourg.dialog.A1[m.node].curriculo)
  })

  it('consequências nos dois sentidos: ciclo Odile→Colette→Étienne→Odile + flags existentes; nada de mathis:winstub nos novos', () => {
    const ciclo: [string, string, string][] = [
      ['odile:conseil', 'odile_pharmacie', 'colette_marche'],
      ['colette:pommes', 'colette_marche', 'etienne_quai'],
      ['etienne:rencontre', 'etienne_quai', 'odile_pharmacie'],
    ]
    for (const n of LEVELS) {
      for (const [flag, autor, lembra] of ciclo) {
        expect(reagem(flag, n), `${n} ${flag}`).toContain(lembra)
        expect(reagem(flag, n), `${n} ${flag} não é só o autor`).not.toEqual([autor])
      }
      // cada novo lembra uma flag existente de Strasbourg
      expect(reagem('pista:henri', n)).toContain('odile_pharmacie')
      expect(reagem('horloge:placa', n)).toContain('colette_marche')
      expect(reagem('theo:bis-tocou-alegre', n)).toContain('etienne_quai')
      // invariante crítico: os novos NÃO reagem a mathis:winstub (a asserção exata do teste #453 segue válida)
      for (const m of NOVOS) expect(reagem('mathis:winstub', n)).not.toContain(m.node)
      expect(reagem('mathis:winstub', n).sort()).toEqual(['henri_c2', 'henri_metier', 'roux_oi'])
      // a última linha da Roux continua sendo o eco do Mathis
      const roux = strasbourg.dialog[n].roux_oi.lines
      expect(roux[roux.length - 1].if).toBe('mathis:winstub')
    }
  })

  it('com as flags, a linha condicional aparece; sem elas, não (os 3 novos, nos 3 níveis)', () => {
    const casos: [string, string, string][] = [
      ['odile', 'pista:henri', 'Henri'],
      ['odile', 'etienne:rencontre', 'Étienne'],
      ['colette', 'horloge:placa', 'horloge'],
      ['colette', 'odile:conseil', 'Odile'],
      ['etienne', 'theo:bis-tocou-alegre', 'accordéon'],
      ['etienne', 'colette:pommes', 'pommes'],
    ]
    for (const n of LEVELS) for (const [id, flag, trecho] of casos) {
      const m = NOVOS.find(x => x.id === id)!
      const g = jogo(n, [flag])
      abrir(g, m.at)
      expect(g.state.shown.map(l => l.de).join(' '), `${n} ${id} ${flag}`).toContain(trecho)
      const g0 = jogo(n)
      abrir(g0, m.at)
      expect(g0.state.shown.map(l => l.de).join(' '), `${n} ${id} sem ${flag}`).not.toContain(trecho)
    }
  })
})

// Revisão adversarial #516 (t2 da #502): cada achado da revisão vira uma trava aqui.
describe('Revisão #516: regressões dos 3 moradores novos de Strasbourg', () => {
  const certa = (no: string, n: Level) => strasbourg.dialog[n][no].choices.find(c => c.ok && !c.info)!
  const errada = (no: string, n: Level) => strasbourg.dialog[n][no].choices[0]
  const falar = (m: (typeof NOVOS)[number], n: Level, texto: string) => {
    const g = jogo(n)
    abrir(g, m.at)
    expect(g.state.node).toBe(m.node)
    return { g, c: sayFree(g, texto) }
  }

  // Achado 1 (sayFree): « J’ai mal à la tête », « Je voudrais un kilo de pommes » e « Je viens de Fribourg » digitados
  // fora das `producoes` caíam na escolha ERRADA (o matchChoice descarta « à », tem « mal » como stopword e desempata
  // para o índice 0). Agora a errada é o par mínimo da certa (+ interjeição na Odile/Colette).
  const CERTAS: Record<string, string[]> = {
    odile: ['J’ai mal à la tête', 'j ai mal a la tete', 'Oui, j’ai mal à la tête', 'Oui, je suis malade, j’ai mal à la tête', 'J’ai mal à la tête, merci', 'Oui, je prends le médicament, merci beaucoup'],
    colette: ['Un kilo de pommes', 'un kilo de pommes s il vous plait', 'Je voudrais un kilo de pommes, merci', 'Je prends un kilo de pommes', 'Un kilo de pommes, s’il vous plaît, merci'],
    etienne: ['Je viens de Fribourg', 'je viens de fribourg', 'Salut, je viens de Fribourg', 'Je viens de Fribourg, et toi ?', 'Je viens d’Allemagne, de Fribourg'],
  }
  const ERRADAS: Record<string, string[]> = {
    odile: ['J’ai mal à ma tête', 'Aïe, j’ai mal à ma tête, merci'],
    colette: ['Un kilo des pommes', 'Je voudrais un kilo des pommes', 'Je voudrais un kilo des pommes, s’il vous plaît'],
    etienne: ['Je viens à Fribourg', 'Je viens à Fribourg, salut'],
  }

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: variantes naturais certas nunca caem na errada (e as do A1 concluem)', (_id, m) => {
    for (const n of LEVELS) for (const t of CERTAS[m.id]) {
      const { g, c } = falar(m, n, t)
      if (c) {
        expect(c.ok, `${n} "${t}" caiu em "${c.de}"`).toBe(true)
        if (!c.info) expect(g.state.flags).toContain(m.done)
      } else expect(n, `${n} "${t}" não reconhecida`).not.toBe('A1')
    }
  })

  it.each(NOVOS.map(m => [m.id, m] as const))('%s: digitar o erro plausível cai em ok:false, sem flag e sem fechar', (_id, m) => {
    for (const n of LEVELS) for (const t of ERRADAS[m.id]) {
      const { g, c } = falar(m, n, t)
      expect(c?.ok ?? false, `${n} "${t}" foi aceito como certo`).toBe(false)
      expect(g.state.flags).not.toContain(m.done)
      expect(g.state.phase, `${n} "${t}"`).toBe('dialogo')
    }
  })

  it('a errada é o par mínimo da certa (mesmo resto da frase; só troca la/ma, de/des, de/à)', () => {
    const tira = (t: string) => t.replace(/^(Aïe ! |Euh… )/, '')
    for (const n of LEVELS) {
      expect(tira(errada('odile_pharmacie', n).de).replace('à ma tête', 'à la tête')).toBe(certa('odile_pharmacie', n).de)
      expect(tira(errada('colette_marche', n).de).replace(/^je/, 'Je').replace(/^un/, 'Un').replace('kilo des', 'kilo de')).toBe(certa('colette_marche', n).de)
      expect(errada('etienne_quai', n).de.replace('viens à', 'viens de')).toBe(certa('etienne_quai', n).de)
    }
  })

  // Achado 2 (ordem/pedagogia): a Odile receitava « Prenez ce médicament » ANTES de perguntar o sintoma, e o eco do
  // Étienne vinha depois da pergunta (com a flag, a cena terminava num eco em vez da pergunta respondida pela escolha).
  it('cada cena termina sem linha condicional; Odile pergunta o sintoma e só então orienta « prenez ce médicament »', () => {
    for (const n of LEVELS) {
      for (const m of NOVOS) {
        const ls = strasbourg.dialog[n][m.node].lines
        const ultimaCond = ls.map(l => !!l.if).lastIndexOf(true)
        expect(ls.slice(ultimaCond + 1).length, `${n} ${m.id}`).toBeGreaterThanOrEqual(2)
      }
      const ls = strasbourg.dialog[n].odile_pharmacie.lines
      expect(ls.at(-2)!.de).toMatch(/Vous avez mal à la tête/)
      expect(ls.at(-1)!.de).toMatch(/prenez ce médicament/)
      expect(ls.slice(0, -1).some(l => /prenez ce médicament/i.test(l.de))).toBe(false)
    }
  })

  // Achado 3 (cânone): `pista:henri` = o herói entregou ao Henri a carta do Joris; o eco da Odile inventava uma ida do
  // Henri à farmácia sem a carta. E o eco de `etienne:rencontre` perguntava ao herói se o Étienne « va bien ».
  it('ecos da Odile dizem o que a flag significa: a carta (pista:henri) e Fribourg (etienne:rencontre)', () => {
    for (const n of LEVELS) {
      const ls = strasbourg.dialog[n].odile_pharmacie.lines
      expect(ls.find(l => l.if === 'pista:henri')!.de, n).toMatch(/lettre/)
      const eco = ls.find(l => l.if === 'etienne:rencontre')!.de
      expect(eco, n).toMatch(/Fribourg/)
      expect(eco, n).not.toMatch(/va bien|gentil/)
    }
  })

  // Achado 4 (info repetida): no B1 a curiosidade da cruz verde repetia a « pharmacie de garde » já dita no nó.
  it('a curiosidade da cruz verde traz informação nova (não repete a pharmacie de garde) e A1 não é tautologia', () => {
    for (const n of LEVELS) {
      const info = strasbourg.dialog[n].odile_pharmacie.choices.find(c => c.info)!.reply!.map(l => l.de).join(' ')
      expect(info, n).not.toMatch(/de garde/)
      expect(info, n).toMatch(/signe des pharmacies/)
    }
  })

  // Achado 5 (verossimilhança): a feirante de frutas oferecia café e copo d’água, e « Un verre d’eau, merci » era uma
  // produção que gravava `colette:pommes`; a resposta do A2 entregava « une pomme » que ninguém pediu.
  it('Colette vende frutas: nada de café/água na banca; toda produção pede maçã; a resposta entrega o que foi pedido', () => {
    for (const n of LEVELS) {
      const no = strasbourg.dialog[n].colette_marche
      const tudo = [...no.lines, ...no.choices.flatMap(c => [c, ...(c.reply ?? [])])].map(l => l.de).join(' ')
      expect(tudo, n).not.toMatch(/café|verre d’eau/)
      const c = certa('colette_marche', n)
      for (const p of c.producoes!) expect(p, n).toMatch(/kilo|pomme/)
      const resp = c.reply!.map(l => l.de).join(' ')
      if (/pour la route/.test(c.de)) expect(resp, n).toMatch(/pour la route/)
      if (/pour la semaine/.test(c.de)) expect(resp, n).toMatch(/pour la semaine/)
    }
  })

  // Achado 6 (cânone do herói): a certa do B1 dava ao herói uma irmã morando em Strasbourg (« ma sœur habite ici aussi,
  // comme toi ») e uma produção dizia « je viens de Fribourg, comme toi » (o Étienne vem de Colmar).
  it('Étienne não inventa família nem origem para o herói', () => {
    for (const n of LEVELS) {
      const c = certa('etienne_quai', n)
      for (const t of [c.de, ...c.producoes!]) {
        expect(t, n).not.toMatch(/\bma sœur\b|\bmon frère\b|\bmes parents\b/i)
        expect(t, n).not.toMatch(/Fribourg[^.]*comme toi/)
      }
    }
  })

  // Achado 7 (fato): a universidade nasce do gymnase de 1538 (vira universidade em 1621): « existe depuis 1538 » era
  // impreciso; e « Pourquoi l’université est-elle si vieille ? » era pergunta sem sentido.
  it('Étienne: 1538 é o começo da história da universidade, não « existe depuis 1538 »', () => {
    for (const n of LEVELS) {
      const info = strasbourg.dialog[n].etienne_quai.choices.find(c => c.info)!
      const r = info.reply!.map(l => l.de).join(' ')
      expect(r, n).toMatch(/histoire commence en 1538/)
      expect(r, n).not.toMatch(/existe depuis 1538/)
      expect(info.de, n).not.toMatch(/si vieille/)
    }
  })

  // Pedido da revisão: caminhar de verdade (walkTo + step) desde anchors.start até abrir cada cena, sem teleporte.
  it.each(NOVOS.map(m => [m.id, m] as const))('%s: a pé desde anchors.start (walkTo + step) abre a cena, nos 3 níveis', (_id, m) => {
    for (const n of LEVELS) {
      const g = jogo(n, ['roux', 'theo:bis-concluido'])
      g.state.player = { ...strasbourgMapa.anchors.start }
      const outros: string[] = []
      let salto = 0
      for (let i = 0; i < 6000 && g.state.node !== m.node; i++) {
        if (g.state.phase === 'dialogo') { outros.push(g.state.node ?? '?'); g.state.phase = 'explorar'; g.state.node = null; g.state.target = null }
        if (!g.state.target) walkTo(g, m.at)
        const antes = { ...g.state.player }
        step(g, 0.05)
        salto = Math.max(salto, dist(antes, g.state.player))
      }
      expect(salto, `${n} ${m.id}: teleporte`).toBeLessThan(0.5)
      expect(outros, `${n} ${m.id}: cenas no caminho`).toEqual([])
      expect(g.state.node, `${n} ${m.id} (atravessou: ${outros.join(', ')})`).toBe(m.node)
      expect(dist(g.state.player, m.at)).toBeLessThan(4)
    }
  })
})
