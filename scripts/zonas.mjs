// Zonas do repositório (07/12/2026): a qual zona cada arquivo pertence e se um conjunto de mudanças
// ficou dentro da zona declarada. Regras e padrões em zonas.json (lido também pelo Mission Control).
//   npm run zonas -- <arquivo>...                        zona de cada arquivo
//   npm run zonas -- --base origin/main                  zonas tocadas pelo branch atual
//   npm run zonas -- --base origin/main --zona cidade:x  sai 1 se tocou fora de cidade:x (e de `livre`)
//   npm run zonas -- --checar                            confere o mapa contra os arquivos do repositório
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

export const mapa = (arq = new URL('../zonas.json', import.meta.url)) => JSON.parse(readFileSync(arq, 'utf8'))

/** Glob simples e previsível (o Mission Control usa a mesma regra): `**` qualquer profundidade, `*` dentro de uma pasta. */
export function globRegex(padrao) {
  let re = ''
  for (let i = 0; i < padrao.length; i++) {
    const ch = padrao[i]
    if (ch === '*' && padrao[i + 1] === '*') {
      i++
      if (padrao[i + 1] === '/') { i++; re += '(?:.*/)?' } else re += '.*'
    } else if (ch === '*') re += '[^/]*'
    else re += /[.+?^${}()|[\]\\]/.test(ch) ? '\\' + ch : ch
  }
  return new RegExp(`^${re}$`)
}

const cache = new WeakMap()
function compilado(m) {
  if (!cache.has(m)) cache.set(m, Object.entries(m.zonas).map(([z, d]) => [z, d.arquivos.map(globRegex)]))
  return cache.get(m)
}

/** Primeira zona cujo padrão casa com o caminho (relativo à raiz, com /). */
export function zonaDe(caminho, m = mapa()) {
  for (const [z, res] of compilado(m)) if (res.some(r => r.test(caminho))) return z
  return null
}

/** { zona: [arquivos] } */
export function classificar(arquivos, m = mapa()) {
  const out = {}
  for (const a of arquivos) (out[zonaDe(a, m) ?? '?'] ??= []).push(a)
  return out
}

/** Arquivos fora da zona declarada (a zona `livre` vale para todos). */
export function foraDaZona(arquivos, zona, m = mapa()) {
  return arquivos.filter(a => { const z = zonaDe(a, m); return z !== zona && z !== 'livre' })
}

/** Zonas de cidade cujos padrões casam com o mesmo arquivo (deve ser sempre vazio). */
export function sobreposicoes(arquivos, m = mapa()) {
  const cidades = compilado(m).filter(([z]) => z.startsWith('cidade:'))
  return arquivos.flatMap(a => {
    const zs = cidades.filter(([, res]) => res.some(r => r.test(a))).map(([z]) => z)
    return zs.length > 1 ? [`${a}: ${zs.join(', ')}`] : []
  })
}

const principal = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (principal) {
  const args = process.argv.slice(2)
  const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined }
  const m = mapa()
  if (args.includes('--checar')) {
    const arquivos = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean)
    const s = sobreposicoes(arquivos, m)
    if (s.length) { console.log('arquivo em duas zonas de cidade:\n' + s.join('\n')); process.exit(1) }
    const c = classificar(arquivos, m)
    for (const [z, l] of Object.entries(c)) console.log(`${z.padEnd(18)} ${l.length} arquivos`)
    process.exit(0)
  }
  const base = opt('--base'), zona = opt('--zona')
  const arquivos = base
    ? execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean)
    : args.filter(a => !a.startsWith('--') && a !== zona)
  if (zona) {
    if (!m.zonas[zona]) { console.log(`zona desconhecida: ${zona} (${Object.keys(m.zonas).join(', ')})`); process.exit(2) }
    const fora = foraDaZona(arquivos, zona, m)
    if (fora.length) {
      console.log(`fora da zona ${zona}:`)
      for (const [z, l] of Object.entries(classificar(fora, m))) console.log(`  ${z}: ${l.join(', ')}`)
      console.log('Separe essa parte numa missão da zona dela (motor/comum: uma por vez). Ver zonas.json.')
      process.exit(1)
    }
    console.log(`dentro da zona ${zona} (${arquivos.length} arquivos)`)
    process.exit(0)
  }
  for (const [z, l] of Object.entries(classificar(arquivos, m))) console.log(`${z}: ${l.join(', ')}`)
}
