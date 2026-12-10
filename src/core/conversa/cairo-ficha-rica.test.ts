// Cairo · Shari' al-Muizz (#1043): lote 1 de fichas ricas na conversa livre (0 → 5/10: hasan, sayyid, salma, nadia e
// karim), preservando o próximo lote (tarek, zeinab, hoda, omar e amira) intacto.
// Determinístico, sem navegador e sem API paga: valida faltasFichaRica, metas (conversa === 5/10), ids do currículo
// arz, qualidade linguística cairotina (árabe egípcio sem fuṣḥā, romanização com g/ʾ, feminino estrito em Salma e
// Nadia, fechada sem entregar alvo/alternativa), fluxo completo no motor local, Caderno/prática e pureza dos dados.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cairo } from '../../content/cairo.ts'
import { cairoMapa } from '../../content/cairo-mapa.ts'
import { AM_SAYYID, FICHAS_CAIRO as F, HASAN, PERCURSO_ARZ, UNIDADES_ARZ } from '../../content/conversa/cairo.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { medir, metaDaCidade, reguaRicaAtiva } from '../metas.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { avaliarOportunidades, contemFrase, idVariante } from './adaptacao.ts'
import { linhasDeObjetivos } from './consulta.ts'
import { faltasFichaRica, fichaRica } from './ficha-rica.ts'
import { situacoesPara } from './fontes.ts'
import { acharItens } from './motor.ts'
import type { PedidoTurno } from './tipos.ts'
import { partidaVazia, processarTurno } from './turno.ts'

const ITENS = curriculoDe('arz')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const LOTE_1 = ['hasan', 'sayyid', 'salma', 'nadia', 'karim'] as const
const LOTE_2 = ['tarek', 'zeinab', 'hoda', 'omar', 'amira'] as const
const GENEROS_LOTE_1: Record<(typeof LOTE_1)[number], 'f' | 'm'> = {
  hasan: 'm', sayyid: 'm', salma: 'f', nadia: 'f', karim: 'm',
}
const T0 = Date.UTC(2026, 11, 10, 9)
const DIA = 86_400_000
const deps = (agora: number) => ({ fichas: F, percurso: PERCURSO_ARZ, itens: ITENS, agora, modelo: async () => null })
const ped = (turno: string, npc: string, entrada: string): PedidoTurno => ({
  turno, cidade: 'cairo', npc, entrada, nivel: 'A1', hora: 10, tJogo: T0, dinheiro: 1000,
  missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [],
})

const ARABE = /[؀-ۿ]/u
const FUSHA = /ماذا|لماذا|(^|\s)هذا(\s|$)|(^|\s)هذه(\s|$)|أريد|(^|\s)ليس(\s|$)|الآن|جدا/u
const ESTRANGEIRO = /[぀-ヿ一-鿿]/u
const ELENCO = ['Ḥasan', 'ʿAmm Sayyid', 'Salma', 'Nadia', 'Karim', 'Dr. Tarek', 'Sitt Zeinab', 'Hoda', 'Omar', 'Amira']

const FRASES_EXPRESSAO: Record<string, [string, string]> = {
  'arz.can.pedir-comida': ['عايز شاي لو سمحت', 'aayiz shay'],
  'arz.lex.شاي': ['عايز شاي', 'shai'],
  'arz.can.falar-de-pertences': ['الشنطة دي بتاع مين؟', 'bitaa min'],
  'arz.lex.شنطة': ['دي شنطة', 'shanta'],
  'arz.can.perguntar-preco': ['بكام الموز؟', 'bikam'],
  'arz.lex.موز': ['كيلو موز', 'mooz'],
  'arz.lex.جنيه': ['عشرين جنيه', 'gineh'],
  'arz.can.marcar-horario': ['الساعة تلاتة ونص', 'issaa talata w nuss'],
  'arz.lex.ساعة': ['الساعة كام؟', 'saa3a'],
  'arz.can.perguntar-onde-fica': ['المحطة فين؟', 'mahatta fein'],
  'arz.lex.محطة': ['المحطة قريبة؟', 'mahatta'],
  'arz.lex.شارع': ['شارع المعز', 'shari3'],
}

const FLUXO_NPC: Record<(typeof LOTE_1)[number], { respostaAlvo: string; itemEsperado: string; alternativa: string }> = {
  sayyid: { respostaAlvo: 'عايز شاي لو سمحت', itemEsperado: 'arz.can.pedir-comida', alternativa: 'واحد سخن بسكر زيادة يا عم سيد.' },
  salma: { respostaAlvo: 'الشنطة دي بتاع مين؟', itemEsperado: 'arz.can.falar-de-pertences', alternativa: 'دي مش ليا، دي لعم سيد.' },
  nadia: { respostaAlvo: 'بكام الموز؟ بعشرين جنيه؟', itemEsperado: 'arz.can.perguntar-preco', alternativa: 'السعر كام يا نادية؟' },
  karim: { respostaAlvo: 'الساعة تلاتة ونص', itemEsperado: 'arz.can.marcar-horario', alternativa: 'حاجي بكرة العصر.' },
  hasan: { respostaAlvo: 'المحطة فين يا حسن؟', itemEsperado: 'arz.can.perguntar-onde-fica', alternativa: 'القهوة قريبة من هنا؟' },
}

describe("Cairo · Shari' al-Muizz (#1043): 5/10 fichas ricas na conversa livre (lote 1)", () => {
  it('faltasFichaRica retorna [] exatamente nos 5 do lote 1 e segue não vazia nos 5 do lote 2; medir === 5/10', () => {
    for (const id of LOTE_1) {
      expect(faltasFichaRica(F[id]), id).toEqual([])
      expect(fichaRica(F[id]), id).toBe(true)
      expect(F[id].genero, id).toBe(GENEROS_LOTE_1[id])
    }
    for (const id of LOTE_2) {
      expect(faltasFichaRica(F[id]).length, `${id} permanece no lote 2`).toBeGreaterThan(0)
      expect(fichaRica(F[id]), `${id} ainda não rica`).toBe(false)
      expect(F[id].oportunidades, `${id} sem oportunidades neste lote`).toBeUndefined()
    }
    expect(reguaRicaAtiva(F)).toBe(true)
    const m = medir(cairoMapa, cairo, F)
    expect(m.conversaRica).toBe(true)
    expect(m.conversa).toBe(5)
    expect(metaDaCidade(m).conversa).toBe(10)
    expect([...(m.nomes.conversa ?? [])].sort()).toEqual([...LOTE_1].sort())
  })

  it('oportunidades usam ids reais de curriculoDe("arz"), zero .gram., e toda expressão casa em árabe e latim realista', () => {
    for (const id of LOTE_1) {
      const ops = F[id].oportunidades ?? []
      expect(ops.length, id).toBeGreaterThanOrEqual(1)
      for (const op of ops) {
        expect(op.objetivo, `${id} objetivo`).toMatch(/^arz\.can\./)
        expect(IDS.has(op.objetivo), `${id} objetivo existe`).toBe(true)
        expect(op.expressoes.length, `${id} expressoes`).toBeGreaterThanOrEqual(1)
        for (const expr of op.expressoes) {
          expect(IDS.has(expr), `${id} ${expr} existe`).toBe(true)
          expect(expr.includes('.gram.'), `${id} ${expr} não é gramática curta`).toBe(false)
          const [ar, lat] = FRASES_EXPRESSAO[expr] ?? []
          expect(ar && lat, `frase de teste para ${expr}`).toBeTruthy()
          expect(acharItens('arz', ITENS, ar), `${id} ${expr} árabe(${ar})`).toContain(expr)
          expect(acharItens('arz', ITENS, lat), `${id} ${expr} latim(${lat})`).toContain(expr)
        }
        expect(op.alternativas.length, `${id} alternativas`).toBeGreaterThanOrEqual(1)
        for (const alt of op.alternativas) {
          expect(contemFrase('arz', alt.orig, alt.orig), `${id} alt casa`).toBe(true)
          const achadas = acharItens('arz', ITENS, alt.orig)
          for (const expr of op.expressoes) {
            expect(achadas, `${id} alternativa não credita expressão ${expr}`).not.toContain(expr)
          }
          expect(achadas, `${id} alternativa não credita objetivo ${op.objetivo}`).not.toContain(op.objetivo)
        }
      }
    }
  })

  it('qualidade linguística cairotina: árabe egípcio sem fuṣḥā, romanização g/ʾ, feminino estrito em Salma e Nadia, fechada limpa e reencontro do elenco', () => {
    for (const id of LOTE_1) {
      for (const op of F[id].oportunidades ?? []) {
        expect(op.situacao.trim().length, `${id}.situacao`).toBeGreaterThan(5)
        expect(op.motivo.trim().length, `${id}.motivo`).toBeGreaterThan(10)
        expect(ELENCO.some(n => op.reencontro.includes(n)), `${id}.reencontro cita elenco`).toBe(true)
        const falas = [op.fechada, op.aberta, ...op.alternativas]
        for (const fala of falas) {
          expect(fala.orig, `${id}: ${fala.orig}`).toMatch(ARABE)
          expect(fala.orig, `${id}: ${fala.orig}`).not.toMatch(FUSHA)
          expect(fala.orig, `${id}: ${fala.orig}`).not.toMatch(ESTRANGEIRO)
          expect(fala.rom.trim().length, `${id}: rom de ${fala.orig}`).toBeGreaterThan(2)
          expect(fala.rom, `${id}: sem qahwa/jamīl/djamil`).not.toMatch(/\bqahwa|jamīl|djamil/i)
          if (/ج/u.test(fala.orig)) expect(fala.rom, `${id}: ج = g em ${fala.rom}`).not.toMatch(/\bj/i)
          if (/ق/u.test(fala.orig)) expect(fala.rom, `${id}: ق = ʾ em ${fala.rom}`).not.toMatch(/q/i)
          expect(fala.pt.trim().length, `${id}: pt de ${fala.orig}`).toBeGreaterThan(2)
          if (id === 'salma' || id === 'nadia') {
            expect(fala.pt, `${id}: sem "Obrigado"`).not.toMatch(/\bObrigado\b/)
          }
        }
        // A pergunta fechada não entrega formas-alvo de objetivo/expressões nem a alternativa pronta
        const naFechada = acharItens('arz', ITENS, op.fechada.orig)
        expect(naFechada, `${id} fechada não entrega objetivo`).not.toContain(op.objetivo)
        for (const expr of op.expressoes) {
          expect(naFechada, `${id} fechada não entrega ${expr}`).not.toContain(expr)
        }
        for (const alt of op.alternativas) {
          expect(contemFrase('arz', op.fechada.orig, alt.orig), `${id} fechada não entrega alternativa`).toBe(false)
        }
      }
    }
    // Romanização cairotina nos novos exemplos (presença explícita de g e ʾ)
    const todasRoms = LOTE_1.flatMap(id => (F[id].oportunidades ?? []).flatMap(op => [op.fechada.rom, op.aberta.rom, ...op.alternativas.map(a => a.rom)])).join(' ')
    expect(todasRoms).toContain('ʾ')
    expect(todasRoms).toMatch(/\bgāmiʿ|gāhiz|Tīgi|Ḥāgi/)
  })

  it('motor local end-to-end: abertura traz saudação + fechada; alvo gera evidência autônoma; na volta usa aberta; alternativa vira variante x:arz:*', async () => {
    for (const id of LOTE_1) {
      const op = F[id].oportunidades![0]
      const { respostaAlvo, itemEsperado, alternativa } = FLUXO_NPC[id]

      // 1) Fluxo com expressão-alvo: abertura → fechada → resposta autônoma → volta com aberta
      const p1 = partidaVazia()
      const abre = await processarTurno(p1, ped(`t-1043-${id}-01`, id, ''), deps(T0))
      expect(F[id].local.saudacao, `${id} fala[0] é saudação`).toContainEqual(abre.resposta.fala[0])
      expect(abre.resposta.fala[1], `${id} fala[1] é fechada`).toEqual(op.fechada)

      const resp = await processarTurno(p1, ped(`t-1043-${id}-02`, id, respostaAlvo), deps(T0 + 60_000))
      const evAlvo = resp.evidencias.find(e => e.item === itemEsperado && e.iniciativa === 'jogador')
      expect(evAlvo, `${id} evidência autônoma`).toMatchObject({
        modo: 'autonoma',
        objetivo: op.objetivo,
        resolveu: true,
      })
      if (id === 'sayyid') expect(resp.venda).toEqual({ item: 'shai', preco: 150, pt: 'copo de chá' })
      else expect(resp.venda, `${id} não vende`).toBeNull()

      const volta = await processarTurno(p1, ped(`t-1043-${id}-03`, id, ''), deps(T0 + 2 * DIA))
      expect(volta.resposta.fala.map(f => f.orig), `${id} na volta usa aberta`).toContain(op.aberta.orig)

      // 2) Fluxo com alternativa válida: resolve intenção como variante x:arz:* sem creditar expressões não usadas
      const p2 = partidaVazia()
      await processarTurno(p2, ped(`t-1043-${id}-alt-01`, id, ''), deps(T0))
      const av = avaliarOportunidades(F[id], alternativa, acharItens('arz', ITENS, alternativa))
      expect(av[0]?.alternativa?.orig, `${id} avaliarOportunidades`).toBe(alternativa)
      const respAlt = await processarTurno(p2, ped(`t-1043-${id}-alt-02`, id, alternativa), deps(T0 + 60_000))
      const varId = idVariante('arz', alternativa)
      expect(respAlt.evidencias.find(e => e.item === varId), `${id} variante ${varId}`).toMatchObject({
        modo: 'autonoma',
        objetivo: op.objetivo,
        resolveu: true,
      })
      for (const expr of op.expressoes) {
        if (expr === op.objetivo) continue
        expect(respAlt.evidencias.some(e => e.item === expr && e.iniciativa === 'jogador'), `${id} não credita ${expr}`).toBe(false)
      }
      expect(respAlt.venda, `${id} alternativa não dispara venda`).toBeNull()
    }
  })

  it('Caderno expõe as 5 situações e situacoesPara oferece cada oportunidade para prática', async () => {
    const p = partidaVazia()
    for (const id of LOTE_1) {
      await processarTurno(p, ped(`t-1043-cad-${id}-01`, id, ''), deps(T0))
      await processarTurno(p, ped(`t-1043-cad-${id}-02`, id, FLUXO_NPC[id].respostaAlvo), deps(T0 + 60_000))
    }
    const linhas = linhasDeObjetivos(p.registro.indice!.arz, ITENS, { lang: 'arz', fichas: F, city: cairo })
    for (const id of LOTE_1) {
      const op = F[id].oportunidades![0]
      const linha = linhas.find(l => l.chaveId === `op:${id}:${op.objetivo}`)
      expect(linha, `Caderno ${id}`).toMatchObject({
        rotulo: op.situacao,
        npc: id,
        objetivo: op.objetivo,
      })
      expect(['recuperacao', 'reutilizacao'], `Caderno grau ${id}`).toContain(linha?.grau)
      const alvo = ITENS.find(i => i.id === op.objetivo)!
      const sits = situacoesPara(alvo, { lang: 'arz', city: cairo, nivel: 'A1', fichas: F, nomeIdioma: 'árabe egípcio' })
      expect(sits.find(s => s.tipo === 'oportunidade' && s.npc === id), `situacoesPara ${id}`).toMatchObject({
        id: `op:${id}:${op.objetivo}`,
        deixa: op.fechada,
      })
    }
  })

  it('pureza de dados e preservação das travas do Cairo (UNIDADES_ARZ, curriculoArz, encontros, objetos e oferece)', () => {
    expect(validateContentPurity('conversa/cairo.ts', readFileSync(join(process.cwd(), 'src/content/conversa/cairo.ts'), 'utf8'))).toEqual([])
    expect(curriculoDe('arz')!.versao).toBe('arz-2026.12.5')
    expect(UNIDADES_ARZ).toHaveLength(11)
    expect(AM_SAYYID.encontros).toEqual([])
    expect(AM_SAYYID.oferece).toEqual([{ item: 'shai', preco: 150, pt: 'copo de chá', exige: ['arz.can.pedir-comida', 'arz.lex.شاي'] }])
    expect(AM_SAYYID.objetos.map(o => o.orig)).toEqual(['قهوة', 'طاولة', 'شاي'])
    expect(HASAN.encontros).toEqual([{ com: 'tarek', hora: 10 }])
    for (const id of LOTE_1.filter(x => x !== 'sayyid')) expect(F[id].oferece, id).toBeUndefined()
  })
})
