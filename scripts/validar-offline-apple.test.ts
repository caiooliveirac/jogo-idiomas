// Contrato do host simulado para o E2E: não testar a implementação nativa por procuração.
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
        'jogo-idiomas:fila': '[{"item":"de.lex.Brezel"}]',
        'jogo-idiomas:conta': '{"id":"","sincronizadoEm":0,"legadoEnviado":false,"partidaSuja":true,"vocab":""}',
        'jogo-idiomas:ajudas': '{"v":1,"eventos":[],"turnosElegiveis":[],"vistos":[]}',
        'jogo-idiomas:fila-ajudas': '{"eventos":[],"turnosElegiveis":[]}',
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
