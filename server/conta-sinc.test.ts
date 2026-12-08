// Testes de integração: conta unificada por Cloudflare Access, Service Token, recuperação sem cookie,
// migração não-destrutiva de conta legada em disco, ausência de e-mail em claro e mescla offline de SaveConta.
import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { migrate } from '../src/core/pedagogia.ts'
import { newHero } from '../src/core/rpg.ts'
import { emptyVocabStore } from '../src/core/vocab.ts'
import { criarVerificadorAccess, hashIdentidadeAccess, type Jwk, type VerificadorAccess } from './access.ts'
import { criarApp } from './app.ts'
import { criarArmazem, hash } from './armazem.ts'
import type { SaveConta } from './save-conta.ts'
import { MUNDO } from './teste-api.ts'

const TEAM = 'equipe-sinc.cloudflareaccess.com'
const ISS = `https://${TEAM}`
const AUD = 'aud-sinc-teste'
const EMAIL_DONO = 'dono-teste@exemplo.invalid'
const EMAIL_OUTRO = 'outra-pessoa@exemplo.invalid'
const SVC_APP = 'svc-apple-app-teste.access'
const T0 = Date.UTC(2026, 11, 8, 14, 0, 0)

const servidores: Server[] = []
const pastas: string[] = []

afterEach(() => {
  for (const s of servidores.splice(0)) s.close()
  for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true })
})

function criarChave() {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const jwk = { ...(publicKey.export({ format: 'jwk' }) as Jwk), kid: 'kid-sinc-1', use: 'sig', alg: 'RS256' }
  return { kid: 'kid-sinc-1', privateKey, jwk }
}

function assinar(payload: Record<string, unknown>, priv: KeyObject, kid: string): string {
  const h = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }), 'utf8').toString('base64url')
  const p = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const s = sign('sha256', Buffer.from(`${h}.${p}`, 'ascii'), priv).toString('base64url')
  return `${h}.${p}.${s}`
}

function jwtUsuario(email: string, priv: KeyObject, kid: string, t = T0): string {
  const s = Math.floor(t / 1000)
  return assinar({ iss: ISS, aud: [AUD], email, sub: `sub-${email}`, iat: s - 5, exp: s + 7200 }, priv, kid)
}

function jwtServiceToken(commonName: string, priv: KeyObject, kid: string, t = T0): string {
  const s = Math.floor(t / 1000)
  return assinar({ iss: ISS, aud: [AUD], common_name: commonName, sub: '', iat: s - 5, exp: s + 7200 }, priv, kid)
}

function novaPasta() {
  const p = mkdtempSync(join(tmpdir(), 'jogo-conta-sinc-'))
  pastas.push(p)
  return p
}

async function subirEm(dir: string, opts: { access?: VerificadorAccess; tInicial?: number } = {}) {
  let t = opts.tInicial ?? T0
  const relogio = () => (t += 1000)
  const armazem = criarArmazem(dir, { agora: () => t })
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
    avancar: (ms: number) => { t += ms },
    agora: () => t,
    parar: () => new Promise<void>(r => srv.close(() => r())),
  }
}

function cliente(base: () => string, opts: { jwt?: string; cookieInicial?: string } = {}) {
  let cookie = opts.cookieInicial ?? ''
  let jwt = opts.jwt ?? ''
  return {
    cookie: () => cookie,
    limparCookie: () => { cookie = '' },
    definirJwt: (novo: string) => { jwt = novo },
    async pedir(metodo: string, rota: string, corpo?: unknown) {
      const headers: Record<string, string> = { 'content-type': 'application/json' }
      if (cookie) headers.cookie = cookie
      if (jwt) headers['cf-access-jwt-assertion'] = jwt
      const r = await fetch(base() + rota, {
        method: metodo,
        headers,
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      })
      const sc = r.headers.get('set-cookie')
      if (sc) cookie = sc.split(';')[0]
      return { status: r.status, setCookie: sc, corpo: await r.json() as Record<string, any> }
    },
  }
}

function listarArquivos(dir: string): string[] {
  const out: string[] = []
  for (const nome of readdirSync(dir)) {
    const full = join(dir, nome)
    if (statSync(full).isDirectory()) out.push(...listarArquivos(full))
    else out.push(full)
  }
  return out
}

function criarSaveExemplo(opts: {
  city: string
  money: number
  flags: Record<string, string[]>
  collection?: string[]
  diaryId?: string
  atualizadoEm?: number
  relogio?: number
  prefs?: SaveConta['preferencias']
  vocabTerm?: { lang: string; termo: string; pt: string }
}): SaveConta {
  const hero = newHero(opts.city)
  hero.money = opts.money
  hero.collection = opts.collection ?? []
  const vocab = emptyVocabStore()
  if (opts.vocabTerm) {
    const key = `${opts.vocabTerm.lang}:${opts.vocabTerm.termo.toLowerCase()}`
    vocab.entries[key] = {
      key,
      lang: opts.vocabTerm.lang,
      termo: opts.vocabTerm.termo,
      pt: opts.vocabTerm.pt,
      saved: true,
      encontros: [{ t: opts.atualizadoEm ?? T0, contexto: 'teste', fonte: 'dialogo' }],
      heard: 1,
      understood: 1,
      said: 1,
      reconhecimentos: 1,
      recuperacoes: 1,
      erros: 0,
      intervaloDias: 1,
      ease: 2.5,
      due: (opts.atualizadoEm ?? T0) + 86_400_000,
      ultimo: opts.atualizadoEm ?? T0,
    }
  }
  const memoria = migrate({
    v: 3,
    visitas: 1,
    lenaAmiga: opts.flags.freiburg?.includes('devolvido') ?? false,
    level: 'A2',
    hero,
    vocab,
    progresso: Object.fromEntries(Object.entries(opts.flags).map(([c, fl]) => [c, {
      flags: fl,
      boat: fl.includes('devolvido') ? 'devolvido' : 'antes',
      evidence: [],
      savedByChallenge: {},
      choiceReasons: {},
    }])),
    ...(opts.diaryId ? {
      diary: {
        v: 1,
        entries: [{
          id: opts.diaryId,
          city: opts.city,
          kind: 'pista',
          title: `Pista ${opts.diaryId}`,
          detail: `Detalhe ${opts.diaryId}`,
          t: opts.atualizadoEm ?? T0,
        }],
      },
    } : {}),
    ...(opts.relogio !== undefined ? { relogio: opts.relogio } : {}),
    ultimaSessao: opts.atualizadoEm ?? T0,
  })
  return {
    v: 1,
    atualizadoEm: opts.atualizadoEm ?? T0,
    memoria,
    preferencias: opts.prefs ?? {},
  }
}

describe('conta unificada com Cloudflare Access e sincronização de SaveConta', () => {
  it('dois navegadores com o mesmo JWT e app com Service Token mapeado caem na mesma conta sem código e sem e-mail em claro', async () => {
    const dir = novaPasta()
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      serviceTokens: `${SVC_APP}=${EMAIL_DONO}`,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirEm(dir, { access })

    const jwtDono = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)
    const jwtApp = jwtServiceToken(SVC_APP, chave.privateKey, chave.kid)
    const jwtAppNaoListado = jwtServiceToken('svc-nao-autorizado.access', chave.privateKey, chave.kid)

    const navA = cliente(() => srv.base, { jwt: jwtDono })
    const navB = cliente(() => srv.base, { jwt: jwtDono })
    const appMac = cliente(() => srv.base, { jwt: jwtApp })
    const intruso = cliente(() => srv.base, { jwt: jwtAppNaoListado })

    const saveA = criarSaveExemplo({
      city: 'freiburg',
      money: 2750,
      flags: { freiburg: ['devolvido', 'padaria'] },
      collection: ['schiffle'],
      atualizadoEm: T0 + 100,
    })

    const rA = await navA.pedir('POST', '/conta', { aparelho: 'Chrome Mac', save: saveA })
    expect(rA.status).toBe(200)
    expect(rA.setCookie).toContain('jogo_sessao=')
    expect(rA.corpo.identidadeAtiva).toBe(true)
    expect(rA.corpo.aparelhos).toBe(1)
    expect(rA.corpo.ultimoAparelho).toBe('Chrome Mac')
    expect(rA.corpo.save.memoria.hero.money).toBe(2750)

    // Navegador B (zero cookies compartilhados) cai na MESMA conta sem código
    const rB = await navB.pedir('POST', '/conta', { aparelho: 'Safari iPhone' })
    expect(rB.status).toBe(200)
    expect(rB.corpo.conta).toBe(rA.corpo.conta)
    expect(rB.corpo.aparelhos).toBe(2)
    expect(rB.corpo.aparelhosLista.map((a: { nome: string }) => a.nome).sort()).toEqual(['Chrome Mac', 'Safari iPhone'])
    expect(rB.corpo.ultimoAparelho).toBe('Chrome Mac')
    expect(rB.corpo.identidadeAtiva).toBe(true)
    expect(rB.corpo.save.memoria.progresso.freiburg.flags).toContain('padaria')

    // App nativo Apple via Service Token mapeado cai na MESMA conta direto em GET /conta/partida
    const rApp = await appMac.pedir('GET', '/conta/partida')
    expect(rApp.status).toBe(200)
    expect(rApp.setCookie).toContain('jogo_sessao=')
    expect(rApp.corpo.conta).toBe(rA.corpo.conta)
    expect(rApp.corpo.identidadeAtiva).toBe(true)
    expect(rApp.corpo.save.memoria.hero.collection).toContain('schiffle')

    // Service Token não listado é rejeitado (401)
    expect((await intruso.pedir('GET', '/conta/partida')).status).toBe(401)

    // Nenhum e-mail em claro, Service Token client-id ou JWT aparece nos arquivos gravados em disco nem nas respostas
    const arquivos = listarArquivos(dir)
    expect(arquivos.some(p => p.endsWith('identidades.json'))).toBe(true)
    const tudoNoDisco = arquivos.map(p => readFileSync(p, 'utf8')).join('\n')
    const tudoNasRespostas = JSON.stringify([rA.corpo, rB.corpo, rApp.corpo])
    for (const segredo of [EMAIL_DONO, 'dono-teste', SVC_APP, jwtDono, jwtApp]) {
      expect(tudoNoDisco.toLowerCase()).not.toContain(segredo.toLowerCase())
      expect(tudoNasRespostas.toLowerCase()).not.toContain(segredo.toLowerCase())
    }
    const identidadesDisco = JSON.parse(readFileSync(join(dir, 'identidades.json'), 'utf8')) as Record<string, string>
    expect(identidadesDisco[hashIdentidadeAccess(EMAIL_DONO)]).toBe(rA.corpo.conta)
  })

  it('perder o cookie e reconectar com JWT recupera a conta e renova o cookie', async () => {
    const dir = novaPasta()
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirEm(dir, { access })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)
    const nav = cliente(() => srv.base, { jwt })

    const r1 = await nav.pedir('POST', '/conta', { aparelho: 'Firefox Mac' })
    const contaId = r1.corpo.conta
    const cookieAntigo = nav.cookie()
    expect(cookieAntigo).toBeTruthy()

    const save = criarSaveExemplo({ city: 'kyoto', money: 5100, flags: { kyoto: ['haruto:oi'] }, atualizadoEm: T0 + 2000 })
    expect((await nav.pedir('PUT', '/conta/save', { save, aparelho: 'Firefox Mac' })).status).toBe(200)

    // Simula perda total de cookies no navegador
    nav.limparCookie()
    expect(nav.cookie()).toBe('')

    const recuperado = await nav.pedir('GET', '/conta/partida')
    expect(recuperado.status).toBe(200)
    expect(recuperado.corpo.conta).toBe(contaId)
    expect(recuperado.corpo.save.memoria.hero.city).toBe('kyoto')
    expect(recuperado.corpo.save.memoria.hero.money).toBe(5100)
    expect(recuperado.setCookie).toContain('jogo_sessao=')
    expect(nav.cookie()).not.toBe(cookieAntigo)

    // O novo cookie funciona mesmo se o JWT não for reenviado depois
    nav.definirJwt('')
    const aposCookie = await nav.pedir('GET', '/conta/partida')
    expect(aposCookie.status).toBe(200)
    expect(aposCookie.corpo.conta).toBe(contaId)
    expect(aposCookie.corpo.identidadeAtiva).toBe(true)
  })

  it('migra conta legada em disco (sem save e sem identidades.json) sem perder dados e sem deixar outro usuário tomá-la', async () => {
    const dir = novaPasta()
    mkdirSync(join(dir, 'contas'), { recursive: true })
    const tokenLegado = 'token-cookie-legado-producao-123456'
    const contaLegadaId = 'conta-legada-01'

    // Grava conta exatamente como existe hoje em produção: sem `save` e sem `identidades.json`
    writeFileSync(join(dir, 'contas', `${contaLegadaId}.json`), JSON.stringify({
      v: 1,
      id: contaLegadaId,
      criada: T0 - 86_400_000,
      aparelhos: [{ id: 'ap-antigo', nome: 'Mac antigo', criado: T0 - 86_400_000, visto: T0 - 3_600_000 }],
      partida: {
        v: 1,
        registro: { v: 1, evidencias: [], segundos: { de: 420 }, dispensadas: [] },
        relacoes: { 'freiburg:nico': { visitas: 3, turnos: 9, resumo: 'conversa antiga', lembrancas: [{ texto: 'gosta de café', t: T0 - 10_000 }], ultima: T0 - 10_000 } },
        conversas: [],
        turnos: {},
      },
      vocab: emptyVocabStore(),
      livros: {},
    }))
    writeFileSync(join(dir, 'sessoes.json'), JSON.stringify({
      [hash(tokenLegado)]: { conta: contaLegadaId, aparelho: 'ap-antigo', criada: T0 - 86_400_000 },
    }))

    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirEm(dir, { access })

    // Primeira visita autenticada com o cookie legado: preserva conta e vincula automaticamente à identidade
    const dono = cliente(() => srv.base, {
      jwt: jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid),
      cookieInicial: `jogo_sessao=${tokenLegado}`,
    })
    const r1 = await dono.pedir('POST', '/conta', { aparelho: 'Mac antigo' })
    expect(r1.status).toBe(200)
    expect(r1.corpo.conta).toBe(contaLegadaId)
    expect(r1.corpo.save).toBeNull()
    expect(r1.corpo.identidadeAtiva).toBe(true)
    expect(r1.corpo.partida.relacoes['freiburg:nico'].visitas).toBe(3)
    expect(r1.corpo.partida.registro.segundos.de).toBe(420)
    expect(r1.setCookie).toBeNull() // reaproveitou a sessão legada sem duplicar aparelho
    expect(r1.corpo.aparelhos).toBe(1)

    // Outro navegador do dono (sem cookie) cai direto na conta legada migrada
    const outroNav = cliente(() => srv.base, { jwt: jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid) })
    const r2 = await outroNav.pedir('GET', '/conta/partida')
    expect(r2.status).toBe(200)
    expect(r2.corpo.conta).toBe(contaLegadaId)
    expect(r2.corpo.partida.relacoes['freiburg:nico'].visitas).toBe(3)

    // Outro usuário autenticado que por acaso tenha o cookie antigo NÃO toma a conta do dono
    const outraPessoa = cliente(() => srv.base, {
      jwt: jwtUsuario(EMAIL_OUTRO, chave.privateKey, chave.kid),
      cookieInicial: `jogo_sessao=${tokenLegado}`,
    })
    const rOutro = await outraPessoa.pedir('POST', '/conta', { aparelho: 'Outro Mac' })
    expect(rOutro.status).toBe(200)
    expect(rOutro.corpo.conta).not.toBe(contaLegadaId)
    expect(rOutro.corpo.partida.relacoes['freiburg:nico']).toBeUndefined()
  })

  it('PUT /conta/save e GET /conta/partida mesclam progresso offline de dois aparelhos sem perder nada e sobrevivem a reinício', async () => {
    const dir = novaPasta()
    const chave = criarChave()
    const criarAccess = () => criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    let srv = await subirEm(dir, { access: criarAccess() })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)
    const mac = cliente(() => srv.base, { jwt })
    const iphone = cliente(() => srv.base, { jwt })

    await mac.pedir('POST', '/conta', { aparelho: 'Mac' })
    await iphone.pedir('POST', '/conta', { aparelho: 'iPhone' })

    // Mac sobe progresso de Freiburg em t1
    const saveMac1 = criarSaveExemplo({
      city: 'freiburg',
      money: 2800,
      flags: { freiburg: ['devolvido', 'padaria'] },
      collection: ['schiffle'],
      diaryId: 'pista-freiburg-1',
      atualizadoEm: T0 + 10_000,
      relogio: 50_000,
      prefs: { camadas: { orig: true, rom: false, pt: true }, carimbosVistos: { freiburg: 2 } },
      vocabTerm: { lang: 'de', termo: 'die Brezel', pt: 'pretzel' },
    })
    const p1 = await mac.pedir('PUT', '/conta/save', { save: saveMac1, aparelho: 'Mac' })
    expect(p1.status).toBe(200)
    expect(p1.corpo.ultimoAparelho).toBe('Mac')
    expect(p1.corpo.atualizadoEm).toBe(p1.corpo.save.atualizadoEm)

    // iPhone jogou offline em Kyoto mais tarde (atualizadoEm maior) e sobe em t2
    srv.avancar(30_000)
    const saveIphone = criarSaveExemplo({
      city: 'kyoto',
      money: 4200,
      flags: { kyoto: ['haruto:conversa'] },
      collection: ['omamori'],
      diaryId: 'pista-kyoto-1',
      atualizadoEm: T0 + 60_000,
      relogio: 95_000,
      prefs: { estiloAndar: 2, conversaContinua: true, carimbosVistos: { kyoto: 3 } },
      vocabTerm: { lang: 'ja', termo: 'お茶', pt: 'chá verde' },
    })
    const p2 = await iphone.pedir('PUT', '/conta/save', { save: saveIphone, aparelho: 'iPhone' })
    expect(p2.status).toBe(200)
    expect(p2.corpo.ultimoAparelho).toBe('iPhone')
    expect(p2.corpo.save.memoria.hero.city).toBe('kyoto')
    expect(p2.corpo.save.memoria.hero.money).toBe(4200)
    expect(p2.corpo.save.memoria.progresso.freiburg.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria']))
    expect(p2.corpo.save.memoria.progresso.kyoto.flags).toContain('haruto:conversa')

    // Mac reconecta com um progresso offline mais antigo (atualizadoEm menor que o servidor), mas com nova flag/diário
    srv.avancar(20_000)
    const saveMacOfflineAntigo = criarSaveExemplo({
      city: 'freiburg',
      money: 2600,
      flags: { freiburg: ['devolvido', 'padaria', 'hanna:feito'] },
      collection: ['schiffle', 'stempel-hug'],
      diaryId: 'pista-freiburg-2',
      atualizadoEm: T0 + 20_000,
      relogio: 55_000,
      prefs: { estiloAndar: 0, conversaContinua: false, carimbosVistos: { freiburg: 4 } },
    })
    const p3 = await mac.pedir('PUT', '/conta/save', { save: saveMacOfflineAntigo, aparelho: 'Mac' })
    expect(p3.status).toBe(200)

    // Reinício do servidor sobre a mesma pasta em disco
    await srv.parar()
    srv = await subirEm(dir, { access: criarAccess(), tInicial: T0 + 100_000 })

    const final = await iphone.pedir('GET', '/conta/partida')
    expect(final.status).toBe(200)
    const mem = final.corpo.save.memoria
    const prefs = final.corpo.save.preferencias

    // União preservada sem perda de nenhum aparelho
    expect(mem.progresso.freiburg.flags).toEqual(expect.arrayContaining(['devolvido', 'padaria', 'hanna:feito']))
    expect(mem.progresso.kyoto.flags).toContain('haruto:conversa')
    expect(mem.hero.collection).toEqual(expect.arrayContaining(['schiffle', 'omamori', 'stempel-hug']))
    expect(mem.diary.entries.map((e: { id: string }) => e.id).sort()).toEqual(['pista-freiburg-1', 'pista-freiburg-2', 'pista-kyoto-1'])
    expect(Object.keys(mem.vocab.entries)).toEqual(expect.arrayContaining(['de:brezel', 'ja:お茶']))
    expect(Object.keys(final.corpo.vocab.entries)).toEqual(expect.arrayContaining(['de:brezel', 'ja:お茶']))
    expect(prefs.carimbosVistos).toEqual({ freiburg: 4, kyoto: 3 })

    // Campos LWW mantêm o estado mais recente (iPhone) quando o save antigo do Mac chegou depois
    expect(mem.hero.city).toBe('kyoto')
    expect(mem.hero.money).toBe(4200)
    expect(mem.relogio).toBe(95_000)
    expect(prefs.estiloAndar).toBe(2)
    expect(prefs.conversaContinua).toBe(true)
    expect(prefs.camadas).toEqual({ orig: true, rom: false, pt: true })
    expect(final.corpo.aparelhos).toBe(2)
    expect(final.corpo.identidadeAtiva).toBe(true)
    expect(final.corpo.atualizadoEm).toBe(final.corpo.save.atualizadoEm)
  })

  it('valida limites de PUT /conta/save (401 sem sessão, 400 save inválido, 413 > 512 KB) e mantém POST /conta/vincular com save', async () => {
    const dir = novaPasta()
    const srv = await subirEm(dir) // sem Access: fluxo clássico por cookie + código
    const a = cliente(() => srv.base)
    const b = cliente(() => srv.base)

    expect((await a.pedir('PUT', '/conta/save', { save: criarSaveExemplo({ city: 'freiburg', money: 3000, flags: {} }) })).status).toBe(401)

    const rA = await a.pedir('POST', '/conta', {
      aparelho: 'Desktop',
      save: criarSaveExemplo({ city: 'freiburg', money: 3100, flags: { freiburg: ['padaria'] }, atualizadoEm: T0 + 100 }),
    })
    expect(rA.status).toBe(200)
    expect(rA.corpo.identidadeAtiva).toBe(false)

    // Save inválido -> 400
    expect((await a.pedir('PUT', '/conta/save', { save: { invalido: true } })).status).toBe(400)

    // Corpo > 512 KB -> 413
    const gigante = { save: criarSaveExemplo({ city: 'freiburg', money: 3100, flags: { freiburg: ['x'.repeat(520 * 1024)] } }) }
    expect((await a.pedir('PUT', '/conta/save', gigante)).status).toBe(413)

    // Fluxo de código de 6 caracteres mescla save do segundo aparelho sem sobrescrever o primeiro
    const { corpo: { codigo } } = await a.pedir('POST', '/conta/codigo')
    srv.avancar(5_000)
    const rVinc = await b.pedir('POST', '/conta/vincular', {
      codigo,
      aparelho: 'Tablet',
      save: criarSaveExemplo({ city: 'strasbourg', money: 2900, flags: { strasbourg: ['roux'] }, atualizadoEm: srv.agora() }),
    })
    expect(rVinc.status).toBe(200)
    expect(rVinc.corpo.conta).toBe(rA.corpo.conta)
    expect(rVinc.corpo.aparelhos).toBe(2)
    expect(rVinc.corpo.identidadeAtiva).toBe(false)
    expect(rVinc.corpo.save.memoria.progresso.freiburg.flags).toContain('padaria')
    expect(rVinc.corpo.save.memoria.progresso.strasbourg.flags).toContain('roux')
    expect(rVinc.corpo.save.memoria.hero.city).toBe('strasbourg')
  })

  it('dois primeiros acessos simultâneos com o mesmo JWT resolvem atomicamente para a mesma conta', async () => {
    const dir = novaPasta()
    const chave = criarChave()
    const access = criarVerificadorAccess({
      teamDomain: TEAM,
      aud: AUD,
      buscarChaves: async () => ({ keys: [chave.jwk] }),
      agora: () => T0,
    })
    const srv = await subirEm(dir, { access })
    const jwt = jwtUsuario(EMAIL_DONO, chave.privateKey, chave.kid)
    const a = cliente(() => srv.base, { jwt })
    const b = cliente(() => srv.base, { jwt })

    const [rA, rB] = await Promise.all([
      a.pedir('POST', '/conta', { aparelho: 'Mac' }),
      b.pedir('POST', '/conta', { aparelho: 'iPhone' }),
    ])
    expect(rA.status).toBe(200)
    expect(rB.status).toBe(200)
    expect(rA.corpo.conta).toBe(rB.corpo.conta)
    const contasDisco = readdirSync(join(dir, 'contas')).filter(f => f.endsWith('.json'))
    expect(contasDisco).toEqual([`${rA.corpo.conta}.json`])
  })
})
