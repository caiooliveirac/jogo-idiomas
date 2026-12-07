#!/usr/bin/env node
// Demonstração real da conversa livre contra o serviço em produção (magalu, 127.0.0.1:4181, mesma API do /jogo/api/).
// Três contas: "caio" (Mac e depois celular ligado por código), "outro" (primeiro encontro) e "a2" (perfil A2).
// Uso: node scripts/demo-conversa.mjs [base] > demo.md   (base padrão http://127.0.0.1:4181/jogo/api)
// As falas do jogador são roteiro de iniciante; as do morador vêm do modelo. Nada é editado depois.
import { writeFileSync } from 'node:fs'

const BASE = process.argv[2] ?? 'http://127.0.0.1:4181/jogo/api'
const DIA1 = Date.UTC(2026, 11, 8, 1) // tempo do mundo: 08/12, 10h em Kyoto (UTC+9)
const H = 3_600_000
const linhas = []
const out = s => { linhas.push(s); process.stdout.write(s + '\n') }
const brutos = { turnos: [], cadernos: {} }
let custo = 0, n = 0, latencias = [], cacheLeitura = 0, cacheEscrita = 0, entrada = 0, saida = 0

function aparelho(nome) {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(BASE + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie }, body: corpo ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
    const j = await r.json()
    if (!r.ok) throw new Error(`${nome} ${rota}: ${r.status} ${JSON.stringify(j)}`)
    return j
  }
}

let seq = 0
async function falar(ap, quem, npc, entrada_, { nivel = 'A1', tJogo, hora, dinheiro = 1000, sugestao = false, ultimas = [] } = {}) {
  const turno = `t-demo-${Date.now().toString(36)}-${(seq++).toString(36)}`
  const ped = { turno, cidade: 'kyoto', npc, entrada: entrada_, nivel, hora, tJogo, dinheiro, camadas: { rom: nivel === 'A1', pt: nivel === 'A1' }, sugestoesMostradas: sugestao ? ultimas : [] }
  const { resultado: r } = await ap('POST', '/conversa/turno', ped)
  brutos.turnos.push({ quem, npc, entrada: entrada_, r })
  const m = r.metricas
  if (m.origem === 'api') { n++; custo += m.custoUsd; latencias.push(m.latenciaMs); cacheLeitura += m.cacheLeitura; cacheEscrita += m.cacheEscrita; entrada += m.entrada; saida += m.saida }
  if (entrada_) out(`> **Jogador:** ${entrada_}${sugestao ? ' _(usando a sugestão)_' : ''}`)
  else out(`> _(chega perto de ${npc})_`)
  for (const f of r.resposta.fala) out(`> **${npc}:** ${f.orig} · _${f.rom}_ · ${f.pt}`)
  for (const f of r.resposta.reformulacao) out(`> ↺ ${f.orig} · _${f.rom}_ · ${f.pt}`)
  for (const f of r.resposta.ensino) out(`> 📘 ${f.orig} · _${f.rom}_ · ${f.pt}`)
  if (r.venda) out(`> 🍡 venda: ${r.venda.pt} (−${r.venda.preco})`)
  const evs = r.evidencias.filter(e => e.iniciativa === 'jogador').map(e => `${e.item} (${e.modo}, ${e.nivel})`)
  out(`\n<sub>${m.origem} · ${m.latenciaMs} ms · in ${m.entrada} / out ${m.saida} / cache lido ${m.cacheLeitura} escrito ${m.cacheEscrita} · US$ ${m.custoUsd.toFixed(5)}${evs.length ? ' · evidência do jogador: ' + evs.join(', ') : ''}${r.resposta.lembrar.length ? ' · guardou: ' + r.resposta.lembrar.map(l => `[${l.tipo}] ${l.texto}`).join(' | ') : ''}${r.resposta.cumpridas.length ? ' · cumpriu: ' + r.resposta.cumpridas.join(', ') : ''}</sub>\n`)
  return r
}

const mac = aparelho('mac'), fone = aparelho('celular'), outro = aparelho('outro'), a2 = aparelho('a2')
await mac('POST', '/conta', { aparelho: 'MacBook (demo)' })

out('# Demonstração real da conversa livre (Kyoto)\n')
out(`Serviço: ${BASE} · ${JSON.stringify(await mac('GET', '/saude'))}\n`)
out('## 1. Caio no Mac, dia 1, 10h: dez minutos com o Haruto\n')
const d1 = h => DIA1 + (h - 10) * H
const roteiro = [
  '', 'konnichiwa', 'sumimasen... wakarimasen', 'kore wa nan desu ka?', 'kanna... sugoi!', 'e essa madeira cheirosa, o que é?',
  'hajimemashite. watashi wa Caio desu. Burajiru kara kimashita', 'watashi wa isha desu. eu sou médico',
  'Burajiru no ki... ipê! kirei desu', 'Mei-san wa doko desu ka?', 'o portão do templo... posso ver quando ficar pronto?',
]
let ult = null
for (const [i, t] of roteiro.entries()) ult = await falar(mac, 'caio', 'haruto', t, { tJogo: d1(10) + i * 60_000, hora: 10 + i / 60 })
out('_(o jogador fecha a aba sem se despedir)_\n')

out('## 2. Caio no Mac, dia 1, 16h: Tanaka-san (depois do dango das 15h com o Haruto)\n')
const tan = ['', 'konnichiwa', 'kore wa nan desu ka?', 'dango wo kudasai', 'oishii! arigatou gozaimasu', 'Haruto-san wa... tomodachi desu ka?']
for (const [i, t] of tan.entries()) await falar(mac, 'caio', 'tanaka', t, { tJogo: d1(16) + i * 60_000, hora: 16 + i / 60 })

out('## 3. Ligando o celular à mesma conta\n')
const { codigo } = await mac('POST', '/conta/codigo')
const v = await fone('POST', '/conta/vincular', { codigo, aparelho: 'iPhone (demo)' })
out(`Código ${codigo} → celular entrou na conta ${v.conta} (${v.aparelhos} aparelhos).\n`)

out('## 4. Caio no celular, dia 2, 10h: volta ao Haruto\n')
const d2 = DIA1 + 24 * H
const volta = ['', 'konnichiwa! ohayou gozaimasu', 'kyou wa... nani wo shimasu ka?', 'mon... mitai desu!', 'ja, mata ne']
for (const [i, t] of volta.entries()) await falar(fone, 'caio', 'haruto', t, { tJogo: d2 + i * 60_000, hora: 10 + i / 60 })

out('## 5. Outra conta: primeiro encontro com o Haruto (dia 2, 10h)\n')
await outro('POST', '/conta', { aparelho: 'outra pessoa (demo)' })
for (const [i, t] of ['', 'konnichiwa'].entries()) await falar(outro, 'outro', 'haruto', t, { tJogo: d2 + i * 60_000, hora: 10 })

out('## 6. Perfil A2: o mesmo Haruto\n')
await a2('POST', '/conta', { aparelho: 'perfil A2 (demo)' })
for (const [i, t] of ['', 'konnichiwa. o-shigoto wa dou desu ka?', 'watashi wa byouin de hataraite imasu. kinou wa isogashikatta desu'].entries()) await falar(a2, 'a2', 'haruto', t, { nivel: 'A2', tJogo: d2 + i * 60_000, hora: 11 })

out('## 7. O que ficou guardado na conta do Caio\n')
const cad = await fone('GET', '/conta/caderno?lang=ja')
brutos.cadernos.caio = cad
for (const [k, r] of Object.entries(cad.relacoes)) {
  out(`### ${k} · ${r.visitas} visitas · apelido "${r.apelido}"\nResumo: ${r.resumo}\n`)
  for (const l of r.lembrancas) out(`- [${l.tipo}${l.privada ? ', privada' : ''}${l.estado ? ', ' + l.estado : ''}${l.fonte ? ', ouviu de ' + l.fonte : ''}] ${l.texto} (importância ${l.importancia})`)
  out('')
}
out('### Currículo: itens que apareceram\n')
out('| item | nível | exposição / assistida / autônoma | moradores | fonte |\n|---|---|---|---|---|')
for (const i of cad.caderno.itens) out(`| ${i.id} | ${i.nivel} | ${i.exposicao} / ${i.assistida} / ${i.autonoma} | ${i.npcs.join(', ')} | ${i.fontes.join('; ')} |`)
out(`\nLacunas: ${cad.caderno.lacunas.map(l => `${l.titulo} (${l.porque})`).join(' · ') || 'nenhuma'}`)
out(`\nUnidades: ${cad.caderno.unidades.map(u => `${u.id} ${u.estado}`).join(' · ')}`)
out(`\nViagem: ${cad.caderno.viagem.recuperados}/${cad.caderno.viagem.total}. Prova: ${cad.caderno.prova.map(p => `${p.secao} ${p.recuperados}/${p.total}`).join(' · ')}`)
const outroCad = await outro('GET', '/conta/caderno?lang=ja')
out(`\nConta "outro": relações ${Object.keys(outroCad.relacoes).join(', ')}, ${outroCad.relacoes['kyoto:haruto']?.lembrancas.length ?? 0} lembranças.`)

latencias.sort((a, b) => a - b)
out(`\n## 8. Custo\n${n} chamadas à API · US$ ${custo.toFixed(4)} no total · US$ ${(custo / Math.max(1, n)).toFixed(5)} por turno · latência mediana ${latencias[Math.floor(latencias.length / 2)] ?? 0} ms (p90 ${latencias[Math.floor(latencias.length * 0.9)] ?? 0} ms) · tokens: entrada ${entrada}, saída ${saida}, cache lido ${cacheLeitura}, cache escrito ${cacheEscrita}`)
writeFileSync(process.env.DEMO_JSON ?? '/tmp/demo-conversa.json', JSON.stringify(brutos, null, 1))
