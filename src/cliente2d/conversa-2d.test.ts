// Testes integrados da camada de sessão, conversa e Caderno do cliente 2D (Dublin · cena da mala).
// Sem rede real e sem navegador: usa `fetch` injetável para API e valida fallback local completo.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MALA } from '../content/dublin-arco-mala.ts'
import { PAUTA_MALA } from '../content/dublin-pauta-mala.ts'
import type { PedidoTurno, RespostaNpc, ResultadoTurno } from '../core/conversa/tipos.ts'
import { findPaidApiReferences } from '../core/validar-conteudo.ts'
import { montarCaderno2D } from './caderno.ts'
import {
  abrirConversa2D,
  ENDPOINT_CONTA_2D,
  ENDPOINT_CONVERSA_2D,
  enviarFala2D,
  montarPautaMala,
  sugestoesIniciais2D,
} from './conversa.ts'
import {
  CHAVE_STORAGE_2D,
  criarSessao2D,
  estadoCenaMala,
  inspecionarMalaVerde,
  MALA_VERDE_OBJETO,
  PAUTA_MALA_ID,
  reiniciarCena2D,
  trocarNivel2D,
  type Storage2D,
} from './sessao.ts'

const T0 = Date.UTC(2026, 11, 9, 10, 20)

function criarStorageMemoria(): Storage2D & { dados: Map<string, string> } {
  const dados = new Map<string, string>()
  return {
    dados,
    getItem: k => dados.get(k) ?? null,
    setItem: (k, v) => { dados.set(k, v) },
    removeItem: k => { dados.delete(k) },
  }
}

function respostaMock(over: Partial<RespostaNpc> = {}): RespostaNpc {
  return {
    fala: [{ orig: 'Grand! Look at the green bag on platform two.', rom: '', pt: 'Ótimo! Olhe a mala verde na plataforma dois.' }],
    sentido: 'ofereceu ajuda com a mala',
    entendeu: true,
    reformulacao: [],
    ensino: [
      {
        orig: 'Could I help you find the owner?',
        rom: '',
        pt: 'Eu poderia ajudar a achar o dono?',
        nota: 'Mais delicado que Can I help? ao falar com um desconhecido no balcão.',
      },
    ],
    correcao: [],
    sugestoes: [
      { orig: 'I can find the owner.', rom: '', pt: 'Eu posso achar o dono.' },
      { orig: 'Lost and Found, please.', rom: '', pt: 'Achados e Perdidos, por favor.' },
    ],
    lembrar: [],
    mencionadas: [],
    cumpridas: [],
    apelido: '',
    improvisos: [],
    assunto: 'mala verde',
    acao: 'nenhuma',
    item: '',
    resolveu: [],
    ...over,
  }
}

function resultadoApiMock(ped: PedidoTurno, custoUsd: number, over: Partial<ResultadoTurno> = {}): ResultadoTurno {
  return {
    turno: ped.turno,
    resposta: respostaMock(),
    evidencias: [],
    venda: null,
    metricas: {
      modelo: 'claude-haiku-teste',
      latenciaMs: 140,
      entrada: 320,
      saida: 110,
      cacheLeitura: 1200,
      cacheEscrita: 0,
      custoUsd,
      origem: 'api',
    },
    erros: { novos: [], acertou: [] },
    repetido: false,
    ...(ped.pautaId ? {
      aula: {
        pautaId: ped.pautaId,
        fase: 2,
        numeroFase: 2,
        beatAtual: ped.beatAtual,
        beatResolvido: ped.beatResolvido,
        concluida: false,
      },
    } : {}),
    ...over,
  }
}

describe('Cliente 2D · sessão, mala verde e pauta de Dublin', () => {
  it('inicializa Game real de Dublin (A1 padrão), troca nível, persiste em chave isolada e reinicia cena', () => {
    const storage = criarStorageMemoria()
    const sessao = criarSessao2D({ storage, agora: T0 })

    expect(sessao.cidade).toBe('dublin')
    expect(sessao.lang).toBe('en')
    expect(sessao.nivel).toBe('A1')
    expect(sessao.game.city.id).toBe('dublin')
    expect(sessao.game.state.level).toBe('A1')
    expect(sessao.chaveStorage).toBe(CHAVE_STORAGE_2D)
    expect(sessao.pauta.id).toBe(PAUTA_MALA_ID)
    expect(sessao.pauta.beats).toEqual([...PAUTA_MALA.nos])
    expect(estadoCenaMala(sessao).etapa).toBe('chegada')

    const insp = inspecionarMalaVerde(sessao, T0 + 1000)
    expect(insp.primeiraVez).toBe(true)
    expect(insp.etiqueta.etiqueta).toBe('E. D. · Belfast 10:15 · recibo Moore Street')
    expect(insp.estado.inspecionada).toBe(true)
    expect(insp.estado.etapa).toBe('inspecionada')
    expect(insp.termosSalvos.map(t => t.itemId)).toEqual([...MALA_VERDE_OBJETO.itensVocabInicial])
    expect(Object.keys(sessao.game.state.vocab.entries).length).toBeGreaterThanOrEqual(5)
    expect(sessao.game.state.diary.entries.some(e => e.id === 'mala-verde')).toBe(true)

    // Idempotência da inspeção
    const insp2 = inspecionarMalaVerde(sessao, T0 + 2000)
    expect(insp2.primeiraVez).toBe(false)

    // Troca de nível (A1 → A2 → B1) persiste no storage isolado
    expect(trocarNivel2D(sessao, 'A2', T0 + 3000)).toBe('A2')
    expect(sessao.game.state.level).toBe('A2')
    expect(storage.dados.has(CHAVE_STORAGE_2D)).toBe(true)

    const restaurada = criarSessao2D({ storage, agora: T0 + 4000 })
    expect(restaurada.nivel).toBe('A2')
    expect(restaurada.game.state.level).toBe('A2')
    expect(restaurada.malaInspecionada).toBe(true)
    expect(estadoCenaMala(restaurada).inspecionada).toBe(true)
    expect(trocarNivel2D(restaurada, 'B1', T0 + 5000)).toBe('B1')

    // Reinício limpa flags, vocabulário, telemetria e storage isolado
    reiniciarCena2D(restaurada, { nivel: 'A1', agora: T0 + 6000 })
    expect(restaurada.nivel).toBe('A1')
    expect(restaurada.malaInspecionada).toBe(false)
    expect(estadoCenaMala(restaurada).etapa).toBe('chegada')
    expect(restaurada.game.state.flags).toEqual([])
    expect(Object.keys(restaurada.game.state.vocab.entries)).toHaveLength(0)
    expect(storage.dados.has(CHAVE_STORAGE_2D)).toBe(true)
    expect(criarSessao2D({ storage }).nivel).toBe(restaurada.nivel)
  })

  it('monta PautaAula fiel a PAUTA_MALA e fornece sugestões iniciais clicáveis para iniciantes', () => {
    const pauta = montarPautaMala()
    expect(pauta.id).toBe(PAUTA_MALA_ID)
    expect(pauta.npc).toBe('ciaran')
    expect(pauta.beats).toEqual(['ciaran_mala', 'ciaran_etiqueta', 'ciaran_achados'])
    expect(pauta.gramatica).toEqual(['en.gram.can-could', 'en.gram.past-simple'])
    expect(pauta.itensCaderno).toHaveLength(5)
    expect(pauta.variacoes).toHaveLength(3)

    const sessao = criarSessao2D({ storage: criarStorageMemoria(), agora: T0 })
    const sugs = sugestoesIniciais2D(sessao, 'ciaran')
    expect(sugs.length).toBeGreaterThanOrEqual(3)
    expect(sugs[0].orig).toContain('Can I help')
    expect(sugs[1].orig).toContain('Could I help')
    expect(sugs.every(s => s.pt.length > 0)).toBe(true)
  })
})

describe('Cliente 2D · API online (/jogo/api/conversa/turno) e fallback local automático', () => {
  it('chama API via fetch injetável (com retry 401 -> /conta), aplica ensino/evidências/erros e soma custoUsd', async () => {
    const storage = criarStorageMemoria()
    const sessao = criarSessao2D({ storage, agora: T0 })
    inspecionarMalaVerde(sessao, T0)

    const chamadas: { url: string; body: Record<string, unknown> }[] = []
    let temSessao = false
    const fetchMock: typeof fetch = (async (input, init) => {
      const url = String(input)
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
      chamadas.push({ url, body })
      if (url === ENDPOINT_CONTA_2D) {
        temSessao = true
        return new Response(JSON.stringify({ conta: 'c-2d-1' }), { status: 200 })
      }
      if (!temSessao) {
        return new Response(JSON.stringify({ erro: 'sem sessão' }), { status: 401 })
      }
      const ped = body as unknown as PedidoTurno
      const resultado = resultadoApiMock(ped, 0.0014, {
        resposta: respostaMock({
          reformulacao: [{ orig: 'I found a green bag on platform two.', rom: '', pt: 'Encontrei uma mala verde na plataforma dois.' }],
          correcao: [{
            disse: 'I find a green bag.',
            natural: { orig: 'I found a green bag.', rom: '', pt: 'Encontrei uma mala verde.' },
            porque: 'Para relatar algo que já aconteceu, use o passado found em vez de find.',
            tipo: 'gramatica',
          }],
        }),
        evidencias: [
          {
            item: 'en.lex.green-bag',
            nivel: 'recuperado',
            iniciativa: 'jogador',
            apoios: [],
            t: T0 + 1000,
            onde: 'conversa:ciaran:mala',
            modo: 'autonoma',
            npc: 'ciaran',
            trecho: ped.entrada,
            conversa: 'conv-1',
            canal: 'escrita',
          },
          {
            item: 'en.gram.can-could',
            nivel: 'recuperado',
            iniciativa: 'jogador',
            apoios: [],
            t: T0 + 1000,
            onde: 'conversa:ciaran:mala',
            modo: 'autonoma',
            npc: 'ciaran',
            trecho: ped.entrada,
            conversa: 'conv-1',
            canal: 'escrita',
          },
        ],
        erros: {
          novos: [{
            id: 'e1-2d',
            chave: 'i found a green bag',
            lang: 'en',
            natural: { orig: 'I found a green bag.', rom: '', pt: 'Encontrei uma mala verde.' },
            disse: ['I find a green bag.'],
            porque: 'Use found no passado simples.',
            tipo: 'gramatica',
            itens: ['en.lex.green-bag', 'en.gram.past-simple'],
            npc: 'ciaran',
            vezes: 1,
            acertos: 0,
            t: T0 + 1000,
            proxima: T0 + 3_600_000,
            intervalo: 0,
          }],
          acertou: [],
        },
      })
      return new Response(JSON.stringify({ ok: true, resultado }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as typeof fetch

    const res = await enviarFala2D(sessao, 'ciaran', 'Can I help with the green bag?', {
      fetch: fetchMock,
      agora: T0 + 1000,
    })

    expect(chamadas.map(c => c.url)).toEqual([ENDPOINT_CONVERSA_2D, ENDPOINT_CONTA_2D, ENDPOINT_CONVERSA_2D])
    const pedEnviado = chamadas[2].body as unknown as PedidoTurno
    expect(pedEnviado.cidade).toBe('dublin')
    expect(pedEnviado.npc).toBe('ciaran')
    expect(pedEnviado.pautaId).toBe(PAUTA_MALA_ID)
    expect(pedEnviado.beatAtual).toBe('ciaran_mala')
    expect(pedEnviado.beatResolvido).toBe(false)
    expect(pedEnviado.enredo).toContain('E. D.')

    expect(res.origem).toBe('api')
    expect(res.usouFallbackLocal).toBe(false)
    expect(res.resultado.resposta.ensino[0].orig).toBe('Could I help you find the owner?')
    expect(res.resultado.resposta.correcao).toHaveLength(1)
    expect(res.cenaAvancada).toMatchObject({ node: 'ciaran_mala', beatAtual: 'ciaran_etiqueta', terminou: false })
    expect(res.estadoMala.aberta).toBe(true)
    expect(res.telemetria.turnosApi).toBe(1)
    expect(res.telemetria.turnosLocal).toBe(0)
    expect(res.telemetria.custoUsdTotal).toBe(0.0014)
    expect(res.telemetria.custoUsdPorCena[PAUTA_MALA_ID]).toBe(0.0014)

    // Também aceita endpoint customizado (ex.: `/jogo/api/conversa`) devolvendo ResultadoTurno direto
    const fetchDireto: typeof fetch = (async (_url, init) => {
      const ped = JSON.parse(String(init?.body ?? '{}')) as PedidoTurno
      return new Response(JSON.stringify(resultadoApiMock(ped, 0.0011)), { status: 200 })
    }) as typeof fetch

    const res2 = await enviarFala2D(sessao, 'ciaran', 'I can find the owner.', {
      fetch: fetchDireto,
      endpoint: '/jogo/api/conversa',
      agora: T0 + 2000,
    })
    expect(res2.origem).toBe('api')
    expect(res2.estadoMala.investigando).toBe(true)
    expect(res2.telemetria.turnosApi).toBe(2)
    expect(res2.telemetria.custoUsdTotal).toBe(0.0025)
    expect(res2.telemetria.custoUsdPorCena[PAUTA_MALA_ID]).toBe(0.0025)

    // Caderno já reflete o erro corrigido e as notas de ensino/reformulação da API
    const cad = montarCaderno2D(sessao)
    expect(cad.errosCorrigidos.some(e => e.natural === 'I found a green bag.')).toBe(true)
    expect(cad.notasGramaticaERegistros.some(n => n.exemplo === 'Could I help you find the owner?')).toBe(true)
  })

  it('cai automaticamente no motor local em erro de rede, HTTP 503 ou timeout sem quebrar a cena', async () => {
    const sessao = criarSessao2D({ storage: criarStorageMemoria(), agora: T0 })

    // 1) Erro de rede na abertura
    const fetchFalhaRede: typeof fetch = (async () => { throw new TypeError('Failed to fetch') }) as typeof fetch
    const abrir = await abrirConversa2D(sessao, 'ciaran', { fetch: fetchFalhaRede, agora: T0 + 1000 })
    expect(abrir.origem).toBe('local')
    expect(abrir.usouFallbackLocal).toBe(true)
    expect(abrir.motivoFallback).toBe('erro-rede')
    expect(abrir.resultado.resposta.fala.length).toBeGreaterThan(0)
    expect(abrir.resultado.resposta.ensino.length).toBeGreaterThan(0)
    expect(abrir.telemetria.turnosLocal).toBe(1)
    expect(abrir.telemetria.custoUsdTotal).toBe(0)

    // 2) HTTP 503 ao oferecer ajuda (ainda avança a cena normalmente no motor local!)
    const fetch503: typeof fetch = (async () => new Response('indisponível', { status: 503 })) as typeof fetch
    const r2 = await enviarFala2D(sessao, 'ciaran', 'Can I help with the green bag?', {
      fetch: fetch503,
      agora: T0 + 2000,
    })
    expect(r2.origem).toBe('local')
    expect(r2.usouFallbackLocal).toBe(true)
    expect(r2.motivoFallback).toBe('erro-http')
    expect(r2.cenaAvancada).toMatchObject({ node: 'ciaran_mala', beatAtual: 'ciaran_etiqueta' })
    expect(r2.estadoMala.aberta).toBe(true)
    expect(r2.resultado.evidencias.some(e => e.item === 'en.lex.green-bag' && e.iniciativa === 'jogador')).toBe(true)

    // 3) Timeout curto
    const fetchLento: typeof fetch = ((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('timeout')))
    })) as typeof fetch
    const r3 = await enviarFala2D(sessao, 'ciaran', 'I can find the owner.', {
      fetch: fetchLento,
      timeoutMs: 25,
      agora: T0 + 3000,
    })
    expect(r3.origem).toBe('local')
    expect(r3.usouFallbackLocal).toBe(true)
    expect(r3.motivoFallback).toBe('timeout')
    expect(r3.estadoMala.investigando).toBe(true)
    expect(r3.telemetria.turnosLocal).toBe(3)
    expect(r3.telemetria.turnosApi).toBe(0)
  })
})

describe('Cliente 2D · resolução completa da mala (Rotas A e B) e continuação pós-mala', () => {
  it('Rota A (investigar com Maeve e devolver ao Eoin) + continuação pós-mala sem resetar flags + Caderno completo', async () => {
    const storage = criarStorageMemoria()
    const sessao = criarSessao2D({ storage, agora: T0 })

    // 1. Inspeciona mala verde na plataforma 2
    inspecionarMalaVerde(sessao, T0 + 1000)

    // Simula turnos online com custo real acumulado para validar soma no fim da cena
    const custos = [0.0012, 0.0015, 0.0011, 0.0014, 0.0009, 0.0008]
    let idx = 0
    const fetchCena: typeof fetch = (async (_url, init) => {
      const ped = JSON.parse(String(init?.body ?? '{}')) as PedidoTurno
      const custo = custos[idx++] ?? 0.0005
      const evs = ped.entrada.toLowerCase().includes('green bag')
        ? [{
            item: 'en.lex.green-bag',
            nivel: 'recuperado' as const,
            iniciativa: 'jogador' as const,
            apoios: [],
            t: T0 + idx * 1000,
            onde: `conversa:${ped.npc}:mala`,
            modo: 'autonoma' as const,
            npc: ped.npc,
            trecho: ped.entrada,
            conversa: 'conv-rota-a',
            canal: 'escrita' as const,
          }]
        : []
      if (ped.entrada.toLowerCase().includes('owner')) {
        evs.push({
          item: 'en.lex.owner',
          nivel: 'recuperado' as const,
          iniciativa: 'jogador' as const,
          apoios: [],
          t: T0 + idx * 1000,
          onde: `conversa:${ped.npc}:mala`,
          modo: 'autonoma' as const,
          npc: ped.npc,
          trecho: ped.entrada,
          conversa: 'conv-rota-a',
          canal: 'escrita' as const,
        })
      }
      return new Response(JSON.stringify({ ok: true, resultado: resultadoApiMock(ped, custo, { evidencias: evs }) }), { status: 200 })
    }) as typeof fetch

    // 2. Ciarán: oferece ajuda -> lê etiqueta -> escolhe procurar o dono
    const t1 = await enviarFala2D(sessao, 'ciaran', 'Can I help with the green bag?', { fetch: fetchCena, agora: T0 + 2000 })
    expect(t1.estadoMala.aberta).toBe(true)
    expect(sessao.game.state.flags).toContain(MALA.aberta)

    const t2 = await enviarFala2D(sessao, 'ciaran', 'I can find the owner.', { fetch: fetchCena, agora: T0 + 3000 })
    expect(t2.estadoMala.investigando).toBe(true)
    expect(t2.estadoMala.decidiu).toBe(true)
    expect(sessao.game.state.hero.items['dublin-luggage-tag']).toBe(1)

    // 3. Maeve: confirma pista do dono (E. D. = Eoin Duffy)
    const t3 = await enviarFala2D(sessao, 'maeve', 'I found a green bag. Do you know E. D.?', { fetch: fetchCena, agora: T0 + 4000 })
    expect(t3.estadoMala.pistaDono).toBe(true)
    expect(sessao.game.state.flags).toContain(MALA.pista)

    // 4. Eoin: descreve a mala verde das 10:15 de Belfast -> devolve em mãos
    const t4 = await enviarFala2D(sessao, 'eoin', 'It’s a green bag, E. D., from the 10:15 train from Belfast.', { fetch: fetchCena, agora: T0 + 5000 })
    expect(t4.estadoMala.devolvida).toBe(true)
    expect(t4.estadoMala.resolvida).toBe(true)
    expect(t4.estadoMala.rota).toBe('devolver-eoin')
    expect(sessao.game.state.flags).toEqual(expect.arrayContaining([MALA.aberta, MALA.investigar, MALA.pista, MALA.devolvida, MALA.resolvida]))
    expect(sessao.game.state.hero.items['dublin-eoin-thanks-note']).toBe(1)
    expect(sessao.game.state.hero.friends.Eoin).toBeGreaterThanOrEqual(1)

    // Memória pública da mala gravada em Ciarán e Eoin
    expect(sessao.partida.relacoes['dublin:ciaran'].lembrancas.some(l => l.texto.includes('mala verde de etiqueta E. D.'))).toBe(true)
    expect(sessao.partida.relacoes['dublin:eoin'].lembrancas.some(l => l.texto.includes('mala verde de etiqueta E. D.'))).toBe(true)

    // 5. Continuação DEPOIS da mala resolvida com Ciarán (Howth / DART) e depois com Eoin
    const t5 = await enviarFala2D(sessao, 'ciaran', 'Thanks, Ciarán! Which platform goes to Howth?', { fetch: fetchCena, agora: T0 + 6000 })
    expect(t5.posMalaAtivo).toBe(true)
    expect(t5.estadoMala.posMalaRealizada).toBe(true)
    expect(t5.estadoMala.etapa).toBe('pos-mala')
    expect(t5.resultado.resposta.acao).toBe('nenhuma')
    // Flags da mala preservadas sem reset
    expect(sessao.game.state.flags).toEqual(expect.arrayContaining([MALA.aberta, MALA.pista, MALA.devolvida, MALA.resolvida]))

    const t6 = await enviarFala2D(sessao, 'eoin', 'Are you going to Howth on the DART too?', { fetch: fetchCena, agora: T0 + 7000 })
    expect(t6.posMalaAtivo).toBe(true)
    expect(sessao.conversaPosMala.npcs).toEqual(['ciaran', 'eoin'])
    expect(sessao.conversaPosMala.turnos).toBe(2)

    // 6. Caderno final preenchido e custoUsd somado com precisão
    const cadernoFinal = montarCaderno2D(sessao)
    expect(cadernoFinal.progressoCena.malaInspecionada).toBe(true)
    expect(cadernoFinal.progressoCena.malaConcluida).toBe(true)
    expect(cadernoFinal.progressoCena.rotaMala).toBe('devolver-eoin')
    expect(cadernoFinal.progressoCena.conversaPosMalaRealizada).toBe(true)
    expect(cadernoFinal.progressoCena.cenaCompleta).toBe(true)

    // Todos os 5 itens-chave de PAUTA_MALA.itensCaderno presentes no Caderno
    expect(cadernoFinal.itensEssenciaisMala).toHaveLength(5)
    expect(cadernoFinal.itensEssenciaisMala.every(i => i.aprendido)).toBe(true)
    expect(cadernoFinal.palavras.some(p => p.itemId === 'en.lex.green-bag' && p.nivel === 'recuperado' && p.pt.length > 0)).toBe(true)
    expect(cadernoFinal.palavras.some(p => p.itemId === 'en.lex.owner')).toBe(true)
    expect(cadernoFinal.notasGramaticaERegistros.some(n => n.id === 'en.gram.can-could' && n.vistoNaAula)).toBe(true)
    expect(cadernoFinal.notasGramaticaERegistros.some(n => n.id === 'en.gram.past-simple' && n.vistoNaAula)).toBe(true)
    expect(cadernoFinal.notasGramaticaERegistros.filter(n => n.categoria === 'registro')).toHaveLength(3)

    // Soma exata: 0.0012 + 0.0015 + 0.0011 + 0.0014 + 0.0009 + 0.0008 = 0.0069
    expect(cadernoFinal.telemetria.turnosTotais).toBe(6)
    expect(cadernoFinal.telemetria.turnosApi).toBe(6)
    expect(cadernoFinal.telemetria.custoUsdTotal).toBe(0.0069)
    expect(cadernoFinal.telemetria.custoUsdCenaMala).toBe(0.0052)
    expect(cadernoFinal.telemetria.custoUsdPorCena['pos-mala']).toBe(0.0017)

    // Persistência completa após recarregar a sessão do storage isolado
    const recarregada = criarSessao2D({ storage, agora: T0 + 8000 })
    const cadernoRecarregado = montarCaderno2D(recarregada)
    expect(cadernoRecarregado.progressoCena.cenaCompleta).toBe(true)
    expect(cadernoRecarregado.telemetria.custoUsdTotal).toBe(0.0069)
    expect(cadernoRecarregado.itensEssenciaisMala.every(i => i.aprendido)).toBe(true)
    expect(estadoCenaMala(recarregada).etapa).toBe('pos-mala')
  })

  it('Rota B (registrar nos Achados e Perdidos com Ciarán) no modo local + continuação pós-mala com Eoin e Ciarán', async () => {
    const sessao = criarSessao2D({ storage: criarStorageMemoria(), agora: T0 })

    await enviarFala2D(sessao, 'ciaran', 'Could I help you find the owner?', { offline: true, agora: T0 + 1000 })
    expect(estadoCenaMala(sessao).aberta).toBe(true)

    const rEtiqueta = await enviarFala2D(sessao, 'ciaran', 'Lost and Found, please.', { offline: true, agora: T0 + 2000 })
    expect(rEtiqueta.cenaAvancada).toMatchObject({ node: 'ciaran_etiqueta', beatAtual: 'ciaran_achados', terminou: false })

    const rRegistro = await enviarFala2D(sessao, 'ciaran', 'My name is Caio. Thank you!', { offline: true, agora: T0 + 3000 })
    expect(rRegistro.estadoMala.achados).toBe(true)
    expect(rRegistro.estadoMala.resolvida).toBe(true)
    expect(rRegistro.estadoMala.rota).toBe('achados-perdidos')
    expect(sessao.game.state.flags).toEqual(expect.arrayContaining([MALA.aberta, MALA.achados, MALA.decidiu, MALA.resolvida]))
    expect(sessao.game.state.hero.items['dublin-lost-found-receipt']).toBe(1)
    expect(sessao.game.state.hero.friends['Ciarán']).toBeGreaterThanOrEqual(1)
    expect(rRegistro.resultado.resposta.acao).toBe('nenhuma')

    // Continuação pós-mala com Eoin e Ciarán no modo local
    const posEoin = await enviarFala2D(sessao, 'eoin', 'You’re welcome! Was everything in the bag?', { offline: true, agora: T0 + 4000 })
    expect(posEoin.posMalaAtivo).toBe(true)
    expect(posEoin.estadoMala.achados).toBe(true)
    expect(posEoin.estadoMala.resolvida).toBe(true)
    expect(posEoin.estadoMala.posMalaRealizada).toBe(true)

    const posCiaran = await enviarFala2D(sessao, 'ciaran', 'Which platform goes to Howth?', { offline: true, agora: T0 + 5000 })
    expect(posCiaran.posMalaAtivo).toBe(true)
    expect(posCiaran.resultado.resposta.acao).toBe('nenhuma')
    expect(posCiaran.resultado.resposta.fala[0].orig).toMatch(/Howth|platform|train/i)

    const cad = montarCaderno2D(sessao)
    expect(cad.progressoCena.rotaMala).toBe('achados-perdidos')
    expect(cad.progressoCena.cenaCompleta).toBe(true)
    expect(cad.itensEssenciaisMala.every(i => i.aprendido)).toBe(true)
    expect(cad.telemetria.turnosLocal).toBe(5)
    expect(cad.telemetria.custoUsdTotal).toBe(0)
  })

  it('anti-travamento: permite trocar Rota A para Achados e Perdidos com Ciarán ou devolver direto ao Eoin', async () => {
    // Caso 1: começa Rota A, desiste da busca e volta ao Ciarán para registrar nos Achados e Perdidos
    const s1 = criarSessao2D({ storage: criarStorageMemoria(), agora: T0 })
    await enviarFala2D(s1, 'ciaran', 'Can I help?', { offline: true, agora: T0 + 1000 })
    await enviarFala2D(s1, 'ciaran', 'I can find the owner.', { offline: true, agora: T0 + 2000 })
    expect(estadoCenaMala(s1).investigando).toBe(true)

    await enviarFala2D(s1, 'ciaran', 'Let us register at Lost and Found', { offline: true, agora: T0 + 3000 })
    const fimB = await enviarFala2D(s1, 'ciaran', 'My name is Ana. Thank you!', { offline: true, agora: T0 + 4000 })
    expect(fimB.estadoMala.achados).toBe(true)
    expect(fimB.estadoMala.resolvida).toBe(true)

    // Caso 2: vai direto ao Eoin com a etiqueta após escolher procurar o dono (sem passar por Maeve/Aoife)
    const s2 = criarSessao2D({ storage: criarStorageMemoria(), agora: T0 })
    await enviarFala2D(s2, 'ciaran', 'Can I help?', { offline: true, agora: T0 + 1000 })
    await enviarFala2D(s2, 'ciaran', 'I can find the owner.', { offline: true, agora: T0 + 2000 })
    const fimA = await enviarFala2D(s2, 'eoin', 'I found your green bag from Belfast at 10:15!', { offline: true, agora: T0 + 3000 })
    expect(fimA.estadoMala.pistaDono).toBe(true)
    expect(fimA.estadoMala.devolvida).toBe(true)
    expect(fimA.estadoMala.resolvida).toBe(true)
  })

  it('idempotência de turno e integração com demais moradores (Aoife vende chá e libera conversa livre)', async () => {
    const sessao = criarSessao2D({ storage: criarStorageMemoria(), agora: T0 })
    const r1 = await enviarFala2D(sessao, 'ciaran', 'Can I help?', {
      offline: true,
      turnoId: 't2d-idemp-0001',
      agora: T0 + 1000,
    })
    expect(r1.resultado.repetido).toBe(false)
    expect(r1.telemetria.turnosTotais).toBe(1)

    // Reenvio do mesmo turnoId devolve repetido sem duplicar telemetria
    const r1Dup = await enviarFala2D(sessao, 'ciaran', 'Can I help?', {
      offline: true,
      turnoId: 't2d-idemp-0001',
      agora: T0 + 1500,
    })
    expect(r1Dup.resultado.repetido).toBe(true)
    expect(r1Dup.telemetria.turnosTotais).toBe(1)

    // Outro morador de Dublin (Aoife) funciona no mesmo motor, inclusive validando venda de chá
    const saldoAntes = sessao.game.state.hero.money
    const rAoife = await enviarFala2D(sessao, 'aoife', 'A cup of tea, please!', {
      offline: true,
      agora: T0 + 2000,
    })
    expect(rAoife.resultado.venda).toMatchObject({ item: 'dublin-tea', preco: 250 })
    expect(sessao.game.state.hero.items['dublin-tea']).toBe(1)
    expect(sessao.game.state.hero.money).toBe(saldoAntes - 250)
    expect(sugestoesIniciais2D(sessao, 'aoife').length).toBeGreaterThanOrEqual(2)
  })
})

describe('Cliente 2D · guardrails de isolamento e pureza', () => {
  it('zero import de three ou src/render/ e zero referência a APIs pagas em sessao/conversa/caderno', () => {
    for (const arq of ['sessao.ts', 'conversa.ts', 'caderno.ts']) {
      const caminho = fileURLToPath(new URL(`./${arq}`, import.meta.url))
      const codigo = readFileSync(caminho, 'utf8')
      expect(codigo, `${arq} não pode importar three`).not.toMatch(/from\s+['"]three(?:\/|['"])|import\s+['"]three['"]/)
      expect(codigo, `${arq} não pode importar src/render/`).not.toMatch(/from\s+['"][^'"]*render\/|import\s+['"][^'"]*render\//)
      expect(findPaidApiReferences(codigo), `${arq} sem API paga`).toEqual([])
    }
  })
})
