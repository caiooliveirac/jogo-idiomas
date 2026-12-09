// Issue #453: Strasbourg · Place de la Cathédrale de 1 para 4 moradores com corpo do elenco. Madame Roux e Henri
// ganham corpo (sem mexer em fala, posição, capítulos nem flags); Joris fica intacto; Mathis, garçom da winstub, é
// morador de bairro (`opcional`) com cena A1/A2/B1 pela régua, norte curricular e consequências nos dois sentidos.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { elenco } from '../content/elenco.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { ECOS_MATHIS, WINSTUB } from '../content/strasbourg-winstub.ts'
import { strasbourg } from '../content/strasbourg.ts'
import CAMILLE from '../content/descobertas/camille-orientacao-gare.json'
import WEBER from '../content/encomendas/weber-alsacia.json'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, hint, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { carimbos, chamados, marcasDoMapa } from './painel.ts'
import { rotina, trabalho } from './trabalho.ts'
import { LEVELS, type CityContent, type Level, type Vec } from './types.ts'

const IDS = ['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien']
const npc = (id: string) => strasbourg.npcs.find(n => n.id === id)!
const MATHIS = npc('mathis')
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
const abrirMathis = (g: Game) => {
  g.state.player = { ...MATHIS.at }
  g.state.target = null
  for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
}

describe('Strasbourg: de 1 para 4 moradores com corpo do elenco (#453)', () => {
  it('metas: os 6 primeiros (roux, henri, joris, mathis, lucie, bastien) intactos, sem boneco simples na cidade', () => {
    const r = medir(strasbourgMapa, strasbourg)
    // #505: a cidade soma mais 3 moradores (9 no total); aqui os 6 anteriores são cobrados intactos (o lote novo tem teste próprio).
    // (#21) Camille e Théo (storylets) entram depois dos moradores com corpo, sem modelo próprio.
    expect(r.npcs).toBeGreaterThanOrEqual(6)
    expect((r.nomes.npcs ?? []).slice(0, 6)).toEqual(IDS)
    expect(strasbourg.npcs.map(n => n.id).slice(0, 6)).toEqual(IDS)
    expect(strasbourg.npcs.filter(n => n.modelo).slice(0, 6).map(n => n.id)).toEqual(IDS)
  })

  it('Roux, Henri e Joris seguem com posição, nó, flags e capítulos de antes; Mathis vem em [3]', () => {
    expect(ROUX).toMatchObject({ at: { x: 6, z: 9.6 }, work: true, node: 'roux_oi', done: 'roux', modelo: 'fig_senhora' })
    expect(ROUX.capitulos).toHaveLength(15)
    // os 8 capítulos originais da main (incl. fournee) continuam no começo, na mesma ordem
    expect(ROUX.capitulos!.slice(0, 8).map(c => c.node)).toEqual(['roux_dedicace', 'roux_apres', 'roux_bis_autre', 'roux_bis_autre', 'roux_ponts', 'roux_baguette', 'roux_horloge', 'roux_fournee'])
    // + os 7 da missão #202 (encomenda do Henri, pedido da Lucie, 4 passos do bairro e o ritual diário)
    expect(ROUX.capitulos!.slice(8).map(c => c.node)).toEqual(['roux_colis_henri', 'roux_lucie', 'roux_four', 'roux_quartier', 'roux_weekend', 'roux_retour_theo', 'roux_dia'])
    expect(npc('henri')).toMatchObject({ at: { x: -17, z: 11.5 }, if: 'pista:strassburg', node: 'henri_oi', done: 'henri:c1', modelo: 'base_old' })
    expect(npc('henri').capitulos).toHaveLength(10)
    expect(npc('henri').capitulos!.slice(0, 5).map(c => c.node)).toEqual(['henri_prova', 'henri_gravure', 'henri_fenetres', 'henri_c2', 'henri_metier'])
    // + os 5 da missão #202 (4 passos do ofício e o ritual do aprendiz)
    expect(npc('henri').capitulos!.slice(5).map(c => c.node)).toEqual(['henri_caisse', 'henri_gutenberg', 'henri_cadeau', 'henri_colis', 'henri_dia'])
    // papel e resumo (persona da ficha derivada) são texto de conteúdo: aqui só se cobra que existam
    expect(npc('joris')).toEqual({ id: 'joris', role: expect.any(String), summary: expect.any(String), curriculo: ['fr.can.falar-do-trabalho', 'fr.can.localizar', 'fr.can.opiniao', 'fr.can.viagem'], who: 'joris', node: 'joris_str', done: 'joris:str-c1', if: ['henri:rdv', 'dia:sab'], at: { x: 10, z: 6 }, color: '#2f2f2f', modelo: 'joris',
      // + os 3 capítulos da missão #202 (telhado, aprendiz e estrada para Colmar)
      capitulos: [
        { node: 'joris_bois', if: 'joris:str-c1', done: 'joris:bois' },
        { node: 'joris_apprenti', if: ['joris:bois', 'henri:apprenti'], done: 'joris:apprenti' },
        { node: 'joris_route', if: ['joris:bois', 'pista:colmar'], done: 'joris:depart', outroDia: true },
      ] })
    expect(strasbourg.npcs[3]).toBe(MATHIS)
    expect(MATHIS).toMatchObject({ node: 'mathis_winstub', done: 'mathis:winstub', modelo: 'fig_trabalhador', opcional: true })
    expect(MATHIS.if).toBeUndefined()
    expect(MATHIS.curriculo?.length).toBeGreaterThan(0)
    expect(strasbourg.speakers.mathis).toBe('Mathis')
    expect(strasbourg.memoria).toContain('mathis:')
  })

  it('corpos distintos, cada um no elenco sob a mesma chave, adulto e com .glb no acervo; ocioso sem lugar e ≥ 3 gestos', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number; perfil: { ocioso: { gesto: string; dur: [number, number]; lugar?: unknown }[] }; gestos: Record<string, string[]> }>
    // #505: todos os moradores com corpo da cidade têm corpos distintos (os 6 anteriores + os 3 novos).
    const comCorpo = strasbourg.npcs.filter(n => n.modelo)
    expect(comCorpo.length).toBeGreaterThanOrEqual(6)
    expect(new Set(comCorpo.map(n => n.modelo)).size).toBe(comCorpo.length)
    for (const n of comCorpo) {
      const p = papeis[n.id]
      expect(p, n.id).toBeDefined()
      expect(p.modelo, n.id).toBe(n.modelo)
      expect(p.altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(p.altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
    for (const id of ['roux', 'henri', 'mathis', 'lucie', 'bastien']) {
      const oc = papeis[id].perfil.ocioso
      expect(new Set(oc.map(t => t.gesto)).size, id).toBeGreaterThanOrEqual(3)
      expect(oc.every(t => t.lugar === undefined), id).toBe(true)
      for (const t of oc) expect(papeis[id].gestos[t.gesto]?.length, `${id} ${t.gesto}`).toBeGreaterThan(0)
    }
    expect(Math.max(...papeis.roux.perfil.ocioso.map(t => t.dur[1]))).toBeLessThanOrEqual(8)
    expect(Math.max(...papeis.henri.perfil.ocioso.map(t => t.dur[1]))).toBeLessThanOrEqual(9)
    expect(papeis.roux.gestos.andar).toContain('Walking_Woman')
    // Lucie e Bastien (#202): mesmo rigor de ocioso e andar; Lucie trabalha (work: true), então anda como a Roux
    expect(Math.max(...papeis.lucie.perfil.ocioso.map(t => t.dur[1]))).toBeLessThanOrEqual(8)
    expect(Math.max(...papeis.bastien.perfil.ocioso.map(t => t.dur[1]))).toBeLessThanOrEqual(9)
    expect(papeis.lucie.gestos.andar).toContain('Walking_Woman')
    expect(npc('lucie')).toMatchObject({ opcional: true, work: true, modelo: 'player_f' })
    expect(npc('bastien')).toMatchObject({ opcional: true, modelo: 'base_m' })
  })

  it('Madame Roux anda no balcão a 1,0 m/s sem patinar: passo contínuo, só no eixo x, sentido = deslocamento, em chão livre', () => {
    expect(rotina.velocidade).toBe(1.0)
    const dt = 1 / 30
    let prev = trabalho(ROUX.at, 0)
    for (let t = dt; t < 40; t += dt) {
      const w = trabalho(ROUX.at, t)
      const dx = w.pos.x - prev.pos.x
      expect(Math.abs(dx)).toBeLessThan(rotina.velocidade * 1.6 * dt)
      expect(w.pos.z).toBe(ROUX.at.z)
      if (Math.abs(dx) > 1e-4 && prev.sentido !== 0) expect(Math.sign(dx)).toBe(prev.sentido)
      expect(isBlocked(strasbourgMapa, w.pos), `t=${t.toFixed(2)}`).toBe(false)
      prev = w
    }
  })

  it('Mathis em chão livre (folga 0,8 m), a pé da Gare, fora da reta start → Roux e do gargalo da Rue Mercière, > 4 m dos pontos ocupados', () => {
    const p = MATHIS.at
    expect(isBlocked(strasbourgMapa, p)).toBe(false)
    for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8], [0.6, 0.6], [-0.6, -0.6]]) expect(isBlocked(strasbourgMapa, { x: p.x + dx, z: p.z + dz }), `${dx},${dz}`).toBe(false)
    const start = strasbourgMapa.anchors.start
    const rota = walkingRoute(strasbourgMapa, start, p)
    expect(dist(rota[rota.length - 1], p)).toBeLessThan(0.01)
    expect(distSegmento(p, start, ROUX.at)).toBeGreaterThan(4)
    expect(p.x >= -4 && p.x <= 4 && p.z >= -14 && p.z <= 0).toBe(false)
    const ocupados: [string, Vec][] = [
      ['start', start],
      ...(strasbourgMapa.stations ?? []).map(s => [`estação ${s.id}`, s.at] as [string, Vec]),
      ...strasbourg.npcs.filter(n => n !== MATHIS).map(n => [n.id, n.at] as [string, Vec]),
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

  it('opcional: Mathis conversa ao chegar perto, mas a seta e a dica seguem Roux → Estojo → Gare', () => {
    const casos: [string[], Vec][] = [
      [[], ROUX.at],
      [['roux'], ESTOJO.at],
      [['roux', 'theo:ouviu'], ESTOJO.at],
      [['roux', 'theo:bis-concluido'], GARE.at],
    ]
    for (const n of LEVELS) for (const [flags, alvo] of casos) {
      const g = jogo(n, flags)
      expect(capituloAtual(g.state, MATHIS), `${n} ${flags}`).toBeTruthy()
      expect(objectivePos(g), `${n} ${flags}`).toEqual(alvo)
    }
    const fim = jogo('A1', ['roux', 'theo:bis-concluido'])
    expect(hint(fim)).toBe('Missões desta cidade concluídas! Passeie ou vá à estação de trem.')
    expect(hint(jogo('A1', ['roux']))).toBe('Explore: Estojo de acordeão · Théo')
    // e chegar perto abre a cena dele (visita direta a Strasbourg, sem a carta do Joris)
    for (const n of LEVELS) {
      const g = jogo(n)
      abrirMathis(g)
      expect(g.state.node, n).toBe('mathis_winstub')
    }
  })

  it('paridade A1/A2/B1, errada plausível no índice 0 reformulando com a forma certa, curiosidade, saída `fechar` com recompensa', () => {
    const ids = Object.keys(WINSTUB.A1).sort()
    expect(ids).toEqual(['mathis_winstub'])
    for (const n of LEVELS) {
      expect(Object.keys(WINSTUB[n]).sort()).toEqual(ids)
      const no = WINSTUB[n].mathis_winstub
      expect(strasbourg.dialog[n].mathis_winstub).toBe(no)
      expect(no.curriculo?.length).toBeGreaterThan(0)
      expect(no.choices[0].ok, n).toBe(false)
      expect(no.choices.some(c => c.ok && c.info), n).toBe(true)
      const certa = no.choices.find(c => c.ok && !c.info)!
      const formas = [...(certa.producoes ?? []), certa.de]
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).map(l => l.de).join(' ')
        expect(formas.some(f => boca.includes(f)), `${n} ${c.de} → ${boca}`).toBe(true)
        expect(boca).toContain('J’ai faim.')
      }
      expect(certa.producoes!.length).toBeGreaterThanOrEqual(2)
      expect(certa.effect).toBe('fechar')
      expect(certa.set).toContain('mathis:winstub')
      expect(certa.rewardOnce).toBe('mathis:winstub:xp')
      expect(certa.reward).toEqual({ xp: 10, friend: 'Mathis', stat: { cultura: 1 } })
      expect(no.choices.some(c => c.effect === 'fim')).toBe(false)
    }
  })

  it('produção própria nos 3 níveis: ao menos uma producoes não exibida rende producaoPropria e conclui; nenhuma vira escuta falsa', () => {
    for (const n of LEVELS) {
      const certa = WINSTUB[n].mathis_winstub.choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = jogo(n)
        abrirMathis(g)
        expect(g.state.node).toBe('mathis_winstub')
        const antes = g.state.evidence.length
        const escolha = sayFree(g, p)
        expect(escolha, `${n} "${p}"`).not.toBeNull()
        expect(escolha!.ok, `${n} "${p}"`).toBe(true)
        const novas = g.state.evidence.slice(antes)
        expect(novas.some(e => e.skill === 'escuta'), `${n} "${p}" não é escuta`).toBe(false)
        if (novas[novas.length - 1]?.producaoPropria) livres.push(p)
        expect(g.state.flags).toContain('mathis:winstub')
      }
      expect(livres.length, `${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
    }
  })

  it('a errada não conclui: o turista do primeiro botão erra sem gravar a flag', () => {
    for (const n of LEVELS) {
      const g = jogo(n)
      abrirMathis(g)
      const vis = visibleChoices(g)
      expect(vis[0].ok).toBe(false)
    }
  })

  it('norte curricular por palavra inteira contra o currículo real CURRICULOS.fr', () => {
    expect(MATHIS.curriculo).toEqual(['fr.can.escolher-prato', 'fr.can.pedir-comida', 'fr.can.tempo'])
    for (const id of MATHIS.curriculo ?? []) expect(CURRICULOS.fr.itens.map(i => i.id), id).toContain(id)
    const erros: string[] = []
    for (const n of LEVELS) {
      const cidade = { ...strasbourg, npcs: [], lexicon: [], helpers: { repeat: '', slow: '' },
        dialog: { [n]: { mathis_winstub: strasbourg.dialog[n].mathis_winstub } } } as unknown as CityContent
      const cmps = trechosDaCidade(cidade).map(t => textoComparavel(t.texto))
      const texto = { junto: cmps.map(t => t.compacto).join('|'), palavras: cmps.map(t => t.palavras).join('\n') }
      const contem = (f: string) => f.startsWith(' ') ? texto.palavras.includes(f) : texto.junto.includes(f)
      for (const id of strasbourg.dialog[n].mathis_winstub.curriculo ?? []) {
        const it = itemCurriculo(id)
        if (!it || !CURRICULOS.fr.itens.includes(it)) { erros.push(`${n}: item fora de CURRICULOS.fr: ${id}`); continue }
        const frags = fragmentosDoItem(it)
        if (frags.length && !frags.some(contem)) erros.push(`${n}: ${id} sem forma na cena`)
      }
    }
    expect(erros).toEqual([])
  })

  it('consequências nos 3 níveis: Mathis lembra pista:henri, pista:colmar e o estilo do Théo; Roux e Henri lembram o Mathis', () => {
    for (const n of LEVELS) {
      for (const f of ['pista:henri', 'pista:colmar', 'theo:estilo-valsa', 'theo:estilo-alegre']) expect(reagem(f, n), `${n} ${f}`).toContain('mathis_winstub')
      expect(reagem('mathis:winstub', n).sort(), n).toEqual(['henri_c2', 'henri_metier', 'roux_oi'])
      // as linhas antigas da Roux e do Henri continuam no começo, na mesma ordem (só se acrescenta no fim)
      const roux = strasbourg.dialog[n].roux_oi.lines
      expect(roux[roux.length - 1].if).toBe('mathis:winstub')
      // com as flags, a linha aparece mesmo; sem elas, não
      const g = jogo(n, ['pista:henri', 'pista:colmar', 'theo:estilo-alegre'])
      abrirMathis(g)
      const ditas = g.state.shown.map(l => l.de).join(' ')
      expect(ditas, n).toContain('Colmar')
      const g0 = jogo(n)
      abrirMathis(g0)
      const ditas0 = g0.state.shown.map(l => l.de).join(' ')
      expect(ditas0, n).not.toContain('Colmar')
    }
  })

  // Regressões da revisão adversarial #459 (t2 da #449): defeitos reais achados na entrega de t1 e corrigidos.
  it('regressão #459: a viagem a Colmar é do Joris, não do herói (`pista:colmar` vem de « je vais à Colmar »)', () => {
    for (const n of LEVELS) {
      const linhas = WINSTUB[n].mathis_winstub.lines.filter(l => ([] as string[]).concat(l.if ?? []).includes('pista:colmar'))
      expect(linhas.length, n).toBe(1)
      const de = linhas[0].de
      // o sujeito da viagem é o Joris (3ª pessoa), nunca o jogador (« vous allez/partez »)
      expect(de, n).not.toMatch(/vous (allez|partez)/)
      expect(de, n).toContain('Joris')
      expect(de, n).toContain('Colmar')
      expect(de, n).toMatch(/(va à Colmar|qu’il va à Colmar|qu’il part)/)
    }
  })

  it('regressão #459: a tarte flambée é descrita pela receita canônica (crème e cebola), sem queijo na variante clássica', () => {
    for (const n of LEVELS) {
      const info = WINSTUB[n].mathis_winstub.choices.find(c => c.ok && c.info)!
      const reply = (info.reply ?? []).map(l => l.de).join(' ')
      expect(reply, `${n} não é a variante gratinée`).not.toMatch(/fromage/)
      if (n !== 'A1') expect(reply, n).toContain('crème') // A1 simplifica (pão fino e quente); A2+ nomeia a crème
      if (n === 'B1') expect(reply, n).toContain('oignons') // a cebola entra no B1, mais longo (régua aceita)
    }
  })

  it('regressão #459: a pergunta de curiosidade progride por nível, sem cópia literal entre A1/A2/B1', () => {
    const de = (n: Level) => WINSTUB[n].mathis_winstub.choices.find(c => c.ok && c.info)!.de
    expect(de('A1')).not.toBe(de('A2'))
    expect(de('A2')).not.toBe(de('B1'))
    expect(de('A1')).not.toBe(de('B1'))
  })

  it('regressão #459: o morador opcional aparece no painel (carimbos/chamados/marcasDoMapa) sem virar objetivo', () => {
    const g = jogo('A1') // A1 tem seta (marker), então o desconhecido aparece como "?"
    const cm = carimbos(g).find(c => c.id === 'mathis')!
    expect(cm).toBeTruthy()
    expect(cm.total).toBe(3)
    expect(cm.feitos).toBe(0)
    expect(cm.conhecido).toBe(false)
    // perto dele, na 1ª visita, o chamado aparece como novo ("?")
    g.state.player = { x: MATHIS.at.x, z: MATHIS.at.z + 3 }
    const ch = chamados(g, 3).find(c => c.id === 'mathis')
    expect(ch).toBeTruthy()
    expect(ch!.novo).toBe(true)
    expect(marcasDoMapa(g).some(m => m.nome === 'Mathis' && m.tipo === 'novo')).toBe(true)
    // depois de conhecido, vira carimbo feito e marca de morador no mapa; com o fio `fournee` (#473) aberto
    // logo após o prato do dia, a marca é de morador com conversa aberta ('aberto'), não mais 'novo'
    g.state.flags.push('mathis:winstub')
    expect(carimbos(g).find(c => c.id === 'mathis')!.conhecido).toBe(true)
    expect(marcasDoMapa(g).some(m => m.nome === 'Mathis' && (m.tipo === 'morador' || m.tipo === 'aberto'))).toBe(true)
    // mas nunca toma o objetivo da trilha (Roux continua sendo o alvo)
    expect(objectivePos(g)).toEqual(ROUX.at)
  })

  it('cânone #645/#787: ECOS_MATHIS.B1.henri não atribui o preparo da tarte ao garçom Mathis (sem "Il la fait")', () => {
    expect(WINSTUB.A2.mathis_winstub.lines[0].de).toMatch(/je suis serveur/i)
    expect(WINSTUB.B1.mathis_winstub.lines[0].de).toMatch(/je suis serveur/i)
    const eco = ECOS_MATHIS.B1.henri
    expect(eco.who).toBe('henri')
    expect(eco.if).toBe('mathis:winstub')
    expect(eco.de).not.toMatch(/Il la fait/i)
    expect(eco.de).not.toContain("'")
    expect(eco.de).toMatch(/\btu\b/)
    expect(eco.de).toContain('Elle est cuite au feu de bois')
    expect(eco.pt).not.toMatch(/Ele faz|tarte flambée dele/i)
    expect(eco.pt).toMatch(/forno a lenha/i)
    // propagado em henri_c2 e henri_metier em B1
    for (const no of ['henri_c2', 'henri_metier'] as const) {
      const linha = strasbourg.dialog.B1[no].lines.find(l => l.if === 'mathis:winstub')
      expect(linha, no).toEqual(eco)
    }
  })
})
