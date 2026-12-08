// Meu progresso no servidor (07/12): a prática feita sem rede chega à conta uma vez só, mesmo com reenvio,
// dois aparelhos escrevendo ao mesmo tempo e reinício do serviço; o segundo aparelho recupera progresso e
// memória; outra conta não vê nada; marco antigo continua consultável depois de mais de 4.000 evidências.
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { freiburg } from '../src/content/freiburg.ts'
import { avaliarPratica, situacoesPara } from '../src/core/conversa/fontes.ts'
import { registroVazio } from '../src/core/conversa/motor.ts'
import type { Evidencia } from '../src/core/conversa/tipos.ts'
import { criarApp } from './app.ts'
import { criarArmazem } from './armazem.ts'
import { MUNDO } from './teste-api.ts'

const ITENS = CURRICULOS.de.itens
const OHNE = 'de.gram.preposicao-ohne-acusativo'
const T0 = Date.UTC(2026, 11, 7, 12)
const abertos: Server[] = []
const pastas: string[] = []
afterEach(() => { for (const s of abertos.splice(0)) s.close(); for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true }) })

/** Sobe o serviço sobre uma pasta de dados (arquivos de verdade): subir de novo na mesma pasta = reinício. */
async function subirEm(dir: string) {
  let t = T0
  const srv = createServer(criarApp({ armazem: criarArmazem(dir, { agora: () => t }), modelo: async () => null, mundo: MUNDO, agora: () => (t += 1000), info: {}, cookieSeguro: false }))
  abertos.push(srv)
  await new Promise<void>(r => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/jogo/api`
  return { parar: () => new Promise<void>(r => srv.close(() => r())), base }
}
function aparelho(base: () => string) {
  let cookie = ''
  return async (metodo: string, rota: string, corpo?: unknown) => {
    const r = await fetch(base() + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
    return { status: r.status, corpo: await r.json() as Record<string, any> }
  }
}
const pasta = () => { const p = mkdtempSync(join(tmpdir(), 'jogo-progresso-')); pastas.push(p); return p }

/** Uma prática do Caderno feita no aparelho, sem rede: "diga em alemão: sem leite". */
function praticaOffline(tentativa: string, texto = 'Ohne Milch', t = T0 - 3_600_000): Evidencia[] {
  const alvo = ITENS.find(i => i.id === OHNE)!
  const sit = situacoesPara(alvo, { lang: 'de', city: freiburg, nivel: 'A1', fichas: FICHAS.freiburg, nomeIdioma: 'alemão' }).find(s => s.tipo === 'traducao')!
  return avaliarPratica(registroVazio(), sit, { texto, canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null }, { lang: 'de', itens: ITENS, t, tentativa, origem: 'caderno' }).evidencias
}
const cru = (item: string, k: number, tentativa: string, extra: Partial<Evidencia> = {}): Evidencia => ({
  item, nivel: 'visto', modo: 'exposicao', iniciativa: 'npc', apoios: [], t: T0 - 5 * 86_400_000 + k * 1000, onde: 'conversa:nico:café', npc: 'nico', trecho: `fala ${k}`, conversa: '', tentativa, ...extra,
})

describe('meu progresso: a conta é a dona do aprendizado', () => {
  it('pratica sem rede no Caderno, fecha o jogo e sincroniza ao voltar; reenvio, dois aparelhos e reinício não duplicam', async () => {
    const dir = pasta()
    let s = await subirEm(dir)
    const mac = aparelho(() => s.base), fone = aparelho(() => s.base)
    const fila = praticaOffline('p-off-000001')
    expect(fila.find(e => e.item === OHNE)).toMatchObject({ modo: 'autonoma', canal: 'escrita', origem: 'caderno' })

    // volta ao jogo: o aparelho se liga à conta e manda a fila junto (nenhum morador foi aberto)
    const c = await mac('POST', '/conta', { aparelho: 'mac', evidencias: fila })
    expect(c.corpo.aceitas).toEqual(['p-off-000001'])
    expect(c.corpo.partida.registro.indice.de[OHNE].n).toEqual([0, 0, 1, 0])

    // a resposta se perdeu e o aparelho reenviou a mesma fila
    const de_novo = await mac('POST', '/conta/progresso/evidencias', { evidencias: fila })
    expect(de_novo.corpo).toMatchObject({ aceitas: [], repetidas: ['p-off-000001'] })

    // segundo aparelho vinculado; os dois escrevem ao mesmo tempo, com uma tentativa em comum
    const { corpo: { codigo } } = await mac('POST', '/conta/codigo')
    expect((await fone('POST', '/conta/vincular', { codigo, aparelho: 'celular' })).status).toBe(200)
    const doMac = praticaOffline('p-mac-000002', 'Ohne Milch, bitte', T0 - 1000)
    const doFone = praticaOffline('p-fone-000003', 'Einen Kaffee ohne Milch', T0 - 500)
    const respostas = await Promise.all([
      mac('POST', '/conta/progresso/evidencias', { evidencias: [...doMac, ...fila] }),
      fone('POST', '/conta/progresso/evidencias', { evidencias: [...doFone, ...doMac] }),
      mac('POST', '/conta/progresso/evidencias', { evidencias: doFone }),
    ])
    const aceitas = respostas.flatMap(r => r.corpo.aceitas as string[]).sort()
    expect(aceitas).toEqual(['p-fone-000003', 'p-mac-000002'])

    // reinício do servidor: o que já foi aplicado continua aplicado e o reenvio continua sem contar
    await s.parar()
    s = await subirEm(dir)
    const depois = await fone('POST', '/conta/progresso/evidencias', { evidencias: [...fila, ...doMac, ...doFone] })
    expect(depois.corpo.aceitas).toEqual([])
    const prog = await fone('GET', '/conta/progresso?lang=de')
    expect(prog.corpo.tentativas).toBe(3)
    expect(prog.corpo.indice[OHNE].n).toEqual([0, 0, 3, 0]) // três recuperações na MESMA situação: não é reutilização
    expect(prog.corpo.resumo[7]).toMatchObject({ tentativas: 3, porOrigem: { caderno: 3 } })
    expect(prog.corpo.hab.escrita.sozinho).toBe(3)
    expect(prog.corpo.hab.fala.sozinho).toBe(0)
    const hist = await fone('GET', '/conta/progresso/historico?lang=de')
    expect(hist.corpo.episodios.map((e: { id: string }) => e.id)).toEqual(['p-fone-000003', 'p-mac-000002', 'p-off-000001'])
  })

  it('o segundo aparelho vinculado recupera progresso e memória; outra conta permanece isolada', async () => {
    const s = await subirEm(pasta())
    const mac = aparelho(() => s.base), fone = aparelho(() => s.base), outra = aparelho(() => s.base)
    await mac('POST', '/conta', { aparelho: 'mac' })
    const turno = (id: string, entrada: string) => ({ turno: id, cidade: 'freiburg', npc: 'nico', entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500 })
    await mac('POST', '/conversa/turno', turno('t-00000001', ''))
    const r = await mac('POST', '/conversa/turno', turno('t-00000002', 'Ich heiße Caio. Ohne Milch, bitte'))
    expect(r.corpo.resultado.evidencias.find((e: Evidencia) => e.item === OHNE)).toMatchObject({ modo: 'autonoma', canal: 'escrita', tentativa: 't-00000002' })
    await mac('POST', '/conta/progresso/evidencias', { evidencias: praticaOffline('p-mac-000009', 'Ohne Milch', T0 + 5000) })

    const { corpo: { codigo } } = await mac('POST', '/conta/codigo')
    const v = await fone('POST', '/conta/vincular', { codigo, aparelho: 'celular' })
    expect(v.corpo.partida.relacoes['freiburg:nico'].lembrancas.some((l: { texto: string }) => l.texto.includes('Caio'))).toBe(true)
    expect(v.corpo.partida.registro.indice.de[OHNE].n.slice(2)).toEqual([1, 1])
    expect(v.corpo.partida.turnos).toEqual({}) // o espelho do aparelho não carrega os turnos guardados
    const item = await fone('GET', `/conta/progresso/item?lang=de&id=${encodeURIComponent(OHNE)}`)
    expect(item.corpo.detalhe.marcos.recuperacao).toMatchObject({ npc: 'nico', canal: 'escrita', origem: 'conversa' })
    expect(item.corpo.detalhe.marcos.recuperacao.trecho).toContain('Ohne Milch')
    expect(item.corpo.detalhe.marcos.reutilizacao).toMatchObject({ origem: 'caderno' })
    // o turno repetido não entra de novo no livro
    await fone('POST', '/conversa/turno', turno('t-00000002', 'Ich heiße Caio. Ohne Milch, bitte'))
    expect((await fone('GET', '/conta/progresso?lang=de')).corpo.tentativas).toBe(3)

    await outra('POST', '/conta', { aparelho: 'outro' })
    const vazio = await outra('GET', '/conta/progresso?lang=de')
    expect(vazio.corpo).toMatchObject({ indice: {}, tentativas: 0 })
    expect((await outra('GET', `/conta/progresso/item?lang=de&id=${encodeURIComponent(OHNE)}`)).corpo.detalhe).toBeNull()
    expect((await outra('GET', '/conta/progresso/historico?lang=de')).corpo.episodios).toEqual([])
    expect((await aparelho(() => s.base)('GET', '/conta/progresso?lang=de')).status).toBe(401)
  })

  it('um marco antigo continua acessível depois de mais de 4.000 evidências; o que o aparelho manda é conferido', async () => {
    const s = await subirEm(pasta())
    const ap = aparelho(() => s.base)
    await ap('POST', '/conta', { aparelho: 'mac' })
    await ap('POST', '/conta/progresso/evidencias', { evidencias: [cru(OHNE, 0, 'a-000000', { modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador', trecho: 'Ohne Milch, bitte', canal: 'escrita' })] })
    for (let lote = 0; lote < 11; lote++) {
      const r = await ap('POST', '/conta/progresso/evidencias', { evidencias: Array.from({ length: 400 }, (_, k) => cru('de.lex.Kaffee', 1 + lote * 400 + k, `a-${lote}-${String(k).padStart(4, '0')}`)) })
      expect(r.corpo.aceitas).toHaveLength(400)
    }
    const prog = await ap('GET', '/conta/progresso?lang=de')
    expect(prog.corpo.evidencias).toBe(4401)
    expect(prog.corpo.indice['de.lex.Kaffee'].n[0]).toBe(4400)
    const partida = await ap('GET', '/conta/partida')
    expect(partida.corpo.partida.registro.evidencias.length).toBeLessThanOrEqual(300)
    expect(partida.corpo.partida.registro.evidencias.some((e: Evidencia) => e.item === OHNE)).toBe(false)
    const item = await ap('GET', `/conta/progresso/item?lang=de&id=${encodeURIComponent(OHNE)}`)
    expect(item.corpo.indice.n).toEqual([0, 0, 1, 0])
    expect(item.corpo.detalhe.marcos.recuperacao).toMatchObject({ trecho: 'Ohne Milch, bitte', npc: 'nico', canal: 'escrita' })
    expect(item.corpo.detalhe.exemplos[0].trecho).toBe('Ohne Milch, bitte')

    // conferência: sem tentativa não entra; ajuda nunca vira recuperação; relógio no futuro é puxado para agora
    const ruins = await ap('POST', '/conta/progresso/evidencias', { evidencias: [
      { item: OHNE, modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador', t: T0, trecho: 'x' },
      { item: 'qualquer coisa', tentativa: 'z-000001', modo: 'autonoma' },
      { item: 'de.lex.Milch', tentativa: 'z-000002', modo: 'assistida', nivel: 'reutilizado', iniciativa: 'jogador', t: T0 + 9e9, trecho: 'Milch', apoios: ['revelou'] },
    ] })
    expect(ruins.corpo.aceitas).toEqual(['z-000002'])
    const milch = await ap('GET', `/conta/progresso/item?lang=de&id=${encodeURIComponent('de.lex.Milch')}`)
    expect(milch.corpo.indice.n).toEqual([0, 1, 0, 0])
    expect(milch.corpo.detalhe.marcos.apoio.t).toBeLessThan(T0 + 3_600_000)
  }, 240_000)

  it('conta antiga (sem livro) é migrada na primeira leitura com o que o histórico prova', async () => {
    const dir = pasta()
    const armazem = criarArmazem(dir, { agora: () => T0 })
    const conta = await armazem.criarConta()
    const antigas = Array.from({ length: 12 }, (_, k) => { const { tentativa: _t, ...e } = cru(OHNE, k, 'x', k === 5 ? { modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador', trecho: 'Ohne Milch, bitte' } : {}); return e })
    // grava no formato de antes: sem `livros`, sem índice
    await armazem.alterar(conta.id, c => { c.partida.registro = { v: 1, evidencias: antigas, segundos: {}, dispensadas: [] }; delete (c as { livros?: unknown }).livros })
    const lida = (await criarArmazem(dir, { agora: () => T0 }).ler(conta.id))!
    expect(lida.partida.registro.indice!.de[OHNE].n).toEqual([11, 0, 1, 0])
    expect(lida.livros.de.itens[OHNE].marcos.recuperacao).toMatchObject({ trecho: 'Ohne Milch, bitte', canal: 'escrita' })
    expect(lida.livros.de.tentativas).toBe(12)
  })
})
