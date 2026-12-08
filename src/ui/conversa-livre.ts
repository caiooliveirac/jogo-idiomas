// Painel da conversa livre: a fala livre é a interação principal. Cada fala do morador vem em três camadas
// (original, romanização, português) que o jogador oculta à vontade; sugestões só sob "me ajuda a responder".
// O aparelho só manda o turno; quem responde e guarda a memória é o servidor (conta). Sem rede, o modo local
// do motor continua a conversa e a partida é juntada à conta na próxima vez.
import { rtlAttr } from './direcao-texto.ts'
import type { Ficha, Fala, PedidoTurno, ResultadoTurno } from '../core/conversa/tipos.ts'
import { normalizarPartida, partidaVazia, processarTurno, type Partida } from '../core/conversa/turno.ts'
import type { Percurso } from '../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../core/curriculo.ts'
import type { Level } from '../core/types.ts'
import { mergeVocab, normalizeVocabStore, type VocabStore } from '../core/vocab.ts'
import { esc } from './vocab.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { ehLatino } from '../core/conversa/escrita.ts'
import type { NpcAnswer, SuggestedQuestion } from '../core/conhecimento.ts'
import { fabricaDoNavegador, ligarVozEm, renderVozHtml, type EntradaVoz, type FabricaReconhecedor, type IdiomaVoz } from './voz-entrada.ts'
import { renderNpcAskHtml, type NavigateTarget, type NpcAskView } from './guia.ts'
import { highlightOf, type GuideHighlight, type GuideHighlightOpts } from './guia-destaque.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { gravarDadoLocal, valorValido, type PonteDadosLocais } from './dados-locais.ts'

const CHAVE_PARTIDA = 'jogo-idiomas:conversa' as const
const CHAVE_CAMADAS = 'jogo-idiomas:camadas' as const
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
  revisar(lang: string): string[]
  /** Aplica no jogo (vocab, elo, itens) e persiste o save local. */
  aoResultado(r: ResultadoTurno, ficha: Ficha): void
  aoFechar(): void
  vocabLocal(): VocabStore
  aoVocabDaConta(v: VocabStore): void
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

/** Formulário da conversa livre: campo, 🎤 (idioma da cidade ou PT) e enviar. Função pura. */
export function renderClFormHtml(lang: string, voz: { suportado: boolean; idioma: IdiomaVoz } = { suportado: true, idioma: 'alvo' }): string {
  return `<form class="cl-form"><input name="t" autocomplete="off" maxlength="300" placeholder="${placeholderDe(lang)}" lang="${esc(lang)}"${rtlAttr(lang)}>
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

/** Rótulos e voz por idioma. Alfabeto latino (de, fr) não tem camada de romanização. */
const ROTULO_ORIG: Record<string, string> = { ja: 'あ', zh: '汉', arz: 'ع', ar: 'ع', de: 'DE', fr: 'FR' }
const ROMANIZACAO_UI: Record<string, string> = { ja: 'romaji', zh: 'pinyin' }
const PLACEHOLDER: Record<string, string> = { ja: 'japonês, romaji', zh: 'mandarim, pinyin', arz: 'árabe egípcio, transliteração', ar: 'árabe, transliteração', de: 'alemão', fr: 'francês' }
const VOZ: Record<string, string> = { ja: 'ja-JP', zh: 'zh-CN', arz: 'ar-EG', ar: 'ar-SA', de: 'de-DE', fr: 'fr-FR' }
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
  const gravar = (chave: typeof CHAVE_PARTIDA | typeof CHAVE_CAMADAS, valor: string) =>
    (ponte === undefined ? gravarDadoLocal(st, chave, valor) : gravarDadoLocal(st, chave, valor, ponte))
  let partidaLocal: Partida = (() => { try { return normalizarPartida(JSON.parse(st.getItem(CHAVE_PARTIDA) ?? 'null')) } catch { return partidaVazia() } })()
  let pendenteSync = false
  let contaPronta: Promise<void> | null = null
  const salvarLocal = () => { gravar(CHAVE_PARTIDA, JSON.stringify(partidaLocal)) }
  const camadasSalvas = (() => { try { const raw = st.getItem(CHAVE_CAMADAS); return valorValido(CHAVE_CAMADAS, raw) ? JSON.parse(raw) as Camadas : null } catch { return null } })()
  let camadas: Camadas = camadasSalvas ?? camadasPadrao(d.nivel())

  /** Liga o aparelho à conta: manda o save local (para não perder nada) e recebe a partida da conta. */
  function conectar(): Promise<void> {
    // Sem rede não guarda a tentativa: a próxima abertura com rede conecta de novo.
    if (!contaPronta && semRede()) return Promise.resolve()
    contaPronta ??= (async () => {
      try {
        const r = await f(`${API}/conta`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aparelho: navigator.userAgent.slice(0, 40), partida: partidaLocal, vocab: d.vocabLocal() }) })
        if (!r.ok) throw new Error(String(r.status))
        const b = await r.json() as { partida: unknown; vocab: unknown }
        partidaLocal = normalizarPartida(b.partida)
        salvarLocal()
        d.aoVocabDaConta(mergeVocab(d.vocabLocal(), normalizeVocabStore(b.vocab)))
        pendenteSync = false
      } catch { contaPronta = null }
    })()
    return contaPronta
  }

  async function turno(ped: PedidoTurno): Promise<ResultadoTurno> {
    try {
      if (semRede()) throw new Error('sem rede')
      if (pendenteSync) { contaPronta = null; await conectar() }
      // Mesmo id de turno em nova tentativa: o servidor devolve o mesmo resultado (um só registro).
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await f(`${API}/conversa/turno`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ped) }).catch(() => null)
        if (r?.status === 401) { contaPronta = null; await conectar(); continue }
        if (r?.ok) {
          const b = await r.json() as { resultado: ResultadoTurno }
          return b.resultado
        }
      }
    } catch { /* cai no local */ }
    // Sem servidor: conversa local na partida do aparelho; juntada à conta na próxima conexão.
    pendenteSync = true
    const res = await processarTurno(partidaLocal, ped, { fichas: d.fichas, percurso: d.percurso, itens: d.itens, agora: Date.now(), modelo: async () => null })
    salvarLocal()
    return res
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
        <button type="button" class="cl-caderno-btn" aria-label="Caderno: o que aprendi, viagem e prova, outro aparelho">📒</button>
        <button type="button" class="cl-fechar" aria-label="Sair da conversa (Esc)">✕</button></header>
      <div class="cl-caderno" hidden></div>
      <div class="cl-falas" aria-live="polite"></div>
      <div class="cl-ajuda"><button type="button" class="cl-ajuda-btn">💡 me ajuda a responder</button><div class="cl-sugestoes" hidden></div></div>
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
    void conectar()
    const raiz = montar(ficha)
    const falas = raiz.querySelector('.cl-falas') as HTMLElement
    const status = raiz.querySelector('.cl-status') as HTMLElement
    const input = raiz.querySelector('input') as HTMLInputElement
    const sugEl = raiz.querySelector('.cl-sugestoes') as HTMLElement
    let sugestoes: Fala[] = []
    let ajudaAberta = false
    let ocupado = false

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

    const falar = (texto: string) => {
      if (typeof speechSynthesis === 'undefined') return
      const u = new SpeechSynthesisUtterance(texto)
      u.lang = vozDe(ficha.lang)
      u.rate = d.nivel() === 'A1' ? 0.8 : 1
      speechSynthesis.cancel(); speechSynthesis.speak(u)
    }

    const mostrar = (r: ResultadoTurno) => {
      const rp = r.resposta
      const bloco = document.createElement('div')
      bloco.className = 'cl-npc'
      bloco.innerHTML = rp.fala.map(x => `<p class="cl-balao"><button type="button" class="cl-ouvir" aria-label="ouvir">🔊</button>${renderFala(x, camadas, ficha.lang)}</p>`).join('')
        + rp.reformulacao.map(x => `<p class="cl-reform" title="forma natural do que você disse">↺ ${renderFala(x, camadas, ficha.lang)}</p>`).join('')
        + rp.correcao.map(c => `<p class="cl-correcao">✎ <s>${esc(c.disse)}</s> → ${renderFala(c.natural, { ...camadas, orig: true }, ficha.lang)}<small>${esc(c.porque)}</small></p>`).join('')
        + r.erros.acertou.map(e => `<p class="cl-evento">✓ acertou sozinho: ${esc(e.natural.orig)}</p>`).join('')
        + rp.ensino.map(x => `<p class="cl-ensino">📘 ${renderFala(x, camadas, ficha.lang)}${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</p>`).join('')
        + (r.venda ? `<p class="cl-evento">🍡 ${esc(r.venda.pt)} na bolsa (−${r.venda.preco})</p>` : '')
      bloco.querySelectorAll<HTMLButtonElement>('.cl-ouvir').forEach((b, i) => b.onclick = () => falar(rp.fala[i].orig))
      falas.append(bloco)
      falas.scrollTop = falas.scrollHeight
      if (camadas.orig) falar(rp.fala.map(x => x.orig).join(' '))
      sugestoes = rp.sugestoes
      ajudaAberta = false
      sugEl.hidden = true
      status.textContent = r.metricas.origem === 'local' ? 'sem conexão: conversa local (fica guardada)' : ''
      d.aoResultado(r, ficha)
      if (rp.acao === 'despedir') status.textContent = 'a conversa terminou (pode continuar se quiser)'
    }

    const pedido = (entrada: string): PedidoTurno => ({
      turno: novoTurno(), cidade: ficha.cidade, npc: ficha.id, entrada, nivel: d.nivel(), hora: d.hora(), tJogo: d.tJogo(),
      dinheiro: d.dinheiro(), missao: d.missao(ficha.id), revisar: d.revisar(ficha.lang),
      camadas: { rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }, sugestoesMostradas: ajudaAberta ? sugestoes : [],
    })

    raiz.querySelector<HTMLButtonElement>('.cl-ajuda-btn')!.onclick = () => {
      ajudaAberta = true
      sugEl.innerHTML = sugestoes.map((s, i) => `<button type="button" data-s="${i}">${renderFala(s, { orig: true, rom: camadas.rom, pt: true }, ficha.lang)}</button>`).join('') || '<small>Escreva do seu jeito, em português se quiser.</small>'
      sugEl.hidden = false
      sugEl.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => { input.value = sugestoes[Number(b.dataset.s)].orig; input.focus() })
    }
    raiz.querySelector('form')!.addEventListener('submit', async ev => {
      ev.preventDefault()
      const t = input.value.trim()
      if (!t || ocupado) return
      ocupado = true
      const meu = document.createElement('p')
      meu.className = 'cl-jogador'
      meu.textContent = t
      falas.append(meu)
      input.value = ''
      status.textContent = '…'
      try { mostrar(await turno(pedido(t))) } finally { ocupado = false; input.focus() }
    })
    // 🎤 na fala livre: a transcrição vai para o campo e é enviada como um turno normal
    const formEl = raiz.querySelector<HTMLFormElement>('form.cl-form')!
    let vozCidadeCtrl: EntradaVoz | null = null
    const vozFala = ligarVozEm(formEl, 'cl', {
      fabrica: fabricaVoz,
      lang: () => ficha.lang,
      estado: vozEstado,
      pararAudio: () => { vozCidadeCtrl?.parar(); d.pararAudio?.(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() },
      aoTexto: texto => { input.value = texto; formEl.requestSubmit() },
      aoEstado: ouvindo => { if (ouvindo) status.textContent = '🎤 ouvindo…'; else if (status.textContent === '🎤 ouvindo…') status.textContent = '' },
      aoErro: msg => { status.textContent = msg },
    })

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
          pararAudio: () => { vozFala?.parar(); d.pararAudio?.(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() },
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
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
      el?.remove(); el = null; d.aoFechar()
    }
    raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fechar() } })

    status.textContent = '…'
    ocupado = true
    try { mostrar(await turno(pedido(''))) } finally { ocupado = false; input.focus() }
    return true
  }

  /** 📒 Caderno: evidência por item, unidades, lacunas, viagem, prova e prática fora do chat; ligar outro aparelho. */
  function htmlCaderno(lang: string): string {
    const c = caderno(partidaLocal.registro, d.itens, lang, d.percurso)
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
  async function codigoParaOutroAparelho(): Promise<string | null> {
    await conectar()
    const r = await f(`${API}/conta/codigo`, { method: 'POST', credentials: 'same-origin' }).catch(() => null)
    return r?.ok ? ((await r.json()) as { codigo: string }).codigo : null
  }
  async function vincular(codigo: string): Promise<boolean> {
    const r = await f(`${API}/conta/vincular`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codigo, aparelho: navigator.userAgent.slice(0, 40), partida: partidaLocal, vocab: d.vocabLocal() }) }).catch(() => null)
    if (!r?.ok) return false
    const b = await r.json() as { partida: unknown; vocab: unknown }
    partidaLocal = normalizarPartida(b.partida)
    salvarLocal()
    d.aoVocabDaConta(mergeVocab(d.vocabLocal(), normalizeVocabStore(b.vocab)))
    contaPronta = Promise.resolve()
    return true
  }

  return { abrir, aberta: () => aberta, conectar, turno, codigoParaOutroAparelho, vincular, partida: () => partidaLocal, temFicha: (npc: string) => Boolean(d.fichas[npc]) }
}
