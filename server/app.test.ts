// Servidor da conversa livre: conta por sessão, dois aparelhos, contas separadas, idempotência e queda da API.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
const MUNDO = { fichas: FICHAS, percursos: PERCURSOS, itens: Object.fromEntries(Object.entries(CURRICULOS).map(([l, c]) => [l, c.itens])) }
import { criarApp } from './app.ts'
import { criarArmazem } from './armazem.ts'

let srv: Server | null = null
afterEach(() => { srv?.close(); srv = null })

async function subir(modelo = async () => null) {
  let t = Date.UTC(2026, 11, 7, 12)
  const armazem = criarArmazem('/tmp/nao-usado', { memoria: true, agora: () => t })
  srv = createServer(criarApp({ armazem, modelo, mundo: MUNDO, agora: () => (t += 1000), info: {}, cookieSeguro: false }))
  await new Promise<void>(r => srv!.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv!.address() as AddressInfo).port}/jogo/api`
  return function aparelho() {
    let cookie = ''
    return async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await fetch(base + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined })
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
      return { status: r.status, corpo: await r.json() as Record<string, any> }
    }
  }
}

const turno = (id: string, entrada: string, npc = 'haruto') => ({ turno: id, cidade: 'kyoto', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500 })

describe('servidor da conversa livre', () => {
  it('sem sessão: 401; com conta: turno local quando a API cai', async () => {
    const ap = (await subir())()
    expect((await ap('POST', '/conversa/turno', turno('t-00000001', ''))).status).toBe(401)
    expect((await ap('POST', '/conta', { aparelho: 'mac' })).status).toBe(200)
    const r = await ap('POST', '/conversa/turno', turno('t-00000001', ''))
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas.origem).toBe('local')
    expect(r.corpo.resultado.resposta.fala[0].orig).toBeTruthy()
  })

  it('segundo aparelho vinculado por código vê a mesma relação; outra conta não', async () => {
    const novo = await subir()
    const mac = novo(), fone = novo(), outra = novo()
    await mac('POST', '/conta', { aparelho: 'mac' })
    await mac('POST', '/conversa/turno', turno('t-00000001', ''))
    await mac('POST', '/conversa/turno', turno('t-00000002', 'これは何ですか'))
    const { corpo: { codigo } } = await mac('POST', '/conta/codigo')
    expect(codigo).toMatch(/^[A-Z0-9]{6}$/)
    const v = await fone('POST', '/conta/vincular', { codigo, aparelho: 'celular' })
    expect(v.status).toBe(200)
    expect((await fone('POST', '/conta/vincular', { codigo })).status).toBe(404) // uso único
    const p = await fone('GET', '/conta/partida')
    expect(p.corpo.partida.relacoes['kyoto:haruto'].visitas).toBe(1)
    await outra('POST', '/conta', { aparelho: 'outro' })
    expect((await outra('GET', '/conta/partida')).corpo.partida.relacoes['kyoto:haruto']).toBeUndefined()
  })

  it('o mesmo turno salvo duas vezes vira um registro só', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turno('t-00000001', ''))
    const a = await ap('POST', '/conversa/turno', turno('t-00000002', 'ありがとうございます'))
    const b = await ap('POST', '/conversa/turno', turno('t-00000002', 'ありがとうございます'))
    expect(b.corpo.resultado.repetido).toBe(true)
    expect(b.corpo.resultado.resposta).toEqual(a.corpo.resultado.resposta)
    const p = (await ap('GET', '/conta/partida')).corpo.partida
    expect(p.relacoes['kyoto:haruto'].turnos).toBe(2)
  })

  it('pedido inválido e morador sem ficha', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    expect((await ap('POST', '/conversa/turno', { turno: 'x' })).status).toBe(400)
    expect((await ap('POST', '/conversa/turno', turno('t-00000009', '', 'ninguem'))).status).toBe(404)
  })
})

describe('caderno pela API', () => {
  it('devolve itens com fonte e evidência da conta', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turno('t-c0000001', ''))
    await ap('POST', '/conversa/turno', turno('t-c0000002', 'konnichiwa'))
    const r = await ap('GET', '/conta/caderno?lang=ja')
    expect(r.status).toBe(200)
    expect(r.corpo.caderno.itens.map((i: { id: string }) => i.id)).toContain('ja.lex.こんにちは')
    expect(r.corpo.conversas.length).toBe(1)
  })
})

describe('Freiburg (alemão) pela API', () => {
  const fr = (id: string, entrada: string, npc = 'hug') => ({ turno: id, cidade: 'freiburg', npc, entrada, nivel: 'A1', hora: 9, tJogo: 1, dinheiro: 500 })
  it('turno com a Frau Hug responde em alemão e o caderno de alemão mostra a evidência', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', fr('t-fr000001', ''))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toMatch(/Guten Tag|Hallo/)
    const b = await ap('POST', '/conversa/turno', fr('t-fr000002', 'Eine Brezel, bitte!'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toMatchObject({ item: 'brezel', preco: 110 })
    expect(b.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toContain('de.can.fazer-compras-de-alimentos')
    const c = await ap('GET', '/conta/caderno?lang=de')
    expect(c.status).toBe(200)
    expect(c.corpo.caderno.itens.map((i: { id: string }) => i.id)).toContain('de.can.fazer-compras-de-alimentos')
    expect((await ap('POST', '/conversa/turno', fr('t-fr000003', 'Einen Kaffee, bitte', 'nico'))).corpo.resultado.venda?.item).toBe('kaffee')
  })
  it('turno com a Frau Sommer responde em alemão sem erro 500; ela não vende, e o objeto citado é ensinado', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', fr('t-fr-som01', '', 'sommer'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toMatch(/Guten Tag|Bitte ruhig/)
    const b = await ap('POST', '/conversa/turno', fr('t-fr-som02', 'Was ist eine Uhr?', 'sommer'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toBeNull()
    expect(b.corpo.resultado.resposta.fala.map((f: { orig: string }) => f.orig).join(' ')).toMatch(/Uhr/)
  })
})
