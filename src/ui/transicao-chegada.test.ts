// Cartão de chegada no HTML antes do motor 3D (#663), sem navegador: index.html, micro-script inline,
// hidratação em createTransicao e recuperação do bootstrap (src/entry.ts → ui/boot-motor.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { CARTOES_CHEGADA, ERRO_MOTOR_3D, ETAPA_INICIAL, createTransicao, renderTransicaoHtml, textoEtapa } from './transicao.ts'
import { carregarMotor } from './boot-motor.ts'
import { langDisplayName } from './direcao-texto.ts'
import { ESTACOES } from '../content/dicas-estacao.ts'
import { world } from '../content/world.ts'
import type { DicaEstacao } from '../core/dicas-estacao.ts'

const ler = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const html = ler('../../index.html')
const css = ler('./transicao.css')
const cartaoEstatico = () => html.match(/<div id="transicao"[^>]*>([\s\S]*?)<\/div>\n<script>/)![1]
const scriptInline = () => html.match(/<div id="transicao"[\s\S]*?<script>([\s\S]*?)<\/script>/)![1]

describe('index.html: cartão de chegada pintado antes do motor 3D', () => {
  const posModulo = html.indexOf('<script type="module" src="./src/entry.ts">')
  it('o cartão completo (Freiburg, estação, idioma, barra em 0%) vem antes do <script type="module">', () => {
    expect(posModulo).toBeGreaterThan(0)
    const pos = html.indexOf('<div id="transicao"')
    expect(pos).toBeGreaterThan(0)
    expect(pos).toBeLessThan(posModulo)
    const c = cartaoEstatico()
    for (const s of ['class="tr-postal"', 'class="tr-cab"', 'Freiburg · Münsterplatz', 'Hauptbahnhof', 'estação central', 'Idioma: <b>alemão</b>',
      'class="tr-barra" role="progressbar"', 'aria-valuenow="0"', 'width:0%', ETAPA_INICIAL]) expect(c, s).toContain(s)
    expect(html).toMatch(/<div id="transicao" role="status" aria-live="polite" aria-busy="true" data-pre="chegada" data-cidade="freiburg">/)
  })
  it('é exatamente o que renderTransicaoHtml pinta (hidratação sem salto)', () => {
    expect(cartaoEstatico()).toBe(renderTransicaoHtml({ destino: CARTOES_CHEGADA.freiburg, rotuloEtapa: ETAPA_INICIAL }))
  })
  it('o CSS crítico está inline no <head>, cópia literal de transicao.css', () => {
    const bloco = html.match(/\/\* Cartão de chegada \(#663\)[^\n]*\n([\s\S]*?)\/\* fim do cartão de chegada \*\//)![1]
    expect(html.indexOf(bloco)).toBeLessThan(html.indexOf('</head>'))
    for (const sel of ['#transicao {', '.tr-postal {', '.tr-cab', '.tr-progresso', '.tr-barra {', '.tr-barra > span', '.tr-etapa', '.tr-acoes', '.tr-btn {', '.tr-principal', '.tr-falha'])
      expect(bloco, sel).toContain(sel)
    const linhas = bloco.split('\n').map(l => l.trim()).filter(Boolean)
    for (const l of linhas) expect(css, `linha do CSS crítico fora de transicao.css: ${l}`).toContain(l)
    expect(bloco).not.toMatch(/url\(/) // sem imagem
  })
  it('micro-script inline: curto, sem dependências e com a mesma tabela das 5 cidades', () => {
    const s = scriptInline()
    expect(s.trim().split('\n').length).toBeLessThan(25)
    expect(s).not.toMatch(/import|src=/)
    for (const [id, d] of Object.entries(CARTOES_CHEGADA)) {
      for (const v of [d.cidade, d.lang, langDisplayName(d.lang), d.estacao!, d.estacaoPt!]) expect(s, `${id}: ${v}`).toContain(v)
    }
  })
  it('a tabela do cartão bate com o mundo e as estações', () => {
    expect(Object.keys(CARTOES_CHEGADA).sort()).toEqual(Object.keys(world.cities).sort())
    for (const [id, d] of Object.entries(CARTOES_CHEGADA)) {
      expect(d.cidade).toBe(world.cities[id].content.name)
      expect(d.lang).toBe(world.cities[id].content.lang)
      expect(d.estacao).toBe(ESTACOES[id].local)
      expect(d.estacaoPt).toBe(ESTACOES[id].pt)
    }
  })
})

/** Roda o micro-script num documento falso e devolve o que ele escreveu. */
function rodarInline(search: string, salvo: string | null) {
  const nos: Record<string, { textContent: string; lang?: string; dir?: string; attrs: Record<string, string>; setAttribute(k: string, v: string): void }> = {}
  const no = (sel: string) => (nos[sel] ??= { textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v } })
  const t = { hidden: false, dataset: { cidade: 'freiburg' } as Record<string, string>, attrs: {} as Record<string, string>, setAttribute(k: string, v: string) { this.attrs[k] = v }, querySelector: no }
  const ctx = {
    document: { getElementById: (id: string) => (id === 'transicao' ? t : null), title: 'Freiburg · Münsterplatz' },
    location: { search }, URLSearchParams, performance: { now: () => 12.5 }, JSON, Object,
    localStorage: { getItem: () => salvo },
    window: {} as { __fbBoot?: { htmlCardMs: number } },
  }
  runInNewContext(scriptInline(), ctx)
  return { t, nos, ctx }
}

describe('micro-script inline do cartão', () => {
  it('marca htmlCardMs e não mexe em Freiburg', () => {
    const r = rodarInline('', null)
    expect(r.ctx.window.__fbBoot).toEqual({ htmlCardMs: 12.5 })
    expect(r.t.hidden).toBe(false)
    expect(Object.keys(r.nos)).toEqual([])
  })
  it('?calibracao=1 esconde o cartão na hora', () => {
    const r = rodarInline('?calibracao=1', null)
    expect(r.t.hidden).toBe(true)
    expect(r.t.attrs['aria-busy']).toBe('false')
  })
  it('?cidade=kyoto troca título, estação, idioma e rótulo da barra', () => {
    const r = rodarInline('?cidade=kyoto', null)
    expect(r.t.dataset.cidade).toBe('kyoto')
    expect(r.ctx.document.title).toBe('Kyoto · rua do templo')
    expect(r.nos['.tr-cidade'].textContent).toBe('Kyoto · rua do templo')
    expect(r.nos['.tr-estacao span'].textContent).toBe('京都駅')
    expect(r.nos['.tr-estacao span'].lang).toBe('ja')
    expect(r.nos['.tr-idioma b'].textContent).toBe('japonês')
    expect(r.nos['.tr-barra'].attrs['aria-label']).toBe('Preparando Kyoto · rua do templo')
  })
  it('Cairo ganha dir=rtl; cidade salva vale sem ?cidade, mas não com ?bot=1; cidade inválida cai no save', () => {
    expect(rodarInline('?cidade=cairo', null).nos['.tr-estacao span'].dir).toBe('rtl')
    const save = JSON.stringify({ v: 9, hero: { city: 'xian' } })
    expect(rodarInline('', save).t.dataset.cidade).toBe('xian')
    expect(rodarInline('?bot=1', save).t.dataset.cidade).toBe('freiburg')
    expect(rodarInline('?cidade=atlantida', save).t.dataset.cidade).toBe('xian')
    expect(rodarInline('?cidade=freiburg', save).t.dataset.cidade).toBe('freiburg')
    expect(rodarInline('', '{quebrado').t.dataset.cidade).toBe('freiburg')
    expect(rodarInline('', JSON.stringify({ hero: { city: 'constructor' } })).t.dataset.cidade).toBe('freiburg')
  })
})

/** Elemento falso apoiado numa string: só o que createTransicao e boot-motor tocam. */
function elementoFalso(inicial: string, dataset: Record<string, string> = {}) {
  const listeners: ((ev: unknown) => void)[] = []
  const el = {
    innerHTML: inicial, hidden: false, dataset, attrs: {} as Record<string, string>, focado: '' as string,
    classList: { remove() {}, add() {} },
    setAttribute(k: string, v: string) { el.attrs[k] = v },
    addEventListener(_: string, f: (ev: unknown) => void) { listeners.push(f) },
    clicar(acao: string) {
      const alvo = { dataset: { transicao: acao }, closest: () => alvo, disabled: false }
      for (const f of listeners) f({ target: alvo, stopPropagation() {} })
    },
    querySelector(sel: string): unknown {
      const h = el.innerHTML
      if (sel === '.tr-postal:not(.tr-falha)') return h.includes('<div class="tr-postal">') ? postal : null
      if (sel === '.tr-barra') return h.includes('class="tr-barra"') ? {
        setAttribute: (_k: string, v: string) => { el.innerHTML = el.innerHTML.replace(/aria-valuenow="\d+"/, `aria-valuenow="${v}"`) },
        firstElementChild: { style: { set width(w: string) { el.innerHTML = el.innerHTML.replace(/style="width:\d+%"/, `style="width:${w}"`) } } },
      } : null
      if (sel === '.tr-etapa') return { set innerHTML(v: string) { el.innerHTML = el.innerHTML.replace(/(<p class="tr-etapa">)[\s\S]*?(<\/p>)/, `$1${v}$2`) } }
      const m = sel.match(/^\[data-transicao="(\w+)"\]/)
      if (m && h.includes(`data-transicao="${m[1]}"`)) {
        const b = { disabled: false, cliques: [] as ((ev: unknown) => void)[], focus: () => { el.focado = m[1] }, addEventListener: (_: string, f: (ev: unknown) => void) => b.cliques.push(f) }
        botoes[m[1]] = b
        return b
      }
      return null
    },
  }
  const botoes: Record<string, { cliques: ((ev: unknown) => void)[]; disabled: boolean }> = {}
  const postal = {
    querySelector: (sel: string) => sel === '.tr-barra' ? {} : sel === '.tr-etapa > span'
      ? { textContent: el.innerHTML.match(/<p class="tr-etapa"><span>(.*?)<\/span>/)?.[1] ?? '' } : null,
    insertAdjacentHTML: (_: string, frag: string) => { el.innerHTML = el.innerHTML.replace(/<\/div>$/, `${frag}</div>`) },
  }
  return { el, botoes }
}

const dicaDe: DicaEstacao = { id: 'de-a1-x', lang: 'de', nivel: 'A1', frase: 'Wo ist Gleis 1?', pt: 'Onde fica a plataforma 1?', nota: 'Gleis = plataforma' }

describe('createTransicao: hidratação do cartão pré-renderizado', () => {
  const docAntes = (globalThis as { document?: unknown }).document
  beforeEach(() => { (globalThis as { document?: unknown }).document = { activeElement: null, body: { dataset: {} } } })
  afterEach(() => { (globalThis as { document?: unknown }).document = docAntes })
  const deps = (container: unknown, tentativas: string[]) => ({
    container: container as HTMLElement,
    dica: () => dicaDe, temOutra: () => true, hasAudio: () => false, ouvir() {}, salva: () => false, salvar() {},
    tentar: () => tentativas.push('tentar'), voltar: () => tentativas.push('voltar'),
    nomeCidade: (id: string) => id, destino: (id: string) => CARTOES_CHEGADA[id],
  })

  it('mesmo destino: não repinta cabeçalho/barra, só acrescenta a dica; acessibilidade intacta', () => {
    const estatico = cartaoEstatico()
    const { el } = elementoFalso(estatico, { pre: 'chegada', cidade: 'freiburg' })
    const tr = createTransicao(deps(el, []))
    tr.mostrar('freiburg', null)
    expect(el.innerHTML.startsWith(estatico.slice(0, -'</div>'.length))).toBe(true)
    expect(el.innerHTML).toContain('class="tr-dica"')
    expect(el.innerHTML).toContain('Wo ist Gleis 1?')
    expect(el.innerHTML).toContain('role="progressbar"')
    expect(el.attrs['aria-busy']).toBe('true')
    expect(el.dataset.pre).toBeUndefined()
    expect(tr.estado()!.rotuloEtapa).toBe(ETAPA_INICIAL)
  })
  it('o progresso real assume a mesma barra (etapa e rótulo opcional) e a falha vira recuperação', () => {
    const { el } = elementoFalso(cartaoEstatico(), { pre: 'chegada', cidade: 'freiburg' })
    const tentativas: string[] = []
    const tr = createTransicao(deps(el, tentativas))
    tr.mostrar('freiburg', null)
    tr.progresso({ carregados: 2, total: 8, fracao: 0.4, etapa: 'modelos', rotulo: 'Área inicial: Münsterplatz' })
    expect(el.innerHTML).toContain('aria-valuenow="40"')
    expect(el.innerHTML).toContain('style="width:40%"')
    expect(el.innerHTML).toContain('Área inicial: Münsterplatz · 2/8')
    expect(el.innerHTML).toContain('class="tr-dica"') // a dica não foi apagada pelo progresso
    tr.progresso({ carregados: 3, total: 8, fracao: 0.5, etapa: 'gpu' })
    expect(el.innerHTML).toContain('Arrumando a cena · 3/8')
    tr.erro('A conexão caiu no meio da viagem.', null)
    expect(el.innerHTML).toContain('tr-postal tr-falha')
    expect(el.innerHTML).toContain('role="alertdialog"')
    expect(el.attrs['aria-busy']).toBe('false')
    expect(el.focado).toBe('tentar')
    el.clicar('tentar')
    expect(tentativas).toEqual(['tentar'])
  })
  it('destino diferente do pré-pintado (ou já com origem) repinta inteiro, como na #595', () => {
    const { el } = elementoFalso(cartaoEstatico(), { pre: 'chegada', cidade: 'freiburg' })
    createTransicao(deps(el, [])).mostrar('kyoto', null)
    expect(el.innerHTML).toContain('Kyoto · rua do templo')
    expect(el.innerHTML).toContain('Embarcando')
    const b = elementoFalso(cartaoEstatico(), { pre: 'chegada', cidade: 'freiburg' })
    createTransicao(deps(b.el, [])).mostrar('freiburg', 'kyoto')
    expect(b.el.innerHTML).toContain('Embarcando')
  })
  it('textoEtapa aceita rótulo opcional e mantém todas as etapas', () => {
    for (const etapa of ['mapa', 'texturas', 'geometria', 'personagens', 'gpu', 'modelos', 'primeiro-quadro', 'pronto'] as const)
      expect(textoEtapa({ carregados: 0, total: 0, fracao: 0, etapa }).length).toBeGreaterThan(3)
    expect(textoEtapa({ carregados: 1, total: 4, fracao: 0.25, etapa: 'modelos', rotulo: '  ' })).toBe('Carregando a cidade · 1/4')
  })
})

describe('bootstrap: src/entry.ts sem three e com recuperação', () => {
  it('entry.ts e boot-motor.ts não importam three nem a cena', () => {
    for (const f of ['../entry.ts', './boot-motor.ts', './transicao-html.ts']) {
      const s = ler(f)
      expect(s, f).not.toMatch(/from ['"]three|import\(['"]three|scene\.ts|render\//)
      expect(s, f).not.toMatch(/\.css['"]/)
    }
    expect(ler('../entry.ts')).toContain("carregarMotor(() => import('./main.ts')")
  })
  it('import do motor falha: cartão de falha com "Tentar novamente"; 1º toque tenta de novo, 2º recarrega', async () => {
    const { el, botoes } = elementoFalso(cartaoEstatico(), { pre: 'chegada', cidade: 'freiburg' })
    ;(globalThis as { __fbBoot?: unknown }).__fbBoot = {}
    let chamadas = 0, recargas = 0
    const importar = () => { chamadas++; return Promise.reject(new TypeError('Failed to fetch dynamically imported module')) }
    expect(await carregarMotor(importar, el as unknown as HTMLElement, () => recargas++)).toBe(false)
    expect(el.innerHTML).toContain('tr-postal tr-falha')
    expect(el.innerHTML).toContain('A viagem parou no caminho.')
    expect(el.innerHTML).toContain(`${ERRO_MOTOR_3D} Seu progresso está salvo.`)
    expect(el.innerHTML).toContain('Freiburg · Münsterplatz')
    expect(el.attrs['aria-busy']).toBe('false')
    expect(el.focado).toBe('tentar')
    botoes.tentar.cliques[0]({ stopPropagation() {} })
    await new Promise(r => setTimeout(r, 0))
    expect(chamadas).toBe(2)
    botoes.tentar.cliques[0]({ stopPropagation() {} })
    expect(recargas).toBe(1)
    expect((globalThis as { __fbBoot?: { falhasMotor?: number } }).__fbBoot!.falhasMotor).toBe(2)
  })
  it('import ok: marca motorMs e não toca no cartão', async () => {
    const { el } = elementoFalso('X', {})
    ;(globalThis as { __fbBoot?: unknown }).__fbBoot = {}
    expect(await carregarMotor(() => Promise.resolve({}), el as unknown as HTMLElement, () => {})).toBe(true)
    expect(el.innerHTML).toBe('X')
    expect((globalThis as { __fbBoot?: { motorMs?: number } }).__fbBoot!.motorMs).toBeTypeOf('number')
  })
})
