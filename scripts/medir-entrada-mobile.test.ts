import { describe, expect, it } from 'vitest'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  analisarIntegridadeAtivos,
  avaliarInvariantes,
  classificarCaminho,
  extrairCaminhoRelativo,
  parseArgs,
  resumirQuadros,
  resumirRequisicoes,
  extrairProvisoriosDePerf,
} from './medir-entrada-mobile.mjs'

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))

function cenarioAprovadoBase() {
  return {
    fria: {
      cartaoHtml: { presenteNoHtml: true, htmlCardMs: 12 },
      revelacao: { estado: 'pronto', visivel: false },
      redeTotal: { duplicadosRede: [], duasVariantes: [] },
      integridade: {
        manifestoPresente: true,
        pedidosExclusivosDesktop: [],
        texturasAcimaLimiteDisco: [],
        modelosDesktop2kNoDisco: [],
      },
      webglTexturas: { uploadsImagemAcima1024: [] },
      bonecosProvisorios: { visiveis: 0, falhasModeloPersonagem: [], personagensEssenciaisFaltando: [] },
      percurso: {
        concluido: true,
        tempoAteAndar: { desdeNavegacaoMs: 2400 },
        marcos: {
          'frau-hug': { ms: 4200, ondas: { inicial: 'pronta', corredor: 'pronta' } },
          baechle: { ms: 9100, ondas: { inicial: 'pronta', corredor: 'pronta' } },
        },
      },
    },
    repetida: {
      revelacao: { estado: 'pronto', visivel: false },
      redeTotal: { total: { bytesRede: 0 } },
    },
    vozesOffline: {
      revelacao: { estado: 'pronto', visivel: false },
      requisicoesVozAbortadas: 1,
      errosInesperados: [],
    },
    desktop: {
      revelacao: { estado: 'pronto', visivel: false },
      redeTotal: { porCategoria: { modelos: { requisicoes: 60 } } },
      integridade: { pedidosMobile: [] },
    },
    errosNaoTratados: [],
  }
}

describe('scripts/medir-entrada-mobile.mjs (sem navegador)', () => {
  it('parseArgs aceita flags esperadas e rejeita --modo inválido', () => {
    expect(parseArgs([])).toMatchObject({ dist: 'dist', modo: 'atual', json: null, desktop: true })
    expect(parseArgs(['--dist', '/tmp/wt/dist', '--modo', 'baseline', '--json', 'out.json', '--sem-desktop']))
      .toMatchObject({ dist: '/tmp/wt/dist', modo: 'baseline', json: 'out.json', desktop: false })
    expect(parseArgs(['--dist=dist2', '--modo=atual', '--desktop']))
      .toMatchObject({ dist: 'dist2', modo: 'atual', desktop: true })
    expect(() => parseArgs(['--modo', 'invalido'])).toThrow(/--modo inválido/)
  })

  it('classifica caminhos relativos corretamente entre mobile, desktop, voz e código', () => {
    expect(extrairCaminhoRelativo('http://127.0.0.1:4170/jogo/mobile/modelos/frau_hug.glb?v=1')).toBe('mobile/modelos/frau_hug.glb')
    expect(classificarCaminho('mobile/modelos/frau_hug.glb')).toEqual({
      categoria: 'mobile/modelos',
      lado: 'mobile',
      chaveAtivo: 'modelos/frau_hug.glb',
    })
    expect(classificarCaminho('modelos/frau_hug.glb')).toEqual({
      categoria: 'modelos',
      lado: 'desktop',
      chaveAtivo: 'modelos/frau_hug.glb',
    })
    expect(classificarCaminho('mobile/texturas/chao_freiburg.jpg').categoria).toBe('mobile/texturas')
    expect(classificarCaminho('voz/manifest.json').categoria).toBe('voz')
    expect(classificarCaminho('assets/index-abc.js').categoria).toBe('codigo')
  })

  it('resumirQuadros calcula p50, p95, máximo e pausas >50/>100 ms', () => {
    expect(resumirQuadros([])).toEqual({
      quadros: 0,
      duracaoMs: 0,
      fpsMedio: 0,
      p50Ms: 0,
      p95Ms: 0,
      maxQuadroMs: 0,
      pausas50ms: 0,
      pausas100ms: 0,
    })
    const deltas = [16, 16, 17, 16, 18, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 62, 140]
    const r = resumirQuadros(deltas)
    expect(r.quadros).toBe(20)
    expect(r.p50Ms).toBe(16)
    expect(r.p95Ms).toBe(62)
    expect(r.maxQuadroMs).toBe(140)
    expect(r.pausas50ms).toBe(2)
    expect(r.pausas100ms).toBe(1)
  })

  it('resumirRequisicoes separa rede vs cache e detecta duplicados e duas variantes', () => {
    const reqs = [
      { caminho: 'index.html', status: 200, bytes: 10_000, origem: 'rede' },
      { caminho: 'mobile/modelos/frau_hug.glb', status: 200, bytes: 450_000, origem: 'rede' },
      { caminho: 'modelos/frau_hug.glb', status: 200, bytes: 3_500_000, origem: 'rede' },
      { caminho: 'modelos/casa1.glb', status: 200, bytes: 200_000, origem: 'rede' },
      { caminho: 'modelos/casa1.glb', status: 200, bytes: 200_000, origem: 'rede' },
      { caminho: 'modelos/anim/heroi.glb', status: 200, bytes: 500_000, origem: 'cache' },
    ]
    const res = resumirRequisicoes(reqs)
    expect(res.total.requisicoes).toBe(6)
    expect(res.total.rede).toBe(5)
    expect(res.total.cache).toBe(1)
    expect(res.total.bytesRede).toBe(4_360_000)
    expect(res.total.bytesCache).toBe(500_000)
    expect(res.duplicadosRede).toEqual(['modelos/casa1.glb'])
    expect(res.duasVariantes).toEqual(['modelos/frau_hug.glb'])
  })

  it('analisarIntegridadeAtivos detecta exclusivosDesktop e texturas > 1024 px em GLB real', () => {
    const manifesto = {
      particao: {
        compartilhados: ['modelos/anim/heroi.glb'],
        exclusivosDesktop: ['modelos/frau_hug.glb'],
        exclusivosMobile: ['mobile/modelos/frau_hug.glb'],
      },
      ativos: [
        { desktop: 'modelos/frau_hug.glb', mobile: 'mobile/modelos/frau_hug.glb', bytesDesktop: 3_580_000, bytesMobile: 446_000 },
      ],
    }
    const analise = analisarIntegridadeAtivos({
      requisicoes: [
        { caminho: 'modelos/frau_hug.glb', status: 200 },
        { caminho: 'modelos/anim/heroi.glb', status: 200 },
      ],
      manifesto,
      distDir: join(REPO_ROOT, 'public'),
    })
    expect(analise.pedidosExclusivosDesktop).toEqual(['modelos/frau_hug.glb'])
    expect(analise.texturasAcimaLimiteDisco.map(t => t.caminho)).toEqual(['modelos/frau_hug.glb'])
    expect(analise.economiaPotencialMbComVariantesMobile).toBeGreaterThan(2.5)
  })

  it('avaliarInvariantes aprova cenário conforme no modo atual e reprova violações reais', () => {
    const ok = avaliarInvariantes({ modo: 'atual', ...cenarioAprovadoBase() })
    expect(ok.aprovado).toBe(true)
    expect(ok.falhasExigidas).toEqual([])

    const vazamento = cenarioAprovadoBase()
    vazamento.fria.integridade.pedidosExclusivosDesktop = ['modelos/frau_hug.glb']
    vazamento.desktop.integridade.pedidosMobile = ['mobile/modelos/frau_hug.glb']
    const fail = avaliarInvariantes({ modo: 'atual', ...vazamento })
    expect(fail.aprovado).toBe(false)
    expect(fail.falhasExigidas.some(f => f.startsWith('zeroExclusivosDesktopNoMobile'))).toBe(true)
    expect(fail.falhasExigidas.some(f => f.startsWith('desktopMantemArteAlta'))).toBe(true)
  })

  it('avaliarInvariantes no modo baseline tolera ausência de variantes mobile e cartão HTML, mas exige revelação e zero erros', () => {
    const base = cenarioAprovadoBase()
    base.fria.cartaoHtml = { presenteNoHtml: false, htmlCardMs: null }
    base.fria.integridade = {
      manifestoPresente: false,
      pedidosExclusivosDesktop: [],
      texturasAcimaLimiteDisco: [{ caminho: 'modelos/frau_hug.glb', maxPx: 2048 }],
      modelosDesktop2kNoDisco: ['modelos/frau_hug.glb'],
    }
    base.fria.percurso.marcos = { 'frau-hug': { ms: 4000, ondas: null }, baechle: { ms: 8000, ondas: null } }

    const resBaseline = avaliarInvariantes({ modo: 'baseline', ...base })
    expect(resBaseline.aprovado).toBe(true)

    const resComErro = avaliarInvariantes({ modo: 'baseline', ...base, errosNaoTratados: ['pageerror: boom'] })
    expect(resComErro.aprovado).toBe(false)
  })
})

describe('extrairProvisoriosDePerf (#689)', () => {
  it('lê os bonecos provisórios visíveis de perf().ondas, o campo que o jogo expõe de verdade', () => {
    expect(extrairProvisoriosDePerf({ ondas: { provisoriosVisiveis: 2 } })).toBe(2)
    expect(extrairProvisoriosDePerf({ ondas: { provisoriosVisiveis: 0 } })).toBe(0)
    expect(extrairProvisoriosDePerf({ ondas: null })).toBeNull()
    expect(extrairProvisoriosDePerf(null)).toBeNull()
  })
})
