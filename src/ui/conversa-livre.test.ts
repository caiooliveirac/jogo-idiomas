// Interface da conversa livre (sem navegador): camadas por idioma; alemão não tem romanização.
import { describe, expect, it } from 'vitest'
import { placeholderDe, renderClFormHtml, renderFala, renderPerguntarCidadeHtml, temRomanizacao, vozDe } from './conversa-livre.ts'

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
})
