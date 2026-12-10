// Conversa livre em Freiburg (#364, #420, #675): fichas de Frau Hug, Frau Sommer, Nico, Martina Seidel, Dr. Lenz, Frau Yilmaz e Lena,
// motor em alemão (alfabeto latino), modo local, venda validada, boatos entre eles e o gatilho que não engole os capítulos nem a atividade do barquinho.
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
import { atividadeEmAndamento, capituloAtual, newGame, npcPos, npcStatusAtividade } from '../game.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { contemPalavras, fracaoNativa, normalizar, parecePortuguesBr } from './escrita.ts'
import { conferirAcertos, correcoesValidas, registrarErros } from './erros.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, boatosDentroDoMundo, dispensarPorNivel, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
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

const ORIGINAIS_7 = ['hug', 'lena', 'lenz', 'nico', 'seidel', 'sommer', 'yilmaz'] as const
const NOVOS_14 = ['ana', 'hanna', 'haruto', 'hoffmann', 'jonas', 'joris', 'klara', 'lukas', 'meier', 'mia', 'opa', 'selin', 'vogt', 'weber'] as const
const SEM_MODELO = new Set(['jonas', 'hanna', 'opa', 'klara', 'lukas', 'weber'])
const COM_IF = new Set(['ana', 'vogt'])
const NO_UNICO_NOVOS = ['hanna', 'opa', 'klara', 'lukas', 'weber'] as const

describe('Freiburg: fichas canônicas', () => {
  it('todos os 21 moradores com cena são autorais (0 derivados), preservando os 7 originais e adicionando os 14 novos', () => {
    expect(Object.keys(FICHAS.freiburg).sort()).toEqual([...ORIGINAIS_7, ...NOVOS_14].sort())
    const npcs = world.cities.freiburg!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n, id).toBeDefined()
      expect(F[id]).toMatchObject({ id, cidade: 'freiburg', lang: 'de' })
      expect(F[id].derivada, id).toBeUndefined()
    }
    // 7 originais mantêm modelo, sem `if`, e cadências exatas 2/2/3.
    const cadOrig: Record<string, number> = {}
    for (const id of ORIGINAIS_7) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(n?.if, id).toBeUndefined()
      cadOrig[F[id].cadencia] = (cadOrig[F[id].cadencia] ?? 0) + 1
    }
    expect(cadOrig).toEqual({ contador: 2, lacônico: 2, perguntador: 3 })
    expect([F.seidel.cadencia, F.lenz.cadencia, F.yilmaz.cadencia]).toEqual(['contador', 'lacônico', 'perguntador'])
    expect(F.lena.cadencia).toBe('perguntador')
    // 14 novos coerentes com os metadados reais de freiburg.ts (sem modelo nos 6 previstos; `if` em ana e vogt; sem `oferece`).
    for (const id of NOVOS_14) {
      const n = npcs.find(x => x.id === id)!
      if (SEM_MODELO.has(id)) expect(n.modelo, id).toBeUndefined()
      else expect(n.modelo, id).toBeTruthy()
      if (COM_IF.has(id)) expect(n.if, id).toBeTruthy()
      else expect(n.if, id).toBeUndefined()
      expect(F[id].oferece, id).toBeUndefined()
    }
    // Zero derivados restam em Freiburg.
    const todas = fichasDaCidade(freiburg, FICHAS_FREIBURG)
    expect(Object.keys(todas)).toHaveLength(21)
    expect(Object.values(todas).filter(f => f.derivada)).toEqual([])
    expect(PERCURSOS.de).toBe(PERCURSO_DE)
  })
  it('#859: todas as 21 fichas têm jeitoDeEnsinar único e preenchido, e os 14 novos respeitam du/Sie das cenas', () => {
    const estilos = Object.values(F).map(f => f.jeitoDeEnsinar?.trim() ?? '')
    for (const f of Object.values(F)) {
      expect(f.jeitoDeEnsinar?.trim().length ?? 0, f.id).toBeGreaterThan(40)
    }
    expect(new Set(estilos).size).toBe(21)
    for (const id of ['hoffmann', 'meier', 'haruto', 'vogt', 'weber']) {
      expect(F[id].jeitoDeFalar, id).toMatch(/\bSie\b/)
      const falas = Object.values(F[id].local).flat().map(f => f.orig).join(' ')
      expect(falas, id).not.toMatch(/\b(du|dich|dir|kommst|hast|bist)\b/)
    }
    for (const id of ['jonas', 'mia', 'joris', 'selin', 'ana', 'hanna', 'opa', 'klara', 'lukas']) {
      expect(F[id].jeitoDeFalar, id).toMatch(/\bdu\b/)
      const falas = Object.values(F[id].local).flat().map(f => f.orig).join(' ')
      expect(falas, id).not.toMatch(/\b(Sie|Ihnen)\b/)
    }
  })
  it('contraste de tratamento: Hug e Sommer de Sie, Nico e Lena de du', () => {
    expect(F.hug.jeitoDeFalar).toMatch(/\bSie\b/)
    expect(F.sommer.jeitoDeFalar).toMatch(/\bSie\b/)
    expect(F.nico.jeitoDeFalar).toMatch(/\bdu\b/)
    expect(F.lena.jeitoDeFalar).toMatch(/\bdu\b/)
    expect(F.hug.local.saudacao.map(f => f.orig).join(' ')).toMatch(/möchten Sie/)
    expect(F.nico.local.pergunta.map(f => f.orig).join(' ')).toMatch(/kommst du/)
    const falasLena = Object.values(F.lena.local).flat().map(f => f.orig).join(' ')
    expect(falasLena).toMatch(/\b(du|Du)\b/)
    expect(falasLena).not.toMatch(/\bSie\b/)
    expect(F.lena.encontros).toEqual([])
    expect(F.lena.oferece).toBeUndefined()
  })
  it('#420: Seidel, Lenz e Yilmaz tratam por Sie (Seidel abre para du só no Stammtisch); nenhuma fala local usa du', () => {
    for (const id of ['seidel', 'lenz', 'yilmaz']) {
      expect(F[id].jeitoDeFalar, id).toMatch(/\bSie\b/)
      const falas = Object.values(F[id].local).flat().map(f => f.orig).join(' ')
      expect(falas, id).not.toMatch(/\b(du|dich|dir|kommst|hast|bist)\b/)
    }
    expect(F.seidel.jeitoDeFalar).toMatch(/Stammtisch.*\bdu\b/)
    expect(F.lenz.jeitoDeFalar).toMatch(/sempre/)
    expect(F.yilmaz.local.pergunta.map(f => f.orig).join(' ')).toMatch(/kommen Sie/)
    expect(F.lenz.local.outro[0].orig).toBe('Quellen zuerst, Gerüchte später.')
  })
  it('encontros simétricos e só entre fichas de Freiburg', () => {
    for (const f of Object.values(F)) for (const e of f.encontros) {
      expect(F[e.com], `${f.id} → ${e.com}`).toBeDefined()
      expect(F[e.com].encontros, `${e.com} ↔ ${f.id}`).toContainEqual({ com: f.id, hora: e.hora })
    }
    const paresOrig = new Set(ORIGINAIS_7.flatMap(id => F[id].encontros.map(e => [id, e.com].sort().join('-'))))
    expect([...paresOrig].sort()).toEqual(['hug-nico', 'hug-sommer', 'lenz-seidel', 'lenz-yilmaz', 'nico-sommer', 'seidel-yilmaz'])
    // Os 7 originais seguem sem encontro com os novos (pares originais intocados).
    for (const id of ['hug', 'sommer', 'nico']) expect(F[id].encontros.every(e => ['hug', 'sommer', 'nico'].includes(e.com)), id).toBe(true)
    for (const id of ['seidel', 'lenz', 'yilmaz']) expect(F[id].encontros.every(e => ['seidel', 'lenz', 'yilmaz'].includes(e.com)), id).toBe(true)
    expect(F.lena.encontros).toEqual([])
    for (const id of NOVOS_14) expect(F[id].encontros.every(e => (NOVOS_14 as readonly string[]).includes(e.com)), id).toBe(true)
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
    expect(new Set(PERCURSO_DE.unidades.map(u => u.npc))).toEqual(new Set(['hug', 'nico', 'sommer', 'yilmaz', 'seidel', 'lenz']))
  })
  it('#420: as 10 unidades originais seguem na frente; as novas vêm depois, com ordem crescente por nível', () => {
    const us = PERCURSO_DE.unidades
    expect(us.slice(0, 10).map(u => u.id)).toEqual(['de-a1-01', 'de-a1-02', 'de-a1-03', 'de-a1-04', 'de-a1-05', 'de-a1-06', 'de-a1-07', 'de-a2-01', 'de-a2-02', 'de-a2-03'])
    const novas = us.slice(10)
    expect(novas.map(u => u.npc).sort()).toEqual(['lenz', 'lenz', 'seidel', 'seidel', 'yilmaz', 'yilmaz'])
    for (const nivel of ['A1', 'A2']) {
      const ordens = us.filter(u => u.nivel === nivel).map(u => u.ordem)
      expect(ordens, nivel).toEqual([...ordens].sort((a, b) => a - b))
    }
    expect(novas.filter(u => u.nivel === 'A1').every(u => u.ordem > 7 && u.ordem < 100)).toBe(true)
    expect(novas.filter(u => u.nivel === 'A2').every(u => u.ordem > 103)).toBe(true)
    expect(new Set(us.map(u => u.id)).size).toBe(us.length)
  })
  it('itens e preços de oferece batem com rpg.ts e com o cost das cenas de Freiburg', () => {
    const ofertas = Object.fromEntries(Object.values(F).flatMap(f => f.oferece ?? []).map(o => [o.item, o.preco]))
    expect(ofertas).toEqual({ brezel: 110, nusszopf: 220, kaffee: 150, apfel: 120, birne: 140 })
    for (const id of Object.keys(ofertas)) expect(rpg.items.some(i => i.id === id), id).toBe(true)
    const cap3 = readFileSync(join(process.cwd(), 'src/content/freiburg-cap3.ts'), 'utf8')
    const cap6 = readFileSync(join(process.cwd(), 'src/content/freiburg-cap6.ts'), 'utf8')
    expect(cap3).toMatch(/'Eine Brezel, bitte\.'.*cost: 110/)
    expect(cap3).toMatch(/'Einen Nusszopf, bitte\.'.*cost: 220/)
    expect(cap6).toMatch(/cost: 150.*reward: \{ item: 'kaffee' \}/)
    // #420: Frau Yilmaz vende aos pares, como na cena ("Zwei Äpfel, bitte." 1,20 €; "Zwei Birnen, bitte." 1,40 €).
    const mor = readFileSync(join(process.cwd(), 'src/content/freiburg-moradores.ts'), 'utf8')
    const cap8 = readFileSync(join(process.cwd(), 'src/content/freiburg-cap8.ts'), 'utf8')
    expect(mor).toMatch(/'Zwei Äpfel, bitte\.'.*cost: 120/)
    expect(mor).toMatch(/reward: \{ item: 'apfel'/)
    expect(cap8).toMatch(/'Zwei Äpfel, bitte\.'.*cost: 120/)
    expect(cap8).toMatch(/'Zwei Birnen, bitte\.'.*cost: 140/)
    expect(F.yilmaz.fatos.join(' ')).toContain('Duas maçãs custam 1,20 €; duas peras custam 1,40 €')
    expect(F.seidel.oferece).toBeUndefined() // Saft não existe em rpg.ts: ela não vende pela conversa
    expect(F.lenz.oferece).toBeUndefined()
    expect(rpg.items.some(i => i.id === 'saft')).toBe(false)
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
    expect(sistemaEstavel(F.yilmaz)).toContain('120 centavos de euro = 1,20 €')
    expect(sistemaEstavel(F.yilmaz)).toContain('140 centavos de euro = 1,40 €')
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
  it('#420: Yilmaz vende o item citado em alemão (singular, plural, sem trema) e em português; entrega no plural', () => {
    for (const t of ['Einen Apfel, bitte', 'Zwei Äpfel, bitte', 'Zwei Aepfel, bitte', 'Ich möchte Äpfel', 'quero uma maçã', 'quero duas maçãs']) {
      expect(local('yilmaz', t), t).toMatchObject({ acao: 'oferecer_item', item: 'apfel' })
    }
    for (const t of ['Zwei Birnen, bitte', 'Eine Birne, bitte', 'quero duas peras', 'uma pera, por favor']) {
      expect(local('yilmaz', t), t).toMatchObject({ acao: 'oferecer_item', item: 'birne' })
    }
    expect(local('yilmaz', 'Zwei Äpfel, bitte').fala[0]).toEqual({ orig: 'Gern! Hier, zwei Äpfel. Bitte schön!', rom: '', pt: 'Claro! Aqui, duas maçãs da feira (Äpfel). Pronto!' })
    expect(local('yilmaz', 'Zwei Birnen, bitte').fala[0].orig).toBe('Gern! Hier, zwei Birnen. Bitte schön!')
    expect(local('yilmaz', 'Käse, bitte').acao).toBe('nenhuma') // dois itens, nenhum citado: não adivinha
  })
  it('#420: Seidel e Lenz não vendem (nem Saft, nem Buch) e ensinam o objeto citado', () => {
    expect(local('seidel', 'Einen Saft, bitte').acao).toBe('nenhuma')
    expect(local('seidel', 'Ich möchte einen Stammtisch').acao).toBe('nenhuma')
    expect(local('lenz', 'Ein Buch, bitte').acao).toBe('nenhuma')
    for (const turno of [0, 1, 2, 3]) {
      expect(local('seidel', 'Was ist ein Kamm?', turno).fala[0].orig).toBe('Das ist der Kamm.')
      expect(local('seidel', 'o que é a adivinha?', turno).fala[0].orig).toBe('Das ist das Rätsel.')
      expect(local('lenz', 'Was ist das Archiv?', turno).fala[0].orig).toBe('Das ist das Archiv.')
      expect(local('lenz', 'o que é a placa?', turno).fala[0].orig).toBe('Das ist das Schild.')
      expect(local('yilmaz', 'Was ist eine Traube?', turno).fala[0].orig).toBe('Das ist die Traube.')
    }
    expect(local('lenz', 'Hallo').fala[0].orig).toBe(F.lenz.local.saudacao[0].orig)
    expect(local('seidel', 'Danke!').sentido).toBe('agradeceu')
  })
  it('#420: os pedidos de Hug e Nico continuam iguais (nada de plural "zwei" onde a oferta é unitária)', () => {
    expect(local('hug', 'Zwei Brezeln, bitte').fala[0].orig).toBe('Gern! Hier, eine Brezel. Bitte schön!')
    expect(local('nico', 'Einen Kaffee, bitte').fala[0].orig).toBe('Gern! Hier, ein Kaffee. Bitte schön!')
    expect(local('hug', 'quero um pretzel')).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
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
  it('#420: compra de maçãs com a Frau Yilmaz sem API: venda validada, confirmado em alemão, evidência de.lex.Apfel', async () => {
    const p = partidaVazia()
    const r = await processarTurno(p, ped('t-fr-yil01', 'Zwei Äpfel, bitte!', { npc: 'yilmaz' }), deps())
    expect(r.venda).toEqual({ item: 'apfel', preco: 120, pt: 'duas maçãs da feira (Äpfel)' })
    expect(r.evidencias.some(e => e.item === 'de.lex.Apfel' && e.iniciativa === 'jogador')).toBe(true)
    expect(relacao(p, 'freiburg', 'yilmaz').lembrancas.find(l => l.tipo === 'confirmado')?.texto).toBe('o jogador comprou duas maçãs da feira (Äpfel) e pediu em alemão')
    const pera = await processarTurno(p, ped('t-fr-yil02', 'Zwei Birnen, bitte', { npc: 'yilmaz' }), deps())
    expect(pera.venda).toMatchObject({ item: 'birne', preco: 140 })
    const pobre = await processarTurno(p, ped('t-fr-yil03', 'Zwei Birnen, bitte', { npc: 'yilmaz', dinheiro: 100 }), deps())
    expect(pobre.venda).toBeNull()
  })
  it('#420: Seidel e Lenz recusam venda mesmo se o modelo propuser (não têm oferece)', async () => {
    const modelo: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'saft' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    for (const npc of ['seidel', 'lenz']) {
      const r = await processarTurno(partidaVazia(), ped(`t-fr-nv-${npc}`, 'Einen Saft, bitte', { npc }), deps(modelo))
      expect(r.venda, npc).toBeNull()
    }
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
  it('#420: o que o jogador contou à Yilmaz chega ao Lenz depois da feira (8h) e à Seidel só depois das 14h; o privado não', () => {
    const p = partidaVazia()
    const m = relacao(p, 'freiburg', 'yilmaz')
    const sete = Date.UTC(2026, 11, 7, 7)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador gosta de peras', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador perdeu a carteira', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: sete })
    const as10 = sete + 3 * 3_600_000
    const ctxL = montarContexto(p, F.lenz, ped('t-l', 'Hallo', { npc: 'lenz', hora: 10, tJogo: as10 }), deps())
    expect(ctxL.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador gosta de peras')).toBe(true)
    expect(ctxL.lembrancas.some(l => l.texto.includes('carteira'))).toBe(false)
    const ctxS = montarContexto(p, F.seidel, ped('t-s', 'Hallo', { npc: 'seidel', hora: 10, tJogo: as10 }), deps())
    expect(ctxS.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const as15 = sete + 8 * 3_600_000
    const ctxS2 = montarContexto(p, F.seidel, ped('t-s2', 'Hallo', { npc: 'seidel', hora: 15, tJogo: as15 }), deps())
    expect(ctxS2.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador gosta de peras')).toBe(true)
    // Os 3 originais não se encontram com a Yilmaz: não ouvem.
    const ctxH = montarContexto(p, F.hug, ped('t-h', 'Hallo', { npc: 'hug', hora: 15, tJogo: as15 }), deps())
    expect(ctxH.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
  })
})

describe('Freiburg: gatilho não engole a história', () => {
  const novo = () => newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
  const temFicha = (id: string) => Boolean(F[id])
  it('Kyoto (6 originais de nó único) segue virando conversa livre; em Freiburg os 7 originais e 9 novos com capítulos dão false, e os 5 novos de nó único dão true', () => {
    const g = novo()
    for (const id of ORIGINAIS_7) expect(substituiCena(g, id, Boolean(F[id].cenaPrimeiro)), id).toBe(false)
    for (const id of NOVOS_14) {
      const esperado = (NO_UNICO_NOVOS as readonly string[]).includes(id)
      expect(substituiCena(g, id, Boolean(F[id].cenaPrimeiro)), id).toBe(esperado)
    }
    expect(substituiCena(g, 'lena')).toBe(false)
    const k = world.cities.kyoto!.content
    const kyotoOrig = new Set(['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei'])
    expect(k.npcs.filter(n => kyotoOrig.has(n.id) && FICHAS.kyoto[n.id] && !FICHAS.kyoto[n.id]?.cenaPrimeiro).every(n => !n.capitulos?.length)).toBe(true)
  })
  it('#675: Lena (atividade do barquinho) nunca é engolida durante a missão; conversa livre só abre após concluir', () => {
    const g = novo()
    const pos = npcPos(g, 'lena')
    g.state.player = { x: pos.x + 1, z: pos.z }
    // Início (antes de resgatar)
    expect(npcStatusAtividade(g, 'lena')?.etapa).toBe('inicio')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // Durante a fuga
    g.state.boat = 'fugindo'
    expect(atividadeEmAndamento(g, 'lena')).toBe(true)
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // Carregando o barco para devolver
    g.state.boat = 'pego'
    g.state.carrying = true
    expect(atividadeEmAndamento(g, 'lena')).toBe(true)
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // Barco devolvido, aguardando padaria/corrida (espera)
    g.state.boat = 'devolvido'
    g.state.carrying = false
    g.state.flags.push('devolvido')
    expect(npcStatusAtividade(g, 'lena')?.etapa).toBe('espera')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // Reencontro aberto para a corrida
    g.state.flags.push('padaria', 'reencontro')
    expect(npcStatusAtividade(g, 'lena')?.etapa).toBe('reencontro')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // Corrida em curso
    g.state.phase = 'regata'
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // Atividade concluída (devolveu + corrida concluída ou recusada)
    g.state.phase = 'explorar'
    g.state.flags.push('venceu')
    expect(npcStatusAtividade(g, 'lena')?.etapa).toBe('concluida')
    expect(atividadeEmAndamento(g, 'lena')).toBe(false)
    expect(moradorParaConversaLivre(g, temFicha)).toBe('lena')
    // Respeita closedNear
    g.state.closedNear = 'lena'
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
  })
  it('com capítulo pendente (Nico no começo da história), a conversa livre não abre; sem capítulo, abre', () => {
    const g = novo()
    const nico = freiburg.npcs.find(n => n.id === 'nico')!
    // Nico faz ronda de bicicleta: chega-se a ele onde a rotina viva (núcleo) diz que está
    const p = npcPos(g, 'nico')
    g.state.player = { x: p.x + 1, z: p.z }
    expect(capituloAtual(g.state, nico)?.node).toBe('nico_oi')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    g.state.flags.push('nico:c1') // 1º capítulo feito; o próximo espera 'nico:weg'
    expect(capituloAtual(g.state, nico)).toBeNull()
    expect(moradorParaConversaLivre(g, temFicha)).toBe('nico')
    g.state.closedNear = 'nico' // acabou de fechar: não reabre até se afastar
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
  })
  it('#420: seidel_oi, lenz_oi e yilmaz_oi não são engolidos; depois do 1º capítulo a conversa livre abre', () => {
    for (const id of ['seidel', 'lenz', 'yilmaz']) {
      const g = novo()
      const n = freiburg.npcs.find(x => x.id === id)!
      expect(n.if, id).toBeUndefined()
      const p = npcPos(g, id)
      g.state.player = { x: p.x + 1, z: p.z }
      expect(capituloAtual(g.state, n)?.node, id).toBe(`${id}_oi`)
      expect(moradorParaConversaLivre(g, temFicha), id).toBeNull()
      g.state.flags.push(`${id}:c1`)
      expect(moradorParaConversaLivre(g, temFicha), id).toBe(id)
    }
  })
})

// Regressões da revisão adversarial t2 (#375): defeitos reais encontrados no diff de t1 e corrigidos.
describe('Freiburg (#375): objeto citado pelo substantivo, não pelo nominativo com artigo', () => {
  it('"Was ist eine Brezel?" / "o que é brezel?" ensinam a Brezel em qualquer turno (antes o sorteio respondia outro objeto)', () => {
    for (const turno of [0, 1, 2, 3]) {
      expect(local('hug', 'Was ist eine Brezel?', turno).fala[0].orig, `turno ${turno}`).toBe('Das ist die Brezel.')
      expect(local('hug', 'o que é brezel?', turno).fala[0].orig, `turno ${turno}`).toBe('Das ist die Brezel.')
      expect(local('hug', 'Was ist der Nusszopf?', turno).fala[0].orig, `turno ${turno}`).toBe('Das ist der Nusszopf.')
      expect(local('sommer', 'Was ist eine Uhr?', turno).fala[0].orig, `turno ${turno}`).toBe('Das ist die Uhr.')
      expect(local('nico', 'o que é a corrente?', turno).fala[0].orig, `turno ${turno}`).toBe('Das ist die Kette.')
    }
  })
})

describe('Freiburg (#375): pedido em português e no plural alemão escolhe o item e vende', () => {
  it('Hug (vende dois): "quero um pretzel" / "uma trança de nozes, por favor" vendem o item citado', () => {
    expect(local('hug', 'quero um pretzel')).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
    expect(local('hug', 'uma trança de nozes, por favor')).toMatchObject({ acao: 'oferecer_item', item: 'nusszopf' })
    expect(local('hug', 'me dá um pretzel')).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
  })
  it('plural alemão: "Zwei Brezeln, bitte" / "Ich möchte zwei Kaffees" vendem (o motor com API já aceitava)', () => {
    expect(local('hug', 'Zwei Brezeln, bitte')).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
    expect(local('hug', 'Ich möchte zwei Nusszöpfe')).toMatchObject({ acao: 'oferecer_item', item: 'nusszopf' })
    expect(local('nico', 'Ich möchte zwei Kaffees')).toMatchObject({ acao: 'oferecer_item', item: 'kaffee' })
    // o plural casa o item certo, não o primeiro da lista
    expect(local('hug', 'Zwei Nusszöpfe, bitte').item).toBe('nusszopf')
  })
})

describe('Freiburg (#375): "Ich bin" guarda nome próprio real e rejeita profissão/origem/estado', () => {
  it('nomes terminados em -er/-e (Peter, Walter, Jennifer, Erin, Renate) não são mais descartados', () => {
    for (const nome of ['Peter', 'Walter', 'Jennifer', 'Esther', 'Caio', 'Lena', 'Erin', 'Renate', 'Marie']) {
      const r = local('nico', `Ich bin ${nome}`)
      expect(r.lembrar[0], nome).toMatchObject({ texto: `o jogador se chama ${nome}`, importancia: 3 })
    }
  })
  it('profissão, origem e estado capitalizados continuam sem virar nome', () => {
    for (const t of ['Ich bin Brasilianer', 'Ich bin Lehrerin', 'Ich bin Deutsche', 'Ich bin Student', 'Ich bin Ärztin', 'Ich bin Arztin', 'Ich bin Müde', 'Ich bin Bäcker', 'Ich bin Maler', 'Ich bin Koch', 'Ich bin Zimmermann']) {
      expect(local('nico', t).lembrar, t).toEqual([])
    }
    expect(local('nico', 'Ich bin müde').lembrar).toEqual([]) // minúscula nem chega a candidato
  })
})

describe('Freiburg (#375): normalização latina robusta e alemão curto não vira português', () => {
  it('contemPalavras compara texto cru mesmo com espaço inicial, maiúscula e trema', () => {
    expect(contemPalavras(' Ich möchte eine Brezel ', 'möchte')).toBe(true)
    expect(contemPalavras('Ich moechte eine Brezel', 'möchte')).toBe(true)
    expect(contemPalavras(' Ein Brot, bitte ', 'Rot, bitte')).toBe(false)
  })
  it('frase curta com substantivo da ficha ("Kette da?", "Werkzeug da?") é alemão, não português', () => {
    for (const t of ['Kette da?', 'Werkzeug da?', 'Tüte bitte', 'Nusszopf da?', 'Milch bitte']) {
      expect(parecePortuguesBr(t, 'de'), t).toBe(false)
      expect(fracaoNativa('de', t), t).toBeGreaterThanOrEqual(0.3)
    }
    // #420: objetos de Yilmaz, Seidel e Lenz
    for (const t of ['Apfel da?', 'Aepfel da?', 'Birne bitte', 'Stammtisch da?', 'Archiv da?', 'Saft bitte', 'Schild da?', 'Kamm da?', 'Raetsel da?', 'Buch da?']) {
      expect(parecePortuguesBr(t, 'de'), t).toBe(false)
    }
    // português de verdade continua português
    for (const t of ['o que é isso?', 'como se diz?', 'quero um café']) expect(parecePortuguesBr(t, 'de'), t).toBe(true)
  })
})

describe('Freiburg (#375): correção alemã de várias frases reconhece acerto parcial (rom vazio)', () => {
  it('correção válida é guardada e dizer certa uma das frases conta como acerto', () => {
    const reg = registroVazio()
    const natural = { orig: 'Ich heiße Caio. Ich komme aus Brasilien.', rom: '', pt: 'Eu me chamo Caio. Eu venho do Brasil.' }
    const cs = correcoesValidas('de', [{ disse: 'ich bin caio ich komme aus brasilien', natural, porque: 'heiße = me chamo', tipo: 'vocabulario' }], 'ich bin caio ich komme aus brasilien')
    expect(cs.length).toBe(1) // não descarta a correção válida por rom vazio
    registrarErros(reg, cs, { lang: 'de', npc: 'hug', t: 1000, itens: ITENS })
    const acertou = conferirAcertos(reg, 'Ich heiße Caio.', { lang: 'de', t: 1000 + 3_600_000, assistida: false, corrigidoAgora: [] })
    expect(acertou.length).toBe(1) // acertou a 1ª frase que tinha errado; a 2ª já estava certa
    expect(acertou[0].acertos).toBe(1)
  })
  it('correção que só repete o que ele disse certo (ß/ss) não vira erro', () => {
    const cs = correcoesValidas('de', [{ disse: 'ich heisse caio', natural: { orig: 'Ich heiße Caio.', rom: '', pt: '' }, porque: '', tipo: 'escrita' }], 'ich heisse caio')
    expect(cs).toEqual([])
  })
})

describe('Freiburg (#375): prompt de alemão sem japonês nem parênteses vazios', () => {
  it('nenhuma ficha de Freiburg cita "wakarimasen" nem renderiza "()" de romanização vazia', () => {
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(s, f.id).not.toContain('wakarimasen')
      expect(s, f.id).not.toContain('()')
      expect(s, f.id).toContain('Ich verstehe nicht')
    }
  })
  it('ja/zh/arz seguem com o exemplo original e os parênteses de romanização (sem regressão)', () => {
    const kyoto = FICHAS.kyoto.haruto
    const s = sistemaEstavel(kyoto)
    expect(s).toContain('wakarimasen')
    expect(s).toMatch(/\([^)]+\):/) // objetos ainda renderizam a romanização entre parênteses
  })
})

// Regressões da revisão adversarial t2 (#426): defeitos reais no diff de t1, corrigidos com teste.
describe('Freiburg (#426): alemão curto com os novos objetos (singular E plural) não vira português', () => {
  it('todas as formas dos 12 itens de.lex novos: fracaoNativa ≥ 0,3 e parecePortuguesBr false', () => {
    // t1 cobriu o singular; faltavam Maß/Maße (ß→ss), Archive e Stammtische (plurais), que caíam em português.
    const frases = ['Apfel da?', 'Äpfel da?', 'Aepfel da?', 'Birne da?', 'Birnen da?', 'Traube da?', 'Trauben da?',
      'Markt da?', 'Märkte da?', 'Maerkte da?', 'Stammtisch da?', 'Stammtische da?', 'Saft da?', 'Säfte da?', 'Saefte da?',
      'Rätsel da?', 'Raetsel da?', 'Kamm da?', 'Kämme da?', 'Kaemme da?', 'Maß da?', 'Maße da?', 'Mass da?', 'Masse da?',
      'Archiv da?', 'Archive da?', 'Buch da?', 'Bücher da?', 'Buecher da?', 'Schild da?', 'Schilder da?']
    for (const t of frases) {
      expect(fracaoNativa('de', t), t).toBeGreaterThanOrEqual(0.3)
      expect(parecePortuguesBr(t, 'de'), t).toBe(false)
    }
  })
  it('nenhuma palavra nova do PALAVRAS_DE existe em português: frases com sósias continuam português', () => {
    for (const t of ['quero uma maçã', 'quero duas peras', 'o arquivo e o mercado', 'a massa do pão', 'o mercado da cidade',
      'o livro e a placa', 'o suco e o pente', 'a medida e a adivinha', 'a feira de frutas', 'a pera e a uva', 'o vinho e o pente']) {
      expect(fracaoNativa('de', t), t).toBe(0)
      expect(parecePortuguesBr(t, 'de'), t).toBe(true)
    }
  })
  it('sem falso positivo dentro de outra palavra alemã (casa por palavra inteira)', () => {
    for (const t of ['Weintraube', 'Apfelsaft', 'Buchstabe', 'Marktplatz', 'Schildkröte', 'Kammer', 'Saftschorle']) {
      expect(fracaoNativa('de', t), t).toBe(0)
    }
    expect(acharItens('de', ITENS, 'Buchstabe')).not.toContain('de.lex.Buch')
    expect(acharItens('de', ITENS, 'Marktplatz')).not.toContain('de.lex.Markt')
    expect(acharItens('de', ITENS, 'Apfelsaft')).not.toContain('de.lex.Saft')
    expect(acharItens('de', ITENS, 'Schildkröte')).not.toContain('de.lex.Schild')
    expect(acharItens('de', ITENS, 'Weintraube')).not.toContain('de.lex.Traube')
  })
})

describe('Freiburg (#426): objeto citado no plural alemão ensina o objeto certo (antes o sorteio respondia outro)', () => {
  it('Lenz, Seidel e Yilmaz: plural com trema/ß/ae casa o substantivo em qualquer turno', () => {
    const casos: [string, string, string][] = [
      ['lenz', 'Archive da?', 'Das ist das Archiv.'], ['lenz', 'Maße da?', 'Das ist das Maß.'],
      ['lenz', 'Bücher da?', 'Das ist das Buch.'], ['lenz', 'Buecher da?', 'Das ist das Buch.'],
      ['lenz', 'Schilder da?', 'Das ist das Schild.'], ['lenz', 'Alte Maße?', 'Das ist das Maß.'],
      ['seidel', 'Stammtische da?', 'Das ist der Stammtisch.'], ['seidel', 'Säfte da?', 'Das ist der Saft.'],
      ['seidel', 'Saefte da?', 'Das ist der Saft.'], ['seidel', 'Kämme da?', 'Das ist der Kamm.'],
      ['seidel', 'Kaemme da?', 'Das ist der Kamm.'],
      ['yilmaz', 'Birnen da?', 'Das ist die Birne.'], ['yilmaz', 'Trauben da?', 'Das ist die Traube.'],
      ['yilmaz', 'Märkte da?', 'Das ist der Markt.'], ['yilmaz', 'Maerkte da?', 'Das ist der Markt.'],
      ['yilmaz', 'Äpfel da?', 'Das ist der Apfel.'], ['yilmaz', 'Aepfel da?', 'Das ist der Apfel.'],
    ]
    for (const [npc, t, orig] of casos) for (const turno of [0, 1, 2, 3]) {
      expect(local(npc, t, turno).fala[0].orig, `${npc} "${t}" turno ${turno}`).toBe(orig)
    }
  })
  it('o singular segue certo e Hug/Nico não regrediram (Brezeln agora ensina; o pedido continua vendendo)', () => {
    for (const turno of [0, 1, 2, 3]) {
      expect(local('lenz', 'Was ist das Archiv?', turno).fala[0].orig).toBe('Das ist das Archiv.')
      expect(local('yilmaz', 'Was ist eine Birne?', turno).fala[0].orig).toBe('Das ist die Birne.')
      expect(local('hug', 'Was ist eine Brezel?', turno).fala[0].orig).toBe('Das ist die Brezel.')
      expect(local('hug', 'Brezeln da?', turno).fala[0].orig).toBe('Das ist die Brezel.')
    }
    expect(local('hug', 'Zwei Brezeln, bitte')).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
    expect(local('hug', 'Zwei Brezeln, bitte').fala[0].orig).toBe('Gern! Hier, eine Brezel. Bitte schön!')
    expect(local('nico', 'Einen Kaffee, bitte').fala[0].orig).toBe('Gern! Hier, ein Kaffee. Bitte schön!')
  })
})

describe('Freiburg (#426): cânone do Dr. Lenz — ele sabe quem fez a forma de 1317', () => {
  it('a ficha não diz que ele desconhece o autor; o fato bate com lenz_c2 (Herr Vogt, para a avó da Frau Hug)', () => {
    // t1 pôs "quem fez a forma de 1317 (ainda está procurando nas fontes)" em desconhece, mas lenz_c2 responde
    // "Herr Vogt! Für die Oma von Frau Hug." — ele sabe. Contradição de cânone corrigida.
    expect(F.lenz.desconhece.join(' ')).not.toMatch(/1317|forma de pão|procurando nas fontes/i)
    expect(F.lenz.fatos.join(' ')).toContain('Herr Vogt')
    expect(F.lenz.fatos.join(' ')).toContain('1317')
    const cap3 = readFileSync(join(process.cwd(), 'src/content/freiburg-cap3.ts'), 'utf8')
    expect(cap3).toMatch(/Herr Vogt! Für die Oma von Frau Hug\.|Herr Vogt hat sie gemacht/)
  })
})

describe('Freiburg (#426): venda no turno — alemão vende; português é ponte (o motor exige forma alemã na entrada)', () => {
  it('pedido em alemão (singular, plural, sem trema) vende o item certo com o preço da cena', async () => {
    const casos: [string, string, number, string][] = [
      ['Einen Apfel, bitte', 'apfel', 120, 'duas maçãs da feira (Äpfel)'],
      ['Zwei Äpfel, bitte', 'apfel', 120, 'duas maçãs da feira (Äpfel)'],
      ['Zwei Aepfel, bitte', 'apfel', 120, 'duas maçãs da feira (Äpfel)'],
      ['Eine Birne, bitte', 'birne', 140, 'duas peras da feira (Birnen)'],
      ['Zwei Birnen, bitte', 'birne', 140, 'duas peras da feira (Birnen)'],
    ]
    for (const [t, item, preco, pt] of casos) {
      const r = await processarTurno(partidaVazia(), ped(`t-426-${t}`, t, { npc: 'yilmaz' }), deps())
      expect(r.venda, t).toEqual({ item, preco, pt })
    }
  })
  it('pedido em português escolhe o item no modo local, mas a venda só sai com forma alemã (comportamento do motor, não regressão)', async () => {
    // validarAcao exige que a entrada produza um item do currículo (exige). Português puro não produz nenhum:
    // o morador oferece na fala, mas o jogo não registra a venda. Vale para todos os moradores (Hug/Nico idem).
    for (const [t, item] of [['quero uma maçã', 'apfel'], ['quero duas peras', 'birne'], ['uma pera, por favor', 'birne']] as [string, string][]) {
      const r = await processarTurno(partidaVazia(), ped(`t-426-pt-${t}`, t, { npc: 'yilmaz' }), deps())
      expect(r.resposta.acao, t).toBe('oferecer_item')
      expect(r.resposta.item, t).toBe(item)
      expect(acharItens('de', ITENS, t), t).toEqual([])
      expect(r.venda, t).toBeNull()
    }
  })
  it('dinheiro insuficiente e pedido sem item não vendem; Seidel e Lenz nunca vendem', async () => {
    const pobre = await processarTurno(partidaVazia(), ped('t-426-pobre', 'Zwei Birnen, bitte', { npc: 'yilmaz', dinheiro: 100 }), deps())
    expect(pobre.venda).toBeNull()
    const sem = await processarTurno(partidaVazia(), ped('t-426-sem', 'Käse, bitte', { npc: 'yilmaz' }), deps())
    expect(sem.resposta.acao).toBe('nenhuma')
    expect(sem.venda).toBeNull()
    for (const npc of ['seidel', 'lenz']) {
      const r = await processarTurno(partidaVazia(), ped(`t-426-nv-${npc}`, 'Einen Saft, bitte', { npc }), deps())
      expect(r.venda, npc).toBeNull()
    }
  })
})

describe('Freiburg (#426): percurso e boatos simétricos entre os novos moradores', () => {
  it('o percurso continua começando em de-a1-01 (A1) e de-a2-01 (A2); as novas unidades não furam a fila', () => {
    expect(unidadeAtual(PERCURSO_DE, registroVazio(), 'A1')?.id).toBe('de-a1-01')
    const regA2 = registroVazio()
    dispensarPorNivel(PERCURSO_DE, regA2, 'A2')
    expect(unidadeAtual(PERCURSO_DE, regA2, 'A2')?.id).toBe('de-a2-01')
    expect(PERCURSO_DE.unidades.filter(u => u.nivel === 'A1').map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(PERCURSO_DE.unidades.filter(u => u.nivel === 'A2').map(u => u.ordem)).toEqual([101, 102, 103, 104, 105, 106])
  })
  it('boato dentro do mundo nos encontros simétricos: Lenz→Seidel (20h) e Seidel→Yilmaz (14h), antes/depois da hora e privado respeitado', () => {
    const p = partidaVazia()
    const base = Date.UTC(2026, 11, 7, 12)
    const mL = relacao(p, 'freiburg', 'lenz')
    aplicarMemoria(mL, resp({ lembrar: [
      { tipo: 'contou', texto: 'o jogador coleciona selos', importancia: 3, privada: false, quem: '', corrige: '' },
      { tipo: 'contou', texto: 'o jogador tem medo de altura', importancia: 3, privada: true, quem: '', corrige: '' },
    ] }), { t: 1, tJogo: base })
    // Lenz encontra a Seidel às 20h: às 19h ela ainda não sabe; às 21h sabe — e o privado não passa.
    const antes = montarContexto(p, F.seidel, ped('t-426-b1', 'Hallo', { npc: 'seidel', hora: 19, tJogo: base + 7 * 3_600_000 }), deps())
    expect(antes.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const depois = montarContexto(p, F.seidel, ped('t-426-b2', 'Hallo', { npc: 'seidel', hora: 21, tJogo: base + 9 * 3_600_000 }), deps())
    expect(depois.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador coleciona selos')).toBe(true)
    expect(depois.lembrancas.some(l => l.texto.includes('altura'))).toBe(false)
    // Direção reversa: o que o jogador contou à Seidel chega à Yilmaz depois do encontro das 14h.
    const mS = relacao(p, 'freiburg', 'seidel')
    aplicarMemoria(mS, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador toca violão', importancia: 3, privada: false, quem: '', corrige: '' }] }), { t: 2, tJogo: base })
    const y15 = montarContexto(p, F.yilmaz, ped('t-426-b3', 'Hallo', { npc: 'yilmaz', hora: 15, tJogo: base + 3 * 3_600_000 }), deps())
    expect(y15.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador toca violão')).toBe(true)
    const y13 = montarContexto(p, F.yilmaz, ped('t-426-b4', 'Hallo', { npc: 'yilmaz', hora: 13, tJogo: base + 1 * 3_600_000 }), deps())
    expect(y13.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador toca violão')).toBe(false)
  })
})
