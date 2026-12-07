// Troca de cidade em página (#595): a cadeia de figurantes (um modelo a cada 350 ms) não pode
// sobreviver ao descarte da cena — senão pede modelos para o rastreio da cidade nova e pendura
// malha na cena já descartada (vazamento de GPU). O `dispose()` unificado (#606) interrompe a
// cadeia imediatamente (timer + AbortSignal + geração) e libera o que chegou tarde.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import type { ConteudoMultidao } from '../core/multidao.ts'
import type { MapData } from '../core/map.ts'

const reg = vi.hoisted(() => ({
  atorChamadas: 0,
  /** quando definido, ator() devolve esta promessa (controle manual da carga em voo) */
  atraso: null as null | { promessa: Promise<unknown>; resolver: (v: unknown) => void },
  descartesAtor: 0,
}))
// ator → null: montar() devolve o figurante sem malha; o que importa aqui é contar quantas vezes
// a cadeia pede modelo depois de a cena ser descartada. Com `atraso`, a carga fica em voo.
vi.mock('./modelo.ts', () => ({
  ator: vi.fn(async () => {
    reg.atorChamadas++
    if (reg.atraso) return reg.atraso.promessa
    return null
  }),
}))
vi.mock('../core/multidao.ts', () => ({
  multidao: () => [0, 1, 2, 3, 4].map(i => ({ id: `f${i}`, corpo: 'homem', papel: 'passante', matiz: 0.5, velocidade: 1, trechos: [], ciclo: 10 })),
  ondeEsta: () => ({ pos: { x: 0, z: 0 }, v: 0, dir: { x: 0, z: 1 }, gesto: 'ocioso' }),
  reagir: () => null,
}))
import { cenaMultidao } from './multidao.ts'

const conteudo: ConteudoMultidao = {
  pontos: [], voltaCiclistas: [], porHora: Array(24).fill(5), extraFeira: 0, domingo: 1, ciclistas: 0, teto: 10,
}
const heroi = { pos: { x: 0, z: 0 }, bicicleta: false, v: 0, rumo: 0, campainhaEm: -99 }

beforeEach(() => { reg.atorChamadas = 0; reg.atraso = null; reg.descartesAtor = 0; vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('cenaMultidao.dispose() na troca de cidade (#595/#606)', () => {
  it('controle: sem dispose(), a cadeia carrega os 5 figurantes, um por vez', async () => {
    const cena = cenaMultidao(new THREE.Group(), {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi)
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.atorChamadas).toBe(5)
  })

  it('dispose() interrompe a cadeia: nenhum modelo é pedido depois do descarte', async () => {
    const cena = cenaMultidao(new THREE.Group(), {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi) // dispara trocarHora → cadeia com folga de 350 ms entre figurantes
    expect(typeof cena.dispose).toBe('function')
    cena.dispose()
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.atorChamadas).toBe(0)
  })

  it('update() depois de dispose() não reinicia a multidão', async () => {
    const cena = cenaMultidao(new THREE.Group(), {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi)
    cena.dispose()
    cena.update(3_600_000, 1, 0.016, heroi) // hora seguinte: não deve recarregar
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.atorChamadas).toBe(0)
  })

  it('carga em voo que termina após dispose(): malha não entra na cena morta e o ator é liberado', async () => {
    let resolver!: (v: unknown) => void
    const promessa = new Promise<unknown>(ok => { resolver = ok })
    reg.atraso = { promessa, resolver }
    const rua = new THREE.Group()
    const cena = cenaMultidao(rua, {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi)
    await vi.advanceTimersByTimeAsync(400) // folga de 350 ms vencida: montar() pediu o modelo (em voo)
    expect(reg.atorChamadas).toBe(1)
    cena.dispose() // cidade trocada enquanto o modelo carregava
    const root = new THREE.Group()
    resolver({ root, dispose: () => { reg.descartesAtor++ }, update: () => {} })
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.descartesAtor).toBe(1) // ator recém-carregado liberado, não pendurado
    expect(rua.children.some(c => c === root)).toBe(false) // nenhuma malha na streetRoot morta
    expect(reg.atorChamadas).toBe(1) // e a cadeia não pediu o próximo figurante
  })
})
