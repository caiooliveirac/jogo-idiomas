// Testes unitários das funções puras de scripts/medir-conversa-mobile.mjs (sem navegador).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  LIMIARES_UX,
  VIEWPORTS_CONVERSA,
  avaliarInvariantesConversa,
  cenaVisivelComPainel,
  parseArgs,
  resumirMedicaoPainel,
  retanguloNoViewport,
} from './medir-conversa-mobile.mjs'

const VP_MOBILE = VIEWPORTS_CONVERSA[0]
const VP_DESKTOP = VIEWPORTS_CONVERSA[1]

function amostraConforme(vp) {
  return {
    aberto: true,
    textos: [
      { seletor: 'span.de', fontSize: 17, fala: true, texto: 'Guten Morgen!' },
      { seletor: 'span.pt', fontSize: 14, fala: false, texto: 'Bom dia!' },
    ],
    alvos: [
      { seletor: 'button.dialogo-fechar', tag: 'button', width: 44, height: 44 },
      { seletor: 'button.vocab-alvo', tag: 'button', width: 52, height: 44 },
      { seletor: 'input', tag: 'input', width: 220, height: 44 },
    ],
    subpaineisAbertos: 0,
    maxSubpaineisObservados: 1,
    campos: 1,
    mics: 1,
    campoVisivel: true,
    falaVisivel: true,
    respostasTotal: 3,
    respostasVisiveis: 3,
    painelRect: vp.mobile
      ? { left: 0, top: 338, right: 390, bottom: 844, width: 390, height: 506 }
      : { left: 998, top: 12, right: 1428, bottom: 888, width: 430, height: 876 },
    campoRect: vp.mobile
      ? { left: 56, top: 786, right: 280, bottom: 830, width: 224, height: 44 }
      : { left: 1054, top: 832, right: 1320, bottom: 876, width: 266, height: 44 },
  }
}

describe('scripts/medir-conversa-mobile.mjs (sem navegador)', () => {
  it('define viewports 390×844 e 1440×900, limiares UX e não gera capturas de tela', () => {
    expect(VIEWPORTS_CONVERSA.map(v => `${v.largura}x${v.altura}`)).toEqual(['390x844', '1440x900'])
    expect(LIMIARES_UX).toMatchObject({ leituraMinPx: 14, falaMinPx: 16, alvoMinPx: 44, maxSubpaineis: 1 })
    const src = readFileSync(new URL('./medir-conversa-mobile.mjs', import.meta.url), 'utf8')
    expect(src).not.toMatch(/\.screenshot\s*\(/)
  })

  it('parseArgs aceita flags esperadas e rejeita --nivel inválido', () => {
    expect(parseArgs([])).toMatchObject({ dist: 'dist', cidade: 'freiburg', nivel: 'A1', json: null, viewports: ['mobile', 'desktop'] })
    expect(parseArgs(['--dist', 'out', '--cidade=cairo', '--nivel', 'B1', '--json=rel.json', '--so-mobile']))
      .toMatchObject({ dist: 'out', cidade: 'cairo', nivel: 'B1', json: 'rel.json', viewports: ['mobile'] })
    expect(parseArgs(['--so-desktop']).viewports).toEqual(['desktop'])
    expect(() => parseArgs(['--nivel', 'C2'])).toThrow(/--nivel inválido/)
  })

  it('retanguloNoViewport e cenaVisivelComPainel validam enquadramento em mobile e desktop', () => {
    expect(retanguloNoViewport({ left: 10, top: 780, right: 320, bottom: 830, width: 310, height: 50 }, VP_MOBILE)).toBe(true)
    expect(retanguloNoViewport({ left: 10, top: 820, right: 320, bottom: 870, width: 310, height: 50 }, VP_MOBILE)).toBe(false)
    expect(retanguloNoViewport(null, VP_MOBILE)).toBe(false)

    // Folha de baixo no celular deixa topo livre; tela cheia (top=0) reprova
    expect(cenaVisivelComPainel({ left: 0, top: 320, right: 390, bottom: 844, width: 390, height: 524 }, VP_MOBILE)).toBe(true)
    expect(cenaVisivelComPainel({ left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 }, VP_MOBILE)).toBe(false)

    // Painel lateral no desktop deixa cena livre à esquerda
    expect(cenaVisivelComPainel({ left: 998, top: 12, right: 1428, bottom: 888, width: 430, height: 876 }, VP_DESKTOP)).toBe(true)
    expect(cenaVisivelComPainel({ left: 0, top: 0, right: 1440, bottom: 900, width: 1440, height: 900 }, VP_DESKTOP)).toBe(false)
  })

  it('resumirMedicaoPainel calcula pisos de leitura, fala e alvos de toque corretamente', () => {
    const ok = resumirMedicaoPainel(amostraConforme(VP_MOBILE), VP_MOBILE)
    expect(ok.menorLeituraPx).toBe(14)
    expect(ok.menorFalaPx).toBe(17)
    expect(ok.menorAlvoPx).toBe(44)
    expect(ok.textosAbaixoPiso).toEqual([])
    expect(ok.falasAbaixoPiso).toEqual([])
    expect(ok.alvosAbaixoPiso).toEqual([])
    expect(ok.campoDentroViewport).toBe(true)
    expect(ok.cenaVisivel).toBe(true)

    const ruim = resumirMedicaoPainel({
      ...amostraConforme(VP_MOBILE),
      textos: [
        { seletor: 'span.cl-orig', fontSize: 15, fala: true, texto: 'Hallo' },
        { seletor: 'span.cl-status', fontSize: 12, fala: false, texto: 'offline' },
      ],
      alvos: [
        { seletor: 'button.cl-ouvir', tag: 'button', width: 36, height: 36 },
        { seletor: 'input', tag: 'input', width: 200, height: 40 },
      ],
    }, VP_MOBILE)
    expect(ruim.textosAbaixoPiso).toHaveLength(1)
    expect(ruim.falasAbaixoPiso).toHaveLength(1)
    expect(ruim.alvosAbaixoPiso).toHaveLength(2)
  })

  it('avaliarInvariantesConversa aprova 390×844 e 1440×900 conformes e reprova cada violação', () => {
    const montarVp = vp => ({
      viewport: vp,
      entrada: { paineisAbertos: 0, abertos: [] },
      pertoMorador: { paineisAbertos: 0, abertos: [] },
      cena: resumirMedicaoPainel(amostraConforme(vp), vp),
      conversaLivre: resumirMedicaoPainel(amostraConforme(vp), vp),
      escalaLetra: { padrao: 17, grande: 19.04, maior: 21.25 },
      errosConsole: [],
    })

    const ok = avaliarInvariantesConversa({ viewports: [montarVp(VP_MOBILE), montarVp(VP_DESKTOP)] })
    expect(ok.aprovado).toBe(true)
    expect(ok.falhas).toEqual([])

    const falha = montarVp(VP_MOBILE)
    falha.entrada.paineisAbertos = 1
    falha.pertoMorador.paineisAbertos = 1
    falha.conversaLivre.maxSubpaineisObservados = 2
    falha.cena.maxCamposObservados = 2
    falha.conversaLivre.maxMicsObservados = 2
    falha.conversaLivre.campoDentroViewport = false
    falha.errosConsole = ['console: erro']
    const res = avaliarInvariantesConversa({ viewports: [falha] })
    expect(res.aprovado).toBe(false)
    expect(res.falhas.some(f => f.includes('zeroPaineisNaEntrada'))).toBe(true)
    expect(res.falhas.some(f => f.includes('zeroPaineisAoAndarPerto'))).toBe(true)
    expect(res.falhas.some(f => f.includes('livreMaxUmSubpainel'))).toBe(true)
    expect(res.falhas.some(f => f.includes('cenaBarraUnica'))).toBe(true)
    expect(res.falhas.some(f => f.includes('livreBarraUnica'))).toBe(true)
    expect(res.falhas.some(f => f.includes('livreCampoNoViewport'))).toBe(true)
    expect(res.falhas.some(f => f.includes('zeroErrosConsole'))).toBe(true)
  })

  it('reprova campo recortado, alvo estreito e chips A1 fora da área visível', () => {
    const amostra = amostraConforme(VP_MOBILE)
    const painel = resumirMedicaoPainel({
      ...amostra, campoVisivel: false, respostasVisiveis: 1,
      alvos: [{ seletor: 'input', tag: 'input', width: 30, height: 44 }],
    }, VP_MOBILE)
    expect(painel.campoDentroViewport).toBe(false)
    expect(painel.alvosAbaixoPiso).toHaveLength(1)
    const rel = avaliarInvariantesConversa({ nivel: 'A1', viewports: [{
      viewport: VP_MOBILE, entrada: { paineisAbertos: 0 }, pertoMorador: { paineisAbertos: 0 },
      cena: painel, conversaLivre: painel, errosConsole: [],
    }] })
    expect(rel.falhas).toEqual(expect.arrayContaining([expect.stringContaining('livreRespostasA1Visiveis')]))
  })
})
