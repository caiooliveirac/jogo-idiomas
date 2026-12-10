// Auditoria estática, de licenças/créditos e de orçamento de bundle/assets do cliente /jogo/3d/:
// - Valida isolamento estático de src/cliente3d/ (zero import de src/render/, zero public/modelos/, zero .glb)
// - Valida CREDITOS-3D.md (CC0-1.0, cobertura de todos os módulos de arte/retratos, zero assets pagos, zero IP Nintendo/Game Freak)
// - Após `npm run build` (quando dist/3d/index.html existir):
//   - Mede bytes brutos e gzip de dist/3d/index.html + chunks JS/CSS transitivos + public/3d/
//   - Confere contra o orçamento explícito de bundle e assets
//   - Confirma que /jogo/3d/ usa o chunk dedicado `three-*.js`
//   - Confirma que dist/2d/index.html continua existindo e NÃO carrega o chunk `three`.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { NPCS_RETRATOS_3D } from './retratos.ts'

const RAIZ = resolve(import.meta.dirname, '../..')
const DIR_CLIENTE_3D = join(RAIZ, 'src/cliente3d')
const DIR_RENDER = join(RAIZ, 'src/render')
const DIR_PUBLIC_3D = join(RAIZ, 'public/3d')
const HTML_3D_FONTE = join(RAIZ, '3d/index.html')
const CREDITOS_3D_PATH = join(DIR_CLIENTE_3D, 'CREDITOS-3D.md')
const DIST_DIR = join(RAIZ, 'dist')
const DIST_HTML_3D = join(DIST_DIR, '3d/index.html')
const DIST_HTML_2D = join(DIST_DIR, '2d/index.html')

const EXT_CODIGO = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/

export const ORCAMENTO_BUNDLE_3D = {
  /** JS total bruto transitivo de /jogo/3d/ (inclui Three.js + cena + motor de conversa Dublin). */
  jsBrutoMaxBytes: Math.round(2.6 * 1024 * 1024),
  /** JS total gzip transitivo de /jogo/3d/. */
  jsGzipMaxBytes: 750 * 1024,
  /** HTML + JS + CSS gzip transitivo de /jogo/3d/. */
  bundleGzipMaxBytes: 780 * 1024,
  /** Assets externos estáticos em public/3d/ (0 B quando 100% procedural). */
  assetsExternosMaxBytes: 256 * 1024,
} as const

function listarArquivos(dir: string, filtro?: RegExp): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome)
    if (statSync(caminho).isDirectory()) out.push(...listarArquivos(caminho, filtro))
    else if (!filtro || filtro.test(nome)) out.push(caminho)
  }
  return out.sort()
}

function removerComentarios(codigo: string): string {
  return codigo
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1')
}

function extrairEspecificadoresImport(codigo: string): string[] {
  const limpo = removerComentarios(codigo)
  const specs: string[] = []
  const padroes = [
    /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const re of padroes) {
    for (const m of limpo.matchAll(re)) specs.push(m[1])
  }
  return specs
}

function apontaParaPasta(arquivo: string, spec: string, pastaAlvo: string): boolean {
  if (!spec.startsWith('.')) return false
  const destino = resolve(dirname(arquivo), spec)
  const rel = relative(pastaAlvo, destino)
  return rel === '' || (!rel.startsWith('..') && !rel.startsWith('/'))
}

function resolverRefDist(ref: string, origemArquivo: string): string | null {
  if (/^(?:https?:|data:|mailto:|#)/i.test(ref)) return null
  const semQuery = ref.split(/[?#]/)[0]
  if (!semQuery) return null
  if (semQuery.startsWith('/jogo/')) return join(DIST_DIR, semQuery.slice('/jogo/'.length))
  if (semQuery.startsWith('/')) return join(DIST_DIR, semQuery.slice(1))
  if (semQuery.startsWith('assets/')) return join(DIST_DIR, semQuery)
  return resolve(dirname(origemArquivo), semQuery)
}

interface MedicaoBundle {
  readonly htmlBruto: number
  readonly htmlGzip: number
  readonly jsBruto: number
  readonly jsGzip: number
  readonly cssBruto: number
  readonly cssGzip: number
  readonly totalBruto: number
  readonly totalGzip: number
  readonly threeBruto: number
  readonly threeGzip: number
  readonly chunksThree: readonly string[]
  readonly arquivos: readonly string[]
}

function medirGrafoBuild(entradaRelativa: string): MedicaoBundle {
  const inicio = resolve(DIST_DIR, entradaRelativa)
  const visitados = new Set<string>()
  const fila: string[] = [inicio]

  let htmlBruto = 0
  let htmlGzip = 0
  let jsBruto = 0
  let jsGzip = 0
  let cssBruto = 0
  let cssGzip = 0
  let threeBruto = 0
  let threeGzip = 0
  const chunksThree: string[] = []

  while (fila.length > 0) {
    const atual = fila.shift()!
    if (visitados.has(atual) || !existsSync(atual)) continue
    visitados.add(atual)

    const buf = readFileSync(atual)
    const gz = gzipSync(buf).length
    const codigo = buf.toString('utf8')
    const rel = relative(DIST_DIR, atual).split('\\').join('/')

    if (atual.endsWith('.html')) {
      htmlBruto += buf.length
      htmlGzip += gz
      for (const m of codigo.matchAll(/(?:src|href)=["']([^"']+\.(?:m?js|css))["']/gi)) {
        const prox = resolverRefDist(m[1], atual)
        if (prox && !visitados.has(prox)) fila.push(prox)
      }
    } else if (/\.(?:m?js)$/.test(atual)) {
      jsBruto += buf.length
      jsGzip += gz
      if (/(?:^|\/)three-[^/]+\.m?js$/i.test(rel)) {
        threeBruto += buf.length
        threeGzip += gz
        chunksThree.push(rel)
      }
      // Captura imports ES e referências a chunks/CSS gerados pelo bundler
      for (const spec of extrairEspecificadoresImport(codigo)) {
        if (!spec.startsWith('.') && !spec.startsWith('/')) continue
        const prox = resolverRefDist(spec, atual)
        if (prox && existsSync(prox) && !visitados.has(prox)) fila.push(prox)
      }
      for (const m of codigo.matchAll(/["'`]((?:\.\/|\.\.\/|\/jogo\/|assets\/)[^"'`\s]+\.(?:m?js|css))["'`]/g)) {
        const prox = resolverRefDist(m[1], atual)
        if (prox && existsSync(prox) && !visitados.has(prox)) fila.push(prox)
      }
    } else if (atual.endsWith('.css')) {
      cssBruto += buf.length
      cssGzip += gz
    }
  }

  return {
    htmlBruto,
    htmlGzip,
    jsBruto,
    jsGzip,
    cssBruto,
    cssGzip,
    totalBruto: htmlBruto + jsBruto + cssBruto,
    totalGzip: htmlGzip + jsGzip + cssGzip,
    threeBruto,
    threeGzip,
    chunksThree: chunksThree.sort(),
    arquivos: [...visitados].map(a => relative(DIST_DIR, a).split('\\').join('/')).sort(),
  }
}

function medirAssetsPublic3d(): { totalBytes: number; arquivos: string[] } {
  const arquivos = listarArquivos(DIR_PUBLIC_3D)
  let totalBytes = 0
  for (const arq of arquivos) {
    totalBytes += statSync(arq).size
  }
  return {
    totalBytes,
    arquivos: arquivos.map(a => relative(RAIZ, a).split('\\').join('/')),
  }
}

describe('auditoria estática, de licenças e de bundle do cliente /jogo/3d/', () => {
  it('src/cliente3d/ não importa src/render/, não referencia public/modelos/ nem arquivos .glb/.gltf', () => {
    const arquivos = listarArquivos(DIR_CLIENTE_3D, EXT_CODIGO).filter(
      a => !a.endsWith('.test.ts'),
    )
    expect(arquivos.length).toBeGreaterThanOrEqual(6)
    expect(arquivos).toContain(join(DIR_CLIENTE_3D, 'main.ts'))

    const violacoes: string[] = []
    for (const arq of arquivos) {
      const codigo = readFileSync(arq, 'utf8')
      const rel = relative(RAIZ, arq).split('\\').join('/')
      for (const spec of extrairEspecificadoresImport(codigo)) {
        if (/(?:^|\/)src\/render(?:\/|$)/.test(spec) || apontaParaPasta(arq, spec, DIR_RENDER)) {
          violacoes.push(`${rel} importa src/render/ (${spec})`)
        }
        if (/(?:^|\/)render2d\.ts$|(?:^|\/)ui2d\.ts$/.test(spec)) {
          violacoes.push(`${rel} importa render/UI do 2D (${spec})`)
        }
      }
      if (/public\/modelos\//i.test(codigo)) {
        violacoes.push(`${rel} referencia public/modelos/`)
      }
      if (/\.(?:glb|gltf|fbx|obj)\b/i.test(removerComentarios(codigo))) {
        violacoes.push(`${rel} referencia modelo 3D externo pago/binário`)
      }
    }

    expect(violacoes, 'isolamento estático do cliente 3D').toEqual([])
  })

  it('3d/index.html é mobile-first e aponta exclusivamente para src/cliente3d/main.ts', () => {
    expect(existsSync(HTML_3D_FONTE)).toBe(true)
    const html = readFileSync(HTML_3D_FONTE, 'utf8')
    expect(html).toMatch(/viewport-fit=cover/)
    expect(html).toMatch(/id=["']app-3d["']/)
    expect(html).toMatch(/id=["']canvas-3d["']/)
    expect(html).toMatch(/src=["']\.\.\/src\/cliente3d\/main\.ts["']/)
    expect(html).not.toMatch(/src\/(?:entry|main)\.ts|src\/render\/|src\/cliente2d\/main\.ts/i)
  })

  it('CREDITOS-3D.md declara CC0-1.0, lista todos os módulos de arte/retratos e proíbe assets pagos e IP de terceiros', () => {
    expect(existsSync(CREDITOS_3D_PATH)).toBe(true)
    const creditos = readFileSync(CREDITOS_3D_PATH, 'utf8')

    expect(creditos).toContain('CC0-1.0')
    expect(creditos).toContain('Zero assets pagos')
    expect(creditos).toContain('Nintendo')
    expect(creditos).toContain('Game Freak')

    // Todos os módulos de arte 3D e retratos de src/cliente3d/ devem estar inventariados
    for (const modulo of ['materiais.ts', 'personagens.ts', 'cenarios.ts', 'render3d.ts', 'retratos.ts']) {
      expect(creditos, `CREDITOS-3D.md deve listar ${modulo}`).toContain(modulo)
    }

    // Todos os 6 moradores retratados em retratos.ts devem constar no inventário
    for (const npc of NPCS_RETRATOS_3D) {
      expect(creditos, `CREDITOS-3D.md deve listar o retrato de ${npc}`).toContain(`\`${npc}\``)
    }
  })

  it.skipIf(!existsSync(DIST_HTML_3D))(
    'audita dist/3d/index.html dentro do orçamento de bundle/assets, usa chunk three dedicado e preserva dist/2d/index.html sem three',
    () => {
      const bundle3d = medirGrafoBuild('3d/index.html')
      const assetsPublic3d = medirAssetsPublic3d()

      // 1. Orçamento de bundle e assets de /jogo/3d/
      expect(bundle3d.jsBruto).toBeGreaterThan(0)
      expect(bundle3d.jsBruto, 'JS bruto de /jogo/3d/ acima do orçamento').toBeLessThanOrEqual(
        ORCAMENTO_BUNDLE_3D.jsBrutoMaxBytes,
      )
      expect(bundle3d.jsGzip, 'JS gzip de /jogo/3d/ acima do orçamento').toBeLessThanOrEqual(
        ORCAMENTO_BUNDLE_3D.jsGzipMaxBytes,
      )
      expect(bundle3d.totalGzip, 'HTML+JS+CSS gzip de /jogo/3d/ acima do orçamento').toBeLessThanOrEqual(
        ORCAMENTO_BUNDLE_3D.bundleGzipMaxBytes,
      )
      expect(assetsPublic3d.totalBytes, 'assets em public/3d/ acima do orçamento').toBeLessThanOrEqual(
        ORCAMENTO_BUNDLE_3D.assetsExternosMaxBytes,
      )

      // 2. /jogo/3d/ usa Three.js no chunk dedicado e não carrega modelos pagos nem src/render/
      expect(bundle3d.chunksThree.length, '/jogo/3d/ deve usar o chunk dedicado three-*.js').toBeGreaterThanOrEqual(1)
      expect(bundle3d.threeBruto).toBeGreaterThan(0)
      for (const rel of bundle3d.arquivos) {
        if (!/\.(?:m?js|html)$/.test(rel)) continue
        const conteudo = readFileSync(join(DIST_DIR, rel), 'utf8')
        // Chunk próprio do cliente 3D e HTML não mencionam nem o metadado de pasta `public/modelos/`
        if (rel === '3d/index.html' || /(?:^|\/)cliente3d-[^/]+\.m?js$/i.test(rel)) {
          expect(conteudo, `${rel} não deve referenciar public/modelos/`).not.toContain('public/modelos/')
        }
        // Nenhum chunk transitivo pode referenciar modelos binários (.glb/.gltf) de public/modelos/
        expect(conteudo, `${rel} não deve referenciar modelos .glb/.gltf`).not.toMatch(/\/modelos\/[^'"`\s]+\.(?:glb|gltf)/i)
        // Fora do chunk compartilhado `three-*.js` (usado também por /jogo/), nenhum módulo usa GLTFLoader
        if (!/(?:^|\/)three-[^/]+\.m?js$/i.test(rel)) {
          expect(conteudo, `${rel} não deve usar GLTFLoader`).not.toContain('GLTFLoader')
        }
      }

      // 3. /jogo/2d/ continua intacto e sem carregar o chunk three
      expect(existsSync(DIST_HTML_2D), 'dist/2d/index.html deve continuar existindo').toBe(true)
      const bundle2d = medirGrafoBuild('2d/index.html')
      expect(bundle2d.jsBruto).toBeGreaterThan(0)
      expect(bundle2d.chunksThree, 'dist/2d/index.html não pode carregar o chunk three').toEqual([])
      expect(bundle2d.threeBruto).toBe(0)
      expect(existsSync(join(DIST_DIR, 'index.html'))).toBe(true)
      if (process.env.METRICAS_3D) {
        const proprio = bundle3d.arquivos.find(a => /\/cliente3d-[^/]+\.js$/.test(a))!
        const buf = readFileSync(join(DIST_DIR, proprio))
        console.log('BUNDLE_3D ' + JSON.stringify({
          cliente3d: bundle3d, cliente2d: bundle2d, principal: medirGrafoBuild('index.html'),
          assetsPublic3d, chunkProprio: { bruto: buf.length, gzip: gzipSync(buf).length },
        }))
      }
    },
  )
})
