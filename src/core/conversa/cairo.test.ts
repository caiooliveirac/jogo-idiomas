// Conversa livre no Cairo (#517): ʿAmm Sayyid + Salma, Nadia e Karim. Fichas canônicas (Módulos 2–4 do Kallimni
// Bishweesh), prompt em árabe egípcio (sem vazar o japonês do padrão), currículo arz com matriz versionada,
// modo local em árabe e transliteração latina, venda só do Sayyid, boatos entre os 3 novos e percurso avançável.
// Sem navegador, sem API paga. Espelha o padrão de xian.test.ts (#461/#469).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_CAIRO, AM_SAYYID, SALMA, NADIA, KARIM, PERCURSO_ARZ, UNIDADES_ARZ } from '../../content/conversa/cairo.ts'
import { FICHAS_FREIBURG } from '../../content/conversa/freiburg.ts'
import { FICHAS_KYOTO } from '../../content/conversa/kyoto.ts'
import { FICHAS_XIAN } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { cairo } from '../../content/cairo.ts'
import { cairoMapa } from '../../content/cairo-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { newGame } from '../game.ts'
import { medir } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, lembrancasPertinentes, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
import { REGRAS_VERSAO, sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('arz')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_CAIRO
const NOVOS = ['salma', 'nadia', 'karim'] as const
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
}
const fem = (orig: string) => orig.endsWith('ة')

describe('Cairo: fichas canônicas', () => {
  it('exatamente 4 moradores que já existem na cidade, com corpo do elenco; hasan fica de fora', () => {
    expect(Object.keys(FICHAS.cairo).sort()).toEqual(['karim', 'nadia', 'salma', 'sayyid'])
    expect(FICHAS.cairo).toBe(F)
    expect(FICHAS.cairo.hasan).toBeUndefined()
    const npcs = world.cities.cairo!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(F[id]).toMatchObject({ id, cidade: 'cairo', lang: 'arz' })
    }
    expect(PERCURSOS.arz).toBe(PERCURSO_ARZ)
  })
  it('AM_SAYYID e arz-a1-01 preservados', () => {
    expect(F.sayyid).toBe(AM_SAYYID)
    expect(AM_SAYYID.encontros).toEqual([])
    expect(AM_SAYYID.cadencia).toBe('contador')
    expect(AM_SAYYID.oferece).toEqual([{ item: 'shai', preco: 150, pt: 'copo de chá', exige: ['arz.can.pedir-comida'] }])
    expect(AM_SAYYID.objetos.map(o => o.orig)).toEqual(['قهوة', 'طاولة', 'شاي'])
    expect(UNIDADES_ARZ[0]).toMatchObject({ id: 'arz-a1-01', nivel: 'A1', ordem: 1, npc: 'sayyid', titulo: 'Ahlan, ya basha', alvos: ['arz.can.cumprimentar', 'arz.can.apresentar-se'] })
  })
  it('cadências: 2 contadores (Sayyid e Salma), 1 perguntador (Nadia), 1 lacônico (Karim)', () => {
    const cad: Record<string, number> = {}
    for (const f of Object.values(F)) cad[f.cadencia] = (cad[f.cadencia] ?? 0) + 1
    expect(cad).toEqual({ contador: 2, perguntador: 1, lacônico: 1 })
    expect(NOVOS.map(id => F[id].cadencia)).toEqual(['contador', 'perguntador', 'lacônico'])
    expect(F.salma).toBe(SALMA); expect(F.nadia).toBe(NADIA); expect(F.karim).toBe(KARIM)
  })
  it('encontros simétricos só entre os 3 novos; Sayyid sem encontros', () => {
    for (const id of NOVOS) for (const e of F[id].encontros) {
      expect(NOVOS as readonly string[], `${id} → ${e.com}`).toContain(e.com)
      expect(F[e.com].encontros, `${e.com} ↔ ${id}`).toContainEqual({ com: id, hora: e.hora })
    }
    const pares = new Set(Object.values(F).flatMap(f => f.encontros.map(e => [f.id, e.com].sort().join('-'))))
    expect([...pares].sort()).toEqual(['karim-nadia', 'karim-salma', 'nadia-salma'])
    // horários coerentes com a rotina de cada ficha
    expect(F.salma.rotina.tarde).toMatch(/quatro/); expect(F.nadia.rotina.tarde).toMatch(/quatro|cinco/)
    expect(F.karim.rotina.manha).toMatch(/onze/); expect(F.salma.rotina.manha).toMatch(/onze/)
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
  it('arz-a1-01 na frente; novas unidades A1 com ordem crescente, 2 por morador novo, ids e fontes que existem', () => {
    const us = PERCURSO_ARZ.unidades
    expect(us[0].id).toBe('arz-a1-01')
    expect(us.map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(us.every(u => u.nivel === 'A1' && u.lang === 'arz')).toBe(true)
    expect(us.slice(1).map(u => u.npc).sort()).toEqual(['karim', 'karim', 'nadia', 'nadia', 'salma', 'salma'])
    expect(new Set(us.map(u => u.id)).size).toBe(us.length)
    const citados = [...us.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(F).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !IDS.has(id))).toEqual([])
    const fontes = new Set(curriculoDe('arz')!.fontes.map(x => x.id))
    for (const u of us) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
  })
  it('todo objeto à vista dos 3 novos tem item arz.lex com a forma em árabe e fonte jogo-cairo', () => {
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
    // o piso do motor exclui o demonstrativo solto (2 caracteres): por isso não pode ser alvo
    expect(acharItens('arz', ITENS, 'ده')).not.toContain('arz.gram.da-di')
    expect(acharItens('arz', ITENS, 'دي')).not.toContain('arz.gram.da-di')
  })
})

describe('Cairo: prompt estável em árabe egípcio', () => {
  it(`versão ${REGRAS_VERSAO}; cada ficha estável, longa, árabe, sem japonês/mandarim/ienes nem dado dinâmico`, () => {
    expect(REGRAS_VERSAO).toBe('conversa-2026.12.10')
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
  }
  it('todo alvo das unidades novas casa em árabe E em transliteração latina realista', () => {
    for (const u of UNIDADES_ARZ.slice(1)) for (const a of u.alvos) {
      const fr = FRASE[a]
      expect(fr, `frase realista para ${a}`).toBeTruthy()
      expect(acharItens('arz', ITENS, fr[0]), `${a} árabe(${fr[0]})`).toContain(a)
      expect(acharItens('arz', ITENS, fr[1]), `${a} latim(${fr[1]})`).toContain(a)
    }
  })
  it('objetos das 3 fichas casam em árabe e em latim sem diacríticos', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) {
      expect(acharItens('arz', ITENS, o.orig), `${id}: ${o.orig}`).toContain(`arz.lex.${o.orig}`)
      expect(acharItens('arz', ITENS, LATIM_OBJ[o.orig]), `${id}: ${LATIM_OBJ[o.orig]}`).toContain(`arz.lex.${o.orig}`)
    }
  })
  it('português não casa léxico árabe (sem falso positivo por palavra normalizada)', () => {
    for (const txt of ['o que é a bolsa', 'de quem é este livro', 'quero um quilo de bananas', 'quanto custa o quilo',
      'que horas são', 'a santa da igreja', 'o banco de dinheiro', 'eu gosto de café e chá', 'o celular quebrou', 'a tâmara é doce']) {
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
  it('Sayyid segue vendendo shai no modo local; os 3 novos nunca propõem venda', () => {
    expect(local('sayyid', 'عايز').acao).toBe('oferecer_item')
    expect(local('sayyid', 'عايز').item).toBe('shai')
    for (const id of NOVOS) for (const t of ['عايز', 'عايز كيلو موز', 'بكام الكيلو', 'aayiz kilu mooz']) expect(local(id, t).acao, `${id}: ${t}`).not.toBe('oferecer_item')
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
  it('venda: só o Sayyid vende shai (150); os 3 novos recusam mesmo se o modelo propuser', async () => {
    const vende: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'shai' }), m: metricaApi })
    const r = await processarTurno(partidaVazia(), ped('t-ca-sy-01', 'عايز طبق كشري', { npc: 'sayyid' }), deps(vende))
    expect(r.venda).toMatchObject({ item: 'shai', preco: 150 })
    const pobre = await processarTurno(partidaVazia(), ped('t-ca-sy-02', 'عايز طبق كشري', { npc: 'sayyid', dinheiro: 100 }), deps(vende))
    expect(pobre.venda).toBeNull()
    for (const id of NOVOS) for (const item of ['shai', 'mooz', 'tilifon']) {
      const prop: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item }), m: metricaApi })
      const x = await processarTurno(partidaVazia(), ped(`t-ca-nv-${id}-${item}`, 'عايز كيلو موز', { npc: id }), deps(prop))
      expect(x.venda, `${id}/${item}`).toBeNull()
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
  it('gatilho: os 4 moradores do Cairo são de nó único e a conversa livre substitui a cena', () => {
    const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 }, rpg)
    for (const id of Object.keys(F)) expect(substituiCena(g, id), id).toBe(true)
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
  }
  const LATIM: Record<string, string[]> = {
    'arz-a1-01': ['izzayyak', 'ana barazili'],
    'arz-a1-02': ['eh da? da kitab', 'shanta'],
    'arz-a1-03': ['bitaa min', 'karrasa', 'dikka'],
    'arz-a1-04': ['wahid itnen talata', 'tilifon'],
    'arz-a1-05': ['issaa talata w nuss', 'saa3a'],
    'arz-a1-06': ['bikam', 'gineh'],
    'arz-a1-07': ['aayiz kilu', 'mooz', 'balah'],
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
  it('medir com conversa === 4 e demais eixos intactos; npcs seguem 5', () => {
    const m4 = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    const m1 = medir(cairoMapa, cairo, 1)
    expect(m4.conversa).toBe(4)
    expect(m4.npcs).toBe(5)
    const { conversa: _c4, ...rest4 } = m4
    const { conversa: _c1, ...rest1 } = m1
    expect(rest4).toEqual(rest1) // só o eixo conversa muda com as fichas
  })
})
