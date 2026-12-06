// Fatia de contexto: só o que um agente precisa para mexer num morador, sem ler o conteúdo inteiro.
// Uso: npm run fatia -- <quem> [--nivel A1|A2|B1] [--cidade freiburg]
//      sem <quem>: lista os moradores de cada cidade com o tamanho da fatia.
import { world } from '../src/content/world.ts'
import { mapaConsequencias } from '../src/core/consequencias.ts'

const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined }
const nivel = opt('--nivel') ?? 'A1'
const soCidade = opt('--cidade')
const quem = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const cidades = Object.values(world.cities).map(c => c.content).filter(c => !soCidade || c.id === soCidade)
const fmt = c => (c === undefined ? '' : ` [se ${[].concat(c).join(' e ')}]`)
const nosDe = (c, q) => Object.entries(c.dialog[nivel] ?? {}).filter(([, n]) =>
  n.lines.some(l => l.who === q) || n.choices.some(ch => (ch.reply ?? []).some(r => r.who === q)))

if (!quem) {
  for (const c of cidades) {
    const pessoas = new Set([...c.npcs.map(n => n.who), ...Object.keys(c.speakers)])
    console.log(`${c.id}: ` + [...pessoas].map(p => `${p} (${nosDe(c, p).length} nós)`).join(', '))
  }
  process.exit(0)
}
const mapa = mapaConsequencias(cidades)
for (const c of cidades) {
  const nos = nosDe(c, quem)
  const npcs = c.npcs.filter(n => n.who === quem || n.id === quem)
  if (!nos.length && !npcs.length) continue
  console.log(`# ${quem} · ${c.id} · ${nivel} · nome: ${c.speakers[quem] ?? '?'}`)
  for (const n of npcs) console.log(`npc ${n.id} em (${n.at.x}, ${n.at.z}) abre ${n.node ?? '—'}${n.done ? ` · encerra com ${n.done}` : ''}${fmt(n.if)}${n.modelo ? ` · modelo ${n.modelo}` : ''}`)
  for (const [id, n] of nos) {
    console.log(`\n## ${id}`)
    for (const l of n.lines) console.log(`  ${l.who}: ${l.de}${fmt(l.if)}`)
    for (const ch of n.choices) {
      const marcas = [ch.ok ? 'ok' : 'erro', ch.info && 'info', ch.skill && `skill ${ch.skill}`, ch.next && `→ ${ch.next}`,
        ch.effect && `efeito ${ch.effect}`, ch.set && `grava ${ch.set.join(',')}`, ch.cost && `custa ${ch.cost}`].filter(Boolean).join(' · ')
      console.log(`  > ${ch.de}${fmt(ch.if)}  (${marcas})`)
    }
  }
  const meus = new Set(nos.map(([id]) => `${c.id}/${id}`))
  const toca = mapa.filter(f => [...f.grava, ...f.reage].some(u => meus.has(`${u.cidade}/${u.no}`)))
  console.log(`\nflags: ` + toca.map(f => `${f.flag} (grava ${new Set(f.grava.map(u => u.no)).size}, lembra ${new Set(f.reage.map(u => u.quem ?? u.no)).size})`).join(' · '))
}
