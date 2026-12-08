// Testes de memória persistente de ajudas, estatísticas, prática relacionada e honestidade pedagógica (#720).
// Cobre Xi'an (zh A1 e A2), Freiburg (de) e Kyoto (ja), idempotência, multi-ajuda no mesmo turno, abandono,
// ensaio repetido, intenção vs exposição de forma, recuperação posterior real e integração com motor/turno.
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { xian } from '../../content/xian.ts'
import { avaliarPratica } from './fontes.ts'
import { DIA_MS } from './livro.ts'
import {
  atualizarDesfechoAjuda,
  estatisticasAjudas,
  gerarPraticaDeOcorrencia,
  juntarMemoriasAjudas,
  listarOcorrenciasAjuda,
  memoriaAjudasVazia,
  normalizarMemoriaAjudas,
  recuperacaoPosteriorDe,
  registrarEventosAjuda,
  registrarTurnosElegiveis,
  type EventoAjuda,
  type TurnoElegivel,
} from './memoria-ajudas.ts'
import { observarTurno, registrar, registroVazio, TETO_EVIDENCIAS_IDIOMA } from './motor.ts'
import { comOportunidade } from './oportunidade-exemplo.ts'
import type { Evidencia, PedidoTurno, RespostaNpc } from './tipos.ts'
import { partidaVazia, processarTurno, type Modelo } from './turno.ts'

const T0 = Date.UTC(2026, 11, 8, 10, 0, 0)
const ITENS_ZH = CURRICULOS.zh.itens
const ITENS_DE = CURRICULOS.de.itens
const ITENS_JA = CURRICULOS.ja.itens
const FICHAS_FB = comOportunidade(FICHAS.freiburg, 'nico')

const evAjuda = (over: Partial<EventoAjuda> & Pick<EventoAjuda, 'id'>): EventoAjuda => ({
  t: T0,
  lang: 'zh',
  nivel: 'A1',
  conversa: 'conv-zh-1',
  turno: 't-zh-001',
  npc: 'xiaoyun',
  cidade: 'xian',
  falaMotivadora: '你喜欢这张鼓楼的照片吗？',
  trechoOuIntencao: 'dizer que também gosto de tirar fotos',
  funcao: 'traduzir',
  subacao: 'traduzir_auto',
  classe: 'exposicao_forma',
  desfecho: 'consultou',
  ...over,
})

const turnoEl = (over: Partial<TurnoElegivel> & Pick<TurnoElegivel, 'turno'>): TurnoElegivel => ({
  t: T0,
  lang: 'zh',
  nivel: 'A1',
  conversa: 'conv-zh-1',
  npc: 'xiaoyun',
  cidade: 'xian',
  ...over,
})

const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({
  fala: [{ orig: '好呀！', rom: 'Hǎo ya!', pt: 'Ótimo!' }],
  sentido: 'o jogador respondeu',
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
  assunto: 'foto',
  acao: 'nenhuma',
  item: '',
  ...over,
})

describe('persistência, idempotência e sincronização offline', () => {
  it('deduplica eventos por id e turnos elegíveis por turno (rerender, retry e sync repetida)', () => {
    const mem = memoriaAjudasVazia()
    const e1 = evAjuda({ id: 'aj-001', pistaRevelada: '我也喜欢拍照 · Wǒ yě xǐhuan pāizhào', desfecho: 'consultou' })
    const t1 = turnoEl({ turno: 't-zh-001' })

    expect(registrarEventosAjuda(mem, [e1])).toHaveLength(1)
    expect(registrarEventosAjuda(mem, [e1])).toHaveLength(0)
    expect(registrarEventosAjuda(mem, [e1, e1])).toHaveLength(0)
    expect(mem.eventos).toHaveLength(1)
    expect(mem.vistos).toEqual(['aj-001'])

    expect(registrarTurnosElegiveis(mem, [t1])).toHaveLength(1)
    expect(registrarTurnosElegiveis(mem, [t1, t1])).toHaveLength(0)
    expect(mem.turnosElegiveis).toHaveLength(1)
  })

  it('atualiza desfecho final de forma determinística sem duplicar contagem e sem regredir após enviou', () => {
    const mem = memoriaAjudasVazia()
    registrarEventosAjuda(mem, [
      evAjuda({ id: 'aj-comeco', funcao: 'comeco', subacao: 'comeco_continuar', pistaRevelada: '我们一起…', desfecho: 'consultou' }),
    ])

    atualizarDesfechoAjuda(mem, 'aj-comeco', 'inseriu')
    expect(mem.eventos[0].desfecho).toBe('inseriu')
    atualizarDesfechoAjuda(mem, 'aj-comeco', 'editou', { pistaRevelada: '我们一起去鼓楼吧', itens: ['zh.can.perguntar-caminho'] })
    expect(mem.eventos[0].desfecho).toBe('editou')
    expect(mem.eventos[0].pistaRevelada).toBe('我们一起去鼓楼吧')
    expect(mem.eventos[0].itens).toEqual(['zh.can.perguntar-caminho'])

    atualizarDesfechoAjuda(mem, 'aj-comeco', 'enviou')
    expect(mem.eventos[0].desfecho).toBe('enviou')

    // Retry atrasado ou tentativa de regressão nunca rebaixa `enviou` nem duplica
    atualizarDesfechoAjuda(mem, 'aj-comeco', 'consultou')
    atualizarDesfechoAjuda(mem, 'aj-comeco', 'descartou')
    registrarEventosAjuda(mem, [
      evAjuda({ id: 'aj-comeco', funcao: 'comeco', subacao: 'comeco_continuar', desfecho: 'consultou' }),
    ])
    expect(mem.eventos).toHaveLength(1)
    expect(mem.eventos[0].desfecho).toBe('enviou')
  })

  it('novo ensaio deliberado com id novo conta separadamente, mas no mesmo turno conta 1 turno distinto', () => {
    const mem = memoriaAjudasVazia()
    registrarTurnosElegiveis(mem, [
      turnoEl({ turno: 't-ens-1', t: T0 }),
      turnoEl({ turno: 't-ens-2', t: T0 + 60_000 }),
    ])
    registrarEventosAjuda(mem, [
      evAjuda({ id: 'ens-1', turno: 't-ens-1', t: T0, funcao: 'ensaiar', subacao: 'ensaio_ouvir_normal', ensaioSeq: 1, desfecho: 'consultou' }),
      evAjuda({ id: 'ens-2', turno: 't-ens-1', t: T0 + 5_000, funcao: 'ensaiar', subacao: 'ensaio_gravar', ensaioSeq: 2, desfecho: 'consultou' }),
      evAjuda({ id: 'ens-3', turno: 't-ens-1', t: T0 + 10_000, funcao: 'ensaiar', subacao: 'ensaio_repetir', ensaioSeq: 3, desfecho: 'enviou' }),
    ])
    // Repetição acidental do mesmo ensaio (retry) não conta de novo
    registrarEventosAjuda(mem, [
      evAjuda({ id: 'ens-2', turno: 't-ens-1', t: T0 + 5_000, funcao: 'ensaiar', subacao: 'ensaio_gravar', ensaioSeq: 2, desfecho: 'consultou' }),
    ])

    const stats = estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' })
    expect(stats.porFuncao.ensaiar.usos).toBe(3)
    expect(stats.porFuncao.ensaiar.turnosDistintos).toBe(1)
    expect(stats.porFuncao.ensaiar.percentualSobreElegiveis).toBe(50)
    expect(stats.turnosAssistidos).toBe(1)
    expect(stats.percentualTurnosAssistidos).toBe(50)
    expect(stats.porSubacao.ensaio_ouvir_normal).toBe(1)
    expect(stats.porSubacao.ensaio_gravar).toBe(1)
    expect(stats.porSubacao.ensaio_repetir).toBe(1)
    expect(stats.producoesAssistidas).toBe(1)
  })

  it('normaliza entradas corrompidas e faz merge multiaparelho idempotente sem duplicação', () => {
    expect(normalizarMemoriaAjudas(null)).toEqual(memoriaAjudasVazia())
    expect(normalizarMemoriaAjudas({ v: 99, eventos: [] })).toEqual(memoriaAjudasVazia())

    const servidor = memoriaAjudasVazia()
    const celular = memoriaAjudasVazia()

    registrarTurnosElegiveis(servidor, [turnoEl({ turno: 't-1' }), turnoEl({ turno: 't-2', t: T0 + 1000 })])
    registrarEventosAjuda(servidor, [
      evAjuda({ id: 'e-sync-1', turno: 't-1', desfecho: 'consultou' }),
      evAjuda({ id: 'e-srv-only', turno: 't-2', t: T0 + 1000, funcao: 'entender', subacao: 'explicar_intencao', classe: 'consulta_intencao', desfecho: 'consultou' }),
    ])

    // Celular tinha o mesmo evento `e-sync-1` progredido offline até `enviou`, mais um turno novo `t-3`
    registrarTurnosElegiveis(celular, [turnoEl({ turno: 't-1' }), turnoEl({ turno: 't-3', t: T0 + 2000 })])
    registrarEventosAjuda(celular, [
      evAjuda({ id: 'e-sync-1', turno: 't-1', desfecho: 'enviou', itens: ['zh.can.pedir-comida'] }),
      evAjuda({ id: 'e-cel-only', turno: 't-3', t: T0 + 2000, funcao: 'falta_palavra', subacao: 'inserir_palavra', desfecho: 'inseriu' }),
    ])

    juntarMemoriasAjudas(servidor, celular)
    // Sync repetida é completamente idempotente
    const snapshot = structuredClone(servidor)
    juntarMemoriasAjudas(servidor, celular)
    expect(servidor).toEqual(snapshot)

    expect(servidor.eventos).toHaveLength(3)
    expect(servidor.turnosElegiveis).toHaveLength(3)
    expect(servidor.eventos.find(e => e.id === 'e-sync-1')).toMatchObject({ desfecho: 'enviou', itens: ['zh.can.pedir-comida'] })

    // Normalizar JSON serializado preserva tudo e ignora registros malformados
    const bruto = {
      ...JSON.parse(JSON.stringify(servidor)),
      eventos: [...servidor.eventos, { id: '', funcao: 'traduzir' }, { id: 'invalido', funcao: 'nao_existe' }],
    }
    const norm = normalizarMemoriaAjudas(bruto)
    expect(norm.eventos).toHaveLength(3)
    expect(norm.vistos).toContain('e-sync-1')
  })
})

describe('estatísticas por idioma e nível (zh A1, zh A2, de A1, ja A1), múltiplas ajudas no mesmo turno e abandono', () => {
  function montarContaMultiIdioma() {
    const mem = memoriaAjudasVazia()
    // Mandarim A1: 4 turnos elegíveis
    registrarTurnosElegiveis(mem, [
      turnoEl({ turno: 'zh-a1-t1', lang: 'zh', nivel: 'A1', t: T0 }),
      turnoEl({ turno: 'zh-a1-t2', lang: 'zh', nivel: 'A1', t: T0 + 60_000 }),
      turnoEl({ turno: 'zh-a1-t3', lang: 'zh', nivel: 'A1', t: T0 + 120_000 }),
      turnoEl({ turno: 'zh-a1-t4', lang: 'zh', nivel: 'A1', t: T0 + 180_000 }),
    ])
    // Mandarim A2: 2 turnos elegíveis
    registrarTurnosElegiveis(mem, [
      turnoEl({ turno: 'zh-a2-t1', lang: 'zh', nivel: 'A2', npc: 'laobai', t: T0 + DIA_MS }),
      turnoEl({ turno: 'zh-a2-t2', lang: 'zh', nivel: 'A2', npc: 'laobai', t: T0 + DIA_MS + 60_000 }),
    ])
    // Alemão A1: 5 turnos elegíveis
    registrarTurnosElegiveis(mem, [
      turnoEl({ turno: 'de-a1-t1', lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico', conversa: 'c-de-1', t: T0 + 2 * DIA_MS }),
      turnoEl({ turno: 'de-a1-t2', lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico', conversa: 'c-de-1', t: T0 + 2 * DIA_MS + 60_000 }),
      turnoEl({ turno: 'de-a1-t3', lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico', conversa: 'c-de-1', t: T0 + 2 * DIA_MS + 120_000 }),
      turnoEl({ turno: 'de-a1-t4', lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'hug', conversa: 'c-de-2', t: T0 + 2 * DIA_MS + 180_000 }),
      turnoEl({ turno: 'de-a1-t5', lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'hug', conversa: 'c-de-2', t: T0 + 2 * DIA_MS + 240_000 }),
    ])
    // Japonês A1: 2 turnos elegíveis
    registrarTurnosElegiveis(mem, [
      turnoEl({ turno: 'ja-a1-t1', lang: 'ja', nivel: 'A1', cidade: 'kyoto', npc: 'haruto', conversa: 'c-ja-1', t: T0 + 3 * DIA_MS }),
      turnoEl({ turno: 'ja-a1-t2', lang: 'ja', nivel: 'A1', cidade: 'kyoto', npc: 'haruto', conversa: 'c-ja-1', t: T0 + 3 * DIA_MS + 60_000 }),
    ])

    registrarEventosAjuda(mem, [
      // zh A1 turno 1: abertura de painel (não conta como uso efetivo) + DUAS ajudas efetivas (traduzir + falta_palavra)
      evAjuda({ id: 'zh-a1-painel', turno: 'zh-a1-t1', t: T0, funcao: 'entender', subacao: 'abrir_painel', classe: 'abertura_painel', desfecho: 'consultou' }),
      evAjuda({
        id: 'zh-a1-trad', turno: 'zh-a1-t1', t: T0 + 1000,
        funcao: 'traduzir', subacao: 'traduzir_auto', classe: 'exposicao_forma', desfecho: 'enviou',
        pistaRevelada: '我也喜欢拍照 · Wǒ yě xǐhuan pāizhào', itens: ['zh.can.perguntar-caminho'],
      }),
      evAjuda({
        id: 'zh-a1-palavra', turno: 'zh-a1-t1', t: T0 + 2000,
        funcao: 'falta_palavra', subacao: 'inserir_palavra', classe: 'exposicao_forma', desfecho: 'enviou',
        pistaRevelada: '拍照 · pāizhào', itens: ['x:zh:拍照'],
      }),
      // zh A1 turno 2: apenas consulta de intenção (ideias) seguida de envio próprio -> NÃO é producaoAssistida
      evAjuda({
        id: 'zh-a1-ideia', turno: 'zh-a1-t2', t: T0 + 60_000,
        funcao: 'ideias', subacao: 'escolher_ideia', classe: 'consulta_intencao', desfecho: 'enviou',
        trechoOuIntencao: 'perguntar por que fotografa à noite',
      }),
      // zh A1 turno 3: falha de rede (não conta como uso efetivo nem turno assistido)
      evAjuda({
        id: 'zh-a1-falha', turno: 'zh-a1-t3', t: T0 + 120_000,
        funcao: 'traduzir', subacao: 'traduzir_manual', classe: 'falha', desfecho: 'falhou',
      }),
      // zh A1 rascunho abandonado (descartou sem nunca enviar o turno — fora de turnosElegiveis)
      evAjuda({
        id: 'zh-a1-abandono', turno: 'zh-a1-rascunho-descartado', t: T0 + 200_000,
        funcao: 'comeco', subacao: 'comeco_pista_extra', classe: 'exposicao_forma', desfecho: 'descartou',
        pistaRevelada: '我们一起…', itens: ['zh.can.pedir-comida'],
      }),

      // zh A2 turno 1: simplificar + naturalidade no mesmo turno (2 funções, 1 turno assistido)
      evAjuda({
        id: 'zh-a2-simp', lang: 'zh', nivel: 'A2', npc: 'laobai', turno: 'zh-a2-t1', t: T0 + DIA_MS,
        funcao: 'traduzir', subacao: 'simplificar', classe: 'exposicao_forma', desfecho: 'editou',
        pistaRevelada: '不要辣的', itens: ['zh.can.dizer-restricao-alimentar'],
      }),
      evAjuda({
        id: 'zh-a2-nat', lang: 'zh', nivel: 'A2', npc: 'laobai', turno: 'zh-a2-t1', t: T0 + DIA_MS + 1000,
        funcao: 'naturalidade', subacao: 'naturalidade_ajustar_tom', classe: 'exposicao_forma', desfecho: 'enviou',
        pistaRevelada: '老板，不要辣的。', itens: ['zh.can.dizer-restricao-alimentar'],
      }),

      // de A1 turno 1: parecido adaptado e enviado
      evAjuda({
        id: 'de-a1-par', lang: 'de', nivel: 'A1', cidade: 'freiburg', npc: 'nico', conversa: 'c-de-1', turno: 'de-a1-t1', t: T0 + 2 * DIA_MS,
        funcao: 'parecido', subacao: 'parecido_adaptar', classe: 'exposicao_forma', desfecho: 'enviou',
        pistaRevelada: 'Ohne Milch, bitte.', itens: ['de.gram.preposicao-ohne-acusativo'],
      }),

      // ja A1 turno 1: entender intenção
      evAjuda({
        id: 'ja-a1-ent', lang: 'ja', nivel: 'A1', cidade: 'kyoto', npc: 'haruto', conversa: 'c-ja-1', turno: 'ja-a1-t1', t: T0 + 3 * DIA_MS,
        funcao: 'entender', subacao: 'explicar_intencao', classe: 'consulta_intencao', desfecho: 'consultou',
        trechoOuIntencao: 'ele fez um convite educado para ver a plaina',
      }),
    ])
    return mem
  }

  it('duas ajudas no mesmo turno somam +1 em cada função e exatamente +1 no total de turnos assistidos, com percentuais exatos por (lang, nivel)', () => {
    const mem = montarContaMultiIdioma()

    // Recorte zh A1: 4 turnos elegíveis; t1 teve 2 ajudas (traduzir + falta_palavra), t2 teve ideias, t3 teve só falha, t4 livre; 1 rascunho descartado fora dos elegíveis
    const zhA1 = estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' })
    expect(zhA1.turnosElegiveis).toBe(4)
    expect(zhA1.turnosAssistidos).toBe(2) // t1 (1x!) + t2 (1x!); t3 foi só falha; rascunho descartado não infla elegíveis
    expect(zhA1.percentualTurnosAssistidos).toBe(50)
    expect(zhA1.aberturasPainel).toBe(1)
    expect(zhA1.falhas).toBe(1)
    expect(zhA1.usosEfetivos).toBe(4) // traduzir, falta_palavra, ideias, comeco(descartou)
    expect(zhA1.porFuncao.traduzir).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 25, producoesAssistidas: 1 })
    expect(zhA1.porFuncao.falta_palavra).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 25, producoesAssistidas: 1 })
    expect(zhA1.porFuncao.ideias).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 25, consultasIntencao: 1, exposicoesForma: 0, producoesAssistidas: 0 })
    expect(zhA1.porFuncao.comeco).toMatchObject({ usos: 1, turnosDistintos: 0, percentualSobreElegiveis: 0, exposicoesForma: 1, producoesAssistidas: 0 })
    expect(zhA1.porDesfecho.descartou).toBe(1)
    expect(zhA1.consultasIntencao).toBe(1)
    expect(zhA1.exposicoesForma).toBe(3)
    expect(zhA1.producoesAssistidas).toBe(2) // traduzir + falta_palavra; comeco foi descartou e ideias é consulta_intencao!
    expect(zhA1.porSubacao.abrir_painel).toBeUndefined()
    expect(zhA1.porSubacao.traduzir_manual).toBeUndefined() // foi falha!

    // Recorte zh A2: 2 turnos elegíveis; t1 teve traduzir(simplificar) + naturalidade -> 1 turno assistido (50%)
    const zhA2 = estatisticasAjudas(mem, { lang: 'zh', nivel: 'A2' })
    expect(zhA2.turnosElegiveis).toBe(2)
    expect(zhA2.turnosAssistidos).toBe(1)
    expect(zhA2.percentualTurnosAssistidos).toBe(50)
    expect(zhA2.usosEfetivos).toBe(2)
    expect(zhA2.porFuncao.traduzir).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 50, producoesAssistidas: 0 })
    expect(zhA2.porFuncao.naturalidade).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 50, producoesAssistidas: 1 })
    expect(zhA2.porSubacao.simplificar).toBe(1)
    expect(zhA2.porSubacao.naturalidade_ajustar_tom).toBe(1)

    // Recorte zh (todos os níveis): 6 turnos elegíveis, 3 assistidos (50%)
    const zhTodos = estatisticasAjudas(mem, { lang: 'zh' })
    expect(zhTodos.turnosElegiveis).toBe(6)
    expect(zhTodos.turnosAssistidos).toBe(3)
    expect(zhTodos.percentualTurnosAssistidos).toBe(50)

    // Recorte de A1: 5 turnos elegíveis, 1 assistido (20%)
    const deA1 = estatisticasAjudas(mem, { lang: 'de', nivel: 'A1' })
    expect(deA1.turnosElegiveis).toBe(5)
    expect(deA1.turnosAssistidos).toBe(1)
    expect(deA1.percentualTurnosAssistidos).toBe(20)
    expect(deA1.porFuncao.parecido).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 20, producoesAssistidas: 1 })

    // Recorte ja A1: 2 turnos elegíveis, 1 assistido (50%), 0 exposições de forma
    const jaA1 = estatisticasAjudas(mem, { lang: 'ja', nivel: 'A1' })
    expect(jaA1.turnosElegiveis).toBe(2)
    expect(jaA1.turnosAssistidos).toBe(1)
    expect(jaA1.percentualTurnosAssistidos).toBe(50)
    expect(jaA1.consultasIntencao).toBe(1)
    expect(jaA1.exposicoesForma).toBe(0)
    expect(jaA1.producoesAssistidas).toBe(0)

    // Idiomas e níveis descobertos na conta
    expect(zhTodos.idiomas).toEqual(['de', 'ja', 'zh'])
    expect(zhTodos.niveis).toEqual(['A1', 'A2'])
  })

  it('cruza recuperações independentes posteriores reais (janela e índice permanente) e pagina ocorrências', () => {
    const mem = montarContaMultiIdioma()
    const reg = registroVazio()

    const ev = (item: string, t: number, modo: Evidencia['modo'], extra: Partial<Evidencia> = {}): Evidencia => ({
      item,
      nivel: modo === 'autonoma' ? 'recuperado' : modo === 'assistida' ? 'entendido' : 'visto',
      modo,
      iniciativa: 'jogador',
      apoios: modo === 'assistida' ? ['tradutor'] : [],
      t,
      onde: 'conversa:laobai:caminho',
      npc: 'laobai',
      trecho: '鼓楼怎么走？',
      conversa: 'c-zh-2',
      tentativa: `tent-${t}`,
      ...extra,
    })

    // 1) Evidência autônoma ANTES do evento de ajuda e evidência ASSISTIDA depois: NÃO contam como recuperação posterior
    registrar(reg, [
      ev('zh.can.perguntar-caminho', T0 - 10_000, 'autonoma', { tentativa: 'antes' }),
      ev('zh.can.perguntar-caminho', T0 + 1000, 'autonoma', { tentativa: 'zh-a1-t1' }), // mesmo turno: não conta
      ev('zh.can.perguntar-caminho', T0 + 60_000, 'assistida', { tentativa: 'depois-assistida' }),
    ])
    expect(estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' }, reg).recuperacoesIndependentesPosteriores).toBe(0)

    // 2) Recuperação autônoma real 2 dias depois com outro morador (laobai)
    registrar(reg, [
      ev('zh.can.perguntar-caminho', T0 + 2 * DIA_MS, 'autonoma', { nivel: 'reutilizado', npc: 'laobai', tentativa: 'rec-real-1' }),
    ])
    const stats = estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' }, reg)
    expect(stats.recuperacoesIndependentesPosteriores).toBe(1)
    expect(stats.itensRecuperadosPosteriores).toEqual(['zh.can.perguntar-caminho'])
    expect(stats.porFuncao.traduzir.recuperacoesPosteriores).toBe(1)

    // 3) Lista paginada e filtrada de ocorrências com status de recuperação posterior
    const pag1 = listarOcorrenciasAjuda(mem, { lang: 'zh', nivel: 'A1', limite: 2 }, reg)
    expect(pag1.total).toBe(4) // exclui abertura_painel e falha por padrão
    expect(pag1.ocorrencias).toHaveLength(2)
    expect(pag1.proximoOffset).toBe(2)
    expect(pag1.proximoAntes).not.toBeNull()

    const pag2 = listarOcorrenciasAjuda(mem, { lang: 'zh', nivel: 'A1', offset: 2, limite: 2 }, reg)
    expect(pag2.ocorrencias).toHaveLength(2)
    expect(pag2.proximoOffset).toBeNull()

    // Paginação por cursor `antes` também navega sem repetição
    const pagCursor = listarOcorrenciasAjuda(mem, { lang: 'zh', nivel: 'A1', antes: pag1.proximoAntes!, limite: 2 }, reg)
    expect(pagCursor.ocorrencias).toHaveLength(2)
    expect(pagCursor.ocorrencias.map(o => o.evento.id)).toEqual(pag2.ocorrencias.map(o => o.evento.id))

    const tradOc = [...pag1.ocorrencias, ...pag2.ocorrencias].find(o => o.evento.id === 'zh-a1-trad')!
    expect(tradOc.tipoPedagogico).toBe('producao_assistida')
    expect(tradOc.recuperacao).toMatchObject({
      recuperou: true,
      itens: ['zh.can.perguntar-caminho'],
      primeiraEm: T0 + 2 * DIA_MS,
      npc: 'laobai',
      nivel: 'reutilizado',
    })

    // Filtro somente pendentes de recuperação exclui `zh-a1-trad` (já recuperada) e `zh-a1-ideia` (consulta_intencao)
    const pendentes = listarOcorrenciasAjuda(mem, { lang: 'zh', nivel: 'A1', somentePendentesRecuperacao: true }, reg)
    expect(pendentes.ocorrencias.map(o => o.evento.id).sort()).toEqual(['zh-a1-abandono', 'zh-a1-palavra'])

    // 4) Mesmo após a janela de evidências de `de` girar (2000+ eventos), o índice permanente preserva a recuperação posterior
    const regGrande = registroVazio()
    registrar(regGrande, [
      ev('de.gram.preposicao-ohne-acusativo', T0 + 4 * DIA_MS, 'autonoma', { npc: 'hug', trecho: 'Ohne Milch, bitte', tentativa: 'de-rec-1' }),
    ])
    registrar(
      regGrande,
      Array.from({ length: TETO_EVIDENCIAS_IDIOMA + 50 }, (_, k) =>
        ev('de.lex.Kaffee', T0 + 5 * DIA_MS + k * 1000, 'exposicao', { iniciativa: 'npc', tentativa: `fill-${k}` }),
      ),
    )
    expect(regGrande.evidencias.some(e => e.item === 'de.gram.preposicao-ohne-acusativo')).toBe(false)
    const deEv = mem.eventos.find(e => e.id === 'de-a1-par')!
    expect(recuperacaoPosteriorDe(deEv, regGrande)).toMatchObject({
      recuperou: true,
      itens: ['de.gram.preposicao-ohne-acusativo'],
      primeiraEm: T0 + 4 * DIA_MS,
    })
  })
})

describe('geração de prática relacionada sob demanda (gerarPraticaDeOcorrencia)', () => {
  it('reutiliza cena cadastrada evitando o morador e a cena originais (Freiburg) e sintetiza quando só há cena do mesmo morador (Xi\'an)', () => {
    // Freiburg: `de.can.pedir-comida-e-bebida` tem cenas com seidel (seidel_oi, seidel_abend), selin e nico.
    // Evitando `nico` e `seidel_oi`, reutiliza cena real diferente (ex.: selin_dia ou seidel_abend).
    const evDe = evAjuda({
      id: 'aj-de-pedir',
      lang: 'de',
      nivel: 'A1',
      cidade: 'freiburg',
      npc: 'nico',
      cena: 'seidel_oi',
      trechoOuIntencao: 'pedir café sem leite',
      pistaRevelada: 'Ohne Milch, bitte.',
      itens: ['de.can.pedir-comida-e-bebida'],
    })
    const sitDe = gerarPraticaDeOcorrencia(evDe, {
      itens: ITENS_DE,
      city: freiburg,
      fichas: FICHAS_FB,
      nivel: 'A1',
    })
    expect(sitDe.tipo).toBe('cena')
    expect(sitDe.npc).not.toBe('nico')
    expect(sitDe.id).not.toContain('seidel_oi')
    expect(sitDe.aceitas.length).toBeGreaterThan(0)

    // Xi'an: a única cena de `zh.can.pedir-comida` é `xian/laoma_paomo` (com `laoma`).
    // Evitando `laoma` e `laoma_paomo`, sintetiza prática sob demanda com outro morador real de Xi'an!
    const evZh = evAjuda({
      id: 'aj-zh-comida',
      lang: 'zh',
      nivel: 'A1',
      cidade: 'xian',
      npc: 'laoma',
      cena: 'laoma_paomo',
      trechoOuIntencao: 'pedir comida',
      pistaRevelada: '我要一个肉夹馍 · Wǒ yào yí gè ròujiāmó',
      itens: ['zh.can.pedir-comida'],
    })
    const sitZh = gerarPraticaDeOcorrencia(evZh, {
      itens: ITENS_ZH,
      city: xian,
      fichas: FICHAS.xian,
      nivel: 'A1',
    })
    expect(sitZh.npc).not.toBe('laoma')
    expect(sitZh.npc).not.toBe('')
    expect(sitZh.id).not.toContain('laoma_paomo')
    expect(sitZh.deixa).not.toBeNull()
    expect(sitZh.aceitas.length).toBeGreaterThan(0)
  })

  it('sintetiza Situacao sob demanda com outro morador de Xi\'an e fecha ciclo com avaliarPratica → recuperação posterior', () => {
    const mem = memoriaAjudasVazia()
    const reg = registroVazio()
    const ev = evAjuda({
      id: 'aj-zh-foto',
      t: T0,
      lang: 'zh',
      nivel: 'A1',
      cidade: 'xian',
      npc: 'xiaoyun',
      funcao: 'falta_palavra',
      subacao: 'inserir_palavra',
      classe: 'exposicao_forma',
      desfecho: 'enviou',
      trechoOuIntencao: '我也喜欢 [tirar fotos]',
      pistaRevelada: '拍照 · pāizhào',
      itens: ['x:zh:拍照'],
    })
    registrarEventosAjuda(mem, [ev])

    const sit = gerarPraticaDeOcorrencia(ev, { itens: ITENS_ZH, fichas: FICHAS.xian, nivel: 'A1' })
    expect(sit.npc).not.toBe('xiaoyun')
    expect(sit.npc).not.toBe('')
    expect(sit.deixa).not.toBeNull()
    expect(sit.alvo).toBe('x:zh:拍照')
    expect(sit.pedido).toContain('tirar fotos')
    expect(sit.pedido).not.toContain('拍照') // não vaza a resposta no enunciado
    expect(sit.aceitas[0]).toMatchObject({ orig: '拍照', rom: 'pāizhào' })

    // 1) Se revelar a resposta no Caderno -> vira apoio, NÃO vira recuperação independente posterior
    const comAjuda = avaliarPratica(
      reg, sit,
      { texto: '拍照', canal: 'escrita', revelou: true, copiou: true, viuAlvoHaMs: null },
      { lang: 'zh', itens: ITENS_ZH, t: T0 + 30_000, tentativa: 'p-zh-1', origem: 'caderno' },
    )
    expect(comAjuda.veredito).toBe('apoio')
    registrar(reg, comAjuda.evidencias)
    expect(estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' }, reg).recuperacoesIndependentesPosteriores).toBe(0)

    // 2) Respondendo sozinho (em hanzi ou pinyin) depois -> recuperação independente posterior real!
    const sozinho = avaliarPratica(
      reg, sit,
      { texto: 'paizhao', canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null },
      { lang: 'zh', itens: ITENS_ZH, t: T0 + DIA_MS, tentativa: 'p-zh-2', origem: 'caderno' },
    )
    expect(sozinho.veredito).toBe('sozinho')
    expect(sozinho.grau).toBe('recuperacao')
    registrar(reg, sozinho.evidencias)

    const stats = estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' }, reg)
    expect(stats.recuperacoesIndependentesPosteriores).toBe(1)
    expect(recuperacaoPosteriorDe(ev, reg)).toMatchObject({ recuperou: true, itens: ['x:zh:拍照'], primeiraEm: T0 + DIA_MS })
  })

  it('funciona mesmo sem fichas/cidade (cenário alternativo) evitando sempre o npc original', () => {
    const ev = evAjuda({
      id: 'aj-sem-fichas',
      lang: 'zh',
      npc: 'xiaoyun',
      funcao: 'comeco',
      subacao: 'comeco_continuar',
      trechoOuIntencao: 'convidar para ir junto à Torre do Tambor',
      pistaRevelada: '我们一起… · Wǒmen yìqǐ…',
    })
    const sit = gerarPraticaDeOcorrencia(ev)
    expect(sit.npc).toBe('')
    expect(sit.tipo).toBe('traducao')
    expect(sit.pedido).toContain('outro cenário')
    expect(sit.aceitas[0].orig).toBe('我们一起')

    // Mesmo sem `ev.itens` preenchido, detecta item curricular na `pistaRevelada`
    const evSemItens = evAjuda({
      id: 'aj-auto-detect',
      lang: 'zh',
      cidade: 'xian',
      npc: 'laobai',
      trechoOuIntencao: 'pedir sem pimenta',
      pistaRevelada: '不要辣的 · bú yào là de',
      itens: undefined,
    })
    const sitAuto = gerarPraticaDeOcorrencia(evSemItens, { itens: ITENS_ZH, fichas: FICHAS.xian, nivel: 'A1' })
    expect(sitAuto.alvo).toBe('zh.can.dizer-restricao-alimentar')
    expect(sitAuto.npc).not.toBe('laobai')
  })
})

describe('honestidade pedagógica em motor.ts e turno.ts', () => {
  const baseZh = {
    lang: 'zh',
    itens: ITENS_ZH,
    conversa: 'c1',
    npc: 'xiaoyun',
    assunto: 'caminho',
    t: T0,
    falasAnteriores: [],
    sugestoesMostradas: [],
    camadas: { rom: true, pt: true },
    entendeu: true,
    emPortugues: false,
    falasNovas: [],
  }

  it('consulta de intenção (entender/ideias) NÃO impede recuperação autônoma; exposição de forma marca apoio específico', () => {
    const reg = registroVazio()

    // Escolheu só uma ideia em português e escreveu a frase em mandarim sozinho -> recuperação autônoma!
    const soIdeia = observarTurno(reg, {
      ...baseZh,
      entrada: '鼓楼怎么走？',
      ajudasDoTurno: { exposicoes: [], intencoesConsultadas: ['entender', 'ideias'] },
    })
    expect(soIdeia.find(e => e.item === 'zh.can.perguntar-caminho')).toMatchObject({
      modo: 'autonoma',
      nivel: 'recuperado',
      apoios: [],
    })

    // Mesmo se `ideias`/`entender` vier defensivamente em `exposicoes`, não rebaixa recuperação autônoma
    const defensivo = observarTurno(reg, {
      ...baseZh,
      entrada: '鼓楼怎么走？',
      ajudasDoTurno: { exposicoes: [{ funcao: 'ideias', texto: '鼓楼怎么走？' }, { funcao: 'entender', texto: '鼓楼怎么走？' }] },
    })
    expect(defensivo.find(e => e.item === 'zh.can.perguntar-caminho')).toMatchObject({
      modo: 'autonoma',
      nivel: 'recuperado',
      apoios: [],
    })

    // Registra recuperação prévia com outro morador para provar que exposição à forma NUNCA vira `reutilizado`
    registrar(reg, [{
      item: 'zh.can.perguntar-caminho', nivel: 'recuperado', modo: 'autonoma', iniciativa: 'jogador',
      apoios: [], t: T0 - DIA_MS, onde: 'conversa:laoma:caminho', npc: 'laoma', trecho: '怎么走', conversa: 'c0',
    }])

    // Testa cada uma das 6 funções que expõem forma linguística e seu apoio específico
    const casos: [string, string][] = [
      ['traduzir', 'tradutor'],
      ['falta_palavra', 'falta-palavra'],
      ['comeco', 'comeco'],
      ['parecido', 'parecido'],
      ['ensaiar', 'ensaio'],
      ['naturalidade', 'naturalidade'],
    ]
    for (const [funcao, apoioEsperado] of casos) {
      const evs = observarTurno(reg, {
        ...baseZh,
        entrada: '鼓楼怎么走？',
        ajudasDoTurno: { exposicoes: [{ funcao, texto: '鼓楼怎么走？' }] },
      })
      const item = evs.find(e => e.item === 'zh.can.perguntar-caminho')!
      expect(item).toMatchObject({ modo: 'assistida', nivel: 'entendido', apoios: [apoioEsperado] })
      expect(item.nivel).not.toBe('recuperado')
      expect(item.nivel).not.toBe('reutilizado')
    }
  })

  it('ajuda parcial (falta_palavra) marca só o item exposto como assistida e mantém o restante autônomo', () => {
    const reg = registroVazio()
    // Jogador já escreveu "谢谢" sozinho e pediu `falta_palavra` apenas para "不要辣的"
    const evs = observarTurno(reg, {
      ...baseZh,
      entrada: '谢谢，不要辣的。',
      ajudasDoTurno: { exposicoes: [{ funcao: 'falta_palavra', texto: '不要辣的 · bú yào là de' }] },
    })
    expect(evs.find(e => e.item === 'zh.can.dizer-restricao-alimentar')).toMatchObject({
      modo: 'assistida',
      nivel: 'entendido',
      apoios: ['falta-palavra'],
    })
    expect(evs.find(e => e.item === 'zh.can.agradecer-e-desculpar')).toMatchObject({
      modo: 'autonoma',
      nivel: 'recuperado',
      apoios: [],
    })

    // Múltiplas ajudas de forma no mesmo turno acumulam os apoios específicos sem duplicar
    const multi = observarTurno(reg, {
      ...baseZh,
      entrada: '不要辣的',
      ajudasDoTurno: {
        exposicoes: [
          { funcao: 'traduzir', texto: '不要辣的' },
          { funcao: 'ensaiar', texto: '不要辣的' },
          { funcao: 'traduzir', texto: '不要辣的' },
        ],
      },
    })
    expect(multi.find(e => e.item === 'zh.can.dizer-restricao-alimentar')).toMatchObject({
      modo: 'assistida',
      nivel: 'entendido',
      apoios: ['tradutor', 'ensaio'],
    })
  })

  it('fluxo ponta a ponta em Xi\'an: tradutor gera produção assistida; depois só com ideias vira recuperação independente posterior', async () => {
    const p = partidaVazia()
    const mem = memoriaAjudasVazia()
    const depsZh = (agora: number) => ({ fichas: FICHAS.xian, percurso: PERCURSOS.zh, itens: ITENS_ZH, agora, modelo: async () => null })
    const pedZh = (turno: string, npc: string, entrada: string, extra: Partial<PedidoTurno> = {}): PedidoTurno => ({
      turno, cidade: 'xian', npc, entrada, nivel: 'A1', hora: 18, tJogo: 1, dinheiro: 1000, missao: '',
      revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [], ...extra,
    })

    // Turno 1 com Xiǎo Yún: usou tradutor para perguntar o caminho da Torre do Tambor
    await processarTurno(p, pedZh('t-xian-0001', 'xiaoyun', ''), depsZh(T0))
    const r1 = await processarTurno(p, pedZh('t-xian-0002', 'xiaoyun', '鼓楼怎么走？', {
      ajudasDoTurno: { exposicoes: [{ funcao: 'traduzir', texto: '鼓楼怎么走？ · Gǔlóu zěnme zǒu?' }] },
    }), depsZh(T0 + 30_000))
    expect(r1.evidencias.find(e => e.item === 'zh.can.perguntar-caminho')).toMatchObject({
      modo: 'assistida', nivel: 'entendido', apoios: ['tradutor'],
    })

    registrarTurnosElegiveis(mem, [turnoEl({ turno: 't-xian-0002', npc: 'xiaoyun', t: T0 + 30_000 })])
    registrarEventosAjuda(mem, [evAjuda({
      id: 'aj-xian-caminho',
      t: T0 + 30_000,
      turno: 't-xian-0002',
      npc: 'xiaoyun',
      funcao: 'traduzir',
      subacao: 'traduzir_auto',
      classe: 'exposicao_forma',
      desfecho: 'enviou',
      pistaRevelada: '鼓楼怎么走？ · Gǔlóu zěnme zǒu?',
      itens: ['zh.can.perguntar-caminho'],
    })])
    expect(estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' }, p.registro)).toMatchObject({
      exposicoesForma: 1,
      producoesAssistidas: 1,
      recuperacoesIndependentesPosteriores: 0,
    })

    // Turno 2 no dia seguinte com Lǎo Bái: consultou apenas ideias em português e escreveu sozinho -> recuperação posterior!
    await processarTurno(p, pedZh('t-xian-0003', 'laobai', ''), depsZh(T0 + DIA_MS))
    const r2 = await processarTurno(p, pedZh('t-xian-0004', 'laobai', '鼓楼怎么走？', {
      ajudasDoTurno: { exposicoes: [], intencoesConsultadas: ['ideias'] },
    }), depsZh(T0 + DIA_MS + 30_000))
    expect(r2.evidencias.find(e => e.item === 'zh.can.perguntar-caminho')).toMatchObject({
      modo: 'autonoma', nivel: 'recuperado', apoios: [],
    })

    registrarTurnosElegiveis(mem, [turnoEl({ turno: 't-xian-0004', npc: 'laobai', t: T0 + DIA_MS + 30_000 })])
    registrarEventosAjuda(mem, [evAjuda({
      id: 'aj-xian-ideia',
      t: T0 + DIA_MS + 30_000,
      turno: 't-xian-0004',
      npc: 'laobai',
      funcao: 'ideias',
      subacao: 'escolher_ideia',
      classe: 'consulta_intencao',
      desfecho: 'enviou',
      trechoOuIntencao: 'perguntar o caminho até a Torre do Tambor',
    })])

    const finalStats = estatisticasAjudas(mem, { lang: 'zh', nivel: 'A1' }, p.registro)
    expect(finalStats).toMatchObject({
      turnosElegiveis: 2,
      turnosAssistidos: 2,
      percentualTurnosAssistidos: 100,
      consultasIntencao: 1,
      exposicoesForma: 1,
      producoesAssistidas: 1,
      recuperacoesIndependentesPosteriores: 1,
    })
  })

  it('processarTurno integra ajudasDoTurno em evidências, pista, oportunidades, objetivos julgados e revisão de erros', async () => {
    const p = partidaVazia()
    const depsFb = (agora: number, modelo: Modelo = async () => null) => ({
      fichas: FICHAS_FB, percurso: PERCURSOS.de, itens: ITENS_DE, agora, modelo,
    })
    const pedFb = (turno: string, entrada: string, extra: Partial<PedidoTurno> = {}): PedidoTurno => ({
      turno, cidade: 'freiburg', npc: 'nico', entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '',
      revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...extra,
    })

    await processarTurno(p, pedFb('t-fb-0001', ''), depsFb(T0))

    // 1) Frase traduzida pelo tradutor ("Ohne Milch, bitte.") -> assistida com apoio `tradutor` e pista preenchida (jamais recuperado)
    const rTrad = await processarTurno(p, pedFb('t-fb-0002', 'Ohne Milch, bitte.', {
      ajudasDoTurno: { exposicoes: [{ funcao: 'traduzir', texto: 'Ohne Milch, bitte.' }] },
    }), depsFb(T0 + 60_000))
    const evOhne = rTrad.evidencias.find(e => e.item === 'de.gram.preposicao-ohne-acusativo')!
    expect(evOhne).toMatchObject({ modo: 'assistida', nivel: 'entendido', apoios: ['tradutor'] })
    expect(evOhne.pista).toContain('Ohne Milch')
    const evObj = rTrad.evidencias.find(e => e.item === 'de.can.pedir-comida-e-bebida')!
    expect(evObj).toMatchObject({ modo: 'assistida', apoios: ['tradutor'] })

    // 2) Alternativa de oportunidade ("Schwarz, bitte") gerada pelo tradutor -> assistida (jamais recuperada)
    const rAlt = await processarTurno(p, pedFb('t-fb-0003', 'Schwarz, bitte', {
      ajudasDoTurno: { exposicoes: [{ funcao: 'traduzir', texto: 'Schwarz, bitte' }] },
    }), depsFb(T0 + 120_000))
    expect(rAlt.evidencias.find(e => e.item === 'x:de:schwarz bitte')).toMatchObject({
      modo: 'assistida', nivel: 'entendido', apoios: ['tradutor'],
    })

    // 3) Apenas consulta de ideias em português + jogador escreve sozinho -> recuperação autônoma preservada!
    const rIdeia = await processarTurno(p, pedFb('t-fb-0004', 'Ohne Milch, bitte.', {
      ajudasDoTurno: { exposicoes: [], intencoesConsultadas: ['ideias'] },
    }), depsFb(T0 + DIA_MS))
    expect(rIdeia.evidencias.find(e => e.item === 'de.gram.preposicao-ohne-acusativo')).toMatchObject({
      modo: 'autonoma', nivel: 'recuperado', apoios: [],
    })

    // 4) Objetivo julgado pelo modelo (`resolveu`): com tradutor é assistida; só com ideias é autônoma
    const p2 = partidaVazia()
    const modeloResolve: Modelo = async () => ({
      r: resp({ fala: [{ orig: 'Gerne!', rom: '', pt: 'Com prazer!' }], sentido: 'pediu bebida', resolveu: ['de.can.pedir-comida-e-bebida'] }),
      m: { modelo: 'teste', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })
    await processarTurno(p2, pedFb('t-julg-01', '', { npc: 'hug' }), depsFb(T0, modeloResolve))
    const rJulgTrad = await processarTurno(p2, pedFb('t-julg-02', 'Ich habe Tee bitte', {
      npc: 'hug',
      assuntos: ['de.can.pedir-comida-e-bebida'],
      ajudasDoTurno: { exposicoes: [{ funcao: 'traduzir', texto: 'Ich habe Tee bitte' }] },
    }), depsFb(T0 + 60_000, modeloResolve))
    expect(rJulgTrad.evidencias.find(e => e.item === 'de.can.pedir-comida-e-bebida')).toMatchObject({
      modo: 'assistida', apoios: ['tradutor'], juiz: 'modelo',
    })

    const rJulgIdeia = await processarTurno(p2, pedFb('t-julg-03', 'Ich habe Tee bitte', {
      npc: 'hug',
      assuntos: ['de.can.pedir-comida-e-bebida'],
      ajudasDoTurno: { exposicoes: [], intencoesConsultadas: ['ideias'] },
    }), depsFb(T0 + 120_000, modeloResolve))
    expect(rJulgIdeia.evidencias.find(e => e.item === 'de.can.pedir-comida-e-bebida')).toMatchObject({
      modo: 'autonoma', nivel: 'recuperado', apoios: [], juiz: 'modelo',
    })

    // 5) Revisão de erros: frase corrigida antes NÃO conta como acerto autônomo se veio do tradutor
    const p3 = partidaVazia()
    let respostaAtual = resp({
      correcao: [{
        disse: 'mon mitai desu',
        natural: { orig: 'もんが　みたいです', rom: 'Mon ga mitai desu.', pt: 'Quero ver o portão.' },
        porque: 'たい pede が/を',
        tipo: 'gramatica',
      }],
    })
    const modeloJa: Modelo = async () => ({
      r: structuredClone(respostaAtual),
      m: { modelo: 'teste', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })
    const depsJa = (agora: number) => ({ fichas: FICHAS.kyoto, percurso: PERCURSOS.ja, itens: ITENS_JA, agora, modelo: modeloJa })
    const pedJa = (turno: string, entrada: string, extra: Partial<PedidoTurno> = {}): PedidoTurno => ({
      turno, cidade: 'kyoto', npc: 'haruto', entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '',
      revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [], ...extra,
    })
    await processarTurno(p3, pedJa('t-ja-err1', ''), depsJa(T0))
    await processarTurno(p3, pedJa('t-ja-err2', 'mon mitai desu'), depsJa(T0 + 1000))
    respostaAtual = resp()
    const comTrad = await processarTurno(p3, pedJa('t-ja-err3', 'もんがみたいです', {
      ajudasDoTurno: { exposicoes: [{ funcao: 'traduzir', texto: 'もんがみたいです' }] },
    }), depsJa(T0 + 2 * 3_600_000))
    expect(comTrad.erros.acertou).toHaveLength(0)

    const soComIdeia = await processarTurno(p3, pedJa('t-ja-err4', 'もんがみたいです', {
      ajudasDoTurno: { exposicoes: [], intencoesConsultadas: ['ideias'] },
    }), depsJa(T0 + 3 * 3_600_000))
    expect(soComIdeia.erros.acertou).toHaveLength(1)
  })
})
