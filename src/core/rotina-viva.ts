// Rotina viva dos moradores da rua: onde cada um está agora, se anda ou para, o que faz e para onde olha.
// Puro e determinístico: o mesmo morador, a mesma entrada (semente) e o mesmo relógio dão o mesmo lugar.
// O núcleo (`npcPos`, conversa, minimapa) e a cena 3D leem esta mesma função: quem o jogador vê andando
// é quem ele aborda, e ninguém salta de lugar ao abrir nem ao fechar a conversa (o relógio dele pausa).
import { cicloRonda, ronda, type Ronda } from './ronda.ts'
import { sementeDe, sorteador } from './comportamento.ts'
import type { NpcDef, Vec } from './types.ts'

export interface RotinaViva {
  pos: Vec
  /** m/s (0 parado) */
  velocidade: number
  /** direção do trecho atual (ou do próximo, parado) */
  dir: Vec
  andando: boolean
  /** índice do ponto da ronda (parado nele, ou saindo dele) */
  ponto: number
  /** segundos já parados neste ponto */
  parado: number
  /** rótulo do lugar da parada, para o motor de comportamento escolher o gesto */
  lugar?: string
  /** para onde vira parado (a barraca, a fonte, a vitrine) */
  olharPara?: Vec
}

/** Paradas com duração própria por morador (0,65×–1,45× da base): vizinhos não andam em uníssono. */
const cache = new WeakMap<object, Ronda>()
export function rondaDoMorador(def: Pick<NpcDef, 'id' | 'ronda'>): Ronda | null {
  const r = def.ronda
  if (r && cache.has(r)) return cache.get(r)!
  if (!r || r.pontos.length < 2) return null
  const sorte = sorteador(sementeDe(`ronda:${def.id}`))
  const paradas = r.pontos.map((_, i) => {
    const p = r.paradas?.[i]
    const base = p?.dur ?? r.parada
    return { ...p, dur: base * (0.65 + 0.8 * sorte()) }
  })
  const pronta = { ...r, paradas }
  cache.set(r, pronta)
  return pronta
}

/** Deslocamento de fase da rotina numa entrada: cada visita começa noutro ponto do laço (às vezes já andando). */
export function faseDaEntrada(id: string, semente: number, ciclo: number): number {
  // semente 0 = fase canônica: todo mundo começa no primeiro ponto da ronda (robô, testes de história)
  if (!(ciclo > 0) || !semente) return 0
  return sorteador((sementeDe(id) ^ Math.imul(semente >>> 0, 2654435761)) >>> 0)() * ciclo
}

/**
 * Estado vivo de um morador da rua.
 * `t` = relógio da cena; `pausa` = segundos que ele passou conversando (o relógio dele não corre na conversa);
 * `semente` = semente da entrada na cidade.
 */
export function rotinaViva(def: Pick<NpcDef, 'id' | 'at' | 'ronda'>, t: number, pausa: number, semente: number): RotinaViva {
  const r = rondaDoMorador(def)
  if (!r) return { pos: { ...def.at }, velocidade: 0, dir: { x: 0, z: 1 }, andando: false, ponto: 0, parado: t - pausa }
  const fase = faseDaEntrada(def.id, semente, cicloRonda(r))
  const x = ronda(r, t - pausa + fase)
  const andando = x.velocidade > 0
  const p = andando ? undefined : r.paradas?.[x.ponto]
  return {
    pos: { x: x.pos.x, z: x.pos.z }, velocidade: x.velocidade, dir: x.dir, andando, ponto: x.ponto, parado: x.parado,
    ...(p?.lugar ? { lugar: p.lugar } : {}), ...(p?.olhar ? { olharPara: p.olhar } : {}),
  }
}
