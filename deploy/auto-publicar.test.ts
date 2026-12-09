import { describe, it, expect, afterEach } from 'vitest'
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_REAL = resolve(dirname(fileURLToPath(import.meta.url)), 'auto-publicar.sh')
const NODE_BIN_DIR = dirname(process.execPath)

function detectarChmodBloqueiaEscrita(): boolean {
  if (typeof process.getuid === 'function' && process.getuid() === 0) return false
  const dir = mkdtempSync(join(tmpdir(), 'auto-publicar-perm-check-'))
  try {
    chmodSync(dir, 0o555)
    try {
      writeFileSync(join(dir, 'probe'), 'x')
      return false
    } catch {
      return true
    }
  } finally {
    try {
      chmodSync(dir, 0o755)
    } catch {
      // ignora
    }
    rmSync(dir, { recursive: true, force: true })
  }
}

const CHMOD_BLOQUEIA_ESCRITA = detectarChmodBloqueiaEscrita()

interface EstadoDeploy {
  versao: number
  status: 'ok' | 'falhou'
  sha: string
  sha_curto: string
  em_producao: string
  etapa: 'clone' | 'npm_ci' | 'check' | 'build' | 'ativar' | 'no_ar'
  resumo: string
  trecho_log: string
  conversa: 'ok' | 'falhou' | 'nao_executada'
  atualizado_em: string
}

interface ChamadaStub {
  args: string[]
  stdin: string
}

const dirsTemporarios: string[] = []

function restaurarPermissoesRecursivo(dir: string) {
  try {
    chmodSync(dir, 0o755)
  } catch {
    return
  }
  const r = spawnSync('chmod', ['-R', 'u+rwx', dir], { stdio: 'ignore' })
  void r
}

afterEach(() => {
  while (dirsTemporarios.length > 0) {
    const dir = dirsTemporarios.pop()!
    restaurarPermissoesRecursivo(dir)
    rmSync(dir, { recursive: true, force: true })
  }
})

function criarExecutavel(caminho: string, conteudo: string) {
  writeFileSync(caminho, conteudo, { encoding: 'utf8', mode: 0o755 })
  chmodSync(caminho, 0o755)
}

function envBaseLimpo(pathExtra?: string, homeDir?: string): NodeJS.ProcessEnv {
  const basePath = process.env.PATH ?? '/usr/bin:/bin'
  const pathFinal = [pathExtra, NODE_BIN_DIR, basePath].filter(Boolean).join(':')
  const env: NodeJS.ProcessEnv = {
    PATH: pathFinal,
    HOME: homeDir ?? process.env.HOME ?? tmpdir(),
    COPYFILE_DISABLE: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
  }
  if (process.env.LANG !== undefined) env.LANG = process.env.LANG
  else env.LANG = 'C'
  if (process.env.LC_ALL !== undefined) env.LC_ALL = process.env.LC_ALL
  for (const chave of ['USER', 'LOGNAME', 'SHELL', 'TERM', 'TZ']) {
    if (process.env[chave] !== undefined) env[chave] = process.env[chave]
  }
  return env
}

function rodarGit(cwd: string, args: string[], homeDir?: string): string {
  const r = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...envBaseLimpo(undefined, homeDir),
      GIT_AUTHOR_NAME: 'Teste',
      GIT_AUTHOR_EMAIL: 'teste@example.com',
      GIT_COMMITTER_NAME: 'Teste',
      GIT_COMMITTER_EMAIL: 'teste@example.com',
    },
  })
  if (r.status !== 0) {
    throw new Error(`git ${args.join(' ')} falhou (${r.status}): ${r.stderr}`)
  }
  return r.stdout.trim()
}

interface AmbienteTeste {
  base: string
  tmp: string
  bare: string
  work: string
  root: string
  estado: string
  bin: string
  ghCallsFile: string
  curlCallsFile: string
  npmCallsFile: string
  shaAnterior: string
  commitar: (opts?: {
    mensagem?: string
    marcadorAutoPublicar?: string
    autoPublicarScript?: string
    activateScript?: string
    conversaScript?: string
  }) => string
  executar: (envExtra?: Record<string, string | undefined>, script?: string) => {
    status: number | null
    stdout: string
    stderr: string
  }
  lerEstado: () => EstadoDeploy
  lerDeployStatusPublico: () => EstadoDeploy
  lerChamadasGh: () => ChamadaStub[]
  lerChamadasCurl: () => ChamadaStub[]
  lerChamadasNpm: () => string[]
}

const ACTIVATE_STUB_PADRAO = `#!/usr/bin/env bash
set -euo pipefail
ROOT="\${AUTO_PUBLICAR_ROOT:?}"
SHA="\${1:?}"
RELEASE="\$ROOT/releases/\$SHA"
INCOMING="\$ROOT/releases/incoming.tgz"
if [ "\${STUB_ACTIVATE_FAIL:-0}" = "1" ]; then
  echo "ERRO activate.sh: falha simulada ao validar nginx" >&2
  exit 1
fi
rm -rf "\$RELEASE"
mkdir -p "\$RELEASE"
tar xzf "\$INCOMING" -C "\$RELEASE"
rm -f "\$INCOMING"
[ -f "\$RELEASE/index.html" ] || { echo "ERRO: sem index.html" >&2; exit 1; }
[ "\$(cat "\$RELEASE/healthz")" = "\$SHA" ] || { echo "ERRO: healthz divergente" >&2; exit 1; }
if [ "\${STUB_ACTIVATE_BLOCK_STATUS:-0}" = "1" ]; then
  mkdir -p "\$RELEASE/deploy-status.json/bloqueio"
fi
if [ "\${STUB_ACTIVATE_READONLY:-0}" = "1" ]; then
  chmod 555 "\$RELEASE"
fi
ln -sfn "\$RELEASE" "\$ROOT/current.tmp"
if mv -T "\$ROOT/current.tmp" "\$ROOT/current" 2>/dev/null; then
  :
else
  rm -f "\$ROOT/current"
  mv -f "\$ROOT/current.tmp" "\$ROOT/current"
fi
echo "activate ok \$SHA"
`

const CONVERSA_STUB_PADRAO = `#!/usr/bin/env bash
set -euo pipefail
if [ "\${STUB_CONVERSA_FAIL:-0}" = "1" ]; then
  echo "ERRO conversa: /saude nao respondeu" >&2
  exit 1
fi
echo "conversa ok \$1"
`

function criarAmbiente(opts?: { criarReleaseAnterior?: boolean }): AmbienteTeste {
  const base = mkdtempSync(join(tmpdir(), 'auto-publicar-test-'))
  dirsTemporarios.push(base)

  const tmp = join(base, 'tmp')
  const home = join(base, 'home')
  const bare = join(base, 'bare.git')
  const work = join(base, 'work')
  const root = join(base, 'root')
  const estado = join(root, '.auto')
  const bin = join(base, 'bin')
  const ghCallsFile = join(base, 'gh-calls.jsonl')
  const curlCallsFile = join(base, 'curl-calls.jsonl')
  const npmCallsFile = join(base, 'npm-calls.log')

  mkdirSync(tmp, { recursive: true })
  mkdirSync(home, { recursive: true })
  mkdirSync(bare, { recursive: true })
  mkdirSync(root, { recursive: true })
  mkdirSync(join(root, 'releases'), { recursive: true })
  mkdirSync(bin, { recursive: true })
  // Garante CommonJS nos stubs em bin/ para compatibilidade total entre Node 20, 22 e 24+.
  writeFileSync(join(bin, 'package.json'), '{"type":"commonjs"}\n', 'utf8')
  if (!existsSync(join(NODE_BIN_DIR, 'node'))) {
    symlinkSync(process.execPath, join(bin, 'node'))
  }

  rodarGit(base, ['init', '--bare', bare], home)
  rodarGit(bare, ['symbolic-ref', 'HEAD', 'refs/heads/main'], home)
  rodarGit(base, ['clone', bare, work], home)
  rodarGit(work, ['config', 'user.email', 'teste@example.com'], home)
  rodarGit(work, ['config', 'user.name', 'Teste'], home)
  rodarGit(work, ['config', 'commit.gpgsign', 'false'], home)

  // Stub de npm (CommonJS para funcionar em qualquer versão de Node sem --experimental-detect-module)
  criarExecutavel(
    join(bin, 'npm'),
    `#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const path = require('node:path')

const args = process.argv.slice(2)
const callsFile = process.env.STUB_NPM_CALLS_FILE
if (callsFile) fs.appendFileSync(callsFile, args.join(' ') + '\\n')

const failStep = process.env.STUB_NPM_FAIL_STEP || ''
const extraLog = process.env.STUB_NPM_FAIL_LOG || ''
const extraLines = Number(process.env.STUB_NPM_FAIL_LINES || '0')

function falhar(etapa) {
  if (extraLines > 0) {
    for (let i = 1; i <= extraLines; i++) {
      console.log('linha de log ' + i + ' em ' + process.cwd() + '/src/core/foo.ts')
    }
  }
  if (extraLog) {
    process.stderr.write(extraLog + '\\n')
  } else {
    console.error('Error: falha simulada em ' + etapa + ' em ' + process.cwd() + '/src/app.ts')
  }
  process.exit(1)
}

if (args[0] === 'ci') {
  console.log('npm ci ok em ' + process.cwd())
  if (failStep === 'npm_ci') falhar('npm_ci')
  process.exit(0)
}
if (args[0] === 'run' && args[1] === 'check') {
  console.log('npm run check em ' + process.cwd())
  if (failStep === 'check') falhar('check')
  process.exit(0)
}
if (args[0] === 'run' && args[1] === 'build') {
  console.log('npm run build em ' + process.cwd())
  if (failStep === 'build') falhar('build')
  fs.mkdirSync(path.join(process.cwd(), 'dist'), { recursive: true })
  fs.writeFileSync(path.join(process.cwd(), 'dist', 'index.html'), '<html>ok</html>')
  fs.mkdirSync(path.join(process.cwd(), 'dist-server'), { recursive: true })
  fs.writeFileSync(path.join(process.cwd(), 'dist-server', 'conversa.mjs'), 'export {}')
  process.exit(0)
}
console.error('comando npm inesperado: ' + args.join(' '))
process.exit(1)
`,
  )

  // Stub de gh (CommonJS)
  criarExecutavel(
    join(bin, 'gh'),
    `#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const stdin = fs.readFileSync(0, 'utf8')
const file = process.env.STUB_GH_CALLS_FILE
if (file) {
  fs.appendFileSync(file, JSON.stringify({ args: process.argv.slice(2), stdin }) + '\\n')
}
process.exit(Number(process.env.STUB_GH_EXIT || '0'))
`,
  )

  // Stub de curl (CommonJS)
  criarExecutavel(
    join(bin, 'curl'),
    `#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const stdin = fs.readFileSync(0, 'utf8')
const file = process.env.STUB_CURL_CALLS_FILE
if (file) {
  fs.appendFileSync(file, JSON.stringify({ args: process.argv.slice(2), stdin }) + '\\n')
}
process.exit(Number(process.env.STUB_CURL_EXIT || '0'))
`,
  )

  const shaAnterior = '1111111111111111111111111111111111111111'
  if (opts?.criarReleaseAnterior !== false) {
    const relAnterior = join(root, 'releases', shaAnterior)
    mkdirSync(relAnterior, { recursive: true })
    writeFileSync(join(relAnterior, 'index.html'), '<html>versao-anterior</html>')
    writeFileSync(join(relAnterior, 'healthz'), shaAnterior)
    symlinkSync(relAnterior, join(root, 'current'))
  }

  let contadorCommit = 0
  const commitar: AmbienteTeste['commitar'] = (cOpts = {}) => {
    contadorCommit++
    mkdirSync(join(work, 'deploy'), { recursive: true })
    writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'jogo-teste', version: `1.0.${contadorCommit}` }))
    criarExecutavel(join(work, 'deploy', 'activate.sh'), cOpts.activateScript ?? ACTIVATE_STUB_PADRAO)
    criarExecutavel(join(work, 'deploy', 'rollback.sh'), '#!/usr/bin/env bash\nexit 0\n')
    criarExecutavel(join(work, 'deploy', 'conversa-ativar.sh'), cOpts.conversaScript ?? CONVERSA_STUB_PADRAO)
    criarExecutavel(
      join(work, 'deploy', 'auto-publicar.sh'),
      cOpts.autoPublicarScript ?? `#!/usr/bin/env bash\n# marcador: ${cOpts.marcadorAutoPublicar ?? `versao-${contadorCommit}`}\n`,
    )
    rodarGit(work, ['add', '.'], home)
    rodarGit(work, ['commit', '-m', cOpts.mensagem ?? `commit ${contadorCommit}`], home)
    rodarGit(work, ['push', 'origin', 'main'], home)
    return rodarGit(work, ['rev-parse', 'HEAD'], home)
  }

  const executar: AmbienteTeste['executar'] = (envExtra = {}, script = SCRIPT_REAL) => {
    const env: NodeJS.ProcessEnv = {
      ...envBaseLimpo(bin, home),
      TMPDIR: tmp,
      AUTO_PUBLICAR_ROOT: root,
      AUTO_PUBLICAR_ESTADO: estado,
      AUTO_PUBLICAR_REPO: bare,
      AUTO_PUBLICAR_GITHUB_REPO: 'caiooliveirac/jogo-idiomas',
      AUTO_PUBLICAR_STATUS_URL: 'https://idiomas.mnrs.com.br/jogo/deploy-status.json',
      AUTO_PUBLICAR_SEM_GITHUB: '0',
      STUB_GH_CALLS_FILE: ghCallsFile,
      STUB_CURL_CALLS_FILE: curlCallsFile,
      STUB_NPM_CALLS_FILE: npmCallsFile,
    }
    for (const [k, v] of Object.entries(envExtra)) {
      if (v === undefined) delete env[k]
      else env[k] = v
    }
    const r = spawnSync('bash', [script], {
      cwd: base,
      env,
      encoding: 'utf8',
    })
    return { status: r.status, stdout: r.stdout, stderr: r.stderr }
  }

  const lerJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T
  const lerJsonl = (p: string): ChamadaStub[] => {
    if (!existsSync(p)) return []
    return readFileSync(p, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l) as ChamadaStub)
  }

  return {
    base,
    tmp,
    bare,
    work,
    root,
    estado,
    bin,
    ghCallsFile,
    curlCallsFile,
    npmCallsFile,
    shaAnterior,
    commitar,
    executar,
    lerEstado: () => lerJson<EstadoDeploy>(join(estado, 'estado.json')),
    lerDeployStatusPublico: () => lerJson<EstadoDeploy>(join(root, 'current', 'deploy-status.json')),
    lerChamadasGh: () => lerJsonl(ghCallsFile),
    lerChamadasCurl: () => lerJsonl(curlCallsFile),
    lerChamadasNpm: () =>
      existsSync(npmCallsFile) ? readFileSync(npmCallsFile, 'utf8').trim().split('\n').filter(Boolean) : [],
  }
}

describe('deploy/auto-publicar.sh', () => {
  it('sucesso completo: grava estado.json e current/deploy-status.json, posta status success via gh e auto-atualiza', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar({ marcadorAutoPublicar: 'v-sucesso-1' })

    const res = amb.executar()
    expect(res.status, `stdout=${res.stdout}\nstderr=${res.stderr}`).toBe(0)

    const estado = amb.lerEstado()
    const publico = amb.lerDeployStatusPublico()
    expect(publico).toEqual(estado)

    expect(Object.keys(estado).sort()).toEqual([
      'versao', 'status', 'sha', 'sha_curto', 'em_producao', 'etapa',
      'resumo', 'trecho_log', 'conversa', 'atualizado_em',
    ].sort())
    expect(estado.versao).toBe(1)
    expect(estado.status).toBe('ok')
    expect(estado.sha).toBe(sha)
    expect(estado.sha_curto).toBe(sha.slice(0, 7))
    expect(estado.em_producao).toBe(sha)
    expect(estado.etapa).toBe('no_ar')
    expect(estado.trecho_log).toBe('')
    expect(estado.conversa).toBe('ok')
    expect(estado.resumo.length).toBeGreaterThan(0)
    expect(estado.resumo.length).toBeLessThanOrEqual(140)
    expect(estado.resumo).not.toContain('\n')
    expect(estado.atualizado_em).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)

    // Site atualizado
    expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(sha)
    expect(readFileSync(join(amb.root, 'current', 'index.html'), 'utf8')).toBe('<html>ok</html>')

    // Log contém cabeçalhos das 5 etapas
    const ultimoLog = readFileSync(join(amb.estado, 'ultimo.log'), 'utf8')
    for (const etapa of ['clone', 'npm_ci', 'check', 'build', 'ativar']) {
      expect(ultimoLog).toContain(`=== etapa: ${etapa} ===`)
    }

    // Commit status enviado via gh api
    const ghCalls = amb.lerChamadasGh()
    expect(ghCalls).toHaveLength(1)
    expect(ghCalls[0].args).toEqual([
      'api',
      '--method',
      'POST',
      `repos/caiooliveirac/jogo-idiomas/statuses/${sha}`,
      '--input',
      '-',
    ])
    const payload = JSON.parse(ghCalls[0].stdin)
    expect(payload).toEqual({
      state: 'success',
      context: 'magalu/auto-publicar',
      description: estado.resumo,
      target_url: 'https://idiomas.mnrs.com.br/jogo/deploy-status.json',
    })
    expect(amb.lerChamadasCurl()).toHaveLength(0)

    // Auto-atualização atômica de auto-publicar.sh com permissão de execução
    const atualizado = join(amb.root, 'auto-publicar.sh')
    expect(existsSync(atualizado)).toBe(true)
    expect(readFileSync(atualizado, 'utf8')).toContain('# marcador: v-sucesso-1')
    expect(statSync(atualizado).mode & 0o111).not.toBe(0)
    expect(existsSync(join(amb.root, 'auto-publicar.sh.novo'))).toBe(false)
  })

  it('sucesso com conversa-ativar.sh falhando: retorna 0, mantém site no ar e registra conversa="falhou"', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar({ marcadorAutoPublicar: 'v-conversa-falhou' })

    const res = amb.executar({ STUB_CONVERSA_FAIL: '1' })
    expect(res.status).toBe(0)

    const estado = amb.lerEstado()
    expect(estado.status).toBe('ok')
    expect(estado.etapa).toBe('no_ar')
    expect(estado.em_producao).toBe(sha)
    expect(estado.conversa).toBe('falhou')
    expect(estado.trecho_log).toBe('')
    expect(readFileSync(join(amb.root, 'auto-publicar.sh'), 'utf8')).toContain('# marcador: v-conversa-falhou')
  })

  it('usa curl quando GH_TOKEN está definido, passando token via stdin (-K -) sem expor nos argumentos', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    const tokenTeste = ['gh', 'p_', 'teste0123'.repeat(3)].join('')

    const res = amb.executar({ GH_TOKEN: tokenTeste })
    expect(res.status).toBe(0)

    const curlCalls = amb.lerChamadasCurl()
    expect(curlCalls).toHaveLength(1)
    expect(curlCalls[0].args.join(' ')).not.toContain(tokenTeste)
    expect(curlCalls[0].args).toContain('-K')
    expect(curlCalls[0].args).toContain(`https://api.github.com/repos/caiooliveirac/jogo-idiomas/statuses/${sha}`)
    expect(curlCalls[0].stdin).toContain(`Authorization: Bearer ${tokenTeste}`)

    const idxData = curlCalls[0].args.indexOf('--data-binary')
    expect(idxData).toBeGreaterThan(-1)
    const payload = JSON.parse(curlCalls[0].args[idxData + 1])
    expect(payload.state).toBe('success')
    expect(payload.context).toBe('magalu/auto-publicar')
    expect(amb.lerChamadasGh()).toHaveLength(0)
  })

  for (const etapaFalha of ['npm_ci', 'check', 'build', 'ativar'] as const) {
    it(`falha na etapa ${etapaFalha}: grava falhou, preserva current/healthz, reporta estado e sai 1`, () => {
      const amb = criarAmbiente()
      const sha = amb.commitar({ marcadorAutoPublicar: `v-falha-${etapaFalha}` })

      const envExtra: Record<string, string> =
        etapaFalha === 'ativar'
          ? { STUB_ACTIVATE_FAIL: '1' }
          : { STUB_NPM_FAIL_STEP: etapaFalha }

      const res = amb.executar(envExtra)
      expect(res.status).toBe(1)

      // SHA gravado em .auto/falhou
      expect(readFileSync(join(amb.estado, 'falhou'), 'utf8').trim()).toBe(sha)

      // Versão anterior no ar preservada intacta
      expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(amb.shaAnterior)
      expect(readFileSync(join(amb.root, 'current', 'index.html'), 'utf8')).toBe('<html>versao-anterior</html>')

      // estado.json e current/deploy-status.json refletem a falha exata
      const estado = amb.lerEstado()
      const publico = amb.lerDeployStatusPublico()
      expect(publico).toEqual(estado)

      expect(estado.versao).toBe(1)
      expect(estado.status).toBe('falhou')
      expect(estado.sha).toBe(sha)
      expect(estado.sha_curto).toBe(sha.slice(0, 7))
      expect(estado.em_producao).toBe(amb.shaAnterior)
      expect(estado.etapa).toBe(etapaFalha)
      expect(estado.conversa).toBe('nao_executada')
      expect(estado.resumo).toContain(`Falha em ${etapaFalha}`)
      expect(estado.resumo.length).toBeLessThanOrEqual(140)
      expect(estado.resumo).not.toContain('\n')
      expect(estado.trecho_log).toContain(`=== etapa: ${etapaFalha} ===`)

      // Commit status failure com description <= 140
      const ghCalls = amb.lerChamadasGh()
      expect(ghCalls).toHaveLength(1)
      const payload = JSON.parse(ghCalls[0].stdin)
      expect(payload.state).toBe('failure')
      expect(payload.context).toBe('magalu/auto-publicar')
      expect(payload.description).toBe(estado.resumo)
      expect(payload.description.length).toBeLessThanOrEqual(140)
      expect(payload.target_url).toBe('https://idiomas.mnrs.com.br/jogo/deploy-status.json')

      // Não auto-atualizou o script em falha
      expect(existsSync(join(amb.root, 'auto-publicar.sh'))).toBe(false)
    })
  }

  it('reexecução no mesmo SHA que falhou: sai 0 imediatamente sem refazer build nem sobrescrever estado.json', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()

    const r1 = amb.executar({ STUB_NPM_FAIL_STEP: 'check' })
    expect(r1.status).toBe(1)

    const estadoAntes = readFileSync(join(amb.estado, 'estado.json'), 'utf8')
    const npmCallsAntes = amb.lerChamadasNpm().length
    const ghCallsAntes = amb.lerChamadasGh().length

    // Segunda execução com o mesmo SHA na main (mesmo sem STUB_NPM_FAIL_STEP)
    const r2 = amb.executar()
    expect(r2.status).toBe(0)

    expect(readFileSync(join(amb.estado, 'estado.json'), 'utf8')).toBe(estadoAntes)
    expect(amb.lerChamadasNpm().length).toBe(npmCallsAntes)
    expect(amb.lerChamadasGh().length).toBe(ghCallsAntes)
    expect(readFileSync(join(amb.estado, 'falhou'), 'utf8').trim()).toBe(sha)
  })

  it('sanitização: remove ANSI/CR, mascara todos os segredos/tokens/env/caminhos e normaliza $TMP/src/', () => {
    const amb = criarAmbiente()
    amb.commitar()

    const segredoEnvLiteral = 'ValorUltraSecretoDeEnv_987654321'
    const tokenGhp = ['gh', 'p_', 'ab12'.repeat(9)].join('')
    const tokenGho = ['gh', 'o_', 'cd34'.repeat(6)].join('')
    const tokenPat = ['github', '_', 'pat', '_', '11TESTE_', 'ef56'.repeat(4)].join('')
    const chaveAnthropic = ['sk', '-ant-', 'api03-', 'gh78'.repeat(7)].join('')
    const chaveOpenAI = ['sk', '-proj-', 'ij90'.repeat(6)].join('')
    const chaveEleven = ['sk', '_', 'kl12'.repeat(7)].join('')
    const chaveGoogle = ['AI', 'za', 'mn34'.repeat(8)].join('')
    const chaveAws = ['AK', 'IA', '0000111122223333'].join('')
    const tokenSlack = ['xo', 'xb-', '123456789012-', 'op56'.repeat(4)].join('')
    const b64url = (obj: Record<string, string>) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url')
    const jwtFalso = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: 'teste0001' })}.${'sig0'.repeat(10)}`
    expect(jwtFalso).toMatch(/^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
    const bearerSegredo = 'tok_bearer_ficticio_424242'
    const senhaUrl = 's3nh4_muito_ficticia'
    const chaveEnvLinha = 'valor_api_key_inline_999'
    const npmAuth = ['np', 'm_', 'qr78'.repeat(6)].join('')
    const yamlPassword = 'senha_yaml_sem_prefixo_777'
    const yamlToken = 'tok_yaml_sem_prefixo_666'
    const blocoPrivadoInicio = ['-----BEGIN ', 'RSA PRIVATE', ' KEY-----'].join('')
    const blocoPrivadoFim = ['-----END ', 'RSA PRIVATE', ' KEY-----'].join('')
    const blocoPrivadoBody = Buffer.from('corpo-ficticio-chave-teste-0000111122223333').toString('base64')

    const logComSegredos = [
      '\x1b[31mFAIL\x1b[0m src/core/foo.test.ts\r',
      `Erro com GitHub: ${tokenGhp} ${tokenGho} ${tokenPat}`,
      `Chaves: ${chaveAnthropic} ${chaveOpenAI} ${chaveEleven} ${chaveGoogle} ${chaveAws} ${tokenSlack}`,
      `JWT: ${jwtFalso}`,
      `Authorization: Bearer ${bearerSegredo}`,
      `URL: https://usuario:${senhaUrl}@github.com/caiooliveirac/jogo-idiomas.git`,
      `Erro ANTHROPIC_API_KEY=${chaveEnvLinha}`,
      `//registry.npmjs.org/:_authToken=${npmAuth}`,
      `password: ${yamlPassword}`,
      `token: "${yamlToken}"`,
      `Env literal vazado: ${segredoEnvLiteral}`,
      blocoPrivadoInicio,
      blocoPrivadoBody,
      blocoPrivadoFim,
      'Lendo /etc/jogo-idiomas/conversa.env e /home/ubuntu/.config/gh/hosts.yml e EACCES:/etc/jogo-idiomas/chave.txt',
      'Tambem /home/ubuntu/.ssh/id_ed25519 /home/ubuntu/.aws/credentials /home/ubuntu/.gnupg/secring.gpg',
      'Mais /home/ubuntu/.npmrc /home/ubuntu/.netrc e .env.local',
      `Error: falha com ${tokenGhp} em /etc/jogo-idiomas/conversa.env usando ${chaveAnthropic}`,
    ].join('\n')

    const res = amb.executar({
      STUB_NPM_FAIL_STEP: 'check',
      STUB_NPM_FAIL_LOG: logComSegredos,
      MINHA_CHAVE_SECRETA_TESTE: segredoEnvLiteral,
      // Variáveis não-sensíveis comuns de CI não devem causar falso positivo na sanitização
      GIT_CONFIG_KEY_0: 'safe.directory',
      GIT_AUTHOR_NAME: 'github-actions',
      SSH_AUTH_SOCK: '/tmp/ssh-agent.sock',
    })
    expect(res.status).toBe(1)

    const estadoRaw = readFileSync(join(amb.estado, 'estado.json'), 'utf8')
    const publicoRaw = readFileSync(join(amb.root, 'current', 'deploy-status.json'), 'utf8')
    const ghCalls = amb.lerChamadasGh()
    expect(ghCalls).toHaveLength(1)
    const ghPayloadRaw = ghCalls[0].stdin

    const proibidos = [
      segredoEnvLiteral,
      tokenGhp,
      tokenGho,
      tokenPat,
      chaveAnthropic,
      chaveOpenAI,
      chaveEleven,
      chaveGoogle,
      chaveAws,
      tokenSlack,
      jwtFalso,
      bearerSegredo,
      senhaUrl,
      chaveEnvLinha,
      npmAuth,
      yamlPassword,
      yamlToken,
      blocoPrivadoBody,
      '/etc/jogo-idiomas/conversa.env',
      '/etc/jogo-idiomas/chave.txt',
      '/home/ubuntu/.config/gh/hosts.yml',
      '/home/ubuntu/.ssh/id_ed25519',
      '/home/ubuntu/.aws/credentials',
      '/home/ubuntu/.gnupg/secring.gpg',
      '/home/ubuntu/.npmrc',
      '/home/ubuntu/.netrc',
      '.env.local',
      '\x1b[',
    ]

    for (const saida of [estadoRaw, publicoRaw, ghPayloadRaw]) {
      for (const segredo of proibidos) {
        expect(saida).not.toContain(segredo)
      }
    }

    const estado = amb.lerEstado()
    expect(estado.trecho_log).not.toContain('\r')
    expect(estado.trecho_log).toContain('[REDACTED]')
    expect(estado.trecho_log).toContain('[CAMINHO_OCULTO]')
    // Normalização de $TMP/src/ para <repo>/
    expect(estado.trecho_log).toContain('<repo>')
    expect(estado.trecho_log).not.toContain(amb.tmp)
    expect(estado.trecho_log).not.toContain(realpathSync(amb.tmp))
    expect(estado.resumo.length).toBeLessThanOrEqual(140)
    expect(estado.resumo).not.toContain('\n')
  })

  it('sanitização não mascara valores de variáveis não-sensíveis do ambiente CI', () => {
    const amb = criarAmbiente()
    amb.commitar()

    const res = amb.executar({
      STUB_NPM_FAIL_STEP: 'check',
      STUB_NPM_FAIL_LOG: 'Error: safe.directory mantido para github-actions em Author: Teste (passed: 17)',
      GIT_CONFIG_KEY_0: 'safe.directory',
      GIT_AUTHOR_NAME: 'github-actions',
      SSH_AUTH_SOCK: '/tmp/ssh-agent.sock',
    })
    expect(res.status).toBe(1)

    const estado = amb.lerEstado()
    expect(estado.trecho_log).toContain('safe.directory')
    expect(estado.trecho_log).toContain('github-actions')
    expect(estado.trecho_log).toContain('Author: Teste')
    expect(estado.trecho_log).toContain('passed: 17')
  })

  it('limita trecho_log às últimas ~35 linhas e no máximo 3500 caracteres', () => {
    const amb = criarAmbiente()
    amb.commitar()

    const res = amb.executar({
      STUB_NPM_FAIL_STEP: 'build',
      STUB_NPM_FAIL_LINES: '80',
      STUB_NPM_FAIL_LOG: `Error: ${'x'.repeat(250)}`,
    })
    expect(res.status).toBe(1)

    const estado = amb.lerEstado()
    expect(estado.trecho_log.split('\n').length).toBeLessThanOrEqual(35)
    expect(estado.trecho_log.length).toBeLessThanOrEqual(3500)
    expect(estado.resumo.length).toBeLessThanOrEqual(140)
    expect(estado.trecho_log).toContain('<repo>/src/core/foo.ts')
  })

  it('resiliência em sucesso: gh/curl falhando e current/ sem escrita não impedem deploy nem auto-atualização', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar({ marcadorAutoPublicar: 'v-resiliente-ok' })

    const res = amb.executar({
      GH_TOKEN: ['gh', 'p_', 'invalido000011112222'].join(''),
      STUB_CURL_EXIT: '1',
      STUB_GH_EXIT: '1',
      ...(CHMOD_BLOQUEIA_ESCRITA ? { STUB_ACTIVATE_READONLY: '1' } : { STUB_ACTIVATE_BLOCK_STATUS: '1' }),
    })
    expect(res.status, `stdout=${res.stdout}\nstderr=${res.stderr}`).toBe(0)

    // Site atualizado mesmo quando não é possível gravar current/deploy-status.json
    expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(sha)
    // estado.json gravado em .auto/ mesmo sem conseguir gravar current/deploy-status.json
    const estado = amb.lerEstado()
    expect(estado.status).toBe('ok')
    expect(estado.etapa).toBe('no_ar')
    expect(estado.em_producao).toBe(sha)
    const statusPublico = join(amb.root, 'current', 'deploy-status.json')
    if (CHMOD_BLOQUEIA_ESCRITA) {
      expect(existsSync(statusPublico)).toBe(false)
    } else {
      expect(statSync(statusPublico).isDirectory()).toBe(true)
    }
    // Nenhum arquivo temporário órfão em current/
    expect(readdirSync(join(amb.root, 'current')).filter((f) => f.includes('.deploy-status.json.tmp'))).toEqual([])
    // Auto-atualização do script ainda executada
    expect(readFileSync(join(amb.root, 'auto-publicar.sh'), 'utf8')).toContain('# marcador: v-resiliente-ok')
  })

  it('resiliência em falha: gh falhando e current/ sem escrita ainda gravam falhou, estado.json e preservam o site', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()

    // Impede escrita em current/deploy-status.json (chmod 555 quando suportado; diretório bloqueador se root/CAP_DAC_OVERRIDE)
    const targetCurrent = join(amb.root, 'releases', amb.shaAnterior)
    expect(lstatSync(join(amb.root, 'current')).isSymbolicLink()).toBe(true)
    if (CHMOD_BLOQUEIA_ESCRITA) {
      chmodSync(targetCurrent, 0o555)
    } else {
      mkdirSync(join(targetCurrent, 'deploy-status.json', 'bloqueio'), { recursive: true })
    }

    const res = amb.executar({
      STUB_NPM_FAIL_STEP: 'check',
      STUB_GH_EXIT: '1',
    })
    expect(res.status, `stdout=${res.stdout}\nstderr=${res.stderr}`).toBe(1)

    expect(readFileSync(join(amb.estado, 'falhou'), 'utf8').trim()).toBe(sha)
    expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(amb.shaAnterior)
    expect(readFileSync(join(amb.root, 'current', 'index.html'), 'utf8')).toBe('<html>versao-anterior</html>')

    const estado = amb.lerEstado()
    expect(estado.status).toBe('falhou')
    expect(estado.etapa).toBe('check')
    expect(estado.em_producao).toBe(amb.shaAnterior)
    const statusPublico = join(amb.root, 'current', 'deploy-status.json')
    if (CHMOD_BLOQUEIA_ESCRITA) {
      expect(existsSync(statusPublico)).toBe(false)
    } else {
      expect(statSync(statusPublico).isDirectory()).toBe(true)
    }
    expect(readdirSync(targetCurrent).filter((f) => f.includes('.deploy-status.json.tmp'))).toEqual([])
  })

  it('resiliência em renameSync (EISDIR): limpa temporário órfão em current/ e mantém deploy verde', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar({ marcadorAutoPublicar: 'v-eisdir-ok' })

    const res = amb.executar({
      STUB_ACTIVATE_BLOCK_STATUS: '1',
      AUTO_PUBLICAR_SEM_GITHUB: '1',
    })
    expect(res.status).toBe(0)
    expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(sha)
    expect(statSync(join(amb.root, 'current', 'deploy-status.json')).isDirectory()).toBe(true)
    expect(readdirSync(join(amb.root, 'current')).filter((f) => f.includes('.deploy-status.json.tmp'))).toEqual([])
    expect(amb.lerEstado().status).toBe('ok')
    expect(readFileSync(join(amb.root, 'auto-publicar.sh'), 'utf8')).toContain('# marcador: v-eisdir-ok')
  })

  it('falha sem current prévio e com AUTO_PUBLICAR_SEM_GITHUB=1: grava estado.json com em_producao="" e não chama GitHub', () => {
    const amb = criarAmbiente({ criarReleaseAnterior: false })
    const sha = amb.commitar()

    const res = amb.executar({
      STUB_NPM_FAIL_STEP: 'npm_ci',
      AUTO_PUBLICAR_SEM_GITHUB: '1',
    })
    expect(res.status).toBe(1)

    const estado = amb.lerEstado()
    expect(estado.status).toBe('falhou')
    expect(estado.sha).toBe(sha)
    expect(estado.em_producao).toBe('')
    expect(estado.etapa).toBe('npm_ci')
    expect(estado.conversa).toBe('nao_executada')
    expect(existsSync(join(amb.root, 'current'))).toBe(false)
    expect(amb.lerChamadasGh()).toHaveLength(0)
    expect(amb.lerChamadasCurl()).toHaveLength(0)
  })

  it('falha na etapa clone: registra etapa="clone", sanitiza credenciais na URL e sai 1', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    const gitReal = spawnSync('bash', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim()
    expect(gitReal.length).toBeGreaterThan(0)

    // Wrapper de git que repassa ls-remote mas falha em clone imprimindo URL com credencial
    criarExecutavel(
      join(amb.bin, 'git'),
      `#!/usr/bin/env bash
if [ "\${1:-}" = "clone" ]; then
  echo "fatal: unable to access 'https://bot:senha_git_clone_999@github.com/caiooliveirac/jogo-idiomas.git/': Failed" >&2
  exit 128
fi
exec "${gitReal}" "$@"
`,
    )

    const res = amb.executar()
    expect(res.status).toBe(1)

    const estado = amb.lerEstado()
    expect(estado.status).toBe('falhou')
    expect(estado.sha).toBe(sha)
    expect(estado.etapa).toBe('clone')
    expect(estado.em_producao).toBe(amb.shaAnterior)
    expect(estado.trecho_log).not.toContain('senha_git_clone_999')
    expect(estado.resumo).not.toContain('senha_git_clone_999')
    expect(estado.trecho_log).toContain('https://[REDACTED]@github.com/caiooliveirac/jogo-idiomas.git/')
  })

  it('instala o script autocontido e reporta clone falho na primeira execução instalada', () => {
    const amb = criarAmbiente()
    const primeiro = amb.commitar({ autoPublicarScript: readFileSync(SCRIPT_REAL, 'utf8') })
    expect(amb.executar().status).toBe(0)
    const instalado = join(amb.root, 'auto-publicar.sh')
    expect(readFileSync(instalado, 'utf8')).toBe(readFileSync(SCRIPT_REAL, 'utf8'))
    const segundo = amb.commitar()
    const git = spawnSync('bash', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim()
    criarExecutavel(join(amb.bin, 'git'), `#!/usr/bin/env bash
if [ "$1" = clone ]; then echo 'fatal: clone indisponível' >&2; exit 128; fi
exec "${git}" "$@"
`)
    expect(amb.executar({}, instalado).status).toBe(1)
    expect(amb.lerEstado()).toMatchObject({ sha: segundo, etapa: 'clone', em_producao: primeiro })
    expect(amb.lerEstado().trecho_log).toContain('clone indisponível')
    expect(readFileSync(join(amb.estado, 'falhou'), 'utf8').trim()).toBe(segundo)
    expect(amb.executar({}, instalado).status).toBe(0)
  })

  it.each(['env', 'process.env', 'gigante'])('oculta log de ambiente ou leitura insegura: %s', modo => {
    const amb = criarAmbiente()
    amb.commitar()
    const valor = 'valor arbitrário de teste'
    const log = modo === 'env' ? `CONFIG_LOCAL=${valor}\ncontinuação privada`
      : modo === 'process.env' ? `process.env = { CONFIG_LOCAL: "${valor}" }`
      : `Error: ${valor}` + 'x'.repeat(110_000)
    expect(amb.executar({ STUB_NPM_FAIL_STEP: 'check', STUB_NPM_FAIL_LOG: log }).status).toBe(1)
    expect(amb.lerEstado().trecho_log).toContain('[REDACTED]')
    for (const texto of [JSON.stringify(amb.lerEstado()), JSON.stringify(amb.lerDeployStatusPublico()), amb.lerChamadasGh()[0].stdin]) {
      expect(texto).not.toContain(valor)
      expect(texto).not.toContain('continuação privada')
    }
  })

  it('redige valores especiais e múltiplos pares sem comprometer escape JSON', () => {
    const amb = criarAmbiente()
    amb.commitar()
    const valor = 'segredo-fictício "aspas" \\ barra'
    const log = [
      `Error: ${JSON.stringify(valor)}`,
      'Erro: password="valor especial fictício" token=outro-valor-fictício',
      'Error: diagnóstico "entre aspas" \\ literal \x01\x1b[31mtexto\x1b[0m',
    ].join('\n')
    expect(amb.executar({ STUB_NPM_FAIL_STEP: 'check', STUB_NPM_FAIL_LOG: log, MINHA_SENHA: valor }).status).toBe(1)
    const estado = amb.lerEstado()
    expect(amb.lerDeployStatusPublico()).toEqual(estado)
    expect(JSON.parse(amb.lerChamadasGh()[0].stdin).description).toBe(estado.resumo)
    expect(estado.trecho_log).toContain('diagnóstico "entre aspas" \\ literal texto')
    for (const campo of [estado.resumo, estado.trecho_log]) {
      expect(campo).not.toContain('segredo-fictício')
      expect(campo).not.toContain('valor especial fictício')
      expect(campo).not.toContain('outro-valor-fictício')
      expect(campo).not.toContain('\x01')
      expect(campo).not.toContain('\x1b')
    }
  })

  it.each(['vazio', 'ausente'])('reporte de clone com ultimo.log %s preserva marcador de falha', modo => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    const git = spawnSync('bash', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim()
    const acao = modo === 'vazio' ? ': >' : 'rm -f'
    criarExecutavel(join(amb.bin, 'git'), `#!/usr/bin/env bash
if [ "$1" = clone ]; then ${acao} "$AUTO_PUBLICAR_ESTADO/ultimo.log"; exit 128; fi
exec "${git}" "$@"
`)
    expect(amb.executar().status).toBe(1)
    expect(amb.lerEstado()).toMatchObject({ sha, etapa: 'clone', resumo: 'Falha em clone', trecho_log: '' })
    expect(readFileSync(join(amb.estado, 'falhou'), 'utf8').trim()).toBe(sha)
    expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(amb.shaAnterior)
  })

  it('erro do Node no reporte não impede sucesso nem altera o marcador de falha', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    criarExecutavel(join(amb.bin, 'node'), `#!/usr/bin/env bash
if [ "$1" = --input-type=module ]; then exit 17; fi
exec "${process.execPath}" "$@"
`)
    mkdirSync(amb.estado, { recursive: true })
    writeFileSync(join(amb.estado, 'falhou'), amb.shaAnterior)
    expect(amb.executar().status).toBe(0)
    expect(readFileSync(join(amb.root, 'current', 'healthz'), 'utf8')).toBe(sha)
    expect(existsSync(join(amb.root, 'auto-publicar.sh'))).toBe(true)
    expect(readFileSync(join(amb.estado, 'falhou'), 'utf8')).toBe(amb.shaAnterior)
    const falha = amb.commitar()
    expect(amb.executar({ STUB_NPM_FAIL_STEP: 'check' }).status).toBe(1)
    expect(readFileSync(join(amb.estado, 'falhou'), 'utf8').trim()).toBe(falha)
    expect(amb.executar().status).toBe(0)
  })

  it.each(['22', '28'])('curl indisponível (%s) e gh sem autorização não impedem atualização', codigo => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    expect(amb.executar({ GH_TOKEN: 'valor-ficticio', STUB_CURL_EXIT: codigo, STUB_GH_EXIT: '1' }).status).toBe(0)
    expect(amb.lerChamadasCurl()).toHaveLength(1)
    expect(amb.lerChamadasGh()).toHaveLength(1)
    expect(amb.lerEstado().sha).toBe(sha)
    expect(existsSync(join(amb.root, 'auto-publicar.sh'))).toBe(true)
  })

  it('log acima do limite de leitura é omitido sem perder o estado de falha', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    expect(amb.executar({ STUB_NPM_FAIL_STEP: 'build', STUB_NPM_FAIL_LINES: '5000' }).status).toBe(1)
    expect(statSync(join(amb.estado, 'ultimo.log')).size).toBeGreaterThan(256 * 1024)
    expect(amb.lerEstado()).toMatchObject({ sha, etapa: 'build', status: 'falhou' })
    expect(amb.lerEstado().trecho_log).toContain('limite de leitura segura')
    expect(amb.lerEstado().trecho_log.length).toBeLessThanOrEqual(3500)
  })

  it('gh inexistente no PATH não impede um deploy nem sua auto-atualização', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar()
    const minimo = join(amb.base, 'bin-minimo')
    mkdirSync(minimo)
    for (const cmd of ['bash', 'node', 'git', 'cut', 'cat', 'mkdir', 'rmdir', 'flock', 'mktemp', 'chmod', 'rm', 'cp', 'mv', 'ln', 'tar', 'gzip', 'timeout']) {
      const caminho = spawnSync('bash', ['-c', 'command -v "$1"', '--', cmd], { encoding: 'utf8' }).stdout.trim()
      if (caminho) symlinkSync(caminho, join(minimo, cmd))
    }
    rmSync(join(amb.bin, 'gh'))
    expect(amb.executar({ PATH: `${amb.bin}:${minimo}` }).status).toBe(0)
    expect(amb.lerEstado()).toMatchObject({ sha, status: 'ok' })
    expect(existsSync(join(amb.root, 'auto-publicar.sh'))).toBe(true)
  })

  it('portabilidade sem flock (ex.: macOS) e com TMPDIR terminando em /: usa lock atômico via mkdir, publica e limpa lock.d', () => {
    const amb = criarAmbiente()
    const sha = amb.commitar({ marcadorAutoPublicar: 'v-sem-flock' })

    // Monta um PATH sem `flock` (copiando symlinks dos diretórios do PATH, omitindo `flock`)
    const binSemFlock = join(amb.base, 'bin-sem-flock')
    mkdirSync(binSemFlock, { recursive: true })
    const dirs = [NODE_BIN_DIR, ...(process.env.PATH ?? '/usr/bin:/bin').split(':')].filter(Boolean)
    for (const d of dirs) {
      if (!existsSync(d)) continue
      for (const nome of readdirSync(d)) {
        if (nome === 'flock' || nome === 'npm' || nome === 'gh' || nome === 'curl') continue
        const destino = join(binSemFlock, nome)
        if (!existsSync(destino)) {
          try {
            symlinkSync(join(d, nome), destino)
          } catch {
            // ignora entradas inacessíveis
          }
        }
      }
    }
    if (!existsSync(join(binSemFlock, 'node'))) {
      symlinkSync(process.execPath, join(binSemFlock, 'node'))
    }
    const pathSemFlock = `${amb.bin}:${binSemFlock}`

    // 1. Quando lock.d já existe (outro deploy em andamento), sai 0 sem executar build
    mkdirSync(join(amb.estado, 'lock.d'), { recursive: true })
    const rBloqueado = amb.executar({ PATH: pathSemFlock, TMPDIR: `${amb.tmp}/` })
    expect(rBloqueado.status, `stdout=${rBloqueado.stdout}\nstderr=${rBloqueado.stderr}`).toBe(0)
    expect(amb.lerChamadasNpm()).toHaveLength(0)
    expect(existsSync(join(amb.estado, 'estado.json'))).toBe(false)
    rmSync(join(amb.estado, 'lock.d'), { recursive: true, force: true })

    // 2. Com lock livre e TMPDIR com barra no final (padrão macOS), executa normalmente e limpa lock.d
    const rOk = amb.executar({ PATH: pathSemFlock, TMPDIR: `${amb.tmp}/` })
    expect(rOk.status, `stdout=${rOk.stdout}\nstderr=${rOk.stderr}`).toBe(0)
    expect(existsSync(join(amb.estado, 'lock.d'))).toBe(false)
    const estado = amb.lerEstado()
    expect(estado.status).toBe('ok')
    expect(estado.etapa).toBe('no_ar')
    expect(estado.em_producao).toBe(sha)
    expect(readFileSync(join(amb.root, 'auto-publicar.sh'), 'utf8')).toContain('# marcador: v-sem-flock')
  })
})
