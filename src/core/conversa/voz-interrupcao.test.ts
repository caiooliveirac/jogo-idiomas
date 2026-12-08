// Conversa por voz, interrupção pela fala e escuta honesta (#675).
import { describe, expect, it } from 'vitest'
import { FICHAS_FREIBURG, PERCURSO_DE } from '../../content/conversa/freiburg.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { registrarNoLivro, livroVazio } from './livro.ts'
import { acharItens } from './motor.ts'
import { contextoCurto, sistemaEstavel } from './prompt.ts'
import { PRECO_HAIKU_55, PRECO_OPUS_55, custo, precosDoModelo } from './resposta.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, registrarEscutaTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('de')!.itens
const F = FICHAS_FREIBURG
const T0 = 1_800_000_000_000

const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({
  fala: [{ orig: 'Hallo!', rom: '', pt: 'Oi!' }],
  sentido: '',
  entendeu: true,
  reformulacao: [],
  correcao: [],
  ensino: [],
  sugestoes: [],
  lembrar: [],
  mencionadas: [],
  cumpridas: [],
  apelido: '',
  improvisos: [],
  assunto: 'barquinho',
  acao: 'nenhuma',
  item: '',
  ...over,
})

const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({
  turno,
  cidade: 'freiburg',
  npc: 'lena',
  entrada,
  nivel: 'A1',
  hora: 10,
  tJogo: Date.UTC(2026, 11, 7, 10),
  dinheiro: 1000,
  missao: '',
  revisar: [],
  camadas: { rom: false, pt: true },
  sugestoesMostradas: [],
  ...over,
})

const modeloFixo = (r: RespostaNpc): Modelo => async () => ({
  r: structuredClone(r),
  m: { modelo: 'claude-opus-5-5', latenciaMs: 120, entrada: 100, saida: 40, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.0015, origem: 'api' },
})

const deps = (modelo: Modelo, agora = T0) => ({ fichas: F, percurso: PERCURSO_DE, itens: ITENS, agora, modelo })

describe('modo voz: sem exposição prematura e prompt limpo para TTS', () => {
  it('(a) modoVoz: true não registra falasNovas antes da escuta real; sem modoVoz mantém leitura idêntica', async () => {
    const falaRica = [
      { orig: 'Hallo! Schau mal, mein rotes Boot!', rom: '', pt: 'Oi! Olha só, meu barquinho vermelho!' },
      { orig: 'Eine Brezel von Oma ist super!', rom: '', pt: 'Um pretzel da vovó é demais!' },
    ]
    // Sem modoVoz: comportamento original 100% preservado (canal: leitura)
    const pTexto = partidaVazia()
    const rTexto = await processarTurno(pTexto, ped('t-voz-txt01', ''), deps(modeloFixo(resp({ fala: falaRica }))))
    expect(rTexto.evidencias.some(e => e.item === 'de.lex.Boot' && e.canal === 'leitura' && e.nivel === 'visto')).toBe(true)
    expect(rTexto.evidencias.some(e => e.item === 'de.lex.Brezel' && e.canal === 'leitura')).toBe(true)
    expect(relacao(pTexto, 'freiburg', 'lena').ultimasFalas.length).toBe(2)

    // Com modoVoz: true: nenhuma exposição de r.fala na geração, nem no índice, nem em ultimasFalas
    const pVoz = partidaVazia()
    const rVoz = await processarTurno(pVoz, ped('t-voz-0001', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: falaRica }))))
    expect(rVoz.evidencias).toEqual([])
    expect(pVoz.registro.evidencias).toEqual([])
    expect(pVoz.registro.indice?.de ?? {}).toEqual({})
    expect(relacao(pVoz, 'freiburg', 'lena').ultimasFalas).toEqual([])
    expect(pVoz.turnos['t-voz-0001'].modoVoz).toBe(true)
    expect(pVoz.turnos['t-voz-0001'].resultado.resposta.fala).toEqual(falaRica)
  })

  it('contextoCurto instrui fala[].orig sem asteriscos/parênteses em modoVoz e mantém sistemaEstavel intacto', () => {
    const p = partidaVazia()
    const sAntes = sistemaEstavel(F.lena)
    const ctxSemVoz = montarContexto(p, F.lena, ped('t-ctx-01', 'Hallo'), deps(modeloFixo(resp())))
    const ctxComVoz = montarContexto(p, F.lena, ped('t-ctx-02', 'Hallo', { modoVoz: true }), deps(modeloFixo(resp())))
    expect(ctxSemVoz.modoVoz).toBeUndefined()
    expect(ctxComVoz.modoVoz).toBe(true)
    expect(contextoCurto(ctxSemVoz)).not.toMatch(/Modo voz:/)
    expect(contextoCurto(ctxComVoz)).toMatch(/Modo voz:.*fala\[\]\.orig.*asteriscos ou parênteses/)
    expect(sistemaEstavel(F.lena)).toBe(sAntes)
  })
})

describe('escuta honesta e interrupção real pela fala', () => {
  const tresBaloes = [
    { orig: 'Hallo! Mein rotes Boot ist sehr schnell!', rom: '', pt: 'Oi! Meu barquinho vermelho é muito rápido!' },
    { orig: 'Eine Brezel von Oma ist lecker!', rom: '', pt: 'Um pretzel da vovó é gostoso!' },
    { orig: 'Der Kaffee von Nico riecht gut!', rom: '', pt: 'O café do Nico cheira bem!' },
  ]

  it('(b) registrarEscutaTurno registra canal: escuta apenas para balões efetivamente ouvidos', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-esc-0001', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))
    const r = registrarEscutaTurno(p, { turno: 't-esc-0001', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0, 1] }, { fichas: F, itens: ITENS, agora: T0 + 1500 })

    expect(r.repetido).toBe(false)
    expect(r.evidencias.length).toBeGreaterThan(0)
    expect(r.evidencias.every(e => e.modo === 'exposicao' && e.nivel === 'visto' && e.iniciativa === 'npc' && e.canal === 'escuta' && e.acao === 'ouviu' && e.origem === 'conversa')).toBe(true)
    expect(r.evidencias.some(e => e.item === 'de.lex.Boot' && e.tentativa === 't-esc-0001:escuta:0')).toBe(true)
    expect(r.evidencias.some(e => e.item === 'de.lex.Brezel' && e.tentativa === 't-esc-0001:escuta:1')).toBe(true)
    // Balão 2 (Kaffee) NÃO foi ouvido
    expect(r.evidencias.some(e => e.item === 'de.lex.Kaffee')).toBe(false)
    expect(p.registro.indice?.de?.['de.lex.Boot']).toBeDefined()
    expect(p.registro.indice?.de?.['de.lex.Brezel']).toBeDefined()
    expect(p.registro.indice?.de?.['de.lex.Kaffee']).toBeUndefined()
    expect(relacao(p, 'freiburg', 'lena').ultimasFalas.map(f => f.orig)).toEqual([tresBaloes[0].orig, tresBaloes[1].orig])
  })

  it('(c) ao cortar no meio do balão 0 com balões 1 e 2 na fila, NENHUM item da parte cortada ou dos balões 1–2 entra em evidencias, indice ou ultimasFalas', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-corte-01', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))

    // Jogador cortou no meio do balão 0 após ouvir apenas "Hallo!" (antes de "Boot", "Brezel" e "Kaffee")
    const r = registrarEscutaTurno(
      p,
      { turno: 't-corte-01', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [], cortada: true, trechoOuvido: 'Hallo!' },
      { fichas: F, itens: ITENS, agora: T0 + 400 },
    )
    expect(r.evidencias).toEqual([])
    expect(r.repetido).toBe(false)
    expect(p.registro.evidencias).toEqual([])
    expect(p.registro.indice?.de ?? {}).toEqual({})

    const m = relacao(p, 'freiburg', 'lena')
    const textoUltimas = m.ultimasFalas.map(f => f.orig).join(' ')
    expect(acharItens('de', ITENS, textoUltimas)).not.toContain('de.lex.Boot')
    expect(acharItens('de', ITENS, textoUltimas)).not.toContain('de.lex.Brezel')
    expect(acharItens('de', ITENS, textoUltimas)).not.toContain('de.lex.Kaffee')
    expect(m.ultimasFalas).toEqual([])
    expect(m.recentes.at(-1)).toEqual({ quem: 'npc', texto: 'Hallo!' })

    // Tentativa tardia de registrar balões seguintes da fila (1 e 2) após o corte é bloqueada
    const tardio = registrarEscutaTurno(
      p,
      { turno: 't-corte-01', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0, 1, 2] },
      { fichas: F, itens: ITENS, agora: T0 + 900 },
    )
    expect(tardio.evidencias).toEqual([])
    expect(p.registro.evidencias).toEqual([])
    expect(p.registro.indice?.de ?? {}).toEqual({})
  })

  it('(c2) cortar no meio do balão 0 sem trechoOuvido deixa ultimasFalas vazia e remove fala não ouvida de recentes', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-corte-02', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))
    registrarEscutaTurno(
      p,
      { turno: 't-corte-02', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [], cortada: true },
      { fichas: F, itens: ITENS, agora: T0 + 200 },
    )
    const m = relacao(p, 'freiburg', 'lena')
    expect(m.ultimasFalas).toEqual([])
    expect(m.recentes.filter(x => x.quem === 'npc')).toEqual([])
    expect(p.registro.evidencias).toEqual([])
  })

  it('(c3) cortar no meio do balão 1 registra só balão 0 e nunca registra balão 1 cortado nem balão 2', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-corte-03', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))
    const r = registrarEscutaTurno(
      p,
      { turno: 't-corte-03', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0], cortada: true, trechoOuvido: 'Eine' },
      { fichas: F, itens: ITENS, agora: T0 + 1200 },
    )
    expect(r.evidencias.some(e => e.item === 'de.lex.Boot')).toBe(true)
    expect(r.evidencias.some(e => e.item === 'de.lex.Brezel')).toBe(false)
    expect(r.evidencias.some(e => e.item === 'de.lex.Kaffee')).toBe(false)
    expect(p.registro.indice?.de?.['de.lex.Boot']).toBeDefined()
    expect(p.registro.indice?.de?.['de.lex.Brezel']).toBeUndefined()
    expect(p.registro.indice?.de?.['de.lex.Kaffee']).toBeUndefined()
    // Mesmo que o chamador tente incluir o último balão com cortada: true, o último balão nunca concluiu sem corte
    const p1 = partidaVazia()
    await processarTurno(p1, ped('t-corte-um', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: [tresBaloes[0]] })), T0))
    const r1 = registrarEscutaTurno(p1, { turno: 't-corte-um', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0], cortada: true }, { fichas: F, itens: ITENS, agora: T0 + 300 })
    expect(r1.evidencias).toEqual([])
  })

  it('(d) turno seguinte ("Langsamer, bitte") com interrompeu informa o contexto e não credita compreensão ou eco sobre trecho cortado', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-lena-001', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))

    let contextoVisto = ''
    let historicoVisto: { quem: 'jogador' | 'npc'; texto: string }[] = []
    const modeloEspiao: Modelo = async (c) => {
      contextoVisto = contextoCurto(c.contexto)
      historicoVisto = structuredClone(c.historico)
      return {
        r: resp({ fala: [{ orig: 'Oh, sorry! Langsam: mein Boot ist rot.', rom: '', pt: 'Ah, desculpa! Devagar: meu barco é vermelho.' }] }),
        m: { modelo: 'claude-opus-5-5', latenciaMs: 100, entrada: 80, saida: 30, cacheLeitura: 50, cacheEscrita: 0, custoUsd: 0.001, origem: 'api' },
      }
    }

    const r2 = await processarTurno(
      p,
      ped('t-lena-002', 'Langsamer, bitte', {
        modoVoz: true,
        canal: 'fala',
        interrompeu: { turno: 't-lena-001', falasOuvidas: 0, trechoOuvido: 'Hallo!' },
      }),
      deps(modeloEspiao, T0 + 3000),
    )

    // O contexto informa objetivamente a interrupção e o modo voz
    expect(contextoVisto).toMatch(/Modo voz:/)
    expect(contextoVisto).toMatch(/Interrupção anterior:.*Hallo!/)
    // O histórico enviado ao modelo só contém o trecho ouvido, nunca o trecho cortado nem os balões 1–2
    expect(historicoVisto).toEqual([{ quem: 'npc', texto: 'Hallo!' }])
    // Nenhuma compreensão ("entendido") sobre Boot, Brezel ou Kaffee que foram cortados
    expect(r2.evidencias.some(e => e.item === 'de.lex.Boot')).toBe(false)
    expect(r2.evidencias.some(e => e.item === 'de.lex.Brezel')).toBe(false)
    expect(r2.evidencias.some(e => e.item === 'de.lex.Kaffee')).toBe(false)
    expect(p.registro.indice?.de?.['de.lex.Boot']).toBeUndefined()
    expect(p.registro.indice?.de?.['de.lex.Brezel']).toBeUndefined()
    expect(p.registro.indice?.de?.['de.lex.Kaffee']).toBeUndefined()

    // Além disso, se o jogador produzir sozinho uma palavra que estava na parte cortada (ex.: "Kaffee"), não vira eco!
    const pEco = partidaVazia()
    await processarTurno(pEco, ped('t-eco-001', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))
    const rEco = await processarTurno(
      pEco,
      ped('t-eco-002', 'Einen Kaffee, bitte', {
        modoVoz: true,
        canal: 'fala',
        interrompeu: { turno: 't-eco-001', falasOuvidas: 0, trechoOuvido: 'Hallo!' },
      }),
      deps(modeloFixo(resp()), T0 + 3000),
    )
    const evKaffee = rEco.evidencias.find(e => e.item === 'de.lex.Kaffee' && e.iniciativa === 'jogador')
    expect(evKaffee).toMatchObject({ modo: 'autonoma', nivel: 'recuperado', canal: 'fala', acao: 'falou' })
    expect(evKaffee?.apoios).not.toContain('eco')
  })

  it('(e) chamadas repetidas de registrarEscutaTurno são idempotentes (no motor e no livro) e ignoram turno inválido', async () => {
    const p = partidaVazia()
    const livro = livroVazio('de')
    await processarTurno(p, ped('t-idem-001', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: tresBaloes })), T0))

    const a = registrarEscutaTurno(p, { turno: 't-idem-001', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 + 1000 })
    const aceitasLivro1 = registrarNoLivro(livro, a.evidencias)
    const totalEvs = p.registro.evidencias.length
    const contBoot = p.registro.indice!.de['de.lex.Boot'].n[0]

    // Reenvio exato do mesmo balão 0
    const b = registrarEscutaTurno(p, { turno: 't-idem-001', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 + 1200 })
    expect(b.repetido).toBe(true)
    expect(b.evidencias).toEqual([])
    expect(p.registro.evidencias.length).toBe(totalEvs)
    expect(p.registro.indice!.de['de.lex.Boot'].n[0]).toBe(contBoot)
    // Mesmo que alguém reenvie as evidências de `a` para o livro, a tentativa determinística impede duplicação
    expect(aceitasLivro1.length).toBe(a.evidencias.length)
    expect(registrarNoLivro(livro, a.evidencias)).toEqual([])

    // Chamada incremental para balão 1 gera apenas balão 1 (não repete 0)
    const c = registrarEscutaTurno(p, { turno: 't-idem-001', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0, 1] }, { fichas: F, itens: ITENS, agora: T0 + 2000 })
    expect(c.repetido).toBe(false)
    expect(c.evidencias.every(e => e.tentativa === 't-idem-001:escuta:1')).toBe(true)
    expect(p.registro.indice!.de['de.lex.Boot'].n[0]).toBe(contBoot)
    expect(p.registro.indice!.de['de.lex.Brezel'].n[0]).toBe(1)

    // Turno inexistente ou de outro NPC/cidade não altera nada
    expect(registrarEscutaTurno(p, { turno: 't-inexistente', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 })).toEqual({ turno: 't-inexistente', evidencias: [], repetido: false })
    expect(registrarEscutaTurno(p, { turno: 't-idem-001', cidade: 'freiburg', npc: 'hug', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 })).toEqual({ turno: 't-idem-001', evidencias: [], repetido: false })
    expect(registrarEscutaTurno(p, { turno: 't-idem-001', cidade: 'kyoto', npc: 'lena', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 })).toEqual({ turno: 't-idem-001', evidencias: [], repetido: false })

    // Turno sem modoVoz (texto comum) não gera evidência duplicada de escuta
    const pTxt = partidaVazia()
    await processarTurno(pTxt, ped('t-sem-voz1', ''), deps(modeloFixo(resp({ fala: tresBaloes })), T0))
    const nTxt = pTxt.registro.evidencias.length
    expect(registrarEscutaTurno(pTxt, { turno: 't-sem-voz1', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 + 500 })).toEqual({ turno: 't-sem-voz1', evidencias: [], repetido: false })
    expect(pTxt.registro.evidencias.length).toBe(nTxt)
  })

  it('interrompeu de outro NPC ou de turno antigo é ignorado sem corromper histórico nem contexto', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-guard-1', '', { modoVoz: true }), deps(modeloFixo(resp({ fala: [tresBaloes[0]] })), T0))
    await processarTurno(p, ped('t-guard-2', 'Hallo!', { modoVoz: true }), deps(modeloFixo(resp({ fala: [tresBaloes[1]] })), T0 + 1000))
    registrarEscutaTurno(p, { turno: 't-guard-2', cidade: 'freiburg', npc: 'lena', indicesOuvidos: [0] }, { fichas: F, itens: ITENS, agora: T0 + 1500 })

    // Referência a turno antigo (t-guard-1) ou a outro NPC (hug) não altera contexto nem ultimasFalas de t-guard-2
    const ctxAntigo = montarContexto(p, F.lena, ped('t-guard-3', 'Super!', { modoVoz: true, interrompeu: { turno: 't-guard-1', falasOuvidas: 0 } }), deps(modeloFixo(resp()), T0 + 2000))
    expect(ctxAntigo.interrupcaoAnterior).toBeUndefined()
    const ctxOutro = montarContexto(p, F.hug, ped('t-guard-4', 'Hallo', { npc: 'hug', modoVoz: true, interrompeu: { turno: 't-guard-2', falasOuvidas: 0 } }), deps(modeloFixo(resp()), T0 + 2000))
    expect(ctxOutro.interrupcaoAnterior).toBeUndefined()
    expect(relacao(p, 'freiburg', 'lena').ultimasFalas.map(f => f.orig)).toEqual([tresBaloes[1].orig])
  })
})

describe('preços do Opus 5.5', () => {
  it('(f) precosDoModelo seleciona PRECO_OPUS_55 para claude-opus* e PRECO_HAIKU_55 como padrão', () => {
    expect(PRECO_OPUS_55).toEqual({ entrada: 5, saida: 25, cacheEscrita: 6.25, cacheLeitura: 0.5 })
    expect(precosDoModelo('claude-opus-5-5')).toEqual(PRECO_OPUS_55)
    expect(precosDoModelo('claude-opus-5-5-20261201')).toEqual(PRECO_OPUS_55)
    expect(precosDoModelo('CLAUDE-OPUS-5-5')).toEqual(PRECO_OPUS_55)
    expect(precosDoModelo('claude-haiku-5-5')).toEqual(PRECO_HAIKU_55)
    expect(precosDoModelo('')).toEqual(PRECO_HAIKU_55)

    const uso = { entrada: 1000, saida: 200, cacheEscrita: 400, cacheLeitura: 2000 }
    // (1000*5 + 200*25 + 400*6.25 + 2000*0.5) / 1e6 = (5000 + 5000 + 2500 + 1000) / 1e6 = 0.0135
    expect(custo(uso, precosDoModelo('claude-opus-5-5'))).toBe(0.0135)
    expect(custo(uso, precosDoModelo('claude-haiku-5-5'))).toBe(0.00027)
  })
})
