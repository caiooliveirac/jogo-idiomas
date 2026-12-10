// Conversa livre em Strasbourg (#555): fichas de Madame Roux, Lucie e Bastien, motor em francês (alfabeto latino,
// ligaduras œ/æ), modo local, venda validada com o preço das cenas, boatos por horário, percurso A1/A2 até null e o
// gatilho que não engole os capítulos da história. Sem navegador.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_STRASBOURG, PERCURSO_FR, UNIDADES_FR } from '../../content/conversa/strasbourg.ts'
import { rouxInterior } from '../../content/interiores.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { strasbourg } from '../../content/strasbourg.ts'
import { strasbourgMapa } from '../../content/strasbourg-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { newGame, capituloAtual } from '../game.ts'
import { medir } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { contemPalavras, fracaoNativa, normalizarLatino, parecePortuguesBr } from './escrita.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, boatosDentroDoMundo, dispensarPorNivel, memoriaVazia, unidadeAtual, unidadeConcluida } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('fr')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_STRASBOURG
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'Avec plaisir !', rom: '', pt: 'Com prazer!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'pedido', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'strasbourg', npc: 'roux', entrada, nivel: 'A1', hora: 9, tJogo: Date.UTC(2026, 11, 7, 9), dinheiro: 2000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...over })
const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({ fichas: F, percurso: PERCURSO_FR, itens: ITENS, agora, modelo })
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })

const COM_CAPITULOS = ['roux', 'lucie', 'bastien'] as const
const SEM_CAPITULOS = ['odile', 'colette', 'etienne'] as const
const ORIGINAIS_3 = COM_CAPITULOS
const ORIGINAIS_6 = ['bastien', 'colette', 'etienne', 'lucie', 'odile', 'roux'] as const
const NOVOS_6 = ['camille', 'henri', 'joris', 'marguerite', 'mathis', 'theo'] as const
const TRATA_VOUS = ['roux', 'lucie', 'bastien', 'odile', 'colette', 'mathis', 'camille'] as const
const TRATA_TU = ['etienne', 'henri', 'joris', 'marguerite', 'theo'] as const

describe('Strasbourg: fichas canônicas', () => {
  it('todos os 12 moradores da cidade são autorais (0 derivados), preservando os 6 anteriores e cadências 2/2/2 neles', () => {
    expect(Object.keys(FICHAS.strasbourg).sort()).toEqual([...ORIGINAIS_6, ...NOVOS_6].sort())
    const npcs = world.cities.strasbourg!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n, id).toBeDefined()
      expect(F[id]).toMatchObject({ id, cidade: 'strasbourg', lang: 'fr' })
      expect(F[id].derivada, id).toBeUndefined()
    }
    // Os 6 anteriores têm modelo, sem `if`, e cadências exatas 2/2/2 (sendo 1/1/1 nos 3 originais com capítulos).
    const cad6: Record<string, number> = {}
    for (const id of ORIGINAIS_6) {
      const n = npcs.find(x => x.id === id)!
      expect(n.modelo, id).toBeTruthy()
      expect(n.if, id).toBeUndefined()
      cad6[F[id].cadencia] = (cad6[F[id].cadencia] ?? 0) + 1
    }
    expect(cad6).toEqual({ contador: 2, lacônico: 2, perguntador: 2 })
    expect([F.roux.cadencia, F.lucie.cadencia, F.bastien.cadencia, F.odile.cadencia, F.colette.cadencia, F.etienne.cadencia])
      .toEqual(['contador', 'perguntador', 'lacônico', 'lacônico', 'perguntador', 'contador'])
    for (const id of ORIGINAIS_3) expect(npcs.find(x => x.id === id)?.capitulos?.length, id).toBeGreaterThan(0)
    for (const id of SEM_CAPITULOS) {
      const n = npcs.find(x => x.id === id)
      expect(n?.opcional, id).toBe(true)
      expect(n?.capitulos, id).toBeUndefined()
    }
    // Os 6 novos respeitam metadados reais: henri/joris têm `if`; camille/theo não têm modelo; nenhum tem `oferece`.
    for (const id of NOVOS_6) {
      const n = npcs.find(x => x.id === id)!
      if (id === 'camille' || id === 'theo') expect(n.modelo, id).toBeUndefined()
      else expect(n.modelo, id).toBeTruthy()
      if (id === 'henri' || id === 'joris') expect(n.if, id).toBeTruthy()
      else expect(n.if, id).toBeUndefined()
      expect(F[id].oferece, id).toBeUndefined()
    }
    // Zero derivados restam em Strasbourg e jeitoDeEnsinar é único em todas as 12 fichas.
    const todas = fichasDaCidade(strasbourg, FICHAS_STRASBOURG)
    expect(Object.keys(todas)).toHaveLength(12)
    expect(Object.values(todas).filter(f => f.derivada)).toEqual([])
    const estilos = Object.values(F).map(f => f.jeitoDeEnsinar?.trim() ?? '')
    for (const f of Object.values(F)) expect(f.jeitoDeEnsinar?.trim().length ?? 0, f.id).toBeGreaterThan(40)
    expect(new Set(estilos).size).toBe(12)
    expect(PERCURSOS.fr).toBe(PERCURSO_FR)
  })
  it('tratamento: vous para 7 moradores (nenhuma fala local usa tu) e tu para os 5 informais (nenhuma fala local usa vous)', () => {
    for (const id of TRATA_VOUS) {
      expect(F[id].jeitoDeFalar, id).toMatch(/\bvous\b/)
      const falas = Object.values(F[id].local).flat().map(x => x.orig).join(' ')
      expect(falas, id).not.toMatch(/(?<!\p{L})(tu|toi|te|tes|ton|ta)(?!\p{L})/iu)
    }
    for (const id of TRATA_TU) {
      expect(F[id].jeitoDeFalar, id).toMatch(/\btu\b/)
      const falas = Object.values(F[id].local).flat().map(x => x.orig).join(' ')
      expect(falas, id).not.toMatch(/(?<!\p{L})(vous|votre|vos)(?!\p{L})/iu)
    }
    expect(F.lucie.jeitoDeFalar).toMatch(/tu/)
    for (const id of ['roux', 'bastien', 'odile', 'colette'] as const) expect(F[id].jeitoDeFalar, id).toMatch(/vous sempre/)
    expect(F.etienne.jeitoDeFalar).toMatch(/tu sempre/)
    for (const [k, falas] of Object.entries(F.etienne.local) as [string, { orig: string }[]][]) {
      const txt = falas.map(x => x.orig).join(' ')
      expect(txt, `etienne.${k}`).toMatch(/(?<!\p{L})(tu|toi|te|t’|t'|tes|ton|ta)(?!\p{L})/iu)
      expect(txt, `etienne.${k}`).not.toMatch(/(?<!\p{L})(vous|votre|vos)(?!\p{L})/iu)
    }
  })
  it('fatos canônicos: Roux, Lucie, Bastien, Odile (20 anos, croix verte, pharmacie de garde, à la tête), Colette (chevet, un kilo de pommes, 1570, sem café/água), Étienne (Colmar, venir de, irmã enfermeira, história começa em 1538)', () => {
    expect(F.roux.fatos.join(' ')).toMatch(/quatro da manhã/)
    expect(F.roux.fatos.join(' ')).toMatch(/1,20 €.*1,50 €.*1,80 €/)
    expect(F.roux.fatos.join(' ')).toMatch(/baguette bem assada.*Henri/)
    expect(F.roux.fatos.join(' ')).toMatch(/forno.*lenha/)
    // alinhado à cena roux_four (A2/B1 abrem a porta às seis) e à lousa de rouxInterior (6 h–19 h)
    expect(F.roux.fatos.join(' ')).toMatch(/às seis tudo já está pronto/)
    expect(F.roux.fatos.join(' ')).toMatch(/6 h à 19 h/)
    expect(F.roux.fatos.join(' ')).not.toMatch(/7 h à 19 h/)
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
    // Odile
    const od = F.odile.fatos.join(' ')
    expect(od).toMatch(/vinte anos.*rua leste.*Maison Kammerzell/)
    expect(od).toMatch(/croix verte/)
    expect(od).toMatch(/pharmacie de garde.*rodízio/)
    expect(od).toMatch(/j’ai mal à la tête.*à ma tête/)
    expect(od).toMatch(/prenez ce médicament.*água/)
    expect(od).toMatch(/Henri.*carta.*Joris/)
    expect(od).toMatch(/Étienne/)
    // Colette
    const co = F.colette.fatos.join(' ')
    expect(co).toMatch(/rua do chevet/)
    expect(co).toMatch(/maçãs.*frutas da Alsácia.*vilarejos/)
    expect(co).toMatch(/un kilo de pommes.*un kilo des pommes/)
    expect(co).toMatch(/maçã de cortesia/)
    expect(co).toMatch(/Christkindelsmärik.*1570.*mais antigo da França/)
    expect(co).toMatch(/relógio astronômico/)
    expect(co).toMatch(/Odile/)
    expect(co).toMatch(/Não vende café nem água/)
    // Étienne
    const et = F.etienne.fatos.join(' ')
    expect(et).toMatch(/estudante de história.*Colmar/)
    expect(et).toMatch(/je viens de.*je viens à/)
    expect(et).toMatch(/Quai de l’Ill/)
    expect(et).toMatch(/irmã.*perto do cais.*enfermeira.*maçãs.*Colette/)
    expect(et).toMatch(/irmão e os pais.*Colmar/)
    expect(et).toMatch(/história da universidade de Strasbourg começa em 1538/)
    expect(JSON.stringify(F.etienne)).not.toMatch(/existe depuis 1538/i)
    expect(et).toMatch(/acordeão do Théo/)
    expect(et).toMatch(/Colette.*Odile.*Marguerite/)
  })
  it('cânone #645/#787: horário de abertura da Boulangerie Roux alinhado em 6 h na cena, na lousa e na ficha', () => {
    const a2 = strasbourg.dialog.A2.roux_four
    const b1 = strasbourg.dialog.B1.roux_four
    expect(a2.lines.map(l => l.de).join(' ')).toMatch(/À six heures, il faut ouvrir la porte/)
    expect(b1.lines.map(l => l.de).join(' ')).toMatch(/À six heures pile, il faut ouvrir la porte/)
    expect(a2.choices.flatMap(c => c.producoes ?? []).join(' ')).toMatch(/Vous ouvrez à six heures \?/)
    const lousa = rouxInterior.fixtures.find(f => f.id === 'roux-chevalet')
    expect(lousa?.interaction?.kind).toBe('inspect')
    const payload = lousa?.interaction?.kind === 'inspect' ? lousa.interaction.payload : null
    expect(payload?.textDe).toMatch(/Ouvert de 6 h à 19 h/)
    expect(payload?.textPt).toMatch(/Aberto das 6h às 19h/)
    expect(payload?.textDe).not.toMatch(/7 h/)
    expect(payload?.textPt).not.toMatch(/7h/)
    const fatosRoux = F.roux.fatos.join(' ')
    expect(fatosRoux).toMatch(/ouvert de 6 h à 19 h/)
    expect(fatosRoux).not.toMatch(/7 h à 19 h/)
  })
  it('encontros simétricos e coerentes com a rotina, preservando os dois triângulos dos 6 anteriores intactos', () => {
    for (const f of Object.values(F)) for (const e of f.encontros) {
      expect(F[e.com], `${f.id} → ${e.com}`).toBeDefined()
      expect(F[e.com].encontros, `${e.com} ↔ ${f.id}`).toContainEqual({ com: f.id, hora: e.hora })
    }
    expect(F.roux.encontros).toEqual([{ com: 'bastien', hora: 7 }, { com: 'lucie', hora: 8 }])
    expect(F.lucie.encontros).toEqual([{ com: 'roux', hora: 8 }, { com: 'bastien', hora: 19 }])
    expect(F.bastien.encontros).toEqual([{ com: 'roux', hora: 7 }, { com: 'lucie', hora: 19 }])
    expect(F.odile.encontros).toEqual([{ com: 'colette', hora: 9 }, { com: 'etienne', hora: 18 }])
    expect(F.colette.encontros).toEqual([{ com: 'odile', hora: 9 }, { com: 'etienne', hora: 14 }])
    expect(F.etienne.encontros).toEqual([{ com: 'colette', hora: 14 }, { com: 'odile', hora: 18 }])
    for (const id of NOVOS_6) expect(F[id].encontros.every(e => (NOVOS_6 as readonly string[]).includes(e.com)), id).toBe(true)
    const pares6 = new Set(ORIGINAIS_6.flatMap(id => F[id].encontros.map(e => [id, e.com].sort().join('-'))))
    expect([...pares6].sort()).toEqual(['bastien-lucie', 'bastien-roux', 'colette-etienne', 'colette-odile', 'etienne-odile', 'lucie-roux'])
    // rotina dos 3 anteriores de #799 menciona os pares dos encontros
    expect(Object.values(F.odile.rotina).join(' ')).toMatch(/Colette[\s\S]*Étienne|Étienne[\s\S]*Colette/)
    expect(Object.values(F.colette.rotina).join(' ')).toMatch(/Odile[\s\S]*Étienne|Étienne[\s\S]*Odile/)
    expect(Object.values(F.etienne.rotina).join(' ')).toMatch(/Colette[\s\S]*Odile|Odile[\s\S]*Colette/)
  })
  it('objetos e falas locais: francês sem romanização, artigo inicial, pt com palavra de conteúdo distinta, 7 campos', () => {
    const primeiraConteudo = (pt: string) => pt.replace(/^(?:o|a|os|as|um|uma)\s+/i, '').trim().split(/\s+/)[0].toLowerCase()
    for (const f of Object.values(F)) {
      expect(f.objetos, f.id).toHaveLength(4)
      const palavras = f.objetos.map(o => primeiraConteudo(o.pt))
      expect(new Set(palavras).size, `${f.id}: ${palavras.join(', ')}`).toBe(4)
      for (const o of f.objetos) {
        expect(o.rom).toBe('')
        expect(o.pt && o.nota && o.orig).toBeTruthy()
        expect(o.orig, `${f.id}: ${o.orig}`).toMatch(/^(?:le |la |les |l’)/)
      }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) for (const x of falas) { expect(x.rom).toBe(''); expect(x.orig && x.pt).toBeTruthy() }
    }
  })
  it('todo id citado no percurso e em oferece existe em curriculoDe("fr"); fontes existem; 10 unidades originais preservadas no início', () => {
    const citados = [...PERCURSO_FR.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(F).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    for (const id of citados) expect(IDS.has(id), id).toBe(true)
    const fontes = new Set(curriculoDe('fr')!.fontes.map(x => x.id))
    for (const u of PERCURSO_FR.unidades) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
    expect(UNIDADES_FR.slice(0, 10).map(u => u.id)).toEqual(['fr-a1-01', 'fr-a1-02', 'fr-a1-03', 'fr-a1-04', 'fr-a1-05', 'fr-a1-06', 'fr-a1-07', 'fr-a2-01', 'fr-a2-02', 'fr-a2-03'])
    expect(PERCURSO_FR.unidades.filter(u => u.nivel === 'A1').map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(PERCURSO_FR.unidades.filter(u => u.nivel === 'A2').map(u => u.ordem)).toEqual([101, 102, 103, 104, 105, 106])
    expect(new Set(PERCURSO_FR.unidades.map(u => u.npc))).toEqual(new Set(['roux', 'lucie', 'bastien', 'odile', 'colette', 'etienne']))
    expect(new Set(UNIDADES_FR.map(u => u.id)).size).toBe(UNIDADES_FR.length)
  })
  it('itens e preços de oferece batem com rpg.ts e com o cost das cenas de Strasbourg; Bastien, Odile, Colette e Étienne não vendem', () => {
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
    for (const id of ['bastien', 'odile', 'colette', 'etienne'] as const) expect(F[id].oferece, id).toBeUndefined()
  })
  it('o arquivo de fichas é só dado (pureza de src/content)', () => {
    expect(validateContentPurity('conversa/strasbourg.ts', readFileSync(join(process.cwd(), 'src/content/conversa/strasbourg.ts'), 'utf8'))).toEqual([])
  })
  it('medir: o eixo conversa de Strasbourg bate exatamente 12', () => {
    expect(medir(strasbourgMapa, strasbourg, Object.keys(FICHAS.strasbourg).length).conversa).toBe(12)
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
      expect(s).toContain('tu só se a ficha ou o jogador puxar')
    }
    expect(sistemaEstavel(F.roux)).toContain('120 centavos de euro = 1,20 €')
    expect(sistemaEstavel(F.roux)).toContain('150 centavos de euro = 1,50 €')
    expect(sistemaEstavel(F.roux)).toContain('180 centavos de euro = 1,80 €')
    expect(sistemaEstavel(F.lucie)).toContain('900 centavos de euro = 9,00 €')
    expect(sistemaEstavel(F.lucie)).toContain('300 centavos de euro = 3,00 €')
    expect(sistemaEstavel(F.odile)).toContain('pharmacie de garde')
    expect(sistemaEstavel(F.colette)).toContain('Christkindelsmärik')
    expect(sistemaEstavel(F.etienne)).toContain('tu sempre')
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
    // #632: os 12 novos fr.lex.* de Odile, Colette e Étienne
    expect(tem('Où est la pharmacie de garde ?', 'fr.lex.pharmacie')).toBe(true)
    expect(tem('Je prends ce médicament.', 'fr.lex.médicament')).toBe(true)
    expect(tem('C’est quoi, la croix verte ?', 'fr.lex.croix-verte')).toBe(true)
    expect(tem('Je bois de l’eau.', 'fr.lex.eau')).toBe(true)
    expect(tem('Je voudrais une pomme.', 'fr.lex.pomme')).toBe(true)
    expect(tem('Un kilo de pommes, s’il vous plaît.', 'fr.lex.kilo')).toBe(true)
    expect(tem('Deux kilos, s’il vous plaît.', 'fr.lex.kilo')).toBe(true)
    expect(tem('J’adore le marché de Noël.', 'fr.lex.marché')).toBe(true)
    expect(tem('Les fruits d’Alsace sont bons.', 'fr.lex.fruits')).toBe(true)
    expect(tem('J’étudie à l’université.', 'fr.lex.université')).toBe(true)
    expect(tem('On se voit près du quai.', 'fr.lex.quai')).toBe(true)
    expect(tem('Il fait beau près de la rivière.', 'fr.lex.rivière')).toBe(true)
    expect(tem('J’aime l’histoire de Strasbourg.', 'fr.lex.histoire')).toBe(true)
    expect(normalizarLatino('ma sœur')).toBe(' ma soeur ')
    expect(contemPalavras('Ma soeur vient à table.', 'ma sœur')).toBe(true)
  })
  it('português não gera evidência falsa de fr.lex (café, croissant, kilo, marché, quais) nem casa pedaço de palavra', () => {
    for (const t of [
      'como eu peço um café?', 'quero um café', 'quero um croissant', 'o que é isso?', 'quero duas maçãs',
      'quero um kilo de maçãs', 'dois kilos de fruta', 'marche devagar até o mercado', 'quero ir ao mercado',
      'quais são os preços?', 'onde fica a farmácia?', 'tomei o medicamento com água', 'gosto de história e da universidade',
    ]) {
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
      // #632: singular, plural (Ce sont les fruits.), elisão (l’eau, l’université, l’histoire) e composto (la croix verte)
      expect(local('odile', 'C’est quoi, la pharmacie ?', turno).fala[0].orig).toBe('C’est la pharmacie.')
      expect(local('odile', 'C’est quoi, la croix verte ?', turno).fala[0].orig).toBe('C’est la croix verte.')
      expect(local('odile', 'o que é a cruz verde?', turno).fala[0].orig).toBe('C’est la croix verte.')
      expect(local('odile', 'C’est quoi, l’eau ?', turno).fala[0].orig).toBe('C’est l’eau.')
      expect(local('odile', 'o que é o medicamento?', turno).fala[0].orig).toBe('C’est le médicament.')
      expect(local('colette', 'C’est quoi, les fruits ?', turno).fala[0]).toEqual({ orig: 'Ce sont les fruits.', rom: '', pt: 'São as frutas.' })
      expect(local('colette', 'o que são as frutas?', turno).fala[0]).toEqual({ orig: 'Ce sont les fruits.', rom: '', pt: 'São as frutas.' })
      expect(local('colette', 'C’est quoi, le marché ?', turno).fala[0].orig).toBe('C’est le marché.')
      expect(local('colette', 'o que é o quilo?', turno).fala[0].orig).toBe('C’est le kilo.')
      expect(local('etienne', 'C’est quoi, l’université ?', turno).fala[0].orig).toBe('C’est l’université.')
      expect(local('etienne', 'C’est quoi, l’histoire ?', turno).fala[0].orig).toBe('C’est l’histoire.')
      expect(local('etienne', 'o que é o cais?', turno).fala[0].orig).toBe('C’est le quai.')
      expect(local('etienne', 'o que é o rio?', turno).fala[0].orig).toBe('C’est la rivière.')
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
    // Bastien, Odile, Colette e Étienne não vendem nada
    for (const npc of ['bastien', 'odile', 'colette', 'etienne']) {
      expect(local(npc, 'Je voudrais un jus de pomme').acao, npc).toBe('nenhuma')
      expect(local(npc, 'Un croissant, s’il vous plaît').acao, npc).toBe('nenhuma')
      expect(local(npc, 'Un kilo de pommes, s’il vous plaît').acao, npc).toBe('nenhuma')
    }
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
  it('Bastien, Odile, Colette e Étienne não vendem mesmo se o modelo propuser (não têm oferece)', async () => {
    const modelo: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'jus-pomme' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    for (const npc of ['bastien', 'odile', 'colette', 'etienne']) {
      const r = await processarTurno(partidaVazia(), ped(`t-st-nv-${npc}`, 'Je voudrais un jus de pomme', { npc }), deps(modelo))
      expect(r.venda, npc).toBeNull()
    }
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
  it('boatos entre os 3 novos (Odile ↔ Colette 9h, Colette ↔ Étienne 14h, Étienne ↔ Odile 18h) respeitam horário e privacidade', () => {
    const pares = [['odile', 'colette'], ['colette', 'etienne'], ['etienne', 'odile']] as const
    for (const [a, b] of pares) for (const [de, para] of [[a, b], [b, a]]) {
      const hora = F[de].encontros.find(e => e.com === para)!.hora
      const p = partidaVazia()
      const base = Date.UTC(2026, 11, 7, hora - 2)
      aplicarMemoria(relacao(p, 'strasbourg', de), resp({ lembrar: [
        { tipo: 'contou', texto: 'o jogador veio de Fribourg de trem', importancia: 3, privada: false, quem: '', corrige: '' },
        { tipo: 'contou', texto: 'o jogador teve dor de cabeça forte', importancia: 3, privada: true, quem: '', corrige: '' },
      ] }), { t: 1, tJogo: base })
      const cedo = montarContexto(p, F[para], ped(`t-cedo-${de}-${para}`, 'Bonjour', { npc: para, hora: hora - 1, tJogo: base + 3_600_000 }), deps())
      expect(cedo.lembrancas.some(l => l.tipo === 'ouviu'), `${de}→${para} antes`).toBe(false)
      const tarde = montarContexto(p, F[para], ped(`t-tarde-${de}-${para}`, 'Bonjour', { npc: para, hora: hora + 1, tJogo: base + 3 * 3_600_000 }), deps())
      expect(tarde.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador veio de Fribourg de trem'), `${de}→${para} depois`).toBe(true)
      expect(tarde.lembrancas.some(l => l.texto.includes('dor de cabeça')), `${de}→${para} privado`).toBe(false)
    }
  })
})

describe('Strasbourg: percurso A1 e A2 avançam até null', () => {
  const frasesA1 = ['Bonjour !', 'Je m’appelle Caio. Je suis brésilien.', 'Un croissant, s’il vous plaît. Je voudrais un pain.',
    'Combien ça coûte ? Je voudrais un jus de pomme.', 'Je prends le plat du jour. Je voudrais une tarte flambée.',
    'Où est la cathédrale ? Où est l’horloge ?', 'À quelle heure passent les apôtres ? Quelle heure est-il ?',
    'Je viens de Colmar. Où est l’université, près du quai ?',
    'Je voudrais un kilo de pommes, s’il vous plaît.',
    'Qu’est-ce que c’est, la croix verte ? Il y a une pharmacie de garde la nuit ?']
  const frasesA2 = ['Ma sœur vient à table. Mon ami vient dîner.', 'Je vais à la gare à pied. Je prends le tram jusqu’à Kehl. Je pars pour Freiburg en train.',
    'Hier, il a joué de l’accordéon. C’est très beau, le four à bois.',
    'J’ai mal à la tête. Je prends ce médicament avec de l’eau.',
    'J’adore les fruits du marché de Noël !',
    'Il fait beau près de la rivière ! J’aime l’histoire de Strasbourg.']
  it('todo alvo casa por acharItens numa frase natural em francês', () => {
    const frases: Record<string, string> = {
      'fr.can.cumprimentar': 'Bonjour !', 'fr.can.apresentar-se': 'Je m’appelle Caio.', 'fr.can.nacionalidade': 'Je suis brésilien.',
      'fr.can.pedir-comida': 'Un croissant, s’il vous plaît.', 'fr.lex.croissant': 'Je voudrais un croissant.', 'fr.lex.pain': 'Je voudrais un pain.',
      'fr.can.preco': 'Combien ça coûte ?', 'fr.lex.jus-de-pomme': 'Je voudrais un jus de pomme.', 'fr.can.escolher-prato': 'Je prends le plat du jour.',
      'fr.lex.tarte-flambée': 'Une tarte flambée, s’il vous plaît.', 'fr.gram.querer': 'Je voudrais une tarte flambée.',
      'fr.can.localizar': 'Où est l’horloge ?', 'fr.lex.cathédrale': 'Où est la cathédrale ?', 'fr.lex.horloge': 'Où est l’horloge ?',
      'fr.can.marcar-encontro': 'À quelle heure passent les apôtres ?', 'fr.can.horas': 'Quelle heure est-il ?', 'fr.lex.apôtres': 'Les apôtres passent à midi et demi.',
      'fr.gram.venir-de': 'Je viens de Colmar.', 'fr.lex.université': 'Où est l’université ?', 'fr.lex.quai': 'On se voit près du quai.',
      'fr.gram.quantidade': 'Je voudrais un kilo de pommes.', 'fr.lex.kilo': 'Un kilo de pommes, s’il vous plaît.', 'fr.lex.pomme': 'Je voudrais une pomme.',
      'fr.can.perguntar': 'Qu’est-ce que c’est ?', 'fr.gram.il-y-a': 'Il y a une pharmacie ouverte ?', 'fr.lex.pharmacie': 'Où est la pharmacie ?', 'fr.lex.croix-verte': 'C’est quoi, la croix verte ?',
      'fr.can.familia': 'Ma sœur vient à table.', 'fr.lex.table': 'Ma sœur vient à table.', 'fr.can.relacoes': 'Mon ami vient dîner.',
      'fr.can.transporte': 'Je vais à la gare à pied.', 'fr.lex.tram': 'Je prends le tram jusqu’à Kehl.', 'fr.can.viagem': 'Je pars pour Freiburg en train.',
      'fr.can.contar-passado': 'Hier, il a joué de l’accordéon.', 'fr.can.opiniao': 'C’est très beau, le four à bois.', 'fr.lex.four': 'C’est très beau, le four à bois.',
      'fr.can.saude': 'J’ai mal à la tête.', 'fr.lex.médicament': 'Je prends ce médicament.', 'fr.lex.eau': 'Je bois de l’eau.',
      'fr.can.preferencias': 'J’adore les fruits d’Alsace.', 'fr.lex.marché': 'Je vais au marché de Noël.', 'fr.lex.fruits': 'J’adore les fruits.',
      'fr.can.tempo': 'Il fait beau aujourd’hui.', 'fr.lex.rivière': 'Près de la rivière l’Ill.', 'fr.lex.histoire': 'J’étudie l’histoire.',
    }
    for (const u of UNIDADES_FR) for (const a of u.alvos) expect(acharItens('fr', ITENS, frases[a]), `${a} <- ${frases[a]}`).toContain(a)
  })
  it('A1: começa em fr-a1-01, conclui as 10 unidades A1 e o foco passa ao A2 (fr-a2-01)', async () => {
    const p = partidaVazia()
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A1')?.id).toBe('fr-a1-01')
    const a1 = UNIDADES_FR.filter(u => u.nivel === 'A1').sort((a, b) => a.ordem - b.ordem)
    for (const [i, t] of frasesA1.entries()) {
      await processarTurno(p, ped(`t-st-a1-${i}`, t, { npc: a1[i].npc }), deps())
    }
    for (const u of a1) expect(unidadeConcluida(p.registro, u), u.id).toBe(true)
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A1')?.id).toBe('fr-a2-01')
  })
  it('percurso inteiro (A1 + A2, 16 unidades) dito pelo jogador avança até null', async () => {
    const p = partidaVazia()
    const todas = [...frasesA1, ...frasesA2]
    const ordenadas = [...UNIDADES_FR].sort((a, b) => a.ordem - b.ordem)
    for (const [i, t] of todas.entries()) await processarTurno(p, ped(`t-st-all-${i}`, t, { npc: ordenadas[i].npc }), deps())
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A1')).toBeNull()
  })
  it('A2: perfil A2 dispensa o A1, começa em fr-a2-01 e avança até null', async () => {
    const p = partidaVazia()
    dispensarPorNivel(PERCURSO_FR, p.registro, 'A2')
    expect(unidadeAtual(PERCURSO_FR, p.registro, 'A2')?.id).toBe('fr-a2-01')
    const a2 = UNIDADES_FR.filter(u => u.nivel === 'A2').sort((a, b) => a.ordem - b.ordem)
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
  it('moradores com capítulos têm substituiCena false; moradores de nó único têm true', () => {
    const g = dia()
    for (const id of Object.keys(F)) {
      const n = strasbourg.npcs.find(x => x.id === id)!
      const temCaps = Boolean(n.capitulos?.length)
      expect(substituiCena(g, id), id).toBe(!temCaps)
    }
    for (const id of COM_CAPITULOS) expect(substituiCena(g, id), id).toBe(false)
    for (const id of SEM_CAPITULOS) expect(substituiCena(g, id), id).toBe(true)
  })
  it('com o 1º encontro pendente, a conversa livre não abre para os 3 com capítulos; à noite, depois do encontro/ritual, abre', () => {
    for (const id of COM_CAPITULOS) {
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
    // os 3 de nó único entram por substituiCena (não por moradorParaConversaLivre)
    for (const id of SEM_CAPITULOS) {
      const g = dia()
      const n = strasbourg.npcs.find(x => x.id === id)!
      g.state.player = { x: n.at.x + 1, z: n.at.z }
      expect(moradorParaConversaLivre(g, temFicha), id).toBeNull()
    }
  })
})
