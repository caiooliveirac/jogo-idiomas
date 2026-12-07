// Relatório de zonas do diff atual (docs/zonas.md): quais cidades, motor e registros compartilhados a branch toca.
// Uso: npm run zonas                     diff contra origin/main (ou a base passada)
//      npm run zonas -- <base>           diff contra outra base
//      npm run zonas -- --estrito        sai 1 se misturar cidades ou sair da zona sem motivo no PR
import { execFileSync } from 'node:child_process'
import { indiceDeCenas, relatorioZonas } from '../src/core/zonas.ts'

const args = process.argv.slice(2)
const estrito = args.includes('--estrito')
const base = args.find(a => !a.startsWith('--')) ?? 'origin/main'
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim()

let ponto
try { ponto = git('merge-base', 'HEAD', base) } catch { console.log(`zonas: sem base ${base} nesta cópia; nada a conferir`); process.exit(0) }
const arquivos = git('diff', '--name-only', ponto, 'HEAD').split('\n').filter(Boolean)
  .filter(f => !f.startsWith('docs/evidencias/') && !f.startsWith('docs/missoes/'))
const r = relatorioZonas(arquivos, indiceDeCenas(git('ls-files').split('\n')))
if (!arquivos.length) { console.log('zonas: nenhum arquivo mudado'); process.exit(0) }
for (const [z, fs] of Object.entries(r.zonas).sort()) console.log(`${z.padEnd(18)} ${fs.length} arquivo(s): ${fs.slice(0, 6).join(', ')}${fs.length > 6 ? ' …' : ''}`)
if (r.misturou) console.log(`\n⚠ mistura cidades (${r.cidades.join(', ')}): missão de cidade mexe só na sua.`)
if (r.cidades.length && r.foraDaCidade.length) console.log(`\n⚠ missão de cidade fora da zona: ${r.foraDaCidade.join(', ')}. Se for inevitável, diga no PR por quê.`)
process.exit(estrito && (r.misturou || (r.cidades.length && r.foraDaCidade.length)) ? 1 : 0)
