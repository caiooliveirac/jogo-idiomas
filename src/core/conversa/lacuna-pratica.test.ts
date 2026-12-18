// Revisão de palavra (`v:<chave>`) como lacuna numa frase real (#1125): `cloze.ts` agora tem chamador em runtime.
// A correção é a do cloze (trema e artigo contam), a evidência é a mesma da prática do Caderno.
import { describe, expect, it } from 'vitest'
import { emptyVocabStore, saveWord, type VocabEntry } from '../vocab.ts'
import { avaliarPratica, situacaoDeLacuna, type RespostaPratica } from './fontes.ts'
import { registroVazio } from './motor.ts'

const T0 = 1_700_000_000_000

function entrada(termo: string, fala?: string, pt = ''): VocabEntry {
  return saveWord(emptyVocabStore(), {
    lang: 'de', termo, pt, contexto: 'A1 hug_oi', fonte: 'dialogo', now: T0,
    ...(fala ? { audio: { clipId: 'lacuna-teste', file: 'lacuna-teste.mp3', scene: 'A1', line: { who: 'hug', de: fala, pt: '' } } } : {}),
  })
}

const resposta = (texto: string, extra: Partial<RespostaPratica> = {}): RespostaPratica => ({ texto, canal: 'escrita', revelou: false, copiou: false, viuAlvoHaMs: null, ...extra })
const opts = { lang: 'de', itens: [], t: T0 + 1000, tentativa: 'p-lacuna', origem: 'revisao' as const }

describe('situacaoDeLacuna', () => {
  it('nasce da frase que o jogador ouviu e não mostra a resposta na tela', () => {
    const e = entrada('die Brezel', 'Ich möchte eine Brezel, bitte.', 'o pretzel')
    const sit = situacaoDeLacuna(e, { cidade: 'freiburg' })!
    expect(sit).toMatchObject({ tipo: 'lacuna', alvo: `v:${e.key}`, cidade: 'freiburg', deixa: null, npc: '' })
    expect(sit.cloze!.frase).toBe('Ich möchte ___, bitte.')
    expect(sit.aceitas).toEqual([{ orig: 'eine Brezel', rom: '', pt: 'o pretzel' }])
    // O que vai para a tela (pedido, frase, pista) não entrega a palavra.
    expect(`${sit.pedido} ${sit.cloze!.frase} ${sit.cloze!.pista ?? ''}`.toLowerCase()).not.toContain('brezel')
  })

  it('sem frase real da palavra, não inventa contexto', () => {
    expect(situacaoDeLacuna(entrada('die Brezel'))).toBeNull()
  })
})

describe('avaliarPratica em lacuna', () => {
  const e = entrada('das Brötchen', 'Ich nehme ein Brötchen.', 'o pãozinho')
  const sit = situacaoDeLacuna(e)!

  it('acerto sem ajuda vira recuperação da palavra, com o retorno do cloze', () => {
    const r = avaliarPratica(registroVazio(), sit, resposta('ein Brötchen'), opts)
    expect(r.veredito).toBe('sozinho')
    expect(r.evidencias).toEqual([expect.objectContaining({ item: `v:${e.key}`, modo: 'autonoma', canal: 'escrita', pista: 'Ich nehme ___.' })])
    expect(r.feedback).toBeTruthy()
  })

  it('trema conta: "Brotchen" não passa (a comparação frouxa das outras situações aceitaria)', () => {
    const r = avaliarPratica(registroVazio(), sit, resposta('ein Brotchen'), opts)
    expect(r.veredito).toBe('nao-reconheci')
    expect(r.evidencias.every(x => x.modo === 'exposicao')).toBe(true)
    expect(r.feedback).toBeTruthy()
    expect(r.feedback!.toLowerCase()).not.toContain('brötchen')
    // Mesma situação sem o cloze: a régua frouxa aceitaria — é o que a lacuna evita.
    const frouxa = avaliarPratica(registroVazio(), { ...sit, cloze: undefined }, resposta('ein Brotchen'), opts)
    expect(frouxa.veredito).toBe('sozinho')
  })

  it('resposta revelada e copiada fica como apoio, nunca recuperação', () => {
    const r = avaliarPratica(registroVazio(), sit, resposta('ein Brötchen', { revelou: true, copiou: true }), opts)
    expect(r.veredito).toBe('apoio')
    expect(r.evidencias.every(x => x.modo === 'assistida')).toBe(true)
  })
})
