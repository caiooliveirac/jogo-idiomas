// Testes do diagnóstico de logs JSONL e contas da conversa livre (#833).
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import {
  classificarLinhaLog,
  diagnosticarDados,
  formatarRelatorio,
  ultimosDias,
} from './diagnostico-conversa.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPT = join(REPO_ROOT, 'scripts/diagnostico-conversa.mjs')
const temps: string[] = []

afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true })
})

function criarFixture() {
  const dir = mkdtempSync(join(tmpdir(), 'jogo-diag-'))
  temps.push(dir)
  mkdirSync(join(dir, 'log'), { recursive: true })
  mkdirSync(join(dir, 'contas'), { recursive: true })
  return dir
}

function gravarJsonl(dir: string, dia: string, linhas: unknown[]) {
  writeFileSync(
    join(dir, 'log', `${dia}.jsonl`),
    linhas.map(l => (typeof l === 'string' ? l : JSON.stringify(l))).join('\n') + '\n',
    'utf8',
  )
}

function gravarConta(dir: string, id: string, dados: unknown) {
  writeFileSync(join(dir, 'contas', `${id}.json`), JSON.stringify(dados, null, 2), 'utf8')
}

describe('scripts/diagnostico-conversa.mjs', () => {
  it('calcula janela dos últimos N dias e ignora registros de áudio/TTS/STT ao classificar linhas', () => {
    expect(ultimosDias('2026-12-08', 7)).toEqual([
      '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08',
    ])
    // TTS com erro teto-diario nunca deve contar como teto da conversa LLM.
    expect(classificarLinhaLog({ t: 1, tipo: 'tts', voiceId: 'v1', erro: 'teto-diario', ok: false })).toEqual({ categoria: 'audio' })
    expect(classificarLinhaLog({ t: 1, tipo: 'stt', modelo: 'scribe_v1', ok: true })).toEqual({ categoria: 'audio' })
    expect(classificarLinhaLog({ t: 1, voz: 'v1', vozCaracteres: 30 })).toEqual({ categoria: 'audio' })
    expect(classificarLinhaLog({ t: 1, npc: 'ronan', erro: 'teto-diario' })).toMatchObject({ categoria: 'llm', escopo: 'conversa', resultado: 'teto-diario' })
    expect(classificarLinhaLog({ t: 1, assistente: 'traduzir', npc: 'ronan', ok: true, custoUsd: 0.01 })).toMatchObject({ categoria: 'llm', escopo: 'assistente', acao: 'traduzir', resultado: 'ok' })
  })

  it('separa conversa vs assistente, categoriza falhas, detecta rajada/concentração e calcula fração local nas contas', () => {
    const dir = criarFixture()

    // Dia 2026-12-07: mistura realista de conversa ok, falhas de cada motivo, assistente e áudio ignorado.
    const tBase07 = Date.UTC(2026, 11, 7, 14, 0, 0)
    gravarJsonl(dir, '2026-12-07', [
      { t: tBase07 + 1000, npc: 'ronan', modelo: 'claude-opus-5-5', esforco: 'medium', custoUsd: 0.12, stop: 'end_turn', ok: true },
      { t: tBase07 + 2000, npc: 'ciaran', modelo: 'claude-opus-5-5', esforco: 'medium', custoUsd: 0.08, stop: 'end_turn', ok: true },
      { t: tBase07 + 3000, npc: 'ronan', erro: 'teto-diario' },
      { t: tBase07 + 4000, npc: 'aoife', erro: '429 rate_limit_error', latenciaMs: 310 },
      { t: tBase07 + 5000, npc: 'hug', erro: 'abortado', latenciaMs: 42 },
      { t: tBase07 + 6000, npc: 'nico', modelo: 'claude-opus-5-5', custoUsd: 0.05, stop: 'refusal', ok: false },
      { t: tBase07 + 7000, npc: 'nico', modelo: 'claude-opus-5-5', custoUsd: 0.04, stop: 'end_turn', ok: false },
      // Assistente com gasto alto + um bloqueio de teto próprio
      { t: tBase07 + 8000, assistente: 'traduzir', npc: 'ronan', modelo: 'claude-opus-5-5', esforco: 'low', custoUsd: 1.8, stop: 'end_turn', ok: true },
      { t: tBase07 + 9000, assistente: 'ideias', npc: 'ronan', modelo: 'claude-opus-5-5', esforco: 'low', custoUsd: 1.25, stop: 'end_turn', ok: true },
      { t: tBase07 + 10_000, assistente: 'entender', npc: 'ronan', erro: 'teto-diario' },
      // Áudio e linha quebrada não poluem as contagens de LLM
      { t: tBase07 + 11_000, tipo: 'tts', voiceId: 'abc', erro: 'teto-diario', ok: false },
      'linha-quebrada-sem-json',
    ])

    // Dia 2026-12-08: rajada de 22 chamadas no mesmo NPC em 22 segundos (suspeita de teste em produção).
    const tBase08 = Date.UTC(2026, 11, 8, 3, 10, 0)
    const rajada = Array.from({ length: 22 }, (_, i) => ({
      t: tBase08 + i * 1000,
      npc: 'hug',
      modelo: 'claude-opus-5-5',
      custoUsd: 0.02,
      stop: 'end_turn',
      ok: true,
    }))
    gravarJsonl(dir, '2026-12-08', rajada)

    // Log antigo fora da janela de 7 dias
    gravarJsonl(dir, '2026-11-20', [{ t: Date.UTC(2026, 10, 20, 12), npc: 'hug', custoUsd: 9.99, ok: true }])

    // Contas em contas/*.json
    gravarConta(dir, 'conta-caio', {
      v: 1,
      id: 'conta-caio',
      criada: Date.UTC(2026, 11, 1),
      aparelhos: [{ id: 'a1', nome: 'iPhone Caio', criado: 1, visto: Date.UTC(2026, 11, 8) }],
      partida: {
        v: 1,
        conversas: [
          { id: 'ronan-1', cidade: 'dublin', npc: 'ronan', inicio: tBase07, fim: tBase07 + 60_000, turnos: 10, turnosLocais: 7, custoUsd: 0.25 },
          { id: 'hug-old', cidade: 'freiburg', npc: 'hug', inicio: Date.UTC(2026, 10, 15), fim: Date.UTC(2026, 10, 15, 1), turnos: 10, turnosLocais: 1, custoUsd: 0.4 },
        ],
      },
    })
    gravarConta(dir, 'conta-teste', {
      v: 1,
      id: 'conta-teste',
      criada: Date.UTC(2026, 11, 8),
      aparelhos: [{ id: 'a2', nome: 'ci', criado: 1, visto: Date.UTC(2026, 11, 8) }],
      partida: {
        v: 1,
        conversas: [
          { id: 'ciaran-1', cidade: 'dublin', npc: 'ciaran', inicio: tBase08, fim: tBase08 + 10_000, turnos: 5, turnosLocais: 0, custoUsd: 0.1 },
        ],
      },
    })

    const diag = diagnosticarDados({ dados: dir, dias: 7, ate: '2026-12-08' })

    // Conversa: 2 ok (dia 07) + 22 ok (dia 08) = 24 ok; 5 falhas (1 teto, 1 api, 1 abortado, 1 recusa, 1 parse) = 29 chamadas
    expect(diag.logs.conversa.chamadas).toBe(29)
    expect(diag.logs.conversa.ok).toBe(24)
    expect(diag.logs.conversa.falhas).toEqual({
      tetoDiario: 1,
      semChave: 0,
      erroApi: 1,
      abortado: 1,
      recusa: 1,
      parse: 1,
      recusaOuParse: 2,
      total: 5,
    })
    expect(diag.logs.conversa.custoUsd).toBeCloseTo(0.12 + 0.08 + 0.05 + 0.04 + 22 * 0.02, 6)

    // Assistente: 2 ok + 1 teto-diario = 3 chamadas, US$ 3.05
    expect(diag.logs.assistente.chamadas).toBe(3)
    expect(diag.logs.assistente.ok).toBe(2)
    expect(diag.logs.assistente.falhas.tetoDiario).toBe(1)
    expect(diag.logs.assistente.custoUsd).toBeCloseTo(3.05, 6)
    expect(diag.logs.assistente.porAcao.traduzir.chamadas).toBe(1)
    expect(diag.logs.assistente.porAcao.ideias.chamadas).toBe(1)
    expect(diag.logs.linhasAudioIgnoradas).toBe(1)
    expect(diag.logs.linhasInvalidas).toBe(1)
    expect(diag.logs.logsForaDaJanela).toEqual(['2026-11-20'])

    // Suspeitas: rajada curta, concentração no NPC hug no dia 08 e pressão de teto no dia 07
    const tiposSuspeita = diag.suspeitas.map(s => s.tipo)
    expect(tiposSuspeita).toContain('rajada-curta')
    expect(tiposSuspeita).toContain('concentracao-npc')
    expect(tiposSuspeita).toContain('pressao-teto')

    // Contas: 25 turnos totais (8 locais = 32%), 15 na janela (7 locais = 46.7%)
    expect(diag.contas.totalContas).toBe(2)
    expect(diag.contas.totais.turnos).toBe(25)
    expect(diag.contas.totais.turnosLocais).toBe(8)
    expect(diag.contas.totais.fracaoLocal).toBeCloseTo(8 / 25, 6)
    expect(diag.contas.totaisJanela.turnos).toBe(15)
    expect(diag.contas.totaisJanela.turnosLocais).toBe(7)
    expect(diag.contas.contas[0].id).toBe('conta-caio')
    expect(diag.contas.contas[0].fracaoLocal).toBeCloseTo(8 / 20, 6)

    // Relatório em português contém todas as seções exigidas
    const relatorio = formatarRelatorio(diag)
    expect(relatorio).toContain('Resumo dos logs LLM (conversa vs assistente)')
    expect(relatorio).toContain('teto-diario=1')
    expect(relatorio).toContain('erro HTTP/API=1')
    expect(relatorio).toContain('abortado=1')
    expect(relatorio).toContain('recusa/parse=2')
    expect(relatorio).toContain('Suspeitas de picos ou testes batendo em produção')
    expect(relatorio).toContain('Contas (contas/*.json) — turnos vs turnosLocais')
    expect(relatorio).toContain('conta-caio [iPhone Caio]')

    // Execução via CLI funciona e devolve saída legível
    const cli = spawnSync(process.execPath, [SCRIPT, '--dados', dir, '--dias', '7', '--ate', '2026-12-08'], { encoding: 'utf8' })
    expect(cli.status).toBe(0)
    expect(cli.stdout).toContain('Diagnóstico da conversa livre')
    expect(cli.stdout).toContain('conta-caio')
  })

  it('isola o episódio das 09:25 BRT, separa fallback do servidor de chamada LLM e mede esforço', () => {
    const dir = criarFixture()
    const t = Date.UTC(2026, 11, 9, 12, 25)
    gravarJsonl(dir, '2026-12-09', [
      { t: t - 60_000, npc: 'eoin', ok: true, esforco: 'medium', custoUsd: 0.05, latenciaMs: 800 },
      { t: t, npc: 'eoin', erro: 'teto-diario' },
      { t: t + 1, tipo: 'turno-local', morador: 'eoin', motivoLocal: 'provedor', detalheLocal: 'teto-diario' },
      { t: t + 2000, npc: 'eoin', erro: 'sem-chave' },
      { t: t + 3000, npc: 'eoin', erro: '500 erro' },
      { t: t + 4000, tipo: 'turno-local', morador: 'eoin', motivoLocal: 'provedor', detalheLocal: 'erro-api' },
      { t: t + 5000, npc: 'eoin', ok: true, esforco: 'medium', custoUsd: 0.07, latenciaMs: 2000 },
      { t: t + 5001, npc: 'maeve', erro: 'abortado' },
      { t: t + 5002, tipo: 'tts', npc: 'eoin', erro: 'teto-diario' },
      { t: t + 6 * 60_000, npc: 'eoin', ok: true, esforco: 'low', custoUsd: 0.02, latenciaMs: 500 },
    ])
    const opts = { dados: dir, ate: '2026-12-09', episodio: '2026-12-09T09:25:00-03:00', minutos: 5, npc: 'eoin' }
    const d = diagnosticarDados(opts)
    expect(d.logs.conversa).toMatchObject({ chamadas: 7, ok: 3, falhas: { total: 4, tetoDiario: 1, semChave: 1, erroApi: 1, abortado: 1 } })
    expect(d.logs.turnosLocaisServidor).toEqual({ total: 2, porMotivo: { 'provedor/teto-diario': 1, 'provedor/erro-api': 1 } })
    expect(d.logs.conversa.latenciaPorEsforco.medium).toMatchObject({ ok: 2, p50Ms: 800, p90Ms: 2000 })
    expect(d.logs.conversa.latenciaPorEsforco.medium.custoUsd).toBeCloseTo(0.12)
    expect(d.episodio?.centroUtc).toBe('2026-12-09T12:25:00.000Z')
    expect(d.episodio?.eventos).toHaveLength(7)
    expect(d.episodio?.eventos.every(e => e.npc === 'eoin')).toBe(true)
    const cli = spawnSync(process.execPath, [SCRIPT, '--dados', dir, '--ate', opts.ate, '--episodio', opts.episodio, '--minutos', '5', '--npc', 'eoin'], { encoding: 'utf8' })
    expect(cli.status).toBe(0)
    expect(cli.stdout).toContain('2026-12-09T12:25:00.001Z · eoin · turno-local/provedor/teto-diario')
    expect(cli.stdout).toContain('ausência de chamada não prova problema de rede/sessão')
  })

  it('falha com mensagem honesta e exit 1 quando o diretório de dados não existe', () => {
    const inexistente = join(tmpdir(), `jogo-diag-nao-existe-${Date.now()}`)
    const cli = spawnSync(process.execPath, [SCRIPT, '--dados', inexistente], { encoding: 'utf8' })
    expect(cli.status).toBe(1)
    expect(cli.stderr).toContain('Diretório de dados indisponível')
  })
})
