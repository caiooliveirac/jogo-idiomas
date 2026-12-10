// Metas tangíveis das cidades: o que já existe × a meta, e a fila de lotes que faltam (core/metas.ts).
// Uso: npm run metas                                   tabela de todas as cidades
//      npm run metas -- <cidade>                       uma cidade, com os nomes do que já existe
//      npm run metas -- <cidade> --eixo <e> --minimo <n>   sai 1 se o eixo ainda não chegou a n (aceite de missão)
//      npm run metas -- --json                         fila completa em JSON (vai para dist/metas.json no build)
// Cidade planejada que ainda não está em world.ts aparece como "aguardando abrir" e não gera itens.
import { existsSync, readFileSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { FICHAS } from '../src/content/conversa/index.ts'
import { EIXOS, META_PADRAO, medir, faltas, metaDaCidade, reguaRicaAtiva } from '../src/core/metas.ts'

const PLANEJADAS = { freiburg: 'Freiburg', strasbourg: 'Strasbourg', kyoto: 'Kyoto', xian: "Xi'an", cairo: 'Cairo', dublin: 'Dublin' }
const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined }
const cidadeArg = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')))

const cidades = {}
for (const id of new Set([...Object.keys(PLANEJADAS), ...Object.keys(world.cities)])) {
  const c = world.cities[id]
  if (!c) { cidades[id] = { nome: PLANEJADAS[id], aberta: false }; continue }
  const m = medir(c.map, c.content, FICHAS[id] ?? {}, reguaRicaAtiva(Object.assign({}, ...Object.values(FICHAS))))
  const meta = metaDaCidade(m)
  cidades[id] = { nome: c.content.name ?? PLANEJADAS[id] ?? id, aberta: true, medida: m, meta, itens: faltas(id, c.content.name ?? id, m, meta) }
}

// Fila pausada: com docs/fila-pausada.md presente, o JSON publicado sai sem itens e a fila contínua do
// Mission Control não abre missão nova (as que já estão rodando terminam normalmente). Apagar o arquivo retoma.
const PAUSA = new URL('../docs/fila-pausada.md', import.meta.url)
const pausada = existsSync(PAUSA) ? (readFileSync(PAUSA, 'utf8').split('\n').find(l => l.trim() && !l.startsWith('#')) ?? 'pausada').trim() : null

if (args.includes('--json')) {
  const itens = pausada ? [] : Object.values(cidades).flatMap(c => c.itens ?? [])
  // intercala cidades: o 1º lote de cada cidade antes do 2º de qualquer uma
  const porCidade = Object.values(cidades).map(c => c.itens ?? [])
  const ordem = []
  for (let i = 0; ordem.length < itens.length; i++) for (const l of porCidade) if (l[i]) ordem.push(l[i])
  const resumo = Object.fromEntries(Object.entries(cidades).map(([id, c]) => [id, c.aberta
    ? { aberta: true, ...Object.fromEntries(Object.keys(EIXOS).map(e => [e, [c.medida[e], c.meta[e]]])) } : { aberta: false }]))
  console.log(JSON.stringify({ meta: META_PADRAO, cidades: resumo, ...(pausada ? { pausada } : {}), itens: ordem }, null, 1))
  process.exit(0)
}

const alvo = cidadeArg ? { [cidadeArg]: cidades[cidadeArg] } : cidades
if (cidadeArg && !cidades[cidadeArg]) { console.error(`cidade desconhecida: ${cidadeArg}`); process.exit(2) }

const eixo = opt('--eixo'), minimo = opt('--minimo')
if (eixo) {
  const c = cidades[cidadeArg]
  if (!c?.aberta) { console.error(`${cidadeArg} ainda não está em world.ts`); process.exit(1) }
  if (!(eixo in EIXOS)) { console.error(`eixo desconhecido: ${eixo} (${Object.keys(EIXOS).join(', ')})`); process.exit(2) }
  const tem = c.medida[eixo], quer = Number(minimo ?? c.meta[eixo])
  console.log(`${c.nome} · ${EIXOS[eixo].nome}: ${tem} / ${quer} ${tem >= quer ? '✓ bateu, pare aqui' : '✗ falta ' + (quer - tem)}`)
  process.exit(tem >= quer ? 0 : 1)
}

for (const [id, c] of Object.entries(alvo)) {
  if (!c.aberta) { console.log(`\n${c.nome}: aguardando abrir (não está em src/content/world.ts)`); continue }
  const feitos = Object.keys(EIXOS).filter(e => c.medida[e] >= c.meta[e]).length
  console.log(`\n${c.nome} (${id}): ${feitos}/${Object.keys(EIXOS).length} metas batidas`)
  for (const [e, d] of Object.entries(EIXOS)) {
    const tem = c.medida[e], meta = c.meta[e]
    console.log(`  ${tem >= meta ? '✓' : '·'} ${d.nome.padEnd(48)} ${String(tem).padStart(6)} / ${meta}${d.executor === 'motor' ? '  (motor visual)' : ''}`)
    if (cidadeArg && c.medida.nomes[e]?.length) console.log(`      já existe: ${c.medida.nomes[e].join(', ')}`)
  }
  if (cidadeArg) for (const it of c.itens) console.log(`  → próximo: ${it.id} [${it.executor}, grupo ${it.grupo}]`)
}
