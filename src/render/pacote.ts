// CAMADA DE TRANSIÇÃO da missão #613 (parte t3).
//
// O núcleo (t1) e os pacotes de cidade (t2) passam a expor uma API genérica de atividade
// (`atividadeVisual`, `poseAtividadeNpc`, `workClock`, `orientacaoInicial`) e campos
// declarativos no mapa/NPC (`map.multidao`, `map.horizonte`, `map.anchors.lookAt`,
// `o.detalheFachada`, `n.objetoMao`, `map.water?`/`branchOk?`/`branchWrong?`).
// Enquanto esses PRs não entram na branch de integração, este arquivo é o ÚNICO ponto de
// `src/render/` que ainda conhece o legado de Freiburg; cada função prefere o campo novo
// quando ele já existe e só cai no legado quando falta. Assim que t1/t2 estiverem na
// `mission/613`, todas estas funções viram repasse direto e o arquivo é removido em t5
// ("remover aliases de transição"). scene.ts, horizonte.ts, interior.ts e
// atividade-correnteza.ts NÃO importam conteúdo de cidade nem leem campos legados.
import type { Game } from '../core/game.ts'
import { boatVisible, objectivePos } from '../core/game.ts'
import type { Box, MapData } from '../core/map.ts'
import type { CityContent, NpcDef, Vec } from '../core/types.ts'
import type { ConteudoMultidao } from '../core/multidao.ts'
import type { Gesto } from '../core/comportamento.ts'
import { multidaoFreiburg } from '../content/multidao-freiburg.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { elenco } from '../content/elenco.ts'
import type { HorizonteData } from './horizonte.ts'
import type { AtividadeVisual, PoseAtividadeNpc } from './atividade-correnteza.ts'

/** Registro legado de multidão por cidade; sai quando todo mapa declarar `map.multidao` (t2). */
const MULTIDAO_LEGADO: Partial<Record<string, ConteudoMultidao>> = { freiburg: multidaoFreiburg, cairo: multidaoCairo }

export function multidaoDoMapa(map: MapData, city: CityContent): ConteudoMultidao | undefined {
  return map.multidao ?? MULTIDAO_LEGADO[city.id]
}

/** Direção inicial do herói: `anchors.lookAt` (novo) → `anchors.hug` (legado) → centro do mapa (neutro). */
export function orientacaoInicial(map: MapData, _city: CityContent): number {
  const a = map.anchors as { lookAt?: Vec; hug?: Vec; start: Vec }
  const alvo = a.lookAt ?? a.hug
  const start = a.start
  if (alvo) return Math.atan2(alvo.x - start.x, alvo.z - start.z)
  const b = map.bounds
  return Math.atan2((b.minX + b.maxX) / 2 - start.x, (b.minZ + b.maxZ) / 2 - start.z)
}

/** Detalhe de fachada declarativo (`o.detalheFachada`); legado por nome só até t2 declarar nos mapas. */
const FACHADA_LEGADA: Record<string, string> = { 'Bäckerei Hug': 'padaria-vitrine', 'Historisches Kaufhaus': 'arcadas' }
export function detalheFachadaDe(o: Box): string | undefined {
  return (o as Box & { detalheFachada?: string }).detalheFachada ?? (o.name ? FACHADA_LEGADA[o.name] : undefined)
}

/** Objeto na mão do morador (`n.objetoMao`); legado `frau_hug` só até o elenco declarar (t1/t2). */
export interface ObjetoMao { nome: string; tamanho: number; offset: [number, number, number] }
export function objetoMaoDe(n: { modelo?: string; objetoMao?: ObjetoMao }): ObjetoMao | undefined {
  if (n.objetoMao) return n.objetoMao
  if (n.modelo === 'frau_hug') return { nome: 'hug_brezel', tamanho: 0.3, offset: [0, 0.1, 0.07] }
  return undefined
}

/** Pico/torre de Freiburg declarados como dados; sai quando `freiburgMapa.horizonte` existir (t2). */
const HORIZONTE_FREIBURG: HorizonteData = {
  pico: { angulo: 5.95, altura: 38, largura: 0.16, camada: 0 },
  torre: { angulo: 5.95, altura: 9, raio: 195, base: 3.5 },
}
export function horizonteDoMapa(map: MapData): HorizonteData {
  const novo = (map as MapData & { horizonte?: HorizonteData }).horizonte
  if (novo) return novo
  // Legado: só Freiburg tinha Schlossberg/torre; detectado pelo marco, não por `city.id`.
  const freiburg = map.boxes.some(o => o.name === 'Historisches Kaufhaus')
  return freiburg ? HORIZONTE_FREIBURG : {}
}

/** Relógio de trabalho genérico (`workClock`); legado `hugWork` até t1 renomear. */
export function workClock(g: Game): number {
  const s = g.state as Game['state'] & { workClock?: number; hugWork?: number }
  return s.workClock ?? s.hugWork ?? 0
}

/** Elenco visual: `city.npcs` + Lena como NPC real enquanto t1 não a declarar no pacote. */
export function npcsVisuais(city: CityContent, map: MapData): NpcDef[] {
  if (!city.lostItem || city.npcs.some(n => n.id === 'lena')) return city.npcs
  const a = map.anchors as { lena?: Vec; start: Vec }
  const lena: NpcDef = {
    id: 'lena', who: 'lena', at: a.lena ?? a.start, color: '#f2c14e',
    modelo: elenco.lena.modelo, opcional: true,
  }
  return [...city.npcs, lena]
}

/** Snapshot genérico da atividade corrente (barcos, item, tufos, correnteza, objetivo). */
export function atividadeVisual(g: Game): AtividadeVisual {
  const s = g.state
  const tune = g.city.tuning[s.level]
  const moveis = s.boats.map(b => ({ id: b.id, pos: b.pos, dir: b.dir, visivel: boatVisible(g, b) }))
  const tufos: Vec[] = []
  if (g.city.lostItem) {
    const a = map_de(g).anchors as { lena?: Vec; clumps?: number[] }
    const water = map_de(g).water ?? []
    if (a.lena && a.clumps && water.length) {
      for (const c of a.clumps) tufos.push({ x: a.lena.x + 4 - c, z: water[0].z })
    }
  }
  const op = objectivePos(g)
  const sobreAgua = (s.boat === 'fugindo' && s.flags.includes('ajudando')) || s.phase === 'regata'
  const faseExploravel = s.phase !== 'dialogo' && s.phase !== 'fim'
  const visivel = !!op && (!sobreAgua || tune.marker) && faseExploravel
  return {
    velocidadeCorrenteza: tune.boatSpeed,
    moveis,
    carregado: s.carrying,
    tufos,
    objetivo: op && visivel ? { pos: op, sobreAgua } : null,
    faseExploravel,
  }
}

function map_de(g: Game): MapData { return g.map }

/** Pose prioritária de um NPC controlado pela atividade (Lena); `null` = rotina normal do morador. */
export function poseAtividadeNpc(g: Game, npcId: string): PoseAtividadeNpc | null {
  if (npcId !== 'lena' || !g.city.lostItem) return null
  const s = g.state
  const pos = s.lena
  const fleeing = s.boat === 'fugindo' ? s.boats.find(b => !b.decoy) : undefined
  const dist = Math.hypot(s.player.x - pos.x, s.player.z - pos.z)
  if (fleeing) return { pos, gestoParado: 'socorro' as Gesto, olharParado: fleeing.pos }
  if (s.flags.includes('reencontro') && s.phase === 'explorar') return { pos, gestoParado: 'acenar' as Gesto, olharParado: s.player }
  if (s.phase === 'fim') return { pos, gestoParado: 'comemorar' as Gesto }
  if (dist < 4 && s.talking !== 'lena') return { pos, olharParado: s.player }
  return { pos }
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
