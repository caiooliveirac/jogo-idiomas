// API da conversa livre: Kyoto. Arquivo da zona da cidade (ajudante em server/teste-api.ts).
import { describe, expect, it } from 'vitest'
import { FICHAS_KYOTO } from '../src/content/conversa/kyoto.ts'
import { subir } from './teste-api.ts'
import { VOZ_PADRAO, VOZ_POR_MORADOR, vozDoMorador } from './vozes.ts'

const turno = (id: string, entrada: string, npc = 'haruto') => ({ turno: id, cidade: 'kyoto', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500 })

describe('Kyoto (japonês) pela API — #476: Fumiko, Kazuo-san e Kōsei', () => {
  it('os 3 novos respondem em japonês no modo local, sem erro 500 e sem venda', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of ['fumiko', 'kazuo', 'kosei']) {
      const a = await ap('POST', '/conversa/turno', turno(`t-476-${npc}-1`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.metricas.origem, npc).toBe('local')
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toBeTruthy()
      expect(a.corpo.resultado.venda, npc).toBeNull()
    }
    // pedir o dango (único item comprável de Kyoto) não vende com os novos: não têm oferece
    const b = await ap('POST', '/conversa/turno', turno('t-476-fum02', 'だんごをください', 'fumiko'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toBeNull()
  })
  it('o objeto citado gera evidência ja.lex.* e o caderno de japonês registra; nenhum vende', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const f = await ap('POST', '/conversa/turno', turno('t-476-fum03', 'さかなが好きです', 'fumiko'))
    expect(f.status).toBe(200)
    expect(f.corpo.resultado.venda).toBeNull()
    expect(f.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toEqual(expect.arrayContaining(['ja.lex.さかな', 'ja.gram.ga-suki']))
    const z = await ap('POST', '/conversa/turno', turno('t-476-kaz01', 'トイレはありますか', 'kazuo'))
    expect(z.status).toBe(200)
    expect(z.corpo.resultado.venda).toBeNull()
    expect(z.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toContain('ja.lex.トイレ')
    const k = await ap('POST', '/conversa/turno', turno('t-476-kos01', 'そうじをしませんか', 'kosei'))
    expect(k.status).toBe(200)
    expect(k.corpo.resultado.venda).toBeNull()
    expect(k.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toContain('ja.lex.そうじ')
    const c = await ap('GET', '/conta/caderno?lang=ja')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids).toEqual(expect.arrayContaining(['ja.lex.さかな', 'ja.lex.トイレ', 'ja.lex.そうじ']))
  })
  it('#791: Tanaka confirma venda pela API (dango 200) em kana e romaji; pergunta e saldo insuficiente recusam', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const [id, txt] of [['t-791-01', 'だんごをください'], ['t-791-02', 'dango o kudasai']] as const) {
      const r = await ap('POST', '/conversa/turno', turno(id, txt, 'tanaka'))
      expect(r.status, txt).toBe(200)
      expect(r.corpo.resultado.venda, txt).toEqual({ item: 'dango', preco: 200, pt: 'dango' })
    }
    const q = await ap('POST', '/conversa/turno', turno('t-791-03', 'だんごはなんですか？', 'tanaka'))
    expect(q.status).toBe(200)
    expect(q.corpo.resultado.venda).toBeNull()
    const pobre = await ap('POST', '/conversa/turno', { ...turno('t-791-04', 'だんごをください', 'tanaka'), dinheiro: 100 })
    expect(pobre.status).toBe(200)
    expect(pobre.corpo.resultado.venda).toBeNull()
  })
  it('#492: a grafia em kanji das lições (魚, 机, 朝ごはん) gera evidência pela API e entra no caderno', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const [id, npc, txt, item] of [['f', 'fumiko', '魚が好きです', 'ja.lex.さかな'], ['z', 'kazuo', '机はありますか', 'ja.lex.つくえ'], ['k', 'kosei', '7時から朝ごはんですね', 'ja.lex.朝ご飯']]) {
      const r = await ap('POST', '/conversa/turno', turno(`t-492-api-${id}`, txt, npc))
      expect(r.status, npc).toBe(200)
      expect(r.corpo.resultado.venda, npc).toBeNull()
      expect(r.corpo.resultado.evidencias.map((e: { item: string }) => e.item), npc).toContain(item)
    }
    const c = await ap('GET', '/conta/caderno?lang=ja')
    expect(c.status).toBe(200)
    expect(c.corpo.caderno.itens.map((i: { id: string }) => i.id)).toEqual(expect.arrayContaining(['ja.lex.さかな', 'ja.lex.つくえ', 'ja.lex.朝ご飯']))
  })
  it('#866: os 12 moradores promovidos respondem pela API sem erro nem venda, e todas as 18 vozes resolvem por gênero', async () => {
    const promovidos = ['sakura', 'yuki', 'daiki', 'ren', 'aoi', 'sora', 'sota', 'naoko', 'sato', 'kenji', 'yamada', 'mika'] as const
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of promovidos) {
      const r = await ap('POST', '/conversa/turno', turno(`t-866-${npc}-1`, '', npc))
      expect(r.status, npc).toBe(200)
      expect(r.corpo.resultado.metricas.origem, npc).toBe('local')
      expect(r.corpo.resultado.resposta.fala[0].orig, npc).toBeTruthy()
      expect(r.corpo.resultado.venda, npc).toBeNull()
      const genero = FICHAS_KYOTO[npc].genero!
      expect(vozDoMorador('kyoto', npc, 'ja', genero), npc).toBe(VOZ_PADRAO.ja[genero].id)
    }
    for (const npc of ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei'] as const) {
      expect(vozDoMorador('kyoto', npc, 'ja', FICHAS_KYOTO[npc].genero), npc).toBe(VOZ_POR_MORADOR.kyoto[npc].id)
    }
  })
})
