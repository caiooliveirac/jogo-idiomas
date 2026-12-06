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
import { CENARIOS_CURADOS } from '../src/content/turista-cenarios.ts'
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
    resultados = classificarResultados([...varreduraMain, ...curados, ...prova])
    titulo = 'Turista do primeiro botão — diagnóstico determinístico (main + cenários curados + prova por dados)'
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

process.exit(falhou ? 1 : 0)
