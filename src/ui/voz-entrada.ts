// Entrada por voz do Guia, do bloco "Perguntar fora de missão" e da conversa livre (#7/#612).
// Usa só o reconhecimento de voz do próprio navegador (SpeechRecognition / webkitSpeechRecognition): zero API paga.
// A fábrica é injetável para que tudo seja testável sem navegador. O jogador alterna entre o idioma da cidade e o
// português (iniciante pode perguntar em PT); o estado "ouvindo" vira `aria-pressed` + classe `.on` no botão.
import { ic } from './icones.ts'
import { esc } from './vocab.ts'
import { langDisplayName, speechLang } from './direcao-texto.ts'

/** Subconjunto do SpeechRecognition que usamos (o tipo do DOM não existe em todos os navegadores). */
export interface ReconhecedorVoz {
  lang: string
  interimResults: boolean
  maxAlternatives?: number
  continuous?: boolean
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }>> }) => void) | null
  onerror: ((ev: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort?(): void
}

export type FabricaReconhecedor = () => ReconhecedorVoz

export type IdiomaVoz = 'alvo' | 'pt'

/** Mensagens curtas em português para cada erro do navegador. */
export function mensagemErroVoz(erro: string | undefined): string {
  switch (erro) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microfone bloqueado: libere o acesso nas permissões do navegador ou escreva a pergunta.'
    case 'no-speech':
      return 'Não ouvi nada. Toque no 🎤 e fale perto do microfone.'
    case 'audio-capture':
      return 'Nenhum microfone encontrado. Escreva a pergunta.'
    case 'network':
      return 'O reconhecimento de voz do navegador ficou sem rede. Escreva a pergunta.'
    case 'aborted':
      return ''
    default:
      return 'Não deu para ouvir agora. Tente de novo ou escreva a pergunta.'
  }
}

/** Fábrica do navegador (ou `null` quando não há suporte: Firefox, alguns WebViews). */
export function fabricaDoNavegador(win: unknown = typeof window === 'undefined' ? undefined : window): FabricaReconhecedor | null {
  const w = win as { SpeechRecognition?: new () => ReconhecedorVoz; webkitSpeechRecognition?: new () => ReconhecedorVoz } | undefined
  const Ctor = w?.SpeechRecognition ?? w?.webkitSpeechRecognition
  return Ctor ? () => new Ctor() : null
}

/** Código BCP-47 que o reconhecedor recebe: idioma da cidade (`de-DE`, `ar-EG`…) ou `pt-BR`. */
export const codigoVoz = (lang: string, idioma: IdiomaVoz): string => (idioma === 'pt' ? 'pt-BR' : speechLang(lang))

/** Rótulo curto do seletor (ex.: "DE", "ع", "日"), sempre seguido do "PT". */
export function rotuloIdiomaVoz(lang: string): string {
  return ({ ja: '日', zh: '中', arz: 'ع', ar: 'ع' } as Record<string, string>)[lang] ?? lang.toUpperCase().slice(0, 2)
}

export interface OpcoesVozHtml {
  /** prefixo das classes: `guia` → `.guia-mic`, `.guia-voz-idioma`; `npc-ask`; `cl` */
  prefixo: 'guia' | 'npc-ask' | 'cl'
  lang: string
  idioma?: IdiomaVoz
  /** sem suporte: o botão aparece desabilitado com a explicação (não some sem aviso) */
  suportado?: boolean
}

/**
 * HTML puro do botão 🎤 + seletor "idioma / PT". Sem suporte, o botão fica desabilitado com explicação no título
 * e o seletor some (o campo de texto continua sendo o caminho principal).
 */
export function renderVozHtml(o: OpcoesVozHtml): string {
  const idioma = o.idioma ?? 'alvo'
  const nomeAlvo = langDisplayName(o.lang)
  const suportado = o.suportado ?? true
  if (!suportado) {
    return `<button type="button" class="${o.prefixo}-mic alvo-toque sem-voz" disabled aria-disabled="true" aria-label="Voz indisponível neste navegador: escreva a pergunta" title="Este navegador não reconhece voz. Escreva a pergunta.">${ic('mic')}</button>`
  }
  const falarEm = idioma === 'pt' ? 'português' : nomeAlvo
  return `<button type="button" class="${o.prefixo}-mic alvo-toque" data-voz-mic aria-pressed="false" aria-label="${esc(`Perguntar por voz em ${falarEm}`)}" title="${esc(`Falar em ${falarEm}`)}">${ic('mic')}</button>`
    + `<button type="button" class="${o.prefixo}-voz-idioma voz-idioma alvo-toque" data-voz-idioma="${idioma}" aria-label="${esc(`Idioma da voz: ${falarEm}. Tocar para alternar entre ${nomeAlvo} e português`)}" title="Alternar idioma da voz">`
    + `<span lang="${esc(o.lang)}"${idioma === 'alvo' ? ' class="on"' : ''}>${esc(rotuloIdiomaVoz(o.lang))}</span>/<span lang="pt"${idioma === 'pt' ? ' class="on"' : ''}>PT</span></button>`
}

/** Elemento mínimo que o controlador mexe (um HTMLButtonElement satisfaz). */
export interface BotaoVoz {
  classList?: { toggle(c: string, on?: boolean): unknown }
  setAttribute?(n: string, v: string): void
  disabled?: boolean
  title?: string
}

export interface OpcoesEntradaVoz {
  fabrica: FabricaReconhecedor | null
  /** idioma da cidade (`de`, `fr`, `ja`, `zh`, `arz`) */
  lang: () => string
  idiomaInicial?: IdiomaVoz
  /** para o áudio do jogo antes de abrir o microfone (senão ele ouve o próprio jogo) */
  pararAudio?: () => void
  /** `confianca` é o `confidence` do reconhecedor (0..1) quando o navegador informa; metadado para `Evidence.confiancaFala`. */
  aoTexto: (texto: string, idioma: IdiomaVoz, confianca?: number) => void
  aoEstado?: (ouvindo: boolean) => void
  aoErro?: (mensagem: string, codigo?: string) => void
}

export interface EntradaVoz {
  readonly suportado: boolean
  ouvindo(): boolean
  idioma(): IdiomaVoz
  /** troca alvo ↔ PT (parando a escuta, se houver) e devolve o novo idioma */
  alternarIdioma(): IdiomaVoz
  definirIdioma(i: IdiomaVoz): void
  iniciar(): boolean
  parar(): void
  /** liga um botão: aria-pressed e .on acompanham o estado; sem suporte, desabilita com fallback */
  ligarBotao(b: BotaoVoz): void
}

/** Controlador de voz sem DOM: nunca lança exceção (erros viram mensagem em `aoErro`). */
export function criarEntradaVoz(o: OpcoesEntradaVoz): EntradaVoz {
  let idioma: IdiomaVoz = o.idiomaInicial ?? 'alvo'
  let atual: ReconhecedorVoz | null = null
  const botoes: BotaoVoz[] = []

  const sincronizar = () => {
    const on = atual !== null
    for (const b of botoes) {
      b.classList?.toggle('on', on)
      b.setAttribute?.('aria-pressed', String(on))
    }
    o.aoEstado?.(on)
  }

  function parar() {
    const r = atual
    if (!r) return
    atual = null
    try { r.stop() } catch { /* já parou */ }
    sincronizar()
  }

  function iniciar(): boolean {
    if (!o.fabrica) {
      o.aoErro?.('Este navegador não reconhece voz. Escreva a pergunta.', 'sem-suporte')
      return false
    }
    if (atual) { parar(); return false }
    o.pararAudio?.()
    let r: ReconhecedorVoz
    try {
      r = o.fabrica()
      r.lang = codigoVoz(o.lang(), idioma)
      r.interimResults = false
      r.maxAlternatives = 1
      r.continuous = false
    } catch {
      o.aoErro?.(mensagemErroVoz(undefined))
      return false
    }
    const idiomaDaEscuta = idioma
    r.onresult = ev => {
      const alt = ev.results?.[0]?.[0]
      const texto = alt?.transcript?.trim() ?? ''
      const confianca = typeof alt?.confidence === 'number' && Number.isFinite(alt.confidence) ? alt.confidence : undefined
      if (!texto) return
      if (confianca === undefined) o.aoTexto(texto, idiomaDaEscuta)
      else o.aoTexto(texto, idiomaDaEscuta, confianca)
    }
    r.onerror = ev => {
      const msg = mensagemErroVoz(ev?.error)
      if (msg) o.aoErro?.(msg, ev?.error)
    }
    r.onend = () => {
      if (atual === r) { atual = null; sincronizar() }
    }
    atual = r
    sincronizar()
    try {
      r.start()
    } catch {
      atual = null
      sincronizar()
      o.aoErro?.(mensagemErroVoz(undefined))
      return false
    }
    return true
  }

  return {
    suportado: Boolean(o.fabrica),
    ouvindo: () => atual !== null,
    idioma: () => idioma,
    alternarIdioma() {
      parar()
      idioma = idioma === 'alvo' ? 'pt' : 'alvo'
      return idioma
    },
    definirIdioma(i) { if (i !== idioma) { parar(); idioma = i } },
    iniciar,
    parar,
    ligarBotao(b) {
      if (!o.fabrica) {
        b.disabled = true
        b.setAttribute?.('aria-disabled', 'true')
        b.title = 'Este navegador não reconhece voz. Escreva a pergunta.'
        return
      }
      botoes.push(b)
      b.classList?.toggle('on', atual !== null)
      b.setAttribute?.('aria-pressed', String(atual !== null))
    },
  }
}

/**
 * Liga 🎤 e o seletor de idioma dentro de um contêiner já renderizado por `renderVozHtml`.
 * `aoTexto` recebe a transcrição (o chamador preenche o campo e envia). Devolve o controlador (ou null).
 */
export function ligarVozEm(
  raiz: ParentNode,
  prefixo: OpcoesVozHtml['prefixo'],
  o: Omit<OpcoesEntradaVoz, 'idiomaInicial'> & { estado?: { idioma: IdiomaVoz } },
): EntradaVoz | null {
  if (typeof (raiz as { querySelector?: unknown }).querySelector !== 'function') return null
  const mic = raiz.querySelector<HTMLButtonElement>(`.${prefixo}-mic`)
  if (!mic || typeof mic.addEventListener !== 'function') return null
  const memoria = o.estado ?? { idioma: 'alvo' as IdiomaVoz }
  const voz = criarEntradaVoz({ ...o, idiomaInicial: memoria.idioma })
  voz.ligarBotao(mic)
  if (!voz.suportado) return voz
  mic.addEventListener('click', ev => { ev.preventDefault(); voz.iniciar() })
  const seletor = raiz.querySelector<HTMLButtonElement>(`.${prefixo}-voz-idioma`)
  if (seletor && typeof seletor.addEventListener === 'function') {
    seletor.addEventListener('click', ev => {
      ev.preventDefault()
      memoria.idioma = voz.alternarIdioma()
      const lang = o.lang()
      // re-renderiza só o seletor e o rótulo do 🎤 (sem tocar no resto do painel)
      const tmp = renderVozHtml({ prefixo, lang, idioma: memoria.idioma })
      const falarEm = memoria.idioma === 'pt' ? 'português' : langDisplayName(lang)
      mic.setAttribute('aria-label', `Perguntar por voz em ${falarEm}`)
      mic.title = `Falar em ${falarEm}`
      seletor.dataset.vozIdioma = memoria.idioma
      const inner = /data-voz-idioma="[^"]*"[^>]*>([\s\S]*)<\/button>$/.exec(tmp)?.[1]
      if (inner) seletor.innerHTML = inner
      seletor.setAttribute('aria-label', `Idioma da voz: ${falarEm}. Tocar para alternar entre ${langDisplayName(lang)} e português`)
    })
  }
  return voz
}
