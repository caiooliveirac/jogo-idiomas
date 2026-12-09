// Catraca do tema da interface (spec do vault: specs/interface.md). Não proíbe o que já existe: impede que
// cresça. Cor nova vai para o tema em index.html (:root) e entra como var(--nome); ícone de botão vem de
// src/ui/icones.ts (ic('nome')), nunca emoji. Ao limpar mais cores ou emojis, BAIXE o teto aqui.
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { ic, NOMES_ICONES } from './icones.ts'

const ler = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const html = ler('../../index.html')
const estilo = html.slice(html.indexOf('<style>'), html.indexOf('</style>'))
const raiz = estilo.slice(estilo.indexOf(':root {'), estilo.indexOf('}', estilo.indexOf('--fs-cl-fala')) + 1)
const cssUi = readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.css')).map(f => ler('./' + f))

const TETO_CORES_SOLTAS = 145 // eram 202 antes do tema (09/12/2026)
const TETO_EMOJIS = 65 // emojis coloridos em src/ui/*.ts e main.ts fora de comentário (texto de aviso, rótulo 3D)

const cores = (txt: string) => new Set((txt.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])/g) ?? []).map(c => c.toLowerCase()))

describe('tema da interface', () => {
  it('o tema define paleta, letra, raio, sombra e camadas num lugar só', () => {
    for (const v of ['--tinta', '--tinta-2', '--papel', '--borda', '--acento', '--madeira', '--ouro', '--verde', '--ardosia',
      '--letra-titulo', '--letra-texto', '--raio-p', '--raio-m', '--raio-g', '--sombra', '--sombra-g', '--z-hud', '--z-conversa',
      '--fs-mini', '--fs-pequena', '--fs-base', '--fs-titulo']) expect(raiz, v).toContain(v + ':')
    expect(raiz).toContain("'Fraunces'")
    expect(raiz).toContain("'Nunito'")
  })

  it(`cor solta fora do tema não cresce (teto ${TETO_CORES_SOLTAS})`, () => {
    const soltas = new Set<string>()
    for (const t of [estilo.replace(raiz, ''), ...cssUi]) for (const c of cores(t)) soltas.add(c)
    expect(soltas.size, 'cor nova? ponha no :root de index.html e use var(--nome)').toBeLessThanOrEqual(TETO_CORES_SOLTAS)
  })

  it(`emoji em código de interface não cresce (teto ${TETO_EMOJIS}); botão usa ic()`, () => {
    let n = 0
    const arquivos = readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts') && !f.includes('fixture'))
    for (const src of [...arquivos.map(f => ler('./' + f)), ler('../main.ts')]) {
      for (const linha of src.split('\n')) {
        const t = linha.trim()
        if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) continue
        n += (linha.match(/[\u{1F300}-\u{1FAFF}]/gu) ?? []).length
      }
    }
    expect(n, 'botão novo com emoji? use ic(\'nome\') de src/ui/icones.ts').toBeLessThanOrEqual(TETO_EMOJIS)
  })

  it('as fontes do tema entram com o motor e só baixam latim e latim estendido', () => {
    expect(ler('../main.ts')).toContain("import './ui/fontes.css'")
    const fontes = ler('./fontes.css')
    expect(fontes.match(/@font-face/g)).toHaveLength(6)
    expect(fontes).not.toMatch(/cyrillic|vietnamese|greek/)
    for (const f of fontes.match(/url\('([^']+)'\)/g) ?? []) expect(f).toMatch(/\.woff2'\)$/)
  })

  it('ícones: SVG de traço, decorativo, um por nome', () => {
    expect(NOMES_ICONES.length).toBeGreaterThanOrEqual(30)
    for (const nome of NOMES_ICONES) {
      const svg = ic(nome)
      expect(svg, nome).toMatch(/^<svg class="ic" data-ic="[a-z-]+" viewBox="0 0 24 24" aria-hidden="true" focusable="false">/)
      expect(svg, nome).toMatch(/<(path|circle|rect|line|polyline|polygon|ellipse)\b/)
      expect(svg, nome).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u)
    }
    expect(estilo).toMatch(/\.ic \{[^}]*stroke: currentColor/)
  })
})
