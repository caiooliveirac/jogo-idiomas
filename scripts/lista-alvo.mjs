// Gera a lista-alvo de palavras de um nível (src/content/lista-alvo/<lang>-<nivel>.json). Mesma receita para os 25
// idiomas do acervo; a ordem de preferência da fonte das palavras é:
//   1. curadoria do idioma: scripts/dados/curadoria-<lang>-<nivel>.tsv (forma TAB glosa PT [TAB pronúncia]);
//      alemão (nossa) e mandarim (nível 1 do HSK 3.0, lista aberta);
//   2. esqueleto comum: scripts/dados/conceitos-a1.tsv + scripts/dados/a1/<lang>.txt (uma forma por conceito, mesma ordem);
//   3. frequência pura com glosa automática do léxico do legado (rascunho, glosas ruidosas).
// O pacote de frequência (wordfreq + UD + Tatoeba) dá posto, formas flexionadas e frase de exemplo; sem pacote a
// lista sai sem posto. Pacote: acervo/legado-idiomas/vocabulario/<lang>/ ou --legado <clone do repo idiomas>.
// Uso: node scripts/lista-alvo.mjs <lang|--todos> [--nivel A1|A2] [--legado dir] [--checar]
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { world } from '../src/content/world.ts'
import { vocabKey } from '../src/core/vocab.ts'
import { paidReferences } from '../src/core/validar-fronteiras.ts'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const nivel = opt('--nivel', 'A1')
const legado = opt('--legado')
const checar = args.includes('--checar')
const dados = new URL('./dados/', import.meta.url)
const destino = new URL('../src/content/lista-alvo/', import.meta.url)

const ARTIGOS = {
  de: /^(der|die|das)\s+(.+)$/, fr: /^(le|la|les|l')(?:\s+|(?<=')\s*)(.+)$/, es: /^(el|la|los|las)\s+(.+)$/,
  it: /^(il|lo|la|i|gli|le|l')(?:\s+|(?<=')\s*)(.+)$/, nl: /^(de|het)\s+(.+)$/, el: /^(ο|η|το|οι|τα)\s+(.+)$/,
}
const lerJson = u => (existsSync(u) ? JSON.parse(readFileSync(u, 'utf8')) : null)
const linhasTsv = u => readFileSync(u, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))

function pacoteDe(lang) {
  const acervo = new URL(`../acervo/legado-idiomas/vocabulario/${lang}/`, import.meta.url)
  if (existsSync(new URL('pacote.json', acervo))) return { p: lerJson(new URL('pacote.json', acervo)), lx: lerJson(new URL('lexico.json', acervo)) }
  if (legado) {
    const base = `${legado.replace(/\/$/, '')}/src/data/lang`
    if (existsSync(`${base}/packs/${lang}.json`)) return { p: lerJson(`${base}/packs/${lang}.json`), lx: lerJson(`${base}/lex/${lang}.json`) }
  }
  return { p: null, lx: null }
}

function gerar(lang) {
  const { p, lx } = pacoteDe(lang)
  const chave = l => vocabKey(lang, l)
  const idx = new Map((p?.lemmas ?? []).map((l, i) => [l, i]))
  const porChave = new Map()
  p?.lemmas.forEach((l, i) => { const k = chave(l); if (!porChave.has(k)) porChave.set(k, i) })
  // Grafia do pacote: grego com σ final, árabe sem vogais curtas/shadda, coreano por morfema (sem o -다).
  const np = s => {
    let x = s.toLowerCase()
    if (lang === 'el') x = x.replace(/ς/g, 'σ')
    if (lang === 'ru') x = x.replace(/ё/g, 'е')
    if (lang === 'ar') x = x.replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    return x
  }
  const formaIdx = new Map()
  p?.forms.forEach((f, i) => { const k = np(f); if (!formaIdx.has(k)) formaIdx.set(k, i) })
  p?.lemmas.forEach((l, i) => { const k = np(l); if (!idx.has(k)) idx.set(k, i) })
  const formas = new Map()
  p?.forms.forEach((f, i) => {
    const li = p.fl[i] >= 0 ? p.fl[i] : idx.get(f)
    if (li === undefined) return
    const xs = formas.get(li) ?? []
    // Forma que lembra nome de API paga (turco "geminin" = do navio) reprovaria a fronteira do conteúdo: fica de fora.
    if (xs.length < 6 && f !== p.lemmas[li] && !xs.includes(f) && !paidReferences(f).length) xs.push(f)
    formas.set(li, xs)
  })
  // Frase do Tatoeba com tradução PT, uma por lema (CC BY 2.0 FR; autor e id guardados para o crédito).
  const exemplo = new Map()
  for (const [li, alvo, pt, l2, id, autor] of p?.tx ?? []) if (l2 === 'pt' && !exemplo.has(li)) exemplo.set(li, [alvo, pt, id, autor])
  const glosaPt = l => { const s = (lx?.sn?.[l] ?? []).find(x => x[2] === 'pt'); return s ? s[1].slice(0, 2).join(', ') : '' }
  const artigoPac = li => ({ m: 'der', f: 'die', n: 'das' })[p?.g?.[li]] ?? ''

  const doJogo = new Map()
  for (const c of Object.values(world.cities)) {
    if (c.content.lang !== lang) continue
    for (const w of c.content.lexicon ?? []) doJogo.set(chave(w.de), w.pt)
  }

  // Entradas brutas: forma (com artigo e alternativas "a|b"), glosa, pronúncia.
  const curadoria = new URL(`curadoria-${lang}-${nivel.toLowerCase()}.tsv`, dados)
  const niv = nivel.toLowerCase()
  const esqueleto = new URL(`${niv}/${lang}.txt`, dados)
  let modo, brutas = []
  if (existsSync(curadoria)) {
    modo = `curadoria scripts/dados/curadoria-${lang}-${nivel.toLowerCase()}.tsv; glosas nossas`
    brutas = linhasTsv(curadoria).map(l => { const [forma, pt, pron] = l.split('\t'); return { forma, pt, pron } })
  } else if (existsSync(esqueleto) && existsSync(new URL(`conceitos-${niv}.tsv`, dados))) {
    const conceitos = linhasTsv(new URL(`conceitos-${niv}.tsv`, dados)).map(l => l.split('\t'))
    const formasL = readFileSync(esqueleto, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))
    if (formasL.length !== conceitos.length) throw new Error(`${lang}: ${niv}/${lang}.txt tem ${formasL.length} linhas, o esqueleto tem ${conceitos.length}`)
    modo = `esqueleto ${nivel} comum (scripts/dados/conceitos-${niv}.tsv) com as formas de scripts/dados/${niv}/${lang}.txt; glosas nossas`
    brutas = conceitos.map(([id, pt], i) => ({ forma: formasL[i].trim(), pt, conceito: id })).filter(b => b.forma && b.forma !== '-')
  } else if (p) {
    modo = 'lemas mais frequentes com glosa PT automática (rascunho: revisar glosas)'
    for (let li = 0; li < p.lemmas.length && brutas.length < 650; li++) {
      const pt = glosaPt(p.lemmas[li])
      if (p.pos[li] !== 'X' && pt) brutas.push({ forma: (artigoPac(li) ? artigoPac(li) + ' ' : '') + p.lemmas[li], pt })
    }
  } else return null

  // Junta entradas que caem na mesma chave de vocabulário (live/live, rain/rain): uma palavra, glosas somadas.
  const porK = new Map()
  for (const b of brutas) {
    const [principal, ...alts] = b.forma.split('|').map(s => s.trim()).filter(Boolean)
    const m = ARTIGOS[lang] ? principal.match(ARTIGOS[lang]) : null
    const l = m ? m[2] : principal
    const k = chave(l)
    const ja = porK.get(k)
    if (ja) {
      if (!ja.pt.split('; ').includes(b.pt)) ja.pt += `; ${b.pt}`
      if (b.conceito && ja.conceito && !ja.conceito.split(' ').includes(b.conceito)) ja.conceito += ` ${b.conceito}`
      ja.alts.push(...alts); continue
    }
    porK.set(k, { l, a: m?.[1], pt: b.pt, pron: b.pron, alts, conceito: b.conceito })
  }
  const linhas = [...porK.values()].map(x => {
    const n = np(x.l)
    const raiz = lang === 'ko' ? n.replace(/(하다|다)$/, '') : n
    const li = idx.get(x.l) ?? idx.get(x.l.replace(/ß/g, 'ss')) ?? porChave.get(chave(x.l)) ?? idx.get(n) ?? idx.get(raiz)
    let fi = li === undefined ? formaIdx.get(n) ?? formaIdx.get(raiz) : undefined
    // Expressão de várias palavras (ou sílabas, no vietnamita): posto da parte mais rara, se todas existem.
    if (li === undefined && fi === undefined && /[\s-]/.test(n)) {
      const ps = n.split(/[\s-]+/).filter(Boolean).map(t => formaIdx.get(t) ?? idx.get(t))
      if (ps.length > 1 && ps.every(v => v !== undefined)) fi = Math.max(...ps)
    }
    // Escrita sem espaço (tailandês, japonês, chinês): corta pelo pedaço mais longo que o pacote conhece.
    if (li === undefined && fi === undefined && ['th', 'ja', 'zh'].includes(lang)) {
      const ps = []
      for (let i = 0; i < n.length;) {
        let j = Math.min(n.length, i + 8)
        while (j > i && !formaIdx.has(n.slice(i, j))) j--
        if (j === i) { ps.length = 0; break }
        ps.push(formaIdx.get(n.slice(i, j))); i = j
      }
      if (ps.length > 1) fi = Math.max(...ps)
    }
    return { ...x, li, rf: fi !== undefined ? fi + 1 : undefined }
  })
  // Nível acima do A1: o lema que já está na lista anterior não volta (sentido novo é currículo, não palavra nova).
  const anterior = { A2: 'a1', B1: 'a2' }[nivel]
  const uAnt = anterior && new URL(`${lang}-${anterior}.json`, destino)
  if (uAnt && existsSync(uAnt)) {
    const ja = new Set(JSON.parse(readFileSync(uAnt, 'utf8')).palavras.map(w => chave(w.l)))
    for (let i = linhas.length - 1; i >= 0; i--) if (ja.has(chave(linhas[i].l))) linhas.splice(i, 1)
  }
  const posto = x => (x.li !== undefined ? x.li + 1 : x.rf ?? 1e9)
  linhas.sort((a, b) => posto(a) - posto(b) || a.l.localeCompare(b.l))
  const foraDoPacote = p ? linhas.filter(x => x.li === undefined && x.rf === undefined).map(x => x.l) : []

  const lista = {
    v: 1, lang, nivel, versao: `${lang}-${nivel.toLowerCase()}-${p?.built ?? 'sem-pacote'}`, criterio: modo,
    fontes: (p?.sources ?? []).filter(s => ['wordfreq', 'ud', 'tatoeba'].includes(s.id)).map(s => ({ id: s.id, nome: s.name, licenca: s.license, url: s.url })),
    palavras: linhas.map(({ l, a, pt, pron, alts, conceito, li, rf }) => {
      const alt = [...new Set(alts)].filter(x => x !== l)
      const f = [...new Set(li !== undefined ? formas.get(li) ?? [] : [])].filter(x => x !== l && !alt.includes(x))
      return {
        l, ...(a ? { a } : {}), pt, ...(pron ? { p: pron } : {}), ...(conceito ? { k: conceito } : {}),
        ...(li !== undefined ? { c: p.pos[li], r: li + 1 } : rf ? { r: rf } : {}), ...(alt.length ? { alt } : {}), ...(f.length ? { f } : {}),
        ...(li !== undefined && exemplo.has(li) ? { ex: exemplo.get(li) } : {}), ...(doJogo.has(chave(l)) ? { jogo: 1 } : {}),
      }
    }),
  }
  return { lista, foraDoPacote, semPacote: !p }
}

const alvos = args.includes('--todos')
  ? [...new Set([...(existsSync(new URL(`${nivel.toLowerCase()}/`, dados)) ? readdirSync(new URL(`${nivel.toLowerCase()}/`, dados)) : []).filter(f => f.endsWith('.txt')).map(f => f.slice(0, -4)),
      ...readdirSync(dados).map(f => f.match(new RegExp(`^curadoria-(\\w+)-${nivel.toLowerCase()}\\.tsv$`))?.[1]).filter(Boolean)])].sort()
  : [args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))].filter(Boolean)
if (!alvos.length) { console.error('uso: node scripts/lista-alvo.mjs <lang|--todos> [--nivel A1] [--legado dir] [--checar]'); process.exit(2) }

let falhou = 0
for (const lang of alvos) {
  const r = gerar(lang)
  if (!r) { console.error(`${lang}: sem curadoria, esqueleto nem pacote`); falhou++; continue }
  const saida = new URL(`${lang}-${nivel.toLowerCase()}.json`, destino)
  const txt = JSON.stringify(r.lista) + '\n'
  if (checar) {
    if (r.semPacote) { console.log(`${lang} ${nivel}: sem pacote aqui, não dá para conferir (use --legado)`); continue }
    const atual = existsSync(saida) ? readFileSync(saida, 'utf8') : ''
    if (atual !== txt) { console.error(`lista-alvo ${lang} ${nivel} desatualizada: rode node scripts/lista-alvo.mjs ${lang}`); falhou++ }
    else console.log(`lista-alvo ${lang} ${nivel}: em dia`)
    continue
  }
  mkdirSync(destino, { recursive: true })
  writeFileSync(saida, txt)
  const ws = r.lista.palavras
  console.log(`${lang} ${nivel}: ${ws.length} palavras · ${ws.filter(w => w.r).length} com posto · ${ws.filter(w => w.ex).length} com frase · ${ws.filter(w => w.jogo).length} já no jogo · ${Buffer.byteLength(txt)} B` +
    (r.foraDoPacote.length ? `\n  fora do pacote (${r.foraDoPacote.length}): ${r.foraDoPacote.slice(0, 25).join(', ')}` : ''))
}
process.exit(falhou ? 1 : 0)
