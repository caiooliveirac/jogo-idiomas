// Contrato do host simulado para o E2E: não testar a implementação nativa por procuração.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { aplicarMensagemBridge, interpretarRange } from './validar-offline-apple.mjs'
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
  it('grava envelope real v1 e hidrata as 5 chaves, preservando parciais e rejeitando dados inválidos', () => {
    const dir = mkdtempSync(join(tmpdir(), 'apple-685-'))
    const arq = join(dir, 'dados-locais-v1.json')
    try {
      const chaves = {
        'freiburg-memoria-v1': '{"v":2,"visitas":7,"lenaAmiga":true}',
        'jogo-idiomas:conversa': '{"v":1,"registro":{},"relacoes":{},"conversas":[],"turnos":{}}',
        'jogo-idiomas:camadas': '{"orig":true,"rom":false,"pt":false}',
        'jogo-idiomas:carimbosVistos': '{"freiburg":2}',
        'jogo-idiomas:estiloAndar': '2',
      }
      expect(aplicarMensagemBridge({ v: 1, atualizadoEm: 1, chaves }, arq)).toBe(true)
      expect(aplicarMensagemBridge({ v: 1, atualizadoEm: 2, chaves: { 'jogo-idiomas:estiloAndar': '3' } }, arq)).toBe(true)
      const salvo = readFileSync(arq, 'utf8')
      for (const msg of [
        { v: 1, atualizadoEm: 3, chaves: {} },
        { v: 1, atualizadoEm: 3, chaves: { 'freiburg-memoria-v1': '{}' } },
        { v: 1, atualizadoEm: 1, chaves },
        { v: 2, atualizadoEm: 3, chaves },
        { chaves },
      ]) expect(aplicarMensagemBridge(msg, arq)).toBe(false)
      expect(readFileSync(arq, 'utf8')).toBe(salvo)
      const disk = JSON.parse(salvo)
      expect(disk).toEqual({ v: 1, atualizadoEm: 2, chaves: { ...chaves, 'jogo-idiomas:estiloAndar': '3' } })
      const m = new Map<string, string>()
      const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } }
      expect(hidratarDadosLocais(st, disk).restauradas).toEqual([...CHAVES_DADOS_LOCAIS])
      for (const k of CHAVES_DADOS_LOCAIS) expect(m.get(k)).toBe(disk.chaves[k])
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
})
