// Painel "Ajudas na conversa", revisão de ocorrências e prática sob demanda no Caderno (sem navegador).
// Cobre: dois níveis de mandarim (zh A1 e A2) + outros idiomas (de, ja, arz), múltiplas ajudas no mesmo turno,
// separação pedagógica (aberturas, falhas, abandono/descarte, intenção vs forma vs produção assistida vs
// recuperação independente posterior), persistência após recarregar conta + progresso e prática honesta.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS, curriculoDe } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import type { ResultadoPratica, Situacao } from '../core/conversa/fontes.ts'
import {
  estatisticasAjudas,
  gerarPraticaDeOcorrencia,
  memoriaAjudasVazia,
  normalizarMemoriaAjudas,
  registrarEventosAjuda,
  registrarTurnosElegiveis,
  type EventoAjuda,
  type FiltroAjudas,
  type MemoriaAjudas,
  type TurnoElegivel,
} from '../core/conversa/memoria-ajudas.ts'
import type { Evidencia } from '../core/conversa/tipos.ts'
import { criarConta, type Conta } from './conta.ts'
import { langDisplayName } from './direcao-texto.ts'
import { criarProgresso } from './progresso.ts'
import {
  buscarOcorrenciaAjuda,
  estatisticasPorSubacao,
  NOTA_HONESTIDADE_AJUDAS,
  renderDetalheOcorrenciaAjuda,
  renderPainelAjudas,
  resumoChamadaAjudas,
  type ContaComAjudas,
} from './progresso-ajudas.ts'

const T0 = Date.UTC(2026, 11, 8, 12, 0)
const CHAVE_AJUDAS_TESTE = 'jogo-idiomas:ajudas'

const ITEM_ZH_A1 = CURRICULOS.zh.itens.find(i => i.tipo === 'lex' && i.formas?.length)!
const ITEM_ZH_A1_B = CURRICULOS.zh.itens.find(i => i.tipo === 'lex' && i.formas?.length && i.id !== ITEM_ZH_A1.id)!
const ITEM_ZH_A2 = CURRICULOS.zh.itens.find(i => i.nivel === 'A2' && i.formas?.length) ?? ITEM_ZH_A1_B
const ITEM_DE_A1 = 'de.gram.preposicao-ohne-acusativo'
const ITEM_JA_A1 = CURRICULOS.ja.itens.find(i => i.tipo === 'lex' && i.formas?.length)!

/**
 * Conta real (`criarConta`) sobre um armazenamento persistente, com a fachada de `MemoriaAjudas`
 * (compatível com o contrato de t3) para validar recarregamento real de conta + progresso.
 */
function criarContaPersistente(
  storage: Map<string, string>,
  opts: { agora?: () => number; aoCarregarAjudas?: () => void } = {},
) {
  const contaBase = criarConta({
    vocabLocal: () => ({ v: 1, entries: {} }),
    aoVocabDaConta: () => undefined,
    agora: opts.agora ?? (() => T0),
    armazenamento: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, v) => { storage.set(k, v) },
    },
    fetch: (async () => { throw new Error('sem rede') }) as typeof fetch,
  })

  const lerMem = (): MemoriaAjudas => {
    const raw = storage.get(CHAVE_AJUDAS_TESTE)
    if (!raw) return memoriaAjudasVazia()
    try { return normalizarMemoriaAjudas(JSON.parse(raw)) } catch { return memoriaAjudasVazia() }
  }
  const salvarMem = (m: MemoriaAjudas) => { storage.set(CHAVE_AJUDAS_TESTE, JSON.stringify(m)) }

  const conta: Conta & Required<ContaComAjudas> & {
    gravarAjudas(evs: readonly EventoAjuda[], turnos?: readonly TurnoElegivel[]): void
  } = Object.assign(contaBase, {
    memoriaAjudas: () => lerMem(),
    estatisticasAjudas: (filtro: FiltroAjudas = {}) => estatisticasAjudas(lerMem(), filtro, contaBase.partida().registro),
    carregarAjudas: async () => {
      opts.aoCarregarAjudas?.()
      return false
    },
    gravarAjudas(evs: readonly EventoAjuda[], turnos: readonly TurnoElegivel[] = []) {
      const m = lerMem()
      if (turnos.length) registrarTurnosElegiveis(m, turnos)
      if (evs.length) registrarEventosAjuda(m, evs)
      salvarMem(m)
    },
  })

  return conta
}

/** Mini-DOM determinístico em Node puro para exercitar cliques, navegação e submits de `criarProgresso`. */
function criarRaizDom() {
  const listeners = new Map<string, ((ev: unknown) => void)[]>()
  const makeSlot = () => ({
    innerHTML: '',
    textContent: '',
    hidden: false,
    scrollTop: 0,
    readOnly: false,
    value: '',
    dataset: {} as Record<string, string>,
    style: { setProperty: () => undefined },
    focus: () => undefined,
    setAttribute: () => undefined,
    querySelectorAll: () => [],
  })
  const slots = {
    pg: makeSlot(),
    titulo: makeSlot(),
    voltar: makeSlot(),
    areas: makeSlot(),
    sinc: makeSlot(),
    corpo: makeSlot(),
    retorno: makeSlot(),
    resposta: makeSlot(),
    continuar: makeSlot(),
    ligarMsg: makeSlot(),
  }

  const raiz = {
    hidden: true,
    _innerHTML: '',
    get innerHTML() { return this._innerHTML },
    set innerHTML(v: string) {
      this._innerHTML = v
      if (!v) {
        slots.areas.innerHTML = ''
        slots.corpo.innerHTML = ''
        slots.retorno.innerHTML = ''
      }
    },
    style: { setProperty: () => undefined },
    addEventListener(type: string, fn: (ev: unknown) => void) {
      const list = listeners.get(type) ?? []
      list.push(fn)
      listeners.set(type, list)
    },
    querySelector(sel: string) {
      if (sel === '.pg') return slots.pg
      if (sel === '.pg-titulo') return slots.titulo
      if (sel === '.pg-voltar') return slots.voltar
      if (sel === '.pg-areas') return slots.areas
      if (sel === '.pg-sinc') return slots.sinc
      if (sel === '.pg-corpo') return slots.corpo
      if (sel === '.pg-retorno') return slots.retorno
      if (sel === '[data-k="resposta"]') return slots.resposta
      if (sel === '[data-k="continuar"]') return slots.continuar
      if (sel === '[data-ligar-msg]') return slots.ligarMsg
      return null
    },
    querySelectorAll: () => [],
  }

  const htmlVisivel = () => `${slots.areas.innerHTML}\n${slots.corpo.innerHTML}\n${slots.retorno.innerHTML}`

  function clicar(dataset: Record<string, string>) {
    const alvo = {
      dataset,
      disabled: false,
      textContent: '',
      closest: () => alvo,
    }
    for (const fn of listeners.get('click') ?? []) fn({ target: alvo })
  }

  function enviarPratica(texto: string) {
    slots.resposta.value = texto
    const form = {
      dataset: { form: 'pratica' },
      elements: { namedItem: (name: string) => (name === 'r' ? { value: texto } : null) },
    }
    for (const fn of listeners.get('submit') ?? []) fn({ preventDefault: () => undefined, target: form })
  }

  return { raiz: raiz as unknown as HTMLElement, slots, htmlVisivel, clicar, enviarPratica }
}

/** Massa realista de testes cobrindo zh (A1 e A2), de (A1), ja (A1), múltiplas ajudas no mesmo turno, painel, falha e descarte. */
function massaMultiIdioma() {
  const turnos: TurnoElegivel[] = [
    // Mandarim A1 (Xi'an): 2 turnos elegíveis
    { turno: 't-zh-a1-1', t: T0, lang: 'zh', nivel: 'A1', conversa: 'c-zh-1', npc: 'xiaoyun', cidade: 'xian' },
    { turno: 't-zh-a1-2', t: T0 + 10_000, lang: 'zh', nivel: 'A1', conversa: 'c-zh-1', npc: 'xiaoyun', cidade: 'xian' },
    // Mandarim A2 (Xi'an): 2 turnos elegíveis
    { turno: 't-zh-a2-1', t: T0 + 20_000, lang: 'zh', nivel: 'A2', conversa: 'c-zh-2', npc: 'xiaoyun', cidade: 'xian' },
    { turno: 't-zh-a2-2', t: T0 + 30_000, lang: 'zh', nivel: 'A2', conversa: 'c-zh-2', npc: 'laozhang', cidade: 'xian' },
    // Alemão A1 (Freiburg): 2 turnos elegíveis
    { turno: 't-de-a1-1', t: T0 + 40_000, lang: 'de', nivel: 'A1', conversa: 'c-de-1', npc: 'nico', cidade: 'freiburg' },
    { turno: 't-de-a1-2', t: T0 + 50_000, lang: 'de', nivel: 'A1', conversa: 'c-de-1', npc: 'nico', cidade: 'freiburg' },
    // Japonês A1 (Kyoto): 1 turno elegível
    { turno: 't-ja-a1-1', t: T0 + 60_000, lang: 'ja', nivel: 'A1', conversa: 'c-ja-1', npc: 'haruto', cidade: 'kyoto' },
  ]

  const eventos: EventoAjuda[] = [
    // zh A1 · turno 1: abertura de painel + falha + DUAS ajudas efetivas no MESMO turno (entender + falta_palavra)
    {
      id: 'ev-zh-painel',
      t: T0 + 100,
      lang: 'zh',
      nivel: 'A1',
      conversa: 'c-zh-1',
      turno: 't-zh-a1-1',
      npc: 'xiaoyun',
      cidade: 'xian',
      cena: 'xiaoyun_foto',
      missao: 'Foto na Torre do Tambor',
      falaMotivadora: '你喜欢这张鼓楼的照片吗？',
      trechoOuIntencao: 'abriu painel',
      funcao: 'entender',
      subacao: 'abrir_painel',
      classe: 'abertura_painel',
      desfecho: 'consultou',
    },
    {
      id: 'ev-zh-falha',
      t: T0 + 200,
      lang: 'zh',
      nivel: 'A1',
      conversa: 'c-zh-1',
      turno: 't-zh-a1-1',
      npc: 'xiaoyun',
      cidade: 'xian',
      falaMotivadora: '你喜欢这张鼓楼的照片吗？',
      trechoOuIntencao: 'erro de rede',
      funcao: 'traduzir',
      subacao: 'traduzir_auto',
      classe: 'falha',
      desfecho: 'falhou',
    },
    {
      id: 'ev-zh-a1-entender',
      t: T0 + 300,
      lang: 'zh',
      nivel: 'A1',
      conversa: 'c-zh-1',
      turno: 't-zh-a1-1',
      npc: 'xiaoyun',
      cidade: 'xian',
      cena: 'xiaoyun_foto',
      missao: 'Foto na Torre do Tambor',
      falaMotivadora: '你喜欢这张鼓楼的照片吗？',
      trechoOuIntencao: 'Ela está me convidando a comentar a foto',
      funcao: 'entender',
      subacao: 'explicar_intencao',
      classe: 'consulta_intencao',
      desfecho: 'consultou',
    },
    {
      id: 'ev-zh-a1-falta',
      t: T0 + 400,
      lang: 'zh',
      nivel: 'A1',
      conversa: 'c-zh-1',
      turno: 't-zh-a1-1',
      npc: 'xiaoyun',
      cidade: 'xian',
      cena: 'xiaoyun_foto',
      missao: 'Foto na Torre do Tambor',
      falaMotivadora: '你喜欢这张鼓楼的照片吗？',
      trechoOuIntencao: `我也喜欢 [${ITEM_ZH_A1.pt ?? ITEM_ZH_A1.titulo}]`,
      pistaRevelada: `${ITEM_ZH_A1.formas![0]} · ${ITEM_ZH_A1.romanizacao?.[0] ?? ''}`.replace(/ · $/, ''),
      funcao: 'falta_palavra',
      subacao: 'inserir_palavra',
      classe: 'exposicao_forma',
      desfecho: 'enviou',
      itens: [ITEM_ZH_A1.id],
    },
    // zh A1 · turno 2: tradutor descartado (abandono)
    {
      id: 'ev-zh-a1-descartou',
      t: T0 + 10_500,
      lang: 'zh',
      nivel: 'A1',
      conversa: 'c-zh-1',
      turno: 't-zh-a1-2',
      npc: 'xiaoyun',
      cidade: 'xian',
      cena: 'xiaoyun_foto',
      falaMotivadora: '你想去鼓楼看看吗？',
      trechoOuIntencao: 'Quero ir ver a torre também',
      pistaRevelada: `${ITEM_ZH_A1_B.formas![0]} · ${ITEM_ZH_A1_B.romanizacao?.[0] ?? ''}`.replace(/ · $/, ''),
      funcao: 'traduzir',
      subacao: 'traduzir_auto',
      classe: 'exposicao_forma',
      desfecho: 'descartou',
      itens: [ITEM_ZH_A1_B.id],
    },
    // zh A2 · turno 1: começo com frase inteira enviada
    {
      id: 'ev-zh-a2-comeco',
      t: T0 + 20_500,
      lang: 'zh',
      nivel: 'A2',
      conversa: 'c-zh-2',
      turno: 't-zh-a2-1',
      npc: 'xiaoyun',
      cidade: 'xian',
      cena: 'xiaoyun_noite',
      missao: 'Fotos noturnas',
      falaMotivadora: '你为什么喜欢晚上拍照？',
      trechoOuIntencao: 'Responder por que gosto da noite',
      pistaRevelada: `${ITEM_ZH_A2.formas![0]} · ${ITEM_ZH_A2.romanizacao?.[0] ?? ''}`.replace(/ · $/, ''),
      funcao: 'comeco',
      subacao: 'comeco_frase_inteira',
      classe: 'exposicao_forma',
      desfecho: 'enviou',
      itens: [ITEM_ZH_A2.id],
    },
    // de A1 · turno 1: tradutor simplificado enviado (Freiburg)
    {
      id: 'ev-de-a1-traduzir',
      t: T0 + 40_500,
      lang: 'de',
      nivel: 'A1',
      conversa: 'c-de-1',
      turno: 't-de-a1-1',
      npc: 'nico',
      cidade: 'freiburg',
      cena: 'nico_cafe',
      missao: 'Café na Münsterplatz',
      falaMotivadora: 'Mit Milch oder ohne?',
      trechoOuIntencao: 'Sem leite, por favor',
      pistaRevelada: 'Ohne Milch, bitte',
      funcao: 'traduzir',
      subacao: 'simplificar',
      classe: 'exposicao_forma',
      desfecho: 'enviou',
      itens: [ITEM_DE_A1],
    },
    // ja A1 · turno 1: parecido adaptado (Kyoto)
    {
      id: 'ev-ja-a1-parecido',
      t: T0 + 60_500,
      lang: 'ja',
      nivel: 'A1',
      conversa: 'c-ja-1',
      turno: 't-ja-a1-1',
      npc: 'haruto',
      cidade: 'kyoto',
      falaMotivadora: '何か飲みますか？',
      trechoOuIntencao: ITEM_JA_A1.pt ?? ITEM_JA_A1.titulo,
      pistaRevelada: `${ITEM_JA_A1.formas![0]} · ${ITEM_JA_A1.romanizacao?.[0] ?? ''}`.replace(/ · $/, ''),
      funcao: 'parecido',
      subacao: 'parecido_adaptar',
      classe: 'exposicao_forma',
      desfecho: 'inseriu',
      itens: [ITEM_JA_A1.id],
    },
  ]

  return { turnos, eventos }
}

function montarProgresso(
  conta: Conta,
  dom: ReturnType<typeof criarRaizDom>,
  opts: {
    langAtual?: string
    cidadeAtual?: string
    agora?: () => number
    praticados?: { evs: Evidencia[]; r: ResultadoPratica; sit: Situacao }[]
  } = {},
) {
  const cidadeAtual = opts.cidadeAtual ?? 'freiburg'
  const langAtual = opts.langAtual ?? world.cities[cidadeAtual].content.lang
  const praticados = opts.praticados ?? []

  const cityPorLang = (l: string, cid?: string) => {
    if (cid && world.cities[cid]) return world.cities[cid].content
    return Object.values(world.cities).find(c => c.content.lang === l)?.content
  }
  const fichasPorLang = (l: string, cid?: string) => {
    const id = cid && world.cities[cid] ? cid : Object.entries(world.cities).find(([, c]) => c.content.lang === l)?.[0]
    return id ? FICHAS[id] : undefined
  }

  return criarProgresso({
    raiz: dom.raiz,
    conta,
    lang: () => langAtual,
    nomeIdioma: () => langDisplayName(langAtual),
    curriculo: () => curriculoDe(langAtual),
    city: () => world.cities[cidadeAtual].content,
    fichas: () => FICHAS[cidadeAtual],
    nivel: () => 'A1',
    vencidas: () => [],
    agora: opts.agora ?? (() => T0 + 120_000),
    aoPraticar: (evs, r, sit) => { praticados.push({ evs, r, sit }) },
    idiomasSuportados: () => ['de', 'fr', 'ja', 'zh', 'arz', 'en'],
    nomeIdiomaPorLang: l => langDisplayName(l),
    curriculoPorLang: l => curriculoDe(l),
    cityPorLang,
    fichasPorLang,
  })
}

describe('Ajudas na conversa — métricas, filtros, recarregamento e prática honesta', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { activeElement: null })
    vi.stubGlobal('CSS', { escape: (s: string) => s })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })
  it('separa aberturas, falhas, abandono/descarte, intenção, exposição e produção assistida com totais exatos por idioma e nível', () => {
    const storage = new Map<string, string>()
    const conta = criarContaPersistente(storage)
    const { turnos, eventos } = massaMultiIdioma()
    conta.gravarAjudas(eventos, turnos)

    // zh A1: 2 turnos elegíveis, 2 turnos assistidos (turno 1 teve entender + falta_palavra = 1 turno, turno 2 teve traduzir descartado = 1 turno)
    const estZhA1 = conta.estatisticasAjudas({ lang: 'zh', nivel: 'A1' })
    expect(estZhA1).toMatchObject({
      turnosElegiveis: 2,
      turnosAssistidos: 2,
      percentualTurnosAssistidos: 100,
      usosEfetivos: 3,
      aberturasPainel: 1,
      falhas: 1,
      consultasIntencao: 1,
      exposicoesForma: 2,
      producoesAssistidas: 1,
      recuperacoesIndependentesPosteriores: 0,
    })
    expect(estZhA1.porDesfecho.descartou).toBe(1)
    expect(estZhA1.porFuncao.entender.turnosDistintos).toBe(1)
    expect(estZhA1.porFuncao.falta_palavra.turnosDistintos).toBe(1)
    expect(estZhA1.porFuncao.traduzir.turnosDistintos).toBe(1)
    expect(estZhA1.porFuncao.entender.percentualSobreElegiveis).toBe(50)
    expect(estZhA1.porFuncao.falta_palavra.percentualSobreElegiveis).toBe(50)

    // zh A2: 2 turnos elegíveis, 1 turno assistido (50%), 1 uso efetivo
    const estZhA2 = conta.estatisticasAjudas({ lang: 'zh', nivel: 'A2' })
    expect(estZhA2).toMatchObject({
      turnosElegiveis: 2,
      turnosAssistidos: 1,
      percentualTurnosAssistidos: 50,
      usosEfetivos: 1,
      producoesAssistidas: 1,
    })

    // Breakdown por subação preserva usos efetivos, turnos distintos e % sobre elegíveis
    const subsZhA1 = estatisticasPorSubacao(conta.memoriaAjudas(), { lang: 'zh', nivel: 'A1' })
    expect(subsZhA1.map(s => s.subacao).sort()).toEqual(['explicar_intencao', 'inserir_palavra', 'traduzir_auto'])
    for (const s of subsZhA1) {
      expect(s.usos).toBe(1)
      expect(s.turnosDistintos).toBe(1)
      expect(s.percentualSobreElegiveis).toBe(50)
    }

    // Chamada resumida no índice de áreas
    expect(resumoChamadaAjudas(conta, 'zh')).toBe('3/4 turnos assistidos (75%)')
    expect(resumoChamadaAjudas(conta, 'de')).toBe('1/2 turnos assistidos (50%)')
    expect(resumoChamadaAjudas(conta, 'ja')).toBe('1/1 turnos assistidos (100%)')

    // Render puro inclui a nota explícita de que frase sugerida e enviada não comprova domínio
    const html = renderPainelAjudas({
      langAtual: 'zh',
      filtro: { lang: 'zh', nivel: 'A1', funcao: '' },
      idiomas: ['zh', 'de', 'ja'],
      est: estZhA1,
      subacoes: subsZhA1,
      pagina: { ocorrencias: [], total: 0, proximoAntes: null, proximoOffset: null },
      paginaAtual: 0,
      agora: T0 + 120_000,
      nomeIdioma: langDisplayName,
      npc: (_, id) => id,
      cidade: (_, id) => id,
    })
    expect(html).toContain(NOTA_HONESTIDADE_AJUDAS)
    expect(html).toContain('data-metrica="aberturas-painel"><dt>Aberturas do painel</dt><dd>1')
    expect(html).toContain('data-metrica="falhas"><dt>Falhas</dt><dd>1')
    expect(html).toContain('data-metrica="descartou"><dt>Descartes / abandonos</dt><dd>1')
    expect(html).toContain('data-metrica="consultas-intencao"><dt>Consultas de intenção</dt><dd>1')
    expect(html).toContain('data-metrica="exposicoes-forma"><dt>Exposições à forma</dt><dd>2')
    expect(html).toContain('data-metrica="producoes-assistidas"><dt>Produções assistidas</dt><dd>1')
  })

  it('filtra por idioma (zh, de, ja) e nível (A1, A2), sincroniza ao abrir e mantém totais idênticos após recarregar conta + progresso', () => {
    const storage = new Map<string, string>()
    const carregou1 = vi.fn()
    const conta1 = criarContaPersistente(storage, { aoCarregarAjudas: carregou1 })
    const { turnos, eventos } = massaMultiIdioma()
    conta1.gravarAjudas(eventos, turnos)

    const dom1 = criarRaizDom()
    const pg1 = montarProgresso(conta1, dom1, { cidadeAtual: 'xian', langAtual: 'zh' })
    pg1.abrir('ajudas')
    expect(carregou1).toHaveBeenCalled()

    // Recorte padrão: zh (todos os níveis) → 3/4 turnos assistidos (75%), 4 usos efetivos
    const htmlZhTodos1 = dom1.slots.corpo.innerHTML
    expect(htmlZhTodos1).toContain('data-filtro-lang="zh" data-filtro-nivel=""')
    expect(htmlZhTodos1).toContain('data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>4</dd>')
    expect(htmlZhTodos1).toContain('data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>3 <small>75%')
    expect(htmlZhTodos1).toContain('data-metrica="usos-efetivos"><dt>Usos efetivos</dt><dd>4')

    // Filtrar para zh A1
    dom1.clicar({ ajudaNivel: 'A1' })
    const htmlZhA1Antes = dom1.slots.corpo.innerHTML
    expect(htmlZhA1Antes).toContain('data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>2</dd>')
    expect(htmlZhA1Antes).toContain('data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>2 <small>100%')
    expect(htmlZhA1Antes).toContain('data-metrica="usos-efetivos"><dt>Usos efetivos</dt><dd>3')
    expect(htmlZhA1Antes).toContain('data-metrica="descartou"><dt>Descartes / abandonos</dt><dd>1')

    // Filtrar para zh A2
    dom1.clicar({ ajudaNivel: 'A2' })
    const htmlZhA2Antes = dom1.slots.corpo.innerHTML
    expect(htmlZhA2Antes).toContain('data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>2</dd>')
    expect(htmlZhA2Antes).toContain('data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>1 <small>50%')
    expect(htmlZhA2Antes).toContain('data-metrica="usos-efetivos"><dt>Usos efetivos</dt><dd>1')

    // Filtrar para alemão (de) e japonês (ja)
    dom1.clicar({ ajudaNivel: '' })
    dom1.clicar({ ajudaLang: 'de' })
    const htmlDeAntes = dom1.slots.corpo.innerHTML
    expect(htmlDeAntes).toContain('data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>2</dd>')
    expect(htmlDeAntes).toContain('data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>1 <small>50%')
    expect(htmlDeAntes).toContain('Sem leite, por favor')
    expect(htmlDeAntes).toContain('Nico · Freiburg')

    dom1.clicar({ ajudaLang: 'ja' })
    const htmlJaAntes = dom1.slots.corpo.innerHTML
    expect(htmlJaAntes).toContain('data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>1</dd>')
    expect(htmlJaAntes).toContain('data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>1 <small>100%')

    // Todos os idiomas juntos: 7 elegíveis (4 zh + 2 de + 1 ja), 5 assistidos (3 zh + 1 de + 1 ja), 6 usos efetivos
    dom1.clicar({ ajudaLang: '' })
    const htmlTodosIdiomas = dom1.slots.corpo.innerHTML
    expect(htmlTodosIdiomas).toContain('data-metrica="turnos-elegiveis"><dt>Turnos elegíveis</dt><dd>7</dd>')
    expect(htmlTodosIdiomas).toContain('data-metrica="turnos-assistidos"><dt>Turnos assistidos</dt><dd>5 <small>71,4%')
    expect(htmlTodosIdiomas).toContain('data-metrica="usos-efetivos"><dt>Usos efetivos</dt><dd>6')

    // Filtro por função na lista de ocorrências (clicar em Tradutor e depois limpar)
    dom1.clicar({ ajudaFuncao: 'traduzir' })
    expect(dom1.slots.corpo.innerHTML).toContain('Ocorrências para rever (2)')
    dom1.clicar({ ajudaFuncao: 'traduzir' })
    expect(dom1.slots.corpo.innerHTML).toContain('Ocorrências para rever (6)')

    // RECARREGAMENTO: recriar instâncias de conta + progresso do zero usando apenas o storage persistido
    const carregou2 = vi.fn()
    const conta2 = criarContaPersistente(storage, { aoCarregarAjudas: carregou2 })
    const dom2 = criarRaizDom()
    const pg2 = montarProgresso(conta2, dom2, { cidadeAtual: 'xian', langAtual: 'zh' })
    pg2.abrir('ajudas')
    expect(carregou2).toHaveBeenCalled()

    // Os totais exibidos permanecem rigorosamente idênticos após recarregar
    expect(dom2.slots.corpo.innerHTML).toBe(htmlZhTodos1)

    dom2.clicar({ ajudaNivel: 'A1' })
    expect(dom2.slots.corpo.innerHTML).toBe(htmlZhA1Antes)

    dom2.clicar({ ajudaNivel: 'A2' })
    expect(dom2.slots.corpo.innerHTML).toBe(htmlZhA2Antes)

    dom2.clicar({ ajudaNivel: '' })
    dom2.clicar({ ajudaLang: 'de' })
    expect(dom2.slots.corpo.innerHTML).toBe(htmlDeAntes)

    dom2.clicar({ ajudaLang: 'ja' })
    expect(dom2.slots.corpo.innerHTML).toBe(htmlJaAntes)

    // Voltar a zh A1 e abrir a ocorrência correta após recarregar
    dom2.clicar({ ajudaLang: 'zh' })
    dom2.clicar({ ajudaNivel: 'A1' })
    expect(dom2.slots.corpo.innerHTML).toContain('data-ir="ocorrencia-ajuda" data-id="ev-zh-a1-falta"')
    dom2.clicar({ ir: 'ocorrencia-ajuda', id: 'ev-zh-a1-falta', k: 'aj-ev-zh-a1-falta' })

    const detalheHtml = dom2.slots.corpo.innerHTML
    expect(dom2.slots.pg.dataset.tela).toBe('ocorrencia-ajuda')
    expect(detalheHtml).toContain('data-ocorrencia-id="ev-zh-a1-falta"')
    expect(detalheHtml).toContain('Foto na Torre do Tambor')
    expect(detalheHtml).toContain('xiaoyun_foto')
    expect(detalheHtml).toContain('你喜欢这张鼓楼的照片吗？')
    expect(detalheHtml).toContain(ITEM_ZH_A1.formas![0])
    expect(detalheHtml).toContain('Enviou ao morador')
    expect(detalheHtml).toContain('Ainda sem recuperação independente posterior')
    expect(detalheHtml).toContain('data-acao="praticar-ajuda" data-id="ev-zh-a1-falta"')
  })

  it('gera prática com outro interlocutor/cenário a partir da ocorrência (mesmo em outro idioma) e registra evidência honesta (recuperação vs apoio)', () => {
    const storage = new Map<string, string>()
    let relogio = T0 + 200_000
    const conta = criarContaPersistente(storage, { agora: () => relogio })
    const { turnos, eventos } = massaMultiIdioma()
    conta.gravarAjudas(eventos, turnos)

    // Jogador está em Freiburg (de), mas abre ocorrência de Mandarim (zh) em Xi'an!
    const dom = criarRaizDom()
    const praticados: { evs: Evidencia[]; r: ResultadoPratica; sit: Situacao }[] = []
    const pg = montarProgresso(conta, dom, {
      cidadeAtual: 'freiburg',
      langAtual: 'de',
      agora: () => relogio,
      praticados,
    })

    pg.abrir('ajudas')
    dom.clicar({ ajudaLang: 'zh' })
    dom.clicar({ ir: 'ocorrencia-ajuda', id: 'ev-zh-a1-falta', k: 'aj-ev-zh-a1-falta' })
    expect(dom.slots.corpo.innerHTML).toContain('Praticar em outra situação')

    // Clicar em "Praticar em outra situação" → abre renderPratica em zh com outro interlocutor/cenário
    dom.clicar({ acao: 'praticar-ajuda', id: 'ev-zh-a1-falta', k: 'praticar-ajuda' })
    expect(dom.slots.pg.dataset.tela).toBe('pratica')
    expect(dom.slots.corpo.innerHTML).toContain('lang="zh"')
    expect(dom.slots.corpo.innerHTML).not.toContain('Xiǎo Yún')

    // Conferir também diretamente que a Situacao gerada evita o NPC e a cena originais
    const sitGerada = gerarPraticaDeOcorrencia(eventos.find(e => e.id === 'ev-zh-a1-falta')!, {
      itens: CURRICULOS.zh.itens,
      city: world.cities.xian.content,
      fichas: FICHAS.xian,
      nivel: 'A1',
      nomeIdioma: 'mandarim',
      evitarNpcs: ['xiaoyun'],
      evitarCenas: ['xiaoyun_foto', 'Foto na Torre do Tambor'],
    })
    expect(sitGerada.npc).not.toBe('xiaoyun')
    expect(sitGerada.id).not.toBe('xiaoyun_foto')
    expect(sitGerada.aceitas.length).toBeGreaterThan(0)

    // Caso 1: responder SEM revelar → evidência honesta de recuperação independente!
    dom.enviarPratica(sitGerada.aceitas[0].orig)
    expect(praticados).toHaveLength(1)
    expect(praticados[0].r.veredito).toBe('sozinho')
    expect(praticados[0].r.grau).toBe('recuperacao')
    expect(praticados[0].evs.some(e => e.item === ITEM_ZH_A1.id && e.modo === 'autonoma' && e.nivel === 'recuperado')).toBe(true)
    expect(dom.slots.retorno.innerHTML).toContain('Saiu de você, sem ajuda.')

    // Ao voltar para a ocorrência, a recuperação independente posterior agora aparece confirmada!
    pg.voltar()
    expect(dom.slots.pg.dataset.tela).toBe('ocorrencia-ajuda')
    expect(dom.slots.corpo.innerHTML).toContain('Recuperação independente posterior confirmada')
    expect(conta.estatisticasAjudas({ lang: 'zh', nivel: 'A1' }).recuperacoesIndependentesPosteriores).toBe(1)

    // E ao recriar conta + progresso do storage, a recuperação posterior continua persistida!
    const contaRecarregada = criarContaPersistente(storage, { agora: () => relogio + 5000 })
    expect(contaRecarregada.estatisticasAjudas({ lang: 'zh', nivel: 'A1' }).recuperacoesIndependentesPosteriores).toBe(1)

    // Caso 2: em outra ocorrência (descartada), REVELAR a resposta antes de enviar → apoio (NÃO recuperação!)
    relogio += 10_000
    const dom2 = criarRaizDom()
    const praticados2: { evs: Evidencia[]; r: ResultadoPratica; sit: Situacao }[] = []
    const pg2 = montarProgresso(contaRecarregada, dom2, {
      cidadeAtual: 'freiburg',
      langAtual: 'de',
      agora: () => relogio,
      praticados: praticados2,
    })
    pg2.abrir('ajudas')
    dom2.clicar({ ajudaLang: 'zh' })
    dom2.clicar({ ir: 'ocorrencia-ajuda', id: 'ev-zh-a1-descartou', k: 'aj-ev-zh-a1-descartou' })
    dom2.clicar({ acao: 'praticar-ajuda', id: 'ev-zh-a1-descartou', k: 'praticar-ajuda' })
    dom2.clicar({ acao: 'revelar', k: 'revelar' })
    expect(dom2.slots.corpo.innerHTML).toContain('Revelar e copiar ficam registrados como ajuda.')
    dom2.enviarPratica(ITEM_ZH_A1_B.formas![0])

    expect(praticados2).toHaveLength(1)
    expect(praticados2[0].r.veredito).toBe('apoio')
    expect(praticados2[0].r.grau).toBe('apoio')
    expect(praticados2[0].evs.every(e => e.modo !== 'autonoma')).toBe(true)

    // Volta para a ocorrência: continua SEM recuperação independente posterior
    pg2.voltar()
    expect(dom2.slots.corpo.innerHTML).toContain('Ainda sem recuperação independente posterior')
    expect(contaRecarregada.estatisticasAjudas({ lang: 'zh', nivel: 'A1' }).recuperacoesIndependentesPosteriores).toBe(1)
  })

  it('isola texto RTL em árabe egípcio no detalhe da ocorrência', () => {
    const mem = memoriaAjudasVazia()
    registrarEventosAjuda(mem, [{
      id: 'ev-arz-1',
      t: T0,
      lang: 'arz',
      nivel: 'A1',
      conversa: 'c-arz',
      turno: 't-arz-1',
      npc: 'hasan',
      cidade: 'cairo',
      falaMotivadora: 'أهلاً بيك، تشرب إيه؟',
      trechoOuIntencao: 'Quero um chá, por favor',
      pistaRevelada: 'شاي لو سمحت · shāy law samaḥt',
      funcao: 'traduzir',
      subacao: 'traduzir_manual',
      classe: 'exposicao_forma',
      desfecho: 'enviou',
    }])
    const oc = buscarOcorrenciaAjuda(mem, 'ev-arz-1')!
    const html = renderDetalheOcorrenciaAjuda({
      ocorrencia: oc,
      agora: T0 + 3600_000,
      nomeIdioma: 'árabe egípcio',
      nomeNpc: 'Ḥasan',
      nomeCidade: 'Cairo',
      npcParaProcurar: null,
    })
    expect(html).toContain('<span class="pg-alvo" lang="arz" dir="rtl">أهلاً بيك، تشرب إيه؟</span>')
    expect(html).toContain('<span class="pg-alvo" lang="arz" dir="rtl">شاي لو سمحت · shāy law samaḥt</span>')
  })
})
