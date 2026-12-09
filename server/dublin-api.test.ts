// Reuso no motor já disponível. A máquina dos cinco tempos depende de t1/t2.
import { describe, expect, it } from 'vitest'
import { subir } from './teste-api.ts'
import type { ModeloComSinal } from './modelo.ts'
import type { Contexto } from '../src/core/conversa/tipos.ts'
import { DAY_MS, dueWords, emptyVocabStore, review, saveWord } from '../src/core/vocab.ts'

const T0 = Date.UTC(2026, 11, 7, 10)
const turno = (id: string, npc: string, entrada: string, agora = T0, revisar: string[] = []) => ({
  turno: id, cidade: 'dublin', npc, entrada, nivel: 'A1', hora: 10, tJogo: agora, dinheiro: 500, revisar,
})

describe('Dublin: mala pela API', () => {
  it('Ciarán e Eoin respondem localmente sem API paga', async () => {
    const ap = (await subir(async () => null))()
    await ap('POST', '/conta', {})
    for (const npc of ['ciaran', 'eoin']) {
      const r = await ap('POST', '/conversa/turno', turno('t-dub-local-' + npc, npc, 'Hello!'))
      expect(r.status).toBe(200)
      expect(r.corpo.resultado.metricas).toMatchObject({ origem: 'local', custoUsd: 0 })
      expect(r.corpo.resultado.resposta.fala[0].orig).toMatch(/Hello|Morning/)
    }
  })

  it('no dia seguinte, promessa e notícia chegam aos três moradores com a revisão vencida', async () => {
    let agora = T0
    const contextos: Record<string, Contexto> = {}
    const modelo: ModeloComSinal = async ({ ficha, contexto }) => {
      contextos[ficha.id] = contexto
      if (agora !== T0) return null
      return {
        r: {
          fala: [{ orig: 'Grand. Let me know.', rom: '', pt: 'Ótimo. Avise-me.' }],
          sentido: 'ofereceu ajuda', entendeu: true, reformulacao: [], ensino: [], correcao: [],
          sugestoes: [], lembrar: [
            { tipo: 'contou', texto: 'O jogador encontrou a mala verde na plataforma dois.', importancia: 3, privada: false, quem: '', corrige: '' },
            { tipo: 'prometeu', texto: 'O jogador prometeu procurar o dono da mala verde.', importancia: 3, privada: false, quem: 'jogador', corrige: '' },
          ],
          mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'mala verde', acao: 'nenhuma', item: '',
        },
        m: { modelo: 'teste', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
      }
    }
    const ap = (await subir({ modelo, agora: () => agora }))()
    await ap('POST', '/conta', {})
    const inicial = await ap('POST', '/conversa/turno', turno('t-dub-reuso-01', 'ciaran', 'I found a green bag. I can find the owner.'))
    expect(inicial.status).toBe(200)
    expect(inicial.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toEqual(expect.arrayContaining(['en.lex.green-bag', 'en.lex.owner']))
    const vocab = emptyVocabStore()
    for (const termo of ['green bag', 'owner', 'luggage tag']) {
      saveWord(vocab, { lang: 'en', termo, contexto: 'Connolly', fonte: 'dialogo', now: T0 })
      review(vocab, termo, 'recuperou', { lang: 'en', now: T0 })
    }
    expect(dueWords(vocab, { now: T0, lang: 'en' })).toEqual([])
    agora += DAY_MS
    const revisar = dueWords(vocab, { now: agora, lang: 'en' }).map(e => e.termo)
    expect(revisar).toHaveLength(3)
    for (const npc of ['ciaran', 'maeve', 'eoin']) {
      const r = await ap('POST', '/conversa/turno', turno('t-dub-reuso-' + npc, npc, 'Any news about the green bag?', agora, revisar))
      expect(r.status).toBe(200)
      expect(contextos[npc].revisar).toEqual(expect.arrayContaining(revisar))
      expect(contextos[npc].lembrancas).toEqual(expect.arrayContaining([
        expect.objectContaining({ tipo: npc === 'ciaran' ? 'contou' : 'ouviu', texto: expect.stringContaining('mala verde'), importancia: 3 }),
      ]))
    }
    expect(contextos.ciaran.lembrancas).toContainEqual(expect.objectContaining({ tipo: 'prometeu', estado: 'aberta' }))
    for (const npc of ['maeve', 'eoin']) {
      expect(contextos[npc].lembrancas).toContainEqual(expect.objectContaining({ tipo: 'ouviu', fonte: 'Ciarán Byrne' }))
      expect(contextos[npc].lembrancas.some(l => l.tipo === 'prometeu')).toBe(false)
    }
  })
})
