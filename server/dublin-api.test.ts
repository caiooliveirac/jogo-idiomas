// API da conversa livre: Dublin (#920: 8 moradores promovidos, venda e vozes; #946: mala e reuso pela API).
import { describe, expect, it } from 'vitest'
import { FICHAS_DUBLIN } from '../src/content/conversa/dublin.ts'
import { parecePortuguesBr } from '../src/core/conversa/escrita.ts'
import type { Contexto } from '../src/core/conversa/tipos.ts'
import { DAY_MS, dueWords, emptyVocabStore, review, saveWord } from '../src/core/vocab.ts'
import type { ModeloComSinal } from './modelo.ts'
import { subir } from './teste-api.ts'
import { VOZ_PADRAO, VOZ_POR_MORADOR, vozDoMorador } from './vozes.ts'

const COM_VOZ_DEDICADA = ['ciaran', 'aoife', 'niamh', 'maeve', 'orla', 'seamus', 'eoin'] as const
const PROMOVIDOS = ['siobhan', 'declan', 'padraig', 'aisling', 'eoin', 'fiona', 'ronan', 'colin'] as const
const SEM_VOZ_DEDICADA = ['siobhan', 'declan', 'padraig', 'aisling', 'fiona', 'ronan', 'colin'] as const
const NAO_VENDEM_PROMOVIDOS = ['siobhan', 'declan', 'aisling', 'eoin', 'fiona', 'ronan', 'colin'] as const

const turnoPromovido = (id: string, entrada: string, npc = 'ciaran') => ({
  turno: id, cidade: 'dublin', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 2000,
})

describe('Dublin (inglês) pela API — #920: 8 moradores promovidos, venda e vozes', () => {
  it('abertura em POST /conversa/turno para os 8 promovidos retorna 200, fala em inglês válida e venda: null', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of PROMOVIDOS) {
      const r = await ap('POST', '/conversa/turno', turnoPromovido(`t-920-abre-${npc}`, '', npc))
      expect(r.status, npc).toBe(200)
      expect(r.corpo.resultado.metricas.origem, npc).toBe('local')
      const fala = r.corpo.resultado.resposta.fala[0]?.orig as string
      expect(fala, npc).toBeTruthy()
      expect(parecePortuguesBr(fala, 'en'), npc).toBe(false)
      expect(fala, npc).not.toMatch(/[぀-ヿ一-鿿؀-ۿ]/u)
      expect(r.corpo.resultado.venda, npc).toBeNull()
      const vozEsperada = VOZ_POR_MORADOR.dublin[npc]?.id ?? VOZ_PADRAO.en[FICHAS_DUBLIN[npc].genero!].id
      expect(r.corpo.voz.voiceId, npc).toBe(vozEsperada)
    }
  })

  it('Pádraig vende dublin-stew-veg (450 centavos) pela API; os outros 7 promovidos recusam venda mesmo com pedido explícito', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})

    const p = await ap('POST', '/conversa/turno', turnoPromovido('t-920-padraig-veg', 'Can I have a bag of vegetables, please?', 'padraig'))
    expect(p.status).toBe(200)
    expect(p.corpo.resultado.venda).toMatchObject({ item: 'dublin-stew-veg', preco: 450 })

    for (const npc of NAO_VENDEM_PROMOVIDOS) {
      for (const pedido of ['Can I have a bag of vegetables, please?', 'A cup of tea, please!']) {
        const r = await ap('POST', '/conversa/turno', turnoPromovido(`t-920-nv-${npc}-${pedido.length}`, pedido, npc))
        expect(r.status, `${npc}: ${pedido}`).toBe(200)
        expect(r.corpo.resultado.venda, `${npc}: ${pedido}`).toBeNull()
      }
    }
  })

  it('vozDoMorador resolve voz dedicada para os 7 moradores com voz própria (incl. eoin #912) e VOZ_PADRAO.en[genero] para os demais', () => {
    for (const npc of COM_VOZ_DEDICADA) {
      const genero = FICHAS_DUBLIN[npc].genero
      expect(vozDoMorador('dublin', npc, 'en', genero), npc).toBe(VOZ_POR_MORADOR.dublin[npc].id)
    }
    for (const npc of SEM_VOZ_DEDICADA) {
      const genero = FICHAS_DUBLIN[npc].genero!
      expect(vozDoMorador('dublin', npc, 'en', genero), npc).toBe(VOZ_PADRAO.en[genero].id)
    }
  })
})

const T0 = Date.UTC(2026, 11, 7, 10)
const turnoMala = (id: string, npc: string, entrada: string, agora = T0, revisar: string[] = []) => ({
  turno: id, cidade: 'dublin', npc, entrada, nivel: 'A1', hora: 10, tJogo: agora, dinheiro: 500, revisar,
})

describe('Dublin: mala pela API', () => {
  it('Ciarán e Eoin respondem localmente sem API paga', async () => {
    const ap = (await subir(async () => null))()
    await ap('POST', '/conta', {})
    for (const npc of ['ciaran', 'eoin']) {
      const r = await ap('POST', '/conversa/turno', turnoMala('t-dub-local-' + npc, npc, 'Hello!'))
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
    const inicial = await ap('POST', '/conversa/turno', turnoMala('t-dub-reuso-01', 'ciaran', 'I found a green bag. I can find the owner.'))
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
      const r = await ap('POST', '/conversa/turno', turnoMala('t-dub-reuso-' + npc, npc, 'Any news about the green bag?', agora, revisar))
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
