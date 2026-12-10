// Xi'an · Beiyuanmen (#1017 + #1027): 10/10 fichas ricas na conversa livre (laoma, xiaoyun, laobai, yangayi, laozhou,
// hejie, liushifu, aqiang, fangli, sujing).
// Determinístico, sem navegador e sem API paga: valida faltasFichaRica, metas (conversa === 10/10), ids do currículo zh,
// qualidade linguística (hanzi simplificado + pinyin com tom e pontuação espelhada), fluxo completo no motor local,
// Caderno/prática e preservação do conteúdo existente.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN as F, LAO_MA, PERCURSO_ZH, UNIDADES_ZH } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { world } from '../../content/world.ts'
import { xian } from '../../content/xian.ts'
import { medir, metaDaCidade, reguaRicaAtiva } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { avaliarOportunidades, contemFrase, idVariante } from './adaptacao.ts'
import { linhasDeObjetivos } from './consulta.ts'
import { faltasFichaRica, fichaRica } from './ficha-rica.ts'
import { situacoesPara } from './fontes.ts'
import { acharItens } from './motor.ts'
import type { PedidoTurno } from './tipos.ts'
import { partidaVazia, processarTurno } from './turno.ts'

const ITENS = curriculoDe('zh')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const LOTE_1 = ['laoma', 'xiaoyun', 'laobai', 'yangayi', 'laozhou'] as const
const LOTE_2 = ['hejie', 'liushifu', 'aqiang', 'fangli', 'sujing'] as const
const TODOS_10 = [...LOTE_1, ...LOTE_2] as const
const GENEROS: Record<(typeof TODOS_10)[number], 'f' | 'm'> = {
  laoma: 'm', xiaoyun: 'f', laobai: 'm', yangayi: 'f', laozhou: 'm',
  hejie: 'f', liushifu: 'm', aqiang: 'm', fangli: 'f', sujing: 'f',
}
const T0 = Date.UTC(2026, 11, 9, 9)
const DIA = 86_400_000
const deps = (agora: number) => ({ fichas: F, percurso: PERCURSO_ZH, itens: ITENS, agora, modelo: async () => null })
const ped = (turno: string, npc: string, entrada: string): PedidoTurno => ({
  turno, cidade: 'xian', npc, entrada, nivel: 'A1', hora: 10, tJogo: T0, dinheiro: 1000,
  missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [],
})

const HANZI = /[一-鿿]/u
const TOM = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/u
const TRAD = /[們這個麼來會說請謝見點兒熱藥體溫計鐘樓圍頭喫飯後塊錢藥幾氣風聽說樣]/u
const KANA_AR = /[぀-ヿ؀-ۿ]/u
const FIM_MAP: Record<string, string> = { '。': '.', '！': '!', '？': '?' }
const fimEspelhado = (s: string) => FIM_MAP[s.trim().slice(-1)] ?? s.trim().slice(-1)

const FRASES_EXPRESSAO: Record<string, [string, string]> = {
  'zh.can.pedir-comida': ['我要一碗泡馍', 'wo yao yi wan paomo'],
  'zh.lex.辣子': ['加点儿辣子', 'jia dianr la zi'],
  'zh.can.perguntar-caminho': ['鼓楼在哪儿？', 'gulou zai nar?'],
  'zh.lex.鼓楼': ['鼓楼', 'gu lou'],
  'zh.lex.地图': ['看地图', 'kan di tu'],
  'zh.can.dizer-restricao-alimentar': ['不要辣的', 'bu yao la de'],
  'zh.can.localizar-coisas': ['清真寺在旁边', 'qingzhensi zai pangbian'],
  'zh.lex.清真寺': ['清真寺', 'qing zhen si'],
  'zh.can.dizer-as-horas': ['三点半', 'san dian ban'],
  'zh.lex.大鼓': ['大鼓', 'da gu'],
  'zh.can.explicar-sintomas': ['我头疼', 'wo tou teng'],
  'zh.lex.感冒药': ['感冒药', 'ganmaoyao'],
  'zh.can.pegar-taxi-ou-metro': ['师傅，去大雁塔', 'shifu qu Dayanta'],
  'zh.lex.钟楼': ['钟楼', 'zhong lou'],
  'zh.can.dizer-o-que-sabe-fazer': ['我不会打鼓', 'wo bu hui da gu'],
  'zh.can.pedir-conserto': ['我的手机坏了', 'wo de shouji huai le'],
  'zh.lex.手机': ['手机', 'shou ji'],
  'zh.can.descrever-onde-mora': ['我住在鼓楼附近', 'wo zhu zai gulou fujin'],
}

const FLUXO_NPC: Record<(typeof TODOS_10)[number], { respostaAlvo: string; itemEsperado: string; alternativa: string }> = {
  laoma: { respostaAlvo: '我要一碗泡馍', itemEsperado: 'zh.can.pedir-comida', alternativa: '请给我一碗。' },
  xiaoyun: { respostaAlvo: '鼓楼在哪儿？', itemEsperado: 'zh.can.perguntar-caminho', alternativa: '请问，老马的店近吗？' },
  laobai: { respostaAlvo: '不要辣的', itemEsperado: 'zh.can.dizer-restricao-alimentar', alternativa: '我不吃辣。' },
  yangayi: { respostaAlvo: '清真寺在旁边', itemEsperado: 'zh.can.localizar-coisas', alternativa: '就在前面。' },
  laozhou: { respostaAlvo: '三点半', itemEsperado: 'zh.can.dizer-as-horas', alternativa: '快五点了。' },
  hejie: { respostaAlvo: '我头疼', itemEsperado: 'zh.can.explicar-sintomas', alternativa: '我感冒了。' },
  liushifu: { respostaAlvo: '师傅，去大雁塔', itemEsperado: 'zh.can.pegar-taxi-ou-metro', alternativa: '我想去大雁塔。' },
  aqiang: { respostaAlvo: '我不会打鼓', itemEsperado: 'zh.can.dizer-o-que-sabe-fazer', alternativa: '我还没学过。' },
  fangli: { respostaAlvo: '我的手机坏了', itemEsperado: 'zh.can.pedir-conserto', alternativa: '屏幕不亮，请看一下。' },
  sujing: { respostaAlvo: '我住在鼓楼附近', itemEsperado: 'zh.can.descrever-onde-mora', alternativa: '对，在北院门。' },
}

describe("Xi'an (#1017 + #1027): 10/10 fichas ricas na conversa livre", () => {
  it('faltasFichaRica retorna [] nos 10 moradores e medir(xian) resulta exatamente em conversa === 10/10', () => {
    for (const id of TODOS_10) {
      expect(faltasFichaRica(F[id]), id).toEqual([])
      expect(fichaRica(F[id]), id).toBe(true)
      expect(F[id].genero, id).toBe(GENEROS[id])
    }
    expect(reguaRicaAtiva(F)).toBe(true)
    const d = world.cities.xian!
    const m = medir(d.map, d.content, F)
    expect(m.conversaRica).toBe(true)
    expect(m.conversa).toBe(10)
    expect(metaDaCidade(m).conversa).toBe(10)
    expect([...(m.nomes.conversa ?? [])].sort()).toEqual([...TODOS_10].sort())
  })

  it('oportunidades usam ids reais do currículo zh, zero zh.gram.* e toda expressão casa em hanzi e pinyin', () => {
    for (const id of TODOS_10) {
      const ops = F[id].oportunidades ?? []
      expect(ops.length, id).toBeGreaterThanOrEqual(1)
      for (const op of ops) {
        expect(op.objetivo, `${id} objetivo`).toMatch(/^zh\.can\./)
        expect(IDS.has(op.objetivo), `${id} objetivo existe`).toBe(true)
        expect(op.expressoes.length, `${id} expressoes`).toBeGreaterThanOrEqual(1)
        for (const expr of op.expressoes) {
          expect(IDS.has(expr), `${id} ${expr} existe`).toBe(true)
          expect(expr.includes('.gram.'), `${id} ${expr} não é gramática curta`).toBe(false)
          const [hz, py] = FRASES_EXPRESSAO[expr] ?? []
          expect(hz && py, `frase de teste para ${expr}`).toBeTruthy()
          expect(acharItens('zh', ITENS, hz), `${id} ${expr} hanzi(${hz})`).toContain(expr)
          expect(acharItens('zh', ITENS, py), `${id} ${expr} pinyin(${py})`).toContain(expr)
        }
        expect(op.alternativas.length, `${id} alternativas`).toBeGreaterThanOrEqual(1)
        for (const alt of op.alternativas) {
          expect(contemFrase('zh', alt.orig, alt.orig), `${id} alt casa`).toBe(true)
          const achadas = acharItens('zh', ITENS, alt.orig)
          for (const expr of op.expressoes) {
            expect(achadas, `${id} alternativa não credita expressão ${expr}`).not.toContain(expr)
          }
        }
      }
    }
  })

  it('qualidade linguística: hanzi simplificado, pinyin com tom e pontuação espelhada, pt preenchido e fechada não entrega o alvo', () => {
    const elenco = ['Lǎo Mǎ', 'Xiǎo Yún', 'Lǎo Bái', 'Yáng Āyí', 'Lǎo Zhōu', 'Hé Jiě', 'Liú Shīfu', 'Ā Qiáng', 'Fāng Lì', 'Sū Jìng']
    for (const id of TODOS_10) {
      for (const op of F[id].oportunidades ?? []) {
        expect(op.situacao.trim().length, `${id}.situacao`).toBeGreaterThan(5)
        expect(op.motivo.trim().length, `${id}.motivo`).toBeGreaterThan(10)
        expect(elenco.some(n => op.reencontro.includes(n)), `${id}.reencontro cita elenco`).toBe(true)
        const falas = [op.fechada, op.aberta, ...op.alternativas]
        for (const fala of falas) {
          expect(fala.orig, `${id}: ${fala.orig}`).toMatch(HANZI)
          expect(fala.orig, `${id}: ${fala.orig}`).not.toMatch(TRAD)
          expect(fala.orig, `${id}: ${fala.orig}`).not.toMatch(KANA_AR)
          expect(fala.rom, `${id}: ${fala.orig}`).toMatch(TOM)
          expect(fala.rom.trim().slice(-1), `${id}: pontuação espelhada em ${fala.orig}`).toBe(fimEspelhado(fala.orig))
          expect(fala.pt.trim().length, `${id}: pt de ${fala.orig}`).toBeGreaterThan(2)
        }
        // A pergunta fechada não entrega de bandeja o objetivo nem as expressões-alvo
        const naFechada = acharItens('zh', ITENS, op.fechada.orig)
        expect(naFechada, `${id} fechada não entrega objetivo`).not.toContain(op.objetivo)
        for (const expr of op.expressoes) {
          expect(naFechada, `${id} fechada não entrega ${expr}`).not.toContain(expr)
        }
      }
    }
  })

  it('motor local end-to-end: abertura traz saudação + fechada; alvo gera evidência autônoma; na volta usa aberta; alternativa vira variante x:zh:*', async () => {
    for (const id of TODOS_10) {
      const op = F[id].oportunidades![0]
      const { respostaAlvo, itemEsperado, alternativa } = FLUXO_NPC[id]

      // 1) Fluxo com expressão-alvo: abertura → fechada → resposta autônoma → volta com aberta
      const p1 = partidaVazia()
      const abre = await processarTurno(p1, ped(`t-1027-${id}-01`, id, ''), deps(T0))
      expect(F[id].local.saudacao, `${id} fala[0] é saudação`).toContainEqual(abre.resposta.fala[0])
      expect(abre.resposta.fala[1], `${id} fala[1] é fechada`).toEqual(op.fechada)

      const resp = await processarTurno(p1, ped(`t-1027-${id}-02`, id, respostaAlvo), deps(T0 + 60_000))
      const evAlvo = resp.evidencias.find(e => e.item === itemEsperado && e.iniciativa === 'jogador')
      expect(evAlvo, `${id} evidência autônoma`).toMatchObject({
        modo: 'autonoma',
        objetivo: op.objetivo,
        resolveu: true,
      })
      if (id === 'laoma') expect(resp.venda).toMatchObject({ item: 'paomo', preco: 300 })
      else expect(resp.venda, `${id} não vende`).toBeNull()

      const volta = await processarTurno(p1, ped(`t-1027-${id}-03`, id, ''), deps(T0 + 2 * DIA))
      expect(volta.resposta.fala.map(f => f.orig), `${id} na volta usa aberta`).toContain(op.aberta.orig)

      // 2) Fluxo com alternativa válida: resolve intenção como variante x:zh:* sem creditar expressões não usadas
      const p2 = partidaVazia()
      await processarTurno(p2, ped(`t-1027-${id}-alt-01`, id, ''), deps(T0))
      const av = avaliarOportunidades(F[id], alternativa, acharItens('zh', ITENS, alternativa))
      expect(av[0]?.alternativa?.orig, `${id} avaliarOportunidades`).toBe(alternativa)
      const respAlt = await processarTurno(p2, ped(`t-1027-${id}-alt-02`, id, alternativa), deps(T0 + 60_000))
      const varId = idVariante('zh', alternativa)
      expect(respAlt.evidencias.find(e => e.item === varId), `${id} variante ${varId}`).toMatchObject({
        modo: 'autonoma',
        objetivo: op.objetivo,
        resolveu: true,
      })
      for (const expr of op.expressoes) {
        if (expr === op.objetivo) continue
        expect(respAlt.evidencias.some(e => e.item === expr && e.iniciativa === 'jogador'), `${id} não credita ${expr}`).toBe(false)
      }
    }
  })

  it('Caderno expõe as 10 situações e situacoesPara oferece cada oportunidade para prática', async () => {
    const p = partidaVazia()
    for (const id of TODOS_10) {
      await processarTurno(p, ped(`t-1027-cad-${id}-01`, id, ''), deps(T0))
      await processarTurno(p, ped(`t-1027-cad-${id}-02`, id, FLUXO_NPC[id].respostaAlvo), deps(T0 + 60_000))
    }
    const linhas = linhasDeObjetivos(p.registro.indice!.zh, ITENS, { lang: 'zh', fichas: F, city: xian })
    for (const id of TODOS_10) {
      const op = F[id].oportunidades![0]
      const linha = linhas.find(l => l.chaveId === `op:${id}:${op.objetivo}`)
      expect(linha, `Caderno ${id}`).toMatchObject({
        rotulo: op.situacao,
        npc: id,
        objetivo: op.objetivo,
      })
      expect(['recuperacao', 'reutilizacao'], `Caderno grau ${id}`).toContain(linha?.grau)
      const alvo = ITENS.find(i => i.id === op.objetivo)!
      const sits = situacoesPara(alvo, { lang: 'zh', city: xian, nivel: 'A1', fichas: F, nomeIdioma: 'mandarim' })
      expect(sits.find(s => s.tipo === 'oportunidade' && s.npc === id), `situacoesPara ${id}`).toMatchObject({
        id: `op:${id}:${op.objetivo}`,
        deixa: op.fechada,
      })
    }
  })

  it('pureza de dados e preservação do que já existia (21 zh.lex, 11 UNIDADES_ZH, encontros e oferece)', () => {
    expect(validateContentPurity('conversa/xian.ts', readFileSync(join(process.cwd(), 'src/content/conversa/xian.ts'), 'utf8'))).toEqual([])
    expect(ITENS.filter(i => i.id.startsWith('zh.lex.'))).toHaveLength(21)
    expect(curriculoDe('zh')!.versao).toBe('zh-2026.12.5')
    expect(UNIDADES_ZH).toHaveLength(11)
    expect(LAO_MA.encontros).toEqual([])
    expect(LAO_MA.oferece).toEqual([{ item: 'paomo', preco: 300, pt: 'tigela de 羊肉泡馍', exige: ['zh.can.pedir-comida', 'zh.lex.泡馍'] }])
    for (const id of TODOS_10.filter(x => x !== 'laoma')) expect(F[id].oferece, id).toBeUndefined()
  })
})
