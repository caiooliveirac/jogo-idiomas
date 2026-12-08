// Prova do Caderno "Meu progresso" em Chromium headless (Playwright): passeio em 360 px, sincronia sem rede,
// escala de 5.000 entradas, escrita japonesa e árabe, e desktop.
// Precisa do jogo em dev com /jogo/api apontando para o serviço da conversa (CONVERSA_DADOS numa pasta de teste,
// CONVERSA_COOKIE_INSEGURO=1). Uso: node prova.mjs <base, ex. http://127.0.0.1:4176> <passeio|offline|escala|desktop|escritas>
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const BASE = process.argv[2] ?? 'http://127.0.0.1:4176'
const PARTE = process.argv[3] ?? 'passeio'
const SHOTS = process.env.SHOTS ?? join(tmpdir(), 'meu-progresso-prova')
mkdirSync(SHOTS, { recursive: true })
const out = {}
const celular = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const foto = (page, nome) => page.screenshot({ path: `${SHOTS}/${nome}.png` })

async function entrar(ctx, url = '/jogo/?nivel=A1') {
  const page = await ctx.newPage()
  page.on('pageerror', e => { (out.erros ??= []).push(String(e).slice(0, 200)) })
  await page.goto(BASE + url)
  await page.waitForFunction(() => document.body.dataset.fase === 'explorar' && window.progresso)
  await page.evaluate(() => { document.querySelector('#missao').hidden = true })
  return page
}
const abrirCaderno = async page => { await page.tap('#quadro'); await page.tap('#progressoBtn'); await page.waitForSelector('.pg') }
const texto = (page, sel) => page.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s*\n\s*/g, ' | ')), sel)
async function falarCom(page, npc, frases) {
  await page.evaluate(n => window.conversaLivre.abrir(n), npc)
  for (const f of frases) {
    await page.fill('#conversaLivre input', f)
    await page.press('#conversaLivre input', 'Enter')
    await page.waitForFunction(() => document.querySelector('#conversaLivre .cl-status')?.textContent !== '…')
  }
  const falas = await texto(page, '#conversaLivre .cl-balao .cl-orig')
  await page.click('#conversaLivre .cl-fechar')
  return falas
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] })
try {
  if (PARTE === 'passeio') {
    const ctx = await browser.newContext(celular)
    const page = await entrar(ctx)
    out.nico = await falarCom(page, 'nico', ['Ohne Milch, bitte'])
    await abrirCaderno(page)
    out.sincronia = (await texto(page, '.pg-sinc'))[0]
    await foto(page, '01-indice')
    await page.tap('[data-area="fazer"]')
    out.fazer = (await texto(page, '.pg-colecao .pg-linha')).slice(0, 3)
    await foto(page, '02-fazer')
    await page.tap('.pg-colecao .pg-linha >> text=Pedir uma bebida')
    await page.waitForSelector('.pg-exemplo')
    await page.waitForTimeout(400)
    out.ficha = { titulo: (await texto(page, '.pg-ficha-titulo'))[0], sub: (await texto(page, '.pg-ficha-sub'))[0], exemplos: await texto(page, '.pg-exemplo') }
    await foto(page, '03-ficha-objetivo')
    await page.tap('.pg-sabe summary[data-k="sabe"]')
    out.comoSabe = await texto(page, '.pg-sabe[open] li')
    await page.tap('summary[data-k="outro-jeito"]')
    out.outrosJeitos = await texto(page, '.pg-jeito')
    await page.evaluate(() => document.querySelector('summary[data-k="outro-jeito"]').scrollIntoView())
    await foto(page, '04-ficha-jeitos')
    await page.tap('[data-k^="e-"] >> text=Ohne Milch')
    await page.waitForSelector('.pg-ficha-titulo >> text=Ohne Milch')
    await page.waitForTimeout(300)
    out.expressao = { sub: (await texto(page, '.pg-ficha-sub'))[0], exemplos: await texto(page, '.pg-exemplo') }
    await foto(page, '05-ficha-expressao')
    await page.tap('[data-k="tentar"]')
    await page.waitForSelector('.pg-pratica')
    out.pratica = { passo: (await texto(page, '.pg-passo'))[0], pedido: (await texto(page, '.pg-pedido'))[0], deixa: (await texto(page, '.pg-deixa'))[0], audio: await page.locator('[data-acao="ouvir"]').count() }
    await foto(page, '06-pratica')
    // responde com as próprias palavras (a forma estava na ficha há segundos: o Caderno guarda esse contexto)
    await page.fill('[data-k="resposta"]', 'Ohne Milch, bitte')
    await page.press('[data-k="resposta"]', 'Enter')
    await page.waitForSelector('.pg-retorno-caixa')
    out.retorno = { veredito: await page.getAttribute('.pg-retorno-caixa', 'data-veredito'), texto: (await texto(page, '.pg-retorno-caixa p'))[0], botoes: await texto(page, '.pg-retorno-caixa button') }
    await foto(page, '07-retorno')
    await page.tap('[data-k="ver-historico"]')
    await page.waitForSelector('.pg-numeros.um')
    out.episodio = { titulo: (await texto(page, '.pg-ficha-titulo'))[0], dados: await texto(page, '.pg-numeros.um > div'), prova: await texto(page, '.pg-ficha .pg-lista-simples .pg-linha') }
    await foto(page, '08-episodio')
    // voltar restaura a prática, depois a ficha (rolagem e foco)
    await page.tap('[data-voltar]')
    out.voltou1 = { tela: await page.getAttribute('.pg', 'data-tela'), foco: await page.evaluate(() => document.activeElement?.dataset?.k ?? '') }
    await page.tap('[data-k="continuar"]')
    out.continuar = { passo: (await texto(page, '.pg-passo'))[0], pedido: (await texto(page, '.pg-pedido'))[0] }
    await page.tap('[data-acao="revelar"]')
    await page.tap('[data-acao="copiar"]')
    await page.press('[data-k="resposta"]', 'Enter')
    await page.waitForSelector('.pg-retorno-caixa')
    out.revelou = { veredito: await page.getAttribute('.pg-retorno-caixa', 'data-veredito'), texto: (await texto(page, '.pg-retorno-caixa p'))[0] }
    await foto(page, '09-revelou-copiou')
    await page.tap('[data-fechar]')
    await abrirCaderno(page)
    await page.tap('[data-area="historico"]')
    await page.waitForTimeout(500)
    out.historico = await texto(page, '.pg-corpo .pg-linha')
    await foto(page, '10-historico')
    await page.tap('[data-voltar]')
    await page.tap('[data-area="habilidades"]')
    out.habilidades = await texto(page, '.pg-hab')
    await foto(page, '11-habilidades')
    await page.tap('[data-voltar]')
    await page.tap('[data-area="resumo"]')
    out.resumo = { numeros: await texto(page, '.pg-numeros > div'), conquistas: await texto(page, '.pg-conquista .pg-linha') }
    await foto(page, '12-resumo')
    await page.tap('[data-voltar]')
    await page.tap('[data-area="revisoes"]')
    out.revisoes = (await texto(page, '.pg-revisao')).slice(0, 3)
    await foto(page, '13-revisoes')
    await page.tap('[data-voltar]')
    await page.tap('[data-area="percurso"]')
    out.percurso = (await texto(page, '.pg-licao summary')).slice(0, 3)
    await foto(page, '14-percurso')
    out.sincroniaFim = (await texto(page, '.pg-sinc'))[0]
    out.servidor = await page.evaluate(async () => { const r = await fetch('/jogo/api/conta/progresso?lang=de', { credentials: 'same-origin' }); const b = await r.json(); return { status: r.status, tentativas: b.tentativas, ohne: b.indice['de.gram.preposicao-ohne-acusativo']?.n, hab: b.hab?.escrita } })
    await ctx.close()
  }

  if (PARTE === 'offline') {
    // conta com uma conversa; fica sem rede, pratica no Caderno, fecha o jogo; ao voltar, sincroniza sem abrir morador
    const ctx = await browser.newContext(celular)
    let page = await entrar(ctx)
    await falarCom(page, 'nico', ['Hallo'])
    await ctx.setOffline(true)
    await abrirCaderno(page)
    await page.tap('[data-area="percurso"]')
    await page.tap('.pg-licao.proxima [data-ir="ficha"]')
    out.itemPraticado = (await texto(page, '.pg-ficha-titulo'))[0]
    await page.tap('[data-k="tentar"]')
    await page.tap('[data-acao="revelar"]')
    const resposta = await page.evaluate(() => document.querySelector('.pg-revelada .pg-alvo').textContent)
    await page.fill('[data-k="resposta"]', resposta)
    await page.press('[data-k="resposta"]', 'Enter')
    await page.waitForSelector('.pg-retorno-caixa')
    await page.waitForTimeout(1800)
    out.semRede = { sincronia: (await texto(page, '.pg-sinc'))[0], veredito: await page.getAttribute('.pg-retorno-caixa', 'data-veredito'), fila: await page.evaluate(() => JSON.parse(localStorage.getItem('jogo-idiomas:fila') ?? '[]').map(e => e.tentativa)) }
    await foto(page, '20-offline-aguardando')
    await page.close()
    await ctx.setOffline(false)
    page = await entrar(ctx)
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('jogo-idiomas:fila') ?? '[]').length === 0, null, { timeout: 8000 })
    out.aoVoltar = await page.evaluate(async () => {
      const r = await (await fetch('/jogo/api/conta/progresso/historico?lang=de', { credentials: 'same-origin' })).json()
      return { fila: JSON.parse(localStorage.getItem('jogo-idiomas:fila') ?? '[]').length, naConta: r.episodios.filter(e => e.origem === 'caderno').map(e => ({ id: e.id, acao: e.acao, apoios: e.apoios })) }
    })
    await abrirCaderno(page)
    out.aoVoltar.sincronia = (await texto(page, '.pg-sinc'))[0]
    await foto(page, '21-offline-sincronizado')
    // segundo aparelho: vincula por código e vê o mesmo progresso; terceira conta não vê nada
    const codigo = await page.evaluate(async () => (await (await fetch('/jogo/api/conta/codigo', { method: 'POST', credentials: 'same-origin' })).json()).codigo)
    const ctx2 = await browser.newContext(celular)
    const p2 = await entrar(ctx2)
    await abrirCaderno(p2)
    out.outraContaAntes = (await texto(p2, '.pg-area'))[6]
    await p2.tap('summary[data-k="ligar"]')
    await p2.fill('[data-form="vincular"] input', codigo)
    await p2.press('[data-form="vincular"] input', 'Enter')
    await p2.waitForFunction(() => /mesma conta/.test(document.querySelector('[data-ligar-msg]')?.textContent ?? ''))
    await p2.waitForTimeout(800)
    await p2.tap('[data-fechar]')
    await abrirCaderno(p2)
    await p2.waitForTimeout(600)
    out.segundoAparelho = { historico: (await texto(p2, '.pg-area'))[6], relacaoNico: await p2.evaluate(() => JSON.parse(localStorage.getItem('jogo-idiomas:conversa')).relacoes['freiburg:nico']?.visitas) }
    await ctx.close(); await ctx2.close()
  }

  if (PARTE === 'escala') {
    const ctx = await browser.newContext(celular)
    let page = await entrar(ctx)
    // 5.000 entradas de teste num idioma (palavras `v:de:…`), mandadas à conta em lotes pela API de evidências
    const t0 = Date.now()
    out.semeadas = await page.evaluate(async () => {
      // conta de teste: a sessão nasce aqui (aparelho novo só ganha conta na primeira tentativa ou ao abrir o Caderno)
      await fetch('/jogo/api/conta', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aparelho: 'teste-escala' }) })
      const base = Date.now() - 40 * 86_400_000
      let aceitas = 0
      for (let lote = 0; lote < 25; lote++) {
        const evidencias = Array.from({ length: 200 }, (_, k) => {
          const n = lote * 200 + k
          const sozinho = n % 3 === 0
          return { item: `v:de:wort${String(n).padStart(4, '0')}`, lang: 'de', tentativa: `s-escala-${String(n).padStart(4, '0')}`, t: base + n * 60_000, iniciativa: sozinho ? 'jogador' : 'npc',
            modo: sozinho ? 'autonoma' : n % 3 === 1 ? 'assistida' : 'exposicao', nivel: 'visto', apoios: [], onde: 'teste:escala', npc: 'nico', trecho: `Wort${String(n).padStart(4, '0')}, bitte`, conversa: '',
            origem: 'caderno', canal: 'escrita', rotulo: `Wort${String(n).padStart(4, '0')}`, pt: `palavra de teste ${n}` }
        })
        const r = await (await fetch('/jogo/api/conta/progresso/evidencias', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ evidencias }) })).json()
        aceitas += r.aceitas.length
      }
      return aceitas
    })
    out.semearMs = Date.now() - t0
    await page.close()
    page = await entrar(ctx)
    // primeira abertura neste aparelho: liga à conta e traz o índice (5.000 itens) pela rede local
    const tFrio = Date.now()
    await page.tap('#quadro'); await page.tap('#progressoBtn'); await page.waitForSelector('.pg')
    await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('jogo-idiomas:conversa') ?? '{}').registro?.indice?.de ?? {}).length >= 5000, null, { timeout: 15000 })
    out.primeiraAberturaComRedeMs = Date.now() - tFrio
    out.espelhoKB = await page.evaluate(() => Math.round((localStorage.getItem('jogo-idiomas:conversa') ?? '').length / 1024))
    await page.tap('[data-fechar]')
    // aberturas seguintes: o índice já está no aparelho
    await page.tap('#quadro'); await page.tap('#progressoBtn'); await page.waitForSelector('.pg')
    out.abrir = await page.evaluate(() => window.progresso.medidas())
    const tAbrirRep = await page.evaluate(() => { const t = performance.now(); document.querySelector('[data-area="repertorio"]').click(); return performance.now() - t })
    await page.waitForSelector('.pg-colecao')
    out.abrirRepertorio = { cliqueAtePintarMs: Math.round(tAbrirRep * 10) / 10, ...(await page.evaluate(() => window.progresso.medidas())), paginacao: (await texto(page, '.pg-pag span'))[0], linhasNoDom: await page.locator('.pg-colecao .pg-linha').count(), nosNoCaderno: await page.evaluate(() => document.querySelector('.pg').querySelectorAll('*').length) }
    await foto(page, '30-escala-repertorio')
    // o item do fim da coleção (o mais antigo): busca pela coleção inteira
    await page.tap('[data-busca]')
    await page.keyboard.type('wort0000', { delay: 15 })
    await page.waitForFunction(() => document.querySelectorAll('.pg-colecao .pg-linha').length === 1)
    out.busca = { ...(await page.evaluate(() => window.progresso.medidas())), achou: await texto(page, '.pg-colecao .pg-linha'), paginacao: (await texto(page, '.pg-pag span'))[0] }
    // tempo de cada tecla da busca, medido no próprio evento de input (20 amostras)
    out.buscaAmostras = await page.evaluate(() => {
      const campo = document.querySelector('[data-busca]'), ms = []
      for (const q of ['w', 'wo', 'wort', 'wort4', 'wort49', 'wort499', 'wort4999', 'palavra', 'teste 4999', 'bitte', '4', '49', '499', '4999', 'x', '', 'wort1', 'wort12', 'wort123', 'wort0000']) {
        campo.value = q
        const t = performance.now(); campo.dispatchEvent(new Event('input', { bubbles: true })); ms.push(performance.now() - t)
      }
      ms.sort((a, b) => a - b)
      return { n: ms.length, medianaMs: +ms[Math.floor(ms.length / 2)].toFixed(2), maxMs: +ms.at(-1).toFixed(2) }
    })
    await foto(page, '31-escala-busca')
    // também pela paginação: vai à última página, rola, abre o último item, pratica e volta ao mesmo ponto
    await page.fill('[data-busca]', 'wort')
    await page.tap('[data-grau-filtro="recuperacao"]')
    const paginas = await page.evaluate(() => Number(/de (\d+)/.exec(document.querySelector('.pg-pag span').textContent)[1]))
    await page.evaluate(n => { const b = document.querySelector('[data-k="pag-prox"]'); b.dataset.pagina = String(n - 1); b.click() }, paginas)
    await page.evaluate(() => { document.querySelector('.pg-corpo').scrollTop = 400 })
    const antes = await page.evaluate(() => ({ q: document.querySelector('[data-busca]').value, filtro: document.querySelector('[data-grau-filtro][aria-pressed="true"]').textContent, pag: document.querySelector('.pg-pag span').textContent, rolagem: document.querySelector('.pg-corpo').scrollTop, ultimo: [...document.querySelectorAll('.pg-colecao .pg-linha')].at(-1).dataset.id }))
    await page.locator('.pg-colecao .pg-linha').last().tap()
    await page.waitForSelector('.pg-ficha-titulo')
    out.fichaDoFim = { titulo: (await texto(page, '.pg-ficha-titulo'))[0], sub: (await texto(page, '.pg-ficha-sub'))[0] }
    await page.waitForTimeout(300)
    await foto(page, '32-escala-ficha')
    await page.tap('[data-k="tentar"]')
    await page.fill('[data-k="resposta"]', 'Wort0000')
    await page.press('[data-k="resposta"]', 'Enter')
    await page.waitForSelector('.pg-retorno-caixa')
    out.praticaDoFim = { veredito: await page.getAttribute('.pg-retorno-caixa', 'data-veredito'), pedido: (await texto(page, '.pg-pedido'))[0] }
    await foto(page, '33-escala-pratica')
    await page.tap('[data-voltar]'); await page.tap('[data-voltar]')
    await page.waitForSelector('.pg-colecao')
    const depois = await page.evaluate(() => ({ q: document.querySelector('[data-busca]').value, filtro: document.querySelector('[data-grau-filtro][aria-pressed="true"]').textContent, pag: document.querySelector('.pg-pag span').textContent, rolagem: document.querySelector('.pg-corpo').scrollTop, foco: document.activeElement?.dataset?.id ?? '', focoVisivel: (() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })(), linhas: document.querySelectorAll('.pg-colecao .pg-linha').length }))
    out.voltar = { antes, depois, igual: antes.q === depois.q && antes.filtro === depois.filtro && antes.pag === depois.pag && antes.rolagem === depois.rolagem && depois.foco === antes.ultimo }
    await foto(page, '34-escala-voltou')
    await ctx.close()
  }

  if (PARTE === 'desktop') {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await entrar(ctx)
    await falarCom(page, 'nico', ['Ohne Milch, bitte', 'Schwarz, bitte'])
    await page.click('#quadro'); await page.click('#progressoBtn'); await page.waitForSelector('.pg')
    out.desktop = { tela: await page.getAttribute('.pg', 'data-tela'), areasVisiveis: await page.locator('.pg-area:visible').count(), corpoVisivel: await page.locator('.pg-corpo:visible').count(), largura: await page.evaluate(() => Math.round(document.querySelector('.pg').getBoundingClientRect().width)) }
    await foto(page, '40-desktop-indice')
    await page.click('[data-area="repertorio"]')
    out.desktop.repertorio = await texto(page, '.pg-colecao .pg-linha')
    await page.click('.pg-colecao .pg-linha >> text=Schwarz, bitte')
    await page.waitForTimeout(400)
    out.desktop.variante = { titulo: (await texto(page, '.pg-ficha-titulo'))[0], sub: (await texto(page, '.pg-ficha-sub'))[0], servePara: await texto(page, '[data-k^="o-"]') }
    await foto(page, '41-desktop-variante')
    await page.keyboard.press('Escape')
    out.desktop.escVoltou = await page.getAttribute('.pg', 'data-tela')
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape')
    out.desktop.escFechou = await page.evaluate(() => !window.progresso.aberta())
    await ctx.close()
  }

  if (PARTE === 'escritas') {
    for (const [cidade, npc, frase, busca] of [['kyoto', 'haruto', 'こんにちは。これは何ですか', 'こん'], ['cairo', '', 'الشنطة دي حلوة', 'شنطه']]) {
      const ctx = await browser.newContext(celular)
      const page = await entrar(ctx, `/jogo/?cidade=${cidade}&nivel=A1`)
      const alvoNpc = npc || await page.evaluate(async () => { for (const id of ['umm_hassan', 'hassan', 'salma', 'amm_sayed', 'fatma', 'mahmoud', 'karim', 'nour']) if (window.conversaLivre.temFicha(id)) return id; return '' })
      out[cidade] = { npc: alvoNpc }
      if (alvoNpc) out[cidade].falas = (await falarCom(page, alvoNpc, [frase])).slice(0, 3)
      await abrirCaderno(page)
      await page.tap('[data-area="repertorio"]')
      await page.waitForTimeout(300)
      out[cidade].itens = (await texto(page, '.pg-pag span'))[0] ?? 'vazio'
      await page.tap('[data-busca]')
      await page.keyboard.type(busca)
      out[cidade].busca = { q: busca, achou: (await texto(page, '.pg-colecao .pg-linha')).slice(0, 3), dirCampo: await page.evaluate(() => getComputedStyle(document.querySelector('[data-busca]')).direction), teclado: await page.evaluate(() => { const c = document.querySelector('[data-busca]'); return { enterkeyhint: c.enterKeyHint, autocapitalize: c.autocapitalize, fonte: getComputedStyle(c).fontSize } }) }
      out[cidade].alvo = await page.evaluate(() => { const a = document.querySelector('.pg-colecao .pg-alvo'); return a ? { lang: a.lang, dir: a.dir, direcao: getComputedStyle(a).direction, bidi: getComputedStyle(a).unicodeBidi } : null })
      await foto(page, `50-${cidade}-busca`)
      if (await page.locator('.pg-colecao .pg-linha').count()) {
        await page.locator('.pg-colecao .pg-linha').first().tap()
        await page.waitForTimeout(300)
        await page.tap('[data-k="tentar"]')
        await page.waitForSelector('.pg-pratica')
        out[cidade].pratica = { pedido: (await texto(page, '.pg-pedido'))[0], campo: await page.evaluate(() => { const c = document.querySelector('[data-k="resposta"]'); return { lang: c.lang, dir: c.dir, direcao: getComputedStyle(c).direction, fonte: getComputedStyle(c).fontSize, enterkeyhint: c.enterKeyHint, inputmode: c.inputMode } }) }
        // teclado do celular aberto: a área visível encolhe e o campo continua à vista
        await page.setViewportSize({ width: 360, height: 420 })
        await page.focus('[data-k="resposta"]')
        await page.waitForTimeout(200)
        out[cidade].teclado = await page.evaluate(() => { const r = document.querySelector('[data-k="resposta"]').getBoundingClientRect(); return { campoVisivel: r.top >= 0 && r.bottom <= innerHeight, alturaCaderno: Math.round(document.querySelector('.pg').getBoundingClientRect().height), janela: innerHeight } })
        await foto(page, `51-${cidade}-pratica-teclado`)
      }
      await ctx.close()
    }
  }
} finally {
  await browser.close()
  writeFileSync(`${SHOTS}/${PARTE}.json`, JSON.stringify(out, null, 1))
  console.log(JSON.stringify(out, null, 1).slice(0, 6000))
}
