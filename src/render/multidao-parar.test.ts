// Troca de cidade em página (#595): a cadeia de figurantes (um modelo a cada 350 ms) não pode
// sobreviver ao descarte da cena — senão pede modelos para o rastreio da cidade nova e pendura
// malha na cena já descartada (vazamento de GPU). `parar()` interrompe a cadeia.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import type { ConteudoMultidao } from '../core/multidao.ts'
import type { MapData } from '../core/map.ts'

const reg = vi.hoisted(() => ({ atorChamadas: 0 }))
// ator → null: montar() devolve o figurante sem malha, sem animador e sem bicicleta; o que importa
// aqui é contar quantas vezes a cadeia pede modelo (carregar/ator) depois de a cena ser descartada.
vi.mock('./modelo.ts', () => ({ ator: vi.fn(async () => { reg.atorChamadas++; return null }) }))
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

beforeEach(() => { reg.atorChamadas = 0; vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('cenaMultidao.parar() na troca de cidade (#595)', () => {
  it('controle: sem parar(), a cadeia carrega os 5 figurantes, um por vez', async () => {
    const cena = cenaMultidao(new THREE.Group(), {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi)
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.atorChamadas).toBe(5)
  })

  it('parar() interrompe a cadeia: nenhum modelo é pedido depois do descarte', async () => {
    const cena = cenaMultidao(new THREE.Group(), {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi) // dispara trocarHora → cadeia com folga de 350 ms entre figurantes
    expect(typeof cena.parar).toBe('function')
    cena.parar()
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.atorChamadas).toBe(0)
  })

  it('update() depois de parar() não reinicia a multidão', async () => {
    const cena = cenaMultidao(new THREE.Group(), {} as MapData, conteudo)
    cena.update(0, 0, 0.016, heroi)
    cena.parar()
    cena.update(3_600_000, 1, 0.016, heroi) // hora seguinte: não deve recarregar
    await vi.advanceTimersByTimeAsync(5000)
    expect(reg.atorChamadas).toBe(0)
  })
})
