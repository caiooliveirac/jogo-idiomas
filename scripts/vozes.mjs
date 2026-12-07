// Recria public/voz/manifest.json a partir do conteúdo (T-07). Não chama a ElevenLabs.
// Mantém generation_id/sha256/bytes de clipes que já existiam. Imprime os caracteres a gerar.
//   node scripts/vozes.mjs
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { world } from '../src/content/world.ts'
import { clipId } from '../src/core/clip.ts'

const dir = fileURLToPath(new URL('../public/voz/', import.meta.url))
const file = join(dir, 'manifest.json')
mkdirSync(dir, { recursive: true })
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const prev = new Map((old?.clips ?? []).map(c => [c.id, c]))

// Vozes da biblioteca (P-09: proposta). ids vêm de creative_list_voices, nunca de memória.
const voices = old?.voices ?? {
  hug: { id: 'PREENCHER_______HUG', name: '', role: 'Frau Hug, padeira, ~60 anos' },
  lena: { id: 'PREENCHER______LENA', name: '', role: 'Lena, ~7 anos' },
  passant: { id: 'PREENCHER___PASSANT', name: '', role: 'passante adulto' },
  kind: { id: 'PREENCHER______KIND', name: '', role: 'menino' },
}

const seen = new Map()
const add = (l, scene, city) => {
  const id = clipId(l)
  if (seen.has(id)) return
  const p = prev.get(id)
  seen.set(id, { ...(p ?? {}), id, file: `${id}.mp3`, voice: l.who, scene, city: city.id, lang: city.lang, de: l.de, pt: l.pt })
}
for (const { content: city } of Object.values(world.cities)) {
  for (const [level, dialog] of Object.entries(city.dialog)) {
    for (const [node, n] of Object.entries(dialog)) {
      for (const l of n.lines) add(l, `${level} ${node}`, city)
      for (const c of n.choices) for (const l of c.reply ?? []) add(l, `${level} ${node}`, city)
    }
    for (const [k, l] of Object.entries(city.barks[level])) if (l) add(l, `${level} ${k}`, city)
  }
  for (const l of city.aoPassar ?? []) add(l, `aoPassar ${l.npc}`, city)
}

const clips = [...seen.values()]
const manifest = { v: 1, lang: 'de', langs: [...new Set(Object.values(world.cities).map(c => c.content.lang))], model: old?.model ?? 'eleven_v4', flow_id: old?.flow_id ?? '22mDiyMMi4E3MUnzCRh0', made: new Date().toISOString().slice(0, 10), voices, clips }
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n')
const missing = clips.filter(c => !existsSync(join(dir, c.file)))
const chars = missing.reduce((a, c) => a + c.de.length, 0)
const byVoice = Object.fromEntries([...new Set(clips.map(c => c.voice))].map(v => [v, missing.filter(c => c.voice === v).reduce((a, c) => a + c.de.length, 0)]))
console.log(`clipes ${clips.length} · faltam ${missing.length} · caracteres a gerar ${chars}`, JSON.stringify(byVoice))
