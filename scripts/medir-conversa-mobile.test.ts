// Testes unitários das funções puras de scripts/medir-conversa-mobile.mjs (sem navegador).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  CENARIOS_SUPORTADOS,
  LIMIARES_UX,
  PERGUNTA_CENARIO_MAEVE,
  VIEWPORTS_CONVERSA,
  avaliarInvariantesConversa,
  cenaVisivelComPainel,
  montarUrlJogo,
  parseArgs,
  resumirMedicaoPainel,
  resumirTranscricaoCurta,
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
    expect(CENARIOS_SUPORTADOS).toContain('maeve')
    const src = readFileSync(new URL('./medir-conversa-mobile.mjs', import.meta.url), 'utf8')
    expect(src).not.toMatch(/\.screenshot\s*\(/)
  })

  it('parseArgs aceita --url, --npc, --cenario maeve e rejeita valores inválidos', () => {
    expect(parseArgs([])).toMatchObject({ dist: 'dist', url: null, cidade: 'freiburg', npc: null, cenario: null, nivel: 'A1', json: null, viewports: ['mobile', 'desktop'] })
    expect(parseArgs(['--dist', 'out', '--cidade=cairo', '--nivel', 'B1', '--json=rel.json', '--so-mobile']))
      .toMatchObject({ dist: 'out', cidade: 'cairo', nivel: 'B1', json: 'rel.json', viewports: ['mobile'] })
    expect(parseArgs(['--cenario', 'maeve', '--so-mobile']))
      .toMatchObject({ cenario: 'maeve', cidade: 'dublin', npc: 'maeve', viewports: ['mobile'] })
    expect(parseArgs(['--url', 'https://idiomas.mnrs.com.br/jogo/', '--cidade', 'dublin', '--npc', 'maeve', '--cenario=maeve']))
      .toMatchObject({ url: 'https://idiomas.mnrs.com.br/jogo/', cidade: 'dublin', npc: 'maeve', cenario: 'maeve' })
    expect(parseArgs(['--so-desktop']).viewports).toEqual(['desktop'])
    expect(() => parseArgs(['--nivel', 'C2'])).toThrow(/--nivel inválido/)
    expect(() => parseArgs(['--cenario', 'desconhecido'])).toThrow(/--cenario inválido/)
    expect(() => parseArgs(['--url', 'ftp://invalido'])).toThrow(/--url inválido/)

    const urlMontada = montarUrlJogo('https://idiomas.mnrs.com.br/jogo-preview/p1/?foo=1', { cidade: 'dublin', nivel: 'A1' })
    expect(urlMontada).toContain('foo=1')
    expect(urlMontada).toContain('cidade=dublin')
    expect(urlMontada).toContain('nivel=A1')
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
    const rel = avaliarInvariantesConversa({
      nivel: 'A1',
      viewports: [{
        viewport: VP_MOBILE,
        entrada: { paineisAbertos: 0 },
        pertoMorador: { paineisAbertos: 0 },
        cena: painel,
        conversaLivre: painel,
        errosConsole: [],
      }],
    })
    expect(rel.falhas).toEqual(expect.arrayContaining([expect.stringContaining('livreRespostasA1Visiveis')]))
  })

  it('avalia cenário Maeve (falha simulada, preservação, retomada sem duplicar) e imprime transcrição curta com origem/motivo', () => {
    const cenarioOk = {
      nome: 'maeve',
      npc: 'maeve',
      turnos: [
        {
          etapa: 'abertura',
          entrada: '',
          turnoId: 't-0',
          origem: 'api',
          motivoLocal: null,
          detalheLocal: '',
          falas: ['Hi! Welcome to Trinity! Have you seen the Book of Kells yet?'],
          sugestoesVisiveis: ['Yes, I love it!', 'What is the Book of Kells?'],
          rodape: '',
        },
        {
          etapa: 'falha-simulada',
          entrada: PERGUNTA_CENARIO_MAEVE,
          turnoId: 't-1',
          origem: 'local',
          motivoLocal: 'provedor',
          detalheLocal: 'teto-diario',
          limiteLocal: true,
          perguntaPreservada: true,
          controleRetomarVisivel: true,
          baloesJogador: 1,
          repetiuAbertura: false,
          sugestoesSemApresentacaoGenerica: true,
          falas: ['Sorry, I’m a bit tied up right now. Catch me in a minute!'],
          sugestoesVisiveis: ['It’s beautiful!', 'What is the Book of Kells?'],
          rodape: 'modelo indisponível ou no limite agora: modo local',
        },
        {
          etapa: 'retomada',
          entrada: PERGUNTA_CENARIO_MAEVE,
          turnoIdAnterior: 't-1',
          turnoId: 't-2',
          turnoIdNovo: true,
          origem: 'api',
          motivoLocal: null,
          detalheLocal: '',
          baloesJogador: 1,
          avisoSubstituido: true,
          falas: ['The monks worked in scriptoria for years using lapis lazuli and gold leaf.'],
          sugestoesVisiveis: ['Did they use real gold?', 'Can we see the Long Room?'],
          rodape: '',
        },
      ],
    }

    const linhas = resumirTranscricaoCurta(cenarioOk)
    expect(linhas).toHaveLength(3)
    expect(linhas[0]).toContain('origem=api')
    expect(linhas[1]).toContain('origem=local(provedor:teto-diario)')
    expect(linhas[1]).toContain('preservada=true')
    expect(linhas[2]).toContain('baloesJogador=1')
    expect(linhas[2]).toContain('turnoNovo=true')

    const ok = avaliarInvariantesConversa({
      cenario: 'maeve',
      nivel: 'A1',
      urlRemota: false,
      viewports: [{
        viewport: VP_MOBILE,
        conversaLivre: resumirMedicaoPainel(amostraConforme(VP_MOBILE), VP_MOBILE),
        cenario: cenarioOk,
        errosConsole: [],
      }],
    })
    expect(ok.aprovado).toBe(true)
    expect(ok.falhas).toEqual([])

    // Reprova falso "sem conexão" em erro de provedor e duplicação de balão na retomada
    const cenarioRuim = structuredClone(cenarioOk)
    cenarioRuim.turnos[1].rodape = 'sem conexão: conversa local'
    cenarioRuim.turnos[2].baloesJogador = 2
    cenarioRuim.turnos[1].falas.push(cenarioRuim.turnos[0].falas[0])
    cenarioRuim.turnos[1].sugestoesVisiveis = ['Do you like music?', 'I like the park.']
    cenarioRuim.turnos[2].falas.push(cenarioRuim.turnos[1].falas[0])
    const ruim = avaliarInvariantesConversa({
      cenario: 'maeve',
      nivel: 'A1',
      urlRemota: false,
      viewports: [{
        viewport: VP_MOBILE,
        conversaLivre: resumirMedicaoPainel(amostraConforme(VP_MOBILE), VP_MOBILE),
        cenario: cenarioRuim,
        errosConsole: [],
      }],
    })
    expect(ruim.aprovado).toBe(false)
    expect(ruim.falhas.some(f => f.includes('cenarioFalhaIndicaLimite'))).toBe(true)
    expect(ruim.falhas.some(f => f.includes('cenarioRetomadaSemDuplicar'))).toBe(true)
  })
})
