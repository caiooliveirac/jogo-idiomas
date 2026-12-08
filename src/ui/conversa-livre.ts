// Painel da conversa livre: no celular abre como folha de baixo (deixando o morador à vista, expansível para tela
// cheia), sem foco automático no campo, com uma única barra de resposta e no máximo um sub-painel aberto por vez
// ('nenhum' | 'ajuda' | 'cidade' | 'caderno', pronto para acoplar as ajudas da #718 no slot 'ajuda').
// Em A1, 2–3 chips de resposta ficam à vista acima da barra (1 toque envia direto); em A2+, sob 💡 (≤ 2 toques).
// Toda resposta por toque em sugestão entra como apoio (sugestoesMostradas), nunca como domínio.
// O aparelho só manda o turno; quem responde e guarda a memória é o servidor (conta). Sem rede, o modo local
// do motor continua a conversa e a partida é juntada à conta na próxima vez.
import { rtlAttr } from './direcao-texto.ts'
import type { Ficha, Fala, PedidoTurno, ResultadoTurno } from '../core/conversa/tipos.ts'
import { entradaDeSugestao, processarTurno } from '../core/conversa/turno.ts'
import type { Conta } from './conta.ts'
import type { Percurso } from '../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../core/curriculo.ts'
import type { Level, LevelTuning, Word } from '../core/types.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { ehLatino } from '../core/conversa/escrita.ts'
import type { NpcAnswer, SuggestedQuestion } from '../core/conhecimento.ts'
import { fabricaDoNavegador, ligarVozEm, renderVozHtml, type EntradaVoz, type FabricaReconhecedor, type IdiomaVoz } from './voz-entrada.ts'
import { avisoSemVoz, type VozNpc } from './voz-npc.ts'
import { renderNpcAskHtml, type NavigateTarget, type NpcAskView } from './guia.ts'
import { highlightOf, type GuideHighlight, type GuideHighlightOpts } from './guia-destaque.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { gravarDadoLocal, valorValido, type PonteDadosLocais } from './dados-locais.ts'

const CHAVE_CAMADAS = 'jogo-idiomas:camadas' as const
const CHAVE_CONTINUA = 'jogo-idiomas:conversa-continua' as const
/** Tempo máximo de espera do servidor (#657): sem internet, a conversa cai no motor local em vez de travar. */
export const TIMEOUT_CONVERSA_MS = 5000

export interface Camadas { orig: boolean; rom: boolean; pt: boolean }

/** Sub-painel exclusivo aberto na conversa livre: nunca mais de um ao mesmo tempo (slot 'ajuda' pronto para #718). */
export type SubpainelConversa = 'nenhum' | 'ajuda' | 'cidade' | 'caderno'

/** Alterna o sub-painel exclusivo: abrir o mesmo fecha; abrir outro troca imediatamente. */
export function alternarSubpainel(atual: SubpainelConversa, alvo: Exclude<SubpainelConversa, 'nenhum'>): SubpainelConversa {
  return atual === alvo ? 'nenhum' : alvo
}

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
  aoResultado(r: ResultadoTurno, ficha: Ficha, turno: { entrada: string; canal: 'escrita' | 'fala'; porSugestao?: boolean }): string | void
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
  /** Léxico da cidade: torna palavras conhecidas tocáveis nas falas do morador (ui/vocab.ts). */
  lexicon?: readonly Word[]
  /** Política de glosa da cidade para o nível atual (padrão derivado de `nivel()`). */
  gloss?(): LevelTuning['gloss']
  /** Abre o painel único de vocabulário ao tocar numa palavra `.vocab-alvo` dentro de `.cl-falas`. */
  onOpenVocab?(req: OpenVocabRequest): void
  /** Fecha o painel de vocabulário quando a conversa livre fecha. */
  onCloseVocab?(): void
  /**
   * Base canônica da cidade (#612): quando devolve algo, a ajuda ganha o acesso ao sub-painel exclusivo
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

/** Barra única de resposta na base: ajuda (💡), campo de texto, 🎤 (idioma da cidade ou PT) e enviar (➤). Função pura. */
export function renderClFormHtml(lang: string, voz: { suportado: boolean; idioma: IdiomaVoz } = { suportado: true, idioma: 'alvo' }): string {
  return `<form class="cl-form"><button type="button" class="cl-ajuda-btn alvo-toque" aria-expanded="false" aria-label="Ajuda para responder" title="Ajuda para responder">💡</button><input class="alvo-toque" name="t" autocomplete="off" maxlength="300" placeholder="${placeholderDe(lang)}" lang="${esc(lang)}"${rtlAttr(lang)}>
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

export function renderFala(f: Fala, c: Camadas, lang: string, lexicon?: readonly Word[]): string {
  const origHtml = lexicon?.length
    ? renderVocabText(f.orig, lexicon, { context: f.orig, contextPt: f.pt })
    : esc(f.orig)
  return `<span class="cl-orig" lang="${esc(lang)}"${rtlAttr(lang)}${c.orig ? '' : ' hidden'}>${origHtml}</span>`
    + (f.rom ? `<span class="cl-rom"${c.rom ? '' : ' hidden'}>${esc(f.rom)}</span>` : '')
    + `<span class="cl-pt"${c.pt ? '' : ' hidden'}>${esc(f.pt)}</span>`
}

/** Chips de resposta sugerida (até 3): 1 toque envia direto como apoio (nunca domínio). Função pura. */
export function renderSugestoesHtml(sugestoes: readonly Fala[], c: Camadas, lang: string): string {
  return sugestoes.slice(0, 3).map((s, i) =>
    `<button type="button" class="cl-sugestao alvo-toque" data-s="${i}">${renderFala(s, { orig: true, rom: c.rom && temRomanizacao(lang), pt: true }, lang)}</button>`
  ).join('')
}

/** Camadas que começam visíveis: A1 vê tudo; A2+ só o original (o resto a um toque). */
export const camadasPadrao = (nivel: Level): Camadas => (nivel === 'A1' ? { orig: true, rom: true, pt: true } : { orig: true, rom: false, pt: false })

/** Rótulos e voz por idioma. Alfabeto latino (de, fr, en) não tem camada de romanização. */
const ROTULO_ORIG: Record<string, string> = { ja: 'あ', zh: '汉', arz: 'ع', ar: 'ع', de: 'DE', fr: 'FR', en: 'EN' }
const ROMANIZACAO_UI: Record<string, string> = { ja: 'romaji', zh: 'pinyin' }
const PLACEHOLDER: Record<string, string> = { ja: 'japonês, romaji', zh: 'mandarim, pinyin', arz: 'árabe egípcio, transliteração', ar: 'árabe, transliteração', de: 'alemão', fr: 'francês', en: 'inglês' }
const VOZ: Record<string, string> = { ja: 'ja-JP', zh: 'zh-CN', arz: 'ar-EG', ar: 'ar-SA', de: 'de-DE', fr: 'fr-FR', en: 'en-US' }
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
  const camadasSalvas = (() => { try { const raw = st.getItem(CHAVE_CAMADAS); return valorValido(CHAVE_CAMADAS, raw) ? JSON.parse(raw) as Camadas : null } catch { return null } })()
  let camadas: Camadas = camadasSalvas ?? camadasPadrao(d.nivel())

  /** Liga o aparelho à conta: manda o que foi feito sem rede e recebe o espelho da conta. */
  const conectar = () => conta.conectar()

  async function turno(ped: PedidoTurno): Promise<ResultadoTurno> {
    try {
      if (semRede()) throw new Error('sem rede')
      // Houve turno sem rede: antes do próximo, a memória do morador feita aqui sobe para a conta.
      if (conta.temPartidaParaSubir()) await conectar()
      // Mesmo id de turno em nova tentativa: o servidor devolve o mesmo resultado (um só registro).
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const r = await f(`${API}/conversa/turno`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ped) }).catch(() => null)
        if (r?.status === 401) { await conectar(); continue }
        if (r?.ok) {
          const b = await r.json() as { resultado: ResultadoTurno }
          // A conta já guardou o turno; o aparelho atualiza o espelho (índice e livro) para o Caderno ver na hora.
          if (!b.resultado.repetido) conta.espelhar(b.resultado.evidencias)
          return b.resultado
        }
      }
    } catch { /* cai no local */ }
    // Sem servidor: conversa local na partida do aparelho; as evidências entram na fila de envio e as relações
    // se juntam à conta na próxima conexão.
    conta.partidaMudouSemRede()
    const res = await processarTurno(conta.partida(), ped, { fichas: d.fichas, percurso: d.percurso, itens: d.itens, agora: Date.now(), modelo: async () => null })
    conta.enfileirar(res.evidencias)
    conta.salvar()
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
    el.dataset.subpainel = 'nenhum'
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-label', `Conversa com ${ficha.nome}`)
    el.innerHTML = `<header><b>${esc(ficha.nome)}</b>
        <div class="cl-camadas" role="group" aria-label="mostrar">
          <button type="button" class="alvo-toque" data-cam="orig" aria-pressed="${camadas.orig}">${ROTULO_ORIG[ficha.lang] ?? 'あ'} original</button>
          ${temRomanizacao(ficha.lang) ? `<button type="button" class="alvo-toque" data-cam="rom" aria-pressed="${camadas.rom}">Aa ${ROMANIZACAO_UI[ficha.lang] ?? 'romanização'}</button>` : ''}
          <button type="button" class="alvo-toque" data-cam="pt" aria-pressed="${camadas.pt}">PT tradução</button>
        </div>
        ${d.voz && fabricaVoz ? '<button type="button" class="cl-continua alvo-toque" aria-pressed="false" aria-label="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho" title="Conversa contínua: quando o morador termina de falar, o microfone abre sozinho">🎧</button>' : ''}
        <button type="button" class="cl-caderno-btn alvo-toque" aria-expanded="false" aria-label="Caderno: o que aprendi, viagem e prova, outro aparelho">📒</button>
        <button type="button" class="cl-expandir alvo-toque" aria-expanded="false" aria-label="Expandir conversa para tela cheia" title="Expandir conversa para tela cheia">▲</button>
        <button type="button" class="cl-fechar alvo-toque" aria-label="Sair da conversa (Esc)">✕</button></header>
      <div class="cl-caderno" data-subpainel="caderno" hidden></div>
      <div class="cl-cidade" data-subpainel="cidade" hidden></div>
      <div class="cl-falas" aria-live="polite"></div>
      <div class="cl-chips" role="group" aria-label="Respostas sugeridas" hidden></div>
      <div class="cl-painel-ajuda" data-subpainel="ajuda" hidden></div>
      ${renderClFormHtml(ficha.lang, { suportado: Boolean(fabricaVoz), idioma: vozEstado.idioma })}
      <p class="cl-status" role="status"></p>`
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
    const formEl = raiz.querySelector<HTMLFormElement>('form.cl-form')!
    const input = formEl.querySelector('input') as HTMLInputElement
    const btnAjuda = formEl.querySelector<HTMLButtonElement>('.cl-ajuda-btn')!
    const btnCaderno = raiz.querySelector<HTMLButtonElement>('.cl-caderno-btn')!
    const btnExpandir = raiz.querySelector<HTMLButtonElement>('.cl-expandir')!
    const chipsEl = raiz.querySelector('.cl-chips') as HTMLElement
    const ajudaEl = raiz.querySelector('.cl-painel-ajuda') as HTMLElement
    const cidadeEl = raiz.querySelector('.cl-cidade') as HTMLElement
    const cadEl = raiz.querySelector('.cl-caderno') as HTMLElement
    let sugestoes: Fala[] = []
    let sugestoesVistasNoTurno = false
    let subpainel: SubpainelConversa = 'nenhum'
    let expandida = false
    let ocupado = false

    const glossAtual = (): LevelTuning['gloss'] => d.gloss?.() ?? (d.nivel() === 'A1' ? 'sempre' : d.nivel() === 'A2' ? 'toque' : 'ajuda')

    const aplicarCamadas = () => {
      raiz.querySelectorAll<HTMLElement>('.cl-falas .cl-orig').forEach(e => { e.hidden = !camadas.orig })
      raiz.querySelectorAll<HTMLElement>('.cl-rom').forEach(e => { e.hidden = !camadas.rom })
      raiz.querySelectorAll<HTMLElement>('.cl-falas .cl-pt').forEach(e => { e.hidden = !camadas.pt })
      raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.setAttribute('aria-pressed', String(camadas[b.dataset.cam as keyof Camadas])))
    }
    raiz.querySelectorAll<HTMLButtonElement>('[data-cam]').forEach(b => b.onclick = () => {
      const k = b.dataset.cam as keyof Camadas
      camadas = { ...camadas, [k]: !camadas[k] }
      if (!camadas.orig && !(camadas.rom && temRomanizacao(ficha.lang)) && !camadas.pt) camadas.orig = true
      gravar(CHAVE_CAMADAS, JSON.stringify(camadas))
      aplicarCamadas()
    })

    // Alternância folha de baixo ↔ tela cheia no celular (sem foco automático).
    btnExpandir.onclick = () => {
      expandida = !expandida
      raiz.classList.toggle('cl-expandida', expandida)
      btnExpandir.setAttribute('aria-expanded', String(expandida))
      btnExpandir.textContent = expandida ? '▼' : '▲'
      const rotulo = expandida ? 'Recolher conversa para folha de baixo' : 'Expandir conversa para tela cheia'
      btnExpandir.setAttribute('aria-label', rotulo)
      btnExpandir.title = rotulo
    }

    // Teclado virtual do celular (padrão src/ui/progresso.ts): acompanha visualViewport para manter o campo visível.
    const vv = typeof visualViewport === 'undefined' ? null : visualViewport
    const ajustarViewport = () => {
      if (!aberta || !el || !vv) return
      const altura = Math.round(vv.height)
      const fundo = typeof window === 'undefined' ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      el.style.setProperty('--cl-altura', `${altura}px`)
      el.style.setProperty('--cl-fundo', `${fundo}px`)
      const ativo = typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null
      if (ativo && el.contains(ativo)) ativo.scrollIntoView?.({ block: 'nearest' })
    }
    ajustarViewport()
    vv?.addEventListener('resize', ajustarViewport)
    vv?.addEventListener('scroll', ajustarViewport)

    // Voz do morador: o áudio de cada fala do turno vem do servidor (a mesma legenda, voz de nativo).
    const voz = d.voz
    const urlVoz = (turno: string, i: number) => `${API}/conversa/voz?cidade=${encodeURIComponent(ficha.cidade)}&npc=${encodeURIComponent(ficha.id)}&turno=${encodeURIComponent(turno)}&i=${i}`
    const ritmo = () => (d.nivel() === 'A1' ? 0.9 : 1)
    const continuaSalva = (() => { try { const raw = st.getItem(CHAVE_CONTINUA); return valorValido(CHAVE_CONTINUA, raw) && raw === '1' } catch { return false } })()
    let continua = continuaSalva
    let vozFalaCtrl: EntradaVoz | null = null
    let vozCidadeCtrl: EntradaVoz | null = null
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
          if (inteira && continua && aberta && !ocupado) vozFalaCtrl?.iniciar()
        },
      })
    }

    // 💬 Perguntar sobre a cidade: base canônica (perguntas, limites, encaminhamentos), sem modelo nem rede
    const consulta = d.conhecimento?.(npc) ?? null
    let ultimaResposta: NpcAnswer | null = null

    const ligarSugestoes = (container: HTMLElement) => {
      container.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => {
        b.onclick = () => {
          const s = sugestoes[Number(b.dataset.s)]
          if (!s) return
          // 1 toque envia direto sem abrir teclado; entra sempre como apoio via `sugestoesMostradas`.
          void enviar(s.orig, { falado: false, sugestaoTocada: s })
        }
      })
    }

    const atualizarChips = () => {
      const mostrarA1 = subpainel === 'nenhum' && d.nivel() === 'A1' && sugestoes.length > 0
      if (!mostrarA1) {
        chipsEl.hidden = true
        chipsEl.innerHTML = ''
        return
      }
      sugestoesVistasNoTurno = true
      chipsEl.innerHTML = renderSugestoesHtml(sugestoes, camadas, ficha.lang)
      chipsEl.hidden = false
      ligarSugestoes(chipsEl)
    }

    const desenharAjuda = () => {
      sugestoesVistasNoTurno = true
      const sugHtml = renderSugestoesHtml(sugestoes, camadas, ficha.lang)
        || '<small class="cl-ajuda-vazio">Escreva do seu jeito, em português se quiser.</small>'
      ajudaEl.innerHTML = `<div class="cl-subpainel-topo">
          <strong>💡 Ajuda para responder</strong>
          <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Fechar ajuda">✕</button>
        </div>
        <div class="cl-sugestoes">${sugHtml}</div>
        ${consulta ? '<button type="button" class="cl-abrir-cidade alvo-toque">💬 Perguntar sobre a cidade</button>' : ''}
        <div class="cl-ajuda-slot" data-slot="ajuda-718"></div>`
      ajudaEl.hidden = false
      ligarSugestoes(ajudaEl)
      ajudaEl.querySelector<HTMLButtonElement>('.cl-subpainel-fechar')!.onclick = () => definirSubpainel('nenhum')
      ajudaEl.querySelector<HTMLButtonElement>('.cl-abrir-cidade')?.addEventListener('click', () => definirSubpainel('cidade'))
    }

    const desenharCidade = () => {
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      if (!consulta) { definirSubpainel('nenhum'); return }
      const view: NpcAskView = {
        npcId: ficha.id, lang: ficha.lang, level: d.nivel(), ...consulta.perfil,
        query: ultimaResposta?.query ?? '', suggestions: consulta.sugestoes(), answer: ultimaResposta,
        voz: { suportado: Boolean(fabricaVoz), idioma: vozCidade.idioma },
      }
      cidadeEl.innerHTML = `<div class="cl-subpainel-topo">
          <strong>💬 Perguntar sobre a cidade</strong>
          <div class="cl-subpainel-acoes">
            <button type="button" class="cl-voltar-ajuda alvo-toque" aria-label="Voltar para ajuda" title="Voltar para ajuda">💡</button>
            <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Voltar à conversa">✕</button>
          </div>
        </div>
        <div class="cl-perguntar-corpo">${renderNpcAskHtml(view)}</div>`
      cidadeEl.hidden = false
      cidadeEl.querySelector<HTMLButtonElement>('.cl-voltar-ajuda')!.onclick = () => definirSubpainel('ajuda')
      cidadeEl.querySelector<HTMLButtonElement>('.cl-subpainel-fechar')!.onclick = () => definirSubpainel('nenhum')
      const perguntar = (q: string) => { if (!q.trim()) return; ultimaResposta = consulta.perguntar(q.trim()); desenharCidade() }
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
          pararAudio: () => { vozFalaCtrl?.parar(); d.pararAudio?.(); voz?.parar() },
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

    const desenharCaderno = () => {
      cadEl.innerHTML = `<div class="cl-subpainel-topo">
          <strong>📒 Caderno</strong>
          <button type="button" class="cl-subpainel-fechar alvo-toque" aria-label="Fechar caderno">✕</button>
        </div>
        ${htmlCaderno(ficha.lang)}`
      cadEl.hidden = false
      cadEl.querySelector<HTMLButtonElement>('.cl-subpainel-fechar')!.onclick = () => definirSubpainel('nenhum')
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

    /**
     * Controlador de sub-painel exclusivo: abrir qualquer sub-painel fecha imediatamente qualquer outro aberto
     * e garante que nunca existam dois campos de texto nem dois 🎤 abertos simultaneamente.
     */
    const definirSubpainel = (prox: SubpainelConversa) => {
      const alvo: SubpainelConversa = prox === 'cidade' && !consulta ? 'nenhum' : prox
      subpainel = alvo
      raiz.dataset.subpainel = alvo
      btnAjuda.setAttribute('aria-expanded', String(alvo === 'ajuda'))
      btnCaderno.setAttribute('aria-expanded', String(alvo === 'caderno'))
      if (alvo !== 'cidade') {
        vozCidadeCtrl?.parar()
        vozCidadeCtrl = null
        cidadeEl.hidden = true
        cidadeEl.innerHTML = ''
      }
      if (alvo !== 'caderno') {
        cadEl.hidden = true
        cadEl.innerHTML = ''
      }
      if (alvo !== 'ajuda') {
        ajudaEl.hidden = true
        ajudaEl.innerHTML = ''
      }
      // Sub-painéis com campo próprio ('cidade', 'caderno') ocultam a barra de conversa para manter só 1 campo e 1 🎤.
      const ocultarBarra = alvo === 'cidade' || alvo === 'caderno'
      if (ocultarBarra) vozFalaCtrl?.parar()
      formEl.hidden = ocultarBarra
      if (alvo === 'ajuda') desenharAjuda()
      else if (alvo === 'cidade') desenharCidade()
      else if (alvo === 'caderno') desenharCaderno()
      atualizarChips()
    }

    const ligarVocab = (bloco: HTMLElement) => {
      if (!d.onOpenVocab || !d.lexicon?.length) return
      bloco.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => {
        b.onclick = () => {
          const word = d.lexicon!.find(w => w.de === b.dataset.vocab)
          if (!word) return
          d.onOpenVocab!({
            word,
            lang: ficha.lang,
            gloss: glossAtual(),
            context: b.dataset.ctx || b.textContent || word.de,
            contextPt: b.dataset.ctxPt,
            hasAudio: false,
            fonte: 'dialogo',
            challengeId: `conversa:${ficha.id}`,
            anchorEl: b,
          })
        }
      })
    }

    const mostrar = (r: ResultadoTurno, entrada = '', falado = false, enviadoEm?: number, porSugestao = false) => {
      const rp = r.resposta
      const lex = d.lexicon?.length ? d.lexicon : undefined
      const bloco = document.createElement('div')
      bloco.className = 'cl-npc'
      bloco.innerHTML = rp.fala.map(x => `<p class="cl-balao"><button type="button" class="cl-ouvir alvo-toque" aria-label="ouvir">🔊</button>${renderFala(x, camadas, ficha.lang, lex)}</p>`).join('')
        + rp.reformulacao.map(x => `<p class="cl-reform" title="forma natural do que você disse">↺ ${renderFala(x, camadas, ficha.lang, lex)}</p>`).join('')
        + rp.correcao.map(c => `<p class="cl-correcao">✎ <s>${esc(c.disse)}</s> → ${renderFala(c.natural, { ...camadas, orig: true }, ficha.lang, lex)}<small>${esc(c.porque)}</small></p>`).join('')
        + r.erros.acertou.map(e => `<p class="cl-evento">✓ acertou sozinho: ${esc(e.natural.orig)}</p>`).join('')
        + rp.ensino.map(x => `<p class="cl-ensino">📘 ${renderFala(x, camadas, ficha.lang, lex)}${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</p>`).join('')
        + (r.venda ? `<p class="cl-evento">🍡 ${esc(r.venda.pt)} na bolsa (−${r.venda.preco})</p>` : '')
      bloco.querySelectorAll<HTMLButtonElement>('.cl-ouvir').forEach((b, i) => b.onclick = () => { voz?.destravar(); ouvir(r, [i]) })
      ligarVocab(bloco)
      falas.append(bloco)
      falas.scrollTop = falas.scrollHeight
      if (camadas.orig) ouvir(r, rp.fala.map((_, i) => i), enviadoEm)
      sugestoes = rp.sugestoes.slice(0, 3)
      sugestoesVistasNoTurno = false
      if (subpainel === 'ajuda') definirSubpainel('nenhum')
      else atualizarChips()
      status.textContent = r.metricas.origem === 'local' ? 'sem conexão: conversa local (fica guardada)' : ''
      const aviso = d.aoResultado(r, ficha, { entrada, canal: falado ? 'fala' : 'escrita', ...(porSugestao ? { porSugestao: true } : {}) })
      if (aviso) { const p = document.createElement('p'); p.className = 'cl-evento'; p.textContent = aviso; bloco.append(p); falas.scrollTop = falas.scrollHeight }
      if (rp.acao === 'despedir') status.textContent = 'a conversa terminou (pode continuar se quiser)'
    }

    // Modalidade real do turno: a frase que o 🎤 transcreveu foi falada; a digitada, escrita.
    let veioDaVoz = false
    const pedido = (entrada: string, falado = false, sugestoesMostradas: Fala[] = []): PedidoTurno => ({
      turno: novoTurno(), cidade: ficha.cidade, npc: ficha.id, entrada, nivel: d.nivel(), hora: d.hora(), tJogo: d.tJogo(),
      dinheiro: d.dinheiro(), missao: d.missao(ficha.id), revisar: d.revisar(ficha.lang),
      camadas: { rom: camadas.rom && temRomanizacao(ficha.lang), pt: camadas.pt }, sugestoesMostradas,
      ...(falado ? { canal: 'fala' as const } : {}),
      enredo: d.enredo?.(ficha.id) ?? '', assuntos: d.assuntos?.(ficha.id) ?? [],
      // Som ligado: o servidor já adianta o áudio das falas enquanto a resposta viaja.
      ...(voz && !voz.mudo() && camadas.orig ? { voz: true } : {}),
    })

    async function enviar(texto: string, opts: { falado: boolean; sugestaoTocada?: Fala }) {
      const t = texto.trim()
      if (!t || ocupado) return
      const sugMostradas = opts.sugestaoTocada
        ? [opts.sugestaoTocada, ...sugestoes.filter(x => x !== opts.sugestaoTocada)].slice(0, 3)
        : (sugestoesVistasNoTurno ? sugestoes.slice(0, 3) : [])
      if (subpainel === 'ajuda') definirSubpainel('nenhum')
      // Enviar é um gesto do jogador: destrava o áudio (iPhone) e corta na hora o que o morador ainda dizia.
      voz?.destravar()
      const corte = voz?.parar() ?? null
      const enviadoEm = performance.now()
      if (d.medir && corte !== null) medida(`✂ fala do morador cortada em ${corte.toFixed(1)} ms`)
      ocupado = true
      chipsEl.hidden = true
      const meu = document.createElement('p')
      meu.className = 'cl-jogador'
      meu.textContent = t
      falas.append(meu)
      falas.scrollTop = falas.scrollHeight
      if (!opts.sugestaoTocada) input.value = ''
      status.textContent = '…'
      try {
        // A cópia digitada da sugestão também é apoio ao fechar uma cena pela conversa.
        const assistida = Boolean(opts.sugestaoTocada) || entradaDeSugestao(ficha.lang, t, sugMostradas)
        mostrar(await turno(pedido(t, opts.falado, sugMostradas)), t, opts.falado, enviadoEm, assistida)
      } finally {
        ocupado = false
      }
    }

    btnAjuda.onclick = () => definirSubpainel(alternarSubpainel(subpainel, 'ajuda'))
    btnCaderno.onclick = () => definirSubpainel(alternarSubpainel(subpainel, 'caderno'))

    formEl.addEventListener('submit', async ev => {
      ev.preventDefault()
      const t = input.value.trim()
      const falado = veioDaVoz
      veioDaVoz = false
      await enviar(t, { falado })
    })
    // 🎤 na fala livre: a transcrição vai para o campo e é enviada como um turno normal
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
        if (continua && !voz?.falando() && !ocupado) vozFala?.iniciar()
      }
    }

    function fechar() {
      if (!aberta) return
      aberta = false
      vv?.removeEventListener('resize', ajustarViewport)
      vv?.removeEventListener('scroll', ajustarViewport)
      vozFala?.parar()
      vozCidadeCtrl?.parar()
      vozCidadeCtrl = null
      voz?.parar()
      d.onCloseVocab?.()
      el?.remove(); el = null; d.aoFechar()
    }
    raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar
    raiz.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      if (subpainel !== 'nenhum') definirSubpainel('nenhum')
      else fechar()
    })

    status.textContent = '…'
    ocupado = true
    try { mostrar(await turno(pedido(''))) } finally { ocupado = false }
    return true
  }

  /** 📒 Caderno: evidência por item, unidades, lacunas, viagem, prova e prática fora do chat; ligar outro aparelho. */
  function htmlCaderno(lang: string): string {
    const c = caderno(conta.partida().registro, d.itens, lang, d.percurso)
    const n = c.porNivel
    const li = (x: string) => `<li>${x}</li>`
    return `<p>${n.visto} vistos · ${n.entendido} entendidos · ${n.recuperado} ditos sozinho · ${n.reutilizado} reutilizados com outra pessoa</p>
      <h4>Percurso</h4><ul>${c.unidades.map(u => li(`${u.estado === 'feita' ? '✓' : u.estado === 'em curso' ? '✱' : u.estado === 'dispensada' ? '⤼' : '○'} ${esc(u.titulo)} <small>${u.nivel}</small>`)).join('')}</ul>
      ${c.erros.length ? `<h4>Meus erros (voltam até eu acertar)</h4><ul>${c.erros.map(e => li(`${esc(e.natural)} <small>${esc(e.pt)} · errei ${e.vezes}x, acertei ${e.acertos}x · ${esc(e.porque)}</small>`)).join('')}</ul>` : ''}
      ${c.lacunas.length ? `<h4>Ainda falta</h4><ul>${c.lacunas.map(l => li(`${esc(l.titulo)} <small>${esc(l.porque)}</small>`)).join('')}</ul>` : ''}
      <h4>Viagem</h4><p>${c.viagem.recuperados} de ${c.viagem.total} situações de viagem já ditas sozinho.${c.viagem.faltam.length ? ` Próximas: ${c.viagem.faltam.map(esc).join(' · ')}` : ''}</p>
      <h4>Prova</h4><ul>${c.prova.map(p => li(`${esc(p.exame)} · ${esc(p.secao)}: ${p.recuperados}/${p.total} ditos, ${p.vistos} vistos${p.interpretacao ? ' <small>(associação nossa)</small>' : ''}`)).join('')}</ul>
      <h4>Fora do chat</h4><ul>${c.foraDoChat.map(f => li(`${esc(f.titulo)} <small>${esc(f.como)}</small>`)).join('')}</ul>
      <h4>📱 Outro aparelho</h4>
      <button type="button" class="cl-ap-gerar alvo-toque">Gerar código para o outro aparelho</button>
      <form class="cl-ap-form"><input class="alvo-toque" maxlength="8" placeholder="tenho um código" autocomplete="off"><button type="submit" class="alvo-toque">ligar</button></form>
      <p class="cl-ap-msg" role="status"></p>`
  }

  /** Ligar outro aparelho: este mostra um código; o outro digita. */
  const codigoParaOutroAparelho = () => conta.codigo()
  const vincular = (codigo: string) => conta.vincular(codigo)

  return { abrir, aberta: () => aberta, conectar, turno, codigoParaOutroAparelho, vincular, partida: () => conta.partida(), temFicha: (npc: string) => Boolean(d.fichas[npc]), derivada: (npc: string) => Boolean(d.fichas[npc]?.derivada) }
}
