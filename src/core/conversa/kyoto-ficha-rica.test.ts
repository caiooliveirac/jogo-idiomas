// Kyoto · rua do templo (#1016 lote 1: 0 → 5; #1028 lote 2: 5 → 10; #1036 lote 3: 10 → 15; #1041 lote 4: 15 → 18 de 18).
// Cobre Haruto, Tanaka-san, Fumiko, Kazuo-san, Kōsei, Mei, Sakura, Yūki, Daiki, Ren, Aoi, Sora, Sota, Naoko, Sato-san, Kenji, Yamada-san e Mika:
// régua `faltasFichaRica`, integridade curricular das `oportunidades`, fluxo real do motor (fechada → resolvida → aberta,
// e variante x:ja:* por alternativa) e regressões de venda e tamanho do contexto curto.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS_KYOTO, MEI, PERCURSO_JA, TANAKA } from '../../content/conversa/kyoto.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { kyoto } from '../../content/kyoto.ts'
import { kyotoMapa } from '../../content/kyoto-mapa.ts'
import { medir, reguaRicaAtiva } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { adaptacaoPara, avaliarOportunidades, idVariante } from './adaptacao.ts'
import { faltasFichaRica, fichaRica } from './ficha-rica.ts'
import { respostaLocal } from './local.ts'
import { acharItens, memoriaVazia } from './motor.ts'
import { contextoCurto } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, type Modelo } from './turno.ts'

const ITENS = curriculoDe('ja')!.itens
const POR_ID = new Map(ITENS.map(i => [i.id, i]))
const LOTE_1 = ['haruto', 'tanaka', 'fumiko', 'kazuo', 'kosei'] as const
const LOTE_2 = ['mei', 'sakura', 'yuki', 'daiki', 'ren'] as const
const LOTE_3 = ['aoi', 'sora', 'sota', 'naoko', 'sato'] as const
const LOTE_4 = ['kenji', 'yamada', 'mika'] as const
const DEZOITO = [...LOTE_1, ...LOTE_2, ...LOTE_3, ...LOTE_4] as const
const ROMAJI_PROIBIDO = /\b(douzo|sou desu|mou|arigatou|ohayou|kouhii|youkoso|ryokou|dougu|nichiyoubi|doyoubi|daijoubu|ikimashou|kyou|shishou|koubou|boud[ou]|boodo|oosaka|kyouto|otousan|hitsuyou)\b/i

const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({
  fichas: FICHAS_KYOTO,
  percurso: PERCURSO_JA,
  itens: ITENS,
  agora,
  modelo,
})
const ped = (turno: string, npc: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({
  turno,
  cidade: 'kyoto',
  npc,
  entrada,
  nivel: 'A1',
  hora: 10,
  tJogo: Date.UTC(2026, 11, 9, 10),
  dinheiro: 1000,
  missao: '',
  revisar: [],
  camadas: { rom: false, pt: true },
  sugestoesMostradas: [],
  ...over,
})

// Frases reais de jogador que usam expressões-alvo de cada oportunidade dos 18 moradores.
const FRASES_ALVO: Record<(typeof DEZOITO)[number], string[]> = {
  haruto: ['これは何ですか？かんなですか？', 'お寺で働いています'],
  tanaka: ['だんごをおねがいします', 'だんごが好きです。おいしいです'],
  fumiko: ['わさびはちょっと…さかなが好きです', 'いつも朝ご飯にごはんを食べます'],
  kazuo: ['部屋にトイレはありますか？', 'まちやは広くないです'],
  kosei: ['そうじの予定は日曜日がいいです', 'お寺のそうじをしたことがあります。いっしょにしませんか？'],
  mei: ['はるとさんはどこですか？あそこにいますか？', '休みの日、絵をかくのが好きです'],
  sakura: ['もういちど、おねがいします。日本語で何と言いますか？', 'ブラジルから来ました。これがわたしのめいしです'],
  yuki: ['いま、京都に住んでいます。二十歳です', 'これは何ですか？だれですか？'],
  daiki: ['店内で、ひとつください', 'さかなにします。だんごも好きです'],
  ren: ['かんなをかしてください', 'これはどう読みますか？教えてもらえませんか？木をけずりますか？'],
  aoi: ['趣味は本を読むことです。音楽を聞くのが好きです', 'どんな音楽が好きですか？本が大好きです。ゲームはあまり好きじゃないです'],
  sora: ['いっしょに行きませんか？祭りに行きましょう！', '1時はどうですか？お寺の門の前でもいいですか？'],
  sota: ['この電車は嵐山に行きますか？何番線ですか？', '電車で来ます。一時間ぐらいかかります'],
  naoko: ['トイレはどこですか？ATMは駅の横にありますか？', 'もしもし、いま、駅の前にいます'],
  sato: ['かばんがほしいんですが、どこで買えますか？本は何階ですか？', 'バス停はどこですか？まっすぐ行って左ですか？'],
  kenji: ['はい、おねがいします', '半額のシールは安いです。いくらですか'],
  yamada: ['あしたは晴れでしょう', '週末は京都に行きました'],
  mika: ['去年、はじめて温泉に行きました。それから、温泉が好きです', '来週の予定は温泉に行くことです。行きたいです'],
}

describe('Kyoto #1016 + #1028 + #1036 + #1041: 18 fichas ricas (lotes 1–4; kenji, yamada e mika no lote final)', () => {
  it('faltasFichaRica vazio e fichaRica === true exatamente para os 18 moradores; medir().conversa === 18', () => {
    expect(reguaRicaAtiva(FICHAS_KYOTO)).toBe(true)
    const ricas: string[] = []
    const pendentes: string[] = []
    for (const [id, ficha] of Object.entries(FICHAS_KYOTO)) {
      const faltas = faltasFichaRica(ficha)
      if ((DEZOITO as readonly string[]).includes(id)) {
        expect(faltas, id).toEqual([])
        expect(fichaRica(ficha), id).toBe(true)
        ricas.push(id)
      } else {
        expect(faltas.length, `${id} ainda pertence a lote futuro`).toBeGreaterThan(0)
        expect(fichaRica(ficha), id).toBe(false)
        pendentes.push(id)
      }
    }
    expect(ricas.sort()).toEqual([...DEZOITO].sort())
    expect(pendentes.sort()).toEqual([])

    const m = medir(kyotoMapa, kyoto, FICHAS_KYOTO)
    expect(m.conversaRica).toBe(true)
    expect(m.conversa).toBe(18)
    expect([...(m.nomes.conversa ?? [])].sort()).toEqual([...DEZOITO].sort())
  })

  it('MEI preserva os campos originais e completa gostos, opiniões, relações, fatos e objetos canônicos', () => {
    expect(MEI.gostos.length).toBeGreaterThanOrEqual(4)
    expect(MEI.opinioes.length).toBeGreaterThanOrEqual(3)
    expect(MEI.relacoes.length).toBeGreaterThanOrEqual(3)
    expect(MEI.fatos.length).toBeGreaterThanOrEqual(5)
    expect(MEI.objetos.map(o => o.orig)).toEqual(['ほうき', 'スケッチブック', 'といし', 'えんぴつ'])
    const primeiras = MEI.objetos.map(o => o.pt.toLowerCase().split(/[ ,(]/).find(w => w && !['o', 'a', 'os', 'as', 'um', 'uma'].includes(w)))
    expect(new Set(primeiras).size).toBe(4)
    expect(MEI.fatos.join(' ')).toContain('segunda-feira')
    expect(MEI.fatos.join(' ')).toContain('Aoi')
    for (const o of MEI.objetos) {
      expect(respostaLocal({ ficha: MEI, memoria: memoriaVazia(), entrada: o.orig, turno: 0, sugestoes: [], itens: ITENS }).fala[0].orig, o.orig).toBe(`${o.orig}です。`)
      expect(respostaLocal({ ficha: MEI, memoria: memoriaVazia(), entrada: o.rom, turno: 1, sugestoes: [], itens: ITENS }).fala[0].orig, o.rom).toBe(`${o.orig}です。`)
      expect(respostaLocal({ ficha: MEI, memoria: memoriaVazia(), entrada: `o que é ${o.pt}?`, turno: 2, sugestoes: [], itens: ITENS }).fala[0].orig, o.pt).toBe(`${o.orig}です。`)
    }
  })

  it('TANAKA.fatos tem 5 fatos canônicos coerentes com o preço de 200 ienes e o chá verde', () => {
    expect(TANAKA.fatos).toHaveLength(5)
    expect(TANAKA.fatos.join(' ')).toContain('200 ienes')
    expect(TANAKA.fatos.join(' ')).toContain('chá verde')
    expect(TANAKA.oferece).toEqual([{
      item: 'dango',
      preco: 200,
      pt: 'dango',
      exige: ['ja.can.pedir-comida', 'ja.gram.onegaishimasu-kudasai', 'ja.can.escolher-prato', 'ja.lex.だんご'],
    }])
  })

  it('integridade curricular, romaji Hepburn e não vazamento da expressão-alvo nas oportunidades', () => {
    for (const id of DEZOITO) {
      const ops = FICHAS_KYOTO[id].oportunidades ?? []
      expect(ops.length, id).toBeGreaterThanOrEqual(1)
      for (const op of ops) {
        expect(op.situacao.trim(), `${id}: situacao`).toBeTruthy()
        expect(op.motivo.trim(), `${id}: motivo`).toBeTruthy()
        expect(op.reencontro.trim(), `${id}: reencontro`).toBeTruthy()

        // objetivo deve ser um ja.can.* existente e ativo
        expect(op.objetivo.startsWith('ja.can.'), `${id}: ${op.objetivo}`).toBe(true)
        const obj = POR_ID.get(op.objetivo)
        expect(obj, `${id}: objetivo ${op.objetivo}`).toBeDefined()
        expect(obj?.tipo, `${id}: tipo ${op.objetivo}`).toBe('can')
        expect(obj?.obsoleto, `${id}: obsoleto ${op.objetivo}`).toBeFalsy()

        // expressoes devem existir no currículo ja e serem reconhecíveis por acharItens
        expect(op.expressoes.length, `${id}: ${op.situacao} expressoes`).toBeGreaterThanOrEqual(1)
        for (const expId of op.expressoes) {
          const item = POR_ID.get(expId)
          expect(item, `${id}: expressao ${expId}`).toBeDefined()
          expect(item?.obsoleto, `${id}: obsoleto ${expId}`).toBeFalsy()
          expect((item?.formas ?? []).some(f => acharItens('ja', ITENS, f).includes(expId)), `${id}: forma ${expId}`).toBe(true)
          if (item?.romanizacao?.length) {
            expect(item.romanizacao.some(r => acharItens('ja', ITENS, r).includes(expId)), `${id}: romaji ${expId}`).toBe(true)
          }
        }

        // fechada, aberta e alternativas: Fala completa e sem erros de romaji Hepburn
        expect(op.alternativas.length, `${id}: ${op.situacao} alternativas`).toBeGreaterThanOrEqual(1)
        for (const fala of [op.fechada, op.aberta, ...op.alternativas]) {
          expect(fala.orig.trim(), `${id}: orig`).toBeTruthy()
          expect(fala.rom.trim(), `${id}: rom`).toBeTruthy()
          expect(fala.pt.trim(), `${id}: pt`).toBeTruthy()
          expect(fala.rom, `${id}: Hepburn ${fala.rom}`).not.toMatch(ROMAJI_PROIBIDO)
        }

        // pergunta fechada não entrega pronta a expressão-alvo que o jogador precisa produzir
        const achadosFechada = acharItens('ja', ITENS, op.fechada.orig)
        for (const expId of op.expressoes) {
          expect(achadosFechada, `${id}: fechada "${op.fechada.orig}" não deve entregar ${expId}`).not.toContain(expId)
        }

        // cada alternativa resolve a intenção SEM conter as expressões-alvo
        for (const alt of op.alternativas) {
          const achadosAlt = acharItens('ja', ITENS, alt.orig)
          for (const expId of op.expressoes) {
            expect(achadosAlt, `${id}: alternativa "${alt.orig}" não deve casar expressão-alvo ${expId}`).not.toContain(expId)
          }
        }
      }
    }
  })

  it('fluxo real do motor: fechada em conta nova → evidência resolveu:true com expressão-alvo → aberta após dominar', async () => {
    for (const id of DEZOITO) {
      const ficha = FICHAS_KYOTO[id]
      const ops = ficha.oportunidades!
      const p = partidaVazia()

      // Conta nova recebe pergunta fechada da primeira oportunidade
      const adInicio = adaptacaoPara(ficha, p.registro.indice?.ja ?? {}, ITENS, { agora: 1_800_000_000_000, percurso: PERCURSO_JA })
      expect(adInicio.pergunta?.estilo, `${id} inicio`).toBe('fechada')
      expect(adInicio.pergunta?.objetivo, `${id} objetivo inicio`).toBe(ops[0].objetivo)
      expect(adInicio.pergunta?.fala?.orig, `${id} fala fechada`).toBe(ops[0].fechada.orig)

      // Resolve cada oportunidade do morador com expressão-alvo no modo local (sem API)
      const frases = FRASES_ALVO[id]
      expect(frases).toHaveLength(ops.length)
      for (let i = 0; i < ops.length; i++) {
        const op = ops[i]
        const frase = frases[i]
        const itensAchados = acharItens('ja', ITENS, frase)
        const av = avaliarOportunidades(ficha, frase, itensAchados)
        expect(av.some(x => x.op.objetivo === op.objetivo && x.expressoes.length > 0), `${id} avaliar op ${i}`).toBe(true)

        const r = await processarTurno(p, ped(`t-1016-${id}-alvo-${i}`, id, frase), deps())
        expect(r.metricas.origem, `${id} op ${i}`).toBe('local')
        expect(
          r.evidencias.some(e => e.item === op.objetivo && e.objetivo === op.objetivo && e.resolveu === true),
          `${id} evidencia resolveu ${op.objetivo}`,
        ).toBe(true)
      }

      // Depois de resolver as oportunidades, passa a receber pergunta aberta
      const adDepois = adaptacaoPara(ficha, p.registro.indice?.ja ?? {}, ITENS, { agora: 1_800_000_000_000, percurso: PERCURSO_JA })
      expect(adDepois.pergunta?.estilo, `${id} depois`).toBe('aberta')
      expect(adDepois.pergunta?.fala?.orig, `${id} fala aberta`).toBe(ops[0].aberta.orig)
    }
  })

  it('alternativas válidas resolvem a intenção sem a expressão-alvo e geram variante x:ja:*', async () => {
    for (const id of DEZOITO) {
      const ficha = FICHAS_KYOTO[id]
      for (const [opIdx, op] of (ficha.oportunidades ?? []).entries()) {
        for (const [altIdx, alt] of op.alternativas.entries()) {
          const itensAchados = acharItens('ja', ITENS, alt.orig)
          const av = avaliarOportunidades(ficha, alt.orig, itensAchados)
          const achou = av.find(x => x.op.objetivo === op.objetivo)
          expect(achou, `${id} op ${opIdx} alt ${altIdx}`).toBeDefined()
          expect(achou?.expressoes, `${id} op ${opIdx} alt ${altIdx} sem expressao alvo`).toEqual([])
          expect(achou?.alternativa?.orig, `${id} op ${opIdx} alt ${altIdx} orig`).toBe(alt.orig)

          const p = partidaVazia()
          const r = await processarTurno(p, ped(`t-1028-${id}-alt-${opIdx}-${altIdx}`, id, alt.orig), deps())
          const esperadoVariante = idVariante('ja', alt.orig)
          expect(esperadoVariante.startsWith('x:ja:'), `${id} prefixo variante`).toBe(true)
          expect(
            r.evidencias.some(e => e.item === op.objetivo && e.objetivo === op.objetivo && e.resolveu === true),
            `${id} alt ${altIdx} resolveu ${op.objetivo}`,
          ).toBe(true)
          expect(
            r.evidencias.some(e => e.item === esperadoVariante && e.objetivo === op.objetivo && e.resolveu === true),
            `${id} alt ${altIdx} gerou variante ${esperadoVariante}`,
          ).toBe(true)
        }
      }
    }
  })

  it('regressão: venda restrita à Tanaka (dango, 200), contextoCurto do Haruto < 1500 e pureza de dados', async () => {
    const respVende: RespostaNpc = {
      fala: [{ orig: 'はい、どうぞ。', rom: 'Hai, dōzo.', pt: 'Aqui está.' }],
      sentido: 'pediu dango',
      entendeu: true,
      reformulacao: [],
      correcao: [],
      ensino: [],
      sugestoes: [],
      lembrar: [],
      mencionadas: [],
      cumpridas: [],
      apelido: '',
      improvisos: [],
      assunto: 'dango',
      acao: 'oferecer_item',
      item: 'dango',
    }
    const modeloVende: Modelo = async () => ({
      r: respVende,
      m: { modelo: 'mock', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })

    // Tanaka vende dango por 200 ienes
    const rTanaka = await processarTurno(partidaVazia(), ped('t-1016-venda-tanaka', 'tanaka', 'だんごをください'), deps())
    expect(rTanaka.venda).toEqual({ item: 'dango', preco: 200, pt: 'dango' })

    // Os demais 17 nunca vendem (nem local nem via modelo propondo oferecer_item)
    for (const id of DEZOITO.filter(x => x !== 'tanaka')) {
      expect(FICHAS_KYOTO[id].oferece, id).toBeUndefined()
      const rLoc = await processarTurno(partidaVazia(), ped(`t-1028-nv-loc-${id}`, id, 'だんごをください'), deps())
      expect(rLoc.venda, `${id} local`).toBeNull()
      const rApi = await processarTurno(partidaVazia(), ped(`t-1028-nv-api-${id}`, id, 'だんごをください'), deps(modeloVende))
      expect(rApi.venda, `${id} api`).toBeNull()
    }

    // contextoCurto do Haruto segue abaixo de 1500 caracteres
    const ctxHaruto = montarContexto(partidaVazia(), FICHAS_KYOTO.haruto, ped('t-1016-ctx-haruto', 'haruto', ''), deps())
    expect(contextoCurto(ctxHaruto).length).toBeLessThan(1500)

    // src/content/conversa/kyoto.ts permanece 100% puro (só dados)
    const src = readFileSync(join(process.cwd(), 'src/content/conversa/kyoto.ts'), 'utf8')
    expect(validateContentPurity('conversa/kyoto.ts', src)).toEqual([])
  })
})
