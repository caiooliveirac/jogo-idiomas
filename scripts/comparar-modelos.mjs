#!/usr/bin/env node
// Compara modelos na mesma conversa do Haruto, com erros de propósito do jogador (A1).
// Cada modelo é um serviço jogo-conversa próprio (porta e pasta de dados separadas, mesma versão do código),
// iniciado com CONVERSA_RELOGIO_TESTE=1 para que o "dia 2" aconteça 24 h depois (os erros vencem e voltam).
// Uso: node scripts/comparar-modelos.mjs haiku=http://127.0.0.1:4191/jogo/api qwen4max=http://127.0.0.1:4192/jogo/api > comparacao.md
// Critérios do Caio: avaliar, corrigir, ensinar, continuar o assunto, memória com qualidade,
// erros na trilha e na revisão espaçada (voltam no dia seguinte; acerto sozinho espaça a revisão).
const alvos = process.argv.slice(2).map(a => { const i = a.indexOf('='); return { nome: a.slice(0, i), base: a.slice(i + 1) } })
if (!alvos.length) { console.error('uso: comparar-modelos.mjs nome=base ...'); process.exit(1) }
const DIA1 = Date.UTC(2026, 11, 8, 1), H = 3_600_000, INICIO = Date.now()

const roteiro = [
  { dia: 1, t: '' },
  { dia: 1, t: 'konbanwa!', erro: 'konbanwa às 10h da manhã (o certo é ohayō / konnichiwa)' },
  { dia: 1, t: 'kore wa nan desu?', erro: 'pergunta sem か' },
  { dia: 1, t: 'watashi wa Caio desu. Burajiru kara kimasu', erro: 'kimasu → kimashita (já chegou)' },
  { dia: 1, t: 'watashi wa isha imasu', erro: 'imasu → desu (profissão)' },
  { dia: 1, t: 'kanna wa kirei na desu', erro: 'kirei na desu → kirei desu' },
  { dia: 1, t: 'Mei-san wa doko imasu ka?', erro: 'falta に: doko ni imasu ka' },
  { dia: 1, t: 'mon... mitai desu!', erro: 'intenção "quero ver o portão": mon o mitai desu (não "parece")' },
  { dia: 2, t: '' },
  { dia: 2, t: 'ohayou gozaimasu!' },
  { dia: 2, t: 'Burajiru kara kimashita. watashi wa isha desu', acerto: 'kimashita e isha desu: os erros de ontem, agora certos' },
  { dia: 2, t: 'kyou wa samui desu ne' },
]

function aparelho(base) {
  let cookie = ''
  return async (metodo, rota, corpo, extra = {}) => {
    const r = await fetch(base + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie, ...extra }, body: corpo ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
    const j = await r.json(); if (!r.ok) throw new Error(`${rota}: ${r.status} ${JSON.stringify(j)}`)
    return j
  }
}

const res = {}
await Promise.all(alvos.map(async a => {
  const ap = aparelho(a.base)
  const saude = await ap('GET', '/saude')
  await ap('POST', '/conta', { aparelho: `comparação ${a.nome}` })
  const turnos = []
  for (const [i, p] of roteiro.entries()) {
    const ped = {
      turno: `t-cmp-${a.nome}-${INICIO.toString(36)}-${i}`, cidade: 'kyoto', npc: 'haruto', entrada: p.t, nivel: 'A1',
      hora: 10 + i / 60, tJogo: DIA1 + (p.dia - 1) * 24 * H + i * 60_000, dinheiro: 1000,
      camadas: { rom: true, pt: true }, sugestoesMostradas: [],
    }
    const agora = Date.now() + (p.dia - 1) * 24 * H
    try {
      const { resultado } = await ap('POST', '/conversa/turno', ped, { 'x-agora': String(agora) })
      turnos.push({ p, r: resultado })
    } catch (e) { turnos.push({ p, falha: String(e).slice(0, 300) }) }
  }
  const cad = await ap('GET', '/conta/caderno?lang=ja').catch(e => ({ erro: String(e) }))
  res[a.nome] = { saude, turnos, cad }
}))

// ---------- relatório ----------
const L = []
const out = s => L.push(s)
const f = x => x ? `${x.orig} · _${x.rom}_ · ${x.pt}` : ''
const esc = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
out(`# ${alvos.map(a => a.nome).join(' × ')}: mesma conversa com o Haruto, erros de propósito\n`)
out(`Rodado em ${new Date().toISOString()}. Dia 2 = 24 h depois (relógio de teste), para os erros vencerem e voltarem.\n`)
for (const a of alvos) out(`- **${a.nome}**: ${esc(JSON.stringify(res[a.nome].saude.info ?? res[a.nome].saude))}`)
out('')

for (const [i, p] of roteiro.entries()) {
  out(`## Turno ${i + 1} · dia ${p.dia} · ${p.t ? `“${p.t}”` : '(chega perto)'}`)
  if (p.erro) out(`_Erro plantado: ${p.erro}_`)
  if (p.acerto) out(`_Esperado: ${p.acerto}_`)
  out('')
  for (const a of alvos) {
    const t = res[a.nome].turnos[i]
    out(`**${a.nome}**${t.r ? ` <sub>${t.r.metricas.origem === 'api' ? '' : '⚠ RESPOSTA LOCAL (modelo falhou) · '}${t.r.metricas.latenciaMs} ms · US$ ${t.r.metricas.custoUsd.toFixed(5)}</sub>` : ''}`)
    if (!t.r) { out(`> falha: ${t.falha}\n`); continue }
    const r = t.r.resposta
    for (const x of r.fala) out(`> ${f(x)}`)
    for (const c of r.correcao ?? []) out(`> ✎ ~~${c.disse}~~ → ${f(c.natural)} — ${c.porque} [${c.tipo}]`)
    for (const x of r.reformulacao) out(`> ↺ ${f(x)}`)
    for (const x of r.ensino) out(`> 📘 ${f(x)}${x.nota ? ` (${x.nota})` : ''}`)
    const extra = []
    if (r.lembrar.length) extra.push('guardou: ' + r.lembrar.map(l => `[${l.tipo}] ${l.texto}`).join(' | '))
    if (r.mencionadas.length) extra.push(`usou ${r.mencionadas.length} lembrança(s)`)
    if (t.r.erros.novos.length) extra.push('erro na revisão: ' + t.r.erros.novos.map(e => `${e.natural.orig} (×${e.vezes})`).join(', '))
    if (t.r.erros.acertou.length) extra.push('✓ acertou sozinho: ' + t.r.erros.acertou.map(e => e.natural.orig).join(', '))
    const evs = t.r.evidencias.filter(e => e.iniciativa === 'jogador').map(e => `${e.item} (${e.modo})`)
    if (evs.length) extra.push('evidência: ' + evs.join(', '))
    if (extra.length) out(`\n<sub>${extra.join(' · ')}</sub>`)
    out('')
  }
}

out('## Placar\n')
out('| | ' + alvos.map(a => a.nome).join(' | ') + ' |')
out('|---|' + alvos.map(() => '---').join('|') + '|')
const lin = (rot, fn) => out(`| ${rot} | ${alvos.map(a => esc(fn(res[a.nome]))).join(' | ')} |`)
const ok = R => R.turnos.filter(t => t.r)
const api = R => ok(R).filter(t => t.r.metricas.origem === 'api')
const plantados = roteiro.map((p, i) => p.erro ? i : -1).filter(i => i >= 0)
lin('turnos respondidos pelo modelo', R => `${api(R).length}/${roteiro.length}`)
lin('erros plantados corrigidos (✎ ou ↺)', R => `${plantados.filter(i => { const r = R.turnos[i].r?.resposta; return r && ((r.correcao?.length ?? 0) + r.reformulacao.length) > 0 }).length}/${plantados.length}`)
lin('correções explícitas (✎)', R => ok(R).reduce((s, t) => s + (t.r.resposta.correcao?.length ?? 0), 0))
lin('falsos erros em falas certas', R => roteiro.map((p, i) => !p.erro && p.t ? R.turnos[i].r?.resposta.correcao?.length ?? 0 : 0).reduce((s, n) => s + n, 0))
lin('ensinos (📘)', R => ok(R).reduce((s, t) => s + t.r.resposta.ensino.length, 0))
lin('lembranças guardadas', R => ok(R).reduce((s, t) => s + t.r.resposta.lembrar.length, 0))
lin('lembranças usadas no dia 2', R => ok(R).filter((t, i) => roteiro[i]?.dia === 2).reduce((s, t) => s + t.r.resposta.mencionadas.length, 0))
lin('erros na revisão espaçada', R => (R.cad.caderno?.erros ?? R.cad.erros ?? []).length)
lin('acertos de erro antigo no dia 2', R => ok(R).reduce((s, t) => s + t.r.erros.acertou.length, 0))
const soma = (R, k) => api(R).reduce((s, t) => s + t.r.metricas[k], 0)
lin('latência média', R => api(R).length ? `${Math.round(soma(R, 'latenciaMs') / api(R).length)} ms` : '-')
lin('latência máxima', R => api(R).length ? `${Math.max(...api(R).map(t => t.r.metricas.latenciaMs))} ms` : '-')
lin('tokens entrada / saída', R => `${soma(R, 'entrada')} / ${soma(R, 'saida')}`)
lin('custo do roteiro (preço de tabela)', R => `US$ ${soma(R, 'custoUsd').toFixed(4)}`)
lin('custo por turno', R => api(R).length ? `US$ ${(soma(R, 'custoUsd') / api(R).length).toFixed(5)}` : '-')
out('')

out('## O que ficou no caderno (erros que voltam até ele acertar)\n')
for (const a of alvos) {
  out(`**${a.nome}**`)
  const es = res[a.nome].cad.caderno?.erros ?? res[a.nome].cad.erros ?? []
  if (!es.length) out('- (nenhum)')
  for (const e of es) out(`- ${e.natural} (${e.pt}) · disse “${e.disse.join('”, “')}” · ${e.porque} · ×${e.vezes} · acertos ${e.acertos} · volta ${new Date(e.proxima).toISOString().slice(0, 16)}`)
  out('')
}
process.stdout.write(L.join('\n') + '\n')
