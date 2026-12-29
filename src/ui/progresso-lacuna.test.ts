// Caderno › Revisão (#1125): a palavra vencida volta primeiro como lacuna numa frase que o jogador já ouviu
// (`cloze.ts` com chamador em runtime). Sem navegador: mini-DOM de `progresso-teste-dom.ts`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { curriculoDe } from '../content/curriculo/index.ts'
import { world } from '../content/world.ts'
import type { ResultadoPratica, Situacao } from '../core/conversa/fontes.ts'
import type { Evidencia } from '../core/conversa/tipos.ts'
import { emptyVocabStore, saveWord, type VocabEntry } from '../core/vocab.ts'
import { criarConta } from './conta.ts'
import { criarProgresso } from './progresso.ts'
import { criarRaizDom } from './progresso-teste-dom.ts'

const T0 = Date.UTC(2026, 11, 8, 12, 0)

function palavra(): VocabEntry {
  return saveWord(emptyVocabStore(), {
    lang: 'de', termo: 'das Brötchen', pt: 'o pãozinho', contexto: 'A1 hug_oi', fonte: 'dialogo', now: T0,
    audio: { clipId: 'lacuna-ui', file: 'lacuna-ui.mp3', scene: 'A1', line: { who: 'hug', de: 'Ich nehme ein Brötchen.', pt: 'Vou levar um pãozinho.' } },
  })
}

function montar(vencidas: VocabEntry[]) {
  const storage = new Map<string, string>()
  const conta = criarConta({
    vocabLocal: () => ({ v: 1, entries: {} }),
    aoVocabDaConta: () => undefined,
    agora: () => T0,
    armazenamento: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => { storage.set(k, v) } },
    fetch: (async () => { throw new Error('sem rede') }) as typeof fetch,
  })
  const dom = criarRaizDom()
  const praticados: { evs: Evidencia[]; r: ResultadoPratica; sit: Situacao }[] = []
  const pg = criarProgresso({
    raiz: dom.raiz, conta,
    lang: () => 'de', nomeIdioma: () => 'alemão', curriculo: () => curriculoDe('de'),
    city: () => world.cities.freiburg.content, fichas: () => FICHAS.freiburg, nivel: () => 'A1',
    vencidas: () => vencidas, agora: () => T0 + 60_000,
    aoPraticar: (evs, r, sit) => { praticados.push({ evs, r, sit }) },
  })
  return { pg, dom, praticados }
}

describe('Caderno › revisão de palavra como lacuna', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { activeElement: null })
    vi.stubGlobal('CSS', { escape: (s: string) => s })
  })
  afterEach(() => { vi.unstubAllGlobals() })

  it('"Tentar agora" abre a frase com lacuna e o acerto conta para a própria palavra', () => {
    const e = palavra()
    const { pg, dom, praticados } = montar([e])
    pg.abrir()
    dom.clicar({ acao: 'praticar', origem: 'revisao', id: `v:${e.key}`, k: `rev-v:${e.key}` })
    expect(dom.slots.pg.dataset.tela).toBe('pratica')
    const tela = dom.slots.corpo.innerHTML
    expect(tela).toContain('frase com lacuna')
    expect(tela).toContain('class="pg-lacuna"')
    expect(tela).toContain('Ich nehme ___.')
    expect(tela).toContain('A palavra que falta')
    // Antes de responder (e sem revelar), a palavra não está na tela.
    expect(tela).not.toContain('Brötchen')

    dom.enviarPratica('ein Brötchen')
    expect(praticados).toHaveLength(1)
    expect(praticados[0].sit.tipo).toBe('lacuna')
    expect(praticados[0].r.veredito).toBe('sozinho')
    expect(praticados[0].evs).toEqual([expect.objectContaining({ item: `v:${e.key}`, modo: 'autonoma', origem: 'revisao' })])
    expect(dom.slots.retorno.innerHTML).toContain('pg-feedback-lacuna')
  })

  it('erro de trema não passa e o retorno não entrega a palavra', () => {
    const e = palavra()
    const { pg, dom, praticados } = montar([e])
    pg.abrir()
    dom.clicar({ acao: 'praticar', origem: 'revisao', id: `v:${e.key}`, k: `rev-v:${e.key}` })
    dom.enviarPratica('ein Brotchen')
    expect(praticados[0].r.veredito).toBe('nao-reconheci')
    const retorno = dom.slots.retorno.innerHTML
    expect(retorno).toContain('Ainda não é a palavra da lacuna')
    expect(retorno).toContain('pg-feedback-lacuna')
    expect(retorno).not.toContain('Brötchen')
  })

  it('palavra sem frase real: segue a prática de antes, sem lacuna', () => {
    const e = saveWord(emptyVocabStore(), { lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'A1 hug_oi', fonte: 'dialogo', now: T0 })
    const { pg, dom } = montar([e])
    pg.abrir()
    dom.clicar({ acao: 'praticar', origem: 'revisao', id: `v:${e.key}`, k: `rev-v:${e.key}` })
    expect(dom.slots.pg.dataset.tela).toBe('pratica')
    expect(dom.slots.corpo.innerHTML).not.toContain('pg-lacuna')
  })
})
