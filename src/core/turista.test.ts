// Testes do simulador do turista do primeiro botão (issue #49 / #50).
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { CENARIOS_CURADOS } from '../content/turista-cenarios.ts'
import { LEVELS } from './types.ts'
import {
  PROPRIEDADES_GABARITO,
  auditarIsolamentoVisao,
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

describe('turista do primeiro botão — varredura da main', () => {
  const resultados = varrerMundoPrimeiroBotao(world, LEVELS, { rpg })

  it('cobre Freiburg (lena, hug) e Strasbourg (roux) nos 3 níveis sem regressão automática', () => {
    expect(resultados).toHaveLength(9)
    expect(temRegressao(resultados)).toBe(false)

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
  })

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
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
