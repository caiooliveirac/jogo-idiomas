// Medição acionável no iPhone (#663, missão #653), sem navegador.
import { describe, expect, it } from 'vitest'
import {
  categoriaRecurso, classificarAmbiente, createMedicaoMobile, medicaoAtiva, renderPainelMedicaoHtml, resumirQuadros, resumirRecursos,
} from './medicao-mobile.ts'

const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const UA_IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1'
const UA_HEADLESS = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36'
const UA_DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const UA_IPAD_OS = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const SWIFTSHADER = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)'

describe('medicaoAtiva', () => {
  it('só com ?medir=1', () => {
    expect(medicaoAtiva('?medir=1')).toBe(true)
    expect(medicaoAtiva('?cidade=kyoto&medir=1')).toBe(true)
    expect(medicaoAtiva(new URLSearchParams('medir=1'))).toBe(true)
    for (const s of ['', '?medir=0', '?medir', '?medir=true', null, undefined]) expect(medicaoAtiva(s)).toBe(false)
  })
})

describe('classificarAmbiente', () => {
  it('iPhone físico: Safari ou Chrome iOS com Apple GPU', () => {
    for (const ua of [UA_IPHONE, UA_IPHONE_CHROME]) {
      const a = classificarAmbiente({ userAgent: ua, rendererWebgl: 'Apple GPU', viewport: { w: 393, h: 852 }, dpr: 3, maxTouchPoints: 5 })
      expect(a.tipoAmbiente).toBe('iphone-fisico')
      expect(a.plataforma).toBe('ios')
      expect(a.gpuSoftware).toBe(false)
    }
    expect(classificarAmbiente({ userAgent: UA_IPHONE_CHROME, rendererWebgl: 'Apple GPU' }).navegador).toBe('Chrome iOS')
    expect(classificarAmbiente({ userAgent: UA_IPHONE, rendererWebgl: 'Apple GPU' }).navegador).toBe('Safari iOS')
    expect(classificarAmbiente({ userAgent: UA_IPAD_OS, rendererWebgl: 'Apple GPU', maxTouchPoints: 5 }).tipoAmbiente).toBe('iphone-fisico')
  })
  it('emulação: UA de iPhone com SwiftShader/llvmpipe, HeadlessChrome, ou GPU de desktop', () => {
    expect(classificarAmbiente({ userAgent: UA_IPHONE, rendererWebgl: SWIFTSHADER, dpr: 3 })).toMatchObject({ tipoAmbiente: 'emulacao-mobile', gpuSoftware: true })
    expect(classificarAmbiente({ userAgent: UA_IPHONE, rendererWebgl: 'llvmpipe (LLVM 17.0.6, 256 bits)' }).tipoAmbiente).toBe('emulacao-mobile')
    expect(classificarAmbiente({ userAgent: UA_HEADLESS, rendererWebgl: SWIFTSHADER }).tipoAmbiente).toBe('emulacao-mobile')
    expect(classificarAmbiente({ userAgent: UA_HEADLESS, rendererWebgl: null }).tipoAmbiente).toBe('emulacao-mobile')
    const devtools = classificarAmbiente({ userAgent: UA_IPHONE, rendererWebgl: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)' })
    expect(devtools.tipoAmbiente).toBe('emulacao-mobile')
    expect(devtools.motivos.join(' ')).toContain('GPU de desktop')
  })
  it('desktop real e Android real', () => {
    expect(classificarAmbiente({ userAgent: UA_DESKTOP, rendererWebgl: 'ANGLE (Intel, Mesa Intel(R) UHD Graphics 620)' }).tipoAmbiente).toBe('desktop')
    expect(classificarAmbiente({ userAgent: UA_IPAD_OS, rendererWebgl: 'Apple M2', maxTouchPoints: 0 }).tipoAmbiente).toBe('desktop')
    expect(classificarAmbiente({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36', rendererWebgl: 'Mali-G715' }).tipoAmbiente).toBe('android-fisico')
  })
})

describe('resumirQuadros', () => {
  it('p50/p95/max/pausas pelo posto mais próximo', () => {
    // 90 quadros de 16 ms, 6 de 40, 3 de 60 e 1 de 120 (100 quadros)
    const d = [...Array(90).fill(16), ...Array(6).fill(40), ...Array(3).fill(60), 120]
    const r = resumirQuadros(d)
    expect(r.quadros).toBe(100)
    expect(r.p50Ms).toBe(16)
    expect(r.p95Ms).toBe(40)
    expect(r.maxMs).toBe(120)
    expect(r.pausas50ms).toBe(4)
    expect(r.pausas100ms).toBe(1)
    expect(r.fpsMedio).toBeCloseTo(1000 * 100 / (90 * 16 + 240 + 180 + 120), 1)
  })
  it('vazio e lixo não quebram', () => {
    expect(resumirQuadros([])).toMatchObject({ quadros: 0, fpsMedio: 0, p95Ms: 0 })
    expect(resumirQuadros([NaN, -1, 50, 51]).quadros).toBe(2)
    expect(resumirQuadros([NaN, -1, 50, 51]).pausas50ms).toBe(1) // 50 não é > 50
  })
})

describe('resumirRecursos', () => {
  const base = 'https://idiomas.mnrs.com.br/jogo/'
  it('agrupa mobile × desktop × voz, conta bytes e cache HTTP', () => {
    const r = resumirRecursos([
      { name: `${base}mobile/modelos/frau-hug.glb`, transferSize: 300_000, encodedBodySize: 299_000 },
      { name: `${base}mobile/texturas/pedra.webp`, transferSize: 0, encodedBodySize: 80_000 },
      { name: `${base}voz/de/lena-1.mp3?v=2`, transferSize: 12_000, encodedBodySize: 11_800 },
      { name: `${base}assets/main-abc.js`, transferSize: 500_000, encodedBodySize: 499_000 },
    ], 'mobile')
    expect(r.grupos['mobile/modelos']).toEqual({ pedidos: 1, transferBytes: 300_000, encodedBytes: 299_000, cacheHttp: 0 })
    expect(r.grupos['mobile/texturas'].cacheHttp).toBe(1)
    expect(r.grupos.voz.pedidos).toBe(1)
    expect(r.grupos.modelos.pedidos).toBe(0)
    expect(r.total.pedidos).toBe(3) // o JS não é asset
    expect(r.alertas).toEqual([])
  })
  it('sinaliza desktop 2K em perfil mobile, as duas variantes e duplicação', () => {
    const r = resumirRecursos([
      { name: `${base}modelos/frau-hug.glb`, transferSize: 2_000_000, encodedBodySize: 1_990_000 },
      { name: `${base}mobile/modelos/frau-hug.glb`, transferSize: 300_000, encodedBodySize: 299_000 },
      { name: `${base}texturas/fachada-2k.webp`, transferSize: 900_000, encodedBodySize: 890_000 },
      { name: `${base}texturas/fachada-2k.webp?x=1`, transferSize: 0, encodedBodySize: 890_000 },
    ], 'mobile')
    expect(r.desktopEmMobile).toEqual(['modelos/frau-hug.glb', 'texturas/fachada-2k.webp'])
    expect(r.duasVariantes).toEqual(['modelos/frau-hug.glb'])
    expect(r.duplicados).toEqual(['/jogo/texturas/fachada-2k.webp'])
    expect(r.alertas.length).toBe(3)
    // no desktop a variante desktop é a esperada
    expect(resumirRecursos([{ name: `${base}modelos/frau-hug.glb`, transferSize: 1, encodedBodySize: 1 }], 'desktop').desktopEmMobile).toEqual([])
  })
  it('categoriaRecurso não confunde mobile/modelos com modelos', () => {
    expect(categoriaRecurso('/jogo/mobile/modelos/a/b.glb')).toEqual({ categoria: 'mobile/modelos', relativo: 'a/b.glb' })
    expect(categoriaRecurso('/jogo/modelos/a.glb')).toEqual({ categoria: 'modelos', relativo: 'a.glb' })
    expect(categoriaRecurso('/jogo/index.html')).toBeNull()
  })
})

const memoria = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }

describe('createMedicaoMobile', () => {
  const comum = (busca: string, relogio: { t: number }, armazenamento = memoria()) => createMedicaoMobile({
    busca, agora: () => relogio.t, raiz: null, armazenamento,
    boot: () => ({ htmlCardMs: 40, entryMs: 90, motorMs: 900 }), fcp: () => 45,
    ambiente: () => ({ userAgent: UA_IPHONE, rendererWebgl: 'Apple GPU', viewport: { w: 393, h: 852 }, dpr: 3 }),
    recursos: () => [{ name: '/jogo/mobile/modelos/frau-hug.glb', transferSize: 300_000, encodedBodySize: 299_000 }],
    navegacao: () => ({ tipo: 'navigate', documentoDoCache: false }), perfil: () => 'mobile',
  })

  it('inerte sem ?medir=1: não guarda quadros nem marcas', () => {
    const relogio = { t: 0 }
    const m = comum('', relogio)
    expect(m.ativa).toBe(false)
    for (let i = 0; i < 100; i++) m.registrarQuadro(16)
    m.registrarPrimeiroPasso()
    m.marcar('interacaoMs', 1000)
    const r = m.relatorio()
    expect(r.quadros.percurso.quadros).toBe(0)
    expect(r.marcas.tempoAteAndarMs).toBeNull()
    expect(r.marcas.interacaoMs).toBeNull()
  })

  it('tempo até andar, marcos Frau Hug → Bächle, trechos de quadros e histórico de aberturas', () => {
    const relogio = { t: 0 }
    const arm = memoria()
    const m = comum('?medir=1', relogio, arm)
    m.marcar('prontaMs', 1800.4)
    m.marcar('interacaoMs', 2100)
    m.marcar('interacaoMs', 9999) // a 1ª vale
    for (let i = 0; i < 20; i++) m.registrarQuadro(200) // carregando: não conta como percurso
    relogio.t = 2600
    m.registrarPrimeiroPasso()
    relogio.t = 9999
    m.registrarPrimeiroPasso() // só o 1º
    for (let i = 0; i < 10; i++) m.registrarQuadro(16)
    relogio.t = 8000; m.registrarMarco('frau-hug')
    for (let i = 0; i < 9; i++) m.registrarQuadro(17)
    m.registrarQuadro(130)
    relogio.t = 15000; m.registrarMarco('baechle')
    m.registrarMarco('baechle')
    m.anotar('modelosAquecidos', 12)
    const r = m.relatorio()
    expect(r.marcas).toEqual({ htmlCardMs: 40, fcpMs: 45, entryMs: 90, motorMs: 900, prontaMs: 1800, interacaoMs: 2100, tempoAteAndarMs: 2600 })
    expect(r.andarAposInteracaoMs).toBe(500)
    expect(r.marcos).toEqual([{ id: 'frau-hug', ms: 8000 }, { id: 'baechle', ms: 15000 }])
    expect(r.quadros.percurso.quadros).toBe(20)
    expect(r.quadros.percurso.pausas100ms).toBe(1)
    expect(r.quadros.trechos['inicio→frau-hug'].maxMs).toBe(16)
    expect(r.quadros.trechos['frau-hug→baechle']).toMatchObject({ quadros: 10, maxMs: 130, pausas100ms: 1 })
    expect(r.quadros.trechos['baechle→agora'].quadros).toBe(0)
    expect(r.ambiente.tipoAmbiente).toBe('iphone-fisico')
    expect(r.recursos.grupos['mobile/modelos'].pedidos).toBe(1)
    expect(r.extras).toEqual({ modelosAquecidos: 12 })
    expect(JSON.parse(JSON.stringify(r))).toEqual(r) // JSON copiável
    // a abertura foi arquivada no 1º passo: a próxima abertura vê o histórico
    const prox = comum('?medir=1', { t: 0 }, arm).relatorio()
    expect(prox.historico).toHaveLength(1)
    expect(prox.historico[0]).toMatchObject({ navegacao: 'navigate', interacaoMs: 2100, tempoAteAndarMs: 2600, bytes: 300_000 })
    // zerar o percurso: mede outra caminhada sem recarregar
    m.zerarPercurso()
    expect(m.relatorio().quadros.percurso.quadros).toBe(0)
    expect(m.relatorio().marcos).toEqual([])
    relogio.t = 20000; m.registrarPrimeiroPasso()
    expect(m.perf().marcas.tempoAteAndarMs).toBe(20000)
  })

  it('painel ?medir=1: pill fechada, gaveta com resumo, Copiar JSON, Zerar e textarea de reserva', () => {
    const relogio = { t: 0 }
    const m = comum('?medir=1', relogio)
    m.marcar('interacaoMs', 2100)
    relogio.t = 2600; m.registrarPrimeiroPasso()
    for (let i = 0; i < 10; i++) m.registrarQuadro(i === 5 ? 120 : 16)
    const r = m.relatorio()
    const fechado = renderPainelMedicaoHtml(r, false)
    expect(fechado).toContain('class="med-pill"')
    expect(fechado).toContain('aria-expanded="false"')
    expect(fechado).toContain('andar 2.6 s')
    expect(fechado).toContain('pausas 1')
    expect(fechado).not.toContain('Copiar JSON')
    const aberto = renderPainelMedicaoHtml(r, true)
    for (const s of ['aria-expanded="true"', 'iphone-fisico', 'Apple GPU', 'Tempo até andar', 'data-medir="copiar">Copiar JSON', 'data-medir="zerar">Zerar percurso', 'mobile'])
      expect(aberto, s).toContain(s)
    expect(aberto).not.toContain('<textarea')
    const reserva = renderPainelMedicaoHtml(r, true, JSON.stringify({ a: '<b>' }))
    expect(reserva).toContain('<textarea class="med-json" readonly')
    expect(reserva).toContain('&lt;b&gt;')
  })

  it('sem DOM: montar() é inofensivo', () => {
    const m = comum('?medir=1', { t: 0 })
    expect(() => m.montar()).not.toThrow()
  })
})
