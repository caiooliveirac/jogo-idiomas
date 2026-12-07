// Servidor da conversa livre: conta por sessão, dois aparelhos, contas separadas, idempotência e queda da API.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../src/content/conversa/index.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
const MUNDO = { fichas: FICHAS, percursos: PERCURSOS, itens: Object.fromEntries(Object.entries(CURRICULOS).map(([l, c]) => [l, c.itens])) }
import { criarApp } from './app.ts'
import { criarArmazem } from './armazem.ts'

let srv: Server | null = null
afterEach(() => { srv?.close(); srv = null })

async function subir(modelo = async () => null) {
  let t = Date.UTC(2026, 11, 7, 12)
  const armazem = criarArmazem('/tmp/nao-usado', { memoria: true, agora: () => t })
  srv = createServer(criarApp({ armazem, modelo, mundo: MUNDO, agora: () => (t += 1000), info: {}, cookieSeguro: false }))
  await new Promise<void>(r => srv!.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${(srv!.address() as AddressInfo).port}/jogo/api`
  return function aparelho() {
    let cookie = ''
    return async (metodo: string, rota: string, corpo?: unknown) => {
      const r = await fetch(base + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined })
      const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
      return { status: r.status, corpo: await r.json() as Record<string, any> }
    }
  }
}

const turno = (id: string, entrada: string, npc = 'haruto') => ({ turno: id, cidade: 'kyoto', npc, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 500 })

describe('servidor da conversa livre', () => {
  it('sem sessão: 401; com conta: turno local quando a API cai', async () => {
    const ap = (await subir())()
    expect((await ap('POST', '/conversa/turno', turno('t-00000001', ''))).status).toBe(401)
    expect((await ap('POST', '/conta', { aparelho: 'mac' })).status).toBe(200)
    const r = await ap('POST', '/conversa/turno', turno('t-00000001', ''))
    expect(r.status).toBe(200)
    expect(r.corpo.resultado.metricas.origem).toBe('local')
    expect(r.corpo.resultado.resposta.fala[0].orig).toBeTruthy()
  })

  it('segundo aparelho vinculado por código vê a mesma relação; outra conta não', async () => {
    const novo = await subir()
    const mac = novo(), fone = novo(), outra = novo()
    await mac('POST', '/conta', { aparelho: 'mac' })
    await mac('POST', '/conversa/turno', turno('t-00000001', ''))
    await mac('POST', '/conversa/turno', turno('t-00000002', 'これは何ですか'))
    const { corpo: { codigo } } = await mac('POST', '/conta/codigo')
    expect(codigo).toMatch(/^[A-Z0-9]{6}$/)
    const v = await fone('POST', '/conta/vincular', { codigo, aparelho: 'celular' })
    expect(v.status).toBe(200)
    expect((await fone('POST', '/conta/vincular', { codigo })).status).toBe(404) // uso único
    const p = await fone('GET', '/conta/partida')
    expect(p.corpo.partida.relacoes['kyoto:haruto'].visitas).toBe(1)
    await outra('POST', '/conta', { aparelho: 'outro' })
    expect((await outra('GET', '/conta/partida')).corpo.partida.relacoes['kyoto:haruto']).toBeUndefined()
  })

  it('o mesmo turno salvo duas vezes vira um registro só', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turno('t-00000001', ''))
    const a = await ap('POST', '/conversa/turno', turno('t-00000002', 'ありがとうございます'))
    const b = await ap('POST', '/conversa/turno', turno('t-00000002', 'ありがとうございます'))
    expect(b.corpo.resultado.repetido).toBe(true)
    expect(b.corpo.resultado.resposta).toEqual(a.corpo.resultado.resposta)
    const p = (await ap('GET', '/conta/partida')).corpo.partida
    expect(p.relacoes['kyoto:haruto'].turnos).toBe(2)
  })

  it('pedido inválido e morador sem ficha', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    expect((await ap('POST', '/conversa/turno', { turno: 'x' })).status).toBe(400)
    expect((await ap('POST', '/conversa/turno', turno('t-00000009', '', 'ninguem'))).status).toBe(404)
  })
})

describe('caderno pela API', () => {
  it('devolve itens com fonte e evidência da conta', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    await ap('POST', '/conversa/turno', turno('t-c0000001', ''))
    await ap('POST', '/conversa/turno', turno('t-c0000002', 'konnichiwa'))
    const r = await ap('GET', '/conta/caderno?lang=ja')
    expect(r.status).toBe(200)
    expect(r.corpo.caderno.itens.map((i: { id: string }) => i.id)).toContain('ja.lex.こんにちは')
    expect(r.corpo.conversas.length).toBe(1)
  })
})

describe('Freiburg (alemão) pela API', () => {
  const fr = (id: string, entrada: string, npc = 'hug') => ({ turno: id, cidade: 'freiburg', npc, entrada, nivel: 'A1', hora: 9, tJogo: 1, dinheiro: 500 })
  it('turno com a Frau Hug responde em alemão e o caderno de alemão mostra a evidência', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', fr('t-fr000001', ''))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toMatch(/Guten Tag|Hallo/)
    const b = await ap('POST', '/conversa/turno', fr('t-fr000002', 'Eine Brezel, bitte!'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toMatchObject({ item: 'brezel', preco: 110 })
    expect(b.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toContain('de.can.fazer-compras-de-alimentos')
    const c = await ap('GET', '/conta/caderno?lang=de')
    expect(c.status).toBe(200)
    expect(c.corpo.caderno.itens.map((i: { id: string }) => i.id)).toContain('de.can.fazer-compras-de-alimentos')
    expect((await ap('POST', '/conversa/turno', fr('t-fr000003', 'Einen Kaffee, bitte', 'nico'))).corpo.resultado.venda?.item).toBe('kaffee')
  })
  it('turno com a Frau Sommer responde em alemão sem erro 500; ela não vende, e o objeto citado é ensinado', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', fr('t-fr-som01', '', 'sommer'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toMatch(/Guten Tag|Bitte ruhig/)
    const b = await ap('POST', '/conversa/turno', fr('t-fr-som02', 'Was ist eine Uhr?', 'sommer'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toBeNull()
    expect(b.corpo.resultado.resposta.fala.map((f: { orig: string }) => f.orig).join(' ')).toMatch(/Uhr/)
  })
  it('#420: Frau Yilmaz vende duas maçãs e duas peras pela API (com e sem trema); a conta guarda a compra confirmada', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', fr('t-fr-yil01', '', 'yilmaz'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toMatch(/Äpfel/)
    const b = await ap('POST', '/conversa/turno', fr('t-fr-yil02', 'Zwei Äpfel, bitte!', 'yilmaz'))
    expect(b.corpo.resultado.venda).toEqual({ item: 'apfel', preco: 120, pt: 'duas maçãs da feira (Äpfel)' })
    expect(b.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toEqual(expect.arrayContaining(['de.can.fazer-compras-de-alimentos', 'de.lex.Apfel']))
    const c = await ap('POST', '/conversa/turno', fr('t-fr-yil03', 'Zwei Birnen, bitte', 'yilmaz'))
    expect(c.corpo.resultado.venda).toMatchObject({ item: 'birne', preco: 140 })
    const d = await ap('POST', '/conversa/turno', fr('t-fr-yil04', 'Zwei Aepfel, bitte', 'yilmaz'))
    expect(d.corpo.resultado.venda?.item).toBe('apfel')
    const p = await ap('GET', '/conta/partida')
    expect(JSON.stringify(p.corpo.partida.relacoes['freiburg:yilmaz'])).toContain('o jogador comprou duas maçãs da feira (Äpfel) e pediu em alemão')
  })
  it('#420: Martina Seidel e Dr. Lenz respondem em alemão e não vendem nada (nem o Saft da cena)', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const s = await ap('POST', '/conversa/turno', fr('t-fr-sei01', '', 'seidel'))
    expect(s.status).toBe(200)
    expect(s.corpo.resultado.resposta.fala[0].orig).toMatch(/Weinstube/)
    const s2 = await ap('POST', '/conversa/turno', fr('t-fr-sei02', 'Einen Saft, bitte', 'seidel'))
    expect(s2.status).toBe(200)
    expect(s2.corpo.resultado.venda).toBeNull()
    const l = await ap('POST', '/conversa/turno', fr('t-fr-len01', '', 'lenz'))
    expect(l.corpo.resultado.resposta.fala[0].orig).toMatch(/Maße/)
    const l2 = await ap('POST', '/conversa/turno', fr('t-fr-len02', 'Ein Buch, bitte', 'lenz'))
    expect(l2.corpo.resultado.venda).toBeNull()
    expect(l2.corpo.resultado.resposta.fala.map((f: { orig: string }) => f.orig).join(' ')).toMatch(/Buch/)
  })
  it('#426: o caderno de alemão registra a evidência dos 3 novos moradores (turno + caderno, sem erro 500)', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    expect((await ap('POST', '/conversa/turno', fr('t-426-yil', 'Zwei Äpfel, bitte', 'yilmaz'))).status).toBe(200)
    expect((await ap('POST', '/conversa/turno', fr('t-426-sei', 'Was ist ein Stammtisch?', 'seidel'))).status).toBe(200)
    expect((await ap('POST', '/conversa/turno', fr('t-426-len', 'Was ist das Archiv?', 'lenz'))).status).toBe(200)
    const c = await ap('GET', '/conta/caderno?lang=de')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids).toEqual(expect.arrayContaining(['de.lex.Apfel', 'de.lex.Stammtisch', 'de.lex.Archiv']))
  })
})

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
})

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
  it('só o Lǎo Mǎ vende paomo (300) pela API', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', xa('t-xa-lm-1', '我要这个', 'laoma'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.venda).toBeNull() // sem forma de pedir-comida na entrada: o motor não confirma
    const b = await ap('POST', '/conversa/turno', xa('t-xa-lm-2', '服务员，我要这个', 'laoma'))
    expect(b.corpo.resultado.venda).toMatchObject({ item: 'paomo', preco: 300 })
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
})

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
  it('só o ʿAmm Sayyid vende shai (150) pela API; sem a forma de pedir-comida o motor não confirma', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', ca('t-ca-sy-1', 'عايز', 'sayyid'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.venda).toBeNull()
    const b = await ap('POST', '/conversa/turno', ca('t-ca-sy-2', 'عايز طبق كشري', 'sayyid'))
    expect(b.corpo.resultado.venda).toMatchObject({ item: 'shai', preco: 150 })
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
})

describe('Strasbourg (francês) pela API (#555)', () => {
  const st = (id: string, entrada: string, npc = 'roux') => ({ turno: id, cidade: 'strasbourg', npc, entrada, nivel: 'A1', hora: 9, tJogo: 1, dinheiro: 2000 })
  it('abertura e turno local com Roux, Lucie e Bastien, em francês, sem erro 500', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of ['roux', 'lucie', 'bastien']) {
      const a = await ap('POST', '/conversa/turno', st(`t-st-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.metricas.origem, npc).toBe('local')
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toBeTruthy()
      const b = await ap('POST', '/conversa/turno', st(`t-st-${npc}-1`, 'Merci', npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.sentido, npc).toBe('agradeceu')
    }
  })
  it('Roux vende croissant/pain/café e Lucie tarte/jus com o preço das cenas; Bastien não vende; a conta guarda a compra', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const c = await ap('POST', '/conversa/turno', st('t-st-cro', 'Un croissant, s’il vous plaît'))
    expect(c.status).toBe(200)
    expect(c.corpo.resultado.venda).toEqual({ item: 'croissant', preco: 120, pt: 'um croissant da Boulangerie Roux' })
    expect(c.corpo.resultado.evidencias.map((e: { item: string }) => e.item)).toEqual(expect.arrayContaining(['fr.can.pedir-comida', 'fr.lex.croissant']))
    expect((await ap('POST', '/conversa/turno', st('t-st-pain', 'Je voudrais un pain'))).corpo.resultado.venda?.item).toBe('pain')
    expect((await ap('POST', '/conversa/turno', st('t-st-cafe', 'Je voudrais un café'))).corpo.resultado.venda?.item).toBe('cafe-fr')
    expect((await ap('POST', '/conversa/turno', st('t-st-tarte', 'Une tarte flambée, s’il vous plaît', 'lucie'))).corpo.resultado.venda).toMatchObject({ item: 'tarte-flambee', preco: 900 })
    expect((await ap('POST', '/conversa/turno', st('t-st-jus', 'Je voudrais un jus de pomme', 'lucie'))).corpo.resultado.venda).toMatchObject({ item: 'jus-pomme', preco: 300 })
    const b = await ap('POST', '/conversa/turno', st('t-st-bas', 'Je voudrais un jus de pomme', 'bastien'))
    expect(b.status).toBe(200)
    expect(b.corpo.resultado.venda).toBeNull()
    const p = await ap('GET', '/conta/partida')
    expect(JSON.stringify(p.corpo.partida.relacoes['strasbourg:roux'])).toContain('o jogador comprou um croissant da Boulangerie Roux e pediu em francês')
  })
  it('objeto perguntado é ensinado (C’est …) e GET /conta/caderno?lang=fr devolve 200 com evidências fr.*', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const a = await ap('POST', '/conversa/turno', st('t-st-obj', 'C’est quoi, l’horloge ?', 'bastien'))
    expect(a.status).toBe(200)
    expect(a.corpo.resultado.resposta.fala[0].orig).toBe('C’est l’horloge.')
    expect(a.corpo.resultado.venda).toBeNull()
    await ap('POST', '/conversa/turno', st('t-st-cad1', 'Un croissant, s’il vous plaît'))
    await ap('POST', '/conversa/turno', st('t-st-cad2', 'Une tarte flambée, s’il vous plaît', 'lucie'))
    const c = await ap('GET', '/conta/caderno?lang=fr')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids.every((id: string) => id.startsWith('fr.'))).toBe(true)
    expect(ids).toEqual(expect.arrayContaining(['fr.lex.croissant', 'fr.lex.tarte-flambée', 'fr.lex.horloge']))
  })
  // #563 (revisão): defeitos do modo local travados também pela API.
  it('#563: "Deux pains, merci" vende e vira fr.lex.pain no caderno; "Comment vous appelez-vous ?" não é "não entendi"; plural concorda; sem dinheiro não vende', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    const v = await ap('POST', '/conversa/turno', st('t-rv-pains', 'Deux pains, merci'))
    expect(v.status).toBe(200)
    expect(v.corpo.resultado.venda).toEqual({ item: 'pain', preco: 150, pt: 'um pão rústico (pain de campagne)' })
    const q = await ap('POST', '/conversa/turno', st('t-rv-nom', 'Comment vous appelez-vous ?'))
    expect(q.status).toBe(200)
    expect(q.corpo.resultado.resposta.sentido).not.toBe('não entendeu')
    const ap2 = await ap('POST', '/conversa/turno', st('t-rv-apo', 'o que são os apóstolos?', 'bastien'))
    expect(ap2.corpo.resultado.resposta.fala[0]).toMatchObject({ orig: 'Ce sont les apôtres.', pt: 'São os apóstolos.' })
    const pobre = await ap('POST', '/conversa/turno', { ...st('t-rv-pobre', 'Une tarte flambée, merci', 'lucie'), dinheiro: 100 })
    expect(pobre.status).toBe(200)
    expect(pobre.corpo.resultado.venda).toBeNull()
    const c = await ap('GET', '/conta/caderno?lang=fr')
    expect(c.corpo.caderno.itens.map((i: { id: string }) => i.id)).toContain('fr.lex.pain')
  })
})
