// Conversa livre em Strasbourg (#555): fichas de Madame Roux, Lucie e Bastien, motor em francês (alfabeto latino,
// ligaduras œ/æ), modo local, venda validada com o preço das cenas, boatos por horário, percurso A1/A2 até null e o
// gatilho que não engole os capítulos da história. Sem navegador.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_STRASBOURG, PERCURSO_FR, UNIDADES_FR } from '../../content/conversa/strasbourg.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { strasbourg } from '../../content/strasbourg.ts'
import { strasbourgMapa } from '../../content/strasbourg-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { newGame, capituloAtual } from '../game.ts'
import { medir } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { contemPalavras, fracaoNativa, normalizarLatino, parecePortuguesBr } from './escrita.ts'
import { moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, boatosDentroDoMundo, dispensarPorNivel, memoriaVazia, unidadeAtual, unidadeConcluida } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'
import { aplicarEvidencias, aplicarErros, aplicarVenda, revisarHoje } from './ponte.ts'

const ITENS = curriculoDe('fr')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_STRASBOURG
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'Avec plaisir !', rom: '', pt: 'Com prazer!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'pedido', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'strasbourg', npc: 'roux', entrada, nivel: 'A1', hora: 9, tJogo: Date.UTC(2026, 11, 7, 9), dinheiro: 2000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...over })
const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({ fichas: F, percurso: PERCURSO_FR, itens: ITENS, agora, modelo })
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })

describe('Strasbourg: fichas canônicas', () => {
  it('exatamente 3 moradores que já existem na cidade, com corpo, sem `if`, e cadências 1/1/1', () => {
    expect(Object.keys(FICHAS.strasbourg).sort()).toEqual(['bastien', 'lucie', 'roux'])
    const npcs = world.cities.strasbourg!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(n?.if, id).toBeUndefined()
      expect(n?.capitulos?.length, id).toBeGreaterThan(0)
      expect(F[id]).toMatchObject({ id, cidade: 'strasbourg', lang: 'fr' })
    }
    const cad: Record<string, number> = {}
    for (const f of Object.values(F)) cad[f.cadencia] = (cad[f.cadencia] ?? 0) + 1
    expect(cad).toEqual({ contador: 1, lacônico: 1, perguntador: 1 })
    expect([F.roux.cadencia, F.lucie.cadencia, F.bastien.cadencia]).toEqual(['contador', 'perguntador', 'lacônico'])
    expect(PERCURSOS.fr).toBe(PERCURSO_FR)
  })
  it('tratamento: os três de vous; nenhuma fala local usa tu; Lucie abre para tu só quando íntimo', () => {
    for (const f of Object.values(F)) {
      expect(f.jeitoDeFalar, f.id).toMatch(/\bvous\b/)
      const falas = Object.values(f.local).flat().map(x => x.orig).join(' ')
      expect(falas, f.id).not.toMatch(/(?<!\p{L})(tu|toi|te|tes|ton|ta)(?!\p{L})/u)
    }
    expect(F.lucie.jeitoDeFalar).toMatch(/tu/)
    expect(F.roux.jeitoDeFalar).toMatch(/vous sempre/)
    expect(F.bastien.jeitoDeFalar).toMatch(/vous sempre/)
  })
  it('fatos canônicos: Roux (forno a lenha, baguette do Henri, preços), Lucie (filhos, tarte, forno de domingo), Bastien (vingt ans, Schwilgué 1842, 1871–1918, tram D, Racing 1979)', () => {
    expect(F.roux.fatos.join(' ')).toMatch(/quatro da manhã/)
    expect(F.roux.fatos.join(' ')).toMatch(/1,20 €.*1,50 €.*1,80 €/)
    expect(F.roux.fatos.join(' ')).toMatch(/baguette bem assada.*Henri/)
    expect(F.roux.fatos.join(' ')).toMatch(/forno.*lenha/)
    // não contradiz roux_four (pronto às seis) vs rouxInterior (lousa 7 h–19 h): pronto ≠ aberto
    expect(F.roux.fatos.join(' ')).toMatch(/às seis tudo já está pronto/)
    expect(F.roux.fatos.join(' ')).toMatch(/7 h à 19 h/)
    expect(F.roux.fatos.join(' ')).not.toMatch(/abre às seis|ouvrir à six/)
    expect(F.lucie.fatos.join(' ')).toMatch(/Louise, nove anos, e Marc, sete/)
    expect(F.lucie.fatos.join(' ')).toMatch(/9 euros.*3 euros/)
    expect(F.lucie.fatos.join(' ')).toMatch(/mãe.*receita da tarte flambée/)
    expect(F.bastien.fatos.join(' ')).toMatch(/vinte anos/)
    expect(F.bastien.fatos.join(' ')).not.toMatch(/quarenta anos/)
    expect(F.bastien.fatos.join(' ')).toMatch(/Schwilgué.*1842/)
    expect(F.bastien.fatos.join(' ')).toMatch(/12h30.*galo dourado.*três vezes/)
    expect(F.bastien.fatos.join(' ')).toMatch(/1871 a 1918/)
    expect(F.bastien.fatos.join(' ')).toMatch(/tram D.*Kehl/)
    expect(F.bastien.fatos.join(' ')).toMatch(/Racing Club de Strasbourg.*1979/)
    expect(F.bastien.fatos.join(' ')).toMatch(/Louise e Marc.*alunos/)
  })
  it('encontros simétricos e só entre os 3, coerentes com a rotina', () => {
    for (const f of Object.values(F)) for (const e of f.encontros) {
      expect(F[e.com], `${f.id} → ${e.com}`).toBeDefined()
      expect(F[e.com].encontros, `${e.com} ↔ ${f.id}`).toContainEqual({ com: f.id, hora: e.hora })
    }
    expect(F.roux.encontros).toEqual([{ com: 'bastien', hora: 7 }, { com: 'lucie', hora: 8 }])
    expect(F.lucie.encontros).toEqual([{ com: 'roux', hora: 8 }, { com: 'bastien', hora: 19 }])
    expect(F.bastien.encontros).toEqual([{ com: 'roux', hora: 7 }, { com: 'lucie', hora: 19 }])
    const pares = new Set(Object.values(F).flatMap(f => f.encontros.map(e => [f.id, e.com].sort().join('-'))))
    expect([...pares].sort()).toEqual(['bastien-lucie', 'bastien-roux', 'lucie-roux'])
  })
  it('objetos e falas locais: francês sem romanização, português preenchido, 7 campos', () => {
    for (const f of Object.values(F)) {
      for (const o of f.objetos) { expect(o.rom).toBe(''); expect(o.pt && o.nota && o.orig).toBeTruthy() }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) for (const x of falas) { expect(x.rom).toBe(''); expect(x.orig && x.pt).toBeTruthy() }
    }
  })
  it('todo id citado no percurso e em oferece existe em curriculoDe("fr"); fontes existem', () => {
    const citados = [...PERCURSO_FR.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(F).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    for (const id of citados) expect(IDS.has(id), id).toBe(true)
    const fontes = new Set(curriculoDe('fr')!.fontes.map(x => x.id))
    for (const u of PERCURSO_FR.unidades) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
    expect(PERCURSO_FR.unidades.filter(u => u.nivel === 'A1').map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(PERCURSO_FR.unidades.filter(u => u.nivel === 'A2').map(u => u.ordem)).toEqual([101, 102, 103])
    expect(new Set(PERCURSO_FR.unidades.map(u => u.npc))).toEqual(new Set(['roux', 'lucie', 'bastien']))
    expect(new Set(UNIDADES_FR.map(u => u.id)).size).toBe(UNIDADES_FR.length)
  })
  it('itens e preços de oferece batem com rpg.ts e com o cost das cenas de Strasbourg; Bastien não vende', () => {
    const ofertas = Object.fromEntries(Object.values(F).flatMap(f => f.oferece ?? []).map(o => [o.item, o.preco]))
    expect(ofertas).toEqual({ croissant: 120, pain: 150, 'cafe-fr': 180, 'tarte-flambee': 900, 'jus-pomme': 300 })
    for (const id of Object.keys(ofertas)) expect(rpg.items.some(i => i.id === id), id).toBe(true)
    const roux = readFileSync(join(process.cwd(), 'src/content/strasbourg-roux.ts'), 'utf8')
    const praca = readFileSync(join(process.cwd(), 'src/content/strasbourg-praca.ts'), 'utf8')
    const base = readFileSync(join(process.cwd(), 'src/content/strasbourg.ts'), 'utf8')
    expect(roux).toMatch(/cost: 150[\s\S]*?item: 'pain'/)
    expect(roux).toMatch(/cost: 120[\s\S]*?item: 'croissant'/)
    expect(roux).toMatch(/cost: 180[\s\S]*?item: 'cafe-fr'/)
    expect(praca).toMatch(/cost: 900[\s\S]*?item: 'tarte-flambee'/)
    expect(praca).toMatch(/cost: 300[\s\S]*?item: 'jus-pomme'/)
    expect(base).toMatch(/cost: 120[\s\S]*?item: 'croissant'/)
    expect(F.bastien.oferece).toBeUndefined()
  })
  it('o arquivo de fichas é só dado (pureza de src/content)', () => {
    expect(validateContentPurity('conversa/strasbourg.ts', readFileSync(join(process.cwd(), 'src/content/conversa/strasbourg.ts'), 'utf8'))).toEqual([])
  })
  it('medir: o eixo conversa de Strasbourg bate exatamente 3', () => {
    expect(medir(strasbourgMapa, strasbourg, Object.keys(FICHAS.strasbourg).length).conversa).toBe(3)
  })
})

describe('Strasbourg: prompt estável em francês', () => {
  it('cada ficha: estável, longa, diz francês, sem japonês/árabe/ienes nem dado dinâmico', () => {
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(sistemaEstavel(f)).toBe(s)
      expect(s.length).toBeGreaterThan(2500)
      expect(s).toContain('aprende francês')
      expect(s).not.toMatch(/árabe|ienes|Hora agora|visitas:/)
      expect(s).not.toMatch(/[぀-ヿ一-鿿؀-ۿ]/u)
      expect(s).not.toMatch(/em japonês simples|わかりません|言ってみてください|wakarimasen|だんご/)
      expect(s).not.toContain('()')
      expect(s).toContain('Je ne comprends pas')
      expect(s).toContain('Dites-le !')
    }
    expect(sistemaEstavel(F.roux)).toContain('120 centavos de euro = 1,20 €')
    expect(sistemaEstavel(F.roux)).toContain('150 centavos de euro = 1,50 €')
    expect(sistemaEstavel(F.roux)).toContain('180 centavos de euro = 1,80 €')
    expect(sistemaEstavel(F.lucie)).toContain('900 centavos de euro = 9,00 €')
    expect(sistemaEstavel(F.lucie)).toContain('300 centavos de euro = 3,00 €')
  })
})

describe('Strasbourg: casar o que o jogador escreveu (palavra inteira, ligaduras, sem falso positivo em PT)', () => {
  const tem = (t: string, id: string) => acharItens('fr', ITENS, t).includes(id)
  it('frases naturais casam, inclusive sem acento e com œ → oe', () => {
    expect(tem('Un croissant, s’il vous plaît !', 'fr.can.pedir-comida')).toBe(true)
    expect(tem('Je voudrais un croissant.', 'fr.lex.croissant')).toBe(true)
    expect(tem('Je voudrais un pain.', 'fr.lex.pain')).toBe(true)
    expect(tem('Je voudrais un café.', 'fr.lex.café')).toBe(true)
    expect(tem('Une tarte flambée, s’il vous plaît.', 'fr.lex.tarte-flambée')).toBe(true)
    expect(tem('Je voudrais un jus de pomme.', 'fr.lex.jus-de-pomme')).toBe(true)
    expect(tem('Ma sœur vient à table.', 'fr.can.familia')).toBe(true)
    expect(tem('Ma soeur vient a table.', 'fr.can.familia')).toBe(true)
    expect(tem('Je prends le tram jusqu’à Kehl.', 'fr.lex.tram')).toBe(true)
    expect(tem('Où est l’horloge ?', 'fr.lex.horloge')).toBe(true)
    expect(tem('Les apôtres passent à midi et demi.', 'fr.lex.apôtres')).toBe(true)
    expect(normalizarLatino('ma sœur')).toBe(' ma soeur ')
    expect(contemPalavras('Ma soeur vient à table.', 'ma sœur')).toBe(true)
  })
  it('português não gera evidência falsa de fr.lex (café, croissant) nem casa pedaço de palavra', () => {
    for (const t of ['como eu peço um café?', 'quero um café', 'quero um croissant', 'o que é isso?', 'quero duas maçãs']) {
      expect(acharItens('fr', ITENS, t).filter(id => id.startsWith('fr.lex.')), t).toEqual([])
    }
    expect(tem('Je voudrais un cafe.', 'fr.lex.café')).toBe(true) // sem acento ainda é francês (un cafe)
    expect(acharItens('fr', ITENS, 'entrain')).not.toContain('fr.can.transporte')
  })
  it('francês curto não vira português; pergunta em português continua português', () => {
    for (const t of ['C’est quoi, une tarte flambée ?', 'Je ne comprends pas', 'Un croissant, s’il vous plaît', 'Où est l’horloge ?', 'C’est de la tarte ?', 'Je me appelle Caio']) {
      expect(parecePortuguesBr(t, 'fr'), t).toBe(false)
    }
    for (const t of ['o que é isso?', 'como se diz?', 'como eu peço um café?', 'quero um croissant']) expect(parecePortuguesBr(t, 'fr'), t).toBe(true)
    expect(fracaoNativa('fr', 'C’est quoi, une tarte flambée ?')).toBeGreaterThanOrEqual(0.3)
    expect(fracaoNativa('fr', 'quero um café')).toBe(0)
  })
})

describe('Strasbourg: modo local (sem API) responde em francês', () => {
  it('nunca cai no japonês/árabe nem sequestra a fala por rom vazio', () => {
    for (const npc of Object.keys(F)) for (const t of ['Bonjour !', 'xyz', 'Merci !', 'Au revoir', 'Je ne comprends pas', 'Je m’appelle Caio']) {
      const r = local(npc, t)
      expect(r.fala.map(f => f.orig).join(' '), `${npc}: ${t}`).not.toMatch(/[぀-ヿ一-鿿؀-ۿ]/u)
    }
    expect(local('roux', 'xyz').sentido).toBe('algo que o modo local não entende')
  })
  it('saudação (Bonjour/Salut/Bonsoir/Coucou), obrigado, despedida e não entendi', () => {
    expect(local('roux', 'Bonjour !').sentido).toBe('cumprimentou')
    expect(local('roux', 'Salut').sentido).toBe('cumprimentou')
    expect(local('lucie', 'Bonsoir').sentido).toBe('cumprimentou')
    expect(local('bastien', 'Coucou').sentido).toBe('cumprimentou')
    expect(local('roux', 'Merci beaucoup').sentido).toBe('agradeceu')
    for (const t of ['Au revoir', 'À bientôt', 'Bonne journée', 'Bonne soirée', 'À demain', 'À plus tard']) {
      expect(local('roux', t), t).toMatchObject({ sentido: 'despedida', acao: 'despedir' })
    }
    for (const t of ['Je ne comprends pas', 'Je comprends pas', 'Encore une fois', 'Plus lentement', 'Répétez', 'Pardon ?', 'Comment ?']) {
      expect(local('roux', t).sentido, t).toBe('não entendeu')
    }
  })
  it('Pardon/Comment curtos ou interrogativos são "não entendi"; nunca sequestram pedido nem pergunta de objeto', () => {
    expect(local('roux', 'Pardon, je voudrais un croissant').acao).toBe('oferecer_item')
    expect(local('roux', 'Pardon, je voudrais un croissant').sentido).not.toBe('não entendeu')
    expect(local('bastien', 'Comment dit-on horloge ?').fala[0].orig).toContain('horloge')
    expect(local('bastien', 'Comment dit-on horloge ?').sentido).not.toBe('não entendeu')
    expect(local('lucie', 'Comment on dit tarte flambée ?').fala[0].orig).toContain('tarte flambée')
  })
  it('ensina o objeto perguntado, com elisão e núcleo multi-palavra (C’est …)', () => {
    for (const turno of [0, 1, 2, 3]) {
      expect(local('roux', 'C’est quoi, un croissant ?', turno).fala[0].orig).toBe('C’est le croissant.')
      expect(local('roux', 'Qu’est-ce que c’est, le pain ?', turno).fala[0].orig).toBe('C’est le pain.')
      expect(local('lucie', 'C’est quoi, une tarte flambée ?', turno).fala[0].orig).toBe('C’est la tarte flambée.')
      expect(local('lucie', 'Qu’est-ce que c’est, le jus de pomme ?', turno).fala[0].orig).toBe('C’est le jus de pomme.')
      expect(local('bastien', 'C’est quoi, l’horloge ?', turno).fala[0].orig).toBe('C’est l’horloge.')
      expect(local('bastien', 'C’est quoi, le tram ?', turno).fala[0].orig).toBe('C’est le tram.')
      expect(local('roux', 'o que é o forno?', turno).fala[0].orig).toBe('C’est le four.')
    }
  })
  it('guarda o nome (je m’appelle / je m\'appelle / moi, c’est / je suis) e rejeita profissão/nacionalidade/estado', () => {
    for (const t of ['Je m’appelle Caio', "je m'appelle Caio", 'Moi, c’est Caio', 'moi c’est Caio', 'Je suis Caio', 'je suis Caio']) {
      const r = local('roux', t)
      expect(r.fala[0].orig, t).toBe('Bonjour Caio !')
      expect(r.fala[0].orig, t).not.toContain('！')
      expect(r.lembrar[0], t).toMatchObject({ texto: 'o jogador se chama Caio', importancia: 3 })
    }
    for (const t of ['Je suis boulanger', 'Je suis Brésilien', 'je suis brésilien', 'Je suis professeur', 'Je suis fatigué', 'Je suis contente']) {
      expect(local('roux', t).lembrar, t).toEqual([])
    }
  })
  it('pedido escolhe o item citado (Roux vende 3, Lucie 2) e entrega em francês; Bastien não vende', () => {
    expect(local('roux', 'Un croissant, s’il vous plaît')).toMatchObject({ acao: 'oferecer_item', item: 'croissant' })
    expect(local('roux', 'Un croissant, s’il vous plaît').fala[0].orig).toBe('Avec plaisir ! Voilà un croissant.')
    expect(local('roux', 'Je voudrais un pain')).toMatchObject({ item: 'pain' })
    expect(local('roux', 'Je voudrais un café')).toMatchObject({ item: 'cafe-fr' })
    expect(local('roux', 'Donnez-moi un café').fala[0].orig).toBe('Avec plaisir ! Voilà un café.')
    expect(local('roux', 'Je prends un pain')).toMatchObject({ item: 'pain' })
    expect(local('roux', 'Vous avez du pain ?')).toMatchObject({ item: 'pain' })
    expect(local('lucie', 'Une tarte flambée, s’il vous plaît')).toMatchObject({ item: 'tarte-flambee' })
    expect(local('lucie', 'Je voudrais une tarte flambée').fala[0].orig).toBe('Avec plaisir ! Voilà une tarte flambée.')
    expect(local('lucie', 'Je voudrais un jus de pomme')).toMatchObject({ item: 'jus-pomme' })
    expect(local('lucie', 'Je vais prendre un jus de pomme').fala[0].orig).toBe('Avec plaisir ! Voilà un jus de pomme.')
    expect(local('lucie', 'Je prends une tarte flambée')).toMatchObject({ item: 'tarte-flambee' })
    // pedido em português escolhe o item (ponte), mas a venda só sai com forma francesa (motor)
    expect(local('roux', 'quero um croissant')).toMatchObject({ acao: 'oferecer_item', item: 'croissant' })
    // dois itens, nada citado: não adivinha
    expect(local('roux', 'Bonjour, vous allez bien ?').acao).toBe('nenhuma')
    expect(local('lucie', 'Bonjour, vous allez bien ?').acao).toBe('nenhuma')
    // Bastien não vende nada
    expect(local('bastien', 'Je voudrais un jus de pomme').acao).toBe('nenhuma')
    expect(local('bastien', 'Un croissant, s’il vous plaît').acao).toBe('nenhuma')
  })
  it('isolamento: o modo local de alemão/japonês/árabe não regrediu com o francês', () => {
    const de = FICHAS.freiburg.hug
    const rde = respostaLocal({ ficha: de, memoria: memoriaVazia(), entrada: 'Eine Brezel, bitte', turno: 0, sugestoes: [], itens: curriculoDe('de')!.itens })
    expect(rde).toMatchObject({ acao: 'oferecer_item', item: 'brezel' })
    expect(rde.fala[0].orig).toBe('Gern! Hier, eine Brezel. Bitte schön!')
    const ja = FICHAS.kyoto.haruto
    const rja = respostaLocal({ ficha: ja, memoria: memoriaVazia(), entrada: 'こんにちは', turno: 0, sugestoes: [], itens: curriculoDe('ja')!.itens })
    expect(rja.sentido).toBe('cumprimentou')
    const arz = FICHAS.cairo.sayyid
    const rar = respostaLocal({ ficha: arz, memoria: memoriaVazia(), entrada: 'عايز طبق كشري', turno: 0, sugestoes: [], itens: curriculoDe('arz')!.itens })
    expect(rar.acao).toBe('oferecer_item')
  })
})

describe('Strasbourg: turno completo (motor + memória + evidência + venda)', () => {
  it('compra de croissant em francês: venda validada, confirmado "em francês", evidência fr.*', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-st-abrir1', ''), deps())
    const r = await processarTurno(p, ped('t-st-cro01', 'Un croissant, s’il vous plaît !'), deps())
    expect(r.venda).toEqual({ item: 'croissant', preco: 120, pt: 'um croissant da Boulangerie Roux' })
    expect(r.evidencias.some(e => e.item === 'fr.can.pedir-comida' && e.iniciativa === 'jogador')).toBe(true)
    expect(r.evidencias.some(e => e.item === 'fr.lex.croissant' && e.iniciativa === 'jogador')).toBe(true)
    expect(r.evidencias.every(e => e.item.startsWith('fr.'))).toBe(true)
    const m = relacao(p, 'strasbourg', 'roux')
    expect(m.lembrancas.find(l => l.tipo === 'confirmado')?.texto).toBe('o jogador comprou um croissant da Boulangerie Roux e pediu em francês')
    expect(JSON.stringify(m)).not.toContain('japonês')
  })
  it('Lucie vende tarte flambée (900) e jus de pomme (300); dinheiro insuficiente não vende', async () => {
    const p = partidaVazia()
    const t = await processarTurno(p, ped('t-st-tar01', 'Une tarte flambée, s’il vous plaît', { npc: 'lucie' }), deps())
    expect(t.venda).toEqual({ item: 'tarte-flambee', preco: 900, pt: 'uma tarte flambée da winstub' })
    const j = await processarTurno(p, ped('t-st-jus01', 'Je voudrais un jus de pomme', { npc: 'lucie' }), deps())
    expect(j.venda).toMatchObject({ item: 'jus-pomme', preco: 300 })
    const pobre = await processarTurno(p, ped('t-st-jus02', 'Je voudrais un jus de pomme', { npc: 'lucie', dinheiro: 100 }), deps())
    expect(pobre.venda).toBeNull()
  })
  it('Bastien não vende mesmo se o modelo propuser (não tem oferece)', async () => {
    const modelo: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'jus-pomme' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    const r = await processarTurno(partidaVazia(), ped('t-st-bas01', 'Je voudrais un jus de pomme', { npc: 'bastien' }), deps(modelo))
    expect(r.venda).toBeNull()
  })
  it('francês curto não é marcado como português (evidência sem apoio "portugues")', async () => {
    for (const [i, t] of ['C’est quoi, une tarte flambée ?', 'Je ne comprends pas'].entries()) {
      const p = partidaVazia()
      const r = await processarTurno(p, ped(`t-st-cur${i}`, t, { npc: 'lucie' }), deps())
      expect(r.evidencias.flatMap(e => e.apoios), t).not.toContain('portugues')
    }
  })
  it('abrir a conversa sem API: a saudação vem em francês', async () => {
    const p = partidaVazia()
    const r = await processarTurno(p, ped('t-st-abrir2', '', { npc: 'bastien' }), deps())
    expect(r.resposta.fala[0].orig).toBe(F.bastien.local.saudacao[0].orig)
  })
  it('boato por horário: o que o jogador contou à Roux chega ao Bastien depois das 7h e à Lucie depois das 8h; o privado não', () => {
    const p = partidaVazia()
    const m = relacao(p, 'strasbourg', 'roux')
    const seis = Date.UTC(2026, 11, 7, 6)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador se chama Caio', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador está com saudade da avó', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: seis })
    const horaB = F.bastien.encontros.find(e => e.com === 'roux')!.hora
    expect(boatosDentroDoMundo({ nome: 'Madame Roux', memoria: m, horaEncontro: horaB }, seis + 1_800_000, 6.5)).toEqual([])
    const ctxB = montarContexto(p, F.bastien, ped('t-b', 'Bonjour', { npc: 'bastien', hora: 9, tJogo: seis + 3 * 3_600_000 }), deps())
    expect(ctxB.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador se chama Caio')).toBe(true)
    expect(ctxB.lembrancas.some(l => l.texto.includes('saudade'))).toBe(false)
    // Lucie encontra a Roux às 8h: às 7h ainda não sabe; às 9h sabe.
    const ctxL7 = montarContexto(p, F.lucie, ped('t-l7', 'Bonjour', { npc: 'lucie', hora: 7, tJogo: seis + 1 * 3_600_000 }), deps())
    expect(ctxL7.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const ctxL9 = montarContexto(p, F.lucie, ped('t-l9', 'Bonjour', { npc: 'lucie', hora: 9, tJogo: seis + 3 * 3_600_000 }), deps())
    expect(ctxL9.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador se chama Caio')).toBe(true)
  })
  it('boato Lucie ↔ Bastien (19h): o que o jogador contou à Lucie chega ao Bastien só depois das 19h', () => {
    const p = partidaVazia()
    const mL = relacao(p, 'strasbourg', 'lucie')
    const base = Date.UTC(2026, 11, 7, 12)
    aplicarMemoria(mL, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador gosta de tarte flambée', importancia: 3, privada: false, quem: '', corrige: '' }] }), { t: 1, tJogo: base })
    const antes = montarContexto(p, F.bastien, ped('t-b18', 'Bonjour', { npc: 'bastien', hora: 18, tJogo: base + 6 * 3_600_000 }), deps())
    expect(antes.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const depois = montarContexto(p, F.bastien, ped('t-b20', 'Bonjour', { npc: 'bastien', hora: 20, tJogo: base + 8 * 3_600_000 }), deps())
    expect(depois.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador gosta de tarte flambée')).toBe(true)
  })
})

describe('Strasbourg: percurso A1 e A2 avançam até null', () => {
  const frasesA1 = ['Bonjour !', 'Je m’appelle Caio. Je suis brésilien.', 'Un croissant, s’il vous plaît. Je voudrais un pain.',
    'Combien ça coûte ? Je voudrais un jus de pomme.', 'Je prends le plat du jour. Je voudrais une tarte flambée.',
    'Où est la cathédrale ? Où est l’horloge ?', 'À quelle heure passent les apôtres ? Quelle heure est-il ?']
  const frasesA2 = ['Ma sœur vient à table. Mon ami vient dîner.', 'Je vais à la gare à pied. Je prends le tram jusqu’à Kehl. Je pars pour Freiburg en train.',
    'Hier, il a joué de l’accordéon. C’est très beau, le four à bois.']
  it('todo alvo casa por acharItens numa frase natural em francês', () => {
    const frases: Record<string, string> = {
      'fr.can.cumprimentar': 'Bonjour !', 'fr.can.apresentar-se': 'Je m’appelle Caio.', 'fr.can.nacionalidade': 'Je suis brésilien.',
      'fr.can.pedir-comida': 'Un croissant, s’il vous plaît.', 'fr.lex.croissant': 'Je voudrais un croissant.', 'fr.lex.pain': 'Je voudrais un pain.',
      'fr.can.preco': 'Combien ça coûte ?', 'fr.lex.jus-de-pomme': 'Je voudrais un jus de pomme.', 'fr.can.escolher-prato': 'Je prends le plat du jour.',
      'fr.lex.tarte-flambée': 'Une tarte flambée, s’il vous plaît.', 'fr.gram.querer': 'Je voudrais une tarte flambée.',
      'fr.can.localizar': 'Où est l’horloge ?', 'fr.lex.cathédrale': 'Où est la cathédrale ?', 'fr.lex.horloge': 'Où est l’horloge ?',
      'fr.can.marcar-encontro': 'À quelle heure passent les apôtres ?', 'fr.can.horas': 'Quelle heure est-il ?', 'fr.lex.apôtres': 'Les apôtres passent à midi et demi.',
      'fr.can.familia': 'Ma sœur vient à table.', 'fr.lex.table': 'Ma sœur vient à table.', 'fr.can.relacoes': 'Mon ami vient dîner.',
      'fr.can.transporte': 'Je vais à la gare à pied.', 'fr.lex.tram': 'Je prends le tram jusqu’à Kehl.', 'fr.can.viagem': 'Je pars pour Freiburg en train.',
      'fr.can.contar-passado': 'Hier, il a joué de l’accordéon.', 'fr.can.opiniao': 'C’est très beau, le four à bois.', 'fr.lex.four': 'C’est très beau, le four à bois.',
    }
    for (const u of UNIDADES_FR) for (const a of u.alvos) expect(acharItens('fr', ITENS, frases[a]), `${a} <- ${frases[a]}`).toContain(a)
  })
  it('A1: começa em fr-a1-01, conclui as 7 unidades A1 e o foco passa ao A2 (fr-a2-01)', async () => {
    const p = partidaVazia()
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A1')?.id).toBe('fr-a1-01')
    for (const [i, t] of frasesA1.entries()) {
      await processarTurno(p, ped(`t-st-a1-${i}`, t, { npc: UNIDADES_FR[i].npc }), deps())
    }
    for (const u of UNIDADES_FR.filter(u => u.nivel === 'A1')) expect(unidadeConcluida(p.registro, u), u.id).toBe(true)
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A1')?.id).toBe('fr-a2-01')
  })
  it('percurso inteiro (A1 + A2) dito pelo jogador avança até null', async () => {
    const p = partidaVazia()
    const todas = [...frasesA1, ...frasesA2]
    const npcs = [...UNIDADES_FR.filter(u => u.nivel === 'A1').map(u => u.npc), ...UNIDADES_FR.filter(u => u.nivel === 'A2').map(u => u.npc)]
    for (const [i, t] of todas.entries()) await processarTurno(p, ped(`t-st-all-${i}`, t, { npc: npcs[i] }), deps())
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A1')).toBeNull()
  })
  it('A2: perfil A2 dispensa o A1, começa em fr-a2-01 e avança até null', async () => {
    const p = partidaVazia()
    dispensarPorNivel(PERCURSO_FR, p.registro, 'A2')
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A2')?.id).toBe('fr-a2-01')
    const a2 = UNIDADES_FR.filter(u => u.nivel === 'A2')
    for (const [i, t] of frasesA2.entries()) {
      await processarTurno(p, ped(`t-st-a2-${i}`, t, { npc: a2[i].npc, nivel: 'A2' }), deps())
    }
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A2')).toBeNull()
  })
})

describe('Strasbourg: gatilho não engole a história', () => {
  const dia = () => newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000, relogio: Date.UTC(2026, 11, 7, 10) }, rpg)
  const noite = () => newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000, relogio: Date.UTC(2026, 11, 7, 22) }, rpg)
  const temFicha = (id: string) => Boolean(F[id])
  const done: Record<string, string> = { roux: 'roux', lucie: 'lucie:c1', bastien: 'bastien:c1' }
  it('os 3 têm capítulos: substituiCena é false (a história roteirizada vem primeiro)', () => {
    const g = dia()
    for (const id of Object.keys(F)) expect(substituiCena(g, id), id).toBe(false)
  })
  it('com o 1º encontro pendente, a conversa livre não abre; à noite, depois do encontro/ritual, abre', () => {
    for (const id of Object.keys(F)) {
      const g = dia()
      const n = strasbourg.npcs.find(x => x.id === id)!
      g.state.player = { x: n.at.x + 1, z: n.at.z }
      expect(capituloAtual(g.state, n)?.node, id).toBe(`${id}_oi`)
      expect(moradorParaConversaLivre(g, temFicha), id).toBeNull()
      // à noite os capítulos diários (if !periodo:noite) fecham; com o encontro feito, não há capítulo pendente
      const gn = noite()
      gn.state.player = { x: n.at.x + 1, z: n.at.z }
      gn.state.flags.push(done[id])
      expect(capituloAtual(gn.state, n), id).toBeNull()
      expect(moradorParaConversaLivre(gn, temFicha), id).toBe(id)
      gn.state.closedNear = id // acabou de fechar: não reabre até se afastar
      expect(moradorParaConversaLivre(gn, temFicha), id).toBeNull()
    }
  })
})

describe('#579 · ponte conversa↔jogo em Strasbourg (ponte.ts sobre newGame + turnos reais)', () => {
  const AGORA = 1_800_000_000_000
  const novoJogo = (money = 3000) => {
    const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: AGORA }, rpg)
    g.state.hero.money = money
    return g
  }
  it('aplicarVenda: Roux (croissant 120, pain 150, café 180) e Lucie (tarte 900, jus 300) descontam, entregam, provêm e geram eventos; Bastien sem venda não mexe', async () => {
    const casos: [string, string, string, string, number][] = [
      ['roux', 't-st-ponte-cro', 'Un croissant, s’il vous plaît !', 'croissant', 120],
      ['roux', 't-st-ponte-pain', 'Un pain, s’il vous plaît !', 'pain', 150],
      ['roux', 't-st-ponte-cafe', 'Un café, s’il vous plaît !', 'cafe-fr', 180],
      ['lucie', 't-st-ponte-tarte', 'Une tarte flambée, s’il vous plaît !', 'tarte-flambee', 900],
      ['lucie', 't-st-ponte-jus', 'Un jus de pomme, s’il vous plaît !', 'jus-pomme', 300],
    ]
    for (const [npcId, turno, entrada, item, preco] of casos) {
      const p = partidaVazia()
      await processarTurno(p, ped('t-st-ponte-abrir-' + turno, '', { npc: npcId }), deps())
      const r = await processarTurno(p, ped(turno, entrada, { npc: npcId }), deps())
      expect(r.venda?.item, entrada).toBe(item)
      expect(r.venda?.preco, entrada).toBe(preco)
      const g = novoJogo(3000)
      const dinheiroAntes = g.state.hero.money
      const revisaoAntes = g.state.memoryRevision
      const eventosAntes = g.state.events.length
      aplicarVenda(g, r, F[npcId].nome)
      expect(g.state.hero.money, entrada).toBe(dinheiroAntes - preco)
      expect(g.state.hero.items[item], entrada).toBe(1)
      expect(g.state.hero.itemProvenance?.[item]).toHaveLength(1)
      expect(g.state.hero.itemProvenance?.[item]?.[0]).toMatchObject({ city: 'strasbourg', npc: F[npcId].nome })
      expect(g.state.events.length, entrada).toBeGreaterThan(eventosAntes)
      expect(g.state.memoryRevision, entrada).toBe(revisaoAntes + 1)
    }
    // Bastien não vende nada: bolsa e dinheiro ficam intactos
    const p = partidaVazia()
    const r = await processarTurno(p, ped('t-st-ponte-bastien', 'Bonjour !', { npc: 'bastien' }), deps())
    expect(r.venda).toBeNull()
    const g = novoJogo(3000)
    const dinheiroAntes = g.state.hero.money
    const revisaoAntes = g.state.memoryRevision
    aplicarVenda(g, r, F.bastien.nome)
    expect(g.state.hero.money).toBe(dinheiroAntes)
    expect(Object.keys(g.state.hero.items)).toEqual([])
    expect(g.state.memoryRevision).toBe(revisaoAntes)
    expect(g.state.events).toEqual([])
  })
  it('aplicarEvidencias: fr.lex autônomo salva em vocab fr e registra evidência no jogo; fr.can é ignorado', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-st-ponte-evid-abrir', '', { npc: 'roux' }), deps())
    const r = await processarTurno(p, ped('t-st-ponte-evid-cro', 'Un croissant, s’il vous plaît !', { npc: 'roux' }), deps())
    expect(r.evidencias.some(e => e.item === 'fr.lex.croissant' && e.modo === 'autonoma')).toBe(true)
    expect(r.evidencias.some(e => e.item.startsWith('fr.can.'))).toBe(true)
    const g = novoJogo(3000)
    const evsAntes = g.state.evidence.length
    const revisaoAntes = g.state.memoryRevision
    aplicarEvidencias(g, r.evidencias, ITENS, AGORA)
    // fr.lex.croissant vira entrada vocab em francês (mesmo vocab.ts, sem SRS paralelo)
    const entradas = Object.values(g.state.vocab.entries)
    expect(entradas.length).toBeGreaterThan(0)
    const croissant = entradas.find(e => e.lang === 'fr' && e.termo.includes('croissant'))
    expect(croissant).toBeTruthy()
    expect(croissant!.lang).toBe('fr')
    expect(croissant!.recuperacoes).toBeGreaterThanOrEqual(1)
    expect(croissant!.saved).toBe(false) // exposição de conversa: vista/outro idioma não entra na fila de revisão salva
    // registro no jogo via recordEvidence (elo pedagógico)
    expect(g.state.evidence.length).toBeGreaterThan(evsAntes)
    expect(g.state.evidence.some(ev => ev.challengeId === 'conversa:fr.lex.croissant')).toBe(true)
    // fr.can.* é ignorado pela ponte (não vira palavra)
    const debitoCan = ITENS.find(i => i.id === 'fr.can.pedir-comida')!
    expect(entradas.some(e => e.key === `fr:${debitoCan.formas![0].toLowerCase()}`)).toBe(false)
    expect(entradas.some(e => e.termo === debitoCan.formas![0])).toBe(false)
    expect(g.state.evidence.some(ev => ev.challengeId === 'conversa:fr.can.pedir-comida')).toBe(false)
    expect(g.state.memoryRevision).toBeGreaterThan(revisaoAntes)
  })
  it('aplicarErros + revisarHoje: erro em francês volta hoje como palavra salva vencida; acerto avança o intervalo', async () => {
    const modeloComCorrecao: Modelo = async () => ({
      r: resp({
        fala: [{ orig: 'Je m’appelle Caio !', rom: '', pt: 'Eu me chamo Caio!' }],
        correcao: [{ disse: 'Je me appelle Caio', natural: { orig: 'Je m’appelle Caio', rom: '', pt: 'Eu me chamo Caio' }, porque: 'pronome reflexivo', tipo: 'gramatica' }],
      }),
      m: { modelo: 'stub-ponte', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })
    const p = partidaVazia()
    await processarTurno(p, ped('t-st-ponte-erro-abrir', '', { npc: 'roux' }), deps())
    const r = await processarTurno(p, ped('t-st-ponte-erro1', 'Je me appelle Caio', { npc: 'roux' }), deps(modeloComCorrecao))
    expect(r.erros.novos).toHaveLength(1)
    expect(r.erros.novos[0].natural.orig).toBe('Je m’appelle Caio')
    const g = novoJogo(3000)
    aplicarErros(g, r, AGORA)
    const entrada = Object.values(g.state.vocab.entries).find(e => e.lang === 'fr' && e.termo === 'Je m’appelle Caio')
    expect(entrada).toBeTruthy()
    expect(entrada!.saved).toBe(true)
    expect(entrada!.erros).toBeGreaterThanOrEqual(1)
    expect(entrada!.due).toBeLessThanOrEqual(AGORA)
    expect(entrada!.intervaloDias).toBe(0)
    expect(revisarHoje(g, 'fr', AGORA)).toContain('Je m’appelle Caio')
    // acerto posterior: mesmo termo, agora como acertou → avança intervalo e afasta due
    const erroAcertado = r.erros.novos[0]
    const rAcerto = { ...r, erros: { novos: [], acertou: [erroAcertado] } }
    aplicarErros(g, rAcerto, AGORA)
    const depois = Object.values(g.state.vocab.entries).find(e => e.key === entrada!.key)!
    expect(depois.recuperacoes).toBeGreaterThanOrEqual(1)
    expect(depois.intervaloDias).toBeGreaterThan(0)
    expect(depois.due).toBeGreaterThan(AGORA)
    expect(revisarHoje(g, 'fr', AGORA)).not.toContain('Je m’appelle Caio')
    expect(revisarHoje(g, 'fr', AGORA + 2 * 86_400_000)).toContain('Je m’appelle Caio')
  })
})
