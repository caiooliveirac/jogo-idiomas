// Conversa livre em Freiburg (#364): fichas de Frau Hug, Frau Sommer e Nico, motor em alemão (alfabeto latino),
// modo local, venda validada, boatos entre os três e o gatilho que não engole os capítulos da história.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_FREIBURG, PERCURSO_DE } from '../../content/conversa/freiburg.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { freiburg } from '../../content/freiburg.ts'
import { freiburgMapa } from '../../content/freiburg-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { newGame, capituloAtual } from '../game.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { fracaoNativa, normalizar, parecePortuguesBr } from './escrita.ts'
import { moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, boatosDentroDoMundo, memoriaVazia } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('de')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_FREIBURG
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'Gern!', rom: '', pt: 'Com prazer!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'pedido', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'freiburg', npc: 'hug', entrada, nivel: 'A1', hora: 9, tJogo: Date.UTC(2026, 11, 7, 9), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...over })
const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({ fichas: F, percurso: PERCURSO_DE, itens: ITENS, agora, modelo })
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })

describe('Freiburg: fichas canônicas', () => {
  it('exatamente 3 moradores que já existem na cidade, com corpo, e cadências distintas', () => {
    expect(Object.keys(FICHAS.freiburg).sort()).toEqual(['hug', 'nico', 'sommer'])
    const npcs = world.cities.freiburg!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(n?.if, id).toBeUndefined()
      expect(F[id]).toMatchObject({ id, cidade: 'freiburg', lang: 'de' })
    }
    expect(new Set(Object.values(F).map(f => f.cadencia))).toEqual(new Set(['contador', 'lacônico', 'perguntador']))
    expect(PERCURSOS.de).toBe(PERCURSO_DE)
  })
  it('contraste de tratamento: Hug e Sommer de Sie, Nico de du', () => {
    expect(F.hug.jeitoDeFalar).toMatch(/\bSie\b/)
    expect(F.sommer.jeitoDeFalar).toMatch(/\bSie\b/)
    expect(F.nico.jeitoDeFalar).toMatch(/\bdu\b/)
    expect(F.hug.local.saudacao.map(f => f.orig).join(' ')).toMatch(/möchten Sie/)
    expect(F.nico.local.pergunta.map(f => f.orig).join(' ')).toMatch(/kommst du/)
  })
  it('encontros simétricos e só entre fichas de Freiburg', () => {
    for (const f of Object.values(F)) for (const e of f.encontros) {
      expect(F[e.com], `${f.id} → ${e.com}`).toBeDefined()
      expect(F[e.com].encontros, `${e.com} ↔ ${f.id}`).toContainEqual({ com: f.id, hora: e.hora })
    }
    const pares = new Set(Object.values(F).flatMap(f => f.encontros.map(e => [f.id, e.com].sort().join('-'))))
    expect([...pares].sort()).toEqual(['hug-nico', 'hug-sommer', 'nico-sommer'])
  })
  it('objetos e falas locais: alemão sem romanização, português preenchido, 7 campos', () => {
    for (const f of Object.values(F)) {
      for (const o of f.objetos) { expect(o.rom).toBe(''); expect(o.pt && o.nota && o.orig).toBeTruthy() }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) for (const x of falas) { expect(x.rom).toBe(''); expect(x.orig && x.pt).toBeTruthy() }
    }
  })
  it('todo id citado no percurso e em oferece existe em curriculoDe("de")', () => {
    const citados = [...PERCURSO_DE.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(F).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    for (const id of citados) expect(IDS.has(id), id).toBe(true)
    const fontes = new Set(curriculoDe('de')!.fontes.map(x => x.id))
    for (const u of PERCURSO_DE.unidades) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
    expect(PERCURSO_DE.unidades.filter(u => u.nivel === 'A1').length).toBeGreaterThanOrEqual(6)
    expect(PERCURSO_DE.unidades.filter(u => u.nivel === 'A2').length).toBeGreaterThanOrEqual(2)
    expect(new Set(PERCURSO_DE.unidades.map(u => u.npc))).toEqual(new Set(['hug', 'nico', 'sommer']))
  })
  it('itens e preços de oferece batem com rpg.ts e com o cost das cenas de Freiburg', () => {
    const ofertas = Object.fromEntries(Object.values(F).flatMap(f => f.oferece ?? []).map(o => [o.item, o.preco]))
    expect(ofertas).toEqual({ brezel: 110, nusszopf: 220, kaffee: 150 })
    for (const id of Object.keys(ofertas)) expect(rpg.items.some(i => i.id === id), id).toBe(true)
    const cap3 = readFileSync(join(process.cwd(), 'src/content/freiburg-cap3.ts'), 'utf8')
    const cap6 = readFileSync(join(process.cwd(), 'src/content/freiburg-cap6.ts'), 'utf8')
    expect(cap3).toMatch(/'Eine Brezel, bitte\.'.*cost: 110/)
    expect(cap3).toMatch(/'Einen Nusszopf, bitte\.'.*cost: 220/)
    expect(cap6).toMatch(/cost: 150.*reward: \{ item: 'kaffee' \}/)
  })
  it('o arquivo de fichas é só dado (pureza de src/content)', () => {
    expect(validateContentPurity('conversa/freiburg.ts', readFileSync(join(process.cwd(), 'src/content/conversa/freiburg.ts'), 'utf8'))).toEqual([])
  })
})

describe('Freiburg: prompt estável em alemão', () => {
  it('cada ficha: estável, longa, diz alemão, sem árabe, iene, japonês nem dado dinâmico', () => {
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(sistemaEstavel(f)).toBe(s)
      expect(s.length).toBeGreaterThan(2500)
      expect(s).toContain('aprende alemão')
      expect(s).not.toMatch(/árabe|ienes|Hora agora|visitas:/)
      expect(s).not.toMatch(/[぀-ヿ一-鿿]/u)
      expect(s).not.toMatch(/em japonês simples|わかりません|言ってみてください/)
    }
    expect(sistemaEstavel(F.hug)).toContain('110 centavos de euro = 1,10 €')
  })
})

describe('Freiburg: casar o que o jogador escreveu (palavra inteira, com ou sem trema/ß)', () => {
  const tem = (t: string, id: string) => acharItens('de', ITENS, t).includes(id)
  it('frases reais casam, inclusive sem trema nem ß', () => {
    expect(tem('Eine Brezel, bitte!', 'de.can.fazer-compras-de-alimentos')).toBe(true)
    expect(tem('Ich moechte eine Brezel, bitte', 'de.lex.Brezel')).toBe(true)
    expect(tem('Ich moechte eine Brezel, bitte', 'de.gram.moegen-e-moechten')).toBe(true)
    expect(tem('ich mochte einen kaffee', 'de.gram.moegen-e-moechten')).toBe(true)
    expect(tem('Ich heisse Caio', 'de.can.apresentar-se')).toBe(true)
    expect(tem('Ich heiße Caio', 'de.can.apresentar-se')).toBe(true)
    expect(tem('Tschuss!', 'de.can.despedir-se')).toBe(true)
    expect(tem('Tschüss!', 'de.can.despedir-se')).toBe(true)
    expect(tem('Einen Kaffee, bitte', 'de.lex.Kaffee')).toBe(true)
  })
  it('falsos positivos por pedaço de palavra não casam', () => {
    expect(tem('Ein Brot, bitte', 'de.can.nomear-cores')).toBe(false) // "Rot, bitte"
    expect(tem('Morgen spielen wir', 'de.can.falar-da-rotina-diaria')).toBe(false) // "morgens"
    expect(tem('Die Uhrzeit', 'de.lex.Uhr')).toBe(false)
    expect(acharItens('de', ITENS, 'o que é isso?')).toEqual([])
  })
  it('alemão curto não vira português; pergunta em português continua português', () => {
    for (const t of ['Ist sie da?', 'Um zehn!', 'Ja, bitte!', 'Wo ist das Boot?']) expect(parecePortuguesBr(t, 'de'), t).toBe(false)
    for (const t of ['o que é isso?', 'como se diz?', 'como eu peço um café?']) expect(parecePortuguesBr(t, 'de'), t).toBe(true)
    expect(fracaoNativa('de', 'Ist sie da?')).toBeGreaterThanOrEqual(0.3)
    expect(normalizar('de', 'Grüß Gott!')).toBe(' gruss gott ')
  })
})

describe('Freiburg: modo local (sem API) responde em alemão', () => {
  it('nunca cai no árabe nem sequestra a fala por rom vazio', () => {
    for (const npc of Object.keys(F)) for (const t of ['Hallo!', 'xyz', 'Danke!', 'Tschüss', 'Wie bitte?', 'Ich heiße Caio']) {
      const r = local(npc, t)
      expect(r.fala.map(f => f.orig).join(' '), `${npc}: ${t}`).not.toMatch(/ده|[؀-ۿ]/)
    }
    expect(local('hug', 'xyz').sentido).toBe('algo que o modo local não entende')
  })
  it('saudação, obrigado, despedida e não entendi', () => {
    expect(local('hug', 'Guten Morgen!').sentido).toBe('cumprimentou')
    expect(local('nico', 'Hallo').fala[0].orig).toBe(F.nico.local.saudacao[0].orig)
    expect(local('sommer', 'Danke schön').sentido).toBe('agradeceu')
    expect(local('nico', 'Tschuss!')).toMatchObject({ sentido: 'despedida', acao: 'despedir' })
    expect(local('hug', 'Wie bitte?').sentido).toBe('não entendeu')
    expect(local('hug', 'Langsamer, bitte').sentido).toBe('não entendeu')
  })
  it('ensina o objeto perguntado ("o que é brezel?")', () => {
    const r = local('hug', 'o que é brezel?')
    expect(r.fala[0]).toEqual({ orig: 'Das ist die Brezel.', rom: '', pt: 'Isto é o pretzel.' })
    expect(r.ensino[0].nota).toContain('Eine Brezel, bitte')
    expect(local('sommer', 'Was ist das?').fala[0].orig).toMatch(/^Das ist (die|das|der) /)
  })
  it('guarda o nome (Ich heiße / Ich heisse / Ich bin)', () => {
    for (const t of ['Ich heiße Caio.', 'ich heisse Caio', 'Ich bin Caio!']) {
      const r = local('nico', t)
      expect(r.fala[0].orig, t).toBe('Hallo Caio! Freut mich!')
      expect(r.lembrar[0]).toMatchObject({ texto: 'o jogador se chama Caio', importancia: 3 })
    }
    expect(local('nico', 'Ich bin Brasilianer').lembrar).toEqual([])
  })
  it('pedido escolhe o item citado (Hug vende dois) e o Nico vende café', () => {
    expect(local('hug', 'Eine Brezel, bitte')).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
    expect(local('hug', 'Einen Nusszopf, bitte!')).toMatchObject({ acao: 'oferecer_item', item: 'nusszopf' })
    expect(local('hug', 'Ich möchte einen Nusszopf')).toMatchObject({ acao: 'oferecer_item', item: 'nusszopf' })
    expect(local('hug', 'Einen Nusszopf, bitte!').fala[0].orig).toBe('Gern! Hier, ein Nusszopf. Bitte schön!')
    expect(local('nico', 'Einen Kaffee, bitte')).toMatchObject({ acao: 'oferecer_item', item: 'kaffee' })
    expect(local('sommer', 'Eine Uhr, bitte').acao).toBe('nenhuma') // ela não vende
  })
})

describe('Freiburg: turno completo (motor + memória + evidência)', () => {
  it('compra de Brezel em alemão: venda validada, confirmado "em alemão", evidência de.*', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-fr-abrir1', ''), deps())
    const r = await processarTurno(p, ped('t-fr-brez01', 'Eine Brezel, bitte!'), deps())
    expect(r.venda).toEqual({ item: 'brezel', preco: 110, pt: 'um pretzel (Brezel)' })
    expect(r.evidencias.some(e => e.item === 'de.can.fazer-compras-de-alimentos' && e.iniciativa === 'jogador')).toBe(true)
    expect(r.evidencias.every(e => e.item.startsWith('de.'))).toBe(true)
    const m = relacao(p, 'freiburg', 'hug')
    expect(m.lembrancas.find(l => l.tipo === 'confirmado')?.texto).toBe('o jogador comprou um pretzel (Brezel) e pediu em alemão')
    expect(JSON.stringify(m)).not.toContain('japonês')
  })
  it('Kaffee com o Nico (modelo propõe a venda; o motor confere o pedido e o dinheiro)', async () => {
    const p = partidaVazia()
    const modelo: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'kaffee' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    const r = await processarTurno(p, ped('t-fr-kaf001', 'Einen Kaffee, bitte', { npc: 'nico' }), deps(modelo))
    expect(r.venda?.item).toBe('kaffee')
    const pobre = await processarTurno(p, ped('t-fr-kaf002', 'Einen Kaffee, bitte', { npc: 'nico', dinheiro: 100 }), deps(modelo))
    expect(pobre.venda).toBeNull()
    const sem = await processarTurno(p, ped('t-fr-kaf003', 'Wie geht es?', { npc: 'nico' }), deps(modelo))
    expect(sem.venda).toBeNull()
  })
  it('alemão curto não é marcado como português (evidência sem apoio "portugues")', async () => {
    for (const [i, t] of ['Ist sie da?', 'Um zehn!'].entries()) {
      const p = partidaVazia()
      let viu = ''
      const modelo: Modelo = async ({ entrada }) => { viu = entrada; return { r: resp(), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } } }
      const r = await processarTurno(p, ped(`t-fr-cur${i}`, t), deps(modelo))
      expect(viu).toBe(t)
      expect(r.evidencias.flatMap(e => e.apoios), t).not.toContain('portugues')
    }
  })
  it('abrir a conversa sem API: a saudação vem em alemão', async () => {
    const p = partidaVazia()
    const r = await processarTurno(p, ped('t-fr-abrir2', '', { npc: 'sommer' }), deps())
    expect(r.resposta.fala[0].orig).toBe(F.sommer.local.saudacao[0].orig)
  })
  it('boato dentro do mundo: o que o jogador contou à Hug chega ao Nico depois do encontro das 7h; o privado não', () => {
    const p = partidaVazia()
    const m = relacao(p, 'freiburg', 'hug')
    const seis = Date.UTC(2026, 11, 7, 6)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador se chama Caio', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador está com saudade da avó', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: seis })
    const hora = F.nico.encontros.find(e => e.com === 'hug')!.hora
    expect(boatosDentroDoMundo({ nome: 'Frau Hug', memoria: m, horaEncontro: hora }, seis + 1_800_000, 6.5)).toEqual([])
    const depois = boatosDentroDoMundo({ nome: 'Frau Hug', memoria: m, horaEncontro: hora }, seis + 3 * 3_600_000, 9)
    expect(depois.map(b => b.texto)).toEqual(['o jogador se chama Caio'])
    // Pelo contexto do Nico (montarContexto junta os boatos dos encontros da ficha).
    const ctx = montarContexto(p, F.nico, ped('t-x', 'Hallo', { npc: 'nico', hora: 9, tJogo: seis + 3 * 3_600_000 }), deps())
    expect(ctx.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador se chama Caio')).toBe(true)
    expect(ctx.lembrancas.some(l => l.texto.includes('saudade'))).toBe(false)
    // A Sommer só encontra a Hug às 18h: às 9h ainda não sabe.
    const ctxS = montarContexto(p, F.sommer, ped('t-y', 'Hallo', { npc: 'sommer', hora: 9, tJogo: seis + 3 * 3_600_000 }), deps())
    expect(ctxS.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
  })
})

describe('Freiburg: gatilho não engole a história', () => {
  const novo = () => newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
  const temFicha = (id: string) => Boolean(F[id])
  it('Kyoto (nó único) segue virando conversa livre; Hug, Sommer e Nico têm capítulos e não', () => {
    const g = novo()
    for (const id of Object.keys(F)) expect(substituiCena(g, id), id).toBe(false)
    const k = world.cities.kyoto!.content
    expect(k.npcs.filter(n => FICHAS.kyoto[n.id]).every(n => !n.capitulos?.length)).toBe(true)
  })
  it('com capítulo pendente (Nico no começo da história), a conversa livre não abre; sem capítulo, abre', () => {
    const g = novo()
    const nico = freiburg.npcs.find(n => n.id === 'nico')!
    g.state.player = { x: nico.at.x + 1, z: nico.at.z }
    expect(capituloAtual(g.state, nico)?.node).toBe('nico_oi')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    g.state.flags.push('nico:c1') // 1º capítulo feito; o próximo espera 'nico:weg'
    expect(capituloAtual(g.state, nico)).toBeNull()
    expect(moradorParaConversaLivre(g, temFicha)).toBe('nico')
    g.state.closedNear = 'nico' // acabou de fechar: não reabre até se afastar
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
  })
})
