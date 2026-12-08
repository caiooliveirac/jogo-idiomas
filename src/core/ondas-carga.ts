// Planejamento espacial de carregamento em ondas (puro, sem DOM e sem Three.js).
// Divide os ativos de qualquer cidade em 3 ondas determinísticas a partir da geometria real do mapa:
//   - 'inicial': área imediata de spawn, cone do 1º enquadramento, marcos monumentais visíveis e foco inicial (`anchors.hug`);
//   - 'corredor': percurso principal do foco inicial rumo à água / próximo marco (`hug → water/lena`), preparado antes de entrar em cena;
//   - 'resto': demais bairros e áreas ocluídas/distantes.
// Mapas pequenos (como fixtures de teste) caem naturalmente 100% em 'inicial'.
import { casario, frenteDa, type Vaga } from './casario.ts'
import { wallHeight } from './escala.ts'
import { pavilhoes } from './estacoes.ts'
import { ancora, dist, trilhaDoMapa, type Box, type MapData, type Prop } from './map.ts'
import { orientacaoInicial } from './pacote-cidade.ts'
import type { CityContent, NpcDef, Vec } from './types.ts'

export type OndaCarga = 'inicial' | 'corredor' | 'resto'

export type TipoItemOnda =
  | 'box-modelo'
  | 'hug-props'
  | 'casario-caixa'
  | 'enfeite'
  | 'prop-modelo'
  | 'mosaico'
  | 'estacao'
  | 'npc'
  | 'lena'

export interface OpcoesOndasCarga {
  /** Se true, força todos os itens para a onda 'inicial' (útil para testes legados sem preparo por ondas). */
  forcarTudoInicial?: boolean
  /** Mapas com maior lado de `bounds` <= este valor (m) ficam 100% em 'inicial'. Padrão: 70 m. */
  raioMapaPequeno?: number
  /** Raio omnidirecional imediato ao redor de `anchors.start` (m). Padrão: 16 m. */
  raioImediato?: number
  /** Alcance do cone frontal do 1º enquadramento (m). Padrão: 28 m. */
  raioInicialFrente?: number
  /** Semiângulo do cone frontal do 1º enquadramento (graus). Padrão: 58°. */
  anguloConeInicialGraus?: number
  /** Alcance máximo para marcos monumentais visíveis no 1º enquadramento (m). Padrão: 55 m. */
  raioMonumental?: number
  /** Margem lateral (m) do corredor principal `hug → water/lena`. Padrão: 19 m. */
  margemCorredorLateral?: number
  /** Margem longitudinal além das pontas do corredor (m). Padrão: 8 m. */
  margemCorredorPonta?: number
  /** Modelos do herói (incluídos automaticamente em `modelosPorOnda.inicial`). */
  modelosHeroi?: readonly string[]
  /** Resolve modelos/clipes de um NPC (padrão: `[npc.modelo, npc.objetoMao]`). */
  resolverModelosNpc?: (npc: NpcDef) => readonly string[]
  /** Resolve modelo `.glb` opcional de uma estação pelo `id`. */
  resolverModeloEstacao?: (estacaoId: string) => string | undefined
}

export interface ItemOnda {
  id: string
  tipo: TipoItemOnda
  onda: OndaCarga
  pos: Vec
  modelos: string[]
  texturas: string[]
}

export interface PlanoOndasCidade {
  pequeno: boolean
  frenteInicial: Vec
  boxModelo: Map<Box, OndaCarga>
  hugProps: Map<Box, OndaCarga>
  casarioCaixa: Map<Box, OndaCarga>
  enfeite: Map<NonNullable<MapData['enfeites']>[number], OndaCarga>
  propModelo: Map<Prop, OndaCarga>
  mosaico: Map<NonNullable<MapData['mosaicos']>[number], OndaCarga>
  estacao: Map<string, OndaCarga>
  npc: Map<string, OndaCarga>
  lena: OndaCarga | null
  itens: ItemOnda[]
  porOnda: Record<OndaCarga, ItemOnda[]>
  modelosPorOnda: Record<OndaCarga, Set<string>>
}

interface AreaRetangular {
  x: number
  z: number
  w: number
  d: number
}

const NAO_OCLUI: ReadonlySet<Box['kind']> = new Set(['barraca', 'torii', 'arco', 'paifang', 'quiosque'])

function mesmoPredio(box: Box, ignorar?: Box): boolean {
  if (!ignorar) return false
  if (box === ignorar) return true
  if (ignorar.name && box.parteDe === ignorar.name) return true
  if (ignorar.parteDe && (box.name === ignorar.parteDe || box.parteDe === ignorar.parteDe)) return true
  return false
}

/** Interseção 2D de segmento (recuado 0,5 m nas pontas) com AABB encolhida para evitar auto-oclusão de fachada. */
function segmentoCruzaCaixa(ax: number, az: number, bx: number, bz: number, box: Box): boolean {
  const dx = bx - ax
  const dz = bz - az
  const len = Math.hypot(dx, dz)
  if (len < 1.2) return false
  let tmin = 0.5 / len
  let tmax = 1 - 0.5 / len
  const minX = box.x - box.w / 2 + 0.15
  const maxX = box.x + box.w / 2 - 0.15
  const minZ = box.z - box.d / 2 + 0.15
  const maxZ = box.z + box.d / 2 - 0.15
  if (minX >= maxX || minZ >= maxZ) return false

  for (const [o, d, lo, hi] of [[ax, dx, minX, maxX], [az, dz, minZ, maxZ]] as const) {
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return false
    } else {
      let a = (lo - o) / d
      let b = (hi - o) / d
      if (a > b) { const tmp = a; a = b; b = tmp }
      tmin = Math.max(tmin, a)
      tmax = Math.min(tmax, b)
      if (tmin > tmax) return false
    }
  }
  return true
}

function pontosDeAmostra(ref: Vec, area: AreaRetangular, frente?: '+x' | '-x' | '+z' | '-z'): Vec[] {
  if (frente) {
    // Casario: a fachada voltada para a rua é a face visível; testar apenas ela evita vazar por frestas de fundo.
    const aoLongoX = frente === '+z' || frente === '-z'
    const cx = frente === '+x' ? area.x + area.w / 2 : frente === '-x' ? area.x - area.w / 2 : area.x
    const cz = frente === '+z' ? area.z + area.d / 2 : frente === '-z' ? area.z - area.d / 2 : area.z
    const meio = { x: cx, z: cz }
    const maisPerto = aoLongoX
      ? { x: Math.max(area.x - area.w / 2, Math.min(area.x + area.w / 2, ref.x)), z: cz }
      : { x: cx, z: Math.max(area.z - area.d / 2, Math.min(area.z + area.d / 2, ref.z)) }
    return [meio, maisPerto]
  }
  const maisPerto = {
    x: Math.max(area.x - area.w / 2, Math.min(area.x + area.w / 2, ref.x)),
    z: Math.max(area.z - area.d / 2, Math.min(area.z + area.d / 2, ref.z)),
  }
  return [
    maisPerto,
    { x: area.x, z: area.z - area.d / 2 },
    { x: area.x, z: area.z + area.d / 2 },
    { x: area.x - area.w / 2, z: area.z },
    { x: area.x + area.w / 2, z: area.z },
  ]
}

/** Constrói os segmentos genéricos do corredor principal (`foco → atividade/destino` + trecho de trilha d'água junto ao foco). */
function segmentosCorredor(map: MapData, city: CityContent, foco: Vec): [Vec, Vec][] {
  const segs: [Vec, Vec][] = []
  const ativ = city.atividades?.[0]
  const destino = (ativ ? ancora(map, ativ.anchorInicio) : undefined) ?? ancora(map, 'lena')
  if (destino && dist(foco, destino) > 2) segs.push([foco, destino])
  const agua = ativ?.trilhaPrincipal ? trilhaDoMapa(map, ativ.trilhaPrincipal) : (map.water ?? [])
  if (agua.length >= 2) {
    for (let i = 1; i < agua.length; i++) {
      const a = agua[i - 1]
      const b = agua[i]
      const vx = b.x - a.x
      const vz = b.z - a.z
      const L2 = vx * vx + vz * vz
      if (L2 < 1e-4) continue
      const tH = Math.max(0, Math.min(1, ((foco.x - a.x) * vx + (foco.z - a.z) * vz) / L2))
      const projH = { x: a.x + vx * tH, z: a.z + vz * tH }
      if (dist(foco, projH) <= 15) {
        const ponta = destino
          ? (Math.max(0, Math.min(1, ((destino.x - a.x) * vx + (destino.z - a.z) * vz) / L2)) >= tH ? b : a)
          : (dist(projH, b) >= dist(projH, a) ? b : a)
        if (dist(projH, ponta) > 1) segs.push([projH, ponta])
      }
    }
  }
  return segs
}

/**
 * Classifica deterministicamente todos os ativos espaciais de uma cidade em `'inicial' | 'corredor' | 'resto'`
 * a partir da geometria do mapa (`start`, direção inicial, oclusão por prédios sólidos e corredor principal).
 */
export function planejarOndasCidade(
  map: MapData,
  city: CityContent,
  opcoes: OpcoesOndasCarga = {},
): PlanoOndasCidade {
  const raioMapaPequeno = opcoes.raioMapaPequeno ?? 70
  const raioImediato = opcoes.raioImediato ?? 16
  const raioInicialFrente = opcoes.raioInicialFrente ?? 28
  const anguloConeInicialGraus = opcoes.anguloConeInicialGraus ?? 58
  const raioMonumental = opcoes.raioMonumental ?? 55
  const margemCorredorLateral = opcoes.margemCorredorLateral ?? 19
  const margemCorredorPonta = opcoes.margemCorredorPonta ?? 8

  const { bounds, anchors } = map
  const maiorLado = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ)
  const pequeno = Boolean(opcoes.forcarTudoInicial) || maiorLado <= raioMapaPequeno

  const start = anchors.start
  const focoExplicito = anchors.lookAt ?? anchors.hug
  const foco = focoExplicito ?? orientacaoInicial(map, city).alvo
  const hx = foco.x - start.x
  const hz = foco.z - start.z
  const distFoco = Math.hypot(hx, hz)
  const frenteInicial: Vec = distFoco > 1e-3 ? { x: hx / distFoco, z: hz / distFoco } : { x: 0, z: -1 }

  const oclusores = map.boxes.filter(b => !NAO_OCLUI.has(b.kind) && wallHeight(b) >= 4)
  const ocluido = (a: Vec, b: Vec, ignorar?: Box): boolean => {
    for (const box of oclusores) {
      if (mesmoPredio(box, ignorar)) continue
      if (segmentoCruzaCaixa(a.x, a.z, b.x, b.z, box)) return true
    }
    return false
  }

  const segs = segmentosCorredor(map, city, foco)
  const distCorredorVisivel = (pts: Vec[], ignorar?: Box): number => {
    let melhor = Infinity
    for (const p of pts) {
      for (const [a, b] of segs) {
        const vx = b.x - a.x
        const vz = b.z - a.z
        const L = Math.hypot(vx, vz) || 1
        const ux = vx / L
        const uz = vz / L
        const aoLongo = (p.x - a.x) * ux + (p.z - a.z) * uz
        const excessoPonta = aoLongo < 0 ? -aoLongo : aoLongo > L ? aoLongo - L : 0
        if (excessoPonta > margemCorredorPonta) continue
        const t = Math.max(0, Math.min(L, aoLongo))
        const proj = { x: a.x + ux * t, z: a.z + uz * t }
        const d = dist(p, proj)
        if (d < melhor && !ocluido(proj, p, ignorar)) melhor = d
      }
    }
    return melhor
  }

  const focoVisivelDoInicio = Boolean(focoExplicito) && distFoco <= 42 && !ocluido(start, foco)

  const classificar = (alvo: {
    pos: Vec
    area?: AreaRetangular
    box?: Box
    monumental?: boolean
    frenteCasario?: '+x' | '-x' | '+z' | '-z'
  }): OndaCarga => {
    if (pequeno) return 'inicial'
    const ptsInicio = alvo.area ? pontosDeAmostra(start, alvo.area, alvo.frenteCasario) : [alvo.pos]
    for (const p of ptsInicio) {
      const dx = p.x - start.x
      const dz = p.z - start.z
      const d = Math.hypot(dx, dz)
      const fwd = dx * frenteInicial.x + dz * frenteInicial.z
      const ang = d > 1e-3 ? Math.acos(Math.max(-1, Math.min(1, fwd / d))) * 180 / Math.PI : 0
      const ocl = ocluido(start, p, alvo.box)
      if (d <= raioImediato && !ocl) return 'inicial'
      if (fwd > 0 && d <= raioInicialFrente && ang <= anguloConeInicialGraus && !ocl) return 'inicial'
      if (alvo.monumental && fwd > 0 && d <= raioMonumental && ang <= 60 && !ocl) return 'inicial'
    }
    if (focoVisivelDoInicio) {
      const ptsFoco = alvo.area ? pontosDeAmostra(foco, alvo.area, alvo.frenteCasario) : [alvo.pos]
      const raioFoco = alvo.area ? 5 : 3.5
      for (const p of ptsFoco) {
        if (dist(p, foco) <= raioFoco && !ocluido(foco, p, alvo.box)) return 'inicial'
      }
    }
    const ptsCorredor = alvo.area ? pontosDeAmostra(foco, alvo.area, alvo.frenteCasario) : [alvo.pos]
    if (distCorredorVisivel(ptsCorredor, alvo.box) <= margemCorredorLateral) return 'corredor'
    return 'resto'
  }

  const boxModelo = new Map<Box, OndaCarga>()
  const hugProps = new Map<Box, OndaCarga>()
  const casarioCaixa = new Map<Box, OndaCarga>()
  const enfeite = new Map<NonNullable<MapData['enfeites']>[number], OndaCarga>()
  const propModelo = new Map<Prop, OndaCarga>()
  const mosaico = new Map<NonNullable<MapData['mosaicos']>[number], OndaCarga>()
  const estacao = new Map<string, OndaCarga>()
  const npc = new Map<string, OndaCarga>()
  const itens: ItemOnda[] = []
  const porOnda: Record<OndaCarga, ItemOnda[]> = { inicial: [], corredor: [], resto: [] }
  const modelosPorOnda: Record<OndaCarga, Set<string>> = {
    inicial: new Set(opcoes.modelosHeroi ?? []),
    corredor: new Set(),
    resto: new Set(),
  }

  const registrar = (item: ItemOnda) => {
    itens.push(item)
    porOnda[item.onda].push(item)
    for (const m of item.modelos) modelosPorOnda[item.onda].add(m)
  }

  // 1) Marcos (boxes com .glb) e props especiais de vitrine de padaria (`detalheFachada === 'padaria-vitrine'`)
  for (const b of map.boxes) {
    if (b.modelo) {
      const a = b.modelo.area ?? b
      const h = wallHeight(b)
      const onda = classificar({
        pos: { x: a.x, z: a.z },
        area: a,
        box: b,
        monumental: h >= 16 || Math.max(a.w, a.d) >= 24,
      })
      boxModelo.set(b, onda)
      registrar({
        id: `box:${b.modelo.nome}:${a.x},${a.z}`,
        tipo: 'box-modelo',
        onda,
        pos: { x: a.x, z: a.z },
        modelos: [b.modelo.nome],
        texturas: [],
      })
    }
    if (b.detalheFachada === 'padaria-vitrine') {
      const onda = classificar({ pos: { x: b.x, z: b.z }, area: b, box: b })
      hugProps.set(b, onda)
      registrar({
        id: `hug-props:${b.x},${b.z}`,
        tipo: 'hug-props',
        onda,
        pos: { x: b.x, z: b.z },
        modelos: ['hug_brezel', 'baker_basket'],
        texturas: [],
      })
    }
  }

  // 2) Casario do kit agrupado por caixa
  const porCaixa = new Map<Box, Vaga[]>()
  for (const v of casario(map)) porCaixa.set(v.box, [...(porCaixa.get(v.box) ?? []), v])
  for (const [b, vagas] of porCaixa) {
    const frente = b.frente ?? frenteDa(b)
    const onda = classificar({ pos: { x: b.x, z: b.z }, area: b, box: b, frenteCasario: frente })
    casarioCaixa.set(b, onda)
    registrar({
      id: `casario:${b.x},${b.z}`,
      tipo: 'casario-caixa',
      onda,
      pos: { x: b.x, z: b.z },
      modelos: [...new Set(vagas.map(v => v.modelo))],
      texturas: [],
    })
  }

  // 3) Enfeites pintados
  for (const e of map.enfeites ?? []) {
    const onda = classificar({ pos: e.at })
    enfeite.set(e, onda)
    registrar({
      id: `enfeite:${e.nome}:${e.at.x},${e.at.z}`,
      tipo: 'enfeite',
      onda,
      pos: e.at,
      modelos: [e.nome],
      texturas: [],
    })
  }

  // 4) Props com modelo (fontes etc.)
  for (const p of map.props) {
    if (!p.modelo) continue
    const onda = classificar({ pos: { x: p.x, z: p.z } })
    propModelo.set(p, onda)
    registrar({
      id: `prop:${p.modelo.nome}:${p.x},${p.z}`,
      tipo: 'prop-modelo',
      onda,
      pos: { x: p.x, z: p.z },
      modelos: [p.modelo.nome],
      texturas: [],
    })
  }

  // 5) Mosaicos de chão
  for (const m of map.mosaicos ?? []) {
    const onda = classificar({ pos: m.at })
    mosaico.set(m, onda)
    registrar({
      id: `mosaico:${m.tipo}:${m.at.x},${m.at.z}`,
      tipo: 'mosaico',
      onda,
      pos: m.at,
      modelos: [],
      texturas: [`mosaico_${m.tipo}.jpg`],
    })
  }

  // 6) Estações
  for (const { id, pav } of pavilhoes(map)) {
    const onda = classificar({
      pos: pav.centro,
      area: { x: pav.centro.x, z: pav.centro.z, w: pav.w, d: pav.d },
    })
    estacao.set(id, onda)
    const modeloEst = opcoes.resolverModeloEstacao?.(id)
    registrar({
      id: `estacao:${id}`,
      tipo: 'estacao',
      onda,
      pos: pav.centro,
      modelos: modeloEst ? [modeloEst] : [],
      texturas: [],
    })
  }

  // 7) Moradores com modelo .glb
  for (const n of city.npcs) {
    if (!n.modelo) continue
    // Morador de ronda (ex.: Nico de bicicleta) entra na onda mais cedo de qualquer ponto da rota:
    // classificar só por `at` deixava o Nico no corredor embora passe a 2,5 m do início (#689).
    const pontos = [n.at, ...(n.ronda?.pontos ?? [])]
    const PRIORIDADE: Record<OndaCarga, number> = { inicial: 0, corredor: 1, resto: 2 }
    const onda = pontos.map(pos => classificar({ pos })).reduce((a, b) => (PRIORIDADE[b] < PRIORIDADE[a] ? b : a))
    npc.set(n.id, onda)
    const modelos = opcoes.resolverModelosNpc
      ? [...opcoes.resolverModelosNpc(n)]
      : [n.modelo, ...(n.objetoMao ? [n.objetoMao] : [])]
    registrar({
      id: `npc:${n.id}`,
      tipo: 'npc',
      onda,
      pos: n.at,
      modelos,
      texturas: [],
    })
  }

  // Onda do NPC conduzido por atividade (quando presente no pacote da cidade, ex.: Lena em Freiburg).
  const ativPrincipal = city.atividades?.[0]
  const lena: OndaCarga | null = (ativPrincipal ? npc.get(ativPrincipal.npcId) : undefined) ?? npc.get('lena') ?? null

  return {
    pequeno,
    frenteInicial,
    boxModelo,
    hugProps,
    casarioCaixa,
    enfeite,
    propModelo,
    mosaico,
    estacao,
    npc,
    lena,
    itens,
    porOnda,
    modelosPorOnda,
  }
}

export interface ItemPendentePriorizavel {
  id: string
  pos: Vec
  onda: OndaCarga
}

/**
 * Ordena itens pendentes de carregamento incremental para antecipar o que está mais perto e à frente do jogador.
 * - Itens da onda `'corredor'` têm bônus de prioridade sobre `'resto'` para preparar o percurso principal antes de entrar em cena;
 * - Porém, se o jogador se aproximar (< 28 m) de qualquer item de `'resto'`, ele fura a fila imediatamente antes de aparecer.
 */
export function priorizarPendentes<T extends ItemPendentePriorizavel>(
  itens: readonly T[],
  jogadorPos: Vec,
  frente?: Vec,
): T[] {
  const fLen = frente ? Math.hypot(frente.x, frente.z) : 0
  const fx = fLen > 1e-4 ? frente!.x / fLen : 0
  const fz = fLen > 1e-4 ? frente!.z / fLen : 0

  const pontuar = (item: T): number => {
    const dx = item.pos.x - jogadorPos.x
    const dz = item.pos.z - jogadorPos.z
    const d = Math.hypot(dx, dz)
    let fatorFrente = 1
    if (fLen > 1e-4 && d > 1e-3) {
      const dot = (dx * fx + dz * fz) / d
      // Itens na linha de visão à frente recebem até 30% de antecipação.
      fatorFrente = 1 - 0.3 * Math.max(0, dot)
    }
    const dEfetiva = d * fatorFrente
    if (item.onda === 'inicial') return dEfetiva - 40
    if (item.onda === 'corredor') return dEfetiva - 18
    // 'resto': se o jogador estiver chegando perto (< 28 m), compete diretamente com 'corredor'
    return d <= 28 ? dEfetiva - 20 : dEfetiva
  }

  return itens
    .map((item, idx) => ({ item, idx, score: pontuar(item) }))
    .sort((a, b) => a.score - b.score || a.idx - b.idx)
    .map(x => x.item)
}

/** Estado mínimo de uma tarefa incremental para a escolha de candidatas (scene.ts). */
export interface TarefaIncrementalEstado extends ItemPendentePriorizavel {
  estado: 'pendente' | 'carregando' | 'pronta' | 'falha'
}

/**
 * Quais tarefas pendentes podem ocupar uma vaga livre agora (#689):
 * - enquanto houver item do corredor Frau Hug → Bächle **pendente**, só ele concorre — um item de 'resto'
 *   perto do início (ex.: atrás do Münster, oculto no 1º enquadramento) não rouba vaga do percurso principal;
 * - com o corredor todo em voo, 'resto' a até `raioAntecipacao` do jogador pode antecipar;
 * - corredor encerrado: todo o 'resto' concorre (a ordem fina fica com `priorizarPendentes`).
 */
export function candidatasIncrementais<T extends TarefaIncrementalEstado>(
  tarefas: readonly T[],
  jogadorPos: Vec,
  raioAntecipacao = 28,
): T[] {
  const pendentes = tarefas.filter(t => t.estado === 'pendente')
  const corredorPendente = pendentes.filter(t => t.onda === 'corredor')
  if (corredorPendente.length) return corredorPendente
  const corredorEmVoo = tarefas.some(t => t.onda === 'corredor' && t.estado === 'carregando')
  if (!corredorEmVoo) return pendentes
  return pendentes.filter(t => Math.hypot(t.pos.x - jogadorPos.x, t.pos.z - jogadorPos.z) <= raioAntecipacao)
}
