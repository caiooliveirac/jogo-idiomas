// Arquitetura do morador, fatia de motor (07/12): todo morador com ficha usa a MESMA estrutura. As regras são um
// bloco comum por idioma; a ficha é a única coisa que muda. O enredo chega como dado, a pedagogia é derivada pelo
// motor (ninguém escreve frase por personagem) e o modelo julga a intenção, nunca a forma.
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { freiburgMapa } from '../../content/freiburg-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { newGame } from '../game.ts'
import { adaptacaoPara } from './adaptacao.ts'
import { enredoDoMorador } from './enredo.ts'
import { respostaLocal } from './local.ts'
import { memoriaVazia } from './motor.ts'
import { contextoCurto, ESQUEMA_RESPOSTA, fichaDoMorador, regrasComuns, sistemaEstavel } from './prompt.ts'
import { lerResposta } from './resposta.ts'
import type { Ficha, Metricas, PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, type ChamadaModelo } from './turno.ts'

const ITENS = CURRICULOS.de.itens
const PEDIR = 'de.can.pedir-comida-e-bebida'
const CUMPRIMENTAR = 'de.can.cumprimentar'
const T0 = Date.UTC(2026, 11, 1, 9)
const M: Metricas = { modelo: 'teste', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' }
/** Um morador qualquer, sem nada escrito à mão para a pedagogia: nem oportunidade, nem venda. */
const SEM_FRASES: Ficha = { ...FICHAS.freiburg.sommer, oportunidades: undefined, oferece: undefined }
const fichas = { ...FICHAS.freiburg, sommer: SEM_FRASES }
const ped = (turno: string, entrada: string, extra: Partial<PedidoTurno> = {}): PedidoTurno => ({
  turno, cidade: 'freiburg', npc: 'sommer', entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [],
  assuntos: [PEDIR, CUMPRIMENTAR], ...extra,
})
/** Modelo de mentira: devolve uma fala e o que o teste mandar em `resolveu`; guarda o que recebeu. */
function modeloFalso(resolveu: string[], extra: Partial<RespostaNpc> = {}) {
  const chamadas: ChamadaModelo[] = []
  const r: RespostaNpc = { ...respostaLocal({ ficha: SEM_FRASES, memoria: memoriaVazia(), entrada: 'x', turno: 0, sugestoes: [], itens: ITENS }), fala: [{ orig: 'Gern!', rom: '', pt: 'Claro!' }], entendeu: true, sentido: 'pediu café sem leite', resolveu, ...extra }
  return { chamadas, modelo: async (c: ChamadaModelo) => { chamadas.push(c); return { r: structuredClone(r), m: M } } }
}
const deps = (modelo: (c: ChamadaModelo) => Promise<{ r: RespostaNpc; m: Metricas } | null>, agora = T0) => ({ fichas, percurso: { lang: 'de', unidades: [] }, itens: ITENS, agora, modelo })

describe('um morador = regras comuns + uma ficha', () => {
  it('as regras são as mesmas para todos os moradores do idioma; só a ficha muda', () => {
    for (const cidade of Object.keys(FICHAS)) {
      const fs = Object.values(FICHAS[cidade])
      const regras = regrasComuns(fs[0].lang)
      expect(regras.length).toBeGreaterThan(4000)
      for (const f of fs) {
        expect(regrasComuns(f.lang)).toBe(regras)
        expect(sistemaEstavel(f)).toBe(regras + fichaDoMorador(f))
        expect(fichaDoMorador(f).startsWith(`# Ficha de ${f.nome}`)).toBe(true)
      }
      // as fichas são diferentes entre si; o que as precede, idêntico (é o que o cache reaproveita)
      expect(new Set(fs.map(fichaDoMorador)).size).toBe(fs.length)
    }
  })

  it('o formato pedido ao modelo inclui "resolveu", e a leitura aceita resposta sem o campo', () => {
    expect(ESQUEMA_RESPOSTA.required).toContain('resolveu')
    expect(regrasComuns('de')).toContain('"resolveu":[]')
    expect(lerResposta('{"fala":[{"orig":"Hallo","rom":"","pt":"Oi"}],"resolveu":["de.can.x","de.can.y"]}')!.resolveu).toEqual(['de.can.x', 'de.can.y'])
    expect(lerResposta('{"fala":[{"orig":"Hallo","rom":"","pt":"Oi"}]}')!.resolveu).toEqual([])
  })
})

describe('pedagogia derivada pelo motor (nenhuma frase escrita por morador)', () => {
  it('o motor diz o objetivo e o estilo; a pergunta fica para o modelo, e muda quando a conta prova que já faz sozinho', async () => {
    const p = partidaVazia()
    const a = adaptacaoPara(SEM_FRASES, {}, ITENS, { agora: T0, assuntos: [PEDIR, CUMPRIMENTAR] })
    expect(a.objetivos.map(o => o.id).sort()).toEqual([CUMPRIMENTAR, PEDIR].sort())
    expect(a.pergunta).toMatchObject({ estilo: 'fechada' })
    expect(a.pergunta!.fala).toBeUndefined()
    const txt = contextoCurto(montarContexto(p, SEM_FRASES, ped('x', ''), deps(async () => null)))
    expect(txt).toMatch(/Para puxar "[^"]+": pergunta FECHADA \(sim\/não ou escolha\), com as suas palavras/)
    expect(txt).toContain(`[${PEDIR}]`)
    expect(txt).toContain('cite o id em "resolveu"')
    // sem assuntos declarados e sem nada na ficha: não há pergunta nem objetivo (o morador conversa como sempre)
    expect(adaptacaoPara(SEM_FRASES, {}, ITENS, { agora: T0 })).toMatchObject({ pergunta: null, objetivos: [] })
    // id que não é objetivo do currículo não entra
    expect(adaptacaoPara(SEM_FRASES, {}, ITENS, { agora: T0, assuntos: ['de.can.nao-existe', 'de.lex.Kaffee'] }).objetivos).toEqual([])

    // o jogador cumpre os dois objetivos sozinho, um por turno (o motor aceita um por mensagem): a pergunta vira aberta
    const m = modeloFalso([PEDIR, CUMPRIMENTAR])
    await processarTurno(p, ped('t-mor-00001', ''), deps(m.modelo))
    const um = await processarTurno(p, ped('t-mor-00002', 'Schwarz, bitte'), deps(m.modelo, T0 + 60_000))
    expect(um.evidencias.filter(e => e.juiz === 'modelo' && e.item.includes('.can.')).map(e => e.item)).toEqual([PEDIR])
    expect(montarContexto(p, SEM_FRASES, ped('x', ''), deps(async () => null)).adaptacao!.pergunta).toMatchObject({ objetivo: CUMPRIMENTAR, estilo: 'fechada' })
    await processarTurno(p, ped('t-mor-00003', 'Einen schönen Abend noch'), deps(modeloFalso([CUMPRIMENTAR]).modelo, T0 + 120_000))
    const depois = montarContexto(p, SEM_FRASES, ped('x', ''), deps(async () => null))
    expect(depois.adaptacao!.pergunta).toMatchObject({ estilo: 'aberta' })
    expect(contextoCurto(depois)).toMatch(/pergunta ABERTA, com as suas palavras \(ele já faz isso sozinho\)/)
    // a conversa local (sem modelo) deste morador não ganha fala inventada: segue com as falas da ficha
    const local = await processarTurno(partidaVazia(), ped('t-mor-00009', ''), deps(async () => null))
    expect(SEM_FRASES.local.saudacao.concat(SEM_FRASES.local.retorno).map(f => f.orig)).toContain(local.resposta.fala[0].orig)
    expect(local.resposta.fala).toHaveLength(1)
  })
})

describe('intenção julgada pelo modelo, forma pelo motor', () => {
  it('"Schwarz, bitte" sem frase-modelo: o morador entendeu o pedido; conta o objetivo e a variante, nenhuma forma', async () => {
    const p = partidaVazia()
    const m = modeloFalso([PEDIR])
    await processarTurno(p, ped('t-jul-00001', ''), deps(m.modelo))
    const r = await processarTurno(p, ped('t-jul-00002', 'Schwarz, bitte'), deps(m.modelo, T0 + 60_000))
    const doJogador = r.evidencias.filter(e => e.iniciativa === 'jogador')
    expect(doJogador.map(e => e.item)).toEqual([PEDIR, 'x:de:schwarz bitte'])
    expect(doJogador[0]).toMatchObject({ modo: 'autonoma', juiz: 'modelo', objetivo: PEDIR, resolveu: true, canal: 'escrita' })
    expect(doJogador[1]).toMatchObject({ rotulo: 'Schwarz, bitte', pt: 'pediu café sem leite', objetivo: PEDIR, juiz: 'modelo' })
    // frase inteira de conversa cumpre o objetivo, mas não entra no repertório como expressão
    const longa = await processarTurno(partidaVazia(), ped('t-jul-00003', 'Ich möchte gern einen Kaffee ganz ohne alles'), deps(modeloFalso([PEDIR], { fala: [{ orig: 'Gern!', rom: '', pt: 'Claro!' }] }).modelo, T0))
    expect(longa.evidencias.some(e => e.item.startsWith('x:'))).toBe(false)
    // nenhuma palavra ou construção ganhou evidência de produção por causa do julgamento
    expect(doJogador.some(e => /\.(lex|gram|voc)\./.test(e.item))).toBe(false)
    expect(p.registro.indice!.de[PEDIR].n).toEqual([expect.any(Number), 0, 1, 0])
    // o que chegou ao modelo: os objetivos com id, para ele poder citar
    expect(contextoCurto(m.chamadas[1].contexto)).toContain(`[${PEDIR}]`)
  })

  it('o motor não aceita qualquer coisa: id fora do contexto, pedido em português e cópia de sugestão', async () => {
    const foraDoContexto = modeloFalso(['de.can.falar-de-transporte', 'inventado'])
    const p1 = partidaVazia()
    await processarTurno(p1, ped('t-nao-00001', ''), deps(foraDoContexto.modelo))
    const r1 = await processarTurno(p1, ped('t-nao-00002', 'Schwarz, bitte'), deps(foraDoContexto.modelo, T0 + 60_000))
    expect(r1.evidencias.filter(e => e.iniciativa === 'jogador')).toEqual([])

    const sim = modeloFalso([PEDIR])
    const p2 = partidaVazia()
    await processarTurno(p2, ped('t-nao-00003', ''), deps(sim.modelo))
    const pt = await processarTurno(p2, ped('t-nao-00004', 'quero um café sem leite, por favor'), deps(sim.modelo, T0 + 60_000))
    expect(pt.evidencias.some(e => e.item === PEDIR && e.iniciativa === 'jogador')).toBe(false)
    // tocou na sugestão: resolveu, mas com apoio
    const sug = [{ orig: 'Schwarz, bitte', rom: '', pt: 'Preto, por favor' }]
    const copia = await processarTurno(p2, ped('t-nao-00005', 'Schwarz, bitte', { sugestoesMostradas: sug }), deps(sim.modelo, T0 + 120_000))
    expect(copia.evidencias.find(e => e.item === PEDIR && e.iniciativa === 'jogador')).toMatchObject({ modo: 'assistida', apoios: ['sugestao'], juiz: 'modelo' })
    // o modelo disse que não entendeu: nada de objetivo
    const confuso = modeloFalso([PEDIR], { entendeu: false })
    const p3 = partidaVazia()
    await processarTurno(p3, ped('t-nao-00006', ''), deps(confuso.modelo))
    const r3 = await processarTurno(p3, ped('t-nao-00007', 'Schwarz bitte Kaffee'), deps(confuso.modelo, T0 + 60_000))
    expect(r3.evidencias.some(e => e.item === PEDIR && e.juiz === 'modelo')).toBe(false)
  })
})

describe('enredo como dado no contexto', () => {
  it('o morador sabe o que já viveu com o jogador e o que está em aberto, pelos capítulos e fios do jogo', async () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    const npc = freiburg.npcs.find(n => n.id === 'nico')!
    const caps = [...(npc.node ? [{ node: npc.node, done: npc.done }] : []), ...(npc.capitulos ?? [])]
    const novo = enredoDoMorador(g, 'nico')
    expect(novo).toContain(`0 de ${caps.length}`)
    expect(novo).not.toContain('Cenas vividas')
    // vive o primeiro capítulo que grava flag: passa a constar, com o que o morador disse na cena
    const primeiro = caps.find(c => c.done)!
    g.state.flags.push(primeiro.done!)
    const depois = enredoDoMorador(g, 'nico')
    expect(depois).toContain(`1 de ${caps.length}`)
    expect(depois).toMatch(/Cenas vividas \(o que este morador disse nelas\): «[^»]+»/)
    expect(depois.length).toBeLessThanOrEqual(380)
    expect(enredoDoMorador(g, 'ninguem')).toBe('')
    // chega ao contexto do turno como fato do jogo, e o modelo recebe
    const m = modeloFalso([])
    await processarTurno(partidaVazia(), ped('t-enr-00001', '', { enredo: depois }), deps(m.modelo))
    expect(contextoCurto(m.chamadas[0].contexto)).toContain(`História com este jogador (fatos do jogo): ${depois}`)
    expect(regrasComuns('de')).toContain('"História com este jogador": são fatos do jogo')
  })
})
