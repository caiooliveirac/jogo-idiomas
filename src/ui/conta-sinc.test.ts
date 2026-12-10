// Sincronização bidirecional ponta a ponta (issue #747 / missão #736):
// criarApp + criarArmazem({ memoria: true }) + duas instâncias de criarConta (Navegador A e Navegador B).
// Cobre: identidade Cloudflare Access sem código, save inteiro + preferências sem duplicar vocab,
// offline concorrente sem perda, recuperação após perda de cookie, pull ao vivo (jogo:app-ativo,
// visibilitychange, timer), keepalive no despachar, vincular preservando livros locais e aplicação
// em memória sem interromper cena/conversa em curso.
import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DISCOVERIES } from '../content/descobertas/index.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import type { Evidencia } from '../core/conversa/tipos.ts'
import { newGame } from '../core/game.ts'
import { isBlocked } from '../core/map.ts'
import { captureMemory } from './pedagogia-bridge.ts'
import { saveV } from '../core/pedagogia.ts'
import { migrate, type SavedState } from '../core/pedagogia.ts'
import { newHero } from '../core/rpg.ts'
import { agoraJogo } from '../core/tempo.ts'
import { emptyVocabStore, mergeVocab, saveWord, vocabKey, type VocabStore } from '../core/vocab.ts'
import { criarVerificadorAccess, type Jwk, type VerificadorAccess } from '../../server/access.ts'
import { criarApp } from '../../server/app.ts'
import { criarArmazem } from '../../server/armazem.ts'
import { MUNDO } from '../../server/teste-api.ts'
import { aplicarSaveNoJogo, criarConta, mesclarSaveConta, type SaveConta } from './conta.ts'
import { gravarPreferenciasLocais, lerPreferenciasLocais, type PreferenciasLocais } from './dados-locais.ts'

const TEAM = 'equipe-ui-sinc.cloudflareaccess.com'
const ISS = `https://${TEAM}`
const AUD = 'aud-ui-sinc'
const EMAIL_DONO = 'jogador@exemplo.invalid'
const T0 = Date.UTC(2026, 11, 8, 15, 0, 0)
const OHNE = 'de.gram.preposicao-ohne-acusativo'
const PEDIR = 'de.can.pedir-comida-e-bebida'

const servidores: Server[] = []
const contasParaDesligar: { desligar(): void }[] = []

afterEach(() => {
  for (const c of contasParaDesligar.splice(0)) c.desligar()
  for (const s of servidores.splice(0)) s.close()
  vi.useRealTimers()
})

function criarChave() {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const jwk = { ...(publicKey.export({ format: 'jwk' }) as Jwk), kid: 'kid-ui-1', use: 'sig', alg: 'RS256' }
  return { kid: 'kid-ui-1', privateKey, jwk }
}

function jwtUsuario(email: string, priv: KeyObject, kid: string, t = T0): string {
  const s = Math.floor(t / 1000)
  const h = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }), 'utf8').toString('base64url')
  const p = Buffer.from(JSON.stringify({ iss: ISS, aud: [AUD], email, sub: `sub-${email}`, iat: s - 10, exp: s + 7200 }), 'utf8').toString('base64url')
  const sig = sign('sha256', Buffer.from(`${h}.${p}`, 'ascii'), priv).toString('base64url')
  return `${h}.${p}.${sig}`
}

async function subirServidor(opts: { access?: VerificadorAccess; tInicial?: number } = {}) {
  let t = opts.tInicial ?? T0
  const relogio = () => (t += 1000)
  const armazem = criarArmazem('', { memoria: true, agora: () => t })
  const srv = createServer(criarApp({
    armazem,
    access: opts.access,
    modelo: async () => null,
    mundo: MUNDO,
    agora: relogio,
    info: {},
    cookieSeguro: false,
  }))
  servidores.push(srv)
  await new Promise<void>(r => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/jogo/api`
  return {
    base,
    armazem,
    agora: () => t,
    avancar: (ms: number) => { t += ms },
  }
}

function armazenamentoMemoria() {
  const m = new Map<string, string>()
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v) },
  }
}

interface NavegadorSimulado {
  conta: ReturnType<typeof criarConta>
  storage: ReturnType<typeof armazenamentoMemoria>
  saved: () => SavedState
  prefs: () => PreferenciasLocais
  vocab: () => VocabStore
  definirSaved: (fn: (s: SavedState) => void, agoraMs?: number) => void
  definirPrefs: (p: PreferenciasLocais, agoraMs?: number) => void
  definirRede: (ligada: boolean) => void
  limparCookie: () => void
  cookie: () => string
  pedidos: { metodo: string; rota: string; corpo: unknown; keepalive?: boolean }[]
  eventosSave: { save: SaveConta; mudou: boolean; origem?: string }[]
}

function criarNavegador(opts: {
  apiBase: string
  aparelho: string
  jwt?: string
  agora: () => number
  intervaloPullMs?: number
  debounceSaveMs?: number
  storageInicial?: ReturnType<typeof armazenamentoMemoria>
  savedInicial?: SavedState
  ecoSave?: boolean
  antesDaResposta?: (metodo: string, rota: string) => Promise<void>
}): NavegadorSimulado {
  const storage = opts.storageInicial ?? armazenamentoMemoria()
  let saved: SavedState = opts.savedInicial ? structuredClone(opts.savedInicial) : migrate(null)
  let atualizadoEm = saved.ultimaSessao ?? 0
  let redeLigada = true
  let cookie = ''
  const pedidos: NavegadorSimulado['pedidos'] = []
  const eventosSave: NavegadorSimulado['eventosSave'] = []

  const fetchSimulado: typeof fetch = async (input, init) => {
    if (!redeLigada) throw new Error('sem rede')
    const url = String(input)
    const rota = url.replace(opts.apiBase, '')
    const metodo = init?.method ?? 'GET'
    const corpo = init?.body ? JSON.parse(String(init.body)) : undefined
    pedidos.push({ metodo, rota, corpo, keepalive: init?.keepalive })
    const headers: Record<string, string> = {}
    if (init?.headers) {
      const h = init.headers as Record<string, string>
      for (const [k, v] of Object.entries(h)) headers[k] = v
    }
    if (cookie) headers.cookie = cookie
    if (opts.jwt) headers['cf-access-jwt-assertion'] = opts.jwt
    const r = await fetch(url, { method: metodo, headers, body: init?.body })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.split(';')[0]
    await opts.antesDaResposta?.(metodo, rota)
    return r
  }

  const conta = criarConta({
    apiBase: opts.apiBase,
    aparelho: opts.aparelho,
    armazenamento: storage,
    ponteDados: null,
    fetch: fetchSimulado,
    semRede: () => !redeLigada,
    agora: opts.agora,
    intervaloPullMs: opts.intervaloPullMs ?? 60_000,
    debounceSaveMs: opts.debounceSaveMs ?? 2500,
    vocabLocal: () => saved.vocab,
    aoVocabDaConta: v => {
      saved.vocab = mergeVocab(saved.vocab, v)
    },
    saveLocal: () => ({
      v: 1,
      atualizadoEm,
      aparelho: opts.aparelho,
      memoria: structuredClone(saved),
      preferencias: lerPreferenciasLocais(storage),
    }),
    aoSaveDaConta: (remoto, info) => {
      eventosSave.push({ save: remoto, mudou: info.mudou, origem: info.origem })
      if (!info.mudou) return
      const mesclado = remoto
      saved = mesclado.memoria
      atualizadoEm = mesclado.alteradoEm ?? mesclado.atualizadoEm
      gravarPreferenciasLocais(storage, mesclado.preferencias, null)
      if (opts.ecoSave) conta.saveMudou()
    },
  })
  contasParaDesligar.push(conta)

  return {
    conta,
    storage,
    saved: () => saved,
    prefs: () => lerPreferenciasLocais(storage),
    vocab: () => saved.vocab,
    definirSaved(fn, agoraMs) {
      fn(saved)
      atualizadoEm = agoraMs ?? opts.agora()
      saved.ultimaSessao = atualizadoEm
      conta.saveMudou()
    },
    definirPrefs(p, agoraMs) {
      gravarPreferenciasLocais(storage, p, null)
      atualizadoEm = agoraMs ?? opts.agora()
      conta.saveMudou()
    },
    definirRede(ligada) { redeLigada = ligada },
    limparCookie() { cookie = '' },
    cookie: () => cookie,
    pedidos,
    eventosSave,
  }
}

const evidenciaPratica = (tentativa: string, item = OHNE, t = T0): Evidencia[] => [{
  item,
  nivel: 'recuperado',
  modo: 'autonoma',
  iniciativa: 'jogador',
  apoios: [],
  t,
  onde: 'caderno:item',
  npc: 'caderno',
  trecho: 'Ohne Milch, bitte',
  conversa: '',
  tentativa,
  id: `${tentativa}#0`,
  origem: 'caderno',
  canal: 'escrita',
}]

function alvoEventos() {
  const ouvintes = new Map<string, Set<EventListener>>()
  return {
    addEventListener(tipo: string, fn: EventListenerOrEventListenerObject) {
      const f = typeof fn === 'function' ? fn : fn.handleEvent.bind(fn)
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set())
      ouvintes.get(tipo)!.add(f)
    },
    removeEventListener(tipo: string, fn: EventListenerOrEventListenerObject) {
      const f = typeof fn === 'function' ? fn : fn.handleEvent.bind(fn)
      ouvintes.get(tipo)?.delete(f)
    },
    disparar(tipo: string) {
      for (const f of [...(ouvintes.get(tipo) ?? [])]) f({ type: tipo } as Event)
    },
    contar(tipo: string) {
      return ouvintes.get(tipo)?.size ?? 0
    },
  }
}

describe('sincronização bidirecional de conta e save inteiro (#747)', () => {
  it('ponta a ponta: Navegador A joga e Navegador B abre zerado com mesmo JWT (sem código) e recebe estado idêntico', async () => {
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirServidor({ access })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)

    const navA = criarNavegador({ apiBase: srv.base, aparelho: 'Chrome Mac', jwt, agora: srv.agora })
    const navB = criarNavegador({ apiBase: srv.base, aparelho: 'Safari iPhone', jwt, agora: srv.agora })

    // A joga: muda cidade, herói, nível, dinheiro, missões, preferências, vocabulário e Caderno
    navA.definirSaved(s => {
      const hero = newHero('kyoto')
      hero.level = 3
      hero.xp = 140
      hero.money = 3450
      hero.collection = ['schiffle', 'omamori']
      hero.items = { brezel: 2 }
      hero.friends = { lena: 4, haruto: 2 }
      s.hero = hero
      s.level = 'A2'
      s.visitas = 4
      s.lenaAmiga = true
      s.relogio = T0 + 180_000
      s.progresso.freiburg = {
        flags: ['devolvido', 'padaria'],
        boat: 'devolvido',
        evidence: [],
        savedByChallenge: {},
        choiceReasons: { 'freiburg-padaria-pedido': 'habilidade' },
      }
      s.world = {
        freiburg: {
          flags: ['devolvido', 'padaria'],
          completedStorylets: ['lena-barco'],
          npcMemory: { lena: { affinity: 3, tags: ['amiga'], priceDelta: -20, clues: [], completed: ['lena-barco'], interactions: 4 } },
        },
      }
      s.diary = {
        v: 1,
        entries: [{ id: 'pista:kyoto-cha', city: 'kyoto', kind: 'pista', title: 'Chá em Gion', detail: 'Encontrar Haruto', t: T0 + 50 }],
      }
      saveWord(s.vocab, { lang: 'ja', termo: '水', pt: 'água', contexto: 'casa de chá', fonte: 'dialogo', now: T0 + 60 })
    }, T0 + 100)
    navA.definirPrefs({
      camadas: { orig: true, rom: false, pt: true },
      estiloAndar: 2,
      conversaContinua: true,
      carimbosVistos: { freiburg: 3, kyoto: 1 },
    }, T0 + 120)
    navA.conta.vocabMudou()
    navA.conta.registrar(evidenciaPratica('p-a-0001', OHNE, T0 + 130))

    expect(await navA.conta.sincronizar()).toBe(true)
    expect(navA.conta.estado()).toBe('sincronizado')
    expect(navA.conta.identidadeAtiva()).toBe(true)
    expect(navA.conta.aparelhos()).toBe(1)

    // Verifica que PUT /conta/save não duplicou as entradas de vocab já subidas por PUT /conta/vocab
    const putSaveA = navA.pedidos.find(p => p.metodo === 'PUT' && p.rota === '/conta/save')
    expect(putSaveA).toBeDefined()
    expect(Object.keys((putSaveA!.corpo as { save: SaveConta }).save.memoria.vocab.entries)).toEqual([])
    expect(navA.pedidos.some(p => p.metodo === 'PUT' && p.rota === '/conta/vocab')).toBe(true)

    // Navegador B abre zerado, sem cookie e sem código: aoAbrir() conecta automaticamente via JWT
    expect(navB.conta.contaId()).toBe('')
    navB.conta.aoAbrir()
    await vi.waitFor(() => {
      expect(navB.conta.contaId()).toBe(navA.conta.contaId())
      expect(navB.saved().hero?.city).toBe('kyoto')
    })

    // B recebe exatamente o mesmo estado (cidade, herói, nível, dinheiro, missões, diário, preferências, vocab, Caderno)
    expect(navB.conta.identidadeAtiva()).toBe(true)
    expect(navB.conta.aparelhos()).toBe(2)
    expect(navB.conta.ultimoAparelho()).toBe('Chrome Mac')
    expect(navB.saved().hero).toMatchObject({ city: 'kyoto', level: 3, xp: 140, money: 3450, items: { brezel: 2 }, friends: { lena: 4, haruto: 2 } })
    expect(navB.saved().hero?.collection).toEqual(['omamori', 'schiffle'])
    expect(navB.saved().level).toBe('A2')
    expect(navB.saved().visitas).toBe(4)
    expect(navB.saved().lenaAmiga).toBe(true)
    expect(navB.saved().progresso.freiburg?.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria']))
    expect(navB.saved().world?.freiburg?.completedStorylets).toContain('lena-barco')
    expect(navB.saved().diary?.entries.map(e => e.id)).toContain('pista:kyoto-cha')
    expect(navB.vocab().entries['ja:水']?.pt).toBe('água')
    expect(navB.prefs()).toEqual({
      camadas: { orig: true, rom: false, pt: true },
      estiloAndar: 2,
      conversaContinua: true,
      carimbosVistos: { freiburg: 3, kyoto: 1 },
    })
    expect(navB.conta.partida().registro.indice?.de?.[OHNE]?.n).toEqual([0, 0, 1, 0])
    expect(navB.eventosSave.some(e => e.mudou && e.origem === 'Chrome Mac')).toBe(true)
    // B virgem não mandou PUT /conta/save por cima do save de A
    expect(navB.pedidos.some(p => p.metodo === 'PUT' && p.rota === '/conta/save')).toBe(false)
  })

  it('offline concorrente: A e B jogam sem rede em paralelo e reconectam sem perder evidência, missão, descoberta nem diário', async () => {
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirServidor({ access })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)

    const navA = criarNavegador({ apiBase: srv.base, aparelho: 'MacBook', jwt, agora: srv.agora })
    const navB = criarNavegador({ apiBase: srv.base, aparelho: 'iPhone', jwt, agora: srv.agora })

    // Ambos ligam inicialmente na mesma conta
    expect(await navA.conta.conectar()).toBe(true)
    expect(await navB.conta.conectar()).toBe(true)
    expect(navB.conta.contaId()).toBe(navA.conta.contaId())

    // Ambos ficam offline
    navA.definirRede(false)
    navB.definirRede(false)

    // A joga offline em Freiburg: missão, evidência, diário e carimbo
    navA.definirSaved(s => {
      const h = newHero('freiburg')
      h.money = 1200
      h.collection = ['schiffle']
      s.hero = h
      s.progresso.freiburg = { flags: ['devolvido', 'padaria'], boat: 'devolvido', evidence: [], savedByChallenge: {}, choiceReasons: {} }
      s.diary = { v: 1, entries: [{ id: 'diario-a', city: 'freiburg', kind: 'pista', title: 'Nota A', detail: 'Feita offline em A', t: T0 + 1000 }] }
    }, T0 + 1000)
    navA.definirPrefs({ carimbosVistos: { freiburg: 2 } }, T0 + 1000)
    navA.conta.registrar(evidenciaPratica('p-off-A', OHNE, T0 + 1100))

    // B joga offline em Strasbourg: descoberta, missão, evidência, diário e carimbo (mais recente)
    navB.definirSaved(s => {
      const h = newHero('strasbourg')
      h.money = 1850
      h.collection = ['croissant']
      s.hero = h
      s.progresso.strasbourg = { flags: ['roux', 'henri'], boat: 'antes', evidence: [], savedByChallenge: {}, choiceReasons: {} }
      s.discoveries = {
        'freiburg-ponto-agua': {
          discoveryId: 'freiburg-ponto-agua',
          stage: 'destino-descoberto',
          variantId: 'v1',
          inspectedSource: true,
          inspectedTargets: ['fonte'],
          hintUsed: false,
          wrongAttempts: 0,
          wrongArrivals: 0,
          firstTry: true,
          resolvedFirstTry: true,
          assists: [],
          rewarded: { discover: true },
          completedVariants: [],
          updatedAt: T0 + 5000,
        },
      }
      s.diary = { v: 1, entries: [{ id: 'diario-b', city: 'strasbourg', kind: 'pista', title: 'Nota B', detail: 'Feita offline em B', t: T0 + 5000 }] }
    }, T0 + 5000)
    navB.definirPrefs({ carimbosVistos: { strasbourg: 1 }, estiloAndar: 3 }, T0 + 5000)
    navB.conta.registrar(evidenciaPratica('p-off-B', PEDIR, T0 + 5100))

    expect(navA.conta.estado()).toBe('aguardando')
    expect(navB.conta.estado()).toBe('aguardando')

    // Reconectam em sequência; depois A puxa o resultado final
    navA.definirRede(true)
    navB.definirRede(true)
    expect(await navA.conta.sincronizar()).toBe(true)
    expect(await navB.conta.sincronizar()).toBe(true)
    expect(await navA.conta.sincronizar()).toBe(true)

    for (const nav of [navA, navB]) {
      expect(nav.conta.estado()).toBe('sincronizado')
      expect(nav.conta.pendentes()).toBe(0)
      // Evidências de A e B preservadas
      expect(nav.conta.partida().registro.indice?.de?.[OHNE]?.n[2]).toBe(1)
      expect(nav.conta.partida().registro.indice?.de?.[PEDIR]?.n[2]).toBe(1)
      // Missões das duas cidades, descoberta, diário, coleção e carimbos preservados
      expect(nav.saved().progresso.freiburg?.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria']))
      expect(nav.saved().progresso.strasbourg?.flags).toEqual(expect.arrayContaining(['roux', 'henri']))
      expect(nav.saved().discoveries?.['freiburg-ponto-agua']?.stage).toBe('destino-descoberto')
      expect(nav.saved().diary?.entries.map(e => e.id).sort()).toEqual(['diario-a', 'diario-b'])
      expect(nav.saved().hero?.collection.sort()).toEqual(['croissant', 'schiffle'])
      expect(nav.prefs().carimbosVistos).toEqual({ freiburg: 2, strasbourg: 1 })
      // Campos LWW ficaram com B (mais recente)
      expect(nav.saved().hero?.city).toBe('strasbourg')
      expect(nav.saved().hero?.money).toBe(1850)
      expect(nav.prefs().estiloAndar).toBe(3)
    }
  })

  it('recuperação após perda de cookie: B limpa cookie (e mesmo storage) e reconecta com o mesmo JWT recuperando a conta', async () => {
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirServidor({ access })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)

    const navA = criarNavegador({ apiBase: srv.base, aparelho: 'Desktop', jwt, agora: srv.agora })
    navA.definirSaved(s => {
      const h = newHero('cairo')
      h.money = 999
      s.hero = h
      s.level = 'B1'
    }, T0 + 100)
    navA.conta.registrar(evidenciaPratica('p-rec-1', OHNE, T0 + 150))
    expect(await navA.conta.sincronizar()).toBe(true)

    // B entra, perde apenas o cookie e sincroniza: servidor re-emite cookie via JWT e mantém a conta
    const navB = criarNavegador({ apiBase: srv.base, aparelho: 'iPad', jwt, agora: srv.agora })
    expect(await navB.conta.conectar()).toBe(true)
    expect(navB.cookie()).toContain('jogo_sessao=')
    navB.limparCookie()
    expect(navB.cookie()).toBe('')
    expect(await navB.conta.sincronizar()).toBe(true)
    expect(navB.cookie()).toContain('jogo_sessao=')
    expect(navB.conta.contaId()).toBe(navA.conta.contaId())
    expect(navB.saved().hero?.city).toBe('cairo')
    expect(navB.saved().hero?.money).toBe(999)

    // B perde cookie E storage local (novo navegador limpo): recupera tudo com o mesmo JWT
    const navBLimpo = criarNavegador({ apiBase: srv.base, aparelho: 'iPad Limpo', jwt, agora: srv.agora })
    expect(await navBLimpo.conta.conectar()).toBe(true)
    expect(navBLimpo.conta.contaId()).toBe(navA.conta.contaId())
    expect(navBLimpo.saved().hero?.city).toBe('cairo')
    expect(navBLimpo.saved().level).toBe('B1')
    expect(navBLimpo.conta.partida().registro.indice?.de?.[OHNE]?.n[2]).toBe(1)
  })

  it('pull ao vivo: A faz novos progressos e B recebe via jogo:app-ativo, visibilitychange e timer periódico sem recarregar', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirServidor({ access })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)

    const navA = criarNavegador({ apiBase: srv.base, aparelho: 'Mac', jwt, agora: srv.agora, intervaloPullMs: 0 })
    const navB = criarNavegador({ apiBase: srv.base, aparelho: 'iPhone', jwt, agora: srv.agora, intervaloPullMs: 60_000 })

    expect(await navA.conta.conectar()).toBe(true)
    expect(await navB.conta.conectar()).toBe(true)

    const janela = alvoEventos()
    const doc = { ...alvoEventos(), visibilityState: 'visible' as DocumentVisibilityState }
    navB.conta.ligar(janela, doc)

    // 1) A avança dinheiro e missão → B recebe ao disparar `jogo:app-ativo` (app Apple voltando ao primeiro plano)
    srv.avancar(10_000)
    navA.definirSaved(s => {
      const h = newHero('freiburg')
      h.money = 2222
      s.hero = h
      s.progresso.freiburg = { flags: ['devolvido'], boat: 'devolvido', evidence: [], savedByChallenge: {}, choiceReasons: {} }
    }, srv.agora())
    expect(await navA.conta.sincronizar()).toBe(true)

    janela.disparar('jogo:app-ativo')
    await vi.waitFor(() => { expect(navB.saved().hero?.money).toBe(2222) })
    expect(navB.saved().progresso.freiburg?.flags).toContain('devolvido')

    // 2) A atualiza preferência e diário → B recebe ao voltar visível (`visibilitychange`)
    srv.avancar(10_000)
    navA.definirSaved(s => {
      s.diary = { v: 1, entries: [{ id: 'ep-vivo', city: 'freiburg', kind: 'pista', title: 'Ao vivo', detail: 'Puxado sem reload', t: srv.agora() }] }
    }, srv.agora())
    navA.definirPrefs({ conversaContinua: true }, srv.agora())
    expect(await navA.conta.sincronizar()).toBe(true)

    doc.visibilityState = 'hidden'
    doc.disparar('visibilitychange')
    doc.visibilityState = 'visible'
    doc.disparar('visibilitychange')
    await vi.waitFor(() => { expect(navB.saved().diary?.entries.some(e => e.id === 'ep-vivo')).toBe(true) })
    expect(navB.prefs().conversaContinua).toBe(true)

    // 3) A faz novo progresso → B recebe pelo timer periódico (60s) enquanto visível e online
    srv.avancar(10_000)
    navA.definirSaved(s => {
      s.hero!.money = 3333
      s.level = 'B1'
    }, srv.agora())
    expect(await navA.conta.sincronizar()).toBe(true)

    await vi.advanceTimersByTimeAsync(60_000)
    await vi.waitFor(() => { expect(navB.saved().hero?.money).toBe(3333) })
    expect(navB.saved().level).toBe('B1')

    // 4) B altera save e oculta a aba: despachar() envia PUT /conta/save com keepalive: true
    navB.definirSaved(s => { s.hero!.money = 4444 }, srv.agora() + 5000)
    doc.visibilityState = 'hidden'
    doc.disparar('visibilitychange')
    expect(navB.pedidos.some(p => p.metodo === 'PUT' && p.rota === '/conta/save' && p.keepalive === true)).toBe(true)

    // 5) desligar() limpa listeners e timers sem deixar vazamento
    const pedidosAntes = navB.pedidos.length
    navB.conta.desligar()
    expect(janela.contar('jogo:app-ativo')).toBe(0)
    expect(janela.contar('online')).toBe(0)
    expect(janela.contar('focus')).toBe(0)
    expect(janela.contar('pagehide')).toBe(0)
    expect(doc.contar('visibilitychange')).toBe(0)
    await vi.advanceTimersByTimeAsync(180_000)
    expect(navB.pedidos.length).toBe(pedidosAntes)
  })

  it('saveMudou aplica debounce e agrupa múltiplas gravações num único PUT /conta/save', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const srv = await subirServidor()
    const nav = criarNavegador({ apiBase: srv.base, aparelho: 'Mac', agora: srv.agora, debounceSaveMs: 2500, intervaloPullMs: 0 })
    expect(await nav.conta.conectar()).toBe(true)
    const putsAntes = nav.pedidos.filter(p => p.metodo === 'PUT' && p.rota === '/conta/save').length

    nav.definirSaved(s => { s.hero = { ...newHero('freiburg'), money: 100 } }, T0 + 100)
    nav.definirSaved(s => { s.hero!.money = 200 }, T0 + 200)
    nav.definirSaved(s => { s.hero!.money = 300 }, T0 + 300)
    expect(nav.conta.estado()).toBe('aguardando')
    expect(nav.pedidos.filter(p => p.metodo === 'PUT' && p.rota === '/conta/save').length).toBe(putsAntes)

    await vi.advanceTimersByTimeAsync(2500)
    await vi.waitFor(() => { expect(nav.conta.estado()).toBe('sincronizado') })
    const putsDepois = nav.pedidos.filter(p => p.metodo === 'PUT' && p.rota === '/conta/save')
    expect(putsDepois).toHaveLength(putsAntes + 1)
    expect((putsDepois.at(-1)!.corpo as { save: SaveConta }).save.memoria.hero?.money).toBe(300)
  })

  it('adotar um save remoto e observar a gravação local não gera outro upload', async () => {
    const srv = await subirServidor()
    const a = criarNavegador({ apiBase: srv.base, aparelho: 'A', agora: srv.agora })
    const b = criarNavegador({ apiBase: srv.base, aparelho: 'B', agora: srv.agora, ecoSave: true })
    expect(await a.conta.conectar()).toBe(true)
    expect(await b.conta.vincular((await a.conta.codigo())!)).toBe(true)
    a.definirSaved(s => { s.hero = { ...newHero('kyoto'), money: 1050 } })
    a.definirPrefs({ estiloAndar: 2, conversaContinua: true })
    expect(await a.conta.sincronizar()).toBe(true)
    const total = b.pedidos.filter(p => p.rota === '/conta/save').length
    for (let k = 0; k < 3; k++) {
      expect(await b.conta.sincronizar()).toBe(true)
      b.conta.saveMudou() // captura idêntica do snapshot já adotado
    }
    expect(b.saved().hero?.city).toBe('kyoto')
    expect(b.prefs().estiloAndar).toBe(2)
    expect(b.pedidos.filter(p => p.rota === '/conta/save')).toHaveLength(total)
    expect(b.conta.estado()).toBe('sincronizado')
  })

  it('uma segunda edição durante o PUT fica pendente até que o servidor a confirme', async () => {
    const srv = await subirServidor()
    let liberar!: () => void
    let iniciou!: () => void
    const esperando = new Promise<void>(r => { iniciou = r })
    const pausa = new Promise<void>(r => { liberar = r })
    let pausar = true
    const a = criarNavegador({
      apiBase: srv.base, aparelho: 'Mac', agora: srv.agora,
      antesDaResposta: async (metodo, rota) => {
        if (pausar && metodo === 'PUT' && rota === '/conta/save') {
          pausar = false
          iniciou()
          await pausa
        }
      },
    })
    expect(await a.conta.conectar()).toBe(true)
    a.definirSaved(s => { s.hero = { ...newHero('freiburg'), money: 321, collection: ['schiffle'] } })
    const primeira = a.conta.sincronizar()
    await esperando
    srv.avancar(1000)
    a.definirSaved(s => { s.hero!.money = 654; s.hero!.collection.push('omamori') })
    a.definirPrefs({ estiloAndar: 3 })
    liberar()
    expect(await primeira).toBe(false)
    expect(a.saved().hero?.money).toBe(654)
    expect(a.conta.estado()).toBe('aguardando')
    expect(await a.conta.sincronizar()).toBe(true)
    const disco = await srv.armazem.ler(a.conta.contaId())
    expect(disco?.save?.memoria.hero).toMatchObject({ money: 654, collection: ['omamori', 'schiffle'] })
    expect(disco?.save?.preferencias.estiloAndar).toBe(3)
  })

  it('prazo de cinco segundos cobre inclusive resposta sem corpo completo; a fila permanece local', async () => {
    vi.useFakeTimers()
    const storage = armazenamentoMemoria()
    const conta = criarConta({
      armazenamento: storage, agora: () => T0, ponteDados: null,
      vocabLocal: emptyVocabStore, aoVocabDaConta: () => undefined,
      fetch: (async () => ({
        ok: true, status: 200, json: () => new Promise(() => {}),
      } as Response)) as typeof fetch,
    })
    contasParaDesligar.push(conta)
    conta.registrar(evidenciaPratica('p-prazo0001'))
    const espera = conta.sincronizar()
    await vi.advanceTimersByTimeAsync(5000)
    expect(await espera).toBe(false)
    expect(conta.pendentes()).toBe(1)
    expect(JSON.parse(storage.getItem('jogo-idiomas:fila')!)).toHaveLength(1)
  })

  it('vincular(codigo) sobe tentativas, vocab, partida e save locais sem apagar livros locais e recarrega progresso da conta', async () => {
    const srv = await subirServidor()
    // Sem Access: dois aparelhos anônimos que se ligam pelo código de 6 caracteres
    const navA = criarNavegador({ apiBase: srv.base, aparelho: 'Mac A', agora: srv.agora })
    const navB = criarNavegador({ apiBase: srv.base, aparelho: 'iPhone B', agora: srv.agora })

    // A já tem progresso, evidência e save na conta
    navA.definirSaved(s => {
      const h = newHero('freiburg')
      h.money = 700
      h.collection = ['schiffle']
      s.hero = h
    }, T0 + 100)
    navA.conta.registrar(evidenciaPratica('p-vinc-A', OHNE, T0 + 120))
    expect(await navA.conta.sincronizar()).toBe(true)
    const codigo = await navA.conta.codigo()
    expect(codigo).toMatch(/^[A-Z0-9]{6}$/)

    // B fez prática e progresso offline antes de vincular
    navB.definirRede(false)
    navB.definirSaved(s => {
      const h = newHero('strasbourg')
      h.money = 900
      h.collection = ['croissant']
      s.hero = h
      s.progresso.strasbourg = { flags: ['roux'], boat: 'antes', evidence: [], savedByChallenge: {}, choiceReasons: {} }
    }, T0 + 500)
    navB.conta.registrar(evidenciaPratica('p-vinc-B', PEDIR, T0 + 520))
    expect(navB.conta.livro('de').episodios.map(e => e.id)).toEqual(['p-vinc-B'])

    // B volta online e vincula com o código de A
    navB.definirRede(true)
    expect(await navB.conta.vincular(codigo!)).toBe(true)
    expect(navB.conta.contaId()).toBe(navA.conta.contaId())
    expect(navB.conta.pendentes()).toBe(0)

    // Livro local de B preservou p-vinc-B E recebeu p-vinc-A da conta
    expect(navB.conta.livro('de').episodios.map(e => e.id).sort()).toEqual(['p-vinc-A', 'p-vinc-B'])
    expect(navB.conta.partida().registro.indice?.de?.[OHNE]?.n[2]).toBe(1)
    expect(navB.conta.partida().registro.indice?.de?.[PEDIR]?.n[2]).toBe(1)
    expect(navB.saved().hero?.collection.sort()).toEqual(['croissant', 'schiffle'])
    expect(navB.saved().progresso.strasbourg?.flags).toContain('roux')
  })

  it('vincular(codigo) preserva livros locais e fila se a rede cair antes de subir as tentativas locais', async () => {
    const srv = await subirServidor()
    const navA = criarNavegador({ apiBase: srv.base, aparelho: 'Mac A', agora: srv.agora })
    expect(await navA.conta.conectar()).toBe(true)
    const codigo = await navA.conta.codigo()

    const storageB = armazenamentoMemoria()
    let falharAposVincular = false
    let cookieB = ''
    const contaB = criarConta({
      apiBase: srv.base,
      aparelho: 'iPhone Queda',
      armazenamento: storageB,
      ponteDados: null,
      agora: srv.agora,
      vocabLocal: () => emptyVocabStore(),
      aoVocabDaConta: () => undefined,
      fetch: (async (input, init) => {
        const url = String(input)
        const rota = url.replace(srv.base, '')
        if (falharAposVincular && rota !== '/conta/vincular') throw new Error('rede caiu')
        const headers: Record<string, string> = {}
        if (init?.headers) Object.assign(headers, init.headers as Record<string, string>)
        if (cookieB) headers.cookie = cookieB
        const r = await fetch(url, { method: init?.method ?? 'GET', headers, body: init?.body })
        const sc = r.headers.get('set-cookie')
        if (sc) cookieB = sc.split(';')[0]
        return r
      }) as typeof fetch,
    })
    contasParaDesligar.push(contaB)

    contaB.registrar(evidenciaPratica('p-queda-B', PEDIR, T0 + 200))
    expect(contaB.livro('de').episodios.map(e => e.id)).toEqual(['p-queda-B'])
    falharAposVincular = true
    expect(await contaB.vincular(codigo!)).toBe(true)
    // A rede caiu após vincular: livro local e fila continuam intactos até a próxima sincronização!
    expect(contaB.livro('de').episodios.map(e => e.id)).toEqual(['p-queda-B'])
    expect(contaB.pendentes()).toBe(1)
    expect(contaB.estado()).toBe('aguardando')
    // Rede volta: a fila sobe e fecha sem perda
    falharAposVincular = false
    expect(await contaB.sincronizar()).toBe(true)
    expect(contaB.pendentes()).toBe(0)
    expect(contaB.partida().registro.indice?.de?.[PEDIR]?.n[2]).toBe(1)
  })

  it('aoAbrir com 503 ou offline segue jogável localmente sem erro', async () => {
    const storage = armazenamentoMemoria()
    const conta503 = criarConta({
      armazenamento: storage,
      ponteDados: null,
      agora: () => T0,
      vocabLocal: () => emptyVocabStore(),
      aoVocabDaConta: () => undefined,
      fetch: (async () => ({ ok: false, status: 503, json: async () => ({ erro: 'offline' }) }) as Response) as typeof fetch,
    })
    contasParaDesligar.push(conta503)
    expect(() => conta503.aoAbrir()).not.toThrow()
    expect(await conta503.conectar()).toBe(false)
    expect(conta503.estado()).toBe('aparelho')
    conta503.registrar(evidenciaPratica('p-local-503'))
    expect(conta503.pendentes()).toBe(1)
  })

  it('posição externa viaja no save e é restaurada só na cidade e em coordenada ainda transitável', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', { now: T0 }, rpg)
    const p = { x: map.anchors.start.x + 0.1, z: map.anchors.start.z }
    expect(isBlocked(map, p)).toBe(false)
    g.state.player = p
    const mem = migrate(null)
    captureMemory(mem, g)
    const persistido = migrate(saveV(mem))
    expect(persistido.posicao).toEqual({ cidade: 'freiburg', ...p })
    const s = mesclarSaveConta(null, { v: 1, atualizadoEm: T0, memoria: persistido, preferencias: {} })
    expect(newGame(content, map, 'A1', s.memoria, rpg).state.player).toEqual(p)
    const fora = { ...s.memoria, posicao: { cidade: 'freiburg', x: map.bounds.maxX + 10, z: p.z } }
    expect(newGame(content, map, 'A1', fora, rpg).state.player).toEqual(map.anchors.start)
    const outra = { ...s.memoria, posicao: { cidade: 'kyoto', ...p } }
    expect(newGame(content, map, 'A1', outra, rpg).state.player).toEqual(map.anchors.start)
  })

  it('aplicarSaveNoJogo atualiza estado em memória sem interromper cena/conversa em curso', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1', { now: T0, freeExplore: true }, rpg)
    const ordemId = ORDERS[0].id
    const ordemVar = ORDERS[0].variants[0].id
    const descId = DISCOVERIES[0].id
    const descVar = DISCOVERIES[0].variants[0].id
    const remoto = migrate({
      v: 3,
      visitas: 2,
      lenaAmiga: true,
      level: 'B1',
      hero: { ...newHero('freiburg'), money: 2500, level: 4, xp: 90, collection: ['schiffle'] },
      progresso: { freiburg: { flags: ['devolvido', 'padaria'], boat: 'devolvido', evidence: [], savedByChallenge: {}, choiceReasons: {} } },
      world: {
        freiburg: {
          flags: ['devolvido'],
          completedStorylets: ['lena-barco'],
          npcMemory: { lena: { affinity: 5, tags: ['amiga'], priceDelta: -30, clues: [], completed: ['lena-barco'], interactions: 3 } },
        },
      },
      diary: { v: 1, entries: [{ id: 'pista:teste', city: 'freiburg', kind: 'pista', title: 'Pista', detail: 'Detalhes', t: T0 + 10 }] },
      orders: {
        [ordemId]: {
          orderId: ordemId, variantId: ordemVar, stage: 'pista-lida', inspectedOptions: [], clueConsultCount: 1,
          wrongAttempts: 0, mistakes: 0, firstTry: true, deliveredFirstTry: true, clueAssists: [], counterAssists: [],
          audioVerified: {}, rewarded: { clue: true }, completedVariants: [], updatedAt: T0 + 15,
        },
      },
      discoveries: {
        [descId]: {
          discoveryId: descId, variantId: descVar, stage: 'fonte-aberta', inspectedSource: true, inspectedTargets: [],
          hintUsed: false, wrongAttempts: 0, wrongArrivals: 0, firstTry: true, resolvedFirstTry: true, assists: [],
          rewarded: { discover: true }, completedVariants: [], updatedAt: T0 + 16,
        },
      },
      interiors: { freiburg: { visited: ['padaria'], inspected: ['balcao'] } },
      relogio: T0 + 3_600_000,
    })
    saveWord(remoto.vocab, { lang: 'de', termo: 'die Brezel', pt: 'pretzel', contexto: 'padaria', fonte: 'dialogo', now: T0 + 20 })

    // Durante uma cena de diálogo: não interrompe node/phase/talking e adia level/relogio
    g.state.phase = 'dialogo'
    g.state.node = 'lena_oi'
    g.state.talking = 'lena'
    const relogioAntes = agoraJogo(g.state)
    const r1 = aplicarSaveNoJogo(g, remoto, { emConversa: false, orders: ORDERS, discoveries: DISCOVERIES })
    expect(r1.adiado).toBe(true)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.node).toBe('lena_oi')
    expect(g.state.talking).toBe('lena')
    expect(g.state.level).toBe('A1')
    expect(agoraJogo(g.state)).toBe(relogioAntes)
    // Nenhuma condição ou recurso em uso pelo diálogo muda antes de concluir a atividade.
    expect(g.state.hero.money).not.toBe(2500)
    expect(g.state.flags).not.toContain('devolvido')
    g.state.phase = 'explorar'
    g.state.node = null
    g.state.talking = null
    const r2 = aplicarSaveNoJogo(g, remoto, { emConversa: false, orders: ORDERS, discoveries: DISCOVERIES })
    expect(r2.adiado).toBe(false)
    // O snapshot inteiro é aplicado num ponto seguro.
    expect(g.state.hero.money).toBe(2500)
    expect(g.state.hero.level).toBe(4)
    expect(g.state.hero.collection).toContain('schiffle')
    expect(g.state.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria']))
    expect(g.state.completedStorylets).toContain('lena-barco')
    expect(g.state.diary.entries.map(e => e.id)).toContain('pista:teste')
    expect(g.state.orders[ordemId]?.stage).toBe('pista-lida')
    expect(g.state.discoveries[descId]?.stage).toBe('fonte-aberta')
    expect(g.state.interiorHistory.visited).toContain('padaria')
    expect(g.state.vocab.entries[vocabKey('de', 'die Brezel')]?.pt).toBe('pretzel')

    expect(g.state.level).toBe('B1')
    expect(agoraJogo(g.state)).toBe(T0 + 3_600_000)
  })
})

describe('diagnóstico real de falha na conta (#879): redirect manual e ultimaFalha()', () => {
  const criarContaTeste = (opts: { fetch?: typeof fetch; semRede?: () => boolean; timeoutMs?: number }) => {
    const storage = armazenamentoMemoria()
    const conta = criarConta({
      armazenamento: storage,
      ponteDados: null,
      agora: () => T0,
      vocabLocal: () => emptyVocabStore(),
      aoVocabDaConta: () => undefined,
      fetch: opts.fetch,
      semRede: opts.semRede,
      timeoutMs: opts.timeoutMs,
    })
    contasParaDesligar.push(conta)
    return conta
  }

  it('envia redirect: "manual" e classifica opaqueredirect e 302 como sessao (não rede)', async () => {
    const inits: RequestInit[] = []
    const contaOpaca = criarContaTeste({
      fetch: (async (_u, init) => {
        if (init) inits.push(init)
        return { ok: false, status: 0, type: 'opaqueredirect' } as Response
      }) as typeof fetch,
    })
    expect(await contaOpaca.conectar()).toBe(false)
    expect(inits[0]?.redirect).toBe('manual')
    expect(contaOpaca.ultimaFalha()).toEqual({ motivo: 'sessao', detalhe: 'redirect-sessao' })

    const conta302 = criarContaTeste({
      fetch: (async () => ({ ok: false, status: 302, type: 'basic', json: async () => null }) as Response) as typeof fetch,
    })
    expect(await conta302.conectar()).toBe(false)
    expect(conta302.ultimaFalha()).toEqual({ motivo: 'sessao', detalhe: 'http-302' })
  })

  it('classifica 401, 403, 409 e conflito de conta como sessao; 429/5xx/400/404 como servidor; semRede/erro/timeout como rede', async () => {
    for (const status of [401, 403, 409]) {
      const c = criarContaTeste({
        fetch: (async () => ({ ok: false, status, json: async () => ({ erro: `e${status}` }) }) as Response) as typeof fetch,
      })
      expect(await c.conectar()).toBe(false)
      expect(c.ultimaFalha()).toEqual({ motivo: 'sessao', detalhe: `http-${status}` })
    }

    for (const status of [400, 404, 429, 500, 503]) {
      const c = criarContaTeste({
        fetch: (async () => ({ ok: false, status, json: async () => ({ erro: `e${status}` }) }) as Response) as typeof fetch,
      })
      expect(await c.conectar()).toBe(false)
      expect(c.ultimaFalha()).toEqual({ motivo: 'servidor', detalhe: `http-${status}` })
    }

    const cSemRede = criarContaTeste({ semRede: () => true, fetch: (async () => { throw new Error('não deveria chamar') }) as typeof fetch })
    expect(await cSemRede.conectar()).toBe(false)
    expect(cSemRede.ultimaFalha()).toEqual({ motivo: 'rede', detalhe: 'sem-rede' })

    const cTransporte = criarContaTeste({ fetch: (async () => { throw new TypeError('Failed to fetch') }) as typeof fetch })
    expect(await cTransporte.conectar()).toBe(false)
    expect(cTransporte.ultimaFalha()).toEqual({ motivo: 'rede', detalhe: 'erro-transporte' })

    const cTimeout = criarContaTeste({
      timeoutMs: 15,
      fetch: ((_u, init) => new Promise((_res, rej) => {
        init?.signal?.addEventListener('abort', () => rej(new Error('abort')))
      })) as typeof fetch,
    })
    expect(await cTimeout.conectar()).toBe(false)
    expect(cTimeout.ultimaFalha()).toEqual({ motivo: 'rede', detalhe: 'timeout' })
  })

  it('limpa ultimaFalha() quando a conexão se recupera e detecta conflito de identidade ativa como sessao', async () => {
    let falhar = true
    let contaRetornada = 'c-ident-1'
    const c = criarContaTeste({
      fetch: (async () => {
        if (falhar) return { ok: false, status: 503, json: async () => ({ erro: 'indisponivel' }) } as Response
        return new Response(JSON.stringify({ conta: contaRetornada, aparelhos: 1, identidadeAtiva: true }), { status: 200, headers: { 'content-type': 'application/json' } })
      }) as typeof fetch,
    })
    expect(await c.conectar()).toBe(false)
    expect(c.ultimaFalha()).toEqual({ motivo: 'servidor', detalhe: 'http-503' })

    falhar = false
    expect(await c.conectar()).toBe(true)
    expect(c.ultimaFalha()).toBeNull()

    // Troca de identidade ativa no servidor gera conflitoConta -> motivo 'sessao'
    contaRetornada = 'c-ident-2'
    expect(await c.conectar()).toBe(false)
    expect(c.erroSinc()).toMatch(/Conta diferente/)
    expect(c.ultimaFalha()).toEqual({ motivo: 'sessao', detalhe: 'conflito-conta' })
  })
})
