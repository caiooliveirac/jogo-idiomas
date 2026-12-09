// Contrato do host simulado para o E2E: não testar a implementação nativa por procuração.
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { aplicarMensagemBridge, audioReproduzido, criarServidorBundle, interpretarRange } from './validar-offline-apple.mjs'
import { CHAVES_DADOS_LOCAIS, hidratarDadosLocais } from '../src/ui/dados-locais.ts'

describe('host simulado do E2E Apple', () => {
  it('ranges fechados, abertos, sufixos e inválidos correspondem ao contrato do handler', () => {
    expect(interpretarRange(undefined, 1000)).toBeNull()
    expect(interpretarRange('bytes=0-1', 1000)).toEqual({ start: 0, end: 1 })
    expect(interpretarRange('bytes=100-', 1000)).toEqual({ start: 100, end: 999 })
    expect(interpretarRange('bytes=-500', 1000)).toEqual({ start: 500, end: 999 })
    expect(interpretarRange('bytes=-2000', 1000)).toEqual({ start: 0, end: 999 })
    expect(interpretarRange('bytes=900-2000', 1000)).toEqual({ start: 900, end: 999 })
    for (const header of ['bytes=-', 'bytes=-0', 'bytes=1000-', 'bytes=9-2', 'bytes=0-1,2-3', 'bytes=+1-2', 'items=0-1', '']) {
      expect(interpretarRange(header, 1000), header).toBe(false)
    }
    expect(interpretarRange('bytes=0-1', 0)).toBe(false)
  })
  it('host HTTP serve bytes e headers 206/416 e 503 sem buscar rede externa', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'apple-range-685-'))
    const bytes = Buffer.from(Array.from({ length: 1000 }, (_, i) => i % 256))
    writeFileSync(join(dir, 'fala.mp3'), bytes)
    const host = await criarServidorBundle(dir)
    try {
      const validar = async (header: string, start: number, end: number) => {
        const r = await fetch(host.base + 'fala.mp3', { headers: { Range: header } })
        expect(r.status).toBe(206)
        expect(r.headers.get('content-range')).toBe(`bytes ${start}-${end}/1000`)
        expect(r.headers.get('accept-ranges')).toBe('bytes')
        expect(Number(r.headers.get('content-length'))).toBe(end - start + 1)
        expect(Buffer.from(await r.arrayBuffer())).toEqual(bytes.subarray(start, end + 1))
      }
      await validar('bytes=0-1', 0, 1)
      await validar('bytes=100-', 100, 999)
      await validar('bytes=-500', 500, 999)
      const invalid = await fetch(host.base + 'fala.mp3', { headers: { Range: 'bytes=-0' } })
      expect(invalid.status).toBe(416)
      expect(invalid.headers.get('content-range')).toBe('bytes */1000')
      const offline = await fetch(host.base + 'api/conta')
      expect(offline.status).toBe(503)
      expect(await offline.json()).toEqual({ erro: 'offline' })
    } finally {
      await new Promise<void>(r => host.server.close(() => r()))
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('repassa /jogo/api/* com Service Token e cookie jogo_sessao, descartando headers forjados e bloqueando 3xx -> 503', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'apple-cloud-741-'))
    const expectedId = 'cli-id-741.access'
    const expectedSecret = 'cli-secret-741-local'
    const pedidosNuvem: Array<{ method: string; url: string; headers: Record<string, string | string[] | undefined> }> = []
    let hitsOutroHost = 0

    const outroHost = createServer((_req, res) => {
      hitsOutroHost++
      res.writeHead(200, { 'content-type': 'text/plain' })
      res.end('nao-deve-ser-alcacado')
    }).listen(0, '127.0.0.1')
    await new Promise<void>(r => outroHost.once('listening', () => r()))
    const outroPort = (outroHost.address() as { port: number }).port

    const nuvem = createServer((req, res) => {
      pedidosNuvem.push({ method: req.method ?? 'GET', url: req.url ?? '', headers: req.headers })
      const okAccess = req.headers['cf-access-client-id'] === expectedId
        && req.headers['cf-access-client-secret'] === expectedSecret
      if (!okAccess) {
        res.writeHead(302, {
          location: `http://127.0.0.1:${outroPort}/cdn-cgi/access/login`,
          'set-cookie': 'CF_AppSession=nao-guardar; Path=/; HttpOnly',
        })
        return res.end()
      }
      if (req.method === 'POST' && req.url === '/jogo/api/conta') {
        res.writeHead(200, {
          'content-type': 'application/json; charset=utf-8',
          'set-cookie': ['jogo_sessao=sessao-741; Path=/jogo/; HttpOnly; SameSite=Lax', 'CF_Authorization=fixture; Path=/; HttpOnly'],
          'cf-access-jwt-assertion': 'fixture-resposta',
        })
        return res.end(JSON.stringify({ conta: 'c-741', aparelhos: 1 }))
      }
      if (req.method === 'GET' && req.url === '/jogo/api/conta/partida') {
        const cookie = String(req.headers.cookie ?? '')
        if (!cookie.includes('jogo_sessao=sessao-741')) {
          res.writeHead(401, { 'content-type': 'application/json; charset=utf-8' })
          return res.end(JSON.stringify({ erro: 'sem sessão' }))
        }
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
        return res.end(JSON.stringify({ conta: 'c-741', partida: { v: 1 } }))
      }
      res.writeHead(404)
      res.end()
    }).listen(0, '127.0.0.1')
    await new Promise<void>(r => nuvem.once('listening', () => r()))
    const nuvemPort = (nuvem.address() as { port: number }).port
    const cloudApiBase = `http://127.0.0.1:${nuvemPort}/jogo/api`

    const hostAutenticado = await criarServidorBundle(dir, {
      cloudApiBase,
      accessClientId: expectedId,
      accessClientSecret: expectedSecret,
    })
    const hostSemToken = await criarServidorBundle(dir, {
      cloudApiBase,
      accessClientId: '$(JOGO_ACCESS_CLIENT_ID)',
      accessClientSecret: '',
    })

    try {
      // 1) POST /conta com tentativa de forjar headers pela página -> usa apenas Service Token nativo e guarda jogo_sessao.
      const rConta = await fetch(hostAutenticado.base + 'api/conta', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'cf-access-client-id': 'forjado',
          'cf-access-client-secret': 'forjado',
          'cf-access-jwt-assertion': 'jwt-forjado',
          cookie: 'jogo_sessao=forjado',
        },
        body: JSON.stringify({ aparelho: 'Mac' }),
      })
      expect(rConta.status).toBe(200)
      expect(rConta.headers.get('set-cookie')).toBeNull()
      expect(rConta.headers.get('cf-access-jwt-assertion')).toBeNull()
      expect(await rConta.json()).toEqual({ conta: 'c-741', aparelhos: 1 })

      // 2) GET /conta/partida seguinte envia automaticamente jogo_sessao + Service Token.
      const rPartida = await fetch(hostAutenticado.base + 'api/conta/partida')
      expect(rPartida.status).toBe(200)
      expect(await rPartida.json()).toEqual({ conta: 'c-741', partida: { v: 1 } })

      expect(pedidosNuvem).toHaveLength(2)
      expect(pedidosNuvem[0].headers['cf-access-client-id']).toBe(expectedId)
      expect(pedidosNuvem[0].headers['cf-access-client-secret']).toBe(expectedSecret)
      expect(pedidosNuvem[0].headers['cf-access-jwt-assertion']).toBeUndefined()
      expect(pedidosNuvem[0].headers.cookie).toBeUndefined()
      expect(String(pedidosNuvem[1].headers.cookie)).toBe('jogo_sessao=sessao-741')

      // 3) Sem Service Token válido -> Access responde 302 -> app devolve 503 offline sem seguir redirect nem gravar cookie.
      const rBloqueado = await fetch(hostSemToken.base + 'api/conta/partida', {
        headers: {
          'cf-access-client-id': expectedId,
          'cf-access-client-secret': expectedSecret,
        },
      })
      expect(rBloqueado.status).toBe(503)
      expect(await rBloqueado.json()).toEqual({ erro: 'offline' })
      expect(hitsOutroHost).toBe(0)
      expect(pedidosNuvem).toHaveLength(3)
      expect(pedidosNuvem[2].headers['cf-access-client-id']).toBeUndefined()
      expect(pedidosNuvem[2].headers['cf-access-client-secret']).toBeUndefined()
    } finally {
      await Promise.all([
        new Promise<void>(r => hostAutenticado.server.close(() => r())),
        new Promise<void>(r => hostSemToken.server.close(() => r())),
        new Promise<void>(r => nuvem.close(() => r())),
        new Promise<void>(r => outroHost.close(() => r())),
      ])
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('provar fetch de MP3 não basta: áudio precisa carregar e entrar em playing', () => {
    const a = { src: '/jogo/voz/hug-zjgggl.mp3', loaded: true, played: false, error: null }
    expect(audioReproduzido({ tentativas: [], erros: [] }, 'hug-zjgggl.mp3')).toBe(false)
    expect(audioReproduzido({ tentativas: [a], erros: [] }, 'hug-zjgggl.mp3')).toBe(false)
    expect(audioReproduzido({ tentativas: [{ ...a, played: true }], erros: [] }, 'hug-zjgggl.mp3')).toBe(true)
  })
  it('grava envelope real v1 e hidrata as chaves oficiais e livros, preservando parciais e rejeitando dados inválidos', () => {
    const dir = mkdtempSync(join(tmpdir(), 'apple-685-'))
    const arq = join(dir, 'dados-locais-v1.json')
    try {
      const chaves = {
        'freiburg-memoria-v1': '{"v":2,"visitas":7,"lenaAmiga":true}',
        'jogo-idiomas:conversa': '{"v":1,"registro":{},"relacoes":{},"conversas":[],"turnos":{}}',
        'jogo-idiomas:camadas': '{"orig":true,"rom":false,"pt":false}',
        'jogo-idiomas:carimbosVistos': '{"freiburg":2}',
        'jogo-idiomas:estiloAndar': '2',
        'jogo-idiomas:conversa-continua': '1',
        'jogo-idiomas:tamanhoLetra': 'grande',
        'jogo-idiomas:fila': '[{"item":"de.lex.Brezel"}]',
        'jogo-idiomas:conta': '{"id":"","sincronizadoEm":0,"legadoEnviado":false,"partidaSuja":true,"vocab":""}',
        'jogo-idiomas:ajudas': '{"v":1,"eventos":[],"turnosElegiveis":[],"vistos":[]}',
        'jogo-idiomas:fila-ajudas': '{"eventos":[],"turnosElegiveis":[]}',
        'jogo-idiomas:voz-teste': '{"perfil":"alto-falante","pausa":1500}',
        'jogo-idiomas:livro:de': '{"v":1,"lang":"de","itens":{},"dias":{},"episodios":[],"vistos":[],"hab":{},"evidencias":0,"tentativas":0}',
      }
      expect(aplicarMensagemBridge({ v: 1, atualizadoEm: 1, chaves }, arq)).toBe(true)
      expect(aplicarMensagemBridge({ v: 1, atualizadoEm: 2, chaves: { 'jogo-idiomas:estiloAndar': '3' } }, arq)).toBe(true)
      const salvo = readFileSync(arq, 'utf8')
      for (const msg of [
        { v: 1, atualizadoEm: 3, chaves: {} },
        { v: 1, atualizadoEm: 3, chaves: { 'freiburg-memoria-v1': '{}' } },
        { v: 1, atualizadoEm: 3, chaves: { 'jogo-idiomas:fila': '{}' } },
        { v: 1, atualizadoEm: 3, chaves: { 'jogo-idiomas:livro:de': '{"v":1,"lang":"fr"}' } },
        { v: 1, atualizadoEm: 1, chaves },
        { v: 2, atualizadoEm: 3, chaves },
        { chaves },
      ]) expect(aplicarMensagemBridge(msg, arq)).toBe(false)
      expect(readFileSync(arq, 'utf8')).toBe(salvo)
      const disk = JSON.parse(salvo)
      expect(disk).toEqual({ v: 1, atualizadoEm: 2, chaves: { ...chaves, 'jogo-idiomas:estiloAndar': '3' } })
      const m = new Map<string, string>()
      const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
      expect(hidratarDadosLocais(st, disk).restauradas.sort()).toEqual([...CHAVES_DADOS_LOCAIS, 'jogo-idiomas:livro:de'].sort())
      for (const k of [...CHAVES_DADOS_LOCAIS, 'jogo-idiomas:livro:de']) expect(m.get(k)).toBe(disk.chaves[k])
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
})
