import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { newGame } from '../core/game.ts'
import { chamados } from '../core/painel.ts'
import { atalhos } from '../content/atalhos.ts'
import { fichaAbas } from './ficha.ts'
import { ABAS, ATALHOS_DIALOGO, ATALHOS_PAINEL, CHAVE_TAMANHO_LETRA, TAMANHOS_LETRA, aplicarTamanhoLetra, diaNoIdioma, lerTamanhoLetra, normalizarTamanhoLetra, renderAbaCadernoHtml, renderAbaCarimbosHtml, renderAtalhosHtml, renderControleLetraHtml, renderWanderbuchHtml, renderChamadosHtml, seloSvg } from './painel.ts'
import { paraMundo, paraTela, prenderNaBorda, transformacaoInteira, transformacaoMini, RAIO_MINIMAPA } from './minimapa.ts'

const agora = new Date(2026, 11, 10, 10).getTime() // quinta
const jogo = () => newGame(freiburg, freiburgMapa, 'A1', { now: agora }, rpg)

describe('painel do herói', () => {
  it('caderno: desconhecido é "?" sem nome; conhecido mostra nome e carimbo', () => {
    const g = jogo()
    let html = renderWanderbuchHtml(g, agora)
    expect(html).not.toContain('<b>Frau Sommer</b>')
    expect(html).toContain('class="selo vazio"')
    g.state.flags.push('sommer:c1')
    html = renderWanderbuchHtml(g, agora)
    expect(html).toContain('<b>Frau Sommer</b>')
    expect(html).toMatch(/Carimbos <small>1\/\d+<\/small>/)
    // os fios do enredo (ui/ficha.ts) entram no mesmo caderno, sem cópia
    expect(html).toContain('aria-label="Caderno de viagem"')
  })

  it('caderno: semana no idioma da cidade, começando na segunda, com hoje marcado', () => {
    const html = renderWanderbuchHtml(jogo(), agora)
    const dias = [...html.matchAll(/data-dia="(\w+)"/g)].map(m => m[1])
    expect(dias).toEqual(['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'])
    expect(html).toContain('<li class="hoje" data-dia="qui">')
    expect(diaNoIdioma('qui', 'de')).toBe('Do')
    expect(diaNoIdioma('seg', 'fr')).toBe('lun')
  })

  it('caderno: pouco texto (sem frase longa) e nome de morador escapado', () => {
    const g = jogo()
    g.state.flags.push('sommer:c1')
    ;(g.city.speakers as Record<string, string>).sommer = '<img src=x>'
    const html = renderWanderbuchHtml(g, agora)
    ;(g.city.speakers as Record<string, string>).sommer = 'Frau Sommer'
    expect(html).not.toContain('<img')
    const texto = html.replace(/<section class="caderno"[\s\S]*?<\/section>/, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    expect(texto.split(' ').length).toBeLessThan(60)
  })

  it('fios: "?" para quem o herói não conhece, distância arredondada e alvo de toque', () => {
    const g = jogo()
    const html = renderChamadosHtml(chamados(g))
    expect(html).toContain('<b>?</b>')
    expect(html).toMatch(/\d+ m</)
    expect(html).toContain('alvo-toque')
    expect(html).not.toContain('Frau Sommer')
  })

  it('selo: mesmo morador, mesmo giro; iniciais sem o tratamento', () => {
    const c = { id: 'sommer', nome: 'Frau Sommer', cor: '#6a5a8a', conhecido: true }
    expect(seloSvg(c)).toBe(seloSvg(c))
    expect(seloSvg(c)).toContain('>S</text>')
    expect(seloSvg({ ...c, nome: 'Martina Seidel' })).toContain('>MS</text>')
  })

  it('atalhos: a tela lê a lista única do movimento e as teclas do painel não colidem com ela', () => {
    const doMovimento = new Set(atalhos.flatMap(a => a.tecla.toLowerCase().split(/\s*\/\s*|\s+/)))
    const doPainel = ATALHOS_PAINEL.map(a => a.tecla.toLowerCase())
    expect(doPainel.filter(k => doMovimento.has(k))).toEqual([])
    expect(new Set(doPainel).size).toBe(doPainel.length)
    const html = renderAtalhosHtml()
    for (const t of ['Shift', 'Espaço', 'R', 'B', 'T', 'E', 'Esc', 'Tab', 'M', 'J', 'C', 'L', 'H']) expect(html, t).toContain(`<kbd>${t}</kbd>`)
    // os gestos viram uma linha só, e toda ação da lista única aparece
    expect(html.match(/gestos/g)).toHaveLength(1)
    for (const a of atalhos.filter(x => !/^[1-9]$/.test(x.tecla))) expect(html).toContain(a.acao.replace(/&/g, '&amp;'))
  })

  it('página: o caderno é um livro de guias (uma por aba, com ícone) e um rodapé de ações, todos tocáveis', () => {
    const html = readFileSync('index.html', 'utf8')
    for (const id of ['quadro', 'relogio', 'chamados', 'menu', 'mapaGrande', 'atalhos', 'mapaMini', 'missaoBtn', 'fichaBtn', 'encomendasBtn', 'som', 'nivel', 'objetivo', 'nivelHeroi']) {
      expect(html.match(new RegExp(`id="${id}"`, 'g')), id).toHaveLength(1)
    }
    const guias = html.slice(html.indexOf('id="menuGuias"'), html.indexOf('id="cadernoPagina"'))
    expect([...guias.matchAll(/data-aba="(\w+)"/g)].map(m => m[1])).toEqual(ABAS.map(a => a.id))
    expect(guias.match(/<svg/g)).toHaveLength(ABAS.length)
    for (const a of ABAS) expect(guias).toContain(`<kbd>${a.tecla.toUpperCase()}</kbd>`)
    const rodape = html.slice(html.indexOf('id="menuAtalhos"'))
    for (const id of ['mapaBtn', 'missaoBtn', 'encomendasBtn', 'atalhosBtn', 'som']) expect(rodape).toContain(`id="${id}" class="alvo-toque"`)
  })

  it('tamanho de letra: 3 passos (padrao/grande/maior), aplica data-letra em <html> e lê preferência salva', () => {
    expect(CHAVE_TAMANHO_LETRA).toBe('jogo-idiomas:tamanhoLetra')
    expect(TAMANHOS_LETRA.map(t => t.id)).toEqual(['padrao', 'grande', 'maior'])
    expect(TAMANHOS_LETRA.map(t => t.escala)).toEqual([1, 1.12, 1.25])
    expect(normalizarTamanhoLetra('grande')).toBe('grande')
    expect(normalizarTamanhoLetra('maior')).toBe('maior')
    expect(normalizarTamanhoLetra('pequeno')).toBe('padrao')
    expect(lerTamanhoLetra({ getItem: () => 'maior' })).toBe('maior')
    expect(lerTamanhoLetra({ getItem: () => 'invalido' })).toBe('padrao')
    expect(lerTamanhoLetra(null)).toBe('padrao')
    const attrs: Record<string, string> = {}
    const root = { setAttribute: (k: string, v: string) => { attrs[k] = v } }
    expect(aplicarTamanhoLetra('grande', root)).toBe('grande')
    expect(attrs['data-letra']).toBe('grande')
    const ctrl = renderControleLetraHtml('maior')
    expect(ctrl).toContain('data-letra-opcao="padrao" aria-pressed="false"')
    expect(ctrl).toContain('data-letra-opcao="grande" aria-pressed="false"')
    expect(ctrl).toContain('data-letra-opcao="maior" aria-pressed="true"')
    expect(ctrl.match(/class="letra-btn alvo-toque"/g)).toHaveLength(3)
  })

  it('guias: cada uma mostra uma coisa só (o caderno inteiro não vai mais numa página)', () => {
    const g = jogo()
    g.state.flags.push('sommer:c1')
    const cad = renderAbaCadernoHtml(g, agora), car = renderAbaCarimbosHtml(g)
    expect(cad).toContain('class="semana"'); expect(cad).not.toContain('class="carimbos"')
    expect(car).toContain('class="carimbos"'); expect(car).not.toContain('class="semana"')
    const ficha = fichaAbas(g, { activePriorities: [], now: agora })
    expect(ficha.heroi).toContain('class="stats"'); expect(ficha.heroi).not.toContain('idioma-skills')
    expect(ficha.idioma).toContain('idioma-skills'); expect(ficha.idioma).not.toContain('Inventário')
    expect(ficha.bolsa).toContain('Inventário'); expect(ficha.bolsa).not.toContain('class="stats"')
  })

  it('teclas das guias e da conversa: nenhuma colide com as do herói a pé', () => {
    const doMovimento = new Set(atalhos.flatMap(a => a.tecla.toLowerCase().split(/\s*\/\s*|\s+/)))
    for (const a of ABAS) expect(doMovimento.has(a.tecla), a.tecla).toBe(false)
    expect(doMovimento.has('q')).toBe(false)
    expect(ATALHOS_DIALOGO.map(a => a.tecla)).toEqual(['1 – 9', 'Enter', 'R', 'V', 'T', 'Esc'])
    const html = renderAtalhosHtml()
    expect(html.match(/class="teclas"/g)).toHaveLength(4)
    expect(html.match(/ hidden data-grupo/g)).toHaveLength(3)
  })
})

describe('mapa: conversões e borda', () => {
  const f = { x: Math.SQRT1_2, z: -Math.SQRT1_2 }

  it('minimapa: herói no centro; ida e volta tela ↔ mundo fecha em 1 cm', () => {
    const heroi = { x: 12.3, z: -4.5 }
    const t = transformacaoMini(f, heroi, 300)
    const c = paraTela(t, heroi)
    expect(c.x).toBeCloseTo(150); expect(c.y).toBeCloseTo(150)
    const p = { x: -20, z: 31 }
    const q = paraTela(t, p), volta = paraMundo(t, q.x, q.y)
    expect(Math.hypot(volta.x - p.x, volta.z - p.z)).toBeLessThan(0.01)
    // o que está à frente da câmera fica acima do herói; a borda fica a RAIO metros
    const frente = paraTela(t, { x: heroi.x + f.x * RAIO_MINIMAPA, z: heroi.z + f.z * RAIO_MINIMAPA })
    expect(frente.x).toBeCloseTo(150); expect(frente.y).toBeCloseTo(0)
  })

  it('mapa grande: a cidade inteira cabe na tela em qualquer giro da câmera', () => {
    const b = freiburgMapa.bounds
    for (const ang of [0, 0.7, 1.9, 3.3, 5]) {
      const ff = { x: Math.sin(ang), z: -Math.cos(ang) }
      for (const [W, H] of [[390, 600], [1280, 720]]) {
        const t = transformacaoInteira(ff, b, W, H)
        for (const p of [{ x: b.minX, z: b.minZ }, { x: b.maxX, z: b.minZ }, { x: b.minX, z: b.maxZ }, { x: b.maxX, z: b.maxZ }]) {
          const q = paraTela(t, p)
          expect(q.x).toBeGreaterThanOrEqual(-0.5); expect(q.x).toBeLessThanOrEqual(W + 0.5)
          expect(q.y).toBeGreaterThanOrEqual(-0.5); expect(q.y).toBeLessThanOrEqual(H + 0.5)
        }
      }
    }
  })

  it('marca longe fica presa na borda, na mesma direção', () => {
    expect(prenderNaBorda(160, 150, 150, 100)).toMatchObject({ x: 160, y: 150, fora: false })
    const q = prenderNaBorda(150, -400, 150, 100)
    expect(q).toMatchObject({ fora: true })
    expect(q.x).toBeCloseTo(150); expect(q.y).toBeCloseTo(50)
  })
})
