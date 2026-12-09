// Meu progresso (07/12): o aprendizado pertence à conta. Casos de Freiburg que validam as regras gerais:
// apoio ≠ recuperação, escrita ≠ fala, intenção ≠ expressão, marcos além da janela e "lembrou depois de 7 dias".
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { freiburgMapa } from '../../content/freiburg-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { newGame } from '../game.ts'
import { aplicarEvidencias } from './ponte.ts'
import { contextoCurto } from './prompt.ts'
import { niveisPorItem, normalizarRegistro, registrar, registroVazio, TETO_EVIDENCIAS_IDIOMA } from './motor.ts'
import type { Evidencia, PedidoTurno } from './tipos.ts'
import { entradaDeSugestao, montarContexto, normalizarPartida, partidaVazia, processarTurno, type Partida } from './turno.ts'
import { caderno } from './caderno.ts'
import { registrarErros } from './erros.ts'
import { cenaPendente, fecharCenaPelaConversa } from './cena.ts'
import { reatribuirEscritaDaConversa, emptyLangProfile, type CityProgress } from '../pedagogia.ts'
import { avaliarPratica, evidenciaDePalavra, evidenciasDeCena, situacoesPara } from './fontes.ts'
import { DIA_MS, lembrouDepoisDe, livroVazio, paginaDoHistorico, registrarNoLivro, resumoPeriodo } from './livro.ts'
import { comOportunidade } from './oportunidade-exemplo.ts'

const ITENS = CURRICULOS.de.itens
// Moradores reais de Freiburg; o Nico com a oportunidade de exemplo (o conteúdo da cidade tem teste próprio).
const FICHAS_FB = comOportunidade(FICHAS.freiburg, 'nico')
const OHNE = 'de.gram.preposicao-ohne-acusativo'
const PEDIR = 'de.can.pedir-comida-e-bebida'
const T0 = Date.UTC(2026, 11, 1, 9)
const deps = (agora: number) => ({ fichas: FICHAS_FB, percurso: PERCURSOS.de, itens: ITENS, agora, modelo: async () => null })
const ped = (turno: string, npc: string, entrada: string, extra: Partial<PedidoTurno> = {}): PedidoTurno => ({
  turno, cidade: 'freiburg', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...extra,
})
const ind = (p: Partida, id: string) => p.registro.indice?.de?.[id]

/** Frau Hug no dia 1 (sugestão tocada) e Nico três dias depois (escrito sem ajuda). */
async function hugDepoisNico() {
  const p = partidaVazia()
  await processarTurno(p, ped('t-hug-0001', 'hug', ''), deps(T0))
  const comHug = await processarTurno(p, ped('t-hug-0002', 'hug', 'Ohne Milch, bitte.', { sugestoesMostradas: [{ orig: 'Ohne Milch, bitte.', rom: '', pt: 'Sem leite, por favor.' }] }), deps(T0 + 60_000))
  const t1 = T0 + 3 * DIA_MS
  const abriu = await processarTurno(p, ped('t-nico-0001', 'nico', ''), deps(t1))
  const comNico = await processarTurno(p, ped('t-nico-0002', 'nico', 'Ohne Milch, bitte'), deps(t1 + 60_000))
  return { p, comHug, abriu, comNico, t1 }
}

describe('aprendizado da conta: os casos de Freiburg', () => {
  it('selecionar "ohne Milch" com a Frau Hug registra apoio; dias depois, escrever ao Nico registra recuperação por escrito', async () => {
    const { p, comHug, comNico } = await hugDepoisNico()
    const apoio = comHug.evidencias.find(e => e.item === OHNE)!
    expect(apoio).toMatchObject({ modo: 'assistida', apoios: ['sugestao'], canal: 'escrita', origem: 'conversa', tentativa: 't-hug-0002', npc: 'hug' })
    expect(apoio.pista).toContain('Ohne Milch')
    const rec = comNico.evidencias.find(e => e.item === OHNE)!
    expect(rec).toMatchObject({ modo: 'autonoma', nivel: 'recuperado', apoios: [], canal: 'escrita', acao: 'escreveu', npc: 'nico', objetivo: PEDIR, resolveu: true })
    expect(rec.id).toBe(`t-nico-0002#${comNico.evidencias.indexOf(rec)}`)
    // contato (a fala do morador), uso com apoio e recuperação independente ficam separados no índice da conta
    expect(ind(p, OHNE)!.n).toEqual([expect.any(Number), 1, 1, 0])
    expect(ind(p, OHNE)!.c).toEqual(['escrita'])
    // três dias não são sete: o jogo ainda não diz "lembrou depois de sete dias"
    expect(ind(p, OHNE)!.i).toBe(3)
    expect(lembrouDepoisDe(ind(p, OHNE))).toBe(false)
  })

  it('escrita autônoma na conversa pontua como escrita, nunca como fala', async () => {
    const { comNico } = await hugDepoisNico()
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(g, comNico.evidencias, ITENS, T0)
    const daConversa = g.state.evidence.filter(e => e.challengeId.startsWith('conversa:'))
    expect(daConversa.length).toBeGreaterThan(0)
    expect(daConversa.every(e => e.skill === 'escrita' && e.modalidade === 'escrita-curta')).toBe(true)
    expect(g.state.profile.de.fala.demonstrado).toBe(0)
    // só conta como fala quando o aparelho de fato ouviu (turno que veio do 🎤)
    const p = partidaVazia()
    await processarTurno(p, ped('t-voz-0001', 'nico', ''), deps(T0))
    const falado = await processarTurno(p, ped('t-voz-0002', 'nico', 'Ohne Milch, bitte', { canal: 'fala' }), deps(T0 + 60_000))
    expect(falado.evidencias.find(e => e.item === OHNE)).toMatchObject({ modo: 'autonoma', canal: 'fala', acao: 'falou' })
    const g2 = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(g2, falado.evidencias, ITENS, T0)
    expect(g2.state.evidence.filter(e => e.challengeId.startsWith('conversa:')).every(e => e.skill === 'fala' && e.modalidade === 'fala-livre')).toBe(true)
    expect(p.registro.indice!.de[OHNE].c).toEqual(['fala'])
  })

  it('"Schwarz, bitte" também resolve a intenção e deixa a evidência de "ohne" intacta', async () => {
    const { p, t1 } = await hugDepoisNico()
    const antes = structuredClone(ind(p, OHNE))
    const r = await processarTurno(p, ped('t-nico-0003', 'nico', 'Schwarz, bitte'), deps(t1 + 120_000))
    expect(r.evidencias.some(e => e.item === OHNE && e.iniciativa === 'jogador')).toBe(false)
    expect(ind(p, OHNE)!.n.slice(1)).toEqual(antes!.n.slice(1))
    const objetivo = r.evidencias.find(e => e.item === PEDIR && e.iniciativa === 'jogador')!
    expect(objetivo).toMatchObject({ resolveu: true, objetivo: PEDIR, modo: 'autonoma' })
    const variante = r.evidencias.find(e => e.item.startsWith('x:de:'))!
    expect(variante).toMatchObject({ item: 'x:de:schwarz bitte', rotulo: 'Schwarz, bitte', objetivo: PEDIR, lang: 'de' })
    expect(ind(p, 'x:de:schwarz bitte')).toMatchObject({ f: 'Schwarz, bitte', o: PEDIR })
  })

  it('"lembrou depois de sete dias" exige recuperação observada depois do intervalo', async () => {
    const { p, t1 } = await hugDepoisNico()
    const livro = livroVazio('de')
    registrarNoLivro(livro, p.registro.evidencias)
    expect(livro.itens[OHNE].marcos.lembrou7).toBeUndefined()
    // nove dias depois, com a Frau Hug (a fala anterior dela não traz a forma): recuperação observada após 9 dias
    const t2 = t1 + 9 * DIA_MS
    await processarTurno(p, ped('t-hug-0003', 'hug', ''), deps(t2))
    const r = await processarTurno(p, ped('t-hug-0004', 'hug', 'Einen Kaffee ohne Milch, bitte'), deps(t2 + 60_000))
    expect(r.evidencias.find(e => e.item === OHNE)).toMatchObject({ modo: 'autonoma', nivel: 'reutilizado' })
    expect(lembrouDepoisDe(ind(p, OHNE))).toBe(true)
    registrarNoLivro(livro, r.evidencias)
    expect(livro.itens[OHNE].marcos.lembrou7).toMatchObject({ dias: 9, npc: 'hug', canal: 'escrita' })
    expect(livro.itens[OHNE].marcos.reutilizacao!.trecho).toContain('ohne Milch')
    // só ver a forma de novo (contato) depois de sete dias não é lembrar
    const outro = livroVazio('de')
    const visto = (t: number, tentativa: string): Evidencia => ({ item: OHNE, nivel: 'visto', modo: 'exposicao', iniciativa: 'npc', apoios: [], t, onde: 'x', npc: 'hug', trecho: 'Ohne Milch?', conversa: '', tentativa })
    registrarNoLivro(outro, [visto(T0, 'a-000001'), visto(T0 + 10 * DIA_MS, 'a-000002')])
    expect(outro.itens[OHNE].marcos.lembrou7).toBeUndefined()
  })
})

describe('janela de evidências e marcos', () => {
  const ev = (item: string, k: number, extra: Partial<Evidencia> = {}): Evidencia => ({
    item, nivel: 'visto', modo: 'exposicao', iniciativa: 'npc', apoios: [], t: T0 + k * 1000, onde: 'conversa:x', npc: 'x', trecho: `fala ${k}`, conversa: '', tentativa: `t-${item}-${k}`, ...extra,
  })

  it('um idioma novo não apaga o antigo: a janela é por idioma e o índice guarda o que saiu dela', () => {
    const reg = registroVazio()
    registrar(reg, [ev('ja.lex.駅', 0, { modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador', trecho: '駅はどこですか' })])
    registrar(reg, Array.from({ length: 2500 }, (_, k) => ev('ja.lex.水', k + 1)))
    registrar(reg, Array.from({ length: 4600 }, (_, k) => ev('de.lex.Kaffee', k + 5000)))
    const porLang = (l: string) => reg.evidencias.filter(e => e.item.startsWith(l + '.')).length
    expect(porLang('ja')).toBe(TETO_EVIDENCIAS_IDIOMA)
    expect(porLang('de')).toBe(TETO_EVIDENCIAS_IDIOMA)
    // a recuperação de 駅 saiu da janela (mais de 7.000 evidências depois) e continua valendo
    expect(reg.evidencias.some(e => e.item === 'ja.lex.駅')).toBe(false)
    expect(niveisPorItem(reg, 'ja').get('ja.lex.駅')).toBe('recuperado')
    expect(reg.indice!.ja['ja.lex.水'].n[0]).toBe(2500)
    expect(reg.indice!.de['de.lex.Kaffee'].n[0]).toBe(4600)
  })

  it('marco antigo, contagens por período e exemplos continuam consultáveis depois de mais de 4.000 evidências', () => {
    const livro = livroVazio('de')
    registrarNoLivro(livro, [ev(OHNE, 0, { modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador', trecho: 'Ohne Milch, bitte', npc: 'nico', canal: 'escrita' })])
    for (let lote = 0; lote < 9; lote++) registrarNoLivro(livro, Array.from({ length: 500 }, (_, k) => ev('de.lex.Kaffee', 1 + lote * 500 + k, { t: T0 + (1 + lote) * DIA_MS + k })))
    expect(livro.evidencias).toBe(4501)
    expect(livro.itens[OHNE].marcos.recuperacao).toMatchObject({ t: T0, trecho: 'Ohne Milch, bitte', npc: 'nico', canal: 'escrita' })
    expect(livro.itens[OHNE].exemplos[0].trecho).toBe('Ohne Milch, bitte')
    expect(livro.itens['de.lex.Kaffee'].exemplos.length).toBeLessThanOrEqual(6)
    // períodos: os 7 últimos dias só contam o que caiu neles; 30 dias pegam tudo, e a conquista antiga aparece datada
    const agora = T0 + 9 * DIA_MS + 3_600_000
    expect(resumoPeriodo(livro, agora, 7).tentativas).toBe(3500)
    const r30 = resumoPeriodo(livro, agora, 30)
    expect(r30.tentativas).toBe(4501)
    expect(r30.novos[2]).toBe(1)
    expect(r30.conquistas.find(c => c.item === OHNE && c.marco === 'recuperacao')!.m.trecho).toBe('Ohne Milch, bitte')
    // histórico: paginado do mais recente ao mais antigo
    const pag = paginaDoHistorico(livro, { limite: 20 })
    expect(pag.episodios).toHaveLength(20)
    expect(pag.proximo).toBe(pag.episodios.at(-1)!.t)
  })

  it('a mesma tentativa reenviada não conta de novo', () => {
    const livro = livroVazio('de')
    const lote = [ev(OHNE, 1, { tentativa: 'p-abc-000001' }), ev(PEDIR, 1, { tentativa: 'p-abc-000001' })]
    expect(registrarNoLivro(livro, lote)).toHaveLength(2)
    expect(registrarNoLivro(livro, lote)).toHaveLength(0)
    expect(livro.tentativas).toBe(1)
    expect(livro.episodios).toHaveLength(1)
    expect(livro.episodios[0].itens).toHaveLength(2)
  })

  it('migra o que o histórico prova: conta antiga ganha índice a partir das evidências guardadas', () => {
    const antigas = Array.from({ length: 30 }, (_, k) => {
      const { tentativa: _t, ...semId } = ev(OHNE, k, k === 7 ? { modo: 'autonoma', nivel: 'recuperado', iniciativa: 'jogador', npc: 'nico' } : {})
      return semId
    })
    const reg = normalizarRegistro({ v: 1, evidencias: antigas, segundos: { de: 120 }, dispensadas: [] })
    expect(reg.indice!.de[OHNE].n).toEqual([29, 0, 1, 0])
    // o que a conversa antiga provava: só havia teclado, então a recuperação foi escrita
    expect(reg.indice!.de[OHNE].c).toEqual(['escrita'])
    expect(normalizarPartida({ v: 1, registro: { v: 1, evidencias: antigas, segundos: {}, dispensadas: [] } }).registro.indice!.de[OHNE].n[2]).toBe(1)
  })

  it('migração do save: recuperação escrita gravada como fala volta para escrita', () => {
    const evidence = [
      { challengeId: `conversa:${OHNE}`, lang: 'de', skill: 'fala' as const, ok: true, firstTry: true, assists: ['nenhuma' as const], t: T0, modalidade: 'escrita-curta' as const, producaoPropria: true },
      { challengeId: 'freiburg:hug_dia', lang: 'de', skill: 'fala' as const, ok: true, firstTry: true, assists: ['nenhuma' as const], t: T0, modalidade: 'fala-livre' as const, producaoPropria: true },
    ]
    const progresso = { freiburg: { flags: [], boat: 'antes', evidence, savedByChallenge: {}, choiceReasons: {} } as CityProgress }
    const antes = { de: { ...emptyLangProfile(), fala: { demonstrado: 2, exposicao: 0, ultimo: T0 } } }
    const depois = reatribuirEscritaDaConversa(antes, progresso)
    expect(depois.de.fala.demonstrado).toBe(1)
    expect(depois.de.escrita.demonstrado).toBe(1)
    expect(evidence.map(e => e.skill)).toEqual(['escrita', 'fala'])
    expect(reatribuirEscritaDaConversa(depois, progresso)).toEqual(depois) // de novo não muda nada
  })
})

describe('cena de missão e prática do Caderno', () => {
  it('tocar numa opção é apoio; escrever uma variante que não estava na tela é recuperação por escrito', () => {
    const reg = registroVazio()
    const cena = { t: T0, cena: 'nico_kaffee', npc: 'nico', ok: true, assists: ['glosa'] }
    const tocou = evidenciasDeCena(reg, { ...cena, texto: 'Ohne Milch, bitte.', entrada: 'escolha', producao: false }, { lang: 'de', itens: ITENS, cidade: 'freiburg', objetivos: [PEDIR], tentativa: 'c-000001' })
    expect(tocou.find(e => e.item === OHNE)).toMatchObject({ modo: 'assistida', canal: 'escolha', acao: 'escolheu', origem: 'missao', objetivo: PEDIR, resolveu: true })
    expect(tocou.find(e => e.item === OHNE)!.apoios).toEqual(['escolha', 'glosa'])
    registrar(reg, tocou)
    const escreveu = evidenciasDeCena(reg, { ...cena, t: T0 + DIA_MS, texto: 'Einen Kaffee ohne Milch.', entrada: 'escrita', producao: true }, { lang: 'de', itens: ITENS, cidade: 'freiburg', objetivos: [PEDIR], tentativa: 'c-000002' })
    expect(escreveu.find(e => e.item === OHNE)).toMatchObject({ modo: 'autonoma', nivel: 'recuperado', canal: 'escrita', acao: 'escreveu' })
    // resposta errada: fica o contato com o objetivo, sem evidência de forma
    const errou = evidenciasDeCena(reg, { ...cena, texto: 'Ein Boot, bitte.', entrada: 'escolha', producao: false, ok: false }, { lang: 'de', itens: ITENS, cidade: 'freiburg', objetivos: [PEDIR], tentativa: 'c-000003' })
    expect(errou).toEqual([expect.objectContaining({ item: PEDIR, modo: 'exposicao', resolveu: false })])
  })

  it('"tentar em outra situação" usa cena real da cidade; revelar, copiar e ter acabado de ver a forma registram ajuda', () => {
    const reg = registroVazio()
    const alvo = ITENS.find(i => i.id === OHNE)!
    const sits = situacoesPara(alvo, { lang: 'de', city: freiburg, nivel: 'A1', fichas: FICHAS_FB, nomeIdioma: 'alemão', evitar: ['nico'] })
    expect(sits.length).toBeGreaterThanOrEqual(2)
    expect(sits.at(-1)).toMatchObject({ tipo: 'traducao', deixa: null })
    const sit = sits.find(s => s.tipo === 'cena')!
    expect(sit.deixa!.orig.length).toBeGreaterThan(0)
    expect(sit.aceitas.some(a => /ohne/i.test(a.orig))).toBe(true)
    const resposta = sit.aceitas.find(a => /ohne/i.test(a.orig))!.orig
    const base = { lang: 'de', itens: ITENS, origem: 'caderno' as const }
    const r = (extra: object, tentativa: string, t = T0) => avaliarPratica(reg, sit, { texto: resposta, canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null, ...extra }, { ...base, t, tentativa })
    // logo depois de ver a forma na ficha: o contexto fica guardado e não vira recuperação
    const visto = r({ viuAlvoHaMs: 20_000 }, 'p-000001')
    expect(visto).toMatchObject({ veredito: 'apoio', grau: 'apoio', apoios: ['viu-alvo'] })
    expect(visto.evidencias.find(e => e.item === OHNE)).toMatchObject({ modo: 'assistida', origem: 'caderno', canal: 'escrita' })
    // revelou e copiou: ajuda, com a pista guardada
    const copiado = r({ revelou: true, copiou: true }, 'p-000002')
    expect(copiado).toMatchObject({ veredito: 'apoio', apoios: ['revelou', 'copiou'] })
    expect(copiado.evidencias[0]).toMatchObject({ acao: 'copiou', pista: sit.aceitas[0].orig })
    // sem ajuda e sem ter visto a forma há pouco: recuperação por escrito
    const sozinho = r({ viuAlvoHaMs: 600_000 }, 'p-000003')
    expect(sozinho).toMatchObject({ veredito: 'sozinho', grau: 'recuperacao', resolveu: true, usouAlvo: true })
    // outra expressão que resolve a mesma intenção: não mexe na evidência do alvo
    const op = sits.find(s => s.tipo === 'oportunidade')!
    const outra = avaliarPratica(reg, op, { texto: 'Schwarz, bitte!', canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null }, { ...base, t: T0, tentativa: 'p-000004' })
    expect(outra).toMatchObject({ veredito: 'outra-expressao', resolveu: true, usouAlvo: false, grau: null })
    expect(outra.evidencias.some(e => e.item === OHNE)).toBe(false)
    expect(outra.evidencias.map(e => e.item)).toEqual([PEDIR, 'x:de:schwarz bitte'])
    // não reconhecida: fica só o contato, com a tentativa no histórico
    const nada = avaliarPratica(reg, sit, { texto: 'Ich weiß nicht', canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null }, { ...base, t: T0, tentativa: 'p-000005' })
    expect(nada).toMatchObject({ veredito: 'nao-reconheci', resolveu: false, grau: null })
    expect(nada.evidencias).toEqual([expect.objectContaining({ item: OHNE, modo: 'exposicao', resolveu: false })])
  })
})

describe('prática de palavras e revisão', () => {
  it('ver o sentido é contato, escolher é apoio, escrever a partir do português é recuperação por escrito', () => {
    const reg = registroVazio()
    const base = { lang: 'de', chave: 'de:tüte', termo: 'die Tüte', pt: 'a sacola', t: T0 }
    const [viu] = evidenciaDePalavra(reg, { ...base, tipo: 'conhecer', acertou: false, tentativa: 'r-000001' })
    const [escolheu] = evidenciaDePalavra(reg, { ...base, tipo: 'reconhecer', acertou: true, tentativa: 'r-000002' })
    const [escreveu] = evidenciaDePalavra(reg, { ...base, tipo: 'lembrar', acertou: true, tentativa: 'r-000003' })
    const [errou] = evidenciaDePalavra(reg, { ...base, tipo: 'lembrar', acertou: false, tentativa: 'r-000004' })
    expect(viu).toMatchObject({ item: 'v:de:tüte', modo: 'exposicao', canal: 'leitura', origem: 'revisao', rotulo: 'die Tüte', pt: 'a sacola' })
    expect(escolheu).toMatchObject({ modo: 'assistida', apoios: ['escolha'], canal: 'escolha' })
    expect(escreveu).toMatchObject({ modo: 'autonoma', nivel: 'recuperado', canal: 'escrita', pista: 'a sacola' })
    expect(errou).toMatchObject({ modo: 'exposicao', resolveu: false })
    registrar(reg, [viu, escolheu, escreveu, errou])
    expect(reg.indice!.de['v:de:tüte']).toMatchObject({ n: [2, 1, 1, 0], f: 'die Tüte', p: 'a sacola', c: ['escrita'] })
  })
})

describe('a próxima conversa aproveita o que aconteceu', () => {
  it('conta nova ouve a pergunta fechada do Nico; quem já pede sozinho ouve a aberta; o contexto só leva fatos do idioma', async () => {
    const nova = partidaVazia()
    const r0 = await processarTurno(nova, ped('t-novo-0001', 'nico', ''), deps(T0))
    expect(r0.resposta.fala.map(f => f.orig)).toContain('Mit Milch?')
    const ctxNovo = montarContexto(nova, FICHAS_FB.nico, ped('x', 'nico', ''), deps(T0))
    expect(ctxNovo.adaptacao!.pergunta).toMatchObject({ estilo: 'fechada', situacao: 'Pedir uma bebida' })
    expect(contextoCurto(ctxNovo)).toContain('pergunta FECHADA (sim/não ou escolha), como "Mit Milch?"')

    // conta que praticou no Caderno (sem abrir morador nenhum): a evidência do menu chega ao Nico na visita seguinte
    const conta = partidaVazia()
    const alvo = ITENS.find(i => i.id === OHNE)!
    const sit = situacoesPara(alvo, { lang: 'de', city: freiburg, nivel: 'A1', fichas: FICHAS_FB, nomeIdioma: 'alemão' }).find(s => s.tipo === 'traducao')!
    const pratica = avaliarPratica(conta.registro, sit, { texto: 'Ohne Milch', canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null }, { lang: 'de', itens: ITENS, t: T0, tentativa: 'p-menu-0001', origem: 'caderno' })
    expect(pratica.veredito).toBe('sozinho')
    registrar(conta.registro, pratica.evidencias)
    // contou algo privado à Frau Hug: isso não pode aparecer para o Nico
    conta.relacoes['freiburg:hug'] = { ...nova.relacoes['freiburg:nico'], visitas: 2, lembrancas: [{ id: 'm1', tipo: 'contou', texto: 'o jogador tem medo de perder o emprego', importancia: 3, privada: true, t: T0, tJogo: 1, mencionadaEm: 0 }] }
    const t1 = T0 + 2 * DIA_MS
    const ctx = montarContexto(conta, FICHAS_FB.nico, ped('x', 'nico', ''), deps(t1))
    expect(ctx.adaptacao).toMatchObject({ util: ['Ohne Milch'], pergunta: { estilo: 'aberta', fala: { orig: 'Wie trinkst du deinen Kaffee?' }, simples: { orig: 'Mit Milch?' } } })
    const texto = contextoCurto(ctx)
    expect(texto).toContain('No seu assunto ele já usa sozinho: Ohne Milch')
    expect(texto).toContain('pergunta ABERTA, como "Wie trinkst du deinen Kaffee?"')
    expect(texto).not.toContain('emprego')
    const r1 = await processarTurno(conta, ped('t-volta-0001', 'nico', ''), deps(t1))
    expect(r1.resposta.fala.map(f => f.orig)).toContain('Wie trinkst du deinen Kaffee?')
    expect(r1.resposta.fala.map(f => f.orig)).not.toContain('Mit Milch?')

    // pediu para repetir: a mesma ideia, mais simples
    const r2 = await processarTurno(conta, ped('t-volta-0002', 'nico', 'Wie bitte?'), deps(t1 + 30_000))
    expect(r2.resposta.fala.map(f => f.orig)).toEqual(['Mit Milch?'])
    // perguntou pela bicicleta: o morador segue o assunto dele
    const r3 = await processarTurno(conta, ped('t-volta-0003', 'nico', 'Was ist das Fahrrad?'), deps(t1 + 60_000))
    expect(r3.resposta.fala[0].orig).toContain('Fahrrad')
    expect(r3.resposta.assunto).toBe('a bicicleta')
  })
})

describe('blindagem pedagógica: resposta por toque em sugestão nunca vira domínio (#753)', () => {
  it('toque em sugestão não promove itens em observarTurno, evidenciasDeOportunidade, evidenciasJulgadas nem conferirAcertos', async () => {
    const p = partidaVazia()
    // Erro anterior vencido há 2 dias para provar que tocar na sugestão não conta como "acertou sozinho".
    registrarErros(p.registro, [{
      disse: 'Ich will schwarz',
      natural: { orig: 'Schwarz, bitte', rom: '', pt: 'Preto, por favor' },
      porque: 'mais educado com bitte',
      tipo: 'registro',
    }], { lang: 'de', npc: 'nico', t: T0 - 2 * DIA_MS, itens: ITENS })

    await processarTurno(p, ped('t-sug-0001', 'nico', ''), deps(T0))

    // 1) Toque numa sugestão com expressão-alvo (OHNE) + oportunidade (PEDIR) + modelo julgando resolveu
    const sugOhne = [{ orig: 'Ohne Milch, bitte.', rom: '', pt: 'Sem leite, por favor.' }]
    const modeloJulga = async () => ({
      r: {
        fala: [{ orig: 'Gern!', rom: '', pt: 'Claro!' }], sentido: 'pediu sem leite', entendeu: true,
        reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [],
        apelido: '', improvisos: [], assunto: 'café', acao: 'nenhuma' as const, item: '', resolveu: [PEDIR],
      },
      m: { modelo: 'teste', latenciaMs: 5, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' as const },
    })
    const rOhne = await processarTurno(p, ped('t-sug-0002', 'nico', 'Ohne Milch, bitte.', { sugestoesMostradas: sugOhne }), { ...deps(T0 + 60_000), modelo: modeloJulga })
    const jogOhne = rOhne.evidencias.filter(e => e.iniciativa === 'jogador')
    expect(jogOhne.length).toBeGreaterThan(0)
    expect(jogOhne.every(e => e.modo === 'assistida' && e.nivel === 'entendido' && e.apoios.includes('sugestao'))).toBe(true)
    expect(jogOhne.some(e => e.nivel === 'recuperado' || e.nivel === 'reutilizado' || e.modo === 'autonoma')).toBe(false)

    // 2) Toque numa sugestão que bate em alternativa de oportunidade ("Schwarz, bitte") + erro anterior
    const sugAlt = [{ orig: 'Schwarz, bitte', rom: '', pt: 'Preto, por favor' }]
    const rAlt = await processarTurno(p, ped('t-sug-0003', 'nico', 'Schwarz, bitte', { sugestoesMostradas: sugAlt }), { ...deps(T0 + 120_000), modelo: modeloJulga })
    const jogAlt = rAlt.evidencias.filter(e => e.iniciativa === 'jogador')
    expect(jogAlt.length).toBeGreaterThan(0)
    expect(jogAlt.every(e => e.modo === 'assistida' && e.nivel === 'entendido' && e.apoios.includes('sugestao'))).toBe(true)
    // Não pode contar como "acertou sozinho" o erro anterior
    expect(rAlt.erros.acertou).toEqual([])
    expect(p.registro.erros![0].acertos).toBe(0)

    // Caderno e ponte para o jogo: zero recuperado, zero produção própria
    const cad = caderno(p.registro, ITENS, 'de', PERCURSOS.de)
    expect(cad.porNivel.recuperado).toBe(0)
    expect(cad.porNivel.reutilizado).toBe(0)
    expect(cad.porNivel.entendido).toBeGreaterThan(0)
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(g, [...rOhne.evidencias, ...rAlt.evidencias], ITENS, T0)
    expect(g.state.evidence.filter(e => e.challengeId.startsWith('conversa:'))).toEqual([])
  })

  it('A1 com chips curtos visíveis não bloqueia recuperação autônoma quando o jogador escreve outra expressão própria', async () => {
    const chipsA1 = [{ orig: 'Hallo!', rom: '', pt: 'Olá!' }, { orig: 'Danke!', rom: '', pt: 'Obrigado!' }]
    expect(entradaDeSugestao('de', 'Hallo!', chipsA1)).toBe(true)
    expect(entradaDeSugestao('de', 'Hallo! Ohne Milch, bitte.', chipsA1)).toBe(false)

    const p = partidaVazia()
    await processarTurno(p, ped('t-a1-0001', 'nico', ''), deps(T0))
    const r = await processarTurno(p, ped('t-a1-0002', 'nico', 'Hallo! Ohne Milch, bitte.', { sugestoesMostradas: chipsA1 }), deps(T0 + 60_000))
    expect(r.evidencias.find(e => e.item === OHNE && e.iniciativa === 'jogador')).toMatchObject({ modo: 'autonoma', nivel: 'recuperado' })
  })

  it('fecharCenaPelaConversa com assistida: true não concede producaoPropria na cena roteirizada', () => {
    const gAut = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    const pendente = cenaPendente(gAut, 'hug')!
    const variante = pendente.certas.find(c => c.producoes?.length)?.producoes?.[0]
    expect(variante).toBeTruthy()
    const aut = fecharCenaPelaConversa(gAut, 'hug', { texto: variante!, entrada: 'escrita' })
    expect(aut).toBeTruthy()
    expect(gAut.state.evidence.at(-1)).toMatchObject({ producaoPropria: true, modalidade: 'escrita-curta' })

    const gAss = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    const ass = fecharCenaPelaConversa(gAss, 'hug', { texto: variante!, entrada: 'escrita', assistida: true })
    expect(ass).toBeTruthy()
    expect(gAss.state.evidence.at(-1)).toMatchObject({ producaoPropria: false, modalidade: 'escolha-dialogo' })
  })
})
