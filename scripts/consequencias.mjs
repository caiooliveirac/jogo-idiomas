// Mapa de consequências: quem grava cada flag e quem reage a ela (skill jogo-morador / jogo-semana).
// Uso: npm run consequencias            → resumo: escolhas sem consequência e condições sem origem
//      npm run consequencias -- <flag>  → quem grava e quem reage a uma flag (ou prefixo, ex.: pista:)
//      npm run consequencias -- --json  → mapa completo
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { world } from '../src/content/world.ts'
import { mapaConsequencias, semConsequencia, semOrigem, soQuemGravou } from '../src/core/consequencias.ts'

// Flags que o código lê ou grava por conta própria (literais e prefixos como 'item:').
function flagsDoMotor() {
  const lits = new Set(), prefixos = []
  for (const dir of ['src/core', 'src/ui', 'src/render']) {
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.ts') || f.includes('.test.') || f === 'consequencias.ts') continue
      const txt = readFileSync(join(dir, f), 'utf8')
      for (const m of txt.matchAll(/['"`]([\w:!-]{2,40})['"`]/g)) {
        const s = m[1].replace(/^!/, '')
        if (s.endsWith(':')) prefixos.push(s); else lits.add(s)
      }
      for (const m of txt.matchAll(/`([\w-]+:)\$\{/g)) prefixos.push(m[1])
    }
  }
  return { lits, prefixos }
}
const { lits, prefixos } = flagsDoMotor()
const cidades = Object.values(world.cities).map(c => c.content)
const todas = new Set()
for (const m of mapaConsequencias(cidades)) todas.add(m.flag)
// Só literal exato conta como reação do motor; prefixo (ex.: 'pista:') o motor só carrega ou filtra.
const motor = new Set([...todas].filter(f => lits.has(f)))
const prefixoDe = f => prefixos.find(p => f.startsWith(p))
const mapa = mapaConsequencias(cidades, motor)
const args = process.argv.slice(2)
const curto = u => `${u.cidade}/${u.nivel}/${u.no}${u.quem ? ` (${u.quem})` : ''}`
const uniq = xs => [...new Set(xs)]

if (args.includes('--json')) {
  console.log(JSON.stringify(mapa, null, 1))
} else if (args[0]) {
  for (const f of mapa.filter(m => m.flag === args[0] || (args[0].endsWith(':') && m.flag.startsWith(args[0])))) {
    console.log(`${f.flag}${f.motor ? '  [motor]' : ''}`)
    console.log(`  grava: ${uniq(f.grava.map(curto)).join(', ') || '—'}`)
    console.log(`  reage: ${uniq(f.reage.map(curto)).join(', ') || '—'}`)
  }
} else {
  const sc = semConsequencia(mapa), so = semOrigem(mapa)
  console.log(`${mapa.length} flags · ${mapa.filter(f => f.motor).length} do motor`)
  console.log(`\nEscolhas gravadas que ninguém lembra depois (${sc.length}): consequência por escrever`)
  for (const f of sc) console.log(`  ${f.flag}  ← ${uniq(f.grava.map(u => `${u.cidade}/${u.no}`)).join(', ')}${prefixoDe(f.flag) ? `  (o código só trata o prefixo ${prefixoDe(f.flag)})` : ''}`)
  const pc = soQuemGravou(mapa)
  console.log(`\nSó quem gravou lembra (${pc.length}): ninguém mais na cidade reage`)
  for (const f of pc) console.log(`  ${f.flag}  ← ${uniq(f.grava.map(u => `${u.cidade}/${u.no}`)).join(', ')} · lembra: ${uniq(f.reage.map(u => u.quem).filter(Boolean)).join(', ')}`)
  console.log(`\nCondições que nada grava (${so.length}): cena faltando ou erro de digitação`)
  for (const f of so) console.log(`  ${f.flag}  → ${uniq(f.reage.map(u => `${u.cidade}/${u.no}`)).join(', ')}`)
}
