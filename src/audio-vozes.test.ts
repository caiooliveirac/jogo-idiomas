// Manifesto das vozes no app offline (#657): erro transitório não deixa o jogo mudo para sempre.
import { afterEach, describe, expect, it } from 'vitest'
import { _reiniciarVozes, availableVoiceIds, loadVoices } from './audio.ts'

const manifesto = { clips: [{ id: 'a', bytes: 10, sha256: 'x' }, { id: 'sem-mp3' }] }
const resp = (status: number, corpo: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => corpo }) as Response

afterEach(() => _reiniciarVozes())

describe('vozes: manifesto local', () => {
  it('falha transitória na 1ª tentativa: a 2ª carrega', async () => {
    let n = 0
    await loadVoices(2, (async () => { n++; if (n === 1) throw new Error('rede'); return resp(200, manifesto) }) as typeof fetch)
    expect(n).toBe(2)
    expect([...availableVoiceIds()]).toEqual(['a'])
  })

  it('tudo falhou: segue em texto e a próxima chamada tenta de novo (known ainda vazio)', async () => {
    await loadVoices(1, (async () => resp(500, null)) as typeof fetch)
    expect(availableVoiceIds().size).toBe(0)
    await loadVoices(1, (async () => resp(200, manifesto)) as typeof fetch)
    expect(availableVoiceIds().has('a')).toBe(true)
    // Já carregado: não busca de novo.
    let chamou = false
    await loadVoices(1, (async () => { chamou = true; return resp(200, { clips: [] }) }) as typeof fetch)
    expect(chamou).toBe(false)
  })

  it('esquema local que devolve status 0 com corpo válido conta como carregado', async () => {
    await loadVoices(1, (async () => resp(0, manifesto)) as typeof fetch)
    expect(availableVoiceIds().has('a')).toBe(true)
  })

  it('o caminho pedido é relativo à base do bundle (BASE_URL + voz/manifest.json), sem host externo', async () => {
    const urls: string[] = []
    await loadVoices(1, (async (u: string) => { urls.push(u); return resp(200, manifesto) }) as typeof fetch)
    expect(urls).toEqual([import.meta.env.BASE_URL + 'voz/manifest.json'])
    expect(urls[0]).not.toMatch(/:\/\//)
  })
})
