// Recibo de integridade: roda `npm run lexico && npm run check && npm run build` numa árvore limpa e grava um
// recibo preso ao CONTEÚDO testado, não só ao SHA. A impressão é o sha256 da árvore git sem `docs/evidencias/`
// (histórico, que nada no check lê). Squash merge e commit só de evidência mantêm a impressão; qualquer mudança
// de código, conteúdo ou ativo a troca, e o recibo deixa de valer.
//
//   npm run integridade -- --saida <pasta>                  roda as 3 etapas; grava integridade.json e integridade.txt
//   npm run integridade -- --conferir <recibo> [--ref <rev>] sai 0 só se o recibo verde vale para o commit <rev> (HEAD)
import { spawn, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const VERSAO = 1
export const ETAPAS = ['lexico', 'check', 'build']
export const COMANDO = ETAPAS.map(e => `npm run ${e}`).join(' && ')
export const EXCLUIDOS = ['docs/evidencias/']

// eslint-disable-next-line no-control-regex
export const semAnsi = t => t.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '').replace(/\r(?!\n)/g, '\n')

export const excluido = (caminho, excl = EXCLUIDOS) => excl.some(p => caminho.startsWith(p))

/** Saída de `git ls-tree -r -z --full-tree <rev>` ("<modo> <tipo> <hash>\t<caminho>" separados por \0). */
export function impressaoDeArvore(lsTreeZ, excl = EXCLUIDOS) {
  const entradas = lsTreeZ.split('\0').filter(Boolean).map(l => {
    const tab = l.indexOf('\t')
    const [modo, , hash] = l.slice(0, tab).split(' ')
    return { modo, hash, caminho: l.slice(tab + 1) }
  }).filter(e => !excluido(e.caminho, excl)).sort((a, b) => (a.caminho < b.caminho ? -1 : a.caminho > b.caminho ? 1 : 0))
  const h = createHash('sha256')
  for (const e of entradas) h.update(`${e.modo} ${e.hash} ${e.caminho}\n`)
  return { impressao: 'sha256:' + h.digest('hex'), arquivos: entradas.length }
}

/** Caminhos sujos fora dos excluídos, a partir de `git status --porcelain=v1 -z --untracked-files=all`. */
export function sujeira(porcelanaZ, excl = EXCLUIDOS) {
  const partes = porcelanaZ.split('\0')
  const fora = []
  for (let i = 0; i < partes.length; i++) {
    const p = partes[i]
    if (!p) continue
    const st = p.slice(0, 2)
    const caminho = p.slice(3)
    if (st[0] === 'R' || st[0] === 'C') i++ // renomeação: o próximo campo é o caminho antigo
    if (!excluido(caminho, excl)) fora.push(caminho)
  }
  return fora
}

/** O que o log diz de cada portão (só leitura; quem decide é o exit de cada etapa). */
export function marcasDoLog(log) {
  const t = semAnsi(log)
  const num = re => { const m = t.match(re); return m ? Number(m[1]) : null }
  return {
    lexico: /Nós novos: dentro da régua/.test(t) ? 'dentro da régua' : null,
    arquivosDeTeste: num(/Test Files\s+(\d+) passed/),
    testes: num(/Tests\s+(\d+) passed/),
    testesFalhos: num(/Tests\s+(?:\d+ passed \| )?(\d+) failed/) ?? 0,
    roteiro: (t.match(/^Roteiro .* erros: \d+$/m) || [null])[0],
    entrega: (t.match(/VALIDAÇÃO DE ENTREGA: (PASS|FAIL)/) || [])[1] ?? null,
    builds: (t.match(/✓ built in/g) || []).length,
  }
}

/** Por que o recibo NÃO vale para a árvore de impressão `impressaoAtual` (lista vazia = vale). */
export function conferirRecibo(recibo, impressaoAtual) {
  const r = recibo ?? {}
  const motivos = []
  if (r.versao !== VERSAO) motivos.push(`versão do recibo ${r.versao} ≠ ${VERSAO}`)
  if (r.comando !== COMANDO) motivos.push(`comando "${r.comando}" ≠ "${COMANDO}"`)
  if (JSON.stringify(r.excluidos) !== JSON.stringify(EXCLUIDOS)) motivos.push(`exclusões ${JSON.stringify(r.excluidos)} ≠ ${JSON.stringify(EXCLUIDOS)}`)
  const etapas = (r.etapas ?? []).map(e => e.etapa)
  if (etapas.join() !== ETAPAS.join()) motivos.push(`etapas rodadas: ${etapas.join(', ') || 'nenhuma'} (esperado ${ETAPAS.join(', ')})`)
  for (const e of r.etapas ?? []) if (e.exit !== 0) motivos.push(`npm run ${e.etapa} saiu ${e.exit}`)
  if (r.exit !== 0) motivos.push(`exit=${r.exit}`)
  if (r.limpoAntes !== true) motivos.push('árvore suja antes da execução')
  if (r.limpoDepois !== true) motivos.push('a execução alterou arquivos versionados')
  if (r.impressao !== impressaoAtual) motivos.push(`impressão da árvore ${impressaoAtual} ≠ recibo ${r.impressao}`)
  return motivos
}

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
const raiz = cwd => git(['rev-parse', '--show-toplevel'], cwd).trim()
export const impressaoDoCommit = (rev = 'HEAD', cwd = process.cwd()) =>
  impressaoDeArvore(git(['ls-tree', '-r', '-z', '--full-tree', rev], cwd))
const sujos = cwd => sujeira(git(['status', '--porcelain=v1', '-z', '--untracked-files=all'], cwd))

function rodarEtapa(etapa, cwd, saida) {
  return new Promise(ok => {
    const ini = Date.now()
    const p = spawn('npm', ['run', etapa], { cwd, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
    const tomar = d => { process.stdout.write(d); saida.push(d.toString()) }
    p.stdout.on('data', tomar)
    p.stderr.on('data', tomar)
    p.on('error', e => { saida.push(`\n[integridade] falha ao iniciar npm run ${etapa}: ${e.message}\n`); ok({ etapa, exit: 127, segundos: 0 }) })
    p.on('close', (code, sinal) => ok({ etapa, exit: code ?? 128, ...(sinal ? { sinal } : {}), segundos: Math.round((Date.now() - ini) / 100) / 10 }))
  })
}

async function rodar(cwd, pasta) {
  const antes = sujos(cwd)
  if (antes.length) {
    console.log(`árvore suja fora de ${EXCLUIDOS.join(', ')}; commite ou descarte antes (o recibo tem de valer para um commit):`)
    for (const c of antes.slice(0, 30)) console.log('  ' + c)
    return 2
  }
  const sha = git(['rev-parse', 'HEAD'], cwd).trim()
  const { impressao, arquivos } = impressaoDoCommit('HEAD', cwd)
  const inicio = new Date().toISOString()
  const log = [`# ${inicio} · ${sha.slice(0, 8)} · impressão ${impressao.slice(7, 19)} · ${COMANDO}\n\n`]
  const etapas = []
  for (const etapa of ETAPAS) {
    const r = await rodarEtapa(etapa, cwd, log)
    etapas.push(r)
    if (r.exit !== 0) break // mesma semântica do &&
  }
  const ultima = etapas.at(-1)
  const exit = etapas.length === ETAPAS.length && ultima.exit === 0 ? 0 : ultima.exit || 1
  const depois = sujos(cwd)
  if (depois.length) log.push(`\n[integridade] a execução alterou arquivos versionados: ${depois.join(', ')}\n`)
  log.push(`exit=${exit}\n`)
  const texto = semAnsi(log.join(''))
  const recibo = {
    versao: VERSAO, comando: COMANDO, sha, impressao, arquivosNaImpressao: arquivos, excluidos: EXCLUIDOS,
    inicio, fim: new Date().toISOString(),
    ambiente: { node: process.version, plataforma: `${process.platform}-${process.arch}` },
    limpoAntes: true, limpoDepois: depois.length === 0, ...(depois.length ? { sujeiraDepois: depois } : {}),
    etapas, marcas: marcasDoLog(texto), exit,
  }
  recibo.ok = conferirRecibo(recibo, impressao).length === 0
  mkdirSync(pasta, { recursive: true })
  writeFileSync(join(pasta, 'integridade.txt'), texto)
  writeFileSync(join(pasta, 'integridade.json'), JSON.stringify(recibo, null, 2) + '\n')
  console.log(`\n[integridade] ${recibo.ok ? 'VERDE' : 'VERMELHO'} · ${sha.slice(0, 8)} · ${impressao} · exit=${exit}`)
  console.log(`[integridade] recibo: ${join(pasta, 'integridade.json')} · confira com: npm run integridade -- --conferir ${join(pasta, 'integridade.json')}`)
  return recibo.ok ? 0 : (exit || 1)
}

function conferir(cwd, arq, ref) {
  if (!existsSync(arq)) { console.log(`recibo não encontrado: ${arq}`); return 2 }
  const recibo = JSON.parse(readFileSync(arq, 'utf8'))
  const sha = git(['rev-parse', `${ref}^{commit}`], cwd).trim()
  const { impressao } = impressaoDoCommit(sha, cwd)
  const motivos = conferirRecibo(recibo, impressao)
  if (!motivos.length) {
    const m = recibo.marcas ?? {}
    console.log(`recibo VALE para ${ref} (${sha.slice(0, 8)}): ${COMANDO} → exit=0 na mesma árvore (${impressao})`)
    console.log(`  rodado em ${recibo.sha?.slice(0, 8)} · ${recibo.inicio} · ${recibo.etapas.map(e => `${e.etapa} ${e.segundos}s`).join(' · ')}`)
    console.log(`  léxico: ${m.lexico} · testes: ${m.testes} em ${m.arquivosDeTeste} arquivos · entrega: ${m.entrega} · builds: ${m.builds}`)
    if (sujos(cwd).length && ref === 'HEAD') console.log('  aviso: a cópia de trabalho tem mudanças fora do commit; o recibo vale para o commit, não para elas.')
    return 0
  }
  console.log(`recibo NÃO vale para ${ref} (${sha.slice(0, 8)}):`)
  for (const m of motivos) console.log('  - ' + m)
  let conhecido = false
  try { git(['cat-file', '-e', `${recibo.sha}^{commit}`], cwd); conhecido = true } catch { /* commit do recibo fora deste clone */ }
  if (conhecido && recibo.impressao !== impressao) {
    const mudou = git(['diff', '--name-only', recibo.sha, sha], cwd).split('\n').filter(c => c && !excluido(c))
    console.log(`  mudou desde ${recibo.sha.slice(0, 8)} (${mudou.length}): ${mudou.slice(0, 20).join(', ')}${mudou.length > 20 ? ' …' : ''}`)
  }
  return 1
}

const principal = process.argv[1] && import.meta.url === new URL(`file://${resolve(process.argv[1])}`).href
if (principal) {
  const args = process.argv.slice(2)
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined }
  const cwd = raiz(process.cwd())
  if (args.includes('--conferir')) process.exit(conferir(cwd, resolve(opt('--conferir') ?? ''), opt('--ref') ?? 'HEAD'))
  const pasta = resolve(cwd, opt('--saida') ?? join(EXCLUIDOS[0], 'integridade'))
  process.exit(await rodar(cwd, pasta))
}
