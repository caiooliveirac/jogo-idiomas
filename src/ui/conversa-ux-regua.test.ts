// Régua automatizada de UX da conversa (#759 / missão #737), sem navegador (roda no `npm run check`).
// Garante em index.html, src/ui/painel.css, src/ui/conversa-livre.css e no HTML renderizado nos 6 idiomas
// (de, fr, en, ja, zh, arz): zoom liberado, texto de leitura >= 14 px, fala do morador >= 16 px,
// alvos de toque >= 44 px, respeito a --vv-altura, preferência de letra em 3 passos e <= 1 sub-painel aberto.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, step } from '../core/game.ts'
import { newHero } from '../core/rpg.ts'
import { CHAVES_DADOS_LOCAIS, valorValido } from './dados-locais.ts'
import { renderDialogHtml } from './hud.ts'
import { alternarSubpainel, renderClFormHtml, renderFala, renderSugestoesHtml, temRomanizacao, type SubpainelConversa } from './conversa-livre.ts'
import { CHAVE_TAMANHO_LETRA, TAMANHOS_LETRA, aplicarTamanhoLetra, escolherTamanhoLetra, lerTamanhoLetra, renderControleLetraHtml } from './painel.ts'

const INDEX_HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const PAINEL_CSS = readFileSync(new URL('./painel.css', import.meta.url), 'utf8')
const CL_CSS = readFileSync(new URL('./conversa-livre.css', import.meta.url), 'utf8')
const INDEX_STYLE = INDEX_HTML.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? ''

interface RegraCss {
  origem: string
  seletor: string
  corpo: string
  media: string | null
}

/** Extrai regras CSS (incluindo blocos @media) sem comentários. */
function extrairRegrasCss(css: string, origem: string, media: string | null = null): RegraCss[] {
  const limpo = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const regras: RegraCss[] = []
  let i = 0
  while (i < limpo.length) {
    while (i < limpo.length && /\s/.test(limpo[i])) i++
    if (i >= limpo.length) break
    const abre = limpo.indexOf('{', i)
    if (abre < 0) break
    const cab = limpo.slice(i, abre).trim()
    let prof = 1
    let j = abre + 1
    while (j < limpo.length && prof > 0) {
      if (limpo[j] === '{') prof++
      else if (limpo[j] === '}') prof--
      j++
    }
    const corpo = limpo.slice(abre + 1, j - 1).trim()
    if (/^@media\b/i.test(cab)) {
      regras.push(...extrairRegrasCss(corpo, origem, cab))
    } else if (!/^@/i.test(cab)) {
      regras.push({ origem, seletor: cab.replace(/\s+/g, ' '), corpo, media })
    }
    i = j
  }
  return regras
}

function propriedades(corpo: string): Map<string, string> {
  const m = new Map<string, string>()
  for (const parte of corpo.split(';')) {
    const idx = parte.indexOf(':')
    if (idx < 0) continue
    const k = parte.slice(0, idx).trim().toLowerCase()
    const v = parte.slice(idx + 1).trim()
    if (k && v) m.set(k, v)
  }
  return m
}

/** Lê variáveis de :root e sobrescreve --escala-letra para avaliar tamanhos em px nos 3 passos. */
function tabelaVariaveis(escala: number): Map<string, string> {
  const vars = new Map<string, string>()
  for (const r of extrairRegrasCss(INDEX_STYLE, 'index.html')) {
    if (r.seletor !== ':root') continue
    for (const [k, v] of propriedades(r.corpo)) {
      if (k.startsWith('--')) vars.set(k, v)
    }
  }
  vars.set('--escala-letra', String(escala))
  return vars
}

/** Resolve expressões simples em px, var(--x, fallback) e calc(Npx * escala). */
function resolverPx(expr: string, vars: Map<string, string>, depth = 0): number | null {
  if (depth > 8) return null
  const s = expr.replace(/!important/gi, '').trim()
  if (/^[\d.]+px$/i.test(s)) return parseFloat(s)
  if (/^[\d.]+$/.test(s)) return parseFloat(s)
  if (/^var\(/i.test(s)) {
    const inner = s.slice(4, -1).trim()
    const virgula = inner.indexOf(',')
    const nome = (virgula >= 0 ? inner.slice(0, virgula) : inner).trim()
    const fallback = virgula >= 0 ? inner.slice(virgula + 1).trim() : null
    const val = vars.get(nome)
    if (val !== undefined) return resolverPx(val, vars, depth + 1)
    return fallback ? resolverPx(fallback, vars, depth + 1) : null
  }
  if (/^calc\(/i.test(s)) {
    const inner = s.slice(5, -1).trim()
    const m = /^(.+?)\s*\*\s*(.+)$/.exec(inner)
    if (m) {
      const a = resolverPx(m[1], vars, depth + 1)
      const b = resolverPx(m[2], vars, depth + 1)
      if (a != null && b != null) return Math.round(a * b * 100) / 100
    }
  }
  return null
}

function extrairFontSizeExpr(props: Map<string, string>): string | null {
  if (props.has('font-size')) return props.get('font-size')!
  const sh = props.get('font')
  if (!sh || /^inherit$/i.test(sh.trim())) return null
  const mVar = /(var\([^)]+\)|calc\([^)]+\)|\d+(?:\.\d+)?px)(?:\s*\/|\s|$)/i.exec(sh)
  return mVar ? mVar[1] : null
}

const TODAS_REGRAS = [
  ...extrairRegrasCss(INDEX_STYLE, 'index.html'),
  ...extrairRegrasCss(PAINEL_CSS, 'src/ui/painel.css'),
  ...extrairRegrasCss(CL_CSS, 'src/ui/conversa-livre.css'),
]

/** Seletores que estilizam leitura na conversa (cena #dialogo, conversa livre .cl, vocab e tags). */
const SELETOR_CONVERSA_RE = /(?:#dialogo\b|\.cl\b|\.cl-|\.fala\b|\.de\b|\.glosa\b|\.ajuda\b|\.escolha\b|\.apoio\b|\.livre\b|\.choice-vocab\b|\.dialogo-|\.vocab-|\.ev-tag\b|\.rotulo\b|\.prof-|\.ask-|\.npc-|\.motivo|\.letra-|\.ponte-pt\b)/

const ESCALAS = [
  { id: 'padrao', escala: 1 },
  { id: 'grande', escala: 1.12 },
  { id: 'maior', escala: 1.25 },
] as const

describe('régua UX da conversa (#759): zoom, tipografia, alvos e viewport', () => {
  it('index.html libera zoom da página e preserva viewport-fit=cover', () => {
    expect(INDEX_HTML).not.toMatch(/user-scalable\s*=\s*(?:no|0)/i)
    expect(INDEX_HTML).not.toMatch(/maximum-scale\s*=\s*1(?:\.0)?\b/i)
    expect(INDEX_HTML).toMatch(/<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1,\s*viewport-fit=cover"\s*>/i)
  })

  it('nenhuma regra de texto de leitura da conversa fica abaixo de 14 px em nenhuma das 3 escalas', () => {
    const violacoes: string[] = []
    for (const { id, escala } of ESCALAS) {
      const vars = tabelaVariaveis(escala)
      for (const r of TODAS_REGRAS) {
        const ehConversaLivre = r.origem === 'src/ui/conversa-livre.css'
        if (!ehConversaLivre && !SELETOR_CONVERSA_RE.test(r.seletor)) continue
        // Pseudo-elementos de atalho de teclado desktop (::after/::before) e barra rítmica aria-hidden são decorativos
        if (/::(?:before|after)\b/.test(r.seletor) || /\.motivo-barra\s+small\b/.test(r.seletor)) continue
        const expr = extrairFontSizeExpr(propriedades(r.corpo))
        if (!expr) continue
        const px = resolverPx(expr, vars)
        if (px !== null && px < 14) {
          violacoes.push(`[${id}] ${r.origem} "${r.seletor}": ${expr} => ${px}px (< 14px)`)
        }
      }
    }
    expect(violacoes).toEqual([])
  })

  it('fala do morador (.fala .de e .cl-orig) tem piso >= 16 px e cresce nas 3 escalas', () => {
    const medir = (origem: string, seletorMatch: RegExp, escala: number) => {
      const vars = tabelaVariaveis(escala)
      const regra = TODAS_REGRAS.find(r => r.origem === origem && seletorMatch.test(r.seletor))
      expect(regra, `${origem} ${seletorMatch}`).toBeTruthy()
      const expr = extrairFontSizeExpr(propriedades(regra!.corpo))
      expect(expr, `${origem} font-size`).toBeTruthy()
      return resolverPx(expr!, vars)!
    }

    const cena = ESCALAS.map(e => medir('index.html', /^\.de,\s*\.fala \.de$/, e.escala))
    const livre = ESCALAS.map(e => medir('src/ui/conversa-livre.css', /^\.cl-orig$/, e.escala))
    expect(cena[0]).toBeGreaterThanOrEqual(16)
    expect(livre[0]).toBeGreaterThanOrEqual(16)
    expect(cena[0]).toBeLessThan(cena[1])
    expect(cena[1]).toBeLessThan(cena[2])
    expect(livre[0]).toBeLessThan(livre[1])
    expect(livre[1]).toBeLessThan(livre[2])
  })

  it('todos os controles interativos da cena (#dialogo) e conversa livre (.cl) respeitam alvo >= 44 px', () => {
    // Regra global .alvo-toque fora de @media (vale em desktop 1440×900 e mobile 390×844)
    const alvoGlobal = TODAS_REGRAS.find(r => r.origem === 'index.html' && r.media === null && r.seletor === '.alvo-toque')
    expect(alvoGlobal).toBeTruthy()
    expect(propriedades(alvoGlobal!.corpo).get('min-height')).toBe('44px')
    expect(propriedades(alvoGlobal!.corpo).get('min-width')).toBe('44px')

    // Guardas estruturais de #dialogo e .cl
    const checarMin = (origem: string, seletor: string, exigirLargura = true) => {
      const regra = TODAS_REGRAS.find(r => r.origem === origem && r.media === null && r.seletor.split(',').map(s => s.trim()).includes(seletor))
      expect(regra, `${origem} ${seletor}`).toBeTruthy()
      const p = propriedades(regra!.corpo)
      const h = parseFloat(p.get('min-height') ?? p.get('height') ?? '0')
      expect(h, `${origem} ${seletor} altura`).toBeGreaterThanOrEqual(44)
      if (exigirLargura) {
        const w = parseFloat(p.get('min-width') ?? p.get('width') ?? '0')
        expect(w, `${origem} ${seletor} largura`).toBeGreaterThanOrEqual(44)
      }
    }

    // Cena (#dialogo)
    checarMin('index.html', '#dialogo button')
    checarMin('index.html', '#dialogo summary')
    checarMin('index.html', '#dialogo input', false)
    checarMin('index.html', '.apoio button')
    checarMin('index.html', '.vocab-alvo')
    checarMin('index.html', '.glosa')
    checarMin('index.html', '.escolha')
    checarMin('index.html', '.livre button')
    checarMin('index.html', '.livre input', false)
    checarMin('src/ui/painel.css', '.dialogo-fechar')
    checarMin('src/ui/painel.css', '.dialogo-aba')
    checarMin('src/ui/painel.css', '.dialogo-mais')
    checarMin('src/ui/painel.css', '.dialogo-voltar')

    // Conversa livre (.cl)
    checarMin('src/ui/conversa-livre.css', '.cl button')
    checarMin('src/ui/conversa-livre.css', '.cl summary')
    checarMin('src/ui/conversa-livre.css', '.cl input', false)
    checarMin('src/ui/conversa-livre.css', '.cl-camadas button')
    checarMin('src/ui/conversa-livre.css', '.cl-fechar')
    checarMin('src/ui/conversa-livre.css', '.cl-expandir')
    checarMin('src/ui/conversa-livre.css', '.cl-caderno-btn')
    checarMin('src/ui/conversa-livre.css', '.cl-ouvir')
    checarMin('src/ui/conversa-livre.css', '.cl-continua')
    checarMin('src/ui/conversa-livre.css', '.cl-sugestao')
    checarMin('src/ui/conversa-livre.css', '.cl-subpainel-fechar')
    checarMin('src/ui/conversa-livre.css', '.cl-voltar-ajuda')
    checarMin('src/ui/conversa-livre.css', '.cl-abrir-cidade')
    checarMin('src/ui/conversa-livre.css', '.cl-form button')
    checarMin('src/ui/conversa-livre.css', '.cl-form input', false)
    checarMin('src/ui/conversa-livre.css', '.cl .vocab-alvo')

    // Controle de tamanho de letra
    checarMin('src/ui/painel.css', '.letra-btn')
  })

  it('#dialogo e .cl respeitam --vv-altura para o campo nunca ficar coberto pelo teclado virtual', () => {
    const dialogoBase = TODAS_REGRAS.find(r => r.origem === 'index.html' && r.seletor === '#dialogo')
    const dialogoMobile = TODAS_REGRAS.find(r => r.origem === 'src/ui/painel.css' && r.seletor === '#dialogo' && r.media?.includes('560px'))
    const clBase = TODAS_REGRAS.find(r => r.origem === 'src/ui/conversa-livre.css' && r.media === null && r.seletor === '.cl')
    const clMobile = TODAS_REGRAS.find(r => r.origem === 'src/ui/conversa-livre.css' && r.media?.includes('640px') && r.seletor === '.cl')
    const clExp = TODAS_REGRAS.find(r => r.origem === 'src/ui/conversa-livre.css' && r.media?.includes('640px') && r.seletor === '.cl.cl-expandida')

    for (const [nome, regra] of [
      ['#dialogo base', dialogoBase],
      ['#dialogo mobile', dialogoMobile],
      ['.cl base', clBase],
      ['.cl mobile', clMobile],
      ['.cl.cl-expandida', clExp],
    ] as const) {
      expect(regra, nome).toBeTruthy()
      expect(propriedades(regra!.corpo).get('max-height') ?? '', nome).toContain('--vv-altura')
    }
  })

  it('preferência de tamanho de letra em 3 passos registrada, validada, aplicada em <html> e acessível no painel', () => {
    expect(CHAVES_DADOS_LOCAIS).toContain(CHAVE_TAMANHO_LETRA)
    expect(CHAVE_TAMANHO_LETRA).toBe('jogo-idiomas:tamanhoLetra')
    for (const op of TAMANHOS_LETRA) expect(valorValido(CHAVE_TAMANHO_LETRA, op.id)).toBe(true)
    for (const invalido of ['', 'pequeno', 'enorme', '12px', null, undefined]) {
      expect(valorValido(CHAVE_TAMANHO_LETRA, invalido)).toBe(false)
    }

    // CSS define os 3 passos via html[data-letra="..."]
    for (const op of TAMANHOS_LETRA) {
      const regra = TODAS_REGRAS.find(r => r.origem === 'index.html' && r.seletor === `html[data-letra="${op.id}"]`)
      expect(regra, op.id).toBeTruthy()
      expect(Number(propriedades(regra!.corpo).get('--escala-letra'))).toBeCloseTo(op.escala, 3)
    }

    // Controle no menu do painel (#letraControle) com 3 botões e aria-pressed
    expect(INDEX_HTML).toContain('id="letraControle"')
    const ctrlBloco = INDEX_HTML.slice(INDEX_HTML.indexOf('id="letraControle"'), INDEX_HTML.indexOf('id="menuAtalhos"'))
    for (const op of TAMANHOS_LETRA) {
      expect(ctrlBloco).toContain(`data-letra-opcao="${op.id}"`)
      expect(ctrlBloco).toContain(`>${op.rotulo}</button>`)
    }
    expect(ctrlBloco.match(/aria-pressed="/g)).toHaveLength(3)

    // Troca persistente via escolherTamanhoLetra + leitura via lerTamanhoLetra
    const mem = new Map<string, string>()
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) } }
    const attrs: Record<string, string> = {}
    const root = { setAttribute: (k: string, v: string) => { attrs[k] = v } }
    expect(lerTamanhoLetra(st)).toBe('padrao')
    expect(escolherTamanhoLetra('maior', st, root)).toBe('maior')
    expect(attrs['data-letra']).toBe('maior')
    expect(mem.get(CHAVE_TAMANHO_LETRA)).toBe('maior')
    expect(lerTamanhoLetra(st)).toBe('maior')
    expect(aplicarTamanhoLetra(lerTamanhoLetra(st), root)).toBe('maior')
    expect(renderControleLetraHtml('grande')).toContain('data-letra-opcao="grande" aria-pressed="true"')
  })

  it('sub-painéis da conversa livre são exclusivos (nunca mais de um aberto)', () => {
    const alvos: Exclude<SubpainelConversa, 'nenhum'>[] = ['ajuda', 'cidade', 'caderno']
    let atual: SubpainelConversa = 'nenhum'
    for (const a of alvos) {
      atual = alternarSubpainel(atual, a)
      expect(atual).toBe(a)
    }
    // Tocar no mesmo fecha
    expect(alternarSubpainel('caderno', 'caderno')).toBe('nenhum')

    // Verifica no código do controlador que abrir qualquer sub-painel fecha os demais
    const clTs = readFileSync(new URL('./conversa-livre.ts', import.meta.url), 'utf8')
    expect(clTs).toMatch(/if \(alvo !== 'cidade'\)[\s\S]*?cidadeEl\.hidden = true/)
    expect(clTs).toMatch(/if \(alvo !== 'caderno'\)[\s\S]*?cadEl\.hidden = true/)
    expect(clTs).toMatch(/if \(alvo !== 'ajuda'\)[\s\S]*?ajudaEl\.hidden = true/)
  })

  it('cena e conversa livre renderizam corretamente em todos os 6 idiomas (de, fr, en, ja, zh, arz)', () => {
    const cidadesPorIdioma: Record<string, string> = {
      de: 'freiburg',
      fr: 'strasbourg',
      en: 'dublin',
      ja: 'kyoto',
      zh: 'xian',
      arz: 'cairo',
    }

    for (const [lang, cityId] of Object.entries(cidadesPorIdioma)) {
      const cidade = world.cities[cityId]
      expect(cidade, cityId).toBeTruthy()
      expect(cidade!.content.lang, cityId).toBe(lang)

      // 1. Cena (#dialogo)
      const npc = cidade!.content.npcs.find(n => n.node && cidade!.content.dialog.A1[n.node])
      expect(npc, `${cityId} npc com diálogo A1`).toBeTruthy()
      const g = newGame(cidade!.content, cidade!.map, 'A1', { hero: newHero(cityId) }, rpg)
      g.state.player = { ...npc!.at }
      for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
      expect(g.state.phase, `${cityId} entrou em diálogo`).toBe('dialogo')
      const cenaHtml = renderDialogHtml(g)
      expect(cenaHtml, `${cityId} .dialogo-fechar`).toContain('class="dialogo-fechar alvo-toque"')
      expect(cenaHtml, `${cityId} .de lang`).toContain(`class="de" lang="${lang}"`)
      expect(cenaHtml, `${cityId} apoio repeat/slow`).toContain('data-h="repeat"')
      expect(cenaHtml, `${cityId} apoio slow`).toContain('data-h="slow"')
      expect(cenaHtml, `${cityId} form livre`).toContain('<form class="livre">')
      if (lang === 'arz') {
        expect(cenaHtml).toContain('dir="rtl"')
      } else {
        expect(cenaHtml).not.toContain('dir="rtl"')
      }

      // 2. Conversa livre (.cl)
      const formHtml = renderClFormHtml(lang)
      expect(formHtml, `${lang} form`).toContain('class="cl-ajuda-btn alvo-toque"')
      expect(formHtml, `${lang} input`).toContain('<input class="alvo-toque"')
      expect(formHtml, `${lang} mic`).toContain('class="cl-mic alvo-toque"')
      expect(formHtml.match(/<input\b/g), `${lang} 1 campo na barra`).toHaveLength(1)
      expect(temRomanizacao(lang), `${lang} romanização`).toBe(['ja', 'zh', 'arz'].includes(lang))

      const primeiroLex = cidade!.content.lexicon[0]
      expect(primeiroLex, `${cityId} léxico`).toBeTruthy()
      const falaHtml = renderFala(
        { orig: primeiroLex.de, rom: temRomanizacao(lang) ? 'rom' : '', pt: primeiroLex.pt },
        { orig: true, rom: temRomanizacao(lang), pt: true },
        lang,
        cidade!.content.lexicon,
      )
      expect(falaHtml, `${lang} .cl-orig`).toContain(`class="cl-orig" lang="${lang}"`)
      expect(falaHtml, `${lang} palavra tocável`).toContain('class="vocab-alvo alvo-toque"')
      const sugHtml = renderSugestoesHtml([{ orig: primeiroLex.de, rom: '', pt: primeiroLex.pt }], { orig: true, rom: false, pt: true }, lang)
      expect(sugHtml, `${lang} sugestão`).toContain('class="cl-sugestao alvo-toque"')
      if (lang === 'arz') {
        expect(formHtml).toContain('dir="rtl"')
        expect(falaHtml).toContain('dir="rtl"')
      } else {
        expect(formHtml).not.toContain('dir="rtl"')
        expect(falaHtml).not.toContain('dir="rtl"')
      }
    }
  })
})
