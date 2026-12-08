// Banco da partida por conta (servidor). Um arquivo JSON por conta, gravado de forma atômica (tmp + rename),
// com fila por conta para dois pedidos simultâneos não se atropelarem. Sessões guardam só o hash do token.
import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { normalizarPartida, partidaVazia, type Partida } from '../src/core/conversa/turno.ts'
import { emptyVocabStore, normalizeVocabStore, type VocabStore } from '../src/core/vocab.ts'
import { langDe, livroVazio, normalizarLivro, registrarNoLivro, type Livro } from '../src/core/conversa/livro.ts'
import { normalizarSaveConta, type SaveConta } from './save-conta.ts'

export interface Conta {
  v: 1
  id: string
  criada: number
  aparelhos: { id: string; nome: string; criado: number; visto: number }[]
  partida: Partida
  /** Vocabulário e revisão espaçada (vocab.ts do jogo), juntados entre aparelhos. */
  vocab: VocabStore
  /**
   * Livro de aprendizado por idioma (core/conversa/livro.ts): marcos, exemplos, dias, episódios e as tentativas já
   * aplicadas. Fica só na conta; o aparelho recebe o índice (na partida) e pede o detalhe quando abre uma ficha.
   */
  livros: Record<string, Livro>
  /** Save inteiro do jogo (memória + preferências) mesclado entre aparelhos. Opcional para contas antigas. */
  save?: SaveConta
}

/** Livro de um idioma da conta (cria se faltar). */
export const livroDaConta = (c: Conta, lang: string): Livro => (c.livros[lang] ??= livroVazio(lang))

export interface Sessao { conta: string; aparelho: string; criada: number }

export interface Armazem {
  sessao(token: string): Promise<Sessao | null>
  criarSessao(conta: string, nomeAparelho: string): Promise<{ token: string; sessao: Sessao }>
  ler(conta: string): Promise<Conta | null>
  /** Lê, altera e grava sob a fila da conta. */
  alterar<T>(conta: string, fn: (c: Conta) => Promise<T> | T): Promise<T>
  criarConta(): Promise<Conta>
  /** Código curto para ligar outro aparelho à mesma conta (vale 10 min, uso único). */
  criarCodigo(conta: string, agora: number): Promise<string>
  usarCodigo(codigo: string, agora: number): Promise<string | null>
  /** Identidade criptográfica (sha256 do Cloudflare Access) -> id da conta (identidades.json). */
  contaPorIdentidade(hashIdentidade: string): Promise<string | null>
  vincularIdentidade(hashIdentidade: string, conta: string): Promise<void>
  /** Verifica se a conta já possui alguma identidade vinculada. */
  identidadeDaConta(conta: string): Promise<string | null>
  /** Resolve atomicamente (ou migra conta sem dono / cria nova) a conta associada ao hash da identidade. */
  resolverContaPorIdentidade(hashIdentidade: string, contaCandidata?: string): Promise<string>
}

export const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const novoId = (n = 9) => randomBytes(n).toString('base64url')
const contaVazia = (id: string, agora: number): Conta => ({ v: 1, id, criada: agora, aparelhos: [], partida: partidaVazia(), vocab: emptyVocabStore(), livros: {} })
export function normalizarConta(raw: unknown): Conta | null {
  const o = raw as Partial<Conta> | null
  if (!o || o.v !== 1 || typeof o.id !== 'string') return null
  // Conta de antes do livro: o índice e o livro nascem de tudo que o histórico guardado prova, ANTES de a
  // janela ser aparada (normalizarPartida apara por idioma).
  const cruas = !o.livros && Array.isArray(o.partida?.registro?.evidencias) ? [...o.partida.registro.evidencias] : []
  const c: Conta = { v: 1, id: o.id, criada: o.criada ?? 0, aparelhos: [...(o.aparelhos ?? [])], partida: normalizarPartida(o.partida), vocab: normalizeVocabStore(o.vocab), livros: {} }
  for (const [lang, l] of Object.entries(o.livros ?? {})) c.livros[lang] = normalizarLivro(l, lang)
  if (o.save !== undefined) {
    const save = normalizarSaveConta(o.save)
    if (save) c.save = save
  }
  if (cruas.length) {
    cruas.sort((a, b) => a.t - b.t)
    for (const lang of new Set(cruas.map(langDe))) registrarNoLivro(livroDaConta(c, lang), cruas)
  }
  return c
}

/** Fila por chave: cada alteração espera a anterior da mesma conta. */
function fila() {
  const filas = new Map<string, Promise<unknown>>()
  return <T>(k: string, fn: () => Promise<T>): Promise<T> => {
    const ant = filas.get(k) ?? Promise.resolve()
    const p = ant.then(fn, fn)
    filas.set(k, p.catch(() => undefined))
    return p
  }
}

const CODIGO_ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Armazém em arquivos (produção). `memoria` = true guarda só em memória (testes). */
export function criarArmazem(dir: string, opts: { memoria?: boolean; agora?: () => number } = {}): Armazem {
  const agora = opts.agora ?? Date.now
  const mem = new Map<string, string>()
  const emFila = fila()
  const caminho = (nome: string) => join(dir, nome)
  async function lerArq(nome: string): Promise<unknown> {
    if (opts.memoria) { const s = mem.get(nome); return s ? JSON.parse(s) : null }
    try { return JSON.parse(await readFile(caminho(nome), 'utf8')) } catch { return null }
  }
  async function gravarArq(nome: string, dado: unknown) {
    const txt = JSON.stringify(dado)
    if (opts.memoria) { mem.set(nome, txt); return }
    await mkdir(join(dir, 'contas'), { recursive: true })
    const tmp = caminho(`${nome}.${process.pid}.${novoId(4)}.tmp`)
    await writeFile(tmp, txt, { mode: 0o600 })
    await rename(tmp, caminho(nome))
  }
  const arqConta = (id: string) => `contas/${id.replace(/[^\w-]/g, '')}.json`
  const sessoes = () => lerArq('sessoes.json').then(s => (s ?? {}) as Record<string, Sessao>)
  const codigos = () => lerArq('codigos.json').then(s => (s ?? {}) as Record<string, { conta: string; ate: number }>)
  const identidades = async (): Promise<Record<string, string>> => {
    const raw = await lerArq('identidades.json')
    const out: Record<string, string> = Object.create(null)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (k && typeof v === 'string' && v && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') out[k] = v
    }
    return out
  }
  const lerConta = async (conta: string) => normalizarConta(await lerArq(arqConta(conta)))

  return {
    async sessao(token) { return token ? (await sessoes())[hash(token)] ?? null : null },
    criarSessao: (conta, nomeAparelho) => emFila('sessoes', async () => {
      const token = novoId(32)
      const s: Sessao = { conta, aparelho: novoId(6), criada: agora() }
      const todas = await sessoes()
      todas[hash(token)] = s
      await gravarArq('sessoes.json', todas)
      await emFila(conta, async () => {
        const c = normalizarConta(await lerArq(arqConta(conta)))
        if (!c) return
        c.aparelhos.push({ id: s.aparelho, nome: nomeAparelho.slice(0, 40), criado: s.criada, visto: s.criada })
        await gravarArq(arqConta(conta), c)
      })
      return { token, sessao: s }
    }),
    async ler(conta) { return lerConta(conta) },
    alterar: (conta, fn) => emFila(conta, async () => {
      const c = normalizarConta(await lerArq(arqConta(conta))) ?? contaVazia(conta, agora())
      const r = await fn(c)
      await gravarArq(arqConta(conta), c)
      return r
    }),
    async criarConta() {
      const c = contaVazia(novoId(9), agora())
      await emFila(c.id, () => gravarArq(arqConta(c.id), c))
      return c
    },
    criarCodigo: (conta, t) => emFila('codigos', async () => {
      const todos = await codigos()
      for (const [k, v] of Object.entries(todos)) if (v.ate < t) delete todos[k]
      const bytes = randomBytes(6)
      const codigo = [...bytes].map(b => CODIGO_ALFABETO[b % CODIGO_ALFABETO.length]).join('')
      todos[codigo] = { conta, ate: t + 10 * 60_000 }
      await gravarArq('codigos.json', todos)
      return codigo
    }),
    usarCodigo: (codigo, t) => emFila('codigos', async () => {
      const todos = await codigos()
      const k = codigo.trim().toUpperCase()
      const v = todos[k]
      delete todos[k]
      await gravarArq('codigos.json', todos)
      return v && v.ate >= t ? v.conta : null
    }),
    contaPorIdentidade: hashIdentidade => emFila('identidades', async () => {
      if (!hashIdentidade || hashIdentidade === '__proto__' || hashIdentidade === 'constructor' || hashIdentidade === 'prototype') return null
      return (await identidades())[hashIdentidade] ?? null
    }),
    vincularIdentidade: (hashIdentidade, conta) => emFila('identidades', async () => {
      if (!hashIdentidade || !conta || hashIdentidade === '__proto__' || hashIdentidade === 'constructor' || hashIdentidade === 'prototype') return
      const todas = await identidades()
      todas[hashIdentidade] = conta
      await gravarArq('identidades.json', todas)
    }),
    identidadeDaConta: conta => emFila('identidades', async () => {
      if (!conta) return null
      const todas = await identidades()
      for (const [h, id] of Object.entries(todas)) if (id === conta) return h
      return null
    }),
    resolverContaPorIdentidade: (hashIdentidade, contaCandidata) => emFila('identidades', async () => {
      const todas = await identidades()
      const existente = todas[hashIdentidade]
      if (existente && await lerConta(existente)) return existente
      if (contaCandidata && !Object.values(todas).includes(contaCandidata) && await lerConta(contaCandidata)) {
        todas[hashIdentidade] = contaCandidata
        await gravarArq('identidades.json', todas)
        return contaCandidata
      }
      const c = contaVazia(novoId(9), agora())
      await emFila(c.id, () => gravarArq(arqConta(c.id), c))
      todas[hashIdentidade] = c.id
      await gravarArq('identidades.json', todas)
      return c.id
    }),
  }
}
