// Matriz do currículo: o que cada fonte cobre × o que o jogo já oferece × o que falta.
// Uso: npm run curriculo                       resumo por idioma e fonte; reescreve docs/curriculo/matriz-<idioma>.md
//                                              (um arquivo por idioma: cada cidade só mexe no do seu idioma; zonas, 07/12/2026)
//      npm run curriculo -- <lang>             itens do idioma com cobertura (de, ja, zh, arz, ar)
//      npm run curriculo -- <lang> --ate <n>   repertório até a ordem n (o que já foi apresentado na sequência)
//      npm run curriculo -- <lang> --licoes    lições da sequência com itens e quanto o jogo já oferece
//      npm run curriculo -- --checar           sai 1 se a matriz no repo estiver desatualizada
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { CURRICULOS } from '../src/content/curriculo/index.ts'
import { cobertura, trechosDaCidade, validarCurriculo, itensDe, licoesDe, servidoPor } from '../src/core/curriculo.ts'

const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined }
const alvo = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--ate')
const DIR = new URL('../docs/curriculo/', import.meta.url)
const INDICE = new URL('matriz.md', DIR)
const arquivoDe = lang => new URL(`matriz-${lang}.md`, DIR)

const cidadesPorLang = {}
for (const c of Object.values(world.cities)) (cidadesPorLang[c.content.lang] ??= []).push(c.content)
// Currículo complementar da mesma cidade (ar no Cairo, cuja fala é arz) também mede o texto dela.
for (const cur of Object.values(CURRICULOS)) {
  const c = world.cities[cur.cidade]?.content
  if (c && c.lang !== cur.lang) (cidadesPorLang[cur.lang] ??= []).push(c)
}

function analisar(cur) {
  const trechos = (cidadesPorLang[cur.lang] ?? []).flatMap(trechosDaCidade)
  const cob = new Map(cobertura(cur, trechos).map(c => [c.item, c]))
  const serve = new Map()
  for (const city of cidadesPorLang[cur.lang] ?? []) for (const [id, l] of servidoPor(city)) serve.set(id, [...(serve.get(id) ?? []), ...l])
  return { trechos, cob, serve }
}

const estado = c => c.semForma ? 'sem forma' : !c.onde.length ? 'falta' : c.jogadorDiz ? 'ouve e diz' : 'só ouve'
const exames = it => (it.exames ?? []).filter(e => e.secao !== '—').map(e => `${e.exame} ${e.nivel}${e.secao ? ' ' + e.secao : ''}${e.interpretacao ? '*' : ''}`).join('; ') || '—'

function resumoFontes(cur, cob) {
  const linhas = []
  for (const f of cur.fontes) {
    const its = itensDe(cur).filter(i => i.fontes.some(r => r.fonte === f.id))
    if (!its.length) continue
    const n = s => its.filter(i => estado(cob.get(i.id)) === s).length
    linhas.push({ fonte: f.id, itens: its.length, ouveEDiz: n('ouve e diz'), soOuve: n('só ouve'), falta: n('falta'), semForma: n('sem forma') })
  }
  return linhas
}

const LEGENDA = [
  'Gerado por `npm run curriculo` a partir de `src/content/curriculo/` e do texto das cidades. Não editar à mão.',
  'Cobertura mede o **texto do jogo** (falas, respostas, produções aceitas, lexicon), não o jogador (T-15).',
  'A cobertura por forma escrita é indício, não prova: confirma que a expressão aparece, não que a cena ensine o objetivo inteiro. `≈` = casou só por partícula ou kanji solto.',
  '`*` = associação ao exame feita por nós (o exame não lista o item). "sem forma" = item que o texto não mede (escrever à mão, ler placa real, escuta sem legenda): vai para a preparação fora do chat.',
]

/** Índice estável: só muda quando entra um idioma novo. Os números ficam no arquivo de cada idioma. */
function indice() {
  const out = ['# Matriz do currículo × jogo', '', ...LEGENDA, '',
    'Um arquivo por idioma (cada cidade só mexe no do seu idioma):', '']
  for (const cur of Object.values(CURRICULOS)) out.push(`- [\`${cur.lang}\`](matriz-${cur.lang}.md)`)
  return out.join('\n')
}

function markdownDe(cur) {
  const out = [`# Matriz do currículo × jogo · \`${cur.lang}\``, '', 'Legenda e regras: [matriz.md](matriz.md).', '']
  const { cob, serve } = analisar(cur)
  const cidade = (cidadesPorLang[cur.lang] ?? []).map(c => c.id).join(', ') || `nenhuma ainda (planejada: ${cur.cidade})`
  out.push(`## ${cur.lang} · versão ${cur.versao} · cidade: ${cidade}`, '')
  out.push('| Fonte | Itens | Ouve e diz | Só ouve | Falta | Sem forma |', '|---|---:|---:|---:|---:|---:|')
  for (const r of resumoFontes(cur, cob)) out.push(`| \`${r.fonte}\` | ${r.itens} | ${r.ouveEDiz} | ${r.soOuve} | ${r.falta} | ${r.semForma} |`)
  out.push('', '<details><summary>Fontes (obra, edição)</summary>', '')
  for (const f of cur.fontes) out.push(`- \`${f.id}\`: ${f.obra}. ${f.edicao}. ${f.editora}.${f.url ? ` <${f.url}>` : ''} Papel: ${f.papel}.`)
  out.push('', '</details>', '', '**Trilha** (lição da fonte → cenas que declaram segui-la):', '', '| Lição | Nível | Itens | No jogo | Cenas e moradores |', '|---|---|---:|---:|---|')
  for (const l of licoesDe(cur)) {
    const no = l.itens.filter(i => ['ouve e diz', 'só ouve'].includes(estado(cob.get(i)))).length
    const cenas = [...new Set(l.itens.flatMap(i => serve.get(i) ?? []))]
    out.push(`| \`${l.id}\` ${l.fonte} · ${l.secao} | ${l.nivel} | ${l.itens.length} | ${no} | ${cenas.join(', ') || '—'} |`)
  }
  out.push('', '| Id | Nível | Fonte · seção | Exame | No jogo | Cenas que seguem | Estado |', '|---|---|---|---|---|---|---|')
  for (const it of itensDe(cur)) {
    const c = cob.get(it.id)
    const fontes = it.fontes.map(r => `${r.fonte} · ${r.secao}${r.nota ? ' (' + r.nota + ')' : ''}`).join('<br>')
    const onde = c.onde.length ? c.onde.slice(0, 3).join(', ') + (c.onde.length > 3 ? ` +${c.onde.length - 3}` : '') + (c.aproximado ? ' ≈' : '') : '—'
    out.push(`| \`${it.id}\` ${it.titulo} | ${it.nivel} | ${fontes} | ${exames(it)} | ${onde} | ${(serve.get(it.id) ?? []).join(', ') || '—'} | ${estado(c)}${it.foraDoChat ? ' · fora do chat' : ''} |`)
  }
  out.push('')
  return out.join('\n')
}

/** [arquivo, conteúdo] de tudo que a matriz gera. */
const saidas = () => [[INDICE, indice()], ...Object.values(CURRICULOS).map(cur => [arquivoDe(cur.lang), markdownDe(cur)])]

let erros = 0
for (const cur of Object.values(CURRICULOS)) for (const e of validarCurriculo(cur)) { console.log(`ERRO ${cur.lang}: ${e}`); erros++ }

if (args.includes('--checar')) {
  const velhas = saidas().filter(([arq, md]) => { try { return readFileSync(arq, 'utf8') !== md + '\n' } catch { return true } })
  if (velhas.length) { console.log(`matriz do currículo desatualizada (${velhas.map(([a]) => a.pathname.split('/').slice(-2).join('/')).join(', ')}): rode npm run curriculo`); process.exit(1) }
  console.log('matriz do currículo em dia'); process.exit(erros ? 1 : 0)
}

if (alvo) {
  const cur = CURRICULOS[alvo]
  if (!cur) { console.log(`idioma desconhecido: ${alvo} (use ${Object.keys(CURRICULOS).join(', ')})`); process.exit(1) }
  const { cob, serve } = analisar(cur)
  if (args.includes('--licoes')) {
    for (const l of licoesDe(cur)) {
      const est = l.itens.map(i => estado(cob.get(i)))
      const no = est.filter(e => e === 'ouve e diz' || e === 'só ouve').length
      const cenas = [...new Set(l.itens.flatMap(i => serve.get(i) ?? []))]
      console.log(`${l.id.padEnd(34)} ${l.nivel} ${String(l.itens.length).padStart(3)} itens · no jogo ${no} · ${l.fonte} · ${l.secao}${cenas.length ? ' · ' + cenas.join(', ') : ''}`)
    }
    process.exit(erros ? 1 : 0)
  }
  const ate = Number(opt('--ate') ?? Infinity)
  for (const it of itensDe(cur).filter(i => i.ordem <= ate)) {
    const c = cob.get(it.id)
    console.log(`${String(it.ordem).padStart(5)} ${it.id.padEnd(44)} ${estado(c).padEnd(10)} ${it.fontes[0].fonte} · ${it.fontes[0].secao}`)
  }
  process.exit(erros ? 1 : 0)
}

mkdirSync(new URL('../docs/curriculo/', import.meta.url), { recursive: true })
for (const [arq, md] of saidas()) writeFileSync(arq, md + '\n')
for (const cur of Object.values(CURRICULOS)) {
  const { cob } = analisar(cur)
  console.log(`\n${cur.lang} ${cur.versao}: ${itensDe(cur).length} itens`)
  for (const r of resumoFontes(cur, cob)) console.log(`  ${r.fonte.padEnd(20)} ${String(r.itens).padStart(4)} itens · ouve e diz ${r.ouveEDiz} · só ouve ${r.soOuve} · falta ${r.falta} · sem forma ${r.semForma}`)
}
console.log('\nmatriz: docs/curriculo/matriz.md (índice) e docs/curriculo/matriz-<idioma>.md')
process.exit(erros ? 1 : 0)
