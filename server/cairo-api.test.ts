// API da conversa livre: Cairo. Arquivo da zona da cidade (ajudante em server/teste-api.ts).
import { describe, expect, it } from 'vitest'
import { subir } from './teste-api.ts'

describe('Cairo (árabe egípcio) pela API (#517)', () => {
  const ca = (id: string, entrada: string, npc = 'salma') => ({ turno: id, cidade: 'cairo', npc, entrada, nivel: 'A1', hora: 9, tJogo: 1, dinheiro: 500 })
  it('abertura e turno local com os 5 não-sayyid (incl. hasan e tarek, #544), em árabe, sem erro 500', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of ['salma', 'nadia', 'karim', 'hasan', 'tarek']) {
      const a = await ap('POST', '/conversa/turno', ca(`t-ca-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.metricas.origem).toBe('local')
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toMatch(/[؀-ۿ]/u)
      const b = await ap('POST', '/conversa/turno', ca(`t-ca-${npc}-1`, 'شكرا', npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.sentido, npc).toBe('agradeceu')
    }
  })
  it('objeto perguntado é ensinado (árabe e latim, com o gênero certo) e os 5 não-sayyid não vendem', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', ca('t-ca-obj-1', 'شنطة', 'salma'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toBe('دي شنطة.')
    expect(a.corpo.resultado.venda).toBeNull()
    const b = await ap('POST', '/conversa/turno', ca('t-ca-obj-2', 'kitab', 'salma'))
    expect(b.corpo.resultado.resposta.fala[0].orig).toBe('ده كتاب.')
    expect(b.corpo.resultado.venda).toBeNull()
    const c = await ap('POST', '/conversa/turno', ca('t-ca-obj-3', 'تليفون', 'karim'))
    expect(c.corpo.resultado.resposta.fala[0].orig).toBe('ده تليفون.')
    // #544: objetos do Ḥasan (محطة, feminino) e do Dr. Tarek (صيدلية, feminino; دوا, masculino)
    const h = await ap('POST', '/conversa/turno', ca('t-ca-obj-h', 'محطة', 'hasan'))
    expect(h.corpo.resultado.resposta.fala[0].orig).toBe('دي محطة.')
    const t = await ap('POST', '/conversa/turno', ca('t-ca-obj-t', 'صيدلية', 'tarek'))
    expect(t.corpo.resultado.resposta.fala[0].orig).toBe('دي صيدلية.')
    const t2 = await ap('POST', '/conversa/turno', ca('t-ca-obj-t2', 'dawa', 'tarek'))
    expect(t2.corpo.resultado.resposta.fala[0].orig).toBe('ده دوا.')
    for (const npc of ['salma', 'nadia', 'karim', 'hasan', 'tarek']) {
      const d = await ap('POST', '/conversa/turno', ca(`t-ca-nv-${npc}`, 'عايز', npc))
      expect(d.status, npc).toBe(200)
      expect(d.corpo.resultado.venda, npc).toBeNull()
    }
  })
  it('só o ʿAmm Sayyid vende shai (150) pela API (#790): pedidos citando chá confirmam; عايز isolado, negação, pergunta, português e saldo insuficiente recusam', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const [i, txt] of ['عايز شاي', 'عايزة شاي', 'شاي لو سمحت', 'واحد شاي', '3ayiz shay', 'عايز طبق كشري'].entries()) {
      const r = await ap('POST', '/conversa/turno', ca(`t-ca-sy-ok-${i}`, txt, 'sayyid'))
      expect(r.status, txt).toBe(200)
      expect(r.corpo.resultado.venda, txt).toEqual({ item: 'shai', preco: 150, pt: 'copo de chá' })
    }
    for (const [i, txt] of ['عايز', 'مش عايز شاي', 'إيه ده؟ شاي؟', 'بكام الشاي؟', 'quero um chá'].entries()) {
      const r = await ap('POST', '/conversa/turno', ca(`t-ca-sy-no-${i}`, txt, 'sayyid'))
      expect(r.status, txt).toBe(200)
      expect(r.corpo.resultado.venda, txt).toBeNull()
    }
    const pobre = await ap('POST', '/conversa/turno', { ...ca('t-ca-sy-pobre', 'عايز شاي', 'sayyid'), dinheiro: 100 })
    expect(pobre.status).toBe(200)
    expect(pobre.corpo.resultado.venda).toBeNull()
  })
  it('GET /conta/caderno?lang=arz devolve 200 com evidências arz.*', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', ca('t-ca-cad-1', 'بكام الكيلو؟', 'nadia'))
    await ap('POST', '/conversa/turno', ca('t-ca-cad-2', 'رقم تليفوني واحد اتنين تلاتة', 'karim'))
    const c = await ap('GET', '/conta/caderno?lang=arz')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids.every((id: string) => id.startsWith('arz.'))).toBe(true)
    expect(ids).toEqual(expect.arrayContaining(['arz.can.perguntar-preco', 'arz.lex.كيلو', 'arz.can.dar-numeros', 'arz.lex.تليفون']))
  })
  it('#544: caderno arz registra evidência do Ḥasan (onde fica) e do Dr. Tarek (serviços, profissão)', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', ca('t-ca-544-h', 'المحطة فين؟', 'hasan'))
    await ap('POST', '/conversa/turno', ca('t-ca-544-t1', 'فيه صيدلية هنا؟', 'tarek'))
    await ap('POST', '/conversa/turno', ca('t-ca-544-t2', 'بتشتغل إيه؟', 'tarek'))
    const c = await ap('GET', '/conta/caderno?lang=arz')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids.every((id: string) => id.startsWith('arz.'))).toBe(true)
    expect(ids).toEqual(expect.arrayContaining(['arz.can.perguntar-onde-fica', 'arz.lex.محطة', 'arz.can.perguntar-por-servicos', 'arz.can.falar-do-trabalho']))
  })
  it('#552: pela API, "الجامعة"/"game"/"أهمية" não viram evidência de جامع/مية; "remedio" sem acento ensina دوا; Ḥasan e Dr. Tarek não vendem nem com o modelo propondo', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const [i, [e, npc]] of [['أنا طالب في الجامعة', 'hasan'], ['eu jogo game', 'hasan'], ['أهمية الشغل', 'tarek'], ['أنا في الدوام', 'tarek']].entries()) {
      const r = await ap('POST', '/conversa/turno', ca(`t-ca-552-fp-${i}`, e, npc))
      expect(r.status, e).toBe(200)
      expect(r.corpo.resultado.resposta.sentido, e).not.toMatch(/^perguntou/)
    }
    const r = await ap('POST', '/conversa/turno', ca('t-ca-552-pt', 'remedio?', 'tarek'))
    expect(r.corpo.resultado.resposta.fala[0].orig).toBe('ده دوا.')
    const c = await ap('GET', '/conta/caderno?lang=arz')
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids).not.toContain('arz.lex.جامع')
    expect(ids).not.toContain('arz.lex.مية')
    const vende = async () => ({ r: { fala: [{ orig: 'اتفضل!', rom: 'Itfaḍḍal!', pt: 'Tome!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'oferecer_item', item: 'shai' }, m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    const ap2 = (await subir(vende as never))()
    await ap2('POST', '/conta', {})
    for (const npc of ['hasan', 'tarek']) {
      const v = await ap2('POST', '/conversa/turno', ca(`t-ca-552-v-${npc}`, 'عايز دوا لو سمحت', npc))
      expect(v.status, npc).toBe(200)
      expect(v.corpo.resultado.venda ?? null, npc).toBeNull()
    }
  })
  it('#526: "salam alaikum" pela API é cumprimento (não encerra a conversa) e "عندك هنا" não vira evidência de دكة', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', ca('t-ca-rev-1', 'salam alaikum', 'karim'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.sentido).toBe('cumprimentou')
    expect(a.corpo.resultado.resposta.acao).not.toBe('despedir')
    const b = await ap('POST', '/conversa/turno', ca('t-ca-rev-2', 'اسمي إسلام', 'karim'))
    expect(b.corpo.resultado.resposta.sentido).toBe('disse o nome')
    await ap('POST', '/conversa/turno', ca('t-ca-rev-3', 'عندك هنا إيه؟', 'salma'))
    const c = await ap('GET', '/conta/caderno?lang=arz')
    expect(c.corpo.caderno.itens.map((i: { id: string }) => i.id)).not.toContain('arz.lex.دكة')
  })
  it('#868: os 4 promovidos (zeinab, hoda, omar, amira) respondem pela API em árabe, ensinam objetos e nunca vendem', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const [npc, obj, esperado] of [
      ['zeinab', 'سبيل', 'ده سبيل.'],
      ['hoda', 'كشري', 'ده كشري.'],
      ['omar', 'تذكرة', 'دي تذكرة.'],
      ['amira', 'ترابيزة', 'دي ترابيزة.'],
    ] as const) {
      const a = await ap('POST', '/conversa/turno', ca(`t-868-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toMatch(/[؀-ۿ]/u)
      const b = await ap('POST', '/conversa/turno', ca(`t-868-${npc}-obj`, obj, npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.fala[0].orig, npc).toBe(esperado)
      expect(b.corpo.resultado.venda, npc).toBeNull()
      const v = await ap('POST', '/conversa/turno', ca(`t-868-${npc}-nv`, 'عايز طبق كشري', npc))
      expect(v.status, npc).toBe(200)
      expect(v.corpo.resultado.venda, npc).toBeNull()
    }
  })
})
