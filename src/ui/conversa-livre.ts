// Painel da conversa livre: a fala livre é a interação principal. Cada fala do morador vem em três camadas
// (original, romanização, português) que o jogador oculta à vontade; sugestões só sob "me ajuda a responder".
// O aparelho só manda o turno; quem responde e guarda a memória é o servidor (conta). Sem rede, o modo local
// do motor continua a conversa e a partida é juntada à conta na próxima vez.
import { rtlAttr } from './direcao-texto.ts'
import type { Ficha, Fala, PedidoTurno, ResultadoTurno } from '../core/conversa/tipos.ts'
import { processarTurno } from '../core/conversa/turno.ts'
import type { Conta } from './conta.ts'
import type { Percurso } from '../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../core/curriculo.ts'
import { LEVELS, type Level } from '../core/types.ts'
import { esc } from './vocab.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { ehLatino } from '../core/conversa/escrita.ts'
import type { NpcAnswer, SuggestedQuestion } from '../core/conhecimento.ts'
import { fabricaDoNavegador, ligarVozEm, renderVozHtml, type EntradaVoz, type FabricaReconhecedor, type IdiomaVoz } from './voz-entrada.ts'
import { renderNpcAskHtml, type NavigateTarget, type NpcAskView } from './guia.ts'
import { highlightOf, type GuideHighlight, type GuideHighlightOpts } from './guia-destaque.ts'
import { criarAdaptadoresNavegador, criarVozSessao, type AdaptadorAudio, type AdaptadorMicrofone, type EstadoVoz, type OpcoesEnvio, type RespostaVoz, type VozDoTurno, type VozSessao } from './voz-sessao.ts'
import { criarTelemetria, moradoresParaTeste, normalizarVozes, renderPainelTesteHtml, PAUSAS_APRENDIZ, type PerfilAudio, type VozesNpc } from './voz-metricas.ts'

const CHAVE_CAMADAS = 'jogo-idiomas:camadas'
const CHAVE_VOZ = 'jogo-idiomas:voz-teste'
const API = '/jogo/api'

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
  /** A conta no aparelho (ui/conta.ts): espelho da partida, fila de envio e sincronia. */
  conta: Conta
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'>
  fetch?: typeof fetch
  /** reconhecimento de voz do navegador (padrão) ou fábrica de teste; `null` desliga o 🎤 */
  fabricaVoz?: FabricaReconhecedor | null
  /** para o áudio do jogo antes de abrir o microfone */
  pararAudio?(): void
  /**
   * Base canônica da cidade (#612): quando devolve algo, a conversa ganha o bloco retrátil
   * "💬 Perguntar sobre a cidade" com perguntas canônicas, limites e encaminhamentos do morador.
   */
  conhecimento?(npc: string): ConsultaCidade | null
  /** Áudio e microfone da conversa por voz (padrão: WebAudio do navegador; testes injetam). */
  adaptadoresVoz?: () => { audio: AdaptadorAudio; microfone: AdaptadorMicrofone }
}

/** Como abrir a conversa: `voz` destaca o 🎙️ de 1 toque; `modoTeste` abre o painel ⏱️ com métricas e amostras. */
export interface OpcoesAbrir { voz?: boolean; modoTeste?: boolean }

/** Pedido com os campos da voz contínua (o servidor aceita `modoVoz` e `interrompeu`). */
export type PedidoTurnoVoz = PedidoTurno

const ESTADO_VOZ: Record<EstadoVoz, string> = {
  parado: '', ouvindo: '● ouvindo', pensando: '… pensando', falando: '🔊 falando', interrompido: '✋ interrompido', texto: '📝 texto',
}
export const rotuloEstadoVoz = (e: EstadoVoz) => ESTADO_VOZ[e]

/** Barra de 1 toque "🎙️ Conversa por voz" + instrução curta + indicador vivo. Função pura. */
export function renderBarraVozHtml(o: { ativa: boolean; destaque: boolean; estado: EstadoVoz; suportado: boolean }): string {
  if (!o.suportado) return '<div class="cl-voz"><small class="cl-voz-dica">Conversa por voz indisponível neste navegador: escreva.</small></div>'
  return `<div class="cl-voz${o.destaque ? ' cl-voz-destaque' : ''}" data-estado="${o.estado}">
        <button type="button" class="cl-voz-btn alvo-toque" aria-pressed="${o.ativa}">${o.ativa ? '⏹ Parar voz' : '🎙️ Conversa por voz'}</button>
        <span class="cl-voz-estado" role="status" aria-live="polite">${esc(rotuloEstadoVoz(o.estado))}</span>
        ${o.destaque || o.ativa ? '<small class="cl-voz-dica">Toque uma vez e fale. Pode interromper a qualquer momento.</small>' : ''}
      </div>`
}

/** Balão da fala do morador, endereçável por turno e índice (para tocar, marcar o que tocou e o que foi cortado). */
export function renderBalaoHtml(f: Fala, c: Camadas, lang: string, i: number): string {
  return `<p class="cl-balao" data-i="${i}"><button type="button" class="cl-ouvir" aria-label="ouvir">🔊</button>${renderFala(f, c, lang)}</p>`
}

/** Marca discreta do balão cortado: o jogador vê onde interrompeu. */
export const MARCA_INTERROMPIDA = '<small class="cl-interrompida">(interrompida)</small>'

/** Rota jogável direta: `?cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1`. Devolve null se o morador não tem ficha. */
export function rotaConversaDaUrl(busca: URLSearchParams, fichas: Record<string, unknown> | undefined): { npc: string; nivel: Level; voz: boolean; teste: boolean } | null {
  const npc = busca.get('conversa')
  if (!npc || !fichas || !Object.prototype.hasOwnProperty.call(fichas, npc)) return null
  const n = busca.get('nivel')
  const nivel = LEVELS.find(x => x === n) ?? 'A1'
  return { npc, nivel, voz: busca.get('voz') === '1', teste: busca.get('teste') === '1' }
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

/** Transporte real da tela, separado do DOM para o teste HTTP ponta a ponta. */
export function criarTransporteTurno(d: Pick<DepsConversaLivre, 'conta' | 'fichas' | 'percurso' | 'itens'>, f: typeof fetch) {
  const conta = d.conta
  /** Turno com a voz que o servidor preparou (`voz`) e cancelamento (`sinal`); abortado = null (sem cair no local). */
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal?: AbortSignal): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno }>
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal: AbortSignal | undefined, abortavel: true): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno } | null>
  async function turnoCompleto(ped: PedidoTurnoVoz, sinal?: AbortSignal, _abortavel?: true): Promise<{ resultado: ResultadoTurno; voz?: VozDoTurno } | null> {
    try {
      // Houve turno sem rede: antes do próximo, a memória do morador feita aqui sobe para a conta.
      if (conta.temPartidaParaSubir()) await conta.conectar()
      if (sinal?.aborted) return null
      // Mesmo id de turno em nova tentativa: o servidor devolve o mesmo resultado (um só registro).
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        if (sinal?.aborted) return null
        const r = await f(`${API}/conversa/turno`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ped), ...(sinal ? { signal: sinal } : {}) }).catch(() => null)
        if (sinal?.aborted) return null
        if (r?.status === 401) { await conta.conectar(); continue }
        if (r?.ok) {
          const b = await r.json() as { resultado: ResultadoTurno; voz?: VozDoTurno }
          if (sinal?.aborted) return null
          // A conta já guardou o turno; o aparelho atualiza o espelho (índice e livro) para o Caderno ver na hora.
          if (!b.resultado.repetido) conta.espelhar(b.resultado.evidencias)
          return { resultado: b.resultado, ...(b.voz ? { voz: b.voz } : {}) }
        }
      }
    } catch { /* cai no local */ }
    if (sinal?.aborted) return null
    // Sem servidor: conversa local na partida do aparelho; as evidências entram na fila de envio e as relações
    // se juntam à conta na próxima conexão.
    conta.partidaMudouSemRede()
    const res = await processarTurno(conta.partida(), ped, { fichas: d.fichas, percurso: d.percurso, itens: d.itens, agora: Date.now(), modelo: async () => null })
    conta.enfileirar(res.evidencias)
    conta.salvar()
    return { resultado: res }
  }
  return turnoCompleto
}

export function respostaVoz(res: ResultadoTurno, voz?: VozDoTurno): RespostaVoz<ResultadoTurno> {
  return { turno: res.turno, falas: res.resposta.fala.map(x => x.orig), voz,
    origemModelo: res.metricas.origem === 'local' ? 'local' : res.metricas.modelo,
    latenciaServidorMs: res.metricas.latenciaMs, dados: res }
}

/** Mesmo adaptador de PedidoTurno usado pela sessão real e pelo E2E sem navegador. */
export function criarEnvioVoz(
  pedido: (entrada: string, falado: boolean, turno: string) => PedidoTurno,
  transporte: ReturnType<typeof criarTransporteTurno>,
) {
  return async (entrada: string, o: OpcoesEnvio) => {
    const ped: PedidoTurno = { ...pedido(entrada, o.canal === 'fala', o.turno), modoVoz: true, ...(o.interrompeu ? { interrompeu: o.interrompeu } : {}) }
    const x = await transporte(ped, o.sinal, true)
    return x ? respostaVoz(x.resultado, x.voz) : null
  }
}

export function criarConversaLivre(d: DepsConversaLivre) {
  const st = d.armazenamento ?? localStorage
  const f = d.fetch ?? fetch.bind(globalThis)
  const conta = d.conta
  const camadasSalvas = (() => { try { return JSON.parse(st.getItem(CHAVE_CAMADAS) ?? 'null') as Camadas | null } catch { return null } })()
  let camadas: Camadas = camadasSalvas ?? camadasPadrao(d.nivel())

  /** Liga o aparelho à conta: manda o que foi feito sem rede e recebe o espelho da conta. */
  const conectar = () => conta.conectar()

  const turnoCompleto = criarTransporteTurno(d, f)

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
        <button type="button" class="cl-teste-btn" aria-label="Teste da voz: tempos por turno e amostras" aria-pressed="false">⏱️ Teste</button>
        <button type="button" class="cl-caderno-btn" aria-label="Caderno: o que aprendi, viagem e prova, outro aparelho">📒</button>
        <button type="button" class="cl-fechar" aria-label="Sair da conversa (Esc)">✕</button></header>
      <div class="cl-caderno" hidden></div>
      <div class="cl-teste" hidden></div>
      <div class="cl-voz-slot"></div>
      <div class="cl-falas" aria-live="polite"></div>
      <div class="cl-ajuda"><button type="button" class="cl-ajuda-btn">💡 me ajuda a responder</button><div class="cl-sugestoes" hidden></div></div>
      ${renderClFormHtml(ficha.lang, { suportado: Boolean(fabricaVoz), idioma: vozEstado.idioma })}
      <p class="cl-status" role="status"></p>
      <div class="cl-cidade" hidden></div>`
    document.body.append(el)
    return el
  }

  let fecharAtual: (() => void) | null = null
  let sessaoAtual: VozSessao<ResultadoTurno> | null = null
  const prefVoz = (() => { try { return JSON.parse(st.getItem(CHAVE_VOZ) ?? 'null') as { perfil?: PerfilAudio; pausa?: number } | null } catch { return null } })() ?? {}
  let perfilVoz: PerfilAudio = prefVoz.perfil === 'fone' ? 'fone' : 'alto-falante'
  let pausaVoz: number = PAUSAS_APRENDIZ.includes(prefVoz.pausa as 1500) ? prefVoz.pausa as number : 1500
  const telemetria = criarTelemetria()
  const vozesCache = new Map<string, VozesNpc[] | null>()
  const temWebAudio = typeof window !== 'undefined' && Boolean((window as unknown as { AudioContext?: unknown; webkitAudioContext?: unknown }).AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext) && Boolean(typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia)

  async function abrir(npc: string, opcoes: OpcoesAbrir = {}) {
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
    let abrindo = true
    const acTela = new AbortController()
    const vozSlot = raiz.querySelector('.cl-voz-slot') as HTMLElement
    const testeEl = raiz.querySelector('.cl-teste') as HTMLElement
    const testeBtn = raiz.querySelector<HTMLButtonElement>('.cl-teste-btn')!
    let estadoVoz: EstadoVoz = 'parado'
    let amostra: HTMLAudioElement | null = null
    let msgTeste = ''
    const vozSuportada = Boolean(d.adaptadoresVoz) || temWebAudio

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
      st.setItem(CHAVE_CAMADAS, JSON.stringify(camadas))
      aplicarCamadas()
    })

    const falar = (texto: string) => {
      if (typeof speechSynthesis === 'undefined') return
      const u = new SpeechSynthesisUtterance(texto)
      u.lang = vozDe(ficha.lang)
      u.rate = d.nivel() === 'A1' ? 0.8 : 1
      speechSynthesis.cancel(); speechSynthesis.speak(u)
    }

    /** Toca uma URL de áudio do servidor; sem ela (503/erro), cai na síntese do navegador. */
    const pararAmostra = () => {
      if (amostra) { amostra.pause(); amostra.removeAttribute('src'); amostra.load() }
      amostra = null
    }
    const tocarUrl = (url: string, seFalhar?: () => void) => {
      pararAmostra()
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
      if (typeof Audio === 'undefined') { seFalhar?.(); return }
      const a = new Audio(url)
      amostra = a
      const falhou = () => {
        if (!aberta || el !== raiz || amostra !== a) return
        amostra = null
        seFalhar?.()
      }
      a.onerror = falhou
      void a.play().catch(falhou)
    }
    const urlVoz = (turnoId: string, i: number) => `${API}/conversa/voz?turno=${encodeURIComponent(turnoId)}&i=${i}`

    const mostrar = (r: ResultadoTurno, voz?: VozDoTurno, falarAgora = true) => {
      const rp = r.resposta
      const bloco = document.createElement('div')
      bloco.className = 'cl-npc'
      bloco.dataset.turno = r.turno
      bloco.innerHTML = rp.fala.map((x, i) => renderBalaoHtml(x, camadas, ficha.lang, i)).join('')
        + rp.reformulacao.map(x => `<p class="cl-reform" title="forma natural do que você disse">↺ ${renderFala(x, camadas, ficha.lang)}</p>`).join('')
        + rp.correcao.map(c => `<p class="cl-correcao">✎ <s>${esc(c.disse)}</s> → ${renderFala(c.natural, { ...camadas, orig: true }, ficha.lang)}<small>${esc(c.porque)}</small></p>`).join('')
        + r.erros.acertou.map(e => `<p class="cl-evento">✓ acertou sozinho: ${esc(e.natural.orig)}</p>`).join('')
        + rp.ensino.map(x => `<p class="cl-ensino">📘 ${renderFala(x, camadas, ficha.lang)}${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</p>`).join('')
        + (r.venda ? `<p class="cl-evento">🍡 ${esc(r.venda.pt)} na bolsa (−${r.venda.preco})</p>` : '')
      // 🔊: a voz do servidor (a mesma fala da legenda) quando existe; senão, a síntese do navegador
      bloco.querySelectorAll<HTMLButtonElement>('.cl-ouvir').forEach((b, i) => b.onclick = async () => {
        const sintetizar = () => { if (aberta && el === raiz) { sessao?.encerrar(); falar(rp.fala[i].orig) } }
        if (!voz?.disponivel) return sintetizar()
        if (sessao?.ativa()) { if (!await sessao.tocarBalao(r.turno, i)) sintetizar(); return }
        tocarUrl(urlVoz(r.turno, i), sintetizar)
      })
      falas.append(bloco)
      falas.scrollTop = falas.scrollHeight
      if (falarAgora && camadas.orig) falar(rp.fala.map(x => x.orig).join(' '))
      sugestoes = rp.sugestoes
      ajudaAberta = false
      sugEl.hidden = true
      status.textContent = r.metricas.origem === 'local' ? 'sem conexão: conversa local (fica guardada)' : ''
      d.aoResultado(r, ficha)
      if (rp.acao === 'despedir') status.textContent = 'a conversa terminou (pode continuar se quiser)'
    }

    // Modalidade real do turno: a frase que o 🎤 transcreveu foi falada; a digitada, escrita.
    let veioDaVoz = false
    const pedido = (entrada: string, falado = false, turnoId = novoTurno()): PedidoTurnoVoz => ({
      turno: turnoId, cidade: ficha.cidade, npc: ficha.id, entrada, nivel: d.nivel(), hora: d.hora(), tJogo: d.tJogo(),
      dinheiro: d.dinheiro(), missao: d.missao(ficha.id), revisar: d.revisar(ficha.lang),
      camadas: { rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }, sugestoesMostradas: ajudaAberta ? sugestoes : [],
      ...(falado ? { canal: 'fala' as const } : {}),
      ...(sessao?.ativa() || (!entrada && opcoes.voz) ? { modoVoz: true } : {}),
    })

    // 🎙️ Conversa por voz (#678): um toque liga áudio + microfone; a sessão manda um turno por fala
    const meuBalao = (t: string) => {
      const meu = document.createElement('p')
      meu.className = 'cl-jogador'
      meu.textContent = t
      falas.append(meu)
      falas.scrollTop = falas.scrollHeight
    }
    const balaoDe = (turnoId: string, i: number) => falas.querySelector<HTMLElement>(`.cl-npc[data-turno="${CSS.escape(turnoId)}"] .cl-balao[data-i="${i}"]`)
    let sessao: VozSessao<ResultadoTurno> | null = null
    const sessaoViva = () => sessao
    const criarSessao = () => {
      const ad = (d.adaptadoresVoz ?? (() => criarAdaptadoresNavegador()))()
      return criarVozSessao<ResultadoTurno>({
        ...ad, fetch: f, cidade: () => ficha.cidade, npc: () => ficha.id, lang: () => ficha.lang,
        perfil: perfilVoz, pausaAprendizMs: pausaVoz, reconhecedor: fabricaVoz,
        enviarTurno: criarEnvioVoz(pedido, turnoCompleto),
        aoResposta: rv => mostrar(rv.dados, rv.voz, false),
        aoEscuta: evs => conta.espelhar(evs),
        aoTranscricao: t => meuBalao(t),
        aoEstado: (e, msg) => { estadoVoz = e; desenharBarra(); if (msg !== undefined && e !== 'parado') status.textContent = msg },
        aoCorte: (turnoId, i) => {
          const b = balaoDe(turnoId, i)
          if (b && !b.querySelector('.cl-interrompida')) { b.classList.add('cl-cortada'); b.insertAdjacentHTML('beforeend', MARCA_INTERROMPIDA) }
          b?.classList.remove('cl-tocando')
          // os seguintes da fila nunca tocaram
          falas.querySelectorAll<HTMLElement>(`.cl-npc[data-turno="${CSS.escape(turnoId)}"] .cl-balao`).forEach(x => { if (Number(x.dataset.i) > i) x.classList.add('cl-nao-ouvida') })
        },
        aoBalao: (turnoId, i, tocando) => balaoDe(turnoId, i)?.classList.toggle('cl-tocando', tocando),
        aoMetrica: m => { telemetria.registrar(m); if (!testeEl.hidden) desenharTeste() },
      })
    }
    let ultimaAbertura: RespostaVoz<ResultadoTurno> | null = null
    const ligarVoz = () => {
      if (ocupado) return
      if (sessao?.ativa()) { sessao.encerrar(); sessao = null; sessaoAtual = null; estadoVoz = 'parado'; desenharBarra(); status.textContent = ''; return }
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      d.pararAudio?.()
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
      pararAmostra()
      sessao = criarSessao()
      sessaoAtual = sessao
      // ainda dentro do toque: a sessão destrava o áudio e pede o microfone antes de qualquer await
      void sessao.iniciar(ultimaAbertura)
      ultimaAbertura = null
    }
    const desenharBarra = () => {
      vozSlot.innerHTML = renderBarraVozHtml({ ativa: Boolean(sessao?.ativa()), destaque: Boolean(opcoes.voz) && !sessao, estado: estadoVoz, suportado: vozSuportada })
      const b = vozSlot.querySelector<HTMLButtonElement>('.cl-voz-btn')
      if (b) { b.disabled = abrindo; if (abrindo) b.textContent = '… preparando conversa'; b.onclick = ligarVoz }
    }
    desenharBarra()

    // ⏱️ Teste: tempos por turno, perfil de áudio, pausa de aprendiz, troca de morador e amostras de voz
    const guardarPref = () => st.setItem(CHAVE_VOZ, JSON.stringify({ perfil: perfilVoz, pausa: pausaVoz }))
    const desenharTeste = () => {
      testeEl.innerHTML = renderPainelTesteHtml({
        turnos: telemetria.lista(), perfil: perfilVoz, pausaMs: pausaVoz, npcAtual: ficha.id, cidade: ficha.cidade,
        moradores: moradoresParaTeste(d.fichas), vozes: vozesCache.has(ficha.cidade) ? [...(vozesCache.get(ficha.cidade) ?? []), ...(ficha.cidade === 'cairo' ? [] : vozesCache.get('cairo') ?? [])] : null, msg: msgTeste,
      })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-perfil]').forEach(b => b.onclick = () => { perfilVoz = b.dataset.vtPerfil as PerfilAudio; sessao?.definirPerfil(perfilVoz); guardarPref(); desenharTeste() })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-pausa]').forEach(b => b.onclick = () => { pausaVoz = Number(b.dataset.vtPausa); sessao?.definirPausa(pausaVoz); guardarPref(); desenharTeste() })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-npc]').forEach(b => b.onclick = () => {
        const outro = b.dataset.vtNpc!
        if (outro === ficha.id) return
        fechar()
        void abrir(outro, { voz: true, modoTeste: true })
      })
      testeEl.querySelector<HTMLButtonElement>('[data-vt-copiar]')!.onclick = async () => {
        const txt = telemetria.relatorio(typeof navigator !== 'undefined' ? navigator.userAgent : '')
        try { await navigator.clipboard.writeText(txt); msgTeste = 'relatório copiado' } catch { msgTeste = 'não deu para copiar: segure o texto da tabela' }
        desenharTeste()
      }
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-amostra]').forEach(b => b.onclick = () => {
        sessao?.encerrar()
        tocarUrl(`${API}/conversa/voz/amostra?cidade=${encodeURIComponent(b.dataset.vtCidade ?? ficha.cidade)}&npc=${encodeURIComponent(b.dataset.vtAmostra!)}&candidata=${b.dataset.vtCand}`, () => { msgTeste = 'amostra indisponível agora'; desenharTeste() })
      })
      testeEl.querySelectorAll<HTMLButtonElement>('[data-vt-roteiro]').forEach(b => b.onclick = () => { sessao?.encerrar(); tocarUrl(b.dataset.vtRoteiro!) })
    }
    const carregarVozes = async () => {
      await Promise.all([...new Set([ficha.cidade, 'cairo'])].map(async cidade => {
        if (vozesCache.get(cidade)) return
        try {
          const r = await f(`${API}/conversa/vozes?cidade=${encodeURIComponent(cidade)}`, { credentials: 'same-origin', signal: acTela.signal })
          if (!acTela.signal.aborted) vozesCache.set(cidade, r.ok ? normalizarVozes(await r.json()) : null)
        } catch { if (!acTela.signal.aborted) vozesCache.set(cidade, null) }
      }))
      if (aberta && el === raiz && !testeEl.hidden) desenharTeste()
    }
    const alternarTeste = (abrirPainel = testeEl.hidden) => {
      testeEl.hidden = !abrirPainel
      testeBtn.setAttribute('aria-pressed', String(abrirPainel))
      if (abrirPainel) { desenharTeste(); void carregarVozes() }
    }
    testeBtn.onclick = () => alternarTeste()
    if (opcoes.modoTeste) alternarTeste(true)

    raiz.querySelector<HTMLButtonElement>('.cl-ajuda-btn')!.onclick = () => {
      ajudaAberta = true
      sugEl.innerHTML = sugestoes.map((s, i) => `<button type="button" data-s="${i}">${renderFala(s, { orig: true, rom: camadas.rom, pt: true }, ficha.lang)}</button>`).join('') || '<small>Escreva do seu jeito, em português se quiser.</small>'
      sugEl.hidden = false
      sugEl.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => { input.value = sugestoes[Number(b.dataset.s)].orig; input.focus() })
    }
    raiz.querySelector('form')!.addEventListener('submit', async ev => {
      ev.preventDefault()
      const t = input.value.trim()
      const falado = veioDaVoz
      veioDaVoz = false
      if (!t) return
      if (sessao?.ativa() && !sessao.pronta()) sessao.encerrar()
      if (sessao?.ativa()) {
        // modo voz: o texto digitado corta o que estiver tocando e vira UM turno da sessão
        meuBalao(t)
        input.value = ''
        void sessao.enviarTexto(t)
        return
      }
      if (ocupado) return
      ocupado = true
      meuBalao(t)
      input.value = ''
      status.textContent = '…'
      try {
        const x = await turnoCompleto(pedido(t, falado), acTela.signal, true)
        if (x && aberta && el === raiz) mostrar(x.resultado, x.voz)
      } finally { ocupado = false; if (aberta && el === raiz) input.focus() }
    })
    // 🎤 na fala livre: a transcrição vai para o campo e é enviada como um turno normal
    const formEl = raiz.querySelector<HTMLFormElement>('form.cl-form')!
    let vozCidadeCtrl: EntradaVoz | null = null
    const vozFala = ligarVozEm(formEl, 'cl', {
      fabrica: fabricaVoz,
      lang: () => ficha.lang,
      estado: vozEstado,
      pararAudio: () => { sessao?.encerrar(); vozCidadeCtrl?.parar(); d.pararAudio?.(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() },
      aoTexto: texto => { input.value = texto; veioDaVoz = true; formEl.requestSubmit() },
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
          pararAudio: () => { sessao?.encerrar(); vozFala?.parar(); d.pararAudio?.(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() },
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
      acTela.abort()
      // conversa por voz: microfone, áudio, fila e geração param aqui (✕, Esc, troca de cidade, pagehide)
      sessao?.encerrar()
      sessao = null
      sessaoAtual = null
      fecharAtual = null
      pararAmostra()
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
      el?.remove(); el = null; d.aoFechar()
    }
    raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fechar() } })
    fecharAtual = fechar

    status.textContent = 'preparando a saudação…'
    ocupado = true
    try {
      const x = await turnoCompleto(pedido(''), acTela.signal, true)
      if (!x || !aberta || el !== raiz) return true
      // com voz pedida, a saudação espera o toque (o iPhone só toca áudio depois de um gesto)
      mostrar(x.resultado, x.voz, !opcoes.voz && !sessaoViva()?.ativa())
      const rv = respostaVoz(x.resultado, x.voz)
      const viva = sessaoViva()
      if (viva?.ativa()) viva.lembrar(rv)
      else ultimaAbertura = rv
    } finally { ocupado = false; abrindo = false; if (aberta && el === raiz) { desenharBarra(); if (!opcoes.voz) input.focus() } }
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

  return {
    abrir, aberta: () => aberta,
    /** Fecha a conversa aberta (mesmo caminho do ✕). */
    fechar: () => fecharAtual?.(),
    /** Para só a voz (microfone, áudio, geração), mantendo a conversa na tela — ex.: app foi para o fundo. */
    encerrarVoz: () => sessaoAtual?.encerrar(),
    telemetria, conectar, codigoParaOutroAparelho, vincular, partida: () => conta.partida(), temFicha: (npc: string) => Boolean(d.fichas[npc]) }
}
