// Interface da conversa livre (sem navegador): camadas por idioma; alemão não tem romanização.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { MARCA_INTERROMPIDA, placeholderDe, renderBalaoHtml, renderBarraVozHtml, renderClFormHtml, renderFala, renderPerguntarCidadeHtml, rotaConversaDaUrl, rotuloEstadoVoz, temRomanizacao, vozDe } from './conversa-livre.ts'
import { criarTelemetria, moradoresParaTeste, normalizarVozes, renderPainelTesteHtml, type MetricaTurnoVoz } from './voz-metricas.ts'
import { FICHAS } from '../content/conversa/index.ts'

const tudo = { orig: true, rom: true, pt: true }
describe('conversa livre: camadas por idioma', () => {
  it('renderFala omite .cl-rom quando a romanização é vazia (alemão)', () => {
    const h = renderFala({ orig: 'Eine Brezel, bitte!', rom: '', pt: 'Um pretzel, por favor!' }, tudo, 'de')
    expect(h).not.toContain('cl-rom')
    expect(h).toContain('<span class="cl-orig" lang="de">Eine Brezel, bitte!</span>')
    expect(h).toContain('cl-pt')
  })
  it('japonês segue com as três camadas', () => {
    expect(renderFala({ orig: 'こんにちは', rom: 'Konnichiwa', pt: 'Olá' }, tudo, 'ja')).toContain('<span class="cl-rom">Konnichiwa</span>')
  })
  it('francês (#555): sem romanização, placeholder e voz fr-FR; renderFala sem .cl-rom', () => {
    expect(temRomanizacao('fr')).toBe(false)
    expect(vozDe('fr')).toBe('fr-FR')
    expect(placeholderDe('fr')).toBe('Escreva em francês ou português…')
    const h = renderFala({ orig: 'Un croissant, s’il vous plaît !', rom: '', pt: 'Um croissant, por favor!' }, tudo, 'fr')
    expect(h).not.toContain('cl-rom')
    expect(h).toContain('<span class="cl-orig" lang="fr">Un croissant, s’il vous plaît !</span>')
    expect(h).toContain('cl-pt')
  })
  it('alemão: sem botão de romanização, placeholder e voz de-DE; ja/zh/arz como antes', () => {
    expect(temRomanizacao('de')).toBe(false)
    expect(temRomanizacao('ja')).toBe(true)
    expect(placeholderDe('de')).toBe('Escreva em alemão ou português…')
    expect(placeholderDe('ja')).toBe('Escreva em japonês, romaji ou português…')
    expect(placeholderDe('arz')).toBe('Escreva em árabe egípcio, transliteração ou português…')
    expect(vozDe('de')).toBe('de-DE')
    expect(vozDe('ja')).toBe('ja-JP')
    expect(vozDe('zh')).toBe('zh-CN')
    expect(vozDe('arz')).toBe('ar-EG')
  })
  it('placeholder sem erro de português em nenhum idioma ("em no idioma" não existe)', () => {
    for (const lang of ['de', 'ja', 'zh', 'arz', 'ar', 'fr', 'xx']) {
      expect(placeholderDe(lang), lang).not.toMatch(/em no idioma/)
      expect(placeholderDe(lang), lang).toMatch(/^Escreva em .+ ou português…$/)
    }
    expect(placeholderDe('ar')).toBe('Escreva em árabe, transliteração ou português…')
    expect(placeholderDe('xx')).toBe('Escreva em outro idioma ou português…')
  })
})

describe('conversa livre: 🎤 e "Perguntar sobre a cidade" (#612)', () => {
  it('o formulário ganha 🎤 (idioma da cidade ou PT) sem mudar placeholder nem direção', () => {
    for (const lang of ['ja', 'zh', 'arz', 'de', 'fr']) {
      const html = renderClFormHtml(lang)
      expect(html).toContain(`placeholder="${placeholderDe(lang)}"`)
      expect(html).toContain('class="cl-mic alvo-toque" data-voz-mic aria-pressed="false"')
      expect(html).toContain('/<span lang="pt">PT</span>')
      expect(html).toContain('<button type="submit" class="alvo-toque" aria-label="enviar">➤</button>')
    }
    expect(renderClFormHtml('arz')).toContain('lang="arz" dir="rtl"')
    const sem = renderClFormHtml('de', { suportado: false, idioma: 'alvo' })
    expect(sem).toContain('Voz indisponível neste navegador')
    expect(sem).not.toContain('cl-voz-idioma')
  })

  it('bloco retrátil com perguntas canônicas, escapando o perfil', () => {
    const html = renderPerguntarCidadeHtml({ npcId: 'k', npcName: '<b>x</b>', npcTone: 'calma', npcLimits: 'chá', lang: 'ja', level: 'A1', suggestions: [] }, true)
    expect(html).toContain('<details class="cl-perguntar" open>')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(html).toContain('<b>Limites</b> chá')
    expect(html).toContain('class="npc-ask-mic alvo-toque"')
  })
})

describe('conversa por voz na tela existente (#678)', () => {
  it('barra de 1 toque: botão 🎙️ (alvo ≥ 44 px pela classe), estado vivo e instrução curta quando destacada', () => {
    const h = renderBarraVozHtml({ ativa: false, destaque: true, estado: 'parado', suportado: true })
    expect(h).toContain('class="cl-voz-btn alvo-toque" aria-pressed="false">🎙️ Conversa por voz</button>')
    expect(h).toContain('cl-voz-destaque')
    expect(h).toContain('Toque uma vez e fale.')
    const ativa = renderBarraVozHtml({ ativa: true, destaque: false, estado: 'interrompido', suportado: true })
    expect(ativa).toContain('aria-pressed="true">⏹ Parar voz')
    expect(ativa).toContain('data-estado="interrompido"')
    expect(ativa).toContain('✋ interrompido')
    for (const e of ['ouvindo', 'pensando', 'falando', 'interrompido', 'texto'] as const) expect(rotuloEstadoVoz(e)).toMatch(new RegExp(e))
    expect(renderBarraVozHtml({ ativa: false, destaque: true, estado: 'parado', suportado: false })).toContain('indisponível')
  })
  it('balão endereçável por índice; a marca (interrompida) é discreta', () => {
    const h = renderBalaoHtml({ orig: 'Langsamer?', rom: '', pt: 'Mais devagar?' }, { orig: true, rom: false, pt: true }, 'de', 2)
    expect(h).toMatch(/^<p class="cl-balao" data-i="2"><button type="button" class="cl-ouvir" aria-label="ouvir">🔊<\/button>/)
    expect(MARCA_INTERROMPIDA).toBe('<small class="cl-interrompida">(interrompida)</small>')
  })
  it('rota jogável: ?conversa=<npc> só com ficha na cidade; nível da URL ou A1; voz e teste', () => {
    const fichas = { hug: {}, lena: {} }
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1'), fichas)).toEqual({ npc: 'lena', nivel: 'A1', voz: true, teste: true })
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg&conversa=hug&voz=1'), fichas)).toEqual({ npc: 'hug', nivel: 'A1', voz: true, teste: false })
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=hug&nivel=A2'), fichas)?.nivel).toBe('A2')
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=hug&nivel=Z9'), fichas)?.nivel).toBe('A1')
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=ninguem'), fichas)).toBeNull()
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=toString'), fichas)).toBeNull()
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg'), fichas)).toBeNull()
    // Frau Hug tem ficha em Freiburg: a URL de teste dela abre direto
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg&nivel=A1&conversa=hug&voz=1&teste=1'), FICHAS.freiburg)?.npc).toBe('hug')
  })
  it('fechar a conversa (✕, Esc, troca de cidade, pagehide) encerra a sessão de voz', () => {
    const src = readFileSync(new URL('./conversa-livre.ts', import.meta.url), 'utf8')
    const corpo = src.slice(src.indexOf('function fechar() {'), src.indexOf("raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar"))
    expect(corpo).toContain('sessao?.encerrar()')
    expect(src).toContain("raiz.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fechar() } })")
    const main = readFileSync(new URL('../main.ts', import.meta.url), 'utf8')
    expect(main).toMatch(/addEventListener\('pagehide'.*encerrarVoz/)
    expect(main).toMatch(/visibilitychange.*hidden.*encerrarVoz/)
  })
})

describe('painel ⏱️ Teste (#678)', () => {
  const m = (n: number, extra: Partial<MetricaTurnoVoz> = {}): MetricaTurnoVoz => ({
    turnoNumero: n, turnoId: `t${n}`, npc: 'lena', perfilAudio: 'alto-falante', interrompeuAnterior: false, origemStt: 'servidor', origemModelo: 'opus',
    origemAudio: 'tts', ancora: 'fim-fala', parteCortadaRegistradaComoOuvida: false, fimFalaParaInicioReproducaoMs: 1234.4, fimFalaParaBytesMs: 1180, ...extra,
  })
  it('telemetria: atualiza por turnoId e o relatório distingue bytes de reprodução e interrupção', () => {
    const t = criarTelemetria()
    t.registrar(m(1))
    t.registrar(m(1, { opusMs: 600 }))
    t.registrar(m(2, { inicioInterrupcaoParaCorteMs: 205, baloesCortados: 2 }))
    expect(t.lista()).toHaveLength(2)
    expect(t.lista()[0].opusMs).toBe(600)
    const r = t.relatorio('iPhone')
    expect(r).toContain('fim→som estimado 1234 ms (bytes 1180)')
    expect(r).toContain('INTERROMPIDO: início→corte 205 ms, 2 balão(ões) cortado(s)')
    expect(r).toContain('"parteCortadaRegistradaComoOuvida": false')
  })
  it('render: resumo, tabela, seletores de perfil e pausa, copiar, moradores e amostras', () => {
    const h = renderPainelTesteHtml({
      turnos: [m(1, { ancora: 'toque' }), m(2, { interrompeuAnterior: true, inicioInterrupcaoParaCorteMs: 190, baloesCortados: 2 })],
      perfil: 'fone', pausaMs: 1500, npcAtual: 'lena', cidade: 'freiburg',
      moradores: moradoresParaTeste({ nico: { id: 'nico', nome: 'Nico' }, hug: { id: 'hug', nome: 'Frau Hug' }, lena: { id: 'lena', nome: 'Lena' } }),
      vozes: normalizarVozes({ vozes: [{ npc: 'lena', nome: 'Lena', voiceId: 'b', candidatas: [{ nome: 'A', voiceId: 'a' }, { nome: 'B', voiceId: 'b' }], roteirizado: '/jogo/voz/lena-1.mp3' }] }),
    })
    expect(h).toContain('interrupção → corte <b class="vt-num">190 ms</b>')
    expect(h).toContain('data-vt-perfil="fone" aria-pressed="true"')
    expect(h).toContain('data-vt-pausa="1500" aria-pressed="true">1,5s')
    expect(h).toContain('>1,0s<')
    expect(h).toContain('>2,0s<')
    expect(h).toContain('data-vt-copiar')
    expect(h.indexOf('data-vt-npc="lena"')).toBeLessThan(h.indexOf('data-vt-npc="hug"'))
    expect(h.indexOf('data-vt-npc="hug"')).toBeLessThan(h.indexOf('data-vt-npc="nico"'))
    expect(h).toContain('vt-destaque" data-vt-npc="hug"')
    expect(h).toContain('🎧 Amostras de voz')
    expect(h).toContain('data-vt-amostra="lena" data-vt-cand="1"')
    expect(h).toContain('▶ B ✓')
    expect(h).toContain('data-vt-roteiro="/jogo/voz/lena-1.mp3"')
    expect(h).toContain('<tr class="vt-int">')
  })
  it('amostras indisponíveis não quebram o painel; vozes como mapa também são lidas', () => {
    const h = renderPainelTesteHtml({ turnos: [], perfil: 'alto-falante', pausaMs: 1000, npcAtual: 'hug', cidade: 'freiburg', moradores: [], vozes: null })
    expect(h).toContain('Amostras de voz indisponíveis agora.')
    expect(h).toContain('Toque em 🎙️ e fale.')
    expect(normalizarVozes({ vozes: { hug: { nome: 'Frau Hug', candidatas: [{ name: 'Bärbel' }] } } })).toEqual([
      { npc: 'hug', nome: 'Frau Hug', candidatas: [{ idx: 0, nome: 'Bärbel', voiceId: undefined, escolhida: false, nota: undefined }], roteirizado: undefined },
    ])
    expect(normalizarVozes(null)).toEqual([])
  })
})
