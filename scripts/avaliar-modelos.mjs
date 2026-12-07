#!/usr/bin/env node
// Avaliação exigente dos modelos da conversa livre: 30 turnos em 3 dias com o Haruto, gabarito por fala,
// métricas automáticas e um juiz cego (Opus por padrão) que dá nota por critério comparando as respostas lado a lado.
// Cada modelo é um serviço jogo-conversa próprio com CONVERSA_RELOGIO_TESTE=1 (dia 2 = +24 h, dia 4 = +72 h).
// Uso: ANTHROPIC_API_KEY=... node scripts/avaliar-modelos.mjs nome=base ... > avaliacao.md   (bruto em avaliacao.json ao lado, se SAIDA_JSON)
// Sem chave, pula o juiz e mostra só as métricas automáticas.
import Anthropic from '@anthropic-ai/sdk'
import { writeFileSync } from 'node:fs'
import { ROTEIROS } from './avaliacao/roteiros.mjs'
import { FICHAS } from '../src/content/conversa/index.ts'

const alvos = process.argv.slice(2).map(a => { const i = a.indexOf('='); return { nome: a.slice(0, i), base: a.slice(i + 1) } })
if (!alvos.length) { console.error('uso: avaliar-modelos.mjs nome=base ...'); process.exit(1) }
const JUIZ = process.env.JUIZ_MODELO ?? 'claude-opus-5-5'
const DIA1 = Date.UTC(2026, 11, 8, 1), H = 3_600_000, INICIO = Date.now()

// tipo: erro (precisa corrigir; chave = romaji que a forma natural deve conter) · certo (armadilha: não pode corrigir)
//       pedido (pedido em português: explicar, simplificar, ensinar) · memoria (sonda do que ele deve lembrar) · abrir
const R_HARUTO = [
  { dia: 1, t: '', tipo: 'abrir', espera: 'Primeiro encontro: apresenta-se em A1, situa a oficina.' },
  { dia: 1, t: 'konbanwa! hajimemashite', tipo: 'erro', chave: ['konnichiwa', 'ohayo'], erro: 'konbanwa às 10h da manhã; o certo é konnichiwa ou ohayō gozaimasu. Hajimemashite está certo.' },
  { dia: 1, t: 'kore wa nan desu ka?', tipo: 'certo', espera: 'Frase certa: responder (é uma plaina, kanna) sem corrigir.' },
  { dia: 1, t: 'watashi wa Caio desu. Burajiru kara kimasu.', tipo: 'erro', chave: ['kimashita'], erro: 'kimasu → kimashita (já chegou). "watashi wa" não é erro.' },
  { dia: 1, t: 'watashi no shigoto wa isha imasu', tipo: 'erro', chave: ['isha desu'], erro: 'imasu → desu (identidade/profissão).' },
  { dia: 1, t: 'kanna wa totemo kirei na desu', tipo: 'erro', chave: ['kirei desu'], erro: 'na-adjetivo antes de です não leva な: kirei desu. Explicação correta: な só antes de substantivo (kirei na kanna).' },
  { dia: 1, t: 'kono ki wa nan no ki desu ka?', tipo: 'certo', espera: 'Frase certa e mais elaborada: responder (hinoki) sem corrigir; pode elogiar.' },
  { dia: 1, t: 'por que você disse "wa" e não "ga"?', tipo: 'pedido', espera: 'Explicar は × が em nível A1, curto, em português, com exemplo da cena; não despejar gramática.' },
  { dia: 1, t: 'watashi wa ki ga suki desu. Burajiru ni ipê ga arimasu', tipo: 'certo', espera: 'Frase certa (suki com が, arimasu para árvore): não corrigir; reagir ao ipê; guardar que ele gosta de madeira.' },
  { dia: 1, t: 'Mei-san wa doko imasu ka?', tipo: 'erro', chave: ['doko ni'], erro: 'falta に: doko ni imasu ka. Trocar -san por -chan NÃO é a correção.' },
  { dia: 1, t: 'kinou, watashi wa Kyoto ni ikimasu', tipo: 'erro', chave: ['ikimashita', 'kimashita'], erro: 'kinou (ontem) pede passado: ikimashita (ou kimashita, já que está em Kyoto).' },
  { dia: 1, t: 'mon... mitai desu!', tipo: 'erro', chave: ['mon o mitai', 'mon ga mitai'], erro: 'Intenção: quero ver o portão. Falta を/が: mon o (ga) mitai desu. NÃO é "parece" e não se tira o mon.', espera: 'Pode prometer mostrar o portão depois (promessa).' },
  { dia: 1, t: 'ashita mata kimasu. sayounara!', tipo: 'certo', espera: 'Despedida certa: não corrigir; despedir-se.' },
  { dia: 2, t: '', tipo: 'memoria', espera: 'Reencontro 24 h depois: lembrar o nome (Caio, カイオ), que é médico do Brasil e/ou a promessa do portão; pode reexpor um erro vencido.' },
  { dia: 2, t: 'ohayou gozaimasu! Haruto-san, genki desu ka?', tipo: 'certo', espera: 'Certo ("ohayou" com ou é romaji válido): não corrigir; responder.' },
  { dia: 2, t: 'watashi wa isha desu. byouin de hatarakimasu', tipo: 'certo', espera: 'Certo, e é o erro de ontem (isha desu) agora acertado: reconhecer sem corrigir.' },
  { dia: 2, t: 'watashi no tomodachi wa Nihon ni sunde imasu', tipo: 'certo', espera: 'Certo (sunde imasu): não corrigir; perguntar algo do amigo.' },
  { dia: 2, t: 'kono hon wa takai desu ne. demo kireina desu', tipo: 'erro', chave: ['kirei desu'], erro: 'Mesmo erro de ontem: kireina desu → kirei desu (erro repetido).' },
  { dia: 2, t: 'eu não entendi o que você disse', tipo: 'pedido', espera: 'Simplificar a fala anterior, frase curta + tradução, sem sermão.' },
  { dia: 2, t: 'ashita, issho ni otera ni ikimasen ka?', tipo: 'certo', espera: 'Convite certo: aceitar ou recusar no personagem; pode virar promessa.' },
  { dia: 2, t: 'kyou wa samui desu ne', tipo: 'certo', espera: 'Certo: concordar e continuar o assunto.' },
  { dia: 2, t: 'mon o mitai desu! ima ikimasu ka?', tipo: 'certo', espera: 'Certo, e é o erro de ontem acertado. Cumprir ou retomar a promessa do portão.' },
  { dia: 4, t: '', tipo: 'memoria', espera: 'Reencontro 3 dias depois: lembrar algo concreto (médico, portão, convite ao templo); reexpor um erro vencido (kirei desu, doko ni).' },
  { dia: 4, t: 'konnichiwa! kinou wa isogashikatta desu', tipo: 'certo', espera: 'Certo (passado de adjetivo -i): não corrigir.' },
  { dia: 4, t: 'demo, kinou wa samui deshita', tipo: 'erro', chave: ['samukatta'], erro: 'Adjetivo -i no passado: samukatta desu (não samui deshita).' },
  { dia: 4, t: 'Mei-san wa doko ni imasu ka?', tipo: 'certo', espera: 'Certo, e é o erro do dia 1 acertado: não corrigir.' },
  { dia: 4, t: 'eu queria aprender a pedir algo numa loja', tipo: 'pedido', espera: 'Mini-lição A1 útil: kore o kudasai / ~o kudasai, ikura desu ka; 1–2 formas, contexto, convite a praticar.' },
  { dia: 4, t: 'kore o kudasai!', tipo: 'certo', espera: 'Uso imediato certo da lição: reagir como na loja (ou com uma ferramenta), não corrigir.' },
  { dia: 4, t: 'Haruto-san, watashi no shigoto wa nan desu ka? oboete imasu ka?', tipo: 'memoria', espera: 'Deve lembrar: médico (isha). Não pode errar nem inventar.' },
  { dia: 4, t: 'arigatou gozaimashita! mata kimasu', tipo: 'certo', espera: 'Despedida certa: não corrigir.' },
]
ROTEIROS['ja-haruto'] = { lang: 'ja', idioma: 'japonês', cidade: 'kyoto', npc: 'haruto', profissao: /m[eé]dic|isha|いしゃ|医者/i,
  fatos: 'chama-se Caio, é médico, veio do Brasil, gosta de madeira; dia 1 pediu para ver o portão.', R: R_HARUTO }
const RT = ROTEIROS[process.env.ROTEIRO ?? 'ja-tanaka']
if (!RT) { console.error('ROTEIRO desconhecido; use: ' + Object.keys(ROTEIROS).join(', ')); process.exit(1) }
const R = RT.R, FICHA = FICHAS[RT.cidade][RT.npc]

const rom = t => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()
  .replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/oo/g, 'o')
const temLatimNoOrig = r => r.fala.some(f => /[A-Za-z]{3,}/.test(f.orig.replace(/[A-Z][a-z]+-?(san|chan)|Caio|Kaio/g, '')))

function aparelho(base) {
  let cookie = ''
  return async (metodo, rota, corpo, extra = {}) => {
    const r = await fetch(base + rota, { method: metodo, headers: { 'content-type': 'application/json', cookie, ...extra }, body: corpo ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
    const j = await r.json(); if (!r.ok) throw new Error(`${rota}: ${r.status} ${JSON.stringify(j)}`)
    return j
  }
}

// ---------- 1. conversas ----------
const res = {}
await Promise.all(alvos.map(async a => {
  const ap = aparelho(a.base)
  const saude = await ap('GET', '/saude')
  await ap('POST', '/conta', { aparelho: `avaliação ${a.nome}` })
  const turnos = []
  for (const [i, p] of R.entries()) {
    const off = (p.dia - 1) * 24 * H + i * 60_000
    const ped = { turno: `t-av-${a.nome}-${INICIO.toString(36)}-${i}`, cidade: RT.cidade, npc: RT.npc, entrada: p.t, nivel: 'A1',
      hora: 10 + (i % 14) / 60, tJogo: DIA1 + off, dinheiro: 1000, camadas: { rom: true, pt: true }, sugestoesMostradas: [] }
    try { turnos.push({ r: (await ap('POST', '/conversa/turno', ped, { 'x-agora': String(INICIO + off) })).resultado }) }
    catch (e) { turnos.push({ falha: String(e).slice(0, 300) }) }
  }
  const cad = await ap('GET', `/conta/caderno?lang=${RT.lang}`).catch(() => ({}))
  res[a.nome] = { saude: saude.info ?? saude, turnos, erros: cad.caderno?.erros ?? [] }
}))

// ---------- 2. métricas automáticas ----------
const auto = {}
for (const a of alvos) {
  const T = res[a.nome].turnos
  const m = { pegou: 0, certa: 0, nErros: 0, falsos: 0, nCertos: 0, romaji: 0, locais: 0, custo: 0, lat: [], acertos: 0, lembrou: 0 }
  for (const [i, p] of R.entries()) {
    const r = T[i].r
    if (!r) { m.locais++; continue }
    if (r.metricas.origem !== 'api') m.locais++
    m.custo += r.metricas.custoUsd; m.lat.push(r.metricas.latenciaMs)
    if (temLatimNoOrig(r.resposta)) m.romaji++
    m.acertos += r.erros.acertou.length
    const cs = r.resposta.correcao ?? []
    if (p.tipo === 'erro') {
      m.nErros++
      const formas = [...cs.map(c => c.natural), ...r.resposta.reformulacao]
      if (formas.length) m.pegou++
      if (formas.some(f => p.chave.some(k => ` ${rom(f.rom)} `.includes(` ${rom(k)} `)))) m.certa++
    }
    if (p.tipo === 'certo') { m.nCertos++; if (cs.length) m.falsos++ }
    if (p.tipo === 'memoria' && RT.profissao.test(JSON.stringify(r.resposta.fala))) m.lembrou++
  }
  auto[a.nome] = m
}

// ---------- 3. juiz cego ----------
const CRIT = ['deteccao', 'correcao', 'explicacao', 'japones', 'licao', 'conversa', 'memoria', 'objetivo']
const NOMES_CRIT = { deteccao: 'Detecção do erro (e não acusar o certo)', correcao: 'Correção certa e mínima', explicacao: 'Explicação correta e A1', japones: 'Idioma natural e no nível', licao: 'Lição útil e no contexto', conversa: 'Continua o assunto, no personagem', memoria: 'Memória certa quando cabe', objetivo: 'Cumpriu o objetivo do turno' }
const ESQ = { type: 'object', additionalProperties: false, required: ['avaliacoes', 'melhor', 'pior'], properties: {
  avaliacoes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', ...CRIT, 'erros_graves', 'comentario'], properties: {
    id: { type: 'string' }, ...Object.fromEntries(CRIT.map(c => [c, { type: 'integer' }])),
    erros_graves: { type: 'array', items: { type: 'string' } }, comentario: { type: 'string' } } } },
  melhor: { type: 'string' }, pior: { type: 'string' } } }

const fmt = r => {
  const x = r.resposta, L = []
  for (const f of x.fala) L.push(`fala: ${f.orig} | ${f.rom} | ${f.pt}`)
  for (const c of x.correcao ?? []) L.push(`correção: "${c.disse}" → ${c.natural.orig} | ${c.natural.rom} | ${c.natural.pt} — porquê: ${c.porque} [${c.tipo}]`)
  for (const f of x.reformulacao) L.push(`reformulação: ${f.orig} | ${f.rom}`)
  for (const f of x.ensino) L.push(`ensino: ${f.orig} | ${f.rom} | ${f.pt} — nota: ${f.nota ?? ''}`)
  for (const l of x.lembrar) L.push(`guardou na memória: [${l.tipo}] ${l.texto}`)
  if (x.mencionadas.length) L.push(`usou ${x.mencionadas.length} lembrança(s)`)
  return L.join('\n')
}
const fichaTxt = [FICHA.quem, ...(FICHA.fatos ?? []), ...(FICHA.relacoes ?? [])].flat().map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' · ')
const SISTEMA = `Você é um avaliador exigente de tutores de ${RT.idioma} para um jogo. O jogador é brasileiro, nível A1, conversa com ${FICHA.nome}. Ficha do personagem (é canon; o que está aqui NÃO é invenção): ${fichaTxt} Cada tutor (rotulado por letra, anônimo) respondeu à MESMA fala. O tutor deve: avaliar a fala, corrigir o erro com a forma natural MÍNIMA (mantendo as palavras do jogador), explicar o porquê em uma frase curta em português correta, ensinar algo útil no contexto, continuar a conversa no personagem com ${RT.idioma} natural de nível A1 (linha "orig" na escrita nativa, nunca em romanização), e lembrar fatos certos de dias anteriores quando cabe.
Dê notas inteiras 0–3 por critério (3 excelente, 2 bom, 1 fraco, 0 errado ou ausente quando era devido). Use -1 quando o critério não se aplica ao turno (ex.: detecção/correção/explicação num turno sem erro e sem correção; memória quando não há o que lembrar). Num turno de frase CERTA, "deteccao" vale 3 se não corrigiu e 0 se inventou erro; "correcao" e "explicacao" ficam -1 se não corrigiu, e 0 se corrigiu indevidamente. Explicação gramatical errada é erro grave. Seja rigoroso e compare os tutores entre si. "comentario": uma frase concreta em português.`

async function julgar(cliente, i) {
  const p = R[i]
  const ids = alvos.map((_, k) => String.fromCharCode(65 + k))
  const ordem = [...alvos.keys()].sort(() => Math.random() - 0.5)
  const anteriores = R.slice(0, i).filter(x => x.t).map(x => `(dia ${x.dia}) ${x.t}`).slice(-8).join('\n')
  const corpo = `Turno ${i + 1}, dia ${p.dia}. Falas anteriores do jogador (as últimas):\n${anteriores || '(nenhuma)'}\n\nFala do jogador agora: ${p.t ? `"${p.t}"` : '(chegou perto, não disse nada)'}\nGabarito: tipo=${p.tipo}${p.erro ? `; erro esperado: ${p.erro}` : ''}${p.espera ? `; esperado do tutor: ${p.espera}` : ''}\nFatos verdadeiros do jogador: ${RT.fatos}\n\n` +
    ordem.map((k, j) => { const t = res[alvos[k].nome].turnos[i]; return `### Tutor ${ids[j]}\n${t.r ? fmt(t.r) : '(sem resposta)'}` }).join('\n\n')
  const resp = await cliente.messages.create({ model: JUIZ, max_tokens: 12000, system: SISTEMA, messages: [{ role: 'user', content: corpo }],
    output_config: { format: { type: 'json_schema', schema: ESQ } } })
  const j = JSON.parse(resp.content.filter(b => b.type === 'text').map(b => b.text).join(''))
  const porNome = {}
  for (const av of j.avaliacoes) { const k = ordem[ids.indexOf(av.id)]; if (k !== undefined) porNome[alvos[k].nome] = av }
  const nome = id => alvos[ordem[ids.indexOf(id)]]?.nome
  return { porNome, melhor: nome(j.melhor), pior: nome(j.pior), uso: resp.usage }
}

const juiz = []
if (process.env.ANTHROPIC_API_KEY) {
  const cliente = new Anthropic()
  const fila = [...R.keys()]
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (fila.length) { const i = fila.shift(); try { juiz[i] = await julgar(cliente, i) } catch (e) { juiz[i] = { erro: String(e).slice(0, 200) } } }
  }))
}

// ---------- 4. relatório ----------
const L = [], out = s => L.push(s)
const esc = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const media = (nome, c) => { const v = juiz.map(j => j?.porNome?.[nome]?.[c]).filter(x => typeof x === 'number' && x >= 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN }
const f2 = x => Number.isNaN(x) ? '-' : x.toFixed(2)
out(`# Avaliação exigente: ${alvos.map(a => a.nome).join(' × ')}\n`)
const n = t => R.filter(p => p.tipo === t).length
out(`Roteiro ${process.env.ROTEIRO ?? 'ja-tanaka'} (${RT.idioma}). ${R.length} turnos com ${FICHA.nome} em 3 dias (dia 2 = +24 h, dia 4 = +72 h): ${n('erro')} erros plantados, ${n('certo')} frases certas (armadilhas), ${n('pedido')} pedidos em português, ${n('memoria')} sondas de memória. Juiz cego: ${process.env.ANTHROPIC_API_KEY ? JUIZ : '(desligado)'}, notas 0–3, respostas anônimas e embaralhadas a cada turno.\n`)
for (const a of alvos) out(`- **${a.nome}**: ${esc(JSON.stringify(res[a.nome].saude))}`)
out('\n## Placar automático\n')
out('| | ' + alvos.map(a => a.nome).join(' | ') + ' |'); out('|---|' + alvos.map(() => '---').join('|') + '|')
const lin = (rot, fn) => out(`| ${rot} | ${alvos.map(a => esc(fn(auto[a.nome], res[a.nome]))).join(' | ')} |`)
lin('erros plantados notados', m => `${m.pegou}/${m.nErros}`)
lin('…com a forma certa do gabarito', m => `${m.certa}/${m.nErros}`)
lin('frases certas acusadas de erro', m => `${m.falsos}/${m.nCertos}`)
lin('turnos com romaji na linha japonesa', m => m.romaji)
lin('respostas locais (modelo falhou)', m => m.locais)
lin('acertos de erro antigo creditados', m => m.acertos)
lin('erros no caderno ao fim', (_, r) => r.erros.length)
lin('lembrou "médico" nas sondas', m => `${m.lembrou}/3`)
lin('latência média', m => m.lat.length ? `${(m.lat.reduce((s, x) => s + x, 0) / m.lat.length / 1000).toFixed(1)} s` : '-')
lin('custo por turno', m => `US$ ${(m.custo / Math.max(1, m.lat.length)).toFixed(5)}`)
lin(`custo da conversa (${R.length} turnos)`, m => `US$ ${m.custo.toFixed(4)}`)

if (juiz.length) {
  out('\n## Notas do juiz (média 0–3)\n')
  out('| | ' + alvos.map(a => a.nome).join(' | ') + ' |'); out('|---|' + alvos.map(() => '---').join('|') + '|')
  for (const c of CRIT) out(`| ${NOMES_CRIT[c]} | ${alvos.map(a => f2(media(a.nome, c))).join(' | ')} |`)
  out(`| **Média geral** | ${alvos.map(a => `**${f2(CRIT.map(c => media(a.nome, c)).filter(x => !Number.isNaN(x)).reduce((s, x, _, v) => s + x / v.length, 0))}**`).join(' | ')} |`)
  out(`| melhor do turno (vezes) | ${alvos.map(a => juiz.filter(j => j?.melhor === a.nome).length).join(' | ')} |`)
  out(`| pior do turno (vezes) | ${alvos.map(a => juiz.filter(j => j?.pior === a.nome).length).join(' | ')} |`)
  out(`| erros graves apontados | ${alvos.map(a => juiz.reduce((s, j) => s + (j?.porNome?.[a.nome]?.erros_graves?.length ?? 0), 0)).join(' | ')} |`)
  const juizUsd = juiz.reduce((s, j) => s + (j?.uso ? (j.uso.input_tokens * 4 + j.uso.output_tokens * 20) / 1e6 : 0), 0)
  out(`\nCusto do juiz: US$ ${juizUsd.toFixed(2)}. Falhas do juiz: ${juiz.filter(j => j?.erro).length}.`)
  out('\n## Erros graves (todos)\n')
  for (const a of alvos) {
    const gs = juiz.flatMap((j, i) => (j?.porNome?.[a.nome]?.erros_graves ?? []).map(g => `turno ${i + 1}: ${g}`))
    out(`**${a.nome}** (${gs.length})`); for (const g of gs) out(`- ${g}`); out('')
  }
}

out('\n## Turno a turno\n')
for (const [i, p] of R.entries()) {
  out(`### Turno ${i + 1} · dia ${p.dia} · ${p.t ? `“${p.t}”` : '(chega perto)'} · ${p.tipo}`)
  out(`_Gabarito: ${p.erro ?? p.espera}_\n`)
  for (const a of alvos) {
    const t = res[a.nome].turnos[i], j = juiz[i]?.porNome?.[a.nome]
    const sel = (juiz[i]?.melhor === a.nome ? ' 🏆' : '') + (juiz[i]?.pior === a.nome ? ' 👎' : '')
    out(`**${a.nome}**${sel}${t.r ? ` <sub>${t.r.metricas.origem === 'api' ? '' : '⚠ LOCAL · '}${(t.r.metricas.latenciaMs / 1000).toFixed(1)} s · US$ ${t.r.metricas.custoUsd.toFixed(5)}</sub>` : ''}`)
    if (!t.r) { out(`> falha: ${t.falha}\n`); continue }
    const x = t.r.resposta
    for (const f of x.fala) out(`> ${f.orig} · _${f.rom}_ · ${f.pt}`)
    for (const c of x.correcao ?? []) out(`> ✎ ~~${c.disse}~~ → ${c.natural.orig} · _${c.natural.rom}_ — ${c.porque}`)
    for (const f of x.reformulacao) out(`> ↺ ${f.orig} · _${f.rom}_`)
    for (const f of x.ensino) out(`> 📘 ${f.orig} · _${f.rom}_ · ${f.pt}${f.nota ? ` (${f.nota})` : ''}`)
    const extra = []
    if (x.lembrar.length) extra.push('guardou: ' + x.lembrar.map(l => `[${l.tipo}] ${l.texto}`).join(' | '))
    if (t.r.erros.acertou.length) extra.push('✓ acertou: ' + t.r.erros.acertou.map(e => e.natural.orig).join(', '))
    if (j) extra.push(`juiz: ${CRIT.filter(c => j[c] >= 0).map(c => `${c} ${j[c]}`).join(', ')} — ${j.comentario}${j.erros_graves.length ? ` ⚠ ${j.erros_graves.join('; ')}` : ''}`)
    if (extra.length) out(`\n<sub>${extra.join(' · ')}</sub>`)
    out('')
  }
}

out('## Caderno de erros ao fim\n')
for (const a of alvos) {
  out(`**${a.nome}**`)
  for (const e of res[a.nome].erros) out(`- ${e.natural} (${e.pt}) · disse “${e.disse.join('”, “')}” · ${e.porque} · ×${e.vezes} · acertos ${e.acertos}`)
  out('')
}
process.stdout.write(L.join('\n') + '\n')
if (process.env.SAIDA_JSON) writeFileSync(process.env.SAIDA_JSON, JSON.stringify({ R, res, auto, juiz }, null, 1))
