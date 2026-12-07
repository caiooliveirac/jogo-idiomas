// CAMADA DE TRANSIÇÃO da missão #613 (parte t3) — repasse ao núcleo genérico (t1, #619).
//
// O núcleo já expõe a API genérica de atividade (`atividadeVisual`, `poseAtividadeNpc`,
// `objectivePos`, `faseExploravel`, `state.workClock`) e o pacote da cidade (`orientacaoInicial`,
// `map.multidao`, `map.horizonte`, `o.detalheFachada`, `n.objetoMao`). Este arquivo só CONVERTE
// os tipos do núcleo para os snapshots do render e guarda os últimos legados de DADOS que t2/t5
// ainda vão declarar (multidão do Cairo no mapa, objeto na mão da Frau Hug, textos do interior,
// mira `anchors.hug` das cidades sem `lookAt`). Nenhum outro arquivo de `src/render/` conhece
// cidade alguma: scene.ts, horizonte.ts, interior.ts e atividade-correnteza.ts só leem o pacote
// e os snapshots genéricos. t5 (#623) remove os legados abaixo e este arquivo vira repasse puro.
import type { Game } from '../core/game.ts'
import {
  atividadeVisual as visualNucleo, faseExploravel, npcStatusAtividade,
  objectivePos, poseAtividadeNpc as poseNucleo,
} from '../core/game.ts'
import { orientacaoInicial as orientacaoNucleo } from '../core/pacote-cidade.ts'
import type { Box, HorizonteMapa, MapData } from '../core/map.ts'
import type { CityContent, NpcDef } from '../core/types.ts'
import type { ConteudoMultidao } from '../core/multidao.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import type { AtividadeVisual, PoseAtividadeNpc } from './atividade-correnteza.ts'

/** Legado: o Cairo ainda não declara `map.multidao` (t2, #620); Freiburg/Xi'an já declaram. */
const MULTIDAO_LEGADO: Partial<Record<string, ConteudoMultidao>> = { cairo: multidaoCairo }

export function multidaoDoMapa(map: MapData, city: CityContent): ConteudoMultidao | undefined {
  return map.multidao ?? MULTIDAO_LEGADO[city.id]
}

/** Direção inicial do herói pelo núcleo (`lookAt` → primeiro morador → centro).
 * Legado: cidades sem `lookAt` ainda miram `anchors.hug` (@deprecated) até t2 declarar o ponto. */
export function orientacaoInicial(map: MapData, city: CityContent): number {
  const a = map.anchors
  if (!a.lookAt && a.hug) return Math.atan2(a.hug.x - a.start.x, a.hug.z - a.start.z)
  return orientacaoNucleo(map, city).heading
}

/** Detalhe de fachada declarativo (`o.detalheFachada` no mapa da cidade). */
export function detalheFachadaDe(o: Box): string | undefined {
  return o.detalheFachada
}

/** Objeto na mão do morador: o pacote declara o nome (`n.objetoMao`); o render escolhe tamanho/offset. */
export interface ObjetoMao { nome: string; tamanho: number; offset: [number, number, number] }
const MAO_PADRAO: Omit<ObjetoMao, 'nome'> = { tamanho: 0.3, offset: [0, 0.1, 0.07] }
export function objetoMaoDe(n: { modelo?: string; objetoMao?: string }): ObjetoMao | undefined {
  if (n.objetoMao) return { nome: n.objetoMao, ...MAO_PADRAO }
  // Legado: a Frau Hug segura o brezel até o pacote declarar `objetoMao` nela (t2/t5).
  if (n.modelo === 'frau_hug') return { nome: 'hug_brezel', ...MAO_PADRAO }
  return undefined
}

/** Horizonte declarativo da cidade (cristas/marco/planicie do núcleo); ausente = padrão pelo estilo. */
export function horizonteDoMapa(map: MapData): HorizonteMapa | undefined {
  return map.horizonte
}

/** Relógio de trabalho genérico do núcleo (renomeado de `hugWork` em t1). */
export function workClock(g: Game): number {
  return g.state.workClock
}

/** Elenco visual: todos os moradores do pacote, incluindo os conduzidos por atividade (ex.: Lena). */
export function npcsVisuais(city: CityContent, _map: MapData): NpcDef[] {
  return city.npcs
}

/** Snapshot genérico da atividade corrente: converte `VisualAtividade[]` do núcleo para o desenho. */
export function atividadeVisual(g: Game): AtividadeVisual {
  const vis = visualNucleo(g)
  const s = g.state
  const moveis = vis.flatMap(v => v.pecas.map(p => ({ id: p.id, pos: p.pos, dir: p.dir, visivel: p.visivel })))
  const tufos = vis.flatMap(v => v.obstaculos)
  const op = objectivePos(g)
  // A seta flutua sobre a água quando aponta uma peça móvel da atividade (barco fugindo/preso).
  const sobreAgua = !!op && vis.some(v => v.pecas.some(p => Math.hypot(p.pos.x - op.x, p.pos.z - op.z) < 0.75))
  const exploravel = faseExploravel(s.phase)
  const visivel = !!op && (!sobreAgua || g.city.tuning[s.level].marker) && exploravel
  return {
    velocidadeCorrenteza: vis[0]?.velocidade ?? 0,
    moveis,
    carregado: s.carrying,
    tufos,
    objetivo: op && visivel ? { pos: op, sobreAgua } : null,
    faseExploravel: exploravel,
  }
}

/** Pose prioritária de um NPC controlado pela atividade; `null` = rotina normal do morador.
 * O núcleo dá posição/olhar/andando; o render traduz a etapa genérica da atividade em gesto
 * parado (fuga → socorro, reencontro → acenar, fim → comemorar), como a história pede. */
export function poseAtividadeNpc(g: Game, npcId: string): PoseAtividadeNpc | null {
  const p = poseNucleo(g, npcId)
  if (!p) return null
  const pose: PoseAtividadeNpc = { pos: p.pos }
  if (p.olhaPara) pose.olharParado = p.olhaPara
  const s = g.state
  if (s.phase === 'fim') pose.gestoParado = 'comemorar'
  else if (!p.andando) {
    const etapa = npcStatusAtividade(g, npcId)?.etapa
    if (etapa === 'fuga') pose.gestoParado = 'socorro'
    else if (etapa === 'reencontro' && s.phase === 'explorar') pose.gestoParado = 'acenar'
    else if (p.gesto === 'acena') pose.gestoParado = 'acenar'
  }
  return pose
}

// ---- Interiores: textos/rótulos declarados na fixture; legado neutro até t2 declarar. ----

/** Pontos e legenda do mapa de parede quando a fixture não declara os seus (legado Freiburg/Estrasburgo). */
export interface MapaParede { pontos: { x: number; y: number; label: string }[]; legenda?: string }
const MAPA_PAREDE_LEGADO: MapaParede = {
  pontos: [{ x: 0.68, y: 0.66, label: 'Freiburg' }, { x: 0.30, y: 0.34, label: 'Straßburg' }],
  legenda: 'Oberrhein · Elsass',
}
export function mapaParedeDe(fixture: { mapa?: MapaParede }): MapaParede | undefined {
  return fixture.mapa ?? MAPA_PAREDE_LEGADO
}

/** Texto do quadro de giz quando a fixture não declara texto (legado da padaria de Freiburg). */
const QUADRO_LEGADO = 'Bäckerei Hug\nBrezel · Laugenstange\nNusszopf · Frisch!'
export function textoQuadroDe(fixture: { text?: string; label?: string }): string {
  return fixture.text ?? fixture.label ?? QUADRO_LEGADO
}
