// Gera o mp3 que falta em public/voz/ pela API da ElevenLabs (T-07). Roda onde a chave está:
// ELEVENLABS_API_KEY no ambiente ou num .env (--env caminho). Não imprime a chave.
// Arquivo que já existe não é pedido de novo; o nome do arquivo é o cache.
//   node scripts/gerar-vozes.mjs [pasta-do-manifesto] [--env /caminho/.env] [--max 5000] [--dry]
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null }
const dir = args.find((a, i) => !a.startsWith('--') && !['--env', '--max'].includes(args[i - 1])) ?? fileURLToPath(new URL('../public/voz/', import.meta.url))
const max = Number(opt('--max') ?? 5000)
const file = join(dir, 'manifest.json')
const m = JSON.parse(readFileSync(file, 'utf8'))

function key() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim()
  const envFile = opt('--env')
  if (!envFile) return ''
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const r = line.match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.*?)\s*$/)
    if (r) return r[1].replace(/^(['"])(.*)\1$/, '$2')
  }
  return ''
}

const todo = m.clips.filter(c => !existsSync(join(dir, c.file)))
const chars = todo.reduce((n, c) => n + c.de.length, 0)
console.log(`${m.clips.length} falas, ${todo.length} por gerar, ${chars} caracteres (teto ${max})`)
if (args.includes('--dry')) process.exit(0)
// Pacotes novos podem ter texto, mas ainda não ter voz aprovada. Recusar
// antes de ler a chave ou fazer qualquer chamada, em vez de enviar dados inválidos.
const missingVoices = [...new Set(todo.filter(c => !m.voices[c.voice]?.id || m.voices[c.voice].id.startsWith('PREENCHER')).map(c => c.voice))]
if (missingVoices.length) { console.error('Vozes ainda não configuradas: ' + missingVoices.join(', ')); process.exit(3) }
if (chars > max) { console.error('passa do teto; use --max'); process.exit(3) }
const k = key()
if (!/^[A-Za-z0-9_-]{20,128}$/.test(k)) { console.error('sem ELEVENLABS_API_KEY'); process.exit(2) }

let spent = 0, fail = 0
for (const c of todo) {
  const voice = m.voices[c.voice]?.id
  const out = join(dir, c.file)
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': k, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text: c.de, model_id: m.model, language_code: c.lang ?? m.lang }),
  })
  if (!r.ok) {
    let d = ''; try { const j = await r.json(); d = j?.detail?.status || j?.detail?.message || JSON.stringify(j).slice(0, 160) } catch { /* não é JSON */ }
    console.error(`  ${c.id}: ElevenLabs ${r.status} ${d}`); fail++
    if (r.status === 401 || r.status === 429 || fail >= 3) break
    continue
  }
  const buf = Buffer.from(await r.arrayBuffer())
  writeFileSync(`${out}.tmp`, buf); renameSync(`${out}.tmp`, out)
  spent += c.de.length
  c.bytes = buf.length
  c.sha256 = createHash('sha256').update(buf).digest('hex')
  writeFileSync(file, JSON.stringify(m, null, 2) + '\n')
  console.log(`  ${c.id} ok ${buf.length}`)
}
console.log(`caracteres pagos: ${spent}; falhas: ${fail}`)
process.exit(fail ? 1 : 0)
