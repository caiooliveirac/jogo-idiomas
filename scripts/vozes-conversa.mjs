// Vozes da conversa livre por voz (#676): lista, audita e gera amostras de audição do catálogo
// server/vozes-catalogo.ts. Sem dependências novas; a chave só é lida do ambiente ou de --env e nunca impressa.
//
//   node scripts/vozes-conversa.mjs --listar [cidade]
//   node scripts/vozes-conversa.mjs --auditar [--cidade <id>] [--env /caminho/.env] [--out relatorio.json]
//   node scripts/vozes-conversa.mjs --amostras [--cidade freiburg] [--npcs lena,hug] [--todas-candidatas]
//                                   [--out /tmp/amostras-voz] [--env /caminho/.env] [--max 3000] [--dry]
//
// --listar é 100% offline. --auditar só faz GET (não gasta crédito de geração). --amostras gera SÓ as frases
// pedidas (padrão: Lena e Frau Hug em Freiburg) em eleven_v4_turbo, numa pasta fora de public/voz/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATALOGO_VOZES, MODELO_TTS_CONVERSA, vozesDaCidade } from '../server/vozes-catalogo.ts'

const API = 'https://api.elevenlabs.io'
const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : null }
const tem = k => args.includes(k)
const PUBLIC_VOZ = fileURLToPath(new URL('../public/voz/', import.meta.url))

function chave() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim()
  const envFile = opt('--env')
  if (!envFile || !existsSync(envFile)) return ''
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const r = line.match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.*?)\s*$/)
    if (r) return r[1].replace(/^(['"])(.*)\1$/, '$2')
  }
  return ''
}

function cidadesPedidas(padrao) {
  const c = opt('--cidade') ?? padrao
  if (!c) return Object.keys(CATALOGO_VOZES)
  if (!CATALOGO_VOZES[c]) { console.error(`cidade desconhecida: ${c} (há: ${Object.keys(CATALOGO_VOZES).join(', ')})`); process.exit(1) }
  return [c]
}

// ---------------- --listar ----------------
function listar() {
  const pos = args.indexOf('--listar')
  const arg = args[pos + 1] && !args[pos + 1].startsWith('--') ? args[pos + 1] : null
  const cidades = arg ? [arg] : cidadesPedidas(null)
  if (arg && !CATALOGO_VOZES[arg]) { console.error(`cidade desconhecida: ${arg}`); process.exit(1) }
  const pad = (s, n) => String(s).padEnd(n).slice(0, n)
  let total = 0, pend = 0
  console.log(`Modelo TTS da conversa: ${MODELO_TTS_CONVERSA}`)
  for (const cidade of cidades) {
    console.log(`\n== ${cidade}`)
    console.log(`${pad('npc', 9)} ${pad('nome', 15)} ${pad('lang→tts', 8)} ${pad('voice_id', 20)} ${pad('voz', 22)} ${pad('g/idade', 10)} ${pad('status', 26)} cand.`)
    for (const r of vozesDaCidade(cidade)) {
      const v = r.candidatas[0]
      total++
      if (r.pendencia) pend++
      console.log(`${pad(r.npc, 9)} ${pad(r.nomeNpc, 15)} ${pad(`${r.lang}→${r.languageCodeTts}`, 8)} ${r.voiceId} ${pad(v.nome, 22)} ${pad(`${v.genero}/${v.faixaEtaria}`, 10)} ${pad(r.status, 26)} ${r.candidatas.length}`)
      console.log(`${' '.repeat(10)}sotaque: ${v.sotaque}${r.continuidadeClipe ? ` · continuidade: ${r.continuidadeClipe}` : ''}`)
      if (r.pendencia) console.log(`${' '.repeat(10)}pendência: ${r.pendencia.length > 150 ? r.pendencia.slice(0, 147) + '…' : r.pendencia}`)
    }
  }
  console.log(`\n${total} NPCs; ${pend} com pendência; verificadas no v4 Turbo: ${contar(c => c.verificadaV4Turbo)}; ouvidas por humano: ${contar(c => c.ouvidaHumano)}`)
}
const contar = f => Object.values(CATALOGO_VOZES).flatMap(c => Object.values(c)).flatMap(r => r.candidatas).filter(f).length

// ---------------- --auditar ----------------
async function get(k, caminho) {
  const r = await fetch(API + caminho, { headers: { 'xi-api-key': k, accept: 'application/json' } })
  let corpo = null; try { corpo = await r.json() } catch { /* sem JSON */ }
  return { status: r.status, corpo }
}

/** Resume uma voz da API no que importa para a escolha (idioma, sotaque, idade, qualidade, v4 Turbo). */
function resumo(v) {
  const lab = v.labels ?? {}
  const linguas = (v.verified_languages ?? []).map(l => `${l.language}${l.accent ? `/${l.accent}` : ''}${l.model_id ? `@${l.model_id}` : ''}`)
  const modelos = new Set([...(v.high_quality_base_model_ids ?? []), ...(v.verified_languages ?? []).map(l => l.model_id).filter(Boolean)])
  return {
    voice_id: v.voice_id, nome: v.name, categoria: v.category ?? null,
    genero: v.gender ?? lab.gender ?? null, idade: v.age ?? lab.age ?? null,
    idioma: v.language ?? lab.language ?? null, sotaque: v.accent ?? lab.accent ?? null, local: v.locale ?? null,
    linguasVerificadas: linguas,
    v4Turbo: modelos.size ? modelos.has(MODELO_TTS_CONVERSA) : null,
    qualidade: v.fine_tuning?.state ? JSON.stringify(v.fine_tuning.state) : (v.category ?? null),
    usoAnual: v.usage_character_count_1y ?? v.cloned_by_count ?? null,
    criada: v.date_unix ? new Date(v.date_unix * 1000).toISOString().slice(0, 10) : null,
    preview: v.preview_url ?? null,
  }
}

async function auditar() {
  const k = chave()
  const cidades = cidadesPedidas(null)
  const registros = cidades.flatMap(c => vozesDaCidade(c))
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(k)) {
    console.error('sem ELEVENLABS_API_KEY (ambiente ou --env): nada consultado ao vivo. Use --listar para o catálogo local.')
    process.exit(2)
  }
  const relatorio = { gerado: new Date().toISOString(), modelo: MODELO_TTS_CONVERSA, vozes: [], buscas: {} }
  const vistos = new Map()
  for (const r of registros) for (const [i, c] of r.candidatas.entries()) {
    if (!vistos.has(c.voiceId)) {
      let res = await get(k, `/v1/voices/${c.voiceId}`)
      let origem = 'minhas-vozes'
      if (res.status === 404 || res.status === 400) {
        res = await get(k, `/v1/shared-voices?page_size=100&search=${encodeURIComponent(c.nome.split(/[,(—–]/)[0].trim())}`)
        const achada = res.corpo?.voices?.find(v => v.voice_id === c.voiceId)
        res = achada ? { status: 200, corpo: achada } : { status: 404, corpo: null }
        origem = 'biblioteca-publica'
      }
      if (res.status === 401) { console.error('chave recusada (401)'); process.exit(2) }
      vistos.set(c.voiceId, res.status === 200 ? { origem, ...resumo(res.corpo) } : { erro: res.status })
    }
    const api = vistos.get(c.voiceId)
    const alertas = []
    if (api.erro) alertas.push(`voice_id não encontrado (${api.erro})`)
    else {
      if (api.genero && api.genero[0] !== c.genero) alertas.push(`gênero API=${api.genero} ≠ catálogo=${c.genero}`)
      if (api.v4Turbo === false) alertas.push('sem eleven_v4_turbo declarado')
      if (r.lang === 'arz' && !/egypt/i.test([api.sotaque, ...api.linguasVerificadas].join(' '))) alertas.push('sotaque egípcio não declarado')
    }
    relatorio.vozes.push({ cidade: r.cidade, npc: r.npc, indice: i, voiceId: c.voiceId, nomeCatalogo: c.nome, api, alertas })
  }
  // Buscas de alternativas (só leitura): Cairo egípcio, Lena criança/jovem alemã e pendências de idade.
  const buscas = {
    'cairo-egipcio': '/v1/shared-voices?page_size=50&language=ar&accent=egyptian',
    'cairo-egipcio-f': '/v1/shared-voices?page_size=30&language=ar&accent=egyptian&gender=female',
    'cairo-egipcio-m-velho': '/v1/shared-voices?page_size=30&language=ar&accent=egyptian&gender=male&age=old',
    'lena-de-jovem-f': '/v1/shared-voices?page_size=30&language=de&gender=female&age=young',
    'lena-de-crianca': '/v1/shared-voices?page_size=30&language=de&search=kind',
    'strasbourg-fr-m-velho': '/v1/shared-voices?page_size=30&language=fr&gender=male&age=old',
    'kyoto-ja-velho': '/v1/shared-voices?page_size=30&language=ja&age=old',
    'xian-zh-velho': '/v1/shared-voices?page_size=30&language=zh&age=old',
  }
  const relevantes = { 'cairo-': 'cairo', 'lena-': 'freiburg', 'strasbourg-': 'strasbourg', 'kyoto-': 'kyoto', 'xian-': 'xian' }
  for (const [nome, caminho] of Object.entries(buscas)) {
    const cid = Object.entries(relevantes).find(([p]) => nome.startsWith(p))?.[1]
    if (!cidades.includes(cid)) continue
    const res = await get(k, caminho)
    relatorio.buscas[nome] = res.status === 200 ? (res.corpo?.voices ?? []).map(resumo) : { erro: res.status }
  }
  // Saída legível + JSON.
  for (const v of relatorio.vozes) {
    const a = v.api
    const linha = a.erro ? `ERRO ${a.erro}` : `${a.genero ?? '?'}/${a.idade ?? '?'} ${a.idioma ?? '?'}/${a.sotaque ?? '?'} v4Turbo=${a.v4Turbo ?? '?'} criada=${a.criada ?? '?'}`
    console.log(`${v.cidade}.${v.npc}[${v.indice}] ${v.voiceId} ${v.nomeCatalogo.slice(0, 24)} · ${linha}${v.alertas.length ? ' · ⚠ ' + v.alertas.join('; ') : ''}`)
  }
  for (const [nome, lista] of Object.entries(relatorio.buscas)) {
    console.log(`\n-- busca ${nome}: ${Array.isArray(lista) ? lista.length + ' vozes' : 'erro ' + lista.erro}`)
    if (Array.isArray(lista)) for (const v of lista.slice(0, 12)) console.log(`   ${v.voice_id} ${String(v.nome).slice(0, 30).padEnd(30)} ${v.genero ?? '?'}/${v.idade ?? '?'} ${v.sotaque ?? '?'} v4Turbo=${v.v4Turbo ?? '?'} uso=${v.usoAnual ?? '?'}`)
  }
  const out = opt('--out')
  if (out) { writeFileSync(out, JSON.stringify(relatorio, null, 2) + '\n'); console.log(`\nrelatório: ${out}`) }
}

// ---------------- --amostras ----------------
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])

export function planoDeAmostras({ cidade = 'freiburg', npcs = ['lena', 'hug'], todasCandidatas = false } = {}) {
  const plano = []
  for (const npc of npcs) {
    const r = CATALOGO_VOZES[cidade]?.[npc]
    if (!r) throw new Error(`NPC sem voz no catálogo: ${cidade}.${npc}`)
    const cands = todasCandidatas ? r.candidatas : r.candidatas.slice(0, 1)
    cands.forEach((c, i) => plano.push({
      arquivo: `${cidade}-${npc}-${i}-${c.voiceId}.mp3`, cidade, npc, nomeNpc: r.nomeNpc, indice: i, voiceId: c.voiceId, voz: c.nome,
      modelo: r.modelo, language_code: r.languageCodeTts, texto: r.fraseTeste, pt: r.fraseTestePt, status: r.status,
    }))
  }
  return plano
}

function indiceHtml(itens) {
  const linhas = itens.map(i => `<section><h2>${esc(i.nomeNpc)} · candidata ${i.indice}: ${esc(i.voz)}</h2>
<p><code>${esc(i.voiceId)}</code> · ${esc(i.modelo)} · <code>${esc(i.language_code)}</code> · ${i.ok ? `${i.bytes} bytes, ${i.ms} ms` : `<b>${esc(i.erro ?? 'não gerada')}</b>`}</p>
<p lang="${esc(i.language_code)}"><b>${esc(i.texto)}</b><br><i>${esc(i.pt)}</i></p>
${i.ok ? `<audio controls preload="none" src="${esc(i.arquivo)}"></audio>` : ''}</section>`).join('\n')
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Amostras de voz — conversa livre</title>
<style>body{font:16px system-ui;max-width:42rem;margin:1rem auto;padding:0 1rem}section{border-bottom:1px solid #ccc;padding:.5rem 0}audio{width:100%}</style>
<h1>Amostras de voz (${esc(MODELO_TTS_CONVERSA)})</h1><p>Ouça e anote no catálogo (server/vozes-catalogo.ts): ouvidaHumano/status.</p>
${linhas}
`
}

async function amostras() {
  const cidade = opt('--cidade') ?? 'freiburg'
  const npcs = (opt('--npcs') ?? (cidade === 'freiburg' ? 'lena,hug' : vozesDaCidade(cidade).map(r => r.npc).join(','))).split(',').map(s => s.trim()).filter(Boolean)
  const out = resolve(opt('--out') ?? '/tmp/amostras-voz')
  const rel = relative(PUBLIC_VOZ, out)
  if (!rel.startsWith('..') && !rel.startsWith('/')) { console.error(`recusado: ${out} fica dentro de public/voz/ (só clipes roteirizados moram lá)`); process.exit(1) }
  let plano
  try { plano = planoDeAmostras({ cidade, npcs, todasCandidatas: tem('--todas-candidatas') }) } catch (e) { console.error(e.message); process.exit(1) }
  const chars = plano.reduce((n, p) => n + p.texto.length, 0)
  const max = Number(opt('--max') ?? 3000)
  console.log(`${plano.length} amostras, ${chars} caracteres (teto ${max}) → ${out}`)
  for (const p of plano) console.log(`  ${p.arquivo}  ${p.voz}`)
  mkdirSync(out, { recursive: true })
  if (tem('--dry')) {
    writeFileSync(join(out, 'relatorio.json'), JSON.stringify({ gerado: new Date().toISOString(), dry: true, itens: plano }, null, 2) + '\n')
    writeFileSync(join(out, 'indice.html'), indiceHtml(plano))
    console.log('dry: nada gerado; plano em relatorio.json'); return
  }
  if (chars > max) { console.error('passa do teto; use --max'); process.exit(3) }
  const k = chave()
  if (!/^[A-Za-z0-9_-]{20,128}$/.test(k)) { console.error('sem ELEVENLABS_API_KEY (ambiente ou --env); use --dry para só ver o plano'); process.exit(2) }
  const itens = []
  let falhas = 0
  for (const p of plano) {
    const t0 = Date.now()
    const r = await fetch(`${API}/v1/text-to-speech/${p.voiceId}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': k, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: p.texto, model_id: p.modelo, language_code: p.language_code }),
    })
    if (!r.ok) {
      let d = ''; try { const j = await r.json(); d = j?.detail?.status || j?.detail?.message || JSON.stringify(j).slice(0, 160) } catch { /* não é JSON */ }
      console.error(`  ${p.arquivo}: ElevenLabs ${r.status} ${d}`); falhas++
      itens.push({ ...p, ok: false, erro: `${r.status} ${d}` })
      if (r.status === 401 || r.status === 429) break
      continue
    }
    const buf = Buffer.from(await r.arrayBuffer())
    writeFileSync(join(out, p.arquivo), buf)
    itens.push({ ...p, ok: true, bytes: buf.length, ms: Date.now() - t0 })
    console.log(`  ${p.arquivo} ok ${buf.length} bytes ${Date.now() - t0} ms`)
  }
  writeFileSync(join(out, 'relatorio.json'), JSON.stringify({ gerado: new Date().toISOString(), modelo: MODELO_TTS_CONVERSA, caracteres: chars, itens }, null, 2) + '\n')
  writeFileSync(join(out, 'indice.html'), indiceHtml(itens))
  console.log(`indice: ${join(out, 'indice.html')}; falhas: ${falhas}`)
  process.exit(falhas ? 1 : 0)
}

const ajuda = `uso: node scripts/vozes-conversa.mjs --listar [cidade] | --auditar [--cidade id] [--env .env] [--out f.json] | --amostras [--cidade freiburg] [--npcs lena,hug] [--todas-candidatas] [--out /tmp/amostras-voz] [--env .env] [--dry]`
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (tem('--listar')) listar()
  else if (tem('--auditar')) await auditar()
  else if (tem('--amostras')) await amostras()
  else { console.log(ajuda); process.exit(tem('--help') || tem('-h') ? 0 : 1) }
}
