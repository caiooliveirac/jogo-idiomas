// API da conversa livre: Xi'an. Arquivo da zona da cidade (ajudante em server/teste-api.ts).
import { describe, expect, it } from 'vitest'
import { subir } from './teste-api.ts'

describe("Xi'an (mandarim) pela API (#461, #519)", () => {
  const xa = (id: string, entrada: string, npc = 'xiaoyun') => ({ turno: id, cidade: 'xian', npc, entrada, nivel: 'A1', hora: 9, tJogo: 1, dinheiro: 500 })
  it('abertura e turno local com os 3 novos moradores, em mandarim, sem erro 500', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const esperado: Record<string, RegExp> = { xiaoyun: /早上好|你好/, laobai: /肉夹馍/, yangayi: /皮影/ }
    for (const [npc, re] of Object.entries(esperado)) {
      const a = await ap('POST', '/conversa/turno', xa(`t-xa-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.metricas.origem).toBe('local')
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toMatch(re)
      const b = await ap('POST', '/conversa/turno', xa(`t-xa-${npc}-1`, 'xiexie', npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.sentido, npc).toBe('agradeceu')
    }
  })
  it('objeto perguntado é ensinado (hanzi e pinyin) e os 3 novos não vendem', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', xa('t-xa-obj-1', '凉皮是什么？', 'laobai'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toBe('这是凉皮。')
    expect(a.corpo.resultado.venda).toBeNull()
    const b = await ap('POST', '/conversa/turno', xa('t-xa-obj-2', 'piying shi shenme?', 'yangayi'))
    expect(b.corpo.resultado.resposta.fala[0].orig).toBe('这是皮影。')
    expect(b.corpo.resultado.venda).toBeNull()
    for (const npc of ['xiaoyun', 'laobai', 'yangayi']) {
      const c = await ap('POST', '/conversa/turno', xa(`t-xa-nv-${npc}`, '我要这个', npc))
      expect(c.status, npc).toBe(200)
      expect(c.corpo.resultado.venda, npc).toBeNull()
    }
  })
  it('#823: só o Lǎo Mǎ vende paomo (300) pela API', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', xa('t-xa-lm-1', '我要这个', 'laoma'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.venda).toMatchObject({ item: 'paomo', preco: 300 })
    const b = await ap('POST', '/conversa/turno', xa('t-xa-lm-2', '我要一碗泡馍', 'laoma'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toMatchObject({ item: 'paomo', preco: 300 })
    const d = await ap('POST', '/conversa/turno', xa('t-xa-lm-7', '来一碗泡馍', 'laoma'))
    expect(d.status).toBe(200)
    expect(d.corpo.resultado.venda).toMatchObject({ item: 'paomo', preco: 300 })
    const c = await ap('POST', '/conversa/turno', xa('t-xa-lm-3', '服务员，我要这个', 'laoma'))
    expect(c.corpo.resultado.venda).toMatchObject({ item: 'paomo', preco: 300 })
    // Recusa legítima: negação, pergunta e saldo insuficiente devolvem venda null.
    const neg = await ap('POST', '/conversa/turno', xa('t-xa-lm-4', '不要辣的', 'laoma'))
    expect(neg.status).toBe(200)
    expect(neg.corpo.resultado.venda).toBeNull()
    const perg = await ap('POST', '/conversa/turno', xa('t-xa-lm-5', '泡馍是什么？', 'laoma'))
    expect(perg.status).toBe(200)
    expect(perg.corpo.resultado.resposta.fala[0].orig).toBe('这是泡馍。')
    expect(perg.corpo.resultado.venda).toBeNull()
    const pobre = await ap('POST', '/conversa/turno', { ...xa('t-xa-lm-6', '我要一碗泡馍', 'laoma'), dinheiro: 100 })
    expect(pobre.status).toBe(200)
    expect(pobre.corpo.resultado.venda).toBeNull()
  })
  it('GET /conta/caderno?lang=zh devolve 200 com evidências zh.*', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', xa('t-xa-cad-1', '肉夹馍多少钱？', 'laobai'))
    await ap('POST', '/conversa/turno', xa('t-xa-cad-2', '鼓楼在哪儿？', 'xiaoyun'))
    const c = await ap('GET', '/conta/caderno?lang=zh')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids.every((id: string) => id.startsWith('zh.'))).toBe(true)
    expect(ids).toEqual(expect.arrayContaining(['zh.lex.肉夹馍', 'zh.can.perguntar-preco', 'zh.lex.鼓楼']))
  })
  it('#519: abertura e agradecimento com Lǎo Zhōu e Hé Jiě, em mandarim, sem erro 500', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const esperado: Record<string, RegExp> = { laozhou: /你好|今天很冷/, hejie: /你好|药店/ }
    for (const [npc, re] of Object.entries(esperado)) {
      const a = await ap('POST', '/conversa/turno', xa(`t-519-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.metricas.origem).toBe('local')
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toMatch(re)
      const b = await ap('POST', '/conversa/turno', xa(`t-519-${npc}-1`, 'xiexie', npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.sentido, npc).toBe('agradeceu')
    }
  })
  it('#519: objeto perguntado é ensinado (hanzi e pinyin) e os 2 novos não vendem', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', xa('t-519-obj-1', '大鼓是什么？', 'laozhou'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toBe('这是大鼓。')
    expect(a.corpo.resultado.venda).toBeNull()
    const b = await ap('POST', '/conversa/turno', xa('t-519-obj-2', 'tiwenji shi shenme?', 'hejie'))
    expect(b.corpo.resultado.resposta.fala[0].orig).toBe('这是体温计。')
    expect(b.corpo.resultado.venda).toBeNull()
    const c = await ap('POST', '/conversa/turno', xa('t-519-obj-3', 're cha shi shenme?', 'laozhou'))
    expect(c.corpo.resultado.resposta.fala[0].orig).toBe('这是热茶。')
    expect(c.corpo.resultado.venda).toBeNull()
    for (const npc of ['laozhou', 'hejie']) {
      const d = await ap('POST', '/conversa/turno', xa(`t-519-nv-${npc}`, '我要这个', npc))
      expect(d.status, npc).toBe(200)
      expect(d.corpo.resultado.venda, npc).toBeNull()
    }
  })
  it('#519: GET /conta/caderno?lang=zh registra a evidência do Lǎo Zhōu e da Hé Jiě', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', xa('t-519-cad-1', '大鼓是什么？', 'laozhou'))
    await ap('POST', '/conversa/turno', xa('t-519-cad-2', 'tiwenji shi shenme?', 'hejie'))
    const c = await ap('GET', '/conta/caderno?lang=zh')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids.every((id: string) => id.startsWith('zh.'))).toBe(true)
    expect(ids).toEqual(expect.arrayContaining(['zh.lex.大鼓', 'zh.lex.体温计']))
  })
  it('#868: os 4 promovidos (liushifu, aqiang, fangli, sujing) respondem pela API em mandarim, ensinam objetos e nunca vendem', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const [npc, obj, esperado] of [
      ['liushifu', '大雁塔是什么？', '这是大雁塔。'],
      ['aqiang', '鼓槌是什么？', '这是鼓槌。'],
      ['fangli', '充电线是什么？', '这是充电线。'],
      ['sujing', '快递是什么？', '这是快递。'],
    ] as const) {
      const a = await ap('POST', '/conversa/turno', xa(`t-868-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toMatch(/[一-鿿]/u)
      const b = await ap('POST', '/conversa/turno', xa(`t-868-${npc}-obj`, obj, npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.fala[0].orig, npc).toBe(esperado)
      expect(b.corpo.resultado.venda, npc).toBeNull()
      const v = await ap('POST', '/conversa/turno', xa(`t-868-${npc}-nv`, '服务员，我要这个', npc))
      expect(v.status, npc).toBe(200)
      expect(v.corpo.resultado.venda, npc).toBeNull()
    }
  })
})
