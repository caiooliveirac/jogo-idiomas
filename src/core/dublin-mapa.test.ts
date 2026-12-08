// Testes estruturais e de caminhabilidade do mapa, interiores, estação e multidão de Dublin (missão #674, t2).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dublinInteriors } from '../content/dublin-interiores.ts'
import { dublinMapa, ESTACAO_VISUAL_DUBLIN, MARCOS_DUBLIN, PAVILHAO_DUBLIN } from '../content/dublin-mapa.ts'
import { dublin } from '../content/dublin.ts'
import { FIGURANTES_DUBLIN, multidaoDublin } from '../content/multidao-dublin.ts'
import { furnishings } from './ambiente.ts'
import { casario, casasComuns } from './casario.ts'
import { buildingSolids, sideAngle, type Solid } from './entrada.ts'
import { escala } from './escala.ts'
import { giroEstacao, PAVILHOES } from './estacoes.ts'
import { validateInteriorDef } from './interiores.ts'
import { dist, isBlocked, moveToward, walkingRoute, type MapData } from './map.ts'
import { multidao } from './multidao.ts'
import { planejarOndasCidade } from './ondas-carga.ts'
import { validarRuas } from './ruas.ts'
import type { Vec } from './types.ts'
import { validateContentPurity } from './validar-conteudo.ts'

const R = escala.adulto.raioColisao

const NPCS_DUBLIN = [
  'ciaran', 'aoife', 'niamh', 'padraig', 'maeve', 'declan', 'orla',
  'seamus', 'fiona', 'ronan', 'siobhan', 'eoin', 'aisling', 'colin',
] as const

const LOCAIS_DUBLIN = [
  'connollyStation', 'mooreStreet', 'hapennyBridge', 'templeBar',
  'trinityCollege', 'graftonStreet', 'georgesArcade', 'stStephensGreen',
  'merrionSquare', 'dublinCastle', 'christChurch',
  'guinnessStorehouse', 'samuelBeckettBridge',
] as const

/** Mapa de Dublin com o sólido do pavilhão da Connolly Station já ativo (como ficará após t5). */
function mapaComPavilhao(): MapData {
  const p = PAVILHAO_DUBLIN
  const sol: Solid = { x: p.centro.x, z: p.centro.z, w: p.w, d: p.d, bottom: 0, top: p.topo }
  return { ...dublinMapa, extraSolids: [...(dublinMapa.extraSolids ?? []), sol] }
}

const toca = (a: { x: number; z: number; w: number; d: number }, b: { x: number; z: number; w: number; d: number }) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2

const dentro = (p: Vec, s: { x: number; z: number; w: number; d: number }, folga = 0) =>
  Math.abs(p.x - s.x) < s.w / 2 + folga && Math.abs(p.z - s.z) < s.d / 2 + folga

describe('mapa de Dublin (recorte espacial, ruas, Liffey, portas e caminhabilidade)', () => {
  const mapa = mapaComPavilhao()

  it('recorte compacto e denso (~120 × 125 m = 15.000 m²) com >= 4 ruas nomeadas reais válidas', () => {
    const b = dublinMapa.bounds
    const w = b.maxX - b.minX
    const d = b.maxZ - b.minZ
    expect(w).toBe(120)
    expect(d).toBe(125)
    expect(w * d).toBe(15_000)
    expect(dublinMapa.ruas?.length ?? 0).toBeGreaterThanOrEqual(4)
    expect(validarRuas(dublinMapa)).toEqual([])
    expect(validarRuas(mapa)).toEqual([])
  })

  it('Rio Liffey bloqueia a travessia fora das pontes; Ha\'penny Bridge e Samuel Beckett Bridge são 100% transitáveis a pé', () => {
    // Margens do Liffey nos 3 trechos de canal (oeste, centro-leste e leste/Docklands) são água bloqueada
    expect(dublinMapa.canais).toHaveLength(3)
    for (const c of dublinMapa.canais!) {
      expect(c.w, `canal (${c.x},${c.z}) deve manter w > d para muretas L-O`).toBeGreaterThan(c.d)
    }
    expect(isBlocked(mapa, { x: -20, z: 0 })).toBe(true)
    expect(isBlocked(mapa, { x: 20, z: 0 })).toBe(true)
    expect(isBlocked(mapa, { x: 55, z: 0 })).toBe(true)

    // Ha'penny Bridge (x = 0): guarda-corpos bloqueiam, centro livre
    expect(isBlocked(mapa, { x: -2.85, z: 0 })).toBe(true)
    expect(isBlocked(mapa, { x: 2.85, z: 0 })).toBe(true)
    for (let z = -8; z <= 8; z += 1) {
      expect(isBlocked(mapa, { x: 0, z }), `centro da Ha'penny Bridge em z=${z}`).toBe(false)
    }
    const travessia = walkingRoute(mapa, { x: 0, z: -10 }, { x: 0, z: 10 })
    expect(travessia.length).toBeGreaterThan(0)
    expect(dist(travessia[travessia.length - 1], { x: 0, z: 10 })).toBeLessThan(1e-6)

    // Samuel Beckett Bridge (x = 46.5): guarda-corpos bloqueiam, centro livre
    expect(isBlocked(mapa, { x: 43.65, z: 0 })).toBe(true)
    expect(isBlocked(mapa, { x: 49.35, z: 0 })).toBe(true)
    for (let z = -8; z <= 8; z += 1) {
      expect(isBlocked(mapa, { x: 46.5, z }), `centro da Samuel Beckett Bridge em z=${z}`).toBe(false)
    }
    const travessiaBeckett = walkingRoute(mapa, { x: 46.5, z: -10 }, { x: 46.5, z: 10 })
    expect(travessiaBeckett.length).toBeGreaterThan(0)
    expect(dist(travessiaBeckett[travessiaBeckett.length - 1], { x: 46.5, z: 10 })).toBeLessThan(1e-6)
  })

  it('todos os 3 interiores passam em validateInteriorDef com NPCs canônicos aoife, orla e seamus', () => {
    expect(dublinInteriors).toHaveLength(3)
    expect(dublinInteriors.map(i => i.id)).toEqual([
      'dublin-pub-temple-bar',
      'dublin-arcade-antiquario',
      'dublin-merrion-livraria',
    ])
    expect(dublinInteriors.flatMap(i => i.npcs.map(n => n.id))).toEqual(['aoife', 'orla', 'seamus'])
    for (const def of dublinInteriors) {
      const res = validateInteriorDef(def, mapa)
      expect(res.errors, def.id).toEqual([])
      expect(res.ok, def.id).toBe(true)
    }
  })

  it('as 3 portas com entry são transitáveis pelo critério de scripts/escala.mjs', () => {
    const entradas = dublinMapa.boxes.filter(b => b.entry)
    expect(entradas).toHaveLength(3)
    for (const b of entradas) {
      const angle = sideAngle[b.entry!]
      const outward = { x: Math.sin(angle), z: Math.cos(angle) }
      const edge = (b.entry === 'north' || b.entry === 'south' ? b.d : b.w) / 2
      const at = (offset: number) => ({ x: b.x + outward.x * (edge + offset), z: b.z + outward.z * (edge + offset) })
      let pos = at(1.2)
      const inside = at(-1.0)
      for (let i = 0; i < 75; i++) pos = moveToward(mapa, pos, inside, 0.05)
      expect(dist(pos, inside), `entrada ${b.name}`).toBeLessThan(0.01)
      expect(isBlocked(mapa, pos), `posição interna ${b.name}`).toBe(false)
    }
  })

  it('todas as 14 âncoras de NPCs e todos os locais funcionais são livres e alcançáveis de start e de Connolly Station', () => {
    const start = dublinMapa.anchors.start
    const connolly = dublinMapa.stations![0].at
    expect(isBlocked(mapa, start)).toBe(false)
    expect(isBlocked(mapa, connolly)).toBe(false)

    const checarRota = (de: Vec, para: Vec, rotulo: string) => {
      const rota = walkingRoute(mapa, de, para)
      expect(rota.length, `${rotulo} rota vazia`).toBeGreaterThan(0)
      expect(dist(rota[rota.length - 1], para), rotulo).toBeLessThan(1e-6)
    }

    checarRota(start, connolly, 'start → Connolly Station')

    for (const id of LOCAIS_DUBLIN) {
      const p = dublinMapa.anchors[id]
      expect(p, `âncora de local ${id}`).toBeDefined()
      expect(isBlocked(mapa, p!), `local ${id} bloqueado`).toBe(false)
      checarRota(start, p!, `start → ${id}`)
      checarRota(connolly, p!, `Connolly → ${id}`)
    }

    for (const npc of NPCS_DUBLIN) {
      const p = dublinMapa.anchors[npc]
      expect(p, `âncora do NPC ${npc}`).toBeDefined()
      expect(isBlocked(mapa, p!), `NPC ${npc} bloqueado`).toBe(false)
      checarRota(start, p!, `start → NPC ${npc}`)
      checarRota(connolly, p!, `Connolly → NPC ${npc}`)
    }
  })

  it('PAVILHAO_DUBLIN cabe nos limites, respeita escala e não toca prédios, ruas, árvores, fontes nem âncoras', () => {
    const p = PAVILHAO_DUBLIN
    const sol = { x: p.centro.x, z: p.centro.z, w: p.w, d: p.d }
    const b = dublinMapa.bounds
    expect(sol.x - sol.w / 2).toBeGreaterThanOrEqual(b.minX)
    expect(sol.x + sol.w / 2).toBeLessThanOrEqual(b.maxX)
    expect(sol.z - sol.d / 2).toBeGreaterThanOrEqual(b.minZ)
    expect(sol.z + sol.d / 2).toBeLessThanOrEqual(b.maxZ)

    // Escala de prédio para herói de 1,74 m e assinatura distinta das 5 estações existentes
    expect(p.h / escala.adulto.altura).toBeGreaterThan(2.4)
    expect(p.h / escala.adulto.altura).toBeLessThan(4.0)
    expect(p.topo).toBeGreaterThanOrEqual(p.h)
    const chavesExistentes = Object.entries(PAVILHOES).filter(([id]) => id !== 'dublin').map(([, v]) => `${v.w}x${v.d}x${v.h}x${v.topo}`)
    expect(chavesExistentes).not.toContain(`${p.w}x${p.d}x${p.h}x${p.topo}`)

    // Frente aponta para o ponto da estação
    const st = dublinMapa.stations![0]
    expect(st.id).toBe('dublin')
    expect(st.label).toBe(ESTACAO_VISUAL_DUBLIN.letreiro)
    const dx = st.at.x - p.centro.x
    const dz = st.at.z - p.centro.z
    const eixo = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? '+x' : '-x') : (dz > 0 ? '+z' : '-z')
    expect(p.frente).toBe(eixo)
    expect(Number.isFinite(giroEstacao(p.frente))).toBe(true)

    // Zero colisão com caixas, móveis, canais, árvores, fontes, rótulos e âncoras
    const outros = [...dublinMapa.boxes.flatMap(buildingSolids), ...furnishings(dublinMapa)].filter(s => s.top > 0)
    for (const o of outros) expect(toca(sol, o), JSON.stringify(o)).toBe(false)
    for (const prop of dublinMapa.props) {
      if (prop.kind === 'arvore' || prop.kind === 'fonte') {
        expect(dentro(prop, sol, prop.r ?? 0.6), JSON.stringify(prop)).toBe(false)
      }
    }
    for (const [nome, pt] of Object.entries(dublinMapa.anchors)) {
      if (!pt || nome === 'lookAt') continue
      expect(dentro(pt, sol, R), `âncora ${nome}`).toBe(false)
    }
    for (const l of dublinMapa.labels) expect(dentro(l.at, sol), `rótulo ${l.text}`).toBe(false)
    for (const i of dublinInteriors) {
      expect(dentro(i.portal.at, sol, R), `portal ${i.id}`).toBe(false)
      expect(dentro(i.portal.returnAt, sol, R), `returnAt ${i.id}`).toBe(false)
    }
  })

  it('multidão de Dublin tem 3 figurantes leves em rotas livres atravessando o mapa', () => {
    expect(FIGURANTES_DUBLIN).toHaveLength(3)
    expect(FIGURANTES_DUBLIN.map(f => f.modelo)).toEqual(['fig_estudante', 'fig_senhora', 'fig_turista'])
    for (const fig of FIGURANTES_DUBLIN) {
      for (const pt of fig.rota) expect(isBlocked(mapa, pt), `${fig.id} (${pt.x},${pt.z})`).toBe(false)
      for (let i = 1; i < fig.rota.length; i++) {
        const r = walkingRoute(mapa, fig.rota[i - 1], fig.rota[i])
        expect(r.length).toBeGreaterThan(0)
        expect(dist(r[r.length - 1], fig.rota[i])).toBeLessThan(1e-6)
      }
    }
    for (const p of multidaoDublin.pontos) {
      expect(isBlocked(mapa, p.at), `ponto multidão ${p.id}`).toBe(false)
    }
    expect(multidaoDublin.teto).toBe(3)
    const diaUtil14h = new Date(2026, 11, 8, 14, 0, 0).getTime()
    const elencoHora = multidao(multidaoDublin, mapa, diaUtil14h)
    expect(elencoHora.length).toBeGreaterThanOrEqual(2)
    expect(elencoHora.length).toBeLessThanOrEqual(3)
  })

  it('módulos de conteúdo de Dublin respeitam a pureza estática de src/content/', () => {
    for (const arq of ['src/content/dublin-mapa.ts', 'src/content/dublin-interiores.ts', 'src/content/multidao-dublin.ts']) {
      const src = readFileSync(arq, 'utf8')
      expect(validateContentPurity(arq, src), arq).toEqual([])
    }
  })

  it('Guinness Storehouse e Samuel Beckett Bridge integrados nos mesmos 120 × 125 m sem sobreposição nem fachadas vazias', () => {
    const guinness = dublinMapa.boxes.find(b => b.name === 'Guinness Storehouse')
    const beckett = dublinMapa.boxes.find(b => b.name === 'Samuel Beckett Bridge')
    expect(guinness).toBeDefined()
    expect(beckett).toBeDefined()
    const b = dublinMapa.bounds
    for (const marco of [guinness!, beckett!]) {
      expect(marco.x - marco.w / 2).toBeGreaterThanOrEqual(b.minX)
      expect(marco.x + marco.w / 2).toBeLessThanOrEqual(b.maxX)
      expect(marco.z - marco.d / 2).toBeGreaterThanOrEqual(b.minZ)
      expect(marco.z + marco.d / 2).toBeLessThanOrEqual(b.maxZ)
      for (const outra of dublinMapa.boxes) {
        if (outra === marco) continue
        expect(toca(marco, outra), `${marco.name} × ${outra.name ?? outra.kind}`).toBe(false)
      }
    }
    // Fachada leste (+x) da Guinness Storehouse dá para chão caminhável amplo no eixo Liberties
    expect(guinness!.frente).toBe('+x')
    expect(isBlocked(mapa, { x: guinness!.x + guinness!.w / 2 + 2, z: guinness!.z })).toBe(false)
    // Catálogo dos 8 marcos aprovados consistente com boxes e ESTACAO_VISUAL_DUBLIN
    expect(MARCOS_DUBLIN).toHaveLength(8)
    for (const m of MARCOS_DUBLIN) {
      const anc = dublinMapa.anchors[m.ancora]
      expect(anc, m.id).toBeDefined()
      expect(isBlocked(mapa, anc!), `âncora ${m.ancora}`).toBe(false)
      if (m.origem === 'estacao') {
        expect(m.modeloAtivo).toBe(ESTACAO_VISUAL_DUBLIN.modelo ?? null)
      } else {
        const box = dublinMapa.boxes.find(x => x.name === m.nome)
        expect(box, m.nome).toBeDefined()
        expect(m.modeloAtivo).toBe(box!.modelo?.nome ?? null)
      }
      expect(m.status).toBe(m.modeloAtivo ? 'glb-declarado' : 'fallback-procedural-bloqueio-artistico')
    }
  })

  it('casario suporta kind "georgiana" com fallback limpo sem kitCasas e preenchimento coerente com kit futuro', () => {
    const comuns = casasComuns(dublinMapa)
    expect(comuns.length).toBeGreaterThanOrEqual(5)
    for (const c of comuns) {
      expect(c.kind).toBe('georgiana')
      expect(c.frente).toBeDefined()
      const f = c.frente!
      const diante = f === '+x' ? { x: c.x + c.w / 2 + 2, z: c.z }
        : f === '-x' ? { x: c.x - c.w / 2 - 2, z: c.z }
        : f === '+z' ? { x: c.x, z: c.z + c.d / 2 + 2 }
        : { x: c.x, z: c.z - c.d / 2 - 2 }
      expect(isBlocked(mapa, diante), `fachada georgiana em (${c.x},${c.z})`).toBe(false)
    }
    // Sem kitCasas declarado, nenhuma vaga é gerada (mantém casaGeorgiana como fallback)
    expect(casario(dublinMapa)).toEqual(dublinMapa.kitCasas?.length ? casario(dublinMapa) : [])
    // Com kit georgiano futuro, cada casa comum vira fileira sem vizinhos repetidos e sem tocar marcos nomeados
    const vagas = casario({ ...dublinMapa, kitCasas: ['dublin-casa1', 'dublin-casa2', 'dublin-casa3'] })
    expect(vagas.length).toBeGreaterThanOrEqual(comuns.length)
    expect(vagas.some(v => v.box.name)).toBe(false)
    for (const c of comuns) {
      const minhas = vagas.filter(v => v.box === c)
      expect(minhas.length).toBeGreaterThan(0)
      const esperado = c.frente === '+z' || c.frente === '-z' ? c.w : c.d
      expect(minhas.reduce((s, v) => s + v.largura, 0)).toBeCloseTo(esperado, 6)
      for (let i = 1; i < minhas.length; i++) expect(minhas[i].modelo).not.toBe(minhas[i - 1].modelo)
    }
  })

  it('planejarOndasCidade classifica Connolly Station na onda inicial e distribui marcos distantes sem bloquear boot', () => {
    const planoAtual = planejarOndasCidade(dublinMapa, dublin, {
      resolverModeloEstacao: () => ESTACAO_VISUAL_DUBLIN.modelo,
    })
    expect(planoAtual.pequeno).toBe(false)
    expect(planoAtual.estacao.get('dublin')).toBe('inicial')
    expect(planoAtual.npc.get('ciaran')).toBe('inicial')

    // Simulação com os 8 GLBs + kit georgiano: mantém boot inicial enxuto (Connolly + Ciarán + casario frontal)
    const porNome = new Map(MARCOS_DUBLIN.filter(m => m.origem === 'box').map(m => [m.nome, m.modeloEsperado]))
    const mapaComGlbs: MapData = {
      ...dublinMapa,
      kitCasas: ['dublin-casa1', 'dublin-casa2'],
      boxes: dublinMapa.boxes.map(box => (box.name && porNome.has(box.name)
        ? { ...box, modelo: { nome: porNome.get(box.name)!, giro: 0 } }
        : box)),
    }
    const planoGlb = planejarOndasCidade(mapaComGlbs, dublin, {
      resolverModeloEstacao: () => 'dublin-estacao',
    })
    expect(planoGlb.estacao.get('dublin')).toBe('inicial')
    expect(planoGlb.modelosPorOnda.inicial.has('dublin-estacao')).toBe(true)
    expect(planoGlb.porOnda.resto.length).toBeGreaterThanOrEqual(7)
  })
})
