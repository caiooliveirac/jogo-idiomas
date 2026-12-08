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

  it('#689: liga o t2 de verdade — monta o painel ?medir=1, repassa perfil, marcos Frau Hug/Bächle e prontaMs/interacaoMs em ms desde a navegação', () => {
    vi.useFakeTimers()
    const criados: { id?: string; innerHTML: string }[] = []
    const el = () => {
      const e = { id: '', innerHTML: '', textContent: '', append: () => {}, addEventListener: () => {}, querySelector: () => null }
      criados.push(e)
      return e
    }
    const raiz = { ownerDocument: { createElement: el }, append: () => {} } as unknown as HTMLElement
    const guardado = new Map<string, string>()
    let relogio = 300
    const ondas = {
      inicial: { prontos: 19, total: 19, carregando: 0, falhas: 0, concluida: true },
      corredor: { prontos: 21, total: 21, carregando: 0, falhas: 0, concluida: true },
      resto: { prontos: 3, total: 37, carregando: 2, falhas: 0, concluida: false },
      provisoriosVisiveis: 0,
      multidaoIniciada: true,
    }
    const ctrl = createMedicaoMobile({
      busca: '?medir=1',
      agora: () => relogio,
      raiz,
      armazenamento: { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => { guardado.set(k, v) } },
      obterPerfilAssets: () => 'mobile',
      obterMemoria: () => null,
      obterOndas: () => ondas,
      obterFallbackTexturas: () => 0,
    })
    // painel do t2 montado (pill "📏 andar …") — antes ficava sem painel nenhum no iPhone
    expect(criados.find(e => e.id === 'medir')).toBeTruthy()
    expect(criados.some(e => e.innerHTML.includes('med-pill'))).toBe(true)

    relogio = 2300 // viagem.ir resolve: pronta 1500 ms e interativa 1800 ms depois de começar (t0 = 500)
    ctrl.registrarRevelacao('freiburg')
    ctrl.atualizarMedicaoViagem('freiburg', 1500, 1800)
    relogio = 2600
    ctrl.registrarPrimeiroPasso('freiburg')
    for (const dt of [16, 17, 120, 16]) ctrl.registrarQuadro(dt)
    relogio = 5000
    ctrl.registrarRegiao('frau-hug')
    relogio = 9000
    ctrl.registrarRegiao('baechle')
    relogio = 20000
    ctrl.atualizarMedicaoViagem('strasbourg', 900, 1000) // viagem seguinte não sobrescreve a abertura

    const t2 = ctrl.relatorio().telemetriaT2!
    expect(t2.perfil).toBe('mobile')
    expect(t2.marcas.prontaMs).toBe(2000)
    expect(t2.marcas.interacaoMs).toBe(2300)
    expect(t2.marcas.tempoAteAndarMs).toBe(2600)
    expect(t2.andarAposInteracaoMs).toBe(300)
    expect(t2.marcos.map(m => m.id)).toEqual(['frau-hug', 'baechle'])
    expect(t2.quadros.percurso.quadros).toBe(4)
    expect(t2.quadros.percurso.pausas100ms).toBe(1)
    expect(t2.extras['ondas:baechle']).toEqual(ondas)
    expect(t2.extras.fallbackTexturasReduzidas).toBe(0)
    expect(t2.extras['viagem:strasbourg']).toEqual({ prontaMs: 900, interacaoMs: 1000 })
    expect(JSON.parse(guardado.get('fb-medir-historico-v1')!)).toHaveLength(1)
    vi.useRealTimers()
  })

  it('sem ?medir=1 o t2 fica inerte: nada de painel nem telemetriaT2', () => {
    const criados: unknown[] = []
    const raiz = { ownerDocument: { createElement: () => { criados.push(1); return {} } }, append: () => {} } as unknown as HTMLElement
    const ctrl = createMedicaoMobile({
      busca: '', raiz, obterPerfilAssets: () => 'desktop', obterMemoria: () => null, obterOndas: () => null,
    })
    ctrl.registrarRegiao('frau-hug')
    expect(criados).toHaveLength(0)
    expect(ctrl.relatorio().telemetriaT2).toBeUndefined()
  })
})
