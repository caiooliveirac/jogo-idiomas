// Conversa livre no Cairo (#517): ʿAmm Sayyid + Salma, Nadia e Karim. Fichas canônicas (Módulos 2–4 do Kallimni
// Bishweesh), prompt em árabe egípcio (sem vazar o japonês do padrão), currículo arz com matriz versionada,
// modo local em árabe e transliteração latina, venda só do Sayyid, boatos entre os 3 novos e percurso avançável.
// Sem navegador, sem API paga. Espelha o padrão de xian.test.ts (#461/#469).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_CAIRO, AM_SAYYID, SALMA, NADIA, KARIM, HASAN, TAREK, ZEINAB, HODA, OMAR, AMIRA, PERCURSO_ARZ, UNIDADES_ARZ } from '../../content/conversa/cairo.ts'
import { FICHAS_FREIBURG } from '../../content/conversa/freiburg.ts'
import { FICHAS_KYOTO } from '../../content/conversa/kyoto.ts'
import { FICHAS_XIAN } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { cairo } from '../../content/cairo.ts'
import { cairoMapa } from '../../content/cairo-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { CANONICAL_KNOWLEDGE } from '../conhecimento.ts'
import { newGame } from '../game.ts'
import { medir } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { conversaLivreDerivada, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, lembrancasPertinentes, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
import { REGRAS_VERSAO, sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('arz')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_CAIRO
// #544: hasan e tarek entram na conversa livre; NOVOS são os 5 não-sayyid do percurso arz-a1-02..11.
const NOVOS = ['salma', 'nadia', 'karim', 'hasan', 'tarek'] as const
// #868: 4 moradores antes derivados promovidos a fichas autorais completas com cenaPrimeiro: true.
const PROMOVIDOS = ['zeinab', 'hoda', 'omar', 'amira'] as const
const TODOS_CAIRO = ['amira', 'hasan', 'hoda', 'karim', 'nadia', 'omar', 'salma', 'sayyid', 'tarek', 'zeinab'] as const
const ARABE = /[؀-ۿ]/u
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'تمام!', rom: 'Tamām!', pt: 'Combinado!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'cairo', npc: 'salma', entrada, nivel: 'A1', hora: 9, tJogo: Date.UTC(2026, 11, 7, 9), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [], ...over })
const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({ fichas: F, percurso: PERCURSO_ARZ, itens: ITENS, agora, modelo })
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })
const metricaApi = { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' as const }
// Transliteração latina realista (sem diacríticos) de cada objeto à vista, como o jogador digita.
const LATIM_OBJ: Record<string, string> = {
  'شنطة': 'shanta', 'كتاب': 'kitab', 'كراسة': 'karrasa', 'دكة': 'dikka',
  'موز': 'mooz', 'بلح': 'balah', 'كيلو': 'kilu', 'جنيه': 'gineh',
  'تليفون': 'tilifon', 'ساعة': 'saa3a', 'سبيل': 'sabil',
  // #544: objetos do Ḥasan (estação, rua, bola, mesquita) e do Dr. Tarek (farmácia, remédio, receita, água).
  'محطة': 'mahatta', 'شارع': 'shari3', 'كورة': 'kora', 'جامع': 'gami3',
  'صيدلية': 'saydaliyya', 'دوا': 'dawa', 'روشتة': 'roshitta', 'مية': 'mayya',
}
const fem = (orig: string) => orig.endsWith('ة')

describe('Cairo: fichas canônicas', () => {
  it('todos os 10 moradores da cidade têm ficha autoral (0 derivados em fichasDaCidade) e corpo do elenco (#868)', () => {
    expect(Object.keys(FICHAS.cairo).sort()).toEqual([...TODOS_CAIRO])
    expect(FICHAS.cairo).toBe(F)
    expect(FICHAS.cairo.hasan).toBe(HASAN)
    expect(FICHAS.cairo.tarek).toBe(TAREK)
    expect(FICHAS.cairo.zeinab).toBe(ZEINAB)
    expect(FICHAS.cairo.hoda).toBe(HODA)
    expect(FICHAS.cairo.omar).toBe(OMAR)
    expect(FICHAS.cairo.amira).toBe(AMIRA)
    const npcs = world.cities.cairo!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(F[id]).toMatchObject({ id, cidade: 'cairo', lang: 'arz' })
      expect(F[id].derivada, id).toBeUndefined()
    }
    const resolvidas = fichasDaCidade(cairo, FICHAS.cairo, CANONICAL_KNOWLEDGE.npcs)
    expect(Object.keys(resolvidas).sort()).toEqual([...TODOS_CAIRO])
    expect(Object.values(resolvidas).filter(f => f.derivada)).toEqual([])
    expect(PERCURSOS.arz).toBe(PERCURSO_ARZ)
  })
  it('AM_SAYYID e arz-a1-01 preservados', () => {
    expect(F.sayyid).toBe(AM_SAYYID)
    expect(AM_SAYYID.encontros).toEqual([])
    expect(AM_SAYYID.cadencia).toBe('contador')
    expect(AM_SAYYID.oferece).toEqual([{ item: 'shai', preco: 150, pt: 'copo de chá', exige: ['arz.can.pedir-comida', 'arz.lex.شاي'] }])
    expect(AM_SAYYID.objetos.map(o => o.orig)).toEqual(['قهوة', 'طاولة', 'شاي'])
    expect(UNIDADES_ARZ[0]).toMatchObject({ id: 'arz-a1-01', nivel: 'A1', ordem: 1, npc: 'sayyid', titulo: 'Ahlan, ya basha', alvos: ['arz.can.cumprimentar', 'arz.can.apresentar-se'] })
  })
  it('cadências dos 6 originais preservadas (2/2/2) e 10/10 equilibradas (4 contadores, 4 perguntadores, 2 lacônicos)', () => {
    const cad6: Record<string, number> = {}
    for (const id of ['sayyid', ...NOVOS] as const) cad6[F[id].cadencia] = (cad6[F[id].cadencia] ?? 0) + 1
    expect(cad6).toEqual({ contador: 2, perguntador: 2, lacônico: 2 })
    expect(NOVOS.map(id => F[id].cadencia)).toEqual(['contador', 'perguntador', 'lacônico', 'perguntador', 'lacônico'])
    expect(PROMOVIDOS.map(id => F[id].cadencia)).toEqual(['contador', 'perguntador', 'perguntador', 'contador'])
    const cad10: Record<string, number> = {}
    for (const f of Object.values(F)) cad10[f.cadencia] = (cad10[f.cadencia] ?? 0) + 1
    expect(cad10).toEqual({ contador: 4, perguntador: 4, lacônico: 2 })
    expect(F.salma).toBe(SALMA); expect(F.nadia).toBe(NADIA); expect(F.karim).toBe(KARIM)
    expect(F.hasan).toBe(HASAN); expect(F.tarek).toBe(TAREK)
  })
  it('encontros simétricos nos 5 originais e nos 4 promovidos (sem conflito de hora); Sayyid sem encontros', () => {
    for (const id of [...NOVOS, ...PROMOVIDOS]) {
      const horas = F[id].encontros.map(e => e.hora)
      expect(new Set(horas).size, `${id} sem hora repetida`).toBe(horas.length)
      for (const e of F[id].encontros) {
        expect(F[e.com].encontros, `${e.com} ↔ ${id}`).toContainEqual({ com: id, hora: e.hora })
      }
    }
    const pares = new Set(Object.values(F).flatMap(f => f.encontros.map(e => [f.id, e.com].sort().join('-'))))
    expect([...pares].sort()).toEqual([
      'amira-omar', 'amira-zeinab', 'hasan-tarek', 'hoda-omar', 'hoda-zeinab', 'karim-nadia', 'karim-salma', 'nadia-salma',
    ])
    // #544: o Ḥasan leva chá da ahwa à farmácia às dez; coerente com a rotina.manha dos dois
    expect(F.hasan.encontros).toEqual([{ com: 'tarek', hora: 10 }])
    expect(F.tarek.encontros).toEqual([{ com: 'hasan', hora: 10 }])
    expect(F.hasan.rotina.manha).toMatch(/dez/); expect(F.tarek.rotina.manha).toMatch(/dez/)
    // horários coerentes com a rotina de cada ficha
    expect(F.salma.rotina.tarde).toMatch(/quatro/); expect(F.nadia.rotina.tarde).toMatch(/quatro|cinco/)
    expect(F.karim.rotina.manha).toMatch(/onze/); expect(F.salma.rotina.manha).toMatch(/onze/)
    expect(F.zeinab.rotina.tarde).toMatch(/uma/); expect(F.hoda.rotina.tarde).toMatch(/uma/)
    expect(F.omar.rotina.tarde).toMatch(/duas/); expect(F.hoda.rotina.tarde).toMatch(/duas/)
    expect(F.omar.rotina.tarde).toMatch(/três/); expect(F.amira.rotina.tarde).toMatch(/três/)
    expect(F.zeinab.rotina.noite).toMatch(/seis/); expect(F.amira.rotina.noite).toMatch(/seis/)
  })
  it('#868: 4 promovidos com cenaPrimeiro: true, genero, cânone fiel da Shari\' al-Muizz / Khan el-Khalili e feminino estrito', () => {
    const generos: Record<string, 'f' | 'm'> = { zeinab: 'f', hoda: 'f', omar: 'm', amira: 'f' }
    for (const id of PROMOVIDOS) {
      const f = F[id]
      expect(f.cenaPrimeiro, id).toBe(true)
      expect(f.genero, id).toBe(generos[id])
      expect(f.oferece, id).toBeUndefined()
      for (const k of ['quem', 'personalidade', 'jeitoDeFalar', 'jeitoDeEnsinar', 'humor', 'motivo'] as const) expect(f[k], `${id}.${k}`).toBeTruthy()
      for (const k of ['gostos', 'opinioes', 'relacoes', 'fatos', 'improvisavel', 'desconhece', 'curiosidades'] as const) expect(f[k].length, `${id}.${k}`).toBeGreaterThan(0)
      expect(f.rotina.manha && f.rotina.tarde && f.rotina.noite, id).toBeTruthy()
      expect(f.objetos.length, id).toBeGreaterThanOrEqual(3)
      expect(f.objetos.length, id).toBeLessThanOrEqual(4)
      for (const o of f.objetos) {
        expect(o.orig, `${id}: ${o.orig}`).toMatch(ARABE)
        expect(o.rom && o.pt && o.nota, `${id}: ${o.orig}`).toBeTruthy()
      }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) {
        expect(falas.length, id).toBeGreaterThan(0)
        for (const x of falas) { expect(x.orig, id).toMatch(ARABE); expect(x.rom, id).toBeTruthy(); expect(x.pt, id).toBeTruthy() }
      }
    }
    const roms = PROMOVIDOS.flatMap(id => [...F[id].objetos.map(o => o.rom), ...Object.values(F[id].local).flat().map(x => x.rom)])
    expect(roms.join(' ')).not.toMatch(/\bqahwa|jamīl|djamil/i)
    for (const id of ['zeinab', 'hoda', 'amira'] as const) {
      const txt = JSON.stringify(F[id])
      expect(txt, id).toMatch(/متشكرة|مبسوطة|ساكنة|عارفة/)
      for (const falas of Object.values(F[id].local)) for (const x of falas) expect(x.pt, `${id}: ${x.pt}`).not.toMatch(/\bObrigado\b/)
      expect(txt, id).toMatch(/Obrigada/)
    }
    // cânone das cenas e fatos reais do Cairo islâmico
    const txt = (id: string) => JSON.stringify(F[id])
    expect(txt('zeinab')).toMatch(/Katkhuda/); expect(txt('zeinab')).toMatch(/ببلاش/); expect(txt('zeinab')).toMatch(/امشي على طول/)
    expect(txt('hoda')).toMatch(/كشري/); expect(txt('hoda')).toMatch(/عشرين جنيه/); expect(txt('hoda')).toMatch(/مابحبش الشاي/)
    expect(txt('omar')).toMatch(/سوق الصاغة/); expect(txt('omar')).toMatch(/خمسين جنيه/); expect(txt('omar')).toMatch(/إسكندرية/); expect(txt('omar')).toMatch(/الأقصر/)
    expect(txt('amira')).toMatch(/ساحة الخان/); expect(txt('amira')).toMatch(/فوانيس|فانوس/); expect(txt('amira')).toMatch(/الترابيزة/); expect(txt('amira')).toMatch(/نورت/)
  })
  it('#868: todas as 10 fichas do Cairo possuem jeitoDeEnsinar preenchido, distinto e refletido no prompt estável', () => {
    const jeitos = Object.values(F).map(f => (f.jeitoDeEnsinar ?? '').trim())
    for (const f of Object.values(F)) {
      expect(f.jeitoDeEnsinar?.trim().length ?? 0, f.id).toBeGreaterThan(20)
      expect(sistemaEstavel(f), f.id).toContain(`Jeito de ensinar: ${f.jeitoDeEnsinar}`)
    }
    expect(new Set(jeitos).size).toBe(10)
  })
  it('cânone fiel às cenas: bolsa no banco, livro e caderno do Sayyid, bananas a vinte libras, conserto amanhã', () => {
    const txt = (id: string) => JSON.stringify(F[id])
    expect(txt('salma')).toMatch(/شنطة/); expect(txt('salma')).toMatch(/دكة/); expect(txt('salma')).toMatch(/كتاب/)
    expect(txt('salma')).toMatch(/كراسة/); expect(txt('salma')).toMatch(/بتاعة عم سيد/); expect(txt('salma')).toMatch(/كل يوم/)
    expect(txt('salma')).toMatch(/البنك/); // só como contraste (banco de dinheiro), nunca como o banco de sentar
    expect(txt('nadia')).toMatch(/موز/); expect(txt('nadia')).toMatch(/بلح/); expect(txt('nadia')).toMatch(/الكيلو بعشرين جنيه/)
    expect(txt('nadia')).toMatch(/جنيه/); expect(txt('nadia')).toMatch(/مش بالدولار/); expect(txt('nadia')).toMatch(/شاطر/)
    expect(txt('karim')).toMatch(/بصلح تليفونات/); expect(txt('karim')).toMatch(/رقم/); expect(txt('karim')).toMatch(/بكرة بعد الظهر/)
    expect(txt('karim')).toMatch(/الساعة كام/); expect(txt('karim')).toMatch(/Katkhuda/)
  })
  it('cânone do Ḥasan e do Dr. Tarek (#544): filho do Sayyid, estação, futebol; farmácia na calçada leste, البنك × دكة', () => {
    const txt = (id: string) => JSON.stringify(F[id])
    // Ḥasan: filho do ʿAmm Sayyid, ajuda na ahwa perto da estação, gosta de futebol/Al Ahly, guia quem chega
    expect(txt('hasan')).toMatch(/أبويا|عم سيد/); expect(txt('hasan')).toMatch(/محطة مصر/)
    expect(txt('hasan')).toMatch(/بلد الكورة/); expect(txt('hasan')).toMatch(/Al Ahly/)
    expect(txt('hasan')).toMatch(/إنت منين/); expect(txt('hasan')).toMatch(/Shari' al-Muizz/)
    // Dr. Tarek: farmacêutico na calçada leste entre a Nadia e Katkhuda; distingue البنك (dinheiro) da دكة (Salma)
    expect(txt('tarek')).toMatch(/صيدلي/); expect(txt('tarek')).toMatch(/الصيدلية دي بتاعتي/)
    expect(txt('tarek')).toMatch(/calçada leste/); expect(txt('tarek')).toMatch(/Katkhuda/)
    expect(txt('tarek')).toMatch(/البنك/); expect(txt('tarek')).toMatch(/دكة/)
    expect(txt('tarek')).toMatch(/أنا شغال هنا من زمان/); expect(txt('tarek')).toMatch(/مية/)
    // nenhum dos dois presume fato de outra cena: o Tarek lembra hasan:minen (brasileiro), não nadia:souk
    expect(F.tarek.fatos.join(' ')).not.toMatch(/نادية قالت|Karim consertou/)
  })
  it('Salma e Nadia no feminino (árabe e glosa); nunca "Obrigado"', () => {
    for (const id of ['salma', 'nadia'] as const) {
      const txt = JSON.stringify(F[id])
      expect(txt, id).toMatch(/متشكرة|مبسوطة/) // particípio feminino (#526: متشكرة, egípcio; شاكرة soava fuṣḥā)
      for (const falas of Object.values(F[id].local)) for (const x of falas) expect(x.pt, `${id}: ${x.pt}`).not.toMatch(/\bObrigado\b/)
      expect(txt, id).toMatch(/Obrigada/)
    }
  })
  it('campos completos; 7 campos de local; 3–4 objetos em árabe + romanização cairotina + português', () => {
    for (const id of NOVOS) {
      const f = F[id]
      for (const k of ['quem', 'personalidade', 'jeitoDeFalar', 'humor', 'motivo'] as const) expect(f[k], `${id}.${k}`).toBeTruthy()
      for (const k of ['gostos', 'opinioes', 'relacoes', 'fatos', 'improvisavel', 'desconhece', 'curiosidades'] as const) expect(f[k].length, `${id}.${k}`).toBeGreaterThan(0)
      expect(f.rotina.manha && f.rotina.tarde && f.rotina.noite, id).toBeTruthy()
      expect(f.objetos.length, id).toBeGreaterThanOrEqual(3)
      expect(f.objetos.length, id).toBeLessThanOrEqual(4)
      for (const o of f.objetos) {
        expect(o.orig, `${id}: ${o.orig}`).toMatch(ARABE)
        expect(o.rom && o.pt && o.nota, `${id}: ${o.orig}`).toBeTruthy()
      }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) {
        expect(falas.length, id).toBeGreaterThan(0)
        for (const x of falas) { expect(x.orig, id).toMatch(ARABE); expect(x.rom, id).toBeTruthy(); expect(x.pt, id).toBeTruthy() }
      }
    }
    // romanização cairotina: ج = g e ق = ʾ (nunca j/dj nem q) nos objetos e falas
    const roms = NOVOS.flatMap(id => [...F[id].objetos.map(o => o.rom), ...Object.values(F[id].local).flat().map(x => x.rom)])
    expect(roms.join(' ')).toMatch(/gamīl|ginēh|gineh/) // ج = g
    expect(roms.join(' ')).not.toMatch(/\bqahwa|jamīl|djamil/i)
  })
  it('oferece: só o Sayyid vende shai por 150; os 3 novos nunca vendem e rpg.ts não ganhou itens', () => {
    const ofertas = Object.values(F).flatMap(f => (f.oferece ?? []).map(o => [f.id, o.item, o.preco]))
    expect(ofertas).toEqual([['sayyid', 'shai', 150]])
    for (const id of NOVOS) expect(F[id].oferece, id).toBeUndefined()
    for (const x of ['mooz', 'balah', 'tilifon', 'shanta', 'kitab']) expect(rpg.items.some(i => i.id === x), x).toBe(false)
  })
  it('o arquivo de fichas é só dado (pureza de src/content)', () => {
    expect(validateContentPurity('conversa/cairo.ts', readFileSync(join(process.cwd(), 'src/content/conversa/cairo.ts'), 'utf8'))).toEqual([])
  })
})

describe('Cairo: percurso arz', () => {
  it('arz-a1-01 na frente; 11 unidades A1 em ordem crescente, 2 por morador novo, ids e fontes que existem', () => {
    const us = PERCURSO_ARZ.unidades
    expect(us[0].id).toBe('arz-a1-01')
    expect(us.map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(us.every(u => u.nivel === 'A1' && u.lang === 'arz')).toBe(true)
    expect(us.slice(1).map(u => u.npc).sort()).toEqual(['hasan', 'hasan', 'karim', 'karim', 'nadia', 'nadia', 'salma', 'salma', 'tarek', 'tarek'])
    // #544: as 4 unidades novas (08..11) são do Ḥasan (Módulos 5.1/6.1) e do Dr. Tarek (6.2/8.1)
    expect(us.slice(7).map(u => [u.id, u.npc])).toEqual([['arz-a1-08', 'hasan'], ['arz-a1-09', 'hasan'], ['arz-a1-10', 'tarek'], ['arz-a1-11', 'tarek']])
    expect(new Set(us.map(u => u.id)).size).toBe(us.length)
    const citados = [...us.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(F).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !IDS.has(id))).toEqual([])
    const fontes = new Set(curriculoDe('arz')!.fontes.map(x => x.id))
    for (const u of us) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
  })
  it('todo objeto à vista dos 5 não-sayyid tem item arz.lex com a forma em árabe e fonte jogo-cairo', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) {
      const it = ITENS.find(i => i.id === `arz.lex.${o.orig}`)
      expect(it?.formas, `${id}: ${o.orig}`).toEqual([o.orig])
      expect(it?.fontes[0].fonte).toBe('jogo-cairo')
      expect(it?.nivel).toBe('A1')
    }
  })
  it('gramática curta fica em can (ensino), nunca em alvos (evidência)', () => {
    for (const u of UNIDADES_ARZ.slice(1)) expect(u.alvos.filter(a => a.includes('.gram.')), `${u.id} alvos`).toEqual([])
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-02')!.can).toContain('arz.gram.da-di')
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-03')!.can).toContain('arz.gram.bitaa')
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-05')!.can).toContain('arz.gram.kam')
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-07')!.can).toContain('arz.gram.aayiz')
    // #544: os gram curtos das unidades novas ficam em can, nunca em alvos
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-08')!.can).toContain('arz.gram.fen')
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-09')!.can).toContain('arz.gram.imperativo')
    expect(UNIDADES_ARZ.find(u => u.id === 'arz-a1-10')!.can).toContain('arz.gram.fih')
    // o piso do motor exclui o demonstrativo solto (2 caracteres): por isso não pode ser alvo
    expect(acharItens('arz', ITENS, 'ده')).not.toContain('arz.gram.da-di')
    expect(acharItens('arz', ITENS, 'دي')).not.toContain('arz.gram.da-di')
  })
})

describe('Cairo: prompt estável em árabe egípcio', () => {
  it(`versão ${REGRAS_VERSAO}; cada ficha estável, longa, árabe, sem japonês/mandarim/ienes nem dado dinâmico`, () => {
    expect(REGRAS_VERSAO).toMatch(/^conversa-\d{4}\.\d{2}\.\d{2}/)  // sem fixar o número: subir a versão é do motor
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(sistemaEstavel(f)).toBe(s)
      expect(s.length, f.id).toBeGreaterThan(2500)
      expect(s, f.id).toContain('aprende árabe')
      expect(s, f.id).toContain('مش فاهم')
      expect(s, f.id).toMatch(ARABE)
      expect(s, f.id).not.toMatch(/[぀-ヿ]/u) // sem kana
      expect(s, f.id).not.toMatch(/em japonês simples|わかりません|言ってみてください|wakarimasen|だんごを ください/)
      expect(s, f.id).not.toMatch(/听不懂|你说说看|ienes|Hora agora|visitas:/u)
    }
    expect(sistemaEstavel(F.sayyid)).toContain('150 moedas do jogo')
    for (const id of NOVOS) expect(sistemaEstavel(F[id]), id).not.toContain('Vende:')
  })
  it('Kyoto, Freiburg e Xi\'an não mudam (japonês no padrão, alemão e mandarim com as dicas deles)', () => {
    const k = sistemaEstavel(FICHAS_KYOTO.haruto)
    expect(k).toContain('wakarimasen'); expect(k).toContain('em japonês simples'); expect(k).toContain('言ってみてください')
    const d = sistemaEstavel(FICHAS_FREIBURG.hug)
    expect(d).toContain('Ich verstehe nicht'); expect(d).not.toMatch(/听不懂|wakarimasen/)
    const z = sistemaEstavel(FICHAS_XIAN.laoma)
    expect(z).toContain('听不懂'); expect(z).toContain('你说说看'); expect(z).not.toMatch(/[぀-ヿ]|wakarimasen/u)
  })
})

describe('Cairo: casar o que o jogador escreveu (árabe e transliteração)', () => {
  const FRASE: Record<string, [string, string]> = {
    'arz.can.nomear-objetos': ['إيه ده؟ ده كتاب', 'eh da? da kitab'],
    'arz.lex.كتاب': ['ده كتاب', 'da kitab'],
    'arz.lex.شنطة': ['شنطة', 'shanta'],
    'arz.can.falar-de-pertences': ['بتاع مين', 'bitaa min'],
    'arz.lex.كراسة': ['كراسة', 'karrasa'],
    'arz.lex.دكة': ['دكة', 'dikka'],
    'arz.can.dar-numeros': ['واحد اتنين تلاتة', 'wahid itnen talata'],
    'arz.lex.تليفون': ['تليفون', 'tilifon'],
    'arz.can.marcar-horario': ['الساعة تلاتة ونص', 'issaa talata w nuss'],
    'arz.lex.ساعة': ['ساعة', 'saa3a'],
    'arz.can.perguntar-preco': ['بكام', 'bikam'],
    'arz.lex.جنيه': ['جنيه', 'gineh'],
    'arz.can.fazer-compras-no-mercado': ['عايز كيلو', 'aayiz kilu'],
    'arz.lex.موز': ['موز', 'mooz'],
    'arz.lex.بلح': ['بلح', 'balah'],
    // #544: alvos das unidades 08..11 (Ḥasan: onde fica / caminho; Dr. Tarek: serviços / profissão)
    'arz.can.perguntar-onde-fica': ['المحطة فين؟', 'mahatta fein'],
    'arz.lex.محطة': ['محطة', 'mahatta'],
    'arz.lex.شارع': ['شارع', 'shari3'],
    'arz.can.perguntar-caminho': ['على طول', 'ala tul'],
    'arz.lex.جامع': ['جامع', 'gami3'],
    'arz.can.perguntar-por-servicos': ['فيه صيدلية هنا', 'fi saydaliyya hina'],
    'arz.lex.صيدلية': ['صيدلية', 'saydaliyya'],
    'arz.lex.دوا': ['دوا', 'dawa'],
    'arz.can.falar-do-trabalho': ['بتشتغل إيه', 'bitishtagal eh'],
    'arz.lex.روشتة': ['روشتة', 'roshitta'],
    'arz.lex.مية': ['مية', 'mayya'],
  }
  it('todo alvo das unidades novas casa em árabe E em transliteração latina realista', () => {
    for (const u of UNIDADES_ARZ.slice(1)) for (const a of u.alvos) {
      const fr = FRASE[a]
      expect(fr, `frase realista para ${a}`).toBeTruthy()
      expect(acharItens('arz', ITENS, fr[0]), `${a} árabe(${fr[0]})`).toContain(a)
      expect(acharItens('arz', ITENS, fr[1]), `${a} latim(${fr[1]})`).toContain(a)
    }
  })
  it('objetos das 5 fichas casam em árabe e em latim sem diacríticos', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) {
      expect(acharItens('arz', ITENS, o.orig), `${id}: ${o.orig}`).toContain(`arz.lex.${o.orig}`)
      expect(acharItens('arz', ITENS, LATIM_OBJ[o.orig]), `${id}: ${LATIM_OBJ[o.orig]}`).toContain(`arz.lex.${o.orig}`)
    }
  })
  it('português não casa léxico árabe (sem falso positivo por palavra normalizada)', () => {
    for (const txt of ['o que é a bolsa', 'de quem é este livro', 'quero um quilo de bananas', 'quanto custa o quilo',
      'que horas são', 'a santa da igreja', 'o banco de dinheiro', 'eu gosto de café e chá', 'o celular quebrou', 'a tâmara é doce',
      'a estação de trem', 'a rua velha', 'a bola de futebol', 'a mesquita grande', 'a farmácia da esquina',
      'o remédio para o resfriado', 'a receita médica', 'a água fresca', 'onde fica o banco']) {
      expect(acharItens('arz', ITENS, txt).filter(id => id.startsWith('arz.lex.')), txt).toEqual([])
    }
  })
})

describe('Cairo: modo local (sem API) em árabe e transliteração', () => {
  it('saudação em árabe e latim; السلام عليكم é saudação, nunca despedida', () => {
    for (const id of Object.keys(F)) for (const t of ['أهلا', 'السلام عليكم', 'ahlan', 'salam aleikum']) {
      const r = local(id, t)
      expect(r.sentido, `${id}: ${t}`).toBe('cumprimentou')
      expect(r.acao, `${id}: ${t}`).not.toBe('despedir')
      expect(F[id].local.saudacao, `${id}: ${t}`).toContainEqual(r.fala[0])
    }
  })
  it('despedida: مع السلامة / سلام / ma3a salama / salam (sem confundir com a saudação)', () => {
    for (const id of Object.keys(F)) for (const t of ['مع السلامة', 'سلام', 'ma3a salama', 'salam']) {
      const r = local(id, t)
      expect(r.acao, `${id}: ${t}`).toBe('despedir')
      expect(r.fala[0]).toEqual(F[id].local.despedida[0])
    }
    expect(local('karim', 'السلام عليكم').acao).not.toBe('despedir')
  })
  it('obrigado e não entendi em árabe e latim', () => {
    for (const id of NOVOS) {
      for (const t of ['شكرا', 'shukran']) expect(local(id, t).fala[0], `${id}: ${t}`).toEqual(F[id].local.obrigado[0])
      for (const t of ['مش فاهم', 'mish fahim']) expect(local(id, t).sentido, `${id}: ${t}`).toBe('não entendeu')
    }
  })
  it('guarda o nome: اسمي … e ismi …, com saudação egípcia (sem ！ fullwidth)', () => {
    for (const id of NOVOS) for (const [t, nome] of [['اسمي كايو', 'كايو'], ['ismi Caio', 'Caio']] as const) {
      const r = local(id, t)
      expect(r.sentido, `${id}: ${t}`).toBe('disse o nome')
      expect(r.lembrar[0].texto).toMatch(new RegExp(`o jogador se chama ${nome}$`))
      expect(r.fala[0].orig).toBe(`أهلا يا ${nome}!`)
      expect(r.fala[0].orig).not.toContain('！')
    }
  })
  it('cada objeto: perguntado em árabe, em latim ou em português, ensina o objeto certo com o demonstrativo do gênero', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) for (const turno of [0, 1, 2, 3]) {
      for (const t of [`${o.orig} إيه ده؟`, LATIM_OBJ[o.orig], `o que é ${o.pt}?`]) {
        const r = local(id, t, turno)
        expect(r.assunto, `${id}: ${t}`).toBe(o.pt)
        expect(r.fala[0]).toEqual({ orig: `${fem(o.orig) ? 'دي' : 'ده'} ${o.orig}.`, rom: `${fem(o.orig) ? 'Di' : 'Da'} ${o.rom}.`, pt: `Isto é ${o.pt}.` })
        expect(r.ensino[0].nota).toBe(o.nota)
        expect(r.acao).toBe('nenhuma')
      }
    }
    // feminino terminado em ة leva دي; masculino leva ده
    expect(local('salma', 'شنطة').fala[0].orig).toBe('دي شنطة.')
    expect(local('salma', 'كتاب').fala[0].orig).toBe('ده كتاب.')
    expect(local('karim', 'ساعة').fala[0].orig).toBe('دي ساعة.')
    expect(local('nadia', 'موز').fala[0].orig).toBe('ده موز.')
  })
  it('transliteração árabe só vale em arz: Kyoto, Freiburg e Xi\'an não reconhecem shukran/salam/ahlan/mish fahim', () => {
    const outras = [FICHAS_KYOTO.haruto, FICHAS_FREIBURG.hug, FICHAS_XIAN.laoma]
    for (const f of outras) for (const t of ['shukran', 'salam', 'ahlan', 'mish fahim']) {
      const r = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: t, turno: 0, sugestoes: [], itens: curriculoDe(f.lang)!.itens })
      expect(['agradeceu', 'despedida', 'cumprimentou', 'não entendeu'], `${f.id}: ${t}`).not.toContain(r.sentido)
    }
    // e o pinyin de Xi'an não vaza para o Cairo
    for (const id of Object.keys(F)) for (const t of ['xiexie', 'zaijian', 'nihao', 'tingbudong']) {
      expect(['agradeceu', 'despedida', 'cumprimentou', 'não entendeu'], `${id}: ${t}`).not.toContain(local(id, t).sentido)
    }
    // o que já funcionava continua
    expect(respostaLocal({ ficha: FICHAS_KYOTO.haruto, memoria: memoriaVazia(), entrada: 'arigatou', turno: 0, sugestoes: [], itens: curriculoDe('ja')!.itens }).sentido).toBe('agradeceu')
    expect(respostaLocal({ ficha: FICHAS_FREIBURG.hug, memoria: memoriaVazia(), entrada: 'Danke!', turno: 0, sugestoes: [], itens: curriculoDe('de')!.itens }).sentido).toBe('agradeceu')
  })
  it('Sayyid vende shai no modo local ao pedir o item (árabe e latim); negação, pergunta, português, outro objeto e os 5 outros não propõem venda', () => {
    for (const t of ['عايز شاي', 'عايزة شاي', 'عايز كوباية شاي', 'شاي لو سمحت', 'واحد شاي', 'عايز شاي، شكرا', 'ayiz shay', '3ayiz shai', '3ayiz shay', 'shai law samaht']) {
      const r = local('sayyid', t)
      expect(r.acao, t).toBe('oferecer_item')
      expect(r.item, t).toBe('shai')
    }
    for (const t of ['مش عايز شاي', 'إيه ده؟ شاي؟', 'بكام الشاي؟', 'quero um chá', 'عايز قهوة', 'I say hello']) {
      expect(local('sayyid', t).acao, t).not.toBe('oferecer_item')
    }
    expect(local('sayyid', 'إيه ده؟ شاي؟').sentido).toBe('perguntou sobre chá')
    expect(local('sayyid', 'I say hello').sentido).not.toMatch(/^perguntou/)
    for (const id of NOVOS) for (const t of ['عايز', 'عايز شاي', 'عايز كيلو موز', 'بكام الكيلو', 'aayiz kilu mooz']) expect(local(id, t).acao, `${id}: ${t}`).not.toBe('oferecer_item')
  })
})

describe('Cairo: turno completo (motor + memória + evidência)', () => {
  it('abrir sem API: a saudação vem em árabe, de cada um dos 4', async () => {
    for (const id of Object.keys(F)) {
      const r = await processarTurno(partidaVazia(), ped(`t-ca-abr-${id}`, '', { npc: id }), deps())
      expect(F[id].local.saudacao, id).toContainEqual(r.resposta.fala[0])
    }
  })
  it('Karim: número em árabe gera evidência arz.* do jogador e fica na memória; sem venda', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-ca-ka-01', '', { npc: 'karim' }), deps())
    const r = await processarTurno(p, ped('t-ca-ka-02', 'رقم تليفوني واحد اتنين تلاتة', { npc: 'karim' }), deps())
    expect(r.venda).toBeNull()
    const ids = r.evidencias.filter(e => e.iniciativa === 'jogador').map(e => e.item)
    expect(ids).toEqual(expect.arrayContaining(['arz.can.dar-numeros', 'arz.lex.تليفون']))
    expect(r.evidencias.every(e => e.item.startsWith('arz.'))).toBe(true)
    const m = relacao(p, 'cairo', 'karim')
    expect(m.visitas).toBeGreaterThanOrEqual(1)
    expect(m.turnos).toBe(2)
  })
  it('Nadia: preço e compra em árabe e latim geram evidência; nome dito fica na memória', async () => {
    const p = partidaVazia()
    const a = await processarTurno(p, ped('t-ca-na-01', 'بكام الكيلو؟', { npc: 'nadia' }), deps())
    expect(a.evidencias.map(e => e.item)).toEqual(expect.arrayContaining(['arz.can.perguntar-preco', 'arz.lex.كيلو']))
    const b = await processarTurno(p, ped('t-ca-na-02', 'aayiz kilu mooz', { npc: 'nadia' }), deps())
    expect(b.evidencias.map(e => e.item)).toContain('arz.can.fazer-compras-no-mercado')
    await processarTurno(p, ped('t-ca-sa-01', 'اسمي كايو', { npc: 'salma' }), deps())
    expect(JSON.stringify(relacao(p, 'cairo', 'salma').lembrancas)).toContain('o jogador se chama كايو')
  })
  it('venda (#790): Sayyid confirma shai (150) citando o item no modo local e com API; recusas, saldo e os 5 outros devolvem null', async () => {
    const vende: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'shai' }), m: metricaApi })
    const pedidos = ['عايز شاي', 'عايزة شاي', 'عايز كوباية شاي', 'شاي لو سمحت', 'واحد شاي', 'عايز شاي، شكرا', 'ayiz shay', '3ayiz shai', '3ayiz shay', 'shai law samaht']
    for (const [i, t] of pedidos.entries()) {
      const rLocal = await processarTurno(partidaVazia(), ped(`t-ca-sy-loc-${i}`, t, { npc: 'sayyid' }), deps())
      expect(rLocal.venda, `local: ${t}`).toEqual({ item: 'shai', preco: 150, pt: 'copo de chá' })
      const rApi = await processarTurno(partidaVazia(), ped(`t-ca-sy-api-${i}`, t, { npc: 'sayyid' }), deps(vende))
      expect(rApi.venda, `api: ${t}`).toEqual({ item: 'shai', preco: 150, pt: 'copo de chá' })
    }
    // compatibilidade: forma antiga de pedir-comida segue vendendo
    const koshari = await processarTurno(partidaVazia(), ped('t-ca-sy-koshari', 'عايز طبق كشري', { npc: 'sayyid' }), deps(vende))
    expect(koshari.venda).toEqual({ item: 'shai', preco: 150, pt: 'copo de chá' })
    // recusas no modo local: عايز isolado, negação, pergunta de objeto, pergunta de preço e português
    for (const [i, t] of ['عايز', 'مش عايز شاي', 'إيه ده؟ شاي؟', 'بكام الشاي؟', 'quero um chá'].entries()) {
      const rLocal = await processarTurno(partidaVazia(), ped(`t-ca-sy-rec-${i}`, t, { npc: 'sayyid' }), deps())
      expect(rLocal.venda, `local recusa: ${t}`).toBeNull()
    }
    // mesmo se o modelo propuser venda, عايز isolado e português nunca passam no validarAcao
    for (const [i, t] of ['عايز', 'quero um chá'].entries()) {
      const rApi = await processarTurno(partidaVazia(), ped(`t-ca-sy-rec-api-${i}`, t, { npc: 'sayyid' }), deps(vende))
      expect(rApi.venda, `api recusa: ${t}`).toBeNull()
    }
    // falta de dinheiro (100 < 150): local e API
    const pobreLocal = await processarTurno(partidaVazia(), ped('t-ca-sy-pobre-loc', 'عايز شاي', { npc: 'sayyid', dinheiro: 100 }), deps())
    expect(pobreLocal.venda).toBeNull()
    const pobreApi = await processarTurno(partidaVazia(), ped('t-ca-sy-pobre-api', 'عايز شاي', { npc: 'sayyid', dinheiro: 100 }), deps(vende))
    expect(pobreApi.venda).toBeNull()
    // os 5 outros moradores recusam tanto no modo local quanto com o modelo propondo
    for (const id of NOVOS) {
      const xLoc = await processarTurno(partidaVazia(), ped(`t-ca-nv-loc-${id}`, 'عايز شاي', { npc: id }), deps())
      expect(xLoc.venda, `local ${id}`).toBeNull()
      for (const item of ['shai', 'mooz', 'tilifon']) {
        const prop: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item }), m: metricaApi })
        const x = await processarTurno(partidaVazia(), ped(`t-ca-nv-${id}-${item}`, 'عايز شاي', { npc: id }), deps(prop))
        expect(x.venda, `${id}/${item}`).toBeNull()
      }
    }
  })
  it('boatos: o que o jogador contou à Salma chega ao Karim depois das 11h e à Nadia só depois das 16h; o privado não; Sayyid não ouve', () => {
    const p = partidaVazia()
    const m = relacao(p, 'cairo', 'salma')
    const seis = Date.UTC(2026, 11, 7, 6)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador é professor', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador está com saudade de casa', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: seis })
    const ouviu = (npc: string, hora: number, tJogo: number) => montarContexto(p, F[npc], ped(`t-${npc}-${hora}`, 'أهلا', { npc, hora, tJogo }), deps()).lembrancas
    expect(ouviu('karim', 10, seis + 4 * 3_600_000).some(l => l.tipo === 'ouviu')).toBe(false)
    const as12 = seis + 6 * 3_600_000
    expect(ouviu('karim', 12, as12).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador é professor')).toBe(true)
    expect(ouviu('karim', 12, as12).some(l => l.texto.includes('saudade'))).toBe(false)
    expect(ouviu('nadia', 12, as12).some(l => l.tipo === 'ouviu')).toBe(false)
    const as17 = seis + 11 * 3_600_000
    expect(ouviu('nadia', 17, as17).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador é professor')).toBe(true)
    expect(ouviu('nadia', 17, as17).some(l => l.texto.includes('saudade'))).toBe(false)
    expect(ouviu('sayyid', 17, as17).some(l => l.tipo === 'ouviu')).toBe(false)
  })
  it('lembranças pertinentes: a palavra árabe puxa a lembrança certa (grafiaAr dos dois lados)', () => {
    const m = memoriaVazia()
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador perguntou pela شنطة do ʿAmm Sayyid', importancia: 1, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador tem um cachorro chamado Bento', importancia: 1, privada: false, quem: '', corrige: '' }] }), { t: 1, tJogo: 1 })
    m.turnos += 10
    const top = lembrancasPertinentes(m.lembrancas, 'شنطة دي بتاعة مين؟', '', m.turnos, 1, 'arz')
    expect(top[0].texto).toContain('شنطة')
  })
  it('gatilho: os 6 originais substituem a cena; os 4 promovidos (cenaPrimeiro) preservam a cena e abrem conversa livre depois', () => {
    const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 }, rpg)
    for (const id of ['sayyid', ...NOVOS] as const) expect(substituiCena(g, id, Boolean(F[id].cenaPrimeiro)), id).toBe(true)
    for (const id of PROMOVIDOS) {
      expect(substituiCena(g, id, Boolean(F[id].cenaPrimeiro)), id).toBe(false)
      const n = cairo.npcs.find(x => x.id === id)!
      const g2 = newGame(cairo, cairoMapa, 'A1', { now: 1000, freeExplore: true }, rpg)
      g2.state.player = { x: n.at.x + 1, z: n.at.z }
      expect(conversaLivreDerivada(g2, npc => Boolean(F[npc]?.cenaPrimeiro)), `${id} antes da cena`).toBeNull()
      g2.state.flags.push(n.done!)
      for (const c of n.capitulos ?? []) if (c.done) g2.state.flags.push(c.done)
      expect(conversaLivreDerivada(g2, npc => Boolean(F[npc]?.cenaPrimeiro))?.npc, `${id} após a cena`).toBe(id)
    }
  })
})

describe('Cairo: percurso avançável em árabe e latim (#517)', () => {
  const alimenta = (reg: ReturnType<typeof registroVazio>, frases: string[], npc: string) => {
    for (const f of frases) for (const id of acharItens('arz', ITENS, f))
      reg.evidencias.push({ item: id, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: 'conversa:x', npc, modo: 'autonoma', trecho: f, conversa: '' })
  }
  const ARABE: Record<string, string[]> = {
    'arz-a1-01': ['السلام عليكم', 'اسمي كايو أنا من البرازيل'],
    'arz-a1-02': ['إيه ده؟ ده كتاب', 'شنطة'],
    'arz-a1-03': ['بتاع مين', 'كراسة', 'دكة'],
    'arz-a1-04': ['واحد اتنين تلاتة', 'تليفون'],
    'arz-a1-05': ['الساعة تلاتة ونص', 'ساعة'],
    'arz-a1-06': ['بكام', 'جنيه'],
    'arz-a1-07': ['عايز كيلو', 'موز', 'بلح'],
    'arz-a1-08': ['المحطة فين؟', 'شارع'],
    'arz-a1-09': ['على طول', 'جامع'],
    'arz-a1-10': ['فيه صيدلية هنا', 'دوا'],
    'arz-a1-11': ['بتشتغل إيه', 'روشتة', 'مية'],
  }
  const LATIM: Record<string, string[]> = {
    'arz-a1-01': ['izzayyak', 'ana barazili'],
    'arz-a1-02': ['eh da? da kitab', 'shanta'],
    'arz-a1-03': ['bitaa min', 'karrasa', 'dikka'],
    'arz-a1-04': ['wahid itnen talata', 'tilifon'],
    'arz-a1-05': ['issaa talata w nuss', 'saa3a'],
    'arz-a1-06': ['bikam', 'gineh'],
    'arz-a1-07': ['aayiz kilu', 'mooz', 'balah'],
    'arz-a1-08': ['mahatta fein', 'shari3'],
    'arz-a1-09': ['ala tul', 'gami3'],
    'arz-a1-10': ['fi saydaliyya hina', 'dawa'],
    'arz-a1-11': ['bitishtagal eh', 'roshitta', 'mayya'],
  }
  it('unidadeAtual começa em arz-a1-01 e avança até null com frases árabes realistas', () => {
    const reg = registroVazio()
    expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')?.id).toBe('arz-a1-01')
    for (const u of UNIDADES_ARZ) {
      expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')?.id, `foco antes de ${u.id}`).toBe(u.id)
      alimenta(reg, ARABE[u.id], u.npc)
    }
    expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')).toBeNull()
  })
  it('unidadeAtual avança também com transliteração latina realista (não trava)', () => {
    const reg = registroVazio()
    for (const u of UNIDADES_ARZ) {
      expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')?.id, `foco antes de ${u.id}`).toBe(u.id)
      alimenta(reg, LATIM[u.id], u.npc)
    }
    expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')).toBeNull()
  })
})

describe('Cairo: escopo (metas)', () => {
  it('medir com conversa === 10 (10/10 autorais, #868) e demais eixos intactos; npcs = 10', () => {
    const m10 = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    const m1 = medir(cairoMapa, cairo, 1)
    expect(m10.conversa).toBe(10)
    expect(m10.npcs).toBe(10)
    const { conversa: _c10, ...rest10 } = m10
    const { conversa: _c1, ...rest1 } = m1
    expect(rest10).toEqual(rest1) // só o eixo conversa muda com as fichas
  })
})
