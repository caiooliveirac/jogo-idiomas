import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMedicaoMobile } from './medicao-bridge.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('medicao-bridge: telemetria mobile (?medir=1) e relatório window.__fb.perf()', () => {
  it('registra marcas de revelação, 1º passo, regiões frau-hug/baechle, pausas de quadro e estado das ondas', () => {
    let relogio = 100
    const ctrl = createMedicaoMobile({
      busca: '?perfil=mobile&medir=1',
      agora: () => relogio,
      obterPerfilAssets: () => 'mobile',
      obterMemoria: () => ({ geometries: 20, textures: 15, programs: 4, cacheModelos: 19, heap: 42_000_000, cenasVivas: 1 }),
      obterOndas: () => ({
        inicial: { prontos: 20, total: 20, carregando: 0, falhas: 0, concluida: true },
        corredor: { prontos: 12, total: 18, carregando: 2, falhas: 0, concluida: false },
        resto: { prontos: 0, total: 35, carregando: 0, falhas: 0, concluida: false },
        provisoriosVisiveis: 0,
        multidaoIniciada: false,
      }),
      obterFallbackTexturas: () => 0,
    })

    relogio = 650
    ctrl.registrarRevelacao('freiburg', 480, 550)
    relogio = 920
    ctrl.registrarPrimeiroPasso('freiburg')
    relogio = 1200
    ctrl.registrarPrimeiroPasso('freiburg') // idempotente: preserva a 1ª marca!
    relogio = 2400
    ctrl.registrarRegiao('frau-hug')
    relogio = 4800
    ctrl.registrarRegiao('baechle')

    for (const dt of [16, 16, 17, 55, 112, 16, 18]) ctrl.registrarQuadro(dt)

    const perf = ctrl.relatorio()
    expect(perf.ambiente.modoMedir).toBe(true)
    expect(perf.perfilAssets).toBe('mobile')
    expect(perf.cidade).toBe('freiburg')
    expect(perf.marcos).toMatchObject({
      bootMs: 100,
      primeiraCenaProntaMs: 480,
      revelacaoMs: 650,
      primeiroPassoMs: 920,
      tempoAteAndarMs: 270,
      frauHugMs: 2400,
      baechleMs: 4800,
    })
    expect(perf.quadros.total).toBe(7)
    expect(perf.quadros.pausas50ms).toBe(2)
    expect(perf.quadros.pausas100ms).toBe(1)
    expect(perf.quadros.maxQuadroMs).toBe(112)
    expect(perf.memoria?.cacheModelos).toBe(19)
    expect(perf.ondas?.provisoriosVisiveis).toBe(0)
    expect(perf.ondas?.inicial.concluida).toBe(true)
    expect(perf.fallbackTexturasReduzidas).toBe(0)

    ctrl.dispose()
  })
})
