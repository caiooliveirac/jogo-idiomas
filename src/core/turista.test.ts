// Testes do simulador do turista do primeiro botão (issue #49 / #50).
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LICOES_KYOTO } from '../content/kyoto-licoes/index.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { CENARIOS_CURADOS } from '../content/turista-cenarios.ts'
import { LEVELS } from './types.ts'
import { newGame, type Boat } from './game.ts'
import {
  PROPRIEDADES_GABARITO,
  auditarIsolamentoVisao,
  classificarResultados,
  construirVisaoJogador,
  criarDecisorPorRegras,
  executarCenariosCurados,
  executarEncomendaDados,
  formatarLinhaResultado,
  formatarRelatorio,
  temRegressao,
  validarEncomendaDados,
  varrerMundoPrimeiroBotao,
  type EncomendaDados,
  type VisaoJogador,
} from './turista.ts'

const provaPath = resolve(process.cwd(), 'src/content/data/turista-prova.json')
const lerProva = (): EncomendaDados => JSON.parse(readFileSync(provaPath, 'utf8')) as EncomendaDados

/** (#21) NPCs exclusivos dos pacotes de storylets: cidade, id e flag de conclusão. */
const STORYLETS_21: ReadonlyArray<readonly [string, string, string]> = [
  ['freiburg', 'hanna', 'hanna:feito'], ['freiburg', 'opa', 'opa:feito'], ['freiburg', 'klara', 'klara:feito'],
  ['freiburg', 'lukas', 'lukas:feito'], ['freiburg', 'weber', 'weber:feito'],
  ['strasbourg', 'camille', 'camille'], ['strasbourg', 'theo', 'theo'],
]
/** (#21) O passante ganha nó no pacote JSON: o erro plausível vem primeiro, como nos moradores do capítulo 1. */
const ERRO_PRIMEIRO_21 = ['passant']

describe('turista do primeiro botão — varredura da main', () => {
  const resultados = varrerMundoPrimeiroBotao(world, LEVELS, { rpg })

  it('cobre Freiburg (lena, hug) e Strasbourg (roux) nos 3 níveis sem regressão automática', () => {
    const npcsLicoesKyoto = LICOES_KYOTO.flatMap(l => l.npcs ?? []).filter(n => n.node).length
    expect(resultados).toHaveLength(117 + 6 + 9 + 3 + 6 + npcsLicoesKyoto * LEVELS.length + (STORYLETS_21.length + ERRO_PRIMEIRO_21.length) * LEVELS.length) // + 12 moradores do enredo em Freiburg e 2 em Strasbourg (capítulos 1 a 5) + Jonas (crocodilo) + 3 moradores base de Kyoto (Haruto, Tanaka, Mei) + lições de Kyoto (inclui Sakura, Yūki, Fumiko, Kazuo, Kōsei, Ren, Aoi, Sora, Sato, Kenji, Yamada, Mika e, #256, Sota e Naoko) + 5 de Xi'an (Xiǎo Yún, Lǎo Mǎ e, #349, Lǎo Bái, Yáng Āyí, Lǎo Zhōu) × 3 níveis + (#384) Hé Jiě, Liú Shīfu e Ā Qiáng × 3 níveis + (#437) Fāng Lì e Sū Jìng × 3 níveis + (#453) Mathis (Strasbourg) × 3 níveis + (#309) Ḥasan e ʿAmm Sayyid (Cairo) × 3 níveis + (#483) Salma, Nadia e Karim (Cairo) × 3 níveis + (#544) Dr. Tarek (Cairo) × 3 níveis + (#561) Zeinab e Hoda (Cairo) × 3 níveis + Lucie e Bastien na praça de Strasbourg (2 × 3 níveis, missão #202) + (#505) Odile, Colette e Étienne (Strasbourg, 3 × 3 níveis) + (#540) Marguerite (Strasbourg, 1 × 3 níveis) + (#21) 7 moradores de storylets e o passante × 3 níveis
    expect(temRegressao(resultados)).toBe(false)

    // Moradores do capítulo 1: o erro plausível vem primeiro, então o clique às cegas não conclui.
    for (const r of resultados.filter(r => ['mia', 'hoffmann', 'yilmaz', 'meier', 'joris', 'sommer', 'lenz', 'seidel', 'vogt', 'nico', 'selin', 'ana', 'henri', 'haruto', 'kosei', 'ren', 'xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing', 'mathis', 'sota', 'naoko', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'marguerite', ...ERRO_PRIMEIRO_21].includes(r.npc))) {
      expect(r.resultado).toBe('errou-sem-concluir')
      expect(r.classificacao).toBe('ok')
    }
    for (const nivel of LEVELS) {
      const lena = resultados.find(r => r.cidade === 'freiburg' && r.npc === 'lena' && r.nivel === nivel)!
      expect(lena).toBeDefined()
      expect(lena.resultado).toBe('iniciou-objetivo')
      expect(lena.erros).toBe(0)
      expect(lena.evidencia.demonstradoTotal).toBe(0)
      expect(lena.classificacao).toBe('ok')
      expect(lena.persistiuNoSave).toBe(false)
      expect(lena.flagsPersistidas).not.toContain('devolvido')
      expect(lena.flagsPersistidas).not.toContain('ajudando')

      const hug = resultados.find(r => r.cidade === 'freiburg' && r.npc === 'hug' && r.nivel === nivel)!
      expect(hug).toBeDefined()
      expect(hug.resultado).toBe('cumpriu-objetivo')
      expect(hug.erros).toBe(0)
      expect(hug.evidencia.demonstradoTotal).toBe(0)
      expect(hug.evidencia.categoria).toBe('exposicao-assistida')
      expect(hug.classificacao).toBe('observacao-editorial')
      expect(hug.persistiuNoSave).toBe(true)
      expect(hug.flagsPersistidas).toContain('padaria')

      const roux = resultados.find(r => r.cidade === 'strasbourg' && r.npc === 'roux' && r.nivel === nivel)!
      expect(roux).toBeDefined()
      expect(roux.resultado).toBe('cumpriu-objetivo')
      expect(roux.erros).toBe(0)
      expect(roux.evidencia.demonstradoTotal).toBe(0)
      expect(roux.evidencia.categoria).toBe('exposicao-assistida')
      expect(roux.classificacao).toBe('observacao-editorial')
      expect(roux.persistiuNoSave).toBe(true)
      expect(roux.flagsPersistidas).toContain('roux')

      // (#21) Moradores dos pacotes JSON de storylets: o primeiro botão cumpre o objetivo só como exposição assistida e persiste no save.
      for (const [cidade, npcId, doneFlag] of STORYLETS_21) {
        const res = resultados.find(r => r.cidade === cidade && r.npc === npcId && r.nivel === nivel)!
        const tag = `${cidade}/${nivel}/${npcId}`
        expect(res, tag).toBeDefined()
        expect(res.resultado, tag).toBe('cumpriu-objetivo')
        expect(res.erros, tag).toBe(0)
        expect(res.evidencia.demonstradoTotal, tag).toBe(0)
        expect(res.evidencia.categoria, tag).toBe('exposicao-assistida')
        expect(res.classificacao, tag).toBe('observacao-editorial')
        expect(res.persistiuNoSave, tag).toBe(true)
        expect(res.flagsPersistidas, tag).toContain(doneFlag)
      }
    }
  })
})

describe('cenários curados (segue-pista) e isolamento de gabarito', () => {
  it('resolve Lena e Frau Hug sem gabarito, com evidência demonstrada onde aplicável e persistência real', () => {
    const snapshotsObservados: VisaoJogador[] = []
    const violacoes: string[] = []

    const curados = executarCenariosCurados(world, CENARIOS_CURADOS, LEVELS, {
      rpg,
      aoObservarVisao: (v) => {
        snapshotsObservados.push(v)
        violacoes.push(...auditarIsolamentoVisao(v))
      },
    })

    expect(curados).toHaveLength(6)
    expect(snapshotsObservados.length).toBeGreaterThan(20)
    // Nenhum snapshot entregue ao decisor pode conter qualquer propriedade interna de gabarito.
    expect(violacoes).toEqual([])

    // Confirma explicitamente que cada propriedade proibida está ausente nas opções e barcos observados.
    const comOpcoes = snapshotsObservados.filter(v => v.opcoes.length > 0)
    const comBarcos = snapshotsObservados.filter(v => v.barcos.length > 0)
    expect(comOpcoes.length).toBeGreaterThan(0)
    expect(comBarcos.length).toBeGreaterThan(0)
    for (const snap of comOpcoes) {
      for (const op of snap.opcoes) {
        for (const prop of PROPRIEDADES_GABARITO) {
          expect(prop in op).toBe(false)
        }
      }
    }
    for (const snap of comBarcos) {
      for (const barco of snap.barcos) {
        for (const prop of ['decoy', 'owner', 'ok', 'effect', 'next', 'set', 'producoes']) {
          expect(prop in barco).toBe(false)
        }
      }
    }

    // Lena: cumpre objetivo ('devolvido') em todos os níveis, com evidência demonstrada em B1.
    for (const nivel of LEVELS) {
      const lena = curados.find(r => r.npc === 'lena' && r.nivel === nivel)!
      expect(lena.resultado).toBe('cumpriu-objetivo')
      expect(lena.erros).toBe(0)
      expect(lena.persistiuNoSave).toBe(true)
      expect(lena.flagsPersistidas).toContain('devolvido')
      expect(lena.classificacao).toBe('ok')
    }
    const lenaB1 = curados.find(r => r.npc === 'lena' && r.nivel === 'B1')!
    expect(lenaB1.flagsFinais).toContain('pego')
    expect(lenaB1.flagsFinais).not.toContain('preso')
    expect(lenaB1.evidencia.categoria).toBe('demonstrada')
    expect(lenaB1.evidencia.demonstradoPorSkill.leitura).toBeGreaterThanOrEqual(1)

    // Frau Hug: cumpre objetivo ('padaria') nos 3 níveis, com produção própria demonstrada em A2 e B1.
    for (const nivel of LEVELS) {
      const hug = curados.find(r => r.npc === 'hug' && r.nivel === nivel)!
      expect(hug.resultado).toBe('cumpriu-objetivo')
      expect(hug.erros).toBe(0)
      expect(hug.persistiuNoSave).toBe(true)
      expect(hug.flagsPersistidas).toContain('padaria')
      expect(hug.classificacao).toBe('ok')
    }
    for (const nivel of ['A2', 'B1'] as const) {
      const hug = curados.find(r => r.npc === 'hug' && r.nivel === nivel)!
      expect(hug.evidencia.categoria).toBe('demonstrada')
      expect(hug.evidencia.demonstradoPorSkill.escrita).toBeGreaterThanOrEqual(2)
    }
  }, 30_000) // simula o percurso inteiro (~4 s sozinho; com a VPS carregada passava de 5 s)

  it('auditarIsolamentoVisao detecta vazamento caso alguma propriedade de gabarito seja injetada', () => {
    const contaminado = {
      opcoes: [{ indice: 0, texto: 'Ja', ok: true, producoes: ['x'] }],
      barcos: [{ id: 0, decoy: false, owner: 'lena' }],
    }
    const achados = auditarIsolamentoVisao(contaminado)
    expect(achados).toEqual(expect.arrayContaining([
      'visao.opcoes[0].ok',
      'visao.opcoes[0].producoes',
      'visao.barcos[0].decoy',
      'visao.barcos[0].owner',
    ]))
  })
})

describe('prova por dados, regressão automática e extensibilidade', () => {
  it('prova espelhada protege o contrato (segue-pista resolve ambas, 1º botão erra ao menos uma) e despedida livre passa', () => {
    const snapshots: VisaoJogador[] = []
    const resultados = executarEncomendaDados(lerProva(), {
      rpg,
      aoObservarVisao: v => snapshots.push(v),
    })

    expect(temRegressao(resultados)).toBe(false)
    expect(snapshots.flatMap(v => auditarIsolamentoVisao(v))).toEqual([])

    const maca1 = resultados.find(r => r.npc === 'kiosk_maca' && r.estrategia === 'primeiro-botao')!
    const macaPista = resultados.find(r => r.npc === 'kiosk_maca' && r.estrategia === 'segue-pista')!
    const laranja1 = resultados.find(r => r.npc === 'kiosk_laranja' && r.estrategia === 'primeiro-botao')!
    const laranjaPista = resultados.find(r => r.npc === 'kiosk_laranja' && r.estrategia === 'segue-pista')!
    const cortesia1 = resultados.find(r => r.npc === 'vizinho_cortesia' && r.estrategia === 'primeiro-botao')!

    expect(maca1.resultado).toBe('cumpriu-objetivo')
    expect(maca1.erros).toBe(0)
    expect(maca1.classificacao).toBe('ok')

    expect(laranja1.resultado).toBe('errou-sem-concluir')
    expect(laranja1.erros).toBe(1)
    expect(laranja1.interrompidoPorGuarda).toBe(true)
    expect(laranja1.persistiuNoSave).toBe(false)
    expect(laranja1.classificacao).toBe('ok')

    expect(macaPista.resultado).toBe('cumpriu-objetivo')
    expect(macaPista.erros).toBe(0)
    expect(macaPista.evidencia.categoria).toBe('demonstrada')
    expect(macaPista.persistiuNoSave).toBe(true)
    expect(macaPista.classificacao).toBe('ok')

    expect(laranjaPista.resultado).toBe('cumpriu-objetivo')
    expect(laranjaPista.erros).toBe(0)
    expect(laranjaPista.evidencia.categoria).toBe('demonstrada')
    expect(laranjaPista.persistiuNoSave).toBe(true)
    expect(laranjaPista.classificacao).toBe('ok')

    expect(cortesia1.resultado).toBe('terminou-conversa')
    expect(cortesia1.erros).toBe(0)
    expect(cortesia1.evidencia.categoria).toBe('nenhuma')
    expect(cortesia1.classificacao).toBe('ok')
  })

  it('regressão automática positiva: mutar espelhadas para o 1º botão passar em ambas dispara regressao', () => {
    const mutada = lerProva()
    // Troca a ordem das opções da variante B (kiosk_laranja), colocando a correta no índice 0.
    const varianteB = mutada.cenas.find(c => c.id === 'espelho-suco-laranja')!
    varianteB.dialog.B1!.kiosk_oi.choices.reverse()

    const resultados = executarEncomendaDados(mutada, { rpg })
    expect(temRegressao(resultados)).toBe(true)

    const doGrupo = resultados.filter(r => r.grupoContrastante === 'kiosk-suco')
    expect(doGrupo.every(r => r.classificacao === 'regressao')).toBe(true)

    // A despedida de cortesia fora do grupo continua ok.
    const cortesia = resultados.find(r => r.npc === 'vizinho_cortesia' && r.estrategia === 'primeiro-botao')!
    expect(cortesia.classificacao).toBe('ok')
  })

  it('regressão automática positiva: falha do visitante segue-pista em variante contrastante também dispara regressao', () => {
    const mutada = lerProva()
    // Quebra a regra do roteiro humano na variante B para não conseguir responder.
    const varianteB = mutada.cenas.find(c => c.id === 'espelho-suco-laranja')!
    varianteB.roteiroHumano = [{ quandoFalaContem: ['frase-que-nao-existe'], escolherTextoContem: 'Orangensaft' }]

    const resultados = executarEncomendaDados(mutada, { rpg })
    expect(temRegressao(resultados)).toBe(true)
    const doGrupo = resultados.filter(r => r.grupoContrastante === 'kiosk-suco')
    expect(doGrupo.every(r => r.classificacao === 'regressao')).toBe(true)
  })

  it('valida encomenda de dados e rejeita entradas malformadas', () => {
    expect(() => validarEncomendaDados(null)).toThrow(/objeto JSON/i)
    expect(() => validarEncomendaDados({ v: 2, nome: 'x', cenas: [] })).toThrow(/versão inválida/i)
    expect(() => validarEncomendaDados({
      v: 1,
      nome: 'sem-no',
      cenas: [{ id: 'a', cidade: 'c', idioma: 'de', npc: 'n', noInicial: 'inexistente', dependeDePista: false, dialog: { B1: {} } }],
    })).toThrow(/nó inicial/i)
  })

  it('cena com dependeDePista=true mas sem par contrastante (< 2 variantes) vira observacao-editorial, nunca regressao', () => {
    const solitaria: EncomendaDados = {
      v: 1,
      nome: 'cena-isolada',
      cenas: [lerProva().cenas[0]], // só a variante A, onde índice 0 passa
    }
    const resultados = executarEncomendaDados(solitaria, { rpg })
    expect(temRegressao(resultados)).toBe(false)
    const primeiro = resultados.find(r => r.estrategia === 'primeiro-botao')!
    expect(primeiro.classificacao).toBe('observacao-editorial')
  })

  it('aceita uma encomenda externa completamente diferente por dados sem alterar src/core/turista.ts', () => {
    const encomendaTrem: EncomendaDados = {
      v: 1,
      nome: 'estacao-strasbourg-plataforma',
      cenas: [
        {
          id: 'trem-voie-3',
          cidade: 'encomenda-trem',
          idioma: 'fr',
          npc: 'agent_voie3',
          niveis: ['A2'],
          noInicial: 'quai_oi',
          flagConclusao: 'embarcou',
          dependeDePista: true,
          grupoContrastante: 'plataforma-trem',
          dialog: {
            A2: {
              quai_oi: {
                lines: [{ who: 'hug', de: 'Le train pour Colmar part voie 3.', pt: 'O trem para Colmar parte da via 3.', pista: true }],
                choices: [
                  { de: 'Je vais à la voie 3.', pt: 'Vou para a via 3.', ok: true, effect: 'fim', set: ['embarcou'] },
                  { de: 'Je vais à la voie 5.', pt: 'Vou para a via 5.', ok: false, reply: [{ who: 'hug', de: 'Non, voie 3 !', pt: 'Não, via 3!' }] },
                ],
              },
            },
          },
          roteiroHumano: [
            { quandoFalaContem: ['voie 3'], escolherTextoContem: 'voie 3' },
            { quandoFalaContem: ['voie 5'], escolherTextoContem: 'voie 5' },
          ],
        },
        {
          id: 'trem-voie-5',
          cidade: 'encomenda-trem',
          idioma: 'fr',
          npc: 'agent_voie5',
          niveis: ['A2'],
          noInicial: 'quai_oi',
          flagConclusao: 'embarcou',
          dependeDePista: true,
          grupoContrastante: 'plataforma-trem',
          dialog: {
            A2: {
              quai_oi: {
                lines: [{ who: 'hug', de: 'Le train pour Colmar part voie 5.', pt: 'O trem para Colmar parte da via 5.', pista: true }],
                choices: [
                  { de: 'Je vais à la voie 3.', pt: 'Vou para a via 3.', ok: false, reply: [{ who: 'hug', de: 'Non, voie 5 !', pt: 'Não, via 5!' }] },
                  { de: 'Je vais à la voie 5.', pt: 'Vou para a via 5.', ok: true, effect: 'fim', set: ['embarcou'] },
                ],
              },
            },
          },
          roteiroHumano: [
            { quandoFalaContem: ['voie 3'], escolherTextoContem: 'voie 3' },
            { quandoFalaContem: ['voie 5'], escolherTextoContem: 'voie 5' },
          ],
        },
      ],
    }

    const resultados = executarEncomendaDados(encomendaTrem)
    expect(resultados).toHaveLength(4)
    expect(temRegressao(resultados)).toBe(false)
    expect(resultados.find(r => r.npc === 'agent_voie5' && r.estrategia === 'primeiro-botao')!.resultado).toBe('errou-sem-concluir')
    expect(resultados.find(r => r.npc === 'agent_voie5' && r.estrategia === 'segue-pista')!.resultado).toBe('cumpriu-objetivo')
  })
})

describe('pureza e formato do relatório', () => {
  it('src/core/turista.ts não depende de DOM, three.js, áudio, rede nem filesystem', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/core/turista.ts'), 'utf8')
    expect(src).not.toMatch(/\b(window|document|localStorage|fetch|XMLHttpRequest|WebSocket)\b/)
    expect(src).not.toMatch(/from\s+['"](three|node:|.*audio|.*render|.*ui\/)/)
  })

  it('formata 1 linha por encontro com os 8 campos e fronteira explícita com o playtest', () => {
    const resultados = executarEncomendaDados(lerProva(), { rpg })
    const texto = formatarRelatorio(resultados)
    for (const r of resultados) {
      const linha = formatarLinhaResultado(r)
      expect(linha.split(' | ')).toHaveLength(8)
      expect(texto).toContain(linha)
    }
    expect(texto).toMatch(/playtest/i)
    expect(texto).toMatch(/Mede:/i)
  })

  it('CLI scripts/turista.mjs executa com --json (exit 0) e retorna exit 1 em regressão', () => {
    const out = execFileSync(process.execPath, ['scripts/turista.mjs', '--dados', provaPath, '--json'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    })
    const parsed = JSON.parse(out) as { regressao: boolean; resumo: { total: number; regressao: number } }
    expect(parsed.regressao).toBe(false)
    expect(parsed.resumo.total).toBe(6)
    expect(parsed.resumo.regressao).toBe(0)

    const dir = mkdtempSync(join(tmpdir(), 'turista-reg-'))
    try {
      const mutada = lerProva()
      mutada.cenas.find(c => c.id === 'espelho-suco-laranja')!.dialog.B1!.kiosk_oi.choices.reverse()
      const mutPath = join(dir, 'mutada.json')
      writeFileSync(mutPath, JSON.stringify(mutada))
      let status = 0
      try {
        execFileSync(process.execPath, ['scripts/turista.mjs', '--dados', mutPath, '--json'], {
          cwd: process.cwd(),
          encoding: 'utf8',
        })
      } catch (err) {
        status = (err as { status?: number }).status ?? 0
      }
      expect(status).toBe(1)
      const pistaQuebrada = lerProva()
      pistaQuebrada.cenas[1].roteiroHumano = [{ quandoFalaContem: ['nur Orangensaft'], escolherTextoContem: 'Einen Apfelsaft' }]
      writeFileSync(mutPath, JSON.stringify(pistaQuebrada))
      expect(() => execFileSync(process.execPath, ['scripts/turista.mjs', '--dados', mutPath], { encoding: 'utf8' }))
        .toThrow(expect.objectContaining({ status: 1 }))
      expect(() => execFileSync(process.execPath, ['scripts/turista.mjs', '--dados='], { stdio: 'pipe' }))
        .toThrow(expect.objectContaining({ status: 1 }))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('revisão adversarial #57', () => {
  it('o primeiro botão ignora skill trancada e avança após informação consumida', () => {
    const dados = lerProva()
    dados.cenas = [dados.cenas[0]]
    const cena = dados.cenas[0]
    const no = cena.dialog.B1!.kiosk_oi
    no.choices.unshift(
      { de: 'Trancada', pt: 'Trancada', ok: false, skill: 'ingredientes' },
      { de: 'Was gibt es?', pt: 'O que tem?', ok: true, info: true, reply: no.lines },
    )
    cena.roteiroHumano = [
      { quandoFalaContem: ['nur Apfelsaft'], escolherTextoContem: 'Was gibt es?' },
      { quandoFalaContem: ['nur Apfelsaft'], escolherTextoContem: 'Einen Apfelsaft' },
    ]
    const views: VisaoJogador[] = []
    const [primeiro, pista] = executarEncomendaDados(dados, { aoObservarVisao: v => views.push(v) })
    expect(primeiro).toMatchObject({ resultado: 'cumpriu-objetivo', erros: 0, persistiuNoSave: true })
    expect(primeiro.evidencia.totalEvidencias).toBe(2)
    expect(primeiro.flagsPersistidas).toContain('bebida_ok')
    expect(pista.resultado).toBe('cumpriu-objetivo')
    const dialogos = views.filter(v => v.fase === 'dialogo')
    expect(dialogos.map(v => v.opcoes.map(o => o.texto))).toEqual([
      ['Was gibt es?', 'Einen Apfelsaft, bitte.', 'Einen Orangensaft, bitte.'],
      ['Einen Apfelsaft, bitte.', 'Einen Orangensaft, bitte.'],
    ])
  })

  it('mudar apenas o gabarito não muda o snapshot nem a decisão; muda o resultado real', () => {
    const dados = lerProva()
    dados.cenas = [dados.cenas[0]]
    const snapshots = (d: EncomendaDados) => {
      const visoes: VisaoJogador[] = []
      const resultados = executarEncomendaDados(d, { aoObservarVisao: v => {
        if (v.fase === 'dialogo') visoes.push(v)
      } })
      return { visao: visoes[0], pista: resultados[1] }
    }
    const antes = snapshots(dados)
    const c = dados.cenas[0].dialog.B1!.kiosk_oi.choices[0]
    c.ok = false
    c.effect = 'fechar'
    c.set = ['outro']
    c.next = 'inexistente'
    c.producoes = []
    const depois = snapshots(dados)
    expect(depois.visao).toEqual(antes.visao)
    const decisor = criarDecisorPorRegras(dados.cenas[0].roteiroHumano!)
    expect(decisor(depois.visao)).toEqual(decisor(antes.visao))
    expect(Object.isFrozen(antes.visao)).toBe(true)
    expect(Object.isFrozen(antes.visao.opcoes)).toBe(true)
    expect(Object.isFrozen(antes.visao.opcoes[0])).toBe(true)
    expect(antes.pista.resultado).toBe('cumpriu-objetivo')
    expect(depois.pista.resultado).toBe('errou-sem-concluir')
    expect(depois.pista.erros).toBe(1)
  })

  it('recusa contrato com roteiro ausente, duplicado ou interrompido, sem confundir guarda com erro real', () => {
    const dados = lerProva()
    dados.cenas[1].roteiroHumano = []
    expect(temRegressao(executarEncomendaDados(dados))).toBe(true)
    const duplicado = lerProva()
    duplicado.cenas[1].id = duplicado.cenas[0].id
    expect(() => executarEncomendaDados(duplicado)).toThrow(/id duplicado/)
    const resultados = executarEncomendaDados(lerProva())
    const alterados = resultados.map(r => r.estrategia === 'primeiro-botao' && r.erros > 0
      ? { ...r, erros: 0 } : r)
    expect(temRegressao(classificarResultados(alterados))).toBe(true)
    const cortesia = lerProva()
    cortesia.cenas = [cortesia.cenas[2]]
    cortesia.cenas[0].roteiroHumano = [{ quandoFalaContem: ['inexistente'], escolherTextoContem: 'x' }]
    const [primeiro, pista] = executarEncomendaDados(cortesia)
    expect(primeiro.resultado).toBe('terminou-conversa')
    expect(pista).toMatchObject({ resultado: 'errou-sem-concluir', interrompidoPorGuarda: true })
    expect(temRegressao([primeiro, pista])).toBe(false)
  })

  it('barco projetado não carrega identidade interna nem referência de posição/direção', () => {
    const { content, map } = world.cities.freiburg
    const g = newGame(content, map, 'A1')
    const barco: Boat = { id: 7, s: 42, pos: { ...g.state.player }, dir: { x: 1, z: 0 },
      moving: true, decoy: false, owner: 'lena' }
    g.state.boats.push(barco)
    const antes = construirVisaoJogador(g, [])
    expect(antes.barcos).toHaveLength(1)
    expect(antes.barcos[0]).not.toHaveProperty('id')
    expect(antes.barcos[0].posicao).not.toBe(barco.pos)
    expect(antes.barcos[0].direcao).not.toBe(barco.dir)
    expect(Object.isFrozen(antes.barcos[0].posicao)).toBe(true)
    barco.decoy = true
    barco.owner = 'jonas'
    barco.s = 99
    barco.id = 123
    expect(construirVisaoJogador(g, [])).toEqual(antes)
    barco.pos.x += 1
    expect(antes.barcos[0].posicao.x).not.toBe(barco.pos.x)
  })

  it('grupo contrastante pode medir conversa sem objetivo, mas desistência não cumpre objetivo declarado', () => {
    const dados = lerProva()
    dados.cenas = dados.cenas.slice(0, 2)
    for (const cena of dados.cenas) {
      delete cena.flagConclusao
      for (const escolha of cena.dialog.B1!.kiosk_oi.choices) {
        if (escolha.ok) escolha.effect = 'fechar'
        delete escolha.set
      }
    }
    expect(temRegressao(executarEncomendaDados(dados))).toBe(false)
    dados.cenas[1].dialog.B1!.kiosk_oi.choices.reverse()
    expect(temRegressao(executarEncomendaDados(dados))).toBe(true)
    dados.cenas[1].dialog.B1!.kiosk_oi.choices.reverse()
    dados.cenas[1].flagConclusao = 'bebida_ok'
    dados.cenas[1].dialog.B1!.kiosk_oi.choices[1].effect = undefined
    expect(temRegressao(executarEncomendaDados(dados))).toBe(true)
  })

  it('flag de conclusão transitória não vira objetivo cumprido no save', () => {
    const dados = lerProva()
    dados.cenas = [dados.cenas[0]]
    const cena = dados.cenas[0]
    cena.flagConclusao = 'ajudando'
    cena.dialog.B1!.kiosk_oi.choices[0].set = ['ajudando']
    const [primeiro] = executarEncomendaDados(dados)
    expect(primeiro.flagsFinais).toContain('ajudando')
    expect(primeiro.flagsPersistidas).not.toContain('ajudando')
    expect(primeiro).toMatchObject({ resultado: 'errou-sem-concluir', persistiuNoSave: false })
  })

  it('a direção B1 da Lena precisa existir no texto efetivamente lido', () => {
    const copia = structuredClone(world)
    const lines = copia.cities.freiburg.content.dialog.B1.lena_oi.lines
    lines.find(l => l.de.includes('Martinstor'))!.de = 'Es ist irgendwo.'
    const [lena] = executarCenariosCurados(copia, [CENARIOS_CURADOS[0]], ['B1'], { rpg })
    expect(lena).toMatchObject({ resultado: 'errou-sem-concluir', motivoParada: 'direção da pista não foi lida' })
  })
})
