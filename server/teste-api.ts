// Ajudante dos testes da API da conversa (07/12/2026): sobe o servidor em memória e devolve "aparelhos"
// (cada um com o próprio cookie). Cada cidade tem o seu arquivo `server/<cidade>-api.test.ts` (zona da cidade);
// antes todas as missões de cidade acrescentavam testes no mesmo `server/app.test.ts` e colidiam no merge.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach } from 'vitest'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { criarApp } from './app.ts'
import { criarArmazem, type Armazem } from './armazem.ts'
import type { ModeloComSinal } from './modelo.ts'
import type { ServicoStt } from './stt.ts'
import type { ServicoTts } from './tts.ts'
import type { CatalogoVozes } from './voz-compat.ts'

export const MUNDO = { fichas: FICHAS, percursos: PERCURSOS, itens: Object.fromEntries(Object.entries(CURRICULOS).map(([l, c]) => [l, c.itens])) }

export interface OpcoesSubir {
  modelo?: ModeloComSinal
  tts?: ServicoTts
  stt?: ServicoStt
  catalogoVozes?: CatalogoVozes
  info?: Record<string, unknown>
  armazem?: Armazem
  turnosPorMinuto?: number
}

export interface AparelhoTeste {
  (metodo: string, rota: string, corpo?: unknown): Promise<{ status: number; corpo: Record<string, any>; headers: Headers }>
  raw(metodo: string, rota: string, init?: RequestInit): Promise<Response>
  cookie(): string
}

export interface ServidorTeste {
  (): AparelhoTeste
  readonly base: string
  readonly armazem: Armazem
}

let srv: Server | null = null
afterEach(() => { srv?.close(); srv = null })

export async function subir(
  modeloOuOpts: ModeloComSinal | OpcoesSubir = async () => null,
  extra: Omit<OpcoesSubir, 'modelo'> = {},
): Promise<ServidorTeste> {
  const opts: OpcoesSubir = typeof modeloOuOpts === 'function' ? { modelo: modeloOuOpts, ...extra } : modeloOuOpts
  let t = Date.UTC(2026, 11, 7, 12)
  const armazem = opts.armazem ?? criarArmazem('/tmp/nao-usado', { memoria: true, agora: () => t })
  srv = createServer(criarApp({
    armazem,
    modelo: opts.modelo ?? (async () => null),
    mundo: MUNDO,
    agora: () => (t += 1000),
    info: opts.info ?? {},
    tts: opts.tts,
    stt: opts.stt,
    catalogoVozes: opts.catalogoVozes,
    turnosPorMinuto: opts.turnosPorMinuto,
    cookieSeguro: false,
  }))
  await new Promise<void>(r => srv!.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv!.address() as AddressInfo).port}/jogo/api`

  const criarAparelho = (() => {
    let cookieAtual = ''
    const raw = async (metodo: string, rota: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers)
      if (cookieAtual && !headers.has('cookie')) headers.set('cookie', cookieAtual)
      const r = await fetch(base + rota, { ...init, method: metodo, headers })
      const sc = r.headers.get('set-cookie')
      if (sc) cookieAtual = sc.split(';')[0]
      return r
    }
    const ap = (async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await raw(metodo, rota, {
        headers: { 'content-type': 'application/json' },
        body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      })
      return { status: r.status, corpo: await r.json() as Record<string, any>, headers: r.headers }
    }) as AparelhoTeste
    ap.raw = raw
    ap.cookie = () => cookieAtual
    return ap
  }) as ServidorTeste

  Object.defineProperty(criarAparelho, 'base', { value: base, enumerable: true })
  Object.defineProperty(criarAparelho, 'armazem', { value: armazem, enumerable: true })
  return criarAparelho
}
