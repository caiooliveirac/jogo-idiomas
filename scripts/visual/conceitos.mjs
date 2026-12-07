// Motor visual · passo 3 (VPS): gera os conceitos pendentes de pedidos.json pela oficina (~/bin/conceito.sh = codex exec + image_gen,
// assinatura do ChatGPT) e faz commit+push de cada imagem assim que sai, para a galeria crescer peça a peça.
// Uso: node scripts/visual/conceitos.mjs <vault> <cidade> [peca ...]   (pula o que já existe; apague o PNG para refazer)
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
const [vault, cidade, ...so] = process.argv.slice(2)
const pedidos = JSON.parse(readFileSync(join(vault, 'arte/cidades', cidade, 'prompts/pedidos.json'), 'utf8'))
// flock: conceitos.mjs e baixar-tripo.mjs rodam juntos no mesmo worktree; sem trava os pull/commit colidem
const git = (...a) => execFileSync('flock', ['/tmp/jogo-vault-git.lock', 'git', '-C', vault, ...a], { stdio: 'inherit' })
for (const p of pedidos) {
  if (so.length && !so.includes(p.peca)) continue
  const saida = join(vault, p.saida)
  if (existsSync(saida)) { console.log('já existe', p.saida); continue }
  const refs = p.refs.map(r => join(vault, r)).filter(existsSync)
  mkdirSync(dirname(saida), { recursive: true })
  console.log('gerando', p.saida, refs.length, 'refs')
  try { execFileSync(join(homedir(), 'bin/conceito.sh'), [saida, join(vault, p.prompt), ...refs], { stdio: 'inherit', timeout: 15 * 60e3 }) }
  catch (e) { console.error('falhou', p.saida, e.message); continue }
  git('add', dirname(p.saida)); git('commit', '-qm', `conceito ${cidade}/${p.peca}/${p.tipo}`)
  try { git('pull', '-q', '--rebase', '--autostash'); git('push', '-q') } catch (e) { console.error('push falhou', e.message) }
}
