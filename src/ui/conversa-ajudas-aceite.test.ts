// Aceite ponta a ponta sem navegador: HTML/controller de UI, conta real, HTTP real e Caderno real.
import { afterEach, expect, it, vi } from 'vitest'
import { subir, MUNDO } from '../../server/teste-api.ts'
import { criarConta } from './conta.ts'
import { criarConversaLivre } from './conversa-livre.ts'
import { renderAjudasHtml, lembrancasDoRegistro } from './conversa-livre-ajudas.ts'
import { criarProgresso } from './progresso.ts'
import { criarRaizDom } from './progresso-teste-dom.ts'
import { curriculoDe } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import { gerarPraticaDeOcorrencia } from '../core/conversa/memoria-ajudas.ts'
import type { Fala, PedidoTurno, ResultadoTurno } from '../core/conversa/tipos.ts'
import type { Level } from '../core/types.ts'
import type { ReconhecedorVoz } from './voz-entrada.ts'

afterEach(() => vi.unstubAllGlobals())
const FOTO: Fala = { orig: '你看我晚上拍的鼓楼照片！好看吧？', rom: 'Nǐ kàn wǒ wǎnshang pāi de Gǔlóu zhàopiàn!', pt: 'Olha a foto da Torre do Tambor que tirei à noite! Bonita, né?' }

it('Xi’an A1/A2 e Freiburg: interface, turnos, fila offline, recarga, Caderno e prática na mesma conta', async () => {
  const novoAparelho = await subir()
  const aparelho = novoAparelho()
  const storage = new Map<string, string>()
  const armazenamento = { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => { storage.set(k, v) } }
  let offline = false
  let perderResposta = false
  const fetchTeste: typeof fetch = async (url, init) => {
    const r = await aparelho.fetch(url, init)
    if (perderResposta && String(url).endsWith('/conversa/turno')) { perderResposta = false; await r.text(); throw new Error('resposta perdida') }
    return r
  }
  const apiBase = '/jogo/api'
  const agora = () => Date.UTC(2026, 11, 7, 11)
  const novaConta = () => criarConta({
    armazenamento, fetch: fetchTeste, apiBase, semRede: () => offline, ponteDados: null,
    vocabLocal: () => ({ v: 1, entries: {} }), aoVocabDaConta: () => {}, agora,
  })
  let conta = novaConta()
  expect(await conta.conectar()).toBe(true)
  let seq = 0
  const respostas: ResultadoTurno[] = []
  let mic: ReconhecedorVoz | undefined
  const sessao = (cidade: string, npc: string, nivel: Level, ultimaFala: Fala) => {
    const ficha = MUNDO.fichas[cidade][npc], lang = ficha.lang
    const itens = MUNDO.itens[lang]
    const cl = criarConversaLivre({
      conta, fichas: MUNDO.fichas[cidade], percurso: MUNDO.percursos[lang], itens, nivel: () => nivel,
      hora: () => 20, tJogo: agora, dinheiro: () => 300, missao: () => 'Foto na Torre do Tambor', revisar: () => [],
      aoResultado: () => {}, aoFechar: () => {}, armazenamento, fetch: fetchTeste, apiBase, semRede: () => offline, ponteDados: null, fabricaVoz: null,
    })
    const campo = { value: '', selectionStart: 0, selectionEnd: 0, focus() {}, setSelectionRange(a: number, b: number) { this.selectionStart = a; this.selectionEnd = b } }
    let envio: Promise<ResultadoTurno> | undefined
    const enviar = (entrada: string) => {
      const conclusao = aj.concluirTurno(entrada)
      const p: PedidoTurno = { ...conclusao, cidade, npc, nivel, entrada, hora: 20, tJogo: agora(), dinheiro: 300, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [] }
      envio = cl.turno(p).then(r => { respostas.push(r); return r })
      return envio
    }
    const aj = cl.criarAjudas({
      ficha, campo,
      contexto: () => ({ conversa: 'c-aceite-' + cidade, cena: 'foto-torre', ultimaFala, historico: [], sugestoes: [],
        lembrancas: lembrancasDoRegistro(conta.partida().registro.evidencias, lang, id => MUNDO.fichas[cidade][id]?.nome) }),
      enviar: t => { void enviar(t) }, agora, novoTurno: () => 't-aceite-' + (++seq),
      fabricaVoz: () => (mic = { lang: '', interimResults: false, onresult: null, onerror: null, onend: null, start() {}, stop() {} }),
    })
    const html = () => renderAjudasHtml(aj.estado(), { lang, nome: ficha.nome, rascunho: campo.value })
    return { aj, campo, html, enviar, envio: () => envio }
  }
  const a = sessao('xian', 'xiaoyun', 'A1', FOTO)
  a.aj.abrirPainel()
  expect(a.html()).toContain('Me dá uma ideia')
  await a.aj.acionar('parecido')
  expect(a.aj.estado().resultado?.encontrou).toBe(false)
  await a.aj.acionar('entender')
  expect(a.html()).toContain('Xiǎo Yún')
  await a.aj.acionar('ideias')
  expect(a.aj.estado().resultado?.ideias).toHaveLength(3)
  a.aj.escolherIdeia(0)
  a.campo.value = '我也喜欢 [tirar fotos]'
  await a.aj.acionar('falta_palavra')
  a.aj.inserirPalavra(0)
  expect(a.campo.value).toBe('我也喜欢 拍照')
  expect(a.campo.selectionStart).toBe(7)
  await a.aj.acionar('comeco')
  expect(a.html()).toContain('Tentar continuar')
  expect(a.html()).toContain('Revelar outra pista')
  expect(a.html()).toContain('Mostrar a frase inteira')
  await a.aj.comecoPista()
  await a.aj.comecoInteira()
  await a.aj.acionar('ensaiar')
  a.aj.ensaioGravar()
  mic?.onerror?.({ error: 'not-allowed' })
  expect(a.html()).toContain('Microfone indisponível')
  a.aj.ensaioRepetir()
  expect(respostas).toHaveLength(0)
  a.aj.abrirTradutor()
  const original = 'Eu também gosto de tirar fotos da Torre do Tambor à noite'
  a.aj.definirOriginal(original)
  await a.aj.traduzir()
  expect(a.html()).toContain('pinyin')
  expect(a.aj.estado().tradutor.original).toBe(original)
  await a.aj.definirOrigem('en')
  await a.aj.simplificar()
  expect(a.aj.estado().tradutor.simplificada).toBe(true)
  expect(respostas).toHaveLength(0)
  a.aj.editarPrevia('我也喜欢拍照')
  perderResposta = true
  a.aj.enviarTraducao()
  const r = await a.envio()
  expect(r?.repetido).toBe(true)
  expect(r?.resposta.fala.length).toBeGreaterThan(0)
  expect(r?.evidencias.every(e => conta.partida().registro.evidencias.some(x => x.id === e.id))).toBe(true)
  expect(r?.evidencias.filter(e => e.iniciativa === 'jogador').every(e => e.modo !== 'autonoma')).toBe(true)
  // Um segundo turno sem ajuda estabelece o denominador real.
  await a.enviar('你好')
  // Um histórico real nasce de outro morador, não de uma fixture de memória.
  const laoma = sessao('xian', 'laoma', 'A1', FOTO)
  await laoma.enviar('请问，去车站怎么走？')
  const a2 = sessao('xian', 'xiaoyun', 'A2', FOTO)
  a2.campo.value = '请问，去车站怎么走？'
  await a2.aj.acionar('parecido')
  expect(a2.aj.estado().resultado?.encontrou).toBe(true)
  expect(a2.html()).toContain('Lǎo Mǎ')
  await a2.enviar('你好')
  a2.aj.abrirTradutor()
  a2.aj.definirOriginal('Eu também gosto de tirar fotos')
  await a2.aj.traduzir()
  a2.aj.descartarTraducao()
  a2.aj.abandonar()
  const de = sessao('freiburg', 'nico', 'A1', { orig: 'Mit Milch oder ohne?', rom: '', pt: 'Com leite ou sem?' })
  offline = true
  await de.aj.acionar('ideias')
  await de.enviar('Ohne Milch, bitte')
  expect(conta.pendentes()).toBeGreaterThan(0)
  offline = false
  expect(await conta.sincronizar()).toBe(true)
  expect(await conta.carregarAjudas()).toBe(true)
  const antes = conta.estatisticasAjudas()
  expect(antes).toMatchObject({ usosEfetivos: 15, aberturasPainel: 3, falhas: 2, consultasIntencao: 4, exposicoesForma: 11 })
  expect(antes.porSubacao.ensaio_repetir).toBe(2)
  expect(antes.porSubacao.ensaio_gravar ?? 0).toBe(0)
  expect(antes.porFuncao.falta_palavra).toMatchObject({ usos: 1, turnosDistintos: 1, percentualSobreElegiveis: 20 })
  expect(antes.turnosElegiveis).toBe(5)
  expect(antes.turnosAssistidos).toBe(3)
  expect(antes.percentualTurnosAssistidos).toBe(60)
  expect(conta.estatisticasAjudas({ lang: 'zh', nivel: 'A1' })).toMatchObject({ turnosElegiveis: 3, turnosAssistidos: 1, percentualTurnosAssistidos: 33.3 })
  expect(conta.estatisticasAjudas({ lang: 'zh', nivel: 'A2' })).toMatchObject({ turnosElegiveis: 1, turnosAssistidos: 1 })
  expect(conta.estatisticasAjudas({ lang: 'de' })).toMatchObject({ turnosElegiveis: 1, turnosAssistidos: 1, percentualTurnosAssistidos: 100 })
  const memoria = conta.memoriaAjudas()
  await aparelho('POST', '/conta/ajudas', { eventos: memoria.eventos, turnosElegiveis: memoria.turnosElegiveis })
  await aparelho('POST', '/conta/ajudas', { eventos: memoria.eventos, turnosElegiveis: memoria.turnosElegiveis })
  conta = novaConta()
  expect(await conta.conectar()).toBe(true)
  expect(await conta.carregarAjudas()).toBe(true)
  expect(conta.estatisticasAjudas()).toEqual(antes)
  const outro = novoAparelho()
  await outro('POST', '/conta', {})
  expect((await outro('GET', '/conta/ajudas')).corpo.memoria.eventos).toEqual([])
  // O Caderno real abre o evento que veio do chat via HTTP, não uma massa fabricada.
  vi.stubGlobal('document', { activeElement: null })
  vi.stubGlobal('CSS', { escape: (s: string) => s })
  const dom = criarRaizDom()
  const pg = criarProgresso({ raiz: dom.raiz, conta, lang: () => 'zh', nomeIdioma: () => 'mandarim', curriculo: () => curriculoDe('zh'),
    city: () => world.cities.xian.content, fichas: () => MUNDO.fichas.xian, nivel: () => 'A1', vencidas: () => [],
    agora: () => agora() + 100000, aoPraticar: () => {} })
  pg.abrir('ajudas')
  const ev = conta.memoriaAjudas().eventos.find(e => e.funcao === 'falta_palavra')!
  dom.clicar({ ir: 'ocorrencia-ajuda', id: ev.id })
  expect(dom.slots.corpo.innerHTML).toContain('data-ocorrencia-id="' + ev.id + '"')
  expect(dom.slots.corpo.innerHTML).toContain('拍照')
  dom.clicar({ acao: 'praticar-ajuda', id: ev.id })
  const sit = gerarPraticaDeOcorrencia(ev, { itens: MUNDO.itens.zh, city: world.cities.xian.content, fichas: MUNDO.fichas.xian, nivel: 'A1', nomeIdioma: 'mandarim' })
  expect(sit.npc).not.toBe('xiaoyun')
  dom.enviarPratica(sit.aceitas[0].orig)
  expect(dom.slots.retorno.innerHTML).toContain('Saiu de você, sem ajuda.')
  await conta.sincronizar()
  expect(await conta.sincronizar()).toBe(true)
  pg.voltar()
  expect(dom.slots.corpo.innerHTML).toContain('Recuperação independente posterior confirmada')
  console.info('Aceite #734 recortes:', JSON.stringify({
    total: antes.turnosElegiveis, assistidos: antes.turnosAssistidos, pct: antes.percentualTurnosAssistidos,
    usos: antes.usosEfetivos, falhas: antes.falhas, aberturas: antes.aberturasPainel,
    intentos: antes.consultasIntencao, exposicoes: antes.exposicoesForma,
    producoes: antes.producoesAssistidas, recuperacoesAntes: antes.recuperacoesIndependentesPosteriores,
    recuperacoesDepois: conta.estatisticasAjudas().recuperacoesIndependentesPosteriores,
  }))
})
