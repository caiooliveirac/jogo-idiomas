// Painel da conversa livre: a fala livre é a interação principal. Cada fala do morador vem em três camadas
// (original, romanização, português) que o jogador oculta à vontade; ajudas só sob "me ajuda a responder" (seis
// ajudas distintas + ensaio privado) e no botão "Traduzir" junto ao campo (ui/conversa-livre-ajudas.ts, #724).
// O aparelho só manda o turno; quem responde e guarda a memória é o servidor (conta). Sem rede, o modo local
// do motor continua a conversa e a partida é juntada à conta na próxima vez.
import { rtlAttr } from './direcao-texto.ts'
import type { AjudasDoTurno, Ficha, Fala, PedidoTurno, ResultadoTurno } from '../core/conversa/tipos.ts'
import { acharItens } from '../core/conversa/motor.ts'
import { processarTurno } from '../core/conversa/turno.ts'
import type { Conta } from './conta.ts'
import type { Percurso } from '../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../core/curriculo.ts'
import type { Level } from '../core/types.ts'
import { esc } from './vocab.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { ehLatino } from '../core/conversa/escrita.ts'
import type { NpcAnswer, SuggestedQuestion } from '../core/conhecimento.ts'
import { fabricaDoNavegador, ligarVozEm, renderVozHtml, type EntradaVoz, type FabricaReconhecedor, type IdiomaVoz } from './voz-entrada.ts'
import { avisoSemVoz, type VozNpc } from './voz-npc.ts'
import { renderNpcAskHtml, type NavigateTarget, type NpcAskView } from './guia.ts'
import { highlightOf, type GuideHighlight, type GuideHighlightOpts } from './guia-destaque.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { gravarDadoLocal, valorValido, type PonteDadosLocais } from './dados-locais.ts'
import {
  analisarRascunho, criarAjudasConversa, criarClienteAssistente, criarTocadorAssistente, lembrancasDoRegistro,
  registradorAjudas, renderAjudasHtml, renderBotaoTraduzirHtml, type AcaoAjuda, type TomUI, type DepsAjudas,
} from './conversa-livre-ajudas.ts'

const CHAVE_CAMADAS = 'jogo-idiomas:camadas' as const
const CHAVE_CONTINUA = 'jogo-idiomas:conversa-continua' as const
/** Tempo máximo de espera do servidor (#657): sem internet, a conversa cai no motor local em vez de travar. */
export const TIMEOUT_CONVERSA_MS = 5000

export interface Camadas { orig: boolean; rom: boolean; pt: boolean }

export interface DepsConversaLivre {
  fichas: Record<string, Ficha>
  percurso: Percurso
  itens: readonly ItemCurriculo[]
  nivel(): Level
  hora(): number
  tJogo(): number
  dinheiro(): number
  missao(npc: string): string
  /** Enredo do morador com este jogador (core/conversa/enredo.ts) e os objetivos que a cidade declara para ele. */
  enredo?(npc: string): string
  assuntos?(npc: string): string[]
  revisar(lang: string): string[]
  /**
   * Aplica no jogo (vocab, elo, itens, cena que a conversa fechou) e persiste o save local. Recebe o que o
   * jogador disse e por onde; pode devolver uma linha para mostrar na conversa ("a cena aconteceu").
   */
  aoResultado(r: ResultadoTurno, ficha: Ficha, turno: { entrada: string; canal: 'escrita' | 'fala' }): string | void
  aoFechar(): void
  /** A conta no aparelho (ui/conta.ts): espelho da partida, fila de envio e sincronia. */
  conta: Conta
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'>
  fetch?: typeof fetch
  /** Base da API (padrão: a do ambiente, `/jogo/api` na web; o app Apple pode injetar outra). */
  apiBase?: string
  /** Espera máxima de cada chamada ao servidor; estourou, segue local. Padrão `TIMEOUT_CONVERSA_MS`. */
  timeoutMs?: number
  /** Diz se o aparelho está sem rede (padrão: `navigator.onLine === false`, só com o fetch do navegador). */
  semRede?(): boolean
  /** Ponte de espelho nativo (teste); padrão: a do WKWebView, se houver. */
  ponteDados?: PonteDadosLocais | null
  /** reconhecimento de voz do navegador (padrão) ou fábrica de teste; `null` desliga o 🎤 */
  fabricaVoz?: FabricaReconhecedor | null
  /** para o áudio do jogo antes de abrir o microfone */
  pararAudio?(): void
  /** Voz de nativo dos moradores (ui/voz-npc.ts, áudio gerado no servidor). Sem ela a conversa é só texto. */
  voz?: VozNpc
  /** Opção de teste: mostra, por turno, os tempos do modelo, da voz e do corte (em ms). */
  medir?: boolean
  /**
   * Base canônica da cidade (#612): quando devolve algo, a conversa ganha o bloco retrátil
   * "💬 Perguntar sobre a cidade" com perguntas canônicas, limites e encaminhamentos do morador.
   */
  conhecimento?(npc: string): ConsultaCidade | null
}

/** Ligação da conversa livre com o motor determinístico de conhecimento (sem rede, sem modelo). */
export interface ConsultaCidade {
  /** perfil exibido (nome, jeito, ofício, limites) */
  perfil: Pick<NpcAskView, 'npcName' | 'npcTone' | 'npcProfession' | 'npcLimits'>
  sugestoes(): readonly SuggestedQuestion[]
  perguntar(q: string): NpcAnswer
  irPara?(alvo: NavigateTarget): void
  abrirGuia?(q: string): void
  destacar?(h: GuideHighlight, opts: GuideHighlightOpts): void
}

/** Formulário da conversa livre: campo, 🌐 Traduzir, 🎤 (idioma da cidade ou PT) e enviar. Função pura. */
export function renderClFormHtml(lang: string, voz: { suportado: boolean; idioma: IdiomaVoz } = { suportado: true, idioma: 'alvo' }): string {
  return `<form class="cl-form"><input name="t" autocomplete="off" maxlength="300" placeholder="${placeholderDe(lang)}" lang="${esc(lang)}"${rtlAttr(lang)}>
        ${renderBotaoTraduzirHtml()}
        ${renderVozHtml({ prefixo: 'cl', lang, idioma: voz.idioma, suportado: voz.suportado })}
        <button type="submit" class="alvo-toque" aria-label="enviar">➤</button></form>`
}

/** Bloco retrátil "💬 Perguntar sobre a cidade" (mesma UI do diálogo clássico). Função pura. */
export function renderPerguntarCidadeHtml(view: NpcAskView, aberto = false): string {
  return `<details class="cl-perguntar"${aberto ? ' open' : ''}>
        <summary class="alvo-toque">💬 Perguntar sobre a cidade</summary>
        <div class="cl-perguntar-corpo">${renderNpcAskHtml(view)}</div>
      </details>`
}

const novoTurno = () => `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function renderFala(f: Fala, c: Camadas, lang: string): string {
  return `<span class="cl-orig" lang="${esc(lang)}"${rtlAttr(lang)}${c.orig ? '' : ' hidden'}>${esc(f.orig)}</span>`
    + (f.rom ? `<span class="cl-rom"${c.rom ? '' : ' hidden'}>${esc(f.rom)}</span>` : '')
    + `<span class="cl-pt"${c.pt ? '' : ' hidden'}>${esc(f.pt)}</span>`
}

/** Camadas que começam visíveis: A1 vê tudo; A2+ só o original (o resto a um toque). */
export const camadasPadrao = (nivel: Level): Camadas => (nivel === 'A1' ? { orig: true, rom: true, pt: true } : { orig: true, rom: false, pt: false })

/** Rótulos e voz por idioma. Alfabeto latino (de, fr, en) não tem camada de romanização. */
const ROTULO_ORIG: Record<string, string> = { ja: 'あ', zh: '汉', arz: 'ع', ar: 'ع', de: 'DE', fr: 'FR', en: 'EN' }
const ROMANIZACAO_UI: Record<string, string> = { ja: 'romaji', zh: 'pinyin' }
const PLACEHOLDER: Record<string, string> = { ja: 'japonês, romaji', zh: 'mandarim, pinyin', arz: 'árabe egípcio, transliteração', ar: 'árabe, transliteração', de: 'alemão', fr: 'francês', en: 'inglês' }
const VOZ: Record<string, string> = { ja: 'ja-JP', zh: 'zh-CN', arz: 'ar-EG', ar: 'ar-SA', de: 'de-DE', fr: 'fr-FR', en: 'en-IE' }
export const temRomanizacao = (lang: string) => !ehLatino(lang)
export const vozDe = (lang: string) => VOZ[lang] ?? 'ar-EG'
export const placeholderDe = (lang: string) => `Escreva em ${PLACEHOLDER[lang] ?? 'outro idioma'} ou português…`

export function criarConversaLivre(d: DepsConversaLivre) {
  // Em modo privado/sem armazenamento o motor continua jogável nesta sessão.
  const st = d.armazenamento ?? (() => {
    try { return localStorage } catch { return { getItem: () => null, setItem: () => {} } }
  })()
  const API = (d.apiBase ?? lerAmbienteApp().apiBase).replace(/\/+$/, '')
  const timeoutMs = d.timeoutMs ?? TIMEOUT_CONVERSA_MS
  // Short-circuit offline só com o fetch do navegador: testes que injetam `d.fetch` seguem como antes.
  const semRede = d.semRede ?? (() => !d.fetch && typeof navigator !== 'undefined' && navigator.onLine === false)
  const fetchBase = d.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  /** fetch com tempo máximo: aborta e rejeita, quem chama cai no modo local. */
  const f: typeof fetch = (url, init) => {
    if (semRede()) return Promise.reject(new Error('sem rede'))
    if (!(timeoutMs > 0) || typeof AbortController === 'undefined') return fetchBase(url, init)
    const ctl = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const limite = new Promise<never>((_, rej) => { timer = setTimeout(() => { ctl.abort(); rej(new Error('tempo esgotado')) }, timeoutMs) })
    return Promise.race([fetchBase(url, { ...init, signal: ctl.signal }), limite]).finally(() => clearTimeout(timer))
  }
  const ponte = d.ponteDados
  const gravar = (chave: typeof CHAVE_CAMADAS | typeof CHAVE_CONTINUA, valor: string) =>
    (ponte === undefined ? gravarDadoLocal(st, chave, valor) : gravarDadoLocal(st, chave, valor, ponte))
  const conta = d.conta
  const lerCamadasSalvas = () => { try { const raw = st.getItem(CHAVE_CAMADAS); return valorValido(CHAVE_CAMADAS, raw) ? JSON.parse(raw) as Camadas : null } catch { return null } }
  let camadas: Camadas = lerCamadasSalvas() ?? camadasPadrao(d.nivel())

  /** Liga o aparelho à conta: manda o que foi feito sem rede e recebe o espelho da conta. */
  const conectar = () => conta.conectar()

  async function turno(ped: PedidoTurno): Promise<ResultadoTurno> {
    try {
      if (semRede()) throw new Error('sem rede')
      // Houve turno sem rede: antes do próximo, a memória do morador feita aqui sobe para a conta.
      if ((!conta.contaId() || conta.temPartidaParaSubir() || conta.erroSinc()) && !await conectar()) throw new Error('conta indisponível')
      // Mesmo id de turno em nova tentativa: o servidor devolve o mesmo resultado (um só registro).
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await f(`${API}/conversa/turno`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-jogo-conta': conta.contaId() }, redirect: 'error', body: JSON.stringify(ped) }).catch(() => null)
        if (r?.status === 401) { if (!await conectar()) break; continue }
        if (r?.ok) {
          const b = await r.json() as { resultado: ResultadoTurno }
          // A conta já guardou o turno; o aparelho atualiza o espelho (índice e livro) para o Caderno ver na hora.
          // O primeiro HTTP pode ter chegado à conta e perdido a resposta. O espelho deduplica por evidência.
          conta.espelhar(b.resultado.evidencias)
          return b.resultado
        }
      }
    } catch { /* cai no local */ }
    // Sem servidor: conversa local na partida do aparelho; as evidências entram na fila de envio e as relações
    // se juntam à conta na próxima conexão.
    conta.inicioTurnoLocal()
    try {
      const res = await processarTurno(conta.partida(), ped, { fichas: d.fichas, percurso: d.percurso, itens: d.itens, agora: Date.now(), modelo: async () => null })
      conta.enfileirar(res.evidencias)
      conta.salvar()
      return res
    } finally { conta.fimTurnoLocal() }
  }

  /** O mesmo controlador usado pelo chat montado e pelo aceite sem navegador. */
  function criarAjudas(opcoes: Omit<DepsAjudas, 'pedir' | 'registro' | 'nivel' | 'itensDaForma'>) {
    const cliente = criarClienteAssistente({ fetch: f, api: API })
    return criarAjudasConversa({
      ...opcoes, nivel: d.nivel, itensDaForma: texto => acharItens(opcoes.ficha.lang, d.itens, texto),
      pedir: p => cliente.pedir(p), registro: registradorAjudas(conta),
    })
  }

  let el: HTMLElement | null = null
  let aberta = false
  const fabricaVoz = d.fabricaVoz === undefined ? fabricaDoNavegador() : d.fabricaVoz
  const vozEstado: { idioma: IdiomaVoz } = { idioma: 'alvo' }
  const vozCidade: { idioma: IdiomaVoz } = { idioma: 'alvo' }

  function montar(ficha: Ficha) {
    el?.remove()
    el = document.createElement('section')
    el.id = 'conversaLivre'
    el.className = 'cl'
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-label', `Conversa com ${ficha.nome}`)
    el.innerHTML = `<header><b>${esc(ficha.nome)}</b>
        <div class="cl-camadas" role="group" aria-label="mostrar">
          <button type="button" data-cam="orig" aria-pressed="${camadas.orig}">${ROTULO_ORIG[ficha.lang] ?? 'あ'} original</button>
          ${temRomanizacao(ficha.lang) ? `<button type="button" data-cam="rom" aria-pressed="${camadas.rom}">Aa ${ROMANIZACAO_UI[ficha.lang] ?? 'romanização'}</button>` : ''}
          <button type="button" data-cam="pt" aria-pressed="${camadas.pt}">PT tradução</button>
        </div>
        ${d.voz && fabricaVoz ? '<button type="button" class="cl-continua" aria-pressed="false" aria-label="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho" title="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho">🎧</button>' : ''}
        <button type="button" class="cl-caderno-btn" aria-label="Caderno: o que aprendi, viagem e prova, outro aparelho">📒</button>
        <button type="button" class="cl-fechar" aria-label="Sair da conversa (Esc)">✕</button></header>
      <div class="cl-caderno" hidden></div>
      <div class="cl-falas" aria-live="polite"></div>
      <div class="cl-ajudas" hidden></div>
      <div class="cl-ajuda"><button type="button" class="cl-ajuda-btn alvo-toque" aria-expanded="false">💡 Me ajuda a responder</button></div>
      ${renderClFormHtml(ficha.lang, { suportado: Boolean(fabricaVoz), idioma: vozEstado.idioma })}
      <p class="cl-status" role="status"></p>
      <div class="cl-cidade" hidden></div>`
    document.body.append(el)
    return el
  }

  async function abrir(npc: string) {
    const ficha = d.fichas[npc]
    if (!ficha || aberta) return false
    aberta = true
    camadas = lerCamadasSalvas() ?? camadas
    void conectar()
    const raiz = montar(ficha)
    const vv = typeof visualViewport === 'undefined' ? null : visualViewport
    const ajustarViewport = () => {
      if (!vv) return
      raiz.style.setProperty('--cl-altura', `${Math.round(vv.height)}px`)
      raiz.style.setProperty('--cl-topo', `${Math.round(vv.offsetTop)}px`)
    }
    ajustarViewport()
    vv?.addEventListener('resize', ajustarViewport)
    vv?.addEventListener('scroll', ajustarViewport)
    const falas = raiz.querySelector('.cl-falas') as HTMLElement
    const status = raiz.querySelector('.cl-status') as HTMLElement
    const input = raiz.querySelector('form.cl-form input') as HTMLInputElement
    const formEl = raiz.querySelector<HTMLFormElement>('form.cl-form')!
    let sugestoes: Fala[] = []
    let ocupado = false
    /** Contexto das ajudas: a última fala do morador e o histórico curto desta conversa. */
    const conversaId = `c-${ficha.id}-${Date.now().toString(36)}`
    let ultimaFala: Fala | null = null
    const historico: { quem: 'jogador' | 'npc'; texto: string }[] = []

    const aplicarCamadas = () => {
      raiz.querySelectorAll<HTMLElement>('.cl-orig').forEach(e => { e.hidden = !camadas.orig })
      raiz.querySelectorAll<HTMLElement>('.cl-rom').forEach(e => { e.hidden = !camadas.rom })
      raiz.querySelectorAll<HTMLElement>('.cl-pt').forEach(e => { e.hidden = !camadas.pt })
      raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.setAttribute('aria-pressed', String(camadas[b.dataset.cam as keyof Camadas])))
    }
    raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.onclick = () => {
      const k = b.dataset.cam as keyof Camadas
      camadas = { ...camadas, [k]: !camadas[k] }
      if (!camadas.orig && !(camadas.rom && temRomanizacao(ficha.lang)) && !camadas.pt) camadas.orig = true
      gravar(CHAVE_CAMADAS, JSON.stringify(camadas))
      aplicarCamadas()
    })

    // Voz do morador: o áudio de cada fala do turno vem do servidor (a mesma legenda, voz de nativo).
    const voz = d.voz
    const urlVoz = (turno: string, i: number) => `${API}/conversa/voz?cidade=${encodeURIComponent(ficha.cidade)}&npc=${encodeURIComponent(ficha.id)}&turno=${encodeURIComponent(turno)}&i=${i}`
    const ritmo = () => (d.nivel() === 'A1' ? 0.9 : 1)
    const continuaSalva = (() => { try { const raw = st.getItem(CHAVE_CONTINUA); return valorValido(CHAVE_CONTINUA, raw) && raw === '1' } catch { return false } })()
    let continua = continuaSalva
    let vozFalaCtrl: EntradaVoz | null = null
    const medida = (texto: string) => { const p = document.createElement('p'); p.className = 'cl-medida'; p.textContent = texto; falas.append(p); falas.scrollTop = falas.scrollHeight }
    /** Toca as falas pedidas do turno. `enviadoEm`: quando o jogador enviou (para medir do envio ao som). */
    const ouvir = (r: ResultadoTurno, indices: number[], enviadoEm?: number) => {
      if (!voz || r.metricas.origem === 'local') return
      void voz.falar(indices.map(i => urlVoz(r.turno, i)), {
        ritmo: ritmo(),
        aoComecar: m => {
          if (!d.medir) return
          medida(`⏱ modelo ${Math.round(r.metricas.latenciaMs)} ms · voz no servidor ${m.servidorMs ?? '?'} ms (${m.origem}) · áudio no aparelho ${Math.round(m.recebidoMs)} ms · tocando ${Math.round(m.tocandoMs)} ms depois do texto${enviadoEm !== undefined ? ` · do envio ao som ${Math.round(performance.now() - enviadoEm)} ms` : ''}`)
        },
        aoAcabar: inteira => {
          const aviso = avisoSemVoz(voz.indisponivel())
          if (aviso && !status.textContent) status.textContent = aviso
          // Conversa contínua: quando o morador termina de falar, o microfone abre sozinho.
          if (inteira && continua && aberta && !ocupado && !ajudas.estado().painel && !ajudas.estado().tradutor.aberto) vozFalaCtrl?.iniciar()
        },
      })
    }

    const mostrar = (r: ResultadoTurno, entrada = '', falado = false, enviadoEm?: number) => {
      const rp = r.resposta
      const bloco = document.createElement('div')
      bloco.className = 'cl-npc'
      bloco.innerHTML = rp.fala.map(x => `<p class="cl-balao"><button type="button" class="cl-ouvir" aria-label="ouvir">🔊</button>${renderFala(x, camadas, ficha.lang)}</p>`).join('')
        + rp.reformulacao.map(x => `<p class="cl-reform" title="forma natural do que você disse">↺ ${renderFala(x, camadas, ficha.lang)}</p>`).join('')
        + rp.correcao.map(c => `<p class="cl-correcao">✎ <s>${esc(c.disse)}</s> → ${renderFala(c.natural, { ...camadas, orig: true }, ficha.lang)}<small>${esc(c.porque)}</small></p>`).join('')
        + r.erros.acertou.map(e => `<p class="cl-evento">✓ acertou sozinho: ${esc(e.natural.orig)}</p>`).join('')
        + rp.ensino.map(x => `<p class="cl-ensino">📘 ${renderFala(x, camadas, ficha.lang)}${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</p>`).join('')
        + (r.venda ? `<p class="cl-evento">🍡 ${esc(r.venda.pt)} na bolsa (−${r.venda.preco})</p>` : '')
      bloco.querySelectorAll<HTMLButtonElement>('.cl-ouvir').forEach((b, i) => b.onclick = () => { voz?.destravar(); ouvir(r, [i]) })
      falas.append(bloco)
      falas.scrollTop = falas.scrollHeight
      if (camadas.orig) ouvir(r, rp.fala.map((_, i) => i), enviadoEm)
      sugestoes = rp.sugestoes
      if (rp.fala.length) {
        const sep = ehLatino(ficha.lang) ? ' ' : ''
        ultimaFala = { orig: rp.fala.map(x => x.orig).join(sep), rom: rp.fala.map(x => x.rom).filter(Boolean).join(' '), pt: rp.fala.map(x => x.pt).join(' ') }
        historico.push({ quem: 'npc', texto: ultimaFala.orig })
        if (historico.length > 8) historico.splice(0, historico.length - 8)
      }
      status.textContent = r.metricas.origem === 'local' ? 'sem conexão: conversa local (fica guardada)' : ''
      const aviso = d.aoResultado(r, ficha, { entrada, canal: falado ? 'fala' : 'escrita' })
      if (aviso) { const p = document.createElement('p'); p.className = 'cl-evento'; p.textContent = aviso; bloco.append(p); falas.scrollTop = falas.scrollHeight }
      if (rp.acao === 'despedir') status.textContent = 'a conversa terminou (pode continuar se quiser)'
    }

    // Modalidade real do turno: a frase que o 🎤 transcreveu foi falada; a digitada, escrita.
    let veioDaVoz = false
    /** `concl`: o que as ajudas deixaram neste turno (id do turno, exposições e intenções consultadas). */
    const pedido = (entrada: string, falado = false, concl?: { turno: string; ajudasDoTurno?: AjudasDoTurno }): PedidoTurno => ({
      turno: concl?.turno ?? novoTurno(), cidade: ficha.cidade, npc: ficha.id, entrada, nivel: d.nivel(), hora: d.hora(), tJogo: d.tJogo(),
      dinheiro: d.dinheiro(), missao: d.missao(ficha.id), revisar: d.revisar(ficha.lang),
      camadas: { rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }, sugestoesMostradas: sugestoesExpostas(concl?.ajudasDoTurno),
      ...(falado ? { canal: 'fala' as const } : {}),
      ...(concl?.ajudasDoTurno ? { ajudasDoTurno: concl.ajudasDoTurno } : {}),
      enredo: d.enredo?.(ficha.id) ?? '', assuntos: d.assuntos?.(ficha.id) ?? [],
      // Som ligado: o servidor já adianta o áudio das falas enquanto a resposta viaja.
      ...(voz && !voz.mudo() && camadas.orig ? { voz: true } : {}),
    })

    /** Sugestões do morador que alguma ajuda pôs à vista neste turno (o servidor trata como apoio, não autonomia). */
    const sugestoesExpostas = (a?: AjudasDoTurno): Fala[] => !a?.exposicoes.length ? [] : sugestoes.filter(sg =>
      a.exposicoes.some(e => e.texto.length >= 2 && (sg.orig.includes(e.texto) || e.texto.includes(sg.orig))))

    // 💡 Me ajuda a responder + 🌐 Traduzir: estado sem DOM no controlador; aqui só desenho e eventos.
    const cliente = criarClienteAssistente({ fetch: f, api: API })
    const tocador = criarTocadorAssistente({
      buscar: (texto, finalidade) => cliente.voz(texto, finalidade, { cidade: ficha.cidade, npc: ficha.id, lang: ficha.lang }),
      antesDeTocar: () => { voz?.destravar(); voz?.parar() },
    })
    const ajudasEl = raiz.querySelector('.cl-ajudas') as HTMLElement
    const btnAjuda = raiz.querySelector<HTMLButtonElement>('.cl-ajuda-btn')!
    const btnTraduzir = raiz.querySelector<HTMLButtonElement>('.cl-traduzir')
    let chaveDestaque = ''
    const desenharAjudas = () => {
      const e = ajudas.estado()
      const html = renderAjudasHtml(e, { lang: ficha.lang, nome: ficha.nome, rascunho: input.value })
      ajudasEl.innerHTML = html
      ajudasEl.hidden = !html
      btnAjuda.setAttribute('aria-expanded', String(e.painel))
      btnTraduzir?.setAttribute('aria-expanded', String(e.tradutor.aberto))
      const a = analisarRascunho(input.value, ficha.lang)
      chaveDestaque = `${a.estado}|${a.destaque}`
    }
    const ajudas = criarAjudas({
      ficha, campo: input,
      contexto: () => ({
        conversa: conversaId, ultimaFala, historico: historico.slice(-8), sugestoes,
        ...(d.missao(ficha.id) ? { missao: d.missao(ficha.id) } : {}),
        lembrancas: lembrancasDoRegistro(conta.partida().registro.evidencias, ficha.lang, id => d.fichas[id]?.nome),
      }),
      // Só um toque explícito em "Enviar" chega aqui: o ensaio e a prévia nunca dão o turno ao morador sozinhos.
      enviar: texto => { input.value = texto; formEl.requestSubmit() },
      tocar: (texto, ritmoAudio, finalidade) => tocador.tocar(texto, ritmoAudio, finalidade),
      fabricaVoz,
      pararAudio: () => { vozCidadeCtrl?.parar(); vozFalaCtrl?.parar(); d.pararAudio?.(); tocador.parar(); voz?.parar() },
      aoMudar: () => { if (aberta) desenharAjudas() },
    })
    btnAjuda.onclick = () => { vozFalaCtrl?.parar(); ajudas.alternarPainel() }
    input.addEventListener('input', () => {
      if (!ajudas.estado().painel) return
      const a = analisarRascunho(input.value, ficha.lang)
      if (`${a.estado}|${a.destaque}` !== chaveDestaque) desenharAjudas()
    })
    const valorDe = (b: HTMLElement, sel: string) => b.closest('form, .cl-aj-resultado, .cl-tradutor')?.querySelector<HTMLInputElement>(sel)?.value ?? ''
    raiz.addEventListener('click', ev => {
      const b = (ev.target as Element | null)?.closest?.<HTMLElement>('[data-a]')
      if (!b || !b.closest('.cl-ajudas, .cl-form') || (b as HTMLButtonElement).disabled) return
      ev.preventDefault()
      const i = Number(b.dataset.i ?? 0)
      switch (b.dataset.a) {
        case 'tr-alternar': {
          vozFalaCtrl?.parar()
          ajudas.alternarTradutor()
          if (ajudas.estado().tradutor.aberto) ajudasEl.querySelector<HTMLTextAreaElement>('.cl-tr-original')?.focus()
          break
        }
        case 'tr-fechar': ajudas.fecharTradutor(); btnTraduzir?.focus(); break
        case 'tr-traduzir': void ajudas.traduzir(); break
        case 'tr-simplificar': void ajudas.simplificar(); break
        case 'tr-ouvir': void ajudas.ouvirTraducao(); break
        case 'tr-usar': ajudas.usarNoRascunho(); break
        case 'tr-enviar': ajudas.enviarTraducao(); break
        case 'tr-descartar': ajudas.descartarTraducao(); break
        case 'acao': void ajudas.acionar(b.dataset.ajuda as AcaoAjuda | 'naturalidade'); break
        case 'tom': void ajudas.ajustarTom(b.dataset.tom as TomUI); break
        case 'ideia': ajudas.escolherIdeia(i); break
        case 'autoral-ok': ajudas.ideiaAutoral(valorDe(b, 'input[name="autoral"]')); break
        case 'palavra': ajudas.inserirPalavra(i); break
        case 'comeco-continuar': ajudas.comecoContinuar(); break
        case 'comeco-pista': void ajudas.comecoPista(); break
        case 'comeco-inteira': void ajudas.comecoInteira(); break
        case 'parecido-usar': ajudas.parecidoUsar(); break
        case 'parecido-nova': void ajudas.aprenderNova(); break
        case 'ensaio-normal': void ajudas.ensaioOuvir(1); break
        case 'ensaio-devagar': void ajudas.ensaioOuvir(0.72); break
        case 'ensaio-texto': ajudas.ensaioAlternarTexto(); break
        case 'ensaio-gravar': ajudas.ensaioGravar(); break
        case 'ensaio-repetir': ajudas.ensaioRepetir(); break
        case 'ensaio-editar': ajudas.ensaioEditar(); break
        case 'ensaio-enviar': ajudas.ensaioEnviar(); break
        case 'natural-usar': ajudas.usarSugestaoNatural(); break
      }
    })
    // Digitar no tradutor não redesenha nada (o foco e o cursor ficam onde estão).
    ajudasEl.addEventListener('input', ev => {
      const c = ev.target as HTMLTextAreaElement
      if (c.dataset?.campo === 'tr-original') {
        ajudas.definirOriginal(c.value)
        ajudasEl.querySelector('.cl-tr-previa')?.remove()
      }
      else if (c.dataset?.campo === 'tr-editar') ajudas.editarPrevia(c.value)
    })
    ajudasEl.addEventListener('change', ev => {
      const c = ev.target as HTMLSelectElement
      if (c.dataset?.campo === 'tr-origem') void ajudas.definirOrigem(c.value)
    })
    ajudasEl.addEventListener('submit', ev => {
      const fm = ev.target as HTMLFormElement
      if (fm.dataset?.form !== 'autoral') return
      ev.preventDefault()
      ajudas.ideiaAutoral(fm.querySelector<HTMLInputElement>('input[name="autoral"]')?.value ?? '')
    })
    formEl.addEventListener('submit', async ev => {
      ev.preventDefault()
      const t = input.value.trim()
      const falado = veioDaVoz
      veioDaVoz = false
      if (!t || ocupado) return
      // Enviar é um gesto do jogador: destrava o áudio (iPhone) e corta na hora o que o morador ainda dizia.
      voz?.destravar()
      const corte = voz?.parar() ?? null
      const enviadoEm = performance.now()
      if (d.medir && corte !== null) medida(`✂ fala do morador cortada em ${corte.toFixed(1)} ms`)
      ocupado = true
      const meu = document.createElement('p')
      meu.className = 'cl-jogador'
      meu.textContent = t
      falas.append(meu)
      input.value = ''
      status.textContent = '…'
      // Fecha as ajudas do turno (desfechos, turno elegível) e manda o que ficou exposto junto com a fala.
      const concl = ajudas.concluirTurno(t)
      historico.push({ quem: 'jogador', texto: t })
      try { mostrar(await turno(pedido(t, falado, concl)), t, falado, enviadoEm) } finally { ocupado = false; if (!continua) input.focus() }
    })
    // 🎤 na fala livre: a transcrição vai para o campo e é enviada como um turno normal
    let vozCidadeCtrl: EntradaVoz | null = null
    const vozFala = ligarVozEm(formEl, 'cl', {
      fabrica: fabricaVoz,
      lang: () => ficha.lang,
      estado: vozEstado,
      // Abrir o microfone corta o morador: senão o aparelho ouviria a própria fala dele.
      pararAudio: () => { vozCidadeCtrl?.parar(); d.pararAudio?.(); voz?.destravar(); voz?.parar() },
      aoTexto: texto => { input.value = texto; veioDaVoz = true; formEl.requestSubmit() },
      aoEstado: ouvindo => { if (ouvindo) status.textContent = '🎤 ouvindo…'; else if (status.textContent === '🎤 ouvindo…') status.textContent = '' },
      aoErro: msg => { status.textContent = msg },
    })
    vozFalaCtrl = vozFala
    // 🎧 Conversa contínua: um toque liga; daí em diante o microfone abre quando o morador acaba de falar.
    const btnContinua = raiz.querySelector<HTMLButtonElement>('.cl-continua')
    if (btnContinua) {
      btnContinua.setAttribute('aria-pressed', String(continua))
      btnContinua.onclick = () => {
        continua = !continua
        gravar(CHAVE_CONTINUA, continua ? '1' : '0')
        btnContinua.setAttribute('aria-pressed', String(continua))
        voz?.destravar()
        if (continua && !voz?.falando() && !ocupado && !ajudas.estado().painel && !ajudas.estado().tradutor.aberto) vozFala?.iniciar()
      }
    }

    // 💬 Perguntar sobre a cidade: base canônica (perguntas, limites, encaminhamentos), sem modelo nem rede
    const consulta = d.conhecimento?.(npc) ?? null
    const cidadeEl = raiz.querySelector('.cl-cidade') as HTMLElement
    let ultimaResposta: NpcAnswer | null = null
    const desenharCidade = (aberto: boolean) => {
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      if (!consulta) return
      cidadeEl.innerHTML = renderPerguntarCidadeHtml({
        npcId: ficha.id, lang: ficha.lang, level: d.nivel(), ...consulta.perfil,
        query: ultimaResposta?.query ?? '', suggestions: consulta.sugestoes(), answer: ultimaResposta,
        voz: { suportado: Boolean(fabricaVoz), idioma: vozCidade.idioma },
      }, aberto)
      cidadeEl.hidden = false
      const perguntar = (q: string) => { if (!q.trim()) return; ultimaResposta = consulta.perguntar(q.trim()); desenharCidade(true) }
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-suggest]').forEach(b => b.onclick = () => perguntar(b.dataset.npcSuggest ?? ''))
      const f = cidadeEl.querySelector<HTMLFormElement>('form[data-npc-ask-form]')
      if (f) f.onsubmit = e => { e.preventDefault(); perguntar(f.querySelector<HTMLInputElement>('input[name="query"]')?.value ?? '') }
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-goto-npc], [data-npc-goto-place], [data-npc-goto-city]').forEach(b => b.onclick = () => {
        fechar()
        consulta.irPara?.({ npcId: b.dataset.npcGotoNpc, place: b.dataset.npcGotoPlace, city: b.dataset.npcGotoCity })
      })
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-open-guide]').forEach(b => b.onclick = () => {
        const q = b.dataset.npcOpenGuide ?? ''
        fechar()
        consulta.abrirGuia?.(q)
      })
      cidadeEl.querySelectorAll<HTMLButtonElement>('[data-npc-highlight]').forEach(b => b.onclick = () => {
        const hl = highlightOf(ultimaResposta)
        if (hl) { fechar(); consulta.destacar?.(hl, { abrirMapa: hl.kind === 'mapa', andar: false }) }
      })
      if (f) {
        const st2 = cidadeEl.querySelector<HTMLElement>('.npc-ask-voz-status')
        vozCidadeCtrl = ligarVozEm(f, 'npc-ask', {
          fabrica: fabricaVoz, lang: () => ficha.lang, estado: vozCidade,
          pararAudio: () => { vozFala?.parar(); d.pararAudio?.(); voz?.parar() },
          aoTexto: perguntar,
          aoEstado: ouvindo => {
            if (!st2) return
            if (ouvindo) st2.textContent = '🎤 Ouvindo…'
            else if (st2.textContent === '🎤 Ouvindo…') st2.textContent = ''
          },
          aoErro: msg => { if (st2) st2.textContent = msg },
        })
      }
    }
    desenharCidade(false)

    const cadEl = raiz.querySelector('.cl-caderno') as HTMLElement
    raiz.querySelector<HTMLButtonElement>('.cl-caderno-btn')!.onclick = () => {
      if (!cadEl.hidden) { cadEl.hidden = true; return }
      cadEl.innerHTML = htmlCaderno(ficha.lang)
      cadEl.hidden = false
      const msg = cadEl.querySelector('.cl-ap-msg') as HTMLElement
      cadEl.querySelector<HTMLButtonElement>('.cl-ap-gerar')!.onclick = async () => {
        const c = await codigoParaOutroAparelho()
        msg.textContent = c ? `No outro aparelho, abra o 📒 e digite: ${c} (vale 10 min, uma vez)` : 'Sem conexão com o servidor agora.'
      }
      cadEl.querySelector('form')!.addEventListener('submit', async ev => {
        ev.preventDefault()
        const v = (cadEl.querySelector('input') as HTMLInputElement).value.trim().toUpperCase()
        msg.textContent = v && await vincular(v) ? 'Pronto: este aparelho agora é a mesma conta.' : 'Código inválido ou vencido.'
      })
    }
    function fechar() {
      if (!aberta) return
      aberta = false
      vv?.removeEventListener('resize', ajustarViewport)
      vv?.removeEventListener('scroll', ajustarViewport)
      ajudas.abandonar()
      tocador.parar()
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      voz?.parar()
      el?.remove(); el = null; d.aoFechar()
    }
    raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar
    // Esc fecha primeiro o tradutor, depois o painel de ajudas e só então a conversa.
    raiz.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      const ea = ajudas.estado()
      if (ea.tradutor.aberto) { ajudas.fecharTradutor(); btnTraduzir?.focus() }
      else if (ea.painel) { ajudas.fecharPainel(); btnAjuda.focus() }
      else fechar()
    })

    status.textContent = '…'
    ocupado = true
    try { mostrar(await turno(pedido(''))) } finally { ocupado = false; input.focus() }
    return true
  }

  /** 📒 Caderno: evidência por item, unidades, lacunas, viagem, prova e prática fora do chat; ligar outro aparelho. */
  function htmlCaderno(lang: string): string {
    const c = caderno(conta.partida().registro, d.itens, lang, d.percurso)
    const n = c.porNivel
    const li = (x: string) => `<li>${x}</li>`
    return `<h3>📒 Caderno</h3>
      <p>${n.visto} vistos · ${n.entendido} entendidos · ${n.recuperado} ditos sozinho · ${n.reutilizado} reutilizados com outra pessoa</p>
      <h4>Percurso</h4><ul>${c.unidades.map(u => li(`${u.estado === 'feita' ? '✓' : u.estado === 'em curso' ? '✱' : u.estado === 'dispensada' ? '⤼' : '○'} ${esc(u.titulo)} <small>${u.nivel}</small>`)).join('')}</ul>
      ${c.erros.length ? `<h4>Meus erros (voltam até eu acertar)</h4><ul>${c.erros.map(e => li(`${esc(e.natural)} <small>${esc(e.pt)} · errei ${e.vezes}x, acertei ${e.acertos}x · ${esc(e.porque)}</small>`)).join('')}</ul>` : ''}
      ${c.lacunas.length ? `<h4>Ainda falta</h4><ul>${c.lacunas.map(l => li(`${esc(l.titulo)} <small>${esc(l.porque)}</small>`)).join('')}</ul>` : ''}
      <h4>Viagem</h4><p>${c.viagem.recuperados} de ${c.viagem.total} situações de viagem já ditas sozinho.${c.viagem.faltam.length ? ` Próximas: ${c.viagem.faltam.map(esc).join(' · ')}` : ''}</p>
      <h4>Prova</h4><ul>${c.prova.map(p => li(`${esc(p.exame)} · ${esc(p.secao)}: ${p.recuperados}/${p.total} ditos, ${p.vistos} vistos${p.interpretacao ? ' <small>(associação nossa)</small>' : ''}`)).join('')}</ul>
      <h4>Fora do chat</h4><ul>${c.foraDoChat.map(f => li(`${esc(f.titulo)} <small>${esc(f.como)}</small>`)).join('')}</ul>
      <h4>📱 Outro aparelho</h4>
      <button type="button" class="cl-ap-gerar">Gerar código para o outro aparelho</button>
      <form class="cl-ap-form"><input maxlength="8" placeholder="tenho um código" autocomplete="off"><button type="submit">ligar</button></form>
      <p class="cl-ap-msg" role="status"></p>`
  }

  /** Ligar outro aparelho: este mostra um código; o outro digita. */
  const codigoParaOutroAparelho = () => conta.codigo()
  const vincular = (codigo: string) => conta.vincular(codigo)

  return { criarAjudas, abrir, aberta: () => aberta, conectar, turno, codigoParaOutroAparelho, vincular, partida: () => conta.partida(), temFicha: (npc: string) => Boolean(d.fichas[npc]), derivada: (npc: string) => Boolean(d.fichas[npc]?.derivada) }
}
