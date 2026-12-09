// Interface da conversa livre (sem navegador): camadas por idioma; alemão não tem romanização.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { atualizarAvisoOffline, MARCA_INTERROMPIDA, placeholderDe, renderAvisoOfflineHtml, renderBalaoHtml, renderBarraVozHtml, renderClFormHtml, renderEnsinoHtml, renderFala, renderPerguntarCidadeHtml, rotaConversaDaUrl, rotuloEstadoVoz, temRomanizacao, TEXTO_MODO_OFFLINE, vozDe } from './conversa-livre.ts'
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
    expect(src).toMatch(/raiz\.addEventListener\('keydown', e => \{[\s\S]*Escape[\s\S]*else fechar\(\)/)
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

describe('conversa livre offline (#657): sem rede não espera o servidor e preserva o progresso local', () => {
  const base = async (over: Partial<import('./conversa-livre.ts').DepsConversaLivre>) => {
    const { criarConversaLivre } = await import('./conversa-livre.ts')
    const { criarConta } = await import('./conta.ts')
    const { FICHAS_KYOTO, PERCURSO_JA } = await import('../content/conversa/kyoto.ts')
    const { curriculoDe } = await import('../content/curriculo/index.ts')
    const { emptyVocabStore } = await import('../core/vocab.ts')
    const mapa = new Map<string, string>()
    const armazenamento = { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => { mapa.set(k, v) } }
    const conta = over.conta ?? criarConta({
      vocabLocal: () => emptyVocabStore(), aoVocabDaConta: () => {}, armazenamento,
      fetch: over.fetch, apiBase: over.apiBase, timeoutMs: over.timeoutMs, semRede: over.semRede, ponteDados: over.ponteDados ?? null,
    })
    const cl = criarConversaLivre({
      conta, fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: curriculoDe('ja')!.itens,
      nivel: () => 'A1', hora: () => 10, tJogo: () => Date.UTC(2026, 11, 7, 10), dinheiro: () => 1000, missao: () => '', revisar: () => [],
      aoResultado: () => {}, aoFechar: () => {},
      armazenamento, fabricaVoz: null, ponteDados: null, ...over,
    })
    return { cl, conta, mapa }
  }
  const ped = (turno: string, entrada: string) => ({ turno, cidade: 'kyoto', npc: 'haruto', entrada, nivel: 'A1' as const, hora: 10, tJogo: Date.UTC(2026, 11, 7, 10), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [] })

  it('navigator.onLine === false com o fetch do navegador: nenhuma chamada, turno local imediato e partida salva', async () => {
    const chamadas: string[] = []
    const original = globalThis.fetch
    globalThis.fetch = (async (u: string) => { chamadas.push(String(u)); return new Promise(() => {}) }) as typeof fetch
    const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false, userAgent: 'teste' }, configurable: true })
    try {
      const { cl, mapa } = await base({})
      const t0 = Date.now()
      await cl.conectar()
      const r1 = await cl.turno(ped('t-off00001', ''))
      const r2 = await cl.turno(ped('t-off00002', 'konnichiwa'))
      expect(Date.now() - t0).toBeLessThan(2000)
      expect(chamadas).toEqual([])
      expect(r1.resposta.fala.length + r2.resposta.fala.length).toBeGreaterThan(0)
      const salvo = JSON.parse(mapa.get('jogo-idiomas:conversa') ?? 'null')
      expect(salvo).toBeTruthy()
      expect(JSON.stringify(salvo)).toContain('haruto')
      expect(JSON.parse(mapa.get('jogo-idiomas:conta') ?? 'null')?.partidaSuja).toBe(true)
      expect(Array.isArray(JSON.parse(mapa.get('jogo-idiomas:fila') ?? 'null'))).toBe(true)
      expect(Number(mapa.get('jogo-idiomas:dadosLocais:marca'))).toBeGreaterThan(0)
    } finally {
      globalThis.fetch = original
      if (nav) Object.defineProperty(globalThis, 'navigator', nav)
      else delete (globalThis as { navigator?: unknown }).navigator
    }
  })

  it('servidor que não responde: o tempo máximo aborta e a conversa segue local', async () => {
    let abortado = false
    const fetchPreso = ((_u: string, init?: RequestInit) => new Promise((_, rej) => {
      init?.signal?.addEventListener('abort', () => { abortado = true; rej(new Error('abort')) })
    })) as typeof fetch
    const { cl, mapa } = await base({ fetch: fetchPreso, timeoutMs: 20, apiBase: '/x/api/' })
    const r = await cl.turno(ped('t-lento0001', ''))
    expect(abortado).toBe(true)
    expect(r.resposta.fala.length).toBeGreaterThan(0)
    expect(mapa.get('jogo-idiomas:conversa')).toBeTruthy()
  })

  it('fetch injetado (testes, app com rede) ignora navigator.onLine e usa a apiBase configurada', async () => {
    const urls: string[] = []
    const f = (async (u: string) => { urls.push(String(u)); return new Response('{}', { status: 500 }) }) as typeof fetch
    const { cl } = await base({ fetch: f, apiBase: '/outra/api/' })
    await cl.conectar()
    expect(urls).toEqual(['/outra/api/conta'])
  })

  it('selo discreto de modo offline (#835): aparece com origem local e some ao voltar para api', async () => {
    expect(renderAvisoOfflineHtml(false)).toBe('<span class="cl-offline" role="status" aria-live="polite" hidden></span>')
    expect(renderAvisoOfflineHtml(true)).toBe(`<span class="cl-offline" role="status" aria-live="polite">${TEXTO_MODO_OFFLINE}</span>`)

    const selo: Pick<HTMLElement, 'hidden' | 'textContent'> = { hidden: true, textContent: '' }
    expect(atualizarAvisoOffline(selo, 'local')).toBe(true)
    expect(selo).toEqual({ hidden: false, textContent: TEXTO_MODO_OFFLINE })
    expect(atualizarAvisoOffline(selo, 'api')).toBe(false)
    expect(selo).toEqual({ hidden: true, textContent: '' })
    expect(atualizarAvisoOffline(selo, 'local')).toBe(true)
    expect(selo).toEqual({ hidden: false, textContent: TEXTO_MODO_OFFLINE })

    // Simula fallback do servidor (`origem: 'local'`) seguido de recuperação (`origem: 'api'`)
    let turnoN = 0
    const respServidor = (origem: 'api' | 'local') => ({
      resultado: {
        turno: `t-srv-${turnoN}`,
        resposta: { fala: [{ orig: 'こんにちは', rom: 'Konnichiwa', pt: 'Olá' }], sentido: 'oi', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'oi', acao: 'nenhuma', item: '', resolveu: [] },
        evidencias: [], venda: null,
        metricas: { modelo: origem === 'local' ? 'local' : 'claude-opus', latenciaMs: 10, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem },
        erros: { novos: [], acertou: [] }, repetido: false,
      },
    })
    const f = (async (u: string) => {
      if (String(u).endsWith('/conta')) return new Response(JSON.stringify({ ok: true, conta: 'c-teste', partida: { registro: { evidencias: [], segundos: {}, erros: [] }, relacoes: {}, turnos: {} } }), { status: 200, headers: { 'content-type': 'application/json' } })
      turnoN++
      return new Response(JSON.stringify(respServidor(turnoN === 1 ? 'local' : 'api')), { status: 200, headers: { 'content-type': 'application/json' } })
    }) as typeof fetch
    const { cl } = await base({ fetch: f, apiBase: '/jogo/api' })
    const rLocal = await cl.turno(ped('t-srv-1', 'olá'))
    expect(rLocal.metricas.origem).toBe('local')
    atualizarAvisoOffline(selo, rLocal.metricas.origem)
    expect(selo.hidden).toBe(false)
    const rApi = await cl.turno(ped('t-srv-2', 'tudo bem?'))
    expect(rApi.metricas.origem).toBe('api')
    atualizarAvisoOffline(selo, rApi.metricas.origem)
    expect(selo.hidden).toBe(true)

    // Ligação real no painel e no CSS (sem navegador)
    const src = readFileSync(new URL('./conversa-livre.ts', import.meta.url), 'utf8')
    expect(src).toContain('${renderAvisoOfflineHtml(false)}')
    expect(src).toContain('atualizarAvisoOffline(offlineEl, r.metricas.origem)')
    const css = readFileSync(new URL('./conversa-livre.css', import.meta.url), 'utf8')
    expect(css).toContain('.cl-offline {')
    expect(css).toContain('.cl-offline[hidden] { display: none }')
  })

  it('contrato cenaPrimeiro (#835): derivada() respeita tanto cenaPrimeiro quanto derivada', async () => {
    const { FICHAS_KYOTO } = await import('../content/conversa/kyoto.ts')
    const { cl } = await base({
      fichas: {
        autoralNormal: { ...FICHAS_KYOTO.haruto, id: 'autoralNormal' },
        autoralCenaPrimeiro: { ...FICHAS_KYOTO.haruto, id: 'autoralCenaPrimeiro', cenaPrimeiro: true },
        fichaDerivada: { ...FICHAS_KYOTO.haruto, id: 'fichaDerivada', derivada: true },
      },
    })
    expect(cl.derivada('autoralNormal')).toBe(false)
    expect(cl.derivada('autoralCenaPrimeiro')).toBe(true)
    expect(cl.derivada('fichaDerivada')).toBe(true)
    expect(cl.derivada('inexistente')).toBe(false)
  })
})

describe('aparte do professor (#852): 1 a 3 itens agrupados, notas longas e RTL árabe', () => {
  it('renderEnsinoHtml devolve vazio para lista vazia e agrupa 1 a 3 itens preservando .cl-ensino', () => {
    expect(renderEnsinoHtml([], tudo, 'en')).toBe('')
    const notaLonga = `${'Explicação completa de uso real em Dublin.\n'.repeat(22)}Troque o substantivo conforme o pedido.`
    const html = renderEnsinoHtml([
      { orig: 'Could I have a ticket, please?', rom: '', pt: 'Eu poderia pegar um bilhete, por favor?', nota: notaLonga },
      { orig: 'Can I get a ticket?', rom: '', pt: 'Posso pegar um bilhete?', nota: 'Mais informal no dia a dia; <tag> escapada.' },
      { orig: 'A single to the centre, please.', rom: '', pt: 'Só ida para o centro, por favor.', nota: 'Muito usado no ônibus e no DART.' },
    ], tudo, 'en')
    expect(html).toContain('<aside class="cl-ensino-grupo" aria-label="Aparte do professor">')
    expect(html).toContain('<span class="cl-ensino-titulo">📘 Aparte do professor</span>')
    expect(html.match(/class="cl-ensino"/g)).toHaveLength(3)
    expect(html).not.toContain('cl-rom')
    expect(html).toContain('&lt;tag&gt; escapada.')
    expect(html).toContain('Troque o substantivo conforme o pedido.')
    // Camadas ocultas continuam funcionando dentro do aparte
    const soOrig = renderEnsinoHtml([{ orig: 'こんにちは', rom: 'Konnichiwa', pt: 'Olá', nota: 'Cumprimento diurno.' }], { orig: true, rom: false, pt: false }, 'ja')
    expect(soOrig).toContain('<span class="cl-rom" hidden>Konnichiwa</span>')
    expect(soOrig).toContain('<span class="cl-pt" hidden>Olá</span>')
  })

  it('árabe (arz): .cl-orig recebe dir="rtl", nota em português fica LTR e nota em árabe (A2/B1) recebe dir="rtl"', () => {
    const html = renderEnsinoHtml([
      { orig: 'لو سمحت، فين المحطة؟', rom: 'Law samaḥt, fēn il-maḥaṭṭa?', pt: 'Com licença, onde fica a estação?', nota: 'Em A1 a explicação vem em português, sempre da esquerda para a direita.' },
      { orig: 'ممكن تساعدني؟', rom: 'Mumkin tisāʿidni?', pt: 'Pode me ajudar?', nota: 'ممكن تستخدمها مع أي فعل للمساعدة.' },
    ], tudo, 'arz')
    expect(html).toContain('<span class="cl-orig" lang="arz" dir="rtl">لو سمحت، فين المحطة؟</span>')
    expect(html).toContain('<small class="cl-ensino-nota">Em A1 a explicação vem em português, sempre da esquerda para a direita.</small>')
    expect(html).toContain('<small class="cl-ensino-nota" lang="arz" dir="rtl">ممكن تستخدمها مع أي فعل للمساعدة.</small>')
    expect(html).not.toContain('<span class="cl-ensino-titulo" dir="rtl">')
  })

  it('painel usa renderEnsinoHtml e CSS mantém agrupamento, quebra segura e aviso offline', () => {
    const src = readFileSync(new URL('./conversa-livre.ts', import.meta.url), 'utf8')
    expect(src).toContain('renderEnsinoHtml(rp.ensino, camadas, ficha.lang)')
    const css = readFileSync(new URL('./conversa-livre.css', import.meta.url), 'utf8')
    expect(css).toContain('.cl-ensino-grupo {')
    expect(css).toContain('.cl-ensino + .cl-ensino {')
    expect(css).toContain('overflow-wrap: anywhere')
    expect(css).toContain('.cl-offline {')
  })
})
