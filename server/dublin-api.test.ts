// API da conversa livre: Dublin. Arquivo da zona da cidade (ajudante em server/teste-api.ts).
import { describe, expect, it } from 'vitest'
import { FICHAS_DUBLIN } from '../src/content/conversa/dublin.ts'
import { parecePortuguesBr } from '../src/core/conversa/escrita.ts'
import { subir } from './teste-api.ts'
import { VOZ_PADRAO, VOZ_POR_MORADOR, vozDoMorador } from './vozes.ts'

const ORIGINAIS = ['ciaran', 'aoife', 'niamh', 'maeve', 'orla', 'seamus'] as const
const PROMOVIDOS = ['siobhan', 'declan', 'padraig', 'aisling', 'eoin', 'fiona', 'ronan', 'colin'] as const
const NAO_VENDEM_PROMOVIDOS = ['siobhan', 'declan', 'aisling', 'eoin', 'fiona', 'ronan', 'colin'] as const

const turno = (id: string, entrada: string, npc = 'ciaran') => ({
  turno: id, cidade: 'dublin', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 2000,
})

describe('Dublin (inglês) pela API — #920: 8 moradores promovidos, venda e vozes', () => {
  it('abertura em POST /conversa/turno para os 8 promovidos retorna 200, fala em inglês válida e venda: null', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of PROMOVIDOS) {
      const r = await ap('POST', '/conversa/turno', turno(`t-920-abre-${npc}`, '', npc))
      expect(r.status, npc).toBe(200)
      expect(r.corpo.resultado.metricas.origem, npc).toBe('local')
      const fala = r.corpo.resultado.resposta.fala[0]?.orig as string
      expect(fala, npc).toBeTruthy()
      expect(parecePortuguesBr(fala, 'en'), npc).toBe(false)
      expect(fala, npc).not.toMatch(/[぀-ヿ一-鿿؀-ۿ]/u)
      expect(r.corpo.resultado.venda, npc).toBeNull()
      expect(r.corpo.voz.voiceId, npc).toBe(VOZ_PADRAO.en[FICHAS_DUBLIN[npc].genero!].id)
    }
  })

  it('Pádraig vende dublin-stew-veg (450 centavos) pela API; os outros 7 promovidos recusam venda mesmo com pedido explícito', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})

    const p = await ap('POST', '/conversa/turno', turno('t-920-padraig-veg', 'Can I have a bag of vegetables, please?', 'padraig'))
    expect(p.status).toBe(200)
    expect(p.corpo.resultado.venda).toMatchObject({ item: 'dublin-stew-veg', preco: 450 })

    for (const npc of NAO_VENDEM_PROMOVIDOS) {
      for (const pedido of ['Can I have a bag of vegetables, please?', 'A cup of tea, please!']) {
        const r = await ap('POST', '/conversa/turno', turno(`t-920-nv-${npc}-${pedido.length}`, pedido, npc))
        expect(r.status, `${npc}: ${pedido}`).toBe(200)
        expect(r.corpo.resultado.venda, `${npc}: ${pedido}`).toBeNull()
      }
    }
  })

  it('vozDoMorador resolve voz dedicada para os 6 originais e VOZ_PADRAO.en[genero] para os 8 promovidos', () => {
    for (const npc of ORIGINAIS) {
      const genero = FICHAS_DUBLIN[npc].genero
      expect(vozDoMorador('dublin', npc, 'en', genero), npc).toBe(VOZ_POR_MORADOR.dublin[npc].id)
    }
    for (const npc of PROMOVIDOS) {
      const genero = FICHAS_DUBLIN[npc].genero!
      expect(vozDoMorador('dublin', npc, 'en', genero), npc).toBe(VOZ_PADRAO.en[genero].id)
    }
  })
})
