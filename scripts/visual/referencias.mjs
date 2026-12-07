// Motor visual · passo 2: referências reais por peça (Wikimedia Commons), com autor e licença.
// Lê <vault>/arte/cidades/<cidade>/rua.json; para cada peça roda as buscas (`busca`, no idioma local também),
// baixa até `max` fotos (800 px; REFS_PX muda) em refs/<peca>/ e grava refs/<peca>/fontes.json (arquivo, página, autor, licença).
// Uso: node scripts/visual/referencias.mjs <vault> <cidade> [peca ...]   (rede: Commons; rodar na VPS)
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const [vault, cidade, ...so] = process.argv.slice(2)
if (!vault || !cidade) { console.error('uso: referencias.mjs <vault> <cidade> [peca ...]'); process.exit(1) }
const base = join(vault, 'arte/cidades', cidade)
const rua = JSON.parse(readFileSync(join(base, 'rua.json'), 'utf8'))
const UA = { 'User-Agent': 'jogo-idiomas-motor-visual/1.0 (pesquisa de referencias)' }
const API = 'https://commons.wikimedia.org/w/api.php'
const limpa = s => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const LIVRE = /^(cc0|public domain|pd|cc by(-sa)?( \d\.\d)?|attribution|gfdl)/i

const espera = ms => new Promise(r => setTimeout(r, ms))
// Commons devolve 429 quando as buscas vêm coladas: pausa entre chamadas e repete com recuo (respeita Retry-After).
async function pega(u, rotulo) {
  for (let t = 0; t < 6; t++) {
    await espera(400)
    const r = await fetch(u, { headers: UA })
    if (r.ok) return r
    if (r.status !== 429 && r.status < 500) throw new Error(`${r.status} ${rotulo}`)
    const s = Number(r.headers.get('retry-after')) || 5 * 2 ** t
    console.warn(`${r.status} ${rotulo}: nova tentativa em ${s}s`); await espera(s * 1000)
  }
  throw new Error(`Commons recusou ${rotulo} após 6 tentativas`)
}

async function busca(q, n) {
  const u = new URL(API)
  Object.entries({ action: 'query', format: 'json', generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: '6', gsrlimit: String(n),
    prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: process.env.REFS_PX ?? '800' }).forEach(([k, v]) => u.searchParams.set(k, v))
  const r = await pega(u, q)
  const j = await r.json()
  return Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index).map(p => {
    const ii = p.imageinfo?.[0] ?? {}, m = ii.extmetadata ?? {}
    return { arquivo: p.title, pagina: ii.descriptionurl, thumb: ii.thumburl, largura: ii.width, altura: ii.height,
      autor: limpa(m.Artist?.value), licenca: limpa(m.LicenseShortName?.value), licencaUrl: m.LicenseUrl?.value ?? '',
      descricao: limpa(m.ImageDescription?.value).slice(0, 240), data: limpa(m.DateTimeOriginal?.value).slice(0, 20), busca: q }
  })
}

for (const peca of rua.pecas) {
  if (so.length && !so.includes(peca.id)) continue
  const dir = join(base, 'refs', peca.id); mkdirSync(dir, { recursive: true })
  const visto = new Set(), lista = []
  for (const q of peca.busca ?? []) {
    for (const f of await busca(q, peca.porBusca ?? 8)) {
      if (visto.has(f.arquivo) || !f.thumb || !LIVRE.test(f.licenca) || f.largura < 800) continue
      visto.add(f.arquivo); lista.push(f)
    }
  }
  const max = peca.max ?? 12, saida = []
  // NN.jpg só é reaproveitado se a rodada anterior gravou o mesmo arquivo do Commons nesse nome
  const antes = existsSync(join(dir, 'fontes.json')) ? JSON.parse(readFileSync(join(dir, 'fontes.json'), 'utf8')) : []
  const mesmo = (nome, arq) => antes.some(a => a.img === nome && a.arquivo === arq)
  for (const f of lista.slice(0, max)) {
    const nome = String(saida.length + 1).padStart(2, '0') + '.jpg', destino = join(dir, nome)
    if (!existsSync(destino) || !mesmo(nome, f.arquivo)) {
      const r = await pega(f.thumb, f.arquivo).catch(e => (console.warn('falhou', f.arquivo, e.message), null)); if (!r) continue
      writeFileSync(destino, Buffer.from(await r.arrayBuffer()))
    }
    saida.push({ img: nome, ...f })
  }
  writeFileSync(join(dir, 'fontes.json'), JSON.stringify(saida, null, 1))
  console.log(peca.id, saida.length, 'refs')
}
