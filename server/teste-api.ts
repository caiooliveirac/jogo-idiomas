// Ajudante dos testes da API da conversa (07/12/2026): sobe o servidor em memória e devolve "aparelhos"
// (cada um com o próprio cookie). Cada cidade tem o seu arquivo `server/<cidade>-api.test.ts` (zona da cidade);
// antes todas as missões de cidade acrescentavam testes no mesmo `server/app.test.ts` e colidiam no merge.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach } from 'vitest'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { criarApp, type DepsApp } from './app.ts'
import { criarArmazem } from './armazem.ts'

export const MUNDO = { fichas: FICHAS, percursos: PERCURSOS, itens: Object.fromEntries(Object.entries(CURRICULOS).map(([l, c]) => [l, c.itens])) }

let srv: Server | null = null
afterEach(() => { srv?.close(); srv = null })

export async function subir(modelo = async () => null, extra: Partial<DepsApp> = {}) {
  let t = Date.UTC(2026, 11, 7, 12)
  const armazem = criarArmazem('/tmp/nao-usado', { memoria: true, agora: () => t })
  srv = createServer(criarApp({ armazem, modelo, mundo: MUNDO, agora: () => (t += 1000), info: {}, cookieSeguro: false, ...extra }))
  await new Promise<void>(r => srv!.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv!.address() as AddressInfo).port}/jogo/api`
  return function aparelho() {
    let cookie = ''
    const requisitar: typeof fetch = async (url, init) => {
      const headers = new Headers(init?.headers)
      headers.set('cookie', cookie)
      const rota = String(url).replace(/^.*\/jogo\/api/, '')
      const r = await fetch(base + rota, { ...init, headers })
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
      return r
    }
    return Object.assign(async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await requisitar(rota, { method: metodo, headers: { 'content-type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined })
      return { status: r.status, corpo: await r.json() as Record<string, any> }
    }, { fetch: requisitar })
  }
}
