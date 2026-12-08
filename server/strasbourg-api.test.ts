// API da conversa livre: Strasbourg. Arquivo da zona da cidade (ajudante em server/teste-api.ts).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { VOZ_POR_MORADOR } from './vozes.ts'
import { subir } from './teste-api.ts'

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
  // #632: Odile, Colette e Étienne pela API HTTP (abertura, ensino de objetos, não-venda, evidências fr.lex.* no caderno).
  it('#632: abertura e turno local com Odile, Colette e Étienne, ensino de objetos, não-venda e evidências fr.lex.* no caderno', async () => {
    const ap = (await subir())()
    await ap('POST', '/conta', {})
    for (const npc of ['odile', 'colette', 'etienne']) {
      const a = await ap('POST', '/conversa/turno', st(`t-632-${npc}-0`, '', npc))
      expect(a.status, npc).toBe(200)
      expect(a.corpo.resultado.metricas.origem, npc).toBe('local')
      expect(a.corpo.resultado.resposta.fala[0].orig, npc).toBeTruthy()
      const b = await ap('POST', '/conversa/turno', st(`t-632-${npc}-1`, 'Merci', npc))
      expect(b.status, npc).toBe(200)
      expect(b.corpo.resultado.resposta.sentido, npc).toBe('agradeceu')
      const nv = await ap('POST', '/conversa/turno', st(`t-632-${npc}-nv`, ({ odile: 'Un médicament, s’il vous plaît', colette: 'Je voudrais un kilo de pommes', etienne: 'Je voudrais un café' } as Record<string, string>)[npc], npc))
      expect(nv.status, npc).toBe(200)
      expect(nv.corpo.resultado.venda, npc).toBeNull()
    }
    const o1 = await ap('POST', '/conversa/turno', st('t-632-obj-od', 'C’est quoi, la croix verte ?', 'odile'))
    expect(o1.status).toBe(200)
    expect(o1.corpo.resultado.resposta.fala[0].orig).toBe('C’est la croix verte.')
    expect(o1.corpo.resultado.venda).toBeNull()
    const o2 = await ap('POST', '/conversa/turno', st('t-632-obj-co', 'C’est quoi, les fruits ?', 'colette'))
    expect(o2.status).toBe(200)
    expect(o2.corpo.resultado.resposta.fala[0]).toMatchObject({ orig: 'Ce sont les fruits.', pt: 'São as frutas.' })
    expect(o2.corpo.resultado.venda).toBeNull()
    const o3 = await ap('POST', '/conversa/turno', st('t-632-obj-et', 'C’est quoi, l’université ?', 'etienne'))
    expect(o3.status).toBe(200)
    expect(o3.corpo.resultado.resposta.fala[0].orig).toBe('C’est l’université.')
    expect(o3.corpo.resultado.venda).toBeNull()
    await ap('POST', '/conversa/turno', st('t-632-ev-1', 'Un kilo de pommes, s’il vous plaît.', 'colette'))
    await ap('POST', '/conversa/turno', st('t-632-ev-2', 'Je prends ce médicament avec de l’eau.', 'odile'))
    const c = await ap('GET', '/conta/caderno?lang=fr')
    expect(c.status).toBe(200)
    const ids = c.corpo.caderno.itens.map((i: { id: string }) => i.id)
    expect(ids.every((id: string) => id.startsWith('fr.'))).toBe(true)
    expect(ids).toEqual(expect.arrayContaining(['fr.lex.croix-verte', 'fr.lex.fruits', 'fr.lex.université', 'fr.lex.kilo', 'fr.lex.pomme', 'fr.lex.médicament', 'fr.lex.eau']))
  })
})

it('#777: três vozes constam do catálogo legado francês e são exclusivas', () => {
  const catalogo = JSON.parse(readFileSync(new URL('../acervo/legado-idiomas/voz/vozes-candidatas.json', import.meta.url), 'utf8'))
  const ids = Object.values(VOZ_POR_MORADOR).flatMap(c => Object.values(c).map(v => v.id))
  for (const npc of ['odile', 'colette', 'etienne']) {
    const voz = VOZ_POR_MORADOR.strasbourg[npc]
    expect(catalogo.langs.fr.candidates).toContainEqual(expect.objectContaining({ id: voz.id, name: voz.nome }))
    expect(ids.filter(id => id === voz.id)).toHaveLength(1)
  }
})
