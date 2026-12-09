import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_KYOTO, PERCURSO_JA } from '../../content/conversa/kyoto.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { ehLatino, normalizarJa, romajiParaKana } from './escrita.ts'
import { FALAS_OCUPADO, respostaLocal, sugestoesContextuais } from './local.ts'
import { acharItens, boatosDentroDoMundo, lembrancasPertinentes, memoriaVazia, observarTurno, registroVazio, repertorio, unidadeAtual, validarAcao, dispensarPorNivel, aplicarMemoria } from './motor.ts'
import { contextoCurto, fichaDoMorador, REGRAS_VERSAO, regrasComuns, sistemaEstavel } from './prompt.ts'
import { lerResposta } from './resposta.ts'
import type { Contexto, Ficha, Pauta, PedidoTurno, RespostaNpc } from './tipos.ts'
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
  it('lê JSON do modelo e descarta o que não serve; aceita até 4 balões e até 3 itens de ensino com nota longa', () => {
    expect(lerResposta('lixo')).toBeNull()
    const r = lerResposta('```json\n{"fala":[{"orig":"はい","rom":"hai","pt":"sim"}],"acao":"roubar","lembrar":[{"tipo":"contou","texto":"gosta de ipê","importancia":5}]}\n```')
    expect(r?.acao).toBe('nenhuma')
    expect(r?.lembrar[0]).toMatchObject({ importancia: 2, privada: false })
    const nota1100 = 'Explicação detalhada do aparte do professor. '.repeat(25).trim()
    expect(nota1100.length).toBeGreaterThan(1000)
    expect(nota1100.length).toBeLessThan(1200)
    const nota1400 = 'a'.repeat(1400)
    const r4 = lerResposta(JSON.stringify({
      fala: [
        { orig: '1', rom: '', pt: 'um' },
        { orig: '2', rom: '', pt: 'dois' },
        { orig: '3', rom: '', pt: 'três' },
        { orig: '4', rom: '', pt: 'quatro' },
        { orig: '5', rom: '', pt: 'cinco' },
      ],
      ensino: [
        { orig: '', rom: '', pt: 'inválido sem orig', nota: 'descartar' },
        { orig: 'Could I have a coffee, please?', rom: '', pt: 'Eu poderia pedir um café, por favor?', nota: nota1100 },
        { orig: 'Can I get a coffee?', rom: '', pt: 'Posso pegar um café?', nota: nota1400 },
        { orig: 'A coffee, please.', rom: '', pt: 'Um café, por favor.', nota: 'Mais direto no balcão.' },
        { orig: 'Quarto item excedente', rom: '', pt: 'Não deve entrar', nota: 'cortado pelo teto de 3' },
      ],
    }))
    expect(r4?.fala).toHaveLength(4)
    expect(r4?.fala.map(x => x.orig)).toEqual(['1', '2', '3', '4'])
    expect(r4?.ensino).toHaveLength(3)
    expect(r4?.ensino.map(x => x.orig)).toEqual(['Could I have a coffee, please?', 'Can I get a coffee?', 'A coffee, please.'])
    expect(r4?.ensino[0].nota).toBe(nota1100)
    expect(r4?.ensino[1].nota).toHaveLength(1200)
    expect(r4?.ensino[2].nota).toBe('Mais direto no balcão.')
  })
  it('prompt (#852 / T-20 + #876): dois canais, premissa da relação, correção focada, continuidade e sugestões no assunto', () => {
    expect(REGRAS_VERSAO).toBe('conversa-2026.12.16')
    for (const lang of ['en', 'de', 'fr', 'ja', 'zh', 'arz']) {
      const regras = regrasComuns(lang)
      expect(regras, lang).toContain('Premissa da relação')
      expect(regras, lang).toMatch(/brasileiro turista que está aprendendo/)
      expect(regras, lang).toContain('Jeito de ensinar')
      expect(regras, lang).toContain('Canal 1')
      expect(regras, lang).toContain('Canal 2')
      expect(regras, lang).toMatch(/Aparte do professor/i)
      expect(regras, lang).toMatch(/NÃO é opcional/)
      expect(regras, lang).toMatch(/NÃO tem teto de palavras/)
      expect(regras, lang).toMatch(/até 3 itens/)
      expect(regras, lang).toMatch(/pelo menos 2 variações úteis/)
      expect(regras, lang).toMatch(/RESPONDA PRIMEIRO E DE FATO/)
      expect(regras, lang).toMatch(/Proibido repetir/)
      expect(regras, lang).toMatch(/1 a 4 balões curtos/)
      expect(regras, lang).toMatch(/Correção focada/i)
      expect(regras, lang).toMatch(/NUNCA invente erro/)
      expect(regras, lang).toMatch(/Conversa não encerra cedo/)
      expect(regras, lang).toMatch(/NÃO encerre a conversa/)
      expect(regras, lang).toMatch(/reusando vocabulário recém-ensinado/)
      expect(regras, lang).toMatch(/SEMPRE ligadas ao assunto imediato/)
      expect(regras, lang).toMatch(/NUNCA apresentações soltas/)
      expect(regras, lang).not.toMatch(/ENSINO OPCIONAL|não force aula em todo turno/i)
    }
  })
  it('fichaDoMorador emite "Jeito de ensinar:" quando presente e omite quando ausente', () => {
    const sem = { ...FICHAS_KYOTO.haruto, jeitoDeEnsinar: undefined }
    const vazio = { ...FICHAS_KYOTO.haruto, jeitoDeEnsinar: '   ' }
    const com = { ...FICHAS_KYOTO.haruto, jeitoDeEnsinar: 'Explica comparando com ferramentas da oficina e mostra duas formas naturais.' }
    expect(fichaDoMorador(sem)).not.toContain('Jeito de ensinar:')
    expect(fichaDoMorador(vazio)).not.toContain('Jeito de ensinar:')
    expect(fichaDoMorador(com)).toContain('\nJeito de ensinar: Explica comparando com ferramentas da oficina e mostra duas formas naturais.\n')
  })
  it('contextoCurto: idioma do aparte por nível e hooks pauta/fase sem efeito quando ausentes', () => {
    const p = partidaVazia()
    const c = montarContexto(p, FICHAS_KYOTO.haruto, ped('t-prompt01', ''), { fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS })
    expect(c.pauta).toBeUndefined()
    expect(c.fase).toBeUndefined()
    const ctx = contextoCurto(c)
    expect(ctx).toContain('não o conteúdo útil')
    expect(ctx).toContain('1 a 4 balões curtos')
    expect(ctx).toContain('Aparte do professor ("ensino", até 3 itens, sem teto de palavras): em português do Brasil claro.')
    expect(ctx).not.toContain('Pauta:')
    expect(ctx).not.toContain('Fase:')
    // Com pauta/fase explicitamente undefined, saída byte a byte idêntica
    const cSemHooks: Contexto = { ...c, pauta: undefined, fase: undefined }
    expect(contextoCurto(cSemHooks)).toBe(ctx)
    // Em A2, aparte do professor pede idioma-alvo simples
    const cA2 = montarContexto(p, FICHAS_KYOTO.haruto, ped('t-prompt02', '', { nivel: 'A2' }), { fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: ITENS })
    expect(contextoCurto(cA2)).toContain('no idioma-alvo simples (apoio curto em português só se necessário)')
    // Quando preenchidos no futuro, os tipos Pauta e fase são aceitos pelo Contexto
    const pauta: Pauta = { funcao: 'descrever objeto perdido', palavras: ['bag', 'blue'], gramatica: ['I lost my...'], variacoes: ['My bag is missing'] }
    const ctxComHooks = contextoCurto({ ...c, pauta, fase: 'desenvolvimento' })
    expect(ctxComHooks).toContain('Pauta: descrever objeto perdido · palavras: bag, blue · gramática: I lost my... · variações: My bag is missing.')
    expect(ctxComHooks).toContain('Fase: desenvolvimento.')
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

describe('fallback local honesto, motivo estruturado e sugestões no assunto (#876)', () => {
  const ITENS_EN = curriculoDe('en')!.itens
  const MAEVE = FICHAS.dublin.maeve
  const BALOES_ANTERIORES_MAEVE = [
    { orig: 'Brilliant! The monks wrote it by hand, you know.', rom: '', pt: 'Que ótimo! Os monges escreveram à mão, sabia?' },
    { orig: 'Do you like the manuscript?', rom: '', pt: 'Você gosta do manuscrito?' },
  ]
  const PERGUNTA_MAEVE = 'Yes, I love it! What can you tell me about these monks?'

  it('regressão Maeve em modo local: não repete balões anteriores, indica limite local e sugere sobre o manuscrito/Book of Kells (sem my name is / i am from)', async () => {
    const p = partidaVazia()
    const mem = relacao(p, 'dublin', 'maeve')
    mem.visitas = 1
    mem.turnos = 1
    mem.ultimasFalas = structuredClone(BALOES_ANTERIORES_MAEVE)
    mem.recentes = [{ quem: 'npc', texto: BALOES_ANTERIORES_MAEVE.map(f => f.orig).join(' ') }]

    // 1) Chamada direta a respostaLocal
    const direto = respostaLocal({
      ficha: MAEVE, memoria: mem, entrada: PERGUNTA_MAEVE, turno: 1, sugestoes: [], itens: ITENS_EN,
    })
    const origsDireto = direto.fala.map(f => f.orig)
    for (const ant of BALOES_ANTERIORES_MAEVE) expect(origsDireto).not.toContain(ant.orig)
    expect(FALAS_OCUPADO.en.map(f => f.orig)).toContain(direto.fala[0].orig)
    expect(direto.fala[0].pt.length).toBeGreaterThan(10)
    expect(direto.limiteLocal).toBe(true)
    expect(direto.entendeu).toBe(false)
    expect(direto.sugestoes.length).toBeGreaterThanOrEqual(2)
    expect(direto.sugestoes.length).toBeLessThanOrEqual(3)
    const textoSugDireto = direto.sugestoes.map(s => `${s.orig} ${s.pt}`).join(' ')
    expect(textoSugDireto).toMatch(/manuscript|Book of Kells|library|beautiful/i)
    expect(textoSugDireto).not.toMatch(/my name is|i am from|i['’]m from/i)

    // 2) Turno completo via processarTurno com falha do provedor
    const t1 = await processarTurno(p, {
      turno: 't-maeve-876-1', cidade: 'dublin', npc: 'maeve', entrada: PERGUNTA_MAEVE,
      nivel: 'A1', hora: 10, tJogo: Date.UTC(2026, 11, 9, 10), dinheiro: 1000, missao: '', revisar: [],
      camadas: { rom: false, pt: true }, sugestoesMostradas: [],
    }, {
      fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: ITENS_EN, agora: 1_800_000_000_000,
      modelo: async c => { c.aoFalhar?.({ motivoLocal: 'provedor', detalheLocal: 'teto-diario' }); return null },
    })

    const origsT1 = t1.resposta.fala.map(f => f.orig)
    for (const ant of BALOES_ANTERIORES_MAEVE) expect(origsT1).not.toContain(ant.orig)
    expect(t1.resposta.limiteLocal).toBe(true)
    expect(t1.resposta.entendeu).toBe(false)
    expect(t1.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'teto-diario' })
    expect(t1.resposta.sugestoes.length).toBeGreaterThanOrEqual(2)
    expect(t1.resposta.sugestoes.length).toBeLessThanOrEqual(3)
    const textoSugT1 = t1.resposta.sugestoes.map(s => `${s.orig} ${s.pt}`).join(' ')
    expect(textoSugT1).toMatch(/manuscript|Book of Kells|library|beautiful/i)
    expect(textoSugT1).not.toMatch(/my name is|i am from|i['’]m from/i)

    // 3) Novo turno aberto em seguida não repete o balão anterior de limite local
    const t2 = await processarTurno(p, {
      turno: 't-maeve-876-2', cidade: 'dublin', npc: 'maeve', entrada: 'And how old is the Long Room?',
      nivel: 'A1', hora: 10, tJogo: Date.UTC(2026, 11, 9, 10) + 60_000, dinheiro: 1000, missao: '', revisar: [],
      camadas: { rom: false, pt: true }, sugestoesMostradas: [],
    }, {
      fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: ITENS_EN, agora: 1_800_000_060_000,
      modelo: async () => null, motivoLocal: 'rede', detalheLocal: 'offline',
    })
    expect(t2.resposta.limiteLocal).toBe(true)
    expect(t2.resposta.fala[0].orig).not.toBe(t1.resposta.fala[0].orig)
    expect(t2.metricas).toMatchObject({ origem: 'local', motivoLocal: 'rede', detalheLocal: 'offline' })
  })

  it('complementa sugestões no assunto quando o modelo devolve menos de 2 sugestões', async () => {
    const p = partidaVazia()
    const mem = relacao(p, 'dublin', 'maeve')
    mem.ultimasFalas = structuredClone(BALOES_ANTERIORES_MAEVE)
    const modeloUmaSug: Modelo = async () => ({
      r: resp({
        fala: [{ orig: 'The monks worked in scriptoria using natural pigments.', rom: '', pt: 'Os monges trabalhavam em escritórios usando pigmentos naturais.' }],
        assunto: 'manuscrito',
        sugestoes: [{ orig: 'Really? How long did it take?', rom: '', pt: 'Sério? Quanto tempo levou?' }],
      }),
      m: { modelo: 'claude-opus-5-5', latenciaMs: 120, entrada: 50, saida: 40, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.001, origem: 'api' },
    })
    const res = await processarTurno(p, {
      turno: 't-maeve-api-1', cidade: 'dublin', npc: 'maeve', entrada: PERGUNTA_MAEVE,
      nivel: 'A1', hora: 10, tJogo: Date.UTC(2026, 11, 9, 10), dinheiro: 1000, missao: '', revisar: [],
      camadas: { rom: false, pt: true }, sugestoesMostradas: [],
    }, { fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: ITENS_EN, agora: 1_800_000_000_000, modelo: modeloUmaSug })

    expect(res.metricas.origem).toBe('api')
    expect(res.metricas.motivoLocal).toBeUndefined()
    expect(res.resposta.sugestoes.length).toBe(3)
    expect(res.resposta.sugestoes[0].orig).toBe('Really? How long did it take?')
    const texto = res.resposta.sugestoes.map(s => s.orig).join(' ')
    expect(texto).toMatch(/manuscript|Book of Kells|beautiful/i)
    expect(texto).not.toMatch(/my name is|i am from/i)
  })

  it('sugestões contextuais funcionam nos 6 idiomas com orig/rom/pt coerentes e preservam ramos determinísticos sem limiteLocal', () => {
    const amostras: [string, string, string][] = [
      ['dublin', 'maeve', "What's good to eat around here?"],
      ['dublin', 'ronan', "What's the history of this park?"],
      ['freiburg', 'nico', 'Wann hat es hier zuletzt so stark geregnet?'],
      ['strasbourg', 'bastien', 'Depuis quand travaillez-vous ici ?'],
      ['kyoto', 'haruto', '週末はいつもどこへ散歩に行きますか？'],
      ['xian', 'laoma', '你平时周末喜欢去哪里散步？'],
      ['cairo', 'salma', 'الجو هنا بيكون هادي إمتى؟'],
    ]
    for (const [cidade, npc, pergunta] of amostras) {
      const f = FICHAS[cidade][npc]
      const itens = curriculoDe(f.lang)!.itens
      const r = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: pergunta, turno: 0, sugestoes: [], itens })
      expect(r.limiteLocal, `${cidade}/${npc}`).toBe(true)
      expect(r.sugestoes.length, `${cidade}/${npc}`).toBeGreaterThanOrEqual(2)
      expect(r.sugestoes.length, `${cidade}/${npc}`).toBeLessThanOrEqual(3)
      for (const s of r.sugestoes) {
        expect(s.orig.trim().length, `${cidade}/${npc}`).toBeGreaterThan(0)
        expect(s.pt.trim().length, `${cidade}/${npc}`).toBeGreaterThan(0)
        if (ehLatino(f.lang)) expect(s.rom, `${cidade}/${npc}: ${s.orig}`).toBe('')
        else expect(s.rom.trim().length, `${cidade}/${npc}: ${s.orig}`).toBeGreaterThan(0)
      }
      expect(r.sugestoes.map(s => s.orig).join(' '), `${cidade}/${npc}`).not.toMatch(/my name is|i am from/i)
    }

    // Ramos determinísticos seguem reconhecidos e NÃO marcam limiteLocal
    expect(respostaLocal({ ficha: MAEVE, memoria: memoriaVazia(), entrada: 'Hello!', turno: 0, sugestoes: [], itens: ITENS_EN }).limiteLocal).toBeUndefined()
    expect(respostaLocal({ ficha: MAEVE, memoria: memoriaVazia(), entrada: "What's the Book of Kells?", turno: 0, sugestoes: [], itens: ITENS_EN }).limiteLocal).toBeUndefined()
    expect(respostaLocal({ ficha: MAEVE, memoria: memoriaVazia(), entrada: 'My name is Caio', turno: 0, sugestoes: [], itens: ITENS_EN }).limiteLocal).toBeUndefined()
    expect(respostaLocal({ ficha: MAEVE, memoria: memoriaVazia(), entrada: 'Thank you!', turno: 0, sugestoes: [], itens: ITENS_EN }).limiteLocal).toBeUndefined()
    expect(respostaLocal({ ficha: MAEVE, memoria: memoriaVazia(), entrada: 'Bye!', turno: 0, sugestoes: [], itens: ITENS_EN }).limiteLocal).toBeUndefined()
    expect(respostaLocal({ ficha: FICHAS.dublin.aoife, memoria: memoriaVazia(), entrada: 'A cup of tea, please', turno: 0, sugestoes: [], itens: ITENS_EN }).limiteLocal).toBeUndefined()
  })

  it('só recorre à unidadeAtual quando o morador/assunto é de apresentação ou não há alternativa contextual', () => {
    const fichaSemContexto: Ficha = { ...MAEVE, objetos: [], oportunidades: undefined, oferece: undefined }
    const s = sugestoesContextuais({
      ficha: fichaSemContexto, memoria: memoriaVazia(), itens: ITENS_EN,
      assunto: 'apresentação', unidadeAlvos: ['en.can.apresentar-se', 'en.can.nacionalidade'],
    })
    expect(s.length).toBeGreaterThanOrEqual(2)
    expect(s.map(x => x.orig).join(' ')).toMatch(/my name is|i am from/i)

    // Sugestões vazias passadas na entrada não bloqueiam o seletor contextual, e elisão em francês (d’un) funciona
    const rVazio = respostaLocal({
      ficha: MAEVE, memoria: memoriaVazia(), entrada: PERGUNTA_MAEVE, turno: 0,
      sugestoes: [{ orig: '   ', rom: '', pt: '' }, { orig: '', rom: '', pt: '' }], itens: ITENS_EN,
    })
    expect(rVazio.sugestoes.length).toBeGreaterThanOrEqual(2)
    const frElisao = sugestoesContextuais({
      ficha: { ...FICHAS.strasbourg.bastien, objetos: [{ orig: 'un carnet', rom: '', pt: 'um caderno', nota: 'caderno' }], oportunidades: undefined, oferece: undefined },
      memoria: memoriaVazia(), itens: curriculoDe('fr')!.itens, assunto: 'caderno',
    })
    expect(frElisao[0].orig).toBe('Parlez-moi d’un carnet.')

    // Propaga sessao / servidor / erro síncrono ou assíncrono do modelo no processarTurno e sanitiza segredos em detalheLocal
    const modeloSyncThrow = (() => { throw new Error('sync boom') }) as unknown as Modelo
    return Promise.all([
      processarTurno(partidaVazia(), ped('t-mot-sessao', 'konnichiwa'), { ...deps(async () => null), motivoLocal: 'sessao', detalheLocal: 'sem-sessao' }),
      processarTurno(partidaVazia(), ped('t-mot-serv', 'konnichiwa'), { ...deps(async () => null), motivoLocal: 'servidor', detalheLocal: 'Bearer segredo.tok/123=' }),
      processarTurno(partidaVazia(), ped('t-mot-throw', 'konnichiwa'), deps(async () => { throw new Error('boom') })),
      processarTurno(partidaVazia(), ped('t-mot-sync', 'konnichiwa'), deps(modeloSyncThrow)),
    ]).then(([rSessao, rServ, rThrow, rSync]) => {
      expect(rSessao.metricas).toMatchObject({ origem: 'local', motivoLocal: 'sessao', detalheLocal: 'sem-sessao' })
      expect(rServ.metricas.motivoLocal).toBe('servidor')
      expect(rServ.metricas.detalheLocal).toBeUndefined()
      expect(rThrow.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
      expect(rSync.metricas).toMatchObject({ origem: 'local', motivoLocal: 'provedor', detalheLocal: 'erro-api' })
    })
  })
})
