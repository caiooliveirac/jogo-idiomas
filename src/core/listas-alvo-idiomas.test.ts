import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { confere, entradaDe, estadoPalavra, filaPratica, progressoLista, registrarPratica, termoAlvo, type ListaAlvo, type PalavraAlvo } from './lista-alvo.ts'
import { emptyVocabStore, vocabKey } from './vocab.ts'
import { carregarLista, temLista } from '../ui/lista-alvo-carregar.ts'

const IDIOMAS = 'ar cs da de el en es fi fr he hu id it ja ko nl no pl ru sr sv th tr vi zh'.split(' ')
const dir = new URL('../content/lista-alvo/', import.meta.url)
const ler = (lang: string, nivel = 'a1') => JSON.parse(readFileSync(new URL(`${lang}-${nivel}.json`, dir), 'utf8')) as ListaAlvo
const dados = new URL('../../scripts/dados/', import.meta.url)
const semComentario = (txt: string) => txt.split('\n').filter(l => l.trim() && !l.startsWith('#'))

describe('listas-alvo A1 dos 25 idiomas', () => {
  it('25 idiomas com lista A1: 480–700 palavras únicas, glosa em português, posto de frequência na maioria', () => {
    expect(readdirSync(dir).filter(f => f.endsWith('-a1.json')).map(f => f.slice(0, 2)).sort()).toEqual(IDIOMAS)
    for (const lang of IDIOMAS) {
      const L = ler(lang)
      expect(L.lang, lang).toBe(lang)
      expect(temLista(lang), lang).toBe(true)
      expect(L.palavras.length, lang).toBeGreaterThanOrEqual(480)
      expect(L.palavras.length, lang).toBeLessThanOrEqual(700)
      const chaves = L.palavras.map(p => vocabKey(lang, p.l))
      expect(new Set(chaves).size, lang).toBe(chaves.length)
      for (const p of L.palavras) expect(p.pt, `${lang} ${p.l}`).toBeTruthy()
      expect(L.palavras.filter(p => p.r).length / L.palavras.length, lang).toBeGreaterThan(0.85)
    }
  })

  it('esqueleto comum: cada idioma tem uma linha por conceito, e o mesmo conceito liga "água" e "segunda-feira" entre idiomas', () => {
    const conceitos = semComentario(readFileSync(new URL('conceitos-a1.tsv', dados), 'utf8')).map(l => l.split('\t')[0])
    expect(new Set(conceitos).size).toBe(conceitos.length)
    const arquivos = readdirSync(new URL('a1/', dados)).filter(f => f.endsWith('.txt'))
    expect(arquivos.length).toBe(23)
    for (const f of arquivos) expect(semComentario(readFileSync(new URL(`a1/${f}`, dados), 'utf8')).length, f).toBe(conceitos.length)
    for (const lang of IDIOMAS.filter(l => l !== 'de' && l !== 'zh')) {
      const L = ler(lang)
      for (const k of ['water', 'monday', 'dog', 'thanks']) expect(L.palavras.some(p => p.k?.split(' ').includes(k)), `${lang} ${k}`).toBe(true)
    }
  })

  it('confere: pinyin sem tom vale no chinês, alternativa em kana vale no japonês, artigo italiano e grego não atrapalha', () => {
    const zh = ler('zh').palavras.find(p => p.l === '是')!
    expect(confere('zh', zh, 'shi')).toBe(true)
    expect(confere('zh', zh, 'shì')).toBe(true)
    expect(confere('zh', zh, 'shi4')).toBe(true)
    expect(confere('zh', zh, 'zai')).toBe(false)
    const ja = ler('ja').palavras.find(p => p.k === 'to_eat')!
    expect(confere('ja', ja, '食べる')).toBe(true)
    expect(confere('ja', ja, 'たべる')).toBe(true)
    const it_: PalavraAlvo = { l: 'anno', a: "l'", pt: 'ano' }
    expect(termoAlvo(it_)).toBe("l'anno")
    expect(vocabKey('it', "l'anno")).toBe(vocabKey('it', 'anno'))
    expect(confere('it', it_, "l'anno")).toBe(true)
    const el = ler('el').palavras.find(p => p.k === 'door')!
    expect(el.a).toBe('η')
    expect(vocabKey('el', termoAlvo(el))).toBe(vocabKey('el', el.l))
    expect(confere('el', el, 'η πόρτα')).toBe(true)
  })
})

describe('listas-alvo A2 dos 25 idiomas', () => {
  it('25 idiomas com lista A2 (chinês = HSK 3.0 nível 2): 600–780 palavras, nenhuma repetida do A1 do idioma', () => {
    expect(readdirSync(dir).filter(f => f.endsWith('-a2.json')).map(f => f.slice(0, 2)).sort()).toEqual(IDIOMAS)
    for (const lang of IDIOMAS) {
      const L = ler(lang, 'a2')
      expect(L.nivel, lang).toBe('A2')
      expect(temLista(lang, 'A2'), lang).toBe(true)
      expect(L.palavras.length, lang).toBeGreaterThanOrEqual(600)
      expect(L.palavras.length, lang).toBeLessThanOrEqual(780)
      const a1 = new Set(ler(lang).palavras.map(p => vocabKey(lang, p.l)))
      const chaves = L.palavras.map(p => vocabKey(lang, p.l))
      expect(new Set(chaves).size, lang).toBe(chaves.length)
      expect(chaves.filter(k => a1.has(k)), lang).toEqual([])
      for (const p of L.palavras) expect(p.pt, `${lang} ${p.l}`).toBeTruthy()
    }
  })

  it('esqueleto A2: uma linha por conceito nos 24 idiomas sem lista oficial, e o conceito liga "guarda-chuva" entre idiomas', () => {
    const conceitos = semComentario(readFileSync(new URL('conceitos-a2.tsv', dados), 'utf8')).map(l => l.split('\t')[0])
    expect(new Set(conceitos).size).toBe(conceitos.length)
    const arquivos = readdirSync(new URL('a2/', dados)).filter(f => f.endsWith('.txt'))
    expect(arquivos.length).toBe(24)
    for (const f of arquivos) expect(semComentario(readFileSync(new URL(`a2/${f}`, dados), 'utf8')).length, f).toBe(conceitos.length)
    for (const lang of IDIOMAS.filter(l => l !== 'zh')) expect(ler(lang, 'a2').palavras.some(p => p.k?.split(' ').includes('umbrella')), lang).toBe(true)
  })
})

// Contrato de consumo do caderno de progresso (src/main.ts listaDe/abrirPratica, src/ui/pratica.ts):
// o carregador sob demanda resolve os 50 JSONs e o motor funciona igual em qualquer idioma e nível.
describe('contrato de consumo: carregarLista + campos + fluxo de prática', () => {
  const T0 = Date.UTC(2026, 11, 7, 9)

  it('carregarLista resolve os 50 JSONs (A1 e A2) iguais aos arquivos, com l/pt e tipos de a/p/k/alt/f/r', async () => {
    for (const lang of IDIOMAS) {
      for (const nivel of ['A1', 'A2'] as const) {
        const L = await carregarLista(lang, nivel)
        expect(L, `${lang}-${nivel}`).not.toBeNull()
        expect(L!, `${lang}-${nivel}`).toEqual(ler(lang, nivel.toLowerCase()))
        expect(L!.lang).toBe(lang)
        expect(L!.nivel).toBe(nivel)
        expect(L!.v).toBe(1)
        for (const p of L!.palavras) {
          const ctx = `${lang}-${nivel} ${p.l}`
          expect(typeof p.l, ctx).toBe('string')
          expect(p.l.length, ctx).toBeGreaterThan(0)
          expect(typeof p.pt, ctx).toBe('string')
          if (p.a !== undefined) expect(typeof p.a, ctx).toBe('string')
          if (p.p !== undefined) expect(typeof p.p, ctx).toBe('string')
          if (p.k !== undefined) expect(typeof p.k, ctx).toBe('string')
          if (p.r !== undefined) expect(typeof p.r, ctx).toBe('number')
          if (p.alt !== undefined) for (const f of p.alt) expect(typeof f, ctx).toBe('string')
          if (p.f !== undefined) for (const f of p.f) expect(typeof f, ctx).toBe('string')
        }
      }
    }
    // chinês: pronúncia (pinyin) em toda palavra do A1; japonês: alternativas em kana; francês: flexões
    const zh = (await carregarLista('zh'))!
    for (const p of zh.palavras) expect(p.p, p.l).toBeTruthy()
    expect((await carregarLista('ja'))!.palavras.filter(p => p.alt?.length).length).toBeGreaterThan(100)
    expect((await carregarLista('fr'))!.palavras.filter(p => p.f?.length).length).toBeGreaterThan(100)
  })

  it('idioma sem lista (Cairo usa arz, acervo tem ar) e nível inexistente devolvem null sem quebrar o caderno', async () => {
    expect(temLista('arz')).toBe(false)
    expect(await carregarLista('arz')).toBeNull()
    expect(await carregarLista('arz', 'A2')).toBeNull()
    expect(temLista('de', 'B1')).toBe(false)
    expect(await carregarLista('de', 'B1')).toBeNull()
  })

  it('fluxo conhecer→reconhecer→lembrar e fila valem em zh-A1 (pinyin), ja-A1 (kana), fr-A1, ar-A1 e de-A2', async () => {
    for (const [lang, nivel] of [['zh', 'A1'], ['ja', 'A1'], ['fr', 'A1'], ['ar', 'A1'], ['de', 'A2']] as const) {
      const L = (await carregarLista(lang, nivel))!
      const s = emptyVocabStore()
      const p = L.palavras[0]
      // fila de um caderno novo: só "conhecer", por frequência
      const fila = filaPratica(L, s, T0, 4)
      expect(fila.length, `${lang}-${nivel}`).toBe(4)
      for (const item of fila) expect(item.tipo).toBe('conhecer')
      const rs = fila.map(i => i.palavra.r ?? Number.MAX_SAFE_INTEGER)
      expect([...rs].sort((a, b) => a - b)).toEqual(rs)
      // ciclo de prática registra na fila única do idioma da lista
      expect(estadoPalavra(entradaDe(s, lang, p))).toBe('nova')
      registrarPratica(s, L, p, 'conhecer', false, T0)
      expect(estadoPalavra(entradaDe(s, lang, p))).toBe('vista')
      registrarPratica(s, L, p, 'reconhecer', true, T0)
      expect(estadoPalavra(entradaDe(s, lang, p))).toBe('reconhece')
      registrarPratica(s, L, p, 'lembrar', true, T0)
      expect(estadoPalavra(entradaDe(s, lang, p))).toBe('produz')
      const prog = progressoLista(L, s)
      expect(prog.total).toBe(L.palavras.length)
      expect(prog.por.produz).toBe(1)
      expect(prog.por.nova).toBe(L.palavras.length - 1)
      // errar derruba e a palavra volta ao topo da fila como "lembrar"
      registrarPratica(s, L, p, 'lembrar', false, T0)
      expect(filaPratica(L, s, T0, 1)[0]).toEqual({ palavra: p, tipo: 'lembrar' })
      // resposta escrita confere com o lema (com artigo quando houver)
      expect(confere(lang, p, termoAlvo(p)), `${lang} ${p.l}`).toBe(true)
      expect(confere(lang, p, 'resposta-errada'), `${lang} ${p.l}`).toBe(false)
    }
    // pinyin sem tom/número vale no chinês; alternativa curada em kana vale no japonês
    const zh = (await carregarLista('zh'))!
    const shi = zh.palavras.find(x => x.l === '是')!
    expect(confere('zh', shi, 'shi')).toBe(true)
    expect(confere('zh', shi, 'SHI4')).toBe(true)
    const ja = (await carregarLista('ja'))!
    const da = ja.palavras.find(x => x.l === 'だ')!
    expect(confere('ja', da, 'です')).toBe(true)
    // A2 alemão: artigo + flexão não valem, lema vale
    const de2 = (await carregarLista('de', 'A2'))!
    const einfach = de2.palavras.find(x => x.l === 'einfach')!
    expect(confere('de', einfach, 'einfach')).toBe(true)
    expect(confere('de', einfach, 'einfache')).toBe(false)
  })
})
