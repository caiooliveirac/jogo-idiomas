// CLI de comando único: "O turista do primeiro botão" (issue #49 / #50).
// 100% local, determinístico e sem rede.
// Uso:
//   npm run turista
//   npm run turista -- --dados src/content/data/turista-prova.json
//   npm run turista -- --json
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { world } from '../src/content/world.ts'
import { rpg } from '../src/content/rpg.ts'
import { DISCOVERIES } from '../src/content/descobertas/index.ts'
import { CENARIOS_CURADOS } from '../src/content/turista-cenarios.ts'
import { auditDiscoveriesFirstButton } from '../src/core/descobertas.ts'
import {
  classificarResultados,
  executarCenariosCurados,
  executarEncomendaDados,
  formatarRelatorio,
  temRegressao,
  varrerMundoPrimeiroBotao,
} from '../src/core/turista.ts'

const args = process.argv.slice(2)
let dadosPath = null
let asJson = false

for (let i = 0; i < args.length; i++) {
  const arg = args[i]
  if (arg === '--json') {
    asJson = true
  } else if (arg === '--dados') {
    dadosPath = args[++i] ?? null
    if (!dadosPath || dadosPath.startsWith('--')) {
      console.error('Erro: informe o caminho do arquivo JSON após --dados')
      process.exit(1)
    }
  } else if (arg.startsWith('--dados=')) {
    dadosPath = arg.slice('--dados='.length)
    if (!dadosPath) {
      console.error('Erro: informe o caminho do arquivo JSON após --dados=')
      process.exit(1)
    }
  } else if (arg === '--help' || arg === '-h') {
    console.log('Uso: node scripts/turista.mjs [--dados <caminho.json>] [--json]')
    process.exit(0)
  } else {
    console.error(`Argumento desconhecido: ${arg}`)
    process.exit(1)
  }
}

const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const provaPadraoPath = resolve(repoRoot, 'src/content/data/turista-prova.json')

let resultados
let titulo

try {
  if (dadosPath) {
    const absPath = resolve(process.cwd(), dadosPath)
    const raw = JSON.parse(readFileSync(absPath, 'utf8'))
    resultados = executarEncomendaDados(raw, { rpg })
    titulo = `Turista do primeiro botão — encomenda por dados (${dadosPath})`
  } else {
    const varreduraMain = varrerMundoPrimeiroBotao(world, undefined, { rpg })
    const curados = executarCenariosCurados(world, CENARIOS_CURADOS, undefined, { rpg })
    const provaRaw = JSON.parse(readFileSync(provaPadraoPath, 'utf8'))
    const prova = executarEncomendaDados(provaRaw, { rpg })
    const descobertas = auditDiscoveriesFirstButton(DISCOVERIES, world, undefined, { rpg })
    const classificados = classificarResultados([...varreduraMain, ...curados, ...prova, ...descobertas])
    const regDescoberta = new Map(
      descobertas
        .filter(r => r.classificacao === 'regressao')
        .map(r => [`${r.id}::${r.nivel}::${r.estrategia}`, r.motivoClassificacao]),
    )
    resultados = classificados.map(r => {
      const motivo = regDescoberta.get(`${r.id}::${r.nivel}::${r.estrategia}`)
      return motivo && r.classificacao !== 'regressao'
        ? { ...r, classificacao: 'regressao', motivoClassificacao: motivo }
        : r
    })
    titulo = 'Turista do primeiro botão — diagnóstico determinístico (main + cenários curados + prova por dados + descobertas)'
  }
} catch (err) {
  console.error(`Erro ao executar simulador: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
}

const falhou = temRegressao(resultados)

if (asJson) {
  const payload = {
    titulo,
    regressao: falhou,
    resumo: {
      total: resultados.length,
      ok: resultados.filter(r => r.classificacao === 'ok').length,
      observacaoEditorial: resultados.filter(r => r.classificacao === 'observacao-editorial').length,
      regressao: resultados.filter(r => r.classificacao === 'regressao').length,
    },
    resultados,
  }
  console.log(JSON.stringify(payload, null, 2))
} else {
  console.log(formatarRelatorio(resultados, titulo))
}

// exitCode, não process.exit(): com stdout em pipe, sair à força corta o JSON grande no meio (o teste da CLI lia ~145 KB de ~149 KB).
process.exitCode = falhou ? 1 : 0
