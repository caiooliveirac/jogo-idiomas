// Motor visual · passo 4 (VPS): baixa o GLB e o render de um modelo do Tripo Studio para o vault.
// A nuvem do Claude não alcança o CDN do Tripo; a VPS sim. Usa o cliente MCP ~/.config/tripo/tripo.mjs (tripo_get_model_asset).
// Uso: node scripts/visual/baixar-tripo.mjs <vault> <cidade> <peca> <model_id>
// Saída: <vault>/arte/cidades/<cidade>/tripo/<peca>.glb, <peca>-render.png e <peca>.json (sem URLs assinadas); commit+push no branch do vault.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const [vault, cidade, peca, modelId] = process.argv.slice(2)
if (!vault || !cidade || !peca || !modelId) { console.error('uso: baixar-tripo.mjs <vault> <cidade> <peca> <model_id>'); process.exit(1) }
const tripoDir = join(homedir(), '.config/tripo')
const dir = join(vault, 'arte/cidades', cidade, 'tripo'); mkdirSync(dir, { recursive: true })

const bruto = execFileSync('node', [join(tripoDir, 'tripo.mjs'), 'call', 'tripo_get_model_asset', JSON.stringify({ model_id: modelId })],
  { cwd: tripoDir, encoding: 'utf8', maxBuffer: 16 << 20 })
const m = JSON.parse(bruto)?.structuredContent?.model
if (!m?.model_url) { console.error(`${peca}: tripo_get_model_asset sem model_url (${bruto.slice(0, 200).replace(/https?:\S+/g, '<url>')})`); process.exit(1) }

async function baixa(url, destino) {
  for (let t = 1; t <= 3; t++) {
    const r = await fetch(url).catch(e => ({ ok: false, status: e.message }))
    if (r.ok) { writeFileSync(destino, Buffer.from(await r.arrayBuffer())); return }
    console.warn(`${peca}: download falhou (${r.status}), tentativa ${t}/3`); await new Promise(ok => setTimeout(ok, 3000 * t))
  }
  throw new Error(`${peca}: não baixou ${destino}`)
}

const ext = (new URL(m.model_url).pathname.match(/\.(glb|fbx|obj|zip)$/i)?.[1] ?? 'glb').toLowerCase()
const glb = join(dir, `${peca}.${ext}`)
await baixa(m.model_url, glb)
const arquivos = [glb]
if (m.image_url) {
  const tmp = join(dir, `.${peca}-render.tmp`), png = join(dir, `${peca}-render.png`)
  await baixa(m.image_url, tmp)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, png]); unlinkSync(tmp)
  arquivos.push(png)
}
// metadados sem nenhuma URL (as do Tripo são assinadas)
const limpo = Object.fromEntries(Object.entries(m).filter(([k, v]) => !/url/i.test(k) && !(typeof v === 'string' && /^https?:/.test(v))))
writeFileSync(join(dir, `${peca}.json`), JSON.stringify({ peca, cidade, model_id: modelId, baixadoEm: new Date().toISOString(), ...limpo }, null, 1))
arquivos.push(join(dir, `${peca}.json`))

for (const f of arquivos) console.log(f, (statSync(f).size / 1048576).toFixed(1) + ' MB')
// flock: conceitos.mjs e baixar-tripo.mjs rodam juntos no mesmo worktree; sem trava os pull/commit colidem
const git = (...a) => execFileSync('flock', ['/tmp/jogo-vault-git.lock', 'git', '-C', vault, ...a], { stdio: 'inherit' })
git('add', ...arquivos)
git('commit', '-qm', `tripo ${cidade}/${peca} (${modelId})`)
// SEM_PUSH=1: só commit (para baixar vários e empurrar uma vez no fim)
if (!process.env.SEM_PUSH) try { git('pull', '-q', '--rebase', '--autostash'); git('push', '-q') } catch (e) { console.error('push falhou', e.message) }
