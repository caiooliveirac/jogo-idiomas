// Relatório de zonas (docs/zonas.md): em que cidades, motor e registros compartilhados a branch mexe,
// e quem mais está mexendo na mesma zona agora (PRs abertos de qualquer origem: Mission, Claude, Castro, Copilot…).
// Uso: npm run zonas                     diff da branch contra origin/main
//      npm run zonas -- <base>           diff contra outra base
//      npm run zonas -- --abertos        também lista os PRs abertos por zona e avisa quem divide a sua
//      npm run zonas -- --estrito        sai 1 se misturar cidades, sair da zona ou dividir zona com PR aberto
import { execFileSync } from 'node:child_process'
import { indiceDeCenas, relatorioZonas } from '../src/core/zonas.ts'

const args = process.argv.slice(2)
const estrito = args.includes('--estrito')
const abertos = args.includes('--abertos') || estrito
const base = args.find(a => !a.startsWith('--')) ?? 'origin/main'
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()
const cenas = indiceDeCenas(git('ls-files').split('\n'))
let problema = false

let arquivos = []
try {
  const ponto = git('merge-base', 'HEAD', base)
  arquivos = git('diff', '--name-only', ponto, 'HEAD').split('\n').filter(Boolean)
    .filter(f => !f.startsWith('docs/evidencias/') && !f.startsWith('docs/missoes/'))
} catch { console.log(`zonas: sem base ${base} nesta cópia; só os PRs abertos`) }
const r = relatorioZonas(arquivos, cenas)
if (arquivos.length) {
  for (const [z, fs] of Object.entries(r.zonas).sort()) console.log(`${z.padEnd(18)} ${fs.length} arquivo(s): ${fs.slice(0, 6).join(', ')}${fs.length > 6 ? ' …' : ''}`)
  if (r.misturou) { problema = true; console.log(`\n⚠ mistura cidades (${r.cidades.join(', ')}): missão de cidade mexe só na sua.`) }
  if (r.cidades.length && r.foraDaCidade.length) { problema = true; console.log(`\n⚠ missão de cidade fora da zona: ${r.foraDaCidade.join(', ')}. Se for inevitável, diga no PR por quê.`) }
} else console.log('zonas: nenhum arquivo mudado nesta branch')

if (abertos) {
  // Qualquer gatilho abre PR (fila do Mission, sessão do Claude, Castro, Copilot): o PR aberto é quem ocupa a zona.
  const gh = (...a) => JSON.parse(execFileSync('gh', ['api', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
  let prs = []
  try { prs = gh('repos/{owner}/{repo}/pulls?state=open&per_page=100') } catch { console.log('\nzonas: sem `gh` autenticado aqui; não consegui ver os PRs abertos') }
  const minha = new Set(Object.keys(r.zonas).filter(z => z.startsWith('cidade:') || z === 'motor' || z === 'motor-npc'))
  const branch = (() => { try { return git('rev-parse', '--abbrev-ref', 'HEAD') } catch { return '' } })()
  if (prs.length) console.log('\nPRs abertos por zona:')
  for (const p of prs) {
    if (p.head?.ref === branch) continue
    let fs = []
    try { fs = gh(`repos/{owner}/{repo}/pulls/${p.number}/files?per_page=100`).map(f => f.filename) } catch { continue }
    const z = Object.keys(relatorioZonas(fs, cenas).zonas).filter(x => x.startsWith('cidade:') || x === 'motor' || x === 'motor-npc')
    const divide = z.filter(x => minha.has(x))
    console.log(`  #${p.number}${p.draft ? ' (rascunho)' : ''} ${p.head?.ref ?? ''}: ${z.join(', ') || 'só docs/compartilhado'}${divide.length ? `  ⚠ divide ${divide.join(', ')} com você` : ''}`)
    if (divide.length) problema = true
  }
}
process.exit(estrito && problema ? 1 : 0)
