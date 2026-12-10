// Conversa livre em Xi'an (#461): Lǎo Mǎ + Xiǎo Yún, Lǎo Bái e Yáng Āyí. Fichas canônicas, prompt em mandarim
// (sem vazar o japonês do padrão), currículo zh, modo local em hanzi e pinyin, venda só do Lǎo Mǎ e boatos entre os novos.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_FREIBURG } from '../../content/conversa/freiburg.ts'
import { FICHAS_KYOTO } from '../../content/conversa/kyoto.ts'
import { FICHAS_XIAN, LAO_MA, LIU_SHIFU, A_QIANG, FANG_LI, SU_JING, PERCURSO_ZH, UNIDADES_ZH } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { xian } from '../../content/xian.ts'
import { xianMapa } from '../../content/xian-mapa.ts'
import { CANONICAL_KNOWLEDGE } from '../conhecimento.ts'
import { capituloAtual, newGame } from '../game.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
import { REGRAS_VERSAO, sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('zh')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_XIAN
const NOVOS = ['xiaoyun', 'laobai', 'yangayi'] as const
// #519: Lǎo Zhōu e Hé Jiě têm capítulos do fio `meitian` (gatilho diferente dos 4 primeiros).
const NOVOS_519 = ['laozhou', 'hejie'] as const
const TODOS_NOVOS = [...NOVOS, ...NOVOS_519] as const
// #868: 4 moradores antes derivados promovidos a fichas autorais completas com cenaPrimeiro: true.
const PROMOVIDOS = ['liushifu', 'aqiang', 'fangli', 'sujing'] as const
const TODOS_XIAN = ['aqiang', 'fangli', 'hejie', 'laobai', 'laoma', 'laozhou', 'liushifu', 'sujing', 'xiaoyun', 'yangayi'] as const
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: '好！', rom: 'Hǎo!', pt: 'Tá bom!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'xian', npc: 'laobai', entrada, nivel: 'A1', hora: 9, tJogo: Date.UTC(2026, 11, 7, 9), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [], ...over })
const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({ fichas: F, percurso: PERCURSO_ZH, itens: ITENS, agora, modelo })
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })
const metricaApi = { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' as const }
const HANZI = /[一-鿿]/u
const TOM = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/u

describe("Xi'an: fichas canônicas", () => {
  it('todos os 10 moradores da cidade têm ficha autoral (0 derivados em fichasDaCidade) e corpo do elenco (#868)', () => {
    expect(Object.keys(FICHAS.xian).sort()).toEqual([...TODOS_XIAN])
    expect(FICHAS.xian).toBe(F)
    expect(FICHAS.xian.liushifu).toBe(LIU_SHIFU)
    expect(FICHAS.xian.aqiang).toBe(A_QIANG)
    expect(FICHAS.xian.fangli).toBe(FANG_LI)
    expect(FICHAS.xian.sujing).toBe(SU_JING)
    const npcs = world.cities.xian!.content.npcs
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(F[id]).toMatchObject({ id, cidade: 'xian', lang: 'zh' })
      expect(F[id].derivada, id).toBeUndefined()
    }
    const resolvidas = fichasDaCidade(xian, FICHAS.xian, CANONICAL_KNOWLEDGE.npcs)
    expect(Object.keys(resolvidas).sort()).toEqual([...TODOS_XIAN])
    expect(Object.values(resolvidas).filter(f => f.derivada)).toEqual([])
    expect(PERCURSOS.zh).toBe(PERCURSO_ZH)
  })
  it('LAO_MA e zh-a1-01 preservados', () => {
    expect(F.laoma).toBe(LAO_MA)
    expect(LAO_MA.encontros).toEqual([])
    expect(LAO_MA.cadencia).toBe('perguntador')
    expect(LAO_MA.oferece).toEqual([{ item: 'paomo', preco: 300, pt: 'tigela de 羊肉泡馍', exige: ['zh.can.pedir-comida', 'zh.lex.泡馍'] }])
    expect(LAO_MA.objetos.map(o => o.orig)).toEqual(['泡馍', '碗', '辣子'])
    expect(UNIDADES_ZH[0]).toMatchObject({ id: 'zh-a1-01', nivel: 'A1', ordem: 1, npc: 'laoma', titulo: 'Uma tigela, por favor', alvos: ['zh.can.cumprimentar', 'zh.can.pedir-comida'] })
  })
  it('cadências dos 6 originais preservadas (2/2/2) e 10/10 equilibradas (4 perguntadores, 3 lacônicos, 3 contadores)', () => {
    const cad6: Record<string, number> = {}
    for (const id of ['laoma', ...TODOS_NOVOS] as const) cad6[F[id].cadencia] = (cad6[F[id].cadencia] ?? 0) + 1
    expect(cad6).toEqual({ perguntador: 2, lacônico: 2, contador: 2 })
    expect(NOVOS.map(id => F[id].cadencia)).toEqual(['perguntador', 'lacônico', 'contador'])
    expect(NOVOS_519.map(id => F[id].cadencia)).toEqual(['contador', 'lacônico'])
    expect(PROMOVIDOS.map(id => F[id].cadencia)).toEqual(['contador', 'perguntador', 'lacônico', 'perguntador'])
    const cad10: Record<string, number> = {}
    for (const f of Object.values(F)) cad10[f.cadencia] = (cad10[f.cadencia] ?? 0) + 1
    expect(cad10).toEqual({ perguntador: 4, lacônico: 3, contador: 3 })
  })
  it('encontros simétricos em toda a cidade (3 originais, 2 do #519 e 4 promovidos); Lǎo Mǎ sem encontros', () => {
    for (const id of NOVOS) for (const e of F[id].encontros) {
      expect(NOVOS as readonly string[], `${id} → ${e.com}`).toContain(e.com)
      expect(F[e.com].encontros, `${e.com} ↔ ${id}`).toContainEqual({ com: id, hora: e.hora })
    }
    for (const id of PROMOVIDOS) {
      const horas = F[id].encontros.map(e => e.hora)
      expect(new Set(horas).size, `${id} sem hora repetida`).toBe(horas.length)
      for (const e of F[id].encontros) {
        expect(PROMOVIDOS as readonly string[], `${id} → ${e.com}`).toContain(e.com)
        expect(F[e.com].encontros, `${e.com} ↔ ${id}`).toContainEqual({ com: id, hora: e.hora })
      }
    }
    const pares = new Set(Object.values(F).flatMap(f => f.encontros.map(e => [f.id, e.com].sort().join('-'))))
    expect([...pares].sort()).toEqual([
      'aqiang-liushifu', 'aqiang-sujing', 'fangli-liushifu', 'fangli-sujing',
      'hejie-laozhou', 'laobai-xiaoyun', 'laobai-yangayi', 'xiaoyun-yangayi',
    ])
  })
  it('#519: encontros simétricos só entre Lǎo Zhōu e Hé Jiě (11h, farmácia antes do almoço); os 4 anteriores intactos', () => {
    expect(F.laozhou.encontros).toEqual([{ com: 'hejie', hora: 11 }])
    expect(F.hejie.encontros).toEqual([{ com: 'laozhou', hora: 11 }])
    for (const id of NOVOS_519) for (const e of F[id].encontros) {
      expect(NOVOS_519 as readonly string[], `${id} → ${e.com}`).toContain(e.com)
      expect(F[e.com].encontros, `${e.com} ↔ ${id}`).toContainEqual({ com: id, hora: e.hora })
    }
    // nenhum dos 4 primeiros ganhou encontro com os novos (fichas intocadas)
    for (const id of ['laoma', ...NOVOS]) expect(F[id].encontros.every(e => !NOVOS_519.includes(e.com as typeof NOVOS_519[number])), id).toBe(true)
  })
  it('cânone: neta do Lǎo Mǎ, irmãos Lǎo Bái (弟弟) e Yáng Āyí (姐姐), boi/carneiro, 二十块, 扫码, 清真寺', () => {
    const txt = (id: string) => JSON.stringify(F[id])
    expect(txt('xiaoyun')).toMatch(/老马是我爷爷/)
    expect(txt('xiaoyun')).toMatch(/早上好！欢迎来西安！/)
    expect(txt('xiaoyun')).toMatch(/一直往前走/)
    expect(txt('xiaoyun')).toMatch(/门上有“老马”两个字/)
    expect(txt('xiaoyun')).toMatch(/扫码/)
    expect(txt('laobai')).toMatch(/boi ou de carneiro, nunca de porco/)
    expect(txt('laobai')).toMatch(/二十块/)
    expect(txt('laobai')).toMatch(/要辣的吗/)
    expect(txt('laobai')).toMatch(/我不吃肉/)
    expect(txt('laobai')).toMatch(/打包/)
    expect(txt('laobai')).toMatch(/30 anos/)
    expect(txt('yangayi')).toMatch(/弟弟/)
    expect(txt('laobai')).toMatch(/姐姐/)
    expect(txt('yangayi')).toMatch(/清真寺/)
    expect(txt('yangayi')).toMatch(/省心楼/)
    expect(txt('yangayi')).toMatch(/你做什么工作/)
    expect(txt('yangayi')).toMatch(/你喜欢什么/)
  })
  it('#519 cânone: Lǎo Zhōu sem celular, a hora, 1380, 晨钟暮鼓, 六点打鼓, 七点起床, o frio e a farmácia da Hé Jiě', () => {
    const txt = (id: string) => JSON.stringify(F[id])
    expect(txt('laozhou')).toMatch(/我没有手机/)
    expect(txt('laozhou')).toMatch(/现在几点/)
    expect(txt('laozhou')).toMatch(/1380/)
    expect(txt('laozhou')).toMatch(/晨钟暮鼓/)
    expect(txt('laozhou')).toMatch(/六点打鼓/)
    expect(txt('laozhou')).toMatch(/我七点起床，每天/)
    expect(txt('laozhou')).toMatch(/鼓楼下面风很大/)
    expect(txt('laozhou')).toMatch(/多喝热茶/)
    expect(txt('laozhou')).toMatch(/大皮院有药店，何姐的店/)
    expect(txt('laozhou')).toMatch(/老马/)
    expect(txt('laozhou')).toMatch(/阿强/)
  })
  it('#519 cânone: Hé Jiě há 20 anos na 药店 do 大皮院, 你怎么了/哪儿不舒服, 一天三次, 二十块, 少吃肉多喝热水, a mesquita Ming', () => {
    const txt = (id: string) => JSON.stringify(F[id])
    expect(txt('hejie')).toMatch(/这家药店我开了二十年了/)
    expect(txt('hejie')).toMatch(/大皮院清真寺/)
    expect(txt('hejie')).toMatch(/你怎么了/)
    expect(txt('hejie')).toMatch(/哪儿不舒服/)
    expect(txt('hejie')).toMatch(/一天三次/)
    expect(txt('hejie')).toMatch(/一共二十块/)
    expect(txt('hejie')).toMatch(/少吃肉，多喝热水/)
    expect(txt('hejie')).toMatch(/老周/)
    expect(txt('hejie')).toMatch(/阿强/)
    expect(txt('hejie')).toMatch(/刘师傅/)
  })
  it('#868: 4 promovidos com cenaPrimeiro: true, genero, cânone real de Xi\'an, objetos com pinyin com tom e sem venda', () => {
    const generos: Record<string, 'f' | 'm'> = { liushifu: 'm', aqiang: 'm', fangli: 'f', sujing: 'f' }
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
        expect(o.orig, `${id}: ${o.orig}`).toMatch(/^[一-鿿]{2,3}$/u)
        expect(o.rom, `${id}: ${o.orig}`).toMatch(TOM)
        expect(o.pt && o.nota, `${id}: ${o.orig}`).toBeTruthy()
      }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) {
        expect(falas.length, id).toBeGreaterThan(0)
        for (const x of falas) {
          expect(x.orig, id).toMatch(HANZI)
          expect(x.rom, id).toMatch(TOM)
          expect(x.pt, id).toBeTruthy()
        }
      }
    }
    const txt = (id: string) => JSON.stringify(F[id])
    expect(txt('liushifu')).toMatch(/大雁塔/); expect(txt('liushifu')).toMatch(/四号线/); expect(txt('liushifu')).toMatch(/师傅/)
    expect(txt('aqiang')).toMatch(/西安鼓乐/); expect(txt('aqiang')).toMatch(/不会/); expect(txt('aqiang')).toMatch(/牛皮/)
    expect(txt('fangli')).toMatch(/北广济街/); expect(txt('fangli')).toMatch(/029|零二九/); expect(txt('fangli')).toMatch(/坏了/)
    expect(txt('sujing')).toMatch(/北院门/); expect(txt('sujing')).toMatch(/快递/); expect(txt('sujing')).toMatch(/住在/); expect(txt('sujing')).toMatch(/辣子/)
    // gatilho: os 4 promovidos têm cenaPrimeiro e capítulos, nunca substituem cena pendente
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 }, rpg)
    for (const id of PROMOVIDOS) expect(substituiCena(g, id, Boolean(F[id].cenaPrimeiro)), id).toBe(false)
  })
  it('#868: todas as 10 fichas de Xi\'an possuem jeitoDeEnsinar preenchido, distinto e refletido no prompt estável', () => {
    const jeitos = Object.values(F).map(f => (f.jeitoDeEnsinar ?? '').trim())
    for (const f of Object.values(F)) {
      expect(f.jeitoDeEnsinar?.trim().length ?? 0, f.id).toBeGreaterThan(20)
      expect(sistemaEstavel(f), f.id).toContain(`Jeito de ensinar: ${f.jeitoDeEnsinar}`)
    }
    expect(new Set(jeitos).size).toBe(10)
  })
  it('campos completos; 7 campos de local e objetos com hanzi + pinyin com tom + português', () => {
    for (const id of TODOS_NOVOS) {
      const f = F[id]
      for (const k of ['quem', 'personalidade', 'jeitoDeFalar', 'humor', 'motivo'] as const) expect(f[k], `${id}.${k}`).toBeTruthy()
      for (const k of ['gostos', 'opinioes', 'relacoes', 'fatos', 'improvisavel', 'desconhece', 'curiosidades'] as const) expect(f[k].length, `${id}.${k}`).toBeGreaterThan(0)
      expect(f.rotina.manha && f.rotina.tarde && f.rotina.noite, id).toBeTruthy()
      expect(f.objetos.length, id).toBeGreaterThanOrEqual(3)
      expect(f.objetos.length, id).toBeLessThanOrEqual(4)
      for (const o of f.objetos) {
        expect(o.orig, `${id}: ${o.orig}`).toMatch(/^[一-鿿]{2,3}$/u)
        expect(o.rom, `${id}: ${o.orig}`).toMatch(TOM)
        expect(o.pt && o.nota, `${id}: ${o.orig}`).toBeTruthy()
      }
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) {
        expect(falas.length, id).toBeGreaterThan(0)
        for (const x of falas) { expect(x.orig, id).toMatch(HANZI); expect(x.rom, id).toBeTruthy(); expect(x.pt, id).toBeTruthy() }
      }
    }
  })
  it('oferece: só o Lǎo Mǎ vende paomo por 300; os 5 novos nunca vendem e rpg.ts não ganhou itens', () => {
    const ofertas = Object.values(F).flatMap(f => (f.oferece ?? []).map(o => [f.id, o.item, o.preco]))
    expect(ofertas).toEqual([['laoma', 'paomo', 300]])
    for (const id of TODOS_NOVOS) expect(F[id].oferece, id).toBeUndefined()
    for (const x of ['roujiamo', 'liangpi', 'piying', 'yaodian', 'ganmaoyao', 'recha']) expect(rpg.items.some(i => i.id === x), x).toBe(false)
  })
  it('o arquivo de fichas é só dado (pureza de src/content)', () => {
    expect(validateContentPurity('conversa/xian.ts', readFileSync(join(process.cwd(), 'src/content/conversa/xian.ts'), 'utf8'))).toEqual([])
  })
})

describe("Xi'an: percurso zh", () => {
  it('zh-a1-01 na frente; novas unidades A1 com ordem crescente, 2 por morador novo, ids e fontes que existem', () => {
    const us = PERCURSO_ZH.unidades
    expect(us[0].id).toBe('zh-a1-01')
    expect(us.map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(us.every(u => u.nivel === 'A1' && u.lang === 'zh')).toBe(true)
    expect(us.slice(1).map(u => u.npc).sort()).toEqual(['hejie', 'hejie', 'laobai', 'laobai', 'laozhou', 'laozhou', 'xiaoyun', 'xiaoyun', 'yangayi', 'yangayi'])
    expect(new Set(us.map(u => u.id)).size).toBe(us.length)
    const citados = [...us.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(F).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !IDS.has(id))).toEqual([])
    const fontes = new Set(curriculoDe('zh')!.fontes.map(x => x.id))
    for (const u of us) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
  })
  it('todo objeto à vista dos 5 novos tem item zh.lex com a forma em hanzi', () => {
    for (const id of TODOS_NOVOS) for (const o of F[id].objetos) {
      const it = ITENS.find(i => i.id === `zh.lex.${o.orig}`)
      expect(it?.formas, `${id}: ${o.orig}`).toEqual([o.orig])
      expect(it?.fontes[0].fonte).toBe('jogo-xian')
    }
  })
})

describe("Xi'an: prompt estável em mandarim", () => {
  it(`versão ${REGRAS_VERSAO}; cada ficha estável, longa, mandarim, sem japonês, árabe, ienes nem dado dinâmico`, () => {
    expect(REGRAS_VERSAO).toMatch(/^conversa-\d{4}\.\d{2}\.\d{2}/)  // sem fixar o número: subir a versão é do motor
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(sistemaEstavel(f)).toBe(s)
      expect(s.length, f.id).toBeGreaterThan(2500)
      expect(s, f.id).toContain('aprende mandarim')
      expect(s, f.id).toContain('听不懂')
      expect(s, f.id).not.toMatch(/[぀-ヿ]/u) // sem kana
      expect(s, f.id).not.toMatch(/em japonês simples|わかりません|言ってみてください|wakarimasen|だんごを ください/)
      expect(s, f.id).not.toMatch(/[؀-ۿ]|árabe|ienes|Hora agora|visitas:/u)
    }
    expect(sistemaEstavel(F.laoma)).toContain('300 moedas do jogo')
    for (const id of TODOS_NOVOS) expect(sistemaEstavel(F[id]), id).not.toContain('Vende:')
  })
  it('Kyoto e Freiburg não mudam (japonês segue no padrão, alemão segue com as dicas dele)', () => {
    const k = sistemaEstavel(FICHAS_KYOTO.haruto)
    expect(k).toContain('wakarimasen')
    expect(k).toContain('em japonês simples')
    expect(k).toContain('言ってみてください')
    const d = sistemaEstavel(FICHAS_FREIBURG.hug)
    expect(d).toContain('Ich verstehe nicht')
    expect(d).not.toMatch(/听不懂|wakarimasen/)
  })
})

describe("Xi'an: casar o que o jogador escreveu (hanzi e pinyin)", () => {
  it('objetos das 3 fichas casam em hanzi, em pinyin junto e separado, com e sem tom', () => {
    const casos: [string, string][] = [
      ['我要一个肉夹馍', 'zh.lex.肉夹馍'], ['roujiamo', 'zh.lex.肉夹馍'], ['rou jia mo', 'zh.lex.肉夹馍'],
      ['liangpi', 'zh.lex.凉皮'], ['liáng pí', 'zh.lex.凉皮'], ['niu rou', 'zh.lex.牛肉'], ['不要辣子', 'zh.lex.辣子'], ['la zi', 'zh.lex.辣子'],
      ['鼓楼在哪儿', 'zh.lex.鼓楼'], ['gulou zai nar', 'zh.lex.鼓楼'], ['gu lou', 'zh.lex.鼓楼'], ['shouji', 'zh.lex.手机'], ['er wei ma', 'zh.lex.二维码'],
      ['di tu', 'zh.lex.地图'], ['dìtú', 'zh.lex.地图'], ['piying', 'zh.lex.皮影'], ['niupi', 'zh.lex.牛皮'], ['ke dao', 'zh.lex.刻刀'], ['qingzhensi', 'zh.lex.清真寺'],
      // #519: objetos do Lǎo Zhōu e da Hé Jiě
      ['大鼓在哪儿', 'zh.lex.大鼓'], ['da gu', 'zh.lex.大鼓'], ['dàgǔ', 'zh.lex.大鼓'], ['re cha', 'zh.lex.热茶'], ['多喝热茶', 'zh.lex.热茶'],
      ['weijin', 'zh.lex.围巾'], ['wéi jīn', 'zh.lex.围巾'], ['zhonglou', 'zh.lex.钟楼'], ['zhōng lóu', 'zh.lex.钟楼'],
      ['yaodian', 'zh.lex.药店'], ['yào diàn', 'zh.lex.药店'], ['reshui', 'zh.lex.热水'], ['re shui', 'zh.lex.热水'],
      ['ganmaoyao', 'zh.lex.感冒药'], ['gǎn mào yào', 'zh.lex.感冒药'], ['tiwenji', 'zh.lex.体温计'], ['tǐ wēn jì', 'zh.lex.体温计'],
    ]
    for (const [txt, id] of casos) expect(acharItens('zh', ITENS, txt), txt).toContain(id)
    expect(acharItens('zh', ITENS, '肉夹馍多少钱？')).toEqual(expect.arrayContaining(['zh.lex.肉夹馍', 'zh.can.perguntar-preco', 'zh.can.comer-comida-de-xian']))
  })
  it('português não casa léxico chinês (sem falso positivo por pedaço de palavra)', () => {
    for (const txt of ['o mapa do Brasil é grande', 'a torre fica longe', 'eu gosto de gulodices', 'ditudo bem', 'quero pimenta e carne de boi', 'o celular quebrou',
      // #519: os nomes em português dos objetos novos não casam o léxico chinês
      'o tambor grande fica na praça', 'quero um chá quente', 'o cachecol é de lã', 'a torre do sino é antiga',
      'a farmácia fecha às seis', 'beba água quente', 'o remédio para resfriado acabou', 'o termômetro quebrou']) {
      expect(acharItens('zh', ITENS, txt).filter(id => id.startsWith('zh.lex.')), txt).toEqual([])
    }
  })
})

describe("Xi'an: modo local (sem API) em hanzi e pinyin", () => {
  it('saudação em hanzi e pinyin (你好, 您好, 早上好, nihao, ninhao, zaoshanghao)', () => {
    for (const id of Object.keys(F)) for (const t of ['你好', '您好！', '早上好', 'ni hao', 'Nǐ hǎo', 'ninhao', 'zao shang hao']) {
      const r = local(id, t)
      expect(r.sentido, `${id}: ${t}`).toBe('cumprimentou')
      expect(F[id].local.saudacao, `${id}: ${t}`).toContainEqual(r.fala[0])
    }
  })
  it('obrigado, despedida e não entendi em hanzi e pinyin', () => {
    for (const id of TODOS_NOVOS) {
      for (const t of ['谢谢', 'xiexie', 'xiè xie']) expect(local(id, t).fala[0], `${id}: ${t}`).toEqual(F[id].local.obrigado[0])
      for (const t of ['再见', 'zaijian', 'zài jiàn']) {
        const r = local(id, t)
        expect(r.acao, `${id}: ${t}`).toBe('despedir')
        expect(r.fala[0]).toEqual(F[id].local.despedida[0])
      }
      for (const t of ['听不懂', '慢慢说', '请再说一次', 'ting bu dong', 'manman shuo', 'zai shuo yi ci']) expect(local(id, t).sentido, `${id}: ${t}`).toBe('não entendeu')
    }
  })
  it('guarda o nome: 我叫… e wo jiao … (com e sem tom)', () => {
    for (const id of TODOS_NOVOS) for (const t of ['我叫卡伊奥', 'wo jiao Caio', 'Wǒ jiào Caio']) {
      const r = local(id, t)
      expect(r.sentido, `${id}: ${t}`).toBe('disse o nome')
      expect(r.lembrar[0].texto).toMatch(/o jogador se chama (卡伊奥|Caio)$/)
    }
  })
  it('cada objeto das 5 fichas: perguntado em hanzi, em pinyin ou em português, ensina o objeto certo em qualquer turno', () => {
    for (const id of TODOS_NOVOS) for (const o of F[id].objetos) for (const turno of [0, 1, 2, 3]) {
      for (const t of [`${o.orig}是什么？`, `${o.rom} shi shenme?`, `o que é ${o.pt}?`]) {
        const r = local(id, t, turno)
        expect(r.assunto, `${id}: ${t}`).toBe(o.pt)
        expect(r.fala[0]).toEqual({ orig: `这是${o.orig}。`, rom: `Zhè shì ${o.rom}.`, pt: `Isto é ${o.pt}.` })
        expect(r.acao).toBe('nenhuma')
      }
    }
    expect(local('xiaoyun', 'zhe shi shenme?').sentido).toMatch(/^perguntou sobre/)
  })
  it('pinyin só vale em mandarim: Kyoto, Freiburg e Cairo não reconhecem "xiexie"/"zaijian"/"nihao"', () => {
    const outras = [FICHAS.kyoto.haruto, FICHAS_FREIBURG.hug, Object.values(FICHAS.cairo)[0]]
    for (const f of outras) for (const t of ['xiexie', 'zaijian', 'nihao', 'tingbudong']) {
      const r = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: t, turno: 0, sugestoes: [], itens: curriculoDe(f.lang)!.itens })
      expect(['agradeceu', 'despedida', 'cumprimentou', 'não entendeu'], `${f.id}: ${t}`).not.toContain(r.sentido)
    }
    // E o que já funcionava continua: Kyoto em romaji, Freiburg em alemão.
    expect(respostaLocal({ ficha: FICHAS.kyoto.haruto, memoria: memoriaVazia(), entrada: 'arigatou', turno: 0, sugestoes: [], itens: curriculoDe('ja')!.itens }).sentido).toBe('agradeceu')
    expect(respostaLocal({ ficha: FICHAS_FREIBURG.hug, memoria: memoriaVazia(), entrada: 'Danke!', turno: 0, sugestoes: [], itens: curriculoDe('de')!.itens }).sentido).toBe('agradeceu')
  })
  it('Lǎo Mǎ vende paomo no modo local ao pedir citando o item (hanzi e pinyin); negação, pergunta e os 5 novos não propõem venda', () => {
    // #823: pedir citando o item (com ou sem classificador, com ou sem cortesia) vende; antes, citar 泡馍 ensinava o objeto.
    for (const t of ['我要这个', '我要一碗泡馍', '我要泡馍', '来一个泡馍', '来一碗泡馍', '一碗泡馍', 'wo yao zhege', 'wo yao yi wan paomo', 'wǒ yào yì wǎn pàomó', '我要一碗泡馍，谢谢']) {
      const r = local('laoma', t)
      expect(r.acao, t).toBe('oferecer_item')
      expect(r.item, t).toBe('paomo')
    }
    for (const t of ['不要辣的', '不要辣子', '泡馍是什么？', '泡馍多少钱？'])
      expect(local('laoma', t).acao, t).not.toBe('oferecer_item')
    // pergunta ensina o objeto, não vende
    expect(local('laoma', '泡馍是什么？').fala[0].orig).toBe('这是泡馍。')
    for (const id of TODOS_NOVOS) for (const t of ['我要肉夹馍', '我要一个皮影', 'wo yao liangpi']) expect(local(id, t).acao, `${id}: ${t}`).not.toBe('oferecer_item')
    // #519: nem o remédio nem o chá viram venda pelo motor (não existem em rpg.ts)
    for (const t of ['我要药', '我要感冒药', 'wo yao yao', '我要热茶']) {
      expect(local('hejie', t).acao, `hejie: ${t}`).not.toBe('oferecer_item')
      expect(local('laozhou', t).acao, `laozhou: ${t}`).not.toBe('oferecer_item')
    }
  })
})

describe("Xi'an: turno completo (motor + memória + evidência)", () => {
  it('abrir sem API: a saudação vem em mandarim, de cada um dos 6', async () => {
    for (const id of Object.keys(F)) {
      const r = await processarTurno(partidaVazia(), ped(`t-xa-abr-${id}`, '', { npc: id }), deps())
      expect(F[id].local.saudacao, id).toContainEqual(r.resposta.fala[0])
    }
  })
  it('Lǎo Bái: 肉夹馍多少钱？ gera evidência zh.* do jogador e fica na memória; sem venda', async () => {
    const p = partidaVazia()
    await processarTurno(p, ped('t-xa-lb-01', ''), deps())
    const r = await processarTurno(p, ped('t-xa-lb-02', '肉夹馍多少钱？'), deps())
    expect(r.venda).toBeNull()
    const ids = r.evidencias.filter(e => e.iniciativa === 'jogador').map(e => e.item)
    expect(ids).toEqual(expect.arrayContaining(['zh.lex.肉夹馍', 'zh.can.perguntar-preco']))
    expect(r.evidencias.every(e => e.item.startsWith('zh.'))).toBe(true)
    const m = relacao(p, 'xian', 'laobai')
    expect(m.visitas).toBeGreaterThanOrEqual(1)
    expect(m.turnos).toBe(2)
  })
  it('Yáng Āyí e Xiǎo Yún: pinyin gera evidência; nome dito fica na memória', async () => {
    const p = partidaVazia()
    const a = await processarTurno(p, ped('t-xa-ya-01', 'piying hen hao kan', { npc: 'yangayi' }), deps())
    expect(a.evidencias.map(e => e.item)).toContain('zh.lex.皮影')
    await processarTurno(p, ped('t-xa-xy-01', '我叫卡伊奥', { npc: 'xiaoyun' }), deps())
    expect(JSON.stringify(relacao(p, 'xian', 'xiaoyun').lembrancas)).toContain('o jogador se chama 卡伊奥')
  })
  it('venda (#823): Lǎo Mǎ confirma paomo (300) citando o item no modo local e com API; recusas, saldo e os 5 outros devolvem null', async () => {
    const vende: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'paomo' }), m: metricaApi })
    const pedidos = ['我要这个', '我要一碗泡馍', '我要泡馍', '来一个泡馍', '来一碗泡馍', '一碗泡馍', 'wo yao zhege', 'wo yao yi wan paomo', 'wǒ yào yì wǎn pàomó', '我要一碗泡馍，谢谢']
    for (const [i, t] of pedidos.entries()) {
      const rLocal = await processarTurno(partidaVazia(), ped(`t-xa-lm-loc-${i}`, t, { npc: 'laoma' }), deps())
      expect(rLocal.venda, `local: ${t}`).toEqual({ item: 'paomo', preco: 300, pt: 'tigela de 羊肉泡馍' })
      const rApi = await processarTurno(partidaVazia(), ped(`t-xa-lm-api-${i}`, t, { npc: 'laoma' }), deps(vende))
      expect(rApi.venda, `api: ${t}`).toEqual({ item: 'paomo', preco: 300, pt: 'tigela de 羊肉泡馍' })
    }
    // recusas no modo local: negações e perguntas de objeto/preço nunca vendem
    for (const [i, t] of ['不要辣的', '不要辣子', '泡馍是什么？', '泡馍多少钱？'].entries()) {
      const rLocal = await processarTurno(partidaVazia(), ped(`t-xa-lm-rec-${i}`, t, { npc: 'laoma' }), deps())
      expect(rLocal.venda, `local recusa: ${t}`).toBeNull()
    }
    // mesmo se o modelo propuser venda, negações nunca passam no validarAcao (não trazem exige)
    for (const [i, t] of ['不要辣的', '不要辣子'].entries()) {
      const rApi = await processarTurno(partidaVazia(), ped(`t-xa-lm-rec-api-${i}`, t, { npc: 'laoma' }), deps(vende))
      expect(rApi.venda, `api recusa: ${t}`).toBeNull()
    }
    // falta de dinheiro (100 < 300): local e API
    const pobreLocal = await processarTurno(partidaVazia(), ped('t-xa-lm-pobre-loc', '我要一碗泡馍', { npc: 'laoma', dinheiro: 100 }), deps())
    expect(pobreLocal.venda).toBeNull()
    const pobreApi = await processarTurno(partidaVazia(), ped('t-xa-lm-pobre-api', '我要一碗泡馍', { npc: 'laoma', dinheiro: 100 }), deps(vende))
    expect(pobreApi.venda).toBeNull()
    // os 5 outros moradores recusam tanto no modo local quanto com o modelo propondo
    for (const id of TODOS_NOVOS) {
      const xLoc = await processarTurno(partidaVazia(), ped(`t-xa-nv-loc-${id}`, '我要一碗泡馍', { npc: id }), deps())
      expect(xLoc.venda, `local ${id}`).toBeNull()
      for (const item of ['paomo', 'roujiamo', 'piying']) {
        const prop: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item }), m: metricaApi })
        const x = await processarTurno(partidaVazia(), ped(`t-xa-nv-${id}-${item}`, '我要一碗泡馍', { npc: id }), deps(prop))
        expect(x.venda, `${id}/${item}`).toBeNull()
      }
    }
  })
  it('boatos: o que o jogador contou à Xiǎo Yún chega ao Lǎo Bái depois das 7h e à Yáng Āyí só depois das 16h; o privado não; Lǎo Mǎ não ouve', () => {
    const p = partidaVazia()
    const m = relacao(p, 'xian', 'xiaoyun')
    const seis = Date.UTC(2026, 11, 7, 6)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador é professor', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador está com saudade de casa', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: seis })
    const ouviu = (npc: string, hora: number, tJogo: number) => montarContexto(p, F[npc], ped(`t-${npc}-${hora}`, '你好', { npc, hora, tJogo }), deps()).lembrancas
    // Antes das 7h ninguém sabe.
    expect(ouviu('laobai', 6.5, seis + 1_800_000).some(l => l.tipo === 'ouviu')).toBe(false)
    const as10 = seis + 4 * 3_600_000
    expect(ouviu('laobai', 10, as10).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador é professor')).toBe(true)
    expect(ouviu('laobai', 10, as10).some(l => l.texto.includes('saudade'))).toBe(false)
    expect(ouviu('yangayi', 10, as10).some(l => l.tipo === 'ouviu')).toBe(false)
    const as17 = seis + 11 * 3_600_000
    expect(ouviu('yangayi', 17, as17).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador é professor')).toBe(true)
    expect(ouviu('yangayi', 17, as17).some(l => l.texto.includes('saudade'))).toBe(false)
    expect(ouviu('laoma', 17, as17).some(l => l.tipo === 'ouviu')).toBe(false)
  })
  it('irmãos: o que o jogador contou ao Lǎo Bái chega à Yáng Āyí no jantar das 19h, não antes', () => {
    const p = partidaVazia()
    const m = relacao(p, 'xian', 'laobai')
    const oito = Date.UTC(2026, 11, 7, 8)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador não come carne', importancia: 2, privada: false, quem: '', corrige: '' }] }), { t: 1, tJogo: oito })
    const ctx = (hora: number) => montarContexto(p, F.yangayi, ped(`t-ya-${hora}`, '你好', { npc: 'yangayi', hora, tJogo: oito + (hora - 8) * 3_600_000 }), deps()).lembrancas
    expect(ctx(18).some(l => l.texto === 'o jogador não come carne')).toBe(false)
    expect(ctx(20).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador não come carne')).toBe(true)
  })
  it('#519 boatos: o que o jogador contou ao Lǎo Zhōu chega à Hé Jiě depois das 11h (e vice-versa); o privado não; os 4 anteriores não ouvem', () => {
    const p = partidaVazia()
    const m = relacao(p, 'xian', 'laozhou')
    const dez = Date.UTC(2026, 11, 7, 10)
    aplicarMemoria(m, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador é estudante', importancia: 3, privada: false, quem: '', corrige: '' }, { tipo: 'contou', texto: 'o jogador está com saudade de casa', importancia: 3, privada: true, quem: '', corrige: '' }] }), { t: 1, tJogo: dez })
    const ouviu = (npc: string, hora: number, tJogo: number) => montarContexto(p, F[npc], ped(`t-519-${npc}-${hora}`, '你好', { npc, hora, tJogo }), deps()).lembrancas
    // Antes das 11h a Hé Jiě ainda não sabe.
    expect(ouviu('hejie', 10.5, dez + 1_800_000).some(l => l.tipo === 'ouviu')).toBe(false)
    const as12 = dez + 2 * 3_600_000
    expect(ouviu('hejie', 12, as12).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador é estudante')).toBe(true)
    expect(ouviu('hejie', 12, as12).some(l => l.texto.includes('saudade'))).toBe(false)
    // Os 4 primeiros não se encontram com os novos: não ouvem.
    for (const id of ['laoma', ...NOVOS]) expect(ouviu(id, 12, as12).some(l => l.tipo === 'ouviu'), id).toBe(false)
    // Direção reversa: o que o jogador contou à Hé Jiě chega ao Lǎo Zhōu depois das 11h.
    const m2 = relacao(p, 'xian', 'hejie')
    aplicarMemoria(m2, resp({ lembrar: [{ tipo: 'contou', texto: 'o jogador toma remédio', importancia: 3, privada: false, quem: '', corrige: '' }] }), { t: 2, tJogo: dez })
    expect(ouviu('laozhou', 12, as12).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador toma remédio')).toBe(true)
    expect(ouviu('laozhou', 10.5, dez + 1_800_000).some(l => l.tipo === 'ouviu' && l.texto === 'o jogador toma remédio')).toBe(false)
  })
  it('#519 gatilho: os 4 primeiros são de nó único (substituiCena true); Lǎo Zhōu e Hé Jiě têm capítulos (false)', () => {
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 }, rpg)
    for (const id of ['laoma', ...NOVOS]) expect(substituiCena(g, id), id).toBe(true)
    for (const id of NOVOS_519) expect(substituiCena(g, id), id).toBe(false)
  })
  it('#519 moradorParaConversaLivre: a conversa livre não engole a cena base nem o capítulo do fio meitian (Lǎo Zhōu)', () => {
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 }, rpg)
    const n = xian.npcs.find(x => x.id === 'laozhou')!
    const temFicha = (id: string) => Boolean(F[id])
    g.state.player = { x: n.at.x + 1, z: n.at.z }
    // cena base (laozhou_gulou) pendente: a conversa livre não abre
    expect(capituloAtual(g.state, n)?.node).toBe('laozhou_gulou')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // cena base feita, capítulo do fio ainda não destravou: abre
    g.state.flags.push('laozhou:gulou')
    expect(capituloAtual(g.state, n)).toBeNull()
    expect(moradorParaConversaLivre(g, temFicha)).toBe('laozhou')
    // capítulo do fio meitian pendente (laozhou_meitian): não engole
    g.state.flags.push('meitian:aqiang')
    expect(capituloAtual(g.state, n)?.node).toBe('laozhou_meitian')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    // capítulo concluído: abre de novo
    g.state.flags.push('meitian:laozhou')
    expect(moradorParaConversaLivre(g, temFicha)).toBe('laozhou')
    // acabou de fechar: não reabre até se afastar
    g.state.closedNear = 'laozhou'
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
  })
  it('#519 moradorParaConversaLivre: o mesmo vale para a Hé Jiě (hejie_yaodian e hejie_meitian)', () => {
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 }, rpg)
    const n = xian.npcs.find(x => x.id === 'hejie')!
    const temFicha = (id: string) => Boolean(F[id])
    g.state.player = { x: n.at.x + 1, z: n.at.z }
    expect(capituloAtual(g.state, n)?.node).toBe('hejie_yaodian')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    g.state.flags.push('hejie:yaodian')
    expect(capituloAtual(g.state, n)).toBeNull()
    expect(moradorParaConversaLivre(g, temFicha)).toBe('hejie')
    g.state.flags.push('meitian:laozhou')
    expect(capituloAtual(g.state, n)?.node).toBe('hejie_meitian')
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
    g.state.flags.push('meitian:hejie')
    expect(moradorParaConversaLivre(g, temFicha)).toBe('hejie')
    g.state.closedNear = 'hejie'
    expect(moradorParaConversaLivre(g, temFicha)).toBeNull()
  })
})

// #469 (revisão adversarial): o percurso tinha alvos de gramática que o motor não casa em hanzi
// (叫, 不, 多少, 什么, 旁边 são partículas curtas, abaixo do piso de evidência). zh-a1-02 e zh-a1-05
// nunca concluíam; 04/06/07 só em pinyin. Correção: gramática fica em `can` (ensino), alvos só com
// itens casáveis em hanzi E pinyin; localizar-coisas ganhou formas nativas de 3 caracteres.
describe("Xi'an: percurso avançável em hanzi e pinyin (#469)", () => {
  const FRASE: Record<string, [string, string]> = {
    'zh.can.apresentar-se': ['我叫卡伊奥，我是巴西人', 'wo jiao Caio wo shi Baxi ren'],
    'zh.lex.鼓楼': ['鼓楼在哪儿', 'gulou zai nar'],
    'zh.can.pagar-com-celular': ['可以扫码吗', 'keyi saoma ma'],
    'zh.lex.手机': ['我的手机', 'wo de shouji'],
    'zh.lex.二维码': ['二维码', 'erweima'],
    'zh.can.perguntar-preco': ['肉夹馍多少钱', 'roujiamo duoshao qian'],
    'zh.lex.肉夹馍': ['肉夹馍', 'roujiamo'],
    'zh.lex.凉皮': ['凉皮', 'liangpi'],
    'zh.can.dizer-restricao-alimentar': ['不要辣的', 'bu yao la de'],
    'zh.can.pedir-a-conta': ['打包', 'dabao'],
    'zh.lex.辣子': ['辣子', 'lazi'],
    'zh.can.falar-do-trabalho': ['我是医生', 'wo shi yisheng'],
    'zh.can.falar-de-gostos': ['我喜欢皮影', 'wo xihuan piying'],
    'zh.lex.皮影': ['皮影', 'piying'],
    'zh.can.localizar-coisas': ['清真寺在旁边', 'qingzhensi zai pangbian'],
    'zh.lex.清真寺': ['清真寺', 'qingzhensi'],
    'zh.lex.牛皮': ['牛皮', 'niupi'],
    // #519: alvos das unidades do Lǎo Zhōu e da Hé Jiě
    'zh.can.dizer-as-horas': ['现在几点', 'xianzai ji dian'],
    'zh.can.contar-a-rotina': ['我七点起床，每天', 'wo qi dian qichuang meitian'],
    'zh.lex.大鼓': ['大鼓', 'da gu'],
    'zh.can.falar-do-tempo': ['今天很冷', 'jintian hen leng'],
    'zh.lex.热茶': ['热茶', 're cha'],
    'zh.lex.围巾': ['围巾', 'weijin'],
    'zh.can.explicar-sintomas': ['我头疼', 'wo tou teng'],
    'zh.lex.药店': ['药店', 'yaodian'],
    'zh.lex.体温计': ['体温计', 'tiwenji'],
    'zh.can.comprar-remedio': ['一天三次', 'yi tian san ci'],
    'zh.lex.热水': ['热水', 'reshui'],
    'zh.lex.感冒药': ['感冒药', 'ganmaoyao'],
  }
  const alimenta = (reg: ReturnType<typeof registroVazio>, frases: string[], npc: string) => {
    for (const f of frases) for (const id of acharItens('zh', ITENS, f))
      reg.evidencias.push({ item: id, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: 'conversa:x', npc, modo: 'autonoma', trecho: f, conversa: '' })
  }
  it('todo alvo das unidades novas casa em hanzi E em pinyin (nenhum alvo incasável que trave o percurso)', () => {
    for (const u of UNIDADES_ZH.slice(1)) for (const a of u.alvos) {
      const fr = FRASE[a]
      expect(fr, `frase realista para ${a}`).toBeTruthy()
      expect(acharItens('zh', ITENS, fr[0]), `${a} hanzi(${fr[0]})`).toContain(a)
      expect(acharItens('zh', ITENS, fr[1]), `${a} pinyin(${fr[1]})`).toContain(a)
    }
  })
  it('gramática curta fica em can (ensino), nunca em alvos (evidência); partículas curtas não casam sozinhas', () => {
    for (const u of UNIDADES_ZH.slice(1)) expect(u.alvos.filter(a => a.includes('.gram.')), `${u.id} alvos`).toEqual([])
    expect(UNIDADES_ZH.find(u => u.id === 'zh-a1-02')!.can).toContain('zh.gram.jiao-nome')
    expect(UNIDADES_ZH.find(u => u.id === 'zh-a1-05')!.can).toContain('zh.gram.bu-negacao')
    expect(UNIDADES_ZH.find(u => u.id === 'zh-a1-07')!.can).toContain('zh.gram.localizadores')
    // o piso do motor exclui partículas curtas: por isso não podem ser alvo de evidência
    expect(acharItens('zh', ITENS, '我叫卡伊奥')).not.toContain('zh.gram.jiao-nome')
    expect(acharItens('zh', ITENS, '不要辣的')).not.toContain('zh.gram.bu-negacao')
  })
  it('unidadeAtual começa em zh-a1-01 e avança até o fim com frases hanzi realistas (não trava)', () => {
    const reg = registroVazio()
    const HANZI: Record<string, string[]> = {
      'zh-a1-01': ['你好', '来一个泡馍'],
      'zh-a1-02': ['我叫卡伊奥，我是巴西人', '鼓楼在哪儿'],
      'zh-a1-03': ['可以扫码吗', '我的手机', '二维码'],
      'zh-a1-04': ['肉夹馍多少钱', '凉皮'],
      'zh-a1-05': ['不要辣的', '打包', '辣子'],
      'zh-a1-06': ['我是医生', '我喜欢皮影', '皮影'],
      'zh-a1-07': ['清真寺在旁边', '牛皮', '清真寺'],
      'zh-a1-08': ['现在几点', '我七点起床，每天', '大鼓'],
      'zh-a1-09': ['今天很冷', '热茶', '围巾'],
      'zh-a1-10': ['我头疼', '药店', '体温计'],
      'zh-a1-11': ['一天三次', '热水', '感冒药'],
    }
    expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')?.id).toBe('zh-a1-01')
    for (const u of UNIDADES_ZH) {
      expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')?.id, `foco antes de ${u.id}`).toBe(u.id)
      alimenta(reg, HANZI[u.id], u.npc)
    }
    expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')).toBeNull()
  })
  it('unidadeAtual avança também com pinyin realista sem tom (não trava)', () => {
    const reg = registroVazio()
    const PINYIN: Record<string, string[]> = {
      'zh-a1-01': ['ni hao', 'lai yige paomo'],
      'zh-a1-02': ['wo jiao Caio wo shi Baxi ren', 'gulou zai nar'],
      'zh-a1-03': ['keyi saoma ma', 'wo de shouji', 'erweima'],
      'zh-a1-04': ['roujiamo duoshao qian', 'liangpi'],
      'zh-a1-05': ['bu yao la de', 'dabao', 'lazi'],
      'zh-a1-06': ['wo shi yisheng', 'wo xihuan piying', 'piying'],
      'zh-a1-07': ['qingzhensi zai pangbian', 'niupi', 'qingzhensi'],
      'zh-a1-08': ['xianzai ji dian', 'wo qi dian qichuang meitian', 'da gu'],
      'zh-a1-09': ['jintian hen leng', 're cha', 'weijin'],
      'zh-a1-10': ['wo tou teng', 'yaodian', 'tiwenji'],
      'zh-a1-11': ['yi tian san ci', 'reshui', 'ganmaoyao'],
    }
    for (const u of UNIDADES_ZH) {
      expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')?.id, `foco antes de ${u.id}`).toBe(u.id)
      alimenta(reg, PINYIN[u.id], u.npc)
    }
    expect(unidadeAtual(PERCURSO_ZH, reg, 'A1')).toBeNull()
  })
  it('localizar-coisas casa em hanzi (在旁边/在对面/在里面) e em pinyin', () => {
    for (const t of ['清真寺在旁边', '大的在对面', '省心楼在里面', 'qingzhensi zai pangbian', 'da de zai duimian', 'shengxinlou zai limian'])
      expect(acharItens('zh', ITENS, t), t).toContain('zh.can.localizar-coisas')
  })
})

describe("Xi'an: pinyin e nome (#469)", () => {
  it('清真寺 romanização separa as 3 sílabas (qīng zhēn sì), não o híbrido qīngzhēn sì', () => {
    const it = curriculoDe('zh')!.itens.find(i => i.id === 'zh.lex.清真寺')!
    expect(it.romanizacao).toEqual(['qīngzhēnsì', 'qīng zhēn sì'])
    expect(it.romanizacao![1].trim().split(/\s+/)).toHaveLength(3)
  })
  it('Lǎo Bái: 嗯 de concordância com 4º tom (Ǹg.), não 2º tom de dúvida (Ńg.)', () => {
    expect(F.laobai.local.outro[0].orig).toBe('嗯。')
    expect(F.laobai.local.outro[0].rom).toBe('Ǹg.')
  })
  it('nome em pinyin com número de tom (wo3 jiao4 Caio), sem tom, com marca e em hanzi', () => {
    for (const id of Object.keys(F)) for (const t of ['wo3 jiao4 Caio', 'wo jiao Caio', 'Wǒ jiào Caio', '我叫Caio']) {
      const r = local(id, t)
      expect(r.sentido, `${id}: ${t}`).toBe('disse o nome')
      expect(r.lembrar[0].texto, `${id}: ${t}`).toMatch(/o jogador se chama Caio$/)
    }
  })
})
