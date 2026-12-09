import { describe, expect, it } from 'vitest'
import { FICHAS_KYOTO, PERCURSO_JA } from '../../content/conversa/kyoto.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { normalizarJa, romajiParaKana } from './escrita.ts'
import { respostaLocal } from './local.ts'
import { acharItens, boatosDentroDoMundo, lembrancasPertinentes, memoriaVazia, observarTurno, registroVazio, repertorio, unidadeAtual, validarAcao, dispensarPorNivel, aplicarMemoria } from './motor.ts'
import { contextoCurto, sistemaEstavel } from './prompt.ts'
import { lerResposta } from './resposta.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('ja')!.itens
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'そうですか。', rom: 'Sō desu ka.', pt: 'É mesmo?' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'ferramentas', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'kyoto', npc: 'haruto', entrada, nivel: 'A1', hora: 10, tJogo: Date.UTC(2026, 11, 7, 10), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [], ...over })
const deps = (modelo: Modelo, agora = 1_800_000_000_000) => ({ fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS, agora, modelo })

describe('escrita: o jogador pode escrever em kana, romaji ou português', () => {
  it('romaji vira kana (Hepburn, mácron, n, consoante dobrada)', () => {
    expect(romajiParaKana('kore wa nan desu ka')).toBe('これ わ なん です か')
    expect(normalizarJa('Arigatō gozaimasu')).toBe(normalizarJa('ありがとうございます'))
    expect(romajiParaKana('kitte')).toBe('きって')
  })
  it('acha os mesmos itens em escrita nativa e em romaji', () => {
    expect(acharItens('ja', ITENS, 'これは何ですか？')).toEqual(expect.arrayContaining(['ja.lex.これ', 'ja.gram.wa-nan-desu-ka']))
    expect(acharItens('ja', ITENS, 'kore wa nan desu ka?')).toEqual(expect.arrayContaining(['ja.lex.これ', 'ja.gram.wa-nan-desu-ka']))
    expect(acharItens('ja', ITENS, 'o que é isso?')).toEqual([])
  })
})

describe('evidência: exposição, resposta assistida e recuperação autônoma ficam separadas', () => {
  const base = { lang: 'ja', itens: ITENS, conversa: 'c1', npc: 'haruto', assunto: 'ferramentas', t: 1, camadas: { rom: true, pt: true }, entendeu: true, emPortugues: false, falasNovas: [] }
  it('usar a sugestão aberta é assistida; ecoar a fala do morador também; sozinho é recuperado', () => {
    const reg = registroVazio()
    const sug = observarTurno(reg, { ...base, entrada: 'これは何ですか', falasAnteriores: [], sugestoesMostradas: [{ orig: 'これは何ですか', rom: '', pt: '' }] })
    expect(sug.filter(e => e.iniciativa === 'jogador').every(e => e.modo === 'assistida' && e.apoios.includes('sugestao'))).toBe(true)
    const eco = observarTurno(reg, { ...base, entrada: 'かんな！', falasAnteriores: [{ orig: 'これはかんなです。', rom: '', pt: '' }], sugestoesMostradas: [] })
    expect(eco.find(e => e.item === 'ja.lex.かんな')).toMatchObject({ modo: 'assistida', apoios: ['eco'] })
    const so = observarTurno(reg, { ...base, entrada: 'kore wa nan desu ka', falasAnteriores: [], sugestoesMostradas: [] })
    expect(so.find(e => e.item === 'ja.gram.wa-nan-desu-ka')).toMatchObject({ modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador' })
  })
  it('recuperado de novo com outro morador vira reutilizado', () => {
    const reg = registroVazio()
    reg.evidencias.push(...observarTurno(reg, { ...base, entrada: 'こんにちは', falasAnteriores: [], sugestoesMostradas: [] }))
    const outra = observarTurno(reg, { ...base, npc: 'tanaka', entrada: 'こんにちは！', falasAnteriores: [], sugestoesMostradas: [] })
    expect(outra.find(e => e.item === 'ja.lex.こんにちは')?.nivel).toBe('reutilizado')
  })
  it('entender a fala anterior conta como entendido, com os apoios que estavam à vista', () => {
    const evs = observarTurno(registroVazio(), { ...base, entrada: 'すごい！', falasAnteriores: [{ orig: 'これはかんなです。', rom: '', pt: '' }], sugestoesMostradas: [] })
    expect(evs.find(e => e.item === 'ja.lex.かんな' && e.iniciativa === 'npc')).toMatchObject({ nivel: 'entendido', apoios: ['traducao', 'romanizacao'] })
  })
})

describe('repertório e percurso', () => {
  it('A1 recém-chegado e A1 depois de vinte horas falam diferente', () => {
    const novo = repertorio(registroVazio(), ITENS, 'ja', 'A1')
    expect(novo.estagio).toBe('recem-chegado')
    const reg = registroVazio()
    reg.segundos.ja = 20 * 3600
    for (const it of ITENS.filter(i => i.formas?.length).slice(0, 26)) reg.evidencias.push({ item: it.id, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: '', modo: 'autonoma', npc: 'haruto', trecho: '', conversa: '' })
    const solto = repertorio(reg, ITENS, 'ja', 'A1')
    expect(solto.estagio).toBe('a1-solto')
    expect(solto.palavrasPorFala).toBeGreaterThan(novo.palavrasPorFala)
    expect(solto.novidadesPorFala).toBeGreaterThan(novo.novidadesPorFala)
  })
  it('perfil A1 novo começa no primeiro encontro; quem já usou os alvos segue; A2 começa no A2', () => {
    const reg = registroVazio()
    expect(unidadeAtual(PERCURSO_JA, reg, 'A1')?.id).toBe('ja-a1-01')
    for (const id of ['ja.lex.こんにちは', 'ja.can.agradecer-e-desculpar']) reg.evidencias.push({ item: id, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: '', modo: 'autonoma', npc: 'haruto', trecho: '', conversa: '' })
    expect(unidadeAtual(PERCURSO_JA, reg, 'A1')?.id).toBe('ja-a1-02')
    const a2 = registroVazio()
    dispensarPorNivel(PERCURSO_JA, a2, 'A2')
    expect(unidadeAtual(PERCURSO_JA, a2, 'A2')?.id).toBe('ja-a2-01')
    expect(a2.evidencias).toEqual([])
  })
})

describe('prompt: ficha estável em cache, contexto curto separado', () => {
  it('o prefixo não muda com hora, memória ou jogador', () => {
    const a = sistemaEstavel(FICHAS_KYOTO.haruto)
    expect(a).toBe(sistemaEstavel(FICHAS_KYOTO.haruto))
    expect(a.length).toBeGreaterThan(2500) // ≥ 512 tokens: o cache do Haiku 5.5 vale
    expect(a).not.toMatch(/Hora agora|visitas:/) // nada dinâmico no prefixo
    const p = partidaVazia()
    const c = montarContexto(p, FICHAS_KYOTO.haruto, ped('t-aaaaaaaa', ''), { fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS })
    expect(contextoCurto(c).length).toBeLessThan(1500)
  })
  it('contexto diz há quanto tempo foi a última conversa', async () => {
    const { tempoDesde } = await import('./turno.ts')
    const h = 3_600_000
    expect(tempoDesde(0, 10 * h)).toBe('')
    expect(tempoDesde(1000, 1000 + 5 * h)).toBe('hoje mais cedo')
    expect(tempoDesde(1000, 1000 + 24 * h)).toBe('ontem')
    expect(tempoDesde(1000, 1000 + 72 * h)).toBe('há 3 dias')
  })
  it('lê JSON do modelo e descarta o que não serve', () => {
    expect(lerResposta('lixo')).toBeNull()
    const r = lerResposta('```json\n{"fala":[{"orig":"はい","rom":"hai","pt":"sim"}],"acao":"roubar","lembrar":[{"tipo":"contou","texto":"gosta de ipê","importancia":5}]}\n```')
    expect(r?.acao).toBe('nenhuma')
    expect(r?.lembrar[0]).toMatchObject({ importancia: 2, privada: false })
  })
})

describe('memória da relação', () => {
  it('corrigir um fato atualiza a lembrança; promessa abre e cumpre; teto não apaga promessa aberta', () => {
    const m = memoriaVazia()
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador é de São Paulo', importancia: 2, privada: false, quem: '', corrige: '' }, { tipo: 'prometeu', texto: 'Haruto vai mostrar a plaina antiga do mestre', importancia: 3, privada: false, quem: 'npc', corrige: '' }] }), { t: 1, tJogo: 1 })
    const sp = m.lembrancas.find(l => l.texto.includes('São Paulo'))!
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador é de Salvador', importancia: 2, privada: false, quem: '', corrige: sp.id }] }), { t: 2, tJogo: 2 })
    expect(m.lembrancas.filter(l => l.tipo === 'contou').map(l => l.texto)).toEqual(['o jogador é de Salvador'])
    const prom = m.lembrancas.find(l => l.tipo === 'prometeu')!
    expect(prom).toMatchObject({ quem: 'npc', estado: 'aberta' })
    for (let i = 0; i < 60; i++) aplicarMemoria(m, resp({ lembrar: [{ tipo: 'presenciou', texto: `detalhe ${i}`, importancia: 1, privada: false, quem: '', corrige: '' }] }), { t: 10 + i, tJogo: 10 })
    expect(m.lembrancas.some(l => l.id === prom.id)).toBe(true)
    aplicarMemoria(m, resp({ cumpridas: [prom.id] }), { t: 100, tJogo: 100 })
    expect(m.lembrancas.find(l => l.id === prom.id)?.estado).toBe('cumprida')
  })
  it('lembrança mencionada há pouco cede lugar; assunto puxado agora sobe', () => {
    const m = memoriaVazia()
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador tem um cachorro chamado Bento', importancia: 1, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador trabalha como médico', importancia: 2, privada: false, quem: '', corrige: '' }] }), { t: 1, tJogo: 1 })
    m.turnos += 10
    const top = lembrancasPertinentes(m.lembrancas, 'meu cachorro Bento', '', m.turnos, 1)
    expect(top[0].texto).toContain('Bento')
  })
  it('mandarim: a palavra chinesa segmentada puxa a lembrança certa (o bloco inteiro não casava)', () => {
    const m = memoriaVazia()
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador pediu 羊肉泡馍 no balcão do Lǎo Mǎ', importancia: 1, privada: false, quem: '', corrige: '' }] }), { t: 1, tJogo: 1 })
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador tem um cachorro chamado Bento', importancia: 1, privada: false, quem: '', corrige: '' }] }), { t: 2, tJogo: 2 })
    m.turnos += 10
    const top = lembrancasPertinentes(m.lembrancas, '我要一个羊肉泡馍', '', m.turnos, 1, 'zh')
    expect(top[0].texto).toContain('羊肉泡馍')
  })
  it('outro morador só sabe o que não é privado e chegou pelo encontro do dia', () => {
    const m = memoriaVazia()
    const dez = Date.UTC(2026, 11, 7, 10)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador se chama Caio', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador está com saudade da mãe', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: dez })
    expect(boatosDentroDoMundo({ nome: 'Haruto', memoria: m, horaEncontro: 15 }, dez + 3_600_000, 11)).toEqual([])
    const depois = boatosDentroDoMundo({ nome: 'Haruto', memoria: m, horaEncontro: 15 }, dez + 7 * 3_600_000, 17)
    expect(depois.map(b => b.texto)).toEqual(['o jogador se chama Caio'])
    expect(depois[0]).toMatchObject({ tipo: 'ouviu', fonte: 'Haruto' })
  })
})

describe('turno no servidor', () => {
  it('repetir o mesmo turno devolve o mesmo resultado e não grava de novo', async () => {
    const p = partidaVazia()
    let chamadas = 0
    const modelo: Modelo = async () => { chamadas++; return { r: resp({ fala: [{ orig: 'これはかんなです。', rom: 'Kore wa kanna desu.', pt: 'Isto é uma plaina.' }] }), m: { modelo: 'x', latenciaMs: 1, entrada: 10, saida: 5, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.000004, origem: 'api' } } }
    await processarTurno(p, ped('t-abrir0001', ''), deps(modelo))
    const a = await processarTurno(p, ped('t-turno0001', 'kore wa nan desu ka'), deps(modelo))
    const n = p.registro.evidencias.length
    const b = await processarTurno(p, ped('t-turno0001', 'kore wa nan desu ka'), deps(modelo))
    expect(b.repetido).toBe(true)
    expect(b.resposta).toEqual(a.resposta)
    expect(p.registro.evidencias.length).toBe(n)
    expect(chamadas).toBe(2)
  })
  it('sem API, o modo local responde e registra; a venda só sai com pedido na fala', async () => {
    const p = partidaVazia()
    const semApi: Modelo = async () => null
    const r1 = await processarTurno(p, ped('t-local0001', 'konnichiwa'), deps(semApi))
    expect(r1.metricas.origem).toBe('local')
    expect(r1.resposta.fala.length).toBeGreaterThan(0)
    const oferta = resp({ acao: 'oferecer_item', item: 'dango' })
    expect(validarAcao(FICHAS_KYOTO.tanaka, oferta, [], 1000)).toBeNull()
    expect(validarAcao(FICHAS_KYOTO.tanaka, oferta, ['ja.can.pedir-comida'], 1000)).toMatchObject({ item: 'dango' })
    expect(validarAcao(FICHAS_KYOTO.tanaka, oferta, ['ja.can.pedir-comida'], 10)).toBeNull()
  })
  it('a segunda visita não é primeiro encontro e traz as lembranças', async () => {
    const p = partidaVazia()
    const modelo: Modelo = async () => ({ r: resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador se chama Caio', importancia: 3, privada: false, quem: '', corrige: '' }] }), m: { modelo: 'x', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    await processarTurno(p, ped('t-v1abrir01', ''), deps(modelo))
    await processarTurno(p, ped('t-v1turno01', 'watashi wa Caio desu'), deps(modelo))
    await processarTurno(p, ped('t-v2abrir01', ''), deps(async () => null, 1_800_100_000_000))
    const c = montarContexto(p, FICHAS_KYOTO.haruto, ped('t-x0000001', ''), { fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS })
    expect(c.relacao.primeiraVez).toBe(false)
    expect(c.lembrancas.map(l => l.texto)).toContain('o jogador se chama Caio')
    expect(relacao(p, 'kyoto', 'haruto').visitas).toBe(2)
  })
  it('modo local: "como se diz" e objeto à vista ensinam a palavra', () => {
    const r = respostaLocal({ ficha: FICHAS_KYOTO.haruto, memoria: memoriaVazia(), entrada: 'o que é a plaina?', turno: 0, sugestoes: [], itens: ITENS })
    expect(r.ensino[0]?.orig).toContain('かんな')
  })
})

describe('currículo oficial: unidades e vendas só citam ids que existem', () => {
  it('alvos, requisitos, can e exige estão no currículo de japonês', () => {
    const ids = new Set(ITENS.map(i => i.id))
    const citados = [...PERCURSO_JA.unidades.flatMap(u => [...u.alvos, ...u.requer, ...u.can]), ...Object.values(FICHAS_KYOTO).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
  })
  it('partícula solta não vira evidência; pedido de dango em romaji casa', () => {
    expect(acharItens('ja', ITENS, 'の')).toEqual([])
    expect(acharItens('ja', ITENS, 'dango wo kudasai')).toEqual(expect.arrayContaining(['ja.lex.だんご', 'ja.can.pedir-comida']))
    expect(acharItens('ja', ITENS, 'だんごをください')).toEqual(expect.arrayContaining(['ja.can.pedir-comida']))
  })
})

describe('caderno: registro contra o currículo', () => {
  it('mostra fonte, evidência, lacuna, viagem e prova', async () => {
    const { caderno } = await import('./caderno.ts')
    const p = partidaVazia()
    await processarTurno(p, ped('t-cad00001', ''), deps(async () => null))
    await processarTurno(p, ped('t-cad00002', 'konnichiwa'), deps(async () => null))
    await processarTurno(p, ped('t-cad00003', 'hajimemashite, watashi wa Caio desu'), deps(async () => null))
    const c = caderno(p.registro, ITENS, 'ja', PERCURSO_JA)
    const oi = c.itens.find(i => i.id === 'ja.lex.こんにちは')!
    expect(oi.fontes[0]).toMatch(/irodori-a1 · Lesson 1/)
    expect(oi.assistida).toBeGreaterThan(0) // repetiu o "こんにちは" do Haruto: conta como assistida
    expect(c.itens.find(i => i.id === 'ja.can.apresentar-se')!.autonoma).toBeGreaterThan(0)
    expect(c.lacunas.map(l => l.id)).toContain('ja.lex.こんにちは')
    expect(c.unidades[0]).toMatchObject({ id: 'ja-a1-01', estado: 'em curso' })
    expect(c.prova.some(s => s.exame === 'JLPT N5')).toBe(true)
    expect(c.foraDoChat.map(f => f.id)).toContain('ja.hab.escuta-sem-legenda')
    expect(c.viagem.total).toBeGreaterThan(5)
  })
})

describe("Xi'an e Cairo: exemplos com ids reais do currículo", () => {
  it('unidade e venda de zh e arz citam itens que existem; normalização aceita pinyin e hanzi', async () => {
    const { FICHAS, PERCURSOS } = await import('../../content/conversa/index.ts')
    for (const [lang, cidade] of [['zh', 'xian'], ['arz', 'cairo']] as const) {
      const ids = new Set(curriculoDe(lang)!.itens.map(i => i.id))
      const citados = [...PERCURSOS[lang].unidades.flatMap(u => [...u.alvos, ...u.requer, ...u.can]), ...Object.values(FICHAS[cidade]).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
      expect(citados.filter(id => !ids.has(id))).toEqual([])
      expect(sistemaEstavel(Object.values(FICHAS[cidade])[0]).length).toBeGreaterThan(2000)
    }
    const zh = curriculoDe('zh')!.itens
    expect(acharItens('zh', zh, '你好')).toContain('zh.can.cumprimentar')
    expect(acharItens('zh', zh, 'ni hao')).toContain('zh.can.cumprimentar')
    expect(acharItens('arz', curriculoDe('arz')!.itens, 'صباح الخير')).toContain('arz.can.cumprimentar')
  })
  it('a venda na conversa cobra o mesmo que a cena (paomo 300) e o prompt não chama a moeda de Xi\'an de iene', async () => {
    const { FICHAS } = await import('../../content/conversa/index.ts')
    const { PAOMO } = await import('../../content/xian-paomo.ts')
    const cena = PAOMO.A1.laoma_pago.choices.find(c => c.ok && !c.info)!
    expect(FICHAS.xian.laoma.oferece![0]).toMatchObject({ item: 'paomo', preco: cena.cost })
    const zh = sistemaEstavel(FICHAS.xian.laoma)
    expect(zh).toContain('300 moedas do jogo')
    expect(zh).not.toContain('ienes')
    expect(sistemaEstavel(FICHAS_KYOTO.tanaka)).toContain('ienes') // Kyoto não muda
  })
})

describe('demo real de 07/12: falsos positivos que apareceram', () => {
  it('"kara kimashita" não vira kara-motivo nem estação preferida; "nan desu ka" não é んです; romaji não prova katakana', () => {
    const a = acharItens('ja', ITENS, 'hajimemashite. watashi wa Caio desu. Burajiru kara kimashita')
    expect(a).toContain('ja.gram.kara-kimashita')
    expect(a).not.toContain('ja.gram.kara-motivo')
    expect(a).not.toContain('ja.gram.kara-made-tempo')
    expect(a).not.toContain('ja.can.dizer-estacao-preferida')
    expect(a).not.toContain('ja.esc.katakana')
    const b = acharItens('ja', ITENS, 'kore wa nan desu ka?')
    expect(b).not.toContain('ja.gram.n-desu-explicar')
    expect(b).not.toContain('ja.gram.kore-ikura')
    expect(b).toContain('ja.gram.wa-nan-desu-ka')
    expect(acharItens('ja', ITENS, 'ブラジルから来ました')).toContain('ja.esc.katakana')
    expect(acharItens('ja', ITENS, 'いきたいんです')).toContain('ja.gram.n-desu-explicar')
  })
  it('a primeira visita continua primeira depois do primeiro turno', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-pv000001', ''), deps(async () => null))
    await processarTurno(p, ped('t-pv000002', 'konnichiwa'), deps(async () => null))
    const c = montarContexto(p, FICHAS_KYOTO.haruto, ped('t-pv000003', 'sugoi'), { fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS })
    expect(c.relacao.primeiraVez).toBe(true)
  })
})

describe('erros viram revisão (estilo Duolingo)', () => {
  const corr = (disse: string, orig: string) => resp({ correcao: [{ disse, natural: { orig, rom: '', pt: 'quero ver o portão' }, porque: 'たい pede が/を, e みたい é "parece"', tipo: 'gramatica' }] })
  it('correção vira erro guardado; repetir o erro conta vezes; acertar sozinho depois espaça a revisão', async () => {
    const { errosParaRever, INTERVALOS } = await import('./erros.ts')
    const p = partidaVazia()
    let r = corr('mon mitai desu', 'もんが　みたいです')
    const modelo: Modelo = async () => ({ r, m: { modelo: 'x', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    const t0 = 1_800_000_000_000
    await processarTurno(p, ped('t-er000001', ''), deps(modelo, t0))
    const a = await processarTurno(p, ped('t-er000002', 'mon mitai desu'), deps(modelo, t0 + 1000))
    expect(a.erros.novos[0]).toMatchObject({ vezes: 1, acertos: 0 })
    await processarTurno(p, ped('t-er000003', 'mon mitai'), deps(modelo, t0 + 2000))
    expect(p.registro.erros![0].vezes).toBe(2)
    // contexto do dia seguinte traz o erro para reexpor
    expect(errosParaRever(p.registro, 'ja', t0 + 2 * 3_600_000)).toHaveLength(1)
    const c = montarContexto(p, FICHAS_KYOTO.haruto, ped('t-er000004', ''), { fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS, agora: t0 + 2 * 3_600_000 })
    expect(c.erros[0].natural.orig).toBe('もんが　みたいです')
    expect(contextoCurto(c)).toMatch(/Erros dele para reexpor/)
    r = resp()
    const b = await processarTurno(p, ped('t-er000005', 'もんがみたいです！'), deps(modelo, t0 + 2 * 3_600_000))
    expect(b.erros.acertou).toHaveLength(1)
    expect(p.registro.erros![0]).toMatchObject({ acertos: 1, intervalo: 1 })
    expect(p.registro.erros![0].proxima).toBe(t0 + 2 * 3_600_000 + INTERVALOS[1] * 86_400_000)
  })
  it('acerto em romaji conta (ohayou = ohayō) e correção de frase já certa é descartada', async () => {
    const p = partidaVazia()
    let r = resp({ correcao: [{ disse: 'Burajiru kara kimasu', natural: { orig: 'ブラジルから来ました。', rom: 'Burajiru kara kimashita.', pt: 'Vim do Brasil.' }, porque: 'já veio: passado', tipo: 'gramatica' }] })
    const modelo: Modelo = async () => ({ r: structuredClone(r), m: { modelo: 'x', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    const t0 = 1_800_000_000_000, dia = 86_400_000
    await processarTurno(p, ped('t-er100001', ''), deps(modelo, t0))
    await processarTurno(p, ped('t-er100002', 'Burajiru kara kimasu'), deps(modelo, t0 + 1000))
    expect(p.registro.erros).toHaveLength(1)
    // dia 2: ele diz certo em romaji e o modelo "corrige" mesmo assim (já estava certa): não vira erro, vira acerto
    r = resp({ correcao: [{ disse: 'Burajiru kara kimashita.', natural: { orig: 'ブラジルから来ました。', rom: 'Burajiru kara kimashita.', pt: 'Vim do Brasil.' }, porque: 'já estava certa', tipo: 'gramatica' }] })
    const b = await processarTurno(p, ped('t-er100003', 'Burajiru kara kimashita. watashi wa isha desu'), deps(modelo, t0 + dia))
    expect(b.resposta.correcao).toHaveLength(0)
    expect(b.erros.novos).toHaveLength(0)
    expect(b.erros.acertou).toHaveLength(1)
    expect(p.registro.erros![0]).toMatchObject({ vezes: 1, acertos: 1, intervalo: 1 })
  })
  it('correção de duas frases fecha quando ele acerta só a frase que tinha errado', async () => {
    const p = partidaVazia()
    let r = resp({ correcao: [{ disse: 'watashi wa Caio desu. Burajiru kara kimasu', natural: { orig: 'カイオです。ブラジルから来ました。', rom: 'Kaio desu. Burajiru kara kimashita.', pt: '' }, porque: 'passado', tipo: 'gramatica' }] })
    const modelo: Modelo = async () => ({ r: structuredClone(r), m: { modelo: 'x', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    const t0 = 1_800_000_000_000
    await processarTurno(p, ped('t-er200001', ''), deps(modelo, t0))
    await processarTurno(p, ped('t-er200002', 'watashi wa Caio desu. Burajiru kara kimasu'), deps(modelo, t0 + 1000))
    r = resp()
    const b = await processarTurno(p, ped('t-er200003', 'Burajiru kara kimashita'), deps(modelo, t0 + 86_400_000))
    expect(b.erros.acertou).toHaveLength(1)
  })
  it('lerResposta aceita a correção e descarta a malformada', () => {
    const r = lerResposta(JSON.stringify({ fala: [{ orig: 'はい', rom: 'hai', pt: 'sim' }], correcao: [{ disse: 'x', natural: { orig: 'y', rom: 'y', pt: 'y' }, porque: 'p', tipo: 'gramatica' }, { disse: 'z' }] }))!
    expect(r.correcao).toHaveLength(1)
  })
})

describe('#789: casamento de formas em mandarim, pedido local não latino e resolveu na venda', () => {
  it('acharItens em zh casa formas nativas de 2 hanzi com … sem quebrar partículas/gramática de zh e ja', () => {
    const zh = curriculoDe('zh')!.itens
    expect(acharItens('zh', zh, '我要这个')).toContain('zh.can.pedir-comida')
    expect(acharItens('zh', zh, '我要一碗泡馍')).toContain('zh.can.pedir-comida')
    expect(acharItens('zh', zh, '我叫卡伊奥')).toContain('zh.can.apresentar-se')
    // zh.gram.* curtas, formas de 1 hanzi (…块, …里) e fragmentos curtos de pinyin (kuai) continuam bloqueados.
    expect(acharItens('zh', zh, '我叫卡伊奥')).not.toContain('zh.gram.jiao-nome')
    expect(acharItens('zh', zh, '不要辣的')).not.toContain('zh.gram.bu-negacao')
    expect(acharItens('zh', zh, '二十块')).not.toContain('zh.can.perguntar-preco')
    expect(acharItens('zh', zh, 'ershi kuai')).not.toContain('zh.can.perguntar-preco')
    expect(acharItens('zh', zh, '家里')).not.toContain('zh.can.localizar-coisas')
    // Japonês continua com piso 3 em formas com 〜.
    expect(acharItens('ja', ITENS, 'さむいから')).not.toContain('ja.gram.kara-motivo')
  })

  it('respostaLocal e processarTurno confirmam venda citando o item em zh e ja e propõem venda em arz', async () => {
    const { FICHAS, PERCURSOS } = await import('../../content/conversa/index.ts')
    const itensZh = curriculoDe('zh')!.itens
    const itensArz = curriculoDe('arz')!.itens
    const semApi: Modelo = async () => null

    // Mandarim (Lǎo Mǎ): hanzi, pinyin e pedido com cortesia confirmam venda (300) sem cair em 这是泡馍。
    for (const [i, frase] of ['我要一碗泡馍', '我要这个', 'wo yao yi wan paomo', '我要一碗泡馍，谢谢', '来一碗泡馍', '来一个', '给我一碗泡馍', '一碗泡馍', 'wǒ yào yì wǎn pàomó', 'lai yige paomo'].entries()) {
      const loc = respostaLocal({ ficha: FICHAS.xian.laoma, memoria: memoriaVazia(), entrada: frase, turno: 0, sugestoes: [], itens: itensZh })
      expect(loc, `zh local: ${frase}`).toMatchObject({ acao: 'oferecer_item', item: 'paomo' })
      expect(loc.fala[0].orig, `zh fala: ${frase}`).not.toBe('这是泡馍。')
    }
    for (const [i, frase] of ['我要一碗泡馍', '我要这个', 'wo yao yi wan paomo', '我要一碗泡馍，谢谢'].entries()) {
      const r = await processarTurno(
        partidaVazia(),
        ped(`t-789-zh-${i}`, frase, { cidade: 'xian', npc: 'laoma', dinheiro: 500 }),
        { fichas: FICHAS.xian, percurso: PERCURSOS.zh, itens: itensZh, agora: 1_800_000_000_000, modelo: semApi },
      )
      expect(r.venda, `zh turno: ${frase}`).toEqual({ item: 'paomo', preco: 300, pt: 'tigela de 羊肉泡馍' })
    }
    // Tom contraditório em pinyin respeita pinyinCompativel (não vira venda indevida).
    expect(respostaLocal({ ficha: FICHAS.xian.laoma, memoria: memoriaVazia(), entrada: 'wō yāo pàomó', turno: 0, sugestoes: [], itens: itensZh }).acao).toBe('nenhuma')

    // Japonês (Tanaka-san): kana, kanji, romaji e cortesia confirmam venda (200) sem cair em だんごです。
    for (const [i, frase] of ['だんごをください', 'dango o kudasai', 'だんご、おねがいします', 'だんごをください、ありがとう', 'だんごを下さい', '団子をお願いします', 'だんごがほしい', 'だんごをひとつ'].entries()) {
      const loc = respostaLocal({ ficha: FICHAS_KYOTO.tanaka, memoria: memoriaVazia(), entrada: frase, turno: 0, sugestoes: [], itens: ITENS })
      expect(loc, `ja local: ${frase}`).toMatchObject({ acao: 'oferecer_item', item: 'dango' })
      expect(loc.fala[0].orig, `ja fala: ${frase}`).not.toBe('だんごです。')
      const r = await processarTurno(
        partidaVazia(),
        ped(`t-789-ja-${i}`, frase, { npc: 'tanaka', dinheiro: 500 }),
        deps(semApi),
      )
      expect(r.venda, `ja turno: ${frase}`).toEqual({ item: 'dango', preco: 200, pt: 'dango' })
    }

    // Árabe egípcio (ʿAmm Sayyid): árabe e transliteração propõem oferecer_item sem cair em ده شاي.
    for (const frase of ['عايز شاي', 'شاي لو سمحت', 'عايز شاي، شكرا', 'عايزة شاي', 'ممكن شاي', 'واحد شاي', 'كوباية شاي', '3ayiz shai', 'shai law sama7t', 'wahed shai', 'kobbaya shai', 'عايز']) {
      const loc = respostaLocal({ ficha: FICHAS.cairo.sayyid, memoria: memoriaVazia(), entrada: frase, turno: 0, sugestoes: [], itens: itensArz })
      expect(loc, `arz local: ${frase}`).toMatchObject({ acao: 'oferecer_item', item: 'shai' })
      expect(loc.fala[0].orig, `arz fala: ${frase}`).not.toBe('ده شاي.')
    }
  })

  it('negações e perguntas continuam sem venda em zh, arz e ja; item isolado ensina o objeto', async () => {
    const { FICHAS, PERCURSOS } = await import('../../content/conversa/index.ts')
    const itensZh = curriculoDe('zh')!.itens
    const itensArz = curriculoDe('arz')!.itens
    const semApi: Modelo = async () => null

    const casos: Array<{ lang: 'zh' | 'arz' | 'ja'; cidade: string; npc: string; frase: string; ensina?: string }> = [
      { lang: 'zh', cidade: 'xian', npc: 'laoma', frase: '不要辣的' },
      { lang: 'zh', cidade: 'xian', npc: 'laoma', frase: '不要辣子' },
      { lang: 'zh', cidade: 'xian', npc: 'laoma', frase: 'bù yào làzi' },
      { lang: 'zh', cidade: 'xian', npc: 'laoma', frase: '你要泡馍吗？' },
      { lang: 'zh', cidade: 'xian', npc: 'laoma', frase: '泡馍是什么？', ensina: '这是泡馍。' },
      { lang: 'zh', cidade: 'xian', npc: 'laoma', frase: '泡馍多少钱？', ensina: '这是泡馍。' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', frase: 'مش عايز شاي' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', frase: 'mish ayiz shai' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', frase: 'mesh 3ayza shai' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', frase: 'إيه ده؟ شاي؟', ensina: 'ده شاي.' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', frase: 'بكام الشاي؟', ensina: 'ده شاي.' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', frase: 'شاي', ensina: 'ده شاي.' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'だんごを食べないでください' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'だんごはいりません' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'だいじょうぶです' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'ごめんください' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'よろしくおねがいします' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'だんごはなんですか？', ensina: 'だんごです。' },
      { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', frase: 'だんごはいくらですか？', ensina: 'だんごです。' },
    ]
    for (const [i, c] of casos.entries()) {
      const fichas = c.lang === 'zh' ? FICHAS.xian : c.lang === 'arz' ? FICHAS.cairo : FICHAS_KYOTO
      const itens = c.lang === 'zh' ? itensZh : c.lang === 'arz' ? itensArz : ITENS
      const loc = respostaLocal({ ficha: fichas[c.npc], memoria: memoriaVazia(), entrada: c.frase, turno: 0, sugestoes: [], itens })
      expect(loc.acao, `local ${c.lang}: ${c.frase}`).toBe('nenhuma')
      if (c.ensina) expect(loc.fala[0].orig, `ensina ${c.lang}: ${c.frase}`).toBe(c.ensina)
      const r = await processarTurno(
        partidaVazia(),
        ped(`t-789-neg-${i}`, c.frase, { cidade: c.cidade, npc: c.npc, dinheiro: 500 }),
        { fichas, percurso: PERCURSOS[c.lang], itens, agora: 1_800_000_000_000, modelo: semApi },
      )
      expect(r.venda, `turno ${c.lang}: ${c.frase}`).toBeNull()
    }
  })

  it('turno.ts: resolveu do modelo em escrita nativa confirma venda, mas em português puro não', async () => {
    const { FICHAS, PERCURSOS } = await import('../../content/conversa/index.ts')
    const itensArz = curriculoDe('arz')!.itens
    const modeloResolve: Modelo = async () => ({
      r: resp({ acao: 'oferecer_item', item: 'shai', resolveu: ['arz.can.pedir-comida'] }),
      m: { modelo: 'x', latenciaMs: 1, entrada: 10, saida: 5, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })
    // Em escrita árabe nativa sem nenhuma forma literal exigida pela oferta, é o resolveu do modelo que valida a venda.
    const fraseSemForma = 'ممكن كوباية من فضلك'
    const achados = acharItens('arz', itensArz, fraseSemForma)
    expect(achados).not.toContain('arz.can.pedir-comida')
    expect(achados).not.toContain('arz.lex.شاي')
    const ok = await processarTurno(
      partidaVazia(),
      ped('t-789-res-ok', fraseSemForma, { cidade: 'cairo', npc: 'sayyid', dinheiro: 500 }),
      { fichas: FICHAS.cairo, percurso: PERCURSOS.arz, itens: itensArz, agora: 1_800_000_000_000, modelo: modeloResolve },
    )
    expect(ok.venda).toEqual({ item: 'shai', preco: 150, pt: 'copo de chá' })
    // Em português puro, mesmo se o modelo marcar resolveu + oferecer_item, a venda é recusada.
    const pt = await processarTurno(
      partidaVazia(),
      ped('t-789-res-pt', 'quero um copo de chá por favor', { cidade: 'cairo', npc: 'sayyid', dinheiro: 500 }),
      { fichas: FICHAS.cairo, percurso: PERCURSOS.arz, itens: itensArz, agora: 1_800_000_000_000, modelo: modeloResolve },
    )
    expect(pt.venda).toBeNull()
  })
})

describe('#840: venda adversarial até a carteira', () => {
  const casos = [
    { lang: 'zh', cidade: 'xian', npc: 'laoma', item: 'paomo', preco: 300, idioma: 'mandarim',
      pedidos: ['我要这个', '我要一碗泡馍', 'wo3 yao4 yi1 wan3 pao4mo2', '我要一碗泡馍，谢谢'],
      recusas: ['不要辣的', '不要辣子', '不要泡馍', '泡馍多少钱？', '泡馍', '我要米饭', '我要泡馍吗？', '我要泡馍吗', 'quero um chá'] },
    { lang: 'arz', cidade: 'cairo', npc: 'sayyid', item: 'shai', preco: 150, idioma: 'árabe',
      pedidos: ['عايز شاي', 'عايزة شاي', 'شاي لو سمحت', 'واحد شاي', '3ayiz shai', 'shai law sama7t'],
      recusas: ['عايز', 'مش عايز شاي', 'بكام الشاي؟', 'الحساب لو سمحت', 'شاي', 'شايف', 'عايز شايف', 'عايز قهوة', 'quero um chá'] },
    { lang: 'ja', cidade: 'kyoto', npc: 'tanaka', item: 'dango', preco: 200, idioma: 'japonês',
      pedidos: ['だんごをください', '団子をお願いします', 'だんごにします', 'dango o kudasai'],
      recusas: ['だんごはいくらですか？', 'だんごを食べないでください', 'だんご', 'おちゃください', 'だんごが欲しくない', 'quero um bolinho de arroz', 'o que é isso?'] },
  ] as const

  for (const c of casos) it(c.cidade + ': pedidos e recusas em local/API, saldo, memória e inventário', async () => {
    const { FICHAS, PERCURSOS } = await import('../../content/conversa/index.ts')
    const { world } = await import('../../content/world.ts')
    const { rpg } = await import('../../content/rpg.ts')
    const { newGame } = await import('../game.ts')
    const { aplicarVenda } = await import('./ponte.ts')
    const { fecharCenaPelaConversa, cenaPendente } = await import('./cena.ts')
    const fichas = FICHAS[c.cidade], itens = curriculoDe(c.lang)!.itens
    const ficha = fichas[c.npc]
    const lex = ficha.oferece![0].exige.find(id => id.includes('.lex.'))!
    for (const frase of ['quero um chá', 'quero um bolinho de arroz', 'o que é isso?', 'I say hello', 'شايف']) {
      expect(acharItens(c.lang, itens, frase), c.lang + ': ' + frase).not.toContain(lex)
    }
    const modelo: Modelo = async () => ({
      r: resp({ acao: 'oferecer_item', item: c.item, resolveu: [c.lang + '.can.pedir-comida'] }),
      m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })
    for (const api of [false, true]) {
      for (const [frase, saldo, npc, vende] of [
        ...c.pedidos.map(t => [t, c.preco, c.npc, true] as const),
        ...c.recusas.map(t => [t, 1000, c.npc, false] as const),
        [c.pedidos[0], c.preco - 1, c.npc, false] as const,
        ...Object.values(fichas).filter(f => !f.oferece?.length).map(f => [c.pedidos[0], 1000, f.id, false] as const),
      ]) {
        const g = newGame(world.cities[c.cidade].content, world.cities[c.cidade].map, 'A1', { freeExplore: true }, rpg)
        g.state.hero.money = saldo
        const p = partidaVazia()
        const r = await processarTurno(p, ped('t-840-venda', frase, { cidade: c.cidade, npc, dinheiro: saldo }),
          { fichas, percurso: PERCURSOS[c.lang], itens, agora: 1_800_000_000_000, modelo: api ? modelo : async () => null })
        const contexto = c.lang + ' ' + frase + ' API=' + api + ' NPC=' + npc
        if (vende) expect(r.venda, contexto).toMatchObject({ item: c.item, preco: c.preco })
        else expect(r.venda, contexto).toBeNull()
        const antes = g.state.hero.items[c.item] ?? 0
        aplicarVenda(g, r, ficha.nome)
        expect(g.state.hero.money, contexto).toBe(saldo - (vende ? c.preco : 0))
        expect(g.state.hero.items[c.item] ?? 0, contexto).toBe(antes + Number(vende))
        if (vende) {
          // A cena pode estar em outro passo (saudação do Cairo); complete-a sem segunda cobrança.
          fecharCenaPelaConversa(g, npc, { texto: frase, entrada: 'escrita', itemVendido: c.item })
          for (let k = 0; k < 5; k++) {
            const passo = cenaPendente(g, npc)
            if (!passo) break
            fecharCenaPelaConversa(g, npc, { texto: passo.certas[0].de, entrada: 'escrita' })
          }
          expect(cenaPendente(g, npc), contexto).toBeNull()
          expect(g.state.hero.money, contexto).toBe(0)
          expect(g.state.hero.items[c.item], contexto).toBe(antes + 1)
          g.state.hero.money = 1000
          const { normalizeHero } = await import('../rpg.ts')
          g.state.hero = normalizeHero(JSON.parse(JSON.stringify(g.state.hero)), c.cidade)
          expect(aplicarVenda(g, { ...r, repetido: true }, ficha.nome), contexto).toBe(false)
          expect(g.state.hero.money, contexto).toBe(1000)
          expect(g.state.hero.items[c.item], contexto).toBe(antes + 1)
        }
        const confirmadas = relacao(p, c.cidade, npc).lembrancas.filter(l => l.tipo === 'confirmado')
        expect(confirmadas.map(l => l.texto), contexto).toEqual(vende ? [`o jogador comprou ${ficha.oferece![0].pt} e pediu em ${c.idioma}`] : [])
      }
    }
  })
})
