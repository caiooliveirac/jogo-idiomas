// Auditoria numérica da UX de conversa (#759 / missão #737, estendida em #879) em 390×844 e 1440×900.
// Sobe dist/ localmente (ou audita uma URL real via --url) e executa em Playwright headless EXCLUSIVAMENTE para
// medições numéricas de DOM/CSS/console e transcrição textual curta — ZERO capturas de tela e ZERO análise de
// imagem por IA (regra do Caio, 05/12/2026).
//
// Modo padrão (sem --cenario):
//  1. 0 painéis abertos na entrada da cidade;
//  2. 0 painéis abertos ao andar perto de um morador (sem gesto do jogador);
//  3. Cena (#dialogo): pisos >= 14 px leitura, >= 16 px fala, >= 44 px alvos, campo no viewport e cena visível;
//  4. Conversa livre (#conversaLivre / .cl): pisos >= 14 px / >= 16 px / >= 44 px, <= 1 sub-painel, campo e cena visíveis;
//  5. Escala de letra em 3 passos (data-letra="padrao" | "grande" | "maior");
//  6. 0 erros de console / página.
//
// Modo cenário (--cenario maeve):
//  Audita conversa livre da Maeve em Dublin (ou --cidade/--npc), registrando transcrição curta dos turnos,
//  origem + motivo (api ou local + sessao|rede|servidor|provedor) e validando o ciclo de falha simulada +
//  preservação da pergunta + retomada com novo turnoId sem duplicar .cl-jogador no viewport 390×844.
//
// Uso:
//   node scripts/medir-conversa-mobile.mjs [--dist dist | --url https://...] [--cidade dublin] [--npc maeve] [--cenario maeve] [--nivel A1] [--so-mobile] [--json saida.json]

import { createReadStream, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, isAbsolute, join, normalize, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

export const VIEWPORTS_CONVERSA = Object.freeze([
  Object.freeze({ id: 'mobile', largura: 390, altura: 844, mobile: true, hasTouch: true, deviceScaleFactor: 2 }),
  Object.freeze({ id: 'desktop', largura: 1440, altura: 900, mobile: false, hasTouch: false, deviceScaleFactor: 1 }),
])

export const LIMIARES_UX = Object.freeze({
  leituraMinPx: 14,
  falaMinPx: 16,
  alvoMinPx: 44,
  maxSubpaineis: 1,
  margemCenaMinPx: 80,
})

export const CENARIOS_SUPORTADOS = Object.freeze(['maeve'])
export const PERGUNTA_CENARIO_MAEVE = 'Yes, I love it! What can you tell me about these monks?'

const MOTIVOS_LOCAIS_VALIDOS = new Set(['sessao', 'rede', 'servidor', 'provedor'])

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
}

const NIVEIS_VALIDOS = new Set(['A1', 'A2', 'B1'])

const arred1 = n => Math.round(n * 10) / 10

export function parseArgs(argv = process.argv.slice(2)) {
  const opts = {
    dist: 'dist',
    url: null,
    cidade: 'freiburg',
    npc: null,
    cenario: null,
    nivel: 'A1',
    json: null,
    timeoutMs: 120_000,
    viewports: ['mobile', 'desktop'],
  }
  let cidadeExplicita = false
  let npcExplicito = false
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dist' && argv[i + 1]) { opts.dist = argv[++i]; continue }
    if (a.startsWith('--dist=')) { opts.dist = a.slice('--dist='.length); continue }
    if (a === '--url' && argv[i + 1]) { opts.url = argv[++i]; continue }
    if (a.startsWith('--url=')) { opts.url = a.slice('--url='.length); continue }
    if (a === '--cidade' && argv[i + 1]) { opts.cidade = argv[++i]; cidadeExplicita = true; continue }
    if (a.startsWith('--cidade=')) { opts.cidade = a.slice('--cidade='.length); cidadeExplicita = true; continue }
    if (a === '--npc' && argv[i + 1]) { opts.npc = argv[++i].trim().toLowerCase(); npcExplicito = true; continue }
    if (a.startsWith('--npc=')) { opts.npc = a.slice('--npc='.length).trim().toLowerCase(); npcExplicito = true; continue }
    if (a === '--cenario' && argv[i + 1]) { opts.cenario = argv[++i].trim().toLowerCase(); continue }
    if (a.startsWith('--cenario=')) { opts.cenario = a.slice('--cenario='.length).trim().toLowerCase(); continue }
    if (a === '--nivel' && argv[i + 1]) { opts.nivel = argv[++i]; continue }
    if (a.startsWith('--nivel=')) { opts.nivel = a.slice('--nivel='.length); continue }
    if (a === '--json' && argv[i + 1]) { opts.json = argv[++i]; continue }
    if (a.startsWith('--json=')) { opts.json = a.slice('--json='.length); continue }
    if (a === '--timeout' && argv[i + 1]) { opts.timeoutMs = Number(argv[++i]) || opts.timeoutMs; continue }
    if (a === '--so-mobile') { opts.viewports = ['mobile']; continue }
    if (a === '--so-desktop') { opts.viewports = ['desktop']; continue }
  }
  if (!NIVEIS_VALIDOS.has(opts.nivel)) {
    throw new Error(`--nivel inválido: "${opts.nivel}" (use A1, A2 ou B1)`)
  }
  if (opts.cenario !== null && !CENARIOS_SUPORTADOS.includes(opts.cenario)) {
    throw new Error(`--cenario inválido: "${opts.cenario}" (suportados: ${CENARIOS_SUPORTADOS.join(', ')})`)
  }
  if (opts.url !== null && !/^https?:\/\//i.test(opts.url)) {
    throw new Error(`--url inválido: "${opts.url}" (use http:// ou https://)`)
  }
  if (opts.cenario === 'maeve') {
    if (!cidadeExplicita) opts.cidade = 'dublin'
    if (!npcExplicito) opts.npc = 'maeve'
  }
  return opts
}

/** Monta a URL final do jogo preservando caminho e query existentes em `--url`. */
export function montarUrlJogo(baseUrl, opts) {
  const u = new URL(baseUrl)
  u.searchParams.set('cidade', opts.cidade)
  u.searchParams.set('nivel', opts.nivel)
  if (!u.searchParams.has('semente')) u.searchParams.set('semente', '0')
  if (!u.searchParams.has('leve')) u.searchParams.set('leve', '1')
  return u.toString()
}

/** Verifica se um retângulo (DOMRect) está integralmente dentro do viewport visível. */
export function retanguloNoViewport(rect, viewport, toleranciaPx = 1) {
  if (!rect || !viewport) return false
  if (!(rect.width > 0 && rect.height > 0)) return false
  return rect.left >= -toleranciaPx
    && rect.top >= -toleranciaPx
    && rect.right <= viewport.largura + toleranciaPx
    && rect.bottom <= viewport.altura + toleranciaPx
}

/** Verifica se o painel deixa a cena/morador visível (folha de baixo no celular, lateral/compacto no desktop). */
export function cenaVisivelComPainel(painelRect, viewport, limiares = LIMIARES_UX) {
  if (!painelRect || !viewport) return false
  if (viewport.mobile) {
    return painelRect.top >= limiares.margemCenaMinPx
  }
  const margemTopo = painelRect.top
  const margemEsquerda = painelRect.left
  const margemDireita = viewport.largura - painelRect.right
  return margemTopo >= limiares.margemCenaMinPx
    || margemEsquerda >= limiares.margemCenaMinPx
    || margemDireita >= limiares.margemCenaMinPx
}

/** Resume a medição numérica de um painel (#dialogo ou #conversaLivre) sem depender do DOM. */
export function resumirMedicaoPainel(amostra, viewport, limiares = LIMIARES_UX) {
  const textos = (amostra?.textos ?? []).filter(t => Number.isFinite(t.fontSize) && t.fontSize > 0)
  const falas = textos.filter(t => t.fala)
  const alvos = (amostra?.alvos ?? []).filter(a => Number.isFinite(a.width) && Number.isFinite(a.height))

  const menorLeituraPx = textos.length ? arred1(Math.min(...textos.map(t => t.fontSize))) : 0
  const menorFalaPx = falas.length ? arred1(Math.min(...falas.map(t => t.fontSize))) : 0

  const textosAbaixoPiso = textos
    .filter(t => t.fontSize < limiares.leituraMinPx - 0.05)
    .map(t => ({ seletor: t.seletor, fontSize: arred1(t.fontSize), texto: t.texto ?? '' }))

  const falasAbaixoPiso = falas
    .filter(t => t.fontSize < limiares.falaMinPx - 0.05)
    .map(t => ({ seletor: t.seletor, fontSize: arred1(t.fontSize), texto: t.texto ?? '' }))

  const alvosAbaixoPiso = []
  let menorAlvoLarguraPx = Infinity
  let menorAlvoAlturaPx = Infinity
  for (const a of alvos) {
    if (a.height < menorAlvoAlturaPx) menorAlvoAlturaPx = a.height
    if (a.width < menorAlvoLarguraPx) menorAlvoLarguraPx = a.width
    const falhaAltura = a.height < limiares.alvoMinPx - 0.05
    const falhaLargura = a.width < limiares.alvoMinPx - 0.05
    if (falhaAltura || falhaLargura) {
      alvosAbaixoPiso.push({
        seletor: a.seletor,
        tag: a.tag,
        width: arred1(a.width),
        height: arred1(a.height),
      })
    }
  }

  const menorLargura = Number.isFinite(menorAlvoLarguraPx) ? arred1(menorAlvoLarguraPx) : 0
  const menorAltura = Number.isFinite(menorAlvoAlturaPx) ? arred1(menorAlvoAlturaPx) : 0
  const menorAlvoPx = alvos.length ? Math.min(menorLargura || menorAltura, menorAltura) : 0

  return {
    aberto: Boolean(amostra?.aberto),
    totalTextos: textos.length,
    totalFalas: falas.length,
    totalAlvos: alvos.length,
    menorLeituraPx,
    menorFalaPx,
    menorAlvoLarguraPx: menorLargura,
    menorAlvoAlturaPx: menorAltura,
    menorAlvoPx,
    textosAbaixoPiso,
    falasAbaixoPiso,
    alvosAbaixoPiso,
    subpaineisAbertos: amostra?.subpaineisAbertos ?? 0,
    maxSubpaineisObservados: amostra?.maxSubpaineisObservados ?? (amostra?.subpaineisAbertos ?? 0),
    maxCamposObservados: amostra?.maxCamposObservados ?? amostra?.campos ?? 0,
    maxMicsObservados: amostra?.maxMicsObservados ?? amostra?.mics ?? 0,
    campoDentroViewport: retanguloNoViewport(amostra?.campoRect, viewport) && amostra?.campoVisivel !== false,
    falaVisivel: amostra?.falaVisivel ?? false,
    respostasVisiveis: amostra?.respostasVisiveis ?? 0,
    respostasTotal: amostra?.respostasTotal ?? 0,
    focoAutomatico: amostra?.focoAutomatico ?? false,
    cenaVisivel: cenaVisivelComPainel(amostra?.painelRect, viewport, limiares),
    painelRect: amostra?.painelRect ?? null,
    campoRect: amostra?.campoRect ?? null,
  }
}

/** Formata a transcrição curta dos turnos de um cenário para saída de console legível. */
export function resumirTranscricaoCurta(cenario) {
  if (!cenario?.turnos?.length) return []
  return cenario.turnos.map((t, i) => {
    const origemTxt = t.origem === 'local'
      ? `local(${t.motivoLocal ?? '?'}${t.detalheLocal ? `:${t.detalheLocal}` : ''})`
      : String(t.origem ?? '?')
    const falasTxt = (t.falas ?? []).join(' / ').slice(0, 120)
    const sugTxt = (t.sugestoesVisiveis ?? []).map(s => s.slice(0, 40)).join(' | ')
    const entradaTxt = t.entrada ? ` | entrada="${t.entrada.slice(0, 80)}"` : ''
    const rodapeTxt = t.rodape ? ` | rodapé="${t.rodape}"` : ' | rodapé=""'
    const extras = []
    if (t.limiteLocal) extras.push('limite=true')
    if (t.perguntaPreservada) extras.push('preservada=true')
    if (typeof t.baloesJogador === 'number') extras.push(`baloesJogador=${t.baloesJogador}`)
    if (typeof t.turnoIdNovo === 'boolean') extras.push(`turnoNovo=${t.turnoIdNovo}`)
    if (typeof t.avisoSubstituido === 'boolean') extras.push(`avisoSubstituido=${t.avisoSubstituido}`)
    const extraTxt = extras.length ? ` | ${extras.join(' ')}` : ''
    return `  turno ${i + 1} (${t.etapa}) origem=${origemTxt}${entradaTxt} | NPC="${falasTxt}" | sugestões=[${sugTxt}]${rodapeTxt}${extraTxt}`
  })
}

/** Avalia todos os critérios objetivos da régua UX (e do cenário, quando presente) nos viewports medidos. */
export function avaliarInvariantesConversa(relatorio, limiares = LIMIARES_UX) {
  const detalhes = []
  const add = (viewportId, id, ok, detalhe) => {
    detalhes.push({ viewport: viewportId, id, ok: Boolean(ok), detalhe })
  }

  const temCenario = Boolean(relatorio?.cenario)

  for (const vp of relatorio?.viewports ?? []) {
    const id = vp.viewport?.id ?? 'desconhecido'
    if (vp.erro) add(id, 'percursoCompleto', false, vp.erro)

    if (!temCenario) {
      add(id, 'zeroPaineisNaEntrada', (vp.entrada?.paineisAbertos ?? -1) === 0, `paineisAbertos=${vp.entrada?.paineisAbertos ?? 'n/a'}`)
      add(id, 'zeroPaineisAoAndarPerto', (vp.pertoMorador?.paineisAbertos ?? -1) === 0, `paineisAbertos=${vp.pertoMorador?.paineisAbertos ?? 'n/a'}`)

      if (vp.cena) {
        add(id, 'cenaAberta', vp.cena.aberto === true, `aberto=${vp.cena.aberto}`)
        add(id, 'cenaPisoLeitura14px', vp.cena.menorLeituraPx >= limiares.leituraMinPx && vp.cena.textosAbaixoPiso.length === 0, `menor=${vp.cena.menorLeituraPx}px, violacoes=${vp.cena.textosAbaixoPiso.length}`)
        add(id, 'cenaPisoFala16px', vp.cena.menorFalaPx >= limiares.falaMinPx && vp.cena.falasAbaixoPiso.length === 0, `menor=${vp.cena.menorFalaPx}px, violacoes=${vp.cena.falasAbaixoPiso.length}`)
        add(id, 'cenaAlvos44px', vp.cena.totalAlvos > 0 && vp.cena.alvosAbaixoPiso.length === 0, `menor=${vp.cena.menorAlvoPx}px, violacoes=${vp.cena.alvosAbaixoPiso.length}`)
        add(id, 'cenaCampoNoViewport', vp.cena.campoDentroViewport === true, `campoRect=${JSON.stringify(vp.cena.campoRect)}`)
        add(id, 'cenaMoradorVisivel', vp.cena.cenaVisivel === true, `painelRect=${JSON.stringify(vp.cena.painelRect)}`)
        add(id, 'cenaMaxUmSubpainel', vp.cena.maxSubpaineisObservados <= limiares.maxSubpaineis, `maxSubpaineis=${vp.cena.maxSubpaineisObservados}`)
      } else {
        add(id, 'cenaAberta', false, 'medição da cena ausente')
      }
    }

    if (vp.conversaLivre) {
      add(id, 'livreAberta', vp.conversaLivre.aberto === true, `aberto=${vp.conversaLivre.aberto}`)
      add(id, 'livrePisoLeitura14px', vp.conversaLivre.menorLeituraPx >= limiares.leituraMinPx && vp.conversaLivre.textosAbaixoPiso.length === 0, `menor=${vp.conversaLivre.menorLeituraPx}px, violacoes=${vp.conversaLivre.textosAbaixoPiso.length}`)
      add(id, 'livrePisoFala16px', vp.conversaLivre.menorFalaPx >= limiares.falaMinPx && vp.conversaLivre.falasAbaixoPiso.length === 0, `menor=${vp.conversaLivre.menorFalaPx}px, violacoes=${vp.conversaLivre.falasAbaixoPiso.length}`)
      add(id, 'livreAlvos44px', vp.conversaLivre.totalAlvos > 0 && vp.conversaLivre.alvosAbaixoPiso.length === 0, `menor=${vp.conversaLivre.menorAlvoPx}px, violacoes=${vp.conversaLivre.alvosAbaixoPiso.length}`)
      add(id, 'livreMaxUmSubpainel', vp.conversaLivre.maxSubpaineisObservados <= limiares.maxSubpaineis, `maxSubpaineis=${vp.conversaLivre.maxSubpaineisObservados}`)
      add(id, 'livreCampoNoViewport', vp.conversaLivre.campoDentroViewport === true, `campoRect=${JSON.stringify(vp.conversaLivre.campoRect)}`)
      add(id, 'livreMoradorVisivel', vp.conversaLivre.cenaVisivel === true, `painelRect=${JSON.stringify(vp.conversaLivre.painelRect)}`)
    } else {
      add(id, 'livreAberta', false, 'medição da conversa livre ausente')
    }

    if (!temCenario && vp.escalaLetra) {
      const { padrao, grande, maior } = vp.escalaLetra
      add(
        id,
        'escalaLetra3Passos',
        padrao >= limiares.falaMinPx && grande > padrao && maior > grande,
        `padrao=${padrao}px, grande=${grande}px, maior=${maior}px`,
      )
    }

    for (const [nome, painel] of [['cena', temCenario ? null : vp.cena], ['livre', vp.conversaLivre]]) {
      if (!painel) continue
      add(id, nome + 'BarraUnica', painel.maxCamposObservados === 1 && painel.maxMicsObservados <= 1, `campos=${painel.maxCamposObservados}, mics=${painel.maxMicsObservados}`)
      add(id, nome + 'SemFocoAutomatico', !painel.focoAutomatico, `foco=${painel.focoAutomatico}`)
      add(id, nome + 'FalaVisivel', painel.falaVisivel, `falaVisivel=${painel.falaVisivel}`)
    }
    if (relatorio.nivel === 'A1' && vp.conversaLivre) {
      const { respostasTotal, respostasVisiveis } = vp.conversaLivre
      add(id, 'livreRespostasA1Visiveis', respostasTotal >= 2 && respostasTotal <= 3 && respostasVisiveis === respostasTotal, `visíveis=${respostasVisiveis}/${respostasTotal}`)
    }

    if (temCenario) {
      const cen = vp.cenario
      const turnos = cen?.turnos ?? []
      const abertura = turnos.find(t => t.etapa === 'abertura')
      const falha = turnos.find(t => t.etapa === 'falha-simulada')
      const retomada = turnos.find(t => t.etapa === 'retomada')
      add(id, 'cenarioTurnosRegistrados', Boolean(abertura && falha && retomada), `turnos=${turnos.map(t => t.etapa).join(',')}`)
      if (falha) {
        const motivoValido = MOTIVOS_LOCAIS_VALIDOS.has(falha.motivoLocal)
        const sugestoes = falha.sugestoesVisiveis ?? []
        const sugestoesNoAssunto = sugestoes.length >= 2
          && /book of kells|manuscript|monks?|beautiful|library|long room/i.test(sugestoes.join(' '))
          && !/my name is|i am from|i['’]m from/i.test(sugestoes.join(' '))
        const repetiuAbertura = (abertura?.falas ?? []).some(f => falha.falas?.includes(f))
        const rodapeHonesto = falha.motivoLocal === 'rede'
          ? /sem conexão|local|offline/i.test(falha.rodape ?? '')
          : !/sem conexão/i.test(falha.rodape ?? '') && Boolean((falha.rodape ?? '').trim())
        add(
          id,
          'cenarioFalhaIndicaLimite',
          falha.origem === 'local'
            && motivoValido
            && falha.limiteLocal === true
            && falha.perguntaPreservada === true
            && falha.controleRetomarVisivel === true
            && falha.baloesJogador === 1
            && !repetiuAbertura
            && falha.repetiuAbertura === false
            && sugestoesNoAssunto
            && falha.sugestoesSemApresentacaoGenerica === true
            && rodapeHonesto,
          `origem=${falha.origem}, motivo=${falha.motivoLocal}, limite=${falha.limiteLocal}, preservada=${falha.perguntaPreservada}, repetiu=${falha.repetiuAbertura}, semGenerica=${falha.sugestoesSemApresentacaoGenerica}, assunto=${sugestoesNoAssunto}, rodape="${falha.rodape ?? ''}"`,
        )
      }
      if (retomada) {
        const origemRetomadaOk = relatorio.urlRemota
          ? (retomada.origem === 'api' || (retomada.origem === 'local' && MOTIVOS_LOCAIS_VALIDOS.has(retomada.motivoLocal)))
          : retomada.origem === 'api'
        const repetiuAnterior = [...(abertura?.falas ?? []), ...(falha?.falas ?? [])].some(f => retomada.falas?.includes(f))
        add(
          id,
          'cenarioRetomadaSemDuplicar',
          retomada.baloesJogador === 1
            && retomada.turnoIdNovo === true
            && retomada.avisoSubstituido === true
            && !repetiuAnterior
            && origemRetomadaOk,
          `baloesJogador=${retomada.baloesJogador}, turnoIdNovo=${retomada.turnoIdNovo}, avisoSubstituido=${retomada.avisoSubstituido}, repetiu=${repetiuAnterior}, origem=${retomada.origem}`,
        )
      }
    }

    add(id, 'zeroErrosConsole', (vp.errosConsole?.length ?? 0) === 0, `${vp.errosConsole?.length ?? 0} erro(s)`)
  }

  const falhas = detalhes.filter(d => !d.ok).map(d => `[${d.viewport}] ${d.id}: ${d.detalhe}`)
  return {
    aprovado: detalhes.length > 0 && falhas.length === 0,
    totalInvariantes: detalhes.length,
    falhas,
    detalhes,
  }
}

function resolveExecutable() {
  try {
    const def = chromium.executablePath()
    if (def && existsSync(def)) return undefined
  } catch { /* fallback via PLAYWRIGHT_BROWSERS_PATH */ }
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (!dir || !existsSync(dir)) return undefined
  for (const name of readdirSync(dir).sort().reverse()) {
    const subs = name.startsWith('chromium_headless_shell-')
      ? ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell']
      : name.startsWith('chromium-')
        ? ['chrome-linux64/chrome', 'chrome-linux/chrome']
        : []
    for (const sub of subs) {
      const p = join(dir, name, sub)
      if (existsSync(p)) return p
    }
  }
  return undefined
}

function respostaTurnoSimulado(ped, over) {
  return {
    resultado: {
      turno: ped.turno,
      resposta: {
        fala: over.fala,
        sentido: over.sentido ?? 'conversa',
        entendeu: over.entendeu ?? true,
        reformulacao: [],
        correcao: [],
        ensino: [],
        sugestoes: over.sugestoes ?? [],
        lembrar: [],
        mencionadas: [],
        cumpridas: [],
        apelido: '',
        improvisos: [],
        assunto: 'Book of Kells',
        acao: 'nenhuma',
        item: '',
        resolveu: [],
      },
      evidencias: [],
      venda: null,
      metricas: {
        modelo: over.origem === 'local' ? 'local' : 'claude-opus-5-5',
        latenciaMs: 110,
        entrada: 120,
        saida: 85,
        cacheLeitura: 0,
        cacheEscrita: 0,
        custoUsd: over.origem === 'local' ? 0 : 0.01,
        origem: over.origem ?? 'api',
        ...(over.motivoLocal ? { motivoLocal: over.motivoLocal } : {}),
        ...(over.detalheLocal ? { detalheLocal: over.detalheLocal } : {}),
      },
      erros: { novos: [], acertou: [] },
      repetido: false,
    },
  }
}

function lerJsonReq(req) {
  return new Promise(ok => {
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => {
      try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch { ok({}) }
    })
    req.on('error', () => ok({}))
  })
}

function criarServidorDist(distDir, opts = {}) {
  const cenarioMaeve = opts.cenario === 'maeve'
  const estadoApi = { tentativasJogador: 0, turnosJogador: [] }

  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204)
      res.end()
      return
    }
    if (url.pathname.startsWith('/jogo/api/')) {
      const responder = (obj, status = 200) => {
        res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify(obj))
      }
      if (!cenarioMaeve) {
        // Endpoints de API não rodam no servidor estático local: devolve 200 {} para o cliente cair no motor local sem erro de console.
        return responder({})
      }
      const corpo = req.method === 'GET' ? {} : await lerJsonReq(req)
      if (url.pathname === '/jogo/api/conta/progresso/evidencias') {
        const aceitas = [...new Set((corpo.evidencias ?? []).map(e => e.tentativa).filter(Boolean))]
        return responder({ aceitas, repetidas: [] })
      }
      if (url.pathname.startsWith('/jogo/api/conta')) {
        return responder({ conta: 'c-auditoria-maeve', aparelhos: 1, identidadeAtiva: false })
      }
      if (url.pathname === '/jogo/api/conversa/turno') {
        const entrada = String(corpo.entrada ?? '').trim()
        if (!entrada) {
          return responder(respostaTurnoSimulado(corpo, {
            origem: 'api',
            fala: [
              { orig: 'Hi! Welcome to Trinity! Have you seen the Book of Kells yet?', rom: '', pt: 'Oi! Bem-vindo ao Trinity! Você já viu o Livro de Kells?' },
              { orig: 'The monks spent years illuminating every single page by hand.', rom: '', pt: 'Os monges passaram anos iluminando cada página à mão.' },
            ],
            sugestoes: [
              { orig: 'Yes, I love it!', rom: '', pt: 'Sim, eu adorei!' },
              { orig: 'What is the Book of Kells?', rom: '', pt: 'O que é o Livro de Kells?' },
              { orig: 'Who wrote the manuscript?', rom: '', pt: 'Quem escreveu o manuscrito?' },
            ],
          }))
        }
        estadoApi.tentativasJogador++
        estadoApi.turnosJogador.push(corpo.turno)
        if (estadoApi.tentativasJogador === 1) {
          // 1ª tentativa da pergunta da Maeve: simula falha de provedor (HTTP 200 origem local, zero erro de console).
          return responder(respostaTurnoSimulado(corpo, {
            origem: 'local',
            motivoLocal: 'provedor',
            detalheLocal: 'teto-diario',
            entendeu: false,
            sentido: 'algo que o modo local não entende',
            fala: [{ orig: 'Sorry, I’m a bit tied up right now. Catch me in a minute!', rom: '', pt: 'Desculpe, estou um pouco ocupada agora. Fala comigo daqui a pouco!' }],
            sugestoes: [
              { orig: 'My name is Caio.', rom: '', pt: 'Meu nome é Caio.' },
              { orig: 'I am from Brazil.', rom: '', pt: 'Eu sou do Brasil.' },
            ],
          }))
        }
        // Retomada: modelo ativo responde sobre os monges com origem 'api'.
        return responder(respostaTurnoSimulado(corpo, {
          origem: 'api',
          fala: [
            { orig: 'The monks worked in scriptoria for years using lapis lazuli and gold leaf.', rom: '', pt: 'Os monges trabalharam em scriptoria por anos usando lápis-lazúli e folha de ouro.' },
            { orig: 'They even drew little cats and mice in the margins when they got distracted!', rom: '', pt: 'Eles até desenhavam gatinhos e ratos nas margens quando se distraíam!' },
          ],
          sugestoes: [
            { orig: 'Did they use real gold?', rom: '', pt: 'Eles usavam ouro de verdade?' },
            { orig: 'Can we see the Long Room?', rom: '', pt: 'Podemos ver o Long Room?' },
          ],
        }))
      }
      return responder({})
    }
    if (!url.pathname.startsWith('/jogo/')) {
      res.writeHead(404)
      res.end()
      return
    }
    const relBruto = decodeURIComponent(url.pathname.slice('/jogo/'.length)) || 'index.html'
    const rel = normalize(relBruto).replace(/^\/+/, '')
    if (rel.startsWith('..')) {
      res.writeHead(400)
      res.end()
      return
    }
    const file = join(distDir, rel)
    if (!existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404)
      res.end()
      return
    }
    const stat = statSync(file)
    res.writeHead(200, {
      'content-type': MIME_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': String(stat.size),
      'cache-control': 'no-cache',
    })
    createReadStream(file).pipe(res)
  })

  return {
    server,
    zerarCenario() {
      estadoApi.tentativasJogador = 0
      estadoApi.turnosJogador.length = 0
    },
    iniciar() {
      return new Promise((ok, err) => {
        server.once('error', err)
        server.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${server.address().port}/jogo/`))
      })
    },
    fechar() {
      return new Promise(ok => server.close(() => ok()))
    },
  }
}

async function esperarFrames(page, n = 4) {
  await page.evaluate(qtd => new Promise(resolveFrames => {
    let i = 0
    const step = () => {
      if (++i >= qtd) resolveFrames()
      else requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }), n)
}

async function contarPaineisAbertos(page) {
  return page.evaluate(() => {
    const sels = ['#inicio', '#missao', '#dialogo', '#conversaLivre', '#ficha', '#guia', '#encomenda', '#descoberta', '#interior-painel']
    const abertos = []
    for (const sel of sels) {
      const el = document.querySelector(sel)
      if (!el || el.hidden) continue
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') continue
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) abertos.push(sel)
    }
    return { paineisAbertos: abertos.length, abertos }
  })
}

async function coletarAmostraPainel(page, raizSel, falaSel, campoSel) {
  return page.evaluate(({ rSel, fSel, cSel }) => {
    const raiz = document.querySelector(rSel)
    const visivel = el => {
      if (!el || el.hidden || el.closest('[hidden]')) return false
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') return false
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }
    if (!raiz || !visivel(raiz)) return { aberto: false, textos: [], alvos: [], subpaineisAbertos: 0, painelRect: null, campoRect: null }

    const desc = el => {
      const id = el.id ? `#${el.id}` : ''
      const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''
      return `${el.tagName.toLowerCase()}${id}${cls}`
    }

    const textos = []
    const vistos = new Set()
    const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) {
      const txt = (node.nodeValue || '').trim()
      if (!txt || !/[\p{L}\p{N}]/u.test(txt)) continue
      const el = node.parentElement
      if (!el || vistos.has(el) || !visivel(el)) continue
      vistos.add(el)
      const fs = parseFloat(getComputedStyle(el).fontSize)
      textos.push({
        seletor: desc(el),
        fontSize: fs,
        fala: Boolean(el.matches(fSel) || el.closest(fSel)),
        texto: txt.slice(0, 40),
      })
    }

    const alvos = []
    for (const el of raiz.querySelectorAll('button:not([disabled]), summary, a[href], input:not([type="hidden"])')) {
      if (!visivel(el)) continue
      const r = el.getBoundingClientRect()
      alvos.push({ seletor: desc(el), tag: el.tagName.toLowerCase(), width: r.width, height: r.height })
    }

    const subpaineis = [...raiz.querySelectorAll('[data-subpainel]')].filter(el => el !== raiz && visivel(el)).length
    const pRect = raiz.getBoundingClientRect()
    const campo = raiz.querySelector(cSel)
    const cRect = campo && visivel(campo) ? campo.getBoundingClientRect() : null
    // Um retângulo no viewport ainda pode estar recortado por um ancestral com overflow.
    const visivelIntegral = el => {
      if (!visivel(el)) return false
      const r = el.getBoundingClientRect()
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return false
      for (let pai = el.parentElement; pai && pai !== document.body; pai = pai.parentElement) {
        const cs = getComputedStyle(pai)
        const p = pai.getBoundingClientRect()
        if (cs.overflowX !== 'visible' && (r.left < p.left - 1 || r.right > p.right + 1)) return false
        if (cs.overflowY !== 'visible' && (r.top < p.top - 1 || r.bottom > p.bottom + 1)) return false
      }
      return true
    }
    const respostas = [...raiz.querySelectorAll('.escolha[data-c], .cl-chips [data-s]')].filter(visivel)
    const toObj = r => (r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null)

    return {
      aberto: true,
      textos,
      alvos,
      subpaineisAbertos: subpaineis,
      campos: [...raiz.querySelectorAll('input:not([type="hidden"]), textarea')].filter(visivel).length,
      mics: [...raiz.querySelectorAll('.mic, .cl-mic, .npc-ask-mic')].filter(visivel).length,
      campoVisivel: visivelIntegral(campo),
      falaVisivel: [...raiz.querySelectorAll(fSel)].some(visivelIntegral),
      respostasTotal: respostas.length,
      respostasVisiveis: respostas.filter(visivelIntegral).length,
      focoAutomatico: Boolean(campo && document.activeElement === campo),
      painelRect: toObj(pRect),
      campoRect: toObj(cRect),
    }
  }, { rSel: raizSel, fSel: falaSel, cSel: campoSel })
}

function combinarAmostraPainel(base, extra) {
  if (!extra?.aberto) return base
  return {
    ...base,
    textos: [...(base.textos ?? []), ...(extra.textos ?? [])],
    alvos: [...(base.alvos ?? []), ...(extra.alvos ?? [])],
    maxSubpaineisObservados: Math.max(base.maxSubpaineisObservados ?? base.subpaineisAbertos ?? 0, extra.subpaineisAbertos ?? 0),
    maxCamposObservados: Math.max(base.maxCamposObservados ?? base.campos ?? 0, extra.campos ?? 0),
    maxMicsObservados: Math.max(base.maxMicsObservados ?? base.mics ?? 0, extra.mics ?? 0),
    campoVisivel: base.campoVisivel !== false && extra.campoVisivel !== false,
    falaVisivel: Boolean(base.falaVisivel && extra.falaVisivel),
  }
}

async function lerEstadoTurnoMaeve(page) {
  return page.evaluate(() => {
    const raiz = document.querySelector('#conversaLivre')
    if (!raiz) return null
    const blocos = [...raiz.querySelectorAll('.cl-npc')]
    const ultimo = blocos.at(-1)
    const status = raiz.querySelector('.cl-status')
    const falas = ultimo ? [...ultimo.querySelectorAll('.cl-balao .cl-orig')].map(el => (el.textContent || '').trim()).filter(Boolean) : []
    const sugestoesVisiveis = [...raiz.querySelectorAll('.cl-chips:not([hidden]) [data-s] .cl-orig')]
      .map(el => (el.textContent || '').trim())
      .filter(Boolean)
    const retomar = ultimo?.querySelector('.cl-retomar')
    const visivel = el => {
      if (!el || el.hidden || el.closest('[hidden]')) return false
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') return false
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }
    return {
      totalBlocosNpc: blocos.length,
      baloesJogador: raiz.querySelectorAll('.cl-jogador').length,
      turnoId: ultimo?.dataset?.turno ?? '',
      origem: ultimo?.dataset?.origem ?? status?.dataset?.origem ?? '',
      motivoLocal: ultimo?.dataset?.motivoLocal ?? status?.dataset?.motivoLocal ?? null,
      detalheLocal: ultimo?.dataset?.detalheLocal ?? '',
      limiteLocal: ultimo?.dataset?.limiteLocal === 'true',
      totalLimitesNoDom: raiz.querySelectorAll('.cl-npc[data-limite-local="true"]').length,
      falas,
      sugestoesVisiveis,
      rodape: (status?.textContent || '').trim(),
      perguntaPreservada: retomar?.dataset?.perguntaPreservada ?? null,
      controleRetomarVisivel: Boolean(retomar && visivel(retomar) && visivel(retomar.querySelector('.cl-retomar-btn'))),
    }
  })
}

async function executarCenarioMaeve(page, vp, opts) {
  const npcId = opts.npc || 'maeve'
  const turnos = []
  const clicar = async sel => {
    await page.evaluate(seletor => {
      const el = document.querySelector(seletor)
      if (!(el instanceof HTMLElement) || el.closest('[hidden]') || el.matches(':disabled')
          || getComputedStyle(el).visibility === 'hidden' || !el.getClientRects().length) {
        throw new Error(`Controle não visível: ${seletor}`)
      }
      el.click()
    }, sel)
  }

  // Fecha o painel de previsão (#missao) caso a branch ainda o abra na entrada.
  await page.evaluate(() => {
    const m = document.querySelector('#missao')
    if (m && !m.hidden) {
      const btn = m.querySelector('[data-missao-action="close"], button.fechar')
      if (btn instanceof HTMLElement) btn.click()
      else m.hidden = true
    }
  })

  // Abre conversa livre com Maeve (ou --npc escolhido)
  await page.evaluate(idNpc => {
    const g = window.__fb?.game?.()
    if (g) g.state.conviteLivreAceito = idNpc
    else window.conversaLivre?.abrir?.(idNpc)
  }, npcId)
  await page.waitForFunction(() => Boolean(document.querySelector('#conversaLivre .cl-npc .cl-orig')), null, { timeout: 60_000, polling: 50 })
  await esperarFrames(page, 4)

  let amostraLivre = await coletarAmostraPainel(page, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input')
  const estadoAbertura = await lerEstadoTurnoMaeve(page)
  turnos.push({
    etapa: 'abertura',
    entrada: '',
    turnoId: estadoAbertura.turnoId,
    origem: estadoAbertura.origem,
    motivoLocal: estadoAbertura.motivoLocal,
    detalheLocal: estadoAbertura.detalheLocal,
    falas: estadoAbertura.falas,
    sugestoesVisiveis: estadoAbertura.sugestoesVisiveis,
    rodape: estadoAbertura.rodape,
  })

  // Em URL remota real (--url), intercepta apenas a 1ª tentativa do jogador para auditar o ciclo de limite + retomada sem poluir o servidor.
  let interceptarUmaVez = Boolean(opts.url)
  const handlerRotaRemota = async route => {
    if (!interceptarUmaVez) return route.continue()
    const body = route.request().postDataJSON?.() ?? {}
    if (!String(body.entrada ?? '').trim()) return route.continue()
    interceptarUmaVez = false
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(respostaTurnoSimulado(body, {
        origem: 'local',
        motivoLocal: 'provedor',
        detalheLocal: 'simulacao-auditoria',
        entendeu: false,
        sentido: 'algo que o modo local não entende',
        fala: [{ orig: 'Sorry, I’m a bit tied up right now. Catch me in a minute!', rom: '', pt: 'Desculpe, estou um pouco ocupada agora. Fala comigo daqui a pouco!' }],
        sugestoes: [
          { orig: 'My name is Caio.', rom: '', pt: 'Meu nome é Caio.' },
          { orig: 'I am from Brazil.', rom: '', pt: 'Eu sou do Brasil.' },
        ],
      })),
    })
  }
  if (opts.url) await page.route('**/jogo/api/conversa/turno', handlerRotaRemota)

  try {
    // 1) Envia pergunta da Maeve sob falha simulada
    await page.evaluate(texto => {
      const inp = document.querySelector('#conversaLivre form.cl-form input[name="t"]')
      if (!(inp instanceof HTMLInputElement)) throw new Error('Campo de entrada ausente')
      inp.value = texto
      inp.dispatchEvent(new Event('input', { bubbles: true }))
    }, PERGUNTA_CENARIO_MAEVE)
    await clicar('#conversaLivre form.cl-form button[type="submit"]')
    await page.waitForFunction(() => Boolean(document.querySelector('#conversaLivre .cl-npc[data-limite-local="true"]')), null, { timeout: 60_000, polling: 50 })
    await esperarFrames(page, 4)

    const amostraFalha = await coletarAmostraPainel(page, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input')
    amostraLivre = combinarAmostraPainel(amostraLivre, amostraFalha)
    const estadoFalha = await lerEstadoTurnoMaeve(page)
    const repetiuAbertura = estadoAbertura.falas.length > 0
      && estadoAbertura.falas.some(f => estadoFalha.falas.includes(f))
    const sugestoesSemApresentacaoGenerica = !/my name is|i am from|i['’]m from/i.test(estadoFalha.sugestoesVisiveis.join(' '))

    turnos.push({
      etapa: 'falha-simulada',
      entrada: PERGUNTA_CENARIO_MAEVE,
      turnoId: estadoFalha.turnoId,
      origem: estadoFalha.origem,
      motivoLocal: estadoFalha.motivoLocal,
      detalheLocal: estadoFalha.detalheLocal,
      limiteLocal: estadoFalha.limiteLocal,
      perguntaPreservada: estadoFalha.perguntaPreservada === PERGUNTA_CENARIO_MAEVE,
      controleRetomarVisivel: estadoFalha.controleRetomarVisivel,
      baloesJogador: estadoFalha.baloesJogador,
      repetiuAbertura,
      sugestoesSemApresentacaoGenerica,
      falas: estadoFalha.falas,
      sugestoesVisiveis: estadoFalha.sugestoesVisiveis,
      rodape: estadoFalha.rodape,
    })

    // 2) Aciona retomada explícita pelo botão "↻ Tentar novamente"
    const turnoFalha = estadoFalha.turnoId
    await clicar('#conversaLivre .cl-retomar-btn')
    await page.waitForFunction(tAnt => {
      const blocos = [...document.querySelectorAll('#conversaLivre .cl-npc')]
      const ult = blocos.at(-1)
      return Boolean(ult && ult.dataset.turno && ult.dataset.turno !== tAnt)
    }, turnoFalha, { timeout: 60_000, polling: 50 })
    await esperarFrames(page, 4)

    const amostraRetomada = await coletarAmostraPainel(page, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input')
    amostraLivre = combinarAmostraPainel(amostraLivre, amostraRetomada)
    const estadoRetomada = await lerEstadoTurnoMaeve(page)

    turnos.push({
      etapa: 'retomada',
      entrada: PERGUNTA_CENARIO_MAEVE,
      turnoIdAnterior: turnoFalha,
      turnoId: estadoRetomada.turnoId,
      turnoIdNovo: Boolean(estadoRetomada.turnoId && estadoRetomada.turnoId !== turnoFalha),
      origem: estadoRetomada.origem,
      motivoLocal: estadoRetomada.motivoLocal,
      detalheLocal: estadoRetomada.detalheLocal,
      baloesJogador: estadoRetomada.baloesJogador,
      avisoSubstituido: estadoRetomada.totalLimitesNoDom === 0,
      falas: estadoRetomada.falas,
      sugestoesVisiveis: estadoRetomada.sugestoesVisiveis,
      rodape: estadoRetomada.rodape,
    })

    // 3) Valida exclusividade de sub-painéis (<= 1 aberto por vez)
    const checarSub = async sel => {
      await clicar(sel)
      const nova = await coletarAmostraPainel(page, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input, .npc-ask-input, .cl-ap-form input')
      if (nova.subpaineisAbertos !== 1) throw new Error(`${sel}: ${nova.subpaineisAbertos} sub-painéis, esperado 1`)
      amostraLivre.maxSubpaineisObservados = Math.max(amostraLivre.maxSubpaineisObservados ?? amostraLivre.subpaineisAbertos, nova.subpaineisAbertos)
      amostraLivre.maxCamposObservados = Math.max(amostraLivre.maxCamposObservados ?? amostraLivre.campos, nova.campos)
      amostraLivre.maxMicsObservados = Math.max(amostraLivre.maxMicsObservados ?? amostraLivre.mics, nova.mics)
    }
    await checarSub('#conversaLivre .cl-ajuda-btn')
    const temCidade = await page.evaluate(() => Boolean(document.querySelector('#conversaLivre .cl-abrir-cidade')))
    if (temCidade) await checarSub('#conversaLivre .cl-abrir-cidade')
    await checarSub('#conversaLivre .cl-caderno-btn')

    await clicar('#conversaLivre .cl-fechar')
    await esperarFrames(page, 2)
  } finally {
    if (opts.url) await page.unroute('**/jogo/api/conversa/turno', handlerRotaRemota)
  }

  return {
    conversaLivre: resumirMedicaoPainel(amostraLivre, vp),
    cenario: { nome: opts.cenario, npc: npcId, turnos },
  }
}

async function medirViewport(browser, baseUrl, opts, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.largura, height: vp.altura },
    isMobile: vp.mobile,
    hasTouch: vp.hasTouch,
    deviceScaleFactor: vp.deviceScaleFactor,
  })
  const page = await context.newPage()
  const errosConsole = []
  const parcial = { viewport: vp, errosConsole }
  page.on('pageerror', err => errosConsole.push(`pageerror: ${err.message}`))
  page.on('console', msg => { if (msg.type() === 'error') errosConsole.push(`console: ${msg.text()}`) })

  try {
    const url = montarUrlJogo(baseUrl, opts)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: opts.timeoutMs })
    await page.waitForFunction(() => window.__fb?.transitionState?.()?.estado === 'pronto' && window.__fb.game()?.state.phase === 'explorar', null, { timeout: opts.timeoutMs, polling: 50 })
    await esperarFrames(page, 3)

    if (opts.cenario === 'maeve') {
      const resCenario = await executarCenarioMaeve(page, vp, opts)
      return { viewport: vp, ...resCenario, errosConsole }
    }

    // 1. Entrada limpa (0 painéis abertos)
    const entrada = await contarPaineisAbertos(page)
    parcial.entrada = entrada

    // 2. Andar perto de um morador (sem gesto do jogador -> 0 painéis abertos)
    const npcAlvo = await page.evaluate(npcPref => {
      const g = window.__fb?.game?.()
      if (!g) return null
      const npc = (npcPref ? g.city.npcs.find(n => n.id === npcPref) : null)
        ?? g.city.npcs.find(n => n.node && g.city.dialog?.[g.state.level]?.[n.node])
        ?? g.city.npcs[0]
      if (!npc) return null
      g.state.player.x = npc.at.x
      g.state.player.z = npc.at.z + 0.4
      g.state.target = null
      g.state.route = []
      g.state.activeNpcFocus = null
      return npc.id
    }, opts.npc)
    await esperarFrames(page, 3)
    const pertoMorador = await contarPaineisAbertos(page)
    parcial.pertoMorador = pertoMorador

    // 3. Abrir cena (#dialogo) pelo botão de convite (#acao)
    await page.waitForFunction(() => {
      const btn = document.querySelector('#acao')
      const convite = window.__fb?.game?.()?.state.convite
      if (!(btn instanceof HTMLElement) || btn.hidden || !convite || convite.livre) return false
      btn.click()
      return true
    }, null, { timeout: 60_000, polling: 50 })
    await page.waitForFunction(() => {
      const d = document.querySelector('#dialogo')
      return Boolean(d && !d.hidden)
    }, null, { timeout: 60_000, polling: 50 })
    await esperarFrames(page, 4)

    const amostraCena = await coletarAmostraPainel(page, '#dialogo', '.fala .de', 'form.livre input')
    const clicar = async sel => {
      await page.evaluate(seletor => {
        const el = document.querySelector(seletor)
        if (!(el instanceof HTMLElement) || el.closest('[hidden]') || el.matches(':disabled')
            || getComputedStyle(el).visibility === 'hidden' || !el.getClientRects().length) {
          throw new Error(`Controle não visível: ${seletor}`)
        }
        el.click()
      }, sel)
    }
    const checarSub = async (sel, amostra, raizSel, falaSel, campoSel, esperado = 1) => {
      await clicar(sel)
      const nova = await coletarAmostraPainel(page, raizSel, falaSel, campoSel)
      if (nova.subpaineisAbertos !== esperado) throw new Error(`${sel}: ${nova.subpaineisAbertos} sub-painéis, esperado ${esperado}`)
      amostra.maxSubpaineisObservados = Math.max(amostra.maxSubpaineisObservados ?? amostra.subpaineisAbertos, nova.subpaineisAbertos)
      amostra.maxCamposObservados = Math.max(amostra.maxCamposObservados ?? amostra.campos, nova.campos)
      amostra.maxMicsObservados = Math.max(amostra.maxMicsObservados ?? amostra.mics, nova.mics)
    }
    parcial.cena = resumirMedicaoPainel(amostraCena, vp)
    const checarCena = (sel, esperado) => checarSub(sel, amostraCena, '#dialogo', '.fala .de', 'form.livre input, .npc-ask-input', esperado)
    await checarCena('#dialogo [data-dialogo-mais]')
    await checarCena('#dialogo [data-abrir-subpainel="perguntar"]')
    await checarCena('#dialogo [data-fechar-subpainel]', 0)
    const cena = resumirMedicaoPainel(amostraCena, vp)
    parcial.cena = cena

    // Medir as 3 escalas de letra na fala da cena (padrao / grande / maior)
    const escalaLetra = await page.evaluate(() => {
      const medir = tam => {
        document.documentElement.setAttribute('data-letra', tam)
        const el = document.querySelector('#dialogo .fala .de')
        return el ? Math.round(parseFloat(getComputedStyle(el).fontSize) * 100) / 100 : 0
      }
      const res = { padrao: medir('padrao'), grande: medir('grande'), maior: medir('maior') }
      document.documentElement.setAttribute('data-letra', 'padrao')
      return res
    })
    parcial.escalaLetra = escalaLetra

    // Fecha a cena
    await clicar('#dialogo .dialogo-fechar')
    await esperarFrames(page, 4)

    // 4. Abrir conversa livre (.cl) via convite livre aceito (mesmo caminho do botão 💬)
    await page.evaluate(idNpc => {
      const g = window.__fb?.game?.()
      if (!g) return
      g.state.conviteLivreAceito = idNpc || 'hug'
    }, opts.npc || npcAlvo)
    await page.waitForFunction(() => Boolean(document.querySelector('#conversaLivre .cl-falas .cl-orig')), null, { timeout: 60_000, polling: 50 })
    await esperarFrames(page, 4)

    const amostraLivre = await coletarAmostraPainel(page, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input')
    parcial.conversaLivre = resumirMedicaoPainel(amostraLivre, vp)

    const checarLivre = sel => checarSub(sel, amostraLivre, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input, .npc-ask-input, .cl-ap-form input')
    await checarLivre('#conversaLivre .cl-ajuda-btn')
    await checarLivre('#conversaLivre .cl-abrir-cidade')
    await checarLivre('#conversaLivre .cl-caderno-btn')

    const conversaLivre = resumirMedicaoPainel(amostraLivre, vp)
    parcial.conversaLivre = conversaLivre

    await clicar('#conversaLivre .cl-fechar')
    await esperarFrames(page, 2)

    return { viewport: vp, entrada, pertoMorador, cena, conversaLivre, escalaLetra, errosConsole }
  } catch (err) {
    return { ...parcial, erro: String(err?.message ?? err) }
  } finally {
    await context.close()
  }
}

export async function executarAuditoriaConversa(opts = parseArgs()) {
  let servidor = null
  let baseUrl = opts.url
  if (!baseUrl) {
    const distDir = isAbsolute(opts.dist) ? opts.dist : resolve(ROOT, opts.dist)
    if (!existsSync(join(distDir, 'index.html'))) {
      throw new Error(`dist ausente em ${distDir}: rode npm run build antes`)
    }
    servidor = criarServidorDist(distDir, opts)
    baseUrl = await servidor.iniciar()
  }

  const browser = await chromium.launch({
    executablePath: resolveExecutable(),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })

  try {
    const viewports = []
    for (const vp of VIEWPORTS_CONVERSA) {
      if (!opts.viewports.includes(vp.id)) continue
      servidor?.zerarCenario()
      viewports.push(await medirViewport(browser, baseUrl, opts, vp))
    }
    const relatorio = {
      geradoEm: new Date().toISOString(),
      cidade: opts.cidade,
      npc: opts.npc,
      cenario: opts.cenario,
      urlRemota: Boolean(opts.url),
      nivel: opts.nivel,
      perfilGrafico: 'leve (WebGL por software; dimensões CSS inalteradas)',
      limiares: LIMIARES_UX,
      viewports,
    }
    relatorio.invariantes = avaliarInvariantesConversa(relatorio)
    if (opts.json) {
      const dest = isAbsolute(opts.json) ? opts.json : resolve(ROOT, opts.json)
      mkdirSync(dirname(dest), { recursive: true })
      writeFileSync(dest, JSON.stringify(relatorio, null, 2) + '\n')
    }
    return relatorio
  } finally {
    await browser.close()
    if (servidor) await servidor.fechar()
  }
}

const ehPrincipal = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href
if (ehPrincipal) {
  executarAuditoriaConversa()
    .then(rel => {
      for (const vp of rel.viewports) {
        const cab = rel.cenario
          ? `[${vp.viewport.id} ${vp.viewport.largura}×${vp.viewport.altura}] cenário=${rel.cenario} (${rel.cidade}/${rel.npc ?? 'maeve'}) erros=${vp.errosConsole.length}`
          : `[${vp.viewport.id} ${vp.viewport.largura}×${vp.viewport.altura}] entrada=${vp.entrada?.paineisAbertos ?? 'n/a'} perto=${vp.pertoMorador?.paineisAbertos ?? 'n/a'} erros=${vp.errosConsole.length}`
        console.log(cab)
        for (const [nome, p] of [['cena', vp.cena], ['livre', vp.conversaLivre]]) {
          if (p) console.log(`  ${nome}: leitura=${p.menorLeituraPx}px fala=${p.menorFalaPx}px alvo=${p.menorAlvoPx}px sub=${p.maxSubpaineisObservados} campos=${p.maxCamposObservados} mics=${p.maxMicsObservados} campoVisível=${p.campoDentroViewport} falaVisível=${p.falaVisivel} respostas=${p.respostasVisiveis}/${p.respostasTotal} margemCena=${p.cenaVisivel}`)
        }
        if (vp.escalaLetra) console.log('  escalas:', vp.escalaLetra)
        for (const linha of resumirTranscricaoCurta(vp.cenario)) console.log(linha)
        if (vp.erro) console.error(vp.erro)
      }
      if (!rel.invariantes.aprovado) {
        console.error('Falhas na régua UX:\n- ' + rel.invariantes.falhas.join('\n- '))
        process.exit(1)
      }
      console.log(`OK: ${rel.invariantes.totalInvariantes} invariantes aprovados (sem capturas de tela).`)
    })
    .catch(err => {
      console.error(err?.stack || String(err))
      process.exit(1)
    })
}
