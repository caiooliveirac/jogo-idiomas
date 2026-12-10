// Auditoria de isolamento do cliente 2D (/jogo/2d/):
// garante estaticamente que src/cliente2d/ não importa three nem src/render/
// e, após o build, que dist/2d/index.html e seus chunks transitivos nunca carregam o chunk three.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { desenharTelaBoot2d } from './main.ts'

const RAIZ = resolve(import.meta.dirname, '../..')
const DIR_CLIENTE_2D = join(RAIZ, 'src/cliente2d')
const DIR_RENDER = join(RAIZ, 'src/render')
const HTML_2D_FONTE = join(RAIZ, '2d/index.html')
const DIST_DIR = join(RAIZ, 'dist')
const DIST_HTML_2D = join(DIST_DIR, '2d/index.html')
const DIST_HTML_3D = join(DIST_DIR, 'index.html')

const EXT_CODIGO = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/

function listarArquivosCodigo(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome)
    if (statSync(caminho).isDirectory()) out.push(...listarArquivosCodigo(caminho))
    else if (EXT_CODIGO.test(nome)) out.push(caminho)
  }
  return out.sort()
}

/** Remove comentários de linha e bloco para evitar falsos positivos em textos explicativos. */
function removerComentarios(codigo: string): string {
  return codigo
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1')
}

/** Extrai especificadores de import/export/import()/require() de um módulo JS/TS. */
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

function ehImportProibidoNo2d(arquivo: string, spec: string): boolean {
  if (spec === 'three' || spec.startsWith('three/')) return true
  if (/(?:^|\/)src\/render(?:\/|$)/.test(spec)) return true
  if (spec.startsWith('.')) {
    const destino = resolve(dirname(arquivo), spec)
    const relRender = relative(DIR_RENDER, destino)
    if (relRender === '' || (!relRender.startsWith('..') && !relRender.startsWith('/'))) return true
  }
  return false
}

function resolverUrlDist(url: string, htmlPath: string): string | null {
  if (/^(?:https?:|data:|mailto:|#)/i.test(url)) return null
  const semQuery = url.split(/[?#]/)[0]
  if (!semQuery) return null
  if (semQuery.startsWith('/jogo/')) return join(DIST_DIR, semQuery.slice('/jogo/'.length))
  if (semQuery.startsWith('/')) return join(DIST_DIR, semQuery.slice(1))
  return resolve(dirname(htmlPath), semQuery)
}

function extrairReferenciasHtml(html: string): { scripts: string[]; links: string[] } {
  const scripts: string[] = []
  const links: string[] = []
  for (const m of html.matchAll(/<script\b[^>]*\bsrc=['"]([^'"]+)['"][^>]*>/gi)) scripts.push(m[1])
  for (const m of html.matchAll(/<link\b[^>]*\bhref=['"]([^'"]+)['"][^>]*>/gi)) links.push(m[1])
  return { scripts, links }
}

function coletarChunksJsTransitivos(iniciais: string[]): string[] {
  const visitados = new Set<string>()
  const fila = [...iniciais]
  while (fila.length > 0) {
    const atual = fila.shift()!
    if (visitados.has(atual) || !existsSync(atual)) continue
    visitados.add(atual)
    if (!/\.(?:m?js)$/.test(atual)) continue
    const codigo = readFileSync(atual, 'utf8')
    for (const spec of extrairEspecificadoresImport(codigo)) {
      if (!spec.startsWith('.') && !spec.startsWith('/')) continue
      const proximo = spec.startsWith('/jogo/')
        ? join(DIST_DIR, spec.slice('/jogo/'.length))
        : spec.startsWith('/')
          ? join(DIST_DIR, spec.slice(1))
          : resolve(dirname(atual), spec)
      if (!visitados.has(proximo) && existsSync(proximo)) fila.push(proximo)
    }
  }
  return [...visitados].sort()
}

describe('isolamento do cliente 2D (src/cliente2d e /jogo/2d/)', () => {
  it('nenhum arquivo em src/cliente2d/ importa three ou src/render/', () => {
    const arquivos = listarArquivosCodigo(DIR_CLIENTE_2D).filter(a => a !== join(DIR_CLIENTE_2D, 'bundle.test.ts'))
    expect(arquivos.length).toBeGreaterThan(0)
    expect(arquivos).toContain(join(DIR_CLIENTE_2D, 'main.ts'))

    const violacoes: string[] = []
    for (const arquivo of arquivos) {
      const codigo = readFileSync(arquivo, 'utf8')
      for (const spec of extrairEspecificadoresImport(codigo)) {
        if (ehImportProibidoNo2d(arquivo, spec)) {
          violacoes.push(`${relative(RAIZ, arquivo)} -> ${spec}`)
        }
      }
    }
    expect(violacoes, 'cliente 2D não pode importar three nem src/render/').toEqual([])
  })

  it('2d/index.html é mobile-first, autossuficiente e aponta apenas para a entrada 2D', () => {
    expect(existsSync(HTML_2D_FONTE)).toBe(true)
    const html = readFileSync(HTML_2D_FONTE, 'utf8')
    expect(html).toMatch(/viewport-fit=cover/)
    expect(html).toMatch(/id=["']canvas-2d["']/)
    expect(html).toMatch(/src=["'](?:\.\.|\/)?\/?src\/cliente2d\/main\.ts["']/)
    expect(html).not.toMatch(/src\/(?:entry|main)\.ts|src\/render\/|\bthree\b/i)
  })

  it('desenharTelaBoot2d renderiza grade em Canvas 2D com imageSmoothingEnabled=false', () => {
    const rects: number[][] = []
    const ctx = {
      imageSmoothingEnabled: true,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      fillRect: (x: number, y: number, w: number, h: number) => rects.push([x, y, w, h]),
      strokeRect: () => {},
    } as unknown as CanvasRenderingContext2D
    desenharTelaBoot2d(ctx, 160, 128)
    expect(ctx.imageSmoothingEnabled).toBe(false)
    expect(rects.length).toBeGreaterThan(0)
  })

  it.skipIf(!existsSync(DIST_HTML_2D))('dist/2d/index.html não carrega nem referencia transitivamente o chunk three', () => {
    const html = readFileSync(DIST_HTML_2D, 'utf8')
    const { scripts, links } = extrairReferenciasHtml(html)
    expect(scripts.length, 'dist/2d/index.html deve referenciar o script de entrada 2D').toBeGreaterThan(0)

    const refs = [...scripts, ...links]
    const arquivosReferenciados: string[] = []
    for (const ref of refs) {
      expect(ref, `HTML 2D não pode referenciar chunk three: ${ref}`).not.toMatch(/(?:^|\/)three(?:[-.].*)?\.m?js(?:[?#]|$)/i)
      const resolvido = resolverUrlDist(ref, DIST_HTML_2D)
      if (resolvido) {
        expect(existsSync(resolvido), `asset referenciado em dist/2d/index.html ausente: ${ref}`).toBe(true)
        arquivosReferenciados.push(resolvido)
      }
    }

    const transitivos = coletarChunksJsTransitivos(arquivosReferenciados)
    const chunksThree = transitivos.filter(arq => /(?:^|\/)three(?:[-.].*)?\.m?js$/i.test(relative(DIST_DIR, arq)))
    expect(chunksThree, 'árvore de chunks do 2D não pode carregar o chunk three').toEqual([])

    for (const arq of transitivos) {
      if (!/\.(?:m?js)$/.test(arq)) continue
      const codigo = readFileSync(arq, 'utf8')
      expect(codigo, `${relative(DIST_DIR, arq)} não pode referenciar o chunk three`).not.toMatch(/['"][^'"]*\/three-[^'"]+\.js['"]/)
    }

    if (existsSync(DIST_HTML_3D)) {
      const assetsDir = join(DIST_DIR, 'assets')
      const assets = existsSync(assetsDir) ? readdirSync(assetsDir) : []
      expect(assets.some(f => /^three-.*\.js$/.test(f)), 'build 3D deve preservar o chunk three em dist/assets/').toBe(true)
    }
  })
})
