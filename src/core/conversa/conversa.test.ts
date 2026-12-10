import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_KYOTO, PERCURSO_JA } from '../../content/conversa/kyoto.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { normalizarJa, romajiParaKana } from './escrita.ts'
import { FALAS_OCUPADO, respostaLocal, sugestoesContextuais } from './local.ts'
import { acharItens, boatosDentroDoMundo, lembrancasPertinentes, memoriaVazia, observarTurno, registroVazio, repertorio, unidadeAtual, validarAcao, dispensarPorNivel, aplicarMemoria } from './motor.ts'
import { contextoCurto, fichaDoMorador, REGRAS_VERSAO, regrasComuns, sistemaEstavel } from './prompt.ts'
import { lerResposta } from './resposta.ts'
import type { Contexto, Fala, Pauta, PedidoTurno, RespostaNpc } from './tipos.ts'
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
  it('prompt (#852 / T-20): dois canais, premissa da relação, correção focada, continuidade e sem ensino opcional', () => {
    expect(REGRAS_VERSAO).toBe('conversa-2026.12.21')
    for (const lang of ['en', 'de', 'fr', 'ja', 'zh', 'arz']) {
      const regras = regrasComuns(lang)
      expect(regras, lang).toContain('Premissa da relação')
      expect(regras, lang).toMatch(/brasileiro turista que está aprendendo/)
      expect(regras, lang).toContain('Jeito de ensinar')
      expect(regras, lang).toContain('Canal 1')
      expect(regras, lang).toContain('Canal 2')
      expect(regras, lang).toMatch(/Aparte do professor/i)
      // #1052: aparte centrado na frase do jogador, no máximo 2 itens, sem repetir o já ensinado nem enchimento.
      expect(regras, lang).toMatch(/no máximo 2 itens/)
      expect(regras, lang).toMatch(/próximo degrau/)
      expect(regras, lang).toMatch(/NOVA da sua própria fala/)
      expect(regras, lang).toMatch(/Já ensinado/)
      expect(regras, lang).toMatch(/Nunca ensine como responder à SUA pergunta/)
      expect(regras, lang).toMatch(/RESPONDA PRIMEIRO E DE FATO/)
      expect(regras, lang).toMatch(/Proibido repetir/)
      expect(regras, lang).toMatch(/1 a 4 balões curtos/)
      expect(regras, lang).toMatch(/Correção focada/i)
      expect(regras, lang).toMatch(/NUNCA invente erro/)
      expect(regras, lang).toMatch(/Conversa não encerra cedo/)
      expect(regras, lang).toMatch(/NÃO encerre a conversa/)
      expect(regras, lang).toMatch(/reusando vocabulário recém-ensinado/)
      expect(regras, lang).toMatch(/SEMPRE ligadas ao assunto imediato da conversa/)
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
    expect(ctx).toContain('Aparte do professor ("ensino", até 2 itens, nota curta): em português do Brasil claro.')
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

describe('fallback local (#922): não repete a última fala nem captura pergunta aberta', () => {
  const ITENS_EN = curriculoDe('en')!.itens
  const MAEVE = FICHAS.dublin.maeve
  const RONAN = FICHAS.dublin.ronan
  const AOIFE = FICHAS.dublin.aoife
  const NIAMH = FICHAS.dublin.niamh
  const fala = (orig: string, pt = ''): Fala => ({ orig, rom: '', pt })
  const comUltimas = (ultimas: Fala[]) => ({ ...memoriaVazia(), ultimasFalas: ultimas })
  const localEn = (ficha: typeof MAEVE, entrada: string, turno = 0, ultimas: Fala[] = []) => respostaLocal({
    ficha, memoria: comUltimas(ultimas), entrada, turno, sugestoes: [], itens: ITENS_EN,
  })

  it('as 3 variantes nos 6 idiomas dizem que não dá para responder agora e convidam a perguntar de novo', () => {
    for (const lang of ['en', 'de', 'fr', 'ja', 'zh', 'arz']) {
      const xs = FALAS_OCUPADO[lang]
      expect(xs, lang).toHaveLength(3)
      const origens = new Set(xs.map(f => f.orig))
      expect(origens.size, lang).toBe(3)
      for (const f of xs) {
        expect(f.pt.toLowerCase(), `${lang}: ${f.pt}`).toMatch(/não consigo responder bem/)
        expect(f.pt.toLowerCase(), `${lang}: ${f.pt}`).toMatch(/pergunt/)
        if (lang === 'ja' || lang === 'zh' || lang === 'arz') expect(f.rom.trim().length, lang).toBeGreaterThan(8)
        else expect(f.rom, lang).toBe('')
      }
    }
  })

  it('Maeve: pergunta aberta depois das falas da cena cai no limite, sem repetir, e o turno seguinte muda a variante', () => {
    const anteriores = [
      fala('Brilliant! The monks wrote it by hand, you know.', 'Que ótimo! Os monges escreveram à mão, sabia?'),
      fala('Do you like the manuscript?', 'Você gosta do manuscrito?'),
    ]
    const entrada = 'Yes, I love it! What can you tell me about these monks?'
    const r1 = localEn(MAEVE, entrada, 0, anteriores)
    expect(r1.limiteLocal).toBe(true)
    expect(r1.entendeu).toBe(false)
    expect(r1.sentido).toBe('algo que o modo local não entende')
    expect(r1.fala).toHaveLength(1)
    expect(r1.ensino).toEqual([])
    expect(r1.acao).toBe('nenhuma')
    expect(FALAS_OCUPADO.en.map(f => f.orig)).toContain(r1.fala[0].orig)
    for (const antiga of anteriores) {
      expect(r1.fala[0].orig).not.toBe(antiga.orig)
      expect(r1.fala[0].orig).not.toContain(antiga.orig)
    }
    expect(r1.fala[0].orig).not.toMatch(/monks|manuscript|Brilliant|duck/i)
    expect(r1.fala[0].orig).not.toMatch(/^This is |^These are /)

    const r2 = localEn(MAEVE, 'And what about the history of the college?', 0, [...anteriores, r1.fala[0]])
    expect(r2.limiteLocal).toBe(true)
    expect(r2.entendeu).toBe(false)
    expect(r2.fala).toHaveLength(1)
    expect(r2.fala[0].orig).not.toBe(r1.fala[0].orig)
    expect(FALAS_OCUPADO.en.map(f => f.orig)).toContain(r2.fala[0].orig)
    for (const antiga of anteriores) expect(r2.fala[0].orig).not.toBe(antiga.orig)
  })

  it('Maeve: "What are the monks famous for?" não sorteia o manuscrito', () => {
    const r = localEn(MAEVE, 'What are the monks famous for?')
    expect(r).toMatchObject({ limiteLocal: true, entendeu: false, sentido: 'algo que o modo local não entende' })
    expect(r.fala[0].orig).not.toMatch(/Book of Kells|manuscript|This is|These are/)
    expect(FALAS_OCUPADO.en.map(f => f.orig)).toContain(r.fala[0].orig)
  })

  it('uma pergunta sobre objeto não vira vocabulário, mesmo com demonstrativo ou cumprimento inicial', () => {
    for (const entrada of [
      'What is this book used for?', 'Thanks, where is the Book of Kells?',
      'Hi, tell me about the monks', 'What is this manuscript used for?',
    ]) {
      const r = localEn(MAEVE, entrada)
      expect(r, entrada).toMatchObject({ limiteLocal: true, entendeu: false, acao: 'nenhuma' })
    }
  })

  it('pergunta de localização/causa não é identificação de objeto no fallback dos outros cinco idiomas', () => {
    const casos = [
      [FICHAS.freiburg.lenz, 'Wo ist das Archiv?'],
      [FICHAS.strasbourg.bastien, 'Où est le tram ?'],
      [FICHAS.kyoto.haruto, 'かんなはどこですか？'],
      [FICHAS.xian.laoma, '泡馍在哪里？'],
      [FICHAS.cairo.sayyid, 'فين القهوة؟'],
    ] as const
    for (const [ficha, entrada] of casos) {
      expect(ficha, entrada).toBeDefined()
      const r = respostaLocal({ ficha, memoria: memoriaVazia(), entrada, turno: 0, sugestoes: [], itens: curriculoDe(ficha.lang)!.itens })
      expect(r, entrada).toMatchObject({ limiteLocal: true, entendeu: false, acao: 'nenhuma' })
    }
  })

  it('os chips de pedir informação não identificam nem vendem objetos por engano, mesmo com cortesia', () => {
    const casos = [
      [FICHAS.dublin.aoife, 'Tell me more about the tea, please.', 'A tea, please.'],
      [FICHAS.freiburg.hug, 'Erzähl mir mehr über die Brezel, bitte.', 'Eine Brezel, bitte.'],
      [FICHAS.strasbourg.roux, 'Parlez-moi du croissant, s’il vous plaît.', 'Un croissant, s’il vous plaît.'],
      [FICHAS.kyoto.tanaka, 'だんごについて教えてください。', 'だんごをください。'],
      [FICHAS.kyoto.tanaka, 'Dango ni tsuite oshiete kudasai.', 'Dango o kudasai.'],
      [FICHAS.xian.laoma, '请跟我说说泡馍。', '我要泡馍。'],
      [FICHAS.xian.laoma, 'Qǐng gēn wǒ shuōshuo pàomó.', 'Wǒ yào pàomó.'],
      [FICHAS.cairo.sayyid, 'احكيلي عن الشاي، لو سمحت.', 'عايز شاي.'],
    ] as const
    for (const [ficha, pergunta, pedido] of casos) {
      const entradaLocal = { ficha, memoria: memoriaVazia(), turno: 0, sugestoes: [], itens: curriculoDe(ficha.lang)!.itens }
      const resposta = respostaLocal({ ...entradaLocal, entrada: pergunta })
      expect(resposta, pergunta).toMatchObject({ limiteLocal: true, entendeu: false, acao: 'nenhuma' })
      const oferta = respostaLocal({ ...entradaLocal, entrada: pedido })
      expect(oferta, pedido).toMatchObject({ acao: 'oferecer_item', item: ficha.oferece![0].item })
    }
  })

  it('Rónán: "What\'s good to eat around here?" admite o limite e não devolve o lago nem os patos', () => {
    const r = localEn(RONAN, "What's good to eat around here?")
    expect(r.limiteLocal).toBe(true)
    expect(r.entendeu).toBe(false)
    expect(r.fala).toHaveLength(1)
    expect(r.fala[0].orig).not.toBe('This is the lake.')
    expect(r.fala[0].orig.toLowerCase()).not.toMatch(/duck|lake|pato/)
    expect(r.ensino).toEqual([])
    expect(FALAS_OCUPADO.en.map(f => f.orig)).toContain(r.fala[0].orig)
  })

  it('pergunta em português no limite local marca entendeu falso e o sentido de ponte', () => {
    const r = localEn(MAEVE, 'o que você acha dos monges?')
    expect(r).toMatchObject({ limiteLocal: true, entendeu: false, sentido: 'escreveu em português' })
    expect(r.fala).toHaveLength(1)
  })

  it('"What?" continua não entendi; "What is" / "What\'s" / "Whats" / "What are" não', () => {
    const curto = localEn(MAEVE, 'What?')
    expect(curto.sentido).toBe('não entendeu')
    expect(curto.limiteLocal).toBeUndefined()
    expect(curto.fala[0].orig).toBe(MAEVE.local.naoEntendi[0].orig)
    for (const entrada of ['What is', "What's", 'Whats', 'What are', 'What is?', "What's?"]) {
      const r = localEn(MAEVE, entrada)
      expect(r.sentido, entrada).not.toBe('não entendeu')
      expect(r.limiteLocal, entrada).toBe(true)
      expect(r.entendeu, entrada).toBe(false)
      expect(r.fala[0].orig, entrada).not.toMatch(/^This is |^These are /)
    }
  })

  it('demonstrativo sem nome de objeto ainda aponta; objeto citado, nome, venda, oi, obrigado e tchau não marcam limite', () => {
    const isto = localEn(RONAN, "What's this?")
    expect(isto.limiteLocal).toBeUndefined()
    expect(isto.fala[0].orig).toBe('This is the lake.')
    expect(isto.sentido).toBe('perguntou sobre o lago')
    for (const entrada of ['What is this?', 'What is that?', 'Whats this?', 'Whats that?', 'What are these?', 'What are those?', 'How do you say this?', 'How do you say that?', 'What do you call this?', 'What do you call that?']) {
      const r = localEn(RONAN, entrada)
      expect(r.limiteLocal, entrada).toBeUndefined()
      expect(r.sentido, entrada).toMatch(/^perguntou sobre /)
      expect(r.entendeu, entrada).toBe(true)
    }
    const soda = localEn(NIAMH, 'What is the soda bread?')
    expect(soda.limiteLocal).toBeUndefined()
    expect(soda.fala[0].orig).toBe('This is the soda bread.')
    const kells = localEn(MAEVE, "What's the Book of Kells?")
    expect(kells.limiteLocal).toBeUndefined()
    expect(kells.fala[0].orig).toBe('This is the Book of Kells.')
    const lago = localEn(RONAN, 'What is the lake?')
    expect(lago.limiteLocal).toBeUndefined()
    expect(lago.fala[0].orig).toBe('This is the lake.')
    const nome = localEn(MAEVE, 'My name is Caio')
    expect(nome.limiteLocal).toBeUndefined()
    expect(nome.sentido).toBe('disse o nome')
    expect(nome.fala[0].orig).toBe('Nice to meet you, Caio!')
    const oi = localEn(RONAN, 'Hello!')
    expect(oi.limiteLocal).toBeUndefined()
    expect(oi.sentido).toBe('cumprimentou')
    expect(oi.fala[0]).toEqual(RONAN.local.saudacao[0])
    const obrigado = localEn(RONAN, 'Thank you!')
    expect(obrigado.limiteLocal).toBeUndefined()
    expect(obrigado.sentido).toBe('agradeceu')
    const tchau = localEn(RONAN, 'Bye!')
    expect(tchau.limiteLocal).toBeUndefined()
    expect(tchau).toMatchObject({ sentido: 'despedida', acao: 'despedir' })
    const venda = localEn(AOIFE, 'A cup of tea, please')
    expect(venda.limiteLocal).toBeUndefined()
    expect(venda).toMatchObject({ acao: 'oferecer_item', item: 'dublin-tea' })
    expect(venda.fala[0].orig).toBe('Here you go: a tea. Enjoy!')
  })

  it('nos 6 idiomas o desconhecido marca limite e não repete a variante; o cumprimento não marca', () => {
    const casos = [
      ['en', 'dublin', 'maeve', 'Hello'],
      ['de', 'freiburg', 'hug', 'Hallo'],
      ['fr', 'strasbourg', 'roux', 'Bonjour'],
      ['ja', 'kyoto', 'haruto', 'こんにちは'],
      ['zh', 'xian', 'laoma', '你好'],
      ['arz', 'cairo', 'salma', 'ازيك'],
    ] as const
    for (const [lang, cidade, npc, oi] of casos) {
      const ficha = FICHAS[cidade][npc]
      const itens = curriculoDe(lang === 'arz' ? 'arz' : lang)!.itens
      const pedir = (entrada: string, ultimas: Fala[] = []) => respostaLocal({
        ficha, memoria: comUltimas(ultimas), entrada, turno: 0, sugestoes: [], itens,
      })
      const cumprimento = pedir(oi)
      expect(cumprimento.sentido, lang).toBe('cumprimentou')
      expect(cumprimento.limiteLocal, lang).toBeUndefined()
      expect(cumprimento.entendeu, lang).toBe(true)
      const r1 = pedir('zzzqqq')
      expect(r1.limiteLocal, lang).toBe(true)
      expect(r1.entendeu, lang).toBe(false)
      expect(r1.sentido, lang).toBe('algo que o modo local não entende')
      expect(r1.fala, lang).toHaveLength(1)
      expect(FALAS_OCUPADO[lang].map(f => f.orig), lang).toContain(r1.fala[0].orig)
      const r2 = pedir('zzzqqq', [r1.fala[0]])
      expect(r2.fala[0].orig, lang).not.toBe(r1.fala[0].orig)
      const cheias = pedir('zzzqqq', FALAS_OCUPADO[lang].map(f => ({ ...f })))
      expect(FALAS_OCUPADO[lang].map(f => f.orig), lang).toContain(cheias.fala[0].orig)
      expect(cheias.limiteLocal, lang).toBe(true)
      expect(cheias.fala, lang).toHaveLength(1)
    }
  })
})

describe('sugestões contextuais (#930): ligadas ao assunto ativo nos seis idiomas', () => {
  const ITENS_EN = curriculoDe('en')!.itens
  const MAEVE = FICHAS.dublin.maeve
  const RE_APRES_EN = /\b(?:my name is|i am from|i'm from|i’m from)\b/i

  const conferirSugestoes = (sugestoes: Fala[], lang: string, rotulo: string) => {
    expect(sugestoes.length, rotulo).toBeGreaterThanOrEqual(2)
    expect(sugestoes.length, rotulo).toBeLessThanOrEqual(3)
    const origens = new Set(sugestoes.map(s => s.orig.trim().toLowerCase()))
    expect(origens.size, `${rotulo}: deduplicadas`).toBe(sugestoes.length)
    for (const s of sugestoes) {
      expect(s.orig.trim().length, `${rotulo}: orig`).toBeGreaterThan(0)
      expect(s.pt.trim().length, `${rotulo}: pt`).toBeGreaterThan(0)
      if (lang === 'en' || lang === 'de' || lang === 'fr') {
        expect(s.rom, `${rotulo}: rom latino`).toBe('')
      } else {
        expect(s.rom.trim().length, `${rotulo}: rom não latino (${s.orig})`).toBeGreaterThan(0)
      }
    }
  }

  it('regressão Maeve: pergunta sobre monges devolve 2-3 sugestões de manuscrito/Book of Kells e zero "my name is"/"i am from"', async () => {
    const anteriores: Fala[] = [
      { orig: 'Brilliant! The monks wrote it by hand, you know.', rom: '', pt: 'Que ótimo! Os monges escreveram à mão, sabia?' },
      { orig: 'Do you like the manuscript?', rom: '', pt: 'Você gosta do manuscrito?' },
    ]
    const entrada = 'Yes, I love it! What can you tell me about these monks?'

    // 1) Direto em respostaLocal, mesmo recebendo unidadeAlvos de apresentação e sugestões genéricas antigas
    const rLocal = respostaLocal({
      ficha: MAEVE,
      memoria: { ...memoriaVazia(), ultimasFalas: anteriores, assuntos: ['manuscrito'] },
      entrada,
      turno: 2,
      sugestoes: [
        { orig: 'my name is', rom: '', pt: 'Apresentar-se' },
        { orig: 'i am from', rom: '', pt: 'Nacionalidade' },
      ],
      itens: ITENS_EN,
      unidadeAlvos: ['en.can.apresentar-se', 'en.can.nacionalidade'],
    })
    conferirSugestoes(rLocal.sugestoes, 'en', 'Maeve respostaLocal')
    expect(rLocal.sugestoes.some(s => RE_APRES_EN.test(s.orig))).toBe(false)
    expect(rLocal.sugestoes.map(s => s.orig)).toContain('It’s beautiful!')
    expect(rLocal.sugestoes.some(s => /manuscript|Book of Kells/i.test(s.orig))).toBe(true)

    // 2) Via processarTurno com a unidade en-a1-02 ativa (alvos: apresentar-se, nacionalidade) e sem API
    const p = partidaVazia()
    p.registro.evidencias.push({
      item: 'en.can.cumprimentar', nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1,
      onde: 'conversa:ciaran:cumprimento', modo: 'autonoma', npc: 'ciaran', trecho: 'Hello', conversa: 'c0',
    })
    expect(unidadeAtual(PERCURSOS.en, p.registro, 'A1')?.alvos).toEqual(['en.can.apresentar-se', 'en.can.nacionalidade'])
    const m = relacao(p, 'dublin', 'maeve')
    m.visitas = 1
    m.ultimasFalas = anteriores
    m.assuntos = ['Book of Kells']
    const turno = await processarTurno(p, {
      turno: 't-maeve-930', cidade: 'dublin', npc: 'maeve', entrada, nivel: 'A1', hora: 11,
      tJogo: Date.UTC(2026, 11, 8, 11), dinheiro: 1000, missao: '', revisar: [],
      camadas: { rom: false, pt: true }, sugestoesMostradas: [],
    }, { fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: ITENS_EN, agora: 1_800_000_000_000, modelo: async () => null })

    conferirSugestoes(turno.resposta.sugestoes, 'en', 'Maeve processarTurno local')
    expect(turno.resposta.sugestoes.some(s => RE_APRES_EN.test(s.orig))).toBe(false)
    expect(turno.resposta.sugestoes.some(s => /manuscript|Book of Kells/i.test(s.orig))).toBe(true)
  })

  it('processarTurno completa sugestões via sugestoesContextuais quando a API devolve menos de 2 itens', async () => {
    const p = partidaVazia()
    // Deixa a unidade ativa em en-a1-02 (apresentar-se / nacionalidade) para provar que o complemento não vaza apresentação
    p.registro.evidencias.push({
      item: 'en.can.cumprimentar', nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1,
      onde: 'conversa:ciaran:cumprimento', modo: 'autonoma', npc: 'ciaran', trecho: 'Hello', conversa: 'c0',
    })
    const depsDublin = (modelo: Modelo) => ({
      fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: ITENS_EN, agora: 1_800_000_000_000, modelo,
    })
    const pedMaeve = (turno: string, entrada: string): PedidoTurno => ({
      turno, cidade: 'dublin', npc: 'maeve', entrada, nivel: 'A1', hora: 11,
      tJogo: Date.UTC(2026, 11, 8, 11), dinheiro: 1000, missao: '', revisar: [],
      camadas: { rom: false, pt: true }, sugestoesMostradas: [],
    })

    // API devolve apenas 1 sugestão válida: preserva-a e completa para 2-3 sobre o assunto
    const umaSugestao: Modelo = async () => ({
      r: resp({
        fala: [{ orig: 'The monks painted the Book of Kells around the year 800.', rom: '', pt: 'Os monges pintaram o Livro de Kells por volta do ano 800.' }],
        assunto: 'Book of Kells',
        sugestoes: [{ orig: 'How long did it take?', rom: '', pt: 'Quanto tempo levou?' }],
      }),
      m: { modelo: 'x', latenciaMs: 10, entrada: 10, saida: 10, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.0001, origem: 'api' },
    })
    const r1 = await processarTurno(p, pedMaeve('t-api-1sug', 'What can you tell me about these monks?'), depsDublin(umaSugestao))
    conferirSugestoes(r1.resposta.sugestoes, 'en', 'API com 1 sugestão')
    expect(r1.resposta.sugestoes[0].orig).toBe('How long did it take?')
    expect(r1.resposta.sugestoes.some(s => RE_APRES_EN.test(s.orig))).toBe(false)
    expect(r1.resposta.sugestoes.some(s => /Book of Kells|manuscript/i.test(s.orig))).toBe(true)

    // API devolve 0 sugestões: preenche 2-3 sugestões ligadas à fala/objeto
    const zeroSugestoes: Modelo = async () => ({
      r: resp({
        fala: [{ orig: 'Look at the illuminated letters in the manuscript.', rom: '', pt: 'Olhe as letras iluminadas no manuscrito.' }],
        assunto: 'manuscrito',
        sugestoes: [],
      }),
      m: { modelo: 'x', latenciaMs: 10, entrada: 10, saida: 10, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.0001, origem: 'api' },
    })
    const r0 = await processarTurno(p, pedMaeve('t-api-0sug', 'Tell me more about the pages.'), depsDublin(zeroSugestoes))
    conferirSugestoes(r0.resposta.sugestoes, 'en', 'API com 0 sugestões')
    expect(r0.resposta.sugestoes.some(s => RE_APRES_EN.test(s.orig))).toBe(false)
    expect(r0.resposta.sugestoes.some(s => /manuscript|Book of Kells/i.test(s.orig))).toBe(true)
  })

  it('gera sugestões contextuais válidas nos 6 idiomas (rom vazio em latinos e preenchido em ja/zh/arz)', () => {
    const casos = [
      { lang: 'en', cidade: 'dublin', npc: 'maeve', assunto: 'manuscrito', entrada: 'Tell me about these monks.' },
      { lang: 'de', cidade: 'freiburg', npc: 'hug', assunto: 'padaria', entrada: 'Was backen Sie heute?' },
      { lang: 'fr', cidade: 'strasbourg', npc: 'roux', assunto: 'padaria', entrada: 'Qu’est-ce qui est bon ici ?' },
      { lang: 'ja', cidade: 'kyoto', npc: 'haruto', assunto: 'ferramentas', entrada: 'それは何の道具ですか？' },
      { lang: 'zh', cidade: 'xian', npc: 'laoma', assunto: 'comida', entrada: '这里有什么好吃的？' },
      { lang: 'arz', cidade: 'cairo', npc: 'sayyid', assunto: 'livraria', entrada: 'عندك كتب قديمة؟' },
    ] as const

    for (const c of casos) {
      const ficha = FICHAS[c.cidade][c.npc]
      const itens = curriculoDe(c.lang)!.itens
      const unidadeApres = PERCURSOS[c.lang].unidades[0]?.alvos ?? []

      // Com objetos da ficha
      const sugs = sugestoesContextuais({
        ficha, itens, assunto: c.assunto, entrada: c.entrada, unidadeAlvos: unidadeApres,
        ultimasFalas: ficha.objetos[0] ? [{ orig: ficha.objetos[0].orig, rom: ficha.objetos[0].rom, pt: ficha.objetos[0].pt }] : [],
      })
      conferirSugestoes(sugs, c.lang, `${c.lang} com objetos`)

      // Sem objetos nem oportunidades (fallback geral do idioma, nunca apresentação solta)
      const fichaSemObjetos = { ...ficha, objetos: [], oportunidades: [], oferece: [] }
      const gerais = sugestoesContextuais({
        ficha: fichaSemObjetos, itens, assunto: c.assunto, entrada: c.entrada, unidadeAlvos: unidadeApres,
      })
      conferirSugestoes(gerais, c.lang, `${c.lang} fallback geral`)
    }
  })

  it('restringe itens de apresentação da unidadeAtual apenas a cumprimento/apresentação', () => {
    const alvosApres = ['en.can.cumprimentar', 'en.can.apresentar-se', 'en.can.nacionalidade']
    const fichaSemObjetos = { ...MAEVE, objetos: [], oportunidades: [], oferece: [] }

    // Em cumprimento/apresentação: os alvos de apresentação são permitidos
    const noCumprimento = sugestoesContextuais({
      ficha: fichaSemObjetos,
      itens: ITENS_EN,
      assunto: 'cumprimento',
      entrada: 'Hello!',
      unidadeAlvos: alvosApres,
    })
    conferirSugestoes(noCumprimento, 'en', 'cumprimento')
    expect(noCumprimento.some(s => /\b(?:hello|my name is|i am from)\b/i.test(s.orig))).toBe(true)

    // Fora de cumprimento/apresentação: os mesmos alvos são bloqueados (mesmo sem objetos na ficha)
    const foraDoCumprimento = sugestoesContextuais({
      ficha: fichaSemObjetos,
      itens: ITENS_EN,
      assunto: 'manuscrito',
      entrada: 'What can you tell me about these monks?',
      unidadeAlvos: alvosApres,
      existentes: [{ orig: 'My name is Caio.', rom: '', pt: 'Meu nome é Caio.' }],
    })
    conferirSugestoes(foraDoCumprimento, 'en', 'fora de cumprimento')
    expect(foraDoCumprimento.some(s => /\b(?:hello|my name is|i am from|i'm from)\b/i.test(s.orig))).toBe(false)

    // Também vale para despedir-se em alemão
    const itensDe = curriculoDe('de')!.itens
    const hugSemObj = { ...FICHAS.freiburg.hug, objetos: [], oportunidades: [], oferece: [] }
    const deFora = sugestoesContextuais({
      ficha: hugSemObj,
      itens: itensDe,
      assunto: 'padaria',
      entrada: 'Was gibt es heute?',
      unidadeAlvos: ['de.can.cumprimentar', 'de.can.despedir-se', 'de.can.apresentar-se'],
    })
    conferirSugestoes(deFora, 'de', 'de fora de cumprimento')
    expect(deFora.some(s => /\b(?:hallo|tschüss|ich bin|ich heiße)\b/i.test(s.orig))).toBe(false)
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
