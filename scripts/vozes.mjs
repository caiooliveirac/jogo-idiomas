// Recria o manifesto das vozes a partir do conteúdo (T-07). Não chama a ElevenLabs.
// Mantém generation_id/sha256/bytes de clipes que já existiam. Imprime os caracteres a gerar.
// Guardado por cidade (zonas, 07/12/2026): public/voz/manifest/<cidade>.json + _base.json; o
// public/voz/manifest.json que o jogo lê é gerado (fora do git). Detalhes: scripts/voz-manifesto.mjs.
//   node scripts/vozes.mjs              recria a partir do conteúdo e junta
//   node scripts/vozes.mjs --juntar     só junta as partes em manifest.json (check, build, dev, test)
//   node scripts/vozes.mjs --tarefas   atualiza só as falas dos mentores de tarefas
//   node scripts/vozes.mjs --separar    manifest.json → partes (depois de gerar mp3 com gerar-vozes.mjs)
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { world } from '../src/content/world.ts'
import { clipId } from '../src/core/clip.ts'
import { falasMentorTarefas } from '../src/core/conversa/tarefa-estado.ts'
import { juntar, lerPartes, montar, separar } from './voz-manifesto.mjs'

const dir = fileURLToPath(new URL('../public/voz/', import.meta.url))
const file = join(dir, 'manifest.json')
mkdirSync(dir, { recursive: true })
const ordem = Object.keys(world.cities)
const args = process.argv.slice(2)

if (args.includes('--juntar')) {
  const m = juntar(dir, ordem)
  console.log(`manifesto de vozes: ${m.clips.length} clipes de ${Object.keys(world.cities).length} cidades → public/voz/manifest.json`)
  process.exit(0)
}
if (args.includes('--separar')) {
  separar(dir, JSON.parse(readFileSync(file, 'utf8')))
  const m = juntar(dir, ordem)
  console.log(`manifesto separado por cidade em public/voz/manifest/ (${m.clips.length} clipes)`)
  process.exit(0)
}

const partes = lerPartes(dir, ordem)
const old = partes ? juntar(dir, ordem) : (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null)
const prev = new Map((old?.clips ?? []).map(c => [c.id, c]))

// Vozes da biblioteca (P-09: proposta). ids vêm de creative_list_voices, nunca de memória.
const voices = old?.voices ?? {
  hug: { id: 'PREENCHER_______HUG', name: '', role: 'Frau Hug, padeira, ~60 anos' },
  lena: { id: 'PREENCHER______LENA', name: '', role: 'Lena, ~7 anos' },
  passant: { id: 'PREENCHER___PASSANT', name: '', role: 'passante adulto' },
  kind: { id: 'PREENCHER______KIND', name: '', role: 'menino' },
}

const somenteTarefas = args.includes('--tarefas')
const seen = new Map()
if (somenteTarefas) {
  for (const c of old?.clips ?? []) if (!c.scene?.startsWith('tarefa:')) seen.set(c.id, c)
}
const add = (l, scene, city) => {
  const id = clipId(l)
  if (seen.has(id)) return
  const p = prev.get(id)
  seen.set(id, { ...(p ?? {}), id, file: `${id}.mp3`, voice: l.who, scene, city: city.id, lang: city.lang, de: l.de, pt: l.pt })
}
for (const { content: city } of Object.values(world.cities)) {
  if (!somenteTarefas) {
    for (const [level, dialog] of Object.entries(city.dialog)) {
      for (const [node, n] of Object.entries(dialog)) {
        for (const l of n.lines) add(l, `${level} ${node}`, city)
        for (const c of n.choices) for (const l of c.reply ?? []) add(l, `${level} ${node}`, city)
      }
      for (const [k, l] of Object.entries(city.barks[level])) if (l) add(l, `${level} ${k}`, city)
    }
    for (const l of city.aoPassar ?? []) add(l, `aoPassar ${l.npc}`, city)
  }
  for (const { line, scene } of falasMentorTarefas(city)) add(line, scene, city)
}

const clips = [...seen.values()]
const manifest = { v: 1, lang: 'de', langs: [...new Set(Object.values(world.cities).map(c => c.content.lang))], model: old?.model ?? 'eleven_v4', flow_id: old?.flow_id ?? '22mDiyMMi4E3MUnzCRh0', made: new Date().toISOString().slice(0, 10), voices, clips }
separar(dir, manifest)
const juntado = montar(lerPartes(dir, ordem))
juntar(dir, ordem)
const missing = juntado.clips.filter(c => !existsSync(join(dir, c.file)))
const chars = missing.reduce((a, c) => a + c.de.length, 0)
const byVoice = Object.fromEntries([...new Set(clips.map(c => c.voice))].map(v => [v, missing.filter(c => c.voice === v).reduce((a, c) => a + c.de.length, 0)]))
console.log(`clipes ${clips.length} · faltam ${missing.length} · caracteres a gerar ${chars}`, JSON.stringify(byVoice))
