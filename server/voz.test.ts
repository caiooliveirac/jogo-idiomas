// Voz dos moradores pelo servidor (08/12): ElevenLabs com voz de nativo, uma geração por fala (cache), só a
// legenda que o motor validou para a conta, e a conversa segue em texto sem chave, sem crédito ou no teto.
import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import { criarApp } from './app.ts'
import { criarArmazem } from './armazem.ts'
import { MUNDO } from './teste-api.ts'
import { criarVoz, textoFalado, type ConfigVoz } from './voz.ts'
import { VOZ_PADRAO, VOZ_POR_MORADOR, vozDoMorador } from './vozes.ts'

const T0 = Date.UTC(2026, 11, 8, 12)
const MP3 = Buffer.from('ID3-audio-de-teste')

/** ElevenLabs de mentira: guarda os pedidos e responde o que o teste mandar. */
function eleven(responder: (corpo: { text: string; model_id: string }) => { status: number; json?: unknown } = () => ({ status: 200 })) {
  const pedidos: { url: string; chave: string; corpo: { text: string; model_id: string; language_code: string } }[] = []
  const f = (async (url: string, init: RequestInit) => {
    const corpo = JSON.parse(String(init.body))
    pedidos.push({ url: String(url), chave: (init.headers as Record<string, string>)['xi-api-key'], corpo })
    const r = responder(corpo)
    return r.status === 200
      ? new Response(MP3, { status: 200, headers: { 'content-type': 'audio/mpeg' } })
      : new Response(JSON.stringify(r.json ?? {}), { status: r.status, headers: { 'content-type': 'application/json' } })
  }) as unknown as typeof fetch
  return { f, pedidos }
}
const cfg = (extra: Partial<ConfigVoz> = {}): ConfigVoz => ({
  chave: 'k-teste', modelo: 'eleven_v4_turbo', reserva: 'eleven_v4', formato: 'mp3_44100_64', dir: '/nao-usado', tetoCaracteresDia: 1000,
  agora: () => T0, registrar: () => undefined, memoria: true, ...extra,
})
const HUG = { voz: VOZ_POR_MORADOR.freiburg.hug.id, lang: 'de', texto: 'Guten Morgen! Eine Brezel?' }

describe('voz dos moradores: geração', () => {
  it('fala só a fala: a ação de cena entre asteriscos não vai para a voz', () => {
    expect(textoFalado('*schraubt an der Kiste* Hallo! Guten Morgen!')).toBe('Hallo! Guten Morgen!')
    expect(textoFalado('Kaffee? *zeigt auf die Kanne*')).toBe('Kaffee?')
    expect(textoFalado('*lacht*')).toBe('')
    expect(textoFalado('こんにちは！')).toBe('こんにちは！')
  })

  it('pede à ElevenLabs a voz do morador no modelo de tempo real, uma vez; a repetição sai do cache e não custa', async () => {
    const e = eleven()
    const linhas: Record<string, unknown>[] = []
    const voz = criarVoz(cfg({ fetch: e.f, registrar: l => { linhas.push(l) } }))
    const a = await voz.falar(HUG)
    expect(a).toMatchObject({ origem: 'api', caracteres: 26, modelo: 'eleven_v4_turbo' })
    expect('audio' in a && a.audio.equals(MP3)).toBe(true)
    expect(e.pedidos[0].url).toBe(`https://api.elevenlabs.io/v1/text-to-speech/${HUG.voz}/stream?output_format=mp3_44100_64`)
    expect(e.pedidos[0]).toMatchObject({ chave: 'k-teste', corpo: { text: 'Guten Morgen! Eine Brezel?', model_id: 'eleven_v4_turbo', language_code: 'de' } })
    const b = await voz.falar(HUG)
    expect(b).toMatchObject({ origem: 'cache', caracteres: 0 })
    expect(e.pedidos).toHaveLength(1)
    expect(voz.estado()).toMatchObject({ ligada: true, caracteresHoje: 26 })
    expect(linhas.filter(l => l.vozCaracteres)).toEqual([expect.objectContaining({ vozCaracteres: 26, modelo: 'eleven_v4_turbo' })])
    // árabe egípcio vai com o código que a API conhece
    await voz.falar({ voz: 'v-cairo', lang: 'arz', texto: 'أهلا!' })
    expect(e.pedidos[1].corpo.language_code).toBe('ar')
  })

  it('o servidor adiantando e o aparelho pedindo a mesma fala ao mesmo tempo geram uma vez só', async () => {
    const e = eleven()
    const voz = criarVoz(cfg({ fetch: e.f }))
    const [a, b] = await Promise.all([voz.falar(HUG), voz.falar(HUG)])
    expect(e.pedidos).toHaveLength(1)
    expect([a, b].every(x => 'audio' in x)).toBe(true)
  })

  it('sem crédito: avisa, não insiste e a conversa segue em texto', async () => {
    const e = eleven(() => ({ status: 401, json: { detail: { status: 'quota_exceeded', message: 'You have 1 credits remaining' } } }))
    let agora = T0
    const voz = criarVoz(cfg({ fetch: e.f, agora: () => agora }))
    expect(await voz.falar(HUG)).toEqual({ erro: 'sem-credito' })
    expect(await voz.falar({ ...HUG, texto: 'Noch etwas?' })).toEqual({ erro: 'sem-credito' })
    expect(e.pedidos).toHaveLength(1) // nunca repetir geração sem crédito
    expect(voz.estado().semCredito).toBe(true)
    agora += 16 * 60_000 // depois de um quarto de hora tenta de novo (o crédito pode ter voltado)
    await voz.falar({ ...HUG, texto: 'Noch etwas?' })
    expect(e.pedidos).toHaveLength(2)
  })

  it('modelo recusado neste endpoint: usa o de reserva e fica nele; teto do dia e falta de chave não geram nada', async () => {
    const e = eleven(c => (c.model_id === 'eleven_v4_turbo' ? { status: 400, json: { detail: { status: 'invalid_model' } } } : { status: 200 }))
    const voz = criarVoz(cfg({ fetch: e.f, tetoCaracteresDia: 40 }))
    expect(await voz.falar(HUG)).toMatchObject({ origem: 'api', modelo: 'eleven_v4' })
    expect(e.pedidos.map(p => p.corpo.model_id)).toEqual(['eleven_v4_turbo', 'eleven_v4'])
    await voz.falar({ ...HUG, texto: 'Bitte schön!' })
    expect(e.pedidos.at(-1)!.corpo.model_id).toBe('eleven_v4') // não bate de novo no modelo recusado
    // teto do dia: 26 + 12 = 38 já gerados; a próxima fala passaria de 40
    expect(await voz.falar({ ...HUG, texto: 'Kommen Sie morgen wieder?' })).toEqual({ erro: 'teto' })
    expect(e.pedidos).toHaveLength(3)
    const semChave = criarVoz(cfg({ chave: undefined, fetch: e.f }))
    expect(semChave.ligada()).toBe(false)
    expect(await semChave.falar(HUG)).toEqual({ erro: 'desligada' })
    expect(await voz.falar({ ...HUG, texto: '*lacht*' })).toEqual({ erro: 'vazio' })
  })
})

describe('voz dos moradores: tabela de vozes', () => {
  it('vozes dedicadas são válidas e distintas por cidade; demais moradores de FICHAS resolvem via VOZ_PADRAO respeitando gênero', () => {
    expect(Object.keys(VOZ_POR_MORADOR).sort()).toEqual(Object.keys(FICHAS).sort())
    let totalDedicadas = 0
    for (const [cidade, vozes] of Object.entries(VOZ_POR_MORADOR)) {
      const ids = Object.values(vozes).map(v => v.id)
      totalDedicadas += ids.length
      expect(ids.every(id => typeof id === 'string' && /^[A-Za-z0-9]{20}$/.test(id)), `${cidade}: voice_id inválido`).toBe(true)
      expect(new Set(ids).size, `${cidade}: voz repetida`).toBe(ids.length)
      for (const [npc, v] of Object.entries(vozes)) {
        expect(v.nome.trim().length, `${cidade}.${npc}: nome vazio`).toBeGreaterThan(0)
        // Voz dedicada prevalece independentemente do parâmetro de gênero.
        expect(vozDoMorador(cidade, npc, 'de', 'm')).toBe(v.id)
        expect(vozDoMorador(cidade, npc, 'de', 'f')).toBe(v.id)
      }
    }
    expect(totalDedicadas).toBeGreaterThanOrEqual(34)

    for (const [cidade, fichas] of Object.entries(FICHAS)) {
      for (const [npc, ficha] of Object.entries(fichas)) {
        const dedicada = VOZ_POR_MORADOR[cidade]?.[npc]?.id
        const padrao = VOZ_PADRAO[ficha.lang === 'arz' ? 'ar' : ficha.lang]
        expect(padrao, `${cidade}.${npc}: idioma ${ficha.lang} sem VOZ_PADRAO`).toBeDefined()
        if (dedicada) {
          expect(vozDoMorador(cidade, npc, ficha.lang)).toBe(dedicada)
        } else {
          expect(vozDoMorador(cidade, npc, ficha.lang)).toBe(padrao.f.id)
          expect(vozDoMorador(cidade, npc, ficha.lang, 'f')).toBe(padrao.f.id)
          expect(vozDoMorador(cidade, npc, ficha.lang, 'm')).toBe(padrao.m.id)
        }
      }
      const lang = Object.values(fichas)[0].lang
      const padrao = VOZ_PADRAO[lang === 'arz' ? 'ar' : lang]
      expect(padrao.f.id).toMatch(/^[A-Za-z0-9]{20}$/)
      expect(padrao.m.id).toMatch(/^[A-Za-z0-9]{20}$/)
      expect(padrao.f.id).not.toBe(padrao.m.id)
      expect(vozDoMorador(cidade, 'morador-novo', lang)).toBe(padrao.f.id)
      expect(vozDoMorador(cidade, 'morador-novo', lang, 'f')).toBe(padrao.f.id)
      expect(vozDoMorador(cidade, 'morador-novo', lang, 'm')).toBe(padrao.m.id)
    }
  })

  it('continuidade: quem já tem voz nos clipes gravados usa a mesma na conversa', () => {
    const base = JSON.parse(readFileSync(new URL('../public/voz/manifest/_base.json', import.meta.url), 'utf8')) as { voices: Record<string, { id: string }> }
    expect(vozDoMorador('freiburg', 'hug', 'de')).toBe(base.voices.hug.id)
    expect(vozDoMorador('freiburg', 'yilmaz', 'de')).toBe(base.voices.yilmaz.id)
    expect(vozDoMorador('freiburg', 'lena', 'de')).toBe(base.voices.lena.id)
    // vozes de outros personagens gravados sem conversa livre (passante, menino) não são dadas a moradores
    const reservadas = [base.voices.passant.id, base.voices.kind.id]
    const usadas = Object.values(VOZ_POR_MORADOR).flatMap(c => Object.values(c).map(v => v.id))
    expect(usadas.filter(id => reservadas.includes(id))).toEqual([])
  })
})

describe('voz dos moradores: rota', () => {
  let srv: Server | null = null
  afterEach(() => { srv?.close(); srv = null })
  async function subir(voz?: ReturnType<typeof criarVoz>) {
    let t = T0
    srv = createServer(criarApp({ armazem: criarArmazem('/nao-usado', { memoria: true, agora: () => t }), modelo: async () => null, mundo: MUNDO, agora: () => (t += 1000), info: {}, cookieSeguro: false, voz }))
    await new Promise<void>(r => srv!.listen(0, '127.0.0.1', r))
    const base = `http://127.0.0.1:${(srv!.address() as AddressInfo).port}/jogo/api`
    return () => {
      let cookie = ''
      return async (metodo: string, rota: string, corpo?: unknown) => {
        const r = await fetch(base + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined })
        const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
        return r
      }
    }
  }
  const turno = (id: string, entrada: string, extra: object = {}) => ({ turno: id, cidade: 'freiburg', npc: 'hug', entrada, nivel: 'A1', hora: 9, tJogo: 1, dinheiro: 500, ...extra })
  const rota = (t: string, i = 0, npc = 'hug') => `/conversa/voz?cidade=freiburg&npc=${npc}&turno=${t}&i=${i}`

  it('o aparelho ouve a fala do turno que a conta tem, na voz do morador; outra conta, turno inventado e sessão ausente não', async () => {
    const e = eleven()
    const novo = await subir(criarVoz(cfg({ fetch: e.f })))
    const eu = novo(), outra = novo()
    expect((await novo()('GET', rota('t-00000001'))).status).toBe(401)
    await eu('POST', '/conta', { aparelho: 'celular' }); await outra('POST', '/conta', { aparelho: 'outro' })
    const r = await (await eu('POST', '/conversa/turno', turno('t-00000001', ''))).json() as { resultado: { resposta: { fala: { orig: string }[] } } }
    const legenda = r.resultado.resposta.fala[0].orig
    expect(e.pedidos).toHaveLength(0) // som desligado no pedido: nada é gerado antes de o aparelho pedir
    const audio = await eu('GET', rota('t-00000001'))
    expect(audio.status).toBe(200)
    expect(audio.headers.get('content-type')).toBe('audio/mpeg')
    expect(audio.headers.get('x-voz-origem')).toBe('api')
    expect(Buffer.from(await audio.arrayBuffer()).equals(MP3)).toBe(true)
    // o que foi falado é a legenda do turno, na voz da Frau Hug
    expect(e.pedidos[0].corpo.text).toBe(textoFalado(legenda))
    expect(e.pedidos[0].url).toContain(`/text-to-speech/${VOZ_POR_MORADOR.freiburg.hug.id}/stream`)
    // repetir (🔊) sai do cache
    expect((await eu('GET', rota('t-00000001'))).headers.get('x-voz-origem')).toBe('cache')
    expect(e.pedidos).toHaveLength(1)
    // o aparelho não escolhe o texto: só existe a fala de um turno desta conta
    expect((await eu('GET', rota('t-inventado'))).status).toBe(404)
    expect((await eu('GET', rota('t-00000001', 7))).status).toBe(404)
    expect((await outra('GET', rota('t-00000001'))).status).toBe(404)
    expect((await eu('GET', rota('t-00000001', 0, 'ninguem'))).status).toBe(404)
  })

  it('com o som ligado no aparelho, o servidor adianta o áudio das falas enquanto a resposta viaja', async () => {
    const e = eleven()
    const ap = (await subir(criarVoz(cfg({ fetch: e.f }))))()
    await ap('POST', '/conta', { aparelho: 'celular' })
    const r = await (await ap('POST', '/conversa/turno', turno('t-00000002', '', { voz: true }))).json() as { resultado: { resposta: { fala: { orig: string }[] } } }
    await new Promise(x => setTimeout(x, 20))
    const faladas = r.resultado.resposta.fala.map(f => textoFalado(f.orig)).filter(Boolean)
    expect(e.pedidos.map(p => p.corpo.text)).toEqual(faladas)
    expect((await ap('GET', rota('t-00000002'))).headers.get('x-voz-origem')).toBe('cache')
    expect(e.pedidos).toHaveLength(faladas.length)
  })

  it('sem chave ou sem crédito a rota diz por quê, e /saude mostra se a voz está ligada', async () => {
    const semChave = (await subir(criarVoz(cfg({ chave: undefined }))))()
    await semChave('POST', '/conta', { aparelho: 'celular' })
    await semChave('POST', '/conversa/turno', turno('t-00000003', ''))
    const r = await semChave('GET', rota('t-00000003'))
    expect(r.status).toBe(503)
    expect(await r.json()).toEqual({ erro: 'voz-desligada' })
    expect((await (await semChave('GET', '/saude')).json() as { voz: unknown }).voz).toEqual({ ligada: false, modelo: 'eleven_v4_turbo' })
    srv?.close()
    const e = eleven(() => ({ status: 401, json: { detail: { status: 'quota_exceeded' } } }))
    const semCredito = (await subir(criarVoz(cfg({ fetch: e.f }))))()
    await semCredito('POST', '/conta', { aparelho: 'celular' })
    await semCredito('POST', '/conversa/turno', turno('t-00000004', ''))
    const r2 = await semCredito('GET', rota('t-00000004'))
    expect(r2.status).toBe(503)
    expect(await r2.json()).toEqual({ erro: 'voz-sem-credito' })
  })
})
