import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { world } from '../content/world.ts'
import { elenco, type Papel } from '../content/elenco.ts'
import { ESTACOES_VISUAIS } from '../content/estacoes.ts'
import type { MapData } from './map.ts'
import type { CityContent } from './types.ts'
import { candidatasIncrementais, planejarOndasCidade, priorizarPendentes, type ItemPendentePriorizavel, type OndaCarga } from './ondas-carga.ts'

function opcoesComElenco() {
  return {
    modelosHeroi: [elenco.heroi.modelo, ...elenco.heroi.clipes],
    resolverModeloEstacao: (id: string) => ESTACOES_VISUAIS[id]?.modelo,
    resolverModelosNpc: (n: CityContent['npcs'][number]) => {
      if (!n.modelo) return []
      const papel: Papel | undefined = (elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)
      const out = [papel?.modelo ?? n.modelo, ...(papel?.clipes ?? [])]
      if (n.objetoMao) out.push(n.objetoMao)
      return out
    },
  }
}

describe('ondas-carga: planejamento espacial determinístico e portável', () => {
  it('Freiburg separa corretamente inicial (1º enquadramento), corredor (Frau Hug → Bächle) e resto (Fischerau/norte/leste/bonde)', () => {
    const plano = planejarOndasCidade(freiburgMapa, freiburg, opcoesComElenco())
    expect(plano.pequeno).toBe(false)

    const ondaBox = (modeloNome: string): OndaCarga | undefined => {
      for (const [b, o] of plano.boxModelo) if (b.modelo?.nome === modeloNome) return o
      return undefined
    }
    const ondaEnfeite = (nome: string): OndaCarga | undefined => {
      for (const [e, o] of plano.enfeite) if (e.nome === nome) return o
      return undefined
    }
    const ondaProp = (modeloNome: string): OndaCarga | undefined => {
      for (const [p, o] of plano.propModelo) if (p.modelo?.nome === modeloNome) return o
      return undefined
    }
    const ondaMosaico = (tipo: string): OndaCarga | undefined => {
      for (const [m, o] of plano.mosaico) if (m.tipo === tipo) return o
      return undefined
    }

    // Onda inicial: área de spawn + 1º enquadramento + Münster + Kaufhaus + Bäckerei Hug na linha de visão inicial
    expect(plano.modelosPorOnda.inicial.has(elenco.heroi.modelo)).toBe(true)
    for (const m of ['kaufhaus', 'muenster', 'mercado1', 'mercado2', 'mercado6']) {
      expect(ondaBox(m), `box ${m}`).toBe('inicial')
    }
    expect(plano.npc.get('joris')).toBe('inicial')
    expect(plano.npc.get('hug')).toBe('inicial')
    expect(plano.estacao.get('freiburg')).toBe('inicial')
    expect(ondaMosaico('brasao')).toBe('inicial')
    expect(ondaMosaico('brezel')).toBe('inicial')

    // Redução drástica do lote antes da revelação frente aos ~69 modelos da cidade inteira
    const totalUnicos = new Set([
      ...plano.modelosPorOnda.inicial,
      ...plano.modelosPorOnda.corredor,
      ...plano.modelosPorOnda.resto,
    ]).size
    expect(totalUnicos).toBeGreaterThanOrEqual(55)
    expect(plano.modelosPorOnda.inicial.size).toBeLessThan(Math.floor(totalUnicos * 0.4))

    // Onda corredor: percurso Frau Hug → Bächle preparado incrementalmente
    expect(plano.lena).toBe('corredor')
    expect(ondaProp('fischbrunnen')).toBe('corredor')
    for (const m of ['mercado3', 'mercado4']) expect(ondaBox(m), `box ${m}`).toBe('corredor')
    // nico (ronda) passa pelo início: vai para 'inicial' (#689, teste próprio abaixo)
    for (const npcId of ['meier', 'yilmaz', 'haruto', 'mia', 'hoffmann']) {
      expect(plano.npc.get(npcId), `npc ${npcId}`).toBe('corredor')
    }
    for (const e of ['cucos', 'gargula', 'placa_brezel', 'placa_uva']) {
      expect(ondaEnfeite(e), `enfeite ${e}`).toBe('corredor')
    }
    for (const t of ['cafe', 'vinho']) expect(ondaMosaico(t), `mosaico ${t}`).toBe('corredor')

    // Onda resto: Fischerau, norte atrás do Münster, leste distante e bonde atrás do spawn
    for (const m of ['martinstor', 'weinstube', 'kornhaus', 'archiv', 'werkstatt', 'schwabentor', 'mercado5']) {
      expect(ondaBox(m), `box ${m}`).toBe('resto')
    }
    for (const e of ['canal_ponte', 'crocodilo', 'bonde']) {
      expect(ondaEnfeite(e), `enfeite ${e}`).toBe('resto')
    }
    for (const npcId of ['seidel', 'vogt', 'lenz', 'selin', 'sommer']) {
      expect(plano.npc.get(npcId), `npc ${npcId}`).toBe('resto')
    }
    for (const t of ['livro', 'chave']) expect(ondaMosaico(t), `mosaico ${t}`).toBe('resto')
    // Casas sobre o canal (Fischerau) ficam em resto
    expect(plano.modelosPorOnda.resto.has('canal_casa1')).toBe(true)
    expect(plano.modelosPorOnda.resto.has('canal_casa2')).toBe(true)
    expect(plano.modelosPorOnda.inicial.has('canal_casa1')).toBe(false)
    expect(plano.modelosPorOnda.inicial.has('canal_casa2')).toBe(false)
  })

  it('funciona genericamente nas 5 cidades sem hardcode e nunca deixa inicial vazia', () => {
    for (const [id, c] of Object.entries(world.cities)) {
      const plano = planejarOndasCidade(c.map, c.content, opcoesComElenco())
      expect(plano.pequeno, id).toBe(false)
      expect(plano.modelosPorOnda.inicial.has(elenco.heroi.modelo), id).toBe(true)
      expect(plano.porOnda.inicial.length, `${id}: inicial não vazia`).toBeGreaterThan(0)
      expect(plano.porOnda.resto.length, `${id}: resto não vazia`).toBeGreaterThan(0)
      // Determinismo: segunda chamada devolve exatamente a mesma distribuição
      const plano2 = planejarOndasCidade(c.map, c.content, opcoesComElenco())
      expect(plano2.itens.map(i => `${i.id}:${i.onda}`)).toEqual(plano.itens.map(i => `${i.id}:${i.onda}`))
    }
  })

  it('mapas pequenos (como fixtures de preparo-cena.test.ts) colocam 100% dos ativos na onda inicial', () => {
    const mapaPequeno: MapData = {
      estilo: 'europa',
      bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
      ground: '#c7b89e',
      boxes: [
        { x: 0, z: -14, w: 10, d: 8, h: 12, color: '#b0563f', name: 'Münster', modelo: { nome: 'muenster' } },
        { x: -12, z: 0, w: 6, d: 6, floors: 2, color: '#e6d3b3', kind: 'casa', frente: '+x' },
      ],
      kitCasas: ['casa1'],
      enfeites: [{ nome: 'bonde', at: { x: 8, z: 4 }, tamanho: 3 }],
      props: [{ x: 4, z: 0, kind: 'fonte', r: 1, modelo: { nome: 'fischbrunnen' } }],
      mosaicos: [{ at: { x: 2, z: 2 }, tipo: 'pao' }],
      water: [{ x: -5, z: 8 }, { x: 5, z: 8 }],
      branchOk: [],
      branchWrong: [],
      anchors: { start: { x: 0, z: 6 }, lookAt: { x: 0, z: -4 }, hug: { x: 0, z: -4 }, lena: { x: 2, z: 6 } },
      labels: [],
      stations: [{ id: 'kyoto', at: { x: 12, z: 12 }, label: '京都駅' }],
    }
    const cityPequena: CityContent = {
      ...freiburg,
      id: 'teste-curto',
      npcs: [
        { id: 'hug', who: 'hug', at: { x: 0, z: -4 }, color: '#b5702f', modelo: 'frau_hug', objetoMao: 'hug_brezel' },
        freiburg.npcs.find(n => n.id === 'lena')!,
      ],
    }
    const plano = planejarOndasCidade(mapaPequeno, cityPequena, opcoesComElenco())
    expect(plano.pequeno).toBe(true)
    expect(plano.porOnda.corredor).toHaveLength(0)
    expect(plano.porOnda.resto).toHaveLength(0)
    expect(plano.porOnda.inicial.length).toBe(plano.itens.length)
    expect(plano.lena).toBe('inicial')
    expect(plano.npc.get('lena')).toBe('inicial')
  })

  it('cidade sintética só com anchors.start (sem water/lookAt/atividades) planeja ondas sem erro', () => {
    const mapaMinimo: MapData = {
      bounds: { minX: -12, maxX: 12, minZ: -12, maxZ: 12 },
      ground: '#cdbb9c',
      boxes: [],
      props: [],
      anchors: { start: { x: 0, z: 0 } },
      labels: [],
    }
    const cidadeMinima: CityContent = { ...freiburg, id: 'sintetica', atividades: undefined, npcs: [] }
    const plano = planejarOndasCidade(mapaMinimo, cidadeMinima, opcoesComElenco())
    expect(plano.pequeno).toBe(true)
    expect(plano.lena).toBeNull()
    expect(Number.isFinite(plano.frenteInicial.x)).toBe(true)
    expect(Number.isFinite(plano.frenteInicial.z)).toBe(true)
  })

  it('priorizarPendentes antecipa itens à frente no corredor e fura a fila para itens de resto quando o jogador se aproxima', () => {
    const pendentes: ItemPendentePriorizavel[] = [
      { id: 'longe-corredor', onda: 'corredor', pos: { x: 42, z: 15 } },
      { id: 'perto-frente-corredor', onda: 'corredor', pos: { x: 10, z: 16 } },
      { id: 'perto-tras-corredor', onda: 'corredor', pos: { x: -10, z: 16 } },
      { id: 'longe-resto', onda: 'resto', pos: { x: 63, z: 16 } },
      { id: 'fischerau-perto', onda: 'resto', pos: { x: -14, z: 33 } },
    ]
    // Jogador perto da Frau Hug olhando para leste (+x, rumo ao Bächle)
    const ordemLeste = priorizarPendentes(pendentes, { x: 0, z: 16 }, { x: 1, z: 0 })
    expect(ordemLeste[0].id).toBe('perto-frente-corredor')
    expect(ordemLeste.indexOf(pendentes[1])).toBeLessThan(ordemLeste.indexOf(pendentes[2]))
    expect(ordemLeste.at(-1)!.id).toBe('longe-resto')

    // Jogador caminhou para o sul (rumo à Fischerau): item próximo de 'resto' fura a fila antes do corredor distante!
    const ordemSul = priorizarPendentes(pendentes, { x: -14, z: 26 }, { x: 0, z: 1 })
    expect(ordemSul[0].id).toBe('fischerau-perto')
  })
})

describe('ondas-carga: moradores de ronda (#689)', () => {
  it('Nico (ronda de bicicleta) entra na onda inicial porque a rota passa pelo 1º enquadramento, não pelo ponto `at`', () => {
    const nico = freiburg.npcs.find(n => n.id === 'nico')!
    expect(nico.ronda?.pontos.length).toBeGreaterThan(0)
    const plano = planejarOndasCidade(freiburgMapa, freiburg, opcoesComElenco())
    expect(plano.npc.get('nico')).toBe('inicial')
    // a mesma cidade sem a ronda volta a classificar só pelo `at` (longe do início)
    const semRonda = { ...freiburg, npcs: freiburg.npcs.map(n => (n.id === 'nico' ? { ...n, ronda: undefined } : n)) }
    expect(planejarOndasCidade(freiburgMapa, semRonda, opcoesComElenco()).npc.get('nico')).not.toBe('inicial')
  })
})

describe('candidatasIncrementais (#689)', () => {
  const t = (id: string, onda: OndaCarga, x: number, estado: 'pendente' | 'carregando' | 'pronta' | 'falha' = 'pendente') =>
    ({ id, onda, pos: { x, z: 0 }, estado })
  it('item de resto perto do início não rouba vaga enquanto houver corredor pendente (medição: corredor 2/21 ao chegar na Frau Hug)', () => {
    const tarefas = [t('atras-muenster', 'resto', 1), t('hug-banca', 'corredor', 40), t('lena', 'corredor', 60)]
    expect(candidatasIncrementais(tarefas, { x: 0, z: 0 }).map(x => x.id)).toEqual(['hug-banca', 'lena'])
  })
  it('corredor todo em voo: só resto próximo antecipa; corredor encerrado: todo o resto concorre', () => {
    const emVoo = [t('c1', 'corredor', 40, 'carregando'), t('perto', 'resto', 5), t('longe', 'resto', 200)]
    expect(candidatasIncrementais(emVoo, { x: 0, z: 0 }).map(x => x.id)).toEqual(['perto'])
    const fim = [t('c1', 'corredor', 40, 'pronta'), t('perto', 'resto', 5), t('longe', 'resto', 200), t('x', 'resto', 9, 'falha')]
    expect(candidatasIncrementais(fim, { x: 0, z: 0 }).map(x => x.id)).toEqual(['perto', 'longe'])
  })
})
